#!/usr/bin/env node
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ZhihuOAuthManager } from "./auth/zhihuOAuth.mjs";
import { analyzeDilemma } from "./engine/dilemmaMatcher.mjs";
import { judgeAndHealStory } from "./engine/judge.mjs";
import { searchLiveAcrossPacks } from "./engine/liveSearchPack.mjs";
import {
  answerMentorQuestion,
  chatWithParallelSelf,
  generateClosing,
  generatePersonalizedStory,
  queryTopicLedger,
} from "./engine/storyEngine.mjs";
import { TelemetryStore } from "./engine/telemetryStore.mjs";
import { TopicStore } from "./engine/topicStore.mjs";
import { LlmRouter } from "./providers/llmRouter.mjs";

const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT_DIR = path.resolve(SERVER_DIR, "..");
const MAX_BODY_BYTES = 64 * 1024;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".txt": "text/plain; charset=utf-8",
};

/**
 * Loads optional local `.env` file without overriding existing process.env keys.
 * Never logs or echoes values.
 */
export function loadDotEnvFiles(candidatePaths = [], targetEnv = process.env) {
  for (const envPath of candidatePaths) {
    try {
      if (!fs.existsSync(envPath)) continue;
      const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        const eqIdx = line.indexOf("=");
        if (eqIdx <= 0) continue;
        const key = line.slice(0, eqIdx).trim().replace(/^export\s+/, "");
        let val = line.slice(eqIdx + 1).trim();
        if (
          (val.startsWith("\"") && val.endsWith("\"")) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (key && targetEnv[key] === undefined) {
          targetEnv[key] = val;
        }
      }
    } catch {
      // Ignore unreadable optional .env
    }
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("payload_too_large"), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (total === 0) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString("utf8");
      try {
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === "object" ? parsed : {});
      } catch {
        reject(Object.assign(new Error("invalid_json_body"), { statusCode: 400 }));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, payload, startedAt = Date.now(), extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "X-Response-Time-Ms": String(Date.now() - startedAt),
    ...extraHeaders,
  });
  res.end(body);
}

function resolveStaticDir(rootDir, customStaticDir) {
  const candidates = [
    customStaticDir,
    path.join(rootDir, "public"),
    path.join(rootDir, "web", "dist"),
    path.join(SERVER_DIR, "public"),
  ].filter(Boolean);

  for (const dir of candidates) {
    try {
      if (fs.existsSync(path.join(dir, "index.html"))) {
        return dir;
      }
    } catch {
      // continue
    }
  }
  return path.join(rootDir, "web", "dist");
}

function safeResolveWithin(baseDir, relPath) {
  const baseResolved = path.resolve(baseDir);
  const targetResolved = path.resolve(baseResolved, `.${relPath.startsWith("/") ? relPath : `/${relPath}`}`);
  if (targetResolved !== baseResolved && !targetResolved.startsWith(`${baseResolved}${path.sep}`)) {
    return null;
  }
  return targetResolved;
}

function serveStaticFile(req, res, filePath) {
  let stat;
  try {
    stat = fs.statSync(filePath);
    if (!stat.isFile()) return false;
  } catch {
    return false;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const cacheControl = ext === ".html" ? "no-cache" : "public, max-age=3600";

  // Support RFC 7233 byte Range requests across video & audio streams (.mp4/.webm/.wav/.mp3)
  const rangeHeader = req.headers?.range;
  const isStreamMedia =
    ext === ".mp4" || ext === ".webm" || ext === ".wav" || ext === ".mp3" || ext === ".ogg" || ext === ".m4a";
  if (rangeHeader && isStreamMedia && stat.size > 0) {
    const match = String(rangeHeader).match(/bytes=(\d*)-(\d*)/);
    if (match) {
      let start = 0;
      let end = stat.size - 1;
      if (match[1] === "" && match[2] !== "") {
        // Suffix byte-range (e.g. bytes=-500)
        const suffixLen = parseInt(match[2], 10);
        start = Math.max(0, stat.size - suffixLen);
      } else {
        start = match[1] ? parseInt(match[1], 10) : 0;
        end = match[2] ? Math.min(stat.size - 1, parseInt(match[2], 10)) : stat.size - 1;
      }
      if (start < 0 || start >= stat.size || start > end) {
        res.writeHead(416, {
          "Content-Range": `bytes */${stat.size}`,
          "Accept-Ranges": "bytes",
        });
        res.end();
        return true;
      }
      res.writeHead(206, {
        "Content-Type": contentType,
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": String(end - start + 1),
        "Cache-Control": cacheControl,
      });
      if (req.method === "HEAD") {
        res.end();
      } else {
        fs.createReadStream(filePath, { start, end }).pipe(res);
      }
      return true;
    }
  }

  res.writeHead(200, {
    "Content-Type": contentType,
    "Content-Length": String(stat.size),
    "Accept-Ranges": "bytes",
    "Cache-Control": cacheControl,
  });
  if (req.method === "HEAD") {
    res.end();
  } else {
    fs.createReadStream(filePath).pipe(res);
  }
  return true;
}

/**
 * Creates the stateless Zhihu Parallel Life HTTP server.
 */
export function createAppServer({
  env = process.env,
  rootDir = DEFAULT_ROOT_DIR,
  staticDir = env.STATIC_DIR || "",
} = {}) {
  const bootTime = Date.now();
  const topicStore = new TopicStore({ rootDir });
  const telemetryStore = new TelemetryStore({ topicStore });
  const llmRouter = new LlmRouter(env);
  const oauth = new ZhihuOAuthManager(env);
  const enableLlmJudge = String(env.JUDGE_LLM_ENABLED || "").toLowerCase() === "true";
  const allowTestHook = String(env.ALLOW_TEST_JUDGE_HOOK || "") === "1";

  const server = http.createServer(async (req, res) => {
    const startedAt = Date.now();
    const method = (req.method || "GET").toUpperCase();

    if (method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Max-Age": "86400",
      });
      res.end();
      return;
    }

    let urlObj;
    try {
      urlObj = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    } catch {
      sendJson(res, 400, { ok: false, error: "invalid_url" }, startedAt);
      return;
    }

    const pathname = decodeURIComponent(urlObj.pathname);

    try {
      // -------------------- Health & Diagnostics --------------------
      if (method === "GET" && pathname === "/api/health") {
        const topics = topicStore.listTopics();
        const llmHealth = llmRouter.healthSnapshot();
        const oauthCfg = oauth.getConfig(req);
        sendJson(
          res,
          200,
          {
            ok: true,
            service: "zhihu-parallel-life-server",
            version: "1.0.0",
            timestamp: new Date().toISOString(),
            uptimeSec: Math.floor((Date.now() - bootTime) / 1000),
            topicsLoaded: topics.length,
            playableTopics: topics.filter((t) => t.playable).map((t) => t.id),
            providers: {
              activeMode: llmHealth.activeMode,
              timeoutMs: llmHealth.timeoutMs,
              primary: llmHealth.primary,
              zhida: llmHealth.zhida,
            },
            cache: llmHealth.cache,
            oauth: { enabled: oauthCfg.enabled },
          },
          startedAt,
        );
        return;
      }

      // -------------------- Topic Pack Data Routes --------------------
      if (method === "GET" && pathname === "/api/topics") {
        const topics = topicStore.listTopics();
        sendJson(res, 200, { topics }, startedAt);
        return;
      }

      if (method === "GET" && pathname.startsWith("/api/topics/")) {
        const id = pathname.slice("/api/topics/".length).replace(/\/+$/, "");
        const pack = topicStore.getTopicPack(id);
        if (!pack) {
          sendJson(res, 404, { ok: false, error: "topic_not_found", topicId: id }, startedAt);
          return;
        }
        sendJson(res, 200, pack, startedAt);
        return;
      }

      // -------------------- 4-Stage AI Closed Loop + Judge --------------------
      if (method === "POST" && pathname === "/api/dilemma") {
        const body = await readJsonBody(req);
        const result = await analyzeDilemma({
          text: body.text ?? body.dilemmaText ?? body.userOpeningLine ?? "",
          preferredTopicId: body.preferredTopicId ?? body.topicId ?? "",
          gender: body.gender || "",
          personalityProfile: body.personalityProfile || null,
          topicStore,
          llmRouter,
        });
        sendJson(res, 200, result, startedAt);
        return;
      }

      if (method === "POST" && pathname === "/api/story") {
        const body = await readJsonBody(req);
        const requestedTopic = body.topicId || "bigtech-to-phd";
        const result = await generatePersonalizedStory({
          topicId: requestedTopic,
          dilemmaText: body.dilemmaText ?? body.text ?? "",
          userOpeningLine: body.userOpeningLine ?? "",
          gender: body.gender || "",
          personalityProfile: body.personalityProfile || null,
          persona: body.persona || null,
          topicStore,
          llmRouter,
          enableLlmJudge,
          _testDraftStory: allowTestHook ? body._testDraftStory : null,
        });
        if (!result) {
          sendJson(res, 404, { ok: false, error: "topic_not_found", topicId: requestedTopic }, startedAt);
          return;
        }
        sendJson(res, 200, result, startedAt);
        return;
      }

      if (method === "POST" && pathname === "/api/judge") {
        const body = await readJsonBody(req);
        const requestedTopic = body.topicId || "bigtech-to-phd";
        const pack = topicStore.getTopicPack(requestedTopic);
        if (!pack) {
          sendJson(res, 404, { ok: false, error: "topic_not_found", topicId: requestedTopic }, startedAt);
          return;
        }
        const judged = await judgeAndHealStory({
          draftStory: body.draftStory ?? body.story ?? null,
          canonicalPack: pack,
          llmRouter,
          enableLlmJudge,
          remainingBudgetMs: 1800,
        });
        sendJson(
          res,
          200,
          {
            topicId: pack.topic.id,
            judge: judged.judge,
            story: judged.story,
          },
          startedAt,
        );
        return;
      }

      if (method === "POST" && pathname === "/api/closing") {
        const body = await readJsonBody(req);
        const requestedTopic = body.topicId || "bigtech-to-phd";
        const result = await generateClosing({
          topicId: requestedTopic,
          dilemmaText: body.dilemmaText ?? body.text ?? "",
          choicesMade: Array.isArray(body.choicesMade) ? body.choicesMade : [],
          endingId: body.endingId || "",
          flippedEventIds: Array.isArray(body.flippedEventIds) ? body.flippedEventIds : [],
          topicStore,
          llmRouter,
        });
        if (!result) {
          sendJson(res, 404, { ok: false, error: "topic_not_found", topicId: requestedTopic }, startedAt);
          return;
        }
        sendJson(res, 200, result, startedAt);
        return;
      }

      if (method === "POST" && pathname === "/api/mentor") {
        const body = await readJsonBody(req);
        const requestedTopic = body.topicId || "bigtech-to-phd";
        const result = await answerMentorQuestion({
          topicId: requestedTopic,
          question: body.question ?? body.text ?? "",
          stance: body.stance || "all",
          dilemmaText: body.dilemmaText || "",
          excludeEventIds: Array.isArray(body.excludeEventIds) ? body.excludeEventIds : [],
          topicStore,
          llmRouter,
        });
        if (!result) {
          sendJson(res, 404, { ok: false, error: "topic_not_found", topicId: requestedTopic }, startedAt);
          return;
        }
        sendJson(res, 200, result, startedAt);
        return;
      }

      if (method === "POST" && pathname === "/api/parallel-self/chat") {
        const body = await readJsonBody(req);
        const requestedTopic = body.topicId || "bigtech-to-phd";
        const result = await chatWithParallelSelf({
          topicId: requestedTopic,
          message: body.message ?? body.question ?? body.text ?? "",
          messages: Array.isArray(body.messages) ? body.messages : null,
          history: Array.isArray(body.history) ? body.history : [],
          chosenStance: body.chosenStance || "go",
          archetypeName: body.archetypeName || "",
          gender: body.gender || "",
          userOpeningLine: body.userOpeningLine || "",
          dilemmaText: body.dilemmaText || "",
          choicesMade: Array.isArray(body.choicesMade) ? body.choicesMade : [],
          topicStore,
          llmRouter,
        });
        if (!result) {
          sendJson(res, 404, { ok: false, error: "topic_not_found", topicId: requestedTopic }, startedAt);
          return;
        }
        sendJson(res, 200, result, startedAt);
        return;
      }

      if (method === "GET" && pathname.startsWith("/api/ledger/")) {
        const id = pathname.slice("/api/ledger/".length).replace(/\/+$/, "");
        const result = queryTopicLedger({
          topicId: id,
          vote: urlObj.searchParams.get("vote") || "all",
          tier: urlObj.searchParams.get("tier") || "",
          stance: urlObj.searchParams.get("stance") || "all",
          year: urlObj.searchParams.get("year") || "all",
          gene: urlObj.searchParams.get("gene") || "all",
          q: urlObj.searchParams.get("q") || "",
          limit: Number(urlObj.searchParams.get("limit") || 80),
          topicStore,
        });
        if (!result) {
          sendJson(res, 404, { ok: false, error: "topic_not_found", topicId: id }, startedAt);
          return;
        }
        sendJson(res, 200, result, startedAt);
        return;
      }

      // -------------------- Cross-Pack Live Search & Peer Choice Telemetry --------------------
      if ((method === "GET" || method === "POST") && pathname === "/api/search/live") {
        const body = method === "POST" ? await readJsonBody(req) : {};
        const q = urlObj.searchParams.get("q") ?? body.q ?? body.query ?? "";
        const limit = Number(urlObj.searchParams.get("limit") ?? body.limit ?? 10);
        const stance = urlObj.searchParams.get("stance") ?? body.stance ?? "all";
        const result = await searchLiveAcrossPacks({
          q,
          limit,
          stance,
          topicStore,
        });
        sendJson(res, 200, result, startedAt);
        return;
      }

      if (method === "POST" && pathname === "/api/telemetry/choice") {
        const body = await readJsonBody(req);
        const requestedTopic = body.topicId || "bigtech-to-phd";
        const snap = telemetryStore.recordChoice({
          topicId: requestedTopic,
          pageIndex: Number(body.pageIndex ?? 0),
          stance: body.stance || "go",
        });
        if (!snap) {
          sendJson(res, 404, { ok: false, error: "topic_not_found", topicId: requestedTopic }, startedAt);
          return;
        }
        sendJson(res, 200, snap, startedAt);
        return;
      }

      if (method === "GET" && pathname.startsWith("/api/telemetry/")) {
        const id = pathname.slice("/api/telemetry/".length).replace(/\/+$/, "");
        const snap = telemetryStore.getSnapshot(id);
        if (!snap) {
          sendJson(res, 404, { ok: false, error: "topic_not_found", topicId: id }, startedAt);
          return;
        }
        sendJson(res, 200, snap, startedAt);
        return;
      }

      // -------------------- Zhihu Hackathon OAuth Routes --------------------
      if (method === "GET" && pathname === "/api/auth/zhihu/me") {
        sendJson(res, 200, oauth.getMe(req), startedAt);
        return;
      }

      if (method === "GET" && pathname === "/api/auth/zhihu/login") {
        const out = oauth.handleLogin(req, urlObj);
        res.writeHead(out.status, out.headers);
        res.end(out.body);
        return;
      }

      if (method === "GET" && pathname === "/api/auth/zhihu/callback") {
        const out = await oauth.handleCallback(req, urlObj);
        res.writeHead(out.status, out.headers);
        res.end(out.body);
        return;
      }

      if ((method === "POST" || method === "GET") && pathname === "/api/auth/zhihu/logout") {
        const out = oauth.handleLogout(req);
        res.writeHead(out.status, out.headers);
        res.end(out.body);
        return;
      }

      if (pathname.startsWith("/api/")) {
        sendJson(res, 404, { ok: false, error: "api_route_not_found", path: pathname }, startedAt);
        return;
      }

      // -------------------- Static Frontend & Asset Fallbacks --------------------
      if (method !== "GET" && method !== "HEAD") {
        sendJson(res, 405, { ok: false, error: "method_not_allowed" }, startedAt);
        return;
      }

      const activeStaticDir = resolveStaticDir(rootDir, staticDir);

      // Direct static file in web/dist or public
      if (pathname !== "/") {
        const candidateFile = safeResolveWithin(activeStaticDir, pathname);
        if (candidateFile && serveStaticFile(req, res, candidateFile)) return;

        // Fallback to assets-pack/* when /art/* is requested
        if (pathname.startsWith("/art/")) {
          const artFallback = safeResolveWithin(
            path.join(rootDir, "assets-pack"),
            pathname.slice("/art".length),
          );
          if (artFallback && serveStaticFile(req, res, artFallback)) return;
        }

        // Fallback to media/flow/* when /flow/* is requested
        if (pathname.startsWith("/flow/")) {
          const flowFallback = safeResolveWithin(
            path.join(rootDir, "media", "flow"),
            pathname.slice("/flow".length),
          );
          if (flowFallback && serveStaticFile(req, res, flowFallback)) return;
        }

        // Fallback to topics/* JSON files when static frontend fetches /topics/...
        if (pathname.startsWith("/topics/") && pathname.endsWith(".json")) {
          const topicFile = safeResolveWithin(
            path.join(rootDir, "topics"),
            pathname.slice("/topics".length),
          );
          if (topicFile && serveStaticFile(req, res, topicFile)) return;
        }

        // Do not SPA-fallback missing explicit asset extensions (.js, .css, .png, .mp4, etc.)
        const ext = path.extname(pathname).toLowerCase();
        if (ext && ext !== ".html") {
          res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("Not Found");
          return;
        }
      }

      // SPA index.html fallback
      const indexHtml = path.join(activeStaticDir, "index.html");
      if (serveStaticFile(req, res, indexHtml)) return;

      // Graceful warm HTML status shell if web/dist has not been built yet in dev
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(`<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>如果当初 · 知乎平行人生</title>
  <style>
    body { background:#FAF6EE; color:#3B3128; font-family:serif; display:grid; place-items:center; min-height:100vh; margin:0; }
    main { max-width:560px; padding:32px; border:1px solid #E5DCCB; border-radius:16px; background:#FFFDF8; box-shadow:0 8px 24px rgba(59,49,40,.06); }
    a { color:#C87A63; }
  </style>
</head>
<body>
  <main>
    <h1>《如果当初 · 知乎平行人生》引擎已就绪</h1>
    <p>后端多模型路由与独立叙事裁判运行正常。可访问 <a href="/api/health">/api/health</a> 或 <a href="/api/topics">/api/topics</a>。</p>
  </main>
</body>
</html>`);
    } catch (err) {
      const code = Number(err?.statusCode) || 500;
      sendJson(
        res,
        code,
        {
          ok: false,
          error: code === 400 ? "invalid_json_body" : code === 413 ? "payload_too_large" : "internal_error",
        },
        startedAt,
      );
    }
  });

  return { server, topicStore, llmRouter, oauth };
}

// Start HTTP listener when executed directly (`node server/index.mjs`)
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  loadDotEnvFiles([
    path.join(SERVER_DIR, ".env"),
    path.join(DEFAULT_ROOT_DIR, ".env"),
  ]);
  const port = Number(process.env.PORT || 8787);
  const host = process.env.HOST || "0.0.0.0";
  const { server, llmRouter } = createAppServer();
  server.listen(port, host, () => {
    const mode = llmRouter.healthSnapshot().activeMode;
    console.log(`[zhihu-parallel-life] server listening on http://${host}:${port} (llm=${mode})`);
  });
}

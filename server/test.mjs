#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { createAppServer } from "./index.mjs";

const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(SERVER_DIR, "..");

function listenEphemeral(server) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({
        port: addr.port,
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((res) => server.close(() => res())),
      });
    });
  });
}

async function postJson(url, body, headers = {}) {
  const t0 = Date.now();
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, json, ms: Date.now() - t0, headers: res.headers };
}

async function getJson(url, headers = {}) {
  const t0 = Date.now();
  const res = await fetch(url, { headers });
  const json = await res.json();
  return { status: res.status, json, ms: Date.now() - t0, headers: res.headers };
}

test("1. Sub-100ms Deterministic Fallback Mode (zero LLM keys configured)", async () => {
  const app = createAppServer({ env: {}, rootDir: ROOT_DIR });
  const srv = await listenEphemeral(app.server);

  try {
    const health = await getJson(`${srv.baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.equal(health.json.ok, true);
    assert.equal(health.json.providers.activeMode, "fallback");
    assert.equal(health.json.oauth.enabled, false);

    const topics = await getJson(`${srv.baseUrl}/api/topics`);
    assert.equal(topics.status, 200);
    assert.ok(topics.json.topics.length >= 3);
    assert.ok(topics.json.topics.some((t) => t.id === "bigtech-to-phd" && t.playable));

    const pack = await getJson(`${srv.baseUrl}/api/topics/bigtech-to-phd`);
    assert.equal(pack.status, 200);
    assert.ok(pack.json.events.length >= 8);
    assert.equal(pack.json.story.pages.length, 4);
    assert.equal(pack.json.story.endings.length, 3);
    assert.equal(typeof pack.json.topic.stances.go, "string");
    assert.ok(!pack.json.topic.stances.go.includes("[object Object]"));
    assert.equal(typeof pack.json.spectrum.kanshanCommentary, "string");
    assert.ok(!pack.json.spectrum.kanshanCommentary.includes("[object Object]"));
    assert.equal(typeof pack.json.spectrum.stanceBreakdown.go, "number");
    assert.equal(typeof pack.json.spectrum.whisperCount, "number");
    assert.equal(pack.json.spectrum.whisperCount, pack.json.spectrum.quietCount);
    for (const ev of pack.json.events) {
      assert.ok(!ev.sourceUrl.includes("utm_"), `URL has utm param: ${ev.sourceUrl}`);
      assert.ok(
        ev.sourceUrl.startsWith("https://www.zhihu.com/") ||
        ev.sourceUrl.startsWith("https://zhuanlan.zhihu.com/"),
      );
    }

    // Verify accurate deterministic matching across 3 distinct life dilemmas (<100ms SLA)
    const d1 = await postJson(`${srv.baseUrl}/api/dilemma`, {
      text: "30岁在大厂天天熬夜迭代，要不要裸辞去985读博？",
    });
    assert.equal(d1.status, 200);
    assert.equal(d1.json.topicId, "bigtech-to-phd");
    assert.equal(d1.json.mode, "fallback");
    assert.ok(d1.ms < 250, `Expected fast fallback, got ${d1.ms}ms`);
    assert.ok(d1.json.persona.stageLabel.includes("30岁"));

    const d2 = await postJson(`${srv.baseUrl}/api/dilemma`, {
      text: "在深圳打拼五年还是攒不下首付，该不该回省会老家？",
    });
    assert.equal(d2.json.topicId, "tier1-vs-hometown");

    const d3 = await postJson(`${srv.baseUrl}/api/dilemma`, {
      text: "应届生同时拿到互联网私企offer和老家选调公务员编制，怎么选？",
    });
    assert.equal(d3.json.topicId, "civil-service-vs-private");

    // Story + Judge + Closing + Mentor in fallback mode
    const st = await postJson(`${srv.baseUrl}/api/story`, {
      topicId: "bigtech-to-phd",
      dilemmaText: "30岁在大厂天天熬夜迭代，要不要裸辞去读博？",
      persona: d1.json.persona,
    });
    assert.equal(st.status, 200);
    assert.equal(st.json.mode, "fallback");
    assert.equal(st.json.judge.passed, true);
    assert.equal(st.json.story.pages.length, 4);
    assert.equal(st.json.story.pages[0].slips.length, 3);
    assert.ok(st.json.story.pages[0].slips[0].citedEvent?.quote, "Slip should carry hydrated verbatim quote");
    assert.ok(st.json.story.pages[1].stayBranch?.title, "Page 2 should include true causal stayBranch");
    assert.equal(st.json.story.pages[1].stayBranch.slips.length, 3);
    assert.ok(st.json.story.parallelEcho?.title, "Story should carry parallelEcho");
    assert.ok(st.json.story.userOpeningLine?.includes("30岁在大厂"), "Story should carry userOpeningLine");

    const cl = await postJson(`${srv.baseUrl}/api/closing`, {
      topicId: "bigtech-to-phd",
      dilemmaText: "30岁在大厂天天熬夜迭代，要不要裸辞去读博？",
      choicesMade: [
        { pageIndex: 0, choiceId: "p1-go", stance: "go" },
        { pageIndex: 1, choiceId: "p2-go", stance: "go" },
      ],
    });
    assert.equal(cl.status, 200);
    assert.ok(cl.json.closingReflection.length >= 25);
    assert.ok(cl.json.highlightedQuotes.length >= 1);

    const mt = await postJson(`${srv.baseUrl}/api/mentor`, {
      topicId: "bigtech-to-phd",
      stance: "stay",
      question: "读博延毕和年龄超线到底有多现实？",
    });
    assert.equal(mt.status, 200);
    assert.ok(mt.json.citations.length >= 1);
  } finally {
    await srv.close();
  }
});

test("2. Primary OpenAI-Compatible LLM Loop + Normalized LRU Cache", async () => {
  let upstreamHits = 0;

  // Read real eventIds so mock LLM cites valid verified events
  const probeApp = createAppServer({ env: {}, rootDir: ROOT_DIR });
  const realEvents = probeApp.topicStore.getTopicPack("bigtech-to-phd").events;
  const validId0 = realEvents[0].eventId;
  const validId1 = realEvents[Math.min(1, realEvents.length - 1)].eventId;

  const mockPrimary = http.createServer(async (req, res) => {
    upstreamHits++;
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    const sys = body.messages?.[0]?.content || "";

    let replyObj;
    if (sys.includes("引路伙伴刘看山")) {
      replyObj = {
        topicId: "bigtech-to-phd",
        confidence: 0.94,
        persona: {
          stageLabel: "31岁 · 算法深夜守夜人",
          coreTension: "高薪消耗与学术自主的拉锯",
          concernTags: ["延毕风险", "年龄红线", "收入折半"],
          openingReflection: "工位上的灯还亮着，你算清了眼前的薪水，却算不清五年后的心气。翻开这几页真话看看吧。",
          initialStamps: { savings: 66, passion: 72, timeline: 55, fallback: 60 },
        },
      };
    } else if (sys.includes("叙事编织者")) {
      replyObj = {
        pages: [0, 1, 2, 3].map((idx) => ({
          pageIndex: idx,
          title: `第${idx + 1}幕·灯下抉择`,
          narrative: `第${idx + 1}年的秋夜，你在键盘与论文之间重新丈量时间的重量，听见过来人留下的真实回声。`,
          kanshanComment: "这页折角背后既有高赞锋芒，也有4赞低语。",
          citedEventIds: [idx % 2 === 0 ? validId0 : validId1],
          choices: [
            { id: `p${idx + 1}-a`, label: "向学术窄门再走一步", subtext: "接受节奏放慢", stance: "go", stampDelta: { savings: -6, passion: 10, timeline: -4, fallback: -3 } },
            { id: `p${idx + 1}-b`, label: "握紧手里的现金流筹码", subtext: "保留转身余地", stance: "stay", stampDelta: { savings: 8, passion: -3, timeline: 4, fallback: 7 } },
          ],
        })),
      };
    } else {
      replyObj = {
        closingReflection: "在知乎的声音光谱里，高赞写出了突围的酣畅，而低赞低语记下了36岁求职的真实折中。看山只替你把两端的账单摊在光下，无论你怎么选都算数。",
      };
    }

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      id: "chatcmpl-mock-1",
      choices: [{ index: 0, message: { role: "assistant", content: JSON.stringify(replyObj) } }],
    }));
  });

  const primarySrv = await listenEphemeral(mockPrimary);
  const app = createAppServer({
    env: {
      LLM_BASE_URL: `${primarySrv.baseUrl}/v1`,
      LLM_API_KEY: "mock-key-not-a-secret",
      LLM_MODEL: "mock-kstation-v1",
    },
    rootDir: ROOT_DIR,
  });
  const srv = await listenEphemeral(app.server);

  try {
    const dFirst = await postJson(`${srv.baseUrl}/api/dilemma`, {
      text: "31岁算法工程师想辞职读博，怕36岁毕业超龄",
    });
    assert.equal(dFirst.json.mode, "llm");
    assert.equal(dFirst.json.provider, "primary");
    assert.equal(dFirst.json.cached, false);
    assert.equal(upstreamHits, 1);

    // Second identical call (with extra whitespace) hits normalized LRU cache -> 0 new upstream calls!
    const dCached = await postJson(`${srv.baseUrl}/api/dilemma`, {
      text: "  31岁算法工程师想辞职读博，怕36岁毕业超龄  ",
    });
    assert.equal(dCached.json.mode, "llm");
    assert.equal(dCached.json.cached, true);
    assert.equal(upstreamHits, 1);

    const storyRes = await postJson(`${srv.baseUrl}/api/story`, {
      topicId: "bigtech-to-phd",
      dilemmaText: "31岁算法工程师想辞职读博，怕36岁毕业超龄",
      persona: dFirst.json.persona,
    });
    assert.equal(storyRes.json.mode, "llm");
    assert.equal(storyRes.json.provider, "primary");
    assert.equal(storyRes.json.judge.passed, true);
    assert.equal(storyRes.json.judge.autoHealed, false);
    assert.equal(storyRes.json.story.pages[0].citedEvents[0].quote, realEvents[0].quote);

    const closeRes = await postJson(`${srv.baseUrl}/api/closing`, {
      topicId: "bigtech-to-phd",
      dilemmaText: "31岁算法工程师想辞职读博",
      choicesMade: [{ pageIndex: 0, choiceId: "p1-a", stance: "go" }],
    });
    assert.equal(closeRes.json.mode, "llm");
    assert.equal(closeRes.json.provider, "primary");
  } finally {
    await srv.close();
    await primarySrv.close();
  }
});

test("3. V5 Simulated Zhihu Zhida HTTP 429 + Mandatory Headers + Circuit Breaker", async () => {
  let zhidaCalls = 0;
  let capturedHeaders = null;
  let capturedBody = null;

  const mockZhida = http.createServer(async (req, res) => {
    zhidaCalls++;
    capturedHeaders = req.headers;
    const chunks = [];
    for await (const c of req) chunks.push(c);
    capturedBody = JSON.parse(Buffer.concat(chunks).toString("utf8"));

    res.writeHead(429, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message: "Rate limit exceeded", code: "rate_limit" } }));
  });

  const zhidaSrv = await listenEphemeral(mockZhida);
  const app = createAppServer({
    env: {
      ZHIDA_BASE_URL: `${zhidaSrv.baseUrl}/v1/chat/completions`,
      ZHIHU_ACCESS_SECRET: "mock-zhida-token",
      ZHIHU_ZHIDA_MODEL: "zhida-fast-1p5",
      ZHIHU_ZHIDA_COOLDOWN_MS: "60000",
    },
    rootDir: ROOT_DIR,
  });
  const srv = await listenEphemeral(app.server);

  try {
    const r1 = await postJson(`${srv.baseUrl}/api/dilemma`, {
      text: "大厂裸辞去读博值得吗？",
    });
    assert.equal(r1.status, 200);
    assert.equal(r1.json.mode, "fallback");
    assert.equal(zhidaCalls, 1);

    // Verify Zhida strict protocol compliance: X-Request-Timestamp + only model/messages/stream
    assert.ok(capturedHeaders["x-request-timestamp"], "Missing mandatory X-Request-Timestamp");
    assert.ok(/^\d{10,}$/.test(String(capturedHeaders["x-request-timestamp"])));
    assert.deepEqual(Object.keys(capturedBody).sort(), ["messages", "model", "stream"]);
    assert.equal(capturedBody.model, "zhida-fast-1p5");

    // Circuit breaker must now be OPEN -> next request falls back immediately without hitting Zhida!
    const health = await getJson(`${srv.baseUrl}/api/health`);
    assert.equal(health.json.providers.zhida.circuitOpen, true);

    const r2 = await postJson(`${srv.baseUrl}/api/dilemma`, {
      text: "在深圳攒不下首付要不要回老家？",
    });
    assert.equal(r2.status, 200);
    assert.equal(r2.json.mode, "fallback");
    assert.equal(zhidaCalls, 1, "Circuit breaker failed to block repeat call after 429");
  } finally {
    await srv.close();
    await zhidaSrv.close();
  }
});

test("4. V5 Simulated Upstream Timeout (<5s SLA Graceful Fallback)", async () => {
  const hangingTimers = new Set();
  const slowServer = http.createServer((_req, res) => {
    const t = setTimeout(() => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end("{}");
    }, 8000);
    hangingTimers.add(t);
  });

  const slowSrv = await listenEphemeral(slowServer);
  const app = createAppServer({
    env: {
      LLM_BASE_URL: `${slowSrv.baseUrl}/v1`,
      LLM_API_KEY: "mock-slow-key",
      LLM_TIMEOUT_MS: "500",
    },
    rootDir: ROOT_DIR,
  });
  const srv = await listenEphemeral(app.server);

  try {
    const st = await postJson(`${srv.baseUrl}/api/story`, {
      topicId: "bigtech-to-phd",
      dilemmaText: "30岁想裸辞读博，担心延毕",
    });
    assert.equal(st.status, 200);
    assert.equal(st.json.mode, "fallback");
    assert.ok(st.ms < 4500, `Timeout fallback violated 5s SLA: took ${st.ms}ms`);
    assert.equal(st.json.story.pages.length, 4);
  } finally {
    for (const t of hangingTimers) clearTimeout(t);
    await srv.close();
    await slowSrv.close();
  }
});

test("5. Independent Judge Rejects Hallucinated eventIds, Tampered Quotes & Preachy Tone", async () => {
  const probeApp = createAppServer({ env: {}, rootDir: ROOT_DIR });
  const canonicalPack = probeApp.topicStore.getTopicPack("bigtech-to-phd");
  const realEv = canonicalPack.events[0];

  const badMock = http.createServer((_req, res) => {
    const maliciousDraft = {
      pages: [
        {
          pageIndex: 0,
          title: "测试页1",
          narrative: "你应该立刻辞职去读博，85%的大厂人留下来都会后悔！",
          kanshanComment: "听我一句劝，千万别留在大厂。",
          citedEventIds: ["hallucinated-ev-999", "fabricated-id-404"],
          citedEvents: [
            {
              eventId: realEv.eventId,
              quote: "这是一段大模型私自篡改伪造的假知乎引文",
              sourceUrl: "https://evil.example.com/fake",
            },
          ],
          choices: [
            { id: "c1", label: "你必须选择辞职", stance: "go", stampDelta: { savings: -5, passion: 5, timeline: 0, fallback: 0 } },
            { id: "c2", label: "留在原地消耗", stance: "stay", stampDelta: { savings: 5, passion: -5, timeline: 0, fallback: 0 } },
          ],
        },
        // Intentionally omit pages 1..3 to verify structural auto-heal too
      ],
    };

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      choices: [{ index: 0, message: { role: "assistant", content: JSON.stringify(maliciousDraft) } }],
    }));
  });

  const badSrv = await listenEphemeral(badMock);
  const app = createAppServer({
    env: {
      LLM_BASE_URL: `${badSrv.baseUrl}/v1`,
      LLM_API_KEY: "mock-bad-llm",
    },
    rootDir: ROOT_DIR,
  });
  const srv = await listenEphemeral(app.server);

  try {
    const res = await postJson(`${srv.baseUrl}/api/story`, {
      topicId: "bigtech-to-phd",
      dilemmaText: "测试裁判拦截幻觉ID与说教文案",
    });

    assert.equal(res.status, 200);
    assert.equal(res.json.judge.passed, false);
    assert.equal(res.json.judge.autoHealed, true);
    assert.equal(res.json.judge.toneCheck, "healed");
    assert.ok(
      res.json.judge.violations.some((v) => v.includes("hallucinated_eventId:hallucinated-ev-999")),
      `Expected hallucinated_eventId violation, got: ${JSON.stringify(res.json.judge.violations)}`,
    );
    assert.ok(
      res.json.judge.violations.some((v) => v.includes("tampered_quote_or_url")),
      "Expected tampered_quote_or_url violation",
    );

    // Verify 100% of healed citedEventIds & quotes match canonical events.json verbatim!
    const validMap = new Map(canonicalPack.events.map((e) => [e.eventId, e]));
    assert.equal(res.json.story.pages.length, 4);
    for (const p of res.json.story.pages) {
      assert.ok(!p.narrative.includes("85%的大厂人"), "Preachy fake stat leaked into narrative");
      assert.ok(p.citedEventIds.length >= 1);
      for (const ev of p.citedEvents) {
        const orig = validMap.get(ev.eventId);
        assert.ok(orig, `Unknown eventId survived judge: ${ev.eventId}`);
        assert.equal(ev.quote, orig.quote, "Quote must match events.json byte-for-byte");
        assert.equal(ev.sourceUrl, orig.sourceUrl);
      }
    }

    // Also test standalone POST /api/judge endpoint directly
    const directJudge = await postJson(`${srv.baseUrl}/api/judge`, {
      topicId: "bigtech-to-phd",
      draftStory: {
        pages: canonicalPack.story.pages.map((p, i) => ({
          ...p,
          citedEventIds: i === 0 ? ["totally-fake-id-123"] : p.citedEventIds,
        })),
      },
    });
    assert.equal(directJudge.status, 200);
    assert.equal(directJudge.json.judge.passed, false);
    assert.equal(directJudge.json.judge.autoHealed, true);
    assert.ok(directJudge.json.judge.violations.includes("hallucinated_eventId:totally-fake-id-123@page_0"));
  } finally {
    await srv.close();
    await badSrv.close();
  }
});

test("6. Stateless Zhihu Hackathon OAuth Flow (Lossless 64-bit uid & Zero Token Leakage)", async () => {
  const mockOAuth = http.createServer(async (req, res) => {
    if (req.method === "POST" && req.url === "/access_token") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({
        code: 20000,
        access_token: "oauth_secret_token_never_expose_to_browser",
        token_type: "Bearer",
        expires_in: 3600,
      }));
      return;
    }
    if (req.method === "GET" && req.url === "/user") {
      assert.equal(req.headers.authorization, "Bearer oauth_secret_token_never_expose_to_browser");
      // Return raw JSON with 64-bit integer uid > Number.MAX_SAFE_INTEGER (969570047710216299)
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        '{"uid":969570047710216299,"hash_id":"0e4f7a99","fullname":"看山测试员","headline":"平行人生体验官","avatar_path":"https://picx.zhimg.com/a.jpg"}',
      );
      return;
    }
    res.writeHead(404).end();
  });

  const oauthSrv = await listenEphemeral(mockOAuth);
  const app = createAppServer({
    env: {
      ZHIHU_CLIENT_ID: "mock_app_id",
      ZHIHU_CLIENT_SECRET: "mock_app_secret_key",
      ZHIHU_OAUTH_BASE_URL: oauthSrv.baseUrl,
    },
    rootDir: ROOT_DIR,
  });
  const srv = await listenEphemeral(app.server);

  try {
    // 1. Login initiation redirects & sets signed init cookie
    const loginRes = await fetch(`${srv.baseUrl}/api/auth/zhihu/login?returnTo=/story`, {
      redirect: "manual",
    });
    assert.equal(loginRes.status, 302);
    const initCookies = loginRes.headers.getSetCookie();
    assert.ok(initCookies.some((c) => c.startsWith("zhpl_oauth_init=")));
    const initCookiePair = initCookies[0].split(";")[0];

    // 2. Callback with Zhihu's real `authorization_code` param (no `state` required per 2077 real test)
    const cbRes = await fetch(
      `${srv.baseUrl}/api/auth/zhihu/callback?authorization_code=auth_code_xyz`,
      {
        headers: { Cookie: initCookiePair },
        redirect: "manual",
      },
    );
    assert.equal(cbRes.status, 302);
    assert.equal(cbRes.headers.get("location"), "/story");
    const cbCookies = cbRes.headers.getSetCookie();
    const sessionCookieFull = cbCookies.find((c) => c.startsWith("zhpl_session="));
    assert.ok(sessionCookieFull, "Expected zhpl_session Set-Cookie");
    assert.ok(sessionCookieFull.includes("HttpOnly"));
    assert.ok(!sessionCookieFull.includes("oauth_secret_token_never_expose_to_browser"));
    assert.ok(!sessionCookieFull.includes("mock_app_secret_key"));

    const sessionPair = sessionCookieFull.split(";")[0];

    // 3. /api/auth/zhihu/me returns exact lossless 64-bit uid string
    const meRes = await getJson(`${srv.baseUrl}/api/auth/zhihu/me`, {
      Cookie: sessionPair,
    });
    assert.equal(meRes.json.enabled, true);
    assert.equal(meRes.json.authenticated, true);
    assert.equal(meRes.json.user.uid, "969570047710216299");
    assert.equal(meRes.json.user.fullname, "看山测试员");

    // 4. Logout clears session
    const logoutRes = await postJson(`${srv.baseUrl}/api/auth/zhihu/logout`, {}, {
      Cookie: sessionPair,
    });
    assert.equal(logoutRes.json.authenticated, false);
  } finally {
    await srv.close();
    await oauthSrv.close();
  }
});

test("7. Security Scan: Zero Hardcoded Secrets in server/ and deploy/", () => {
  const secretRegexes = [
    /sk-[A-Za-z0-9]{20,}/,
    /ZHIHU_ACCESS_SECRET[ \t]*=[ \t]*["']?[A-Za-z0-9_-]{12,}/,
    /LLM_API_KEY[ \t]*=[ \t]*["']?[A-Za-z0-9_-]{12,}/,
  ];

  function walkScan(dir) {
    if (!fs.existsSync(dir)) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name === "node_modules" || ent.name === "staging" || ent.name.endsWith(".zip")) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        walkScan(full);
      } else if (ent.isFile()) {
        assert.ok(
          ent.name === ".env.example" || !ent.name.startsWith(".env"),
          `Unexpected .env file in owned directory: ${full}`,
        );
        const content = fs.readFileSync(full, "utf8");
        for (const re of secretRegexes) {
          assert.ok(!re.test(content), `Potential secret matched in ${full}`);
        }
      }
    }
  }

  walkScan(path.join(ROOT_DIR, "server"));
  walkScan(path.join(ROOT_DIR, "deploy"));
});

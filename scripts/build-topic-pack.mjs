#!/usr/bin/env node
// Resilient Serial Batch Topic-Pack Pipeline for 《如果当初 · 知乎平行人生》
// Features:
//   - Preserves data/raw/*.json untouched (strictly read-only).
//   - Cached supplementary zhihu-cli search (data/curated/.search-cache/<topicId>.json) -> >=30 corpus items.
//   - Disk-cached LLM extraction (data/curated/.cache/<contentId>.json) so re-runs cost 0 quota.
//   - Strict serial execution (concurrency = 1, >=2.7s spacing, exp backoff + jitter on 429/5xx).
//   - Deterministic verbatim quote gate + exact raw-slice snapping (100% shipped verbatim rate).
//   - Outputs topics/<topicId>/{topic,corpus,events,story,spectrum,assets,scorecard}.json + topics/index.json.
//
// Usage:
//   NODE_USE_ENV_PROXY=1 node scripts/build-topic-pack.mjs <topicId|all> [--max-extract N] [--model zhida-fast-1p5] [--offline-only]

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
  STAGES,
  SCENE_CATALOG,
  TOPIC_CONFIGS,
} from "./lib/topic-configs.mjs";
import {
  norm,
  matchAndSnapQuote,
  cleanZhihuUrl,
  isValidCleanZhihuUrl,
} from "./lib/text-norm.mjs";
import { validateTopicPack } from "./validate-pack.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const RAW_DIR = path.join(ROOT, "data", "raw");
const CURATED_DIR = path.join(ROOT, "data", "curated");
const LLM_CACHE_DIR = path.join(CURATED_DIR, ".cache");
const SEARCH_CACHE_DIR = path.join(CURATED_DIR, ".search-cache");
const TOPICS_DIR = path.join(ROOT, "topics");

const CLI_BIN =
  process.env.ZHIHU_CLI_BIN ||
  path.join(process.env.HOME || "/home/chenfeng", ".local/share/zhihu-cli/current/zhihu-cli");

const CACHE_VERSION = 2;
const MIN_REQUEST_SPACING_MS = 6500;
let lastHttpFinishTime = 0;

fs.mkdirSync(LLM_CACHE_DIR, { recursive: true });
fs.mkdirSync(SEARCH_CACHE_DIR, { recursive: true });
fs.mkdirSync(TOPICS_DIR, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function cleanTitle(rawTitle) {
  return String(rawTitle || "")
    .replace(/\s*-\s*知乎\s*$/, "")
    .trim();
}

function cleanAuthorBadge(item) {
  const raw = String(item.AuthorBadgeText || item.Headline || "").replace(/\s+/g, " ").trim();
  if (!raw) return "知乎亲历答主";
  return raw.length > 36 ? raw.slice(0, 35) + "…" : raw;
}

function normalizeCorpusItem(rawItem, origin) {
  const sourceUrl = cleanZhihuUrl(rawItem.Url || rawItem.sourceUrl || "");
  const contentId = String(rawItem.ContentID || rawItem.contentId || "").trim();
  const contentText = String(rawItem.ContentText || rawItem.contentText || "").trim();
  return {
    contentId,
    ContentID: contentId,
    title: cleanTitle(rawItem.Title || rawItem.title || ""),
    contentType: rawItem.ContentType || rawItem.contentType || "Answer",
    sourceUrl,
    votes: Number(rawItem.VoteUpCount ?? rawItem.votes ?? 0),
    commentCount: Number(rawItem.CommentCount ?? rawItem.commentCount ?? 0),
    authorName: String(rawItem.AuthorName || rawItem.authorName || "匿名用户").trim() || "匿名用户",
    authorBadge: cleanAuthorBadge(rawItem),
    createTime: Number(rawItem.CreateTime ?? rawItem.createTime ?? 0),
    editTime: Number(rawItem.EditTime ?? rawItem.editTime ?? 0),
    query: String(rawItem._query || rawItem.query || ""),
    origin,
    ContentText: contentText,
  };
}

function fetchSupplementaryItems(config, { offlineOnly = false } = {}) {
  const queries = config.supplementaryQueries || [];
  if (!queries.length) return [];
  const cacheFile = path.join(SEARCH_CACHE_DIR, `${config.id}.json`);
  if (fs.existsSync(cacheFile)) {
    const cached = JSON.parse(fs.readFileSync(cacheFile, "utf8"));
    if (Array.isArray(cached.items) && cached.items.length > 0) {
      return cached.items;
    }
  }
  if (offlineOnly || !process.env.ZHIHU_ACCESS_SECRET) {
    return [];
  }

  const collected = [];
  for (const query of queries) {
    try {
      const stdout = execFileSync(
        CLI_BIN,
        ["search", "zhihu", "--query", query, "--count", "10", "--timeout", "30s"],
        { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
      );
      const parsed = JSON.parse(stdout);
      const list =
        parsed?.Data?.Items ||
        parsed?.data?.items ||
        parsed?.data?.results ||
        parsed?.items ||
        [];
      for (const it of list) {
        collected.push({ ...it, _query: query });
      }
      console.log(`  [search] "${query}" -> ${list.length} items`);
    } catch (err) {
      console.warn(`  [search-warn] "${query}" failed: ${(err?.message || "").slice(0, 120)}`);
    }
  }

  if (collected.length > 0) {
    fs.writeFileSync(
      cacheFile,
      JSON.stringify({ topicId: config.id, fetchedAt: new Date().toISOString(), items: collected }, null, 2) + "\n"
    );
  }
  return collected;
}

function buildCorpus(config, { offlineOnly = false } = {}) {
  const rawFile = path.join(RAW_DIR, `${config.id}.json`);
  if (!fs.existsSync(rawFile)) {
    throw new Error(`Missing read-only input data/raw/${config.id}.json`);
  }
  const rawData = JSON.parse(fs.readFileSync(rawFile, "utf8"));
  const suppRaw = fetchSupplementaryItems(config, { offlineOnly });

  const seenIds = new Set();
  const seenUrls = new Set();
  const items = [];

  const tryAdd = (rawIt, origin) => {
    const item = normalizeCorpusItem(rawIt, origin);
    if (!item.contentId || !item.ContentText || item.ContentText.length < 40) return;
    if (!isValidCleanZhihuUrl(item.sourceUrl)) return;
    if (seenIds.has(item.contentId) || seenUrls.has(item.sourceUrl)) return;
    seenIds.add(item.contentId);
    seenUrls.add(item.sourceUrl);
    items.push(item);
  };

  for (const it of rawData.items || []) tryAdd(it, "raw");
  for (const it of suppRaw) tryAdd(it, "supplementary");

  return {
    topicId: config.id,
    title: config.title,
    subtitle: config.subtitle,
    generatedAt: new Date().toISOString(),
    count: items.length,
    items,
  };
}

function buildExtractionPrompt(config, item) {
  return `你是严谨的纪实信息抽取器。下面是一篇关于「${config.title}」的知乎真实回答或文章。
请抽取文中作者亲历、观察或转述的具体人生事件与切身权衡（最多 4 条；若全文纯属空泛口号毫无具体内容，返回 {"answerStance":"mixed","events":[]}）。

请根据每条事件内容所体现的倾向标注 stance（"go" | "stay" | "mixed"）：
- "go"：${config.extractionRubric.goDesc}
- "stay"：${config.extractionRubric.stayDesc}
- "mixed"：${config.extractionRubric.mixedDesc}

【逐字引用铁律（违反将被程序直接丢弃）】：
1. quote 必须是从下方【原文】同一自然段内直接 Ctrl+C 逐字复制的连续原句（12～55 字）。
2. 严禁修改任何一个字、严禁改动标点、严禁用省略号拼接不相邻的句子！拿不准时宁可少抽，绝不改写一字。
3. stage 只能取这 5 个精确值之一："决定前" | "第1年" | "第2-3年" | "毕业/结局" | "之后"。
4. title 控制在 12 字以内，凝练点明事件。

严格只输出 JSON 对象，不要任何解释、不要 markdown 代码块：
{"answerStance":"go|stay|mixed","events":[{"stage":"决定前|第1年|第2-3年|毕业/结局|之后","stance":"go|stay|mixed","sentiment":"positive|neutral|negative","kind":"experience|opinion","title":"不超过12字","quote":"原文中连续逐字复制的一句话"}]}

【原文】：
${item.ContentText}`;
}

function parseJsonObject(text) {
  const cleaned = String(text || "")
    .replace(/^```(json)?/im, "")
    .replace(/```\s*$/m, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end < 0 || end <= start) {
    throw new Error("No JSON object found in response");
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function callZhidaSerial(prompt, model) {
  const secret = process.env.ZHIHU_ACCESS_SECRET;
  if (!secret) {
    throw new Error("ZHIHU_ACCESS_SECRET is not set in environment (run: source ~/.config/zhihu-cli/env)");
  }

  const maxAttempts = 5;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const elapsed = Date.now() - lastHttpFinishTime;
    if (lastHttpFinishTime > 0 && elapsed < MIN_REQUEST_SPACING_MS) {
      await sleep(MIN_REQUEST_SPACING_MS - elapsed);
    }

    const t0 = Date.now();
    let res;
    let body = {};
    try {
      res = await fetch("https://developer.zhihu.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${secret}`,
          "X-Request-Timestamp": String(Math.floor(Date.now() / 1000)),
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          stream: false,
        }),
      });
      body = await res.json().catch(() => ({}));
    } catch (netErr) {
      lastHttpFinishTime = Date.now();
      const backoff = 4500 * Math.pow(2, attempt) + Math.floor(Math.random() * 1500);
      console.warn(`  [net-retry ${attempt + 1}/${maxAttempts}] ${netErr.message} -> sleeping ${backoff}ms`);
      await sleep(backoff);
      continue;
    }

    lastHttpFinishTime = Date.now();
    const latencyMs = lastHttpFinishTime - t0;

    if (res.status === 200 && body?.choices?.[0]?.message?.content) {
      return {
        status: 200,
        latencyMs,
        content: body.choices[0].message.content,
      };
    }

    if (res.status === 429 || res.status >= 500) {
      const base = res.status === 429 ? 20000 : 6000;
      const backoff = Math.round(base * Math.pow(1.65, attempt) + Math.random() * 2500);
      console.warn(`  [http-${res.status} retry ${attempt + 1}/${maxAttempts}] sleeping ${backoff}ms`);
      await sleep(backoff);
      continue;
    }

    return {
      status: res.status,
      latencyMs,
      content: "",
      errorMsg: String(body?.message || body?.error?.message || `HTTP_${res.status}`).slice(0, 160),
    };
  }

  return { status: 429, latencyMs: 0, content: "", errorMsg: "Exhausted retries" };
}

function getCachePath(contentId) {
  const safeId = String(contentId).replace(/[^a-zA-Z0-9_-]/g, "_");
  return path.join(LLM_CACHE_DIR, `${safeId}.json`);
}

async function extractItemWithCache(config, item, model, { offlineOnly = false } = {}) {
  const cachePath = getCachePath(item.contentId);
  if (fs.existsSync(cachePath)) {
    try {
      const cached = JSON.parse(fs.readFileSync(cachePath, "utf8"));
      if (cached && cached.cacheVersion === CACHE_VERSION && Array.isArray(cached.events)) {
        return { ...cached, fromCache: true, latencyMs: 0 };
      }
    } catch {
      // Fall through to re-extract on corrupt cache
    }
  }

  if (offlineOnly) {
    return null;
  }

  const prompt = buildExtractionPrompt(config, item);
  const resp = await callZhidaSerial(prompt, model);
  if (resp.status !== 200 || !resp.content) {
    console.warn(`  [extract-fail] ${item.contentId} status=${resp.status} ${resp.errorMsg || ""}`);
    return { error: true, status: resp.status, latencyMs: resp.latencyMs };
  }

  let parsed;
  try {
    parsed = parseJsonObject(resp.content);
  } catch (e) {
    console.warn(`  [json-fail] ${item.contentId}: ${e.message}`);
    return { error: true, jsonFail: true, latencyMs: resp.latencyMs };
  }

  const record = {
    cacheVersion: CACHE_VERSION,
    topicId: config.id,
    contentId: item.contentId,
    model,
    extractedAt: new Date().toISOString(),
    answerStance: ["go", "stay", "mixed"].includes(parsed.answerStance)
      ? parsed.answerStance
      : ["go", "stay", "mixed"].includes(parsed.stance)
      ? parsed.stance
      : "mixed",
    events: Array.isArray(parsed.events) ? parsed.events : [],
  };

  fs.writeFileSync(cachePath, JSON.stringify(record, null, 2) + "\n");
  return { ...record, fromCache: false, latencyMs: resp.latencyMs };
}

function rankCorpusForExtraction(items) {
  // Prioritize:
  //   1. Already disk-cached items (0ms, 0 quota)
  //   2. Original data/raw items first (preserving low-vote whispers + high-vote anchors)
  //   3. Rich supplementary items (preferring positive/go-query variety)
  return [...items]
    .filter((it) => it.ContentText.length >= 90)
    .sort((a, b) => {
      const aCached = fs.existsSync(getCachePath(a.contentId)) ? 1 : 0;
      const bCached = fs.existsSync(getCachePath(b.contentId)) ? 1 : 0;
      if (aCached !== bCached) return bCached - aCached;

      const aRaw = a.origin === "raw" ? 1 : 0;
      const bRaw = b.origin === "raw" ? 1 : 0;
      if (aRaw !== bRaw) return bRaw - aRaw;

      const aHigh = a.votes >= 50 ? 1 : 0;
      const bHigh = b.votes >= 50 ? 1 : 0;
      if (aHigh !== bHigh) return bHigh - aHigh;

      return Math.min(b.ContentText.length, 1000) - Math.min(a.ContentText.length, 1000);
    });
}

function sanitizeStage(stage) {
  if (STAGES.includes(stage)) return stage;
  const s = String(stage || "");
  if (s.includes("决定") || s.includes("前") || s.includes("备考")) return "决定前";
  if (s.includes("1") || s.includes("一") || s.includes("初")) return "第1年";
  if (s.includes("2") || s.includes("3") || s.includes("中")) return "第2-3年";
  if (s.includes("毕业") || s.includes("结局") || s.includes("上岸") || s.includes("4") || s.includes("5"))
    return "毕业/结局";
  return "之后";
}

async function extractEventsForTopic(config, corpus, { model, maxExtractOverride, offlineOnly }) {
  if (!config.playable) {
    return null;
  }

  const ranked = rankCorpusForExtraction(corpus.items);
  const initialBudget = maxExtractOverride ?? config.maxExtractItems ?? 20;
  const minStanceTarget = config.tier === "flagship" ? 0.26 : 0.25;
  const minEventsTarget = config.tier === "flagship" ? 20 : 14;

  let rawExtractedTotal = 0;
  let rawGatePassed = 0;
  let droppedFailedCount = 0;
  let cacheHits = 0;
  let apiCalls = 0;
  let httpFails = 0;
  let jsonFails = 0;
  const latencies = [];

  const passedEvents = [];
  const seenQuoteNorms = new Set();

  const processItem = async (item) => {
    const res = await extractItemWithCache(config, item, model, { offlineOnly });
    if (!res) return;
    if (res.error) {
      if (res.jsonFail) jsonFails++;
      else httpFails++;
      return;
    }
    if (res.fromCache) cacheHits++;
    else {
      apiCalls++;
      latencies.push(res.latencyMs);
    }

    for (const rawEv of res.events || []) {
      rawExtractedTotal++;
      const snap = matchAndSnapQuote(item.ContentText, rawEv.quote);
      if (!snap.ok) {
        droppedFailedCount++;
        console.log(`  [quote-drop] ${item.contentId}: "${String(rawEv.quote || "").slice(0, 40)}"`);
        continue;
      }
      rawGatePassed++;
      const qNorm = norm(snap.snapped);
      if (seenQuoteNorms.has(qNorm)) continue;
      seenQuoteNorms.add(qNorm);

      const evStance = ["go", "stay", "mixed"].includes(rawEv.stance)
        ? rawEv.stance
        : res.answerStance || "mixed";
      const sentiment = ["positive", "neutral", "negative"].includes(rawEv.sentiment)
        ? rawEv.sentiment
        : "neutral";
      const kind = ["experience", "opinion"].includes(rawEv.kind) ? rawEv.kind : "experience";
      const title = String(rawEv.title || config.title).trim().slice(0, 16) || "真实切面";

      passedEvents.push({
        contentId: item.contentId,
        sourceUrl: item.sourceUrl,
        questionTitle: item.title,
        authorName: item.authorName,
        authorBadge: item.authorBadge,
        votes: item.votes,
        stage: sanitizeStage(rawEv.stage),
        stance: evStance,
        sentiment,
        kind,
        title,
        quote: snap.snapped,
      });
    }
    if (!res.fromCache) {
      console.log(
        `  [api] ${item.contentId} (votes=${item.votes}) -> +${(res.events || []).length} raw events in ${res.latencyMs}ms`
      );
    }
  };

  let idx = 0;
  for (; idx < Math.min(initialBudget, ranked.length); idx++) {
    await processItem(ranked[idx]);
  }

  // Adaptive top-up if stance balance or stage coverage needs a few more items
  const needsTopUp = () => {
    if (passedEvents.length < minEventsTarget) return true;
    const n = Math.max(passedEvents.length, 1);
    const goR = passedEvents.filter((e) => e.stance === "go").length / n;
    const stayR = passedEvents.filter((e) => e.stance === "stay").length / n;
    const stagesCov = new Set(passedEvents.map((e) => e.stage)).size;
    return goR < minStanceTarget || stayR < minStanceTarget || stagesCov < 4;
  };

  let extraUsed = 0;
  while (idx < ranked.length && extraUsed < 8 && needsTopUp()) {
    await processItem(ranked[idx]);
    idx++;
    extraUsed++;
  }

  // Balanced selection if one stance exceeds 60% while the other has plenty of events (>=6),
  // ensuring clean >=25% representation for both stances without fabricating anything:
  let selectedEvents = [...passedEvents];
  const rebalanceIfNeeded = () => {
    const minReq = config.tier === "flagship" ? 18 : 13;
    while (selectedEvents.length > minReq) {
      const goCount = selectedEvents.filter((e) => e.stance === "go").length;
      const stayCount = selectedEvents.filter((e) => e.stance === "stay").length;
      if (
        goCount / selectedEvents.length >= minStanceTarget &&
        stayCount / selectedEvents.length >= minStanceTarget
      ) {
        break;
      }
      const minority = goCount <= stayCount ? "go" : "stay";
      if ((minority === "go" ? goCount : stayCount) < 4) break;
      const stageFreq = {};
      for (const e of selectedEvents) stageFreq[e.stage] = (stageFreq[e.stage] || 0) + 1;
      const cidFreq = {};
      for (const e of selectedEvents) cidFreq[e.contentId] = (cidFreq[e.contentId] || 0) + 1;

      // First try removing excess "mixed" events, then majority events from multi-event answers
      let removableIdx = selectedEvents.findIndex(
        (e) =>
          e.stance === "mixed" &&
          e.votes < 50 &&
          stageFreq[e.stage] > 2
      );
      if (removableIdx === -1) {
        removableIdx = selectedEvents.findIndex(
          (e) =>
            e.stance !== minority &&
            e.votes < 50 &&
            stageFreq[e.stage] > 2 &&
            cidFreq[e.contentId] > 1
        );
      }
      if (removableIdx === -1) break;
      selectedEvents.splice(removableIdx, 1);
    }
  };
  rebalanceIfNeeded();

  // Assign deterministic eventIds
  const finalizedEvents = selectedEvents.map((ev, i) => ({
    eventId: `${config.id}-ev-${String(i + 1).padStart(2, "0")}`,
    ...ev,
  }));

  latencies.sort((a, b) => a - b);
  const rawGatePassRate =
    rawExtractedTotal > 0 ? +(rawGatePassed / rawExtractedTotal).toFixed(4) : 1;

  return {
    topicId: config.id,
    model,
    generatedAt: new Date().toISOString(),
    count: finalizedEvents.length,
    extractionStats: {
      itemsEvaluated: idx,
      cacheHits,
      apiCalls,
      httpFails,
      jsonFails,
      latencyP50Ms: latencies.length ? latencies[latencies.length >> 1] : null,
      latencyP90Ms: latencies.length ? latencies[Math.floor(latencies.length * 0.9)] : null,
      rawExtractedTotal,
      rawGatePassed,
      droppedFailedCount,
      rawGatePassRate,
    },
    events: finalizedEvents,
  };
}

function buildStoryGraph(config, eventsFile) {
  const events = eventsFile.events;
  const byId = new Map(events.map((e) => [e.eventId, e]));
  const usedPrimary = new Set();

  const pickBest = ({ preferredStages = [], stance = null, preferHighVote = false, preferLowVote = false, allowReuse = false }) => {
    const candidates = events.filter((e) => {
      if (!allowReuse && usedPrimary.has(e.eventId)) return false;
      if (stance && e.stance !== stance) return false;
      return true;
    });
    const pool = candidates.length ? candidates : events.filter((e) => !stance || e.stance === stance);
    const finalPool = pool.length ? pool : events;

    const scored = finalPool.map((e) => {
      let score = 0;
      if (preferredStages.includes(e.stage)) score += 30;
      if (stance && e.stance === stance) score += 20;
      if (e.kind === "experience") score += 8;
      if (preferHighVote && e.votes >= 50) score += 25 + Math.min(20, Math.log10(e.votes + 1) * 5);
      if (preferLowVote && e.votes <= 15) score += 25;
      if (!usedPrimary.has(e.eventId)) score += 12;
      return { e, score };
    });
    scored.sort((a, b) => b.score - a.score);
    const chosen = scored[0]?.e || events[0];
    if (chosen) usedPrimary.add(chosen.eventId);
    return chosen;
  };

  const bp = config.storyBlueprint;
  const pages = bp.pages.map((p, idx) => {
    const stagePrefs =
      idx === 3 ? ["毕业/结局", "之后"] : [p.stage];

    // Pick 1 go voice, 1 stay voice, and ensure page 0 gets a high-vote (>=50) voice while page 2 gets a low-vote (<=15) whisper!
    const goEv = pickBest({
      preferredStages: stagePrefs,
      stance: "go",
      preferHighVote: idx === 0,
    });
    const stayEv = pickBest({
      preferredStages: stagePrefs,
      stance: "stay",
      preferLowVote: idx === 2 || idx === 1,
    });
    const contrastEv = pickBest({
      preferredStages: stagePrefs,
      stance: null,
      preferHighVote: idx === 1 && goEv.votes < 50 && stayEv.votes < 50,
      preferLowVote: idx !== 1 && goEv.votes > 20 && stayEv.votes > 20,
      allowReuse: true,
    });

    const pageIds = Array.from(
      new Set([goEv?.eventId, stayEv?.eventId, contrastEv?.eventId].filter(Boolean))
    );
    // Guarantee at least 2 distinct events per page
    if (pageIds.length < 2) {
      for (const fallbackEv of events) {
        if (!pageIds.includes(fallbackEv.eventId)) {
          pageIds.push(fallbackEv.eventId);
          if (pageIds.length >= 2) break;
        }
      }
    }

    const choices = p.choices.map((ch) => {
      const primary = ch.stance === "go" ? goEv : stayEv;
      const secondary = pickBest({
        preferredStages: stagePrefs,
        stance: ch.stance,
        allowReuse: true,
      });
      const cIds = Array.from(new Set([primary?.eventId, secondary?.eventId].filter(Boolean)));
      return {
        ...ch,
        citedEventIds: cIds.length ? cIds : [pageIds[0]],
      };
    });

    return {
      pageIndex: p.pageIndex,
      id: p.id,
      stage: p.stage,
      title: p.title,
      cardKind: p.cardKind,
      sceneTag: p.sceneTag,
      narrative: p.narrative,
      kanshanComment: p.kanshanComment,
      citedEventIds: pageIds,
      citedEvents: pageIds.map((id) => byId.get(id)).filter(Boolean),
      choices,
    };
  });

  // Ensure across all 4 pages at least one >=50 vote event and one <=20 vote event are cited
  const allPageIds = new Set(pages.flatMap((p) => p.citedEventIds));
  const hasHigh = [...allPageIds].some((id) => (byId.get(id)?.votes ?? 0) >= 50);
  const hasLow = [...allPageIds].some((id) => (byId.get(id)?.votes ?? 0) <= 20);
  if (!hasHigh) {
    const highEv = events.find((e) => e.votes >= 50);
    if (highEv && !pages[0].citedEventIds.includes(highEv.eventId)) {
      pages[0].citedEventIds.unshift(highEv.eventId);
      pages[0].citedEvents = pages[0].citedEventIds.map((id) => byId.get(id)).filter(Boolean);
    }
  }
  if (!hasLow) {
    const lowEv = events.find((e) => e.votes <= 20);
    if (lowEv && !pages[2].citedEventIds.includes(lowEv.eventId)) {
      pages[2].citedEventIds.push(lowEv.eventId);
      pages[2].citedEvents = pages[2].citedEventIds.map((id) => byId.get(id)).filter(Boolean);
    }
  }

  const endings = bp.endings.map((end) => {
    const e1 = pickBest({
      preferredStages: ["毕业/结局", "之后"],
      stance: end.stance === "mixed" ? null : end.stance,
      allowReuse: true,
    });
    const e2 = pickBest({
      preferredStages: ["决定前", "第2-3年", "之后"],
      stance: end.stance,
      preferLowVote: end.stance === "stay",
      preferHighVote: end.stance === "go",
      allowReuse: true,
    });
    const eIds = Array.from(new Set([e1?.eventId, e2?.eventId].filter(Boolean)));
    if (!eIds.length && events[0]) eIds.push(events[0].eventId);
    return {
      id: end.id,
      stance: end.stance,
      title: end.title,
      subtitle: end.subtitle,
      narrative: end.narrative,
      sceneTag: end.sceneTag,
      kanshanNote: end.kanshanNote,
      closingQuoteEventId: eIds[0],
      citedEventIds: eIds,
      citedEvents: eIds.map((id) => byId.get(id)).filter(Boolean),
      matchRule: end.matchRule,
    };
  });

  return {
    topicId: config.id,
    version: "1.0.0",
    stampLabels: {
      savings: "底气",
      passion: "心气",
      timeline: "时序",
      fallback: "退路",
    },
    initialStamps: config.initialStamps,
    pages,
    endings,
  };
}

function buildSpectrum(config, corpus, eventsFile) {
  const events = eventsFile.events;
  const sorted = [...events].sort((a, b) => a.votes - b.votes || a.eventId.localeCompare(b.eventId));
  const n = sorted.length;
  const votes = sorted.map((e) => e.votes);
  const minVotes = votes[0] ?? 0;
  const medianVotes = votes[n >> 1] ?? 0;
  const p90Votes = votes[Math.min(n - 1, Math.floor(n * 0.9))] ?? 0;
  const maxVotes = votes[n - 1] ?? 0;

  const whisperEvents = sorted.filter((e) => e.votes <= 15);
  const highVoteEvents = [...sorted].filter((e) => e.votes >= 50).sort((a, b) => b.votes - a.votes);

  // Pick diverse quiet whispers & high-vote survivors
  const seenWhisperCids = new Set();
  const quietWhispers = [];
  for (const ev of whisperEvents) {
    if (seenWhisperCids.has(ev.contentId)) continue;
    seenWhisperCids.add(ev.contentId);
    quietWhispers.push(ev);
    if (quietWhispers.length >= 4) break;
  }
  if (quietWhispers.length < 3) {
    for (const ev of whisperEvents) {
      if (!quietWhispers.some((q) => q.eventId === ev.eventId)) quietWhispers.push(ev);
      if (quietWhispers.length >= 3) break;
    }
  }

  const seenHighCids = new Set();
  const highVoteSurvivors = [];
  for (const ev of highVoteEvents) {
    if (seenHighCids.has(ev.contentId)) continue;
    seenHighCids.add(ev.contentId);
    highVoteSurvivors.push(ev);
    if (highVoteSurvivors.length >= 3) break;
  }
  if (highVoteSurvivors.length === 0 && sorted.length > 0) {
    highVoteSurvivors.push(sorted[sorted.length - 1]);
  }

  const goCount = events.filter((e) => e.stance === "go").length;
  const stayCount = events.filter((e) => e.stance === "stay").length;
  const mixedCount = events.filter((e) => e.stance === "mixed").length;
  const denom = Math.max(n, 1);

  const distribution = sorted.map((ev, idx) => ({
    ...ev,
    rank: idx + 1,
    percentile: n > 1 ? +(idx / (n - 1)).toFixed(3) : 0.5,
    band: ev.votes >= 50 ? "survivor" : ev.votes <= 15 ? "whisper" : "mid",
  }));

  const whisperPct = Math.round((whisperEvents.length / denom) * 100);
  const survivorEvents100 = sorted.filter((e) => e.votes >= 100);
  const methodologyNote = `基于知乎开放检索收集的 ${corpus.count} 篇真实问答与文章（经逐字子串门禁核验提取 ${n} 条亲历切面），按点赞排成声音光谱，不代表全量人群统计比例。`;
  const kanshanText = `在这 ${n} 条逐字核验的真实声音里，最高赞达到 ${maxVotes} 赞，点赞中位数为 ${medianVotes} 赞，其中 ${whisperEvents.length} 条（约 ${whisperPct}%）来自 15 赞以下的安静角落。高赞回答往往凝结了破局者的表达，而几赞的低语里藏着日常琐碎、折损与真实的体温。`;

  const points = [...sorted]
    .sort((a, b) => b.votes - a.votes)
    .map((ev) => ({
      eventId: ev.eventId,
      title: ev.title,
      quote: ev.quote,
      authorName: ev.authorName,
      authorBadge: ev.authorBadge,
      votes: ev.votes,
      stance: ev.stance,
      stage: ev.stage,
      sourceUrl: ev.sourceUrl,
      tier: ev.votes >= 100 ? "survivor" : ev.votes <= 15 ? "whisper" : "mid",
    }));

  return {
    topicId: config.id,
    title: `${config.title} · 声音光谱`,
    honestDisclaimer: methodologyNote,
    methodologyNote,
    corpusCount: corpus.count,
    totalEvents: n,
    minVotes,
    medianVotes,
    p90Votes,
    maxVotes,
    whisperThreshold: 15,
    whisperCount: whisperEvents.length,
    whisperRatio: +(whisperEvents.length / denom).toFixed(3),
    survivorCount: survivorEvents100.length,
    highVoteCount: highVoteEvents.length,
    stanceCounts: {
      go: goCount,
      stay: stayCount,
      mixed: mixedCount,
    },
    stanceBreakdown: {
      go: goCount,
      stay: stayCount,
      mixed: mixedCount,
    },
    stanceRatios: {
      go: +(goCount / denom).toFixed(3),
      stay: +(stayCount / denom).toFixed(3),
      mixed: +(mixedCount / denom).toFixed(3),
    },
    kanshanCommentary: kanshanText,
    kanshanInsight: kanshanText,
    kanshanCommentaryMeta: {
      principle: "只评判证据，不评判选择",
      headline: `最高 ${maxVotes} 赞的光亮与 ${whisperEvents.length} 条低赞低语`,
      observation: kanshanText,
      closingNote: "把两端的声音都听见，再去写你自己的那一页，就已经赢过了盲从。",
    },
    highVoteSurvivors,
    quietWhispers,
    points,
    distribution,
  };
}

function buildAssets(config, story) {
  const bind = (tag) => SCENE_CATALOG[tag] || SCENE_CATALOG["cover-ginkgo"];
  const pageTags = story.pages.map((p) => p.sceneTag);
  const endingsMap = Object.fromEntries(story.endings.map((e) => [e.id, e.sceneTag]));
  const pageBindings = story.pages.map((p) => ({
    pageId: p.id,
    pageIndex: p.pageIndex,
    ...bind(p.sceneTag),
  }));
  const endingBindings = story.endings.map((e) => ({
    endingId: e.id,
    stance: e.stance,
    ...bind(e.sceneTag),
  }));
  const scenes = Object.fromEntries(config.sceneTags.map((t) => [t, bind(t)]));

  return {
    topicId: config.id,
    paperTexture: "art/paper-texture.png",
    characterAsset: "art/liukanshan-placeholder.svg",
    cover: config.coverScene,
    pages: pageTags,
    endings: endingsMap,
    flowClips: {
      "cover-ginkgo": "/flow/cover-ginkgo.mp4",
      "office-rain": "/flow/office-rain.mp4",
      "ending-morning": "/flow/ending-morning.mp4",
    },
    coverBinding: bind(config.coverScene),
    pageBindings,
    endingBindings,
    scenes,
  };
}

function writeTopicPackFiles(config, { corpus, eventsFile, story, spectrum, assets }) {
  const packDir = path.join(TOPICS_DIR, config.id);
  fs.mkdirSync(packDir, { recursive: true });

  const topicMeta = {
    id: config.id,
    tier: config.tier,
    playable: config.playable,
    title: config.title,
    subtitle: config.subtitle,
    tags: config.tags,
    keywords: config.keywords,
    sampleDilemmas: config.sampleDilemmas,
    stances: config.stances,
    initialStamps: config.initialStamps,
    coverScene: config.coverScene,
    sceneTags: config.sceneTags,
  };

  fs.writeFileSync(path.join(packDir, "topic.json"), JSON.stringify(topicMeta, null, 2) + "\n");
  fs.writeFileSync(path.join(packDir, "corpus.json"), JSON.stringify(corpus, null, 2) + "\n");

  if (config.playable && eventsFile && story && spectrum && assets) {
    fs.writeFileSync(path.join(packDir, "events.json"), JSON.stringify(eventsFile, null, 2) + "\n");
    fs.writeFileSync(path.join(packDir, "story.json"), JSON.stringify(story, null, 2) + "\n");
    fs.writeFileSync(path.join(packDir, "spectrum.json"), JSON.stringify(spectrum, null, 2) + "\n");
    fs.writeFileSync(path.join(packDir, "assets.json"), JSON.stringify(assets, null, 2) + "\n");

    // Also mirror curated events & metrics in data/curated/ for compatibility
    fs.writeFileSync(
      path.join(CURATED_DIR, `${config.id}.events.json`),
      JSON.stringify(eventsFile, null, 2) + "\n"
    );
    fs.writeFileSync(
      path.join(CURATED_DIR, `${config.id}.metrics.json`),
      JSON.stringify(eventsFile.extractionStats, null, 2) + "\n"
    );
  }

  const scorecard = validateTopicPack(config.id, { writeScorecard: true });
  return scorecard;
}

export function rebuildTopicsIndex() {
  const orderedIds = [
    "bigtech-to-phd",
    "tier1-vs-hometown",
    "civil-service-vs-private",
    "pivot-to-ai",
    "study-abroad-vs-domestic",
  ];
  const entries = [];
  for (const id of orderedIds) {
    const packDir = path.join(TOPICS_DIR, id);
    if (!fs.existsSync(path.join(packDir, "topic.json"))) continue;
    const topic = JSON.parse(fs.readFileSync(path.join(packDir, "topic.json"), "utf8"));
    const scorecard = JSON.parse(fs.readFileSync(path.join(packDir, "scorecard.json"), "utf8"));
    entries.push({
      id: topic.id,
      tier: topic.tier,
      playable: topic.playable,
      title: topic.title,
      subtitle: topic.subtitle,
      tags: topic.tags,
      stances: topic.stances,
      coverScene: topic.coverScene,
      sceneTags: topic.sceneTags,
      sampleDilemmas: topic.sampleDilemmas,
      eventCount: scorecard.gates.G1.shippedEventsCount || 0,
      corpusCount: scorecard.gates.G0.corpusCount || 0,
      scorecard: {
        topicId: topic.id,
        tier: topic.tier,
        overallPass: scorecard.overallPass,
        passedAll: scorecard.overallPass,
        gates: scorecard.gates,
        corpusCount: scorecard.gates.G0.corpusCount,
        eventCount: scorecard.gates.G1.shippedEventsCount || 0,
        rawGatePassRate: scorecard.gates.G1.rawGatePassRate,
        shippedVerbatimRate: scorecard.gates.G1.shippedVerbatimRate,
        stanceRatios: scorecard.gates.G1.stanceRatios,
        medianVotes: scorecard.gates.G0.medianVotes,
        maxVotes: scorecard.gates.G0.maxVotes,
      },
    });
  }

  const indexObj = {
    version: "1.0.0",
    generatedAt: new Date().toISOString(),
    topics: entries,
  };
  fs.writeFileSync(path.join(TOPICS_DIR, "index.json"), JSON.stringify(indexObj, null, 2) + "\n");
  return indexObj;
}

async function runOneTopic(topicId, opts) {
  const config = TOPIC_CONFIGS[topicId];
  if (!config) {
    throw new Error(`Unknown topicId "${topicId}". Available: ${Object.keys(TOPIC_CONFIGS).join(", ")}`);
  }
  console.log(`\n=== Building Topic Pack: ${config.id} (${config.tier}) ===`);
  const corpus = buildCorpus(config, { offlineOnly: opts.offlineOnly });
  console.log(`  [corpus] ${corpus.count} deduplicated items`);

  let eventsFile = null;
  let story = null;
  let spectrum = null;
  let assets = null;

  if (config.playable) {
    eventsFile = await extractEventsForTopic(config, corpus, opts);
    console.log(
      `  [events] shipped=${eventsFile.count}, rawPass=${eventsFile.extractionStats.rawGatePassed}/${eventsFile.extractionStats.rawExtractedTotal} (${eventsFile.extractionStats.rawGatePassRate}), apiCalls=${eventsFile.extractionStats.apiCalls}, cacheHits=${eventsFile.extractionStats.cacheHits}`
    );
    story = buildStoryGraph(config, eventsFile);
    spectrum = buildSpectrum(config, corpus, eventsFile);
    assets = buildAssets(config, story);
  }

  const scorecard = writeTopicPackFiles(config, { corpus, eventsFile, story, spectrum, assets });
  console.log(
    `  [scorecard] overallPass=${scorecard.overallPass} | G0=${scorecard.gates.G0.pass} G1=${scorecard.gates.G1.pass} G2=${scorecard.gates.G2.pass} G3=${scorecard.gates.G3.pass}`
  );
  if (!scorecard.overallPass) {
    console.error("  [scorecard-details]", JSON.stringify(scorecard.gates, null, 2));
  }
  return scorecard;
}

// CLI entrypoint
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  let target = "bigtech-to-phd";
  let model = "zhida-fast-1p5";
  let maxExtractOverride = undefined;
  let offlineOnly = false;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--model" && args[i + 1]) {
      model = args[++i];
    } else if (a === "--max-extract" && args[i + 1]) {
      maxExtractOverride = Number(args[++i]);
    } else if (a === "--offline-only") {
      offlineOnly = true;
    } else if (!a.startsWith("--")) {
      target = a;
    }
  }

  const ids =
    target === "all"
      ? [
          "bigtech-to-phd",
          "tier1-vs-hometown",
          "civil-service-vs-private",
          "pivot-to-ai",
          "study-abroad-vs-domestic",
        ]
      : target.split(",").map((s) => s.trim());

  let failed = false;
  for (const id of ids) {
    const sc = await runOneTopic(id, { model, maxExtractOverride, offlineOnly });
    if (!sc.overallPass) failed = true;
  }

  const idx = rebuildTopicsIndex();
  console.log(`\nUpdated topics/index.json with ${idx.topics.length} topics.`);
  if (failed) process.exit(1);
}

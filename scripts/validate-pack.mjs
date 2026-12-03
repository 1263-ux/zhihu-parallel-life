#!/usr/bin/env node
// Deterministic Topic Pack Validator (Gates G0, G1, G2, G3 + Index Audit).
// Usage:
//   node scripts/validate-pack.mjs                      # validate all topics + topics/index.json
//   node scripts/validate-pack.mjs <topicId> [--write]  # validate single topic (optionally write scorecard.json)

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { STAGES, VALID_SCENE_TAGS } from "./lib/topic-configs.mjs";
import {
  norm,
  isValidCleanZhihuUrl,
  extractQuestionOrArticleKey,
} from "./lib/text-norm.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const TOPICS_DIR = path.join(ROOT, "topics");
const RAW_DIR = path.join(ROOT, "data", "raw");

const PREACHY_PATTERNS = [
  /你必须选/,
  /唯一正确的(选择|路|答案)/,
  /正确答案只有/,
  /千万别(去|选|辞职|考公|回老家)/,
  /注定(失败|后悔|完蛋)/,
  /一定会后悔一辈子/,
  /愚蠢的(选择|决定)/,
  /听我的准没错/,
  /只有傻子才/,
];

const FAKE_POPULATION_PATTERNS = [
  /全网\s*\d+(\.\d+)?%\s*的人/,
  /大数据(统计|显示).{0,10}\d+(\.\d+)?%/,
  /全国有\s*\d+(\.\d+)?%\s*的(博士|程序员|应届生|北漂)/,
  /人群普查显示/,
];

const FABRICATED_ATTRIBUTION_PATTERNS = [
  /某位?答主原话写道[：:]\s*[“"『]/,
  /知乎热评第一说[：:]\s*[“"『]/,
];

function readJsonSafe(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function resolveEndingForGoCount(endings, goCount) {
  for (const end of endings) {
    if (end.matchRule) {
      const { minGoChoices, maxGoChoices } = end.matchRule;
      if (goCount >= minGoChoices && goCount <= maxGoChoices) return end;
    }
  }
  if (goCount >= 3) return endings.find((e) => e.stance === "go") || endings[0];
  if (goCount <= 1) return endings.find((e) => e.stance === "stay") || endings[endings.length - 1];
  return endings.find((e) => e.stance === "mixed") || endings[1] || endings[0];
}

export function validateTopicPack(topicId, { writeScorecard = false } = {}) {
  const packDir = path.join(TOPICS_DIR, topicId);
  const topicJson = readJsonSafe(path.join(packDir, "topic.json"));
  const corpusJson = readJsonSafe(path.join(packDir, "corpus.json"));
  const rawJson = readJsonSafe(path.join(RAW_DIR, `${topicId}.json`));

  if (!topicJson || !corpusJson) {
    throw new Error(`Missing topic.json or corpus.json in topics/${topicId}`);
  }

  const tier = topicJson.tier || "light";
  const isPlayable = tier === "flagship" || tier === "light";

  // ---------------- G0: Corpus Gate ----------------
  const corpusItems = Array.isArray(corpusJson) ? corpusJson : corpusJson.items || [];
  const minCorpusRequired = tier === "flagship" ? 30 : 20;
  const seenIds = new Set();
  const seenUrls = new Set();
  let dupCount = 0;
  for (const it of corpusItems) {
    const cid = String(it.contentId || it.ContentID || "");
    const u = String(it.sourceUrl || "");
    if (!cid || seenIds.has(cid) || (u && seenUrls.has(u))) dupCount++;
    seenIds.add(cid);
    if (u) seenUrls.add(u);
  }
  const distinctSources = new Set(
    corpusItems.map((it) => extractQuestionOrArticleKey(it.sourceUrl || it.Url || "")).filter(Boolean)
  ).size;
  const votesArr = corpusItems.map((it) => Number(it.votes ?? it.VoteUpCount ?? 0)).sort((a, b) => a - b);
  const lowVoteLe20Count = votesArr.filter((v) => v <= 20).length;
  const highVoteGe50Count = votesArr.filter((v) => v >= 50).length;

  const g0Details = [];
  if (corpusItems.length < minCorpusRequired) {
    g0Details.push(`corpusCount ${corpusItems.length} < required ${minCorpusRequired}`);
  }
  if (distinctSources < 3) {
    g0Details.push(`distinctSources ${distinctSources} < 3`);
  }
  if (lowVoteLe20Count < 1) {
    g0Details.push(`no low-vote (<=20) items found`);
  }
  if (highVoteGe50Count < 1) {
    g0Details.push(`no high-vote (>=50) items found`);
  }
  if (dupCount > 0) {
    g0Details.push(`found ${dupCount} duplicate items in corpus.json`);
  }
  const g0Pass = g0Details.length === 0;

  // Map corpus & raw items by contentId for G1 check
  const corpusTextById = new Map();
  for (const it of corpusItems) {
    const cid = String(it.contentId || it.ContentID || "");
    const txt = String(it.ContentText || it.contentText || "");
    if (cid) corpusTextById.set(cid, txt);
  }
  const rawTextById = new Map();
  if (rawJson && Array.isArray(rawJson.items)) {
    for (const it of rawJson.items) {
      if (it.ContentID) rawTextById.set(String(it.ContentID), String(it.ContentText || ""));
    }
  }

  // ---------------- G1: Quote & Coverage Gate ----------------
  let g1Report = {
    pass: null,
    rawExtractedTotal: 0,
    rawGatePassed: 0,
    rawGatePassRate: null,
    shippedEventsCount: 0,
    shippedVerbatimRate: null,
    shippedLiteralSubstringRate: null,
    stagesCovered: 0,
    stageCounts: {},
    stanceCounts: { go: 0, stay: 0, mixed: 0 },
    stanceRatios: { go: 0, stay: 0, mixed: 0 },
    details: [],
  };

  let eventsList = [];
  const eventsById = new Map();

  if (isPlayable) {
    const eventsJson = readJsonSafe(path.join(packDir, "events.json"));
    const g1Details = [];
    if (!eventsJson) {
      g1Details.push("missing events.json");
    } else {
      eventsList = Array.isArray(eventsJson) ? eventsJson : eventsJson.events || [];
      const stats = eventsJson.extractionStats || {};
      const rawTotal = Number(stats.rawExtractedTotal ?? eventsList.length);
      const rawPassed = Number(stats.rawGatePassed ?? eventsList.length);
      const rawRate = rawTotal > 0 ? +(rawPassed / rawTotal).toFixed(4) : 0;

      if (rawRate < 0.95) {
        g1Details.push(`rawGatePassRate ${rawRate} < 0.95`);
      }

      let verbatimPass = 0;
      let literalPass = 0;
      for (const ev of eventsList) {
        if (!ev.eventId || eventsById.has(ev.eventId)) {
          g1Details.push(`missing or duplicate eventId: ${ev.eventId}`);
        }
        eventsById.set(ev.eventId, ev);

        for (const reqField of [
          "eventId",
          "contentId",
          "sourceUrl",
          "authorName",
          "authorBadge",
          "stage",
          "stance",
          "sentiment",
          "kind",
          "title",
          "quote",
        ]) {
          if (ev[reqField] === undefined || ev[reqField] === null || String(ev[reqField]).trim() === "") {
            g1Details.push(`event ${ev.eventId} missing field ${reqField}`);
          }
        }
        if (!STAGES.includes(ev.stage)) {
          g1Details.push(`event ${ev.eventId} invalid stage: ${ev.stage}`);
        }
        if (!["go", "stay", "mixed"].includes(ev.stance)) {
          g1Details.push(`event ${ev.eventId} invalid stance: ${ev.stance}`);
        }
        if (!["positive", "neutral", "negative"].includes(ev.sentiment)) {
          g1Details.push(`event ${ev.eventId} invalid sentiment: ${ev.sentiment}`);
        }
        if (!["experience", "opinion"].includes(ev.kind)) {
          g1Details.push(`event ${ev.eventId} invalid kind: ${ev.kind}`);
        }

        const cid = String(ev.contentId);
        const srcText = corpusTextById.get(cid) ?? rawTextById.get(cid) ?? "";
        if (!srcText) {
          g1Details.push(`event ${ev.eventId} contentId ${cid} not found in corpus.json`);
          continue;
        }
        const okNorm = ev.quote.length >= 8 && norm(srcText).includes(norm(ev.quote));
        const okLit = ev.quote.length >= 8 && srcText.includes(ev.quote);
        if (okNorm) verbatimPass++;
        else g1Details.push(`event ${ev.eventId} FAILED verbatim normalized quote check: "${ev.quote}"`);
        if (okLit) literalPass++;

        // If item also exists in data/raw/<topicId>.json, ensure raw text was never mutated
        if (rawTextById.has(cid) && !norm(rawTextById.get(cid)).includes(norm(ev.quote))) {
          g1Details.push(`event ${ev.eventId} failed against original data/raw/${topicId}.json`);
        }
      }

      const minEvents = tier === "flagship" ? 16 : 12;
      if (eventsList.length < minEvents) {
        g1Details.push(`shippedEventsCount ${eventsList.length} < required ${minEvents}`);
      }
      const shippedRate = eventsList.length > 0 ? +(verbatimPass / eventsList.length).toFixed(4) : 0;
      const literalRate = eventsList.length > 0 ? +(literalPass / eventsList.length).toFixed(4) : 0;
      if (shippedRate < 1.0) {
        g1Details.push(`shippedVerbatimRate ${shippedRate} < 1.0 (must be 100% verbatim!)`);
      }

      const stageCounts = Object.fromEntries(
        STAGES.map((st) => [st, eventsList.filter((e) => e.stage === st).length])
      );
      const stagesCovered = Object.values(stageCounts).filter((c) => c > 0).length;
      if (stagesCovered < 4) {
        g1Details.push(`stagesCovered ${stagesCovered} < 4`);
      }

      const stanceCounts = {
        go: eventsList.filter((e) => e.stance === "go").length,
        stay: eventsList.filter((e) => e.stance === "stay").length,
        mixed: eventsList.filter((e) => e.stance === "mixed").length,
      };
      const n = Math.max(eventsList.length, 1);
      const stanceRatios = {
        go: +(stanceCounts.go / n).toFixed(3),
        stay: +(stanceCounts.stay / n).toFixed(3),
        mixed: +(stanceCounts.mixed / n).toFixed(3),
      };
      const minStanceRatio = tier === "flagship" ? 0.25 : 0.20;
      if (stanceRatios.go < minStanceRatio) {
        g1Details.push(`go stance ratio ${stanceRatios.go} < ${minStanceRatio}`);
      }
      if (stanceRatios.stay < minStanceRatio) {
        g1Details.push(`stay stance ratio ${stanceRatios.stay} < ${minStanceRatio}`);
      }

      g1Report = {
        pass: g1Details.length === 0,
        rawExtractedTotal: rawTotal,
        rawGatePassed: rawPassed,
        rawGatePassRate: rawRate,
        shippedEventsCount: eventsList.length,
        shippedVerbatimRate: shippedRate,
        shippedLiteralSubstringRate: literalRate,
        stagesCovered,
        stageCounts,
        stanceCounts,
        stanceRatios,
        details: g1Details,
      };
    }
  }

  // ---------------- G2: Story, Spectrum, Assets & Independent Judge Gate ----------------
  let g2Report = {
    pass: null,
    pageCount: 0,
    choicesPerPage: [],
    trajectoriesSimulated: 0,
    reachableEndingsCount: 0,
    reachablePathsByEnding: {},
    allCitedEventsExist: false,
    citesBothHighAndLowVotes: false,
    judgeZeroFabricatedQuotes: false,
    judgeZeroPreachyVerdicts: false,
    spectrumValid: false,
    assetsValid: false,
    judgeViolations: [],
    details: [],
  };

  if (isPlayable) {
    const storyJson = readJsonSafe(path.join(packDir, "story.json"));
    const spectrumJson = readJsonSafe(path.join(packDir, "spectrum.json"));
    const assetsJson = readJsonSafe(path.join(packDir, "assets.json"));
    const g2Details = [];
    const judgeViolations = [];

    if (!storyJson) {
      g2Details.push("missing story.json");
    } else {
      const pages = storyJson.pages || [];
      const endings = storyJson.endings || [];
      if (pages.length !== 4) g2Details.push(`expected 4 pages, got ${pages.length}`);
      if (endings.length !== 3) g2Details.push(`expected 3 endings, got ${endings.length}`);

      let allCitedExist = true;
      const allPageCitedEvents = [];

      const checkCitedArray = (ids, hydrated, ctx) => {
        if (!Array.isArray(ids) || ids.length === 0) {
          g2Details.push(`${ctx}: citedEventIds must be non-empty array`);
          allCitedExist = false;
          return;
        }
        for (const id of ids) {
          const ev = eventsById.get(id);
          if (!ev) {
            g2Details.push(`${ctx}: citedEventId "${id}" does not exist in events.json`);
            allCitedExist = false;
          } else if (ctx.startsWith("page[")) {
            allPageCitedEvents.push(ev);
          }
        }
        if (Array.isArray(hydrated)) {
          for (const hev of hydrated) {
            const orig = eventsById.get(hev.eventId);
            if (!orig || orig.quote !== hev.quote || orig.sourceUrl !== hev.sourceUrl) {
              judgeViolations.push(`${ctx}: hydrated citedEvent "${hev.eventId}" mismatches events.json`);
            }
          }
        }
      };

      const proseBlocks = [];

      pages.forEach((p, idx) => {
        if (p.pageIndex !== idx) g2Details.push(`page[${idx}] pageIndex=${p.pageIndex}`);
        if (!VALID_SCENE_TAGS.includes(p.sceneTag)) {
          g2Details.push(`page[${idx}] invalid sceneTag "${p.sceneTag}"`);
        }
        checkCitedArray(p.citedEventIds, p.citedEvents, `page[${idx}]`);
        if ((p.citedEventIds || []).length < 2) {
          g2Details.push(`page[${idx}] should cite >=2 events for 3D flip card back`);
        }
        proseBlocks.push({ ctx: `page[${idx}].narrative`, text: p.narrative || "" });
        proseBlocks.push({ ctx: `page[${idx}].kanshanComment`, text: p.kanshanComment || "" });

        const choices = p.choices || [];
        if (choices.length !== 2) {
          g2Details.push(`page[${idx}] expected 2 choices, got ${choices.length}`);
        } else {
          const stances = choices.map((c) => c.stance);
          if (!stances.includes("go") || !stances.includes("stay")) {
            g2Details.push(`page[${idx}] choices must include both "go" and "stay" stances`);
          }
          for (const ch of choices) {
            const d = ch.stampDelta || {};
            for (const k of ["savings", "passion", "timeline", "fallback"]) {
              if (typeof d[k] !== "number" || !Number.isFinite(d[k])) {
                g2Details.push(`choice ${ch.id} invalid stampDelta.${k}`);
              }
            }
            checkCitedArray(ch.citedEventIds, null, `choice[${ch.id}]`);
            proseBlocks.push({ ctx: `choice[${ch.id}].label`, text: ch.label || "" });
            proseBlocks.push({ ctx: `choice[${ch.id}].subtext`, text: ch.subtext || "" });
            proseBlocks.push({ ctx: `choice[${ch.id}].consequence`, text: ch.consequence || "" });
          }
        }

        if (Array.isArray(p.slips)) {
          if (p.slips.length !== 3) {
            g2Details.push(`page[${idx}].slips expected 3 items, got ${p.slips.length}`);
          }
          for (const s of p.slips) {
            checkCitedArray(s.citedEventId ? [s.citedEventId] : [], null, `page[${idx}].slip[${s.id}]`);
            proseBlocks.push({ ctx: `page[${idx}].slip[${s.id}].xrayNote`, text: s.xrayNote || "" });
            proseBlocks.push({ ctx: `page[${idx}].slip[${s.id}].hoverWhisper`, text: s.hoverWhisper || "" });
          }
        }

        if (p.stayBranch && typeof p.stayBranch === "object") {
          const sb = p.stayBranch;
          checkCitedArray(sb.citedEventIds, sb.citedEvents, `page[${idx}].stayBranch`);
          proseBlocks.push({ ctx: `page[${idx}].stayBranch.narrative`, text: sb.narrative || "" });
          proseBlocks.push({ ctx: `page[${idx}].stayBranch.kanshanComment`, text: sb.kanshanComment || "" });
          if (Array.isArray(sb.choices)) {
            for (const ch of sb.choices) {
              checkCitedArray(ch.citedEventIds, null, `page[${idx}].stayBranch.choice[${ch.id}]`);
              proseBlocks.push({ ctx: `page[${idx}].stayBranch.choice[${ch.id}].label`, text: ch.label || "" });
            }
          }
          if (Array.isArray(sb.slips)) {
            if (sb.slips.length !== 3) {
              g2Details.push(`page[${idx}].stayBranch.slips expected 3 items, got ${sb.slips.length}`);
            }
            for (const s of sb.slips) {
              checkCitedArray(s.citedEventId ? [s.citedEventId] : [], null, `page[${idx}].stayBranch.slip[${s.id}]`);
              proseBlocks.push({ ctx: `page[${idx}].stayBranch.slip[${s.id}].xrayNote`, text: s.xrayNote || "" });
            }
          }
        }
      });

      endings.forEach((end, idx) => {
        if (!VALID_SCENE_TAGS.includes(end.sceneTag)) {
          g2Details.push(`ending[${idx}] invalid sceneTag "${end.sceneTag}"`);
        }
        checkCitedArray(end.citedEventIds, end.citedEvents, `ending[${end.id}]`);
        if (end.closingQuoteEventId && !eventsById.has(end.closingQuoteEventId)) {
          g2Details.push(`ending[${end.id}] closingQuoteEventId "${end.closingQuoteEventId}" missing`);
          allCitedExist = false;
        }
        proseBlocks.push({ ctx: `ending[${end.id}].narrative`, text: end.narrative || "" });
        proseBlocks.push({ ctx: `ending[${end.id}].kanshanNote`, text: end.kanshanNote || "" });
      });

      const hasHighVoteCited = allPageCitedEvents.some((e) => e.votes >= 50);
      const hasLowVoteCited = allPageCitedEvents.some((e) => e.votes <= 20);
      if (!hasHighVoteCited || !hasLowVoteCited) {
        g2Details.push(
          `story pages must cite both high-vote (>=50: ${hasHighVoteCited}) and low-vote (<=20: ${hasLowVoteCited}) events`
        );
      }

      // Simulate all 2^4 = 16 trajectories
      const reachablePathsByEnding = {};
      let trajectoriesSimulated = 0;
      if (pages.length === 4 && pages.every((p) => (p.choices || []).length === 2) && endings.length === 3) {
        for (let mask = 0; mask < 16; mask++) {
          trajectoriesSimulated++;
          let goCount = 0;
          const stamps = { ...(storyJson.initialStamps || { savings: 60, passion: 60, timeline: 60, fallback: 60 }) };
          for (let pIdx = 0; pIdx < 4; pIdx++) {
            const bit = (mask >> pIdx) & 1;
            const ch = pages[pIdx].choices[bit];
            if (ch.stance === "go") goCount++;
            for (const k of ["savings", "passion", "timeline", "fallback"]) {
              stamps[k] = Math.max(0, Math.min(100, stamps[k] + (ch.stampDelta?.[k] || 0)));
            }
          }
          const resolved = resolveEndingForGoCount(endings, goCount);
          if (!resolved) {
            g2Details.push(`trajectory mask=${mask} failed to resolve an ending`);
          } else {
            reachablePathsByEnding[resolved.id] = (reachablePathsByEnding[resolved.id] || 0) + 1;
          }
        }
      }
      const reachableEndingsCount = Object.keys(reachablePathsByEnding).length;
      if (reachableEndingsCount !== 3) {
        g2Details.push(`expected 3 reachable endings across 16 paths, got ${reachableEndingsCount}`);
      }

      // Independent Narrative Judge: check fabricated attributions & preachy verdicts
      let zeroFabricated = true;
      let zeroPreachy = true;
      for (const blk of proseBlocks) {
        for (const pat of PREACHY_PATTERNS) {
          if (pat.test(blk.text)) {
            zeroPreachy = false;
            judgeViolations.push(`${blk.ctx} matched preachy pattern ${pat}`);
          }
        }
        for (const pat of FABRICATED_ATTRIBUTION_PATTERNS) {
          if (pat.test(blk.text)) {
            zeroFabricated = false;
            judgeViolations.push(`${blk.ctx} matched fabricated quote pattern ${pat}`);
          }
        }
        // Check any double-quoted speech “...” in narrative is backed by corpus/events if >= 10 chars
        const dqMatches = blk.text.match(/“([^”]{10,})”/g) || [];
        for (const dq of dqMatches) {
          const inner = dq.slice(1, -1);
          const backed = eventsList.some((ev) => norm(ev.quote).includes(norm(inner)));
          if (!backed) {
            zeroFabricated = false;
            judgeViolations.push(`${blk.ctx} contains unverified direct quote ${dq}`);
          }
        }
      }

      // Spectrum check
      let spectrumValid = false;
      if (!spectrumJson) {
        g2Details.push("missing spectrum.json");
      } else {
        const dist = spectrumJson.distribution || [];
        const sortedOk = dist.every((d, i) => i === 0 || d.votes >= dist[i - 1].votes);
        const countOk = dist.length === eventsList.length;
        const hasWhispers = Array.isArray(spectrumJson.quietWhispers) && spectrumJson.quietWhispers.length >= 1;
        const hasSurvivors = Array.isArray(spectrumJson.highVoteSurvivors) && spectrumJson.highVoteSurvivors.length >= 1;
        const commentaryStr =
          typeof spectrumJson.kanshanCommentary === "string"
            ? spectrumJson.kanshanCommentary
            : spectrumJson.kanshanCommentary?.observation || "";
        const hasCommentary = Boolean(commentaryStr);
        if (sortedOk && countOk && hasWhispers && hasSurvivors && hasCommentary) {
          spectrumValid = true;
        } else {
          g2Details.push(
            `spectrum.json invalid: sorted=${sortedOk}, count=${dist.length}/${eventsList.length}, whispers=${hasWhispers}, survivors=${hasSurvivors}`
          );
        }
        if (commentaryStr) {
          for (const pat of PREACHY_PATTERNS) {
            if (pat.test(commentaryStr)) {
              zeroPreachy = false;
              judgeViolations.push(`spectrum.kanshanCommentary matched preachy pattern ${pat}`);
            }
          }
        }
      }

      // Assets check
      let assetsValid = false;
      if (!assetsJson) {
        g2Details.push("missing assets.json");
      } else {
        const coverTag = typeof assetsJson.cover === "string" ? assetsJson.cover : assetsJson.cover?.sceneTag;
        const coverOk = VALID_SCENE_TAGS.includes(coverTag);
        const pagesOk =
          Array.isArray(assetsJson.pages) &&
          assetsJson.pages.length === 4 &&
          assetsJson.pages.every((p) => VALID_SCENE_TAGS.includes(typeof p === "string" ? p : p.sceneTag));
        const endVals = Array.isArray(assetsJson.endings)
          ? assetsJson.endings
          : assetsJson.endings && typeof assetsJson.endings === "object"
          ? Object.values(assetsJson.endings)
          : [];
        const endingsOk =
          endVals.length === 3 &&
          endVals.every((e) => VALID_SCENE_TAGS.includes(typeof e === "string" ? e : e.sceneTag));
        assetsValid = coverOk && pagesOk && endingsOk;
        if (!assetsValid) {
          g2Details.push(`assets.json invalid sceneTag mappings`);
        }
      }

      if (judgeViolations.length > 0) {
        g2Details.push(...judgeViolations);
      }

      g2Report = {
        pass: g2Details.length === 0,
        pageCount: pages.length,
        choicesPerPage: pages.map((p) => (p.choices || []).length),
        trajectoriesSimulated,
        reachableEndingsCount,
        reachablePathsByEnding,
        allCitedEventsExist: allCitedExist,
        citesBothHighAndLowVotes: hasHighVoteCited && hasLowVoteCited,
        judgeZeroFabricatedQuotes: zeroFabricated,
        judgeZeroPreachyVerdicts: zeroPreachy,
        spectrumValid,
        assetsValid,
        judgeViolations,
        details: g2Details,
      };
    }
  }

  // ---------------- G3: Compliance & Security Gate ----------------
  const g3Violations = [];
  let allUrlsValidZhihu = true;
  let zeroUtmParams = true;
  let zeroAuthorImpersonation = true;
  let zeroSecrets = true;
  let zeroFakePopulationStats = true;

  for (const it of corpusItems) {
    if (!isValidCleanZhihuUrl(it.sourceUrl)) {
      allUrlsValidZhihu = false;
      g3Violations.push(`corpus item ${it.contentId} invalid clean sourceUrl: "${it.sourceUrl}"`);
    }
  }
  for (const ev of eventsList) {
    if (!isValidCleanZhihuUrl(ev.sourceUrl)) {
      allUrlsValidZhihu = false;
      g3Violations.push(`event ${ev.eventId} invalid clean sourceUrl: "${ev.sourceUrl}"`);
    }
  }

  const authorNames = corpusItems
    .map((it) => String(it.authorName || it.AuthorName || "").trim())
    .filter((n) => n.length >= 2 && n !== "匿名用户" && n !== "知乎用户");

  const secretEnvVal = process.env.ZHIHU_ACCESS_SECRET || "";
  const packFiles = fs.readdirSync(packDir).filter((f) => f.endsWith(".json"));

  for (const fname of packFiles) {
    const rawContent = fs.readFileSync(path.join(packDir, fname), "utf8");
    if (/utm_source|utm_medium|utm_campaign|\?utm_/i.test(rawContent)) {
      zeroUtmParams = false;
      g3Violations.push(`${fname} contains utm_* tracking parameters`);
    }
    if (
      /ZHIHU_ACCESS_SECRET/.test(rawContent) ||
      /sk-[A-Za-z0-9]{16,}/.test(rawContent) ||
      /Bearer\s+[A-Za-z0-9._-]{12,}/.test(rawContent) ||
      (secretEnvVal && secretEnvVal.length >= 8 && rawContent.includes(secretEnvVal))
    ) {
      zeroSecrets = false;
      g3Violations.push(`${fname} contains potential secret or token!`);
    }
    if (fname !== "corpus.json") {
      for (const pat of FAKE_POPULATION_PATTERNS) {
        if (pat.test(rawContent)) {
          zeroFakePopulationStats = false;
          g3Violations.push(`${fname} matched fake population claim pattern ${pat}`);
        }
      }
    }
    if (fname === "story.json" || fname === "spectrum.json") {
      for (const author of authorNames) {
        if (rawContent.includes(`我是${author}`) || rawContent.includes(`本人是${author}`)) {
          zeroAuthorImpersonation = false;
          g3Violations.push(`${fname} impersonates Zhihu author "${author}"`);
        }
      }
    }
  }

  const g3Report = {
    pass: g3Violations.length === 0,
    allUrlsValidZhihu,
    zeroUtmParams,
    zeroAuthorImpersonation,
    zeroSecrets,
    zeroFakePopulationStats,
    violations: g3Violations,
  };

  const overallPass = isPlayable
    ? Boolean(g0Pass && g1Report.pass && g2Report.pass && g3Report.pass)
    : Boolean(g0Pass && g3Report.pass);

  const scorecard = {
    topicId,
    tier,
    playable: isPlayable,
    validatedAt: new Date().toISOString(),
    overallPass,
    passedAll: overallPass,
    gates: {
      G0: {
        pass: g0Pass,
        passed: g0Pass,
        corpusCount: corpusItems.length,
        minRequired: minCorpusRequired,
        distinctSources,
        distinctQuestions: distinctSources,
        lowVoteLe20Count,
        highVoteGe50Count,
        minVotes: votesArr[0] ?? 0,
        medianVotes: votesArr[votesArr.length >> 1] ?? 0,
        maxVotes: votesArr[votesArr.length - 1] ?? 0,
        details: g0Details,
      },
      G1: {
        ...g1Report,
        passed: g1Report.pass,
        verifiedEvents: g1Report.shippedEventsCount,
        passRate: g1Report.shippedVerbatimRate,
        goRatio: g1Report.stanceRatios?.go ?? 0,
        stayRatio: g1Report.stanceRatios?.stay ?? 0,
      },
      G2: {
        ...g2Report,
        passed: g2Report.pass,
        pages: g2Report.pageCount,
        reachableEndings: g2Report.reachableEndingsCount,
        judgeViolationsCount: g2Report.judgeViolations?.length ?? 0,
      },
      G3: {
        ...g3Report,
        passed: g3Report.pass,
        cleanUrls: g3Report.allUrlsValidZhihu && g3Report.zeroUtmParams,
        nonImpersonation: g3Report.zeroAuthorImpersonation,
      },
    },
  };

  if (writeScorecard) {
    fs.writeFileSync(path.join(packDir, "scorecard.json"), JSON.stringify(scorecard, null, 2) + "\n");
  }

  return scorecard;
}

export function validateIndexFile() {
  const indexPath = path.join(TOPICS_DIR, "index.json");
  const idx = readJsonSafe(indexPath);
  const errors = [];
  if (!idx || !Array.isArray(idx.topics)) {
    return { pass: false, errors: ["topics/index.json missing or invalid topics array"] };
  }
  const expectedIds = [
    "bigtech-to-phd",
    "tier1-vs-hometown",
    "civil-service-vs-private",
    "pivot-to-ai",
    "study-abroad-vs-domestic",
    "love-vs-career",
    "startup-vs-stable",
    "marriage-vs-single",
  ];
  for (const id of expectedIds) {
    if (!idx.topics.some((t) => t.id === id)) {
      errors.push(`topics/index.json missing topic "${id}"`);
    }
  }
  for (const t of idx.topics) {
    if (!["flagship", "light", "showcase"].includes(t.tier)) {
      errors.push(`topic ${t.id} invalid tier "${t.tier}"`);
    }
    if (!t.scorecard || !t.scorecard.overallPass) {
      errors.push(`topic ${t.id} scorecard.overallPass is false in index.json`);
    }
  }
  return { pass: errors.length === 0, count: idx.topics.length, errors };
}

// CLI entrypoint
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const writeFlag = args.includes("--write") || args.includes("--write-scorecard");
  const positional = args.filter((a) => !a.startsWith("--"));

  let targetIds = positional;
  if (targetIds.length === 0) {
    const idx = readJsonSafe(path.join(TOPICS_DIR, "index.json"));
    if (idx && Array.isArray(idx.topics)) {
      targetIds = idx.topics.map((t) => t.id);
    } else if (fs.existsSync(TOPICS_DIR)) {
      targetIds = fs
        .readdirSync(TOPICS_DIR, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name);
    }
  }

  if (targetIds.length === 0) {
    console.error("No topic packs found in topics/.");
    process.exit(1);
  }

  let anyFail = false;
  for (const id of targetIds) {
    const sc = validateTopicPack(id, { writeScorecard: writeFlag });
    const g = sc.gates;
    console.log(
      `[${sc.overallPass ? "PASS" : "FAIL"}] ${id} (${sc.tier}) | ` +
        `G0=${g.G0.pass}(n=${g.G0.corpusCount},src=${g.G0.distinctSources}) ` +
        `G1=${g.G1.pass ?? "n/a"}(ev=${g.G1.shippedEventsCount},rawRate=${g.G1.rawGatePassRate ?? "-"},verb=${g.G1.shippedVerbatimRate ?? "-"},stages=${g.G1.stagesCovered}/5,go=${g.G1.stanceRatios?.go ?? "-"},stay=${g.G1.stanceRatios?.stay ?? "-"}) ` +
        `G2=${g.G2.pass ?? "n/a"}(endings=${g.G2.reachableEndingsCount}/3) ` +
        `G3=${g.G3.pass}`
    );
    if (!sc.overallPass) {
      anyFail = true;
      console.error("  Gate failure details:", JSON.stringify({
        G0: g.G0.details,
        G1: g.G1.details,
        G2: g.G2.details,
        G3: g.G3.violations,
      }, null, 2));
    }
  }

  if (positional.length === 0 && fs.existsSync(path.join(TOPICS_DIR, "index.json"))) {
    const idxRes = validateIndexFile();
    console.log(`[${idxRes.pass ? "PASS" : "FAIL"}] topics/index.json (${idxRes.count || 0} topics)`);
    if (!idxRes.pass) {
      anyFail = true;
      console.error("  Index errors:", idxRes.errors);
    }
  }

  if (anyFail) process.exit(1);
}

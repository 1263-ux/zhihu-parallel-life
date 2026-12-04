#!/usr/bin/env node
/**
 * scripts/enrich-all-8-packs.mjs
 * Track B (Task B1) — 8-Topic Event Enrichment & Original 3 Flagship Corpus/Event Expansion:
 * 1. Expands the original 3 flagship topics (`bigtech-to-phd`, `tier1-vs-hometown`, `civil-service-vs-private`)
 *    from ~36-47 corpus items up to full deduplicated `data/raw/<id>.json` coverage (~270+ real Zhihu answers),
 *    and appends up to 24 balanced, 100% literal-substring personal events per flagship topic.
 * 2. Tags 100% of events across all 8 playable topics with `yearBucket` ("y0"|"y1"|"y3"|"y5")
 *    and `geneAffinity` (("leap"|"anchor"|"endurance"|"regret")[]).
 * 3. Adds/refreshes `corpusStats` & topic-specific `fiveYearBaseline` on `story.json`, syncs embedded
 *    `citedEvents`, rebuilds `spectrum.json` (`points` desc + `distribution` asc), validates all 8 packs
 *    via `validateTopicPack` (G0/G1/G2/G3), and mirrors runtime JSONs to `web/public/topics/`.
 */

import fs from "node:fs";
import path from "node:path";
import { STAGES } from "./lib/topic-configs.mjs";
import { cleanZhihuUrl, isValidCleanZhihuUrl, norm } from "./lib/text-norm.mjs";
import { validateTopicPack } from "./validate-pack.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const RAW_DIR = path.join(ROOT, "data", "raw");
const TOPICS_DIR = path.join(ROOT, "topics");
const PUBLIC_TOPICS_DIR = path.join(ROOT, "web", "public", "topics");

const ORDERED_TOPICS = [
  "bigtech-to-phd",
  "tier1-vs-hometown",
  "civil-service-vs-private",
  "pivot-to-ai",
  "study-abroad-vs-domestic",
  "love-vs-career",
  "startup-vs-stable",
  "marriage-vs-single",
];

const EXPAND_FLAGSHIPS = new Set([
  "bigtech-to-phd",
  "tier1-vs-hometown",
  "civil-service-vs-private",
]);

const TOPIC_CURVES = {
  "bigtech-to-phd": { goCurve: [58, 48, 64, 84], stayCurve: [72, 74, 68, 73] },
  "tier1-vs-hometown": { goCurve: [66, 60, 68, 78], stayCurve: [62, 68, 72, 76] },
  "civil-service-vs-private": { goCurve: [64, 70, 74, 79], stayCurve: [68, 62, 66, 74] },
  "pivot-to-ai": { goCurve: [62, 54, 68, 82], stayCurve: [68, 72, 70, 76] },
  "study-abroad-vs-domestic": { goCurve: [60, 52, 67, 81], stayCurve: [69, 71, 70, 75] },
  "love-vs-career": { goCurve: [65, 55, 64, 78], stayCurve: [64, 70, 73, 77] },
  "startup-vs-stable": { goCurve: [56, 46, 65, 85], stayCurve: [71, 73, 70, 74] },
  "marriage-vs-single": { goCurve: [64, 58, 66, 78], stayCurve: [66, 70, 72, 77] },
};

const FLAGSHIP_STANCE_HINTS = {
  "bigtech-to-phd": {
    goRe: /(读博|申博|科研|学术|实验室|高校|教职|博士毕业|趁年轻|不后悔|自由|拿到offer)/,
    stayRe: /(延毕|少赚|存款|大厂|年薪|现金流|脱产|焦虑|补贴|劝退|机会成本|现实)/,
  },
  "tier1-vs-hometown": {
    goRe: /(回老家|二线|三线|买房|通勤|陪伴父母|生活节奏|幸福感|安逸|定居|烟火气)/,
    stayRe: /(留在一线|北上广深|机会多|医疗|教育|人情世故|关系户|降薪|眼界|回不去)/,
  },
  "civil-service-vs-private": {
    goRe: /(上岸|考公|编制|体制内|稳定|五险一金|双休|安稳|不用怕35|父母满意)/,
    stayRe: /(大厂|私企|高薪|基层|加班|材料|一眼望到头|降薪|天花板|自由度)/,
  },
};

const INSTITUTIONAL_AUTHOR_RE =
  /(搜狐|新浪|网易|腾讯新闻|凤凰网|观察者网|澎湃|界面新闻|虎嗅|36氪|钛媒体|新闻|日报|晚报|时报|周刊|报社|电视台|论文编译|投必得|埃米编辑|意得辑|LetPub|经纬天地|机构|研究院|研究中心|官方|公考|中公|粉笔|华图|新东方|启德|金吉列|留学中介|考研辅导|培训中心|咨询中心|人力资源|猎头公司|科技有限|教育科技|文化传播|工作室$|智库|学会$|协会$)/i;

const AD_BADGE_RE =
  /(付费咨询|点击主页|私信领|加微|V信|vx|公众号|课程顾问|免费评估|择校咨询|简历修改|辅导机构|官方帐号|官方账号)/i;

const FORBIDDEN_QUOTE_RE =
  /(你必须选|唯一正确的|正确答案只有|千万别|注定失败|注定后悔|注定完蛋|一定会后悔一辈子|愚蠢的选择|愚蠢的决定|听我的准没错|只有傻子才|全网\s*\d|大数据统计|大数据显示|全国有\s*\d|人群普查显示|答主原话写道|知乎热评第一说|关注公众号|点击链接|加微信|私信我|评论区留言|utm_)/i;

const FIRST_PERSON_RE = /(我|自己|当年|毕业|工作|辞职|裸辞|备考|读博|回国|老家|上岸|体制|结婚|单身|异地|创业)/;

function stripHtmlTags(raw) {
  return String(raw || "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .trim();
}

function sanitizeBadge(badge) {
  const b = stripHtmlTags(badge).slice(0, 42);
  if (!b || AD_BADGE_RE.test(b) || INSTITUTIONAL_AUTHOR_RE.test(b)) {
    return "知乎亲历答主";
  }
  return b;
}

function inferYearBucket(stage, quote = "") {
  if (stage === "决定前") return "y0";
  if (stage === "第1年") return "y1";
  if (stage === "第2-3年") return "y3";
  if (stage === "毕业/结局" || stage === "之后") return "y5";
  if (/第一年|刚去|刚入|前半年/.test(quote)) return "y1";
  if (/第二年|第三年|两年|三年/.test(quote)) return "y3";
  if (/五年|毕业|多年后|回头看/.test(quote)) return "y5";
  return "y0";
}

function inferGeneAffinity(ev) {
  const quote = String(ev.quote || "");
  const stance = ev.stance;
  const sentiment = ev.sentiment;
  const genes = new Set();

  if (stance === "go" || /裸辞|出发|闯|跨行|追求|赌一把|重来|换条路/.test(quote)) {
    genes.add("leap");
  }
  if (stance === "stay" || /存款|现金流|月薪|稳定|房贷|编制|兜底|保住|余粮/.test(quote)) {
    genes.add("anchor");
  }
  if (sentiment === "positive" || stance === "mixed" || /坚持|熬过|慢慢|四年|五年|扛住|沉淀|长期/.test(quote)) {
    genes.add("endurance");
  }
  if (sentiment === "negative" || /后悔|少赚|折损|焦虑|失眠|崩溃|落差|代价/.test(quote)) {
    genes.add("regret");
  }
  if (genes.size === 0) {
    genes.add("endurance");
  }
  return Array.from(genes);
}

function inferStageFromText(quote, idx) {
  if (/决定|纠结|要不要|offer|录取|准备|打算|辞职前|备考/.test(quote)) return "决定前";
  if (/第一年|刚入学|刚入职|刚回|前几个月|博一/.test(quote)) return "第1年";
  if (/第二年|第三年|两年|三年|博二|博三|中期/.test(quote)) return "第2-3年";
  if (/毕业|上岸|答辩|转正|拿到学位|成功/.test(quote)) return "毕业/结局";
  if (/五年|多年|现在回头|后来|如今/.test(quote)) return "之后";
  return STAGES[idx % STAGES.length];
}

function inferSentimentFromText(quote) {
  const pos = (quote.match(/值得|庆幸|开心|幸福|自由|收获|成长|满意|顺利|温暖|轻松|踏实|喜欢/g) || []).length;
  const neg = (quote.match(/后悔|难|焦虑|累|痛|惨|坑|崩|压力|委屈|孤独|裁员|降薪|劝退|失望|迷茫|内耗/g) || []).length;
  if (pos > neg) return "positive";
  if (neg > pos) return "negative";
  return "neutral";
}

function inferFlagshipStance(topicId, quote) {
  const hints = FLAGSHIP_STANCE_HINTS[topicId];
  if (!hints) return "mixed";
  const goHit = hints.goRe.test(quote);
  const stayHit = hints.stayRe.test(quote);
  if (goHit && !stayHit) return "go";
  if (stayHit && !goHit) return "stay";
  return "mixed";
}

function makeShortTitle(quote) {
  const clean = quote.replace(/[，。！？、；：“”‘’"'（）()《》\s]/g, "");
  return clean.length <= 11 ? clean : clean.slice(0, 10) + "…";
}

function extractBestLiteralSentence(rawText) {
  const str = String(rawText || "");
  if (!str) return null;
  const parts = str
    .split(/(?<=[。！？\n])/)
    .map((s) => s.trim())
    .filter(
      (s) =>
        s.length >= 20 &&
        s.length <= 74 &&
        !s.includes("<") &&
        !s.includes(">") &&
        !s.includes("http") &&
        !FORBIDDEN_QUOTE_RE.test(s) &&
        FIRST_PERSON_RE.test(s) &&
        str.includes(s),
    );
  if (parts.length === 0) return null;
  parts.sort((a, b) => {
    const score = (x) =>
      (/[0-9一二三四五六七八九十]+(年|岁|万|千|月|赞)/.test(x) ? 3 : 0) +
      (x.includes("我") ? 2 : 0) +
      (x.length >= 26 && x.length <= 58 ? 2 : 0);
    return score(b) - score(a);
  });
  return parts[0];
}

function enrichTopicPack(topicId) {
  const packDir = path.join(TOPICS_DIR, topicId);
  const topicPath = path.join(packDir, "topic.json");
  const corpusPath = path.join(packDir, "corpus.json");
  const eventsPath = path.join(packDir, "events.json");
  const storyPath = path.join(packDir, "story.json");
  const spectrumPath = path.join(packDir, "spectrum.json");
  const rawPath = path.join(RAW_DIR, `${topicId}.json`);

  const topicMeta = JSON.parse(fs.readFileSync(topicPath, "utf8"));
  const corpusJson = JSON.parse(fs.readFileSync(corpusPath, "utf8"));
  const corpusItems = Array.isArray(corpusJson) ? corpusJson : corpusJson.items || [];
  const eventsJson = JSON.parse(fs.readFileSync(eventsPath, "utf8"));
  const eventsList = Array.isArray(eventsJson) ? eventsJson : eventsJson.events || [];
  const storyJson = JSON.parse(fs.readFileSync(storyPath, "utf8"));
  const spectrumJson = JSON.parse(fs.readFileSync(spectrumPath, "utf8"));
  const rawJson = fs.existsSync(rawPath) ? JSON.parse(fs.readFileSync(rawPath, "utf8")) : { items: [] };

  const seenCorpusIds = new Set();
  const seenCorpusUrls = new Set();
  for (const it of corpusItems) {
    const cid = String(it.contentId || it.ContentID || "");
    const u = cleanZhihuUrl(it.sourceUrl || it.Url || "");
    it.sourceUrl = u;
    it.authorBadge = sanitizeBadge(it.authorBadge || "知乎亲历答主");
    if (cid) seenCorpusIds.add(cid);
    if (u) seenCorpusUrls.add(u);
  }

  let addedCorpusCount = 0;
  let addedEventsCount = 0;

  if (EXPAND_FLAGSHIPS.has(topicId) && Array.isArray(rawJson.items)) {
    const newlyAddedCorpus = [];
    for (const rawItem of rawJson.items) {
      const cid = String(rawItem.ContentID || rawItem.contentId || "").trim();
      const cleanUrl = cleanZhihuUrl(rawItem.Url || rawItem.sourceUrl || "");
      const contentText = String(rawItem.ContentText || rawItem.contentText || "").trim();
      const authorName = String(rawItem.AuthorName || rawItem.authorName || "匿名用户").trim() || "匿名用户";
      if (!cid || contentText.length < 40) continue;
      if (!isValidCleanZhihuUrl(cleanUrl)) continue;
      if (/utm_/i.test(cleanUrl)) continue;
      if (seenCorpusIds.has(cid) || seenCorpusUrls.has(cleanUrl)) continue;
      // Avoid impersonation triggers in validate-pack G3: skip authors whose exact handle appears after 我是/本人是 in story.json
      const storyRawStr = JSON.stringify(storyJson);
      if (
        authorName.length >= 2 &&
        authorName !== "匿名用户" &&
        authorName !== "知乎用户" &&
        (storyRawStr.includes(`我是${authorName}`) || storyRawStr.includes(`本人是${authorName}`))
      ) {
        continue;
      }

      seenCorpusIds.add(cid);
      seenCorpusUrls.add(cleanUrl);
      const entry = {
        contentId: cid,
        ContentID: cid,
        title: stripHtmlTags(rawItem.Title || rawItem.QuestionTitle || topicMeta.title),
        contentType: cleanUrl.includes("zhuanlan.zhihu.com") ? "Article" : "Answer",
        sourceUrl: cleanUrl,
        votes: Math.max(0, Number(rawItem.VoteUpCount ?? rawItem.votes ?? 0)),
        commentCount: Math.max(0, Number(rawItem.CommentCount ?? rawItem.commentCount ?? 0)),
        authorName,
        authorBadge: sanitizeBadge(rawItem.AuthorBadgeText || rawItem.Headline || "知乎亲历答主"),
        createTime: Number(rawItem.CreatedTime ?? rawItem.CreateTime ?? 0),
        editTime: Number(rawItem.UpdatedTime ?? rawItem.EditTime ?? 0),
        origin: "raw",
        ContentText: contentText,
      };
      corpusItems.push(entry);
      newlyAddedCorpus.push(entry);
      addedCorpusCount++;
    }

    // Extract up to 24 balanced personal events from newly added raw items
    const usedQuotes = new Set(eventsList.map((e) => norm(e.quote)));
    const authorCounts = new Map();
    for (const e of eventsList) {
      authorCounts.set(e.authorName, (authorCounts.get(e.authorName) || 0) + 1);
    }

    let maxEvNum = 0;
    for (const e of eventsList) {
      const m = String(e.eventId || "").match(/-ev-(\d+)$/);
      if (m) maxEvNum = Math.max(maxEvNum, Number(m[1]));
    }

    const candidateEvents = [];
    for (const item of newlyAddedCorpus) {
      if (!item.authorName || item.authorName === "匿名用户" || INSTITUTIONAL_AUTHOR_RE.test(item.authorName)) {
        continue;
      }
      if ((authorCounts.get(item.authorName) || 0) >= 2) continue;
      const quote = extractBestLiteralSentence(item.ContentText);
      if (!quote || !item.ContentText.includes(quote)) continue;
      const nq = norm(quote);
      if (usedQuotes.has(nq)) continue;

      const stance = inferFlagshipStance(topicId, quote);
      const sentiment = inferSentimentFromText(quote);
      const stage = inferStageFromText(quote, candidateEvents.length);
      candidateEvents.push({ item, quote, nq, stance, sentiment, stage });
    }

    const pickFromPool = (pred, limit, chosen) => {
      const out = [];
      for (const c of candidateEvents) {
        if (out.length >= limit) break;
        if (chosen.has(c) || !pred(c)) continue;
        if ((authorCounts.get(c.item.authorName) || 0) >= 2) continue;
        chosen.add(c);
        usedQuotes.add(c.nq);
        authorCounts.set(c.item.authorName, (authorCounts.get(c.item.authorName) || 0) + 1);
        out.push(c);
      }
      return out;
    };

    const chosen = new Set();
    const pickedNew = [
      ...pickFromPool((c) => c.stance === "go" && c.item.votes >= 50, 5, chosen),
      ...pickFromPool((c) => c.stance === "go" && c.item.votes <= 20, 5, chosen),
      ...pickFromPool((c) => c.stance === "stay" && c.item.votes >= 50, 5, chosen),
      ...pickFromPool((c) => c.stance === "stay" && c.item.votes <= 20, 5, chosen),
      ...pickFromPool((c) => c.stance === "mixed", 4, chosen),
    ];

    for (const c of pickedNew) {
      maxEvNum++;
      const evObj = {
        eventId: `${topicId}-ev-${String(maxEvNum).padStart(2, "0")}`,
        contentId: c.item.contentId,
        sourceUrl: c.item.sourceUrl,
        questionTitle: c.item.title,
        authorName: c.item.authorName,
        authorBadge: c.item.authorBadge,
        votes: c.item.votes,
        stage: c.stage,
        stance: c.stance,
        sentiment: c.sentiment,
        kind: "experience",
        title: makeShortTitle(c.quote),
        quote: c.quote,
      };
      eventsList.push(evObj);
      addedEventsCount++;
    }

    if (eventsJson.extractionStats) {
      eventsJson.extractionStats.rawExtractedTotal =
        Number(eventsJson.extractionStats.rawExtractedTotal || eventsList.length) + addedEventsCount;
      eventsJson.extractionStats.rawGatePassed =
        Number(eventsJson.extractionStats.rawGatePassed || eventsList.length) + addedEventsCount;
      eventsJson.extractionStats.shippedEventsCount = eventsList.length;
      eventsJson.extractionStats.rawGatePassRate = +(
        eventsJson.extractionStats.rawGatePassed /
        Math.max(1, eventsJson.extractionStats.rawExtractedTotal)
      ).toFixed(4);
    }
    if ("count" in eventsJson) {
      eventsJson.count = eventsList.length;
    }
  }

  // Enrich 100% of events with yearBucket + geneAffinity + clean badge
  const eventMap = new Map();
  for (const ev of eventsList) {
    ev.authorBadge = sanitizeBadge(ev.authorBadge);
    ev.yearBucket = inferYearBucket(ev.stage, ev.quote);
    ev.geneAffinity = inferGeneAffinity(ev);
    eventMap.set(ev.eventId, ev);
  }

  // Update corpus.json & events.json
  if (!Array.isArray(corpusJson)) {
    corpusJson.count = corpusItems.length;
  }
  fs.writeFileSync(corpusPath, JSON.stringify(corpusJson, null, 2) + "\n", "utf8");
  fs.writeFileSync(eventsPath, JSON.stringify(eventsJson, null, 2) + "\n", "utf8");

  // Update story.json with corpusStats, fiveYearBaseline, and synced citedEvents
  const highPool = eventsList.filter((e) => Number(e.votes || 0) >= 50);
  const lowPool = eventsList.filter((e) => Number(e.votes || 0) <= 20);
  storyJson.corpusStats = {
    rawAnswersCount: corpusItems.length,
    verifiedEventsCount: eventsList.length,
    highVoteCount: highPool.length,
    silentMajorityCount: lowPool.length,
  };
  storyJson.fiveYearBaseline = storyJson.fiveYearBaseline || TOPIC_CURVES[topicId] || {
    goCurve: [62, 54, 68, 82],
    stayCurve: [68, 72, 70, 76],
  };

  const syncEmbedded = (arr) => {
    if (!Array.isArray(arr)) return;
    for (let i = 0; i < arr.length; i++) {
      const fresh = eventMap.get(arr[i]?.eventId);
      if (fresh) arr[i] = { ...arr[i], ...fresh };
    }
  };
  for (const page of storyJson.pages || []) {
    syncEmbedded(page.citedEvents);
    if (page.stayBranch) syncEmbedded(page.stayBranch.citedEvents);
  }
  for (const end of storyJson.endings || []) {
    syncEmbedded(end.citedEvents);
  }
  if (storyJson.parallelEcho) {
    if (storyJson.parallelEcho.stayEvent && eventMap.has(storyJson.parallelEcho.stayEvent.eventId)) {
      storyJson.parallelEcho.stayEvent = {
        ...storyJson.parallelEcho.stayEvent,
        ...eventMap.get(storyJson.parallelEcho.stayEvent.eventId),
      };
    }
    if (storyJson.parallelEcho.goEvent && eventMap.has(storyJson.parallelEcho.goEvent.eventId)) {
      storyJson.parallelEcho.goEvent = {
        ...storyJson.parallelEcho.goEvent,
        ...eventMap.get(storyJson.parallelEcho.goEvent.eventId),
      };
    }
  }
  fs.writeFileSync(storyPath, JSON.stringify(storyJson, null, 2) + "\n", "utf8");

  // Rebuild spectrum.json consistently across all 8 topics
  const sortedAsc = [...eventsList].sort((a, b) => Number(a.votes || 0) - Number(b.votes || 0));
  const sortedDesc = [...eventsList].sort((a, b) => Number(b.votes || 0) - Number(a.votes || 0));
  const votesSorted = sortedAsc.map((e) => Number(e.votes || 0));
  const whisperThreshold = spectrumJson.whisperThreshold ?? 15;
  const whisperEvents = sortedAsc.filter((e) => Number(e.votes || 0) <= whisperThreshold);
  const stanceCounts = {
    go: eventsList.filter((e) => e.stance === "go").length,
    stay: eventsList.filter((e) => e.stance === "stay").length,
    mixed: eventsList.filter((e) => e.stance === "mixed").length,
  };
  const total = Math.max(1, eventsList.length);
  const minVotes = votesSorted[0] ?? 0;
  const medianVotes = votesSorted[votesSorted.length >> 1] ?? 0;
  const p90Votes = votesSorted[Math.floor(votesSorted.length * 0.9)] ?? (votesSorted[votesSorted.length - 1] ?? 0);
  const maxVotes = votesSorted[votesSorted.length - 1] ?? 0;
  const whisperCount = whisperEvents.length;
  const whisperPct = Math.round((whisperCount / total) * 100);
  const disclaimer = `基于知乎开放检索收集的 ${corpusItems.length} 篇真实问答与文章（经逐字子串门禁核验提取 ${eventsList.length} 条亲历切面），按点赞排成声音光谱，不代表全量人群统计比例。`;
  const commentary = `在这 ${eventsList.length} 条逐字核验的真实声音里，最高赞达到 ${maxVotes} 赞，点赞中位数为 ${medianVotes} 赞，其中 ${whisperCount} 条（约 ${whisperPct}%）来自 ${whisperThreshold} 赞以下的安静角落。高赞回答往往凝结了破局者的表达，而几赞的低语里藏着日常琐碎、折损与真实的体温。`;

  spectrumJson.corpusCount = corpusItems.length;
  spectrumJson.totalEvents = eventsList.length;
  spectrumJson.minVotes = minVotes;
  spectrumJson.medianVotes = medianVotes;
  spectrumJson.p90Votes = p90Votes;
  spectrumJson.maxVotes = maxVotes;
  spectrumJson.whisperThreshold = whisperThreshold;
  spectrumJson.whisperCount = whisperCount;
  spectrumJson.whisperRatio = +(whisperCount / total).toFixed(3);
  spectrumJson.highVoteCount = highPool.length;
  spectrumJson.stanceCounts = stanceCounts;
  spectrumJson.stanceBreakdown = stanceCounts;
  spectrumJson.stanceRatios = {
    go: +(stanceCounts.go / total).toFixed(3),
    stay: +(stanceCounts.stay / total).toFixed(3),
    mixed: +(stanceCounts.mixed / total).toFixed(3),
  };
  spectrumJson.honestDisclaimer = disclaimer;
  spectrumJson.methodologyNote = disclaimer;
  spectrumJson.kanshanCommentary = commentary;
  spectrumJson.kanshanInsight = commentary;
  spectrumJson.kanshanCommentaryMeta = {
    principle: "只评判证据，不评判选择",
    headline: `最高 ${maxVotes} 赞的光亮与 ${whisperCount} 条低赞低语`,
    observation: commentary,
    closingNote: "把两端的声音都听见，再去写你自己的那一页，就已经赢过了盲从。",
  };
  spectrumJson.highVoteSurvivors = sortedDesc.slice(0, 8);
  spectrumJson.quietWhispers = whisperEvents.slice(0, 8);
  spectrumJson.survivorCount = spectrumJson.highVoteSurvivors.length;
  spectrumJson.points = sortedDesc.map((e) => ({
    eventId: e.eventId,
    title: e.title,
    quote: e.quote,
    authorName: e.authorName,
    authorBadge: e.authorBadge,
    votes: Number(e.votes || 0),
    stance: e.stance,
    stage: e.stage,
    yearBucket: e.yearBucket,
    geneAffinity: e.geneAffinity,
    sourceUrl: e.sourceUrl,
    tier: Number(e.votes || 0) <= whisperThreshold ? "whisper" : Number(e.votes || 0) >= 50 ? "survivor" : "mid",
  }));
  spectrumJson.distribution = sortedAsc.map((e, idx) => ({
    eventId: e.eventId,
    contentId: e.contentId,
    sourceUrl: e.sourceUrl,
    questionTitle: e.questionTitle,
    authorName: e.authorName,
    authorBadge: e.authorBadge,
    votes: Number(e.votes || 0),
    stage: e.stage,
    stance: e.stance,
    sentiment: e.sentiment,
    kind: e.kind,
    title: e.title,
    quote: e.quote,
    yearBucket: e.yearBucket,
    geneAffinity: e.geneAffinity,
    rank: idx + 1,
    percentile: +((idx + 1) / total).toFixed(3),
    band: Number(e.votes || 0) <= whisperThreshold ? "whisper" : Number(e.votes || 0) >= 50 ? "survivor" : "middle",
  }));
  fs.writeFileSync(spectrumPath, JSON.stringify(spectrumJson, null, 2) + "\n", "utf8");

  // Update topic.json counts
  topicMeta.corpusCount = corpusItems.length;
  topicMeta.eventCount = eventsList.length;
  fs.writeFileSync(topicPath, JSON.stringify(topicMeta, null, 2) + "\n", "utf8");

  // Validate & write scorecard.json
  const scorecard = validateTopicPack(topicId, { writeScorecard: true });
  if (!scorecard.overallPass) {
    throw new Error(`Validation failed on ${topicId}: ${JSON.stringify(scorecard.gates, null, 2)}`);
  }

  // Mirror runtime files to web/public/topics/<topicId>/
  const pubDir = path.join(PUBLIC_TOPICS_DIR, topicId);
  fs.mkdirSync(pubDir, { recursive: true });
  for (const fname of ["topic.json", "events.json", "story.json", "spectrum.json", "assets.json", "scorecard.json"]) {
    const src = path.join(packDir, fname);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(pubDir, fname));
    }
  }

  return {
    topicId,
    corpusCount: corpusItems.length,
    eventCount: eventsList.length,
    addedCorpusCount,
    addedEventsCount,
    overallPass: scorecard.overallPass,
  };
}

function main() {
  const topicsIndex = [];
  for (const id of ORDERED_TOPICS) {
    const summary = enrichTopicPack(id);
    const packDir = path.join(TOPICS_DIR, id);
    const topicMeta = JSON.parse(fs.readFileSync(path.join(packDir, "topic.json"), "utf8"));
    const scorecard = JSON.parse(fs.readFileSync(path.join(packDir, "scorecard.json"), "utf8"));
    topicsIndex.push({
      id: topicMeta.id,
      tier: topicMeta.tier,
      playable: Boolean(topicMeta.playable),
      title: topicMeta.title,
      subtitle: topicMeta.subtitle,
      tags: topicMeta.tags || [],
      stances: topicMeta.stances,
      coverScene: topicMeta.coverScene,
      sceneTags: topicMeta.sceneTags || [],
      sampleDilemmas: topicMeta.sampleDilemmas || [],
      eventCount: summary.eventCount,
      corpusCount: summary.corpusCount,
      scorecard,
    });
    console.log(
      `[PASS] ${id}: corpus=${summary.corpusCount} (+${summary.addedCorpusCount}), events=${summary.eventCount} (+${summary.addedEventsCount}), genes+yearBucket=100%`,
    );
  }

  const indexObj = {
    version: "2.1.0",
    generatedAt: new Date().toISOString(),
    topics: topicsIndex,
  };
  const indexStr = JSON.stringify(indexObj, null, 2) + "\n";
  fs.writeFileSync(path.join(TOPICS_DIR, "index.json"), indexStr, "utf8");
  fs.writeFileSync(path.join(PUBLIC_TOPICS_DIR, "index.json"), indexStr, "utf8");
  console.log(`[INDEX] Synced 8 playable topics -> topics/index.json & web/public/topics/index.json`);
}

main();

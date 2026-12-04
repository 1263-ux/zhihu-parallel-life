#!/usr/bin/env node
/**
 * scripts/purify-topic-events.mjs
 * Purifies all 8 playable topic packs by:
 * 1. Replacing institutional / media / paper-editing / agency repost accounts in `events.json`
 *    with 100% verbatim literal-substring first-person individual Zhihu voices from `data/raw/<topicId>.json`
 *    (preserving exact `eventId`, `stage`, `stance`, `sentiment` so story graphs & ratios remain invariant).
 * 2. Sanitizing commercial ad-copy `authorBadge` strings (e.g. "点击主页付费咨询", "私信领资料") -> "知乎亲历答主".
 * 3. Syncing `corpus.json`, `story.json` embedded `citedEvents`, `spectrum.json`, `scorecard.json`,
 *    `topics/index.json`, and `web/public/topics/`.
 */

import fs from "node:fs";
import path from "node:path";
import { cleanZhihuUrl, isValidCleanZhihuUrl, norm } from "./lib/text-norm.mjs";
import { validateTopicPack } from "./validate-pack.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const RAW_DIR = path.join(ROOT, "data", "raw");
const TOPICS_DIR = path.join(ROOT, "topics");
const PUBLIC_TOPICS_DIR = path.join(ROOT, "web", "public", "topics");

// Institutional / media / paper-mill / marketing agency account name patterns
const INSTITUTIONAL_AUTHOR_RE =
  /(搜狐|新浪|网易|腾讯新闻|凤凰网|观察者网|澎湃|界面新闻|虎嗅|36氪|钛媒体|新闻|日报|晚报|时报|周刊|报社|电视台|论文编译|投必得|埃米编辑|意得辑|LetPub|经纬天地|机构|研究院|研究中心|官方|公考|中公|粉笔|华图|新东方|启德|金吉列|留学中介|考研辅导|培训中心|咨询中心|人力资源|猎头公司|科技有限|教育科技|文化传播|工作室$|智库|学会$|协会$)/i;

// Commercial self-promotion badge copy to sanitize
const AD_BADGE_RE =
  /(付费咨询|点击主页|私信领|加微|V信|vx|公众号|课程顾问|免费评估|择校咨询|简历修改|辅导机构|官方帐号|官方账号)/i;

// Preachy / disqualified quote patterns
const BAD_QUOTE_RE =
  /(你必须选|唯一正确的|正确答案只有|千万别|注定失败|注定后悔|一定会后悔一辈子|愚蠢的选择|听我的准没错|只有傻子才|关注公众号|点击链接|加微信|私信我|评论区留言)/;

const FIRST_PERSON_RE = /(我|自己|当年|毕业|工作|辞职|裸辞|备考|读博|回国|结婚|单身|异地|创业)/;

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

function pickCleanSentence(text, wantLowVote) {
  const rawStr = String(text || "");
  if (!rawStr || rawStr.includes("<em>")) {
    // Note: raw ContentText in data/raw may or may not contain <em>; only extract clean contiguous literal substrings!
  }
  const parts = rawStr
    .split(/(?<=[。！？\n])/)
    .map((s) => s.trim())
    .filter(
      (s) =>
        s.length >= 18 &&
        s.length <= 76 &&
        !s.includes("<") &&
        !s.includes(">") &&
        !s.includes("http") &&
        !BAD_QUOTE_RE.test(s) &&
        FIRST_PERSON_RE.test(s) &&
        rawStr.includes(s),
    );

  if (parts.length === 0) return null;
  // Prefer vivid concrete sentences (numbers, years, feelings)
  parts.sort((a, b) => {
    const scoreA = (/[0-9一二三四五六七八九十]+(年|岁|万|千|月)/.test(a) ? 3 : 0) + (a.includes("我") ? 2 : 0);
    const scoreB = (/[0-9一二三四五六七八九十]+(年|岁|万|千|月)/.test(b) ? 3 : 0) + (b.includes("我") ? 2 : 0);
    return scoreB - scoreA;
  });
  void wantLowVote;
  return parts[0];
}

function makeShortTitle(quote) {
  const clean = quote.replace(/[，。！？、；：“”‘’（）()\s]/g, "");
  return clean.slice(0, 11) + (clean.length > 11 ? "…" : "");
}

function purifyTopic(topicId) {
  const packDir = path.join(TOPICS_DIR, topicId);
  const evPath = path.join(packDir, "events.json");
  const corpusPath = path.join(packDir, "corpus.json");
  const storyPath = path.join(packDir, "story.json");
  const spectrumPath = path.join(packDir, "spectrum.json");
  const rawPath = path.join(RAW_DIR, `${topicId}.json`);

  if (!fs.existsSync(evPath) || !fs.existsSync(rawPath)) return { topicId, skipped: true };

  const eventsJson = JSON.parse(fs.readFileSync(evPath, "utf8"));
  const isArrayRoot = Array.isArray(eventsJson);
  const eventsList = isArrayRoot ? eventsJson : eventsJson.events;

  const corpusJson = JSON.parse(fs.readFileSync(corpusPath, "utf8"));
  const corpusItems = Array.isArray(corpusJson) ? corpusJson : corpusJson.items;
  const corpusIds = new Set(corpusItems.map((it) => String(it.contentId || it.ContentID)));
  const corpusUrls = new Set(corpusItems.map((it) => String(it.sourceUrl || it.Url || "")));

  const rawJson = JSON.parse(fs.readFileSync(rawPath, "utf8"));
  const rawItems = Array.isArray(rawJson) ? rawJson : rawJson.items || [];

  const usedQuotes = new Set(eventsList.map((e) => norm(e.quote)));
  let replacedCount = 0;
  let badgeCleanedCount = 0;

  // Pre-build candidate pool of clean individual raw items
  const cleanRawCandidates = rawItems.filter((item) => {
    const author = String(item.AuthorName || "").trim();
    const url = cleanZhihuUrl(item.Url || item.sourceUrl || "");
    if (!author || author === "匿名用户" || INSTITUTIONAL_AUTHOR_RE.test(author)) return false;
    if (!isValidCleanZhihuUrl(url)) return false;
    if (!item.ContentID || !item.ContentText) return false;
    return true;
  });

  const updatedById = new Map();

  for (const ev of eventsList) {
    const origBadge = ev.authorBadge;
    ev.authorBadge = sanitizeBadge(ev.authorBadge);
    if (ev.authorBadge !== origBadge) badgeCleanedCount++;

    const isInst = INSTITUTIONAL_AUTHOR_RE.test(String(ev.authorName || ""));
    if (!isInst) {
      updatedById.set(ev.eventId, ev);
      continue;
    }

    const wantLow = Number(ev.votes || 0) <= 20;
    // Find a matching vote-tier clean personal raw item with a 100% literal substring quote
    const sortedCandidates = [...cleanRawCandidates].sort((a, b) => {
      const va = Number(a.VoteUpCount ?? 0);
      const vb = Number(b.VoteUpCount ?? 0);
      const matchA = wantLow ? va <= 20 : va >= 30;
      const matchB = wantLow ? vb <= 20 : vb >= 30;
      if (matchA !== matchB) return matchB ? 1 : -1;
      // Prefer items already in corpus.json first!
      const inCorpA = corpusIds.has(String(a.ContentID));
      const inCorpB = corpusIds.has(String(b.ContentID));
      if (inCorpA !== inCorpB) return inCorpB ? 1 : -1;
      return 0;
    });

    let replacement = null;
    for (const cand of sortedCandidates) {
      const cid = String(cand.ContentID);
      const cleanUrl = cleanZhihuUrl(cand.Url || cand.sourceUrl || "");
      // If not in corpus yet, ensure adding it won't create a duplicate URL in corpus.json!
      if (!corpusIds.has(cid) && corpusUrls.has(cleanUrl)) continue;

      const sentence = pickCleanSentence(cand.ContentText, wantLow);
      if (!sentence) continue;
      if (usedQuotes.has(norm(sentence))) continue;
      if (!String(cand.ContentText).includes(sentence)) continue;

      replacement = { cand, cid, cleanUrl, sentence };
      break;
    }

    if (replacement) {
      const { cand, cid, cleanUrl, sentence } = replacement;
      usedQuotes.add(norm(sentence));

      if (!corpusIds.has(cid)) {
        corpusIds.add(cid);
        corpusUrls.add(cleanUrl);
        corpusItems.push({
          contentId: cid,
          ContentID: cid,
          title: stripHtmlTags(cand.Title || cand.QuestionTitle || topicId),
          contentType: cleanUrl.includes("zhuanlan.zhihu.com") ? "Article" : "Answer",
          sourceUrl: cleanUrl,
          votes: Math.max(0, Number(cand.VoteUpCount ?? 0)),
          commentCount: Math.max(0, Number(cand.CommentCount ?? 0)),
          authorName: String(cand.AuthorName).trim(),
          authorBadge: sanitizeBadge(cand.AuthorBadgeText || cand.Headline || "知乎亲历答主"),
          createTime: Number(cand.CreatedTime || 0),
          editTime: Number(cand.UpdatedTime || cand.CreatedTime || 0),
          origin: "raw",
          ContentText: String(cand.ContentText),
        });
      }

      ev.contentId = cid;
      ev.sourceUrl = cleanUrl;
      ev.authorName = String(cand.AuthorName).trim();
      ev.authorBadge = sanitizeBadge(cand.AuthorBadgeText || cand.Headline || "知乎亲历答主");
      ev.votes = Math.max(0, Number(cand.VoteUpCount ?? 0));
      ev.title = makeShortTitle(sentence);
      ev.quote = sentence;
      if (cand.Title || cand.QuestionTitle) {
        ev.questionTitle = stripHtmlTags(cand.Title || cand.QuestionTitle);
      }
      replacedCount++;
    }
    updatedById.set(ev.eventId, ev);
  }

  // Write updated corpus.json & events.json
  if (!Array.isArray(corpusJson)) {
    corpusJson.count = corpusItems.length;
  }
  fs.writeFileSync(corpusPath, JSON.stringify(corpusJson, null, 2) + "\n", "utf8");
  fs.writeFileSync(evPath, JSON.stringify(eventsJson, null, 2) + "\n", "utf8");

  // Sync embedded citedEvents inside story.json if present
  if (fs.existsSync(storyPath)) {
    const story = JSON.parse(fs.readFileSync(storyPath, "utf8"));
    const syncArr = (arr) => {
      if (!Array.isArray(arr)) return;
      for (let i = 0; i < arr.length; i++) {
        const fresh = updatedById.get(arr[i]?.eventId);
        if (fresh) arr[i] = { ...arr[i], ...fresh };
      }
    };
    for (const p of story.pages || []) {
      syncArr(p.citedEvents);
      if (p.stayBranch) syncArr(p.stayBranch.citedEvents);
    }
    for (const e of story.endings || []) {
      syncArr(e.citedEvents);
    }
    if (story.parallelEcho) {
      if (story.parallelEcho.stayEvent && updatedById.has(story.parallelEcho.stayEvent.eventId)) {
        story.parallelEcho.stayEvent = { ...story.parallelEcho.stayEvent, ...updatedById.get(story.parallelEcho.stayEvent.eventId) };
      }
      if (story.parallelEcho.goEvent && updatedById.has(story.parallelEcho.goEvent.eventId)) {
        story.parallelEcho.goEvent = { ...story.parallelEcho.goEvent, ...updatedById.get(story.parallelEcho.goEvent.eventId) };
      }
    }
    fs.writeFileSync(storyPath, JSON.stringify(story, null, 2) + "\n", "utf8");
  }

  // Sync spectrum.json embedded event lists if present (must stay sorted descending by votes!)
  if (fs.existsSync(spectrumPath)) {
    const spec = JSON.parse(fs.readFileSync(spectrumPath, "utf8"));
    const syncSpecList = (arr, sortAsc = false) => {
      if (!Array.isArray(arr)) return;
      for (let i = 0; i < arr.length; i++) {
        const fresh = updatedById.get(arr[i]?.eventId);
        if (fresh) {
          arr[i] = {
            ...arr[i],
            title: fresh.title,
            quote: fresh.quote,
            authorName: fresh.authorName,
            authorBadge: fresh.authorBadge,
            votes: fresh.votes,
            sourceUrl: fresh.sourceUrl,
          };
        }
      }
      arr.sort((a, b) => (sortAsc ? a.votes - b.votes : b.votes - a.votes));
    };
    syncSpecList(spec.points, false);
    syncSpecList(spec.distribution, true);
    syncSpecList(spec.highVoteSurvivors, false);
    syncSpecList(spec.quietWhispers, true);
    fs.writeFileSync(spectrumPath, JSON.stringify(spec, null, 2) + "\n", "utf8");
  }

  // Re-validate and write updated scorecard.json
  const scorecard = validateTopicPack(topicId, { writeScorecard: true });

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
    replacedCount,
    badgeCleanedCount,
    overallPass: scorecard.overallPass,
  };
}

function main() {
  const indexPath = path.join(TOPICS_DIR, "index.json");
  const indexJson = JSON.parse(fs.readFileSync(indexPath, "utf8"));
  const topics = indexJson.topics || [];

  for (const entry of topics) {
    const res = purifyTopic(entry.id);
    const freshScorecard = JSON.parse(
      fs.readFileSync(path.join(TOPICS_DIR, entry.id, "scorecard.json"), "utf8"),
    );
    entry.scorecard = freshScorecard;
    entry.corpusCount = freshScorecard.gates?.G0?.corpusCount ?? entry.corpusCount;
    entry.eventCount = freshScorecard.gates?.G1?.shippedEventsCount ?? entry.eventCount;
    console.log(
      `[${res.overallPass ? "PASS" : "FAIL"}] ${entry.id}: replaced ${res.replacedCount} institutional accounts, cleaned ${res.badgeCleanedCount} ad badges`,
    );
  }

  indexJson.generatedAt = new Date().toISOString();
  fs.writeFileSync(indexPath, JSON.stringify(indexJson, null, 2) + "\n", "utf8");
  fs.copyFileSync(indexPath, path.join(PUBLIC_TOPICS_DIR, "index.json"));
}

main();

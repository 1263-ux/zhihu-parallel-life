import fs from "node:fs";
import path from "node:path";

const DEFAULT_STAMPS = { savings: 65, passion: 72, timeline: 62, fallback: 65 };
const CARD_KINDS = ["glimmer", "crossroad", "rainnight", "reconcile"];
const DEFAULT_PAGE_SCENES = ["office-rain", "campus-dusk", "train-sunset", "crossroad-mist"];
const STAGE_ORDER = ["决定前", "第1年", "第2-3年", "毕业/结局", "之后"];

const TOPIC_PRESETS = {
  "bigtech-to-phd": {
    tier: "flagship",
    stances: { go: "辞职读博 · 追学术与教职", stay: "留在大厂 · 守现金流与赛道" },
    sceneTags: ["cover-ginkgo", "office-rain", "campus-dusk", "crossroad-mist", "ending-morning"],
    sampleDilemmas: [
      "30岁在大厂天天熬夜迭代，要不要裸辞去读博求个长远安稳？",
      "手握AI大厂高薪offer和本校直博名额，怕踏空也怕延毕怎么选？",
    ],
    keywords: ["读博", "博士", "大厂", "裸辞", "科研", "论文", "教职", "延毕", "学术", "导师", "高校", "硕转博", "讲师", "象牙塔", "算法岗", "青椒"],
  },
  "tier1-vs-hometown": {
    tier: "light",
    stances: { go: "回省会/老家 · 换生活从容度", stay: "留北上广深 · 搏机会密度" },
    sceneTags: ["cover-ginkgo", "office-rain", "train-sunset", "hometown-evening", "ending-morning"],
    sampleDilemmas: [
      "在深圳打拼五年还是攒不下首付，该不该回省会老家重新开始？",
      "北漂30岁单身，父母催回老家安稳过日子，回去会后悔吗？",
    ],
    keywords: ["一线", "北上广", "深圳", "北京", "上海", "广州", "杭州", "回老家", "返乡", "省会", "首付", "房贷", "租房", "北漂", "深漂", "沪漂", "父母", "小城", "县城"],
  },
  "civil-service-vs-private": {
    tier: "light",
    stances: { go: "考公/选调入编 · 选确定性底座", stay: "进私企/大厂 · 搏高薪与成长" },
    sceneTags: ["cover-ginkgo", "library-lamp", "office-rain", "crossroad-mist", "ending-morning"],
    sampleDilemmas: [
      "应届生同时拿到互联网大厂offer和老家选调生，到底该怎么选？",
      "私企裁员风声紧，要不要脱产一年全职考公上岸？",
    ],
    keywords: ["考公", "公务员", "体制内", "编制", "选调", "事业编", "国企", "私企", "应届", "上岸", "行测", "申论", "铁饭碗", "裁员", "35岁"],
  },
  "pivot-to-ai": {
    tier: "light",
    stances: { go: "全力转行 AI · 押注技术浪潮", stay: "深耕原行业 · 用 AI 做杠杆" },
    sceneTags: ["cover-ginkgo", "library-lamp", "office-rain", "crossroad-mist", "ending-morning"],
    sampleDilemmas: [
      "传统行业工作四年想零基础转行做大模型AI，是风口还是火坑？",
    ],
    keywords: ["转行", "零基础", "大模型", "人工智能", "AI", "机器学习", "深度学习", "算法", "传统行业", "土木", "机械", "转码", "Agent"],
  },
  "study-abroad-vs-domestic": {
    tier: "light",
    stances: { go: "花几十万出国留学 · 换视野与缓冲", stay: "国内读研或直接工作 · 保性价比" },
    sceneTags: ["cover-ginkgo", "train-sunset", "campus-dusk", "crossroad-mist", "ending-morning"],
    sampleDilemmas: [
      "家里拿出五十万供我出国读一年水硕，回国能回本吗？",
    ],
    keywords: ["出国", "留学", "水硕", "港硕", "英硕", "美硕", "海归", "国内读研", "考研", "直接工作", "学费", "留学生", "QS"],
  },
  "love-vs-career": {
    tier: "light",
    stances: { go: "为爱奔赴异地 · 走向同城烟火", stay: "留守自身事业 · 不让渡独立底盘" },
    sceneTags: ["cover-ginkgo", "rain-convenience", "train-sunset", "night-desk", "morning-window"],
    sampleDilemmas: [
      "为爱辞职奔赴伴侣的城市，还是留在熟悉的城市守住事业？",
    ],
    keywords: ["异地", "异地恋", "为爱", "奔赴", "伴侣", "男朋友", "女朋友", "对象", "远嫁", "感情", "爱情", "分手", "同城"],
  },
  "startup-vs-stable": {
    tier: "light",
    stances: { go: "裸辞创业/自由职业 · 夺回时间主权", stay: "留在成熟公司 · 守住稳定现金流" },
    sceneTags: ["cover-ginkgo", "pack-box", "rain-convenience", "lab-lamp", "morning-window"],
    sampleDilemmas: [
      "厌倦了大公司螺丝钉，裸辞创业做自由职业能养活自己吗？",
    ],
    keywords: ["创业", "自由职业", "一人公司", "独立开发", "自媒体", "单干", "副业", "开店", "数字游民", "接单", "螺丝钉", "打工"],
  },
  "marriage-vs-single": {
    tier: "light",
    stances: { go: "步入婚姻围城 · 共担风雨羁绊", stay: "享受高质量独身 · 守住绝对自由" },
    sceneTags: ["cover-ginkgo", "night-desk", "rain-convenience", "train-sunset", "morning-window"],
    sampleDilemmas: [
      "30岁面对催婚，该步入婚姻还是继续享受高质量独身？",
    ],
    keywords: ["结婚", "婚姻", "单身", "独身", "不婚", "催婚", "相亲", "丁克", "彩礼", "独居", "恐婚", "将就"],
  },
};

export function cleanZhihuUrl(rawUrl) {
  const s = String(rawUrl || "").trim();
  if (!s) return "https://www.zhihu.com";
  const withoutQuery = s.split("?")[0].split("#")[0];
  if (
    withoutQuery.startsWith("https://www.zhihu.com/") ||
    withoutQuery.startsWith("https://zhuanlan.zhihu.com/")
  ) {
    return withoutQuery;
  }
  return "https://www.zhihu.com";
}

export function normForQuoteCheck(s) {
  return String(s || "")
    .replace(/\s+/g, "")
    .replace(/[“”"]/g, "\"")
    .replace(/[‘’']/g, "'")
    .replace(/[，,]/g, "，");
}

function clampDelta(n) {
  const v = Math.round(Number(n) || 0);
  return Math.max(-25, Math.min(25, v));
}

export function normalizeStampDelta(raw) {
  if (!raw || typeof raw !== "object") {
    return { savings: 0, passion: 0, timeline: 0, fallback: 0 };
  }
  return {
    savings: clampDelta(raw.savings ?? raw.底气 ?? 0),
    passion: clampDelta(raw.passion ?? raw.心气 ?? 0),
    timeline: clampDelta(raw.timeline ?? raw.时序 ?? 0),
    fallback: clampDelta(raw.fallback ?? raw.退路 ?? 0),
  };
}

function normalizeStance(s) {
  if (s === "go" || s === "stay" || s === "mixed") return s;
  const low = String(s || "").toLowerCase();
  if (low.includes("go") || low.includes("depart") || low.includes("去") || low.includes("辞")) return "go";
  if (low.includes("stay") || low.includes("keep") || low.includes("留")) return "stay";
  return "mixed";
}

export function formatStanceText(entry, fallback = "") {
  if (typeof entry === "string") {
    return entry.trim() || fallback;
  }
  if (entry && typeof entry === "object") {
    const label = String(entry.label || entry.title || "").trim();
    const summary = String(entry.summary || entry.description || "").trim();
    if (label && summary) return `${label} · ${summary}`;
    if (label) return label;
    if (summary) return summary;
  }
  return fallback;
}

export function normalizeStancesMap(rawStances, presetStances = { go: "向前一步", stay: "稳守当下" }) {
  if (!rawStances || typeof rawStances !== "object") {
    return {
      go: formatStanceText(presetStances?.go, "向前一步"),
      stay: formatStanceText(presetStances?.stay, "稳守当下"),
    };
  }
  const out = {
    go: formatStanceText(rawStances.go, formatStanceText(presetStances?.go, "向前一步")),
    stay: formatStanceText(rawStances.stay, formatStanceText(presetStances?.stay, "稳守当下")),
  };
  if (rawStances.mixed) {
    out.mixed = formatStanceText(rawStances.mixed, "清醒折中派");
  }
  return out;
}

export function normalizeSpectrumData(diskSpectrum, computedSpectrum) {
  if (!diskSpectrum || typeof diskSpectrum !== "object") {
    return computedSpectrum;
  }

  // 1. Normalize kanshanCommentary (supports string or { principle, headline, observation, closingNote })
  let kanshanCommentary = computedSpectrum.kanshanCommentary;
  let kanshanCommentaryDetail = null;
  const rawKc = diskSpectrum.kanshanCommentary ?? diskSpectrum.commentary ?? diskSpectrum.kanshanInsight;
  if (typeof rawKc === "string" && rawKc.trim()) {
    kanshanCommentary = rawKc.trim();
  } else if (rawKc && typeof rawKc === "object") {
    kanshanCommentaryDetail = rawKc;
    const parts = [rawKc.observation, rawKc.closingNote]
      .map((x) => (typeof x === "string" ? x.trim() : ""))
      .filter(Boolean);
    if (parts.length > 0) {
      kanshanCommentary = parts.join(" ");
    } else if (typeof rawKc.headline === "string" && rawKc.headline.trim()) {
      kanshanCommentary = rawKc.headline.trim();
    }
  }

  // 2. Normalize stanceBreakdown to clean numeric counts { go, stay, mixed } (+ preserve detail)
  const rawSb = diskSpectrum.stanceBreakdown ?? diskSpectrum.stanceCounts;
  const extractCount = (val, fb) => {
    if (typeof val === "number" && Number.isFinite(val)) return val;
    if (val && typeof val === "object" && Number.isFinite(Number(val.count))) {
      return Number(val.count);
    }
    return fb;
  };
  const stanceBreakdown = rawSb && typeof rawSb === "object"
    ? {
        go: extractCount(rawSb.go, computedSpectrum.stanceBreakdown.go),
        stay: extractCount(rawSb.stay, computedSpectrum.stanceBreakdown.stay),
        mixed: extractCount(rawSb.mixed, computedSpectrum.stanceBreakdown.mixed),
      }
    : computedSpectrum.stanceBreakdown;

  // 3. Unify whisper* and quiet* thresholds/counts/ratios
  const threshold = Number(
    diskSpectrum.whisperThreshold ?? diskSpectrum.quietThreshold ?? computedSpectrum.quietThreshold ?? 15,
  );
  const lowCount = Number(
    diskSpectrum.whisperCount ?? diskSpectrum.quietCount ?? computedSpectrum.quietCount ?? 0,
  );
  const lowRatio = Number(
    diskSpectrum.whisperRatio ?? diskSpectrum.quietRatio ?? computedSpectrum.quietRatio ?? 0,
  );
  const highCount = Number(
    diskSpectrum.highVoteCount ?? diskSpectrum.survivorCount ?? computedSpectrum.survivorCount ?? 0,
  );

  return {
    ...computedSpectrum,
    ...diskSpectrum,
    quietThreshold: threshold,
    whisperThreshold: threshold,
    quietCount: lowCount,
    whisperCount: lowCount,
    quietRatio: lowRatio,
    whisperRatio: lowRatio,
    survivorCount: highCount,
    highVoteCount: highCount,
    stanceBreakdown,
    stanceCounts: stanceBreakdown,
    ...(rawSb && typeof rawSb?.go === "object" ? { stanceBreakdownDetail: rawSb } : {}),
    kanshanCommentary,
    kanshanInsight: kanshanCommentary,
    ...(kanshanCommentaryDetail ? { kanshanCommentaryDetail } : {}),
  };
}

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

function statMtimeMs(filePath) {
  try {
    return fs.statSync(filePath).mtimeMs;
  } catch {
    return 0;
  }
}

/**
 * Extracts deterministic, 100% verbatim sentences from raw corpus items when
 * pipeline's topics/<topicId>/events.json has not yet landed on disk.
 */
function extractFallbackEventsFromRaw(topicId, rawItems = [], curatedEvents = []) {
  const rawByContentId = new Map();
  for (const item of rawItems) {
    if (item?.ContentID) rawByContentId.set(String(item.ContentID), item);
  }

  const events = [];
  const seenQuotes = new Set();

  // 1. Prefer already-passed curated events if available
  for (const cev of curatedEvents) {
    if (cev.gate && cev.gate !== "pass") continue;
    const quote = String(cev.quote || "").trim();
    if (quote.length < 8 || seenQuotes.has(quote)) continue;
    const rawItem = rawByContentId.get(String(cev.contentId || ""));
    if (rawItem && !normForQuoteCheck(rawItem.ContentText).includes(normForQuoteCheck(quote))) {
      continue;
    }
    seenQuotes.add(quote);
    events.push({
      eventId: cev.eventId || `${topicId}-ev-${String(events.length + 1).padStart(2, "0")}`,
      contentId: String(cev.contentId || ""),
      sourceUrl: cleanZhihuUrl(cev.sourceUrl || rawItem?.Url),
      authorName: String(cev.authorName || rawItem?.AuthorName || "知乎亲历者"),
      authorBadge: String(cev.authorBadge || cev.authorBadgeText || rawItem?.AuthorBadgeText || rawItem?.Headline || "知乎答主").slice(0, 48),
      votes: Math.max(0, Number(cev.votes ?? rawItem?.VoteUpCount ?? 0)),
      stage: STAGE_ORDER.includes(cev.stage) ? cev.stage : STAGE_ORDER[events.length % STAGE_ORDER.length],
      stance: normalizeStance(cev.stance),
      sentiment: ["positive", "neutral", "negative"].includes(cev.sentiment) ? cev.sentiment : "neutral",
      kind: cev.kind === "opinion" ? "opinion" : "experience",
      title: String(cev.title || "亲历片段").slice(0, 20),
      quote,
    });
  }

  // 2. Supplement deterministically from raw corpus sentences (100% verbatim substring!)
  const goHints = ["值得", "庆幸", "不后悔", "自由", "开心", "视野", "成长", "上岸", "青春", "重新开始"];
  const stayHints = ["后悔", "踩坑", "折半", "三分之一", "超龄", "焦虑", "落差", "牺牲", "不建议", "窄"];

  for (const item of rawItems) {
    if (events.length >= 18) break;
    const text = String(item?.ContentText || "");
    if (!text) continue;
    const srcNorm = normForQuoteCheck(text);
    const sentences = text
      .split(/(?<=[。！？\n])/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 16 && s.length <= 68 && !s.includes("http"));

    for (const sentence of sentences) {
      if (events.length >= 18) break;
      if (seenQuotes.has(sentence)) continue;
      if (!srcNorm.includes(normForQuoteCheck(sentence))) continue;

      let stance = "mixed";
      if (goHints.some((w) => sentence.includes(w))) stance = "go";
      if (stayHints.some((w) => sentence.includes(w))) stance = stance === "go" ? "mixed" : "stay";

      const stage = STAGE_ORDER[events.length % STAGE_ORDER.length];
      const sentiment = stayHints.some((w) => sentence.includes(w))
        ? "negative"
        : goHints.some((w) => sentence.includes(w))
          ? "positive"
          : "neutral";

      seenQuotes.add(sentence);
      events.push({
        eventId: `${topicId}-ev-${String(events.length + 1).padStart(2, "0")}`,
        contentId: String(item.ContentID || ""),
        sourceUrl: cleanZhihuUrl(item.Url),
        authorName: String(item.AuthorName || "知乎亲历者"),
        authorBadge: String(item.AuthorBadgeText || item.Headline || "知乎答主").slice(0, 48),
        votes: Math.max(0, Number(item.VoteUpCount || 0)),
        stage,
        stance,
        sentiment,
        kind: "experience",
        title: sentence.replace(/[，。！？、：\s]/g, "").slice(0, 10) || "真实切片",
        quote: sentence,
      });
      // At most 2 fallback quotes per raw answer for diversity
      break;
    }
  }

  return events;
}

function buildSpectrumFromEvents(topicId, topicTitle, events) {
  const sorted = [...events].sort((a, b) => b.votes - a.votes);
  const votesAsc = [...events].map((e) => e.votes).sort((a, b) => a - b);
  const medianVotes = votesAsc.length
    ? votesAsc[Math.floor(votesAsc.length / 2)]
    : 0;
  const maxVotes = votesAsc.length ? votesAsc[votesAsc.length - 1] : 0;
  const minVotes = votesAsc.length ? votesAsc[0] : 0;
  const quietThreshold = 15;
  const quietWhispers = sorted.filter((e) => e.votes <= quietThreshold);
  const highVoteSurvivors = sorted.filter((e) => e.votes >= 50).slice(0, 5);
  if (highVoteSurvivors.length === 0 && sorted.length > 0) {
    highVoteSurvivors.push(sorted[0]);
  }

  const stanceBreakdown = {
    go: events.filter((e) => e.stance === "go").length,
    stay: events.filter((e) => e.stance === "stay").length,
    mixed: events.filter((e) => e.stance === "mixed").length,
  };
  const survivorCount = events.filter((e) => e.votes >= 100).length;
  const kanshanCommentary = `在「${topicTitle}」收录的 ${events.length} 条真实亲历里，最高赞有 ${maxVotes} 赞，但点赞中位数只有 ${medianVotes} 赞——高赞往往写出了破局的爽感，而 ${quietWhispers.length} 条低赞低语里藏着日常的柴米油盐与真实折中。`;

  return {
    topicId,
    totalEvents: events.length,
    medianVotes,
    maxVotes,
    minVotes,
    quietThreshold,
    whisperThreshold: quietThreshold,
    quietCount: quietWhispers.length,
    whisperCount: quietWhispers.length,
    quietRatio: events.length ? +(quietWhispers.length / events.length).toFixed(3) : 0,
    whisperRatio: events.length ? +(quietWhispers.length / events.length).toFixed(3) : 0,
    survivorCount,
    highVoteCount: survivorCount,
    stanceBreakdown,
    stanceCounts: stanceBreakdown,
    highVoteSurvivors: highVoteSurvivors.slice(0, 4),
    quietWhispers: quietWhispers.slice(0, 6),
    distribution: sorted,
    kanshanCommentary,
    kanshanInsight: kanshanCommentary,
  };
}

function buildFallbackStory(topicId, topicMeta, events) {
  const byStance = {
    go: events.filter((e) => e.stance === "go"),
    stay: events.filter((e) => e.stance === "stay"),
    mixed: events.filter((e) => e.stance === "mixed"),
  };
  const pickIds = (startIdx, count = 2) => {
    if (!events.length) return [];
    const out = [];
    for (let i = 0; i < Math.min(count, events.length); i++) {
      out.push(events[(startIdx + i) % events.length].eventId);
    }
    return [...new Set(out)];
  };

  const goLabelShort = formatStanceText(topicMeta?.stances?.go, "迈出那一步").split("·")[0].trim();
  const stayLabelShort = formatStanceText(topicMeta?.stances?.stay, "守住当下").split("·")[0].trim();

  const pageConfigs = [
    {
      stage: "决定前",
      title: "深夜台灯下的账本",
      cardKind: "glimmer",
      sceneTag: "office-rain",
      narrative: `窗外的雨丝落在玻璃上，你在备忘录里把「${topicMeta.title}」拆成两列：一边是眼前的确定性与沉没成本，另一边是如果不试一次可能会记挂很多年的念头。`,
      kanshanComment: "翻开折角看看——做决定前的失眠，高赞和低赞答主其实一模一样。",
      choices: [
        {
          id: "p1-go",
          label: `迈出那一步：偏向「${goLabelShort}」`,
          subtext: "把心气放在前面，接受短期节奏清零",
          stance: "go",
          stampDelta: { savings: -8, passion: 12, timeline: -4, fallback: -5 },
        },
        {
          id: "p1-stay",
          label: `先稳住阵脚：偏向「${stayLabelShort}」`,
          subtext: "先攒厚底气，再看有没有低风险窗口",
          stance: "stay",
          stampDelta: { savings: 10, passion: -5, timeline: 4, fallback: 8 },
        },
      ],
    },
    {
      stage: "第1年",
      title: "新鲜感退潮后的第一个秋天",
      cardKind: "crossroad",
      sceneTag: "campus-dusk",
      narrative: "真正走进新节奏的第 1 年，滤镜开始褪色。同龄人的动态偶尔弹出，你发现无论哪条路，都有外人看不见的琐碎账单。",
      kanshanComment: "录取或入职那天的欢呼很短，真正的故事都是从日常磨合开始的。",
      choices: [
        {
          id: "p2-go",
          label: "咬牙把新赛道的硬骨头啃下来",
          subtext: "收窄社交圈，专注积累属于自己的代表作",
          stance: "go",
          stampDelta: { savings: -6, passion: 10, timeline: -6, fallback: 4 },
        },
        {
          id: "p2-stay",
          label: "给自己留一条可进可退的副线",
          subtext: "不把全部筹码押在单一期待上",
          stance: "stay",
          stampDelta: { savings: 6, passion: -3, timeline: 5, fallback: 10 },
        },
      ],
    },
    {
      stage: "第2-3年",
      title: "雨夜里的中场拉锯",
      cardKind: "rainnight",
      sceneTag: "train-sunset",
      narrative: "第 3 年是最容易自我怀疑的时刻：进度比预想慢了半拍，身边的参照系却在加速变化。你开始重新丈量「值得」这两个字。",
      kanshanComment: "这几张低赞卡片没有爽文转折，却把中场的摩擦写得最诚实。",
      choices: [
        {
          id: "p3-go",
          label: "接纳慢半拍的时序，守住初衷",
          subtext: "允许自己按自己的季节结果",
          stance: "go",
          stampDelta: { savings: -5, passion: 9, timeline: -5, fallback: 2 },
        },
        {
          id: "p3-stay",
          label: "及时校准预期，换取确定性落点",
          subtext: "承认边界不是认输，而是把日子过实",
          stance: "stay",
          stampDelta: { savings: 8, passion: -2, timeline: 7, fallback: 9 },
        },
      ],
    },
    {
      stage: "毕业/结局",
      title: "薄雾散去后的清晨",
      cardKind: "reconcile",
      sceneTag: "crossroad-mist",
      narrative: "五年翻过最后一页，当初以为天塌下来的岔路口，慢慢长成了你自己的掌纹。你终于看清自己真正不能让渡的东西是什么。",
      kanshanComment: "无论你刚才选了哪一边，来看看真实光谱里那些不同赞数的回声吧。",
      choices: [
        {
          id: "p4-go",
          label: "为那份不甘心买单，继续向前走",
          subtext: "哪怕赛道变窄，也是亲手选的风景",
          stance: "go",
          stampDelta: { savings: -2, passion: 10, timeline: 2, fallback: 3 },
        },
        {
          id: "p4-stay",
          label: "与平凡烟火和解，把当下过热乎",
          subtext: "不用凌晨救火、睡个好觉本身就是答案",
          stance: "stay",
          stampDelta: { savings: 7, passion: 4, timeline: 6, fallback: 8 },
        },
      ],
    },
  ];

  const pages = pageConfigs.map((cfg, idx) => ({
    pageIndex: idx,
    id: `page-${idx + 1}`,
    stage: cfg.stage,
    title: cfg.title,
    cardKind: cfg.cardKind,
    sceneTag: cfg.sceneTag,
    narrative: cfg.narrative,
    kanshanComment: cfg.kanshanComment,
    citedEventIds: pickIds(idx * 2, 2),
    choices: cfg.choices,
  }));

  const goIds = (byStance.go.length ? byStance.go : events).slice(0, 2).map((e) => e.eventId);
  const stayIds = (byStance.stay.length ? byStance.stay : events).slice(0, 2).map((e) => e.eventId);
  const mixedIds = (byStance.mixed.length ? byStance.mixed : events).slice(0, 2).map((e) => e.eventId);

  const endings = [
    {
      id: "ending-go",
      stance: "go",
      title: "远行者的窄门与晨光",
      subtitle: "你把时间换成了亲自验证过的旷野",
      narrative: "你走上了更需要耐得住寂寞的那条路。账面上的数字或许经历过缩水，但你不再在深夜反复追问「如果当初去试了会怎样」。",
      sceneTag: "ending-morning",
      citedEventIds: goIds,
      kanshanNote: "高赞答主写下了破局的锋芒，低赞答主记下了窄门的颠簸——两份账单都算数。",
    },
    {
      id: "ending-stay",
      stance: "stay",
      title: "守城人的灯火与余粮",
      subtitle: "你用确定性护住了生活的基本盘",
      narrative: "你没有纵身跳进未知的旋涡，而是把精力和积蓄留在看得见的当下。偶尔想起另一种可能，但手里的余粮让你拥有随时说不的底气。",
      sceneTag: "ending-morning",
      citedEventIds: stayIds,
      kanshanNote: "留在原地从来不是懦弱，知乎里许多沉默的亲历者都在用日常的稳健对抗风浪。",
    },
    {
      id: "ending-reconcile",
      stance: "mixed",
      title: "折中者的第三条小径",
      subtitle: "在理想与现实之间，你找到了自己的呼吸节奏",
      narrative: "你既没有盲目迷信远方的光环，也没有被眼前的惯性困住，而是一边保留退路、一边试探边界。原来人生不是非黑即白的单选卷。",
      sceneTag: "ending-morning",
      citedEventIds: mixedIds,
      kanshanNote: "正如那条温和的知乎原话所说：不管怎么选都会有遗憾，锚定当下的最优解就够了。",
    },
  ];

  return {
    initialStamps: { ...DEFAULT_STAMPS },
    pages,
    endings,
  };
}

export function normalizeEventsList(topicId, rawEventsData) {
  const arr = Array.isArray(rawEventsData)
    ? rawEventsData
    : Array.isArray(rawEventsData?.events)
      ? rawEventsData.events
      : [];

  return arr
    .filter((ev) => ev && typeof ev.quote === "string" && ev.quote.trim().length > 0 && ev.gate !== "fail")
    .map((ev, idx) => ({
      ...ev,
      eventId: String(ev.eventId || ev.id || `${topicId}-ev-${String(idx + 1).padStart(2, "0")}`),
      contentId: String(ev.contentId || ""),
      sourceUrl: cleanZhihuUrl(ev.sourceUrl || ev.url),
      authorName: String(ev.authorName || "知乎亲历者"),
      authorBadge: String(ev.authorBadge || ev.authorBadgeText || "知乎答主"),
      votes: Math.max(0, Number(ev.votes ?? ev.voteUpCount ?? 0)),
      stage: String(ev.stage || STAGE_ORDER[idx % STAGE_ORDER.length]),
      stance: normalizeStance(ev.stance),
      sentiment: ["positive", "neutral", "negative"].includes(ev.sentiment) ? ev.sentiment : "neutral",
      kind: ev.kind === "opinion" ? "opinion" : "experience",
      title: String(ev.title || "亲历切片"),
      quote: String(ev.quote).trim(),
    }));
}

export function hydrateStoryGraph(rawStory, events, fallbackStory) {
  const eventsById = new Map(events.map((e) => [e.eventId, e]));
  const base = rawStory && typeof rawStory === "object" ? rawStory : fallbackStory;
  const initialStamps = {
    savings: Number(base?.initialStamps?.savings ?? DEFAULT_STAMPS.savings),
    passion: Number(base?.initialStamps?.passion ?? DEFAULT_STAMPS.passion),
    timeline: Number(base?.initialStamps?.timeline ?? DEFAULT_STAMPS.timeline),
    fallback: Number(base?.initialStamps?.fallback ?? DEFAULT_STAMPS.fallback),
  };

  const rawPages = Array.isArray(base?.pages) && base.pages.length >= 4
    ? base.pages.slice(0, 4)
    : fallbackStory.pages;

  const pages = rawPages.map((p, idx) => {
    const fbPage = fallbackStory.pages[idx] || fallbackStory.pages[0];
    const rawCited = Array.isArray(p?.citedEventIds) ? p.citedEventIds : fbPage.citedEventIds;
    const validIds = rawCited.filter((id) => eventsById.has(String(id))).map(String);
    const finalIds = validIds.length > 0
      ? validIds
      : fbPage.citedEventIds.filter((id) => eventsById.has(id));

    const rawChoices = Array.isArray(p?.choices) && p.choices.length >= 2
      ? p.choices.slice(0, 2)
      : fbPage.choices;

    const choices = rawChoices.map((c, cIdx) => {
      const fbChoice = fbPage.choices[cIdx] || fbPage.choices[0];
      const choiceCited = Array.isArray(c?.citedEventIds)
        ? c.citedEventIds.filter((id) => eventsById.has(String(id))).map(String)
        : undefined;
      return {
        ...c,
        id: String(c?.id || `p${idx + 1}-${cIdx === 0 ? "a" : "b"}`),
        label: String(c?.label || c?.text || c?.title || fbChoice.label),
        subtext: String(c?.subtext || c?.hint || c?.description || fbChoice.subtext || ""),
        stance: normalizeStance(c?.stance ?? (cIdx === 0 ? "go" : "stay")),
        stampDelta: normalizeStampDelta(c?.stampDelta || c?.stamps || c?.effects || c?.delta || fbChoice.stampDelta),
        ...(choiceCited ? { citedEventIds: choiceCited } : {}),
        ...(c?.consequence || c?.aftermath ? { consequence: String(c.consequence || c.aftermath) } : {}),
      };
    });

    const hydrateSlips = (rawSlips) => {
      if (!Array.isArray(rawSlips)) return undefined;
      return rawSlips.map((s) => {
        const cid = s?.citedEventId ? String(s.citedEventId) : "";
        const cev = cid ? eventsById.get(cid) : null;
        return {
          ...s,
          stampDelta: normalizeStampDelta(s?.stampDelta),
          ...(cev ? { citedEvent: cev } : {}),
        };
      });
    };

    let stayBranchOut = undefined;
    if (p?.stayBranch && typeof p.stayBranch === "object") {
      const sb = p.stayBranch;
      const sbIds = Array.isArray(sb.citedEventIds)
        ? sb.citedEventIds.map(String).filter((id) => eventsById.has(id))
        : [];
      const sbChoices = Array.isArray(sb.choices)
        ? sb.choices.map((c, cIdx) => ({
            ...c,
            id: String(c?.id || `p${idx + 1}-sb-${cIdx === 0 ? "a" : "b"}`),
            stance: normalizeStance(c?.stance ?? (cIdx === 0 ? "go" : "stay")),
            stampDelta: normalizeStampDelta(c?.stampDelta),
          }))
        : choices;
      stayBranchOut = {
        ...sb,
        citedEventIds: sbIds,
        citedEvents: sbIds.map((id) => eventsById.get(id)).filter(Boolean),
        choices: sbChoices,
        ...(Array.isArray(sb.slips) ? { slips: hydrateSlips(sb.slips) } : {}),
      };
    }

    return {
      ...p,
      pageIndex: idx,
      id: String(p?.id || `page-${idx + 1}`),
      stage: String(p?.stage || fbPage.stage),
      title: String(p?.title || fbPage.title),
      cardKind: CARD_KINDS.includes(p?.cardKind) ? p.cardKind : CARD_KINDS[idx],
      sceneTag: String(p?.sceneTag || p?.scene || DEFAULT_PAGE_SCENES[idx]),
      narrative: String(p?.narrative || p?.setup || p?.body || p?.text || fbPage.narrative),
      kanshanComment: String(p?.kanshanComment || p?.companionNote || p?.kanshanNote || fbPage.kanshanComment),
      citedEventIds: finalIds,
      citedEvents: finalIds.map((id) => eventsById.get(id)).filter(Boolean),
      choices,
      ...(Array.isArray(p?.slips) ? { slips: hydrateSlips(p.slips) } : {}),
      ...(stayBranchOut ? { stayBranch: stayBranchOut } : {}),
    };
  });

  const rawEndings = Array.isArray(base?.endings) && base.endings.length >= 3
    ? base.endings.slice(0, 3)
    : fallbackStory.endings;

  const endings = rawEndings.map((e, idx) => {
    const fbEnd = fallbackStory.endings[idx] || fallbackStory.endings[0];
    const rawCited = Array.isArray(e?.citedEventIds) ? e.citedEventIds : fbEnd.citedEventIds;
    const validIds = rawCited.filter((id) => eventsById.has(String(id))).map(String);
    const finalIds = validIds.length > 0
      ? validIds
      : fbEnd.citedEventIds.filter((id) => eventsById.has(id));
    return {
      ...e,
      id: String(e?.id || fbEnd.id),
      stance: normalizeStance(e?.stance ?? fbEnd.stance),
      title: String(e?.title || fbEnd.title),
      subtitle: String(e?.subtitle || fbEnd.subtitle || ""),
      narrative: String(e?.narrative || e?.summary || e?.body || e?.text || fbEnd.narrative),
      sceneTag: String(e?.sceneTag || e?.scene || "ending-morning"),
      citedEventIds: finalIds,
      citedEvents: finalIds.map((id) => eventsById.get(id)).filter(Boolean),
      kanshanNote: String(e?.kanshanNote || e?.kanshanComment || fbEnd.kanshanNote || ""),
    };
  });

  return {
    ...(base?.version ? { version: String(base.version) } : {}),
    initialStamps,
    pages,
    endings,
    ...(base?.parallelEcho ? { parallelEcho: structuredClone(base.parallelEcho) } : {}),
  };
}

/**
 * Stateless + mtime-cached Topic Pack repository.
 * Seamlessly reads `topics/<topicId>/*.json` produced by `@pipeline`, with live
 * in-memory fallback to `data/` if `topics/` is still generating.
 */
export class TopicStore {
  constructor({ rootDir } = {}) {
    this.rootDir = rootDir || path.resolve(import.meta.dirname, "../..");
    this.topicsDir = path.join(this.rootDir, "topics");
    this.dataDir = path.join(this.rootDir, "data");
    this.packCache = new Map();
  }

  _packSignature(topicId) {
    const dir = path.join(this.topicsDir, topicId);
    const files = ["topic.json", "events.json", "story.json", "spectrum.json", "assets.json", "scorecard.json"];
    return files.map((f) => statMtimeMs(path.join(dir, f))).join(":");
  }

  listTopics() {
    const indexPath = path.join(this.topicsDir, "index.json");
    const indexJson = readJsonSafe(indexPath);
    const dataTopicsJson = readJsonSafe(path.join(this.dataDir, "topics.json"));

    const catalogMap = new Map();

    // Seed from data/topics.json if present
    const baseList = Array.isArray(dataTopicsJson?.topics) ? dataTopicsJson.topics : [];
    for (const item of baseList) {
      if (!item?.id) continue;
      catalogMap.set(item.id, { ...item });
    }

    // Merge topics/*/topic.json directories if present
    if (fs.existsSync(this.topicsDir)) {
      for (const entry of fs.readdirSync(this.topicsDir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const topicJson = readJsonSafe(path.join(this.topicsDir, entry.name, "topic.json"));
        if (topicJson) {
          const id = topicJson.id || topicJson.topicId || entry.name;
          catalogMap.set(id, { ...(catalogMap.get(id) || {}), ...topicJson, id });
        }
      }
    }

    // Merge topics/index.json authoritative entries if present
    const indexEntries = Array.isArray(indexJson)
      ? indexJson
      : Array.isArray(indexJson?.topics)
        ? indexJson.topics
        : [];
    for (const entry of indexEntries) {
      const id = entry?.id || entry?.topicId;
      if (!id) continue;
      catalogMap.set(id, { ...(catalogMap.get(id) || {}), ...entry, id });
    }

    // Ensure preset topics exist even in minimal environments
    if (catalogMap.size === 0) {
      for (const [id, preset] of Object.entries(TOPIC_PRESETS)) {
        catalogMap.set(id, { id, title: id, subtitle: "", tier: preset.tier });
      }
    }

    const summaries = [];
    for (const [id, rawMeta] of catalogMap.entries()) {
      const preset = TOPIC_PRESETS[id] || {
        tier: "light",
        stances: { go: "向前一步", stay: "守住当下" },
        sceneTags: ["cover-ginkgo", ...DEFAULT_PAGE_SCENES, "ending-morning"],
        sampleDilemmas: [],
        keywords: [],
      };
      const hasTopicPackEvents = fs.existsSync(path.join(this.topicsDir, id, "events.json"));
      const hasRawData = fs.existsSync(path.join(this.dataDir, "raw", `${id}.json`)) ||
        fs.existsSync(path.join(this.dataDir, "curated", `${id}.events.json`));

      let eventCount = Number(rawMeta.eventCount || rawMeta.eventsCount || 0);
      let scorecard = rawMeta.scorecard || readJsonSafe(path.join(this.topicsDir, id, "scorecard.json")) || null;
      if (!eventCount && (hasTopicPackEvents || hasRawData)) {
        const pack = this.getTopicPack(id);
        eventCount = pack?.events?.length || 0;
        if (!scorecard && pack?.scorecard) scorecard = pack.scorecard;
      }

      const tier = rawMeta.tier || preset.tier;
      const playable = Boolean(
        rawMeta.playable !== undefined
          ? rawMeta.playable
          : hasTopicPackEvents || (hasRawData && eventCount > 0),
      );

      summaries.push({
        id,
        title: String(rawMeta.title || id),
        subtitle: String(rawMeta.subtitle || ""),
        tier,
        playable,
        tags: Array.isArray(rawMeta.tags) ? rawMeta.tags : [],
        stances: normalizeStancesMap(rawMeta.stances, preset.stances),
        ...(rawMeta.stances && typeof rawMeta.stances?.go === "object"
          ? { stancesDetail: rawMeta.stances }
          : {}),
        sceneTags: Array.isArray(rawMeta.sceneTags) ? rawMeta.sceneTags : preset.sceneTags,
        sampleDilemmas: Array.isArray(rawMeta.sampleDilemmas) && rawMeta.sampleDilemmas.length > 0
          ? rawMeta.sampleDilemmas
          : preset.sampleDilemmas,
        keywords: [
          ...new Set([
            ...(Array.isArray(rawMeta.keywords) ? rawMeta.keywords : []),
            ...(preset.keywords || []),
          ]),
        ],
        eventCount,
        scorecard,
      });
    }

    const tierRank = { flagship: 0, light: 1, showcase: 2 };
    summaries.sort((a, b) => (tierRank[a.tier] ?? 9) - (tierRank[b.tier] ?? 9));
    return summaries;
  }

  getTopicPack(topicId) {
    const safeId = String(topicId || "").replace(/[^a-z0-9_-]/gi, "");
    if (!safeId) return null;

    const sig = this._packSignature(safeId);
    const cached = this.packCache.get(safeId);
    if (cached && cached.sig === sig) {
      return structuredClone(cached.pack);
    }

    const preset = TOPIC_PRESETS[safeId] || {
      tier: "light",
      stances: { go: "出发探索", stay: "稳守当下" },
      sceneTags: ["cover-ginkgo", ...DEFAULT_PAGE_SCENES, "ending-morning"],
      sampleDilemmas: [],
      keywords: [],
    };

    const topicDir = path.join(this.topicsDir, safeId);
    const diskTopic = readJsonSafe(path.join(topicDir, "topic.json"));
    const diskEvents = readJsonSafe(path.join(topicDir, "events.json"));
    const diskStory = readJsonSafe(path.join(topicDir, "story.json"));
    const diskSpectrum = readJsonSafe(path.join(topicDir, "spectrum.json"));
    const diskAssets = readJsonSafe(path.join(topicDir, "assets.json"));
    const diskScorecard = readJsonSafe(path.join(topicDir, "scorecard.json"));

    const dataTopics = readJsonSafe(path.join(this.dataDir, "topics.json"));
    const indexJson = readJsonSafe(path.join(this.topicsDir, "index.json"));
    const indexList = Array.isArray(indexJson) ? indexJson : (indexJson?.topics || []);
    const baseTopicEntry =
      (dataTopics?.topics || []).find((t) => t.id === safeId) ||
      indexList.find((t) => (t.id || t.topicId) === safeId);

    if (!diskTopic && !diskEvents && !baseTopicEntry) {
      return null;
    }

    const rawStancesSource = diskTopic?.stances || baseTopicEntry?.stances;
    const topic = {
      ...(baseTopicEntry || {}),
      ...(diskTopic || {}),
      id: safeId,
      title: String(diskTopic?.title || baseTopicEntry?.title || safeId),
      subtitle: String(diskTopic?.subtitle || baseTopicEntry?.subtitle || ""),
      tier: String(diskTopic?.tier || preset.tier),
      stances: normalizeStancesMap(rawStancesSource, preset.stances),
      ...(rawStancesSource && typeof rawStancesSource?.go === "object"
        ? { stancesDetail: rawStancesSource }
        : {}),
      tags: Array.isArray(diskTopic?.tags) ? diskTopic.tags : (baseTopicEntry?.tags || []),
      sceneTags: Array.isArray(diskTopic?.sceneTags) ? diskTopic.sceneTags : preset.sceneTags,
      sampleDilemmas: Array.isArray(diskTopic?.sampleDilemmas) && diskTopic.sampleDilemmas.length
        ? diskTopic.sampleDilemmas
        : preset.sampleDilemmas,
    };

    let events = normalizeEventsList(safeId, diskEvents);
    if (events.length === 0) {
      const rawCorpus = readJsonSafe(path.join(this.dataDir, "raw", `${safeId}.json`));
      const curated = readJsonSafe(path.join(this.dataDir, "curated", `${safeId}.events.json`));
      events = extractFallbackEventsFromRaw(
        safeId,
        rawCorpus?.items || [],
        curated?.events || [],
      );
    }

    const fallbackStory = buildFallbackStory(safeId, topic, events);
    const story = hydrateStoryGraph(diskStory, events, fallbackStory);

    const computedSpectrum = buildSpectrumFromEvents(safeId, topic.title, events);
    const spectrum = normalizeSpectrumData(diskSpectrum, computedSpectrum);

    const assets = diskAssets || {
      cover: "cover-ginkgo",
      pages: DEFAULT_PAGE_SCENES,
      endings: {
        "ending-go": "ending-morning",
        "ending-stay": "ending-morning",
        "ending-reconcile": "ending-morning",
      },
      flowClips: {
        "cover-ginkgo": "/flow/cover-ginkgo.mp4",
        "office-rain": "/flow/office-rain.mp4",
        "ending-morning": "/flow/ending-morning.mp4",
      },
    };

    const scorecard = diskScorecard || {
      topicId: safeId,
      source: diskEvents ? "topic-pack" : "fallback-curated",
      eventsPassed: events.length,
      verbatimPassRate: 1,
    };

    const pack = {
      topic,
      events,
      story,
      spectrum,
      assets,
      scorecard,
    };

    this.packCache.set(safeId, { sig, pack });
    return structuredClone(pack);
  }
}

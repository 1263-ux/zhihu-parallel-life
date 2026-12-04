import { checkTextTone } from "./judge.mjs";
import { formatStanceText } from "./topicStore.mjs";

function charBigrams(str) {
  const clean = String(str || "").replace(/[\s，。！？、；：“”‘’（）()/?!.,-]/g, "").toLowerCase();
  const grams = new Set();
  for (let i = 0; i < clean.length - 1; i++) {
    grams.add(clean.slice(i, i + 2));
  }
  return grams;
}

const TOPIC_SEMANTIC_HINTS = {
  "bigtech-to-phd": ["读博", "申博", "博士", "实验室", "学术", "导师", "科研", "脱产", "教职"],
  "tier1-vs-hometown": ["回老家", "一线", "北上广深", "二线", "三线", "北漂", "深漂", "沪漂", "房租", "买房"],
  "civil-service-vs-private": ["考公", "考编", "公务员", "体制内", "编制", "事业编", "选调", "铁饭碗", "上岸"],
  "pivot-to-ai": ["转行", "大模型", "ai", "人工智能", "agent", "算法岗", "提示词", "零基础", "跨行"],
  "study-abroad-vs-domestic": ["留学", "出国", "港硕", "英硕", "美硕", "海归", "水硕", "雅思", "托福", "offer"],
  "love-vs-career": ["异地", "异地恋", "奔赴", "为爱", "男朋友", "女朋友", "对象", "另一半", "同城", "分手"],
  "startup-vs-stable": ["创业", "单干", "自由职业", "一人公司", "副业", "合伙", "自己干", "独立开发", "工作室"],
  "marriage-vs-single": ["结婚", "婚姻", "单身", "独身", "催婚", "相亲", "彩礼", "领证", "生育", "不婚"],
};

function clampStamp(v, fb = 64) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(30, Math.min(92, n)) : fb;
}

/**
 * Deterministic <2ms TF-IDF / keyword + character-bigram matcher & persona extractor.
 * Guarantees instant, empathetic persona output even with zero LLM keys or under 429s.
 */
export function matchDilemmaDeterministic(
  text,
  playableTopics,
  preferredTopicId,
  { gender = "", personalityProfile = null } = {},
) {
  const input = String(text || "").trim() || "站在人生的十字路口，不知道该向前迈一步还是稳守当下";
  const lower = input.toLowerCase();
  const inputGrams = charBigrams(input);

  let bestTopic = playableTopics[0];
  let bestScore = -1;

  for (const t of playableTopics) {
    let score = 0;
    if (preferredTopicId && t.id === preferredTopicId) {
      score += 4.5;
    }
    const hints = [...(t.keywords || []), ...(TOPIC_SEMANTIC_HINTS[t.id] || [])];
    for (const kw of hints) {
      if (lower.includes(String(kw).toLowerCase())) {
        score += kw.length >= 3 ? 3.2 : 2.2;
      }
    }
    for (const tag of t.tags || []) {
      if (lower.includes(String(tag).toLowerCase())) {
        score += 2.0;
      }
    }
    const corpusRef = `${t.title} ${t.subtitle} ${(t.sampleDilemmas || []).join(" ")}`;
    const refGrams = charBigrams(corpusRef);
    let overlap = 0;
    for (const g of inputGrams) {
      if (refGrams.has(g)) overlap++;
    }
    score += overlap * 0.35;

    // Slight tie-breaker toward flagship when input is ultra-generic
    if (t.tier === "flagship") score += 0.15;

    if (score > bestScore) {
      bestScore = score;
      bestTopic = t;
    }
  }

  // Extract protagonist persona signals directly from user's sentence + optional quiz profile
  const ageMatch = input.match(/([234]\d)\s*岁/);
  const yearMatch = input.match(/(?:工作|打拼|毕业|北漂|深漂|沪漂)\s*([一二三四五六七八九十\d]+)\s*年/);
  const archetypeName = String(personalityProfile?.archetypeName || "").trim();
  const genes = personalityProfile?.genes && typeof personalityProfile.genes === "object"
    ? personalityProfile.genes
    : null;

  const roleHint =
    /应届|秋招|春招|毕业/.test(input) ? "应届站在岔路口的毕业生"
    : /留学|港硕|英硕|美硕|雅思/.test(input) ? "握着申请账单掂量远方的求学者"
    : /异地|男朋友|女朋友|对象|结婚|催婚|相亲/.test(input) ? "在亲密关系与自我边界间权衡的当事人"
    : /创业|自由职业|单干|副业/.test(input) ? "渴望掌控方向盘的破局试水者"
    : /大厂|互联网|算法|开发|程序员|码农|ai|大模型/i.test(input) ? "在工位灯光下反复盘算的职场人"
    : /深圳|北京|上海|广州|杭州|北漂|深漂|沪漂|一线/.test(input) ? "在异乡灯火里掂量去留的赶路人"
    : "在现实账单与心气之间寻找支点的人";

  const stagePrefix = ageMatch
    ? `${ageMatch[1]}岁`
    : yearMatch
      ? `入行${yearMatch[1]}年`
      : archetypeName
        ? archetypeName.slice(0, 8)
        : "此刻";
  const stageLabel = `${stagePrefix} · ${roleHint}`.slice(0, 28);

  const concernDetectors = [
    { re: /熬夜|身体|加班|救火|卷|累|内耗/, tag: "精力透支" },
    { re: /首付|房贷|买房|房租|攒不下|存款|降薪|年薪|收入|钱|学费/, tag: "现金流与底气" },
    { re: /延毕|年龄|35岁|超龄|大龄|时间|催婚/, tag: "年龄与时序窗口" },
    { re: /稳定|编制|上岸|裁员|失业|铁饭碗/, tag: "长期确定性" },
    { re: /父母|老家|结婚|伴侣|对象|家人|异地/, tag: "关系与归属感" },
    { re: /后悔|不甘心|梦想|学术|热爱|自我|自由/, tag: "心气与不甘" },
  ];

  const concernTags = [];
  for (const cd of concernDetectors) {
    if (cd.re.test(input) && concernTags.length < 4) {
      concernTags.push(cd.tag);
    }
  }
  if (concernTags.length < 2) {
    for (const fallbackTag of (bestTopic?.tags || ["沉没成本", "现实账本", "长远退路"])) {
      if (!concernTags.includes(fallbackTag) && concernTags.length < 3) {
        concernTags.push(fallbackTag);
      }
    }
  }

  const goShort = formatStanceText(bestTopic?.stances?.go, "迈出那一步").split("·")[0].trim();
  const stayShort = formatStanceText(bestTopic?.stances?.stay, "守住当下").split("·")[0].trim();
  const coreTension = `「${goShort}」的不甘心 vs 「${stayShort}」的现实账本`;

  const leapBias = genes ? Math.round((Number(genes.leap || 50) - 50) * 0.16) : 0;
  const anchorBias = genes ? Math.round((Number(genes.anchor || 50) - 50) * 0.16) : 0;
  const enduranceBias = genes ? Math.round((Number(genes.endurance || 50) - 50) * 0.14) : 0;

  const initialStamps = {
    savings: clampStamp((/攒不下|没钱|裸辞|脱产|水硕/.test(input) ? 55 : 68) + anchorBias),
    passion: clampStamp((/熬夜|乏味|累|内耗|迷茫/.test(input) ? 62 : 74) + leapBias),
    timeline: clampStamp((ageMatch && Number(ageMatch[1]) >= 30 ? 54 : 66) + enduranceBias),
    fallback: clampStamp((/裸辞|脱产|梭哈|孤注一掷/.test(input) ? 56 : 66) + anchorBias),
  };

  const genderTouch = gender === "she" ? "她" : gender === "he" ? "他" : "";
  const openingReflection = archetypeName
    ? `听见你作为「${archetypeName}」心底的拉扯了——既舍不得手里的退路，又怕五年后想起今天没敢翻开的那一页。我们先借知乎亲历者的真话，把两条平行时间线预演一遍。`
    : `听见你心里的拉扯了——既舍不得手里的退路，又怕多年后想起今天没敢翻开的那一页${genderTouch ? "。" : "。"}我们先借几位知乎亲历者的真话，把这五年的晴雨预演一遍。`;

  const confidence = Math.min(0.98, +(0.58 + Math.min(bestScore, 10) * 0.04).toFixed(2));

  return {
    topicId: bestTopic.id,
    matchedTopicTitle: bestTopic.title,
    confidence,
    persona: {
      stageLabel,
      coreTension,
      concernTags,
      openingReflection,
      initialStamps,
    },
  };
}

/**
 * Stage ① Engine: POST /api/dilemma
 * Uses LLM router (Primary K-Station -> Secondary Zhida) with strict JSON schema
 * and seamless sub-100ms deterministic fallback.
 */
export async function analyzeDilemma({
  text,
  preferredTopicId,
  gender = "",
  personalityProfile = null,
  topicStore,
  llmRouter,
}) {
  const startedAt = Date.now();
  const allTopics = topicStore.listTopics();
  const playableTopics = allTopics.filter((t) => {
    const pack = topicStore.getTopicPack(t.id);
    return pack && Array.isArray(pack.events) && pack.events.length > 0;
  });

  if (playableTopics.length === 0) {
    throw new Error("No playable topic packs available");
  }

  const cleanText = String(text || "").trim().slice(0, 400);
  const normGender = gender === "she" || gender === "he" ? gender : "";
  const det = matchDilemmaDeterministic(cleanText, playableTopics, preferredTopicId, {
    gender: normGender,
    personalityProfile,
  });

  if (!cleanText) {
    return {
      ...det,
      mode: "fallback",
      provider: "fallback",
      cached: false,
      latencyMs: Date.now() - startedAt,
    };
  }

  const catalogLines = playableTopics
    .map((t) => `- ${t.id}: 《${t.title}》（${t.subtitle}）`)
    .join("\n");

  const profileNote = [
    normGender ? `主角视角：${normGender === "she" ? "女性视角(她)" : "男性视角(他)"}` : "",
    personalityProfile?.archetypeName ? `性格测试画像：${personalityProfile.archetypeName}` : "",
    personalityProfile?.genes ? `性格基因权重：${JSON.stringify(personalityProfile.genes)}` : "",
  ]
    .filter(Boolean)
    .join("；");

  const llmResp = await llmRouter.completeJson({
    task: "dilemma-match",
    cachePayload: {
      text: cleanText,
      preferredTopicId: preferredTopicId || "",
      gender: normGender,
      archetype: personalityProfile?.archetypeName || "",
    },
    messages: [
      {
        role: "system",
        content:
          "你是《如果当初·知乎平行人生》绘本馆的引路伙伴刘看山。请读懂用户的一句话人生纠结，从候选议题中选出最贴切的一个topicId，并提取温暖克制的主角画像（只映照处境，绝不替用户做决定、不说教）。严格只输出JSON。",
      },
      {
        role: "user",
        content: `候选议题：\n${catalogLines}\n${preferredTopicId ? `用户当前浏览议题偏好：${preferredTopicId}\n` : ""}${profileNote ? `用户画像线索：${profileNote}\n` : ""}用户纠结：「${cleanText}」\n\n严格输出JSON格式：\n{"topicId":"候选id之一","confidence":0.9,"persona":{"stageLabel":"12字内年龄与处境标签","coreTension":"18字内核心拉扯","concernTags":["顾虑1","顾虑2","顾虑3"],"openingReflection":"刘看山温柔清醒的1-2句开场回应（55字内，不评判选择）","initialStamps":{"savings":60,"passion":70,"timeline":60,"fallback":65}}}`,
      },
    ],
  });

  if (!llmResp.ok || !llmResp.data) {
    return {
      ...det,
      mode: "fallback",
      provider: "fallback",
      cached: false,
      latencyMs: Date.now() - startedAt,
    };
  }

  const raw = llmResp.data;
  const matched = playableTopics.find((t) => t.id === raw.topicId) ||
    playableTopics.find((t) => t.id === det.topicId) ||
    playableTopics[0];

  const rawP = raw.persona && typeof raw.persona === "object" ? raw.persona : {};
  const openingCandidate = String(rawP.openingReflection || "").trim();
  const safeOpening = openingCandidate && checkTextTone(openingCandidate).ok
    ? openingCandidate.slice(0, 110)
    : det.persona.openingReflection;

  const tags = Array.isArray(rawP.concernTags)
    ? rawP.concernTags.map((x) => String(x).trim()).filter(Boolean).slice(0, 4)
    : [];

  return {
    topicId: matched.id,
    matchedTopicTitle: matched.title,
    confidence: Math.max(0.5, Math.min(0.99, Number(raw.confidence) || det.confidence)),
    persona: {
      stageLabel: String(rawP.stageLabel || det.persona.stageLabel).trim().slice(0, 28),
      coreTension: String(rawP.coreTension || det.persona.coreTension).trim().slice(0, 36),
      concernTags: tags.length >= 2 ? tags : det.persona.concernTags,
      openingReflection: safeOpening,
      initialStamps: {
        savings: clampStamp(rawP.initialStamps?.savings, det.persona.initialStamps.savings),
        passion: clampStamp(rawP.initialStamps?.passion, det.persona.initialStamps.passion),
        timeline: clampStamp(rawP.initialStamps?.timeline, det.persona.initialStamps.timeline),
        fallback: clampStamp(rawP.initialStamps?.fallback, det.persona.initialStamps.fallback),
      },
    },
    mode: "llm",
    provider: llmResp.provider,
    cached: Boolean(llmResp.cached),
    latencyMs: Date.now() - startedAt,
  };
}

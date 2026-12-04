import { checkTextTone, judgeAndHealStory } from "./judge.mjs";

const YEAR_BUCKETS_BY_PAGE = ["y0", "y1", "y3", "y5"];
const SLICE_KINDS_BY_PAGE = ["wechat", "sms-bill", "email", "memo"];

function dominantGeneFromProfile(personalityProfile) {
  const genes = personalityProfile?.genes;
  if (!genes || typeof genes !== "object") return "";
  const entries = ["leap", "anchor", "endurance", "regret"].map((k) => [k, Number(genes[k] ?? 50)]);
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0]?.[0] || "";
}

function buildParallelEnrichments(canonicalPack, { gender = "", personalityProfile = null, openingLine = "" } = {}) {
  const events = canonicalPack.events || [];
  const topicTitle = canonicalPack.topic?.title || "人生岔路";
  const domGene = dominantGeneFromProfile(personalityProfile);
  const archetypeName = String(personalityProfile?.archetypeName || "").trim();
  const baseCurve = canonicalPack.story?.fiveYearBaseline || {
    goCurve: [62, 54, 68, 82],
    stayCurve: [68, 72, 70, 76],
  };

  const genes = personalityProfile?.genes || {};
  const leapShift = Math.round((Number(genes.leap ?? 50) - 50) * 0.14);
  const anchorShift = Math.round((Number(genes.anchor ?? 50) - 50) * 0.14);
  const clampCurve = (n) => Math.max(25, Math.min(96, Math.round(n)));

  const goCurve = (baseCurve.goCurve || [62, 54, 68, 82]).map((v, idx) =>
    clampCurve(v + (idx >= 2 ? leapShift : Math.round(leapShift * 0.5))),
  );
  const stayCurve = (baseCurve.stayCurve || [68, 72, 70, 76]).map((v, idx) =>
    clampCurve(v + (idx <= 1 ? anchorShift : Math.round(anchorShift * 0.6))),
  );

  const highPool = [...events].filter((e) => Number(e.votes || 0) >= 50).sort((a, b) => b.votes - a.votes);
  const lowPool = [...events].filter((e) => Number(e.votes || 0) <= 20).sort((a, b) => a.votes - b.votes);

  const pickEventForPage = (pool, pageIdx) => {
    if (!pool.length) return events[pageIdx % Math.max(1, events.length)] || null;
    const yb = YEAR_BUCKETS_BY_PAGE[pageIdx] || "y1";
    const geneMatched = domGene
      ? pool.filter((e) => Array.isArray(e.geneAffinity) && e.geneAffinity.includes(domGene) && e.yearBucket === yb)
      : [];
    if (geneMatched.length) return geneMatched[pageIdx % geneMatched.length];
    const yearMatched = pool.filter((e) => e.yearBucket === yb);
    if (yearMatched.length) return yearMatched[pageIdx % yearMatched.length];
    return pool[pageIdx % pool.length];
  };

  const sliceTemplates = [
    {
      kind: "wechat",
      sender: "置顶好友",
      timestamp: "23:42",
      body: `刚看你还在纠结「${openingLine ? openingLine.slice(0, 22) : topicTitle}」，不管最后拍板哪条路，周末出来吃顿热乎的。`,
    },
    {
      kind: "sms-bill",
      sender: "银行动账通知",
      timestamp: "09:15",
      body: `【月度账单提醒】第 1 年磨合期收支已结算，应急储备金水位稳定${archetypeName ? `（${archetypeName}账本）` : ""}。`,
    },
    {
      kind: "email",
      sender: "阶段回执",
      timestamp: "18:06",
      body: `关于《${topicTitle}》第 3 年深水区的阶段确认函：褪去最初滤镜后，你留下的真实作品开始算数了。`,
    },
    {
      kind: "memo",
      sender: "深夜备忘录",
      timestamp: "01:18",
      body: `写给五年前站在岔路口的${gender === "she" ? "她" : gender === "he" ? "他" : "自己"}：不必美化没走的那条路，你走过的每一步都没白费。`,
    },
  ];

  const ghostTemplates = [
    "平行时空的另一端，那个选了相反方向的你，今晚也在窗前算着同一笔得失账。",
    "第 2 年的雨夜里，另一条时间线上的你少了一份焦灼，但也多了一句没说出口的『如果当初』。",
    "走到第 3 年深水区，两条平行轨迹的滤镜都碎了，剩下的全靠各自的心气撑着。",
    "第 4 年破晓时分，平行世界的你发来信号：原来两条路殊途同归，都是和自己和解。",
  ];

  const pageExtras = [0, 1, 2, 3].map((idx) => ({
    realitySlice: {
      ...sliceTemplates[idx],
      kind: SLICE_KINDS_BY_PAGE[idx],
    },
    parallelGhostLine: ghostTemplates[idx],
    clashVoices: {
      highVoteSurvivor: pickEventForPage(highPool, idx),
      silentWhisper: pickEventForPage(lowPool, idx),
    },
  }));

  return {
    fiveYearForecast: {
      years: ["第1年", "第2年", "第3年", "第4年"],
      goCurve,
      stayCurve,
      dominantGene: domGene || "endurance",
      archetypeName: archetypeName || "清醒漫游者",
    },
    pageExtras,
  };
}

function personalizeStoryDeterministically(
  canonicalPack,
  dilemmaText,
  persona,
  { gender = "", personalityProfile = null } = {},
) {
  const story = structuredClone(canonicalPack.story);

  if (persona?.initialStamps && typeof persona.initialStamps === "object") {
    story.initialStamps = {
      savings: Number(persona.initialStamps.savings ?? story.initialStamps.savings),
      passion: Number(persona.initialStamps.passion ?? story.initialStamps.passion),
      timeline: Number(persona.initialStamps.timeline ?? story.initialStamps.timeline),
      fallback: Number(persona.initialStamps.fallback ?? story.initialStamps.fallback),
    };
  } else if (personalityProfile?.genes && typeof personalityProfile.genes === "object") {
    const g = personalityProfile.genes;
    const clamp = (v) => Math.max(30, Math.min(92, Math.round(v)));
    story.initialStamps = {
      savings: clamp(story.initialStamps.savings + (Number(g.anchor ?? 50) - 50) * 0.15),
      passion: clamp(story.initialStamps.passion + (Number(g.leap ?? 50) - 50) * 0.15),
      timeline: clamp(story.initialStamps.timeline + (Number(g.endurance ?? 50) - 50) * 0.12),
      fallback: clamp(story.initialStamps.fallback + (Number(g.anchor ?? 50) - 50) * 0.12),
    };
  }

  const enrich = buildParallelEnrichments(canonicalPack, {
    gender,
    personalityProfile,
    openingLine: dilemmaText,
  });
  story.fiveYearForecast = enrich.fiveYearForecast;
  story.pages = (story.pages || []).map((p, idx) => ({
    ...p,
    realitySlice: p.realitySlice || enrich.pageExtras[idx]?.realitySlice,
    parallelGhostLine: p.parallelGhostLine || enrich.pageExtras[idx]?.parallelGhostLine,
    clashVoices: p.clashVoices || enrich.pageExtras[idx]?.clashVoices,
  }));

  return story;
}

/**
 * Stages ② & ③: POST /api/story
 * Personalizes 4-page narrative strictly referencing verified eventIds,
 * THEN runs the Independent Judge pass (`judgeAndHealStory`) to guarantee
 * 100% verbatim quotes, valid eventIds, and non-judgmental tone.
 */
export async function generatePersonalizedStory({
  topicId,
  dilemmaText = "",
  userOpeningLine = "",
  gender = "",
  personalityProfile = null,
  persona = null,
  topicStore,
  llmRouter,
  enableLlmJudge = false,
  _testDraftStory = null,
}) {
  const startedAt = Date.now();
  const pack = topicStore.getTopicPack(topicId);
  if (!pack || !pack.events.length) {
    return null;
  }

  // Test hook for direct judge fault-injection in V5 automated suite
  if (_testDraftStory && typeof _testDraftStory === "object") {
    const judged = await judgeAndHealStory({
      draftStory: _testDraftStory,
      canonicalPack: pack,
      llmRouter,
      enableLlmJudge,
      remainingBudgetMs: 2000,
    });
    return {
      topicId: pack.topic.id,
      story: judged.story,
      judge: judged.judge,
      mode: "llm",
      provider: "test-draft",
      cached: false,
      latencyMs: Date.now() - startedAt,
    };
  }

  const effectiveOpening = String(userOpeningLine || dilemmaText || "").trim().slice(0, 320);
  const normGender = gender === "she" || gender === "he" ? gender : "";
  const enrich = buildParallelEnrichments(pack, {
    gender: normGender,
    personalityProfile,
    openingLine: effectiveOpening,
  });

  // Fast deterministic personalization when no user-specific dilemma or profile is supplied
  if (!effectiveOpening && !persona?.stageLabel && !personalityProfile?.archetypeName) {
    const detDraft = personalizeStoryDeterministically(pack, "", persona, {
      gender: normGender,
      personalityProfile,
    });
    const judged = await judgeAndHealStory({
      draftStory: detDraft,
      canonicalPack: pack,
    });
    return {
      topicId: pack.topic.id,
      story: judged.story,
      judge: judged.judge,
      mode: "fallback",
      provider: "fallback",
      cached: false,
      latencyMs: Date.now() - startedAt,
    };
  }

  // Compact verified event catalog prioritized by dominant personality gene when present
  const domGene = dominantGeneFromProfile(personalityProfile);
  const prioritizedEvents = domGene
    ? [...pack.events].sort((a, b) => {
        const hitA = Array.isArray(a.geneAffinity) && a.geneAffinity.includes(domGene) ? 1 : 0;
        const hitB = Array.isArray(b.geneAffinity) && b.geneAffinity.includes(domGene) ? 1 : 0;
        return hitB - hitA;
      })
    : pack.events;

  const eventMenu = prioritizedEvents.slice(0, 20).map((ev) => ({
    eventId: ev.eventId,
    stage: ev.stage,
    stance: ev.stance,
    votes: ev.votes,
    title: ev.title,
    preview: ev.quote.slice(0, 28),
  }));

  const baseSkeleton = pack.story.pages.map((p) => ({
    pageIndex: p.pageIndex,
    stage: p.stage,
    sceneTag: p.sceneTag,
    defaultCitedIds: p.citedEventIds,
  }));

  const llmResp = await llmRouter.completeJson({
    task: "story-personalize",
    cachePayload: {
      topicId: pack.topic.id,
      dilemmaText: effectiveOpening,
      gender: normGender,
      archetype: personalityProfile?.archetypeName || "",
      stageLabel: persona?.stageLabel || "",
    },
    messages: [
      {
        role: "system",
        content:
          "你是暖纸水彩互动绘本《如果当初·知乎平行人生》的叙事编织者。根据用户处境与性格底色定制4页第二人称绘本叙事。铁律：1.每页citedEventIds只能从给定候选eventId列表中原样挑选1-2个，严禁自造ID、严禁改写原话；2.语气温润克制，只呈现两难账本，绝不说教、绝不出现“你应该/必须/XX%的人后悔”；3.每页提供2个有温度的选择（go与stay方向）。严格只输出JSON。",
      },
      {
        role: "user",
        content: `议题：《${pack.topic.title}》\n用户纠结：「${effectiveOpening || pack.topic.subtitle}」\n主角设定：${JSON.stringify({
          gender: normGender ? (normGender === "she" ? "她/女性视角细节" : "他/男性视角细节") : "通用第二人称",
          archetypeName: personalityProfile?.archetypeName || "",
          dominantGene: domGene || "",
          stageLabel: persona?.stageLabel || "",
          coreTension: persona?.coreTension || "",
          concernTags: persona?.concernTags || [],
        })}\n4页骨架：${JSON.stringify(baseSkeleton)}\n已校验真实事件池（仅允许引用以下eventId）：\n${JSON.stringify(eventMenu)}\n\n严格输出JSON：\n{"pages":[{"pageIndex":0,"title":"10字内标题","narrative":"55-90字第二人称绘本叙述","kanshanComment":"35字内刘看山旁白（只评判证据不评判选择）","citedEventIds":["真实eventId"],"choices":[{"id":"p1-a","label":"20字内选项A","subtext":"18字内注脚","stance":"go","stampDelta":{"savings":-8,"passion":12,"timeline":-4,"fallback":-5}},{"id":"p1-b","label":"20字内选项B","subtext":"18字内注脚","stance":"stay","stampDelta":{"savings":8,"passion":-4,"timeline":4,"fallback":8}}]}]}`,
      },
    ],
  });

  if (!llmResp.ok || !llmResp.data) {
    const detDraft = personalizeStoryDeterministically(pack, effectiveOpening, persona, {
      gender: normGender,
      personalityProfile,
    });
    const judged = await judgeAndHealStory({
      draftStory: detDraft,
      canonicalPack: pack,
    });
    return {
      topicId: pack.topic.id,
      story: {
        ...judged.story,
        ...(effectiveOpening ? { userOpeningLine: effectiveOpening } : {}),
      },
      judge: judged.judge,
      mode: "fallback",
      provider: "fallback",
      cached: false,
      latencyMs: Date.now() - startedAt,
    };
  }

  const rawPages = Array.isArray(llmResp.data.pages) ? llmResp.data.pages : [];
  const enrichedPages = [0, 1, 2, 3].map((idx) => ({
    ...(rawPages[idx] || {}),
    realitySlice: rawPages[idx]?.realitySlice || enrich.pageExtras[idx]?.realitySlice,
    parallelGhostLine: rawPages[idx]?.parallelGhostLine || enrich.pageExtras[idx]?.parallelGhostLine,
    clashVoices: enrich.pageExtras[idx]?.clashVoices,
  }));

  const mergedDraft = {
    initialStamps: persona?.initialStamps || pack.story.initialStamps,
    fiveYearForecast: enrich.fiveYearForecast,
    pages: enrichedPages,
    endings: Array.isArray(llmResp.data.endings) ? llmResp.data.endings : pack.story.endings,
  };

  const elapsed = Date.now() - startedAt;
  const judged = await judgeAndHealStory({
    draftStory: mergedDraft,
    canonicalPack: pack,
    llmRouter,
    enableLlmJudge,
    remainingBudgetMs: Math.max(0, 4200 - elapsed),
  });

  return {
    topicId: pack.topic.id,
    story: {
      ...judged.story,
      ...(effectiveOpening ? { userOpeningLine: effectiveOpening } : {}),
    },
    judge: judged.judge,
    mode: "llm",
    provider: llmResp.provider,
    cached: Boolean(llmResp.cached),
    latencyMs: Date.now() - startedAt,
  };
}

function resolveEnding(story, choicesMade = [], requestedEndingId = "") {
  if (requestedEndingId) {
    const exact = story.endings.find((e) => e.id === requestedEndingId);
    if (exact) return exact;
  }
  let goCount = 0;
  let stayCount = 0;
  for (const ch of choicesMade) {
    if (ch?.stance === "go" || String(ch?.choiceId || "").includes("go") || String(ch?.choiceId || "").endsWith("-a")) {
      goCount++;
    } else if (ch?.stance === "stay" || String(ch?.choiceId || "").includes("stay") || String(ch?.choiceId || "").endsWith("-b")) {
      stayCount++;
    }
  }
  const targetStance = goCount > stayCount ? "go" : stayCount > goCount ? "stay" : "mixed";
  return story.endings.find((e) => e.stance === targetStance) || story.endings[0];
}

/**
 * Stage ④: POST /api/closing
 * Liu Kanshan's witty, clear-eyed 2-sentence reflection ("只评判证据，不评判选择")
 * grounded in `spectrum.json` (high-vote survivors vs low-vote <=15 whispers).
 */
export async function generateClosing({
  topicId,
  dilemmaText = "",
  choicesMade = [],
  endingId = "",
  flippedEventIds = [],
  topicStore,
  llmRouter,
}) {
  const startedAt = Date.now();
  const pack = topicStore.getTopicPack(topicId);
  if (!pack || !pack.events.length) return null;

  const chosenEnding = resolveEnding(pack.story, choicesMade, endingId);
  const sortedByVotes = [...pack.events].sort((a, b) => b.votes - a.votes);
  const topSurvivor = sortedByVotes[0];
  const quietPool = sortedByVotes.filter((e) => e.votes <= (pack.spectrum.quietThreshold || 15));
  const quietWhisper = quietPool[quietPool.length - 1] || sortedByVotes[sortedByVotes.length - 1];

  const flippedSet = new Set((flippedEventIds || []).map(String));
  const userFlipped = pack.events.find((e) => flippedSet.has(e.eventId));

  const highlightedMap = new Map();
  if (topSurvivor) highlightedMap.set(topSurvivor.eventId, topSurvivor);
  if (quietWhisper) highlightedMap.set(quietWhisper.eventId, quietWhisper);
  if (userFlipped) highlightedMap.set(userFlipped.eventId, userFlipped);
  const highlightedQuotes = [...highlightedMap.values()].slice(0, 3);

  const spectrumSummary = {
    totalEvents: pack.spectrum.totalEvents ?? pack.events.length,
    medianVotes: pack.spectrum.medianVotes ?? 0,
    quietCount: pack.spectrum.quietCount ?? quietPool.length,
    highVoteMax: pack.spectrum.maxVotes ?? (topSurvivor?.votes || 0),
    stanceBreakdown: pack.spectrum.stanceBreakdown || { go: 0, stay: 0, mixed: 0 },
  };

  const fallbackClosing =
    `在「${pack.topic.title}」的声音光谱里，${spectrumSummary.highVoteMax} 赞的高亮回答写出了破局者的爽感，但中位数仅 ${spectrumSummary.medianVotes} 赞的那 ${spectrumSummary.quietCount} 条低语才藏着日常的真实摩擦。` +
    `你走到了「${chosenEnding.title}」，看山只替你摊开光谱两端的证据，至于哪份代价值得背负，答案永远在你手里。`;

  const choiceSummary = (choicesMade || [])
    .slice(0, 4)
    .map((c, idx) => `第${idx + 1}页:${c?.label || c?.choiceId || c?.stance || ""}`)
    .join("；");

  const llmResp = await llmRouter.completeJson({
    task: "closing-reflection",
    cachePayload: {
      topicId: pack.topic.id,
      endingId: chosenEnding.id,
      choiceSummary,
      dilemmaText: String(dilemmaText || "").trim().slice(0, 120),
    },
    messages: [
      {
        role: "system",
        content:
          "你是刘看山（蓝围巾北极狐，清醒温柔的同行挚友）。基于真实知乎「声音光谱」数据，为用户写恰好2句话（70-115字）的结局寄语。原则：只点明你听到的声音光谱差异（高赞幸存者 vs 低赞大多数低语，引用真实赞数），绝不评判用户的选择对错，绝不编造人群百分比。严格只输出JSON: {\"closingReflection\":\"两句话寄语\"}",
      },
      {
        role: "user",
        content: `议题：《${pack.topic.title}》\n用户纠结：「${String(dilemmaText || "").slice(0, 120)}」\n本局选择：${choiceSummary || "完成4页探索"} -> 结局「${chosenEnding.title}」\n声音光谱事实：共${spectrumSummary.totalEvents}条已校验原话，最高${spectrumSummary.highVoteMax}赞，中位数${spectrumSummary.medianVotes}赞，<=15赞低语共${spectrumSummary.quietCount}条。\n高赞代表（${topSurvivor?.votes || 0}赞）：「${topSurvivor?.quote || ""}」\n低赞代表（${quietWhisper?.votes || 0}赞）：「${quietWhisper?.quote || ""}」`,
      },
    ],
  });

  let closingReflection = fallbackClosing;
  let mode = "fallback";
  let provider = "fallback";
  let cached = false;

  if (llmResp.ok && typeof llmResp.data?.closingReflection === "string") {
    const candidate = llmResp.data.closingReflection.trim();
    if (candidate.length >= 24 && checkTextTone(candidate).ok) {
      closingReflection = candidate.slice(0, 200);
      mode = "llm";
      provider = llmResp.provider;
      cached = Boolean(llmResp.cached);
    }
  }

  return {
    topicId: pack.topic.id,
    endingId: chosenEnding.id,
    closingReflection,
    spectrumSummary,
    highlightedQuotes,
    mode,
    provider,
    cached,
    latencyMs: Date.now() - startedAt,
  };
}

/**
 * Optional Single-Turn Grounded Mentor Q&A: POST /api/mentor
 * Grounded strictly in verified `events.json` stances (`go | stay | mixed`),
 * NEVER impersonates a single Zhihu author, ALWAYS returns cited verbatim events + URLs.
 */
export async function answerMentorQuestion({
  topicId,
  question = "",
  stance = "all",
  dilemmaText = "",
  excludeEventIds = [],
  topicStore,
  llmRouter,
}) {
  const startedAt = Date.now();
  const pack = topicStore.getTopicPack(topicId);
  if (!pack || !pack.events.length) return null;

  const normalizedStance = ["go", "stay", "mixed"].includes(stance) ? stance : "all";
  const excluded = new Set(Array.isArray(excludeEventIds) ? excludeEventIds.map(String) : []);
  const basePool = normalizedStance === "all"
    ? pack.events
    : pack.events.filter((e) => e.stance === normalizedStance);
  const freshPool = basePool.filter((e) => !excluded.has(e.eventId));
  const candidates = freshPool.length >= 2 ? freshPool : basePool.length >= 2 ? basePool : pack.events;

  const cleanQ = String(question || "").trim().slice(0, 240) || "这条路三年后最大的真实落差是什么？";

  // Score candidate events by keyword/intent + character overlap + low-vote contrast
  const askMoney = /(钱|薪|收入|存款|房租|首付|账|补助|成本)/.test(cleanQ);
  const askRegret = /(后悔|值得|重来|当初|落差)/.test(cleanQ);
  const askHard = /(崩溃|熬|难|焦虑|失眠|压力|低谷)/.test(cleanQ);

  const qChars = new Set(cleanQ.replace(/[\s？?！!，,。.]/g, "").split(""));
  const scored = candidates.map((ev) => {
    let overlap = 0;
    for (const ch of qChars) {
      if (ev.quote.includes(ch) || ev.title.includes(ch)) overlap++;
    }
    if (askMoney && /(万|千|薪|钱|房租|存款|补助|收入|成本)/.test(ev.quote)) overlap += 4;
    if (askRegret && /(后悔|值得|庆幸|落差|选择|当初)/.test(ev.quote)) overlap += 4;
    if (askHard && (ev.sentiment === "negative" || /(熬|难|焦虑|压力|失眠|累)/.test(ev.quote))) overlap += 4;
    return { ev, score: overlap + (ev.votes <= 20 ? 0.5 : 0.2) };
  });
  scored.sort((a, b) => b.score - a.score);
  const topCitations = scored.slice(0, 3).map((s) => s.ev);

  const stanceLabelMap = {
    go: "选择出发的亲历者",
    stay: "选择稳守/劝慎重的亲历者",
    mixed: "经历过冷暖折中的亲历者",
    all: "不同立场的知乎亲历者",
  };
  const groupName = stanceLabelMap[normalizedStance];

  const intentLead = askMoney
    ? "翻开关于收入与现实成本的账页"
    : askHard
      ? "回到那些最难熬的深夜时刻"
      : askRegret
        ? "关于「三年后回看究竟后不后悔」"
        : `在《${pack.topic.title}》已收录的真实记录里`;

  const fallbackAnswer = topCitations.length >= 2
    ? `${intentLead}，${groupName}留下了两面值得对照的切片：一位答主（@${topCitations[0].authorName}，${topCitations[0].votes}赞，${topCitations[0].stage}）提到「${topCitations[0].quote}」；另一位答主（@${topCitations[1].authorName}，${topCitations[1].votes}赞，${topCitations[1].stage}）则记录了「${topCitations[1].quote}」。把这两份具体账单放在一起看，比单纯听一句“去或留”更有参考价值。`
    : `${intentLead}，有答主（@${topCitations[0].authorName}，${topCitations[0].votes}赞）真实记录道：「${topCitations[0].quote}」。你可以点击下方卡片回看完整原答语境。`;

  const disclaimer = "基于已校验知乎真实回答归纳，不代表或冒充任何单一答主；点击引文可直达知乎原答。";

  const llmResp = await llmRouter.completeJson({
    task: "mentor-qa",
    cachePayload: {
      topicId: pack.topic.id,
      stance: normalizedStance,
      question: cleanQ,
    },
    messages: [
      {
        role: "system",
        content:
          "你是《如果当初·知乎平行人生》的证据归纳助手。请仅根据下方给定的真实知乎亲历引文回答用户的追问。铁律：1.严禁冒充任何答主（禁止使用第一人称“我当年读博/我辞职”），必须用第三方客观综述口吻（如“在收录的亲历记录中，有答主提到…”）；2.只依据给定引文作答，不编造事实，不替用户做决定；3.citedEventIds必须从给定列表中选1-3个。严格输出JSON: {\"answer\":\"90-150字回答\",\"citedEventIds\":[\"id1\",\"id2\"]}",
      },
      {
        role: "user",
        content: `议题：《${pack.topic.title}》（视角：${groupName}）\n背景：「${String(dilemmaText || "").slice(0, 100)}」\n用户追问：「${cleanQ}」\n可用真实引文：\n${JSON.stringify(
          topCitations.map((c) => ({
            eventId: c.eventId,
            stage: c.stage,
            stance: c.stance,
            votes: c.votes,
            quote: c.quote,
          })),
        )}`,
      },
    ],
  });

  if (llmResp.ok && typeof llmResp.data?.answer === "string") {
    const candidateAns = llmResp.data.answer.trim();
    if (candidateAns.length >= 20 && checkTextTone(candidateAns).ok) {
      const eventsById = new Map(pack.events.map((e) => [e.eventId, e]));
      const picked = Array.isArray(llmResp.data.citedEventIds)
        ? llmResp.data.citedEventIds.map((id) => eventsById.get(String(id))).filter(Boolean)
        : [];
      const finalCitations = picked.length > 0 ? picked.slice(0, 3) : topCitations;
      return {
        topicId: pack.topic.id,
        stance: normalizedStance,
        answer: candidateAns.slice(0, 280),
        disclaimer,
        citations: finalCitations,
        mode: "llm",
        provider: llmResp.provider,
        cached: Boolean(llmResp.cached),
        latencyMs: Date.now() - startedAt,
      };
    }
  }

  return {
    topicId: pack.topic.id,
    stance: normalizedStance,
    answer: fallbackAnswer,
    disclaimer,
    citations: topCitations,
    mode: "fallback",
    provider: "fallback",
    cached: false,
    latencyMs: Date.now() - startedAt,
  };
}

/**
 * Multi-Turn Context-Aware Parallel-Self Dialogue: POST /api/parallel-self/chat
 * Portrays the player's OWN 3-years-later alternate self on the unchosen timeline
 * (never impersonating any real Zhihu user), grounded in verified Zhihu quotes.
 */
export async function chatWithParallelSelf({
  topicId,
  message = "",
  messages = null,
  history = [],
  chosenStance = "go",
  archetypeName = "",
  gender = "",
  userOpeningLine = "",
  dilemmaText = "",
  choicesMade = [],
  topicStore,
  llmRouter,
}) {
  const startedAt = Date.now();
  const pack = topicStore.getTopicPack(topicId);
  if (!pack || !pack.events.length) return null;

  // Support both `{ message, history }` and OpenAI-style `{ messages: [{ role, content }] }`
  let derivedMsg = String(message || "").trim();
  let normalizedHistory = Array.isArray(history) ? [...history] : [];
  if (Array.isArray(messages) && messages.length > 0) {
    const mapped = messages.map((m) => ({
      role: m?.role === "assistant" || m?.role === "parallel" ? "parallel" : "user",
      text: String(m?.content ?? m?.text ?? "").trim(),
      citedEventIds: Array.isArray(m?.citedEventIds) ? m.citedEventIds : undefined,
    }));
    if (!derivedMsg) {
      for (let i = mapped.length - 1; i >= 0; i--) {
        if (mapped[i].role === "user" && mapped[i].text) {
          derivedMsg = mapped[i].text;
          normalizedHistory = mapped.slice(0, i);
          break;
        }
      }
    } else if (normalizedHistory.length === 0) {
      normalizedHistory = mapped;
    }
  }

  const effectiveDilemma = String(userOpeningLine || dilemmaText || "").trim();
  const normGender = gender === "she" || gender === "he" ? gender : "";
  const oppositeStance = chosenStance === "stay" ? "go" : "stay";
  const oppositeLabel = oppositeStance === "go" ? "当年转身出发" : "当年选择留守";
  const cleanMsg = derivedMsg.slice(0, 260) || "这三年你过得还好吗？";

  // Collect already-cited eventIds from previous chat turns so multi-turn replies never repeat quotes
  const usedIds = new Set();
  const safeHistory = normalizedHistory.slice(-6);
  for (const turn of safeHistory) {
    if (Array.isArray(turn?.citedEventIds)) {
      for (const id of turn.citedEventIds) usedIds.add(String(id));
    }
  }

  const mentorBase = await answerMentorQuestion({
    topicId: pack.topic.id,
    question: cleanMsg,
    stance: oppositeStance,
    dilemmaText: effectiveDilemma,
    excludeEventIds: [...usedIds],
    topicStore,
    llmRouter: { completeJson: async () => ({ ok: false }) }, // fast candidate selection first
  });

  const topCitations = mentorBase?.citations || pack.events.slice(0, 2);
  const c0 = topCitations[0] || pack.events[0];
  const c1 = topCitations[1] || pack.events[1] || c0;

  const turnIdx = safeHistory.filter((t) => t?.role === "user").length;
  const askMoney = /(钱|薪|收入|存款|房租|首付|账|补助|赚|穷|花销)/.test(cleanMsg);
  const askHard = /(崩溃|熬|难|焦虑|失眠|哭|压力|累|顶不住|撑)/.test(cleanMsg);
  const askAdvice = /(劝|建议|回到今天|怎么选|冲还是留|该不该|值不值得)/.test(cleanMsg);
  const askRegret = /(后悔|遗憾|重来|回头看|值吗)/.test(cleanMsg);
  const archHint = archetypeName ? `以咱们「${archetypeName}」这种什么都爱在心里算透的性子` : "以咱俩一样的脾气";

  let fallbackReply;
  if (askMoney) {
    fallbackReply =
      oppositeStance === "go"
        ? `跟你说实账吧，不画大饼。刚转身出发那一年半，卡里数字缩水比我想象中刺眼，连请朋友吃饭都要先在心里盘算一遍。但熬过最紧的那段排异期后，焦虑反而从“怕没钱”变成了“我知道自己最坏也能兜底”。你现在手里只要留出六到十二个月的缓冲垫，日子比你今晚想象的抗造得多。`
        : `账面数字确实比另一边安稳，每个月按时到账的时候心里是踏实的。只是夜深人静偶尔也会算另一笔账：拿一部分想象力换来的确定感，到底划不划算？我现在倒是想通了——安稳本身不是妥协，只要别把所有安全感都押在单一一份工资上，留下来一样能攒出自己的底气。`;
  } else if (askHard) {
    fallbackReply = `${archHint}，最难熬的其实不是忙到凌晨两点，而是忙完关灯那一刻突然怀疑“这条路是不是只有我在硬撑”。我真在工位或者出租屋里悄悄崩溃过几次，后来发现扛过去靠的不是打鸡血，而是把那句“这辈子会不会毁了”拆小，只管把明天早上能做成的一件小事做完。天亮以后，情绪其实会自己退潮一半。`;
  } else if (askAdvice) {
    fallbackReply = `就算站在三年后，我也不会替你按头选哪一边——因为我知道，但凡有人替你拍板，过两年遇到坑你一定会怪自己当时没主见。两条路前两年都要交一笔绕不开的现实学费，区别只在于你更愿意用哪一种辛苦去换哪一种自由。别替没走的路透支今晚的睡眠，明天先拿 15 分钟去问一个真实走过的人。`;
  } else if (askRegret) {
    fallbackReply = `说实话，前一年确实有过好几个瞬间想把时间倒回你现在坐着的这个晚上，尤其看到老同学晒另一边的高光时刻。可真走到第三年，滤镜早就褪干净了——原来所谓“完美选项”根本不存在，你只是在挑一套自己扛得住的烦恼。我现在不后悔，但也真心羡慕你此刻手里还握着全部可能性。`;
  } else {
    fallbackReply =
      turnIdx === 0
        ? `刚刚窗外起风了，我顺手泡了杯热茶才坐下回你。在《${pack.topic.title}》选了另一边的这三年，其实既没有外人吹得那么爽，也没你现在翻来覆去想的那么可怕。真走下来才知道，人适应新生活的速度远比预演快。你现在最卡壳的，是钱、面子，还是怕以后回头看会不甘心？`
        : `听出来你还是放不下那个最核心的顾虑。说句掏心窝的，${archHint}，咱们最容易犯的毛病就是把“选错一次”脑补成“彻底翻不了盘”。这三年我最大的变化，是慢慢接受了生活本来就不是单行道——真不合适还可以调头，只是得先诚实面对自己当下最承受不起失去什么。你呢，如果只保一样东西，你最不想丢的是什么？`;
  }

  const historyDigest = safeHistory
    .map((t) => `${t?.role === "user" ? "当下的我" : "3年后的我"}: ${String(t?.text || "").slice(0, 120)}`)
    .join("\n");
  const choiceDigest = Array.isArray(choicesMade)
    ? choicesMade.slice(0, 4).map((c, i) => `第${i + 1}年:${c?.label || c?.stance || ""}`).join("；")
    : "";

  const llmResp = await llmRouter.completeJson({
    task: "parallel-self-chat",
    allowPlainText: true,
    temperature: 0.72,
    timeoutMs: 10500,
    cachePayload: {
      topicId: pack.topic.id,
      oppositeStance,
      turnIdx,
      cleanMsg,
      historyDigest: historyDigest.slice(-220),
    },
    messages: [
      {
        role: "system",
        content:
          "你扮演「3年后在平行宇宙选择了另一条路的用户自己」，深夜在书桌边和当下的自己像老朋友一样平静聊天。\n核心要求：\n1. 极度真实、克制、有生活温度与日常细节（像真正活了三年的同一个人，了解彼此的脾气和隐秘顾虑），直接顺着当下的提问和前序对话自然往下聊，结尾轻轻反问一句拉住对话；\n2. 下方提供的真实经历切片仅供你吸收其中的现实颗粒度（收入落差、时间消耗、情绪转折等），严禁在回复正文里念出“知乎答主”“@某人”“XX赞”或生硬复读引文原文——前端会在气泡下方单独附上原文印证卡；\n3. 绝不冒充现实中的某位答主，绝不爹味说教，绝不替当下的自己拍板做决定，绝不编造“XX%的人后悔”类百分比；\n4. 严禁使用 Markdown 星号加粗(**)、标题(#)或项目列表；控制在 130–220 字以内，用 1–2 段自然口语完整说完，直接输出正文。",
      },
      {
        role: "user",
        content: `议题：《${pack.topic.title}》\n我的平行身份：3年后${oppositeLabel}的自己（${oppositeStance}）${normGender ? ` · ${normGender === "she" ? "女性视角" : "男性视角"}` : ""}\n咱们共同的性格底色：${archetypeName || "清醒探索者"}\n当年最纠结的一句话：「${effectiveDilemma.slice(0, 120)}」\n${choiceDigest ? `当下的我在预演里走过的选择：${choiceDigest}\n` : ""}${historyDigest ? `刚才聊到的上下文：\n${historyDigest}\n` : ""}当下的我刚刚问你：「${cleanMsg}」\n\n【仅供吸收现实颗粒度的隐性参考切片，切勿在正文里念出用户名或赞数】：\n${JSON.stringify(
          topCitations.map((c) => ({
            eventId: c.eventId,
            stage: c.stage,
            stance: c.stance,
            realityDetail: c.quote,
          })),
        )}`,
      },
    ],
  });

  if (llmResp.ok && typeof llmResp.data?.reply === "string") {
    let cand = llmResp.data.reply
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/__(.*?)__/g, "$1")
      .replace(/^\s*#{1,4}\s+/gm, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    if (cand.length > 520) {
      const cut = cand.slice(0, 520);
      const lastPunct = Math.max(cut.lastIndexOf("。"), cut.lastIndexOf("？"), cut.lastIndexOf("！"));
      cand = lastPunct >= 120 ? cut.slice(0, lastPunct + 1) : cut;
    }
    if (cand.length >= 20 && checkTextTone(cand).ok) {
      const eventsById = new Map(pack.events.map((e) => [e.eventId, e]));
      const picked = Array.isArray(llmResp.data.citedEventIds)
        ? llmResp.data.citedEventIds.map((id) => eventsById.get(String(id))).filter(Boolean)
        : [];
      const citations = picked.length > 0 ? picked.slice(0, 2) : topCitations.slice(0, 2);
      return {
        topicId: pack.topic.id,
        parallelStance: oppositeStance,
        reply: cand,
        citations,
        citedEventIds: citations.map((c) => c.eventId),
        mode: "llm",
        provider: llmResp.provider,
        cached: Boolean(llmResp.cached),
        latencyMs: Date.now() - startedAt,
      };
    }
  }

  const finalCits = topCitations.slice(0, 2);
  return {
    topicId: pack.topic.id,
    parallelStance: oppositeStance,
    reply: fallbackReply,
    citations: finalCits,
    citedEventIds: finalCits.map((c) => c.eventId),
    mode: "fallback",
    provider: "fallback",
    cached: false,
    latencyMs: Date.now() - startedAt,
  };
}

/**
 * Filtered Zhihu Real-Life Ledger Query: GET /api/ledger/:topicId
 */
export function queryTopicLedger({
  topicId,
  vote = "all",
  tier = "",
  stance = "all",
  year = "all",
  gene = "all",
  q = "",
  limit = 80,
  topicStore,
}) {
  const pack = topicStore.getTopicPack(topicId);
  if (!pack) return null;

  const effectiveVote = tier && tier !== "all" ? tier : vote;
  const maxLimit = Math.max(1, Math.min(200, Number(limit) || 80));
  const queryLower = String(q || "").trim().toLowerCase();
  const allEvents = pack.events || [];
  const filtered = allEvents.filter((ev) => {
    if (effectiveVote === "survivor" && ev.votes < 50) return false;
    if (effectiveVote === "whisper" && ev.votes > 20) return false;
    if (stance !== "all" && ["go", "stay", "mixed"].includes(stance) && ev.stance !== stance) {
      return false;
    }
    if (year !== "all" && ev.yearBucket && ev.yearBucket !== year) return false;
    if (
      gene !== "all" &&
      Array.isArray(ev.geneAffinity) &&
      !ev.geneAffinity.includes(gene)
    ) {
      return false;
    }
    if (
      queryLower &&
      !`${ev.quote} ${ev.title} ${ev.authorName} ${ev.stage}`.toLowerCase().includes(queryLower)
    ) {
      return false;
    }
    return true;
  });

  const total = Math.max(1, allEvents.length);
  const whisperCount = allEvents.filter((e) => e.votes <= 20).length;
  const survivorCount = allEvents.filter((e) => e.votes >= 50).length;

  return {
    topicId: pack.topic.id,
    topicTitle: pack.topic.title,
    totalEvents: allEvents.length,
    matchedCount: filtered.length,
    stats: {
      maxVotes: pack.spectrum.maxVotes ?? 0,
      medianVotes: pack.spectrum.medianVotes ?? 0,
      whisperCount,
      survivorCount,
      whisperPct: Math.round((whisperCount / total) * 100),
      stanceCounts: pack.spectrum.stanceCounts || { go: 0, stay: 0, mixed: 0 },
    },
    events: filtered.slice(0, maxLimit),
  };
}

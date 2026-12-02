import { checkTextTone, judgeAndHealStory } from "./judge.mjs";

function personalizeStoryDeterministically(canonicalPack, dilemmaText, persona) {
  const story = structuredClone(canonicalPack.story);
  const cleanDilemma = String(dilemmaText || "").trim();
  const stageLabel = String(persona?.stageLabel || "").trim();
  const tension = String(persona?.coreTension || "").trim();

  if (persona?.initialStamps && typeof persona.initialStamps === "object") {
    story.initialStamps = {
      savings: Number(persona.initialStamps.savings ?? story.initialStamps.savings),
      passion: Number(persona.initialStamps.passion ?? story.initialStamps.passion),
      timeline: Number(persona.initialStamps.timeline ?? story.initialStamps.timeline),
      fallback: Number(persona.initialStamps.fallback ?? story.initialStamps.fallback),
    };
  }

  if (story.pages.length > 0 && (cleanDilemma || stageLabel)) {
    const p0 = story.pages[0];
    const prefix = stageLabel ? `作为「${stageLabel}」，` : "";
    const tensionNote = tension ? `你正困在${tension}之间。` : "";
    p0.narrative = `${prefix}${tensionNote}${p0.narrative}`.slice(0, 180);
  }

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

  const cleanDilemma = String(dilemmaText || "").trim().slice(0, 320);

  // Fast deterministic personalization when no user-specific dilemma is supplied
  if (!cleanDilemma && !persona?.stageLabel) {
    const judged = await judgeAndHealStory({
      draftStory: pack.story,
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

  // Compact verified event catalog (ONLY eventId + metadata + short snippet — quotes hydrated by judge!)
  const eventMenu = pack.events.slice(0, 20).map((ev) => ({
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
      dilemmaText: cleanDilemma,
      stageLabel: persona?.stageLabel || "",
    },
    messages: [
      {
        role: "system",
        content:
          "你是暖纸水彩互动绘本《如果当初·知乎平行人生》的叙事编织者。根据用户处境定制4页第二人称绘本叙事。铁律：1.每页citedEventIds只能从给定候选eventId列表中原样挑选1-2个，严禁自造ID、严禁改写原话；2.语气温润克制，只呈现两难账本，绝不说教、绝不出现“你应该/必须/XX%的人后悔”；3.每页提供2个有温度的选择（go与stay方向）。严格只输出JSON。",
      },
      {
        role: "user",
        content: `议题：《${pack.topic.title}》\n用户纠结：「${cleanDilemma || pack.topic.subtitle}」\n主角画像：${JSON.stringify({
          stageLabel: persona?.stageLabel || "",
          coreTension: persona?.coreTension || "",
          concernTags: persona?.concernTags || [],
        })}\n4页骨架：${JSON.stringify(baseSkeleton)}\n已校验真实事件池（仅允许引用以下eventId）：\n${JSON.stringify(eventMenu)}\n\n严格输出JSON：\n{"pages":[{"pageIndex":0,"title":"10字内标题","narrative":"55-90字第二人称绘本叙述","kanshanComment":"35字内刘看山旁白（只评判证据不评判选择）","citedEventIds":["真实eventId"],"choices":[{"id":"p1-a","label":"20字内选项A","subtext":"18字内注脚","stance":"go","stampDelta":{"savings":-8,"passion":12,"timeline":-4,"fallback":-5}},{"id":"p1-b","label":"20字内选项B","subtext":"18字内注脚","stance":"stay","stampDelta":{"savings":8,"passion":-4,"timeline":4,"fallback":8}}]}]}`,
      },
    ],
  });

  if (!llmResp.ok || !llmResp.data) {
    const detDraft = personalizeStoryDeterministically(pack, cleanDilemma, persona);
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

  const mergedDraft = {
    initialStamps: persona?.initialStamps || pack.story.initialStamps,
    pages: Array.isArray(llmResp.data.pages) ? llmResp.data.pages : [],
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
    story: judged.story,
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
  topicStore,
  llmRouter,
}) {
  const startedAt = Date.now();
  const pack = topicStore.getTopicPack(topicId);
  if (!pack || !pack.events.length) return null;

  const normalizedStance = ["go", "stay", "mixed"].includes(stance) ? stance : "all";
  const pool = normalizedStance === "all"
    ? pack.events
    : pack.events.filter((e) => e.stance === normalizedStance);
  const candidates = pool.length >= 2 ? pool : pack.events;

  const cleanQ = String(question || "").trim().slice(0, 240) || "这条路三年后最大的真实落差是什么？";

  // Score candidate events by character overlap + contrast in votes
  const qChars = new Set(cleanQ.replace(/\s+/g, "").split(""));
  const scored = candidates.map((ev) => {
    let overlap = 0;
    for (const ch of qChars) {
      if (ev.quote.includes(ch) || ev.title.includes(ch)) overlap++;
    }
    return { ev, score: overlap + (ev.votes <= 15 ? 0.4 : 0.2) };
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

  const fallbackAnswer = topCitations.length >= 2
    ? `在《${pack.topic.title}》已收录的真实记录里，${groupName}留下了两面值得对照的切片：一位答主（${topCitations[0].votes}赞，${topCitations[0].stage}）提到「${topCitations[0].quote}」；另一位答主（${topCitations[1].votes}赞，${topCitations[1].stage}）则记录了「${topCitations[1].quote}」。把这两份具体账单放在一起看，比单纯听一句“去或留”更有参考价值。`
    : `在已收录的知乎亲历中，有答主（${topCitations[0].votes}赞）真实记录道：「${topCitations[0].quote}」。你可以点击下方卡片回看完整原答语境。`;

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

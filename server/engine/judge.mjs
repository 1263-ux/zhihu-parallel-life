import { cleanZhihuUrl, normalizeStampDelta } from "./topicStore.mjs";

// Deterministic anti-preachy, anti-impersonation, and anti-fake-statistics rules
const PREACHY_PATTERNS = [
  /你应该(?!先看|翻开)/,
  /你不应该/,
  /你必须(?:选择|辞职|留下|考公|回国|回老家|选)/,
  /唯一正确的(?:选择|道路|答案|路)/,
  /唯一的出路/,
  /千万别(?:去|选|辞职|读博|回老家|考公|转行|创业|结婚)/,
  /听我一句劝/,
  /听我的准没错/,
  /绝对会后悔/,
  /一定会后悔一辈子/,
  /这辈子完了/,
  /彻底废了/,
  /愚蠢的(?:选择|决定)/,
  /只有傻子才/,
  /注定(?:失败|后悔|踩坑|完蛋)/,
  /\d{1,2}(?:\.\d+)?%\s*的(?:人|博士|程序员|大厂人|应届生)(?:都|会)?(?:后悔|失败|成功)/,
  /全网\s*\d+(?:\.\d+)?%\s*的人/,
  /大数据(?:统计|显示).{0,10}\d+(?:\.\d+)?%/,
  /(?:八成|九成|七成)以上的人都后悔/,
  /我是(?:那位|这篇回答的)?答主/,
  /作为答主本人/,
];

export function checkTextTone(text) {
  const s = String(text || "").trim();
  if (!s) return { ok: true, reason: null };
  for (const re of PREACHY_PATTERNS) {
    if (re.test(s)) {
      return { ok: false, reason: `tone_violation:${re.source}` };
    }
  }
  return { ok: true, reason: null };
}

/**
 * Independent Judge (Stage ③):
 * Separates narrative verification from story generation!
 * Enforces:
 *  (a) 100% of citedEventIds exist in verified events.json
 *  (b) Verbatim quote & clean sourceUrl are hydrated EXCLUSIVELY from events.json (never LLM-regenerated!)
 *  (c) Zero preachy/judgmental verdicts, zero fake population percentages, zero author impersonation
 *  (d) Structural completeness (4 pages × 2 choices -> 3 endings)
 * Any violation is recorded in `judge.violations` and auto-healed from `canonicalPack.story`.
 */
export async function judgeAndHealStory({
  draftStory,
  canonicalPack,
  llmRouter = null,
  enableLlmJudge = false,
  remainingBudgetMs = 0,
}) {
  const events = canonicalPack?.events || [];
  const baseStory = canonicalPack?.story;
  const eventsById = new Map(events.map((ev) => [String(ev.eventId), ev]));

  const violations = [];
  const healedFields = [];
  let checkedEventIds = 0;
  let validEventIds = 0;
  let toneViolations = 0;

  const hydrateVerifiedEvents = (ids) =>
    ids
      .map((id) => eventsById.get(String(id)))
      .filter(Boolean)
      .map((ev) => ({
        ...ev,
        quote: ev.quote, // Strictly verbatim from events.json
        sourceUrl: cleanZhihuUrl(ev.sourceUrl),
      }));

  if (!draftStory || typeof draftStory !== "object" || !Array.isArray(draftStory.pages)) {
    violations.push("missing_or_invalid_pages_array");
    healedFields.push("story.pages");
    return {
      story: structuredClone(baseStory),
      judge: {
        passed: false,
        autoHealed: true,
        healedFields,
        checkedEventIds: 0,
        validEventIds: 0,
        toneCheck: "healed",
        violations,
      },
    };
  }

  if (draftStory.pages.length !== 4) {
    violations.push(`invalid_page_count:${draftStory.pages.length}`);
    healedFields.push("story.pages.length");
  }

  const healedPages = baseStory.pages.map((basePage, idx) => {
    const draftPage = draftStory.pages[idx];
    if (!draftPage || typeof draftPage !== "object") {
      violations.push(`missing_page_${idx}`);
      healedFields.push(`pages[${idx}]`);
      return structuredClone(basePage);
    }

    // 1. Detect if LLM tried to smuggle altered quote/sourceUrl inside draftPage.citedEvents
    if (Array.isArray(draftPage.citedEvents)) {
      for (const smuggled of draftPage.citedEvents) {
        const eid = String(smuggled?.eventId || "");
        const canonicalEv = eventsById.get(eid);
        if (!canonicalEv) {
          violations.push(`smuggled_unknown_citedEvent:${eid || "empty"}@page_${idx}`);
          healedFields.push(`pages[${idx}].citedEvents`);
        } else if (
          (smuggled.quote && smuggled.quote !== canonicalEv.quote) ||
          (smuggled.sourceUrl && cleanZhihuUrl(smuggled.sourceUrl) !== cleanZhihuUrl(canonicalEv.sourceUrl))
        ) {
          violations.push(`tampered_quote_or_url:${eid}@page_${idx}`);
          healedFields.push(`pages[${idx}].citedEvents.${eid}`);
        }
      }
    }

    // 2. Validate citedEventIds against events.json
    const rawIds = Array.isArray(draftPage.citedEventIds) ? draftPage.citedEventIds : [];
    const pageValidIds = [];
    if (rawIds.length === 0) {
      violations.push(`empty_citedEventIds@page_${idx}`);
      healedFields.push(`pages[${idx}].citedEventIds`);
    }
    for (const rawId of rawIds) {
      checkedEventIds++;
      const sid = String(rawId);
      if (eventsById.has(sid)) {
        validEventIds++;
        if (!pageValidIds.includes(sid)) pageValidIds.push(sid);
      } else {
        violations.push(`hallucinated_eventId:${sid}@page_${idx}`);
        healedFields.push(`pages[${idx}].citedEventIds`);
      }
    }

    const finalCitedIds = pageValidIds.length > 0 ? pageValidIds : [...basePage.citedEventIds];

    // 3. Tone check on title, narrative, kanshanComment
    let title = String(draftPage.title || basePage.title).trim();
    if (!title || !checkTextTone(title).ok) {
      if (title) {
        toneViolations++;
        violations.push(`preachy_title@page_${idx}`);
        healedFields.push(`pages[${idx}].title`);
      }
      title = basePage.title;
    }

    let narrative = String(draftPage.narrative || draftPage.setup || basePage.narrative).trim();
    const narTone = checkTextTone(narrative);
    if (!narrative || narrative.length < 10 || !narTone.ok) {
      if (!narTone.ok) {
        toneViolations++;
        violations.push(`${narTone.reason}@page_${idx}.narrative`);
        healedFields.push(`pages[${idx}].narrative`);
      }
      narrative = basePage.narrative;
    }

    let kanshanComment = String(draftPage.kanshanComment || draftPage.companionNote || basePage.kanshanComment).trim();
    const ksTone = checkTextTone(kanshanComment);
    if (!kanshanComment || !ksTone.ok) {
      if (!ksTone.ok) {
        toneViolations++;
        violations.push(`${ksTone.reason}@page_${idx}.kanshanComment`);
        healedFields.push(`pages[${idx}].kanshanComment`);
      }
      kanshanComment = basePage.kanshanComment;
    }

    // 4. Validate 2 choices per page
    const draftChoices = Array.isArray(draftPage.choices) ? draftPage.choices : [];
    if (draftChoices.length < 2) {
      violations.push(`insufficient_choices@page_${idx}`);
      healedFields.push(`pages[${idx}].choices`);
    }

    const choices = basePage.choices.map((baseChoice, cIdx) => {
      const dc = draftChoices[cIdx];
      if (!dc || typeof dc !== "object") return structuredClone(baseChoice);

      let label = String(dc.label || dc.text || baseChoice.label).trim();
      const labelTone = checkTextTone(label);
      if (!label || !labelTone.ok) {
        if (!labelTone.ok) {
          toneViolations++;
          violations.push(`${labelTone.reason}@page_${idx}.choices[${cIdx}]`);
          healedFields.push(`pages[${idx}].choices[${cIdx}].label`);
        }
        label = baseChoice.label;
      }

      let subtext = String(dc.subtext ?? dc.hint ?? baseChoice.subtext ?? "").trim();
      if (subtext && !checkTextTone(subtext).ok) {
        toneViolations++;
        violations.push(`preachy_choice_subtext@page_${idx}.choices[${cIdx}]`);
        healedFields.push(`pages[${idx}].choices[${cIdx}].subtext`);
        subtext = baseChoice.subtext || "";
      }

      let choiceCitedIds;
      if (Array.isArray(dc.citedEventIds)) {
        choiceCitedIds = [];
        for (const cid of dc.citedEventIds) {
          checkedEventIds++;
          const scid = String(cid);
          if (eventsById.has(scid)) {
            validEventIds++;
            choiceCitedIds.push(scid);
          } else {
            violations.push(`hallucinated_choice_eventId:${scid}@page_${idx}.choices[${cIdx}]`);
            healedFields.push(`pages[${idx}].choices[${cIdx}].citedEventIds`);
          }
        }
      }

      return {
        ...baseChoice,
        id: String(dc.id || baseChoice.id),
        label,
        subtext,
        stance: ["go", "stay", "mixed"].includes(dc.stance) ? dc.stance : baseChoice.stance,
        stampDelta: dc.stampDelta ? normalizeStampDelta(dc.stampDelta) : baseChoice.stampDelta,
        ...(choiceCitedIds && choiceCitedIds.length > 0 ? { citedEventIds: choiceCitedIds } : {}),
      };
    });

    const hydrateSlipsVerbatim = (rawSlips) => {
      if (!Array.isArray(rawSlips)) return undefined;
      return rawSlips.map((s) => {
        const cid = s?.citedEventId ? String(s.citedEventId) : "";
        const [cev] = cid ? hydrateVerifiedEvents([cid]) : [];
        return {
          ...s,
          stampDelta: normalizeStampDelta(s?.stampDelta),
          ...(cev ? { citedEvent: cev } : {}),
        };
      });
    };

    let healedStayBranch = undefined;
    if (basePage.stayBranch && typeof basePage.stayBranch === "object") {
      const sb = structuredClone(basePage.stayBranch);
      const sbIds = Array.isArray(sb.citedEventIds)
        ? sb.citedEventIds.map(String).filter((id) => eventsById.has(id))
        : [];
      healedStayBranch = {
        ...sb,
        citedEventIds: sbIds,
        citedEvents: hydrateVerifiedEvents(sbIds),
        ...(Array.isArray(sb.slips) ? { slips: hydrateSlipsVerbatim(sb.slips) } : {}),
      };
    }

    return {
      ...basePage,
      title,
      narrative,
      kanshanComment,
      citedEventIds: finalCitedIds,
      citedEvents: hydrateVerifiedEvents(finalCitedIds),
      choices,
      ...(Array.isArray(basePage.slips) ? { slips: hydrateSlipsVerbatim(basePage.slips) } : {}),
      ...(healedStayBranch ? { stayBranch: healedStayBranch } : {}),
      ...(draftPage.realitySlice && typeof draftPage.realitySlice === "object"
        ? { realitySlice: draftPage.realitySlice }
        : basePage.realitySlice
          ? { realitySlice: basePage.realitySlice }
          : {}),
      ...(draftPage.parallelGhostLine && checkTextTone(draftPage.parallelGhostLine).ok
        ? { parallelGhostLine: String(draftPage.parallelGhostLine).slice(0, 140) }
        : basePage.parallelGhostLine
          ? { parallelGhostLine: basePage.parallelGhostLine }
          : {}),
      ...(draftPage.clashVoices && typeof draftPage.clashVoices === "object"
        ? { clashVoices: draftPage.clashVoices }
        : basePage.clashVoices
          ? { clashVoices: basePage.clashVoices }
          : {}),
    };
  });

  // 5. Validate 3 reachable endings
  const draftEndings = Array.isArray(draftStory.endings) ? draftStory.endings : baseStory.endings;
  const healedEndings = baseStory.endings.map((baseEnding, idx) => {
    const de = draftEndings?.[idx];
    if (!de || typeof de !== "object") return structuredClone(baseEnding);

    const rawIds = Array.isArray(de.citedEventIds) ? de.citedEventIds : baseEnding.citedEventIds;
    const validIds = [];
    for (const rid of rawIds) {
      checkedEventIds++;
      const srid = String(rid);
      if (eventsById.has(srid)) {
        validEventIds++;
        if (!validIds.includes(srid)) validIds.push(srid);
      } else {
        violations.push(`hallucinated_ending_eventId:${srid}@ending_${idx}`);
        healedFields.push(`endings[${idx}].citedEventIds`);
      }
    }
    const finalEndingIds = validIds.length > 0 ? validIds : [...baseEnding.citedEventIds];

    let narrative = String(de.narrative || de.summary || baseEnding.narrative).trim();
    if (!narrative || !checkTextTone(narrative).ok) {
      if (narrative && !checkTextTone(narrative).ok) {
        toneViolations++;
        violations.push(`preachy_ending@ending_${idx}`);
        healedFields.push(`endings[${idx}].narrative`);
      }
      narrative = baseEnding.narrative;
    }

    return {
      ...baseEnding,
      title: String(de.title || baseEnding.title).trim() || baseEnding.title,
      narrative,
      citedEventIds: finalEndingIds,
      citedEvents: hydrateVerifiedEvents(finalEndingIds),
    };
  });

  // 6. Optional Separate LLM Judge Pass (when enabled & within latency budget)
  if (enableLlmJudge && llmRouter && remainingBudgetMs >= 1500) {
    const judgeResp = await llmRouter.completeJson({
      task: "independent-judge",
      cachePayload: healedPages.map((p) => ({ t: p.title, n: p.narrative, k: p.kanshanComment })),
      allowZhida: false, // Reserve scarce Zhida quota; run LLM judge on primary K-Station
      timeoutMs: Math.min(1600, remainingBudgetMs),
      messages: [
        {
          role: "system",
          content:
            "你是独立的叙事合规裁判（与生成模型完全分离）。检查4页绘本文案是否保持温和中立（只呈现证据，不替用户下结论、不说教、不捏造统计比例）。严格输出JSON: {\"pass\":true|false,\"badPageIndices\":[],\"reason\":\"\"}",
        },
        {
          role: "user",
          content: JSON.stringify(
            healedPages.map((p, i) => ({
              pageIndex: i,
              narrative: p.narrative,
              kanshanComment: p.kanshanComment,
            })),
          ),
        },
      ],
    });

    if (judgeResp.ok && judgeResp.data?.pass === false && Array.isArray(judgeResp.data.badPageIndices)) {
      for (const badIdx of judgeResp.data.badPageIndices) {
        const i = Number(badIdx);
        if (i >= 0 && i < 4) {
          toneViolations++;
          violations.push(`llm_judge_flagged_page_${i}:${String(judgeResp.data.reason || "preachy").slice(0, 40)}`);
          healedFields.push(`pages[${i}].narrative`, `pages[${i}].kanshanComment`);
          healedPages[i].narrative = baseStory.pages[i].narrative;
          healedPages[i].kanshanComment = baseStory.pages[i].kanshanComment;
        }
      }
    }
  }

  const autoHealed = healedFields.length > 0 || violations.length > 0;
  return {
    story: {
      ...(baseStory?.version ? { version: String(baseStory.version) } : {}),
      initialStamps: draftStory.initialStamps
        ? {
            savings: Number(draftStory.initialStamps.savings ?? baseStory.initialStamps.savings),
            passion: Number(draftStory.initialStamps.passion ?? baseStory.initialStamps.passion),
            timeline: Number(draftStory.initialStamps.timeline ?? baseStory.initialStamps.timeline),
            fallback: Number(draftStory.initialStamps.fallback ?? baseStory.initialStamps.fallback),
          }
        : structuredClone(baseStory.initialStamps),
      pages: healedPages,
      endings: healedEndings,
      ...(baseStory?.parallelEcho ? { parallelEcho: structuredClone(baseStory.parallelEcho) } : {}),
      ...(baseStory?.corpusStats ? { corpusStats: structuredClone(baseStory.corpusStats) } : {}),
      ...(draftStory?.fiveYearForecast
        ? { fiveYearForecast: draftStory.fiveYearForecast }
        : baseStory?.fiveYearBaseline
          ? { fiveYearBaseline: structuredClone(baseStory.fiveYearBaseline) }
          : {}),
    },
    judge: {
      passed: !autoHealed,
      autoHealed,
      healedFields: [...new Set(healedFields)],
      checkedEventIds,
      validEventIds,
      toneCheck: toneViolations > 0 ? "healed" : "clean",
      violations,
    },
  };
}

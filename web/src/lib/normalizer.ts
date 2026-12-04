import { FALLBACK_PACKS } from "../data/fallbackPacks";
import type {
  CardKind,
  DecisionSlip,
  ParallelEcho,
  RoastMood,
  ScorecardData,
  SlipStanceWeight,
  SpectrumPoint,
  StampValues,
  Stance,
  StayBranchPage,
  StoryChoice,
  StoryEnding,
  StoryGraph,
  StoryPage,
  TopicPack,
  TopicSummary,
  VerifiedEvent,
  VoiceSpectrumData,
} from "../types/domain";

const DEFAULT_STAMPS: StampValues = { savings: 68, passion: 66, timeline: 62, fallback: 65 };

function toHundredStamp(v: unknown, fallbackVal: number): number {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return fallbackVal;
  return n <= 5 ? Math.round(n * 20) : Math.max(5, Math.min(100, Math.round(n)));
}

export function cleanZhihuUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    return "https://www.zhihu.com";
  }
  try {
    const u = new URL(rawUrl.trim());
    for (const key of [...u.searchParams.keys()]) {
      if (key.toLowerCase().startsWith("utm_") || key === "source") {
        u.searchParams.delete(key);
      }
    }
    return u.toString();
  } catch {
    return rawUrl.split("?utm_")[0];
  }
}

export function normalizeStance(raw: unknown): Stance {
  if (raw === "go" || raw === "stay" || raw === "mixed") return raw;
  return "mixed";
}

export function normalizeStampDelta(raw: unknown): StampValues {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const s = Number(obj.savings ?? 0) || 0;
  const p = Number(obj.passion ?? 0) || 0;
  const t = Number(obj.timeline ?? 0) || 0;
  const f = Number(obj.fallback ?? 0) || 0;
  const maxAbs = Math.max(Math.abs(s), Math.abs(p), Math.abs(t), Math.abs(f));
  const mult = maxAbs > 0 && maxAbs <= 3 ? 12 : 1;
  return {
    savings: Math.round(s * mult),
    passion: Math.round(p * mult),
    timeline: Math.round(t * mult),
    fallback: Math.round(f * mult),
  };
}

export function normalizeInitialStamps(raw: unknown): StampValues {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    savings: toHundredStamp(obj.savings, DEFAULT_STAMPS.savings),
    passion: toHundredStamp(obj.passion, DEFAULT_STAMPS.passion),
    timeline: toHundredStamp(obj.timeline, DEFAULT_STAMPS.timeline),
    fallback: toHundredStamp(obj.fallback, DEFAULT_STAMPS.fallback),
  };
}

export function normalizeEvents(rawEvents: unknown): VerifiedEvent[] {
  const list = Array.isArray(rawEvents)
    ? rawEvents
    : rawEvents && typeof rawEvents === "object" && Array.isArray((rawEvents as { events?: unknown[] }).events)
      ? (rawEvents as { events: unknown[] }).events
      : [];

  return list
    .map((item, idx): VerifiedEvent | null => {
      if (!item || typeof item !== "object") return null;
      const r = item as Record<string, unknown>;
      const quote = String(r.quote ?? "").trim();
      if (!quote) return null;
      const sentimentRaw = String(r.sentiment ?? "neutral");
      const sentiment: "positive" | "neutral" | "negative" =
        sentimentRaw === "positive" || sentimentRaw === "negative" ? sentimentRaw : "neutral";
      return {
        eventId: String(r.eventId ?? r.id ?? `ev-${idx + 1}`),
        contentId: String(r.contentId ?? ""),
        sourceUrl: cleanZhihuUrl(r.sourceUrl ?? r.url),
        authorName: String(r.authorName ?? "知乎亲历答主"),
        authorBadge: String(r.authorBadge ?? r.authorHeadline ?? ""),
        votes: Math.max(0, Number(r.votes ?? r.upvotes ?? 0) || 0),
        stage: String(r.stage ?? "决定前"),
        stance: normalizeStance(r.stance),
        sentiment,
        kind: r.kind === "opinion" ? "opinion" : "experience",
        title: String(r.title ?? quote.slice(0, 14)),
        quote,
        ...(typeof r.questionTitle === "string" ? { questionTitle: r.questionTitle } : {}),
        ...(typeof r.yearBucket === "string" ? { yearBucket: r.yearBucket } : {}),
        ...(Array.isArray(r.geneAffinity) ? { geneAffinity: r.geneAffinity.map(String) } : {}),
      };
    })
    .filter((e): e is VerifiedEvent => Boolean(e));
}

export function normalizeStoryGraph(
  rawStory: unknown,
  events: VerifiedEvent[],
  assetsMap?: Record<string, unknown>,
  fallbackStory?: StoryGraph,
): StoryGraph {
  const s = (rawStory && typeof rawStory === "object" ? rawStory : {}) as Record<string, unknown>;
  const rawPages = Array.isArray(s.pages) ? s.pages : [];
  if (rawPages.length === 0 && fallbackStory) {
    return fallbackStory;
  }

  const eventMap = new Map(events.map((ev) => [ev.eventId, ev]));
  const hydrate = (ids: unknown, preHydrated: unknown): VerifiedEvent[] => {
    if (Array.isArray(preHydrated) && preHydrated.length > 0) {
      const normalized = normalizeEvents(preHydrated);
      if (normalized.length > 0) return normalized;
    }
    const idArr = Array.isArray(ids) ? ids.map(String) : [];
    const matched = idArr.map((id) => eventMap.get(id)).filter((e): e is VerifiedEvent => Boolean(e));
    if (matched.length > 0) return matched;
    return events.slice(0, 2);
  };

  const defaultScenes = ["office-rain", "campus-dusk", "crossroad-mist", "train-sunset"];
  const cardKinds: CardKind[] = ["crossroad", "glimmer", "rainnight", "reconcile"];

  const pages: StoryPage[] = rawPages.slice(0, 4).map((pRaw, idx) => {
    const p = (pRaw && typeof pRaw === "object" ? pRaw : {}) as Record<string, unknown>;
    const rawChoices = Array.isArray(p.choices) ? p.choices : [];
    const makeChoice = (cRaw: unknown, cIdx: number): StoryChoice => {
      const c = (cRaw && typeof cRaw === "object" ? cRaw : {}) as Record<string, unknown>;
      const moodRaw = String(c.roastMood ?? "");
      const roastMood =
        moodRaw === "eye-roll" || moodRaw === "sip-tea" || moodRaw === "sigh" || moodRaw === "soften"
          ? moodRaw
          : undefined;
      return {
        id: String(c.id ?? `p${idx + 1}-c${cIdx + 1}`),
        label: String(c.label ?? c.text ?? (cIdx === 0 ? "向前迈出这一步" : "稳守当下的筹码")),
        subtext: c.subtext ? String(c.subtext) : c.hint ? String(c.hint) : undefined,
        stance: normalizeStance(c.stance ?? (cIdx === 0 ? "go" : "stay")),
        stampDelta: normalizeStampDelta(c.stampDelta ?? c.stamps ?? c.delta),
        citedEventIds: Array.isArray(c.citedEventIds) ? c.citedEventIds.map(String) : undefined,
        consequence: c.consequence ? String(c.consequence) : undefined,
        kanshanRoast: typeof c.kanshanRoast === "string" && c.kanshanRoast ? c.kanshanRoast : undefined,
        roastMood,
        nextSceneTag: typeof c.nextSceneTag === "string" && c.nextSceneTag ? c.nextSceneTag : undefined,
      };
    };

    const citedEvents = hydrate(p.citedEventIds, p.citedEvents);
    const citedEventIds =
      Array.isArray(p.citedEventIds) && p.citedEventIds.length > 0
        ? p.citedEventIds.map(String)
        : citedEvents.map((e) => e.eventId);

    const pageAssetScene =
      assetsMap && typeof assetsMap.pages === "object" && Array.isArray(assetsMap.pages)
        ? String(assetsMap.pages[idx] ?? "")
        : "";

    const rawKind = String(p.cardKind ?? "");
    const cardKind: CardKind =
      rawKind === "glimmer" || rawKind === "crossroad" || rawKind === "rainnight" || rawKind === "reconcile"
        ? rawKind
        : cardKinds[idx] ?? "glimmer";

    const parseMood = (m: unknown): RoastMood =>
      m === "eye-roll" || m === "sip-tea" || m === "sigh" || m === "soften" ? m : "sip-tea";

    const parseSlipWeight = (w: unknown, sIdx: number): SlipStanceWeight =>
      w === "go" || w === "stay" || w === "bridge"
        ? w
        : sIdx === 0
          ? "go"
          : sIdx === 1
            ? "stay"
            : "bridge";

    const parseSlips = (rawSlips: unknown, fallbackCitePool: VerifiedEvent[]): DecisionSlip[] | undefined => {
      if (!Array.isArray(rawSlips) || rawSlips.length < 3) return undefined;
      return rawSlips.slice(0, 3).map((sRaw, sIdx): DecisionSlip => {
        const sl = (sRaw && typeof sRaw === "object" ? sRaw : {}) as Record<string, unknown>;
        const cid = String(sl.citedEventId ?? "");
        const preEv = sl.citedEvent ? normalizeEvents([sl.citedEvent])[0] : undefined;
        const resolvedEv = preEv ?? eventMap.get(cid) ?? fallbackCitePool[sIdx % Math.max(1, fallbackCitePool.length)] ?? events[0];
        return {
          id: String(sl.id ?? `p${idx + 1}-s${sIdx + 1}`),
          tag: String(sl.tag ?? ["心气筹码", "底气筹码", "退路筹码"][sIdx]),
          label: String(sl.label ?? ""),
          surfacePromise: String(sl.surfacePromise ?? ""),
          xrayNote: String(sl.xrayNote ?? ""),
          stanceWeight: parseSlipWeight(sl.stanceWeight, sIdx),
          previewSceneTag: String(sl.previewSceneTag ?? p.sceneTag ?? defaultScenes[idx] ?? "night-desk"),
          hoverWhisper: String(sl.hoverWhisper ?? ""),
          hoverMood: parseMood(sl.hoverMood),
          stampDelta: normalizeStampDelta(sl.stampDelta),
          citedEventId: cid || (resolvedEv?.eventId ?? ""),
          ...(resolvedEv ? { citedEvent: resolvedEv } : {}),
        };
      });
    };

    let stayBranch: StayBranchPage | undefined;
    if (p.stayBranch && typeof p.stayBranch === "object") {
      const sb = p.stayBranch as Record<string, unknown>;
      const sbCited = hydrate(sb.citedEventIds, sb.citedEvents);
      const sbCitedIds =
        Array.isArray(sb.citedEventIds) && sb.citedEventIds.length > 0
          ? sb.citedEventIds.map(String)
          : sbCited.map((e) => e.eventId);
      const sbChoicesRaw = Array.isArray(sb.choices) ? sb.choices : rawChoices;
      stayBranch = {
        title: String(sb.title ?? p.title ?? `第 ${idx + 1} 页`),
        sceneTag: String(sb.sceneTag ?? p.sceneTag ?? defaultScenes[idx] ?? "office-rain"),
        v5SceneTag: typeof sb.v5SceneTag === "string" && sb.v5SceneTag ? sb.v5SceneTag : undefined,
        narrative: String(sb.narrative ?? ""),
        kanshanComment: String(sb.kanshanComment ?? ""),
        citedEventIds: sbCitedIds,
        citedEvents: sbCited,
        choices: [makeChoice(sbChoicesRaw[0], 0), makeChoice(sbChoicesRaw[1], 1)],
        slips: parseSlips(sb.slips, sbCited),
      };
    }

    const slips = parseSlips(p.slips, citedEvents);

    const rawSlice =
      p.realitySlice && typeof p.realitySlice === "object"
        ? (p.realitySlice as Record<string, unknown>)
        : null;
    const realitySlice =
      rawSlice && rawSlice.body
        ? {
            kind: String(rawSlice.kind ?? "memo"),
            sender: String(rawSlice.sender ?? "平行备忘"),
            timestamp: String(rawSlice.timestamp ?? "23:40"),
            body: String(rawSlice.body),
          }
        : undefined;

    return {
      pageIndex: idx,
      id: String(p.id ?? `page-${idx + 1}`),
      stage: String(p.stage ?? ["决定前", "第1年", "第2-3年", "毕业/结局"][idx]),
      title: String(p.title ?? `第 ${idx + 1} 页`),
      cardKind,
      sceneTag: String(p.sceneTag ?? (pageAssetScene || defaultScenes[idx] || "cover-ginkgo")),
      v5SceneTag: typeof p.v5SceneTag === "string" && p.v5SceneTag ? p.v5SceneTag : undefined,
      narrative: String(p.narrative ?? p.setup ?? p.text ?? ""),
      kanshanComment: String(
        p.kanshanComment ??
          p.liukanshanComment ??
          "掀开右下角折页，看看走过这一步的知乎亲历者当时留下了什么原话。",
      ),
      citedEventIds,
      citedEvents,
      choices: [makeChoice(rawChoices[0], 0), makeChoice(rawChoices[1], 1)],
      ...(slips ? { slips } : {}),
      ...(stayBranch ? { stayBranch } : {}),
      ...(realitySlice ? { realitySlice } : {}),
      ...(typeof p.parallelGhostLine === "string" ? { parallelGhostLine: p.parallelGhostLine } : {}),
    };
  });

  const rawEndings = Array.isArray(s.endings) ? s.endings : [];
  const endings: StoryEnding[] =
    rawEndings.length > 0
      ? rawEndings.map((eRaw, idx) => {
          const e = (eRaw && typeof eRaw === "object" ? eRaw : {}) as Record<string, unknown>;
          const citedEvents = hydrate(e.citedEventIds, e.citedEvents);
          return {
            id: String(e.id ?? `ending-${idx + 1}`),
            stance: normalizeStance(e.stance ?? (["go", "stay", "mixed"][idx] || "mixed")),
            title: String(e.title ?? "平行终章"),
            subtitle: e.subtitle ? String(e.subtitle) : undefined,
            narrative: String(e.narrative ?? e.summary ?? e.description ?? ""),
            sceneTag: String(e.sceneTag ?? "ending-morning"),
            citedEventIds: citedEvents.map((ev) => ev.eventId),
            citedEvents,
            kanshanNote: e.kanshanNote ? String(e.kanshanNote) : undefined,
          };
        })
      : fallbackStory?.endings ?? [];

  let parallelEcho: ParallelEcho | undefined;
  if (s.parallelEcho && typeof s.parallelEcho === "object") {
    const pe = s.parallelEcho as Record<string, unknown>;
    const goEv = pe.goEvent ? normalizeEvents([pe.goEvent])[0] : undefined;
    const stayEv = pe.stayEvent ? normalizeEvents([pe.stayEvent])[0] : undefined;
    if (goEv && stayEv && pe.title) {
      parallelEcho = {
        title: String(pe.title),
        insight: String(pe.insight ?? ""),
        goEvent: goEv,
        stayEvent: stayEv,
        kanshanGentleLine: String(pe.kanshanGentleLine ?? ""),
      };
    }
  }

  return {
    ...(typeof s.version === "string" ? { version: s.version } : {}),
    ...(typeof s.userOpeningLine === "string" && s.userOpeningLine ? { userOpeningLine: s.userOpeningLine } : {}),
    initialStamps: normalizeInitialStamps(s.initialStamps),
    pages,
    endings,
    ...(parallelEcho ? { parallelEcho } : {}),
  };
}

export function normalizeSpectrum(
  topicId: string,
  rawSpectrum: unknown,
  events: VerifiedEvent[],
  fallback?: VoiceSpectrumData,
): VoiceSpectrumData {
  const sp = (rawSpectrum && typeof rawSpectrum === "object" ? rawSpectrum : {}) as Record<string, unknown>;
  const sorted = [...events].sort((a, b) => b.votes - a.votes);
  const votesAsc = [...events].map((e) => e.votes).sort((a, b) => a - b);
  const mid = Math.floor(votesAsc.length / 2);
  const computedMedian =
    votesAsc.length === 0
      ? 0
      : votesAsc.length % 2 === 1
        ? votesAsc[mid]
        : Math.round((votesAsc[mid - 1] + votesAsc[mid]) / 2);

  const stanceCounts = { go: 0, stay: 0, mixed: 0 };
  for (const e of events) {
    stanceCounts[e.stance] = (stanceCounts[e.stance] ?? 0) + 1;
  }

  const points: SpectrumPoint[] = sorted.map((e) => ({
    eventId: e.eventId,
    title: e.title,
    quote: e.quote,
    authorName: e.authorName,
    authorBadge: e.authorBadge,
    votes: e.votes,
    stance: e.stance,
    stage: e.stage,
    sourceUrl: e.sourceUrl,
    tier: e.votes >= 100 ? "survivor" : e.votes <= 15 ? "whisper" : "mid",
  }));

  const extractStanceCounts = () => {
    if (sp.stanceCounts && typeof sp.stanceCounts === "object") {
      const sc = sp.stanceCounts as Record<string, unknown>;
      return {
        go: Number(sc.go ?? stanceCounts.go),
        stay: Number(sc.stay ?? stanceCounts.stay),
        mixed: Number(sc.mixed ?? stanceCounts.mixed),
      };
    }
    if (sp.stanceBreakdown && typeof sp.stanceBreakdown === "object") {
      const sb = sp.stanceBreakdown as Record<string, Record<string, unknown>>;
      return {
        go: Number(sb.go?.count ?? stanceCounts.go),
        stay: Number(sb.stay?.count ?? stanceCounts.stay),
        mixed: Number(sb.mixed?.count ?? stanceCounts.mixed),
      };
    }
    return stanceCounts;
  };

  const extractKanshanInsight = (): string => {
    if (typeof sp.kanshanInsight === "string" && sp.kanshanInsight) return sp.kanshanInsight;
    if (typeof sp.kanshanCommentary === "string" && sp.kanshanCommentary) return sp.kanshanCommentary;
    if (sp.kanshanCommentary && typeof sp.kanshanCommentary === "object") {
      const kc = sp.kanshanCommentary as Record<string, unknown>;
      const parts = [kc.observation, kc.closingNote].filter((x) => typeof x === "string" && x);
      if (parts.length > 0) return parts.join(" ");
    }
    if (typeof sp.commentary === "string" && sp.commentary) return sp.commentary;
    return (
      fallback?.kanshanInsight ??
      "高赞回答往往属于已经走通的幸存者，而只有几赞的低语里藏着大多数亲历者真实的日常。"
    );
  };

  return {
    topicId,
    totalEvents: Number(sp.totalEvents ?? events.length) || events.length,
    medianVotes: Number(sp.medianVotes ?? computedMedian) || computedMedian,
    maxVotes: Number(sp.maxVotes ?? votesAsc[votesAsc.length - 1] ?? 0),
    minVotes: Number(sp.minVotes ?? votesAsc[0] ?? 0),
    whisperCount: Number(
      sp.whisperCount ?? sp.lowVoteCount ?? events.filter((e) => e.votes <= 15).length,
    ),
    survivorCount: Number(
      sp.survivorCount ?? sp.highVoteCount ?? events.filter((e) => e.votes >= 100).length,
    ),
    stanceCounts: extractStanceCounts(),
    kanshanInsight: extractKanshanInsight(),
    methodologyNote: String(
      sp.methodologyNote ??
        sp.honestDisclaimer ??
        fallback?.methodologyNote ??
        "样本来自知乎真实问答摘录（经原文子串逐字校验），按点赞排成声音光谱，不代表全量人群概率分布。",
    ),
    points: points.length > 0 ? points : fallback?.points ?? [],
  };
}

function extractStanceLabel(val: unknown, fallbackLabel: string): string {
  if (typeof val === "string" && val) return val;
  if (val && typeof val === "object") {
    const o = val as Record<string, unknown>;
    if (typeof o.label === "string" && o.label) return o.label;
    if (typeof o.summary === "string" && o.summary) return o.summary;
  }
  return fallbackLabel;
}

export function normalizeTopicPack(topicId: string, rawPack: Record<string, unknown>): TopicPack {
  const fb = FALLBACK_PACKS[topicId] ?? FALLBACK_PACKS["bigtech-to-phd"];
  const rawTopic = (rawPack.topic && typeof rawPack.topic === "object" ? rawPack.topic : rawPack) as Record<
    string,
    unknown
  >;

  const events = normalizeEvents(rawPack.events);
  const finalEvents = events.length > 0 ? events : fb.events;
  const assetsObj =
    rawPack.assets && typeof rawPack.assets === "object"
      ? (rawPack.assets as Record<string, unknown>)
      : undefined;

  const story = normalizeStoryGraph(rawPack.story, finalEvents, assetsObj, fb.story);
  const spectrum = normalizeSpectrum(topicId, rawPack.spectrum, finalEvents, fb.spectrum);
  const scorecard = (rawPack.scorecard ?? fb.scorecard) as ScorecardData | undefined;

  const tierRaw = String(rawTopic.tier ?? fb.topic.tier ?? "light");
  const tier: "flagship" | "light" | "showcase" =
    tierRaw === "flagship" || tierRaw === "showcase" ? tierRaw : "light";

  const topic: TopicSummary = {
    id: String(rawTopic.id ?? topicId),
    title: String(rawTopic.title ?? fb.topic.title),
    subtitle: String(rawTopic.subtitle ?? fb.topic.subtitle),
    tier,
    playable: rawTopic.playable !== false && tier !== "showcase",
    tags: Array.isArray(rawTopic.tags) ? rawTopic.tags.map(String) : fb.topic.tags,
    stances:
      rawTopic.stances && typeof rawTopic.stances === "object"
        ? {
            go: extractStanceLabel((rawTopic.stances as Record<string, unknown>).go, "出发尝试"),
            stay: extractStanceLabel((rawTopic.stances as Record<string, unknown>).stay, "稳守当下"),
          }
        : fb.topic.stances,
    sceneTags: Array.isArray(rawTopic.sceneTags) ? rawTopic.sceneTags.map(String) : fb.topic.sceneTags,
    sampleDilemmas: Array.isArray(rawTopic.sampleDilemmas)
      ? rawTopic.sampleDilemmas.map(String)
      : fb.topic.sampleDilemmas,
    eventCount: finalEvents.length,
    scorecard,
  };

  return {
    topic,
    events: finalEvents,
    story,
    spectrum,
    assets: assetsObj as Record<string, string> | undefined,
    scorecard,
  };
}

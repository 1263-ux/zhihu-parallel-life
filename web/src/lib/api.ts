import { FALLBACK_PACKS, FALLBACK_TOPICS_LIST } from "../data/fallbackPacks";
import type {
  AuthMeResponse,
  ClosingResponse,
  DilemmaResponse,
  MentorResponse,
  Persona,
  Stance,
  StoryResponse,
  TopicPack,
  TopicSummary,
} from "../types/domain";
import { normalizeStoryGraph, normalizeTopicPack } from "./normalizer";

async function fetchJsonWithTimeout<T>(
  url: string,
  options: RequestInit = {},
  timeoutMs = 4200,
): Promise<T> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: ctrl.signal,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

function mergeTopicsWithFallback(incoming: TopicSummary[]): TopicSummary[] {
  const byId = new Map<string, TopicSummary>();
  for (const item of incoming) {
    if (!item || !item.id) continue;
    const rawStances = item.stances as unknown as Record<string, unknown> | undefined;
    const normStanceStr = (v: unknown, def: string): string => {
      if (typeof v === "string" && v) return v;
      if (v && typeof v === "object") {
        const o = v as Record<string, unknown>;
        if (typeof o.label === "string") return o.label;
      }
      return def;
    };
    byId.set(item.id, {
      ...item,
      stances: rawStances
        ? {
            go: normStanceStr(rawStances.go, "出发尝试"),
            stay: normStanceStr(rawStances.stay, "稳守当下"),
          }
        : undefined,
    });
  }
  for (const fb of FALLBACK_TOPICS_LIST) {
    if (!byId.has(fb.id)) {
      byId.set(fb.id, fb);
    }
  }
  const order = [
    "bigtech-to-phd",
    "tier1-vs-hometown",
    "civil-service-vs-private",
    "pivot-to-ai",
    "study-abroad-vs-domestic",
    "love-vs-career",
    "startup-vs-stable",
    "marriage-vs-single",
  ];
  return [...byId.values()].sort((a, b) => {
    const ia = order.indexOf(a.id);
    const ib = order.indexOf(b.id);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
}

export async function fetchTopicsList(): Promise<TopicSummary[]> {
  // 1. Live backend API
  try {
    const data = await fetchJsonWithTimeout<{ topics?: TopicSummary[] } | TopicSummary[]>(
      "./api/topics",
      {},
      1800,
    );
    const list = Array.isArray(data) ? data : data.topics;
    if (Array.isArray(list) && list.length > 0) {
      return mergeTopicsWithFallback(list);
    }
  } catch {
    // Fall through to static bundle
  }

  // 2. Bundled static ./topics/index.json
  try {
    const staticIdx = await fetchJsonWithTimeout<{ topics?: TopicSummary[] } | TopicSummary[]>(
      "./topics/index.json",
      {},
      900,
    );
    const list = Array.isArray(staticIdx) ? staticIdx : staticIdx.topics;
    if (Array.isArray(list) && list.length > 0) {
      return mergeTopicsWithFallback(list);
    }
  } catch {
    // Fall through to embedded fallback
  }

  return FALLBACK_TOPICS_LIST;
}

const packCache = new Map<string, TopicPack>();

export async function fetchTopicPack(topicId: string): Promise<TopicPack> {
  const cached = packCache.get(topicId);
  if (cached) return cached;

  // 1. Live backend API
  try {
    const raw = await fetchJsonWithTimeout<Record<string, unknown>>(
      `./api/topics/${encodeURIComponent(topicId)}`,
      {},
      2000,
    );
    const pack = normalizeTopicPack(topicId, raw);
    packCache.set(topicId, pack);
    return pack;
  } catch {
    // Fall through to static public/topics/<topicId>/*.json
  }

  // 2. Static synced files in ./topics/<topicId>/
  try {
    const [topic, events, story, spectrum, assets, scorecard] = await Promise.all([
      fetchJsonWithTimeout<Record<string, unknown>>(`./topics/${topicId}/topic.json`, {}, 800),
      fetchJsonWithTimeout<unknown>(`./topics/${topicId}/events.json`, {}, 800),
      fetchJsonWithTimeout<unknown>(`./topics/${topicId}/story.json`, {}, 800),
      fetchJsonWithTimeout<unknown>(`./topics/${topicId}/spectrum.json`, {}, 800).catch(() => ({})),
      fetchJsonWithTimeout<unknown>(`./topics/${topicId}/assets.json`, {}, 800).catch(() => ({})),
      fetchJsonWithTimeout<unknown>(`./topics/${topicId}/scorecard.json`, {}, 800).catch(() => ({})),
    ]);
    const pack = normalizeTopicPack(topicId, {
      topic,
      events,
      story,
      spectrum,
      assets,
      scorecard,
    });
    packCache.set(topicId, pack);
    return pack;
  } catch {
    // Fall through to instant built-in curated pack
  }

  const fallback = FALLBACK_PACKS[topicId] ?? FALLBACK_PACKS["bigtech-to-phd"];
  packCache.set(topicId, fallback);
  return fallback;
}

const KNOWN_PLAYABLE_TOPICS = new Set<string>([
  "bigtech-to-phd",
  "tier1-vs-hometown",
  "civil-service-vs-private",
  "pivot-to-ai",
  "study-abroad-vs-domestic",
  "love-vs-career",
  "startup-vs-stable",
  "marriage-vs-single",
]);

function localDilemmaMatch(text: string, preferredTopicId?: string): DilemmaResponse {
  const t = text.trim();
  let topicId =
    preferredTopicId && KNOWN_PLAYABLE_TOPICS.has(preferredTopicId)
      ? preferredTopicId
      : "";

  if (!topicId) {
    if (/(异地|为爱|伴侣|男朋友|女朋友|远嫁|爱情|分手)/.test(t)) {
      topicId = "love-vs-career";
    } else if (/(结婚|婚姻|催婚|独身|单身|不婚|相亲|丁克|彩礼)/.test(t)) {
      topicId = "marriage-vs-single";
    } else if (/(创业|自由职业|一人公司|独立开发|自媒体|螺丝钉|接单)/.test(t)) {
      topicId = "startup-vs-stable";
    } else if (/(出国|留学|水硕|港硕|英硕|美硕|海归|五十万)/.test(t)) {
      topicId = "study-abroad-vs-domestic";
    } else if (/(转行|零基础|大模型|人工智能|\bai\b|转码)/i.test(t)) {
      topicId = "pivot-to-ai";
    } else if (/(考公|选调|体制|编制|省考|国考|公务员|事业编)/.test(t)) {
      topicId = "civil-service-vs-private";
    } else if (
      /(老家|返乡|深圳|北京|上海|广州|北上广|一线|买房|首付|回省会|县城)/.test(t) &&
      !/(读博|博士|phd)/i.test(t)
    ) {
      topicId = "tier1-vs-hometown";
    } else {
      topicId = "bigtech-to-phd";
    }
  }

  const pack = FALLBACK_PACKS[topicId] ?? FALLBACK_PACKS["bigtech-to-phd"];
  const ageMatch = t.match(/([234]\d)\s*岁/);
  const ageTag = ageMatch
    ? `${ageMatch[1]}岁`
    : topicId === "civil-service-vs-private"
      ? "应届路口"
      : "此刻岔路口";

  const personaMap: Record<string, Persona> = {
    "bigtech-to-phd": {
      stageLabel: `${ageTag} · 深夜工位与学术理想的叩问者`,
      coreTension: "高薪消耗的沉没成本 vs 重夺人生署名权的渴望",
      concernTags: ["年龄红线", "机会成本", "课题不确定性"],
      openingReflection:
        "听见你字里行间的疲惫与不甘了——我们先不急着交离职信，借走过这条路的博士与前大厂人的原话，把未来五年翻开看看。",
      initialStamps: { savings: 3, passion: 4, timeline: 3, fallback: 3 },
    },
    "tier1-vs-hometown": {
      stageLabel: `${ageTag} · 双城灯火间的安居思考者`,
      coreTension: "一线城市的机会密度 vs 故乡省会的居住尊严与边界",
      concernTags: ["通勤消耗", "职业断层", "熟人边界"],
      openingReflection:
        "留不下与回不去的拉扯，很多人在晚八点的地铁上都想过。我们先去翻翻那些真的回去过的人后来怎么样了。",
      initialStamps: { savings: 3, passion: 3, timeline: 3, fallback: 3 },
    },
    "civil-service-vs-private": {
      stageLabel: `${ageTag} · 手握筹码站在分岔口的决策者`,
      coreTension: "市场化高薪与弹性 vs 体制内长期不断供的确定感",
      concernTags: ["应届窗口", "五年服务期", "抗风险曲线"],
      openingReflection:
        "两条路只是斜率不同的人生曲线。翻开这四页真实账本，看看三年后两边各自在焦虑什么、庆幸什么。",
      initialStamps: { savings: 3, passion: 3, timeline: 4, fallback: 3 },
    },
  };

  return {
    topicId,
    matchedTopicTitle: pack.topic.title,
    confidence: 0.9,
    persona: personaMap[topicId] ?? {
      stageLabel: `${ageTag} · 站在冷暖平行路口的亲历者`,
      coreTension: "迈出一步的不甘心 vs 守住当下的现实账本",
      concernTags: ["沉没成本", "生活掌控感", "长远退路"],
      openingReflection:
        "听见你心里的拉扯了——先借知乎亲历者的高赞与低赞真话，把这五年的双生平行线推演一遍。",
      initialStamps: { savings: 66, passion: 66, timeline: 64, fallback: 65 },
    },
    mode: "fallback",
    provider: "local-curated",
    latencyMs: 12,
  };
}

export interface AdaptiveProfileOptions {
  gender?: "he" | "she";
  userOpeningLine?: string;
  personalityProfile?: {
    archetypeName?: string;
    genes?: Record<string, number>;
  } | null;
}

export async function analyzeDilemma(
  text: string,
  preferredTopicId?: string,
  options?: AdaptiveProfileOptions,
): Promise<DilemmaResponse> {
  try {
    const res = await fetchJsonWithTimeout<DilemmaResponse>(
      "./api/dilemma",
      {
        method: "POST",
        body: JSON.stringify({
          text,
          preferredTopicId,
          gender: options?.gender,
          personalityProfile: options?.personalityProfile,
        }),
      },
      4500,
    );
    if (res && res.topicId && res.persona) {
      if (!KNOWN_PLAYABLE_TOPICS.has(res.topicId)) {
        res.topicId =
          preferredTopicId && KNOWN_PLAYABLE_TOPICS.has(preferredTopicId)
            ? preferredTopicId
            : "bigtech-to-phd";
      }
      return res;
    }
  } catch {
    // Graceful <1s fallback
  }
  return localDilemmaMatch(text, preferredTopicId);
}

export async function generatePersonalizedStory(
  topicId: string,
  dilemmaText: string,
  persona: Persona,
  pack: TopicPack,
  options?: AdaptiveProfileOptions,
): Promise<StoryResponse> {
  try {
    const res = await fetchJsonWithTimeout<StoryResponse>(
      "./api/story",
      {
        method: "POST",
        body: JSON.stringify({
          topicId,
          dilemmaText,
          userOpeningLine: options?.userOpeningLine || dilemmaText,
          gender: options?.gender,
          personalityProfile: options?.personalityProfile,
          persona,
        }),
      },
      4600,
    );
    if (res && res.story) {
      const normalized = normalizeStoryGraph(res.story, pack.events, pack.assets, pack.story);
      return {
        ...res,
        story: normalized,
      };
    }
  } catch {
    // Graceful instant fallback to verified pack story
  }

  return {
    topicId,
    story: pack.story,
    judge: {
      passed: true,
      autoHealed: false,
      checkedEventIds: pack.events.length,
      validEventIds: pack.events.length,
      toneCheck: "non-judgmental",
      violations: [],
    },
    mode: "fallback",
    provider: "verified-pack",
    latencyMs: 8,
  };
}

export async function generateClosingReflection(payload: {
  topicId: string;
  dilemmaText: string;
  choicesMade: Array<{ pageIndex: number; choiceId: string; label: string; stance: Stance }>;
  endingId: string;
  flippedEventIds: string[];
  pack: TopicPack;
}): Promise<ClosingResponse> {
  const { pack, ...body } = payload;
  try {
    const res = await fetchJsonWithTimeout<ClosingResponse>(
      "./api/closing",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
      4200,
    );
    if (res && res.closingReflection) {
      return res;
    }
  } catch {
    // Fallback to spectrum insight
  }

  const ending = pack.story.endings.find((e) => e.id === payload.endingId) ?? pack.story.endings[0];
  return {
    topicId: payload.topicId,
    endingId: payload.endingId,
    closingReflection:
      ending?.kanshanNote ||
      pack.spectrum.kanshanInsight,
    mode: "fallback",
    provider: "spectrum-curated",
    latencyMs: 6,
  };
}

export async function askMentorVoices(payload: {
  topicId: string;
  question: string;
  stance: Stance | "all";
  dilemmaText?: string;
  pack: TopicPack;
}): Promise<MentorResponse> {
  const { pack, ...body } = payload;
  try {
    const res = await fetchJsonWithTimeout<MentorResponse>(
      "./api/mentor",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
      4500,
    );
    if (res && res.answer) {
      return res;
    }
  } catch {
    // Local evidence-only synthesis
  }

  const pool =
    payload.stance === "all"
      ? pack.events
      : pack.events.filter((e) => e.stance === payload.stance);
  const picked = (pool.length > 0 ? pool : pack.events).slice(0, 3);
  const stanceLabel =
    payload.stance === "go"
      ? "选择出发的亲历者"
      : payload.stance === "stay"
        ? "主张留守或止损的亲历者"
        : payload.stance === "mixed"
          ? "冷暖自知的折中派"
          : "不同立场的真实答主";

  const summaryParts = picked.map(
    (e) => `在「${e.stage}」阶段，有答主（${e.votes}赞）提到：“${e.quote.slice(0, 46)}${e.quote.length > 46 ? "…" : ""}”`,
  );

  return {
    topicId: payload.topicId,
    stance: payload.stance,
    answer: `围绕你的追问，已校验语料中${stanceLabel}呈现出这样的实证切面：${summaryParts.join("；")}。建议对照你的现金流容错与年龄窗口，点击下方原答链接阅读完整上下文。`,
    disclaimer: "基于当前议题已校验的知乎公开问答聚合整理，绝不冒充单一答主，亦不构成人生指令。",
    citations: picked,
    mode: "fallback",
    provider: "verified-citations",
    latencyMs: 10,
  };
}

export async function fetchAuthStatus(): Promise<AuthMeResponse> {
  try {
    return await fetchJsonWithTimeout<AuthMeResponse>("./api/auth/zhihu/me", {}, 1500);
  } catch {
    return { enabled: false, authenticated: false, user: null };
  }
}

export async function logoutZhihuAuth(): Promise<AuthMeResponse> {
  try {
    const res = await fetchJsonWithTimeout<{
      enabled?: boolean;
      ok?: boolean;
      authenticated?: boolean;
    }>(
      "./api/auth/zhihu/logout",
      { method: "POST" },
      1800,
    );
    return {
      enabled: Boolean(res?.enabled),
      authenticated: false,
      user: null,
    };
  } catch {
    return fetchAuthStatus();
  }
}

export interface ParallelSelfChatApiPayload {
  topicId: string;
  message?: string;
  messages?: Array<{ role: "user" | "assistant" | "parallel"; content: string; citedEventIds?: string[] }>;
  chosenStance: Stance;
  archetypeName?: string;
  gender?: "he" | "she";
  userOpeningLine?: string;
  dilemmaText?: string;
  choicesMade?: Array<{ stage: string; label: string; stance: Stance }>;
  history?: Array<{ role: "user" | "parallel-self"; text: string; citedEventIds?: string[] }>;
}

export interface ParallelSelfChatApiResponse {
  topicId: string;
  parallelStance: Stance;
  reply: string;
  citations: TopicPack["events"];
  citedEventIds: string[];
  mode: string;
}

export async function chatWithParallelSelfApi(
  payload: ParallelSelfChatApiPayload,
): Promise<ParallelSelfChatApiResponse | null> {
  try {
    return await fetchJsonWithTimeout<ParallelSelfChatApiResponse>(
      "./api/parallel-self/chat",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      13000,
    );
  } catch {
    return null;
  }
}

export interface LedgerQueryParams {
  tier?: "all" | "survivor" | "whisper";
  stance?: "all" | Stance;
  year?: "all" | "y0" | "y1" | "y3" | "y5";
  gene?: "all" | "leap" | "anchor" | "endurance" | "regret";
  q?: string;
  limit?: number;
}

export interface LedgerQueryResponse {
  topicId: string;
  topicTitle: string;
  totalEvents: number;
  matchedCount: number;
  stats: {
    maxVotes: number;
    medianVotes: number;
    whisperCount: number;
    survivorCount: number;
    whisperPct: number;
    stanceCounts: { go: number; stay: number; mixed: number };
  };
  events: TopicPack["events"];
}

export async function fetchTopicLedgerApi(
  topicId: string,
  params: LedgerQueryParams = {},
): Promise<LedgerQueryResponse | null> {
  try {
    const qs = new URLSearchParams();
    if (params.tier) qs.set("tier", params.tier);
    if (params.stance) qs.set("stance", params.stance);
    if (params.year) qs.set("year", params.year);
    if (params.gene) qs.set("gene", params.gene);
    if (params.q) qs.set("q", params.q);
    if (params.limit) qs.set("limit", String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return await fetchJsonWithTimeout<LedgerQueryResponse>(
      `./api/ledger/${encodeURIComponent(topicId)}${suffix}`,
      {},
      2500,
    );
  } catch {
    return null;
  }
}

export interface LiveSearchResponse {
  ok: boolean;
  query: string;
  sourceMode: string;
  matchedTopicId: string;
  matchedTopicTitle: string;
  confidence: number;
  totalIndexedEvents: number;
  matchedCount: number;
  highVoteSurvivors: TopicPack["events"];
  silentWhispers: TopicPack["events"];
  results: TopicPack["events"];
}

export async function searchLiveAcrossPacksApi(
  q: string,
  limit = 10,
): Promise<LiveSearchResponse | null> {
  try {
    const qs = new URLSearchParams({ q, limit: String(limit) });
    return await fetchJsonWithTimeout<LiveSearchResponse>(
      `./api/search/live?${qs.toString()}`,
      {},
      2500,
    );
  } catch {
    return null;
  }
}

export interface PeerTelemetryPageStat {
  pageIndex: number;
  goCount: number;
  stayCount: number;
  totalPeers: number;
  goPct: number;
  stayPct: number;
}

export interface PeerTelemetrySnapshot {
  ok: boolean;
  topicId: string;
  privacyNote: string;
  pages: PeerTelemetryPageStat[];
  currentPage?: PeerTelemetryPageStat;
}

export async function recordChoiceTelemetryApi(payload: {
  topicId: string;
  pageIndex: number;
  stance: Stance;
}): Promise<PeerTelemetrySnapshot | null> {
  try {
    return await fetchJsonWithTimeout<PeerTelemetrySnapshot>(
      "./api/telemetry/choice",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      1800,
    );
  } catch {
    return null;
  }
}

export async function fetchTopicTelemetryApi(
  topicId: string,
): Promise<PeerTelemetrySnapshot | null> {
  try {
    return await fetchJsonWithTimeout<PeerTelemetrySnapshot>(
      `./api/telemetry/${encodeURIComponent(topicId)}`,
      {},
      1800,
    );
  } catch {
    return null;
  }
}

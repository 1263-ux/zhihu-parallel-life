import type { ReplayCardBeat, ReplayPayload, Stance } from "../types/domain";

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const base64 = padded + "=".repeat(padLen);
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

type CompactCardTuple = [
  string, // 0: stage
  string, // 1: pageTitle
  string, // 2: choiceLabel
  string, // 3: eventTitle
  string, // 4: quote
  string, // 5: authorName
  number, // 6: votes
  string, // 7: sentiment (p|n|u)
  string, // 8: stance (g|s|m)
  string, // 9: sceneTag (chosen nextSceneTag!)
];

type CompactReplayMetaTuple = [
  string, // 0: archetypeName
  string, // 1: endingBadgeTitle
  string, // 2: gender ("he" | "she" | "")
];

type CompactReplayTupleV2 = [
  1,
  string, // 1: topicId
  string, // 2: topicTitle
  string, // 3: openingLine / dilemma
  string, // 4: stageLabel
  string, // 5: endingTitle
  string, // 6: endingStance
  string, // 7: closingQuote
  string, // 8: kanshanGentleLine / kanshanReflection
  [number, number, number, number], // 9: stamps
  [number, number, number, number], // 10: spectrum [total, median, max, whisper]
  CompactCardTuple[], // 11: cards
  CompactReplayMetaTuple?, // 12: optional v7 metadata (backward-compatible!)
];

export function encodeReplayHash(payload: ReplayPayload): string {
  const opening = payload.openingLine || payload.dilemma;
  const gentle = payload.kanshanGentleLine || payload.kanshanReflection;
  const hasMeta = Boolean(payload.archetypeName || payload.endingBadgeTitle || payload.gender);
  const cardsTuple: CompactCardTuple[] = payload.cards.slice(0, 4).map((c) => [
    c.stage,
    c.pageTitle.slice(0, 32),
    c.choiceLabel.slice(0, 44),
    c.eventTitle.slice(0, 28),
    c.quote.slice(0, 96),
    (c.authorName || "知乎用户").slice(0, 20),
    c.votes,
    c.sentiment === "positive" ? "p" : c.sentiment === "negative" ? "n" : "u",
    c.stance === "go" ? "g" : c.stance === "stay" ? "s" : "m",
    c.sceneTag,
  ]);
  const metaTuple: CompactReplayMetaTuple = [
    (payload.archetypeName || "").slice(0, 24),
    (payload.endingBadgeTitle || "").slice(0, 24),
    payload.gender === "she" || payload.gender === "he" ? payload.gender : "",
  ];
  const tuple: CompactReplayTupleV2 = hasMeta
    ? [
        1,
        payload.topicId,
        payload.topicTitle,
        opening.slice(0, 96),
        payload.stageLabel.slice(0, 48),
        payload.endingTitle.slice(0, 48),
        payload.endingStance,
        payload.closingQuote.slice(0, 110),
        gentle.slice(0, 140),
        [
          payload.stamps.savings,
          payload.stamps.passion,
          payload.stamps.timeline,
          payload.stamps.fallback,
        ],
        [
          payload.spectrumStats.total,
          payload.spectrumStats.medianVotes,
          payload.spectrumStats.maxVotes,
          payload.spectrumStats.whisperCount,
        ],
        cardsTuple,
        metaTuple,
      ]
    : [
        1,
        payload.topicId,
        payload.topicTitle,
        opening.slice(0, 96),
        payload.stageLabel.slice(0, 48),
        payload.endingTitle.slice(0, 48),
        payload.endingStance,
        payload.closingQuote.slice(0, 110),
        gentle.slice(0, 140),
        [
          payload.stamps.savings,
          payload.stamps.passion,
          payload.stamps.timeline,
          payload.stamps.fallback,
        ],
        [
          payload.spectrumStats.total,
          payload.spectrumStats.medianVotes,
          payload.spectrumStats.maxVotes,
          payload.spectrumStats.whisperCount,
        ],
        cardsTuple,
      ];

  const json = JSON.stringify(tuple);
  const bytes = new TextEncoder().encode(json);
  return `v1.${toBase64Url(bytes)}`;
}

export function decodeReplayHash(hashOrToken: string): ReplayPayload | null {
  try {
    let token = hashOrToken.trim();
    if (token.startsWith("#")) token = token.slice(1);
    if (token.startsWith("replay=")) token = token.slice("replay=".length);
    if (!token) return null;
    if (token.startsWith("v1.")) token = token.slice(3);

    const bytes = fromBase64Url(token);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as CompactReplayTupleV2;
    if (!Array.isArray(parsed) || parsed[0] !== 1) return null;

    const toStance = (s: string): Stance =>
      s === "g" || s === "go" ? "go" : s === "s" || s === "stay" ? "stay" : "mixed";

    const cards: ReplayCardBeat[] = (parsed[11] || []).map((t) => ({
      stage: String(t[0] ?? ""),
      pageTitle: String(t[1] ?? ""),
      choiceLabel: String(t[2] ?? ""),
      eventTitle: String(t[3] ?? ""),
      quote: String(t[4] ?? ""),
      authorName: String(t[5] || "知乎用户"),
      votes: Number(t[6] ?? 0),
      sentiment: t[7] === "p" ? "positive" : t[7] === "n" ? "negative" : "neutral",
      stance: toStance(String(t[8] ?? "m")),
      sceneTag: String(t[9] ?? "night-desk"),
    }));

    const openingLine = String(parsed[3] ?? "");
    const kanshanLine = String(parsed[8] ?? "");
    const meta = Array.isArray(parsed[12]) ? parsed[12] : null;
    const rawGender = meta ? String(meta[2] ?? "") : "";

    return {
      v: 1,
      topicId: String(parsed[1] ?? "bigtech-to-phd"),
      topicTitle: String(parsed[2] ?? "大厂裸辞读博"),
      dilemma: openingLine,
      openingLine,
      stageLabel: String(parsed[4] ?? ""),
      ...(meta && meta[0] ? { archetypeName: String(meta[0]) } : {}),
      ...(meta && meta[1] ? { endingBadgeTitle: String(meta[1]) } : {}),
      ...(rawGender === "he" || rawGender === "she" ? { gender: rawGender } : {}),
      endingTitle: String(parsed[5] ?? "平行终章"),
      endingStance: toStance(String(parsed[6] ?? "mixed")),
      closingQuote: String(parsed[7] ?? ""),
      kanshanReflection: kanshanLine,
      kanshanGentleLine: kanshanLine,
      chosenSceneTags: cards.map((c) => c.sceneTag),
      chosenQuotes: cards.map((c) => ({
        quote: c.quote,
        authorName: c.authorName,
        votes: c.votes,
        stage: c.stage,
      })),
      stamps: {
        savings: Number(parsed[9]?.[0] ?? 68),
        passion: Number(parsed[9]?.[1] ?? 66),
        timeline: Number(parsed[9]?.[2] ?? 62),
        fallback: Number(parsed[9]?.[3] ?? 65),
      },
      spectrumStats: {
        total: Number(parsed[10]?.[0] ?? 16),
        medianVotes: Number(parsed[10]?.[1] ?? 14),
        maxVotes: Number(parsed[10]?.[2] ?? 813),
        whisperCount: Number(parsed[10]?.[3] ?? 8),
      },
      cards,
    };
  } catch {
    return null;
  }
}

export function buildReplayShareUrl(payload: ReplayPayload): string {
  const encoded = encodeReplayHash(payload);
  const base = `${window.location.origin}${window.location.pathname}${window.location.search}`;
  return `${base}#replay=${encoded}`;
}

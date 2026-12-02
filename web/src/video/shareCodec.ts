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
  string, // 9: sceneTag
];

type CompactReplayTuple = [
  1,
  string, // 1: topicId
  string, // 2: topicTitle
  string, // 3: dilemma
  string, // 4: stageLabel
  string, // 5: endingTitle
  string, // 6: endingStance
  string, // 7: closingQuote
  string, // 8: kanshanReflection
  [number, number, number, number], // 9: stamps
  [number, number, number, number], // 10: spectrum [total, median, max, whisper]
  CompactCardTuple[], // 11: cards
];

export function encodeReplayHash(payload: ReplayPayload): string {
  const tuple: CompactReplayTuple = [
    1,
    payload.topicId,
    payload.topicTitle,
    payload.dilemma.slice(0, 90),
    payload.stageLabel.slice(0, 48),
    payload.endingTitle.slice(0, 48),
    payload.endingStance,
    payload.closingQuote.slice(0, 110),
    payload.kanshanReflection.slice(0, 140),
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
    payload.cards.slice(0, 4).map((c) => [
      c.stage,
      c.pageTitle.slice(0, 32),
      c.choiceLabel.slice(0, 44),
      c.eventTitle.slice(0, 28),
      c.quote.slice(0, 96),
      c.authorName.slice(0, 20),
      c.votes,
      c.sentiment === "positive" ? "p" : c.sentiment === "negative" ? "n" : "u",
      c.stance === "go" ? "g" : c.stance === "stay" ? "s" : "m",
      c.sceneTag,
    ]),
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
    const parsed = JSON.parse(json) as CompactReplayTuple;
    if (!Array.isArray(parsed) || parsed[0] !== 1) return null;

    const toStance = (s: string): Stance =>
      s === "g" || s === "go" ? "go" : s === "s" || s === "stay" ? "stay" : "mixed";

    const cards: ReplayCardBeat[] = (parsed[11] || []).map((t) => ({
      stage: String(t[0] ?? ""),
      pageTitle: String(t[1] ?? ""),
      choiceLabel: String(t[2] ?? ""),
      eventTitle: String(t[3] ?? ""),
      quote: String(t[4] ?? ""),
      authorName: String(t[5] ?? "知乎答主"),
      votes: Number(t[6] ?? 0),
      sentiment: t[7] === "p" ? "positive" : t[7] === "n" ? "negative" : "neutral",
      stance: toStance(String(t[8] ?? "m")),
      sceneTag: String(t[9] ?? "cover-ginkgo"),
    }));

    return {
      v: 1,
      topicId: String(parsed[1] ?? "bigtech-to-phd"),
      topicTitle: String(parsed[2] ?? "大厂裸辞读博"),
      dilemma: String(parsed[3] ?? ""),
      stageLabel: String(parsed[4] ?? ""),
      endingTitle: String(parsed[5] ?? "平行终章"),
      endingStance: toStance(String(parsed[6] ?? "mixed")),
      closingQuote: String(parsed[7] ?? ""),
      kanshanReflection: String(parsed[8] ?? ""),
      stamps: {
        savings: Number(parsed[9]?.[0] ?? 3),
        passion: Number(parsed[9]?.[1] ?? 3),
        timeline: Number(parsed[9]?.[2] ?? 3),
        fallback: Number(parsed[9]?.[3] ?? 3),
      },
      spectrumStats: {
        total: Number(parsed[10]?.[0] ?? 12),
        medianVotes: Number(parsed[10]?.[1] ?? 12),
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

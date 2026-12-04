import { matchDilemmaDeterministic } from "./dilemmaMatcher.mjs";
import { cleanZhihuUrl } from "./topicStore.mjs";

function extractBigrams(str) {
  const clean = String(str || "").replace(/[\s，。！？、；：“”‘’（）()/?!.,-]/g, "").toLowerCase();
  const out = new Set();
  for (let i = 0; i < clean.length - 1; i++) {
    out.add(clean.slice(i, i + 2));
  }
  return out;
}

function tokenizeKeywords(str) {
  const clean = String(str || "").toLowerCase();
  const tokens = clean.match(/[\u4e00-\u9fa5]{2,6}|[a-z0-9]{2,16}/g) || [];
  return [...new Set(tokens)];
}

/**
 * Cross-Pack Real-Time Search Engine: GET/POST /api/search/live
 * Searches across all 8 playable topic packs (~560+ verified literal-substring Zhihu events)
 * in <10ms using character bigrams + keyword scoring, returning balanced high-vote survivors
 * and <=20-vote silent whispers plus the closest playable topicId for custom user dilemmas.
 */
export async function searchLiveAcrossPacks({
  q = "",
  limit = 10,
  stance = "all",
  topicStore,
}) {
  const startedAt = Date.now();
  const query = String(q || "").trim().slice(0, 240);
  const maxLimit = Math.max(2, Math.min(40, Number(limit) || 10));
  const topics = topicStore.listTopics().filter((t) => t.playable);

  const matched = matchDilemmaDeterministic(query, topics, "");
  const qGrams = extractBigrams(query);
  const qTokens = tokenizeKeywords(query);

  let totalIndexedEvents = 0;
  const scored = [];

  for (const t of topics) {
    const pack = topicStore.getTopicPack(t.id);
    if (!pack || !Array.isArray(pack.events)) continue;
    totalIndexedEvents += pack.events.length;

    const topicBoost = t.id === matched.topicId ? 2.4 : 0;
    for (const ev of pack.events) {
      if (stance !== "all" && ["go", "stay", "mixed"].includes(stance) && ev.stance !== stance) {
        continue;
      }
      const hay = `${ev.quote} ${ev.title} ${ev.questionTitle || ""} ${t.title}`.toLowerCase();
      let score = topicBoost;

      for (const tok of qTokens) {
        if (hay.includes(tok)) {
          score += tok.length >= 3 ? 3.0 : 1.8;
        }
      }
      if (qGrams.size > 0) {
        const evGrams = extractBigrams(`${ev.quote} ${ev.title}`);
        let overlap = 0;
        for (const g of qGrams) {
          if (evGrams.has(g)) overlap++;
        }
        score += overlap * 0.55;
      } else {
        // Default ranking when query is empty: surface diverse high & low vote voices from matched topic
        score += ev.votes >= 100 ? 1.5 : ev.votes <= 15 ? 1.4 : 0.8;
      }

      if (score > 0.2) {
        scored.push({
          score: +score.toFixed(2),
          topicId: t.id,
          topicTitle: t.title,
          event: {
            ...ev,
            sourceUrl: cleanZhihuUrl(ev.sourceUrl),
          },
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score || b.event.votes - a.event.votes);

  const topSlice = scored.slice(0, Math.max(maxLimit * 3, 24));
  const highVoteSurvivors = topSlice
    .filter((x) => Number(x.event.votes || 0) >= 50)
    .slice(0, 4)
    .map((x) => ({ ...x.event, topicId: x.topicId, topicTitle: x.topicTitle, matchScore: x.score }));
  const silentWhispers = topSlice
    .filter((x) => Number(x.event.votes || 0) <= 20)
    .slice(0, 4)
    .map((x) => ({ ...x.event, topicId: x.topicId, topicTitle: x.topicTitle, matchScore: x.score }));

  const results = scored.slice(0, maxLimit).map((x) => ({
    ...x.event,
    topicId: x.topicId,
    topicTitle: x.topicTitle,
    matchScore: x.score,
  }));

  return {
    ok: true,
    query,
    sourceMode: "cross-pack-verified-index",
    matchedTopicId: matched.topicId,
    matchedTopicTitle: matched.matchedTopicTitle,
    confidence: matched.confidence,
    totalIndexedEvents,
    matchedCount: scored.length,
    highVoteSurvivors,
    silentWhispers,
    results,
    latencyMs: Date.now() - startedAt,
  };
}

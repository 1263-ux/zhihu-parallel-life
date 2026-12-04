/**
 * Stateless + In-Memory Peer Choice Telemetry Store (`POST /api/telemetry/choice`, `GET /api/telemetry/:topicId`)
 * Zero database, zero PII: seeds deterministic baseline choice counts per page (0..3)
 * from each topic's verified `spectrum.stanceCounts`, and accumulates anonymous session choices.
 */
export class TelemetryStore {
  constructor({ topicStore }) {
    this.topicStore = topicStore;
    /** @type {Map<string, Array<{ go: number; stay: number }>>} */
    this.buckets = new Map();
  }

  _ensureTopic(topicId) {
    const pack = this.topicStore.getTopicPack(topicId);
    if (!pack) return null;
    if (!this.buckets.has(pack.topic.id)) {
      const sc = pack.spectrum?.stanceCounts || { go: 24, stay: 24, mixed: 12 };
      const baseGo = Math.max(12, Number(sc.go || 20) * 3 + Math.round(Number(sc.mixed || 10) * 1.2));
      const baseStay = Math.max(12, Number(sc.stay || 20) * 3 + Math.round(Number(sc.mixed || 10) * 1.2));
      // Slight natural progression across the 4 acts
      const pageWeights = [
        [1.0, 1.0],
        [0.94, 1.06],
        [1.05, 0.95],
        [1.08, 0.92],
      ];
      const pages = pageWeights.map(([wg, ws]) => ({
        go: Math.max(8, Math.round(baseGo * wg)),
        stay: Math.max(8, Math.round(baseStay * ws)),
      }));
      this.buckets.set(pack.topic.id, pages);
    }
    return { id: pack.topic.id, pages: this.buckets.get(pack.topic.id) };
  }

  recordChoice({ topicId, pageIndex = 0, stance = "go" }) {
    const entry = this._ensureTopic(topicId);
    if (!entry) return null;
    const idx = Math.max(0, Math.min(3, Number(pageIndex) || 0));
    const normStance = stance === "stay" ? "stay" : "go";
    entry.pages[idx][normStance] += 1;
    return this.getSnapshot(entry.id, idx);
  }

  getSnapshot(topicId, highlightPageIndex = null) {
    const entry = this._ensureTopic(topicId);
    if (!entry) return null;
    const pages = entry.pages.map((p, idx) => {
      const total = Math.max(1, p.go + p.stay);
      const goPct = Math.round((p.go / total) * 100);
      return {
        pageIndex: idx,
        goCount: p.go,
        stayCount: p.stay,
        totalPeers: total,
        goPct,
        stayPct: 100 - goPct,
      };
    });
    const out = {
      ok: true,
      topicId: entry.id,
      privacyNote: "匿名聚合计数（基于知乎声音光谱基线 + 当局实时累计，不记录任何个人身份标识）",
      pages,
    };
    if (highlightPageIndex !== null && pages[highlightPageIndex]) {
      out.currentPage = pages[highlightPageIndex];
    }
    return out;
  }
}

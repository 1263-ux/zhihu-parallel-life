import crypto from "node:crypto";

/**
 * Bounded in-memory LRU cache with TTL and normalized SHA-256 key hashing.
 * Saves LLM & Zhida quota across repeated dilemmas, stories, and closings.
 */
export class LruCache {
  constructor({ maxSize = 512, ttlMs = 60 * 60 * 1000 } = {}) {
    this.maxSize = Math.max(16, Number(maxSize) || 512);
    this.ttlMs = Math.max(1000, Number(ttlMs) || 60 * 60 * 1000);
    this.store = new Map();
    this.hits = 0;
    this.misses = 0;
  }

  static hashKey(namespace, payload) {
    const normalized = typeof payload === "string"
      ? payload.trim().replace(/\s+/g, " ").toLowerCase()
      : JSON.stringify(payload, Object.keys(payload || {}).sort());
    const digest = crypto.createHash("sha256").update(`${namespace}::${normalized}`).digest("hex").slice(0, 32);
    return `${namespace}:${digest}`;
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses++;
      return undefined;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses++;
      return undefined;
    }
    // Refresh recency
    this.store.delete(key);
    this.store.set(key, entry);
    this.hits++;
    return structuredClone(entry.value);
  }

  set(key, value, customTtlMs) {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxSize) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) this.store.delete(oldestKey);
    }
    const ttl = Number(customTtlMs) > 0 ? Number(customTtlMs) : this.ttlMs;
    this.store.set(key, {
      value: structuredClone(value),
      expiresAt: Date.now() + ttl,
    });
  }

  clear() {
    this.store.clear();
  }

  stats() {
    return {
      size: this.store.size,
      maxSize: this.maxSize,
      hits: this.hits,
      misses: this.misses,
    };
  }
}

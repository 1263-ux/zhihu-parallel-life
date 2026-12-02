/**
 * Sliding-window rate limiter + circuit breaker for rate-sensitive LLM providers
 * (specifically protecting Zhihu Zhida's strict concurrency/429 rules & 100/day quota).
 */
export class ProviderGuard {
  constructor({
    name,
    maxPerMinute = 10,
    dailySoftCap = 80,
    cooldownOn429Ms = 60_000,
    cooldownOnErrorMs = 25_000,
    failureThreshold = 3,
  } = {}) {
    this.name = name || "provider";
    this.maxPerMinute = Math.max(1, Number(maxPerMinute) || 10);
    this.dailySoftCap = Math.max(1, Number(dailySoftCap) || 80);
    this.cooldownOn429Ms = Math.max(1000, Number(cooldownOn429Ms) || 60_000);
    this.cooldownOnErrorMs = Math.max(1000, Number(cooldownOnErrorMs) || 25_000);
    this.failureThreshold = Math.max(1, Number(failureThreshold) || 3);

    this.minuteWindow = [];
    this.dayKey = this._todayKey();
    this.dayCount = 0;
    this.consecutiveFailures = 0;
    this.circuitOpenUntil = 0;
    this.lastTripReason = null;
  }

  _todayKey(now = Date.now()) {
    return new Date(now).toISOString().slice(0, 10);
  }

  _prune(now = Date.now()) {
    const cutoff = now - 60_000;
    while (this.minuteWindow.length > 0 && this.minuteWindow[0] <= cutoff) {
      this.minuteWindow.shift();
    }
    const today = this._todayKey(now);
    if (today !== this.dayKey) {
      this.dayKey = today;
      this.dayCount = 0;
    }
  }

  canRequest(now = Date.now()) {
    this._prune(now);
    if (now < this.circuitOpenUntil) {
      return {
        allowed: false,
        reason: `circuit_open:${this.lastTripReason || "cooldown"}`,
        retryAfterMs: this.circuitOpenUntil - now,
      };
    }
    if (this.dayCount >= this.dailySoftCap) {
      return {
        allowed: false,
        reason: "daily_soft_cap_reached",
        retryAfterMs: 60_000,
      };
    }
    if (this.minuteWindow.length >= this.maxPerMinute) {
      const retryAfterMs = Math.max(250, 60_000 - (now - this.minuteWindow[0]));
      return {
        allowed: false,
        reason: "rate_limited_rpm",
        retryAfterMs,
      };
    }
    return { allowed: true, reason: null, retryAfterMs: 0 };
  }

  recordAttempt(now = Date.now()) {
    this._prune(now);
    this.minuteWindow.push(now);
    this.dayCount++;
  }

  recordSuccess() {
    this.consecutiveFailures = 0;
    this.lastTripReason = null;
  }

  recordFailure({ status = 0, reason = "error", now = Date.now() } = {}) {
    if (status === 429) {
      // Trip immediately on HTTP 429 to protect upstream quota & user latency
      this.consecutiveFailures++;
      this.circuitOpenUntil = now + this.cooldownOn429Ms;
      this.lastTripReason = "http_429";
      return;
    }
    this.consecutiveFailures++;
    if (this.consecutiveFailures >= this.failureThreshold) {
      this.circuitOpenUntil = now + this.cooldownOnErrorMs;
      this.lastTripReason = reason || `http_${status || "err"}`;
    }
  }

  snapshot(now = Date.now()) {
    this._prune(now);
    const circuitOpen = now < this.circuitOpenUntil;
    return {
      name: this.name,
      circuitOpen,
      circuitRetryAfterMs: circuitOpen ? this.circuitOpenUntil - now : 0,
      lastTripReason: circuitOpen ? this.lastTripReason : null,
      usedLastMinute: this.minuteWindow.length,
      maxPerMinute: this.maxPerMinute,
      usedToday: this.dayCount,
      remainingWindowQuota: Math.max(0, Math.min(
        this.maxPerMinute - this.minuteWindow.length,
        this.dailySoftCap - this.dayCount,
      )),
    };
  }
}

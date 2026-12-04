import { LruCache } from "./lruCache.mjs";
import { ProviderGuard } from "./rateLimiter.mjs";

const DEFAULT_ZHIDA_URL = "https://developer.zhihu.com/v1/chat/completions";
const HARD_SLA_CAP_MS = 4300; // Strictly < 4.5s budget so fallback responds well within 5s SLA
const CHAT_SLA_CAP_MS = 11500; // Multi-turn live companion chat needs headroom for Zhida / LLM prose

function resolveCompletionsUrl(baseUrl) {
  const trimmed = String(baseUrl || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (trimmed.endsWith("/chat/completions")) return trimmed;
  if (trimmed.endsWith("/v1")) return `${trimmed}/chat/completions`;
  return `${trimmed}/v1/chat/completions`;
}

export function extractJsonObject(rawText) {
  if (!rawText || typeof rawText !== "string") return null;
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/im, "")
    .replace(/```\s*$/im, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Multi-provider OpenAI-compatible router:
 * 1. Primary: K-Station / OpenAI-compatible (LLM_BASE_URL + LLM_API_KEY + LLM_MODEL)
 * 2. Secondary: Zhihu Zhida (ZHIHU_ACCESS_SECRET + mandatory X-Request-Timestamp, zhida-fast-1p5)
 * 3. Deterministic Fallback: Sub-100ms local fallback handled by engine callers when { ok: false }
 */
export class LlmRouter {
  constructor(env = process.env) {
    this.env = env;
    this.cache = new LruCache({
      maxSize: Number(env.LLM_CACHE_MAX || 512),
      ttlMs: Number(env.LLM_CACHE_TTL_MS || 60 * 60 * 1000),
    });

    this.primaryGuard = new ProviderGuard({
      name: "primary",
      maxPerMinute: Number(env.LLM_MAX_RPM || 120),
      dailySoftCap: Number(env.LLM_DAILY_SOFT_CAP || 20_000),
      cooldownOn429Ms: Number(env.LLM_COOLDOWN_MS || 20_000),
      cooldownOnErrorMs: 15_000,
      failureThreshold: 3,
    });

    this.zhidaGuard = new ProviderGuard({
      name: "zhida",
      maxPerMinute: Number(env.ZHIHU_ZHIDA_MAX_RPM || 10),
      dailySoftCap: Number(env.ZHIHU_ZHIDA_DAILY_SOFT_CAP || 80),
      cooldownOn429Ms: Number(env.ZHIHU_ZHIDA_COOLDOWN_MS || 60_000),
      cooldownOnErrorMs: 30_000,
      failureThreshold: 2,
    });
  }

  getConfig() {
    const primaryUrl = resolveCompletionsUrl(this.env.LLM_BASE_URL);
    const primaryKey = String(this.env.LLM_API_KEY || "").trim();
    const primaryModel = String(this.env.LLM_MODEL || "deepseek-v3").trim();

    const zhidaSecret = String(this.env.ZHIHU_ACCESS_SECRET || "").trim();
    const zhidaUrl = String(this.env.ZHIDA_BASE_URL || DEFAULT_ZHIDA_URL).trim();
    const zhidaModel = String(this.env.ZHIHU_ZHIDA_MODEL || "zhida-fast-1p5").trim();

    const rawTimeout = Number(this.env.LLM_TIMEOUT_MS || 4000);
    const timeoutMs = Math.max(150, Math.min(HARD_SLA_CAP_MS, rawTimeout));

    return {
      primary: {
        configured: Boolean(primaryUrl && primaryKey),
        url: primaryUrl,
        apiKey: primaryKey,
        model: primaryModel,
      },
      zhida: {
        configured: Boolean(zhidaSecret),
        url: zhidaUrl,
        apiKey: zhidaSecret,
        model: zhidaModel,
      },
      timeoutMs,
    };
  }

  healthSnapshot() {
    const cfg = this.getConfig();
    const primarySnap = this.primaryGuard.snapshot();
    const zhidaSnap = this.zhidaGuard.snapshot();

    let activeMode = "fallback";
    if (cfg.primary.configured && !primarySnap.circuitOpen) {
      activeMode = "primary";
    } else if (cfg.zhida.configured && !zhidaSnap.circuitOpen && zhidaSnap.remainingWindowQuota > 0) {
      activeMode = "zhida";
    }

    return {
      activeMode,
      timeoutMs: cfg.timeoutMs,
      primary: {
        configured: cfg.primary.configured,
        model: cfg.primary.configured ? cfg.primary.model : null,
        circuitOpen: primarySnap.circuitOpen,
        remainingWindowQuota: primarySnap.remainingWindowQuota,
      },
      zhida: {
        configured: cfg.zhida.configured,
        model: cfg.zhida.configured ? cfg.zhida.model : null,
        circuitOpen: zhidaSnap.circuitOpen,
        remainingWindowQuota: zhidaSnap.remainingWindowQuota,
      },
      cache: this.cache.stats(),
    };
  }

  async _callSingleProvider({ kind, cfg, guard, messages, budgetMs, temperature = 0.35 }) {
    const check = guard.canRequest();
    if (!check.allowed) {
      return { ok: false, provider: kind, reason: check.reason, status: 429 };
    }

    guard.recordAttempt();
    const startedAt = Date.now();
    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    };

    // Zhihu Zhida strictly requires Unix seconds X-Request-Timestamp and supports only model/messages/stream
    let bodyPayload;
    if (kind === "zhida") {
      headers["X-Request-Timestamp"] = String(Math.floor(Date.now() / 1000));
      bodyPayload = {
        model: cfg.model,
        messages: messages.map((m) => ({ role: m.role, content: String(m.content || "") })),
        stream: false,
      };
    } else {
      bodyPayload = {
        model: cfg.model,
        messages: messages.map((m) => ({ role: m.role, content: String(m.content || "") })),
        temperature,
        stream: false,
      };
    }

    try {
      const res = await fetch(cfg.url, {
        method: "POST",
        headers,
        body: JSON.stringify(bodyPayload),
        signal: AbortSignal.timeout(Math.max(120, budgetMs)),
      });

      const latencyMs = Date.now() - startedAt;
      if (!res.ok) {
        guard.recordFailure({ status: res.status, reason: `http_${res.status}` });
        return { ok: false, provider: kind, status: res.status, reason: `http_${res.status}`, latencyMs };
      }

      const data = await res.json().catch(() => null);
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) {
        guard.recordFailure({ status: res.status, reason: "empty_content" });
        return { ok: false, provider: kind, status: res.status, reason: "empty_content", latencyMs };
      }

      guard.recordSuccess();
      return {
        ok: true,
        provider: kind,
        model: cfg.model,
        content: content.trim(),
        latencyMs,
      };
    } catch (err) {
      const latencyMs = Date.now() - startedAt;
      const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError";
      const reason = isTimeout ? "timeout" : "network_error";
      guard.recordFailure({ status: 0, reason });
      return { ok: false, provider: kind, status: 0, reason, latencyMs };
    }
  }

  /**
   * Executes a chat completion across Primary -> Zhida -> Fallback within total SLA budget.
   * Caches validated JSON results in LRU cache keyed by normalized task + cacheKeyPayload.
   */
  async completeJson({
    task,
    cachePayload,
    messages,
    allowZhida = true,
    skipCache = false,
    timeoutMs,
    allowPlainText = false,
    temperature = 0.35,
  }) {
    const totalStart = Date.now();
    const cacheKey = cachePayload !== undefined ? LruCache.hashKey(task, cachePayload) : null;

    if (cacheKey && !skipCache) {
      const hit = this.cache.get(cacheKey);
      if (hit) {
        return {
          ok: true,
          data: hit.data,
          provider: hit.provider,
          model: hit.model,
          cached: true,
          latencyMs: Date.now() - totalStart,
          errors: [],
        };
      }
    }

    const cfg = this.getConfig();
    const capMs = task === "parallel-self-chat" && !this.env.LLM_TIMEOUT_MS
      ? CHAT_SLA_CAP_MS
      : HARD_SLA_CAP_MS;
    const requestedBudget = Number(timeoutMs) || cfg.timeoutMs;
    const maxBudgetMs = Math.max(150, Math.min(capMs, this.env.LLM_TIMEOUT_MS ? Math.min(requestedBudget, cfg.timeoutMs) : requestedBudget));
    const errors = [];

    const candidates = [];
    if (cfg.primary.configured) {
      candidates.push({ kind: "primary", cfg: cfg.primary, guard: this.primaryGuard });
    }
    // Conserve daily 100-call Zhida quota: when only Zhida is active and remaining quota
    // falls below reserve threshold, prioritize high-value companion tasks (parallel-self chat, closing, mentor).
    const reserveThreshold = Math.max(0, Number(this.env.ZHIHU_ZHIDA_RESERVE_FOR_CHAT ?? 35));
    const isPriorityCompanionTask =
      task === "parallel-self-chat" || task === "closing-reflection" || task === "mentor-qa";
    const zhidaSnap = this.zhidaGuard.snapshot();
    const zhidaDailyRemaining = Math.max(0, this.zhidaGuard.dailySoftCap - zhidaSnap.usedToday);
    const allowZhidaNow =
      allowZhida &&
      cfg.zhida.configured &&
      (cfg.primary.configured || isPriorityCompanionTask || zhidaDailyRemaining > reserveThreshold);

    if (allowZhidaNow) {
      candidates.push({ kind: "zhida", cfg: cfg.zhida, guard: this.zhidaGuard });
    }

    if (candidates.length === 0) {
      return {
        ok: false,
        provider: "fallback",
        cached: false,
        latencyMs: Date.now() - totalStart,
        reason: "no_provider_configured",
        errors,
      };
    }

    for (const candidate of candidates) {
      const elapsed = Date.now() - totalStart;
      const remaining = maxBudgetMs - elapsed;
      if (remaining < 180) {
        errors.push({ provider: candidate.kind, reason: "budget_exhausted" });
        break;
      }

      const resp = await this._callSingleProvider({
        kind: candidate.kind,
        cfg: candidate.cfg,
        guard: candidate.guard,
        messages,
        budgetMs: remaining,
        temperature,
      });

      if (!resp.ok) {
        errors.push({ provider: candidate.kind, reason: resp.reason, status: resp.status });
        continue;
      }

      let parsed = extractJsonObject(resp.content);
      if ((!parsed || typeof parsed !== "object") && allowPlainText) {
        const plain = String(resp.content || "")
          .replace(/^```(?:json|text|markdown)?\s*/im, "")
          .replace(/```\s*$/im, "")
          .replace(/^\s*["“]+|["”]+\s*$/g, "")
          .trim();
        if (plain.length >= 16) {
          parsed = { reply: plain };
        }
      }
      if (!parsed || typeof parsed !== "object") {
        errors.push({ provider: candidate.kind, reason: "invalid_json" });
        continue;
      }

      if (cacheKey && !skipCache) {
        this.cache.set(cacheKey, {
          data: parsed,
          provider: resp.provider,
          model: resp.model,
        });
      }

      return {
        ok: true,
        data: parsed,
        provider: resp.provider,
        model: resp.model,
        cached: false,
        latencyMs: Date.now() - totalStart,
        errors,
      };
    }

    return {
      ok: false,
      provider: "fallback",
      cached: false,
      latencyMs: Date.now() - totalStart,
      reason: errors[errors.length - 1]?.reason || "all_providers_failed",
      errors,
    };
  }
}

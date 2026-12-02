import crypto from "node:crypto";

const SESSION_COOKIE = "zhpl_session";
const INIT_COOKIE = "zhpl_oauth_init";
const SESSION_TTL_SEC = 7 * 24 * 3600;
const INIT_TTL_SEC = 10 * 60;

function base64UrlEncode(bufOrStr) {
  const buf = Buffer.isBuffer(bufOrStr) ? bufOrStr : Buffer.from(String(bufOrStr), "utf8");
  return buf.toString("base64url");
}

function base64UrlDecodeToString(str) {
  return Buffer.from(String(str || ""), "base64url").toString("utf8");
}

function parseCookies(cookieHeader = "") {
  const out = {};
  for (const part of String(cookieHeader || "").split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function buildCookieHeader(name, value, { maxAgeSec, isSecure = false, path = "/" } = {}) {
  const attrs = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${path}`,
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (typeof maxAgeSec === "number") attrs.push(`Max-Age=${maxAgeSec}`);
  if (isSecure) attrs.push("Secure");
  return attrs.join("; ");
}

/**
 * Losslessly extracts int64 `uid` from raw JSON response BEFORE JSON.parse
 * per hackathon-user-profile-api.md (prevents IEEE-754 precision loss > 2^53-1).
 */
export function parseZhihuUserProfileLossless(rawBodyText) {
  const text = String(rawBodyText || "");
  if (!text.trim()) return null;

  const uidMatch = text.match(/"uid"\s*:\s*"?(\d+)"?/);
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }

  // Unwrap optional { code: 20000, data: { ... } } envelope if present
  const root = parsed?.data && typeof parsed.data === "object" && !Array.isArray(parsed.data)
    ? parsed.data
    : parsed;

  if (parsed?.code && parsed.code !== 20000 && parsed.code !== 0 && !root?.fullname && !uidMatch) {
    return null;
  }

  const uid = uidMatch?.[1] || (root?.uid !== undefined && root?.uid !== null ? String(root.uid) : "");
  const hashId = String(root?.hash_id || "");
  if (!uid && !hashId) return null;

  return {
    uid,
    hashId,
    fullname: String(root?.fullname || "知乎用户"),
    headline: String(root?.headline || ""),
    avatarUrl: String(root?.avatar_path || ""),
  };
}

/**
 * Stateless HMAC-SHA256 signed-cookie Zhihu Hackathon OAuth handler.
 * Follows `hackathon-oauth.md`, `oauth.md`, and `hackathon-user-profile-api.md`.
 * Browser receives ONLY signed user identity profile (`HttpOnly` cookie), NEVER `app_key` or `access_token`.
 */
export class ZhihuOAuthManager {
  constructor(env = process.env) {
    this.env = env;
    this.ephemeralSecret = crypto.randomBytes(32).toString("hex");
  }

  getConfig(req) {
    const appId = String(this.env.ZHIHU_CLIENT_ID || this.env.ZHIHU_OAUTH_APP_ID || "").trim();
    const appKey = String(this.env.ZHIHU_CLIENT_SECRET || this.env.ZHIHU_OAUTH_APP_KEY || "").trim();
    const oauthBase = String(this.env.ZHIHU_OAUTH_BASE_URL || "https://openapi.zhihu.com").trim().replace(/\/+$/, "");

    const proto = String(req?.headers?.["x-forwarded-proto"] || "http").split(",")[0].trim();
    const host = String(req?.headers?.["x-forwarded-host"] || req?.headers?.host || "localhost:8787").split(",")[0].trim();
    const redirectUri = String(
      this.env.ZHIHU_REDIRECT_URI ||
      this.env.ZHIHU_OAUTH_REDIRECT_URI ||
      `${proto}://${host}/api/auth/zhihu/callback`,
    ).trim();

    const signingSecret = String(this.env.SESSION_SECRET || appKey || this.ephemeralSecret);
    const isSecure = proto === "https" || redirectUri.startsWith("https://");

    return {
      enabled: Boolean(appId && appKey),
      appId,
      appKey,
      oauthBase,
      redirectUri,
      signingSecret,
      isSecure,
    };
  }

  _signPayload(payloadObj, secret) {
    const encoded = base64UrlEncode(JSON.stringify(payloadObj));
    const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
    return `${encoded}.${sig}`;
  }

  _verifyPayload(token, secret) {
    const parts = String(token || "").split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expected = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    try {
      const payload = JSON.parse(base64UrlDecodeToString(encoded));
      if (!payload || typeof payload !== "object") return null;
      if (typeof payload.exp === "number" && Math.floor(Date.now() / 1000) > payload.exp) {
        return null;
      }
      return payload;
    } catch {
      return null;
    }
  }

  getMe(req) {
    const cfg = this.getConfig(req);
    if (!cfg.enabled) {
      return { enabled: false, authenticated: false, user: null };
    }
    const cookies = parseCookies(req.headers?.cookie);
    const session = this._verifyPayload(cookies[SESSION_COOKIE], cfg.signingSecret);
    if (!session?.user) {
      return { enabled: true, authenticated: false, user: null };
    }
    return {
      enabled: true,
      authenticated: true,
      user: session.user,
    };
  }

  handleLogin(req, urlObj) {
    const cfg = this.getConfig(req);
    if (!cfg.enabled) {
      return {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          enabled: false,
          authenticated: false,
          message: "Zhihu OAuth is not configured (set ZHIHU_CLIENT_ID and ZHIHU_CLIENT_SECRET).",
        }),
      };
    }

    const state = crypto.randomBytes(16).toString("hex");
    const returnTo = String(urlObj.searchParams.get("returnTo") || "/").startsWith("/")
      ? String(urlObj.searchParams.get("returnTo") || "/")
      : "/";

    const initToken = this._signPayload(
      {
        nonce: state,
        returnTo,
        exp: Math.floor(Date.now() / 1000) + INIT_TTL_SEC,
      },
      cfg.signingSecret,
    );

    const authorizeUrl =
      `${cfg.oauthBase}/authorize?redirect_uri=${encodeURIComponent(cfg.redirectUri)}` +
      `&app_id=${encodeURIComponent(cfg.appId)}&response_type=code&state=${encodeURIComponent(state)}`;

    return {
      status: 302,
      headers: {
        Location: authorizeUrl,
        "Set-Cookie": buildCookieHeader(INIT_COOKIE, initToken, {
          maxAgeSec: INIT_TTL_SEC,
          isSecure: cfg.isSecure,
        }),
      },
      body: "",
    };
  }

  async handleCallback(req, urlObj) {
    const cfg = this.getConfig(req);
    if (!cfg.enabled) {
      return {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ enabled: false, authenticated: false }),
      };
    }

    // Accept both `authorization_code` (verified Zhihu real callback param) and `code`
    const code = String(
      urlObj.searchParams.get("authorization_code") ||
      urlObj.searchParams.get("code") ||
      "",
    ).trim();

    if (!code) {
      return {
        status: 400,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ ok: false, error: "missing_authorization_code" }),
      };
    }

    const cookies = parseCookies(req.headers?.cookie);
    const initSession = this._verifyPayload(cookies[INIT_COOKIE], cfg.signingSecret);
    if (!initSession) {
      return {
        status: 400,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ ok: false, error: "invalid_or_expired_oauth_initiation" }),
      };
    }

    // If Zhihu returns `state`, verify exact match against our initiation nonce
    const returnedState = urlObj.searchParams.get("state");
    if (returnedState && returnedState !== initSession.nonce) {
      return {
        status: 400,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ ok: false, error: "oauth_state_mismatch" }),
      };
    }

    // 1. Exchange authorization_code for OAuth access_token
    const form = new URLSearchParams({
      app_id: cfg.appId,
      app_key: cfg.appKey,
      grant_type: "authorization_code",
      redirect_uri: cfg.redirectUri,
      code,
    });

    let accessToken = "";
    let expiresInSec = SESSION_TTL_SEC;
    try {
      const tokenRes = await fetch(`${cfg.oauthBase}/access_token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
        signal: AbortSignal.timeout(4500),
      });
      const tokenJson = await tokenRes.json().catch(() => null);
      const tokenRoot = tokenJson?.data && typeof tokenJson.data === "object" ? tokenJson.data : tokenJson;
      accessToken = String(tokenRoot?.access_token || "").trim();
      if (Number(tokenRoot?.expires_in) > 0) {
        expiresInSec = Math.min(SESSION_TTL_SEC, Number(tokenRoot.expires_in));
      }
      if (!tokenRes.ok || !accessToken) {
        return {
          status: 502,
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ ok: false, error: "token_exchange_failed" }),
        };
      }
    } catch {
      return {
        status: 502,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ ok: false, error: "token_exchange_network_error" }),
      };
    }

    // 2. Fetch authorized user profile via https://openapi.zhihu.com/user (lossless uid!)
    let userProfile = null;
    try {
      const userRes = await fetch(`${cfg.oauthBase}/user`, {
        method: "GET",
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(4500),
      });
      const rawUserText = await userRes.text();
      if (userRes.ok) {
        userProfile = parseZhihuUserProfileLossless(rawUserText);
      }
    } catch {
      userProfile = null;
    }

    if (!userProfile) {
      return {
        status: 502,
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ ok: false, error: "user_profile_fetch_failed" }),
      };
    }

    // 3. Issue stateless HMAC-signed HttpOnly session cookie (NEVER storing access_token in cookie!)
    const sessionToken = this._signPayload(
      {
        user: userProfile,
        exp: Math.floor(Date.now() / 1000) + expiresInSec,
      },
      cfg.signingSecret,
    );

    const clearInitCookie = buildCookieHeader(INIT_COOKIE, "", {
      maxAgeSec: 0,
      isSecure: cfg.isSecure,
    });
    const setSessionCookie = buildCookieHeader(SESSION_COOKIE, sessionToken, {
      maxAgeSec: expiresInSec,
      isSecure: cfg.isSecure,
    });

    const dest = initSession.returnTo || "/";
    return {
      status: 302,
      headers: {
        Location: dest,
        "Set-Cookie": [clearInitCookie, setSessionCookie],
      },
      body: "",
    };
  }

  handleLogout(req) {
    const cfg = this.getConfig(req);
    return {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Set-Cookie": [
          buildCookieHeader(SESSION_COOKIE, "", { maxAgeSec: 0, isSecure: cfg.isSecure }),
          buildCookieHeader(INIT_COOKIE, "", { maxAgeSec: 0, isSecure: cfg.isSecure }),
        ],
      },
      body: JSON.stringify({
        enabled: cfg.enabled,
        ok: true,
        authenticated: false,
      }),
    };
  }
}

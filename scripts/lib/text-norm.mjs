// Deterministic normalization & exact raw-slice quote snapping.
// Guarantee: every quote that passes matchAndSnapQuote() is BOTH:
//   1. A match under normalized comparison norm(contentText).includes(norm(quote))
//   2. Snapped to the exact contiguous character slice of contentText so even
//      strict literal String(contentText).includes(snappedQuote) is 100% true!

export function normWithMap(str) {
  const s = String(str || "");
  const normChars = [];
  const origStart = [];
  const origEnd = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (/\s/.test(ch)) continue;
    let c = ch;
    if (ch === "“" || ch === "”") c = '"';
    else if (ch === "‘" || ch === "’") c = "'";
    else if (ch === ",") c = "，";
    else if (ch === ":") c = "：";
    else if (ch === ";") c = "；";
    else if (ch === "!") c = "！";
    else if (ch === "?") c = "？";
    else if (ch === "(") c = "（";
    else if (ch === ")") c = "）";
    normChars.push(c);
    origStart.push(i);
    origEnd.push(i + 1);
  }
  return { normStr: normChars.join(""), origStart, origEnd };
}

export function norm(str) {
  return normWithMap(str).normStr;
}

export function matchAndSnapQuote(contentText, candidateQuote) {
  if (typeof candidateQuote !== "string") return { ok: false, snapped: "" };
  const cleaned = candidateQuote
    .trim()
    .replace(/^[“"「『]+|[”"」』]+$/g, "")
    .trim();
  const qNorm = norm(cleaned);
  if (qNorm.length < 8) return { ok: false, snapped: "" };
  const { normStr, origStart, origEnd } = normWithMap(contentText);
  const idx = normStr.indexOf(qNorm);
  if (idx === -1) return { ok: false, snapped: "" };
  const rawStart = origStart[idx];
  const rawEnd = origEnd[idx + qNorm.length - 1];
  const snapped = String(contentText).slice(rawStart, rawEnd).trim();
  if (snapped.length < 8) return { ok: false, snapped: "" };
  return { ok: true, snapped };
}

export function cleanZhihuUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  const noQuery = rawUrl.trim().split("?")[0].split("#")[0].replace(/\/+$/, "");
  return noQuery;
}

export function isValidCleanZhihuUrl(url) {
  if (!url || typeof url !== "string") return false;
  if (url.includes("?") || url.includes("utm_") || url.includes("#")) return false;
  return /^https:\/\/(www\.zhihu\.com\/question\/\d+\/answer\/\d+|zhuanlan\.zhihu\.com\/p\/\d+)$/.test(
    url
  );
}

export function extractQuestionOrArticleKey(url) {
  const clean = cleanZhihuUrl(url);
  const qMatch = clean.match(/zhihu\.com\/question\/(\d+)/);
  if (qMatch) return `question:${qMatch[1]}`;
  const pMatch = clean.match(/zhuanlan\.zhihu\.com\/p\/(\d+)/);
  if (pMatch) return `article:${pMatch[1]}`;
  return clean;
}

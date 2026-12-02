#!/usr/bin/env node
// Spike: can Zhihu's own LLM (zhida, OpenAI-compatible) extract structured, quote-anchored
// life events from one raw answer, and does the output survive a deterministic quote gate?
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SECRET = process.env.ZHIHU_ACCESS_SECRET;
if (!SECRET) { console.error("source ~/.config/zhihu-cli/env first"); process.exit(1); }

const model = process.argv[2] || "zhida-fast-1p5";
const idx = Number(process.argv[3] || 1);
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, "data/raw/bigtech-to-phd.json"), "utf8"));
const item = raw.items[idx];

const norm = (s) => s.replace(/\s+/g, "").replace(/[“”"]/g, "\"").replace(/[‘’']/g, "'");

const prompt = `你是严谨的信息抽取器。下面是一篇知乎回答原文。请抽取作者亲历或转述的“人生事件”，最多 4 条。
严格只输出 JSON，不要任何解释、不要 markdown 代码块。格式：
{"events":[{"stage":"决定前|第1年|第2-3年|毕业/结局","title":"不超过12字的事件标题","quote":"必须从原文逐字复制的一句话，10-60字","sentiment":"positive|neutral|negative"}]}
quote 必须是原文中连续出现的原句，禁止改写、禁止拼接。

原文：
${item.ContentText}`;

const t0 = Date.now();
const res = await fetch("https://developer.zhihu.com/v1/chat/completions", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${SECRET}`,
    "X-Request-Timestamp": String(Math.floor(Date.now() / 1000)),
  },
  body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], stream: false }),
});
const ms = Date.now() - t0;
const body = await res.json().catch(() => ({}));
console.log(`HTTP ${res.status} in ${ms}ms, model=${model}, item="${item.Title}"`);
const content = body?.choices?.[0]?.message?.content ?? "";
if (!content) { console.log(JSON.stringify(body).slice(0, 600)); process.exit(2); }

let parsed;
try {
  parsed = JSON.parse(content.replace(/^```(json)?/m, "").replace(/```\s*$/m, "").trim());
} catch {
  console.log("JSON_PARSE_FAIL. Raw content head:\n" + content.slice(0, 800));
  process.exit(3);
}

const src = norm(item.ContentText);
let pass = 0;
for (const ev of parsed.events || []) {
  const ok = typeof ev.quote === "string" && ev.quote.length >= 6 && src.includes(norm(ev.quote));
  if (ok) pass++;
  console.log(`${ok ? "PASS" : "FAIL"} [${ev.stage}] ${ev.title} :: ${ev.quote}`);
}
console.log(`quote gate: ${pass}/${(parsed.events || []).length} passed`);

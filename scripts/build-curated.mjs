#!/usr/bin/env node
// Batch extraction + deterministic quote gate for one topic.
// Usage: node scripts/build-curated.mjs <topicId> [model] [concurrency]
// Output: data/curated/<topicId>.events.json and data/curated/<topicId>.metrics.json
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SECRET = process.env.ZHIHU_ACCESS_SECRET;
if (!SECRET) { console.error("source ~/.config/zhihu-cli/env first"); process.exit(1); }

const topicId = process.argv[2] || "bigtech-to-phd";
const model = process.argv[3] || "zhida-fast-1p5";
const concurrency = Number(process.argv[4] || 3);
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, `data/raw/${topicId}.json`), "utf8"));
const outDir = path.join(ROOT, "data/curated");
fs.mkdirSync(outDir, { recursive: true });

export const norm = (s) =>
  String(s).replace(/\s+/g, "").replace(/[“”"]/g, "\"").replace(/[‘’']/g, "'").replace(/[，,]/g, "，");

const STAGES = ["决定前", "第1年", "第2-3年", "毕业/结局", "之后"];

const buildPrompt = (item) => `你是严谨的信息抽取器。下面是一篇知乎内容原文（话题：${raw.title}）。
任务：抽取作者“亲历或转述的具体人生事件”，最多 4 条；若原文只有观点、没有任何具体经历，返回 {"events":[],"stance":"..."}。
严格只输出 JSON，不要解释，不要 markdown 代码块。格式：
{"stance":"go|stay|mixed","events":[{"stage":"${STAGES.join("|")}","title":"不超过12字","quote":"从原文逐字复制的连续原句，10-60字","sentiment":"positive|neutral|negative","kind":"experience|opinion"}]}
规则：quote 必须是原文中连续出现的字符，禁止改写、禁止拼接、禁止补全标点以外的任何字。

原文：
${item.ContentText}`;

async function callLLM(prompt) {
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
  const body = await res.json().catch(() => ({}));
  return { status: res.status, ms: Date.now() - t0, content: body?.choices?.[0]?.message?.content ?? "", body };
}

function parseJSON(text) {
  const cleaned = text.replace(/^```(json)?/m, "").replace(/```\s*$/m, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end < 0) throw new Error("no json object");
  return JSON.parse(cleaned.slice(start, end + 1));
}

const results = [];
const metrics = { topicId, model, items: raw.items.length, http_fail: 0, json_fail: 0, empty: 0,
  events_total: 0, events_pass: 0, latency_ms: [] };

async function worker(queue) {
  while (queue.length) {
    const item = queue.shift();
    const src = norm(item.ContentText || "");
    let r;
    try { r = await callLLM(buildPrompt(item)); } catch (e) { metrics.http_fail++; continue; }
    metrics.latency_ms.push(r.ms);
    if (r.status !== 200 || !r.content) { metrics.http_fail++; console.log(`HTTP ${r.status} ${item.ContentID}`); continue; }
    let parsed;
    try { parsed = parseJSON(r.content); } catch { metrics.json_fail++; console.log(`JSON_FAIL ${item.ContentID}`); continue; }
    const events = Array.isArray(parsed.events) ? parsed.events : [];
    if (!events.length) metrics.empty++;
    for (const ev of events) {
      metrics.events_total++;
      const ok = typeof ev.quote === "string" && ev.quote.length >= 8 && src.includes(norm(ev.quote));
      if (ok) metrics.events_pass++;
      results.push({
        contentId: item.ContentID, sourceUrl: (item.Url || "").split("?")[0], title: item.Title,
        votes: item.VoteUpCount || 0, contentType: item.ContentType, stance: parsed.stance || "mixed",
        ...ev, gate: ok ? "pass" : "fail",
      });
    }
    console.log(`ok ${item.ContentID} events=${events.length} ${r.ms}ms`);
  }
}

const queue = [...raw.items];
await Promise.all(Array.from({ length: concurrency }, () => worker(queue)));

const lat = metrics.latency_ms.sort((a, b) => a - b);
metrics.latency_p50 = lat[lat.length >> 1] ?? null;
metrics.latency_p90 = lat[Math.floor(lat.length * 0.9)] ?? null;
delete metrics.latency_ms;
metrics.gate_pass_rate = metrics.events_total ? +(metrics.events_pass / metrics.events_total).toFixed(3) : 0;
metrics.items_with_passed_event = new Set(results.filter((e) => e.gate === "pass").map((e) => e.contentId)).size;
const passed = results.filter((e) => e.gate === "pass");
metrics.stage_coverage = Object.fromEntries(STAGES.map((s) => [s, passed.filter((e) => e.stage === s).length]));
metrics.sentiment_mix = ["positive", "neutral", "negative"].reduce((a, s) => ({ ...a, [s]: passed.filter((e) => e.sentiment === s).length }), {});
metrics.experience_ratio = passed.length ? +(passed.filter((e) => e.kind === "experience").length / passed.length).toFixed(3) : 0;

fs.writeFileSync(path.join(outDir, `${topicId}.events.json`), JSON.stringify({ topicId, model, generatedAt: new Date().toISOString(), events: results }, null, 2));
fs.writeFileSync(path.join(outDir, `${topicId}.metrics.json`), JSON.stringify(metrics, null, 2));
console.log(JSON.stringify(metrics, null, 2));

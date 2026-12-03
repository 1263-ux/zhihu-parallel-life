#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const TOPICS_PATH = path.join(ROOT, "data", "topics.json");
const RAW_DIR = path.join(ROOT, "data", "raw");
const CLI_BIN =
  process.env.ZHIHU_CLI_BIN ||
  path.join(process.env.HOME || "/home/chenfeng", ".local/share/zhihu-cli/current/zhihu-cli");

if (!process.env.ZHIHU_ACCESS_SECRET) {
  console.error("Missing ZHIHU_ACCESS_SECRET. Run: source ~/.config/zhihu-cli/env");
  process.exit(1);
}

const args = process.argv.slice(2);
const topicArgIdx = args.indexOf("--topic");
const onlyTopicId = topicArgIdx >= 0 ? args[topicArgIdx + 1] : null;
const delayArgIdx = args.indexOf("--delay-ms");
const DELAY_MS = delayArgIdx >= 0 ? Number(args[delayArgIdx + 1]) || 250 : 250;

function sleepSync(ms) {
  if (ms <= 0) return;
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function cleanZhihuUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  try {
    const u = new URL(rawUrl);
    for (const k of [...u.searchParams.keys()]) {
      if (k.toLowerCase().startsWith("utm_") || k === "hb_pro" || k === "share_code") {
        u.searchParams.delete(k);
      }
    }
    return u.toString();
  } catch {
    return rawUrl.split("?")[0];
  }
}

function dedupeKey(item) {
  const id = item.ContentID || item.content_id || item.id;
  if (id) return `id:${String(id)}`;
  const url = cleanZhihuUrl(item.Url || item.url || "");
  if (url) return `url:${url}`;
  const text = String(item.ContentText || item.Title || "").slice(0, 80);
  return `txt:${text}`;
}

fs.mkdirSync(RAW_DIR, { recursive: true });
const { topics } = JSON.parse(fs.readFileSync(TOPICS_PATH, "utf8"));
const targetTopics = onlyTopicId ? topics.filter((t) => t.id === onlyTopicId) : topics;

if (targetTopics.length === 0) {
  console.error(`No matching topic for --topic ${onlyTopicId}`);
  process.exit(1);
}

let grandTotalItems = 0;
let totalQueriesExecuted = 0;

for (const topic of targetTopics) {
  const outPath = path.join(RAW_DIR, `${topic.id}.json`);
  const seen = new Set();
  const items = [];
  const queryLogs = [];

  // Incremental merge: preserve all previously fetched real Zhihu items
  if (fs.existsSync(outPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(outPath, "utf8"));
      if (Array.isArray(prev.items)) {
        for (const oldItem of prev.items) {
          const normalized = {
            ...oldItem,
            Url: cleanZhihuUrl(oldItem.Url || oldItem.url || ""),
          };
          const key = dedupeKey(normalized);
          if (!seen.has(key)) {
            seen.add(key);
            items.push(normalized);
          }
        }
      }
    } catch {
      // ignore corrupted previous file
    }
  }

  const beforeCount = items.length;

  for (let qi = 0; qi < topic.queries.length; qi++) {
    const query = topic.queries[qi];
    let attempt = 0;
    let succeeded = false;

    while (attempt < 2 && !succeeded) {
      attempt++;
      try {
        const stdout = execFileSync(
          CLI_BIN,
          ["search", "zhihu", "--query", query, "--count", "10", "--timeout", "30s"],
          { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
        );
        totalQueriesExecuted++;
        const parsed = JSON.parse(stdout);
        const list =
          parsed?.Data?.Items ||
          parsed?.data?.items ||
          parsed?.data?.results ||
          parsed?.items ||
          [];

        let added = 0;
        for (const rawItem of list) {
          const item = {
            ...rawItem,
            Url: cleanZhihuUrl(rawItem.Url || rawItem.url || ""),
          };
          const key = dedupeKey(item);
          if (!seen.has(key)) {
            seen.add(key);
            items.push({ ...item, _query: query });
            added++;
          }
        }
        queryLogs.push({ query, status: "ok", returned: list.length, added });
        succeeded = true;
      } catch (err) {
        const msg = err?.stderr?.toString()?.slice(0, 300) || err.message;
        if (attempt < 2 && /429|rate|timeout/i.test(msg)) {
          sleepSync(1500);
          continue;
        }
        queryLogs.push({ query, status: "error", message: msg });
        break;
      }
    }

    sleepSync(DELAY_MS);
  }

  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        topicId: topic.id,
        title: topic.title,
        subtitle: topic.subtitle,
        fetchedAt: new Date().toISOString(),
        queryLogs,
        count: items.length,
        items,
      },
      null,
      2
    )
  );

  grandTotalItems += items.length;
  console.log(
    `[${topic.id}] ${beforeCount} -> ${items.length} unique items (+${items.length - beforeCount}, ${topic.queries.length} queries)`
  );
}

// Rebuild full manifest across all topics in data/topics.json
const manifest = {
  fetchedAt: new Date().toISOString(),
  totalUniqueItems: 0,
  topics: [],
};

for (const topic of topics) {
  const fp = path.join(RAW_DIR, `${topic.id}.json`);
  let count = 0;
  if (fs.existsSync(fp)) {
    try {
      const data = JSON.parse(fs.readFileSync(fp, "utf8"));
      count = Array.isArray(data.items) ? data.items.length : 0;
    } catch {
      count = 0;
    }
  }
  manifest.totalUniqueItems += count;
  manifest.topics.push({
    topicId: topic.id,
    title: topic.title,
    count,
    file: `data/raw/${topic.id}.json`,
  });
}

fs.writeFileSync(path.join(RAW_DIR, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(
  `Done. Executed ${totalQueriesExecuted} queries. Manifest total=${manifest.totalUniqueItems} unique real Zhihu items across ${topics.length} topics.`
);

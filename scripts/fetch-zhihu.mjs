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

fs.mkdirSync(RAW_DIR, { recursive: true });
const { topics } = JSON.parse(fs.readFileSync(TOPICS_PATH, "utf8"));
const manifest = { fetchedAt: new Date().toISOString(), topics: [] };

for (const topic of topics) {
  const seen = new Set();
  const items = [];
  const queryLogs = [];

  for (const query of topic.queries) {
    try {
      const stdout = execFileSync(
        CLI_BIN,
        ["search", "zhihu", "--query", query, "--count", "10", "--timeout", "30s"],
        { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
      );
      const parsed = JSON.parse(stdout);
      const list =
        parsed?.Data?.Items ||
        parsed?.data?.items ||
        parsed?.data?.results ||
        parsed?.items ||
        [];

      let added = 0;
      for (const item of list) {
        const key = item.ContentID || item.Url || item.url || item.id || JSON.stringify(item).slice(0, 80);
        if (!seen.has(key)) {
          seen.add(key);
          items.push({ ...item, _query: query });
          added++;
        }
      }
      queryLogs.push({ query, status: "ok", returned: list.length, added });
    } catch (err) {
      queryLogs.push({
        query,
        status: "error",
        message: err?.stderr?.toString()?.slice(0, 300) || err.message,
      });
    }
  }

  const outPath = path.join(RAW_DIR, `${topic.id}.json`);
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
  manifest.topics.push({
    topicId: topic.id,
    title: topic.title,
    count: items.length,
    file: `data/raw/${topic.id}.json`,
  });
  console.log(`[${topic.id}] fetched ${items.length} unique items`);
}

fs.writeFileSync(path.join(RAW_DIR, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log("Done. Manifest written to data/raw/manifest.json");

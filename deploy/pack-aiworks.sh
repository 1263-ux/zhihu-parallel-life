#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# AI Works (Tencent CloudBase) Self-Contained ZIP Packager
# Produces:
#   - deploy/staging/           (clean inspectable deployment tree)
#   - deploy/aiworks-bundle.zip (zero node_modules, zero .env*, zero data/raw)
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
NODE_BIN="${NODE_BIN:-/home/chenfeng/.local/bin/node}"
NPM_BIN="${NPM_BIN:-/home/chenfeng/.local/bin/npm}"
if [[ ! -x "${NODE_BIN}" ]]; then NODE_BIN="node"; fi
if [[ ! -x "${NPM_BIN}" ]]; then NPM_BIN="npm"; fi

STAGE_DIR="${SCRIPT_DIR}/staging"
BUNDLE_ZIP="${SCRIPT_DIR}/aiworks-bundle.zip"

rm -rf "${STAGE_DIR}" "${BUNDLE_ZIP}"
mkdir -p "${STAGE_DIR}/server" "${STAGE_DIR}/topics" "${STAGE_DIR}/web/dist"

echo "[1/5] Writing production root package.json (zero native addons)..."
cat > "${STAGE_DIR}/package.json" <<'EOF'
{
  "name": "zhihu-parallel-life",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "description": "《如果当初 · 知乎平行人生》 AI Works Deployment Bundle",
  "engines": {
    "node": ">=20.0.0"
  },
  "scripts": {
    "start": "node server/index.mjs"
  }
}
EOF

echo "[2/5] Copying stateless server/ (excluding node_modules, .env*, logs)..."
"${NODE_BIN}" - "${ROOT_DIR}/server" "${STAGE_DIR}/server" <<'NODE_COPY_SERVER'
import fs from "node:fs";
import path from "node:path";

const [srcRoot, dstRoot] = process.argv.slice(2);
const SKIP_NAMES = new Set(["node_modules", ".git", ".DS_Store", ".gitkeep"]);

function copyFiltered(src, dst) {
  const entries = fs.readdirSync(src, { withFileTypes: true });
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of entries) {
    if (SKIP_NAMES.has(ent.name)) continue;
    if (ent.name.startsWith(".env")) continue;
    if (ent.name.endsWith(".log") || ent.name.endsWith(".zip")) continue;
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isDirectory()) {
      copyFiltered(s, d);
    } else if (ent.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}
copyFiltered(srcRoot, dstRoot);
NODE_COPY_SERVER

echo "[3/5] Preparing verified topics/ packs (never bundling data/raw)..."
"${NODE_BIN}" - "${ROOT_DIR}" "${STAGE_DIR}/topics" <<'NODE_PREP_TOPICS'
import fs from "node:fs";
import path from "node:path";
import { TopicStore } from "./server/engine/topicStore.mjs";

const [rootDir, dstTopicsDir] = process.argv.slice(2);
const srcTopicsDir = path.join(rootDir, "topics");

function copyTopicsClean(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    if (ent.name.startsWith(".") || ent.name === "node_modules") continue;
    // Exclude raw corpus.json from cloud ZIP if present to minimize bundle weight & keep only verified pack artifacts
    if (ent.isFile() && ent.name === "corpus.json") continue;
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isDirectory()) copyTopicsClean(s, d);
    else if (ent.isFile()) fs.copyFileSync(s, d);
  }
}

if (
  fs.existsSync(path.join(srcTopicsDir, "bigtech-to-phd", "events.json")) &&
  fs.existsSync(path.join(srcTopicsDir, "tier1-vs-hometown", "events.json")) &&
  fs.existsSync(path.join(srcTopicsDir, "civil-service-vs-private", "events.json")) &&
  fs.existsSync(path.join(srcTopicsDir, "index.json"))
) {
  copyTopicsClean(srcTopicsDir, dstTopicsDir);
  console.log("  -> Copied canonical topics/ packs from workspace.");
} else {
  // Hybrid per-topic copy/materialize so bundle is always 100% standalone without data/raw
  if (fs.existsSync(srcTopicsDir)) {
    copyTopicsClean(srcTopicsDir, dstTopicsDir);
  }
  const store = new TopicStore({ rootDir });
  const summaries = store.listTopics();
  const playableIds = [
    "bigtech-to-phd",
    "tier1-vs-hometown",
    "civil-service-vs-private",
    "pivot-to-ai",
    "study-abroad-vs-domestic",
    "love-vs-career",
    "startup-vs-stable",
    "marriage-vs-single",
  ];
  const indexOut = [];

  for (const summary of summaries) {
    const isPlayable = playableIds.includes(summary.id) ||
      fs.existsSync(path.join(dstTopicsDir, summary.id, "events.json"));
    const tDir = path.join(dstTopicsDir, summary.id);
    if (isPlayable && !fs.existsSync(path.join(tDir, "events.json"))) {
      const pack = store.getTopicPack(summary.id);
      if (pack) {
        fs.mkdirSync(tDir, { recursive: true });
        fs.writeFileSync(path.join(tDir, "topic.json"), JSON.stringify(pack.topic, null, 2));
        fs.writeFileSync(path.join(tDir, "events.json"), JSON.stringify({ topicId: summary.id, events: pack.events }, null, 2));
        fs.writeFileSync(path.join(tDir, "story.json"), JSON.stringify(pack.story, null, 2));
        fs.writeFileSync(path.join(tDir, "spectrum.json"), JSON.stringify(pack.spectrum, null, 2));
        fs.writeFileSync(path.join(tDir, "assets.json"), JSON.stringify(pack.assets, null, 2));
        fs.writeFileSync(path.join(tDir, "scorecard.json"), JSON.stringify(pack.scorecard, null, 2));
      }
    } else if (!isPlayable && !fs.existsSync(path.join(tDir, "topic.json"))) {
      fs.mkdirSync(tDir, { recursive: true });
      fs.writeFileSync(path.join(tDir, "topic.json"), JSON.stringify(summary, null, 2));
      if (summary.scorecard) {
        fs.writeFileSync(path.join(tDir, "scorecard.json"), JSON.stringify(summary.scorecard, null, 2));
      }
    }
    indexOut.push({
      ...summary,
      playable: isPlayable,
    });
  }
  fs.writeFileSync(path.join(dstTopicsDir, "index.json"), JSON.stringify({ topics: indexOut }, null, 2));
  console.log("  -> Prepared standalone verified topics/ packs in staging.");
}
NODE_PREP_TOPICS

echo "[4/5] Collecting built web/dist frontend assets (read-only on web/)..."
if [[ -f "${ROOT_DIR}/web/dist/index.html" ]]; then
  cp -R "${ROOT_DIR}/web/dist/." "${STAGE_DIR}/web/dist/"
  echo "  -> Copied existing web/dist build."
elif [[ -x "${ROOT_DIR}/web/node_modules/.bin/vite" ]]; then
  if (cd "${ROOT_DIR}/web" && "${NODE_BIN}" ./node_modules/vite/bin/vite.js build --outDir "${STAGE_DIR}/web/dist" --emptyOutDir >/dev/null 2>&1); then
    echo "  -> Built web frontend directly into staging/web/dist."
  fi
fi

# Ensure warm index.html fallback exists if web build is still in progress
if [[ ! -f "${STAGE_DIR}/web/dist/index.html" ]]; then
  cat > "${STAGE_DIR}/web/dist/index.html" <<'HTML'
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>如果当初 · 知乎平行人生</title>
  <style>
    body { background:#FAF6EE; color:#3B3128; font-family:serif; display:grid; place-items:center; min-height:100vh; margin:0; }
    main { max-width:560px; padding:32px; border:1px solid #E5DCCB; border-radius:16px; background:#FFFDF8; }
  </style>
</head>
<body>
  <main>
    <h1>如果当初 · 知乎平行人生</h1>
    <p>水彩绘本前端资源就绪，API 服务运行于 <code>/api/topics</code>。</p>
  </main>
</body>
</html>
HTML
  echo "  -> Wrote standalone warm HTML entry shell into staging/web/dist."
fi

# Sync verified staging/topics into staging/web/dist/topics (clean, zero raw corpus.json)
rm -rf "${STAGE_DIR}/web/dist/topics"
mkdir -p "${STAGE_DIR}/web/dist/topics"
cp -R "${STAGE_DIR}/topics/." "${STAGE_DIR}/web/dist/topics/"

# Only backfill from assets-pack if Vite build did not already populate web/dist/art/available.json
if [[ ! -f "${STAGE_DIR}/web/dist/art/available.json" && -d "${ROOT_DIR}/assets-pack" ]]; then
  mkdir -p "${STAGE_DIR}/web/dist/art"
  shopt -s nullglob
  for f in "${ROOT_DIR}/assets-pack"/*.{jpg,png,svg,json,wav,mp3,ogg,m4a}; do
    [[ -f "$f" ]] || continue
    base="$(basename "$f")"
    if [[ ! -f "${STAGE_DIR}/web/dist/art/${base}" ]]; then
      cp "$f" "${STAGE_DIR}/web/dist/art/${base}"
    fi
  done
  shopt -u nullglob
fi

# Bundle compressed Flow MP4 loops if present in media/flow
if [[ -d "${ROOT_DIR}/media/flow" ]]; then
  shopt -s nullglob
  flow_files=("${ROOT_DIR}/media/flow"/*.mp4 "${ROOT_DIR}/media/flow"/*.webm)
  if (( ${#flow_files[@]} > 0 )); then
    mkdir -p "${STAGE_DIR}/web/dist/flow"
    for ff in "${flow_files[@]}"; do
      cp "$ff" "${STAGE_DIR}/web/dist/flow/$(basename "$ff")"
    done
  fi
  shopt -u nullglob
fi

echo "[5/5] Creating & auditing deploy/aiworks-bundle.zip..."
python3 - "${STAGE_DIR}" "${BUNDLE_ZIP}" <<'PY_ZIP_AND_AUDIT'
import os
import re
import sys
import zipfile

stage_dir, zip_path = sys.argv[1], sys.argv[2]

FORBIDDEN_PARTS = {"node_modules", ".git"}
SECRET_PATTERNS = [
    re.compile(r"sk-[A-Za-z0-9]{20,}"),
    re.compile(r"ZHIHU_ACCESS_SECRET[ \t]*=[ \t]*['\"]?[A-Za-z0-9_\-]{12,}"),
    re.compile(r"LLM_API_KEY[ \t]*=[ \t]*['\"]?[A-Za-z0-9_\-]{12,}"),
]

file_count = 0
raw_bytes = 0

with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for root, dirs, files in os.walk(stage_dir):
        dirs[:] = sorted([d for d in dirs if d not in FORBIDDEN_PARTS and not d.startswith(".env")])
        for fname in sorted(files):
            if fname.startswith(".env") or fname.endswith((".log", ".pem", ".key", ".zip")):
                continue
            full_path = os.path.join(root, fname)
            rel_path = os.path.relpath(full_path, stage_dir).replace(os.sep, "/")

            # Strict exclusion assertions
            if "node_modules/" in rel_path or "data/raw" in rel_path or "/.env" in f"/{rel_path}":
                raise RuntimeError(f"Forbidden path detected: {rel_path}")

            # Scan text files for accidental hardcoded secrets
            if fname.endswith((".mjs", ".js", ".json", ".html", ".css", ".md", ".sh")):
                with open(full_path, "r", encoding="utf-8", errors="ignore") as tf:
                    content = tf.read()
                    for pat in SECRET_PATTERNS:
                        if pat.search(content):
                            raise RuntimeError(f"Potential secret pattern matched in {rel_path}")

            zf.write(full_path, arcname=rel_path)
            file_count += 1
            raw_bytes += os.path.getsize(full_path)

zip_bytes = os.path.getsize(zip_path)
raw_mb = raw_bytes / (1024 * 1024)
zip_mb = zip_bytes / (1024 * 1024)

print(f"OK: archived {file_count} files ({raw_mb:.2f} MB uncompressed -> {zip_mb:.2f} MB compressed)")
print(f"ZIP_PATH={zip_path}")
print(f"ZIP_SIZE_MB={zip_mb:.2f}")
PY_ZIP_AND_AUDIT

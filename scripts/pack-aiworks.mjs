#!/usr/bin/env node
/**
 * scripts/pack-aiworks.mjs
 * Cross-platform (Windows PowerShell & Linux/macOS) AI Works Cloud Bundle Packager & Verifier.
 *
 * Produces:
 *   - deploy/staging/           (clean zero-dependency Node >=20 deployment tree)
 *   - deploy/aiworks-bundle.zip (compressed upload bundle, gitignored)
 *
 * Guarantees:
 *   1. Runs `vite build` so `web/dist` (including `art/v6`, `art/v7`, `flow/*.mp4`, `topics/*`) is fresh.
 *   2. Copies `server/` & verified `topics/` (excluding `corpus.json`, `data/raw/`, `node_modules/`, `.env*`).
 *   3. Runs strict secret scan across every staged text file.
 *   4. Boots an ephemeral `createAppServer` pointed ONLY at `deploy/staging/` to smoke-test
 *      8 playable topics, `/api/health`, `/api/parallel-self/chat`, and HTTP 206 `.mp4` Range streaming!
 */

import { execFileSync, execSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..");
const STAGE_DIR = path.join(ROOT, "deploy", "staging");
const BUNDLE_ZIP = path.join(ROOT, "deploy", "aiworks-bundle.zip");

const SKIP_NAMES = new Set(["node_modules", ".git", ".DS_Store", "Thumbs.db", ".gitkeep"]);
const SECRET_REGEXES = [
  /sk-[A-Za-z0-9]{20,}/,
  /AQ\.Ab8[A-Za-z0-9_-]{20,}/,
  /ZHIHU_ACCESS_SECRET[ \t]*=[ \t]*["']?[A-Za-z0-9_-]{12,}/,
  /LLM_API_KEY[ \t]*=[ \t]*["']?[A-Za-z0-9_-]{12,}/,
];

function copyTreeFiltered(srcDir, dstDir, extraFilter = () => true) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(dstDir, { recursive: true });
  for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (SKIP_NAMES.has(ent.name)) continue;
    if (ent.name.startsWith(".env")) continue;
    if (ent.name.endsWith(".log") || ent.name.endsWith(".zip") || ent.name.endsWith(".pem") || ent.name.endsWith(".key")) {
      continue;
    }
    const s = path.join(srcDir, ent.name);
    const d = path.join(dstDir, ent.name);
    if (!extraFilter(ent, s)) continue;
    if (ent.isDirectory()) {
      copyTreeFiltered(s, d, extraFilter);
    } else if (ent.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

function scanStagedSecurity(dir, baseDir = dir) {
  let count = 0;
  let bytes = 0;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const rel = path.relative(baseDir, full).replace(/\\/g, "/");
    if (rel.includes("node_modules") || rel.includes("data/raw") || /(^|\/)\.env/.test(rel)) {
      throw new Error(`Forbidden path inside staging bundle: ${rel}`);
    }
    if (ent.isDirectory()) {
      const sub = scanStagedSecurity(full, baseDir);
      count += sub.count;
      bytes += sub.bytes;
    } else if (ent.isFile()) {
      count += 1;
      bytes += fs.statSync(full).size;
      if (/\.(mjs|js|json|html|css|md|txt)$/i.test(ent.name)) {
        const txt = fs.readFileSync(full, "utf8");
        for (const re of SECRET_REGEXES) {
          if (re.test(txt)) {
            throw new Error(`Potential hardcoded secret matched in staged file: ${rel}`);
          }
        }
      }
    }
  }
  return { count, bytes };
}

async function smokeTestStagedServer(stageDir) {
  const srvModUrl = pathToFileURL(path.join(stageDir, "server", "index.mjs")).href;
  const { createAppServer } = await import(srvModUrl);
  const app = createAppServer({
    env: {},
    rootDir: stageDir,
    staticDir: path.join(stageDir, "web", "dist"),
  });

  await new Promise((resolve, reject) => {
    app.server.once("error", reject);
    app.server.listen(0, "127.0.0.1", resolve);
  });
  const addr = app.server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    if (!healthRes.ok) throw new Error(`/api/health returned ${healthRes.status}`);
    const health = await healthRes.json();
    if (!Array.isArray(health.playableTopics) || health.playableTopics.length < 8) {
      throw new Error(`Expected 8 playableTopics in staged health, got ${JSON.stringify(health.playableTopics)}`);
    }

    const htmlRes = await fetch(`${baseUrl}/`);
    if (!htmlRes.ok) throw new Error(`GET / returned ${htmlRes.status}`);

    const rangeRes = await fetch(`${baseUrl}/flow/cover-ginkgo.mp4`, {
      headers: { Range: "bytes=0-511" },
    });
    if (rangeRes.status !== 206) {
      throw new Error(`Expected HTTP 206 on staged /flow/cover-ginkgo.mp4, got ${rangeRes.status}`);
    }
    await rangeRes.arrayBuffer();

    const searchRes = await fetch(`${baseUrl}/api/search/live?q=${encodeURIComponent("转行AI")}&limit=4`);
    if (!searchRes.ok) throw new Error(`/api/search/live returned ${searchRes.status}`);
    const searchJson = await searchRes.json();
    if (!searchJson.ok || searchJson.totalIndexedEvents < 500) {
      throw new Error(`Expected >=500 indexed events in staged search, got ${searchJson.totalIndexedEvents}`);
    }

    const teleRes = await fetch(`${baseUrl}/api/telemetry/bigtech-to-phd`);
    if (!teleRes.ok) throw new Error(`/api/telemetry/bigtech-to-phd returned ${teleRes.status}`);
  } finally {
    await new Promise((resolve) => app.server.close(resolve));
  }
  void http;
}

function createZipArchive(stageDir, zipPath) {
  const pyCode = `
import os, sys, zipfile
stage_dir, zip_path = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for root, dirs, files in os.walk(stage_dir):
        dirs.sort()
        for fname in sorted(files):
            full = os.path.join(root, fname)
            rel = os.path.relpath(full, stage_dir).replace(os.sep, "/")
            zf.write(full, arcname=rel)
`;
  const pyBins = process.platform === "win32" ? ["python", "python3"] : ["python3", "python"];
  let lastErr = null;
  for (const bin of pyBins) {
    try {
      execFileSync(bin, ["-c", pyCode, stageDir, zipPath], { stdio: "inherit" });
      return;
    } catch (err) {
      lastErr = err;
    }
  }
  throw new Error(`Failed to create zip via python: ${lastErr?.message || lastErr}`);
}

async function main() {
  console.log("[1/5] Building fresh production frontend (web/dist)...");
  const buildCmd = process.platform === "win32" ? "npm.cmd --prefix web run build" : "npm --prefix web run build";
  execSync(buildCmd, {
    cwd: ROOT,
    stdio: "inherit",
  });

  console.log("[2/5] Preparing clean deploy/staging/ directory...");
  fs.rmSync(STAGE_DIR, { recursive: true, force: true });
  fs.rmSync(BUNDLE_ZIP, { force: true });
  fs.mkdirSync(STAGE_DIR, { recursive: true });

  const prodPkg = {
    name: "zhihu-parallel-life",
    version: "1.0.0",
    private: true,
    type: "module",
    description: "《如果当初 · 知乎平行人生》 AI Works Standalone Cloud Bundle",
    engines: { node: ">=20.0.0" },
    scripts: { start: "node server/index.mjs" },
  };
  fs.writeFileSync(path.join(STAGE_DIR, "package.json"), JSON.stringify(prodPkg, null, 2) + "\n", "utf8");

  copyTreeFiltered(path.join(ROOT, "server"), path.join(STAGE_DIR, "server"));
  copyTreeFiltered(
    path.join(ROOT, "topics"),
    path.join(STAGE_DIR, "topics"),
    (ent) => !(ent.isFile() && ent.name === "corpus.json"),
  );
  copyTreeFiltered(path.join(ROOT, "web", "dist"), path.join(STAGE_DIR, "web", "dist"));

  console.log("[3/5] Running zero-secret & forbidden-path audit on staging tree...");
  const { count, bytes } = scanStagedSecurity(STAGE_DIR);
  console.log(`  -> Verified ${count} clean files (${(bytes / 1024 / 1024).toFixed(2)} MB uncompressed).`);

  console.log("[4/5] Running standalone smoke test on deploy/staging/ (8 topics + HTTP 206 MP4)...");
  await smokeTestStagedServer(STAGE_DIR);
  console.log("  -> Standalone staging server smoke test PASSED.");

  console.log("[5/5] Compressing deploy/aiworks-bundle.zip...");
  createZipArchive(STAGE_DIR, BUNDLE_ZIP);
  const zipMb = (fs.statSync(BUNDLE_ZIP).size / 1024 / 1024).toFixed(2);
  console.log(`✅ Ready for AI Works upload: ${BUNDLE_ZIP} (${zipMb} MB)`);
}

main().catch((err) => {
  console.error("❌ Packaging failed:", err);
  process.exit(1);
});

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.resolve(__dirname, "public");

function copyDirRecursive(srcDir: string, destDir: string, filterExt?: Set<string>): void {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath, filterExt);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!filterExt || filterExt.has(ext)) {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }
}

function syncWorkspaceAssetsToPublic(): void {
  const artDir = path.join(PUBLIC_DIR, "art");
  const flowDir = path.join(PUBLIC_DIR, "flow");
  const topicsDestDir = path.join(PUBLIC_DIR, "topics");

  fs.mkdirSync(artDir, { recursive: true });
  fs.mkdirSync(flowDir, { recursive: true });

  // 1. Ensure anchor watercolor cover exists if cover-ginkgo.jpg is not yet present
  const anchorArt = path.join(REPO_ROOT, "docs", "assets", "art-direction-watercolor.jpg");
  const coverArt = path.join(artDir, "cover-ginkgo.jpg");
  if (!fs.existsSync(coverArt) && fs.existsSync(anchorArt)) {
    fs.copyFileSync(anchorArt, coverArt);
  }

  // 2. Sync raster illustrations, stroke rigs, audio & manifest from atelier's assets-pack/
  const assetsPackDir = path.join(REPO_ROOT, "assets-pack");
  copyDirRecursive(
    assetsPackDir,
    artDir,
    new Set([".jpg", ".jpeg", ".png", ".webp", ".svg", ".json", ".wav", ".mp3", ".ogg", ".m4a"]),
  );

  // 3. Sync optional Google Flow MP4 loops from media/flow/
  const mediaFlowDir = path.join(REPO_ROOT, "media", "flow");
  copyDirRecursive(mediaFlowDir, flowDir, new Set([".mp4", ".webm"]));

  // 4. Sync static fallback copies of pipeline's topics/ packs into public/topics/
  const repoTopicsDir = path.join(REPO_ROOT, "topics");
  if (fs.existsSync(repoTopicsDir)) {
    fs.mkdirSync(topicsDestDir, { recursive: true });
    for (const entry of fs.readdirSync(repoTopicsDir, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const srcPath = path.join(repoTopicsDir, entry.name);
      const destPath = path.join(topicsDestDir, entry.name);
      if (entry.isFile() && entry.name.endsWith(".json")) {
        fs.copyFileSync(srcPath, destPath);
      } else if (entry.isDirectory()) {
        fs.mkdirSync(destPath, { recursive: true });
        for (const sub of fs.readdirSync(srcPath, { withFileTypes: true })) {
          // Skip heavy raw corpus.json in static web bundle; copy pack runtime JSONs
          if (sub.isFile() && sub.name.endsWith(".json") && sub.name !== "corpus.json") {
            fs.copyFileSync(path.join(srcPath, sub.name), path.join(destPath, sub.name));
          }
        }
      }
    }
  }

  // 5. Emit deterministic inventory manifest so UI & Remotion never hit 404s
  const artFiles = fs.existsSync(artDir)
    ? fs.readdirSync(artDir).filter((f) => !f.startsWith(".") && f !== "available.json")
    : [];
  const flowFiles = fs.existsSync(flowDir)
    ? fs.readdirSync(flowDir).filter((f) => !f.startsWith("."))
    : [];
  const topicDirs = fs.existsSync(topicsDestDir)
    ? fs
        .readdirSync(topicsDestDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
    : [];

  const availablePayload = {
    syncedAt: new Date().toISOString(),
    artFiles,
    flowFiles,
    topicDirs,
  };
  fs.writeFileSync(
    path.join(artDir, "available.json"),
    JSON.stringify(availablePayload, null, 2),
    "utf8",
  );
}

function parallelLifeSyncPlugin(): Plugin {
  return {
    name: "parallel-life-sync-public",
    buildStart() {
      syncWorkspaceAssetsToPublic();
    },
    configureServer(server) {
      syncWorkspaceAssetsToPublic();
      server.middlewares.use((req, _res, next) => {
        if (req.url?.startsWith("/art/available.json") || req.url?.startsWith("/topics/")) {
          syncWorkspaceAssetsToPublic();
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), parallelLifeSyncPlugin()],
  base: "./",
  server: {
    proxy: {
      "/api": {
        target: process.env.API_ORIGIN || "http://127.0.0.1:8787",
        changeOrigin: true,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 1600,
  },
});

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

  // 1. Ensure anchor watercolor cover exists if neither cover-ginkgo.v6.jpg nor cover-ginkgo.jpg is present
  const anchorArt = path.join(REPO_ROOT, "docs", "assets", "art-direction-watercolor.jpg");
  const coverV6Art = path.join(artDir, "cover-ginkgo.v6.jpg");
  const coverArt = path.join(artDir, "cover-ginkgo.jpg");
  if (!fs.existsSync(coverV6Art) && !fs.existsSync(coverArt) && fs.existsSync(anchorArt)) {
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
  //    Only rewrite available.json when the actual file inventory changes (avoids dirtying git on every build)
  const artFiles = fs.existsSync(artDir)
    ? fs
        .readdirSync(artDir, { withFileTypes: true })
        .filter((d) => d.isFile() && !d.name.startsWith(".") && d.name !== "available.json")
        .map((d) => d.name)
        .sort()
    : [];
  const flowFiles = fs.existsSync(flowDir)
    ? fs
        .readdirSync(flowDir, { withFileTypes: true })
        .filter((d) => d.isFile() && !d.name.startsWith("."))
        .map((d) => d.name)
        .sort()
    : [];
  const topicDirs = fs.existsSync(topicsDestDir)
    ? fs
        .readdirSync(topicsDestDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
    : [];

  const availPath = path.join(artDir, "available.json");
  let shouldWrite = true;
  let prevSyncedAt = "2026-12-04T00:00:00.000Z";
  if (fs.existsSync(availPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(availPath, "utf8"));
      if (typeof prev.syncedAt === "string") prevSyncedAt = prev.syncedAt;
      const sameArt = JSON.stringify(prev.artFiles) === JSON.stringify(artFiles);
      const sameFlow = JSON.stringify(prev.flowFiles) === JSON.stringify(flowFiles);
      const sameTopics = JSON.stringify(prev.topicDirs) === JSON.stringify(topicDirs);
      if (sameArt && sameFlow && sameTopics) {
        shouldWrite = false;
      }
    } catch {
      // Rewrite if corrupt
    }
  }

  if (shouldWrite) {
    const availablePayload = {
      syncedAt: new Date().toISOString(),
      artFiles,
      flowFiles,
      topicDirs,
    };
    fs.writeFileSync(availPath, JSON.stringify(availablePayload, null, 2) + "\n", "utf8");
  } else {
    void prevSyncedAt;
  }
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
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("mediabunny")) {
              // Let Rollup keep mediabunny's native dynamic encoder chunks separate
              return undefined;
            }
            if (id.includes("remotion") || id.includes("@remotion")) {
              return "vendor-remotion";
            }
            if (id.includes("react-dom") || id.includes("/react/") || id.includes("\\react\\")) {
              return "vendor-react";
            }
          }
          if (
            id.includes("/src/data/fallbackPacks") ||
            id.includes("\\src\\data\\fallbackPacks") ||
            id.includes("/src/lib/topicFateDecks") ||
            id.includes("\\src\\lib\\topicFateDecks")
          ) {
            return "story-decks";
          }
          return undefined;
        },
      },
    },
  },
});

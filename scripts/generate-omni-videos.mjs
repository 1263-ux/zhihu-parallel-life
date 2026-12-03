#!/usr/bin/env node
/**
 * scripts/generate-omni-videos.mjs
 * Uses the installed Gemini API plugin (`gemini-omni-flash-api` / `gemini-omni-1.2-flash`)
 * to turn our 7 hand-painted watercolor keyframes (`assets-pack/<tag>.v6.jpg`) into
 * genuine animated 2D watercolor `.mp4` clips in `media/flow/<tag>.mp4` & `web/public/flow/<tag>.mp4`.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const ENV_PATH = path.join(ROOT, ".env");
const SERVER_ENV_PATH = path.join(ROOT, "server", ".env");

function loadDotEnvIfPresent(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && !process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadDotEnvIfPresent(ENV_PATH);
loadDotEnvIfPresent(SERVER_ENV_PATH);

if (!process.env.GEMINI_API_KEY) {
  console.error(
    "[generate-omni-videos] Missing GEMINI_API_KEY. Please add GEMINI_API_KEY=your_key to .env in the project root.",
  );
  process.exit(3);
}

const SKILL_SCRIPT = path.join(
  process.env.USERPROFILE || process.env.HOME || "",
  ".gemini",
  "config",
  "plugins",
  "gemini-api",
  "skills",
  "gemini-omni-flash-api",
  "scripts",
  "video",
  "generate_video.py",
);

if (!fs.existsSync(SKILL_SCRIPT)) {
  console.error(`[generate-omni-videos] Skill script not found at ${SKILL_SCRIPT}`);
  process.exit(2);
}

const FRAMES_DIR = path.join(ROOT, "media", ".frames");
const RAW_OUT_DIR = path.join(ROOT, "media", ".raw_omni");
const FLOW_DIR = path.join(ROOT, "media", "flow");
const PUBLIC_FLOW_DIR = path.join(ROOT, "web", "public", "flow");

for (const d of [FRAMES_DIR, RAW_OUT_DIR, FLOW_DIR, PUBLIC_FLOW_DIR]) {
  fs.mkdirSync(d, { recursive: true });
}

const SCENES = [
  {
    id: "cover-ginkgo",
    src: "cover-ginkgo.v6.jpg",
    prompt:
      "Use this image as the starting frame. In a single continuous unbroken shot with no scene cuts, 2D hand-painted sepia ink and warm watercolor storybook animation on cream paper: golden ginkgo leaves drift gently downward in a soft autumn breeze as warm streetlamp light shimmers, pages of the open sketchbook on the wooden bench flutter gently, and the fluffy white arctic fox in the blue scarf blinks warmly, tilts its head slightly, and sways its tail. Keep the exact watercolor illustration aesthetic and cream paper vignette borders. No dialogue, no text.",
  },
  {
    id: "night-desk",
    src: "night-desk.v6.jpg",
    prompt:
      "Use this image as the starting frame. In a single continuous unbroken shot with no scene cuts, 2D hand-painted sepia ink and warm watercolor storybook animation on cream paper: at 1:30 AM, the young woman in the terracotta sweater pauses typing, gently lifts the warm ceramic mug for a thoughtful sip as wisps of steam curl upward, and turns her gaze toward the rain-streaked window while raindrops glide down the glass and soft city lights shimmer outside. Keep the exact watercolor illustration aesthetic and cream paper vignette borders. No dialogue, no text.",
  },
  {
    id: "pack-box",
    src: "pack-box.v6.jpg",
    prompt:
      "Use this image as the starting frame. In a single continuous unbroken shot with no scene cuts, 2D hand-painted sepia ink and warm watercolor storybook animation on cream paper: holding the cardboard moving box with books, a small green plant, and a dangling badge, the young woman in the trench coat takes two calm steps forward along the sunlit autumn avenue while golden ginkgo leaves drift past in the breeze and her hair and coat hem sway softly, smiling with quiet relief. Keep the exact watercolor illustration aesthetic and cream paper vignette borders. No dialogue, no text.",
  },
  {
    id: "lab-lamp",
    src: "lab-lamp.v6.jpg",
    prompt:
      "Use this image as the starting frame. In a single continuous unbroken shot with no scene cuts, 2D hand-painted sepia ink and warm watercolor storybook animation on cream paper: under the warm golden glow of the brass banker's lamp, the young woman writes notes smoothly with her fountain pen, gently turns a page of her open notebook, and glances peacefully toward the starry night trees swaying softly outside the arched window. Keep the exact watercolor illustration aesthetic and cream paper vignette borders. No dialogue, no text.",
  },
  {
    id: "rain-convenience",
    src: "rain-convenience.v6.jpg",
    prompt:
      "Use this image as the starting frame. In a single continuous unbroken shot with no scene cuts, 2D hand-painted sepia ink and warm watercolor storybook animation on cream paper: inside the cozy warm convenience store, the young woman blows gently on the warm oden in her chopsticks as soft steam rises from the bowl, while outside the window steady rain falls and warm car headlights glide smoothly along the wet reflective street. Keep the exact watercolor illustration aesthetic and cream paper vignette borders. No dialogue, no text.",
  },
  {
    id: "train-sunset",
    src: "train-sunset.v6.jpg",
    prompt:
      "Use this image as the starting frame. In a single continuous unbroken shot with no scene cuts, 2D hand-painted sepia ink and warm watercolor storybook animation on cream paper: inside the high-speed train, the young woman wearing headphones gazes calmly out the window with subtle natural breathing and gentle hair movement, while apricot-rose sunset clouds and distant misty mountains glide smoothly past outside the train window. Keep the exact watercolor illustration aesthetic and cream paper vignette borders. No dialogue, no text.",
  },
  {
    id: "morning-window",
    src: "morning-window.v6.jpg",
    prompt:
      "Use this image as the starting frame. In a single continuous unbroken shot with no scene cuts, 2D hand-painted sepia ink and warm watercolor storybook animation on cream paper: the young woman pushes the wooden casement windows wide open with both hands as warm golden morning sunlight and several golden ginkgo leaves drift gently into the room, her sweater sleeves moving softly in the fresh breeze while steam curls from the teacup on the desk. Keep the exact watercolor illustration aesthetic and cream paper vignette borders. No dialogue, no text.",
  },
];

// 1. Pad 4:3 watercolor keyframes onto 1280x720 #FAF6EE cream paper so 16:9 video crops zero content
const jobs = [];
for (const scene of SCENES) {
  const finalFlowPath = path.join(FLOW_DIR, `${scene.id}.mp4`);
  if (fs.existsSync(finalFlowPath) && fs.statSync(finalFlowPath).size > 50_000) {
    console.log(`⏭️  Skipping ${scene.id} (already exists at media/flow/${scene.id}.mp4)`);
    fs.copyFileSync(finalFlowPath, path.join(PUBLIC_FLOW_DIR, `${scene.id}.mp4`));
    continue;
  }

  const srcImg = path.join(ROOT, "assets-pack", scene.src);
  const paddedImg = path.join(FRAMES_DIR, `${scene.id}-16x9.jpg`);
  const padRes = spawnSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      srcImg,
      "-vf",
      "scale=960:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=#FAF6EE",
      "-q:v",
      "2",
      paddedImg,
    ],
    { stdio: "inherit" },
  );
  if (padRes.status !== 0) {
    throw new Error(`ffmpeg pad failed for ${scene.id}`);
  }

  jobs.push({
    id: scene.id,
    prompt: scene.prompt,
    first_frame: paddedImg,
    duration: 6,
    resolution: "720p",
    aspect_ratio: "16:9",
    output: path.join(RAW_OUT_DIR, `${scene.id}.raw.mp4`),
    flow_out: finalFlowPath,
    pub_out: path.join(PUBLIC_FLOW_DIR, `${scene.id}.mp4`),
  });
}

if (jobs.length > 0) {
  const jobsFile = path.join(FRAMES_DIR, "omni-jobs-v1beta.json");
  fs.writeFileSync(jobsFile, JSON.stringify(jobs, null, 2), "utf8");

  console.log(`🎬 Generating ${jobs.length} animated watercolor scenes via gemini-omni-1.2-flash (v1beta)...`);
  const pyRunner = path.join(ROOT, "scripts", "run_omni_v1beta.py");
  const genRes = spawnSync("python", [pyRunner, jobsFile], {
    stdio: "inherit",
    env: process.env,
  });
  if (genRes.status !== 0) {
    console.error("⚠️ Some batch video jobs reported errors; checking completed outputs...");
  }
}

// 3. Update web/public/art/available.json so frontend & Remotion immediately detect flowFiles!
const availPath = path.join(ROOT, "web", "public", "art", "available.json");
if (fs.existsSync(availPath)) {
  const avail = JSON.parse(fs.readFileSync(availPath, "utf8"));
  avail.flowFiles = fs
    .readdirSync(PUBLIC_FLOW_DIR)
    .filter((f) => f.endsWith(".mp4") || f.endsWith(".webm"));
  avail.syncedAt = new Date().toISOString();
  fs.writeFileSync(availPath, JSON.stringify(avail, null, 2), "utf8");
  console.log(`📦 Updated available.json flowFiles: [${avail.flowFiles.join(", ")}]`);
}

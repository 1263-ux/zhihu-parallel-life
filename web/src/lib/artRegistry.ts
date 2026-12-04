import type { RoastMood, SceneStrokePack, StrokeItemSchema } from "../types/domain";

export type AmbientKind =
  | "ginkgo"
  | "rain"
  | "rain-warm"
  | "lamp"
  | "sunset"
  | "mist"
  | "morning";

export interface ScenePalette {
  sceneTag: string;
  canonicalV5Tag: string;
  label: string;
  primaryWash: string;
  secondaryWash: string;
  accentColor: string;
  inkTint: string;
  ambientKind: AmbientKind;
}

const LEGACY_TO_V5_SCENE: Record<string, string> = {
  "cover-ginkgo": "cover-ginkgo",
  "night-desk": "night-desk",
  "pack-box": "pack-box",
  "lab-lamp": "lab-lamp",
  "rain-convenience": "rain-convenience",
  "train-sunset": "train-sunset",
  "morning-window": "morning-window",
  // 18 choice-specific v6 scenes (exact 1:1 per option)
  "phd-a1-stay": "phd-a1-stay",
  "phd-a2-stay": "phd-a2-stay",
  "phd-a2-go": "phd-a2-go",
  "phd-a3-stay": "phd-a3-stay",
  "phd-a3-go": "phd-a3-go",
  "t1h-a0-stay": "t1h-a0-stay",
  "t1h-a1-stay": "t1h-a1-stay",
  "t1h-a1-go": "t1h-a1-go",
  "t1h-a2-go": "t1h-a2-go",
  "t1h-a3-go": "t1h-a3-go",
  "cvp-a0-stay": "cvp-a0-stay",
  "cvp-a0-go": "cvp-a0-go",
  "cvp-a1-stay": "cvp-a1-stay",
  "cvp-a1-go": "cvp-a1-go",
  "cvp-a2-stay": "cvp-a2-stay",
  "cvp-a2-go": "cvp-a2-go",
  "cvp-a3-stay": "cvp-a3-stay",
  "cvp-a3-go": "cvp-a3-go",
  // v4 compatibility mappings -> v5 human protagonist watercolor scenes
  "office-rain": "night-desk",
  "campus-dusk": "lab-lamp",
  "library-lamp": "lab-lamp",
  "crossroad-mist": "rain-convenience",
  "hometown-evening": "rain-convenience",
  "ending-morning": "morning-window",
};

const V5_TO_LEGACY_FALLBACK_JPG: Record<string, string> = {
  "cover-ginkgo": "cover-ginkgo.jpg",
  "night-desk": "office-rain.jpg",
  "pack-box": "crossroad-mist.jpg",
  "lab-lamp": "library-lamp.jpg",
  "rain-convenience": "hometown-evening.jpg",
  "train-sunset": "train-sunset.jpg",
  "morning-window": "ending-morning.jpg",
};

export const SCENE_PALETTES: Record<string, ScenePalette> = {
  "cover-ginkgo": {
    sceneTag: "cover-ginkgo",
    canonicalV5Tag: "cover-ginkgo",
    label: "银杏路灯 · 岔路与守候",
    primaryWash: "rgba(217, 164, 65, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.94)",
    accentColor: "#D9A441",
    inkTint: "#3B3128",
    ambientKind: "ginkgo",
  },
  "night-desk": {
    sceneTag: "night-desk",
    canonicalV5Tag: "night-desk",
    label: "凌晨一点半 · 双屏微光",
    primaryWash: "rgba(110, 140, 160, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#6E8CA0",
    inkTint: "#3B3128",
    ambientKind: "rain",
  },
  "pack-box": {
    sceneTag: "pack-box",
    canonicalV5Tag: "pack-box",
    label: "旋转门外 · 纸箱与秋风",
    primaryWash: "rgba(200, 122, 99, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#C87A63",
    inkTint: "#3B3128",
    ambientKind: "ginkgo",
  },
  "lab-lamp": {
    sceneTag: "lab-lamp",
    canonicalV5Tag: "lab-lamp",
    label: "深夜台灯 · 纸页与批注",
    primaryWash: "rgba(217, 164, 65, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#D9A441",
    inkTint: "#3B3128",
    ambientKind: "lamp",
  },
  "rain-convenience": {
    sceneTag: "rain-convenience",
    canonicalV5Tag: "rain-convenience",
    label: "雨夜便利店 · 一碗热气",
    primaryWash: "rgba(110, 140, 160, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#7E9680",
    inkTint: "#3B3128",
    ambientKind: "rain-warm",
  },
  "train-sunset": {
    sceneTag: "train-sunset",
    canonicalV5Tag: "train-sunset",
    label: "暮色高铁 · 耳机与远山",
    primaryWash: "rgba(200, 122, 99, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#C87A63",
    inkTint: "#3B3128",
    ambientKind: "sunset",
  },
  "morning-window": {
    sceneTag: "morning-window",
    canonicalV5Tag: "morning-window",
    label: "推窗见晴 · 银杏与晨风",
    primaryWash: "rgba(217, 164, 65, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.94)",
    accentColor: "#D9A441",
    inkTint: "#3B3128",
    ambientKind: "morning",
  },
  // 18 choice-specific v6 scenes
  "phd-a1-stay": {
    sceneTag: "phd-a1-stay",
    canonicalV5Tag: "phd-a1-stay",
    label: "白板攻坚 · 大模型核心冲刺",
    primaryWash: "rgba(110, 140, 160, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#6E8CA0",
    inkTint: "#3B3128",
    ambientKind: "lamp",
  },
  "phd-a2-stay": {
    sceneTag: "phd-a2-stay",
    canonicalV5Tag: "phd-a2-stay",
    label: "院所林荫 · 稳态转轨之路",
    primaryWash: "rgba(126, 150, 128, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#7E9680",
    inkTint: "#3B3128",
    ambientKind: "ginkgo",
  },
  "phd-a2-go": {
    sceneTag: "phd-a2-go",
    canonicalV5Tag: "phd-a2-go",
    label: "破晓实验台 · 静待花开",
    primaryWash: "rgba(217, 164, 65, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#D9A441",
    inkTint: "#3B3128",
    ambientKind: "lamp",
  },
  "phd-a3-stay": {
    sceneTag: "phd-a3-stay",
    canonicalV5Tag: "phd-a3-stay",
    label: "温暖餐桌 · 眼前的烟火日常",
    primaryWash: "rgba(200, 122, 99, 0.20)",
    secondaryWash: "rgba(250, 246, 238, 0.93)",
    accentColor: "#C87A63",
    inkTint: "#3B3128",
    ambientKind: "lamp",
  },
  "phd-a3-go": {
    sceneTag: "phd-a3-go",
    canonicalV5Tag: "phd-a3-go",
    label: "银杏拨穗 · 自主节奏的清晨",
    primaryWash: "rgba(217, 164, 65, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.94)",
    accentColor: "#D9A441",
    inkTint: "#3B3128",
    ambientKind: "ginkgo",
  },
  "t1h-a0-stay": {
    sceneTag: "t1h-a0-stay",
    canonicalV5Tag: "t1h-a0-stay",
    label: "雨夜续租 · 留在牌桌上的灯火",
    primaryWash: "rgba(110, 140, 160, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#6E8CA0",
    inkTint: "#3B3128",
    ambientKind: "rain",
  },
  "t1h-a1-stay": {
    sceneTag: "t1h-a1-stay",
    canonicalV5Tag: "t1h-a1-stay",
    label: "高层幕墙 · 死磕头部项目",
    primaryWash: "rgba(110, 140, 160, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#6E8CA0",
    inkTint: "#3B3128",
    ambientKind: "lamp",
  },
  "t1h-a1-go": {
    sceneTag: "t1h-a1-go",
    canonicalV5Tag: "t1h-a1-go",
    label: "阳光阳台 · 慢节奏与副业支点",
    primaryWash: "rgba(217, 164, 65, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.94)",
    accentColor: "#D9A441",
    inkTint: "#3B3128",
    ambientKind: "morning",
  },
  "t1h-a2-go": {
    sceneTag: "t1h-a2-go",
    canonicalV5Tag: "t1h-a2-go",
    label: "老街灯笼 · 扎根在地烟火气",
    primaryWash: "rgba(200, 122, 99, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.93)",
    accentColor: "#C87A63",
    inkTint: "#3B3128",
    ambientKind: "sunset",
  },
  "t1h-a3-go": {
    sceneTag: "t1h-a3-go",
    canonicalV5Tag: "t1h-a3-go",
    label: "江边晚风 · 万家灯火那一盏",
    primaryWash: "rgba(200, 122, 99, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.93)",
    accentColor: "#C87A63",
    inkTint: "#3B3128",
    ambientKind: "sunset",
  },
  "cvp-a0-stay": {
    sceneTag: "cvp-a0-stay",
    canonicalV5Tag: "cvp-a0-stay",
    label: "阳光中庭 · 签下市场化 Offer",
    primaryWash: "rgba(110, 140, 160, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.94)",
    accentColor: "#6E8CA0",
    inkTint: "#3B3128",
    ambientKind: "morning",
  },
  "cvp-a0-go": {
    sceneTag: "cvp-a0-go",
    canonicalV5Tag: "cvp-a0-go",
    label: "自习暖灯 · 锁定应届考公窗口",
    primaryWash: "rgba(217, 164, 65, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#D9A441",
    inkTint: "#3B3128",
    ambientKind: "lamp",
  },
  "cvp-a1-stay": {
    sceneTag: "cvp-a1-stay",
    canonicalV5Tag: "cvp-a1-stay",
    label: "双屏发版 · 冲刺核心增长曲线",
    primaryWash: "rgba(110, 140, 160, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#6E8CA0",
    inkTint: "#3B3128",
    ambientKind: "lamp",
  },
  "cvp-a1-go": {
    sceneTag: "cvp-a1-go",
    canonicalV5Tag: "cvp-a1-go",
    label: "静谧公文 · 稳态长跑锤炼定力",
    primaryWash: "rgba(126, 150, 128, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.93)",
    accentColor: "#7E9680",
    inkTint: "#3B3128",
    ambientKind: "morning",
  },
  "cvp-a2-stay": {
    sceneTag: "cvp-a2-stay",
    canonicalV5Tag: "cvp-a2-stay",
    label: "高层评审 · 跃升管理与专家岗",
    primaryWash: "rgba(110, 140, 160, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.93)",
    accentColor: "#6E8CA0",
    inkTint: "#3B3128",
    ambientKind: "morning",
  },
  "cvp-a2-go": {
    sceneTag: "cvp-a2-go",
    canonicalV5Tag: "cvp-a2-go",
    label: "五点半单车 · 夕阳梧桐林荫道",
    primaryWash: "rgba(217, 164, 65, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.94)",
    accentColor: "#D9A441",
    inkTint: "#3B3128",
    ambientKind: "ginkgo",
  },
  "cvp-a3-stay": {
    sceneTag: "cvp-a3-stay",
    canonicalV5Tag: "cvp-a3-stay",
    label: "玻璃穹顶 · 驰骋开放广阔天地",
    primaryWash: "rgba(110, 140, 160, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.94)",
    accentColor: "#6E8CA0",
    inkTint: "#3B3128",
    ambientKind: "morning",
  },
  "cvp-a3-go": {
    sceneTag: "cvp-a3-go",
    canonicalV5Tag: "cvp-a3-go",
    label: "露台清茶 · 把余力留给热爱与家人",
    primaryWash: "rgba(217, 164, 65, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.94)",
    accentColor: "#D9A441",
    inkTint: "#3B3128",
    ambientKind: "morning",
  },
};

export function toCanonicalSceneTag(sceneTag?: string): string {
  if (!sceneTag) return "night-desk";
  return LEGACY_TO_V5_SCENE[sceneTag] ?? "night-desk";
}

const EMPTY_STROKES: StrokeItemSchema[] = [];

const BUILTIN_STROKE_PACKS: Record<string, SceneStrokePack> = Object.fromEntries(
  Object.keys(SCENE_PALETTES).map((tag) => [
    tag,
    {
      sceneTag: tag,
      viewBox: "0 0 640 480",
      washFile: `art/${tag}.wash.jpg`,
      strokes: EMPTY_STROKES,
    },
  ]),
);

export interface ArtInventory {
  artFiles: Set<string>;
  flowFiles: Set<string>;
  manifestMap: Record<string, string>;
  strokePacks: Record<string, SceneStrokePack>;
}

const cachedInventory: ArtInventory = {
  artFiles: new Set([
    "cover-ginkgo.v6.jpg",
    "night-desk.v6.jpg",
    "pack-box.v6.jpg",
    "lab-lamp.v6.jpg",
    "rain-convenience.v6.jpg",
    "train-sunset.v6.jpg",
    "morning-window.v6.jpg",
    "phd-a1-stay.v6.jpg",
    "phd-a2-stay.v6.jpg",
    "phd-a2-go.v6.jpg",
    "phd-a3-stay.v6.jpg",
    "phd-a3-go.v6.jpg",
    "t1h-a0-stay.v6.jpg",
    "t1h-a1-stay.v6.jpg",
    "t1h-a1-go.v6.jpg",
    "t1h-a2-go.v6.jpg",
    "t1h-a3-go.v6.jpg",
    "cvp-a0-stay.v6.jpg",
    "cvp-a0-go.v6.jpg",
    "cvp-a1-stay.v6.jpg",
    "cvp-a1-go.v6.jpg",
    "cvp-a2-stay.v6.jpg",
    "cvp-a2-go.v6.jpg",
    "cvp-a3-stay.v6.jpg",
    "cvp-a3-go.v6.jpg",
    "kanshan-eye-roll.v6.jpg",
    "kanshan-sip-tea.v6.jpg",
    "kanshan-sigh.v6.jpg",
    "kanshan-soften.v6.jpg",
    "cover-ginkgo.wash.jpg",
    "cover-ginkgo.jpg",
    "night-desk.wash.jpg",
    "pack-box.wash.jpg",
    "lab-lamp.wash.jpg",
    "rain-convenience.wash.jpg",
    "train-sunset.wash.jpg",
    "morning-window.wash.jpg",
    "kanshan-eye-roll.jpg",
    "kanshan-sip-tea.jpg",
    "kanshan-sigh.jpg",
    "kanshan-soften.jpg",
    "kanshan-eye-roll.svg",
    "kanshan-sip-tea.svg",
    "kanshan-sigh.svg",
    "kanshan-soften.svg",
    "bgm-warm-sketchbook.wav",
    "office-rain.jpg",
    "campus-dusk.jpg",
    "train-sunset.jpg",
    "crossroad-mist.jpg",
    "ending-morning.jpg",
    "library-lamp.jpg",
    "hometown-evening.jpg",
    "paper-texture.png",
    "liukanshan-placeholder.svg",
    "companion-fox-generic.svg",
  ]),
  flowFiles: new Set(),
  manifestMap: {},
  strokePacks: { ...BUILTIN_STROKE_PACKS },
};

let loadPromise: Promise<ArtInventory> | null = null;
const listeners = new Set<() => void>();

export function subscribeArtInventory(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notifyListeners(): void {
  for (const fn of listeners) fn();
}

export async function ensureArtInventory(): Promise<ArtInventory> {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    try {
      const res = await fetch("./art/available.json", { cache: "no-cache" });
      if (res.ok) {
        const data = (await res.json()) as {
          artFiles?: string[];
          flowFiles?: string[];
        };
        if (Array.isArray(data.artFiles) && data.artFiles.length > 0) {
          cachedInventory.artFiles = new Set(data.artFiles);
        }
        if (Array.isArray(data.flowFiles)) {
          cachedInventory.flowFiles = new Set(data.flowFiles);
        }
      }
    } catch {
      // Keep default inventory
    }
    notifyListeners();
    return cachedInventory;
  })();
  return loadPromise;
}

export function getScenePalette(sceneTag?: string): ScenePalette {
  const canonical = toCanonicalSceneTag(sceneTag);
  return SCENE_PALETTES[canonical] ?? SCENE_PALETTES["night-desk"];
}

export function getSceneStrokePackSync(sceneTag?: string): SceneStrokePack {
  const canonical = toCanonicalSceneTag(sceneTag);
  return cachedInventory.strokePacks[canonical] ?? BUILTIN_STROKE_PACKS["night-desk"];
}

export function resolveSceneWashFile(sceneTag?: string): string {
  const canonical = toCanonicalSceneTag(sceneTag);
  for (const ext of [".v6.jpg", ".wash.jpg", ".wash.png", ".jpg", ".png"]) {
    const candidate = `${canonical}${ext}`;
    if (cachedInventory.artFiles.has(candidate)) {
      return `art/${candidate}`;
    }
  }
  const legacy = V5_TO_LEGACY_FALLBACK_JPG[canonical] || "cover-ginkgo.jpg";
  if (cachedInventory.artFiles.has(legacy)) {
    return `art/${legacy}`;
  }
  return "art/cover-ginkgo.jpg";
}

export function resolveSceneRasterFile(sceneTag?: string): string {
  return resolveSceneWashFile(sceneTag);
}

export function resolvePaperTextureFile(): string | null {
  for (const name of ["paper-texture.png", "paper-texture.jpg", "paper-texture.webp"]) {
    if (cachedInventory.artFiles.has(name)) {
      return `art/${name}`;
    }
  }
  return null;
}

export function resolveCharacterAvatarFile(preferredFile: string): string | null {
  const clean = preferredFile.replace(/^\/?art\//, "");
  if (cachedInventory.artFiles.has(clean)) {
    return `art/${clean}`;
  }
  return null;
}

export function resolveKanshanMoodSticker(
  mood: RoastMood | undefined,
  useAltCharacter = false,
): string | null {
  if (useAltCharacter) {
    return cachedInventory.artFiles.has("companion-fox-generic.svg")
      ? "art/companion-fox-generic.svg"
      : null;
  }
  const m = mood || "sip-tea";
  // Prefer cache-busted v6 hand-painted watercolor stickers first
  for (const ext of [".v6.jpg", ".jpg", ".png", ".webp", ".svg"]) {
    const stickerName = `kanshan-${m}${ext}`;
    if (cachedInventory.artFiles.has(stickerName)) {
      return `art/${stickerName}`;
    }
  }
  if (cachedInventory.artFiles.has("liukanshan-placeholder.svg")) {
    return "art/liukanshan-placeholder.svg";
  }
  return null;
}

export function resolveBgmFile(): string | null {
  for (const name of ["bgm-warm-sketchbook.wav", "bgm-warm-sketchbook.mp3"]) {
    if (cachedInventory.artFiles.has(name)) {
      return `art/${name}`;
    }
  }
  return null;
}

export function resolveFlowClipPath(sceneTag?: string): string | null {
  if (!sceneTag) return null;
  const canonical = toCanonicalSceneTag(sceneTag);
  for (const tag of [canonical, sceneTag]) {
    for (const candidate of [`${tag}.mp4`, `flow-${tag}.mp4`, `${tag}.webm`]) {
      if (cachedInventory.flowFiles.has(candidate)) {
        return `flow/${candidate}`;
      }
    }
  }
  return null;
}

export function resolveFlowClipUrl(sceneTag?: string): string | null {
  const rel = resolveFlowClipPath(sceneTag);
  return rel ? `./${rel}` : null;
}

export type ProtagonistGender = "he" | "she";

export function resolveHeroSplitImage(gender: ProtagonistGender = "she"): string {
  return gender === "he" ? "art/v7/shinkai-hero-he.jpg" : "art/v7/shinkai-hero-she.jpg";
}

export function resolveDeskTheaterImage(variant: "chat" | "ledger"): string {
  return variant === "chat"
    ? "art/v7/desk-midnight-chat.jpg"
    : "art/v7/desk-ledger-archive.jpg";
}

export function resolveV6SceneImage(
  sceneTag?: string,
  gender: ProtagonistGender = "she",
): string {
  const raw = (sceneTag || "").toLowerCase();
  if (raw === "hero-split" || raw === "cover-ginkgo") {
    return resolveHeroSplitImage(gender);
  }
  if (raw === "desk-chat") {
    return "art/v7/desk-midnight-chat.jpg";
  }
  if (raw === "desk-ledger") {
    return "art/v7/desk-ledger-archive.jpg";
  }
  if (raw === "hometown-evening") {
    return "art/v6/hometown-evening.jpg";
  }
  const canonical = toCanonicalSceneTag(sceneTag);
  switch (canonical) {
    case "night-desk":
      return gender === "he"
        ? "art/v7/shinkai-stay-rain-he.jpg"
        : "art/v7/shinkai-stay-rain-she.jpg";
    case "lab-lamp":
      return gender === "he"
        ? "art/v7/shinkai-go-sunset-he.jpg"
        : "art/v7/shinkai-go-sunset-she.jpg";
    case "pack-box":
      return "art/v6/pack-box.jpg";
    case "rain-convenience":
      return "art/v6/rain-convenience.jpg";
    case "train-sunset":
      return "art/v7/shinkai-train-dusk.jpg";
    case "morning-window":
      return "art/v6/ending-morning-desk.jpg";
    default:
      return resolveSceneWashFile(sceneTag);
  }
}

export function getKanshanWatercolorSpritePosition(mood?: RoastMood): string {
  switch (mood) {
    case "eye-roll":
      return "100% 0%";
    case "sigh":
      return "0% 100%";
    case "soften":
      return "100% 100%";
    case "sip-tea":
    default:
      return "0% 0%";
  }
}

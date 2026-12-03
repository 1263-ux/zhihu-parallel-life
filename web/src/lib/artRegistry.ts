import type { RoastMood, SceneStrokePack, StrokeItemSchema } from "../types/domain";

export interface ScenePalette {
  sceneTag: string;
  canonicalV5Tag: string;
  label: string;
  primaryWash: string;
  secondaryWash: string;
  accentColor: string;
  inkTint: string;
  ambientKind?: "ginkgo" | "rain" | "lamp" | "sunset" | "mist" | "morning";
}

const LEGACY_TO_V5_SCENE: Record<string, string> = {
  "night-desk": "night-desk",
  "pack-box": "pack-box",
  "lab-lamp": "lab-lamp",
  "rain-convenience": "rain-convenience",
  "train-sunset": "train-sunset",
  "morning-window": "morning-window",
  // v4 compatibility mappings -> v5 human protagonist scenes
  "cover-ginkgo": "night-desk",
  "office-rain": "night-desk",
  "campus-dusk": "lab-lamp",
  "library-lamp": "lab-lamp",
  "crossroad-mist": "rain-convenience",
  "hometown-evening": "rain-convenience",
  "ending-morning": "morning-window",
};

const V5_TO_LEGACY_FALLBACK_JPG: Record<string, string> = {
  "night-desk": "office-rain.jpg",
  "pack-box": "crossroad-mist.jpg",
  "lab-lamp": "library-lamp.jpg",
  "rain-convenience": "hometown-evening.jpg",
  "train-sunset": "train-sunset.jpg",
  "morning-window": "ending-morning.jpg",
};

export const SCENE_PALETTES: Record<string, ScenePalette> = {
  "night-desk": {
    sceneTag: "night-desk",
    canonicalV5Tag: "night-desk",
    label: "凌晨一点半 · 双屏微光",
    primaryWash: "rgba(110, 140, 160, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#6E8CA0",
    inkTint: "#3B3128",
  },
  "pack-box": {
    sceneTag: "pack-box",
    canonicalV5Tag: "pack-box",
    label: "旋转门外 · 抱紧纸箱与工牌",
    primaryWash: "rgba(200, 122, 99, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#C87A63",
    inkTint: "#3B3128",
  },
  "lab-lamp": {
    sceneTag: "lab-lamp",
    canonicalV5Tag: "lab-lamp",
    label: "深夜台灯 · 纸页与批注",
    primaryWash: "rgba(217, 164, 65, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#D9A441",
    inkTint: "#3B3128",
  },
  "rain-convenience": {
    sceneTag: "rain-convenience",
    canonicalV5Tag: "rain-convenience",
    label: "雨夜便利店 · 一碗热气",
    primaryWash: "rgba(110, 140, 160, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#7E9680",
    inkTint: "#3B3128",
  },
  "train-sunset": {
    sceneTag: "train-sunset",
    canonicalV5Tag: "train-sunset",
    label: "暮色高铁 · 耳机与远山",
    primaryWash: "rgba(200, 122, 99, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.92)",
    accentColor: "#C87A63",
    inkTint: "#3B3128",
  },
  "morning-window": {
    sceneTag: "morning-window",
    canonicalV5Tag: "morning-window",
    label: "推窗见晴 · 银杏与晨风",
    primaryWash: "rgba(217, 164, 65, 0.22)",
    secondaryWash: "rgba(250, 246, 238, 0.94)",
    accentColor: "#D9A441",
    inkTint: "#3B3128",
  },
};

export function toCanonicalSceneTag(sceneTag?: string): string {
  if (!sceneTag) return "night-desk";
  return LEGACY_TO_V5_SCENE[sceneTag] ?? "night-desk";
}

function jitterPath(d: string, dx: number, dy: number): string {
  let toggle = 0;
  return d.replace(/-?\d+(\.\d+)?/g, (numStr) => {
    const val = parseFloat(numStr);
    const delta = toggle % 2 === 0 ? dx : dy;
    toggle += 1;
    return (val + delta).toFixed(1);
  });
}

function makeStroke(
  id: string,
  pass: 1 | 2 | 3,
  d: string,
  tipPoints: Array<[number, number]>,
  width = 2.6,
  poseOnly: null | 0 | 1 = null,
): StrokeItemSchema {
  return {
    id,
    pass,
    width,
    opacity: 0.92,
    color: "#3B3128",
    poseOnly,
    dSeeds: [d, jitterPath(d, 0.8, -0.7), jitterPath(d, -0.7, 0.8)],
    tipPoints,
  };
}

/**
 * Built-in synchronous human-protagonist stroke rigs so Frame 0 in DOM & Remotion
 * renders immediately even before external `<tag>.strokes.json` finishes fetching.
 * Upgraded automatically in-place once `@atelier`'s `<tag>.strokes.json` loads.
 */
const BUILTIN_STROKE_PACKS: Record<string, SceneStrokePack> = {
  "night-desk": {
    sceneTag: "night-desk",
    viewBox: "0 0 640 480",
    washFile: "art/night-desk.wash.jpg",
    strokes: [
      makeStroke("head", 1, "M272,176 C262,128 320,120 328,174", [[272, 176], [268, 142], [298, 126], [324, 148], [328, 174]], 2.8),
      makeStroke("hair", 1, "M266,152 C280,116 312,114 334,146", [[266, 152], [286, 122], [314, 120], [334, 146]], 3.0),
      makeStroke("back", 1, "M270,182 C232,216 214,296 222,378", [[270, 182], [244, 226], [222, 300], [222, 378]], 2.9),
      makeStroke("torso-r", 1, "M324,184 C356,220 368,300 360,378", [[324, 184], [350, 228], [364, 304], [360, 378]], 2.7),
      makeStroke("arm-rub", 1, "M346,246 C364,210 340,176 306,158", [[346, 246], [358, 214], [336, 180], [306, 158]], 2.6, 0),
      makeStroke("arm-mug", 1, "M346,246 C378,284 416,326 446,350", [[346, 246], [382, 286], [418, 326], [446, 350]], 2.6, 1),
      makeStroke("desk", 2, "M46,380 C220,376 420,378 594,382", [[46, 380], [220, 377], [420, 379], [594, 382]], 2.5),
      makeStroke("mon-l", 2, "M84,332 L84,206 L202,202 L202,330 Z", [[84, 332], [84, 206], [202, 202], [202, 330], [84, 332]], 2.2),
      makeStroke("mon-r", 2, "M410,330 L410,198 L548,202 L548,332 Z", [[410, 330], [410, 198], [548, 202], [548, 332]], 2.2),
      makeStroke("mug", 2, "M450,344 C448,364 450,376 478,376 C482,360 480,344 450,344", [[450, 344], [450, 374], [478, 374], [476, 344]], 2.0),
      makeStroke("steam", 3, "M464,332 C454,312 474,294 462,270", [[464, 332], [456, 312], [472, 292], [462, 270]], 1.7),
      makeStroke("kanshan-corner", 3, "M522,376 C520,354 548,354 546,376 M525,358 L528,346 L534,355 M543,358 L540,346 L535,355", [[522, 376], [534, 352], [546, 376]], 1.9),
    ],
  },
  "pack-box": {
    sceneTag: "pack-box",
    viewBox: "0 0 640 480",
    washFile: "art/pack-box.wash.jpg",
    strokes: [
      makeStroke("head", 1, "M292,158 C284,116 334,114 340,156", [[292, 158], [290, 126], [322, 118], [340, 156]], 2.8),
      makeStroke("coat-l", 1, "M290,168 C262,214 256,296 264,392", [[290, 168], [268, 224], [260, 310], [264, 392]], 2.8),
      makeStroke("coat-r", 1, "M338,168 C364,216 370,298 360,392", [[338, 168], [360, 228], [366, 312], [360, 392]], 2.8),
      makeStroke("arms-hold", 1, "M272,226 C288,262 320,276 356,268", [[272, 226], [296, 262], [330, 274], [356, 268]], 2.6, 0),
      makeStroke("arms-look", 1, "M272,226 C292,256 326,268 362,260", [[272, 226], [300, 256], [336, 266], [362, 260]], 2.6, 1),
      makeStroke("box", 2, "M304,232 L396,226 L402,296 L308,302 Z", [[304, 232], [396, 226], [402, 296], [308, 302], [304, 232]], 2.5),
      makeStroke("box-plant", 2, "M354,228 C350,202 368,194 374,226 M332,230 L328,256", [[354, 228], [362, 198], [374, 226]], 2.0),
      makeStroke("door-frame", 3, "M148,396 L148,88 L488,88 L488,396 M84,398 L556,398", [[148, 396], [148, 88], [488, 88], [488, 396]], 2.1),
    ],
  },
  "lab-lamp": {
    sceneTag: "lab-lamp",
    viewBox: "0 0 640 480",
    washFile: "art/lab-lamp.wash.jpg",
    strokes: [
      makeStroke("head", 1, "M284,186 C276,140 330,136 336,184", [[284, 186], [282, 150], [316, 140], [336, 184]], 2.8),
      makeStroke("shoulders", 1, "M280,194 C242,232 232,306 238,382 M334,196 C368,234 378,308 372,382", [[280, 194], [248, 246], [238, 382]], 2.8),
      makeStroke("write-hand", 1, "M348,254 C338,306 312,344 286,362", [[348, 254], [334, 308], [308, 346], [286, 362]], 2.5, 0),
      makeStroke("sigh-hand", 1, "M348,254 C362,218 342,188 320,174", [[348, 254], [358, 218], [340, 188], [320, 174]], 2.5, 1),
      makeStroke("lamp", 2, "M154,376 L138,224 L208,184 M196,174 L238,204 L202,218 Z", [[154, 376], [138, 224], [208, 184], [238, 204]], 2.4),
      makeStroke("books", 2, "M418,376 L526,376 L524,348 L420,348 Z M426,348 L518,348 L516,322 L428,322 Z", [[418, 376], [526, 376], [516, 322], [428, 322]], 2.1),
      makeStroke("desk", 3, "M56,380 C240,377 410,379 586,382", [[56, 380], [260, 378], [460, 380], [586, 382]], 2.4),
    ],
  },
  "rain-convenience": {
    sceneTag: "rain-convenience",
    viewBox: "0 0 640 480",
    washFile: "art/rain-convenience.wash.jpg",
    strokes: [
      makeStroke("head", 1, "M286,178 C278,134 330,132 338,176", [[286, 178], [286, 144], [318, 136], [338, 176]], 2.8),
      makeStroke("body", 1, "M282,188 C250,228 242,304 248,382 M336,188 C366,228 374,304 368,382", [[282, 188], [254, 248], [248, 382]], 2.8),
      makeStroke("hands-cup", 1, "M264,264 C284,304 304,318 326,314", [[264, 264], [286, 304], [308, 316], [326, 314]], 2.5, 0),
      makeStroke("hands-lift", 1, "M264,264 C286,286 306,292 328,286", [[264, 264], [288, 286], [310, 290], [328, 286]], 2.5, 1),
      makeStroke("bowl", 2, "M296,314 C298,342 344,342 346,314 Z M314,302 C308,284 324,272 318,256", [[296, 314], [320, 338], [346, 314], [318, 256]], 2.2),
      makeStroke("counter", 2, "M70,356 L570,358", [[70, 356], [320, 357], [570, 358]], 2.4),
      makeStroke("window-rain", 3, "M76,104 L564,104 M142,138 L128,188 M468,144 L454,196 M516,188 L502,238", [[76, 104], [320, 104], [564, 104], [454, 196]], 1.9),
    ],
  },
  "train-sunset": {
    sceneTag: "train-sunset",
    viewBox: "0 0 640 480",
    washFile: "art/train-sunset.wash.jpg",
    strokes: [
      makeStroke("head", 1, "M364,182 C356,138 408,136 414,180", [[364, 182], [362, 148], [394, 140], [414, 180]], 2.8),
      makeStroke("headphone", 1, "M368,170 C366,130 408,130 406,170", [[368, 170], [386, 132], [406, 170]], 2.3),
      makeStroke("body", 1, "M360,192 C332,236 326,312 332,388 M412,194 C438,238 444,312 438,388", [[360, 192], [336, 252], [332, 388]], 2.8),
      makeStroke("gaze-win", 1, "M348,266 C320,298 292,318 268,324", [[348, 266], [318, 298], [268, 324]], 2.4, 0),
      makeStroke("gaze-phone", 1, "M348,266 C330,308 310,332 294,336", [[348, 266], [328, 310], [294, 336]], 2.4, 1),
      makeStroke("window", 2, "M92,116 C92,98 108,92 128,92 L292,92 C310,92 322,102 322,120 L322,324 L92,324 Z", [[92, 324], [92, 102], [312, 96], [322, 324]], 2.4),
      makeStroke("hills", 3, "M96,268 C148,234 196,256 248,228 C278,214 302,226 320,236", [[96, 268], [176, 244], [254, 226], [320, 236]], 2.0),
    ],
  },
  "morning-window": {
    sceneTag: "morning-window",
    viewBox: "0 0 640 480",
    washFile: "art/morning-window.wash.jpg",
    strokes: [
      makeStroke("head", 1, "M288,176 C280,132 332,130 338,174", [[288, 176], [286, 142], [318, 134], [338, 174]], 2.8),
      makeStroke("body", 1, "M284,186 C254,228 248,304 254,386 M336,188 C364,230 370,304 364,386", [[284, 186], [258, 248], [254, 386]], 2.8),
      makeStroke("push-win", 1, "M348,234 C386,204 422,182 454,168", [[348, 234], [390, 202], [426, 180], [454, 168]], 2.5, 0),
      makeStroke("close-book", 1, "M348,234 C368,282 356,332 332,356", [[348, 234], [364, 286], [352, 334], [332, 356]], 2.5, 1),
      makeStroke("casement", 2, "M168,92 L468,92 L468,342 L168,342 Z M468,92 L526,118 L526,320 L468,342", [[168, 342], [168, 92], [468, 92], [526, 118], [468, 342]], 2.3),
      makeStroke("ginkgo", 3, "M418,144 C434,132 448,146 432,158 Z M382,188 C396,178 408,190 394,202 Z", [[418, 144], [438, 146], [394, 202]], 1.9),
      makeStroke("sill-kanshan", 3, "M124,368 L516,368 M204,368 C202,346 230,346 228,368", [[124, 368], [320, 368], [516, 368]], 2.1),
    ],
  },
};

export interface ArtInventory {
  artFiles: Set<string>;
  flowFiles: Set<string>;
  manifestMap: Record<string, string>;
  strokePacks: Record<string, SceneStrokePack>;
}

const cachedInventory: ArtInventory = {
  artFiles: new Set([
    "night-desk.wash.jpg",
    "pack-box.wash.jpg",
    "lab-lamp.wash.jpg",
    "rain-convenience.wash.jpg",
    "train-sunset.wash.jpg",
    "morning-window.wash.jpg",
    "night-desk.strokes.json",
    "pack-box.strokes.json",
    "lab-lamp.strokes.json",
    "rain-convenience.strokes.json",
    "train-sunset.strokes.json",
    "morning-window.strokes.json",
    "kanshan-eye-roll.svg",
    "kanshan-sip-tea.svg",
    "kanshan-sigh.svg",
    "kanshan-soften.svg",
    "bgm-warm-sketchbook.wav",
    "cover-ginkgo.jpg",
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

    // Load all available <tag>.strokes.json files in parallel
    const v5Tags = Object.keys(BUILTIN_STROKE_PACKS);
    await Promise.all(
      v5Tags.map(async (tag) => {
        const fileName = `${tag}.strokes.json`;
        if (!cachedInventory.artFiles.has(fileName)) return;
        try {
          const sRes = await fetch(`./art/${fileName}`, { cache: "no-cache" });
          if (sRes.ok) {
            const pack = (await sRes.json()) as SceneStrokePack;
            if (pack && Array.isArray(pack.strokes) && pack.strokes.length > 0) {
              cachedInventory.strokePacks[tag] = pack;
            }
          }
        } catch {
          // Keep built-in fallback strokes
        }
      }),
    );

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

export type ProtagonistGender = "he" | "she";

export function resolveHeroSplitImage(gender: ProtagonistGender = "she"): string {
  return gender === "he" ? "art/v7/shinkai-hero-he.jpg" : "art/v7/shinkai-hero-she.jpg";
}

export function resolveDeskTheaterImage(variant: "chat" | "ledger"): string {
  return variant === "chat"
    ? "art/v7/desk-midnight-chat.jpg"
    : "art/v7/desk-ledger-archive.jpg";
}

/**
 * Resolves Direction D (Makoto Shinkai luminous cinema) + Direction C (Desk Theater)
 * artwork with gender switching and seamless fallback to v6 watercolor pack.
 */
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
      return gender === "he"
        ? "art/v7/shinkai-stay-rain-he.jpg"
        : "art/v7/shinkai-stay-rain-she.jpg";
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

/**
 * Resolves the watercolor illustration image for `<AliveSketchScene />` & Remotion video,
 * preferring v6 cinema-grade watercolor paintings.
 */
export function resolveSceneWashFile(
  sceneTag?: string,
  gender: ProtagonistGender = "she",
): string {
  return resolveV6SceneImage(sceneTag, gender);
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
  const stickerName = `kanshan-${m}.svg`;
  if (cachedInventory.artFiles.has(stickerName)) {
    return `art/${stickerName}`;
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

export function resolveFlowClipUrl(sceneTag?: string): string | null {
  if (!sceneTag) return null;
  for (const candidate of [`${sceneTag}.mp4`, `flow-${sceneTag}.mp4`, `${sceneTag}.webm`]) {
    if (cachedInventory.flowFiles.has(candidate)) {
      return `./flow/${candidate}`;
    }
  }
  return null;
}

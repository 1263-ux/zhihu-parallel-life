export interface ScenePalette {
  sceneTag: string;
  label: string;
  primaryWash: string;
  secondaryWash: string;
  accentColor: string;
  inkTint: string;
  ambientKind: "ginkgo" | "rain" | "lamp" | "sunset" | "mist" | "morning";
}

export const SCENE_PALETTES: Record<string, ScenePalette> = {
  "cover-ginkgo": {
    sceneTag: "cover-ginkgo",
    label: "秋日银杏 · 翻页入局",
    primaryWash: "rgba(217, 164, 65, 0.24)",
    secondaryWash: "rgba(250, 246, 238, 0.86)",
    accentColor: "#D9A441",
    inkTint: "#3B3128",
    ambientKind: "ginkgo",
  },
  "office-rain": {
    sceneTag: "office-rain",
    label: "深夜雨窗 · 工位微光",
    primaryWash: "rgba(110, 140, 160, 0.30)",
    secondaryWash: "rgba(238, 243, 247, 0.84)",
    accentColor: "#6E8CA0",
    inkTint: "#2F3640",
    ambientKind: "rain",
  },
  "campus-dusk": {
    sceneTag: "campus-dusk",
    label: "黄昏书桌 · 象牙塔灯火",
    primaryWash: "rgba(217, 164, 65, 0.26)",
    secondaryWash: "rgba(251, 244, 232, 0.85)",
    accentColor: "#C88A36",
    inkTint: "#3B3128",
    ambientKind: "lamp",
  },
  "library-lamp": {
    sceneTag: "library-lamp",
    label: "深夜自习室 · 纸页微光",
    primaryWash: "rgba(205, 160, 89, 0.26)",
    secondaryWash: "rgba(250, 245, 235, 0.86)",
    accentColor: "#C48A3F",
    inkTint: "#3B3128",
    ambientKind: "lamp",
  },
  "train-sunset": {
    sceneTag: "train-sunset",
    label: "暮色列车 · 远山与归途",
    primaryWash: "rgba(200, 122, 99, 0.28)",
    secondaryWash: "rgba(252, 242, 236, 0.85)",
    accentColor: "#C87A63",
    inkTint: "#3E2E28",
    ambientKind: "sunset",
  },
  "hometown-evening": {
    sceneTag: "hometown-evening",
    label: "小城晚风 · 万家灯火",
    primaryWash: "rgba(200, 122, 99, 0.24)",
    secondaryWash: "rgba(251, 244, 236, 0.86)",
    accentColor: "#C87A63",
    inkTint: "#3B3128",
    ambientKind: "sunset",
  },
  "crossroad-mist": {
    sceneTag: "crossroad-mist",
    label: "薄雾岔路 · 进退之间",
    primaryWash: "rgba(126, 150, 128, 0.26)",
    secondaryWash: "rgba(244, 246, 242, 0.85)",
    accentColor: "#7E9680",
    inkTint: "#333A34",
    ambientKind: "mist",
  },
  "ending-morning": {
    sceneTag: "ending-morning",
    label: "清晨木桌 · 与选择和解",
    primaryWash: "rgba(217, 164, 65, 0.22)",
    secondaryWash: "rgba(252, 249, 242, 0.88)",
    accentColor: "#D9A441",
    inkTint: "#3B3128",
    ambientKind: "morning",
  },
};

export interface ArtInventory {
  artFiles: Set<string>;
  flowFiles: Set<string>;
  manifestMap: Record<string, string>;
}

let cachedInventory: ArtInventory = {
  artFiles: new Set([
    "cover.jpg",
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
};

let loadPromise: Promise<ArtInventory> | null = null;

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
      // Keep default cover.jpg inventory
    }

    if (cachedInventory.artFiles.has("manifest.json")) {
      try {
        const mRes = await fetch("./art/manifest.json", { cache: "no-cache" });
        if (mRes.ok) {
          const manifest = (await mRes.json()) as {
            scenes?: Record<string, { file?: string; path?: string } | string>;
          } & Record<string, unknown>;
          const scenesObj =
            manifest.scenes && typeof manifest.scenes === "object"
              ? manifest.scenes
              : manifest;
          for (const [k, val] of Object.entries(scenesObj)) {
            if (typeof val === "string") {
              cachedInventory.manifestMap[k] = val.replace(/^\/?assets-pack\//, "");
            } else if (val && typeof val === "object") {
              const raw =
                (val as { file?: string; path?: string }).file ||
                (val as { file?: string; path?: string }).path;
              if (typeof raw === "string") {
                cachedInventory.manifestMap[k] = raw.replace(/^\/?assets-pack\//, "");
              }
            }
          }
        }
      } catch {
        // Ignore optional manifest parse errors
      }
    }

    return cachedInventory;
  })();
  return loadPromise;
}

export function getScenePalette(sceneTag?: string): ScenePalette {
  if (sceneTag && SCENE_PALETTES[sceneTag]) {
    return SCENE_PALETTES[sceneTag];
  }
  return SCENE_PALETTES["cover-ginkgo"];
}

/**
 * Returns a guaranteed-existing relative URL inside `public/art/` (e.g. `art/office-rain.png`
 * or `art/cover.jpg` fallback). Safe for both DOM `<img>` and Remotion `staticFile()`.
 */
export function resolveSceneRasterFile(sceneTag?: string): string {
  const tag = sceneTag || "cover-ginkgo";
  const mapped = cachedInventory.manifestMap[tag];
  if (mapped && cachedInventory.artFiles.has(mapped)) {
    return `art/${mapped}`;
  }
  for (const ext of ["jpg", "png", "webp", "jpeg"]) {
    const candidate = `${tag}.${ext}`;
    if (cachedInventory.artFiles.has(candidate)) {
      return `art/${candidate}`;
    }
  }
  return "art/cover-ginkgo.jpg";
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

export function resolveFlowClipUrl(sceneTag?: string): string | null {
  if (!sceneTag) return null;
  for (const candidate of [`${sceneTag}.mp4`, `flow-${sceneTag}.mp4`, `${sceneTag}.webm`]) {
    if (cachedInventory.flowFiles.has(candidate)) {
      return `./flow/${candidate}`;
    }
  }
  return null;
}

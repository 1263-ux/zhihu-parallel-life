import React, { useEffect, useRef, useState } from "react";
import { Video } from "@remotion/media";
import { Img } from "remotion";
import {
  type AmbientKind,
  getScenePalette,
  resolveFlowClipPath,
  resolveSceneWashFile,
  subscribeArtInventory,
  toCanonicalSceneTag,
} from "../lib/artRegistry";
import { playPencilSketchSound } from "../lib/soundEngine";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const p = clamp01(t);
  return 1 - Math.pow(1 - p, 3);
}

/**
 * Restrained, scene-tailored natural micro-life overlay (viewBox 0 0 640 480).
 * Purely driven by `timeSec` so BOTH live browser DOM AND Remotion MP4 export
 * render identical gentle rain, warm lamp halos, steam wisps, and drifting ginkgo leaves!
 */
const SceneAmbientOverlay: React.FC<{
  ambientKind: AmbientKind;
  sceneTag: string;
  timeSec: number;
  opacityScale: number;
}> = ({ ambientKind, sceneTag, timeSec, opacityScale }) => {
  if (opacityScale <= 0.02) return null;

  const breath = 0.5 + 0.5 * Math.sin(timeSec * 1.45);
  const slowBreath = 0.5 + 0.5 * Math.sin(timeSec * 0.85 + 0.8);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 640 480"
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        opacity: +opacityScale.toFixed(3),
      }}
    >
      <defs>
        <radialGradient id={`warmGlow-${sceneTag}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFD27D" stopOpacity="0.46" />
          <stop offset="55%" stopColor="#F4B350" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#F4B350" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`sunsetGlow-${sceneTag}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFA97A" stopOpacity="0.34" />
          <stop offset="65%" stopColor="#F58D6E" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#F58D6E" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 1. NIGHT DESK: Left-window rain streaks + warm desk lamp breath + mug steam */}
      {ambientKind === "rain" && (
        <>
          <circle
            cx={276}
            cy={192}
            r={105}
            fill={`url(#warmGlow-${sceneTag})`}
            opacity={+(0.28 + 0.24 * breath).toFixed(3)}
          />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const cycle = (timeSec * (0.58 + (i % 3) * 0.12) + i * 0.37) % 1;
            const baseX = 96 + ((i * 23) % 156);
            const x = baseX - cycle * 12;
            const y = 78 + cycle * 210;
            const alpha = Math.sin(cycle * Math.PI) * 0.42;
            return (
              <line
                key={i}
                x1={x.toFixed(1)}
                y1={y.toFixed(1)}
                x2={(x - 3.5).toFixed(1)}
                y2={(y + 22).toFixed(1)}
                stroke="#DCE9F5"
                strokeWidth="1.35"
                strokeLinecap="round"
                opacity={+alpha.toFixed(3)}
              />
            );
          })}
          {[0, 1].map((i) => {
            const p = (timeSec * 0.32 + i * 0.5) % 1;
            const yOff = p * 26;
            const sway = Math.sin(timeSec * 2.1 + i * 1.8) * 3.2;
            const alpha = Math.sin(p * Math.PI) * 0.34;
            return (
              <path
                key={`steam-${i}`}
                d={`M ${(236 + i * 6).toFixed(1)} ${(276 - yOff).toFixed(1)} Q ${(232 + sway).toFixed(1)} ${(262 - yOff).toFixed(1)} ${(238 - sway * 0.6).toFixed(1)} ${(248 - yOff).toFixed(1)}`}
                fill="none"
                stroke="#FFFDF8"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity={+alpha.toFixed(3)}
              />
            );
          })}
        </>
      )}

      {/* 2. RAIN CONVENIENCE: Right-window rain + warm pendant glow + rising oden steam */}
      {ambientKind === "rain-warm" && (
        <>
          <circle
            cx={326}
            cy={126}
            r={92}
            fill={`url(#warmGlow-${sceneTag})`}
            opacity={+(0.26 + 0.22 * breath).toFixed(3)}
          />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const cycle = (timeSec * (0.52 + (i % 3) * 0.11) + i * 0.41) % 1;
            const baseX = 362 + ((i * 34) % 196);
            const x = baseX - cycle * 10;
            const y = 74 + cycle * 215;
            const alpha = Math.sin(cycle * Math.PI) * 0.4;
            return (
              <line
                key={i}
                x1={x.toFixed(1)}
                y1={y.toFixed(1)}
                x2={(x - 3).toFixed(1)}
                y2={(y + 20).toFixed(1)}
                stroke="#E4EFF8"
                strokeWidth="1.35"
                strokeLinecap="round"
                opacity={+alpha.toFixed(3)}
              />
            );
          })}
          {[0, 1, 2].map((i) => {
            const p = (timeSec * 0.34 + i * 0.33) % 1;
            const yOff = p * 32;
            const sway = Math.sin(timeSec * 1.9 + i * 1.5) * 4;
            const alpha = Math.sin(p * Math.PI) * 0.38;
            const bx = 358 + i * 9;
            return (
              <path
                key={`oden-${i}`}
                d={`M ${bx} ${(278 - yOff).toFixed(1)} Q ${(bx + sway).toFixed(1)} ${(262 - yOff).toFixed(1)} ${(bx - sway * 0.6).toFixed(1)} ${(244 - yOff).toFixed(1)}`}
                fill="none"
                stroke="#FFFDF8"
                strokeWidth="2"
                strokeLinecap="round"
                opacity={+alpha.toFixed(3)}
              />
            );
          })}
        </>
      )}

      {/* 3. LAB LAMP: Warm banker's lamp pool + floating sunlit motes + twinkling window stars */}
      {ambientKind === "lamp" && (
        <>
          <ellipse
            cx={224}
            cy={252}
            rx={135}
            ry={110}
            fill={`url(#warmGlow-${sceneTag})`}
            opacity={+(0.32 + 0.26 * breath).toFixed(3)}
          />
          {[
            [276, 108],
            [305, 92],
            [348, 104],
            [368, 128],
          ].map(([sx, sy], i) => {
            const tw = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * 2.1 + i * 1.7));
            return (
              <circle
                key={`star-${i}`}
                cx={sx}
                cy={sy}
                r={1.5}
                fill="#FFF8E6"
                opacity={+tw.toFixed(3)}
              />
            );
          })}
          {[0, 1, 2, 3, 4].map((i) => {
            const mx = 185 + i * 28 + Math.sin(timeSec * 0.7 + i * 1.3) * 8;
            const my = 215 + ((i * 23) % 85) + Math.cos(timeSec * 0.55 + i) * 7;
            const ma = 0.22 + 0.32 * (0.5 + 0.5 * Math.sin(timeSec * 1.3 + i * 1.1));
            return (
              <circle
                key={`mote-${i}`}
                cx={mx.toFixed(1)}
                cy={my.toFixed(1)}
                r={2.1}
                fill="#FFE49E"
                opacity={+ma.toFixed(3)}
              />
            );
          })}
        </>
      )}

      {/* 4. GINKGO (Cover & Pack-Box): Warm golden halo + 4 gently drifting ginkgo leaves */}
      {ambientKind === "ginkgo" && (
        <>
          <circle
            cx={sceneTag === "cover-ginkgo" ? 280 : 456}
            cy={sceneTag === "cover-ginkgo" ? 132 : 148}
            r={125}
            fill={`url(#warmGlow-${sceneTag})`}
            opacity={+(0.28 + 0.22 * slowBreath).toFixed(3)}
          />
          {[0, 1, 2, 3].map((i) => {
            const p = (timeSec * (0.11 + i * 0.02) + i * 0.27) % 1;
            const startX = sceneTag === "cover-ginkgo" ? 175 + i * 68 : 355 + i * 48;
            const x = startX - p * 46 + Math.sin(timeSec * 1.2 + i * 1.6) * 14;
            const y = 74 + p * 265;
            const rot = Math.sin(timeSec * 1.1 + i) * 28 + p * 85;
            const alpha = Math.sin(p * Math.PI) * 0.68;
            return (
              <g
                key={`leaf-${i}`}
                transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(0.88)`}
                opacity={+alpha.toFixed(3)}
              >
                <path
                  d="M0,2 C-6,-4 -9,-10 -2,-12 C0,-8 2,-8 4,-12 C10,-9 6,-3 0,2 Z"
                  fill="#E4AF3A"
                  stroke="#9C6E1E"
                  strokeWidth="0.7"
                />
                <line x1="0" y1="2" x2="1" y2="6" stroke="#8C621C" strokeWidth="0.8" />
              </g>
            );
          })}
        </>
      )}

      {/* 5. TRAIN SUNSET: Warm sunset horizon breath + passing window light shimmer */}
      {ambientKind === "sunset" && (
        <>
          <ellipse
            cx={285}
            cy={182}
            rx={165}
            ry={105}
            fill={`url(#sunsetGlow-${sceneTag})`}
            opacity={+(0.26 + 0.22 * slowBreath).toFixed(3)}
          />
          {[0, 1].map((i) => {
            const p = (timeSec * 0.24 + i * 0.5) % 1;
            const x = 415 - p * 270;
            const alpha = Math.sin(p * Math.PI) * 0.16;
            return (
              <polygon
                key={`glint-${i}`}
                points={`${x.toFixed(1)},82 ${(x + 26).toFixed(1)},82 ${(x - 16).toFixed(1)},278 ${(x - 42).toFixed(1)},278`}
                fill="#FFF6E8"
                opacity={+alpha.toFixed(3)}
              />
            );
          })}
        </>
      )}

      {/* 6. MORNING WINDOW: Sunlit breeze motes + drifting ginkgo leaves + teacup steam */}
      {ambientKind === "morning" && (
        <>
          <ellipse
            cx={326}
            cy={186}
            rx={138}
            ry={125}
            fill={`url(#warmGlow-${sceneTag})`}
            opacity={+(0.3 + 0.22 * slowBreath).toFixed(3)}
          />
          {[0, 1, 2].map((i) => {
            const p = (timeSec * 0.12 + i * 0.34) % 1;
            const x = 338 - p * 54 + Math.sin(timeSec * 1.1 + i) * 10;
            const y = 86 + p * 190;
            const rot = -20 + p * 75 + Math.sin(timeSec + i) * 20;
            const alpha = Math.sin(p * Math.PI) * 0.65;
            return (
              <g
                key={`mleaf-${i}`}
                transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(0.82)`}
                opacity={+alpha.toFixed(3)}
              >
                <path
                  d="M0,2 C-6,-4 -9,-10 -2,-12 C0,-8 2,-8 4,-12 C10,-9 6,-3 0,2 Z"
                  fill="#E8B742"
                  stroke="#9C6E1E"
                  strokeWidth="0.7"
                />
              </g>
            );
          })}
          {[0, 1].map((i) => {
            const p = (timeSec * 0.3 + i * 0.5) % 1;
            const yOff = p * 26;
            const sway = Math.sin(timeSec * 1.8 + i) * 3;
            const alpha = Math.sin(p * Math.PI) * 0.36;
            return (
              <path
                key={`msteam-${i}`}
                d={`M ${(224 + i * 6).toFixed(1)} ${(338 - yOff).toFixed(1)} Q ${(220 + sway).toFixed(1)} ${(322 - yOff).toFixed(1)} ${(226 - sway * 0.5).toFixed(1)} ${(308 - yOff).toFixed(1)}`}
                fill="none"
                stroke="#FFFDF8"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity={+alpha.toFixed(3)}
              />
            );
          })}
        </>
      )}
    </svg>
  );
};

const SingleWatercolorLayer: React.FC<{
  sceneTag: string;
  timeSec: number;
  bloomProgress: number;
  washSrcOverride?: string;
  videoSrcOverride?: string | null;
  isRemotion: boolean;
}> = ({
  sceneTag,
  timeSec,
  bloomProgress,
  washSrcOverride,
  videoSrcOverride,
  isRemotion,
}) => {
  const [videoFailed, setVideoFailed] = useState(false);
  const palette = getScenePalette(sceneTag);
  const washRel = resolveSceneWashFile(sceneTag);
  const washSrc = washSrcOverride || `./${washRel}`;
  const flowRel = resolveFlowClipPath(sceneTag);
  const flowVideoSrc =
    videoSrcOverride !== undefined
      ? videoSrcOverride
      : flowRel
        ? `./${flowRel}`
        : null;
  const useLiveVideo = Boolean(flowVideoSrc && !videoFailed);

  useEffect(() => {
    setVideoFailed(false);
  }, [flowVideoSrc]);

  const eased = easeOutCubic(bloomProgress);
  const maskStopInner = Math.round(eased * 66);
  const maskStopOuter = Math.round(22 + eased * 76);
  // Permanent feathered vignette edge (66% -> 98%) eliminates any rectangular edge on cream paper!
  const bloomMask = `radial-gradient(ellipse 50% 49% at 50% 50%, rgba(0,0,0,1) ${maskStopInner}%, rgba(0,0,0,0) ${maskStopOuter}%)`;

  // When playing a genuine animated video clip, keep camera steady so the clip's own motion shines!
  const camScale = useLiveVideo
    ? 0.988 + 0.012 * eased
    : (0.982 + 0.018 * eased) * (1 + 0.016 * Math.sin(timeSec * 0.42));
  const camX = useLiveVideo ? 0 : Math.sin(timeSec * 0.31) * 2.6;
  const camY = useLiveVideo ? 0 : Math.cos(timeSec * 0.26) * 1.8;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity: +(0.06 + 0.94 * eased).toFixed(3),
        maskImage: bloomMask,
        WebkitMaskImage: bloomMask,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translate3d(${camX.toFixed(2)}px, ${camY.toFixed(2)}px, 0) scale(${camScale.toFixed(4)})`,
          transformOrigin: "50% 50%",
          mixBlendMode: isRemotion ? undefined : "multiply",
        }}
      >
        {useLiveVideo && flowVideoSrc ? (
          isRemotion ? (
            <Video
              src={flowVideoSrc}
              muted
              loop
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <video
              key={flowVideoSrc}
              src={flowVideoSrc}
              poster={washSrc}
              autoPlay
              loop
              muted
              playsInline
              onError={() => setVideoFailed(true)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          )
        ) : isRemotion ? (
          <Img
            src={washSrc}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <img
            src={washSrc}
            alt={palette.label}
            onError={(e) => {
              const img = e.currentTarget;
              if (!img.src.endsWith("art/cover-ginkgo.jpg")) {
                img.src = "./art/cover-ginkgo.jpg";
              }
            }}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        )}
      </div>

      {!useLiveVideo && (
        <SceneAmbientOverlay
          ambientKind={palette.ambientKind}
          sceneTag={palette.canonicalV5Tag}
          timeSec={timeSec}
          opacityScale={eased}
        />
      )}
    </div>
  );
};

export interface AliveSketchRendererProps {
  sceneTag: string;
  timeSec: number;
  washSrcOverride?: string;
  videoSrcOverride?: string | null;
  isRemotion?: boolean;
  borderless?: boolean;
  height?: number | string;
}

/**
 * Pure time-driven Hand-Painted Watercolor + Animated Video Clip Renderer (DOM & Remotion 1:1):
 * - Automatically plays `./flow/<sceneTag>.mp4` in both live DOM `<video>` AND Remotion `<Video>`
 *   (so the 4 chosen act animations stitch directly into the exported MP4 short film!)
 * - Gracefully falls back to feathered watercolor illustration if a clip is still generating
 */
export const AliveSketchRenderer: React.FC<AliveSketchRendererProps> = ({
  sceneTag,
  timeSec,
  washSrcOverride,
  videoSrcOverride,
  isRemotion = false,
  borderless = false,
  height = "100%",
}) => {
  const [, setInvTick] = useState(0);
  useEffect(() => subscribeArtInventory(() => setInvTick((n) => n + 1)), []);

  const canonical = toCanonicalSceneTag(sceneTag);
  const bloomProgress = clamp01(timeSec / 0.88);

  return (
    <div
      className="alive-sketch-frame"
      data-testid={`alive-sketch-${canonical}`}
      data-scene-tag={canonical}
      style={{
        position: "relative",
        width: "100%",
        height,
        backgroundColor: borderless && !isRemotion ? "transparent" : "#FAF6EE",
        borderRadius: borderless ? 0 : "18px 20px 17px 21px",
        overflow: "hidden",
        border: borderless ? "none" : "1px solid rgba(214, 200, 178, 0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          position: "relative",
          height: "100%",
          aspectRatio: "4 / 3",
          maxWidth: "100%",
          width: "100%",
        }}
      >
        <SingleWatercolorLayer
          sceneTag={canonical}
          timeSec={timeSec}
          bloomProgress={bloomProgress}
          washSrcOverride={washSrcOverride}
          videoSrcOverride={videoSrcOverride}
          isRemotion={isRemotion}
        />
      </div>
    </div>
  );
};

export interface AliveSketchSceneProps {
  sceneTag: string;
  borderless?: boolean;
  height?: number | string;
  playSketchSoundOnMount?: boolean;
  fastPreview?: boolean;
}

/**
 * Interactive DOM Mount with Dual-Layer Wet-Watercolor Cross-Dissolve:
 * - On initial page open, blooms smoothly from warm cotton paper (`0 -> 0.88s`).
 * - When hovering A/B choices (or cover prompts), keeps the previous watercolor painting
 *   underneath while radially blooming & dissolving the new watercolor painting on top (`0.54s`),
 *   so there is ZERO flash or blank frame!
 */
export const AliveSketchScene: React.FC<AliveSketchSceneProps> = ({
  sceneTag,
  borderless = false,
  height = 310,
  playSketchSoundOnMount = false,
}) => {
  const targetTag = toCanonicalSceneTag(sceneTag);
  const [, setInvTick] = useState(0);
  useEffect(() => subscribeArtInventory(() => setInvTick((n) => n + 1)), []);

  const [underTag, setUnderTag] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string>(targetTag);
  const [transitionP, setTransitionP] = useState<number>(0);
  const [ambientTime, setAmbientTime] = useState<number>(0);

  const activeTagRef = useRef(targetTag);
  const mountedOnceRef = useRef(false);
  const settledRef = useRef(false);

  // Continuous gentle 30fps clock for breathing camera & rain/ginkgo/steam micro-life
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    let lastUpdate = 0;
    const loop = (now: number) => {
      if (now - lastUpdate >= 32) {
        lastUpdate = now;
        setAmbientTime((now - t0) / 1000);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Initial bloom & hover cross-dissolve controller (React 18 StrictMode-safe)
  useEffect(() => {
    const isInitial = !mountedOnceRef.current;
    mountedOnceRef.current = true;

    if (!isInitial && targetTag === activeTagRef.current && settledRef.current) {
      return;
    }

    settledRef.current = false;

    if (isInitial || targetTag === activeTagRef.current) {
      if (isInitial && playSketchSoundOnMount) {
        playPencilSketchSound();
      }
      setUnderTag(null);
      setActiveTag(targetTag);
      activeTagRef.current = targetTag;
      setTransitionP(0.12);
    } else {
      setUnderTag(activeTagRef.current);
      setActiveTag(targetTag);
      activeTagRef.current = targetTag;
      setTransitionP(0.12);
    }

    const durMs = isInitial ? 720 : 480;
    const start = performance.now();
    let raf = 0;
    let cancelled = false;

    const step = (now: number) => {
      if (cancelled) return;
      const p = clamp01((now - start) / durMs);
      setTransitionP(p);
      if (p < 1) {
        raf = requestAnimationFrame(step);
      } else {
        settledRef.current = true;
        setUnderTag(null);
      }
    };

    raf = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [targetTag, playSketchSoundOnMount]);

  return (
    <div
      className="alive-sketch-frame"
      data-testid={`alive-sketch-${activeTag}`}
      data-scene-tag={activeTag}
      style={{
        position: "relative",
        width: "100%",
        height,
        backgroundColor: borderless ? "transparent" : "#FAF6EE",
        borderRadius: borderless ? 0 : "18px 20px 17px 21px",
        overflow: "hidden",
        border: borderless ? "none" : "1px solid rgba(214, 200, 178, 0.42)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          position: "relative",
          height: "100%",
          aspectRatio: "4 / 3",
          maxWidth: "100%",
          width: "100%",
        }}
      >
        {underTag && underTag !== activeTag && (
          <SingleWatercolorLayer
            sceneTag={underTag}
            timeSec={ambientTime}
            bloomProgress={1}
            isRemotion={false}
          />
        )}

        <SingleWatercolorLayer
          sceneTag={activeTag}
          timeSec={ambientTime}
          bloomProgress={transitionP}
          isRemotion={false}
        />
      </div>
    </div>
  );
};

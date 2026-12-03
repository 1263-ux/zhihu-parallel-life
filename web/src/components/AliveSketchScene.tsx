import React, { useEffect, useMemo, useState } from "react";
import { Img } from "remotion";
import {
  getScenePalette,
  getSceneStrokePackSync,
  resolveSceneWashFile,
  subscribeArtInventory,
} from "../lib/artRegistry";
import { playPencilSketchSound } from "../lib/soundEngine";
import type { StrokeItemSchema } from "../types/domain";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function getPassWindow(passNum: number): [number, number] {
  if (passNum <= 1) return [0.0, 0.65];
  if (passNum === 2) return [0.45, 0.95];
  return [0.85, 1.25];
}

interface ScheduledStroke {
  stroke: StrokeItemSchema;
  tStart: number;
  tEnd: number;
}

function scheduleStrokes(strokes: StrokeItemSchema[]): ScheduledStroke[] {
  const byPass = new Map<number, StrokeItemSchema[]>();
  for (const s of strokes) {
    // During draw-in (0..1.25s), Pose B (poseOnly === 1) stays hidden
    if (s.poseOnly === 1) continue;
    const p = s.pass === 1 || s.pass === 2 || s.pass === 3 ? s.pass : 2;
    const arr = byPass.get(p) ?? [];
    arr.push(s);
    byPass.set(p, arr);
  }

  const out: ScheduledStroke[] = [];
  for (const s of strokes) {
    if (s.poseOnly === 1) {
      out.push({ stroke: s, tStart: 0.35, tEnd: 0.65 });
      continue;
    }
    const p = s.pass === 1 || s.pass === 2 || s.pass === 3 ? s.pass : 2;
    const group = byPass.get(p) ?? [s];
    const idx = Math.max(0, group.indexOf(s));
    const [w0, w1] = getPassWindow(p);
    const span = w1 - w0;
    const n = group.length;
    const sliceDur = span / Math.max(1, n * 0.72 + 0.28);
    const step = n > 1 ? (span - sliceDur) / (n - 1) : 0;
    const tStart = w0 + idx * step;
    const tEnd = Math.min(w1, tStart + Math.max(0.09, sliceDur));
    out.push({ stroke: s, tStart, tEnd });
  }
  return out;
}

function interpolateTipPoint(
  tipPoints: Array<[number, number]>,
  progress: number,
): { x: number; y: number; angleDeg: number } | null {
  if (!Array.isArray(tipPoints) || tipPoints.length === 0) return null;
  if (tipPoints.length === 1) {
    return { x: tipPoints[0][0], y: tipPoints[0][1], angleDeg: -38 };
  }
  const p = clamp01(progress);
  const scaled = p * (tipPoints.length - 1);
  const i0 = Math.min(tipPoints.length - 2, Math.floor(scaled));
  const frac = scaled - i0;
  const [x0, y0] = tipPoints[i0];
  const [x1, y1] = tipPoints[i0 + 1];
  const x = x0 + (x1 - x0) * frac;
  const y = y0 + (y1 - y0) * frac;
  const tangent = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
  // Fountain pen held at warm ergonomic ~-36deg tilt with slight directional follow
  const angleDeg = -36 + Math.max(-14, Math.min(14, tangent * 0.12));
  return { x, y, angleDeg };
}

/**
 * Visible tilted fountain-pen / sketching nib tracing `tipPoints` during 0.00s - 1.25s.
 * Rendered inside the same SVG coordinate space so DOM & Remotion scale 1:1.
 */
export const PenNibCursor: React.FC<{
  x: number;
  y: number;
  angleDeg: number;
  opacity: number;
}> = ({ x, y, angleDeg, opacity }) => {
  if (opacity <= 0.02) return null;
  return (
    <g
      data-testid="pen-nib-cursor"
      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`}
      style={{ opacity: +opacity.toFixed(3) }}
    >
      {/* Soft paper contact shadow */}
      <ellipse cx="5" cy="4" rx="7" ry="2.6" fill="rgba(59,49,40,0.16)" />
      {/* Brass/gold fountain nib */}
      <path
        d="M0,0 L11,-5.5 L15,0 L11,5.5 Z"
        fill="#D9A441"
        stroke="#3B3128"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Nib slit */}
      <line x1="0" y1="0" x2="8.5" y2="0" stroke="#3B3128" strokeWidth="1" />
      {/* Warm walnut pen barrel */}
      <path
        d="M13,-5.2 L44,-6.8 C47,-6.8 48,-4 48,0 C48,4 47,6.8 44,6.8 L13,5.2 Z"
        fill="#5C4433"
        stroke="#3B3128"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <rect x="13" y="-5.2" width="3.5" height="10.4" fill="#C89B4B" />
    </g>
  );
};

export interface AliveSketchRendererProps {
  sceneTag: string;
  timeSec: number;
  washSrcOverride?: string;
  isRemotion?: boolean;
  borderless?: boolean;
  height?: number | string;
}

/**
 * Pure time-driven v5 Alive Sketchbook Renderer:
 * 1) 0.00s - 1.25s: Ordered centerline `<path pathLength={1}>` live pen sketching + `<PenNibCursor />`
 * 2) 0.45s - 1.55s: Line-free wet watercolor wash blooms radially underneath (`mix-blend-mode: multiply` ink)
 * 3) 1.55s+: 5fps 3-seed hand-drawn line boil + 2.4s 2-pose human protagonist acting
 */
export const AliveSketchRenderer: React.FC<AliveSketchRendererProps> = ({
  sceneTag,
  timeSec,
  washSrcOverride,
  isRemotion = false,
  borderless = false,
  height = "100%",
}) => {
  const [, setInvTick] = useState(0);
  useEffect(() => subscribeArtInventory(() => setInvTick((n) => n + 1)), []);

  const strokePack = getSceneStrokePackSync(sceneTag);
  const palette = getScenePalette(sceneTag);
  const scheduled = useMemo(
    () => scheduleStrokes(strokePack.strokes),
    [strokePack],
  );

  const washRel = resolveSceneWashFile(sceneTag);
  const washSrc = washSrcOverride || `./${washRel}`;

  // Phase 2: Wet watercolor wash bloom (0.45s -> 1.55s)
  const washProgress = clamp01((timeSec - 0.45) / 1.1);
  const washRadius = Math.round(14 + washProgress * 116);
  const bloomMask = `radial-gradient(ellipse at 50% 48%, rgba(0,0,0,1) ${Math.max(
    0,
    washRadius - 32,
  )}%, rgba(0,0,0,0) ${washRadius}%)`;

  // Phase 3: 5fps 3-seed hand-drawn boil + 2.4s 2-pose human acting after 1.55s
  const boilIndex = timeSec < 1.3 ? 0 : (Math.floor(timeSec * 5) % 3);
  const activePose: 0 | 1 =
    timeSec < 1.55 ? 0 : ((Math.floor((timeSec - 1.55) / 2.4) % 2) as 0 | 1);

  // Locate active drawing pen tip during 0.00s - 1.28s
  let penState: { x: number; y: number; angleDeg: number; opacity: number } | null =
    null;
  if (timeSec >= 0.01 && timeSec <= 1.32) {
    let activeItem: { s: StrokeItemSchema; localP: number } | null = null;
    for (const item of scheduled) {
      if (item.stroke.poseOnly === 1) continue;
      if (timeSec >= item.tStart && timeSec <= item.tEnd) {
        const localP = clamp01(
          (timeSec - item.tStart) / Math.max(0.05, item.tEnd - item.tStart),
        );
        activeItem = { s: item.stroke, localP };
      }
    }
    if (!activeItem && scheduled.length > 0 && timeSec > 1.15) {
      const last = scheduled[scheduled.length - 1];
      activeItem = { s: last.stroke, localP: 1 };
    }
    if (activeItem) {
      const pt = interpolateTipPoint(activeItem.s.tipPoints, activeItem.localP);
      if (pt) {
        const fadeOut = timeSec > 1.16 ? clamp01((1.32 - timeSec) / 0.16) : 1;
        penState = { ...pt, opacity: fadeOut };
      }
    }
  }

  const seamlessPaperBlend = borderless && !isRemotion;

  return (
    <div
      className="alive-sketch-frame"
      data-testid={`alive-sketch-${strokePack.sceneTag}`}
      data-scene-tag={strokePack.sceneTag}
      style={{
        position: "relative",
        width: "100%",
        height,
        backgroundColor: seamlessPaperBlend ? "transparent" : "#FAF6EE",
        mixBlendMode: seamlessPaperBlend ? "multiply" : undefined,
        borderRadius: borderless ? 0 : "18px 20px 17px 21px",
        overflow: "hidden",
        border: borderless ? "none" : "1px solid rgba(206, 192, 168, 0.52)",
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
        }}
      >
        {/* Layer 1: Separate Wet Watercolor Wash blooming outward (central 960x720 = 4:3 = viewBox 640x480) */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: +(washProgress * 0.94).toFixed(3),
            transform: `scale(${(0.975 + 0.025 * washProgress).toFixed(4)})`,
            maskImage: bloomMask,
            WebkitMaskImage: bloomMask,
          }}
        >
          {isRemotion ? (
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
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          )}
        </div>

        {/* Feathered cotton-paper edge vignette (omitted in borderless DOM multiply mode so zero box edge appears) */}
        {!seamlessPaperBlend && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              background:
                "radial-gradient(ellipse at 50% 50%, rgba(250,246,238,0) 58%, rgba(250,246,238,0.52) 92%, rgba(250,246,238,0.88) 100%)",
            }}
          />
        )}

        {/* Layer 2: Live Centerline Pen Strokes + Pen Nib (100% @remotion/web-renderer safe) */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox={strokePack.viewBox || "0 0 640 480"}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            mixBlendMode: "multiply",
            pointerEvents: "none",
          }}
        >
          {scheduled.map(({ stroke, tStart, tEnd }) => {
            if (
              stroke.poseOnly !== null &&
              stroke.poseOnly !== undefined &&
              stroke.poseOnly !== activePose
            ) {
              return null;
            }
            const p =
              timeSec >= 1.3
                ? 1
                : clamp01((timeSec - tStart) / Math.max(0.05, tEnd - tStart));
            if (p <= 0) return null;

            const seeds = stroke.dSeeds;
            const dPath = seeds[boilIndex % seeds.length] || seeds[0];

            return (
              <path
                key={`${stroke.id}-${activePose}`}
                d={dPath}
                pathLength={1}
                fill="none"
                stroke={stroke.color || "#3B3128"}
                strokeWidth={stroke.width || 2.5}
                strokeOpacity={stroke.opacity ?? 0.92}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={1}
                strokeDashoffset={+(1 - p).toFixed(4)}
              />
            );
          })}

          {penState && (
            <PenNibCursor
              x={penState.x}
              y={penState.y}
              angleDeg={penState.angleDeg}
              opacity={penState.opacity}
            />
          )}
        </svg>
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
 * Interactive DOM Mount for Act 0 Cover & Act 1 Story Pages:
 * Runs at 60fps during 0.0-1.85s pen-sketch + watercolor bloom,
 * then steps cleanly at 5fps (200ms ticks) for infinite organic line boil + 2-pose acting!
 */
export const AliveSketchScene: React.FC<AliveSketchSceneProps> = ({
  sceneTag,
  borderless = false,
  height = 290,
  playSketchSoundOnMount = false,
  fastPreview = false,
}) => {
  const [timeSec, setTimeSec] = useState(0);

  useEffect(() => {
    const startOffset = fastPreview ? 0.36 : 0;
    const speedMult = fastPreview ? 1.65 : 1;
    setTimeSec(startOffset);
    if (playSketchSoundOnMount && !fastPreview) {
      playPencilSketchSound();
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const elapsed = startOffset + ((now - t0) / 1000) * speedMult;
      setTimeSec((prev) => {
        if (elapsed < 1.85) return elapsed;
        const nextBucket = Math.floor(elapsed * 5);
        const prevBucket = Math.floor(prev * 5);
        return nextBucket === prevBucket ? prev : elapsed;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sceneTag, playSketchSoundOnMount, fastPreview]);

  return (
    <AliveSketchRenderer
      sceneTag={sceneTag}
      timeSec={timeSec}
      borderless={borderless}
      height={height}
    />
  );
};

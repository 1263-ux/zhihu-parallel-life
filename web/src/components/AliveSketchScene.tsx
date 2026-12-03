import React from "react";
import { Img } from "remotion";
import {
  getScenePalette,
  resolveV6SceneImage,
  toCanonicalSceneTag,
  type ProtagonistGender,
} from "../lib/artRegistry";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export interface AliveSketchRendererProps {
  sceneTag: string;
  timeSec: number;
  gender?: ProtagonistGender;
  washSrcOverride?: string;
  isRemotion?: boolean;
  borderless?: boolean;
  height?: number | string;
}

/**
 * v6 Cinema Watercolor Stage Renderer (100% DOM & @remotion/web-renderer compatible):
 * Replaces crude geometric stick-figure SVG tracing with cinema-grade hand-painted
 * cotton-paper watercolor artwork + gentle Ken Burns motion + atmospheric overlay.
 */
export const AliveSketchRenderer: React.FC<AliveSketchRendererProps> = ({
  sceneTag,
  timeSec,
  gender = "she",
  washSrcOverride,
  isRemotion = false,
  borderless = false,
  height = "100%",
}) => {
  const canonical = toCanonicalSceneTag(sceneTag);
  const palette = getScenePalette(canonical);
  const imgRel = resolveV6SceneImage(sceneTag, gender);
  const imgSrc = washSrcOverride || `./${imgRel}`;

  const reveal = clamp01(timeSec / 0.65);
  const drift = Math.sin(timeSec * 0.45) * 0.015;
  const scale = isRemotion ? 1.02 + clamp01(timeSec / 6) * 0.05 : 1.03 + drift;
  const isRainScene =
    canonical === "night-desk" || canonical === "rain-convenience";
  const isWarmScene =
    canonical === "lab-lamp" ||
    canonical === "morning-window" ||
    canonical === "train-sunset" ||
    sceneTag === "hero-split";

  return (
    <div
      className="alive-sketch-frame"
      data-testid={`alive-sketch-${canonical}`}
      data-scene-tag={canonical}
      style={{
        position: "relative",
        width: "100%",
        height,
        backgroundColor: "#FAF6EE",
        borderRadius: borderless ? 0 : "18px 20px 17px 21px",
        overflow: "hidden",
        border: borderless ? "none" : "1px solid rgba(206, 192, 168, 0.62)",
        boxShadow: borderless ? "none" : "0 14px 32px rgba(59, 49, 40, 0.12)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: isRemotion ? 1 : 0.4 + reveal * 0.6,
          transform: `scale(${scale.toFixed(4)})`,
          transition: isRemotion ? undefined : "opacity 0.55s ease, transform 0.9s ease-out",
        }}
      >
        {isRemotion ? (
          <Img
            src={imgSrc}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <img
            src={imgSrc}
            alt={palette.label}
            className="flow-media-kenburns"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        )}
      </div>

      {!isRemotion && isRainScene && (
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
          {[14, 32, 51, 68, 84].map((leftPct, i) => (
            <span
              key={leftPct}
              className="ambient-rain"
              style={{
                left: `${leftPct}%`,
                top: `${(i * 19) % 45}%`,
                animationDelay: `${i * 0.45}s`,
                animationDuration: `${2.1 + (i % 3) * 0.35}s`,
              }}
            />
          ))}
        </div>
      )}

      {!isRemotion && isWarmScene && (
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
          {[18, 42, 66, 82].map((leftPct, i) => (
            <span
              key={leftPct}
              className="ambient-petal"
              style={{
                left: `${leftPct}%`,
                top: `${8 + i * 10}%`,
                width: 9 + (i % 2) * 3,
                height: 7 + (i % 2) * 2,
                background: "rgba(230, 178, 76, 0.72)",
                animationDelay: `${i * 1.4}s`,
                animationDuration: `${7.5 + i * 1.1}s`,
              }}
            />
          ))}
        </div>
      )}

      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "linear-gradient(180deg, rgba(40,32,24,0.06) 0%, rgba(40,32,24,0) 35%, rgba(40,32,24,0.18) 100%)",
        }}
      />
    </div>
  );
};

export interface AliveSketchSceneProps {
  sceneTag: string;
  gender?: ProtagonistGender;
  borderless?: boolean;
  height?: number | string;
  playSketchSoundOnMount?: boolean;
  fastPreview?: boolean;
}

export const AliveSketchScene: React.FC<AliveSketchSceneProps> = ({
  sceneTag,
  gender = "she",
  borderless = false,
  height = 290,
}) => {
  return (
    <AliveSketchRenderer
      sceneTag={sceneTag}
      gender={gender}
      timeSec={1.6}
      borderless={borderless}
      height={height}
    />
  );
};

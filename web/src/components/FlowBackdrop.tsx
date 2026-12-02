import React, { useState } from "react";
import {
  getScenePalette,
  resolveFlowClipUrl,
  resolveSceneRasterFile,
} from "../lib/artRegistry";

interface FlowBackdropProps {
  sceneTag: string;
  height?: number;
  caption?: string;
  badgeText?: string;
  children?: React.ReactNode;
}

export const FlowBackdrop: React.FC<FlowBackdropProps> = ({
  sceneTag,
  height = 290,
  caption,
  badgeText,
  children,
}) => {
  const palette = getScenePalette(sceneTag);
  const rasterUrl = `./${resolveSceneRasterFile(sceneTag)}`;
  const flowUrl = resolveFlowClipUrl(sceneTag);
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <div className="flow-backdrop-frame" style={{ height }}>
      {flowUrl && !videoFailed ? (
        <video
          key={flowUrl}
          src={flowUrl}
          muted
          loop
          playsInline
          autoPlay
          onError={() => setVideoFailed(true)}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      ) : (
        <img
          src={rasterUrl}
          alt={palette.label}
          onError={(e) => {
            const img = e.currentTarget;
            if (!img.src.endsWith("art/cover-ginkgo.jpg")) {
              img.src = "./art/cover-ginkgo.jpg";
            }
          }}
          className="flow-media-kenburns"
        />
      )}

      {/* Scene-specific soft watercolor pigment wash (pure gradient + opacity, Safari/WebCodecs safe) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(180deg, ${palette.primaryWash} 0%, rgba(250,246,238,0.08) 46%, ${palette.secondaryWash} 100%)`,
          pointerEvents: "none",
        }}
      />

      {/* Ambient motion layer: floating ginkgo petals / rain / lamp motes */}
      {palette.ambientKind === "ginkgo" && (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="ambient-petal"
              style={{
                left: `${16 + i * 18}%`,
                top: `${8 + (i % 3) * 10}%`,
                width: 11 + (i % 3) * 3,
                height: 8 + (i % 2) * 3,
                background: i % 2 === 0 ? "rgba(217, 164, 65, 0.72)" : "rgba(230, 184, 92, 0.62)",
                animationDelay: `${i * 1.6}s`,
                animationDuration: `${8 + i * 1.1}s`,
              }}
            />
          ))}
        </>
      )}

      {palette.ambientKind === "rain" && (
        <>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span
              key={i}
              className="ambient-rain"
              style={{
                left: `${14 + i * 15}%`,
                top: `${(i % 3) * 14}%`,
                animationDelay: `${i * 0.42}s`,
              }}
            />
          ))}
        </>
      )}

      {(palette.ambientKind === "lamp" ||
        palette.ambientKind === "morning" ||
        palette.ambientKind === "sunset" ||
        palette.ambientKind === "mist") && (
        <>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="ambient-mote"
              style={{
                left: `${18 + i * 21}%`,
                top: `${24 + (i % 2) * 28}%`,
                width: 8 + i * 2,
                height: 8 + i * 2,
                background:
                  palette.ambientKind === "mist"
                    ? "rgba(255, 255, 255, 0.55)"
                    : "rgba(245, 206, 128, 0.62)",
                animationDelay: `${i * 1.1}s`,
              }}
            />
          ))}
        </>
      )}

      {/* Top scene pill */}
      <div
        style={{
          position: "absolute",
          top: 12,
          left: 12,
          right: 12,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          pointerEvents: "none",
        }}
      >
        <span
          style={{
            background: "rgba(255, 253, 248, 0.86)",
            border: "1px solid rgba(196, 180, 154, 0.65)",
            color: "#3B3128",
            padding: "4px 11px",
            borderRadius: 999,
            fontSize: 12,
            fontFamily: "var(--font-serif)",
          }}
        >
          {caption || palette.label}
        </span>
        {badgeText && (
          <span
            style={{
              background: "rgba(59, 49, 40, 0.72)",
              color: "#FFFDF8",
              padding: "3px 10px",
              borderRadius: 999,
              fontSize: 11.5,
            }}
          >
            {badgeText}
          </span>
        )}
      </div>

      {children && (
        <div
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: 14,
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
};

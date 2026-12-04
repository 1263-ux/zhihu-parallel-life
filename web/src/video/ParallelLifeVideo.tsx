import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { AliveSketchRenderer } from "../components/AliveSketchScene";
import {
  resolveBgmFile,
  resolveFlowClipPath,
  resolvePaperTextureFile,
  resolveSceneWashFile,
} from "../lib/artRegistry";
import type { ReplayPayload } from "../types/domain";

export type ParallelLifeProps = {
  replay: ReplayPayload;
};

export const FPS = 30;
export const DURATION = 16 * FPS; // 480 frames = 16.0s
export const VIDEO_WIDTH = 540;
export const VIDEO_HEIGHT = 960;
export const POSTCARD_STILL_FRAME = 445;

const PAPER = "#FAF6EE";
const CARD_BG = "#FFFDF8";
const INK = "#3B3128";
const MUTED = "#6D5E50";
const AMBER = "#D9A441";
const BLUE = "#6E8CA0";
const TERRA = "#C87A63";
const SAGE = "#7E9680";
const SERIF = "'Songti SC', 'Noto Serif SC', 'Noto Serif CJK SC', 'Source Han Serif SC', 'STSong', serif";
const SANS = "'PingFang SC', 'Noto Sans CJK SC', 'Microsoft YaHei', sans-serif";

export function resolveVideoAssetUrl(relPath: string): string {
  const clean = relPath.replace(/^\.?\/+/, "");
  if (
    typeof window !== "undefined" &&
    !(window as unknown as Record<string, unknown>).remotion_staticBase
  ) {
    try {
      return new URL(`./${clean}`, window.location.href).toString();
    } catch {
      return staticFile(clean);
    }
  }
  return staticFile(clean);
}

/**
 * Strictly uses raster watercolor washes + inline pathLength=1 SVG strokes + CSS transforms.
 * Uses `@remotion/media` `<Audio>` so BOTH `@remotion/player` and `renderMediaOnWeb`
 * mix `bgm-warm-sketchbook.wav` into an `mp4a` AAC track inside the exported `.mp4`.
 */
const PaperCanvas: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const paperTex = resolvePaperTextureFile();
  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      {paperTex && (
        <AbsoluteFill style={{ opacity: 0.24 }}>
          <Img
            src={resolveVideoAssetUrl(paperTex)}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </AbsoluteFill>
      )}
      {children}
    </AbsoluteFill>
  );
};

const OpeningSentenceBeat: React.FC<{ replay: ReplayPayload; s: number }> = ({
  replay,
  s,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const textOpacity = interpolate(frame, [6, 26], [0, 1], { extrapolateRight: "clamp" });
  const textY = interpolate(frame, [6, 26], [16 * s, 0], { extrapolateRight: "clamp" });
  const openingLine = replay.openingLine || replay.dilemma;

  return (
    <PaperCanvas>
      <AbsoluteFill
        style={{
          padding: `${46 * s}px ${32 * s}px`,
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: SERIF, fontSize: 14 * s, letterSpacing: 4 * s, color: MUTED }}>
            如果当初 · 知乎平行人生
          </div>
          <div
            style={{
              fontFamily: SERIF,
              fontSize: 28 * s,
              fontWeight: 700,
              color: INK,
              marginTop: 8 * s,
            }}
          >
            《{replay.topicTitle}》
          </div>
        </div>

        {/* Live Pen-Sketching Protagonist Vignette */}
        <div
          style={{
            width: 472 * s,
            height: 354 * s,
            borderRadius: 20 * s,
            overflow: "hidden",
            boxShadow: `0 ${12 * s}px ${32 * s}px rgba(59,49,40,0.08)`,
          }}
        >
          <AliveSketchRenderer
            sceneTag="cover-ginkgo"
            timeSec={frame / fps}
            washSrcOverride={resolveVideoAssetUrl(resolveSceneWashFile("cover-ginkgo"))}
            videoSrcOverride={
              resolveFlowClipPath("cover-ginkgo")
                ? resolveVideoAssetUrl(resolveFlowClipPath("cover-ginkgo")!)
                : null
            }
            isRemotion
            borderless
            height={354 * s}
          />
        </div>

        <div
          style={{
            width: "100%",
            opacity: textOpacity,
            transform: `translateY(${textY}px)`,
            textAlign: "center",
            padding: `${20 * s}px ${18 * s}px`,
            borderTop: `${1.5 * s}px solid #DFD3BC`,
            borderBottom: `${1.5 * s}px solid #DFD3BC`,
          }}
        >
          <div style={{ fontFamily: SANS, fontSize: 12 * s, color: "#8C5D12", marginBottom: 8 * s }}>
            你在扉页写下的那句话
          </div>
          <div
            style={{
              fontFamily: SERIF,
              fontSize: 21 * s,
              lineHeight: 1.55,
              color: INK,
              fontWeight: 600,
            }}
          >
            “{openingLine}”
          </div>
        </div>
      </AbsoluteFill>
    </PaperCanvas>
  );
};

const YEAR_PHASE_TITLES = ["第 1 年 · 抉择", "第 2 年 · 磨合", "第 3 年 · 深水", "第 4 年 · 破晓"] as const;

const ChosenSceneActBeat: React.FC<{
  card: ReplayPayload["cards"][number];
  index: number;
  s: number;
}> = ({ card, index, s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const accent =
    card.stance === "go" ? AMBER : card.stance === "stay" ? BLUE : SAGE;

  // Accelerate draw-in slightly (1.2x) so within a 2.4s beat the viewer sees pen sketch + bloom + 5fps acting!
  const sketchTimeSec = (frame / fps) * 1.25;

  return (
    <PaperCanvas>
      <AbsoluteFill
        style={{
          padding: `${32 * s}px ${28 * s}px`,
          justifyContent: "space-between",
        }}
      >
        {/* Top Stage Pill */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span
            style={{
              backgroundColor: CARD_BG,
              border: `${1 * s}px solid #E5DBC7`,
              padding: `${6 * s}px ${14 * s}px`,
              borderRadius: 999,
              fontFamily: SERIF,
              fontSize: 14 * s,
              fontWeight: 700,
              color: INK,
            }}
          >
            {YEAR_PHASE_TITLES[index] || `第 ${index + 1} 年`} · {card.stage}
          </span>
          <span style={{ fontFamily: SANS, fontSize: 12 * s, color: MUTED }}>
            五年平行轨迹
          </span>
        </div>

        {/* Live Sketched Chosen Scene */}
        <div
          style={{
            width: "100%",
            height: 363 * s,
            borderRadius: 20 * s,
            overflow: "hidden",
            border: `${1.5 * s}px solid #E5DBC7`,
            boxShadow: `0 ${16 * s}px ${36 * s}px rgba(59,49,40,0.11)`,
            transform: `translateY(${(1 - enter) * 36 * s}px)`,
            opacity: enter,
          }}
        >
          <AliveSketchRenderer
            sceneTag={card.sceneTag}
            timeSec={sketchTimeSec}
            washSrcOverride={resolveVideoAssetUrl(resolveSceneWashFile(card.sceneTag))}
            videoSrcOverride={
              resolveFlowClipPath(card.sceneTag)
                ? resolveVideoAssetUrl(resolveFlowClipPath(card.sceneTag)!)
                : null
            }
            isRemotion
            borderless
            height={363 * s}
          />
        </div>

        {/* Choice + Real Verbatim Zhihu Quote Subtitle Card */}
        <div
          style={{
            backgroundColor: CARD_BG,
            borderRadius: 20 * s,
            padding: `${22 * s}px ${22 * s}px`,
            border: `${1.5 * s}px solid #E5DBC7`,
            borderTop: `${6 * s}px solid ${accent}`,
            boxShadow: `0 ${12 * s}px ${28 * s}px rgba(59,49,40,0.08)`,
          }}
        >
          <div style={{ fontFamily: SANS, fontSize: 12 * s, color: MUTED, marginBottom: 4 * s }}>
            你的选择：
          </div>
          <div
            style={{
              fontFamily: SERIF,
              fontSize: 19.5 * s,
              fontWeight: 700,
              color: INK,
              lineHeight: 1.38,
              marginBottom: 14 * s,
            }}
          >
            {card.choiceLabel}
          </div>

          <div
            style={{
              padding: `${14 * s}px ${15 * s}px`,
              backgroundColor: PAPER,
              borderRadius: 12 * s,
              borderLeft: `${3.5 * s}px solid ${accent}`,
            }}
          >
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 15.5 * s,
                lineHeight: 1.58,
                color: INK,
              }}
            >
              “{card.quote}”
            </div>
            <div
              style={{
                marginTop: 8 * s,
                fontFamily: SANS,
                fontSize: 12 * s,
                color: MUTED,
              }}
            >
              —— {card.authorName || "知乎用户"} · {card.votes} 赞同
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </PaperCanvas>
  );
};

const ClosingKeepsakeBeat: React.FC<{ replay: ReplayPayload; s: number }> = ({
  replay,
  s,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fade = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  const openingLine = replay.openingLine || replay.dilemma;
  const gentleLine = replay.kanshanGentleLine || replay.kanshanReflection;

  return (
    <PaperCanvas>
      <AbsoluteFill
        style={{
          padding: `${32 * s}px ${28 * s}px`,
          opacity: fade,
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            backgroundColor: CARD_BG,
            borderRadius: 24 * s,
            overflow: "hidden",
            border: `${1.5 * s}px solid #DFD3BC`,
            boxShadow: `0 ${18 * s}px ${44 * s}px rgba(59,49,40,0.12)`,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ height: 300 * s, position: "relative", overflow: "hidden" }}>
              <AliveSketchRenderer
                sceneTag="morning-window"
                timeSec={1.6 + frame / fps}
                washSrcOverride={resolveVideoAssetUrl(resolveSceneWashFile("morning-window"))}
                videoSrcOverride={
                  resolveFlowClipPath("morning-window")
                    ? resolveVideoAssetUrl(resolveFlowClipPath("morning-window")!)
                    : null
                }
                isRemotion
                borderless
                height={300 * s}
              />
            </div>

            <div style={{ padding: `${20 * s}px ${24 * s}px 0` }}>
              <div style={{ fontFamily: SANS, fontSize: 12 * s, color: "#8C5D12", fontWeight: 700 }}>
                第 5 年 · 平行终章 · {replay.endingTitle}
                {replay.archetypeName ? ` · ${replay.archetypeName}` : ""}
              </div>

              <div
                style={{
                  fontFamily: SERIF,
                  fontSize: 17 * s,
                  color: MUTED,
                  marginTop: 8 * s,
                  lineHeight: 1.5,
                }}
              >
                扉页回响：“{openingLine}”
              </div>

              <div
                style={{
                  marginTop: 14 * s,
                  padding: `${15 * s}px ${16 * s}px`,
                  borderRadius: 14 * s,
                  backgroundColor: "#F3F7FB",
                  border: `${1 * s}px solid #C6D8E6`,
                }}
              >
                <div style={{ fontFamily: SERIF, fontSize: 13.5 * s, fontWeight: 700, color: INK }}>
                  刘看山 · 留在手账末页的话
                </div>
                <div
                  style={{
                    fontFamily: SERIF,
                    fontSize: 14.5 * s,
                    lineHeight: 1.62,
                    color: INK,
                    marginTop: 6 * s,
                  }}
                >
                  {gentleLine}
                </div>
              </div>

              <div
                style={{
                  marginTop: 22 * s,
                  textAlign: "center",
                  fontFamily: SERIF,
                  fontSize: 21 * s,
                  fontWeight: 700,
                  color: INK,
                  letterSpacing: 1 * s,
                }}
              >
                “这不是别人的故事，也是我们的故事。”
              </div>
            </div>
          </div>

          <div
            style={{
              padding: `${16 * s}px ${24 * s}px ${22 * s}px`,
              borderTop: `${1 * s}px dashed #E5DBC7`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <div style={{ fontFamily: SERIF, fontSize: 14.5 * s, fontWeight: 700, color: INK }}>
                如果当初 · 知乎平行人生
              </div>
              <div style={{ fontFamily: SANS, fontSize: 11 * s, color: MUTED, marginTop: 2 * s }}>
                真实知乎问答逐字装订 · 配乐手账短片
              </div>
            </div>
            <div
              style={{
                backgroundColor: TERRA,
                color: "#FFFDF8",
                padding: `${6 * s}px ${12 * s}px`,
                borderRadius: 8 * s,
                fontFamily: SERIF,
                fontSize: 12.5 * s,
                fontWeight: 700,
              }}
            >
              {replay.endingBadgeTitle || "平行印记"}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </PaperCanvas>
  );
};

export const ParallelLifeVideo: React.FC<ParallelLifeProps> = ({ replay }) => {
  const { width } = useVideoConfig();
  const s = width / VIDEO_WIDTH;
  const cards = replay.cards.slice(0, 4);
  const perCardFrames = Math.floor(288 / Math.max(cards.length, 1)); // 72 frames (2.4s) per card
  const bgmRel = resolveBgmFile() || "art/bgm-warm-sketchbook.wav";

  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      {/* Warm Original Sketchbook BGM (encoded to AAC via @remotion/media + @mediabunny/aac-encoder) */}
      <Audio
        src={resolveVideoAssetUrl(bgmRel)}
        volume={(f) => {
          const fadeIn = interpolate(f, [0, 24], [0, 0.72], { extrapolateRight: "clamp" });
          const fadeOut = interpolate(f, [DURATION - 36, DURATION], [1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return fadeIn * fadeOut;
        }}
      />

      {/* 0.0s - 2.8s (84 frames): Opening Sentence + Live Night-Desk Sketch */}
      <Sequence from={0} durationInFrames={84}>
        <OpeningSentenceBeat replay={replay} s={s} />
      </Sequence>

      {/* 2.8s - 12.4s (288 frames): User's Exact 4 Chosen Scenes + Verbatim Quotes */}
      {cards.map((card, i) => (
        <Sequence key={i} from={84 + i * perCardFrames} durationInFrames={perCardFrames}>
          <ChosenSceneActBeat card={card} index={i} s={s} />
        </Sequence>
      ))}

      {/* 12.4s - 16.0s (108 frames): Closing Scrapbook Keepsake */}
      <Sequence from={372} durationInFrames={108}>
        <ClosingKeepsakeBeat replay={replay} s={s} />
      </Sequence>
    </AbsoluteFill>
  );
};

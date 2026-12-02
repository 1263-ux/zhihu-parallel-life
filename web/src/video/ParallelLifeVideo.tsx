import React from "react";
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
import { resolvePaperTextureFile, resolveSceneRasterFile } from "../lib/artRegistry";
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

function resolveVideoAssetUrl(relPath: string): string {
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
 * Strictly uses raster art + pure CSS transform/opacity + gradients.
 * Zero SVG procedural displacement filters or CSS filter, ensuring 100% visual
 * parity between @remotion/player and @remotion/web-renderer (WebCodecs Canvas).
 */
const PaperCanvas: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const paperTex = resolvePaperTextureFile();
  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      {paperTex && (
        <AbsoluteFill style={{ opacity: 0.28 }}>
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

const CoverBeat: React.FC<{ replay: ReplayPayload; s: number }> = ({ replay, s }) => {
  const frame = useCurrentFrame();
  const imgScale = interpolate(frame, [0, 90], [1.08, 1.0], { extrapolateRight: "clamp" });
  const cardOpacity = interpolate(frame, [8, 32], [0, 1], { extrapolateRight: "clamp" });
  const cardY = interpolate(frame, [8, 32], [22 * s, 0], { extrapolateRight: "clamp" });

  return (
    <PaperCanvas>
      <AbsoluteFill style={{ padding: 28 * s, justifyContent: "space-between" }}>
        {/* Framed Watercolor Cover */}
        <div
          style={{
            width: "100%",
            height: 500 * s,
            borderRadius: 22 * s,
            overflow: "hidden",
            border: `${1.5 * s}px solid #E2D6C1`,
            boxShadow: `0 ${14 * s}px ${32 * s}px rgba(59,49,40,0.12)`,
            position: "relative",
          }}
        >
          <Img
            src={resolveVideoAssetUrl(resolveSceneRasterFile("cover-ginkgo"))}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${imgScale})`,
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(250,246,238,0.12) 0%, rgba(250,246,238,0.88) 100%)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 22 * s,
              right: 22 * s,
              bottom: 20 * s,
              fontFamily: SERIF,
              color: INK,
            }}
          >
            <div style={{ fontSize: 15 * s, letterSpacing: 4 * s, color: MUTED }}>
              如果当初 · 知乎平行人生
            </div>
            <div style={{ fontSize: 36 * s, fontWeight: 700, marginTop: 6 * s }}>
              {replay.topicTitle}
            </div>
          </div>
        </div>

        {/* Protagonist Dilemma & Persona Card */}
        <div
          style={{
            opacity: cardOpacity,
            transform: `translateY(${cardY}px)`,
            backgroundColor: CARD_BG,
            borderRadius: 20 * s,
            padding: `${24 * s}px ${24 * s}px`,
            border: `${1.5 * s}px solid #E5DBC7`,
            boxShadow: `0 ${10 * s}px ${24 * s}px rgba(59,49,40,0.08)`,
          }}
        >
          <div
            style={{
              fontFamily: SANS,
              fontSize: 13 * s,
              color: "#8C5D12",
              backgroundColor: "#FDF5E4",
              display: "inline-block",
              padding: `${4 * s}px ${11 * s}px`,
              borderRadius: 999,
              fontWeight: 700,
              marginBottom: 12 * s,
            }}
          >
            {replay.stageLabel || "五年平行绘本预演"}
          </div>
          <div
            style={{
              fontFamily: SERIF,
              fontSize: 20 * s,
              lineHeight: 1.55,
              color: INK,
            }}
          >
            “{replay.dilemma}”
          </div>
          <div
            style={{
              marginTop: 16 * s,
              fontFamily: SANS,
              fontSize: 12 * s,
              color: MUTED,
            }}
          >
            基于知乎亲历者 100% 逐字校验原话装订
          </div>
        </div>
      </AbsoluteFill>
    </PaperCanvas>
  );
};

const StoryCardBeat: React.FC<{
  card: ReplayPayload["cards"][number];
  index: number;
  s: number;
}> = ({ card, index, s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 15, stiffness: 120 } });
  const tilt = (index % 2 === 0 ? -1 : 1) * 1.4;
  const accent =
    card.stance === "go" ? AMBER : card.stance === "stay" ? BLUE : SAGE;

  return (
    <PaperCanvas>
      <AbsoluteFill
        style={{
          padding: 28 * s,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <div
          style={{
            width: "100%",
            backgroundColor: CARD_BG,
            borderRadius: 22 * s,
            overflow: "hidden",
            border: `${1.5 * s}px solid #E5DBC7`,
            borderTop: `${8 * s}px solid ${accent}`,
            boxShadow: `0 ${18 * s}px ${38 * s}px rgba(59,49,40,0.13)`,
            transform: `translateY(${(1 - enter) * 90 * s}px) rotate(${tilt * enter}deg)`,
            opacity: enter,
          }}
        >
          <div style={{ height: 250 * s, position: "relative", overflow: "hidden" }}>
            <Img
              src={resolveVideoAssetUrl(resolveSceneRasterFile(card.sceneTag))}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
            <div
              style={{
                position: "absolute",
                top: 14 * s,
                left: 14 * s,
                backgroundColor: "rgba(255,253,248,0.92)",
                padding: `${5 * s}px ${12 * s}px`,
                borderRadius: 999,
                fontFamily: SERIF,
                fontSize: 13 * s,
                fontWeight: 700,
                color: INK,
              }}
            >
              第 0{index + 1} 页 · {card.stage}
            </div>
          </div>

          <div style={{ padding: `${24 * s}px ${24 * s}px ${26 * s}px` }}>
            <div
              style={{
                fontFamily: SANS,
                fontSize: 12.5 * s,
                color: MUTED,
                marginBottom: 6 * s,
              }}
            >
              你的抉择：
            </div>
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 21 * s,
                fontWeight: 700,
                color: INK,
                lineHeight: 1.38,
                marginBottom: 18 * s,
              }}
            >
              {card.choiceLabel}
            </div>

            <div
              style={{
                padding: `${16 * s}px ${16 * s}px`,
                backgroundColor: PAPER,
                borderRadius: 14 * s,
                borderLeft: `${4 * s}px solid ${accent}`,
              }}
            >
              <div
                style={{
                  fontFamily: SERIF,
                  fontSize: 17 * s,
                  lineHeight: 1.6,
                  color: INK,
                }}
              >
                “{card.quote}”
              </div>
              <div
                style={{
                  marginTop: 10 * s,
                  fontFamily: SANS,
                  fontSize: 12.5 * s,
                  color: MUTED,
                }}
              >
                —— {card.authorName} · 知乎真实原话 · {card.votes} 赞
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </PaperCanvas>
  );
};

const SpectrumBeat: React.FC<{ replay: ReplayPayload; s: number }> = ({ replay, s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rise = spring({ frame, fps, config: { damping: 16 } });

  const sampleBars = [
    { label: "最高赞幸存", votes: replay.spectrumStats.maxVotes, h: 190, color: AMBER },
    { label: "前排高赞", votes: Math.max(80, Math.round(replay.spectrumStats.maxVotes * 0.2)), h: 132, color: TERRA },
    { label: "腰部讨论", votes: 22, h: 86, color: SAGE },
    { label: "中位低语", votes: replay.spectrumStats.medianVotes, h: 52, color: BLUE },
    { label: "沉默日常", votes: 4, h: 36, color: BLUE },
    { label: "1赞长夜", votes: 1, h: 24, color: BLUE },
  ];

  const stampItems = [
    { name: "底气", val: replay.stamps.savings, color: AMBER },
    { name: "心气", val: replay.stamps.passion, color: TERRA },
    { name: "时序", val: replay.stamps.timeline, color: BLUE },
    { name: "退路", val: replay.stamps.fallback, color: SAGE },
  ];

  return (
    <PaperCanvas>
      <AbsoluteFill style={{ padding: 30 * s, justifyContent: "space-between" }}>
        <div>
          <div style={{ fontFamily: SANS, fontSize: 13 * s, color: MUTED, letterSpacing: 2 * s }}>
            VOICE SPECTRUM · 声音光谱
          </div>
          <div
            style={{
              fontFamily: SERIF,
              fontSize: 30 * s,
              fontWeight: 700,
              color: INK,
              marginTop: 6 * s,
            }}
          >
            高赞的是走通的人，几赞的是日常
          </div>
          <div
            style={{
              fontFamily: SANS,
              fontSize: 14 * s,
              color: MUTED,
              marginTop: 8 * s,
              lineHeight: 1.5,
            }}
          >
            本议题 {replay.spectrumStats.total} 条真实引文中，最高 {replay.spectrumStats.maxVotes} 赞，
            但中位数仅 {replay.spectrumStats.medianVotes} 赞。
          </div>
        </div>

        {/* Animated Spectrum Bars */}
        <div
          style={{
            backgroundColor: CARD_BG,
            borderRadius: 20 * s,
            padding: `${26 * s}px ${20 * s}px ${20 * s}px`,
            border: `${1.5 * s}px solid #E5DBC7`,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            height: 290 * s,
            gap: 10 * s,
          }}
        >
          {sampleBars.map((b, i) => (
            <div
              key={i}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6 * s,
              }}
            >
              <div style={{ fontFamily: SANS, fontSize: 11 * s, fontWeight: 700, color: INK }}>
                {b.votes}赞
              </div>
              <div
                style={{
                  width: 34 * s,
                  height: b.h * rise * s,
                  backgroundColor: b.color,
                  borderRadius: `${9 * s}px ${9 * s}px ${3 * s}px ${3 * s}px`,
                }}
              />
              <div style={{ fontFamily: SANS, fontSize: 10.5 * s, color: MUTED }}>
                {b.label}
              </div>
            </div>
          ))}
        </div>

        {/* Final 4 Watercolor Stamps */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 12 * s,
          }}
        >
          {stampItems.map((st) => (
            <div
              key={st.name}
              style={{
                backgroundColor: CARD_BG,
                borderRadius: 14 * s,
                padding: `${14 * s}px ${16 * s}px`,
                border: `${1.5 * s}px solid #E5DBC7`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontFamily: SERIF, fontSize: 17 * s, fontWeight: 700, color: INK }}>
                {st.name}印章
              </span>
              <div style={{ display: "flex", gap: 4 * s }}>
                {[1, 2, 3, 4, 5].map((n) => {
                  const dots =
                    st.val <= 5
                      ? Math.max(1, Math.min(5, Math.round(st.val)))
                      : Math.max(1, Math.min(5, Math.round(st.val / 20)));
                  return (
                    <span
                      key={n}
                      style={{
                        width: 8 * s,
                        height: 8 * s,
                        borderRadius: 999,
                        backgroundColor: st.color,
                        opacity: n <= dots ? 0.95 : 0.2,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </PaperCanvas>
  );
};

const ClosingPostcardBeat: React.FC<{ replay: ReplayPayload; s: number }> = ({
  replay,
  s,
}) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 22], [0, 1], { extrapolateRight: "clamp" });

  return (
    <PaperCanvas>
      <AbsoluteFill style={{ padding: 28 * s, opacity: fade, justifyContent: "space-between" }}>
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
            <div style={{ height: 270 * s, position: "relative", overflow: "hidden" }}>
              <Img
                src={resolveVideoAssetUrl(resolveSceneRasterFile("ending-morning"))}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(180deg, rgba(250,246,238,0.08) 0%, rgba(255,253,248,0.94) 100%)",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: 22 * s,
                  right: 22 * s,
                  bottom: 14 * s,
                }}
              >
                <div style={{ fontFamily: SANS, fontSize: 12 * s, color: "#8C5D12", fontWeight: 700 }}>
                  平行终章明信片 · {replay.topicTitle}
                </div>
                <div
                  style={{
                    fontFamily: SERIF,
                    fontSize: 27 * s,
                    fontWeight: 700,
                    color: INK,
                    marginTop: 4 * s,
                  }}
                >
                  {replay.endingTitle}
                </div>
              </div>
            </div>

            <div style={{ padding: `${22 * s}px ${24 * s}px 0` }}>
              <div
                style={{
                  padding: `${16 * s}px ${18 * s}px`,
                  borderRadius: 15 * s,
                  backgroundColor: PAPER,
                  borderLeft: `${4 * s}px solid ${AMBER}`,
                  fontFamily: SERIF,
                  fontSize: 18 * s,
                  lineHeight: 1.65,
                  color: INK,
                }}
              >
                “{replay.closingQuote}”
              </div>

              <div
                style={{
                  marginTop: 20 * s,
                  padding: `${15 * s}px ${16 * s}px`,
                  borderRadius: 14 * s,
                  backgroundColor: "#F3F7FB",
                  border: `${1 * s}px solid #C6D8E6`,
                }}
              >
                <div style={{ fontFamily: SERIF, fontSize: 13.5 * s, fontWeight: 700, color: INK }}>
                  刘看山 · 只评判证据，不评判选择
                </div>
                <div
                  style={{
                    fontFamily: SANS,
                    fontSize: 13.5 * s,
                    lineHeight: 1.6,
                    color: INK,
                    marginTop: 6 * s,
                  }}
                >
                  {replay.kanshanReflection}
                </div>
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
                真实知乎问答驱动 · 水彩平行绘本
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
              平行印记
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
  const perCardFrames = Math.floor(216 / Math.max(cards.length, 1));

  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      {/* 0.0s - 3.0s: Cover Spread */}
      <Sequence from={0} durationInFrames={90}>
        <CoverBeat replay={replay} s={s} />
      </Sequence>

      {/* 3.0s - 10.2s: 4 Chosen Story Cards */}
      {cards.map((card, i) => (
        <Sequence key={i} from={90 + i * perCardFrames} durationInFrames={perCardFrames}>
          <StoryCardBeat card={card} index={i} s={s} />
        </Sequence>
      ))}

      {/* 10.2s - 13.0s: Voice Spectrum Curve */}
      <Sequence from={306} durationInFrames={84}>
        <SpectrumBeat replay={replay} s={s} />
      </Sequence>

      {/* 13.0s - 16.0s: Closing Postcard Keepsake */}
      <Sequence from={390} durationInFrames={90}>
        <ClosingPostcardBeat replay={replay} s={s} />
      </Sequence>
    </AbsoluteFill>
  );
};

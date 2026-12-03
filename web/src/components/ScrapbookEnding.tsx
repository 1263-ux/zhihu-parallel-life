import React, { useMemo, useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import { askMentorVoices } from "../lib/api";
import { resolveV6SceneImage, type ProtagonistGender } from "../lib/artRegistry";
import { playPageFlipSound } from "../lib/soundEngine";
import { ensureEventAuthorDisplay } from "../lib/v5Enricher";
import type {
  ChoiceRecord,
  MentorResponse,
  ParallelEcho,
  StampValues,
  Stance,
  StoryEnding,
  TopicPack,
} from "../types/domain";
import { AliveSketchRenderer } from "./AliveSketchScene";
import { KanshanPortrait } from "./KanshanPortrait";
import { StampHeader } from "./StampHeader";

const WASHI_COLORS = [
  "rgba(226, 184, 102, 0.62)",
  "rgba(148, 178, 198, 0.62)",
  "rgba(216, 152, 132, 0.58)",
  "rgba(154, 180, 156, 0.62)",
];

interface ScrapbookEndingProps {
  pack: TopicPack;
  userOpeningLine: string;
  gender: ProtagonistGender;
  ending: StoryEnding;
  parallelEcho?: ParallelEcho;
  stamps: StampValues;
  history: ChoiceRecord[];
  closingReflection: string;
  character: CompanionCharacterConfig;
  useAltCharacter: boolean;
  onOpenVideoStudio: () => void;
  onRewindToPage?: (pageIndex: number) => void;
  onRestart: () => void;
}

export const ScrapbookEnding: React.FC<ScrapbookEndingProps> = ({
  pack,
  userOpeningLine,
  gender,
  ending,
  parallelEcho,
  stamps,
  history,
  closingReflection,
  character,
  useAltCharacter,
  onOpenVideoStudio,
  onRewindToPage,
  onRestart,
}) => {
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});
  const [echoUnfolded, setEchoUnfolded] = useState(false);
  const [spectrumOpen, setSpectrumOpen] = useState(false);

  // Mentor Q&A inside collapsible drawer
  const [stanceFilter, setStanceFilter] = useState<Stance | "all">("all");
  const [mentorQuestion, setMentorQuestion] = useState("");
  const [mentorLoading, setMentorLoading] = useState(false);
  const [mentorReply, setMentorReply] = useState<MentorResponse | null>(null);

  const toggleCardFlip = (idx: number) => {
    playPageFlipSound();
    setFlippedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const yourPhoneBg = `./${resolveV6SceneImage(
    ending.stance === "stay" ? "night-desk" : "lab-lamp",
    gender,
  )}`;
  const altPhoneBg = `./${resolveV6SceneImage(
    ending.stance === "stay" ? "lab-lamp" : "night-desk",
    gender,
  )}`;
  const altEvent =
    ending.stance === "stay"
      ? parallelEcho?.goEvent || pack.events.find((e) => e.stance === "go")
      : parallelEcho?.stayEvent || pack.events.find((e) => e.stance === "stay");
  const yourEvent =
    ending.citedEvents[0] || history[history.length - 1]?.primaryEvent || pack.events[0];

  const displaySpectrumPoints = useMemo(() => {
    const pts = pack.spectrum.points;
    if (pts.length <= 18) return pts;
    const step = pts.length / 18;
    return Array.from({ length: 18 }, (_, i) => pts[Math.min(pts.length - 1, Math.floor(i * step))]);
  }, [pack.spectrum.points]);

  const maxLog = useMemo(() => {
    const top = Math.max(...pack.spectrum.points.map((p) => p.votes), 10);
    return Math.log10(top + 2);
  }, [pack.spectrum.points]);

  const handleAskMentor = async () => {
    const q = mentorQuestion.trim();
    if (!q) return;
    setMentorLoading(true);
    try {
      const res = await askMentorVoices({
        topicId: pack.topic.id,
        question: q,
        stance: stanceFilter,
        dilemmaText: userOpeningLine,
        pack,
      });
      setMentorReply(res);
    } finally {
      setMentorLoading(false);
    }
  };

  return (
    <div
      className="ink-bloom-enter"
      data-testid="scrapbook-ending"
      style={{ display: "flex", flexDirection: "column", gap: 18 }}
    >
      {/* Journal Cover Header: User's Opening Sentence + Primary Film CTA */}
      <div
        style={{
          background: "rgba(255, 253, 248, 0.94)",
          border: "1px solid var(--paper-border)",
          borderRadius: "20px 22px 19px 21px",
          padding: "20px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
          boxShadow: "0 10px 28px rgba(59, 49, 40, 0.06)",
        }}
      >
        <div style={{ maxWidth: 640 }}>
          <div style={{ fontSize: 12, letterSpacing: 2.5, color: "#8E7E6E" }}>
            平行人生手账 · {ending.title}
          </div>
          <h1
            style={{
              margin: "6px 0 4px",
              fontFamily: "var(--font-serif)",
              fontSize: 23,
              lineHeight: 1.38,
              color: "#3B3128",
            }}
          >
            “{userOpeningLine}”
          </h1>
          <div style={{ fontSize: 13, color: "#6D5E50" }}>
            点击任意一张手账拍立得翻到背面，看看在真实世界里走过这一步的知乎答主是谁。
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            onClick={onRestart}
            className="ghost-pill-btn"
            data-testid="restart-book-btn"
          >
            ↺ 翻开新的一册
          </button>
          <button
            type="button"
            onClick={onOpenVideoStudio}
            className="amber-cta-btn"
            data-testid="open-video-studio-btn"
          >
            ▶ 放映我的 16 秒配乐平行短片
          </button>
        </div>
      </div>

      {/* v6 Showstopper: 3 Years Later Dual Parallel Phone Lockscreen Comparison + Timeline Rewind */}
      <div
        style={{
          background: "rgba(255, 253, 248, 0.94)",
          border: "1px solid var(--paper-border)",
          borderRadius: 22,
          padding: "22px 24px",
          boxShadow: "0 14px 36px rgba(59, 49, 40, 0.08)",
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 11.5, letterSpacing: 2, color: "#9C6514", fontWeight: 700 }}>
              3 YEARS LATER · 同一天深夜的手机锁屏对照
            </div>
            <h2
              style={{
                margin: "4px 0 0",
                fontFamily: "var(--font-serif)",
                fontSize: 20,
                color: "#3B3128",
              }}
            >
              你走完的人生 vs 平行宇宙里选了另一边的{gender === "he" ? "他" : "她"}
            </h2>
          </div>

          {onRewindToPage && history.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, color: "#8E7E6E" }}>时光回溯改选：</span>
              {history.map((h, idx) => (
                <button
                  key={h.pageIndex}
                  type="button"
                  onClick={() => onRewindToPage(idx)}
                  className="ghost-pill-btn"
                  style={{ fontSize: 12, padding: "4px 10px" }}
                >
                  ↺ 第{idx + 1}幕·{h.stage}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="v6-dual-phones">
          <div
            className="v6-phone-shell"
            style={{
              backgroundImage: `linear-gradient(180deg, rgba(20,24,30,0.45) 0%, rgba(20,24,30,0.72) 100%), url(${yourPhoneBg})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 11.5, letterSpacing: 1.4, opacity: 0.88 }}>
                ✦ 你亲手走完的这一边
              </div>
              <div style={{ fontSize: 44, fontWeight: 300, letterSpacing: 2, marginTop: 4 }}>
                23:42
              </div>
              <div style={{ fontSize: 12.5, opacity: 0.9 }}>第 3 年 · 秋分 · {ending.title}</div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              <div className="v6-phone-notif">
                <div style={{ fontSize: 11, color: "#7C6D5F", fontWeight: 700, marginBottom: 3 }}>
                  📱 现实切片 · 刚刚
                </div>
                <div style={{ fontFamily: "var(--font-serif)", fontSize: 13, lineHeight: 1.55 }}>
                  {ending.narrative.slice(0, 88)}
                  {ending.narrative.length > 88 ? "…" : ""}
                </div>
              </div>
              {yourEvent && (
                <div className="v6-phone-notif">
                  <div style={{ fontSize: 11, color: "#9C6514", fontWeight: 700, marginBottom: 3 }}>
                    知乎同路人 · {ensureEventAuthorDisplay(yourEvent)}（{yourEvent.votes}赞）
                  </div>
                  <div style={{ fontFamily: "var(--font-serif)", fontSize: 12.5, lineHeight: 1.5 }}>
                    “{yourEvent.quote.slice(0, 68)}
                    {yourEvent.quote.length > 68 ? "…" : ""}”
                  </div>
                </div>
              )}
            </div>
          </div>

          <div
            className="v6-phone-shell"
            style={{
              backgroundImage: `linear-gradient(180deg, rgba(38,28,18,0.42) 0%, rgba(24,20,16,0.74) 100%), url(${altPhoneBg})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 11.5, letterSpacing: 1.4, color: "#F4CE7C" }}>
                ✦ 如果当初选了另一边 · 平行宇宙的你
              </div>
              <div style={{ fontSize: 44, fontWeight: 300, letterSpacing: 2, marginTop: 4 }}>
                23:42
              </div>
              <div style={{ fontSize: 12.5, opacity: 0.9 }}>
                第 3 年 · 同一场夜雨 · 另一条路
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              <div className="v6-phone-notif">
                <div style={{ fontSize: 11, color: "#4B697E", fontWeight: 700, marginBottom: 3 }}>
                  🌙 平行回声 · 刚刚
                </div>
                <div style={{ fontFamily: "var(--font-serif)", fontSize: 13, lineHeight: 1.55 }}>
                  {parallelEcho?.insight ||
                    "那边的你也在深夜刷着知乎，偶尔会想：如果当年没做那个决定，现在会不会更轻松一点？"}
                </div>
              </div>
              {altEvent && (
                <div className="v6-phone-notif">
                  <div style={{ fontSize: 11, color: "#4B697E", fontWeight: 700, marginBottom: 3 }}>
                    知乎亲历原话 · {ensureEventAuthorDisplay(altEvent)}（{altEvent.votes}赞）
                  </div>
                  <div style={{ fontFamily: "var(--font-serif)", fontSize: 12.5, lineHeight: 1.5 }}>
                    “{altEvent.quote.slice(0, 68)}
                    {altEvent.quote.length > 68 ? "…" : ""}”
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Double-Page Open Journal (`人生手账`) */}
      <div className="book-spread">
        {/* Left Journal Page: 4 Washi-Taped 3D Polaroid Cards */}
        <div className="book-left-page" style={{ padding: "26px 24px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                fontSize: 16,
                color: "#3B3128",
              }}
            >
              你亲手选出的四幕人生切片
            </span>
            <span style={{ fontSize: 12, color: "#8E7E6E" }}>
              点按卡片 3D 翻面看真身
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(215px, 1fr))",
              gap: 16,
            }}
          >
            {history.map((h, idx) => {
              const flipped = Boolean(flippedMap[idx]);
              const ev = h.primaryEvent;
              const tilt = idx % 2 === 0 ? -1.1 : 1.1;

              return (
                <div
                  key={h.pageIndex}
                  className="flip-stage"
                  style={{ transform: `rotate(${tilt}deg)` }}
                >
                  <div className={`flip-inner ${flipped ? "is-flipped" : ""}`}>
                    {/* Polaroid Front */}
                    <div
                      className="flip-face flip-face-front"
                      data-testid={`scrapbook-card-front-${idx}`}
                      onClick={() => toggleCardFlip(idx)}
                      style={{
                        padding: "14px 12px 14px",
                        borderRadius: 14,
                        cursor: "pointer",
                        pointerEvents: flipped ? "none" : "auto",
                        zIndex: flipped ? 1 : 2,
                        background: "#FFFDF8",
                        position: "relative",
                      }}
                    >
                      {/* Washi Tape */}
                      <div
                        style={{
                          position: "absolute",
                          top: -6,
                          left: "50%",
                          transform: "translateX(-50%) rotate(-2deg)",
                          width: 68,
                          height: 16,
                          background: WASHI_COLORS[idx % WASHI_COLORS.length],
                          borderRadius: 3,
                        }}
                      />

                      <div style={{ borderRadius: 10, overflow: "hidden", marginBottom: 10 }}>
                        <AliveSketchRenderer
                          sceneTag={h.nextSceneTag || h.sceneTag}
                          gender={gender}
                          timeSec={2.0}
                          height={132}
                        />
                      </div>

                      <div style={{ fontSize: 11, color: "#8E7E6E" }}>
                        第 0{idx + 1} 幕 · {h.stage}
                      </div>
                      <div
                        style={{
                          fontFamily: "var(--font-serif)",
                          fontWeight: 700,
                          fontSize: 13.5,
                          lineHeight: 1.45,
                          color: "#3B3128",
                          margin: "4px 0 10px",
                        }}
                      >
                        {h.label}
                      </div>

                      <button
                        type="button"
                        data-testid={`scrapbook-card-flip-${idx}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCardFlip(idx);
                        }}
                        style={{
                          width: "100%",
                          border: "1px dashed #DFCFAF",
                          background: "#FAF6EE",
                          borderRadius: 8,
                          padding: "5px 8px",
                          fontSize: 11.5,
                          color: "#7C5B2B",
                          fontFamily: "var(--font-serif)",
                          cursor: "pointer",
                        }}
                      >
                        ↻ 翻看知乎答主原话 ({ev.votes}赞)
                      </button>
                    </div>

                    {/* Polaroid Back: Real Zhihu Author + Verbatim Quote + Clean Link */}
                    <div
                      className="flip-face flip-face-back"
                      data-testid={`scrapbook-card-back-${idx}`}
                      style={{
                        padding: "14px 13px",
                        borderRadius: 14,
                        pointerEvents: flipped ? "auto" : "none",
                        zIndex: flipped ? 2 : 1,
                        background: "linear-gradient(180deg, #FFFDF8 0%, #F7EFE0 100%)",
                        justifyContent: "space-between",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            fontSize: 11.5,
                            marginBottom: 6,
                          }}
                        >
                          <strong style={{ color: "#3B3128" }}>
                            {ensureEventAuthorDisplay(ev)}
                          </strong>
                          <span style={{ color: "#9C6514", fontWeight: 700 }}>
                            {ev.votes} 赞
                          </span>
                        </div>
                        {ev.authorBadge && (
                          <div style={{ fontSize: 11, color: "#8E7E6E", marginBottom: 6 }}>
                            {ev.authorBadge}
                          </div>
                        )}
                        <div
                          style={{
                            fontFamily: "var(--font-serif)",
                            fontSize: 13,
                            lineHeight: 1.58,
                            color: "#3B3128",
                            paddingLeft: 8,
                            borderLeft: "2.5px solid #D9A441",
                            maxHeight: 120,
                            overflowY: "auto",
                          }}
                        >
                          “{ev.quote}”
                        </div>
                      </div>

                      <div
                        style={{
                          marginTop: 10,
                          paddingTop: 8,
                          borderTop: "1px dashed #E2D5BE",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          fontSize: 11.5,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => toggleCardFlip(idx)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#6D5E50",
                            cursor: "pointer",
                            padding: 0,
                          }}
                        >
                          ↩ 翻回画片
                        </button>
                        <a
                          href={ev.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid="scrapbook-zhihu-link"
                          style={{
                            color: "#4A7298",
                            fontWeight: 700,
                            textDecoration: "none",
                          }}
                        >
                          查看知乎原回答 ↗
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Journal Page: Ending Note + Unfoldable 「殊途·同归」 Vellum + Gentle Kanshan */}
        <div className="book-right-page" style={{ justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <div style={{ fontSize: 12, color: "#8E7E6E", marginBottom: 4 }}>
                手账终章 · 你的五年预演落笔
              </div>
              <h2
                style={{
                  margin: "0 0 8px",
                  fontFamily: "var(--font-serif)",
                  fontSize: 22,
                  color: "#3B3128",
                }}
              >
                {ending.title}
              </h2>
              <p
                style={{
                  margin: 0,
                  fontFamily: "var(--font-serif)",
                  fontSize: 15,
                  lineHeight: 1.8,
                  color: "#3B3128",
                }}
              >
                {ending.narrative}
              </p>
            </div>

            <StampHeader stamps={stamps} />

            {/* Unfoldable 「殊途 · 同归」 Vellum Fold */}
            {parallelEcho && (
              <div
                style={{
                  borderRadius: "16px 6px 18px 16px",
                  background: echoUnfolded
                    ? "rgba(253, 248, 236, 0.96)"
                    : "linear-gradient(135deg, #FFFDF8 0%, #F9EED7 82%, #ECD5A6 100%)",
                  border: "1.5px solid #DFC58E",
                  padding: "15px 17px",
                  boxShadow: "0 8px 22px rgba(59, 49, 40, 0.07)",
                  transition: "all 0.25s ease",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: "#8C5D12",
                        background: "rgba(255,255,255,0.75)",
                        padding: "2px 8px",
                        borderRadius: 999,
                      }}
                    >
                      平行折页彩蛋
                    </span>
                    <div
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontWeight: 700,
                        fontSize: 16.5,
                        color: "#3B3128",
                        marginTop: 5,
                      }}
                    >
                      {parallelEcho.title}
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="parallel-echo-toggle"
                    onClick={() => {
                      playPageFlipSound();
                      setEchoUnfolded((v) => !v);
                    }}
                    className="curled-corner-btn"
                    style={{ padding: "7px 14px", fontSize: 12.5 }}
                  >
                    {echoUnfolded ? "收起折页" : "掀开「殊途 · 同归」折角"}
                  </button>
                </div>

                {echoUnfolded && (
                  <div
                    className="ink-bloom-enter"
                    data-testid="parallel-echo-panel"
                    style={{ marginTop: 12 }}
                  >
                    <p
                      style={{
                        margin: "0 0 12px",
                        fontSize: 13.5,
                        lineHeight: 1.65,
                        color: "#5C4D3E",
                      }}
                    >
                      {parallelEcho.insight}
                    </p>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 10,
                      }}
                    >
                      {[
                        { badge: "选了向前一步的人", ev: parallelEcho.goEvent, tint: "#D9A441" },
                        { badge: "选了稳守当下的人", ev: parallelEcho.stayEvent, tint: "#6E8CA0" },
                      ].map((side, sIdx) => (
                        <div
                          key={sIdx}
                          style={{
                            padding: "11px 12px",
                            borderRadius: 12,
                            background: "#FFFDF8",
                            border: "1px solid #E5DBC7",
                            borderTop: `3px solid ${side.tint}`,
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            gap: 8,
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "#6D5E50", marginBottom: 5 }}>
                              {side.badge}
                            </div>
                            <div
                              style={{
                                fontFamily: "var(--font-serif)",
                                fontSize: 13,
                                lineHeight: 1.58,
                                color: "#3B3128",
                              }}
                            >
                              “{side.ev.quote}”
                            </div>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: 11,
                              color: "#8E7E6E",
                            }}
                          >
                            <span>
                              {ensureEventAuthorDisplay(side.ev)} · {side.ev.votes}赞
                            </span>
                            <a
                              href={side.ev.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: "#4A7298", textDecoration: "none", fontWeight: 600 }}
                            >
                              原答 ↗
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Liu Kanshan's Rare Gentle Closing Note */}
            <div
              data-testid="kanshan-gentle-closing"
              style={{
                padding: "15px 17px",
                borderRadius: "16px 18px 16px 14px",
                background: character.surfaceTint,
                border: `1px solid ${character.borderTint}`,
                display: "flex",
                gap: 13,
                alignItems: "flex-start",
              }}
            >
              <KanshanPortrait
                mood="soften"
                size={54}
                useAltCharacter={useAltCharacter}
                altLabel={character.name}
              />
              <div>
                <div
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontWeight: 700,
                    fontSize: 14,
                    color: "#3B3128",
                    marginBottom: 4,
                  }}
                >
                  {character.name} · 留在手账末页的真话
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: 14.5,
                    lineHeight: 1.68,
                    color: "#3B3128",
                  }}
                >
                  {parallelEcho?.kanshanGentleLine || closingReflection}
                </div>
                {closingReflection &&
                  parallelEcho?.kanshanGentleLine &&
                  closingReflection !== parallelEcho.kanshanGentleLine && (
                    <div
                      style={{
                        marginTop: 6,
                        fontSize: 12.5,
                        lineHeight: 1.6,
                        color: "#5C4D3E",
                      }}
                    >
                      {closingReflection}
                    </div>
                  )}
              </div>
            </div>
          </div>

          <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            <button
              type="button"
              onClick={onOpenVideoStudio}
              className="primary-cta-btn"
              style={{ width: "100%" }}
            >
              ▶ 放映我的 16 秒配乐平行短片（支持导出 MP4 & 分享链接）
            </button>

            <button
              type="button"
              data-testid="spectrum-drawer-toggle"
              onClick={() => setSpectrumOpen((v) => !v)}
              className="ghost-pill-btn"
              style={{ width: "100%", textAlign: "center" }}
            >
              {spectrumOpen
                ? "▴ 收起「声音光谱 & 向真实语料追问」"
                : `▾ 展开「声音光谱（${pack.spectrum.totalEvents}条样本分布）& 追问看山」`}
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Voice Spectrum & Single-Turn Mentor Drawer */}
      {spectrumOpen && (
        <div
          className="ink-bloom-enter"
          data-testid="voice-spectrum-ending"
          style={{
            background: "var(--paper-card)",
            border: "1px solid var(--paper-border)",
            borderRadius: 22,
            padding: "22px 26px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 10,
            }}
          >
            <h3 style={{ margin: 0, fontFamily: "var(--font-serif)", fontSize: 18 }}>
              声音光谱 · 高赞幸存故事（最高 {pack.spectrum.maxVotes} 赞）vs 沉默日常（中位数{" "}
              {pack.spectrum.medianVotes} 赞）
            </h3>
            <span style={{ fontSize: 12, color: "#8E7E6E" }}>
              {pack.spectrum.methodologyNote}
            </span>
          </div>

          <div
            style={{
              height: 115,
              display: "flex",
              alignItems: "flex-end",
              gap: 6,
              padding: "10px 8px 6px",
              background: "#FAF6EE",
              borderRadius: 14,
              border: "1px solid var(--paper-border)",
              marginBottom: 16,
            }}
          >
            {displaySpectrumPoints.map((pt) => {
              const ratio = Math.max(0.14, Math.log10(pt.votes + 2) / maxLog);
              const barColor =
                pt.stance === "go" ? "#D9A441" : pt.stance === "stay" ? "#6E8CA0" : "#7E9680";
              return (
                <div
                  key={pt.eventId}
                  title={`${pt.authorName} (${pt.votes}赞): ${pt.quote}`}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 3,
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      maxWidth: 24,
                      height: Math.round(ratio * 84),
                      background: barColor,
                      borderRadius: "6px 6px 2px 2px",
                    }}
                  />
                  <span style={{ fontSize: 10, color: "#6D5E50" }}>{pt.votes}</span>
                </div>
              );
            })}
          </div>

          {/* Single-Turn Mentor Q&A */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            {(["all", "go", "stay", "mixed"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStanceFilter(st)}
                className="ghost-pill-btn"
                style={{
                  background: stanceFilter === st ? "#FDF5E4" : "#FFFDF8",
                  borderColor: stanceFilter === st ? "#D9A441" : "var(--paper-border)",
                }}
              >
                {st === "all" ? "全部立场" : st === "go" ? "出发派" : st === "stay" ? "留守派" : "折中派"}
              </button>
            ))}
            <input
              type="text"
              value={mentorQuestion}
              onChange={(e) => setMentorQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleAskMentor();
                }
              }}
              placeholder="向已校验语料追问一句现实顾虑…"
              data-testid="mentor-question-input"
              style={{
                flex: 1,
                minWidth: 220,
                padding: "9px 14px",
                borderRadius: 999,
                border: "1px solid #D8CCB6",
                background: "#FAF6EE",
                fontSize: 13,
              }}
            />
            <button
              type="button"
              onClick={() => void handleAskMentor()}
              disabled={mentorLoading}
              data-testid="mentor-ask-btn"
              className="ghost-pill-btn"
              style={{ fontWeight: 700, color: "#3B3128" }}
            >
              {mentorLoading ? "检索中…" : "检索原话回答"}
            </button>
          </div>

          {mentorReply && (
            <div
              data-testid="mentor-reply-box"
              style={{
                marginTop: 12,
                padding: "12px 15px",
                borderRadius: 12,
                background: "#F3F7FB",
                border: "1px solid #C6D8E6",
                fontSize: 13,
                lineHeight: 1.65,
              }}
            >
              <div>{mentorReply.answer}</div>
              <div style={{ marginTop: 6, fontSize: 11.5, color: "#6D5E50" }}>
                ※ {mentorReply.disclaimer}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

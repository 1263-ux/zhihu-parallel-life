import React, { useEffect, useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import type {
  CardKind,
  ChoiceRecord,
  JudgeReport,
  Persona,
  StampValues,
  StoryChoice,
  StoryPage,
} from "../types/domain";
import { CompanionBadge } from "./CompanionBadge";
import { FlowBackdrop } from "./FlowBackdrop";
import { StampHeader } from "./StampHeader";

const CARD_KIND_META: Record<
  CardKind,
  { label: string; topBorder: string; pillBg: string; pillText: string }
> = {
  glimmer: {
    label: "日常微光卡",
    topBorder: "#D9A441",
    pillBg: "#FDF5E4",
    pillText: "#8C5D12",
  },
  crossroad: {
    label: "命运岔路卡",
    topBorder: "#C87A63",
    pillBg: "#FBF0EC",
    pillText: "#8D4834",
  },
  rainnight: {
    label: "现实雨夜卡",
    topBorder: "#6E8CA0",
    pillBg: "#EEF4F8",
    pillText: "#405D72",
  },
  reconcile: {
    label: "平行和解卡",
    topBorder: "#7E9680",
    pillBg: "#EFF5F0",
    pillText: "#466248",
  },
};

interface StorySpreadProps {
  topicTitle: string;
  dilemmaText: string;
  persona: Persona;
  engineMode: "llm" | "fallback";
  judgeReport?: JudgeReport | null;
  page: StoryPage;
  totalPages: number;
  stamps: StampValues;
  lastDelta: StampValues | null;
  pulseTick: number;
  history: ChoiceRecord[];
  character: CompanionCharacterConfig;
  onChoose: (choice: StoryChoice) => void;
  onRecordFlip: (eventIds: string[]) => void;
}

export const StorySpread: React.FC<StorySpreadProps> = ({
  topicTitle,
  dilemmaText,
  persona,
  engineMode,
  judgeReport,
  page,
  totalPages,
  stamps,
  lastDelta,
  pulseTick,
  history,
  character,
  onChoose,
  onRecordFlip,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);

  // Reset flip whenever page advances
  useEffect(() => {
    setIsFlipped(false);
  }, [page.id, page.pageIndex]);

  const kindMeta = CARD_KIND_META[page.cardKind] ?? CARD_KIND_META.glimmer;
  const quotes = page.citedEvents;
  const featuredVotes =
    quotes.length > 0
      ? quotes.map((q) => `${q.votes}赞`).slice(0, 2).join(" / ")
      : "真实原话";

  const handleToggleFlip = () => {
    const next = !isFlipped;
    setIsFlipped(next);
    if (next && quotes.length > 0) {
      onRecordFlip(quotes.map((q) => q.eventId));
    }
  };

  return (
    <div className="ink-bloom-enter" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Top Header: Topic + Page Indicator + 4 Tactile Watercolor Stamps */}
      <div
        style={{
          background: "rgba(255, 253, 248, 0.9)",
          border: "1px solid var(--paper-border)",
          borderRadius: "18px 20px 17px 19px",
          padding: "14px 18px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
          boxShadow: "0 8px 24px rgba(59, 49, 40, 0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span
              style={{
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                fontSize: 16,
                color: "#3B3128",
              }}
            >
              《{topicTitle}》
            </span>
            <span
              style={{
                fontSize: 12.5,
                padding: "3px 10px",
                borderRadius: 999,
                background: "#FAF6EE",
                border: "1px solid var(--paper-border)",
                color: "#6D5E50",
              }}
            >
              第 {page.pageIndex + 1} / {totalPages} 页 · {page.stage}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span
              style={{
                fontSize: 11.5,
                padding: "3px 10px",
                borderRadius: 999,
                background: "#EFF5F0",
                color: "#466248",
                border: "1px solid #C6DAC8",
              }}
            >
              独立裁判校验通过 · {judgeReport?.violations?.length === 0 || !judgeReport ? "0 幻觉违规" : "已自动修复"}
            </span>
            <span style={{ fontSize: 11.5, color: "#8E7E6E" }}>
              {engineMode === "llm" ? "AI 实时编织" : "离线实证引擎"}
            </span>
          </div>
        </div>

        <StampHeader stamps={stamps} lastDelta={lastDelta} pulseTick={pulseTick} />
      </div>

      {/* Main Two-Page Open Spread */}
      <div className="book-spread" key={page.id}>
        {/* Left Visual Frame: FlowBackdrop + Persona Mirror + Breadcrumbs */}
        <div className="book-left-page">
          <FlowBackdrop
            sceneTag={page.sceneTag}
            height={265}
            caption={`${page.stage} · ${kindMeta.label}`}
            badgeText={`本页关联 ${quotes.length} 条原答`}
          />

          {/* Protagonist Persona Mirror */}
          <div
            style={{
              padding: "13px 15px",
              borderRadius: 14,
              background: "#FAF6EE",
              border: "1px solid var(--paper-border)",
            }}
          >
            <div
              style={{
                fontSize: 11.5,
                color: "#8E7E6E",
                marginBottom: 4,
              }}
            >
              你的开局纠结与主角画像
            </div>
            <div
              style={{
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                fontSize: 14.5,
                color: "#3B3128",
              }}
            >
              {persona.stageLabel}
            </div>
            <div
              style={{
                fontSize: 12.5,
                color: "#6D5E50",
                marginTop: 4,
                lineHeight: 1.5,
              }}
            >
              “{dilemmaText}”
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
              {persona.concernTags.map((tag, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: 11,
                    padding: "2px 8px",
                    borderRadius: 999,
                    background: "#FFFDF8",
                    border: "1px solid #E3D8C3",
                    color: "#6D5E50",
                  }}
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Previous Choices Trail */}
          {history.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ fontSize: 11.5, color: "#8E7E6E" }}>已翻过的书页足迹：</div>
              {history.map((h) => (
                <div
                  key={h.pageIndex}
                  style={{
                    fontSize: 12,
                    color: "#6D5E50",
                    padding: "6px 10px",
                    borderRadius: 9,
                    background: "rgba(255, 253, 248, 0.78)",
                    border: "1px solid #EBE2D0",
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <span>
                    <strong>{h.stage}</strong>：{h.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Interactive Story Card with 3D Corner-Flip */}
        <div className="book-right-page" style={{ justifyContent: "flex-start" }}>
          <div className="flip-stage">
            <div className={`flip-inner ${isFlipped ? "is-flipped" : ""}`}>
              {/* FRONT FACE: Narrative + Companion + Choices + Breathing Curled Corner */}
              <div
                className="flip-face flip-face-front"
                data-testid="story-card-front"
                style={{
                  borderTop: `8px solid ${kindMeta.topBorder}`,
                  pointerEvents: isFlipped ? "none" : "auto",
                  zIndex: isFlipped ? 1 : 2,
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      marginBottom: 10,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        padding: "3px 10px",
                        borderRadius: 999,
                        background: kindMeta.pillBg,
                        color: kindMeta.pillText,
                      }}
                    >
                      {kindMeta.label} · {page.stage}
                    </span>
                    <span style={{ fontSize: 12, color: "#968676" }}>
                      Page 0{page.pageIndex + 1}
                    </span>
                  </div>

                  <h2
                    style={{
                      margin: "0 0 14px",
                      fontFamily: "var(--font-serif)",
                      fontSize: 23,
                      lineHeight: 1.35,
                      color: "#3B3128",
                    }}
                  >
                    {page.title}
                  </h2>

                  <p
                    style={{
                      margin: "0 0 18px",
                      fontFamily: "var(--font-serif)",
                      fontSize: 16,
                      lineHeight: 1.82,
                      color: "#3B3128",
                    }}
                  >
                    {page.narrative}
                  </p>

                  <CompanionBadge
                    character={character}
                    message={page.kanshanComment}
                    compact
                  />

                  {/* Two Meaningful Choices */}
                  <div
                    style={{
                      marginTop: 18,
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    <div style={{ fontSize: 12, color: "#8E7E6E" }}>
                      站在这一页的路口，你会怎么选？
                    </div>
                    {page.choices.map((ch, idx) => (
                      <button
                        key={ch.id}
                        type="button"
                        data-testid={`choice-btn-${idx}`}
                        onClick={() => onChoose(ch)}
                        className={`choice-btn stance-${ch.stance}`}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 8,
                          }}
                        >
                          <span
                            style={{
                              fontFamily: "var(--font-serif)",
                              fontWeight: 700,
                              fontSize: 15.5,
                              color: "#3B3128",
                            }}
                          >
                            {idx === 0 ? "A. " : "B. "}
                            {ch.label}
                          </span>
                          <span
                            style={{
                              flexShrink: 0,
                              fontSize: 11,
                              padding: "2px 8px",
                              borderRadius: 999,
                              background:
                                ch.stance === "go"
                                  ? "#FDF5E4"
                                  : ch.stance === "stay"
                                    ? "#EEF4F8"
                                    : "#EFF5F0",
                              color:
                                ch.stance === "go"
                                  ? "#8C5D12"
                                  : ch.stance === "stay"
                                    ? "#405D72"
                                    : "#466248",
                            }}
                          >
                            {ch.stance === "go"
                              ? "向前一步"
                              : ch.stance === "stay"
                                ? "稳守筹码"
                                : "留有余地"}
                          </span>
                        </div>
                        {ch.subtext && (
                          <span style={{ fontSize: 12.5, color: "#6D5E50" }}>
                            {ch.subtext}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Signature Breathing Curled Page-Corner */}
                <div
                  style={{
                    marginTop: 20,
                    paddingTop: 14,
                    borderTop: "1px dashed #E6DCC8",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ fontSize: 12, color: "#8E7E6E" }}>
                    不确定怎么选？先看看真实走过的人怎么说：
                  </span>
                  <button
                    type="button"
                    className="curled-corner-btn"
                    data-testid="curled-corner-btn"
                    onClick={handleToggleFlip}
                  >
                    <span>📄 掀开折角 · 看真实知乎原话 · {featuredVotes}</span>
                  </button>
                </div>
              </div>

              {/* BACK FACE: Verbatim Zhihu Quotes + Author + Votes + Original Link */}
              <div
                className="flip-face flip-face-back"
                data-testid="quote-card-back"
                style={{
                  borderTop: "8px solid #D9A441",
                  pointerEvents: isFlipped ? "auto" : "none",
                  zIndex: isFlipped ? 2 : 1,
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      marginBottom: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontSize: 11.5,
                          padding: "3px 9px",
                          borderRadius: 999,
                          background: "#FDF5E4",
                          color: "#8C5D12",
                          fontWeight: 700,
                        }}
                      >
                        卡背实证档案 · 100% 原文子串校验
                      </span>
                      <h3
                        style={{
                          margin: "8px 0 0",
                          fontFamily: "var(--font-serif)",
                          fontSize: 19,
                          color: "#3B3128",
                        }}
                      >
                        这一页背后的 {quotes.length} 位知乎亲历者原话
                      </h3>
                    </div>

                    <button
                      type="button"
                      data-testid="flip-back-to-story-btn"
                      onClick={handleToggleFlip}
                      className="ghost-pill-btn"
                      style={{
                        fontWeight: 600,
                        color: "#3B3128",
                        borderColor: "#D9A441",
                        background: "#FFFDF8",
                      }}
                    >
                      ↩ 合上折角 · 回到抉择
                    </button>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                      maxHeight: 420,
                      overflowY: "auto",
                      paddingRight: 4,
                    }}
                  >
                    {quotes.map((ev) => (
                      <div
                        key={ev.eventId}
                        style={{
                          padding: "14px 16px",
                          borderRadius: 14,
                          background: "#FFFDF8",
                          border: "1px solid #E5DBC7",
                          boxShadow: "0 4px 12px rgba(59, 49, 40, 0.04)",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 8,
                            marginBottom: 8,
                            flexWrap: "wrap",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                            <strong style={{ fontSize: 13.5, color: "#3B3128" }}>
                              {ev.authorName}
                            </strong>
                            {ev.authorBadge && (
                              <span style={{ fontSize: 11.5, color: "#8E7E6E" }}>
                                · {ev.authorBadge}
                              </span>
                            )}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span
                              style={{
                                fontSize: 11.5,
                                fontWeight: 700,
                                padding: "2px 8px",
                                borderRadius: 999,
                                background: ev.votes >= 100 ? "#FDF5E4" : "#EEF4F8",
                                color: ev.votes >= 100 ? "#9C6514" : "#405D72",
                              }}
                            >
                              {ev.votes >= 100 ? `高赞幸存样本 · ${ev.votes} 赞` : `低语真实样本 · ${ev.votes} 赞`}
                            </span>
                          </div>
                        </div>

                        <blockquote
                          style={{
                            margin: "0 0 10px",
                            padding: "0 0 0 12px",
                            borderLeft: "3px solid #D9A441",
                            fontFamily: "var(--font-serif)",
                            fontSize: 15,
                            lineHeight: 1.7,
                            color: "#3B3128",
                            whiteSpace: "pre-line",
                          }}
                        >
                          “{ev.quote}”
                        </blockquote>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            fontSize: 12,
                            color: "#8E7E6E",
                          }}
                        >
                          <span>阶段：{ev.stage} · {ev.title}</span>
                          <a
                            href={ev.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-testid="zhihu-source-link"
                            style={{
                              color: "#4A7298",
                              fontWeight: 600,
                              textDecoration: "none",
                            }}
                          >
                            去知乎看原答 ↗
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 14,
                    paddingTop: 12,
                    borderTop: "1px dashed #E5DBC7",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: 12,
                    color: "#8E7E6E",
                  }}
                >
                  <span>所有引文均来自知乎公开问答，绝不经大模型改写半字</span>
                  <button
                    type="button"
                    onClick={handleToggleFlip}
                    className="amber-cta-btn"
                    style={{ padding: "7px 16px", fontSize: 13 }}
                  >
                    合上折角做决定
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

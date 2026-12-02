import React, { useEffect, useRef, useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import { resolveKanshanMoodSticker } from "../lib/artRegistry";
import { playKanshanPopSound, playPageFlipSound } from "../lib/soundEngine";
import { ensureEventAuthorDisplay } from "../lib/v5Enricher";
import type {
  ChoiceRecord,
  RoastMood,
  StampValues,
  StoryChoice,
  StoryPage,
} from "../types/domain";
import { AliveSketchScene } from "./AliveSketchScene";
import { StampHeader } from "./StampHeader";

const InlineRoastFox: React.FC<{ mood?: RoastMood; scarfColor: string }> = ({
  mood = "sip-tea",
  scarfColor,
}) => (
  <svg width="54" height="54" viewBox="0 0 56 56" fill="none" aria-hidden="true">
    <circle cx="28" cy="28" r="26" fill="#FFFDF8" stroke="#E5DBC7" strokeWidth="1.5" />
    <path d="M15 24L17 12L25 20Z" fill="#FFF7EB" stroke="#3B3128" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M41 24L39 12L31 20Z" fill="#FFF7EB" stroke="#3B3128" strokeWidth="1.6" strokeLinejoin="round" />
    <ellipse cx="28" cy="29" rx="13" ry="11" fill="#FFFFFF" stroke="#3B3128" strokeWidth="1.6" />
    {mood === "eye-roll" ? (
      <>
        <line x1="21" y1="26" x2="25" y2="26" stroke="#3B3128" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="31" y1="26" x2="35" y2="26" stroke="#3B3128" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="23.5" cy="25" r="1.3" fill="#3B3128" />
        <circle cx="33.5" cy="25" r="1.3" fill="#3B3128" />
      </>
    ) : mood === "sigh" ? (
      <>
        <path d="M21 27Q23 29 25 27" stroke="#3B3128" strokeWidth="1.6" fill="none" />
        <path d="M31 27Q33 29 35 27" stroke="#3B3128" strokeWidth="1.6" fill="none" />
      </>
    ) : (
      <>
        <circle cx="23" cy="27" r="1.6" fill="#3B3128" />
        <circle cx="33" cy="27" r="1.6" fill="#3B3128" />
      </>
    )}
    <ellipse cx="28" cy="31" rx="2" ry="1.3" fill="#3B3128" />
    <path d="M17 37.5C21 40.5 35 40.5 39 37.5L37 43C32 44.5 24 44.5 19 43Z" fill={scarfColor} />
  </svg>
);

interface StorySpreadProps {
  topicTitle: string;
  userOpeningLine: string;
  sourceNotice?: string;
  page: StoryPage;
  activeSceneTag: string;
  totalPages: number;
  stamps: StampValues;
  lastDelta: StampValues | null;
  pulseTick: number;
  history: ChoiceRecord[];
  character: CompanionCharacterConfig;
  useAltCharacter: boolean;
  onChoose: (choice: StoryChoice) => void;
  onRecordFlip: (eventIds: string[]) => void;
}

export const StorySpread: React.FC<StorySpreadProps> = ({
  topicTitle,
  userOpeningLine,
  sourceNotice,
  page,
  activeSceneTag,
  totalPages,
  stamps,
  lastDelta,
  pulseTick,
  history,
  character,
  useAltCharacter,
  onChoose,
  onRecordFlip,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [pendingRoast, setPendingRoast] = useState<StoryChoice | null>(null);
  const roastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setIsFlipped(false);
    setPendingRoast(null);
    if (roastTimerRef.current) {
      window.clearTimeout(roastTimerRef.current);
      roastTimerRef.current = null;
    }
  }, [page.id, page.pageIndex]);

  useEffect(() => {
    return () => {
      if (roastTimerRef.current) {
        window.clearTimeout(roastTimerRef.current);
      }
    };
  }, []);

  const quotes = page.citedEvents;
  const featuredVotes =
    quotes.length > 0
      ? quotes.map((q) => `${q.votes}赞`).slice(0, 2).join(" / ")
      : "真实原话";

  const handleToggleFlip = () => {
    playPageFlipSound();
    const next = !isFlipped;
    setIsFlipped(next);
    if (next && quotes.length > 0) {
      onRecordFlip(quotes.map((q) => q.eventId));
    }
  };

  const commitChoice = (choice: StoryChoice) => {
    if (roastTimerRef.current) {
      window.clearTimeout(roastTimerRef.current);
      roastTimerRef.current = null;
    }
    setPendingRoast(null);
    playPageFlipSound();
    onChoose(choice);
  };

  const handleSelectChoice = (choice: StoryChoice) => {
    if (pendingRoast) return;
    playKanshanPopSound();
    setPendingRoast(choice);
    roastTimerRef.current = window.setTimeout(() => {
      commitChoice(choice);
    }, 1850);
  };

  const stickerRel = pendingRoast
    ? resolveKanshanMoodSticker(pendingRoast.roastMood, useAltCharacter)
    : null;

  return (
    <div className="ink-bloom-enter" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Clean Picture-Book Top Strip: Page Indicator + 4 Tactile Watercolor Stamps ONLY */}
      <div
        style={{
          background: "rgba(255, 253, 248, 0.86)",
          border: "1px solid var(--paper-border)",
          borderRadius: "18px 20px 17px 19px",
          padding: "12px 18px",
          display: "flex",
          flexDirection: "column",
          gap: 10,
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
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                fontSize: 15.5,
                color: "#3B3128",
              }}
            >
              《{topicTitle}》
            </span>
            <span style={{ fontSize: 13, color: "#8E7E6E", fontFamily: "var(--font-serif)" }}>
              {page.pageIndex + 1} / {totalPages} · {page.stage}
            </span>
          </div>

          {sourceNotice && (
            <span style={{ fontSize: 11.5, color: "#6D5E50" }}>{sourceNotice}</span>
          )}
        </div>

        <StampHeader stamps={stamps} lastDelta={lastDelta} pulseTick={pulseTick} />
      </div>

      {/* Open Two-Page Picture Book Spread */}
      <div className="book-spread" key={`${page.id}-${activeSceneTag}`}>
        {/* Left Page: Live Stroke-by-Stroke Human Protagonist Illustration */}
        <div className="book-left-page" style={{ justifyContent: "space-between" }}>
          <div>
            <AliveSketchScene
              sceneTag={activeSceneTag}
              height={315}
              playSketchSoundOnMount
            />

            {/* User's Opening Sentence Thread */}
            <div
              style={{
                marginTop: 14,
                padding: "10px 14px",
                borderLeft: "2.5px solid #D9A441",
                fontFamily: "var(--font-serif)",
                fontSize: 13.5,
                lineHeight: 1.6,
                color: "#6D5E50",
              }}
            >
              <div style={{ fontSize: 11, color: "#968676", marginBottom: 2 }}>
                你在扉页写下的那句话：
              </div>
              “{userOpeningLine}”
            </div>
          </div>

          {history.length > 0 && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {history.map((h) => (
                <span
                  key={h.pageIndex}
                  style={{
                    fontSize: 11.5,
                    color: "#6D5E50",
                    background: "rgba(250, 246, 238, 0.9)",
                    border: "1px solid #E5DBC7",
                    padding: "3px 9px",
                    borderRadius: 999,
                  }}
                >
                  0{h.pageIndex + 1} · {h.label.slice(0, 12)}…
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right Page: Story Narrative + 3D Curled-Corner Flip + 0ms Kanshan Roast */}
        <div className="book-right-page" style={{ justifyContent: "flex-start", position: "relative" }}>
          <div className="flip-stage">
            <div className={`flip-inner ${isFlipped ? "is-flipped" : ""}`}>
              {/* FRONT FACE */}
              <div
                className="flip-face flip-face-front"
                data-testid="story-card-front"
                style={{
                  pointerEvents: isFlipped ? "none" : "auto",
                  zIndex: isFlipped ? 1 : 2,
                }}
              >
                <div>
                  <h2
                    style={{
                      margin: "0 0 14px",
                      fontFamily: "var(--font-serif)",
                      fontSize: 22,
                      lineHeight: 1.38,
                      color: "#3B3128",
                    }}
                  >
                    {page.title}
                  </h2>

                  <p
                    style={{
                      margin: "0 0 20px",
                      fontFamily: "var(--font-serif)",
                      fontSize: 16,
                      lineHeight: 1.85,
                      color: "#3B3128",
                    }}
                  >
                    {page.narrative}
                  </p>

                  {/* Two Choices */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {page.choices.map((ch, idx) => {
                      const isSelected = pendingRoast?.id === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          data-testid={`choice-btn-${idx}`}
                          disabled={Boolean(pendingRoast)}
                          onClick={() => handleSelectChoice(ch)}
                          className={`choice-btn stance-${ch.stance}`}
                          style={{
                            borderColor: isSelected ? "#D9A441" : undefined,
                            background: isSelected ? "#FDF5E4" : undefined,
                            opacity: pendingRoast && !isSelected ? 0.48 : 1,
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
                          {ch.subtext && (
                            <span style={{ fontSize: 12.5, color: "#6D5E50" }}>
                              {ch.subtext}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* 0ms Liu Kanshan Snarky-Warm Roast Bubble on Choice Click */}
                  {pendingRoast && (
                    <div
                      className="ink-bloom-enter"
                      data-testid="kanshan-roast-bubble"
                      style={{
                        marginTop: 16,
                        padding: "13px 15px",
                        borderRadius: "16px 18px 16px 6px",
                        background: character.surfaceTint,
                        border: `1.5px solid ${character.borderTint}`,
                        boxShadow: "0 10px 26px rgba(59, 49, 40, 0.10)",
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <div style={{ flexShrink: 0 }}>
                        {stickerRel ? (
                          <img
                            src={`./${stickerRel}`}
                            alt={character.name}
                            style={{ width: 52, height: 52, objectFit: "contain" }}
                          />
                        ) : (
                          <InlineRoastFox
                            mood={pendingRoast.roastMood}
                            scarfColor={character.scarfColor}
                          />
                        )}
                      </div>

                      <div style={{ flex: 1 }}>
                        <div
                          style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: "#557184",
                            marginBottom: 3,
                          }}
                        >
                          {character.name} · 嘴硬心软旁白
                        </div>
                        <div
                          style={{
                            fontFamily: "var(--font-serif)",
                            fontSize: 14.5,
                            lineHeight: 1.55,
                            color: "#3B3128",
                          }}
                        >
                          “{pendingRoast.kanshanRoast || page.kanshanComment}”
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid="roast-continue-btn"
                        onClick={() => commitChoice(pendingRoast)}
                        className="ghost-pill-btn"
                        style={{
                          flexShrink: 0,
                          fontWeight: 700,
                          color: "#3B3128",
                          borderColor: "#D9A441",
                          background: "#FFFDF8",
                        }}
                      >
                        下一页 →
                      </button>
                    </div>
                  )}
                </div>

                {/* Breathing Curled Page-Corner */}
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
                    {page.kanshanComment.slice(0, 28)}…
                  </span>
                  <button
                    type="button"
                    className="curled-corner-btn"
                    data-testid="curled-corner-btn"
                    onClick={handleToggleFlip}
                  >
                    <span>掀开折角 · 看知乎原话 · {featuredVotes}</span>
                  </button>
                </div>
              </div>

              {/* BACK FACE: Verbatim Zhihu Quotes */}
              <div
                className="flip-face flip-face-back"
                data-testid="quote-card-back"
                style={{
                  borderTop: "6px solid #D9A441",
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
                    }}
                  >
                    <h3
                      style={{
                        margin: 0,
                        fontFamily: "var(--font-serif)",
                        fontSize: 18,
                        color: "#3B3128",
                      }}
                    >
                      折角背后 · {quotes.length} 位真实知乎同路人
                    </h3>

                    <button
                      type="button"
                      data-testid="flip-back-to-story-btn"
                      onClick={handleToggleFlip}
                      className="ghost-pill-btn"
                      style={{ fontWeight: 600, color: "#3B3128" }}
                    >
                      ↩ 合上折角
                    </button>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                      maxHeight: 380,
                      overflowY: "auto",
                    }}
                  >
                    {quotes.map((ev) => (
                      <div
                        key={ev.eventId}
                        style={{
                          padding: "13px 15px",
                          borderRadius: 13,
                          background: "#FFFDF8",
                          border: "1px solid #E5DBC7",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 8,
                            marginBottom: 6,
                            fontSize: 12.5,
                          }}
                        >
                          <span>
                            <strong>{ensureEventAuthorDisplay(ev)}</strong>
                            {ev.authorBadge && (
                              <span style={{ color: "#8E7E6E" }}> · {ev.authorBadge}</span>
                            )}
                          </span>
                          <span style={{ color: "#9C6514", fontWeight: 700 }}>
                            {ev.votes} 赞
                          </span>
                        </div>

                        <blockquote
                          style={{
                            margin: "0 0 8px",
                            paddingLeft: 11,
                            borderLeft: "2.5px solid #D9A441",
                            fontFamily: "var(--font-serif)",
                            fontSize: 14.5,
                            lineHeight: 1.68,
                            color: "#3B3128",
                            whiteSpace: "pre-line",
                          }}
                        >
                          “{ev.quote}”
                        </blockquote>

                        <div style={{ textAlign: "right", fontSize: 12 }}>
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
                            查看知乎原回答 ↗
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

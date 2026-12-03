import React, { useEffect, useMemo, useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import { resolveKanshanMoodSticker, toCanonicalSceneTag } from "../lib/artRegistry";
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
  <svg width="46" height="46" viewBox="0 0 56 56" fill="none" aria-hidden="true">
    <circle cx="28" cy="28" r="26" fill="#FFFDF8" stroke="#E5DBC7" strokeWidth="1.5" />
    <path
      d="M15 24L17 12L25 20Z"
      fill="#FFF7EB"
      stroke="#3B3128"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M41 24L39 12L31 20Z"
      fill="#FFF7EB"
      stroke="#3B3128"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <ellipse
      cx="28"
      cy="29"
      rx="13"
      ry="11"
      fill="#FFFFFF"
      stroke="#3B3128"
      strokeWidth="1.6"
    />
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
  character,
  useAltCharacter,
  onChoose,
  onRecordFlip,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [hoveredChoiceId, setHoveredChoiceId] = useState<string | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<StoryChoice | null>(null);

  useEffect(() => {
    setIsFlipped(false);
    setHoveredChoiceId(null);
    setSelectedChoice(null);
  }, [page.id, page.pageIndex]);

  const quotes = page.citedEvents;
  const featuredVotes =
    quotes.length > 0
      ? quotes
          .map((q) => `${q.votes}赞`)
          .slice(0, 2)
          .join(" / ")
      : "真实原话";

  const hoveredChoice = useMemo(
    () => page.choices.find((c) => c.id === hoveredChoiceId) ?? null,
    [page.choices, hoveredChoiceId],
  );

  // Live illustration preview on Left Page: hover previews immediately; click locks preview
  const displaySceneTag = useMemo(() => {
    const target = hoveredChoice ?? selectedChoice;
    if (target?.nextSceneTag) {
      return toCanonicalSceneTag(target.nextSceneTag);
    }
    return activeSceneTag;
  }, [hoveredChoice, selectedChoice, activeSceneTag]);

  // Subtle watercolor dot breath on Top Stamps (zero raw numbers)
  const previewDelta = useMemo(() => {
    const target = hoveredChoice ?? selectedChoice;
    return target ? target.stampDelta : null;
  }, [hoveredChoice, selectedChoice]);

  const handleToggleFlip = () => {
    playPageFlipSound();
    const next = !isFlipped;
    setIsFlipped(next);
    if (next && quotes.length > 0) {
      onRecordFlip(quotes.map((q) => q.eventId));
    }
  };

  const handleSelectChoice = (choice: StoryChoice) => {
    if (selectedChoice?.id !== choice.id) {
      playKanshanPopSound();
    }
    setSelectedChoice(choice);
  };

  const handleConfirmNextPage = () => {
    if (!selectedChoice) return;
    playPageFlipSound();
    onChoose(selectedChoice);
  };

  const stickerRel = selectedChoice
    ? resolveKanshanMoodSticker(selectedChoice.roastMood, useAltCharacter)
    : null;
  const isLastPage = page.pageIndex + 1 >= totalPages;

  return (
    <div
      className="ink-bloom-enter"
      style={{ display: "flex", flexDirection: "column", gap: 14 }}
    >
      {/* Quiet Picture-Book Header + 4 Serene Watercolor Stamps */}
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

        <StampHeader
          stamps={stamps}
          lastDelta={lastDelta}
          previewDelta={previewDelta}
          pulseTick={pulseTick}
        />
      </div>

      {/* Serene Two-Page Picture Book Spread */}
      <div className="book-spread" key={page.id}>
        {/* Left Page: Pure Live-Sketched Illustration + Quiet Cover Thread */}
        <div className="book-left-page" style={{ justifyContent: "space-between" }}>
          <AliveSketchScene
            sceneTag={displaySceneTag}
            height={335}
            playSketchSoundOnMount
            fastPreview={Boolean(hoveredChoice || selectedChoice)}
          />

          {userOpeningLine && (
            <div
              style={{
                padding: "9px 14px",
                borderLeft: "2.5px solid #D9A441",
                fontFamily: "var(--font-serif)",
                fontSize: 13.5,
                lineHeight: 1.6,
                color: "#6D5E50",
              }}
            >
              “{userOpeningLine}”
            </div>
          )}
        </div>

        {/* Right Page: Clean Narrative + Minimalist A/B Choices + Curled Corner Flip */}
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
                    data-testid="story-page-title"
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
                      margin: "0 0 22px",
                      fontFamily: "var(--font-serif)",
                      fontSize: 16,
                      lineHeight: 1.88,
                      color: "#3B3128",
                    }}
                  >
                    {page.narrative}
                  </p>

                  {/* Minimalist Two Choices (hover previews Left Page illustration; click selects & allows switching) */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
                    {page.choices.map((ch, idx) => {
                      const isSelected = selectedChoice?.id === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          data-testid={`choice-btn-${idx}`}
                          onClick={() => handleSelectChoice(ch)}
                          onMouseEnter={() => setHoveredChoiceId(ch.id)}
                          onMouseLeave={() =>
                            setHoveredChoiceId((cur) => (cur === ch.id ? null : cur))
                          }
                          onFocus={() => setHoveredChoiceId(ch.id)}
                          onBlur={() =>
                            setHoveredChoiceId((cur) => (cur === ch.id ? null : cur))
                          }
                          className={`choice-btn stance-${ch.stance}`}
                          style={{
                            borderColor: isSelected
                              ? ch.stance === "stay"
                                ? "#6E8CA0"
                                : "#D9A441"
                              : undefined,
                            background: isSelected
                              ? ch.stance === "stay"
                                ? "#EEF4F8"
                                : "#FDF5E4"
                              : undefined,
                            opacity: selectedChoice && !isSelected ? 0.68 : 1,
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

                  {/* Single Clean Liu Kanshan Reaction + Manual Next-Page Button */}
                  {selectedChoice && (
                    <div
                      className="ink-bloom-enter"
                      data-testid="kanshan-roast-bubble"
                      style={{
                        marginTop: 16,
                        padding: "12px 15px",
                        borderRadius: "16px 18px 16px 6px",
                        background: character.surfaceTint,
                        border: `1.5px solid ${character.borderTint}`,
                        boxShadow: "0 8px 22px rgba(59, 49, 40, 0.08)",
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
                            style={{ width: 46, height: 46, objectFit: "contain" }}
                          />
                        ) : (
                          <InlineRoastFox
                            mood={selectedChoice.roastMood}
                            scarfColor={character.scarfColor}
                          />
                        )}
                      </div>

                      <div
                        style={{
                          flex: 1,
                          fontFamily: "var(--font-serif)",
                          fontSize: 14.5,
                          lineHeight: 1.58,
                          color: "#3B3128",
                        }}
                      >
                        “{selectedChoice.kanshanRoast || page.kanshanComment}”
                      </div>

                      <button
                        type="button"
                        data-testid="roast-continue-btn"
                        onClick={handleConfirmNextPage}
                        className="amber-cta-btn"
                        style={{
                          flexShrink: 0,
                          padding: "8px 16px",
                          fontSize: 13.5,
                        }}
                      >
                        {isLastPage ? "看结局手账 →" : "下一页 →"}
                      </button>
                    </div>
                  )}
                </div>

                {/* Breathing Curled Page-Corner */}
                <div
                  style={{
                    marginTop: 22,
                    paddingTop: 14,
                    borderTop: "1px dashed #E6DCC8",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ fontSize: 12.5, color: "#8E7E6E" }}>
                    {page.kanshanComment}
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
                      maxHeight: 390,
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

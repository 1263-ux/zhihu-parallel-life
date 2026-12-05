import React, { useCallback, useEffect, useRef, useState } from "react";
import type { BlackSwanSpec, FateCardKind } from "../lib/parallelWorlds";
import { playCardStampSound } from "../lib/soundEngine";
import { ensureEventAuthorDisplay } from "../lib/v5Enricher";
import { useIsMobile } from "../lib/useIsMobile";
import type { StampValues } from "../types/domain";

interface FateEncounterModalProps {
  card: BlackSwanSpec;
  drawnCount: number;
  onResolve: (optionIdx: 0 | 1) => void;
}

const THEME_BY_KIND: Record<
  FateCardKind,
  {
    accent: string;
    accentSoft: string;
    borderOuter: string;
    cardBg: string;
    quoteBg: string;
    rightStampColor: string;
    leftStampColor: string;
    hintText: string;
  }
> = {
  crisis: {
    accent: "#B83B24",
    accentSoft: "rgba(184, 59, 36, 0.12)",
    borderOuter: "#D47A68",
    cardBg: "linear-gradient(180deg, #FFFDF9 0%, #FDF5F2 100%)",
    quoteBg: "rgba(250, 238, 234, 0.78)",
    rightStampColor: "#B83B24",
    leftStampColor: "#3A5F78",
    hintText: "⇆ 按住牌面左右拨动盖章 · 或直接点击下方应对",
  },
  windfall: {
    accent: "#B57614",
    accentSoft: "rgba(217, 164, 65, 0.16)",
    borderOuter: "#DFB464",
    cardBg: "linear-gradient(180deg, #FFFDF8 0%, #FBF3E2 100%)",
    quoteBg: "rgba(253, 245, 226, 0.85)",
    rightStampColor: "#B57614",
    leftStampColor: "#4F6B5A",
    hintText: "✨ 命运奇遇降临！左右拨动牌面落章抉择",
  },
  echo_letter: {
    accent: "#3F627A",
    accentSoft: "rgba(91, 124, 148, 0.15)",
    borderOuter: "#9AB2C4",
    cardBg: "linear-gradient(135deg, #F5F9FC 0%, #FFFDF8 52%, #FDF5E6 100%)",
    quoteBg: "rgba(238, 245, 250, 0.84)",
    rightStampColor: "#B57614",
    leftStampColor: "#3F627A",
    hintText: "📮 收到平行世界另一个你的来信 · 左右拨卡回应",
  },
};

const TAROT_FRONT_ART_BY_KIND: Record<FateCardKind, string> = {
  crisis: "./art/tarot-crisis.v6.jpg",
  windfall: "./art/tarot-windfall.v6.jpg",
  echo_letter: "./art/tarot-echo.v6.jpg",
};

const TAROT_BACK_ART = "./art/tarot-back.v6.jpg";

function formatDeltaChips(delta: StampValues): Array<{ label: string; val: number }> {
  return [
    { label: "底气", val: delta.savings },
    { label: "心气", val: delta.passion },
    { label: "时序", val: delta.timeline },
    { label: "退路", val: delta.fallback },
  ].filter((d) => d.val !== 0);
}

export const FateEncounterModal: React.FC<FateEncounterModalProps> = ({
  card,
  drawnCount,
  onResolve,
}) => {
  const theme = THEME_BY_KIND[card.kind];
  const isMobile = useIsMobile(560);
  const isUltraNarrow = useIsMobile(355);
  const [dragX, setDragX] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [hoverIdx, setHoverIdx] = useState<0 | 1 | null>(null);
  const [flyOutDir, setFlyOutDir] = useState<"right" | "left" | null>(null);
  const [isRevealed, setIsRevealed] = useState<boolean>(false);

  const startXRef = useRef<number>(0);
  const dragXRef = useRef<number>(0);
  const resolvingRef = useRef<boolean>(false);

  // Brief tactile tarot card-back reveal flip (340ms suspense -> flip to painted front)
  useEffect(() => {
    setIsRevealed(false);
    const timer = window.setTimeout(() => {
      setIsRevealed(true);
    }, 340);
    return () => window.clearTimeout(timer);
  }, [card.id]);

  const triggerResolve = useCallback(
    (idx: 0 | 1) => {
      if (resolvingRef.current) return;
      resolvingRef.current = true;
      playCardStampSound();
      setFlyOutDir(idx === 0 ? "right" : "left");
      window.setTimeout(() => {
        onResolve(idx);
      }, 210);
    },
    [onResolve],
  );

  // Reset state when card id changes
  useEffect(() => {
    resolvingRef.current = false;
    setDragX(0);
    dragXRef.current = 0;
    setIsDragging(false);
    setHoverIdx(null);
    setFlyOutDir(null);
  }, [card.id]);

  // Keyboard left/right arrow support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        triggerResolve(0);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        triggerResolve(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [triggerResolve]);

  const handlePointerDown = (e: React.PointerEvent) => {
    // Do not hijack clicks directly on buttons or links
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest("a")) return;
    setIsDragging(true);
    startXRef.current = e.clientX - dragXRef.current;
  };

  useEffect(() => {
    if (!isDragging) return;
    const onMove = (ev: PointerEvent) => {
      const next = Math.max(-165, Math.min(165, ev.clientX - startXRef.current));
      dragXRef.current = next;
      setDragX(next);
    };
    const onUp = () => {
      setIsDragging(false);
      const finalX = dragXRef.current;
      const threshold = isMobile ? 50 : 68;
      if (finalX >= threshold) {
        triggerResolve(0);
      } else if (finalX <= -threshold) {
        triggerResolve(1);
      } else {
        dragXRef.current = 0;
        setDragX(0);
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [isDragging, isMobile, triggerResolve]);

  const activePreviewIdx: 0 | 1 | null =
    flyOutDir === "right"
      ? 0
      : flyOutDir === "left"
        ? 1
        : dragX >= 22
          ? 0
          : dragX <= -22
            ? 1
            : hoverIdx;

  const rightStampOpacity =
    flyOutDir === "right"
      ? 1
      : dragX > 18
        ? Math.min(1, (dragX - 18) / 55)
        : hoverIdx === 0
          ? 0.82
          : 0;

  const leftStampOpacity =
    flyOutDir === "left"
      ? 1
      : dragX < -18
        ? Math.min(1, (-dragX - 18) / 55)
        : hoverIdx === 1
          ? 0.82
          : 0;

  const cardTransform =
    flyOutDir === "right"
      ? "translate3d(290px, -18px, 0) rotate(14deg) scale(0.96)"
      : flyOutDir === "left"
        ? "translate3d(-290px, -18px, 0) rotate(-14deg) scale(0.96)"
        : `translate3d(${(dragX * 0.72).toFixed(1)}px, ${(Math.abs(dragX) * -0.05).toFixed(1)}px, 0) rotate(${(dragX * 0.055).toFixed(2)}deg)`;

  const previewChips =
    activePreviewIdx !== null
      ? formatDeltaChips(card.options[activePreviewIdx].delta)
      : [];

  return (
    <div
      className="studio-modal-backdrop"
      data-testid="black-swan-modal"
      data-card-kind={card.kind}
      style={{
        perspective: 1200,
        padding: "16px 12px",
      }}
    >
      <style>{`
        @keyframes tarotFlipDealIn {
          0% {
            opacity: 0;
            transform: translateY(36px) rotateY(-68deg) rotateZ(-3deg) scale(0.86);
          }
          68% {
            opacity: 1;
            transform: translateY(-6px) rotateY(7deg) rotateZ(0.8deg) scale(1.02);
          }
          100% {
            opacity: 1;
            transform: translateY(0) rotateY(0deg) rotateZ(0deg) scale(1);
          }
        }
      `}</style>

      <div
        style={{
          animation: "tarotFlipDealIn 0.48s cubic-bezier(0.22, 1, 0.36, 1) both",
          transformStyle: "preserve-3d",
          width: "100%",
          maxWidth: 468,
          position: "relative",
        }}
      >
        {/* Hand-Painted Watercolor Tarot Backside Overlay (briefly shown during 3D deal flip) */}
        {!isRevealed && (
          <div
            onClick={() => setIsRevealed(true)}
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 20,
              borderRadius: "24px 26px 22px 24px",
              overflow: "hidden",
              border: `2px solid ${theme.borderOuter}`,
              boxShadow: "0 24px 60px rgba(32, 24, 18, 0.36)",
              background: "#FAF6EE",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <img
              src={TAROT_BACK_ART}
              alt="命运塔罗牌背"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          </div>
        )}

        {/* Physical Draggable Tarot Sketchbook Card */}
        <div
          data-testid="fate-tarot-card"
          onPointerDown={handlePointerDown}
          style={{
            position: "relative",
            background: theme.cardBg,
            borderRadius: isMobile ? "20px 22px 18px 20px" : "24px 26px 22px 24px",
            border: `2px solid ${theme.borderOuter}`,
            boxShadow:
              "0 4px 0 #f7efe0, 0 6px 0 #d5c6ae, 0 28px 68px rgba(32, 24, 18, 0.36)",
            padding: isMobile ? "12px 12px 14px" : "14px 16px 16px",
            userSelect: "none",
            touchAction: "pan-y",
            cursor: isDragging ? "grabbing" : "grab",
            transform: cardTransform,
            opacity: flyOutDir ? 0.15 : 1,
            transition: isDragging
              ? "none"
              : "transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease",
          }}
        >
          {/* Inner Tarot Ornamental Frame Line */}
          <div
            style={{
              position: "absolute",
              inset: 7,
              borderRadius: 19,
              border: `1px dashed ${theme.borderOuter}`,
              opacity: 0.55,
              pointerEvents: "none",
            }}
          />

          {/* Reigns-Style Wax Stamp Overlay (Right Choice = Option 0) */}
          <div
            style={{
              position: "absolute",
              top: 52,
              left: 22,
              zIndex: 8,
              padding: "5px 13px",
              borderRadius: 10,
              border: `2.5px solid ${theme.rightStampColor}`,
              background: "rgba(255, 253, 248, 0.94)",
              color: theme.rightStampColor,
              fontFamily: "var(--font-serif)",
              fontWeight: 900,
              fontSize: 15,
              letterSpacing: "0.06em",
              transform: "rotate(-11deg)",
              opacity: rightStampOpacity,
              pointerEvents: "none",
              transition: isDragging ? "none" : "opacity 0.18s ease",
              boxShadow: "0 6px 18px rgba(59, 49, 40, 0.14)",
            }}
          >
            {card.options[0].shortStamp}
          </div>

          {/* Reigns-Style Wax Stamp Overlay (Left Choice = Option 1) */}
          <div
            style={{
              position: "absolute",
              top: 52,
              right: 22,
              zIndex: 8,
              padding: "5px 13px",
              borderRadius: 10,
              border: `2.5px solid ${theme.leftStampColor}`,
              background: "rgba(255, 253, 248, 0.94)",
              color: theme.leftStampColor,
              fontFamily: "var(--font-serif)",
              fontWeight: 900,
              fontSize: 15,
              letterSpacing: "0.06em",
              transform: "rotate(11deg)",
              opacity: leftStampOpacity,
              pointerEvents: "none",
              transition: isDragging ? "none" : "opacity 0.18s ease",
              boxShadow: "0 6px 18px rgba(59, 49, 40, 0.14)",
            }}
          >
            {card.options[1].shortStamp}
          </div>

          {/* Card Top Header: Archetype Seal + Tarot Numeral */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              marginBottom: 9,
              position: "relative",
              zIndex: 2,
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "3px 11px",
                borderRadius: 999,
                background: theme.accentSoft,
                color: theme.accent,
                fontSize: 11.5,
                fontWeight: 800,
                fontFamily: "var(--font-serif)",
              }}
            >
              {card.badgeLabel}
            </span>

            <span
              style={{
                fontSize: 11.5,
                color: "#8B7965",
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                letterSpacing: "0.04em",
              }}
            >
              {card.tarotNumeral} · 第 {drawnCount} 张奇遇
            </span>
          </div>

          {/* Hand-Painted Watercolor Tarot Illustration Window */}
          <div
            style={{
              position: "relative",
              height: "clamp(124px, 21dvh, 176px)",
              borderRadius: "16px 16px 12px 12px",
              overflow: "hidden",
              border: `1px solid ${theme.borderOuter}`,
              marginBottom: isMobile ? 9 : 11,
              background: "#FAF6EE",
            }}
          >
            <img
              src={TAROT_FRONT_ART_BY_KIND[card.kind]}
              alt={card.badgeLabel}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "50% 42%",
                display: "block",
                mixBlendMode: "multiply",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                background:
                  "linear-gradient(180deg, rgba(250,246,238,0.08) 0%, rgba(250,246,238,0) 58%, rgba(250,246,238,0.52) 100%)",
              }}
            />

            {/* Live Stamp Delta Preview Bar inside bottom of vignette */}
            {previewChips.length > 0 && (
              <div
                style={{
                  position: "absolute",
                  left: 10,
                  right: 10,
                  bottom: 8,
                  display: "flex",
                  justifyContent: "center",
                  flexWrap: "wrap",
                  gap: 6,
                  zIndex: 4,
                }}
              >
                {previewChips.map((chip) => (
                  <span
                    key={chip.label}
                    style={{
                      padding: "2px 8px",
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 800,
                      background: "rgba(255, 253, 248, 0.94)",
                      color: chip.val > 0 ? "#2E6F4E" : "#B83B24",
                      border: `1px solid ${chip.val > 0 ? "rgba(46,111,78,0.4)" : "rgba(184,59,36,0.4)"}`,
                    }}
                  >
                    {chip.label} {chip.val > 0 ? `+${chip.val}` : chip.val}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Title & Second-Person Story Beat */}
          <h3
            style={{
              margin: "0 0 6px",
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(16.5px, 4.4vw, 18.5px)",
              lineHeight: 1.38,
              color: "#332920",
            }}
          >
            {card.title}
          </h3>

          <p
            style={{
              margin: "0 0 9px",
              fontFamily: "var(--font-serif)",
              fontSize: isMobile ? 13 : 13.5,
              lineHeight: 1.6,
              color: "#4D4034",
            }}
          >
            {card.description}
          </p>

          {/* Verbatim Zhihu Quote Anchor */}
          <blockquote
            style={{
              margin: "0 0 10px",
              padding: "8px 11px",
              borderRadius: 11,
              background: theme.quoteBg,
              borderLeft: `3px solid ${theme.accent}`,
              fontFamily: "var(--font-serif)",
              fontSize: isMobile ? 12 : 12.5,
              lineHeight: 1.52,
              color: "#3B3128",
            }}
          >
            <div>
              “{card.quote.quote.slice(0, 74)}
              {card.quote.quote.length > 74 ? "…" : ""}”
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 6,
                fontSize: 11,
                color: "#7E6E5E",
                marginTop: 4,
              }}
            >
              <span>
                —— 知乎亲历 @{ensureEventAuthorDisplay(card.quote)}（{card.quote.votes}赞）
              </span>
              <a
                href={card.quote.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: theme.accent, textDecoration: "none", fontWeight: 700, flexShrink: 0 }}
              >
                原答 ↗
              </a>
            </div>
          </blockquote>

          {/* Swipe Hint */}
          <div
            style={{
              textAlign: "center",
              fontSize: 11.5,
              color: "#8C7A68",
              marginBottom: 8,
              fontFamily: "var(--font-serif)",
            }}
          >
            {theme.hintText}
          </div>

          {/* Symmetric Left / Right Choice Cards (also clickable directly) */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isUltraNarrow ? "1fr" : "1fr 1fr",
              gap: isMobile ? 8 : 9,
            }}
          >
            {/* Left Swipe = Option 1 (稳守/兜底) */}
            <button
              type="button"
              data-testid="black-swan-opt-1"
              onMouseEnter={() => setHoverIdx(1)}
              onMouseLeave={() => setHoverIdx(null)}
              onClick={() => triggerResolve(1)}
              style={{
                appearance: "none",
                textAlign: "left",
                padding: "9px 11px",
                borderRadius: 13,
                border:
                  activePreviewIdx === 1
                    ? `1.5px solid ${theme.leftStampColor}`
                    : "1px solid #DFD3BC",
                background:
                  activePreviewIdx === 1
                    ? "rgba(235, 243, 249, 0.85)"
                    : "rgba(255, 253, 248, 0.92)",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                gap: 4,
                transition: "all 0.16s ease",
              }}
            >
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 800,
                  color: theme.leftStampColor,
                  fontFamily: "var(--font-serif)",
                }}
              >
                {card.options[1].shortStamp}
              </span>
              <span
                style={{
                  fontFamily: "var(--font-serif)",
                  fontWeight: 700,
                  fontSize: 13,
                  lineHeight: 1.42,
                  color: "#332920",
                }}
              >
                {card.options[1].label}
              </span>
              <span style={{ fontSize: 11, color: "#786858", lineHeight: 1.35 }}>
                {card.options[1].subtext}
              </span>
            </button>

            {/* Right Swipe = Option 0 (破局/接住) */}
            <button
              type="button"
              data-testid="black-swan-opt-0"
              onMouseEnter={() => setHoverIdx(0)}
              onMouseLeave={() => setHoverIdx(null)}
              onClick={() => triggerResolve(0)}
              style={{
                appearance: "none",
                textAlign: "left",
                padding: "9px 11px",
                borderRadius: 13,
                border:
                  activePreviewIdx === 0
                    ? `1.5px solid ${theme.rightStampColor}`
                    : "1px solid #DFD3BC",
                background:
                  activePreviewIdx === 0
                    ? "rgba(253, 244, 224, 0.90)"
                    : "rgba(255, 253, 248, 0.92)",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                gap: 4,
                transition: "all 0.16s ease",
              }}
            >
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 800,
                  color: theme.rightStampColor,
                  fontFamily: "var(--font-serif)",
                }}
              >
                {card.options[0].shortStamp}
              </span>
              <span
                style={{
                  fontFamily: "var(--font-serif)",
                  fontWeight: 700,
                  fontSize: 13,
                  lineHeight: 1.42,
                  color: "#332920",
                }}
              >
                {card.options[0].label}
              </span>
              <span style={{ fontSize: 11, color: "#786858", lineHeight: 1.35 }}>
                {card.options[0].subtext}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

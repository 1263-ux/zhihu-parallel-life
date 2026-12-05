import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import {
  type PeerTelemetryPageStat,
  recordChoiceTelemetryApi,
} from "../lib/api";
import {
  type ProtagonistGender,
  resolveKanshanMoodSticker,
  resolveTopicActImage,
} from "../lib/artRegistry";
import {
  type ParallelActBundle,
  getParallelActBundle,
} from "../lib/parallelWorlds";
import {
  playKanshanPopSound,
  playPageFlipSound,
  stopSplitSoundscape,
  updateSplitSoundscape,
} from "../lib/soundEngine";
import { ensureEventAuthorDisplay } from "../lib/v5Enricher";
import { useIsMobile } from "../lib/useIsMobile";
import type {
  ChoiceRecord,
  StampValues,
  StoryChoice,
  StoryGraph,
  StoryPage,
  TopicPack,
} from "../types/domain";
import { StampHeader } from "./StampHeader";
import { TimelineTreeBar } from "./TimelineTreeBar";
import {
  IconCompass,
  IconLeaf,
  IconQuoteHigh,
  IconRain,
  IconSliceKind,
  IconSplit,
} from "./v7/LineIcons";

interface StorySpreadProps {
  pack: TopicPack;
  storyGraph: StoryGraph;
  topicTitle: string;
  userOpeningLine: string;
  sourceNotice?: string;
  gender?: ProtagonistGender;
  page: StoryPage;
  activeSceneTag: string;
  totalPages: number;
  stamps: StampValues;
  lastDelta: StampValues | null;
  pulseTick: number;
  history: ChoiceRecord[];
  unlockedCodexIds: string[];
  remainingFateCards: number;
  fateCardEcho: { badge: string; kanshanLine: string } | null;
  character: CompanionCharacterConfig;
  useAltCharacter: boolean;
  onChoose: (choice: StoryChoice) => void;
  onDrawManualCard: () => void;
  onOpenParallelChat?: () => void;
  onOpenForecast?: () => void;
  onRewindToAct: (targetActIndex: number) => void;
  onRecordFlip: (eventIds: string[]) => void;
}

export const StorySpread: React.FC<StorySpreadProps> = ({
  pack,
  storyGraph,
  topicTitle,
  sourceNotice,
  gender = "she",
  page,
  totalPages,
  stamps,
  lastDelta,
  pulseTick,
  history,
  unlockedCodexIds,
  remainingFateCards,
  fateCardEcho,
  character,
  useAltCharacter,
  onChoose,
  onDrawManualCard,
  onOpenParallelChat,
  onOpenForecast,
  onRewindToAct,
  onRecordFlip,
}) => {
  // splitPct = percentage width of Left Cold-Blue (Stay) world [18..82].
  // Pulling RIGHT (splitPct -> 76) chooses Left Stay World.
  // Pulling LEFT  (splitPct -> 24) chooses Right Go World.
  const [splitPct, setSplitPct] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [lockedSide, setLockedSide] = useState<"stay" | "go" | null>(null);
  const [peerStat, setPeerStat] = useState<PeerTelemetryPageStat | null>(null);
  const [sliceOpen, setSliceOpen] = useState<boolean>(false);
  const isMobile = useIsMobile(768);

  const pronoun = gender === "he" ? "他" : "她";
  const stayGenderArt = `./${resolveTopicActImage(pack.topic.id, "stay", page.pageIndex, gender)}`;
  const goGenderArt = `./${resolveTopicActImage(pack.topic.id, "go", page.pageIndex, gender)}`;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const kanshanBubbleRef = useRef<HTMLDivElement | null>(null);
  const splitPctRef = useRef<number>(50);
  const userInteractedRef = useRef<boolean>(false);
  const suppressNextPaneClickRef = useRef<boolean>(false);

  const bundle: ParallelActBundle = useMemo(
    () => getParallelActBundle(pack, storyGraph, page.pageIndex),
    [pack, storyGraph, page.pageIndex],
  );

  // Reset split divider to 50/50 at the start of each act, and record both showdown quotes as seen
  useEffect(() => {
    setSplitPct(50);
    splitPctRef.current = 50;
    setIsDragging(false);
    setLockedSide(null);
    setPeerStat(null);
    setSliceOpen(false);
    stopSplitSoundscape();
    onRecordFlip([bundle.staySide.quote.eventId, bundle.goSide.quote.eventId]);
    if (typeof window !== "undefined" && window.scrollY > 140) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [page.pageIndex, page.id, bundle.staySide.quote.eventId, bundle.goSide.quote.eventId, onRecordFlip]);

  // Subtle one-time Act 1 divider breath nudge (50 -> 44 -> 56 -> 50) so users immediately discover dragging
  useEffect(() => {
    if (page.pageIndex !== 0 || userInteractedRef.current) return;
    const t1 = window.setTimeout(() => {
      if (!userInteractedRef.current) setSplitPct(44);
    }, 550);
    const t2 = window.setTimeout(() => {
      if (!userInteractedRef.current) setSplitPct(56);
    }, 1050);
    const t3 = window.setTimeout(() => {
      if (!userInteractedRef.current) setSplitPct(50);
    }, 1550);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [page.pageIndex, page.id]);

  useEffect(() => {
    return () => {
      stopSplitSoundscape();
    };
  }, []);

  const lockToSide = useCallback(
    (side: "stay" | "go") => {
      userInteractedRef.current = true;
      stopSplitSoundscape();
      playKanshanPopSound();
      setLockedSide(side);
      const targetPct = side === "stay" ? 76 : 24;
      setSplitPct(targetPct);
      splitPctRef.current = targetPct;

      void recordChoiceTelemetryApi({
        topicId: pack.topic.id,
        pageIndex: page.pageIndex,
        stance: side,
      }).then((snap) => {
        if (snap?.currentPage) {
          setPeerStat(snap.currentPage);
        }
      });
    },
    [pack.topic.id, page.pageIndex],
  );

  const handleResetSplit = useCallback(() => {
    stopSplitSoundscape();
    playPageFlipSound();
    setLockedSide(null);
    setSplitPct(50);
    splitPctRef.current = 50;
  }, []);

  // Pointer drag lifecycle on the Fate Split Divider
  const handleDividerPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    userInteractedRef.current = true;
    setIsDragging(true);
    setLockedSide(null);
    updateSplitSoundscape(splitPctRef.current / 100);
  };

  // Mobile full-stage horizontal swipe detection (preserves vertical page scroll & tap-to-lock)
  const handleStagePointerDown = (e: React.PointerEvent) => {
    if (!isMobile || e.pointerType === "mouse") return;
    const target = e.target as HTMLElement | null;
    if (
      target?.closest('[data-testid="fate-divider-handle"]') ||
      target?.closest("button") ||
      target?.closest("a")
    ) {
      return;
    }
    const startX = e.clientX;
    const startY = e.clientY;

    const cleanup = () => {
      window.removeEventListener("pointermove", onProbeMove);
      window.removeEventListener("pointerup", cleanup);
      window.removeEventListener("pointercancel", cleanup);
    };

    const onProbeMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
        cleanup();
        return;
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        cleanup();
        suppressNextPaneClickRef.current = true;
        userInteractedRef.current = true;
        const rect = stageRef.current?.getBoundingClientRect();
        if (rect && rect.width > 0) {
          const rawPct = ((ev.clientX - rect.left) / rect.width) * 100;
          const clamped = Math.max(18, Math.min(82, rawPct));
          splitPctRef.current = clamped;
          setSplitPct(clamped);
        }
        setLockedSide(null);
        setIsDragging(true);
        updateSplitSoundscape(splitPctRef.current / 100);
      }
    };

    window.addEventListener("pointermove", onProbeMove);
    window.addEventListener("pointerup", cleanup);
    window.addEventListener("pointercancel", cleanup);
  };

  useEffect(() => {
    if (!isDragging) return;

    const onMove = (ev: PointerEvent) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const rawPct = ((ev.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.max(18, Math.min(82, rawPct));
      splitPctRef.current = clamped;
      setSplitPct(clamped);
      updateSplitSoundscape(clamped / 100);
    };

    const onUp = () => {
      setIsDragging(false);
      stopSplitSoundscape();
      const finalPct = splitPctRef.current;
      const stayThresh = isMobile ? 57 : 60;
      const goThresh = isMobile ? 43 : 40;
      if (finalPct >= stayThresh) {
        lockToSide("stay");
      } else if (finalPct <= goThresh) {
        lockToSide("go");
      } else {
        setSplitPct(50);
        splitPctRef.current = 50;
      }
      window.setTimeout(() => {
        suppressNextPaneClickRef.current = false;
      }, 80);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [isDragging, isMobile, lockToSide]);

  useEffect(() => {
    if (!isMobile || !lockedSide) return;
    const timer = window.setTimeout(() => {
      kanshanBubbleRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [isMobile, lockedSide]);

  const lockedChoice: StoryChoice | null =
    lockedSide === "stay"
      ? bundle.staySide.choice
      : lockedSide === "go"
        ? bundle.goSide.choice
        : null;

  // Live stamp preview while dragging or when locked
  const previewDelta: StampValues | null = useMemo(() => {
    if (lockedChoice) return lockedChoice.stampDelta;
    if (splitPct >= 56) return bundle.staySide.choice.stampDelta;
    if (splitPct <= 44) return bundle.goSide.choice.stampDelta;
    return null;
  }, [lockedChoice, splitPct, bundle.staySide.choice, bundle.goSide.choice]);

  const handleConfirmNextAct = useCallback(() => {
    if (!lockedChoice) return;
    stopSplitSoundscape();
    playPageFlipSound();
    onChoose(lockedChoice);
  }, [lockedChoice, onChoose]);

  // Global keyboard shortcuts (← / → to pick side, Esc to reset, Enter to advance when locked)
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (document.querySelector('[data-testid="black-swan-modal"], .studio-modal-backdrop')) {
        return;
      }
      if (ev.key === "ArrowLeft") {
        ev.preventDefault();
        lockToSide("go");
      } else if (ev.key === "ArrowRight") {
        ev.preventDefault();
        lockToSide("stay");
      } else if (ev.key === "Escape" && lockedSide) {
        ev.preventDefault();
        handleResetSplit();
      } else if (ev.key === "Enter" && lockedChoice) {
        ev.preventDefault();
        handleConfirmNextAct();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lockToSide, lockedSide, lockedChoice, handleResetSplit, handleConfirmNextAct]);

  const stickerRel = lockedChoice
    ? resolveKanshanMoodSticker(lockedChoice.roastMood, useAltCharacter)
    : null;

  const isLastPage = page.pageIndex + 1 >= totalPages;
  const stayMisted = lockedSide === "go";
  const goMisted = lockedSide === "stay";

  const dividerHint = isDragging
    ? splitPct >= (isMobile ? 57 : 60)
      ? isMobile
        ? "← 松手押注留守"
        : "← 松手确认：押注「留守的你」"
      : splitPct <= (isMobile ? 43 : 40)
        ? isMobile
          ? "松手押注出发 →"
          : "松手确认：押注「出发的你」 →"
        : isMobile
          ? "⇆ 继续左右滑动"
          : "⇆ 继续向左或向右拉动分割线"
    : lockedSide
      ? "⇄ 可继续拖动改选"
      : isMobile
        ? "⇆ 左右滑动裂缝或点下方卡片抉择"
        : "⇆ 拖动命运分割线做抉择";

  return (
    <div
      className="ink-bloom-enter"
      style={{ display: "flex", flexDirection: "column", gap: isMobile ? 10 : 12 }}
    >
      {/* 1. Top Header + 4 Stamps */}
      <div
        style={{
          background: "rgba(255, 253, 248, 0.90)",
          border: "1px solid var(--paper-border)",
          borderRadius: "18px 20px 17px 19px",
          padding: isMobile ? "10px 12px" : "11px 18px",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span
              data-testid="story-page-title"
              style={{
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                fontSize: isMobile ? 15 : 16,
                color: "#3B3128",
              }}
            >
              《{topicTitle}》 · {bundle.yearLabel}
            </span>
            <span style={{ fontSize: 12, color: "#8E7E6E", fontFamily: "var(--font-serif)" }}>
              第 {page.pageIndex + 1} / {totalPages} 幕
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: isMobile ? 6 : 10,
              flexWrap: "wrap",
              width: isMobile ? "100%" : undefined,
            }}
          >
            {(!isMobile || sourceNotice) && (
              <span style={{ fontSize: 11.5, color: "#6D5E50", flexShrink: 0 }}>
                {sourceNotice || "冷暖双生时间线同步存活 · 拉动中间分割线听两界回声"}
              </span>
            )}

            {remainingFateCards > 0 && (
              <button
                type="button"
                data-testid="draw-fate-card-btn"
                onClick={onDrawManualCard}
                style={{
                  appearance: "none",
                  border: "1px solid #C88D32",
                  background: "linear-gradient(135deg, #FFFDF8 0%, #FDF2DA 100%)",
                  color: "#8B5710",
                  borderRadius: 999,
                  padding: "4px 11px",
                  fontSize: 11.5,
                  fontFamily: "var(--font-serif)",
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(200, 141, 50, 0.16)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                }}
              >
                <IconQuoteHigh size={12} />
                <span>抽奇遇塔罗（余 {remainingFateCards}）</span>
              </button>
            )}

            {onOpenParallelChat && (
              <button
                type="button"
                data-testid="open-parallel-chat-btn"
                onClick={onOpenParallelChat}
                style={{
                  appearance: "none",
                  border: "1px solid #6E8CA0",
                  background: "rgba(238, 245, 250, 0.92)",
                  color: "#2C485E",
                  borderRadius: 999,
                  padding: "4px 11px",
                  fontSize: 11.5,
                  fontFamily: "var(--font-serif)",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                }}
              >
                <IconSliceKind kind="chat" size={12} />
                <span>连线 3 年后自己</span>
              </button>
            )}

            {onOpenForecast && (
              <button
                type="button"
                data-testid="open-forecast-btn"
                onClick={onOpenForecast}
                style={{
                  appearance: "none",
                  border: "1px solid #CBBCA6",
                  background: "#FFFDF8",
                  color: "#5C4D3E",
                  borderRadius: 999,
                  padding: "4px 10px",
                  fontSize: 11.5,
                  fontFamily: "var(--font-serif)",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                }}
              >
                <IconCompass size={12} />
                <span>5 年推演</span>
              </button>
            )}

            {page.realitySlice && (
              <button
                type="button"
                data-testid="toggle-reality-slice-btn"
                onClick={() => setSliceOpen((v) => !v)}
                style={{
                  appearance: "none",
                  border: sliceOpen ? "1px solid #B8791E" : "1px solid #D8C9B2",
                  background: sliceOpen ? "#FDF4DF" : "#FFFDF8",
                  color: "#6A4E27",
                  borderRadius: 999,
                  padding: "4px 10px",
                  fontSize: 11.5,
                  fontFamily: "var(--font-serif)",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                }}
              >
                <IconSliceKind kind={page.realitySlice.kind} size={12} />
                <span>生活切片 · {page.realitySlice.sender}</span>
              </button>
            )}
          </div>
        </div>

        <StampHeader
          stamps={stamps}
          lastDelta={lastDelta}
          previewDelta={previewDelta}
          pulseTick={pulseTick}
        />

        {sliceOpen && page.realitySlice && (
          <div
            className="ink-bloom-enter"
            data-testid="reality-slice-card"
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 8,
              padding: "8px 11px",
              borderRadius: 11,
              background: "rgba(255, 252, 244, 0.96)",
              border: "1px solid #DFCCA8",
              fontSize: 12.5,
              fontFamily: "var(--font-serif)",
              color: "#4A3B2C",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6, flex: 1, minWidth: 0 }}>
              <span
                style={{
                  padding: "1px 8px",
                  borderRadius: 999,
                  background: "#FAF1DC",
                  border: "1px solid #DEC48E",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#8A5612",
                  whiteSpace: "nowrap",
                }}
              >
                {page.realitySlice.sender} · {page.realitySlice.timestamp}
              </span>
              <span style={{ lineHeight: 1.5 }}>{page.realitySlice.body}</span>
            </div>
            <button
              type="button"
              onClick={() => setSliceOpen(false)}
              style={{
                appearance: "none",
                border: "none",
                background: "transparent",
                color: "#8E7E6E",
                fontSize: 11.5,
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              收起
            </button>
          </div>
        )}

        {fateCardEcho && (
          <div
            data-testid="fate-card-echo-banner"
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 6,
              padding: "6px 11px",
              borderRadius: 10,
              background: "rgba(253, 245, 228, 0.85)",
              border: "1px dashed #D9B46E",
              fontSize: 12,
              fontFamily: "var(--font-serif)",
              color: "#57432C",
            }}
          >
            <span
              style={{
                padding: "1px 7px",
                borderRadius: 999,
                background: "#FFFDF8",
                border: "1px solid #DEC48E",
                fontWeight: 800,
                fontSize: 11,
                color: "#8B5710",
                whiteSpace: "nowrap",
              }}
            >
              {fateCardEcho.badge}
            </span>
            <span>
              <strong>{character.name}：</strong>“{fateCardEcho.kanshanLine}”
            </span>
          </div>
        )}
      </div>

      {/* 2. Simultaneous Parallel-World Contrast Ribbon (刺眼同日对照) */}
      <div
        className="parallel-contrast-ticker"
        data-testid="parallel-contrast-ticker"
        style={{
          background:
            "linear-gradient(90deg, rgba(226, 237, 246, 0.92) 0%, rgba(255, 253, 248, 0.96) 50%, rgba(253, 243, 221, 0.92) 100%)",
          border: "1px solid #DFD3BC",
          borderRadius: 14,
          padding: "8px 16px",
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          alignItems: "center",
          gap: 12,
          fontSize: 12.5,
          fontFamily: "var(--font-serif)",
        }}
      >
        <div
          style={{
            color: "#2E4C63",
            fontWeight: lockedSide === "stay" ? 700 : 500,
            opacity: stayMisted ? 0.78 : 1,
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <IconRain size={14} color="#4B6E87" />
          <span>{bundle.parallelTicker.stayBeat}</span>
        </div>
        <span className="ticker-sep" style={{ color: "#C8B89E", fontWeight: 700 }}>｜</span>
        <div
          style={{
            color: "#8A5612",
            textAlign: "right",
            fontWeight: lockedSide === "go" ? 700 : 500,
            opacity: goMisted ? 0.78 : 1,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 6,
          }}
        >
          <span>{bundle.parallelTicker.goBeat}</span>
          <IconLeaf size={14} color="#B8791E" />
        </div>
      </div>

      {/* 3. HERO FATE SPLIT-SCREEN STAGE (Left Cold-Blue Stay vs Right Warm-Gold Go) */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        className="fate-split-stage-box"
        data-testid="fate-split-stage"
        style={{
          position: "relative",
          width: "100%",
          height: 472,
          borderRadius: "22px 24px 20px 20px",
          border: "1.5px solid #DFD3BC",
          overflow: "hidden",
          display: "flex",
          userSelect: "none",
          touchAction: "pan-y",
          boxShadow:
            "0 3px 0 #f7f0e2, 0 4px 0 #dcd0bc, 0 7px 0 #f2e9d8, 0 8px 0 #d4c7b0, 0 24px 54px rgba(59, 49, 40, 0.13)",
          background: "#FAF6EE",
        }}
      >
        {/* ================= LEFT PANE: COLD-BLUE RAIN WORLD (留守的你) ================= */}
        <div
          data-testid="split-pane-stay"
          onClick={() => {
            if (suppressNextPaneClickRef.current) {
              suppressNextPaneClickRef.current = false;
              return;
            }
            if (!isDragging && lockedSide !== "stay") lockToSide("stay");
          }}
          style={{
            position: "relative",
            width: `${splitPct}%`,
            height: "100%",
            overflow: "hidden",
            cursor: lockedSide === "stay" ? "default" : "pointer",
            transition: isDragging
              ? "none"
              : "width 0.44s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease, filter 0.35s ease",
            background: "linear-gradient(180deg, #E3EDF5 0%, #F4F7FA 100%)",
            filter: stayMisted ? "saturate(0.68) contrast(0.94)" : "none",
          }}
        >
          {/* Unified Gender-Aware Act Art */}
          <div style={{ position: "absolute", inset: 0 }}>
            <img
              key={stayGenderArt}
              src={stayGenderArt}
              alt={`留守的${pronoun}`}
              className="flow-media-kenburns"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          </div>

          {/* Cold-Blue Watercolor Mood Wash */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              background: stayMisted
                ? "linear-gradient(180deg, rgba(216, 228, 238, 0.56) 0%, rgba(232, 240, 246, 0.76) 100%)"
                : isMobile
                  ? "linear-gradient(180deg, rgba(32, 54, 74, 0.22) 0%, rgba(250, 246, 238, 0.02) 55%, rgba(24, 38, 52, 0.46) 100%)"
                  : "linear-gradient(180deg, rgba(48, 78, 104, 0.12) 0%, rgba(250, 246, 238, 0.04) 45%, rgba(236, 243, 248, 0.92) 100%)",
            }}
          />

          {/* Top-Left World Badge */}
          <div
            style={{
              position: "absolute",
              top: isMobile ? 10 : 12,
              left: isMobile ? 10 : 12,
              right: isMobile ? 18 : 16,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 6,
              zIndex: 3,
            }}
          >
            <span
              style={{
                background: lockedSide === "stay" && isMobile ? "#35556C" : "rgba(255, 253, 248, 0.92)",
                border: "1px solid rgba(110, 140, 160, 0.55)",
                color: lockedSide === "stay" && isMobile ? "#FFFDF8" : "#2C485E",
                padding: isMobile ? "2px 9px" : "3px 10px",
                borderRadius: 999,
                fontSize: isMobile ? 11 : 11.5,
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              {isMobile
                ? lockedSide === "stay"
                  ? `✓ 留守主线 · ${pronoun}`
                  : stayMisted
                    ? `平行留守`
                    : `留守 · ${pronoun}`
                : stayMisted
                  ? `平行留守线 · 另一个${pronoun}`
                  : `${bundle.staySide.badge} · ${pronoun}`}
            </span>

            {!isMobile && !stayMisted && splitPct >= 38 && (
              <button
                type="button"
                data-testid="choice-btn-1"
                onClick={(e) => {
                  e.stopPropagation();
                  lockToSide("stay");
                }}
                style={{
                  appearance: "none",
                  border: "1px solid #5B7C94",
                  background: lockedSide === "stay" ? "#35556C" : "rgba(255, 253, 248, 0.92)",
                  color: lockedSide === "stay" ? "#FFFDF8" : "#2C485E",
                  borderRadius: 999,
                  padding: "3px 10px",
                  fontSize: 11.5,
                  fontFamily: "var(--font-serif)",
                  fontWeight: 700,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {lockedSide === "stay" ? "✓ 已押注留守世界" : "拉向此侧 · 押注留守"}
              </button>
            )}
          </div>

          {/* Bottom-Left Choice + High/Low-Vote Showdown Card (Desktop inside pane; Mobile rendered in full-width deck below) */}
          {!isMobile &&
            (stayMisted ? (
              <div
                style={{
                  position: "absolute",
                  left: 12,
                  right: 12,
                  bottom: 14,
                  padding: "10px 12px",
                  borderRadius: 12,
                  background: "rgba(244, 248, 252, 0.88)",
                  border: "1px dashed rgba(110, 140, 160, 0.55)",
                  fontSize: 12,
                  lineHeight: 1.5,
                  color: "#3A5468",
                  fontFamily: "var(--font-serif)",
                  zIndex: 3,
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: 3 }}>
                  未选的另一个{pronoun}（留守）：
                </div>
                <div>{bundle.parallelTicker.stayBeat}</div>
              </div>
            ) : (
              splitPct >= 34 && (
                <div
                  className="split-choice-card"
                  style={{
                    position: "absolute",
                    left: 16,
                    right: 22,
                    bottom: 14,
                    padding: "12px 14px",
                    borderRadius: 15,
                    background: "rgba(255, 253, 248, 0.93)",
                    border: "1px solid rgba(110, 140, 160, 0.48)",
                    boxShadow: "0 8px 24px rgba(44, 72, 94, 0.10)",
                    zIndex: 3,
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  <div
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontWeight: 700,
                      fontSize: 15,
                      color: "#263B4D",
                    }}
                  >
                    {bundle.staySide.choice.label}
                  </div>

                  {/* Verbatim Zhihu Showdown Quote (Left) */}
                  <div
                    data-testid="showdown-quote-stay"
                    style={{
                      padding: "7px 10px",
                      borderRadius: 10,
                      background: "rgba(235, 243, 249, 0.72)",
                      borderLeft: "3px solid #5B7C94",
                      fontSize: 12.5,
                      lineHeight: 1.52,
                      color: "#2F3E4B",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 6,
                        fontSize: 11,
                        marginBottom: 3,
                        color: "#48687D",
                        fontWeight: 700,
                      }}
                    >
                      <span>
                        {bundle.staySide.quoteRoleLabel} · @
                        {ensureEventAuthorDisplay(bundle.staySide.quote)}
                      </span>
                      <a
                        href={bundle.staySide.quote.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        style={{ color: "#4A7298", textDecoration: "none" }}
                      >
                        原答 ↗
                      </a>
                    </div>
                    <div style={{ fontFamily: "var(--font-serif)" }}>
                      “{bundle.staySide.quote.quote.slice(0, 62)}
                      {bundle.staySide.quote.quote.length > 62 ? "…" : ""}”
                    </div>
                  </div>
                </div>
              )
            ))}

          {isMobile && splitPct >= 34 && (
            <div
              style={{
                position: "absolute",
                left: 10,
                right: 18,
                bottom: 10,
                zIndex: 3,
                pointerEvents: "none",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  maxWidth: "100%",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  fontSize: 11,
                  fontFamily: "var(--font-serif)",
                  color: "#FFFDF8",
                  background: "rgba(28, 44, 60, 0.68)",
                  backdropFilter: "blur(6px)",
                  padding: "3px 8px",
                  borderRadius: 8,
                }}
              >
                {bundle.staySide.choice.label}
              </span>
            </div>
          )}
        </div>

        {/* ================= RIGHT PANE: WARM-GOLD GINKGO WORLD (出发的你) ================= */}
        <div
          data-testid="split-pane-go"
          onClick={() => {
            if (suppressNextPaneClickRef.current) {
              suppressNextPaneClickRef.current = false;
              return;
            }
            if (!isDragging && lockedSide !== "go") lockToSide("go");
          }}
          style={{
            position: "relative",
            width: `${100 - splitPct}%`,
            height: "100%",
            overflow: "hidden",
            cursor: lockedSide === "go" ? "default" : "pointer",
            transition: isDragging
              ? "none"
              : "width 0.44s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease, filter 0.35s ease",
            background: "linear-gradient(180deg, #FBF1DC 0%, #FFFDF8 100%)",
            filter: goMisted ? "saturate(0.68) contrast(0.94)" : "none",
          }}
        >
          {/* Unified Gender-Aware Act Art */}
          <div style={{ position: "absolute", inset: 0 }}>
            <img
              key={goGenderArt}
              src={goGenderArt}
              alt={`出发的${pronoun}`}
              className="flow-media-kenburns"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          </div>

          {/* Warm-Gold Watercolor Mood Wash */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              background: goMisted
                ? "linear-gradient(180deg, rgba(246, 236, 216, 0.58) 0%, rgba(250, 244, 232, 0.78) 100%)"
                : isMobile
                  ? "linear-gradient(180deg, rgba(92, 62, 18, 0.20) 0%, rgba(250, 246, 238, 0.02) 55%, rgba(56, 38, 16, 0.48) 100%)"
                  : "linear-gradient(180deg, rgba(217, 164, 65, 0.13) 0%, rgba(250, 246, 238, 0.04) 45%, rgba(253, 246, 232, 0.92) 100%)",
            }}
          />

          {/* Top-Right World Badge */}
          <div
            style={{
              position: "absolute",
              top: isMobile ? 10 : 12,
              left: isMobile ? 18 : 16,
              right: isMobile ? 10 : 12,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap-reverse",
              gap: 6,
              zIndex: 3,
            }}
          >
            {!isMobile && !goMisted && 100 - splitPct >= 38 ? (
              <button
                type="button"
                data-testid="choice-btn-0"
                onClick={(e) => {
                  e.stopPropagation();
                  lockToSide("go");
                }}
                style={{
                  appearance: "none",
                  border: "1px solid #C88D32",
                  background: lockedSide === "go" ? "#B8791E" : "rgba(255, 253, 248, 0.92)",
                  color: lockedSide === "go" ? "#FFFDF8" : "#7C4D0E",
                  borderRadius: 999,
                  padding: "3px 10px",
                  fontSize: 11.5,
                  fontFamily: "var(--font-serif)",
                  fontWeight: 700,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {lockedSide === "go" ? "✓ 已押注出发世界" : "拉向此侧 · 押注出发"}
              </button>
            ) : (
              <span />
            )}

            <span
              style={{
                background: lockedSide === "go" && isMobile ? "#B8791E" : "rgba(255, 253, 248, 0.92)",
                border: "1px solid rgba(217, 164, 65, 0.65)",
                color: lockedSide === "go" && isMobile ? "#FFFDF8" : "#7C4D0E",
                padding: isMobile ? "2px 9px" : "3px 10px",
                borderRadius: 999,
                fontSize: isMobile ? 11 : 11.5,
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              {isMobile
                ? lockedSide === "go"
                  ? `✓ 出发主线 · ${pronoun}`
                  : goMisted
                    ? `平行出发`
                    : `出发 · ${pronoun}`
                : goMisted
                  ? `平行出发线 · 另一个${pronoun}`
                  : `${bundle.goSide.badge} · ${pronoun}`}
            </span>
          </div>

          {/* Bottom-Right Choice + High/Low-Vote Showdown Card (Desktop inside pane; Mobile rendered in full-width deck below) */}
          {!isMobile &&
            (goMisted ? (
              <div
                style={{
                  position: "absolute",
                  left: 12,
                  right: 12,
                  bottom: 14,
                  padding: "10px 12px",
                  borderRadius: 12,
                  background: "rgba(253, 248, 238, 0.88)",
                  border: "1px dashed rgba(217, 164, 65, 0.6)",
                  fontSize: 12,
                  lineHeight: 1.5,
                  color: "#78531E",
                  fontFamily: "var(--font-serif)",
                  zIndex: 3,
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: 3 }}>
                  未选的另一个{pronoun}（出发）：
                </div>
                <div>{bundle.parallelTicker.goBeat}</div>
              </div>
            ) : (
              100 - splitPct >= 34 && (
                <div
                  className="split-choice-card"
                  style={{
                    position: "absolute",
                    left: 22,
                    right: 16,
                    bottom: 14,
                    padding: "12px 14px",
                    borderRadius: 15,
                    background: "rgba(255, 253, 248, 0.93)",
                    border: "1px solid rgba(217, 164, 65, 0.55)",
                    boxShadow: "0 8px 24px rgba(156, 101, 20, 0.10)",
                    zIndex: 3,
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  <div
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontWeight: 700,
                      fontSize: 15,
                      color: "#3B2B18",
                    }}
                  >
                    {bundle.goSide.choice.label}
                  </div>

                  {/* Verbatim Zhihu Showdown Quote (Right) */}
                  <div
                    data-testid="showdown-quote-go"
                    style={{
                      padding: "7px 10px",
                      borderRadius: 10,
                      background: "rgba(253, 243, 221, 0.72)",
                      borderLeft: "3px solid #D9A441",
                      fontSize: 12.5,
                      lineHeight: 1.52,
                      color: "#3B3128",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 6,
                        fontSize: 11,
                        marginBottom: 3,
                        color: "#9C6514",
                        fontWeight: 700,
                      }}
                    >
                      <span>
                        {bundle.goSide.quoteRoleLabel} · @
                        {ensureEventAuthorDisplay(bundle.goSide.quote)}
                      </span>
                      <a
                        href={bundle.goSide.quote.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        style={{ color: "#4A7298", textDecoration: "none" }}
                      >
                        原答 ↗
                      </a>
                    </div>
                    <div style={{ fontFamily: "var(--font-serif)" }}>
                      “{bundle.goSide.quote.quote.slice(0, 62)}
                      {bundle.goSide.quote.quote.length > 62 ? "…" : ""}”
                    </div>
                  </div>
                </div>
              )
            ))}

          {isMobile && 100 - splitPct >= 34 && (
            <div
              style={{
                position: "absolute",
                left: 18,
                right: 10,
                bottom: 10,
                zIndex: 3,
                display: "flex",
                justifyContent: "flex-end",
                pointerEvents: "none",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  maxWidth: "100%",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  fontSize: 11,
                  fontFamily: "var(--font-serif)",
                  color: "#FFFDF8",
                  background: "rgba(72, 48, 18, 0.68)",
                  backdropFilter: "blur(6px)",
                  padding: "3px 8px",
                  borderRadius: 8,
                }}
              >
                {bundle.goSide.choice.label}
              </span>
            </div>
          )}
        </div>

        {/* ================= CENTER DRAGGABLE WATERCOLOR FATE DIVIDER ================= */}
        <div
          data-testid="fate-divider-handle"
          onPointerDown={handleDividerPointerDown}
          role="slider"
          aria-label="左右拖动命运分割线选择人生方向"
          aria-valuemin={18}
          aria-valuemax={82}
          aria-valuenow={Math.round(splitPct)}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") lockToSide("go");
            if (e.key === "ArrowRight") lockToSide("stay");
          }}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${splitPct}%`,
            width: isMobile ? 60 : 48,
            transform: "translateX(-50%)",
            cursor: "ew-resize",
            touchAction: "none",
            zIndex: 10,
            transition: isDragging
              ? "none"
              : "left 0.44s cubic-bezier(0.22, 1, 0.36, 1)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* Hand-Torn Watercolor Paper Seam with Dynamic Cool/Warm Glow */}
          <svg
            aria-hidden="true"
            viewBox="0 0 36 480"
            preserveAspectRatio="none"
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: "50%",
              width: 36,
              height: "100%",
              transform: "translateX(-50%)",
              pointerEvents: "none",
              filter:
                splitPct > 56
                  ? "drop-shadow(-4px 0 10px rgba(82, 122, 152, 0.45))"
                  : splitPct < 44
                    ? "drop-shadow(4px 0 10px rgba(217, 164, 65, 0.48))"
                    : "drop-shadow(0 0 8px rgba(59, 49, 40, 0.22))",
              transition: isDragging ? "none" : "filter 0.35s ease",
            }}
          >
            <defs>
              <linearGradient id="tornSeamWash" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="rgba(110, 140, 160, 0)" />
                <stop offset="36%" stopColor="rgba(110, 140, 160, 0.30)" />
                <stop offset="50%" stopColor="rgba(255, 253, 248, 0.96)" />
                <stop offset="64%" stopColor="rgba(217, 164, 65, 0.30)" />
                <stop offset="100%" stopColor="rgba(217, 164, 65, 0)" />
              </linearGradient>
              <linearGradient id="tornCoreInk" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(255,253,248,0.9)" />
                <stop offset="28%" stopColor="#6E8CA0" />
                <stop offset="50%" stopColor="#FFFDF8" />
                <stop offset="72%" stopColor="#D9A441" />
                <stop offset="100%" stopColor="rgba(255,253,248,0.9)" />
              </linearGradient>
            </defs>
            {/* Soft watercolor bleed aura */}
            <rect x="0" y="0" width="36" height="480" fill="url(#tornSeamWash)" />
            {/* Organic hand-torn cream deckle paper strip */}
            <path
              d="M15,0 L19,14 L15.5,32 L19.5,52 L16,74 L19,98 L15.5,120 L19.2,144 L15.8,168 L19.5,192 L16,216 L19,240 L15.5,264 L19.4,288 L16,312 L19.2,336 L15.6,360 L19.3,384 L15.8,408 L19,432 L15.5,456 L18.5,480 L21.5,480 L20.2,456 L22.2,432 L19.8,408 L22,384 L19.6,360 L22.1,336 L19.8,312 L22.2,288 L19.6,264 L22,240 L19.8,216 L22.2,192 L19.7,168 L22,144 L19.5,120 L22.1,98 L19.8,74 L22.2,52 L19.6,32 L22,14 L20.5,0 Z"
              fill="#FFFDF8"
              opacity="0.92"
            />
            {/* Delicate painted ink-gold deckle core */}
            <path
              d="M18,0 Q16.2,24 18.4,48 T17.6,96 T18.5,144 T17.4,192 T18.4,240 T17.5,288 T18.5,336 T17.6,384 T18.4,432 T18,480"
              fill="none"
              stroke="url(#tornCoreInk)"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>

          {/* Floating Hint Pill above Handle */}
          <div
            style={{
              position: "absolute",
              top: isMobile ? "22%" : "34%",
              whiteSpace: "nowrap",
              padding: isMobile ? "2px 8px" : "3px 10px",
              borderRadius: 999,
              background: "rgba(59, 49, 40, 0.84)",
              color: "#FFFDF8",
              fontSize: isMobile ? 10.5 : 11,
              fontFamily: "var(--font-serif)",
              pointerEvents: "none",
              boxShadow: "0 4px 12px rgba(0,0,0,0.16)",
            }}
          >
            {dividerHint}
          </div>

          {/* Tactile Dual-Tone Medallion Knob */}
          <div
            style={{
              width: isMobile ? 42 : 46,
              height: isMobile ? 42 : 46,
              borderRadius: "50%",
              background:
                "linear-gradient(135deg, #6E8CA0 0%, #6E8CA0 49%, #D9A441 51%, #D9A441 100%)",
              border: "2.5px solid #FFFDF8",
              boxShadow: "0 6px 20px rgba(59, 49, 40, 0.28)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FFFDF8",
              fontWeight: 800,
              fontSize: 16,
              transform: isDragging ? "scale(1.12)" : "scale(1)",
              transition: "transform 0.15s ease",
            }}
          >
            <IconSplit size={18} color="#FFFDF8" strokeWidth={2} />
          </div>
        </div>
      </div>

      {/* 3B. MOBILE FULL-WIDTH DUAL-WORLD CHOICE & QUOTE DECK (prevents cramped 150px half-pane text overlap) */}
      {isMobile && (
        <div
          data-testid="mobile-choice-deck"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 9,
          }}
        >
          {/* Mobile Stay Card */}
          <div
            onClick={() => lockToSide("stay")}
            style={{
              padding: "12px 13px",
              borderRadius: 15,
              background:
                lockedSide === "stay"
                  ? "linear-gradient(180deg, #F0F6FB 0%, #FFFDF8 100%)"
                  : "rgba(255, 253, 248, 0.94)",
              border:
                lockedSide === "stay"
                  ? "2px solid #4B6E87"
                  : "1px solid rgba(110, 140, 160, 0.45)",
              boxShadow:
                lockedSide === "stay"
                  ? "0 8px 22px rgba(44, 72, 94, 0.14)"
                  : "0 4px 14px rgba(59, 49, 40, 0.05)",
              opacity: stayMisted ? 0.86 : 1,
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              gap: 7,
              transition: "all 0.2s ease",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: "#2C485E",
                  fontFamily: "var(--font-serif)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <span>
                  {stayMisted
                    ? `平行留守线 · 另一个${pronoun}`
                    : `${bundle.staySide.badge} · ${pronoun}`}
                </span>
              </span>

              <button
                type="button"
                data-testid="choice-btn-1"
                onClick={(e) => {
                  e.stopPropagation();
                  lockToSide("stay");
                }}
                style={{
                  appearance: "none",
                  border: "1px solid #5B7C94",
                  background: lockedSide === "stay" ? "#35556C" : "#EEF4F8",
                  color: lockedSide === "stay" ? "#FFFDF8" : "#2C485E",
                  borderRadius: 999,
                  padding: "3px 11px",
                  fontSize: 11.5,
                  fontFamily: "var(--font-serif)",
                  fontWeight: 700,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {lockedSide === "stay"
                  ? "✓ 已押注留守"
                  : stayMisted
                    ? "改选留守"
                    : "押注留守"}
              </button>
            </div>

            <div
              style={{
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                fontSize: 15,
                lineHeight: 1.42,
                color: "#263B4D",
              }}
            >
              {bundle.staySide.choice.label}
            </div>

            <div
              data-testid="showdown-quote-stay"
              style={{
                padding: "8px 10px",
                borderRadius: 10,
                background: "rgba(235, 243, 249, 0.72)",
                borderLeft: "3px solid #5B7C94",
                fontSize: 12.5,
                lineHeight: 1.55,
                color: "#2F3E4B",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 6,
                  fontSize: 11,
                  marginBottom: 3,
                  color: "#48687D",
                  fontWeight: 700,
                }}
              >
                <span>
                  {bundle.staySide.quoteRoleLabel} · @
                  {ensureEventAuthorDisplay(bundle.staySide.quote)}（
                  {bundle.staySide.quote.votes}赞）
                </span>
                <a
                  href={bundle.staySide.quote.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  style={{ color: "#4A7298", textDecoration: "none", flexShrink: 0 }}
                >
                  原答 ↗
                </a>
              </div>
              <div style={{ fontFamily: "var(--font-serif)" }}>
                “{bundle.staySide.quote.quote.slice(0, 88)}
                {bundle.staySide.quote.quote.length > 88 ? "…" : ""}”
              </div>
            </div>
          </div>

          {/* Mobile Go Card */}
          <div
            onClick={() => lockToSide("go")}
            style={{
              padding: "12px 13px",
              borderRadius: 15,
              background:
                lockedSide === "go"
                  ? "linear-gradient(180deg, #FDF5E4 0%, #FFFDF8 100%)"
                  : "rgba(255, 253, 248, 0.94)",
              border:
                lockedSide === "go"
                  ? "2px solid #C88D32"
                  : "1px solid rgba(217, 164, 65, 0.52)",
              boxShadow:
                lockedSide === "go"
                  ? "0 8px 22px rgba(156, 101, 20, 0.15)"
                  : "0 4px 14px rgba(59, 49, 40, 0.05)",
              opacity: goMisted ? 0.86 : 1,
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              gap: 7,
              transition: "all 0.2s ease",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: "#8A5612",
                  fontFamily: "var(--font-serif)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <span>
                  {goMisted
                    ? `平行出发线 · 另一个${pronoun}`
                    : `${bundle.goSide.badge} · ${pronoun}`}
                </span>
              </span>

              <button
                type="button"
                data-testid="choice-btn-0"
                onClick={(e) => {
                  e.stopPropagation();
                  lockToSide("go");
                }}
                style={{
                  appearance: "none",
                  border: "1px solid #C88D32",
                  background: lockedSide === "go" ? "#B8791E" : "#FDF5E4",
                  color: lockedSide === "go" ? "#FFFDF8" : "#7C4D0E",
                  borderRadius: 999,
                  padding: "3px 11px",
                  fontSize: 11.5,
                  fontFamily: "var(--font-serif)",
                  fontWeight: 700,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {lockedSide === "go"
                  ? "✓ 已押注出发"
                  : goMisted
                    ? "改选出发"
                    : "押注出发"}
              </button>
            </div>

            <div
              style={{
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                fontSize: 15,
                lineHeight: 1.42,
                color: "#3B2B18",
              }}
            >
              {bundle.goSide.choice.label}
            </div>

            <div
              data-testid="showdown-quote-go"
              style={{
                padding: "8px 10px",
                borderRadius: 10,
                background: "rgba(253, 243, 221, 0.72)",
                borderLeft: "3px solid #D9A441",
                fontSize: 12.5,
                lineHeight: 1.55,
                color: "#3B3128",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 6,
                  fontSize: 11,
                  marginBottom: 3,
                  color: "#9C6514",
                  fontWeight: 700,
                }}
              >
                <span>
                  {bundle.goSide.quoteRoleLabel} · @
                  {ensureEventAuthorDisplay(bundle.goSide.quote)}（
                  {bundle.goSide.quote.votes}赞）
                </span>
                <a
                  href={bundle.goSide.quote.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  style={{ color: "#4A7298", textDecoration: "none", flexShrink: 0 }}
                >
                  原答 ↗
                </a>
              </div>
              <div style={{ fontFamily: "var(--font-serif)" }}>
                “{bundle.goSide.quote.quote.slice(0, 88)}
                {bundle.goSide.quote.quote.length > 88 ? "…" : ""}”
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Liu Kanshan Reaction + Next Year Confirmation Bar */}
      {lockedChoice && (
        <div
          ref={kanshanBubbleRef}
          key={lockedChoice.id}
          className="kanshan-spring-bubble"
          data-testid="kanshan-roast-bubble"
          style={{
            padding: isMobile ? "12px 13px" : "11px 16px",
            borderRadius: "16px 18px 16px 14px",
            background: character.surfaceTint,
            border: `1.5px solid ${character.borderTint}`,
            boxShadow: "0 8px 22px rgba(59, 49, 40, 0.08)",
            display: "flex",
            alignItems: "center",
            gap: isMobile ? 10 : 13,
            flexWrap: "wrap",
          }}
        >
          {stickerRel && (
            <div
              className="kanshan-watercolor-avatar"
              style={isMobile ? { width: 44, height: 44 } : undefined}
            >
              <img src={`./${stickerRel}`} alt={character.name} />
            </div>
          )}

          <div
            style={{
              flex: "1 1 200px",
              minWidth: 0,
              fontFamily: "var(--font-serif)",
              fontSize: isMobile ? 13.5 : 14.5,
              lineHeight: 1.55,
              color: "#3B3128",
            }}
          >
            “{lockedChoice.kanshanRoast || page.kanshanComment}”
          </div>

          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              width: isMobile ? "100%" : undefined,
            }}
          >
            <button
              type="button"
              onClick={handleResetSplit}
              className="ghost-pill-btn"
              style={{ fontSize: 12.5 }}
            >
              ↺ 重拉分割线
            </button>

            <button
              type="button"
              data-testid="roast-continue-btn"
              onClick={handleConfirmNextAct}
              className="amber-cta-btn"
              style={{
                padding: isMobile ? "10px 16px" : "8px 18px",
                fontSize: 13.5,
                flex: isMobile ? 1 : undefined,
              }}
            >
              {isLastPage ? "生成双世界结局海报 →" : "推进下一年 →"}
            </button>
          </div>

          {peerStat && (
            <div
              data-testid="peer-choice-telemetry"
              style={{
                flexBasis: "100%",
                paddingTop: 8,
                marginTop: 2,
                borderTop: "1px dashed rgba(188, 166, 134, 0.45)",
                display: "flex",
                flexDirection: "column",
                gap: 5,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 6,
                  fontSize: 11.5,
                  color: "#5C4D3E",
                  fontFamily: "var(--font-serif)",
                }}
              >
                <span>
                  这一幕的同路人选择：
                  <strong style={{ color: "#2E4C63", marginLeft: 4 }}>
                    留守 {peerStat.stayPct}%
                  </strong>
                  <span style={{ margin: "0 5px", color: "#B5A592" }}>·</span>
                  <strong style={{ color: "#9C6514" }}>出发 {peerStat.goPct}%</strong>
                </span>
                <span style={{ fontSize: 11, color: "#8E7E6E" }}>
                  匿名实时累计（共 {peerStat.totalPeers} 人次 · 仅映照同行者去向，不代表对错）
                </span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: 5,
                  borderRadius: 999,
                  overflow: "hidden",
                  display: "flex",
                  background: "rgba(216, 204, 184, 0.4)",
                }}
              >
                <div
                  style={{
                    width: `${peerStat.stayPct}%`,
                    background: "#6E8CA0",
                    transition: "width 0.35s ease",
                  }}
                />
                <div
                  style={{
                    width: `${peerStat.goPct}%`,
                    background: "#D9A441",
                    transition: "width 0.35s ease",
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Interactive 5-Year Time-Tree Rewind & 6-Ending Codex Progress */}
      <TimelineTreeBar
        currentActIndex={page.pageIndex}
        history={history}
        unlockedCodexIds={unlockedCodexIds}
        onRewindToAct={onRewindToAct}
      />
    </div>
  );
};

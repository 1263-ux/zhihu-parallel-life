import React, { useEffect, useMemo, useRef, useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import {
  resolveV6SceneImage,
  toCanonicalSceneTag,
  type ProtagonistGender,
} from "../lib/artRegistry";
import { playKanshanPopSound, playPageFlipSound } from "../lib/soundEngine";
import { ensureEventAuthorDisplay } from "../lib/v5Enricher";
import type {
  ChoiceRecord,
  StampValues,
  StoryChoice,
  StoryPage,
  TopicPack,
  VerifiedEvent,
} from "../types/domain";
import { KanshanPortrait } from "./KanshanPortrait";
import {
  IconAlert,
  IconLeaf,
  IconQuoteHigh,
  IconQuoteSilent,
  IconRain,
  IconSliceKind,
  IconSplit,
} from "./v7/LineIcons";

interface DerivedSlice {
  kind: "wechat" | "email" | "sms-bill" | "medical";
  badge: string;
  timestamp: string;
  headline: string;
  body: string;
}

function deriveRealitySlice(
  choice: StoryChoice,
  page: StoryPage,
  linkedEvent?: VerifiedEvent,
): DerivedSlice {
  const isGo = choice.stance === "go";
  const stageIdx = page.pageIndex + 1;
  if (isGo && stageIdx % 2 === 1) {
    return {
      kind: "email",
      badge: "平行来信 · 现实切片",
      timestamp: `${page.stage} · 00:48`,
      headline: choice.label,
      body:
        choice.consequence ||
        linkedEvent?.quote ||
        "签下名字的那一刻很轻，真正沉甸甸的账单会在三个月后的深夜准时送到。",
    };
  }
  if (!isGo && stageIdx % 2 === 1) {
    return {
      kind: "sms-bill",
      badge: "现实账本 · 深夜提醒",
      timestamp: `${page.stage} · 23:19`,
      headline: choice.label,
      body:
        choice.consequence ||
        linkedEvent?.quote ||
        "入账短信准时亮起，可屏幕反光里，你又想起那个差点去成的地方。",
    };
  }
  if (choice.stampDelta.passion < 0 || choice.stampDelta.savings < 0) {
    return {
      kind: "medical",
      badge: "深夜备忘 · 现实回响",
      timestamp: `${page.stage} · 01:35`,
      headline: choice.label,
      body:
        choice.consequence ||
        linkedEvent?.quote ||
        "成年人的每个选择都明码标价，这一笔账，是你亲手签下的。",
    };
  }
  return {
    kind: "wechat",
    badge: "同路人回声 · 手机通知",
    timestamp: `${page.stage} · 21:06`,
    headline: choice.label,
    body:
      choice.consequence ||
      linkedEvent?.quote ||
      "最近还好吗？看你朋友圈发得越来越少了，有空出来坐坐。",
  };
}

interface StorySpreadProps {
  pack: TopicPack;
  topicTitle: string;
  userOpeningLine: string;
  sourceNotice?: string;
  gender: ProtagonistGender;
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
  onOpenParallelChat: () => void;
  onOpenLedger: () => void;
  onResetToCover: () => void;
}

/**
 * Direction D (Makoto Shinkai Luminous Film) Full-Bleed 100vh Split-Screen Stage:
 * Zero white SaaS cards, zero emojis, matte-black cinema letterbox bars, draggable golden light rift,
 * floating smoked-glass dialogue, real Zhihu High-Vote vs Silent-Majority clash, & Direction C reality slice.
 */
export const StorySpread: React.FC<StorySpreadProps> = ({
  pack,
  topicTitle,
  userOpeningLine,
  gender,
  page,
  activeSceneTag,
  totalPages,
  stamps,
  character,
  useAltCharacter,
  onChoose,
  onRecordFlip,
  onOpenParallelChat,
  onOpenLedger,
  onResetToCover,
}) => {
  const [hoveredChoiceId, setHoveredChoiceId] = useState<string | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<StoryChoice | null>(null);
  const [splitPct, setSplitPct] = useState<number>(50);
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setHoveredChoiceId(null);
    setSelectedChoice(null);
    setSplitPct(50);
  }, [page.id, page.pageIndex]);

  const stayChoice = useMemo(
    () => page.choices.find((c) => c.stance === "stay") ?? page.choices[1] ?? page.choices[0],
    [page.choices],
  );
  const goChoice = useMemo(
    () => page.choices.find((c) => c.stance === "go") ?? page.choices[0],
    [page.choices],
  );

  const staySceneSrc = useMemo(() => {
    const tag = stayChoice?.nextSceneTag || (page.pageIndex % 2 === 0 ? "night-desk" : "rain-convenience");
    const canon = toCanonicalSceneTag(tag);
    const coolTag = canon === "lab-lamp" || canon === "morning-window" ? "night-desk" : tag;
    return `./${resolveV6SceneImage(coolTag, gender)}`;
  }, [stayChoice, page.pageIndex, gender]);

  const goSceneSrc = useMemo(() => {
    const tag = goChoice?.nextSceneTag || activeSceneTag || "lab-lamp";
    const canon = toCanonicalSceneTag(tag);
    const warmTag =
      canon === "night-desk"
        ? page.pageIndex === 0
          ? "lab-lamp"
          : page.pageIndex === 1
            ? "train-sunset"
            : "pack-box"
        : tag;
    return `./${resolveV6SceneImage(warmTag, gender)}`;
  }, [goChoice, activeSceneTag, page.pageIndex, gender]);

  useEffect(() => {
    if (dragging) return;
    const target =
      page.choices.find((c) => c.id === hoveredChoiceId) ?? selectedChoice;
    if (!target) {
      setSplitPct(50);
      return;
    }
    setSplitPct(target.stance === "stay" ? 72 : 28);
  }, [hoveredChoiceId, selectedChoice, dragging, page.choices]);

  const clashVoices = useMemo(() => {
    const pool = [
      ...(page.citedEvents || []),
      ...(pack.events || []).slice(page.pageIndex * 6, page.pageIndex * 6 + 12),
    ];
    const dedup = new Map<string, VerifiedEvent>();
    for (const ev of pool) {
      if (ev?.eventId && !dedup.has(ev.eventId)) dedup.set(ev.eventId, ev);
    }
    const list = [...dedup.values()];
    const sortedDesc = [...list].sort((a, b) => b.votes - a.votes);
    const survivor = sortedDesc[0] ?? null;
    const silent =
      list.find((e) => e.eventId !== survivor?.eventId && e.votes <= 25) ??
      sortedDesc[sortedDesc.length - 1] ??
      null;
    return { survivor, silent };
  }, [page.citedEvents, page.pageIndex, pack.events]);

  const crisisAlert = useMemo(() => {
    const pairs: Array<{ label: string; val: number }> = [
      { label: "现金底气", val: stamps.savings },
      { label: "心力热爱", val: stamps.passion },
      { label: "时间窗口", val: stamps.timeline },
      { label: "退路弹性", val: stamps.fallback },
    ];
    const lowest = pairs.sort((a, b) => a.val - b.val)[0];
    if (!lowest || lowest.val > 36) return null;
    const lowVoteEv =
      pack.events.find((e) => e.votes <= 20 && e.sentiment === "negative") ||
      clashVoices.silent;
    return {
      label: lowest.label,
      val: lowest.val,
      quote: lowVoteEv?.quote,
      author: lowVoteEv ? ensureEventAuthorDisplay(lowVoteEv) : "知乎亲历者",
    };
  }, [stamps, pack.events, clashVoices.silent]);

  const selectedLinkedEvent = useMemo(() => {
    if (!selectedChoice) return undefined;
    const id = selectedChoice.citedEventIds?.[0];
    return (
      (id ? pack.events.find((e) => e.eventId === id) : undefined) ||
      page.citedEvents[0]
    );
  }, [selectedChoice, pack.events, page.citedEvents]);

  const realitySlice = useMemo(() => {
    if (!selectedChoice) return null;
    return deriveRealitySlice(selectedChoice, page, selectedLinkedEvent);
  }, [selectedChoice, page, selectedLinkedEvent]);

  const crowdRatioPct = useMemo(() => {
    if (!selectedChoice) return null;
    const sc = pack.spectrum.stanceCounts;
    const total = Math.max(1, (sc?.go || 0) + (sc?.stay || 0) + (sc?.mixed || 0));
    const raw =
      selectedChoice.stance === "go"
        ? Math.round((((sc?.go || 1) + (sc?.mixed || 0) * 0.4) / total) * 100)
        : Math.round((((sc?.stay || 1) + (sc?.mixed || 0) * 0.6) / total) * 100);
    return Math.max(18, Math.min(82, raw));
  }, [selectedChoice, pack.spectrum.stanceCounts]);

  const updateSplitFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(14, Math.min(86, pct)));
  };

  const handleSelectChoice = (choice: StoryChoice) => {
    if (selectedChoice?.id !== choice.id) {
      playKanshanPopSound();
      const ids = [
        ...(choice.citedEventIds || []),
        ...(clashVoices.survivor ? [clashVoices.survivor.eventId] : []),
        ...(clashVoices.silent ? [clashVoices.silent.eventId] : []),
      ];
      if (ids.length > 0) onRecordFlip(ids);
    }
    setSelectedChoice(choice);
  };

  const handleConfirmNextPage = () => {
    if (!selectedChoice) return;
    playPageFlipSound();
    onChoose(selectedChoice);
  };

  const isLastPage = page.pageIndex + 1 >= totalPages;
  const activeSide: "stay" | "go" | "balanced" =
    splitPct > 56 ? "stay" : splitPct < 44 ? "go" : "balanced";

  const ghostLine =
    activeSide === "stay"
      ? `平行宇宙里选择出发的${gender === "he" ? "他" : "她"}：${goChoice?.subtext || goChoice?.label || "正迎着黄昏走向另一座城"}`
      : `平行宇宙里选择留守的${gender === "he" ? "他" : "她"}：${stayChoice?.subtext || stayChoice?.label || "正坐在雨夜玻璃窗前盯着未发出的消息"}`;

  const stampItems = [
    { label: "底气", val: stamps.savings, color: "#E8BE68" },
    { label: "心力", val: stamps.passion, color: "#D9866F" },
    { label: "时序", val: stamps.timeline, color: "#85AAC4" },
    { label: "退路", val: stamps.fallback, color: "#8FB094" },
  ];

  return (
    <div
      ref={stageRef}
      className="cinema-stage-full ink-bloom-enter"
      data-testid="v6-story-split-stage"
      style={{ cursor: dragging ? "ew-resize" : "default" }}
      onPointerMove={(e) => {
        if (dragging) updateSplitFromClientX(e.clientX);
      }}
      onPointerUp={() => setDragging(false)}
      onPointerLeave={() => setDragging(false)}
    >
      {/* Full-Bleed Right Warm World (Go) */}
      <div className="v6-split-layer" style={{ zIndex: 0 }}>
        <img
          src={goSceneSrc}
          alt="出发世界"
          className="cinema-bg-img flow-media-kenburns"
          style={{
            filter: activeSide === "stay" ? "brightness(0.55) saturate(0.75)" : "brightness(0.95)",
          }}
        />
      </div>

      {/* Full-Bleed Left Cool World (Stay), clipped by Luminous Golden Light Rift */}
      <div
        className="v6-split-layer"
        style={{ clipPath: `inset(0 ${(100 - splitPct).toFixed(2)}% 0 0)`, zIndex: 1 }}
      >
        <img
          src={staySceneSrc}
          alt="留守世界"
          className="cinema-bg-img flow-media-kenburns"
          style={{
            filter: activeSide === "go" ? "brightness(0.55) saturate(0.75)" : "brightness(0.95)",
          }}
        />
      </div>

      {/* Rain & Golden Particles */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          clipPath: `inset(0 ${(100 - splitPct).toFixed(2)}% 0 0)`,
          pointerEvents: "none",
          zIndex: 2,
        }}
      >
        {[12, 26, 39].map((leftPct, i) => (
          <span
            key={leftPct}
            className="ambient-rain"
            style={{ left: `${leftPct}%`, top: `${i * 15}%`, animationDelay: `${i * 0.45}s` }}
          />
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          clipPath: `inset(0 0 0 ${splitPct.toFixed(2)}%)`,
          pointerEvents: "none",
          zIndex: 2,
        }}
      >
        {[60, 74, 87].map((leftPct, i) => (
          <span
            key={leftPct}
            className="ambient-petal"
            style={{
              left: `${leftPct}%`,
              top: `${12 + i * 11}%`,
              width: 9,
              height: 7,
              background: "rgba(244, 198, 96, 0.8)",
              animationDelay: `${i * 1.2}s`,
            }}
          />
        ))}
      </div>

      {/* Cinematic Scrim */}
      <div className="cinema-scrim-bottom" />

      {/* Draggable Glowing Golden Rift */}
      <div
        className="v6-fate-divider"
        style={{ left: `${splitPct}%`, zIndex: 5 }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateSplitFromClientX(e.clientX);
        }}
      >
        <div className={`v6-fate-handle ${dragging ? "is-dragging" : ""}`} title="拖动光隙预览两个平行世界">
          <IconSplit size={18} color="#2C241D" />
        </div>
      </div>

      {/* TOP MATTE-BLACK CINEMA LETTERBOX BAR */}
      <header className="cinema-letterbox-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <button type="button" onClick={onResetToCover} className="cinema-ghost-link">
            ← 扉页
          </button>
          <span style={{ fontFamily: "var(--font-serif)", fontSize: 15, color: "#FAF5EC", fontWeight: 700 }}>
            《{topicTitle}》
          </span>
          <span className="cinema-kicker" style={{ color: "#E8BE68" }}>
            ACT 0{page.pageIndex + 1} / 0{totalPages} · {page.stage}
          </span>
        </div>

        {/* Hairline 4-Stamp Meters inside Letterbox */}
        <div className="cinema-stamp-bar">
          {stampItems.map((st) => (
            <div key={st.label} className="cinema-stamp-meter">
              <span>{st.label}</span>
              <div className="cinema-stamp-track">
                <div
                  style={{
                    width: `${st.val}%`,
                    height: "100%",
                    background: st.val <= 36 ? "#D96652" : st.color,
                    transition: "width 0.45s ease",
                  }}
                />
              </div>
              <span style={{ fontSize: 11, color: st.val <= 36 ? "#F08C7A" : "#ABA090" }}>{st.val}</span>
            </div>
          ))}

          <button
            type="button"
            data-testid="story-open-parallel-chat"
            onClick={onOpenParallelChat}
            className="cinema-ghost-link"
            style={{ borderColor: "rgba(232, 190, 104, 0.55)", color: "#F5D996" }}
          >
            连线 3 年后的自己
          </button>
          <button type="button" onClick={onOpenLedger} className="cinema-ghost-link">
            账本馆
          </button>
        </div>
      </header>

      {/* Mid-Screen Floating World Labels + Crisis Strip + Ghost Line */}
      <div
        style={{
          position: "relative",
          zIndex: 6,
          padding: "16px 32px 0",
          display: "flex",
          flexDirection: "column",
          gap: 10,
          pointerEvents: "none",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "5px 12px",
              borderRadius: 999,
              background: "rgba(18, 28, 42, 0.68)",
              border: "1px solid rgba(145, 186, 218, 0.35)",
              fontSize: 12,
              color: "#D8E8F4",
            }}
          >
            <IconRain size={13} />
            <span>留守侧 · {stayChoice?.label.slice(0, 14)}</span>
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "5px 12px",
              borderRadius: 999,
              background: "rgba(62, 42, 18, 0.68)",
              border: "1px solid rgba(232, 190, 104, 0.42)",
              fontSize: 12,
              color: "#FCEAC4",
            }}
          >
            <IconLeaf size={13} />
            <span>出发侧 · {goChoice?.label.slice(0, 14)}</span>
          </div>
        </div>

        <div
          style={{
            alignSelf: activeSide === "go" ? "flex-start" : "flex-end",
            maxWidth: 460,
            padding: "8px 14px",
            borderRadius: 10,
            background: "rgba(14, 15, 20, 0.68)",
            backdropFilter: "blur(10px)",
            border: "1px solid rgba(255, 248, 232, 0.16)",
            fontSize: 12,
            color: "#E4D9C7",
            fontFamily: "var(--font-serif)",
          }}
        >
          <span style={{ color: "#E8BE68", marginRight: 6 }}>平行同日切片 ·</span>
          {ghostLine}
        </div>

        {crisisAlert && (
          <div
            style={{
              alignSelf: "center",
              padding: "8px 16px",
              borderRadius: 999,
              background: "rgba(128, 36, 26, 0.78)",
              border: "1px solid rgba(240, 140, 122, 0.55)",
              color: "#FFEAE6",
              fontSize: 12.5,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <IconAlert size={14} />
            <span>
              现实临界预警：{crisisAlert.label}仅剩 {crisisAlert.val}
              {crisisAlert.quote ? ` · 知乎过来人（${crisisAlert.author}）提醒：“${crisisAlert.quote.slice(0, 32)}…”` : ""}
            </span>
          </div>
        )}
      </div>

      {/* BOTTOM FLOATING CINEMA SUBTITLE & DECISION DOCK */}
      <div className="cinema-subtitle-dock" style={{ marginTop: "auto", paddingBottom: 18 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 14,
            background: "rgba(14, 15, 20, 0.72)",
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            border: "1px solid rgba(232, 190, 104, 0.24)",
            borderRadius: 18,
            padding: "20px 24px",
          }}
        >
          {/* Narrative Beat */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 280 }}>
              <h2
                data-testid="story-page-title"
                style={{
                  margin: "0 0 6px",
                  fontFamily: "var(--font-serif)",
                  fontSize: 21,
                  color: "#FAF5EC",
                }}
              >
                {page.title}
              </h2>
              <p
                style={{
                  margin: 0,
                  fontFamily: "var(--font-serif)",
                  fontSize: 14.5,
                  lineHeight: 1.78,
                  color: "#DDD1BF",
                }}
              >
                {page.narrative}
              </p>
            </div>
            {userOpeningLine && (
              <div
                style={{
                  maxWidth: 260,
                  fontSize: 12,
                  color: "#B6A998",
                  borderLeft: "1.5px solid rgba(232,190,104,0.5)",
                  paddingLeft: 10,
                  fontFamily: "var(--font-serif)",
                  lineHeight: 1.55,
                }}
              >
                你的初心：“{userOpeningLine.slice(0, 36)}
                {userOpeningLine.length > 36 ? "…" : ""}”
              </div>
            )}
          </div>

          {/* Real Zhihu Clash Voices Strip */}
          {(clashVoices.survivor || clashVoices.silent) && (
            <div className="v6-clash-grid" data-testid="clash-voices-grid">
              {clashVoices.survivor && (
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: 12,
                    background: "rgba(232, 190, 104, 0.08)",
                    border: "1px solid rgba(232, 190, 104, 0.28)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#E8BE68", marginBottom: 4 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <IconQuoteHigh size={12} />
                      高赞亲历者 · {ensureEventAuthorDisplay(clashVoices.survivor)}
                    </span>
                    <a
                      href={clashVoices.survivor.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#E8BE68", textDecoration: "none" }}
                    >
                      {clashVoices.survivor.votes} 赞 · 原答 ↗
                    </a>
                  </div>
                  <div style={{ fontFamily: "var(--font-serif)", fontSize: 13, lineHeight: 1.58, color: "#F3ECE0" }}>
                    “{clashVoices.survivor.quote}”
                  </div>
                </div>
              )}

              {clashVoices.silent && (
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: 12,
                    background: "rgba(133, 170, 196, 0.08)",
                    border: "1px solid rgba(133, 170, 196, 0.28)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#9CC0D9", marginBottom: 4 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <IconQuoteSilent size={12} />
                      沉默大多数 · {ensureEventAuthorDisplay(clashVoices.silent)}
                    </span>
                    <a
                      href={clashVoices.silent.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#9CC0D9", textDecoration: "none" }}
                    >
                      {clashVoices.silent.votes} 赞 · 原答 ↗
                    </a>
                  </div>
                  <div style={{ fontFamily: "var(--font-serif)", fontSize: 13, lineHeight: 1.58, color: "#E8EEF3" }}>
                    “{clashVoices.silent.quote}”
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Two Smoked-Glass Choice Pills */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
            {page.choices.map((ch, idx) => {
              const isSelected = selectedChoice?.id === ch.id;
              const isStay = ch.stance === "stay";
              return (
                <button
                  key={ch.id}
                  type="button"
                  data-testid={`choice-btn-${idx}`}
                  onClick={() => handleSelectChoice(ch)}
                  onMouseEnter={() => setHoveredChoiceId(ch.id)}
                  onMouseLeave={() => setHoveredChoiceId((cur) => (cur === ch.id ? null : cur))}
                  className={`cinema-pill-glass ${isStay ? "is-stay" : "is-go"} ${isSelected ? "is-selected" : ""}`}
                  style={{ opacity: selectedChoice && !isSelected ? 0.56 : 1 }}
                >
                  <span style={{ fontSize: 11, letterSpacing: 1.2, color: isStay ? "#9CC0D9" : "#E8BE68" }}>
                    {isStay ? "PATH A · 偏向留守侧" : "PATH B · 偏向出发侧"}
                  </span>
                  <span style={{ fontFamily: "var(--font-serif)", fontWeight: 700, fontSize: 15.5 }}>
                    {ch.label}
                  </span>
                  {ch.subtext && (
                    <span style={{ fontSize: 12, color: "#BEB3A3" }}>{ch.subtext}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Feedback: Direction C Reality Slice + Hand-Painted Liu Kanshan + Crowd Ratio + Confirm CTA */}
          {selectedChoice && realitySlice && (
            <div
              className="ink-bloom-enter"
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1.08fr) minmax(0, 0.92fr)",
                gap: 14,
                paddingTop: 4,
              }}
            >
              <div
                data-testid="reality-slice-card"
                style={{
                  padding: "13px 16px",
                  borderRadius: 12,
                  background: "rgba(255, 250, 240, 0.06)",
                  border: "1px solid rgba(232, 190, 104, 0.28)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#E8BE68", marginBottom: 6 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <IconSliceKind kind={realitySlice.kind} size={13} />
                    {realitySlice.badge}
                  </span>
                  <span style={{ color: "#ABA090" }}>{realitySlice.timestamp}</span>
                </div>
                <div style={{ fontFamily: "var(--font-serif)", fontSize: 13.5, lineHeight: 1.65, color: "#EFE6D8" }}>
                  {realitySlice.body}
                </div>
                {crowdRatioPct !== null && (
                  <div style={{ marginTop: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#B8AB99", marginBottom: 4 }}>
                      <span>知乎同路人倾向统计</span>
                      <span style={{ color: "#FAF5EC" }}>你与 {crowdRatioPct}% 的同路人站在一边</span>
                    </div>
                    <div style={{ height: 4, borderRadius: 999, background: "rgba(255,250,240,0.14)", overflow: "hidden" }}>
                      <div
                        style={{
                          width: `${crowdRatioPct}%`,
                          height: "100%",
                          background: selectedChoice.stance === "stay" ? "#85AAC4" : "#E8BE68",
                          transition: "width 0.5s ease",
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div
                data-testid="kanshan-roast-bubble"
                style={{
                  padding: "13px 16px",
                  borderRadius: 12,
                  background: "rgba(232, 190, 104, 0.08)",
                  border: "1px solid rgba(232, 190, 104, 0.34)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <KanshanPortrait
                    mood={selectedChoice.roastMood}
                    size={54}
                    useAltCharacter={useAltCharacter}
                    altLabel={character.name}
                  />
                  <div>
                    <div style={{ fontSize: 11, color: "#E8BE68", marginBottom: 3 }}>
                      {character.name} · 嘴硬心软点评
                    </div>
                    <div style={{ fontFamily: "var(--font-serif)", fontSize: 13.5, lineHeight: 1.6, color: "#FAF5EC" }}>
                      “{selectedChoice.kanshanRoast || page.kanshanComment}”
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    data-testid="roast-continue-btn"
                    onClick={handleConfirmNextPage}
                    className="cinema-gold-cta"
                    style={{ padding: "9px 20px", fontSize: 13.5 }}
                  >
                    {isLastPage ? "封存抉择 · 揭晓 3 年后平行档案 →" : "落定这一年 · 迈入下一幕 →"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM MATTE-BLACK CINEMA TIMELINE SCRUB BAR */}
      <footer className="cinema-letterbox-footer">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {Array.from({ length: totalPages }).map((_, i) => (
            <span
              key={i}
              style={{
                width: i === page.pageIndex ? 30 : 12,
                height: 3,
                borderRadius: 999,
                background:
                  i < page.pageIndex
                    ? "#E8BE68"
                    : i === page.pageIndex
                      ? "#FAF5EC"
                      : "rgba(255,248,232,0.22)",
              }}
            />
          ))}
          <span className="cinema-kicker" style={{ marginLeft: 4 }}>
            SCENE 0{page.pageIndex + 1} · {page.stage}
          </span>
        </div>
        <span className="cinema-kicker">拖动中央金色光隙，实时对比两个平行世界</span>
      </footer>
    </div>
  );
};

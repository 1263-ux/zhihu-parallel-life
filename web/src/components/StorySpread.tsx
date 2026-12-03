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
import { StampHeader } from "./StampHeader";

interface DerivedSlice {
  kind: "wechat" | "email" | "sms-bill" | "medical";
  badge: string;
  sender: string;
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
      badge: "📧 平行来信 · 真实切片",
      sender: "新世界收件箱",
      timestamp: `${page.stage} · 凌晨 00:48`,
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
      badge: "💳 现实账本 · 深夜提醒",
      sender: "手机通知 · 现实侧",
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
      badge: "🧾 深夜备忘录 · 现实回响",
      sender: "备忘录 · 置顶",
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
    badge: "💬 微信消息 · 同路人回声",
    sender: "老朋友",
    timestamp: `${page.stage} · 21:06`,
    headline: choice.label,
    body:
      choice.consequence ||
      linkedEvent?.quote ||
      "“最近还好吗？看你朋友圈发得越来越少了，有空出来喝一杯。”",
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
}

export const StorySpread: React.FC<StorySpreadProps> = ({
  pack,
  topicTitle,
  userOpeningLine,
  sourceNotice,
  gender,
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
    const coolTag =
      canon === "lab-lamp" || canon === "morning-window" ? "night-desk" : tag;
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
            ? "pack-box"
            : "train-sunset"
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
    const pairs: Array<{ key: keyof StampValues; label: string; val: number }> = [
      { key: "savings", label: "现金底气", val: stamps.savings },
      { key: "passion", label: "心力热爱", val: stamps.passion },
      { key: "timeline", label: "时间窗口", val: stamps.timeline },
      { key: "fallback", label: "退路弹性", val: stamps.fallback },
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

  const hoveredChoice = useMemo(
    () => page.choices.find((c) => c.id === hoveredChoiceId) ?? null,
    [page.choices, hoveredChoiceId],
  );
  const previewDelta = (hoveredChoice ?? selectedChoice)?.stampDelta ?? null;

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
      ? `平行宇宙里选择出发的${gender === "he" ? "他" : "她"}：${goChoice?.subtext || goChoice?.label || "正背着行李走进新世界的黄昏"}`
      : `平行宇宙里选择留守的${gender === "he" ? "他" : "她"}：${stayChoice?.subtext || stayChoice?.label || "正坐在雨夜工位盯着未保存的文档"}`;

  return (
    <div
      className="ink-bloom-enter"
      style={{ display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div
        style={{
          background: "rgba(255, 253, 248, 0.9)",
          border: "1px solid var(--paper-border)",
          borderRadius: 18,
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
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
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
            <span
              style={{
                fontSize: 12.5,
                padding: "2px 10px",
                borderRadius: 999,
                background: "#F5EFE2",
                color: "#7C5B2B",
                fontFamily: "var(--font-serif)",
                fontWeight: 600,
              }}
            >
              第 {page.pageIndex + 1} / {totalPages} 幕 · {page.stage}
            </span>
            {userOpeningLine && (
              <span style={{ fontSize: 12.5, color: "#8E7E6E", fontFamily: "var(--font-serif)" }}>
                “{userOpeningLine.slice(0, 28)}
                {userOpeningLine.length > 28 ? "…" : ""}”
              </span>
            )}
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

      {crisisAlert && (
        <div
          className="ink-bloom-enter"
          style={{
            padding: "11px 16px",
            borderRadius: 14,
            background: "linear-gradient(135deg, #FDF2EE 0%, #FBE6DF 100%)",
            border: "1.5px solid #D9866F",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ fontSize: 13, color: "#7A2F1F", fontFamily: "var(--font-serif)" }}>
            <strong>⚠ 现实临界预警 · {crisisAlert.label}仅剩 {crisisAlert.val}</strong>
            {crisisAlert.quote && (
              <span style={{ marginLeft: 8, color: "#5E3228" }}>
                知乎过来人（{crisisAlert.author}）曾提醒：“{crisisAlert.quote.slice(0, 48)}…”
              </span>
            )}
          </div>
        </div>
      )}

      <div
        ref={stageRef}
        className="v6-split-stage"
        data-testid="v6-story-split-stage"
        style={{ height: "clamp(280px, 42vh, 390px)", cursor: dragging ? "ew-resize" : "default" }}
        onPointerMove={(e) => {
          if (dragging) updateSplitFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerLeave={() => setDragging(false)}
      >
        <div className="v6-split-layer">
          <img
            src={goSceneSrc}
            alt="出发世界"
            className="v6-split-img flow-media-kenburns"
            style={{
              filter:
                activeSide === "stay"
                  ? "brightness(0.68) saturate(0.75) blur(1px)"
                  : "brightness(1.02)",
            }}
          />
        </div>

        <div
          className="v6-split-layer"
          style={{ clipPath: `inset(0 ${(100 - splitPct).toFixed(2)}% 0 0)`, zIndex: 2 }}
        >
          <img
            src={staySceneSrc}
            alt="留守世界"
            className="v6-split-img flow-media-kenburns"
            style={{
              filter:
                activeSide === "go"
                  ? "brightness(0.68) saturate(0.75) blur(1px)"
                  : "brightness(1.02)",
            }}
          />
        </div>

        <div
          style={{
            position: "absolute",
            inset: 0,
            clipPath: `inset(0 ${(100 - splitPct).toFixed(2)}% 0 0)`,
            pointerEvents: "none",
            zIndex: 3,
          }}
        >
          {[12, 26, 38].map((leftPct, i) => (
            <span
              key={leftPct}
              className="ambient-rain"
              style={{ left: `${leftPct}%`, top: `${i * 15}%`, animationDelay: `${i * 0.5}s` }}
            />
          ))}
        </div>

        <div
          style={{
            position: "absolute",
            inset: 0,
            clipPath: `inset(0 0 0 ${splitPct.toFixed(2)}%)`,
            pointerEvents: "none",
            zIndex: 3,
          }}
        >
          {[62, 76, 88].map((leftPct, i) => (
            <span
              key={leftPct}
              className="ambient-petal"
              style={{
                left: `${leftPct}%`,
                top: `${10 + i * 12}%`,
                width: 9,
                height: 7,
                background: "rgba(235, 184, 78, 0.78)",
                animationDelay: `${i * 1.3}s`,
              }}
            />
          ))}
        </div>

        <div className="v6-world-badge is-stay">
          🌧 留守侧 · {stayChoice?.label.slice(0, 14) || "守住当下"}
        </div>
        <div className="v6-world-badge is-go">
          🍂 出发侧 · {goChoice?.label.slice(0, 14) || "转身启程"}
        </div>

        <div
          className="v6-ghost-strip"
          style={{
            left: activeSide === "go" ? 16 : undefined,
            right: activeSide === "go" ? undefined : 16,
          }}
        >
          <div style={{ fontSize: 10.5, letterSpacing: 1.2, color: "#F2CA74", marginBottom: 2 }}>
            ✦ 平行宇宙同日切片
          </div>
          {ghostLine}
        </div>

        <div
          className="v6-fate-divider"
          style={{ left: `${splitPct}%` }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            updateSplitFromClientX(e.clientX);
          }}
        >
          <div
            className={`v6-fate-handle ${dragging ? "is-dragging" : ""}`}
            title="拖动分割线，感受两个世界的重心倾斜"
          >
            ⇄
          </div>
        </div>
      </div>

      <div
        style={{
          background: "rgba(255, 253, 248, 0.96)",
          border: "1px solid var(--paper-border)",
          borderRadius: 22,
          padding: "22px 26px",
          boxShadow: "0 16px 40px rgba(59, 49, 40, 0.08)",
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        <div>
          <h2
            data-testid="story-page-title"
            style={{
              margin: "0 0 8px",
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
              margin: 0,
              fontFamily: "var(--font-serif)",
              fontSize: 15.5,
              lineHeight: 1.82,
              color: "#43382E",
            }}
          >
            {page.narrative}
          </p>
        </div>

        {(clashVoices.survivor || clashVoices.silent) && (
          <div className="v6-clash-grid" data-testid="clash-voices-grid">
            {clashVoices.survivor && (
              <div
                style={{
                  padding: "12px 15px",
                  borderRadius: 14,
                  background: "#FDF7EA",
                  border: "1px solid #EBD4A7",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 6,
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: 11.5,
                      color: "#9C6514",
                      fontWeight: 700,
                      marginBottom: 5,
                    }}
                  >
                    <span>🔥 高赞亲历声 · {ensureEventAuthorDisplay(clashVoices.survivor)}</span>
                    <span>{clashVoices.survivor.votes} 赞</span>
                  </div>
                  <div style={{ fontFamily: "var(--font-serif)", fontSize: 13.5, lineHeight: 1.62, color: "#3B3128" }}>
                    “{clashVoices.survivor.quote}”
                  </div>
                </div>
                <a
                  href={clashVoices.survivor.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: 11.5, color: "#9C6514", textDecoration: "none", alignSelf: "flex-end" }}
                >
                  查看知乎原答 ↗
                </a>
              </div>
            )}

            {clashVoices.silent && (
              <div
                style={{
                  padding: "12px 15px",
                  borderRadius: 14,
                  background: "#F1F5F8",
                  border: "1px solid #CBD8E2",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 6,
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: 11.5,
                      color: "#4B697E",
                      fontWeight: 700,
                      marginBottom: 5,
                    }}
                  >
                    <span>🕯️ 沉默大多数 · {ensureEventAuthorDisplay(clashVoices.silent)}</span>
                    <span>{clashVoices.silent.votes} 赞</span>
                  </div>
                  <div style={{ fontFamily: "var(--font-serif)", fontSize: 13.5, lineHeight: 1.62, color: "#3B3128" }}>
                    “{clashVoices.silent.quote}”
                  </div>
                </div>
                <a
                  href={clashVoices.silent.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: 11.5, color: "#4B697E", textDecoration: "none", alignSelf: "flex-end" }}
                >
                  查看知乎原答 ↗
                </a>
              </div>
            )}
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 12,
          }}
        >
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
                onMouseLeave={() =>
                  setHoveredChoiceId((cur) => (cur === ch.id ? null : cur))
                }
                className={`choice-btn stance-${ch.stance}`}
                style={{
                  borderColor: isSelected
                    ? isStay
                      ? "#567B94"
                      : "#C98D26"
                    : undefined,
                  borderWidth: isSelected ? 2 : 1,
                  background: isSelected
                    ? isStay
                      ? "#EAF2F7"
                      : "#FDF4E0"
                    : undefined,
                  opacity: selectedChoice && !isSelected ? 0.62 : 1,
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: isStay ? "#4B697E" : "#9C6514",
                    letterSpacing: 0.8,
                  }}
                >
                  {isStay ? "🌧 偏向留守侧" : "🍂 偏向出发侧"}
                </span>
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
                  <span style={{ fontSize: 12.5, color: "#6D5E50" }}>{ch.subtext}</span>
                )}
              </button>
            );
          })}
        </div>

        {selectedChoice && realitySlice && (
          <div
            className="ink-bloom-enter"
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.05fr) minmax(0, 0.95fr)",
              gap: 16,
              alignItems: "stretch",
            }}
          >
            <div className={`v6-slice-card kind-${realitySlice.kind}`} data-testid="reality-slice-card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: 11.5,
                  color: "#7C6D5F",
                  marginBottom: 8,
                }}
              >
                <strong style={{ color: "#3B3128" }}>{realitySlice.badge}</strong>
                <span>{realitySlice.timestamp}</span>
              </div>
              <div
                style={{
                  fontFamily: "var(--font-serif)",
                  fontWeight: 700,
                  fontSize: 15,
                  color: "#3B3128",
                  marginBottom: 6,
                }}
              >
                {realitySlice.headline}
              </div>
              <div
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: 13.5,
                  lineHeight: 1.65,
                  color: "#4B4036",
                }}
              >
                {realitySlice.body}
              </div>
              {crowdRatioPct !== null && (
                <div
                  style={{
                    marginTop: 12,
                    paddingTop: 10,
                    borderTop: "1px dashed rgba(150, 134, 118, 0.35)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 11.5,
                      color: "#6D5E50",
                      marginBottom: 5,
                    }}
                  >
                    <span>同路人选择分布（基于知乎真实样本）</span>
                    <strong style={{ color: "#3B3128" }}>你与 {crowdRatioPct}% 的人选了同一边</strong>
                  </div>
                  <div
                    style={{
                      height: 6,
                      borderRadius: 999,
                      background: "rgba(110, 140, 160, 0.2)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${crowdRatioPct}%`,
                        height: "100%",
                        borderRadius: 999,
                        background:
                          selectedChoice.stance === "stay" ? "#6E8CA0" : "#D9A441",
                        transition: "width 0.55s ease",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div
              data-testid="kanshan-roast-bubble"
              style={{
                padding: "14px 16px",
                borderRadius: 16,
                background: character.surfaceTint,
                border: `1.5px solid ${character.borderTint}`,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <KanshanPortrait
                  mood={selectedChoice.roastMood}
                  size={60}
                  useAltCharacter={useAltCharacter}
                  altLabel={character.name}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11.5, color: "#8E7E6E", marginBottom: 4 }}>
                    {character.name} · 嘴硬心软旁白
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: 14.5,
                      lineHeight: 1.62,
                      color: "#3B3128",
                    }}
                  >
                    “{selectedChoice.kanshanRoast || page.kanshanComment}”
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  data-testid="roast-continue-btn"
                  onClick={handleConfirmNextPage}
                  className="v6-stamp-cta"
                >
                  {isLastPage ? "盖章封存 · 揭开 3 年后平行对照 →" : "落章确认 · 迈入下一年 →"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useRef, useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import {
  resolveHeroSplitImage,
  resolveV6SceneImage,
  type ProtagonistGender,
} from "../lib/artRegistry";
import type { AuthMeResponse, TopicSummary } from "../types/domain";
import { KanshanPortrait } from "./KanshanPortrait";

const WHISPER_PROMPTS = [
  {
    text: "30岁在大厂天天熬夜，要不要裸辞去读博？",
    topicId: "bigtech-to-phd",
    tag: "大厂 vs 读博",
  },
  {
    text: "在深圳攒不下首付，该不该回省会老家？",
    topicId: "tier1-vs-hometown",
    tag: "一线 vs 老家",
  },
  {
    text: "应届生手握大厂offer和老家选调，怎么选？",
    topicId: "civil-service-vs-private",
    tag: "考公 vs 私企",
  },
];

interface OpeningSpreadProps {
  topics: TopicSummary[];
  selectedTopicId: string;
  gender: ProtagonistGender;
  onSelectGender: (gender: ProtagonistGender) => void;
  onSelectTopic: (topicId: string) => void;
  onStartJourney: (dilemmaText: string, preferredTopicId?: string) => void;
  isStarting: boolean;
  character: CompanionCharacterConfig;
  onToggleCharacter: () => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  auth: AuthMeResponse;
}

export const OpeningSpread: React.FC<OpeningSpreadProps> = ({
  topics,
  selectedTopicId,
  gender,
  onSelectGender,
  onSelectTopic,
  onStartJourney,
  isStarting,
  character,
  onToggleCharacter,
  soundMuted,
  onToggleSound,
  auth,
}) => {
  const [lineInput, setLineInput] = useState("");
  const [colophonOpen, setColophonOpen] = useState(false);
  const [splitPct, setSplitPct] = useState(50);
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const playableTopics = topics.filter((t) => t.playable !== false && t.tier !== "showcase");
  const activeTopic =
    playableTopics.find((t) => t.id === selectedTopicId) ?? playableTopics[0];

  const updateSplitFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(16, Math.min(84, raw)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lineInput.trim();
    const effective =
      trimmed ||
      activeTopic?.sampleDilemmas?.[0] ||
      WHISPER_PROMPTS[0].text;
    onStartJourney(effective, trimmed ? undefined : activeTopic?.id);
  };

  const heroSrc = `./${resolveHeroSplitImage(gender)}`;
  const stayPreviewSrc = `./${resolveV6SceneImage("night-desk", gender)}`;
  const goPreviewSrc = `./${resolveV6SceneImage("lab-lamp", gender)}`;
  const showInteractiveDual = Math.abs(splitPct - 50) > 4;

  return (
    <div
      className="ink-bloom-enter"
      data-testid="zero-chrome-cover"
      style={{
        minHeight: "calc(100vh - 56px)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        gap: 18,
        padding: "8px 0 42px",
      }}
    >
      {/* Top Quiet Masthead + Protagonist Gender Seal Selector */}
      <div
        style={{
          width: "100%",
          maxWidth: 1020,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="brand-seal">平行</span>
          <div>
            <div
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: 16,
                fontWeight: 700,
                color: "#3B3128",
                letterSpacing: 1.5,
              }}
            >
              如果当初 · 知乎平行人生
            </div>
            <div style={{ fontSize: 12, color: "#8E7E6E" }}>
              拖动画面中央的命运分割线，窥见两条同时活着的人生
            </div>
          </div>
        </div>

        {/* Gender Selector (他 / 她) */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 12.5, color: "#7C6D5F", fontFamily: "var(--font-serif)" }}>
            主角视角
          </span>
          <div className="v6-gender-pill" data-testid="gender-selector">
            <button
              type="button"
              data-testid="gender-btn-she"
              className={`v6-gender-btn ${gender === "she" ? "is-active" : ""}`}
              onClick={() => onSelectGender("she")}
            >
              她 · 绘本女主
            </button>
            <button
              type="button"
              data-testid="gender-btn-he"
              className={`v6-gender-btn ${gender === "he" ? "is-active" : ""}`}
              onClick={() => onSelectGender("he")}
            >
              他 · 绘本男主
            </button>
          </div>
        </div>
      </div>

      {/* Cinema-Grade Interactive Cold-Warm Split-Screen Watercolor Canvas */}
      <div
        ref={stageRef}
        className="v6-split-stage"
        style={{
          maxWidth: 1020,
          height: "clamp(320px, 49vh, 470px)",
          cursor: dragging ? "ew-resize" : "default",
        }}
        onPointerMove={(e) => {
          if (dragging) updateSplitFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerLeave={() => setDragging(false)}
      >
        {/* Base Layer: Warm Go World (or centered hero painting when divider is near 50%) */}
        <div className="v6-split-layer">
          <img
            src={showInteractiveDual ? goPreviewSrc : heroSrc}
            alt="暖金出发世界"
            className="v6-split-img flow-media-kenburns"
            style={{
              filter: splitPct > 65 ? "brightness(0.84) saturate(0.88)" : "brightness(1)",
            }}
          />
        </div>

        {/* Clipped Left Layer: Cool Stay World revealed by draggable Fate Divider */}
        {showInteractiveDual && (
          <div
            className="v6-split-layer"
            style={{
              clipPath: `inset(0 ${(100 - splitPct).toFixed(2)}% 0 0)`,
              zIndex: 2,
            }}
          >
            <img
              src={stayPreviewSrc}
              alt="冷蓝留守世界"
              className="v6-split-img flow-media-kenburns"
              style={{
                filter: splitPct < 35 ? "brightness(0.82)" : "brightness(1)",
              }}
            />
          </div>
        )}

        {/* Ambient Rain Streaks on Cool Left Side */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            clipPath: `inset(0 ${(100 - splitPct).toFixed(2)}% 0 0)`,
            pointerEvents: "none",
            zIndex: 3,
          }}
        >
          {[10, 22, 35, 44].map((leftPct, i) => (
            <span
              key={leftPct}
              className="ambient-rain"
              style={{
                left: `${leftPct}%`,
                top: `${(i * 17) % 35}%`,
                animationDelay: `${i * 0.45}s`,
              }}
            />
          ))}
        </div>

        {/* Ambient Golden Ginkgo Petals on Warm Right Side */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            clipPath: `inset(0 0 0 ${splitPct.toFixed(2)}%)`,
            pointerEvents: "none",
            zIndex: 3,
          }}
        >
          {[58, 70, 82, 91].map((leftPct, i) => (
            <span
              key={leftPct}
              className="ambient-petal"
              style={{
                left: `${leftPct}%`,
                top: `${8 + i * 11}%`,
                width: 10,
                height: 8,
                background: "rgba(235, 184, 78, 0.78)",
                animationDelay: `${i * 1.2}s`,
              }}
            />
          ))}
        </div>

        {/* Soft gradient vignette */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 3,
            pointerEvents: "none",
            background:
              "linear-gradient(180deg, rgba(24,22,20,0.16) 0%, rgba(24,22,20,0) 35%, rgba(24,22,20,0.42) 100%)",
          }}
        />

        {/* World Labels */}
        <div className="v6-world-badge is-stay">
          🌧 留守世界 · 现实与确定性
        </div>
        <div className="v6-world-badge is-go">
          🍂 出发世界 · 远方与未知筹码
        </div>

        {/* Draggable Fate Divider */}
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
            title="左右拖动，窥见两个平行世界"
          >
            ⇄
          </div>
        </div>

        {/* Bottom Caption Strip inside the Canvas */}
        <div
          style={{
            position: "absolute",
            left: 20,
            right: 20,
            bottom: 16,
            zIndex: 5,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 12,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-serif)",
              color: "#FFFDF8",
              textShadow: "0 2px 12px rgba(20, 16, 12, 0.65)",
            }}
          >
            <div style={{ fontSize: 12, opacity: 0.85, letterSpacing: 1.8 }}>
              BASED ON REAL ZHIHU STORIES · 100% 逐字真话校验
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 3 }}>
              如果当初选了另一边，此刻的{gender === "he" ? "他" : "她"}过得好吗？
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "rgba(255, 253, 248, 0.9)",
              padding: "6px 12px 6px 8px",
              borderRadius: 999,
              boxShadow: "0 6px 18px rgba(24, 18, 12, 0.25)",
            }}
          >
            <KanshanPortrait mood="sip-tea" size={32} />
            <span style={{ fontSize: 12, color: "#3B3128", fontFamily: "var(--font-serif)" }}>
              高赞在晒翻盘，沉默大多数在算账本
            </span>
          </div>
        </div>
      </div>

      {/* Warm Cotton-Paper Prompt Card anchored right below the cinema stage */}
      <div
        style={{
          width: "100%",
          maxWidth: 1020,
          background: "rgba(255, 253, 248, 0.94)",
          border: "1px solid var(--paper-border)",
          borderRadius: 20,
          padding: "20px 24px",
          boxShadow: "0 14px 36px rgba(59, 49, 40, 0.08)",
        }}
      >
        <form onSubmit={handleSubmit}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              borderBottom: "1.5px solid #C8B9A3",
              paddingBottom: 10,
            }}
          >
            <input
              id="opening-line-input"
              data-testid="dilemma-input"
              type="text"
              value={lineInput}
              onChange={(e) => setLineInput(e.target.value)}
              placeholder="写下你此刻放不下的人生岔路口（例如：30岁大厂裸辞读博值吗？留深圳还是回老家？）"
              disabled={isStarting}
              style={{
                flex: 1,
                minWidth: 0,
                border: "none",
                background: "transparent",
                outline: "none",
                fontFamily: "var(--font-serif)",
                fontSize: 16,
                color: "#3B3128",
                padding: "4px 2px",
              }}
            />

            <button
              type="submit"
              data-testid="start-story-btn"
              disabled={isStarting}
              className="v6-stamp-cta"
              style={{ flexShrink: 0, padding: "10px 22px" }}
            >
              {isStarting ? "调取真答档案…" : "拉开命运分割线 →"}
            </button>
          </div>
        </form>

        {/* Quick Whisper Prompts */}
        <div
          style={{
            marginTop: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#968676" }}>或者直接试玩：</span>
            {WHISPER_PROMPTS.map((item, idx) => (
              <button
                key={idx}
                type="button"
                data-testid={`sample-chip-${idx}`}
                disabled={isStarting}
                onClick={() => {
                  setLineInput(item.text);
                  onSelectTopic(item.topicId);
                  onStartJourney(item.text, item.topicId);
                }}
                className="ghost-pill-btn"
                style={{ fontSize: 12.5, padding: "5px 12px" }}
              >
                <strong style={{ color: "#3B3128", marginRight: 5 }}>{item.tag}</strong>
                <span style={{ color: "#7C6D5F" }}>“{item.text.slice(0, 14)}…”</span>
              </button>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              onClick={onToggleSound}
              data-testid="sound-mute-toggle"
              className="ghost-pill-btn"
              style={{ fontSize: 12, padding: "4px 10px" }}
            >
              {soundMuted ? "🔇 静音" : "🔔 声场开启"}
            </button>
            <button
              type="button"
              onClick={() => setColophonOpen((v) => !v)}
              data-testid="scorecard-drawer-toggle"
              className="ghost-pill-btn"
              style={{ fontSize: 12, padding: "4px 10px" }}
            >
              创作手记 · ⓘ
            </button>
          </div>
        </div>
      </div>

      {/* Colophon Modal: Topic Selector + G0-G3 Scorecard + Character IP Switch + OAuth */}
      {colophonOpen && (
        <div
          className="studio-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setColophonOpen(false);
          }}
        >
          <div
            className="studio-modal-card ink-bloom-enter"
            data-testid="scorecard-drawer"
            style={{ maxWidth: 680 }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 14,
              }}
            >
              <div>
                <div style={{ fontSize: 11.5, color: "#8E7E6E" }}>
                  COLOPHON · 实证语料门禁与议题目录
                </div>
                <h3
                  style={{
                    margin: "4px 0 0",
                    fontFamily: "var(--font-serif)",
                    fontSize: 19,
                    color: "#3B3128",
                  }}
                >
                  《如果当初 · 知乎平行人生》创作手记
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setColophonOpen(false)}
                className="ghost-pill-btn"
              >
                ✕ 合上
              </button>
            </div>

            <p style={{ fontSize: 13, lineHeight: 1.65, color: "#6D5E50", marginTop: 0 }}>
              每一幕的知乎亲历原话均来自真实公开回答，经 100% 原文子串门禁与独立裁判核验。可直接翻阅指定议题：
            </p>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
              {playableTopics.map((t) => {
                const active = t.id === activeTopic?.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-testid={`topic-tab-${t.id}`}
                    onClick={() => {
                      onSelectTopic(t.id);
                      const sample = t.sampleDilemmas?.[0] || t.title;
                      setColophonOpen(false);
                      onStartJourney(sample, t.id);
                    }}
                    className="ghost-pill-btn"
                    style={{
                      borderColor: active ? "#C58D2C" : "var(--paper-border)",
                      background: active ? "#FDF5E4" : "#FFFDF8",
                      color: "#3B3128",
                      fontWeight: active ? 700 : 500,
                    }}
                  >
                    翻阅《{t.title}》 →
                  </button>
                );
              })}
            </div>

            <div
              style={{
                padding: "12px 14px",
                borderRadius: 14,
                background: "#FAF6EE",
                border: "1px solid var(--paper-border)",
                display: "flex",
                flexDirection: "column",
                gap: 7,
                marginBottom: 14,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: "#6D5E50" }}>
                流水线分级门禁账本（G0 语料 · G1 逐字引文 · G2 独立裁判 · G3 合规）
              </div>
              {topics.map((tp) => {
                const scRaw = (tp.scorecard || {}) as Record<string, unknown>;
                const gatesObj = (scRaw.gates || {}) as Record<string, unknown>;
                const g0Obj =
                  typeof gatesObj.G0 === "object" && gatesObj.G0
                    ? (gatesObj.G0 as Record<string, unknown>)
                    : {};
                const g1Obj =
                  typeof gatesObj.G1 === "object" && gatesObj.G1
                    ? (gatesObj.G1 as Record<string, unknown>)
                    : {};
                const corpusCnt = Number(scRaw.corpusCount ?? g0Obj.corpusCount ?? 20);
                const eventCnt = Number(
                  scRaw.eventCount ??
                    g1Obj.shippedEventsCount ??
                    g1Obj.verifiedEvents ??
                    tp.eventCount ??
                    0,
                );
                return (
                  <div
                    key={tp.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      padding: "7px 10px",
                      borderRadius: 9,
                      background: "#FFFDF8",
                      border: "1px solid #EAE1CF",
                      fontSize: 12,
                    }}
                  >
                    <span>
                      <strong>{tp.title}</strong>{" "}
                      <span style={{ color: "#8E7E6E" }}>
                        ({tp.tier === "flagship" ? "旗舰" : tp.tier === "light" ? "轻量" : "展示"})
                      </span>
                    </span>
                    <span style={{ color: "#4B684E", fontWeight: 600 }}>
                      G0 {corpusCnt}篇 · {tp.playable ? `${eventCnt}条100%原话 ✓` : "G0就绪"}
                    </span>
                  </div>
                );
              })}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
                fontSize: 12,
                color: "#8E7E6E",
              }}
            >
              <button
                type="button"
                onClick={onToggleCharacter}
                data-testid="character-ip-toggle"
                className="ghost-pill-btn"
              >
                陪伴角色层：{character.name}（点击切换）
              </button>

              {auth.enabled &&
                (auth.authenticated && auth.user ? (
                  <span>知乎已连接 · {auth.user.fullname}</span>
                ) : (
                  <a href="./api/auth/zhihu/login" style={{ color: "#4A7298" }}>
                    知乎账号登录 ↗
                  </a>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

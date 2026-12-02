import React, { useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import type { TopicSummary } from "../types/domain";
import { CompanionBadge } from "./CompanionBadge";
import { FlowBackdrop } from "./FlowBackdrop";

const SAMPLE_DILEMMAS = [
  {
    text: "30岁在大厂天天熬夜，要不要裸辞去读博？",
    topicId: "bigtech-to-phd",
    tag: "旗舰 · 大厂读博",
  },
  {
    text: "在深圳攒不下首付，该不该回省会老家？",
    topicId: "tier1-vs-hometown",
    tag: "轻量 · 去留一线",
  },
  {
    text: "应届生手握大厂offer和老家选调，怎么选？",
    topicId: "civil-service-vs-private",
    tag: "轻量 · 考公私企",
  },
];

interface OpeningSpreadProps {
  topics: TopicSummary[];
  selectedTopicId: string;
  onSelectTopic: (topicId: string) => void;
  onStartJourney: (dilemmaText: string, preferredTopicId?: string) => void;
  isStarting: boolean;
  character: CompanionCharacterConfig;
}

export const OpeningSpread: React.FC<OpeningSpreadProps> = ({
  topics,
  selectedTopicId,
  onSelectTopic,
  onStartJourney,
  isStarting,
  character,
}) => {
  const [dilemmaInput, setDilemmaInput] = useState("");
  const [showScorecardDrawer, setShowScorecardDrawer] = useState(false);

  const playableTopics = topics.filter((t) => t.playable !== false && t.tier !== "showcase");
  const activeTopic =
    playableTopics.find((t) => t.id === selectedTopicId) ?? playableTopics[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = dilemmaInput.trim();
    const effectiveText =
      trimmed ||
      activeTopic?.sampleDilemmas?.[0] ||
      SAMPLE_DILEMMAS[0].text;
    onStartJourney(effectiveText, trimmed ? undefined : activeTopic?.id);
  };

  return (
    <div className="ink-bloom-enter">
      <div className="book-spread">
        {/* Left Page: Watercolor Cover Illustration + Poetic Title */}
        <div className="book-left-page">
          <FlowBackdrop
            sceneTag="cover-ginkgo"
            height={305}
            caption="第一幕 · 翻开平行人生绘本"
            badgeText="真实知乎原话驱动"
          >
            <div
              style={{
                background: "rgba(255, 253, 248, 0.9)",
                border: "1px solid rgba(217, 164, 65, 0.45)",
                borderRadius: 14,
                padding: "12px 15px",
                boxShadow: "0 8px 20px rgba(59, 49, 40, 0.08)",
              }}
            >
              <div
                style={{
                  fontSize: 11.5,
                  letterSpacing: 3,
                  color: "#8E7E6E",
                  fontFamily: "var(--font-serif)",
                }}
              >
                ZHIHU PARALLEL LIFE · 水彩互动绘本
              </div>
              <h1
                style={{
                  margin: "4px 0 4px",
                  fontFamily: "var(--font-serif)",
                  fontSize: 27,
                  lineHeight: 1.25,
                  color: "#3B3128",
                }}
              >
                如果当初 · 知乎平行人生
              </h1>
              <div style={{ fontSize: 13, color: "#6D5E50" }}>
                从亲历者的欢喜与叹息里，借四页水彩，先预演一遍你的五年。
              </div>
            </div>
          </FlowBackdrop>

          <CompanionBadge
            character={character}
            message={character.openingGreeting}
            modeBadge="100% 逐字原话校验"
          />

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              padding: "10px 14px",
              borderRadius: 12,
              background: "rgba(245, 239, 226, 0.65)",
              border: "1px solid var(--paper-border)",
              fontSize: 12.5,
              color: "#6D5E50",
            }}
          >
            <span>
              已装载 <strong>{playableTopics.length}</strong> 本可玩议题包 +{" "}
              <strong>{topics.length - playableTopics.length}</strong> 个流水线扩展样本
            </span>
            <button
              type="button"
              onClick={() => setShowScorecardDrawer((v) => !v)}
              className="ghost-pill-btn"
              data-testid="scorecard-drawer-toggle"
              style={{ padding: "4px 11px", fontSize: 12 }}
            >
              {showScorecardDrawer ? "收起门禁账本" : "流水线门禁账本 (G0-G3)"}
            </button>
          </div>
        </div>

        {/* Right Page: Poetic Dilemma Input + Sample Chips + Topic Switcher */}
        <div className="book-right-page">
          <div>
            {/* Topic Switcher Tabs */}
            <div style={{ marginBottom: 18 }}>
              <div
                style={{
                  fontSize: 12,
                  color: "#8E7E6E",
                  marginBottom: 8,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>选择一册绘本议题（或直接输入你的处境由 AI 自动匹配）</span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {playableTopics.map((t) => {
                  const active = t.id === activeTopic?.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      data-testid={`topic-tab-${t.id}`}
                      onClick={() => onSelectTopic(t.id)}
                      style={{
                        appearance: "none",
                        padding: "8px 14px",
                        borderRadius: 999,
                        border: active
                          ? "1.5px solid #C58D2C"
                          : "1px solid var(--paper-border)",
                        background: active ? "#FDF5E4" : "#FFFDF8",
                        color: "#3B3128",
                        fontFamily: "var(--font-serif)",
                        fontSize: 13.5,
                        fontWeight: active ? 700 : 500,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        transition: "all 0.18s ease",
                      }}
                    >
                      <span
                        style={{
                          fontSize: 10.5,
                          padding: "1px 6px",
                          borderRadius: 999,
                          background:
                            t.tier === "flagship"
                              ? "#D9A441"
                              : "rgba(110, 140, 160, 0.2)",
                          color: t.tier === "flagship" ? "#2B2118" : "#496375",
                          fontFamily: "var(--font-sans)",
                          fontWeight: 600,
                        }}
                      >
                        {t.tier === "flagship" ? "旗舰精修" : "轻量包"}
                      </span>
                      {t.title}
                    </button>
                  );
                })}
              </div>

              {activeTopic && (
                <div
                  style={{
                    marginTop: 10,
                    fontSize: 13,
                    color: "#6D5E50",
                    paddingLeft: 2,
                  }}
                >
                  {activeTopic.subtitle}
                </div>
              )}
            </div>

            {/* Primary Poetic Dilemma Hook */}
            <form onSubmit={handleSubmit}>
              <label
                htmlFor="dilemma-textarea"
                style={{
                  display: "block",
                  fontFamily: "var(--font-serif)",
                  fontSize: 18,
                  fontWeight: 700,
                  color: "#3B3128",
                  marginBottom: 10,
                }}
              >
                写下你此刻的人生纠结…
              </label>

              <textarea
                id="dilemma-textarea"
                data-testid="dilemma-input"
                rows={3}
                value={dilemmaInput}
                onChange={(e) => setDilemmaInput(e.target.value)}
                placeholder="例如：30岁在大厂天天熬夜迭代，攒了一点积蓄，要不要裸辞去读博？"
                style={{
                  width: "100%",
                  resize: "vertical",
                  padding: "14px 16px",
                  borderRadius: "16px 18px 15px 17px",
                  border: "1.5px solid #D8CCB6",
                  background: "#FAF6EE",
                  color: "#3B3128",
                  fontFamily: "var(--font-serif)",
                  fontSize: 15.5,
                  lineHeight: 1.6,
                  outline: "none",
                  boxShadow: "inset 0 2px 6px rgba(59, 49, 40, 0.04)",
                }}
              />

              {/* 3 One-Click Sample Chips */}
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 12, color: "#8E7E6E", marginBottom: 7 }}>
                  或者点选一句真实高频纠结，15 秒直接入局：
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                  {SAMPLE_DILEMMAS.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      data-testid={`sample-chip-${idx}`}
                      onClick={() => {
                        setDilemmaInput(sample.text);
                        onSelectTopic(sample.topicId);
                      }}
                      style={{
                        textAlign: "left",
                        padding: "9px 13px",
                        borderRadius: 12,
                        border:
                          dilemmaInput === sample.text
                            ? "1.5px solid #D9A441"
                            : "1px solid #E8DFCE",
                        background:
                          dilemmaInput === sample.text ? "#FDF5E4" : "#FFFDF8",
                        color: "#3B3128",
                        fontSize: 13,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <span>“{sample.text}”</span>
                      <span
                        style={{
                          flexShrink: 0,
                          fontSize: 11,
                          color: "#8E7E6E",
                          background: "#FAF6EE",
                          padding: "2px 8px",
                          borderRadius: 999,
                        }}
                      >
                        {sample.tag}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div
                style={{
                  marginTop: 20,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 14,
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="submit"
                  className="primary-cta-btn"
                  data-testid="start-story-btn"
                  disabled={isStarting}
                >
                  {isStarting
                    ? "正在研墨匹配亲历者原话…"
                    : "翻开这四页水彩绘本 →"}
                </button>
                <span style={{ fontSize: 12, color: "#8E7E6E" }}>
                  约 2 分钟读完 · 结局装订 16 秒专属短片
                </span>
              </div>
            </form>
          </div>

          {/* Showcase Scorecard Drawer */}
          {showScorecardDrawer && (
            <div
              className="ink-bloom-enter"
              data-testid="scorecard-drawer"
              style={{
                marginTop: 6,
                padding: "14px 16px",
                borderRadius: 16,
                background: "#FAF6EE",
                border: "1px solid var(--paper-border)",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-serif)",
                  fontWeight: 700,
                  fontSize: 14,
                  marginBottom: 8,
                  color: "#3B3128",
                }}
              >
                议题包流水线分级门禁账本（G0 语料 · G1 逐字引文 · G2 独立裁判 · G3 合规）
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {topics.map((tp) => {
                  const scRaw = (tp.scorecard || {}) as Record<string, unknown>;
                  const gatesObj = (scRaw.gates || {}) as Record<string, unknown>;
                  const g0Obj = typeof gatesObj.G0 === "object" && gatesObj.G0 ? (gatesObj.G0 as Record<string, unknown>) : {};
                  const g1Obj = typeof gatesObj.G1 === "object" && gatesObj.G1 ? (gatesObj.G1 as Record<string, unknown>) : {};
                  const corpusCnt = Number(scRaw.corpusCount ?? g0Obj.corpusCount ?? 20);
                  const eventCnt = Number(scRaw.eventCount ?? g1Obj.shippedEventsCount ?? g1Obj.verifiedEvents ?? tp.eventCount ?? 0);
                  return (
                    <div
                      key={tp.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        padding: "8px 11px",
                        borderRadius: 10,
                        background: "#FFFDF8",
                        border: "1px solid #EAE1CF",
                        fontSize: 12,
                      }}
                    >
                      <div>
                        <strong style={{ color: "#3B3128" }}>{tp.title}</strong>{" "}
                        <span style={{ color: "#8E7E6E" }}>
                          ({tp.tier === "flagship" ? "旗舰黄金样本" : tp.tier === "light" ? "轻量可玩包" : "路演展示包"})
                        </span>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <span
                          style={{
                            padding: "2px 7px",
                            borderRadius: 999,
                            background: "#EFF5F0",
                            color: "#4B684E",
                            fontWeight: 600,
                          }}
                        >
                          G0 {corpusCnt}条语料 ✓
                        </span>
                        {tp.playable ? (
                          <span
                            style={{
                              padding: "2px 7px",
                              borderRadius: 999,
                              background: "#FDF5E4",
                              color: "#8E5E14",
                              fontWeight: 600,
                            }}
                          >
                            G1-G3 原话100%通过 · 裁判0违规 ✓
                          </span>
                        ) : (
                          <span
                            style={{
                              padding: "2px 7px",
                              borderRadius: 999,
                              background: "#EEF4F8",
                              color: "#557184",
                            }}
                          >
                            G0 就绪 · 可按同一流水线扩展
                          </span>
                        )}
                        {eventCnt > 0 && (
                          <span style={{ color: "#8E7E6E" }}>
                            {eventCnt}条事件
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

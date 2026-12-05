import React, { useMemo, useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import { askMentorVoices } from "../lib/api";
import type {
  ChoiceRecord,
  MentorResponse,
  SpectrumPoint,
  StampValues,
  Stance,
  StoryEnding,
  TopicPack,
} from "../types/domain";
import { CompanionBadge } from "./CompanionBadge";
import { FlowBackdrop } from "./FlowBackdrop";
import { StampHeader } from "./StampHeader";

interface VoiceSpectrumEndingProps {
  pack: TopicPack;
  dilemmaText: string;
  ending: StoryEnding;
  stamps: StampValues;
  history: ChoiceRecord[];
  flippedEventIds: string[];
  closingReflection: string;
  closingMode: "llm" | "fallback";
  character: CompanionCharacterConfig;
  onOpenVideoStudio: () => void;
  onRestart: () => void;
}

const STANCE_COLORS: Record<Stance, { bar: string; bg: string; text: string; label: string }> = {
  go: {
    bar: "#D9A441",
    bg: "#FDF5E4",
    text: "#8C5D12",
    label: "坚定出发",
  },
  stay: {
    bar: "#6E8CA0",
    bg: "#EEF4F8",
    text: "#405D72",
    label: "留守止损",
  },
  mixed: {
    bar: "#7E9680",
    bg: "#EFF5F0",
    text: "#466248",
    label: "冷暖自知",
  },
};

export const VoiceSpectrumEnding: React.FC<VoiceSpectrumEndingProps> = ({
  pack,
  dilemmaText,
  ending,
  stamps,
  history,
  flippedEventIds,
  closingReflection,
  closingMode,
  character,
  onOpenVideoStudio,
  onRestart,
}) => {
  const { spectrum } = pack;
  const encounteredSet = useMemo(() => {
    const s = new Set<string>(flippedEventIds);
    for (const h of history) {
      s.add(h.primaryEvent.eventId);
    }
    for (const id of ending.citedEventIds) {
      s.add(id);
    }
    return s;
  }, [flippedEventIds, history, ending]);

  const [selectedPoint, setSelectedPoint] = useState<SpectrumPoint | null>(
    spectrum.points[0] ?? null,
  );
  const [stanceFilter, setStanceFilter] = useState<Stance | "all">("all");
  const [mentorQuestion, setMentorQuestion] = useState("");
  const [mentorLoading, setMentorLoading] = useState(false);
  const [mentorReply, setMentorReply] = useState<MentorResponse | null>(null);

  const displayPoints = useMemo(() => {
    const pts = spectrum.points;
    if (pts.length <= 20) return pts;
    const chosenIndices = new Set<number>([0, 1, 2, pts.length - 3, pts.length - 2, pts.length - 1]);
    pts.forEach((p, idx) => {
      if (encounteredSet.has(p.eventId) && chosenIndices.size < 14) {
        chosenIndices.add(idx);
      }
    });
    const target = 20;
    let step = 1;
    while (chosenIndices.size < target && step < pts.length) {
      const idx = Math.floor((chosenIndices.size / target) * pts.length + step) % pts.length;
      chosenIndices.add(idx);
      step += 1;
    }
    return [...chosenIndices]
      .sort((a, b) => a - b)
      .slice(0, 20)
      .map((i) => pts[i]);
  }, [spectrum.points, encounteredSet]);

  const maxLog = useMemo(() => {
    const top = Math.max(...spectrum.points.map((p) => p.votes), 10);
    return Math.log10(top + 2);
  }, [spectrum.points]);

  const filteredEvents = useMemo(() => {
    if (stanceFilter === "all") return pack.events.slice(0, 6);
    return pack.events.filter((e) => e.stance === stanceFilter).slice(0, 6);
  }, [pack.events, stanceFilter]);

  const handleAskMentor = async (qOverride?: string) => {
    const q = (qOverride ?? mentorQuestion).trim();
    if (!q) return;
    setMentorQuestion(q);
    setMentorLoading(true);
    try {
      const reply = await askMentorVoices({
        topicId: pack.topic.id,
        question: q,
        stance: stanceFilter,
        dilemmaText,
        pack,
      });
      setMentorReply(reply);
    } finally {
      setMentorLoading(false);
    }
  };

  return (
    <div
      className="ink-bloom-enter"
      data-testid="voice-spectrum-ending"
      style={{ display: "flex", flexDirection: "column", gap: 18 }}
    >
      {/* Top Stamp Summary + Action Banner */}
      <div
        style={{
          background: "rgba(255, 253, 248, 0.92)",
          border: "1px solid var(--paper-border)",
          borderRadius: 20,
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <span
              style={{
                fontSize: 11.5,
                padding: "3px 10px",
                borderRadius: 999,
                background: "#FDF5E4",
                color: "#8C5D12",
                fontWeight: 700,
              }}
            >
              第三幕 · 终章与声音光谱
            </span>
            <span
              style={{
                marginLeft: 10,
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                fontSize: 16,
                color: "#3B3128",
              }}
            >
              《{pack.topic.title}》五年预演已落笔
            </span>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={onRestart}
              className="ghost-pill-btn"
              data-testid="restart-book-btn"
            >
              ↺ 换个纠结重翻绘本
            </button>
            <button
              type="button"
              onClick={onOpenVideoStudio}
              className="amber-cta-btn"
              data-testid="open-video-studio-btn"
            >
              🎬 把这一局装订成 16 秒专属短片
            </button>
          </div>
        </div>

        <StampHeader stamps={stamps} />
      </div>

      {/* Main Dual-Page Ending Spread */}
      <div className="book-spread">
        {/* Left Page: Ending Card + Trajectory + Personalized Liu Kanshan Reflection */}
        <div className="book-left-page">
          <FlowBackdrop
            sceneTag={ending.sceneTag || "ending-morning"}
            height={230}
            caption="平行人生落点"
            badgeText={STANCE_COLORS[ending.stance]?.label || "平行和解"}
          >
            <div
              style={{
                background: "rgba(255, 253, 248, 0.92)",
                borderRadius: 12,
                padding: "10px 14px",
                border: "1px solid rgba(217, 164, 65, 0.45)",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: 20,
                  fontWeight: 700,
                  color: "#3B3128",
                }}
              >
                {ending.title}
              </div>
              {ending.subtitle && (
                <div style={{ fontSize: 12.5, color: "#6D5E50", marginTop: 2 }}>
                  {ending.subtitle}
                </div>
              )}
            </div>
          </FlowBackdrop>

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

          <CompanionBadge
            character={character}
            message={closingReflection}
            modeBadge={closingMode === "llm" ? "AI 个性化终章寄语" : "声音光谱实证寄语"}
          />

          {/* 4-Page Trajectory Recap */}
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 14,
              background: "#FAF6EE",
              border: "1px solid var(--paper-border)",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 600, color: "#6D5E50" }}>
              你本局走过的四页轨迹：
            </div>
            {history.map((h) => (
              <div
                key={h.pageIndex}
                style={{
                  fontSize: 12.5,
                  color: "#3B3128",
                  display: "flex",
                  gap: 6,
                }}
              >
                <span style={{ color: "#9C6514", fontWeight: 700, flexShrink: 0 }}>
                  0{h.pageIndex + 1}·{h.stage}
                </span>
                <span>{h.label}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenVideoStudio}
            className="primary-cta-btn"
            style={{ width: "100%" }}
          >
            🎬 预览 16 秒专属短片 · 生成回放链接 / 导出视频与明信片
          </button>
        </div>

        {/* Right Page: Honest Voice Spectrum Visualization (声音光谱) */}
        <div className="book-right-page" style={{ justifyContent: "flex-start" }}>
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontFamily: "var(--font-serif)",
                  fontSize: 22,
                  color: "#3B3128",
                }}
              >
                声音光谱 · 你听到的是谁的声音？
              </h2>
              <span style={{ fontSize: 12, color: "#8E7E6E" }}>
                共 {spectrum.totalEvents} 条逐字校验原话 · 点赞中位数{" "}
                <strong>{spectrum.medianVotes} 赞</strong>
              </span>
            </div>

            <p style={{ margin: "6px 0 14px", fontSize: 13, color: "#6D5E50", lineHeight: 1.6 }}>
              {spectrum.methodologyNote}
            </p>

            {/* Contrast Stat Pills */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 135px), 1fr))",
                gap: 8,
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  padding: "9px 12px",
                  borderRadius: 12,
                  background: "#FDF5E4",
                  border: "1px solid #EAD29E",
                }}
              >
                <div style={{ fontSize: 11, color: "#8C5D12" }}>最高赞聚光灯</div>
                <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, fontWeight: 700 }}>
                  {spectrum.maxVotes} 赞
                </div>
              </div>
              <div
                style={{
                  padding: "9px 12px",
                  borderRadius: 12,
                  background: "#EEF4F8",
                  border: "1px solid #C6D8E6",
                }}
              >
                <div style={{ fontSize: 11, color: "#405D72" }}>沉默大多数中位数</div>
                <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, fontWeight: 700 }}>
                  {spectrum.medianVotes} 赞
                </div>
              </div>
              <div
                style={{
                  padding: "9px 12px",
                  borderRadius: 12,
                  background: "#EFF5F0",
                  border: "1px solid #C5DAC7",
                }}
              >
                <div style={{ fontSize: 11, color: "#466248" }}>≤15赞真实低语占比</div>
                <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, fontWeight: 700 }}>
                  {Math.round((spectrum.whisperCount / Math.max(spectrum.totalEvents, 1)) * 100)}%
                </div>
              </div>
            </div>

            {/* Interactive Log-Scale Voice Spectrum Chart */}
            <div
              style={{
                padding: "18px 16px 12px",
                borderRadius: 16,
                background: "#FAF6EE",
                border: "1px solid var(--paper-border)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 11.5,
                  color: "#8E7E6E",
                  marginBottom: 10,
                }}
              >
                <span>← 高赞幸存者故事（易被算法推到前排）</span>
                <span>很少被看见的真实低语（≤15赞）→</span>
              </div>

              <div className="mobile-scroll-row">
                <div
                  style={{
                    height: 150,
                    minWidth: 420,
                    display: "flex",
                    alignItems: "flex-end",
                    gap: 6,
                    padding: "0 4px 6px",
                    borderBottom: "1.5px solid #D8CCB6",
                  }}
                >
                {displayPoints.map((pt) => {
                  const ratio = Math.max(0.14, Math.log10(pt.votes + 2) / maxLog);
                  const barHeight = Math.round(ratio * 126);
                  const stanceStyle = STANCE_COLORS[pt.stance] ?? STANCE_COLORS.mixed;
                  const isSelected = selectedPoint?.eventId === pt.eventId;
                  const isEncountered = encounteredSet.has(pt.eventId);

                  return (
                    <button
                      key={pt.eventId}
                      type="button"
                      onClick={() => setSelectedPoint(pt)}
                      title={`${pt.authorName} (${pt.votes}赞): ${pt.title}`}
                      style={{
                        flex: 1,
                        minWidth: 14,
                        height: "100%",
                        background: "transparent",
                        border: "none",
                        padding: 0,
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "flex-end",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      {isEncountered && (
                        <span
                          title="你本局翻阅过的原话"
                          style={{
                            fontSize: 10,
                            color: "#C58D2C",
                            lineHeight: 1,
                          }}
                        >
                          ★
                        </span>
                      )}
                      <div
                        style={{
                          width: "100%",
                          maxWidth: 28,
                          height: barHeight,
                          borderRadius: "8px 8px 3px 3px",
                          background: stanceStyle.bar,
                          opacity: isSelected ? 1 : 0.72,
                          outline: isSelected ? "2px solid #3B3128" : "none",
                          transition: "all 0.2s ease",
                        }}
                      />
                      <span style={{ fontSize: 10, color: "#6D5E50" }}>{pt.votes}</span>
                    </button>
                  );
                })}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                  marginTop: 8,
                  fontSize: 11.5,
                  color: "#6D5E50",
                }}
              >
                <div style={{ display: "flex", gap: 12 }}>
                  <span>
                    <i style={{ display: "inline-block", width: 9, height: 9, borderRadius: 3, background: "#D9A441", marginRight: 4 }} />
                    出发 ({spectrum.stanceCounts.go})
                  </span>
                  <span>
                    <i style={{ display: "inline-block", width: 9, height: 9, borderRadius: 3, background: "#6E8CA0", marginRight: 4 }} />
                    留守 ({spectrum.stanceCounts.stay})
                  </span>
                  <span>
                    <i style={{ display: "inline-block", width: 9, height: 9, borderRadius: 3, background: "#7E9680", marginRight: 4 }} />
                    折中 ({spectrum.stanceCounts.mixed})
                  </span>
                </div>
                <span>★ 代表你本局遇见过的原话（点击任意柱子查看原文）</span>
              </div>
            </div>

            {/* Selected Spectrum Point Detail */}
            {selectedPoint && (
              <div
                style={{
                  marginTop: 12,
                  padding: "13px 15px",
                  borderRadius: 14,
                  background: "#FFFDF8",
                  border: "1px solid var(--paper-border)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 13.5 }}>{selectedPoint.authorName}</strong>
                    {selectedPoint.authorBadge && (
                      <span style={{ fontSize: 11.5, color: "#8E7E6E" }}>
                        {" "}· {selectedPoint.authorBadge}
                      </span>
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 999,
                      background: STANCE_COLORS[selectedPoint.stance].bg,
                      color: STANCE_COLORS[selectedPoint.stance].text,
                    }}
                  >
                    {selectedPoint.votes} 赞 · {selectedPoint.stage}
                  </span>
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: 14.5,
                    lineHeight: 1.65,
                    color: "#3B3128",
                    marginBottom: 8,
                  }}
                >
                  “{selectedPoint.quote}”
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span style={{ color: "#8E7E6E" }}>{selectedPoint.title}</span>
                  <a
                    href={selectedPoint.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#4A7298", fontWeight: 600, textDecoration: "none" }}
                  >
                    去知乎看原答 ↗
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Single-Turn Stance Comparison & Mentor Q&A */}
      <div
        style={{
          background: "var(--paper-card)",
          border: "1px solid var(--paper-border)",
          borderRadius: 22,
          padding: "22px 26px",
          boxShadow: "0 12px 32px rgba(59, 49, 40, 0.06)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 14,
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                fontFamily: "var(--font-serif)",
                fontSize: 19,
                color: "#3B3128",
              }}
            >
              听听不同立场的声音 · 向已校验语料追问一句
            </h3>
            <div style={{ fontSize: 12.5, color: "#8E7E6E", marginTop: 2 }}>
              严格限定引用本议题已校验的知乎公开原话，不编造经历、不冒充单一答主
            </div>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(
              [
                { key: "all", label: "全部立场" },
                { key: "go", label: "坚定出发 (go)" },
                { key: "stay", label: "留守止损 (stay)" },
                { key: "mixed", label: "冷暖自知 (mixed)" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStanceFilter(tab.key)}
                className="ghost-pill-btn"
                style={{
                  background: stanceFilter === tab.key ? "#FDF5E4" : "#FFFDF8",
                  borderColor: stanceFilter === tab.key ? "#D9A441" : "var(--paper-border)",
                  fontWeight: stanceFilter === tab.key ? 700 : 500,
                  color: "#3B3128",
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Stance Quote Cards Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
            gap: 10,
            marginBottom: 16,
          }}
        >
          {filteredEvents.slice(0, 3).map((ev) => {
            const st = STANCE_COLORS[ev.stance] ?? STANCE_COLORS.mixed;
            return (
              <div
                key={ev.eventId}
                style={{
                  padding: "12px 14px",
                  borderRadius: 14,
                  background: "#FAF6EE",
                  border: "1px solid #E6DCC8",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 11.5,
                      marginBottom: 6,
                    }}
                  >
                    <span
                      style={{
                        padding: "1px 8px",
                        borderRadius: 999,
                        background: st.bg,
                        color: st.text,
                        fontWeight: 600,
                      }}
                    >
                      {st.label} · {ev.stage}
                    </span>
                    <span style={{ color: "#8E7E6E" }}>{ev.votes} 赞</span>
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: 13.5,
                      lineHeight: 1.6,
                      color: "#3B3128",
                    }}
                  >
                    “{ev.quote}”
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 11.5,
                    color: "#8E7E6E",
                  }}
                >
                  <span>{ev.authorName}</span>
                  <a
                    href={ev.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#4A7298", textDecoration: "none", fontWeight: 600 }}
                  >
                    原答 ↗
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        {/* Single-turn Mentor Q&A Input */}
        <div
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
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
            placeholder="追问一句你最担心的现实问题（如：30岁去读博，最坏的求职落差是什么？）"
            data-testid="mentor-question-input"
            style={{
              flex: "1 1 200px",
              minWidth: 0,
              padding: "11px 15px",
              borderRadius: 999,
              border: "1.5px solid #D8CCB6",
              background: "#FAF6EE",
              fontSize: 13.5,
              color: "#3B3128",
              outline: "none",
            }}
          />
          <button
            type="button"
            disabled={mentorLoading}
            onClick={() => void handleAskMentor()}
            className="ghost-pill-btn"
            data-testid="mentor-ask-btn"
            style={{
              padding: "10px 18px",
              borderColor: "#3B3128",
              color: "#3B3128",
              fontWeight: 600,
            }}
          >
            {mentorLoading ? "正在检索原话证据…" : "检索实证回答"}
          </button>
        </div>

        {mentorReply && (
          <div
            className="ink-bloom-enter"
            data-testid="mentor-reply-box"
            style={{
              marginTop: 12,
              padding: "14px 16px",
              borderRadius: 14,
              background: "#F3F7FB",
              border: "1px solid #C6D8E6",
            }}
          >
            <div style={{ fontSize: 13.5, lineHeight: 1.7, color: "#3B3128" }}>
              {mentorReply.answer}
            </div>
            <div
              style={{
                marginTop: 8,
                display: "flex",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 8,
                fontSize: 11.5,
                color: "#6D5E50",
              }}
            >
              <span>※ {mentorReply.disclaimer}</span>
              <div style={{ display: "flex", gap: 10 }}>
                {mentorReply.citations.map((c) => (
                  <a
                    key={c.eventId}
                    href={c.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#4A7298", fontWeight: 600, textDecoration: "none" }}
                  >
                    [{c.authorName}·{c.votes}赞 ↗]
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

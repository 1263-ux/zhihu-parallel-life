import React from "react";
import type { ParallelCodexState } from "./codexStore";
import { IconArchive } from "./LineIcons";
import { DECISION_ARCHETYPES } from "./personalityEngine";

interface CodexDrawerProps {
  codex: ParallelCodexState;
  onClose: () => void;
  onQuickLaunchTopic: (topicId: string, prompt: string) => void;
}

export const CodexDrawer: React.FC<CodexDrawerProps> = ({
  codex,
  onClose,
  onQuickLaunchTopic,
}) => {
  return (
    <div
      className="studio-modal-backdrop"
      style={{ background: "rgba(10, 9, 8, 0.78)", backdropFilter: "blur(10px)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="ink-bloom-enter"
        data-testid="parallel-codex-modal"
        style={{
          width: "100%",
          maxWidth: 860,
          maxHeight: "90dvh",
          overflowY: "auto",
          background: "#161513",
          color: "#F3ECE0",
          border: "1px solid rgba(216, 179, 106, 0.35)",
          borderRadius: 16,
          padding: "clamp(16px, 4vw, 26px)",
          boxShadow: "0 32px 80px rgba(0, 0, 0, 0.65)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 10,
            paddingBottom: 14,
            borderBottom: "1px solid rgba(216, 179, 106, 0.2)",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: 10, minWidth: 0 }}>
            <div style={{ marginTop: 2, flexShrink: 0 }}>
              <IconArchive size={18} color="#E8BE68" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="cinema-kicker" style={{ color: "#E8BE68" }}>
                PARALLEL LIFE CODEX · 平行人生档案馆
              </div>
              <h2 style={{ margin: "3px 0 0", fontFamily: "var(--font-serif)", fontSize: "clamp(16px, 4.4vw, 20px)", lineHeight: 1.38 }}>
                已点亮 {codex.unlockedArchetypeIds.length} / {DECISION_ARCHETYPES.length} 种决策人格 ·{" "}
                {codex.unlockedEndingKeys.length} 个平行结局
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cinema-ghost-link"
            style={{ flexShrink: 0, whiteSpace: "nowrap" }}
          >
            关闭 ✕
          </button>
        </div>

        {/* 8 Archetypes Collection Grid */}
        <div style={{ marginTop: 18 }}>
          <div className="cinema-kicker" style={{ marginBottom: 12 }}>
            八大人生决策原型图鉴
          </div>
          <div className="codex-archetype-grid">
            {DECISION_ARCHETYPES.map((arc) => {
              const unlocked = codex.unlockedArchetypeIds.includes(arc.id);
              const portraitSrc = `./art/v7/archetypes/${arc.id}.jpg`;
              return (
                <div
                  key={arc.id}
                  style={{
                    borderRadius: 14,
                    overflow: "hidden",
                    border: unlocked
                      ? "1px solid rgba(232, 190, 104, 0.56)"
                      : "1px solid rgba(255, 248, 232, 0.12)",
                    background: unlocked
                      ? "rgba(232, 190, 104, 0.08)"
                      : "rgba(255, 255, 255, 0.025)",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div
                    style={{
                      position: "relative",
                      width: "100%",
                      aspectRatio: "4 / 5",
                      overflow: "hidden",
                      background: "#12141C",
                    }}
                  >
                    <img
                      src={portraitSrc}
                      alt={unlocked ? arc.name : "待解锁人格"}
                      loading="lazy"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                        filter: unlocked
                          ? "none"
                          : "grayscale(0.9) brightness(0.42) blur(1.5px)",
                        transform: unlocked ? "scale(1)" : "scale(1.04)",
                        transition: "all 0.35s ease",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        inset: "auto 0 0 0",
                        padding: "22px 10px 8px",
                        background:
                          "linear-gradient(180deg, rgba(16,18,24,0) 0%, rgba(16,18,24,0.88) 100%)",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontSize: 10.5,
                        letterSpacing: 1,
                        color: unlocked ? "#E8BE68" : "#9E958A",
                      }}
                    >
                      <span>{arc.code}</span>
                      <span>{unlocked ? `稀有度 ${arc.rarityPct}%` : "未解锁"}</span>
                    </div>
                  </div>

                  <div style={{ padding: "11px 12px 13px" }}>
                    <div
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontSize: 14.5,
                        fontWeight: 700,
                        marginBottom: 4,
                        color: unlocked ? "#FAF5EC" : "#8F867B",
                      }}
                    >
                      {unlocked ? arc.name : "待测绘人格"}
                    </div>
                    <div style={{ fontSize: 11.5, lineHeight: 1.5, color: "#A99D8D" }}>
                      {unlocked ? arc.tagline : "完成不同直觉选择可点亮该刘看山原型"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Parallel Runs */}
        <div style={{ marginTop: 24 }}>
          <div className="cinema-kicker" style={{ marginBottom: 12 }}>
            近期平行人生推演档案（{codex.recentRuns.length} 份）
          </div>
          {codex.recentRuns.length === 0 ? (
            <div
              style={{
                padding: "18px",
                borderRadius: 12,
                border: "1px dashed rgba(216, 179, 106, 0.25)",
                color: "#9A8E7F",
                fontSize: 13,
                fontFamily: "var(--font-serif)",
              }}
            >
              你还没有归档任何一条平行人生。完成一次推演，这里将永久保留你的决策轨迹与结局。
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {codex.recentRuns.map((run) => (
                <div
                  key={run.id}
                  style={{
                    padding: "12px 15px",
                    borderRadius: 12,
                    border: "1px solid rgba(255, 248, 232, 0.12)",
                    background: "rgba(255, 255, 255, 0.03)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11.5, color: "#E8BE68" }}>
                      《{run.topicTitle}》 · {run.archetypeName} · {run.endingTitle}
                    </div>
                    <div style={{ fontFamily: "var(--font-serif)", fontSize: 13.5, color: "#E5DAC8", marginTop: 3 }}>
                      “{run.openingLine}”
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onQuickLaunchTopic(run.topicId, run.openingLine);
                    }}
                    className="cinema-ghost-link"
                  >
                    重走此岔路 →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React from "react";
import type { ChoiceRecord } from "../types/domain";
import { SIX_CODEX_ENDINGS } from "../lib/parallelWorlds";

interface TimelineTreeBarProps {
  currentActIndex: number; // 0..3 during story, 4 on ending
  history: ChoiceRecord[];
  unlockedCodexIds: string[];
  onRewindToAct: (targetActIndex: number) => void;
  compact?: boolean;
}

const NODE_LABELS = [
  "第 1 年 · 抉择",
  "第 2 年 · 磨合",
  "第 3 年 · 深水",
  "第 4 年 · 破晓",
  "第 5 年 · 终章",
];

export const TimelineTreeBar: React.FC<TimelineTreeBarProps> = ({
  currentActIndex,
  history,
  unlockedCodexIds,
  onRewindToAct,
}) => {
  return (
    <div
      data-testid="timeline-tree-bar"
      style={{
        background: "rgba(255, 253, 248, 0.90)",
        border: "1px solid var(--paper-border)",
        borderRadius: "16px 18px 16px 17px",
        padding: "10px 18px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 14,
        flexWrap: "wrap",
        boxShadow: "0 6px 20px rgba(59, 49, 40, 0.05)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          flexWrap: "wrap",
          flex: 1,
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontFamily: "var(--font-serif)",
            fontWeight: 700,
            color: "#5C4D3E",
            marginRight: 4,
          }}
        >
          🌿 时光树回溯：
        </span>

        {NODE_LABELS.map((label, idx) => {
          const rec = history[idx];
          const isCurrent = idx === currentActIndex;
          const canRewind = idx < history.length && idx !== currentActIndex;
          const isStay = rec?.stance === "stay";
          const isGo = rec?.stance === "go";

          const pillBg = isCurrent
            ? "#3B3128"
            : isGo
              ? "#FDF5E4"
              : isStay
                ? "#EEF4F8"
                : "rgba(245, 239, 226, 0.65)";

          const pillBorder = isCurrent
            ? "#3B3128"
            : isGo
              ? "#D9A441"
              : isStay
                ? "#6E8CA0"
                : "#DFD3BC";

          const pillColor = isCurrent
            ? "#FFFDF8"
            : rec
              ? "#3B3128"
              : "#9C8D7E";

          return (
            <React.Fragment key={idx}>
              <button
                type="button"
                data-testid={`rewind-node-${idx}`}
                disabled={!canRewind}
                onClick={() => canRewind && onRewindToAct(idx)}
                title={
                  canRewind
                    ? `点击穿越回「${label}」，如果当初改拉向另一边…`
                    : label
                }
                style={{
                  appearance: "none",
                  border: `1.5px solid ${pillBorder}`,
                  background: pillBg,
                  color: pillColor,
                  borderRadius: 999,
                  padding: "4px 12px",
                  fontSize: 12,
                  fontFamily: "var(--font-serif)",
                  fontWeight: isCurrent || Boolean(rec) ? 700 : 500,
                  cursor: canRewind ? "pointer" : "default",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  transition: "transform 0.18s ease, box-shadow 0.18s ease",
                }}
              >
                <span>{label}</span>
                {rec && !isCurrent && (
                  <span
                    style={{
                      fontSize: 10.5,
                      opacity: 0.85,
                      color: isGo ? "#9C6514" : "#48687D",
                    }}
                  >
                    ({isGo ? "出发 ↺" : "留守 ↺"})
                  </span>
                )}
              </button>

              {idx < NODE_LABELS.length - 1 && (
                <span style={{ color: "#CBBCA6", fontSize: 12 }}>──</span>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div
        style={{
          fontSize: 12,
          fontFamily: "var(--font-serif)",
          color: "#7C5B2B",
          background: "#FDF5E4",
          border: "1px solid #E5C17B",
          padding: "4px 11px",
          borderRadius: 999,
          fontWeight: 700,
        }}
        title="点击已走过的年份节点可随时悔棋改命，点亮全部 6 枚平行结局印章"
      >
        📜 结局图鉴 {unlockedCodexIds.length} / {SIX_CODEX_ENDINGS.length}
      </div>
    </div>
  );
};

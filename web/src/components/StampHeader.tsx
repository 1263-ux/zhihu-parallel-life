import React from "react";
import type { StampKey, StampValues } from "../types/domain";

interface StampMeta {
  key: StampKey;
  label: string;
  subtitle: string;
  tintBg: string;
  tintBorder: string;
  dotColor: string;
}

const STAMP_METAS: StampMeta[] = [
  {
    key: "savings",
    label: "底气",
    subtitle: "积蓄与现金流",
    tintBg: "#FDF5E4",
    tintBorder: "#E5C17B",
    dotColor: "#D9A441",
  },
  {
    key: "passion",
    label: "心气",
    subtitle: "热爱与掌控感",
    tintBg: "#FBF0EC",
    tintBorder: "#DFA594",
    dotColor: "#C87A63",
  },
  {
    key: "timeline",
    label: "时序",
    subtitle: "年龄与窗口期",
    tintBg: "#EEF4F8",
    tintBorder: "#A9C0D1",
    dotColor: "#6E8CA0",
  },
  {
    key: "fallback",
    label: "退路",
    subtitle: "容错与转身权",
    tintBg: "#EFF5F0",
    tintBorder: "#ABC0AD",
    dotColor: "#7E9680",
  },
];

function toFiveDots(val: number): number {
  if (val <= 5) return Math.max(1, Math.min(5, Math.round(val)));
  return Math.max(1, Math.min(5, Math.round(val / 20)));
}

function toDisplayScore(val: number): number {
  if (val <= 5) return Math.round(val * 20);
  return Math.max(5, Math.min(100, Math.round(val)));
}

function describeTier(dots: number): string {
  if (dots >= 5) return "充盈";
  if (dots === 4) return "笃定";
  if (dots === 3) return "温润";
  if (dots === 2) return "微紧";
  return "吃紧";
}

interface StampHeaderProps {
  stamps: StampValues;
  lastDelta?: StampValues | null;
  pulseTick?: number;
}

export const StampHeader: React.FC<StampHeaderProps> = ({
  stamps,
  lastDelta,
  pulseTick = 0,
}) => {
  return (
    <div className="stamps-bar" aria-label="四维水彩心境印章">
      {STAMP_METAS.map((meta) => {
        const raw = stamps[meta.key];
        const clamped = toFiveDots(raw);
        const score = toDisplayScore(raw);
        const delta = lastDelta ? lastDelta[meta.key] : 0;
        const changed = delta !== 0;

        return (
          <div
            key={`${meta.key}-${changed ? pulseTick : 0}`}
            className={`watercolor-stamp ${changed ? "is-pulsing" : ""}`}
            style={{
              background: meta.tintBg,
              borderColor: meta.tintBorder,
            }}
            title={`${meta.label}（${meta.subtitle}）：${score}`}
          >
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  whiteSpace: "nowrap",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontWeight: 700,
                    fontSize: 14,
                    color: "#3B3128",
                    whiteSpace: "nowrap",
                  }}
                >
                  {meta.label}
                </span>
                <span style={{ fontSize: 11.5, color: "#6D5E50", whiteSpace: "nowrap" }}>
                  · {describeTier(clamped)}
                </span>
                {changed && (
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: delta > 0 ? "#9C6514" : "#557184",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </span>
                )}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: "#8E7E6E",
                  marginTop: 2,
                  whiteSpace: "nowrap",
                }}
              >
                {meta.subtitle} · {score}
              </div>
            </div>

            <div className="stamp-dots" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  className="stamp-dot"
                  style={{
                    backgroundColor: meta.dotColor,
                    opacity: n <= clamped ? 0.95 : 0.2,
                    transform: n <= clamped ? "scale(1)" : "scale(0.8)",
                  }}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

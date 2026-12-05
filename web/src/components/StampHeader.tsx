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
  previewDelta?: StampValues | null;
  pulseTick?: number;
}

export const StampHeader: React.FC<StampHeaderProps> = ({
  stamps,
  lastDelta,
  previewDelta = null,
  pulseTick = 0,
}) => {
  return (
    <div className="stamps-bar" aria-label="四维水彩心境印章">
      {STAMP_METAS.map((meta) => {
        const raw = stamps[meta.key];
        const pDelta = previewDelta ? previewDelta[meta.key] : 0;
        const previewRaw =
          pDelta !== 0 ? Math.max(8, Math.min(98, raw + pDelta)) : raw;
        const clamped = toFiveDots(previewRaw);
        const delta = lastDelta ? lastDelta[meta.key] : 0;
        const changed = delta !== 0 && pDelta === 0;
        const previewCls =
          pDelta > 0 ? "is-preview-up" : pDelta < 0 ? "is-preview-down" : "";

        return (
          <div
            key={`${meta.key}-${changed ? pulseTick : 0}`}
            className={`watercolor-stamp ${changed ? "is-pulsing" : ""} ${previewCls}`}
            style={{
              background: meta.tintBg,
              borderColor:
                pDelta > 0
                  ? "#D49B38"
                  : pDelta < 0
                    ? "#7B96A8"
                    : meta.tintBorder,
            }}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  whiteSpace: "nowrap",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontWeight: 700,
                    fontSize: 13.5,
                    color: "#3B3128",
                  }}
                >
                  {meta.label}
                </span>
                <span style={{ fontSize: 11, color: "#6D5E50" }}>
                  · {describeTier(clamped)}
                </span>
              </div>
              <div
                style={{
                  fontSize: 10.5,
                  color: "#8E7E6E",
                  marginTop: 2,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {meta.subtitle}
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

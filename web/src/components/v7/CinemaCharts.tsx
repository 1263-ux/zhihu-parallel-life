import React from "react";
import type { DecisionGenes, FiveYearPoint } from "./personalityEngine";

export const GeneDiamondRadar: React.FC<{
  genes: DecisionGenes;
  size?: number;
}> = ({ genes, size = 220 }) => {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.32;

  const axes = [
    { label: "破局勇度", val: genes.leap, angle: -Math.PI / 2, tx: cx, ty: cy - r - 14, anchor: "middle" as const },
    { label: "暗夜韧性", val: genes.endurance, angle: 0, tx: cx + r + 10, ty: cy + 4, anchor: "start" as const },
    { label: "秩序依赖", val: genes.anchor, angle: Math.PI / 2, tx: cx, ty: cy + r + 20, anchor: "middle" as const },
    { label: "遗憾敏度", val: genes.regret, angle: Math.PI, tx: cx - r - 10, ty: cy + 4, anchor: "end" as const },
  ];

  const polyFor = (scale: number) =>
    axes
      .map((a) => `${(cx + Math.cos(a.angle) * r * scale).toFixed(1)},${(cy + Math.sin(a.angle) * r * scale).toFixed(1)}`)
      .join(" ");

  const dataPoly = axes
    .map(
      (a) =>
        `${(cx + Math.cos(a.angle) * r * (a.val / 100)).toFixed(1)},${(
          cy +
          Math.sin(a.angle) * r * (a.val / 100)
        ).toFixed(1)}`,
    )
    .join(" ");

  return (
    <svg
      width={size + 90}
      height={size + 18}
      viewBox={`-45 -8 ${size + 90} ${size + 18}`}
      style={{ display: "block", maxWidth: "100%", height: "auto", overflow: "visible" }}
    >
      {[0.35, 0.7, 1].map((s) => (
        <polygon
          key={s}
          points={polyFor(s)}
          fill="none"
          stroke="rgba(216, 179, 106, 0.24)"
          strokeWidth={1}
        />
      ))}
      <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke="rgba(216, 179, 106, 0.18)" strokeWidth={1} />
      <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke="rgba(216, 179, 106, 0.18)" strokeWidth={1} />
      <polygon
        points={dataPoly}
        fill="rgba(217, 164, 65, 0.24)"
        stroke="#E6BE6A"
        strokeWidth={1.8}
      />
      {axes.map((a) => {
        const px = cx + Math.cos(a.angle) * r * (a.val / 100);
        const py = cy + Math.sin(a.angle) * r * (a.val / 100);
        return (
          <g key={a.label}>
            <circle cx={px} cy={py} r={3.5} fill="#F5D996" stroke="#181614" strokeWidth={1.2} />
            <text
              x={a.tx}
              y={a.ty}
              textAnchor={a.anchor}
              fill="#E7DCC9"
              fontSize={11.5}
              fontFamily="var(--font-serif)"
            >
              {a.label} {a.val}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const FiveYearForecastChart: React.FC<{
  points: FiveYearPoint[];
  height?: number;
}> = ({ points, height = 190 }) => {
  const W = 520;
  const H = height;
  const padL = 36;
  const padR = 28;
  const padT = 24;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const toX = (idx: number) =>
    padL + (points.length > 1 ? (idx / (points.length - 1)) * innerW : 0);
  const toY = (score: number) =>
    padT + innerH - ((Math.max(15, Math.min(95, score)) - 15) / 80) * innerH;

  const goPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${toX(i).toFixed(1)},${toY(p.goScore).toFixed(1)}`)
    .join(" ");
  const stayPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${toX(i).toFixed(1)},${toY(p.stayScore).toFixed(1)}`)
    .join(" ");

  return (
    <div style={{ width: "100%" }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: "100%", height: "auto", display: "block" }}
      >
        {[25, 50, 75].map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="rgba(255, 248, 232, 0.1)"
                strokeDasharray="3 4"
              />
              <text x={padL - 8} y={y + 4} textAnchor="end" fill="#8C8072" fontSize={11}>
                {tick}
              </text>
            </g>
          );
        })}

        <path d={stayPath} fill="none" stroke="#85AAC4" strokeWidth={2.2} strokeDasharray="5 3" />
        <path d={goPath} fill="none" stroke="#E8BE68" strokeWidth={2.4} />

        {points.map((p, i) => {
          const x = toX(i);
          const gy = toY(p.goScore);
          const sy = toY(p.stayScore);
          return (
            <g key={p.yearLabel}>
              <circle cx={x} cy={sy} r={4} fill="#85AAC4" stroke="#161513" strokeWidth={1.5} />
              <circle cx={x} cy={gy} r={4.5} fill="#E8BE68" stroke="#161513" strokeWidth={1.5} />
              <text
                x={x}
                y={H - 10}
                textAnchor="middle"
                fill="#C8BCA9"
                fontSize={12}
                fontFamily="var(--font-serif)"
              >
                {p.yearLabel}
              </text>
            </g>
          );
        })}
      </svg>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          marginTop: 6,
          fontSize: 11.5,
          color: "#B4A796",
        }}
      >
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 16, height: 2, background: "#E8BE68", display: "inline-block" }} />
            出发世界 · 自洽与跃迁走势
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 16, height: 2, borderTop: "2px dashed #85AAC4", display: "inline-block" }} />
            留守世界 · 稳态与天花板走势
          </span>
        </div>
        <span style={{ fontSize: 11, color: "#8C8072" }}>
          结合你的 4 维决策基因 × 知乎真实亲历样本分布推演
        </span>
      </div>
    </div>
  );
};

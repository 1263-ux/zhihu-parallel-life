import React, { useMemo } from "react";
import { resolveHeroSplitImage, type ProtagonistGender } from "../lib/artRegistry";
import { ensureEventAuthorDisplay } from "../lib/v5Enricher";
import type { TopicPack } from "../types/domain";
import { KanshanPortrait } from "./KanshanPortrait";

interface SurvivorBetCardProps {
  pack: TopicPack;
  userOpeningLine: string;
  gender: ProtagonistGender;
  onEnterStory: () => void;
  onBack: () => void;
}

/**
 * Act 0.5 Hook: The "Survivor Bias Bet Card"
 * Immediately exposes the stark split between high-vote Zhihu survivors and low-vote silent majority
 * before the player enters Page 1, establishing genuine stakes and curiosity.
 */
export const SurvivorBetCard: React.FC<SurvivorBetCardProps> = ({
  pack,
  userOpeningLine,
  gender,
  onEnterStory,
  onBack,
}) => {
  const stats = useMemo(() => {
    const events = pack.events || [];
    const sorted = [...events].sort((a, b) => b.votes - a.votes);
    const survivor =
      sorted.find((e) => e.votes >= 50 && e.stance === "go") ||
      sorted[0] ||
      null;
    const silent =
      [...events]
        .filter((e) => e.votes <= 20)
        .sort((a, b) => b.quote.length - a.quote.length)[0] ||
      sorted[sorted.length - 1] ||
      null;

    const total = Math.max(1, pack.spectrum.totalEvents || events.length);
    const goPct = Math.round(((pack.spectrum.stanceCounts?.go || 0) / total) * 100);
    const stayPct = Math.round(((pack.spectrum.stanceCounts?.stay || 0) / total) * 100);
    const silentPct = Math.round(((pack.spectrum.whisperCount || 0) / total) * 100);

    return {
      total,
      goPct,
      stayPct,
      silentPct,
      maxVotes: pack.spectrum.maxVotes || (survivor?.votes ?? 0),
      medianVotes: pack.spectrum.medianVotes ?? 0,
      survivor,
      silent,
    };
  }, [pack]);

  return (
    <div
      className="v6-bet-overlay ink-bloom-enter"
      data-testid="survivor-bet-card"
      style={{ maxWidth: 960, margin: "10px auto 0" }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.15fr) minmax(0, 0.85fr)",
          gap: 22,
          alignItems: "stretch",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 16 }}>
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "4px 11px",
                borderRadius: 999,
                background: "#FDF5E4",
                border: "1px solid #E8D2A4",
                fontSize: 12,
                color: "#8D5E18",
                fontWeight: 600,
              }}
            >
              真实知乎样本档案 · 《{pack.topic.title}》
            </div>

            <h1
              style={{
                margin: "12px 0 8px",
                fontFamily: "var(--font-serif)",
                fontSize: 25,
                lineHeight: 1.38,
                color: "#3B3128",
              }}
            >
              “{userOpeningLine}”
            </h1>

            <p
              style={{
                margin: 0,
                fontSize: 14.5,
                lineHeight: 1.75,
                color: "#5D4F42",
                fontFamily: "var(--font-serif)",
              }}
            >
              在这条岔路上，我们调取了 <strong>{stats.total} 条</strong>经逐字核验的真实知乎亲历样本：
              最高赞回答拿到 <strong>{stats.maxVotes} 赞</strong>，但点赞中位数只有{" "}
              <strong>{stats.medianVotes} 赞</strong>——有 <strong>{stats.silentPct}%</strong>{" "}
              的真实亲历者藏在 20 赞以下。支持出发占 <strong>{stats.goPct}%</strong>，提醒留守占{" "}
              <strong>{stats.stayPct}%</strong>。
            </p>
          </div>

          <div className="v6-clash-grid">
            {stats.survivor && (
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: 14,
                  background: "#FDF7EA",
                  border: "1px solid #EBD4A7",
                }}
              >
                <div style={{ fontSize: 11.5, color: "#9C6514", fontWeight: 700, marginBottom: 6 }}>
                  🔥 高赞幸存者 · {stats.survivor.votes} 赞 · {ensureEventAuthorDisplay(stats.survivor)}
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: 13,
                    lineHeight: 1.6,
                    color: "#3B3128",
                  }}
                >
                  “{stats.survivor.quote}”
                </div>
              </div>
            )}

            {stats.silent && (
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: 14,
                  background: "#F1F5F8",
                  border: "1px solid #CBD8E2",
                }}
              >
                <div style={{ fontSize: 11.5, color: "#4B697E", fontWeight: 700, marginBottom: 6 }}>
                  🕯️ 沉默大多数 · {stats.silent.votes} 赞 · {ensureEventAuthorDisplay(stats.silent)}
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: 13,
                    lineHeight: 1.6,
                    color: "#3B3128",
                  }}
                >
                  “{stats.silent.quote}”
                </div>
              </div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              paddingTop: 6,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <KanshanPortrait mood="eye-roll" size={44} />
              <span style={{ fontSize: 13.5, color: "#5D4F42", fontFamily: "var(--font-serif)" }}>
                “高赞负责造梦，低赞负责算账。准备好看{gender === "he" ? "他" : "她"}的 3 年了吗？”
              </span>
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <button type="button" onClick={onBack} className="ghost-pill-btn">
                ← 重写一句
              </button>
              <button
                type="button"
                data-testid="enter-story-from-bet"
                onClick={onEnterStory}
                className="v6-stamp-cta"
              >
                入局 · 拉开命运分割线 →
              </button>
            </div>
          </div>
        </div>

        <div
          style={{
            borderRadius: 18,
            overflow: "hidden",
            border: "1px solid rgba(206, 192, 168, 0.72)",
            position: "relative",
            minHeight: 280,
          }}
        >
          <img
            src={`./${resolveHeroSplitImage(gender)}`}
            alt="平行世界入口"
            className="flow-media-kenburns"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(24,20,16,0.08) 0%, rgba(24,20,16,0.52) 100%)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              padding: 16,
              color: "#FFFDF8",
            }}
          >
            <div style={{ fontSize: 12, opacity: 0.88 }}>冷暖双屏实时推演</div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 16, fontWeight: 700, marginTop: 2 }}>
              选定一边后，另一侧的平行人生仍会同步往前走
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

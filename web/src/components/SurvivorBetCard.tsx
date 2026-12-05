import React, { useMemo } from "react";
import { resolveHeroSplitImage, type ProtagonistGender } from "../lib/artRegistry";
import { ensureEventAuthorDisplay, stripOuterQuotes } from "../lib/v5Enricher";
import type { TopicPack } from "../types/domain";
import { KanshanPortrait } from "./KanshanPortrait";
import { FiveYearForecastChart } from "./v7/CinemaCharts";
import { IconQuoteHigh, IconQuoteSilent } from "./v7/LineIcons";
import {
  buildFiveYearForecast,
  type PersonalityProfile,
} from "./v7/personalityEngine";

interface SurvivorBetCardProps {
  pack: TopicPack;
  userOpeningLine: string;
  gender: ProtagonistGender;
  onSelectGender?: (next: ProtagonistGender) => void;
  profile: PersonalityProfile;
  onEnterStory: () => void;
  onBack: () => void;
}

/**
 * Act 0.5 Full-Bleed Dark Cinema Forecast Stage:
 * Combines the player's measured Decision Personality with real Zhihu sample data
 * to project a 5-year dual-path curve and expose the survivor-bias gap before Act 1.
 */
export const SurvivorBetCard: React.FC<SurvivorBetCardProps> = ({
  pack,
  userOpeningLine,
  gender,
  onSelectGender,
  profile,
  onEnterStory,
  onBack,
}) => {
  const stats = useMemo(() => {
    const events = pack.events || [];
    const sorted = [...events].sort((a, b) => b.votes - a.votes);
    const survivor =
      sorted.find((e) => e.votes >= 50 && e.stance === "go") || sorted[0] || null;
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

  const forecast = useMemo(
    () => buildFiveYearForecast(pack, profile.genes),
    [pack, profile.genes],
  );

  return (
    <div className="cinema-stage-full ink-bloom-enter" data-testid="survivor-bet-card">
      <img
        src={`./${resolveHeroSplitImage(gender)}`}
        alt="平行世界预演"
        className="cinema-bg-img flow-media-kenburns"
      />
      <div className="cinema-scrim-deep" />

      <div className="cinema-overlay-top">
        <button type="button" onClick={onBack} className="cinema-ghost-link">
          ← 返回上一步
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {onSelectGender && (
            <div style={{ display: "inline-flex", gap: 4 }}>
              <button
                type="button"
                onClick={() => onSelectGender("she")}
                className={`cinema-ghost-link ${gender === "she" ? "is-active" : ""}`}
                style={{ padding: "3px 10px", fontSize: 11.5 }}
              >
                女主 · 她
              </button>
              <button
                type="button"
                onClick={() => onSelectGender("he")}
                className={`cinema-ghost-link ${gender === "he" ? "is-active" : ""}`}
                style={{ padding: "3px 10px", fontSize: 11.5 }}
              >
                男主 · 他
              </button>
            </div>
          )}
          <span className="cinema-kicker" style={{ color: "#E8BE68" }}>
            SURVIVOR BIAS FORECAST · {profile.archetype.name} × 《{pack.topic.title}》
          </span>
        </div>
      </div>

      <div className="cinema-reveal-grid" style={{ maxWidth: 1180 }}>
        {/* Left: 5-Year Personality x Zhihu Forecast Curve */}
        <div className="cinema-reveal-left">
          <div className="cinema-kicker" style={{ color: "#E8BE68" }}>
            知乎真实样本推演 · 已核验 {stats.total} 条亲历原话
          </div>
          <h1
            style={{
              margin: "10px 0 10px",
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(20px, 5.2vw, 25px)",
              lineHeight: 1.38,
              color: "#FAF5EC",
            }}
          >
            “{stripOuterQuotes(userOpeningLine)}”
          </h1>
          <p className="cinema-lead-copy" style={{ fontSize: 13.5, margin: "0 0 18px" }}>
            以你刚测出的 <strong>{profile.archetype.name}</strong> 底色代入该议题：
            知乎最高赞高达 <strong>{stats.maxVotes} 赞</strong>，但点赞中位数仅{" "}
            <strong>{stats.medianVotes} 赞</strong>（<strong>{stats.silentPct}%</strong> 真实讲述在 20 赞以下）。
            以下为两条平行路径的 5 年心理与底气推演走势：
          </p>

          <FiveYearForecastChart points={forecast} height={195} />

          <div
            className="forecast-year-notes-grid"
            style={{
              marginTop: 14,
              paddingTop: 12,
              borderTop: "1px solid rgba(216, 179, 106, 0.2)",
            }}
          >
            {forecast.map((pt) => (
              <div key={pt.yearLabel} style={{ fontSize: 11.5 }}>
                <div style={{ color: "#E8BE68", fontWeight: 600 }}>{pt.yearLabel}</div>
                <div style={{ color: "#D6CAB8", marginTop: 3, lineHeight: 1.4 }}>{pt.goNote}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 10, fontSize: 11, color: "rgba(214, 202, 184, 0.72)", lineHeight: 1.5 }}>
            注：以上双轨曲线基于你的决策基因与当前知乎样本的阶段压力特征推演，并非全网概率预测——只照亮代价，不替你下结论。
          </div>
        </div>

        {/* Right: Real Zhihu High-Vote vs Silent-Majority Clash + Entry CTA */}
        <div className="cinema-reveal-right" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="cinema-kicker" style={{ color: "#E8BE68" }}>
            幸存者滤镜 vs 沉默账本 · 入局前先听两句真话
          </div>

          {stats.survivor && (
            <div
              style={{
                padding: "14px 16px",
                borderRadius: 12,
                background: "rgba(232, 190, 104, 0.09)",
                border: "1px solid rgba(232, 190, 104, 0.34)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 11.5, color: "#E8BE68", marginBottom: 6 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <IconQuoteHigh size={13} />
                  高赞亲历者 · {ensureEventAuthorDisplay(stats.survivor)}
                </span>
                <span>{stats.survivor.votes} 赞</span>
              </div>
              <div style={{ fontFamily: "var(--font-serif)", fontSize: 13.5, lineHeight: 1.65, color: "#F4EDE1" }}>
                “{stripOuterQuotes(stats.survivor.quote)}”
              </div>
            </div>
          )}

          {stats.silent && (
            <div
              style={{
                padding: "14px 16px",
                borderRadius: 12,
                background: "rgba(133, 170, 196, 0.09)",
                border: "1px solid rgba(133, 170, 196, 0.32)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 11.5, color: "#9CC0D9", marginBottom: 6 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <IconQuoteSilent size={13} />
                  沉默大多数 · {ensureEventAuthorDisplay(stats.silent)}
                </span>
                <span>{stats.silent.votes} 赞</span>
              </div>
              <div style={{ fontFamily: "var(--font-serif)", fontSize: 13.5, lineHeight: 1.65, color: "#E9EEF2" }}>
                “{stripOuterQuotes(stats.silent.quote)}”
              </div>
            </div>
          )}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              paddingTop: 6,
            }}
          >
            <KanshanPortrait mood="eye-roll" size={48} />
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 13, lineHeight: 1.55, color: "#D6C9B7" }}>
              “支持出发 {stats.goPct}%，提醒留守 {stats.stayPct}%。现在把两条平行世界同时摊开，看看{gender === "he" ? "他" : "她"}怎么选。”
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 4 }}>
            <button
              type="button"
              data-testid="enter-story-from-bet"
              onClick={onEnterStory}
              className="cinema-gold-cta"
            >
              拉开命运分割线 · 进入第 1 幕 →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

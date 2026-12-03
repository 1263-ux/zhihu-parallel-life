import React, { useMemo, useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import {
  resolveHeroSplitImage,
  resolveV6SceneImage,
  type ProtagonistGender,
} from "../lib/artRegistry";
import { playPageFlipSound } from "../lib/soundEngine";
import { ensureEventAuthorDisplay } from "../lib/v5Enricher";
import type {
  ChoiceRecord,
  ParallelEcho,
  StampValues,
  StoryEnding,
  TopicPack,
} from "../types/domain";
import { AliveSketchRenderer } from "./AliveSketchScene";
import { KanshanPortrait } from "./KanshanPortrait";
import { FiveYearForecastChart, GeneDiamondRadar } from "./v7/CinemaCharts";
import type { ParallelCodexState } from "./v7/codexStore";
import {
  IconArchive,
  IconDownload,
  IconFilm,
  IconQuoteHigh,
  IconQuoteSilent,
  IconRewind,
} from "./v7/LineIcons";
import {
  buildFiveYearForecast,
  DECISION_ARCHETYPES,
  type PersonalityProfile,
} from "./v7/personalityEngine";
import { exportCinemaPosterPng } from "./v7/posterExporter";

type EndingTab = "parallel" | "forecast" | "voices" | "film";

interface ScrapbookEndingProps {
  pack: TopicPack;
  userOpeningLine: string;
  gender: ProtagonistGender;
  profile: PersonalityProfile;
  codex: ParallelCodexState;
  ending: StoryEnding;
  parallelEcho?: ParallelEcho;
  stamps: StampValues;
  history: ChoiceRecord[];
  closingReflection: string;
  character: CompanionCharacterConfig;
  useAltCharacter: boolean;
  onOpenVideoStudio: () => void;
  onOpenParallelChat: () => void;
  onOpenLedger: () => void;
  onOpenCodex: () => void;
  onRewindToPage?: (pageIndex: number) => void;
  onRestart: () => void;
}

/**
 * Direction D+C 4-Tab Cinema Archive Ending Hall:
 * Tab 1: Dual 3-Years-Later Phone Lockscreens + 1-Click 9:16 Cinema Poster PNG + Parallel-Self AI Chat
 * Tab 2: 5-Year Personality x Zhihu Curve + 4-Act 3D Flip Cards + Parallel Echo
 * Tab 3: Survivor-Bias Voice Spectrum + Real Zhihu Witness Cards + Ledger Hall link
 * Tab 4: 16s Remotion Musical Film Studio launchpad
 */
export const ScrapbookEnding: React.FC<ScrapbookEndingProps> = ({
  pack,
  userOpeningLine,
  gender,
  profile,
  codex,
  ending,
  parallelEcho,
  history,
  closingReflection,
  character,
  useAltCharacter,
  onOpenVideoStudio,
  onOpenParallelChat,
  onOpenLedger,
  onOpenCodex,
  onRewindToPage,
  onRestart,
}) => {
  const [activeTab, setActiveTab] = useState<EndingTab>("parallel");
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});
  const [echoUnfolded, setEchoUnfolded] = useState(false);
  const [exportingPoster, setExportingPoster] = useState(false);

  const forecast = useMemo(
    () => buildFiveYearForecast(pack, profile.genes),
    [pack, profile.genes],
  );

  const yourPhoneBg = `./${resolveV6SceneImage(
    ending.stance === "stay" ? "night-desk" : "lab-lamp",
    gender,
  )}`;
  const altPhoneBg = `./${resolveV6SceneImage(
    ending.stance === "stay" ? "lab-lamp" : "night-desk",
    gender,
  )}`;
  const altEvent =
    ending.stance === "stay"
      ? parallelEcho?.goEvent || pack.events.find((e) => e.stance === "go")
      : parallelEcho?.stayEvent || pack.events.find((e) => e.stance === "stay");
  const yourEvent =
    ending.citedEvents[0] || history[history.length - 1]?.primaryEvent || pack.events[0];

  const displaySpectrumPoints = useMemo(() => {
    const pts = pack.spectrum.points;
    if (pts.length <= 20) return pts;
    const step = pts.length / 20;
    return Array.from({ length: 20 }, (_, i) => pts[Math.min(pts.length - 1, Math.floor(i * step))]);
  }, [pack.spectrum.points]);

  const maxLog = useMemo(() => {
    const top = Math.max(...pack.spectrum.points.map((p) => p.votes), 10);
    return Math.log10(top + 2);
  }, [pack.spectrum.points]);

  const toggleCardFlip = (idx: number) => {
    playPageFlipSound();
    setFlippedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleExportPoster = async () => {
    setExportingPoster(true);
    try {
      await exportCinemaPosterPng({
        heroImageUrl: `./${resolveHeroSplitImage(gender)}`,
        topicTitle: pack.topic.title,
        openingLine: userOpeningLine || pack.topic.subtitle,
        endingTitle: ending.title,
        endingSummary: ending.narrative,
        parallelInsight:
          parallelEcho?.insight ||
          closingReflection ||
          "没有绝对正确的分岔路，只有你是否愿意亲手认领它的代价。",
        realQuote:
          yourEvent?.quote ||
          "以为换条路是上岸，其实是找到了自己愿意承担代价的节律。",
        realQuoteMeta: yourEvent
          ? `— 知乎亲历者 ${ensureEventAuthorDisplay(yourEvent)} · ${yourEvent.votes} 赞`
          : "— 知乎真实亲历样本",
        profile,
        forecast,
      });
    } finally {
      setExportingPoster(false);
    }
  };

  return (
    <div className="cinema-stage-full ink-bloom-enter" data-testid="scrapbook-ending">
      {/* Subtle Shinkai Split Backdrop */}
      <img
        src={`./${resolveHeroSplitImage(gender)}`}
        alt="终章画卷"
        className="cinema-bg-img"
        style={{ opacity: 0.24, position: "fixed" }}
      />
      <div
        className="cinema-scrim-deep"
        style={{
          position: "fixed",
          background:
            "linear-gradient(180deg, rgba(12,13,18,0.84) 0%, rgba(12,13,18,0.92) 60%, rgba(10,11,15,0.98) 100%)",
        }}
      />

      {/* TOP MATTE-BLACK CINEMA LETTERBOX HEADER */}
      <header className="cinema-letterbox-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={onRestart}
            className="cinema-ghost-link"
            data-testid="restart-book-btn"
          >
            ← 翻开新的一册
          </button>
          <span className="cinema-kicker" style={{ color: "#E8BE68" }}>
            EPILOGUE ARCHIVE · {profile.archetype.code} · {profile.archetype.name}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            data-testid="export-cinema-poster-btn"
            disabled={exportingPoster}
            onClick={() => void handleExportPoster()}
            className="cinema-ghost-link"
            style={{ borderColor: "rgba(232, 190, 104, 0.58)", color: "#F6DCA4" }}
          >
            <IconDownload size={14} />
            <span>{exportingPoster ? "渲染海报中…" : "保存 9:16 电影海报"}</span>
          </button>

          <button
            type="button"
            data-testid="ending-open-parallel-chat"
            onClick={onOpenParallelChat}
            className="cinema-ghost-link"
          >
            连线 3 年后的自己
          </button>

          <button type="button" onClick={onOpenCodex} className="cinema-ghost-link">
            <IconArchive size={14} />
            <span>
              图鉴 ({codex.unlockedArchetypeIds.length}/{DECISION_ARCHETYPES.length})
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenVideoStudio}
            className="cinema-gold-cta"
            data-testid="open-video-studio-btn"
            style={{ padding: "8px 18px", fontSize: 13 }}
          >
            <IconFilm size={14} />
            <span>16 秒配乐短片</span>
          </button>
        </div>
      </header>

      {/* Main 4-Tab Archive Body */}
      <div
        style={{
          position: "relative",
          zIndex: 6,
          width: "100%",
          maxWidth: 1180,
          margin: "0 auto",
          padding: "24px 28px 56px",
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        {/* Hero Ending Banner + 4-Tab Switcher */}
        <div
          className="cinema-dark-panel"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 20,
            flexWrap: "wrap",
          }}
        >
          <div style={{ maxWidth: 680 }}>
            <div className="cinema-kicker" style={{ color: "#E8BE68" }}>
              《{pack.topic.title}》 · {ending.title} · 人格原型：{profile.archetype.name}（全网稀有度 {profile.archetype.rarityPct}%）
            </div>
            <h1
              style={{
                margin: "8px 0 8px",
                fontFamily: "var(--font-serif)",
                fontSize: 26,
                lineHeight: 1.35,
                color: "#FAF5EC",
              }}
            >
              “{userOpeningLine || pack.topic.subtitle}”
            </h1>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 14, color: "#CFC2B0", lineHeight: 1.7 }}>
              {closingReflection || ending.narrative}
            </div>
          </div>

          <div className="cinema-tab-bar" data-testid="ending-archive-tabs">
            {(
              [
                ["parallel", "01 · 双世界锁屏对照"],
                ["forecast", "02 · 5 年曲线与手账切片"],
                ["voices", "03 · 知乎真实声音光谱"],
                ["film", "04 · 电影海报与短片"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`cinema-tab-btn ${activeTab === key ? "is-active" : ""}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: Dual 3-Years-Later Phone Lockscreens + Timeline Rewind + Parallel Self Chat */}
        {activeTab === "parallel" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }} className="ink-bloom-enter">
            {/* Timeline Rewind Bar */}
            {onRewindToPage && history.length > 0 && (
              <div
                className="cinema-dark-panel"
                style={{
                  padding: "13px 18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#E8BE68", fontFamily: "var(--font-serif)" }}>
                  <IconRewind size={15} />
                  <span>时光回溯节点 · 点击任意一幕倒流改写另一条命运：</span>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {history.map((h, idx) => (
                    <button
                      key={h.pageIndex}
                      type="button"
                      onClick={() => onRewindToPage(idx)}
                      className="cinema-ghost-link"
                      style={{ fontSize: 12, padding: "5px 12px" }}
                    >
                      第 0{idx + 1} 幕 · {h.stage}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Side-by-Side 3-Years-Later Dual Phone Lockscreens */}
            <div className="v6-dual-phones">
              <div
                className="v6-phone-shell"
                style={{
                  borderColor: "rgba(232, 190, 104, 0.35)",
                  backgroundImage: `linear-gradient(180deg, rgba(16,20,28,0.48) 0%, rgba(16,20,28,0.78) 100%), url(${yourPhoneBg})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                <div style={{ textAlign: "center" }}>
                  <div className="cinema-kicker" style={{ color: "#E8BE68" }}>
                    你亲手走完的这一边
                  </div>
                  <div style={{ fontSize: 46, fontWeight: 300, letterSpacing: 3, marginTop: 4 }}>
                    23:42
                  </div>
                  <div style={{ fontSize: 12.5, opacity: 0.9 }}>第 3 年 · 秋分 · {ending.title}</div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  <div className="v6-phone-notif" style={{ background: "rgba(18, 20, 26, 0.82)", color: "#F4EDE1", border: "1px solid rgba(255,248,232,0.16)" }}>
                    <div style={{ fontSize: 11, color: "#E8BE68", marginBottom: 4 }}>
                      现实切片 · 刚刚
                    </div>
                    <div style={{ fontFamily: "var(--font-serif)", fontSize: 13, lineHeight: 1.6 }}>
                      {ending.narrative.slice(0, 96)}
                      {ending.narrative.length > 96 ? "…" : ""}
                    </div>
                  </div>
                  {yourEvent && (
                    <div className="v6-phone-notif" style={{ background: "rgba(18, 20, 26, 0.82)", color: "#E5DAC8", border: "1px solid rgba(232,190,104,0.28)" }}>
                      <div style={{ fontSize: 11, color: "#E8BE68", marginBottom: 4 }}>
                        知乎同路人 · {ensureEventAuthorDisplay(yourEvent)}（{yourEvent.votes}赞）
                      </div>
                      <div style={{ fontFamily: "var(--font-serif)", fontSize: 12.5, lineHeight: 1.55 }}>
                        “{yourEvent.quote.slice(0, 74)}
                        {yourEvent.quote.length > 74 ? "…" : ""}”
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div
                className="v6-phone-shell"
                style={{
                  borderColor: "rgba(133, 170, 196, 0.4)",
                  backgroundImage: `linear-gradient(180deg, rgba(28,22,18,0.44) 0%, rgba(16,16,22,0.8) 100%), url(${altPhoneBg})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                <div style={{ textAlign: "center" }}>
                  <div className="cinema-kicker" style={{ color: "#9CC0D9" }}>
                    如果当初选了另一边 · 平行宇宙的{gender === "he" ? "他" : "她"}
                  </div>
                  <div style={{ fontSize: 46, fontWeight: 300, letterSpacing: 3, marginTop: 4 }}>
                    23:42
                  </div>
                  <div style={{ fontSize: 12.5, opacity: 0.9 }}>第 3 年 · 同一场夜雨 · 另一条路</div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  <div className="v6-phone-notif" style={{ background: "rgba(18, 20, 26, 0.82)", color: "#F4EDE1", border: "1px solid rgba(255,248,232,0.16)" }}>
                    <div style={{ fontSize: 11, color: "#9CC0D9", marginBottom: 4 }}>
                      平行回声 · 刚刚
                    </div>
                    <div style={{ fontFamily: "var(--font-serif)", fontSize: 13, lineHeight: 1.6 }}>
                      {parallelEcho?.insight ||
                        "那边的你也在深夜刷着知乎，偶尔会想：如果当年没做那个决定，现在会不会更轻松一点？"}
                    </div>
                  </div>
                  {altEvent && (
                    <div className="v6-phone-notif" style={{ background: "rgba(18, 20, 26, 0.82)", color: "#E5DAC8", border: "1px solid rgba(133,170,196,0.3)" }}>
                      <div style={{ fontSize: 11, color: "#9CC0D9", marginBottom: 4 }}>
                        知乎亲历原话 · {ensureEventAuthorDisplay(altEvent)}（{altEvent.votes}赞）
                      </div>
                      <div style={{ fontFamily: "var(--font-serif)", fontSize: 12.5, lineHeight: 1.55 }}>
                        “{altEvent.quote.slice(0, 74)}
                        {altEvent.quote.length > 74 ? "…" : ""}”
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Companion Invite to Chat with 3-Years-Later Parallel Self */}
            <div
              className="cinema-dark-panel"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14, flex: 1, minWidth: 260 }}>
                <KanshanPortrait
                  mood="soften"
                  size={56}
                  useAltCharacter={useAltCharacter}
                  altLabel={character.name}
                />
                <div>
                  <div style={{ fontSize: 11.5, color: "#E8BE68", marginBottom: 3 }}>
                    {character.name} · 深夜书桌连线通道已开启
                  </div>
                  <div style={{ fontFamily: "var(--font-serif)", fontSize: 14, color: "#E6DAC7", lineHeight: 1.6 }}>
                    “还有话没问完吗？选了另一条路的 3 年后的你此刻正坐在雨窗前，随时可以发一条消息问问 TA 后不后悔。”
                  </div>
                </div>
              </div>
              <button type="button" onClick={onOpenParallelChat} className="cinema-gold-cta">
                进入深夜书桌 · 与 3 年后的自己对话 →
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: 5-Year Curve + Gene Radar + 4-Act Flip Cards + Parallel Echo */}
        {activeTab === "forecast" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }} className="ink-bloom-enter">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 0.9fr) minmax(0, 1.1fr)",
                gap: 18,
              }}
            >
              <div className="cinema-dark-panel" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                <div className="cinema-kicker" style={{ color: "#E8BE68" }}>
                  {profile.archetype.code} · 四维决策基因
                </div>
                <div style={{ fontFamily: "var(--font-serif)", fontSize: 20, fontWeight: 700 }}>
                  {profile.archetype.name}
                </div>
                <GeneDiamondRadar genes={profile.genes} size={190} />
                <div style={{ fontSize: 12.5, color: "#C5B8A6", textAlign: "center", lineHeight: 1.6 }}>
                  {profile.archetype.diagnosis}
                </div>
              </div>

              <div className="cinema-dark-panel" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
                <div>
                  <div className="cinema-kicker" style={{ color: "#E8BE68", marginBottom: 6 }}>
                    5-YEAR PARALLEL FORECAST · 性格 × 知乎样本五年推演曲线
                  </div>
                  <FiveYearForecastChart points={forecast} height={210} />
                </div>

                {parallelEcho && (
                  <div
                    style={{
                      padding: "13px 15px",
                      borderRadius: 12,
                      background: "rgba(232,190,104,0.08)",
                      border: "1px solid rgba(232,190,104,0.3)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontFamily: "var(--font-serif)", fontSize: 14, color: "#F5D996" }}>
                        殊途 · 同归 — {parallelEcho.title}
                      </strong>
                      <button
                        type="button"
                        onClick={() => setEchoUnfolded((v) => !v)}
                        className="cinema-ghost-link"
                        style={{ fontSize: 11.5, padding: "3px 10px" }}
                      >
                        {echoUnfolded ? "收起原话" : "展开两条真实原话"}
                      </button>
                    </div>
                    <p style={{ margin: "6px 0 0", fontSize: 13, color: "#E0D4C2", fontFamily: "var(--font-serif)", lineHeight: 1.6 }}>
                      {parallelEcho.insight}
                    </p>
                    {echoUnfolded && (
                      <div className="v6-clash-grid" style={{ marginTop: 10 }}>
                        <div style={{ fontSize: 12, color: "#EFE6D8", padding: 10, borderRadius: 8, background: "rgba(0,0,0,0.26)" }}>
                          <div style={{ color: "#E8BE68", marginBottom: 3 }}>
                            出发派 · {ensureEventAuthorDisplay(parallelEcho.goEvent)} ({parallelEcho.goEvent.votes}赞)
                          </div>
                          “{parallelEcho.goEvent.quote}”
                        </div>
                        <div style={{ fontSize: 12, color: "#EFE6D8", padding: 10, borderRadius: 8, background: "rgba(0,0,0,0.26)" }}>
                          <div style={{ color: "#9CC0D9", marginBottom: 3 }}>
                            留守派 · {ensureEventAuthorDisplay(parallelEcho.stayEvent)} ({parallelEcho.stayEvent.votes}赞)
                          </div>
                          “{parallelEcho.stayEvent.quote}”
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 4-Act 3D Flip Polaroid Cards */}
            <div className="cinema-dark-panel">
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
                <span style={{ fontFamily: "var(--font-serif)", fontSize: 16, fontWeight: 700 }}>
                  本局四幕抉择切片（点击翻面查看 100% 逐字知乎原答）
                </span>
                <span className="cinema-kicker">CLICK TO FLIP</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14 }}>
                {history.map((h, idx) => {
                  const flipped = Boolean(flippedMap[idx]);
                  const ev = h.primaryEvent;
                  return (
                    <div key={h.pageIndex} className="flip-stage">
                      <div className={`flip-inner ${flipped ? "is-flipped" : ""}`}>
                        <div
                          className="flip-face flip-face-front"
                          data-testid={`scrapbook-card-front-${idx}`}
                          onClick={() => toggleCardFlip(idx)}
                          style={{
                            padding: 12,
                            borderRadius: 12,
                            cursor: "pointer",
                            background: "#1C1B1A",
                            border: "1px solid rgba(232,190,104,0.26)",
                            color: "#F3ECE0",
                            pointerEvents: flipped ? "none" : "auto",
                            zIndex: flipped ? 1 : 2,
                          }}
                        >
                          <div style={{ borderRadius: 8, overflow: "hidden", marginBottom: 10 }}>
                            <AliveSketchRenderer
                              sceneTag={h.nextSceneTag || h.sceneTag}
                              gender={gender}
                              timeSec={2.0}
                              height={128}
                            />
                          </div>
                          <div style={{ fontSize: 11, color: "#E8BE68" }}>
                            第 0{idx + 1} 幕 · {h.stage}
                          </div>
                          <div style={{ fontFamily: "var(--font-serif)", fontSize: 13.5, fontWeight: 700, margin: "4px 0 10px" }}>
                            {h.label}
                          </div>
                          <div style={{ fontSize: 11.5, color: "#B2A594" }}>
                            点击翻背核验知乎原话 ({ev.votes}赞) →
                          </div>
                        </div>

                        <div
                          className="flip-face flip-face-back"
                          data-testid={`scrapbook-card-back-${idx}`}
                          onClick={() => toggleCardFlip(idx)}
                          style={{
                            padding: 14,
                            borderRadius: 12,
                            cursor: "pointer",
                            background: "#181715",
                            border: "1px solid rgba(232,190,104,0.48)",
                            color: "#F3ECE0",
                            justifyContent: "space-between",
                            pointerEvents: flipped ? "auto" : "none",
                            zIndex: flipped ? 2 : 1,
                          }}
                        >
                          <div>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "#E8BE68", marginBottom: 6 }}>
                              <span>{ensureEventAuthorDisplay(ev)}</span>
                              <span>{ev.votes} 赞</span>
                            </div>
                            <div style={{ fontFamily: "var(--font-serif)", fontSize: 12.5, lineHeight: 1.62, maxHeight: 140, overflowY: "auto" }}>
                              “{ev.quote}”
                            </div>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, paddingTop: 8, borderTop: "1px solid rgba(255,248,232,0.12)" }}>
                            <span style={{ color: "#9C9080" }}>↩ 翻回画片</span>
                            <a
                              href={ev.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              style={{ color: "#E8BE68", textDecoration: "none" }}
                            >
                              知乎原答 ↗
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Survivor Bias Voice Spectrum + Direct Entry to Ledger Hall */}
        {activeTab === "voices" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }} className="ink-bloom-enter">
            <div className="cinema-dark-panel">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
                <div>
                  <div className="cinema-kicker" style={{ color: "#E8BE68" }}>
                    SURVIVOR BIAS SPECTRUM · 对数点赞声音光谱
                  </div>
                  <h3 style={{ margin: "4px 0 0", fontFamily: "var(--font-serif)", fontSize: 18 }}>
                    最高赞 {pack.spectrum.maxVotes} 赞 vs 中位数 {pack.spectrum.medianVotes} 赞（沉默大多数 {pack.spectrum.whisperCount} 条）
                  </h3>
                </div>
                <button type="button" onClick={onOpenLedger} className="cinema-gold-cta" style={{ padding: "9px 18px", fontSize: 13 }}>
                  进入完整「知乎真实人生账本馆」→
                </button>
              </div>

              {/* Logarithmic Bar Spectrum */}
              <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 120, padding: "12px 6px 4px", borderBottom: "1px solid rgba(255,248,232,0.14)" }}>
                {displaySpectrumPoints.map((pt) => {
                  const pct = Math.max(10, Math.round((Math.log10(pt.votes + 2) / maxLog) * 100));
                  const color =
                    pt.stance === "go"
                      ? "#E8BE68"
                      : pt.stance === "stay"
                        ? "#85AAC4"
                        : "#9BB09E";
                  return (
                    <a
                      key={pt.eventId}
                      href={pt.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`${pt.authorName || "知乎用户"} (${pt.votes}赞): ${pt.quote}`}
                      style={{
                        flex: 1,
                        height: `${pct}%`,
                        borderRadius: "4px 4px 0 0",
                        background: color,
                        opacity: pt.votes <= 20 ? 0.62 : 0.96,
                        transition: "opacity 0.2s",
                      }}
                    />
                  );
                })}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12, marginTop: 16 }}>
                {pack.events.slice(0, 6).map((ev) => (
                  <a
                    key={ev.eventId}
                    href={ev.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      textDecoration: "none",
                      padding: "13px 15px",
                      borderRadius: 12,
                      background: "rgba(255,250,240,0.04)",
                      border: "1px solid rgba(255,248,232,0.12)",
                      color: "#EFE6D8",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: ev.votes >= 50 ? "#E8BE68" : "#9CC0D9", marginBottom: 6 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        {ev.votes >= 50 ? <IconQuoteHigh size={12} /> : <IconQuoteSilent size={12} />}
                        {ensureEventAuthorDisplay(ev)} · {ev.stage}
                      </span>
                      <span>{ev.votes} 赞 ↗</span>
                    </div>
                    <div style={{ fontFamily: "var(--font-serif)", fontSize: 13, lineHeight: 1.6 }}>
                      “{ev.quote}”
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: 9:16 Cinema Poster + 16s Remotion Short Film Studio */}
        {activeTab === "film" && (
          <div className="cinema-dark-panel ink-bloom-enter" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 22, alignItems: "center" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="cinema-kicker" style={{ color: "#E8BE68" }}>
                SHAREABLE CINEMA ARTIFACTS · 社交货币导出中心
              </div>
              <h2 style={{ margin: 0, fontFamily: "var(--font-serif)", fontSize: 22 }}>
                把你的平行人生装订成 9:16 电影海报与 16 秒配乐微电影
              </h2>
              <p style={{ margin: 0, fontSize: 13.5, color: "#C8BBA8", lineHeight: 1.75, fontFamily: "var(--font-serif)" }}>
                海报将实时合成你的新海诚风双屏封面、决策人格原型「{profile.archetype.name}」、四维基因雷达与 100% 真实知乎原话；
                16 秒短片由 Remotion 在浏览器端侧直接渲染导出带配乐的 MP4。
              </p>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", paddingTop: 6 }}>
                <button
                  type="button"
                  disabled={exportingPoster}
                  onClick={() => void handleExportPoster()}
                  className="cinema-gold-cta"
                >
                  <IconDownload size={15} />
                  <span>{exportingPoster ? "正在合成 PNG…" : "一键下载 9:16 电影级海报"}</span>
                </button>
                <button type="button" onClick={onOpenVideoStudio} className="cinema-ghost-link" style={{ padding: "11px 18px" }}>
                  <IconFilm size={15} />
                  <span>打开 16 秒配乐短片放映室 →</span>
                </button>
              </div>
            </div>

            <div style={{ borderRadius: 16, overflow: "hidden", border: "1px solid rgba(232,190,104,0.35)" }}>
              <img
                src={`./${resolveHeroSplitImage(gender)}`}
                alt="海报预览"
                style={{ width: "100%", height: 240, objectFit: "cover", display: "block" }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

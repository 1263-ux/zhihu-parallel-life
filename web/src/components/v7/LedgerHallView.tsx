import React, { useEffect, useMemo, useState } from "react";
import {
  fetchTopicPack,
  type LiveSearchResponse,
  searchLiveAcrossPacksApi,
} from "../../lib/api";
import { resolveDeskTheaterImage } from "../../lib/artRegistry";
import { ensureEventAuthorDisplay } from "../../lib/v5Enricher";
import { useIsMobile } from "../../lib/useIsMobile";
import type { Stance, TopicPack, TopicSummary } from "../../types/domain";
import { IconCompass, IconQuoteHigh, IconQuoteSilent } from "./LineIcons";

interface LedgerHallViewProps {
  topics: TopicSummary[];
  initialPack: TopicPack;
  onBack: () => void;
  onPlayFromStory: (topicId: string, dilemmaText: string) => void;
}

/**
 * Module 5: Direction C Archive Desk — Free-Browsing "Zhihu Real Life Ledger Hall"
 * Exposes high-vote survivors vs <=20-vote silent majority across topics so users
 * can explore real stories freely and jump straight into playing any person's crossroads.
 */
export const LedgerHallView: React.FC<LedgerHallViewProps> = ({
  topics,
  initialPack,
  onBack,
  onPlayFromStory,
}) => {
  const playableTopics = useMemo(
    () => topics.filter((t) => t.playable !== false && t.tier !== "showcase"),
    [topics],
  );
  const [activeTopicId, setActiveTopicId] = useState(initialPack.topic.id);
  const [globalMode, setGlobalMode] = useState(false);
  const [globalRes, setGlobalRes] = useState<LiveSearchResponse | null>(null);
  const [pack, setPack] = useState<TopicPack>(initialPack);
  const [loading, setLoading] = useState(false);
  const [voteFilter, setVoteFilter] = useState<"all" | "survivor" | "whisper">("all");
  const [stanceFilter, setStanceFilter] = useState<"all" | Stance>("all");
  const [yearFilter, setYearFilter] = useState<"all" | "y0" | "y1" | "y3" | "y5">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const isMobile = useIsMobile(640);

  useEffect(() => {
    if (globalMode) return;
    if (activeTopicId === pack.topic.id) return;
    let alive = true;
    setLoading(true);
    void fetchTopicPack(activeTopicId)
      .then((loaded) => {
        if (alive) setPack(loaded);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activeTopicId, pack.topic.id, globalMode]);

  // Cross-8-topic live evidence search when globalMode is active
  useEffect(() => {
    if (!globalMode) return;
    let alive = true;
    const q = searchQuery.trim() || "后悔 收入 压力 值得";
    const timer = window.setTimeout(() => {
      setLoading(true);
      void searchLiveAcrossPacksApi(q, 36)
        .then((res) => {
          if (alive) setGlobalRes(res);
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
    }, 220);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [globalMode, searchQuery]);

  const topicTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of playableTopics) map.set(t.id, t.title);
    map.set(pack.topic.id, pack.topic.title);
    return map;
  }, [playableTopics, pack.topic.id, pack.topic.title]);

  const activeEventsPool = useMemo(
    () => (globalMode && globalRes ? globalRes.results : pack.events),
    [globalMode, globalRes, pack.events],
  );

  const inferYearKey = (ev: { yearBucket?: string; stage?: string }): "y0" | "y1" | "y3" | "y5" => {
    if (ev.yearBucket === "y0" || ev.yearBucket === "y1" || ev.yearBucket === "y3" || ev.yearBucket === "y5") {
      return ev.yearBucket;
    }
    if (ev.stage === "决定前") return "y0";
    if (ev.stage === "第1年") return "y1";
    if (ev.stage === "第2-3年") return "y3";
    return "y5";
  };

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeEventsPool.filter((ev) => {
      if (voteFilter === "survivor" && ev.votes < 50) return false;
      if (voteFilter === "whisper" && ev.votes > 20) return false;
      if (stanceFilter !== "all" && ev.stance !== stanceFilter) return false;
      if (yearFilter !== "all" && inferYearKey(ev) !== yearFilter) return false;
      if (
        !globalMode &&
        q &&
        !`${ev.quote} ${ev.title} ${ev.authorName} ${ev.stage}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeEventsPool, voteFilter, stanceFilter, yearFilter, searchQuery, globalMode]);

  const stats = useMemo(() => {
    const src = activeEventsPool;
    const total = Math.max(1, src.length);
    const whisperCnt = src.filter((e) => e.votes <= 20).length;
    const survivorCnt = src.filter((e) => e.votes >= 50).length;
    const goCnt = src.filter((e) => e.stance === "go").length;
    const stayCnt = src.filter((e) => e.stance === "stay").length;
    return {
      total: globalMode && globalRes ? globalRes.totalIndexedEvents : src.length,
      matched: src.length,
      whisperCnt,
      survivorCnt,
      whisperPct: Math.round((whisperCnt / total) * 100),
      goPct: Math.round((goCnt / total) * 100),
      stayPct: Math.round((stayCnt / total) * 100),
    };
  }, [activeEventsPool, globalMode, globalRes]);

  return (
    <div className="cinema-stage-full ink-bloom-enter" data-testid="ledger-hall-view">
      {/* Direction C Painterly Archive Desk Backdrop */}
      <img
        src={`./${resolveDeskTheaterImage("ledger")}`}
        alt="知乎真实人生账本馆"
        className="cinema-bg-img"
        style={{ opacity: 0.34, position: "fixed" }}
      />
      <div
        className="cinema-scrim-deep"
        style={{ position: "fixed", background: "linear-gradient(180deg, rgba(14,15,19,0.8) 0%, rgba(14,15,19,0.92) 100%)" }}
      />

      {/* Top Cinema Letterbox Header */}
      <div className="cinema-overlay-top" style={{ borderBottom: "1px solid rgba(232,190,104,0.18)" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: isMobile ? 10 : 14, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={onBack}
            className="cinema-ghost-link"
            style={{ flexShrink: 0, whiteSpace: "nowrap" }}
          >
            ← 返回主舞台
          </button>
          <div style={{ minWidth: 0, flex: "1 1 220px" }}>
            <div className="cinema-kicker" style={{ color: "#E8BE68", fontSize: isMobile ? 10 : 11 }}>
              ZHIHU REAL LIFE LEDGER · 真实人生账本馆
            </div>
            <div
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: isMobile ? 15 : 18,
                fontWeight: 700,
                marginTop: 2,
                lineHeight: 1.4,
                color: "#FAF5EC",
                textShadow: "0 2px 10px rgba(0, 0, 0, 0.6)",
              }}
            >
              每一条原话均经 100% 原文子串校验 · 点击任意案例可代入 TA 的处境推演
            </div>
          </div>
        </div>
      </div>

      {/* Main Archive Body */}
      <div
        style={{
          position: "relative",
          zIndex: 6,
          width: "100%",
          maxWidth: 1180,
          margin: "0 auto",
          padding: isMobile
            ? "14px 12px calc(40px + env(safe-area-inset-bottom, 0px))"
            : "22px 28px 56px",
          display: "flex",
          flexDirection: "column",
          gap: isMobile ? 12 : 18,
        }}
      >
        {/* Topic Tabs + Cross-8-Topic Global Search */}
        <div
          className={isMobile ? "mobile-scroll-row" : undefined}
          style={{
            display: "flex",
            gap: 8,
            flexWrap: isMobile ? "nowrap" : "wrap",
            paddingBottom: isMobile ? 2 : 0,
          }}
        >
          <button
            type="button"
            data-testid="ledger-global-search-tab"
            onClick={() => setGlobalMode(true)}
            className={`cinema-ghost-link ${globalMode ? "is-active" : ""}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              flexShrink: 0,
              whiteSpace: "nowrap",
              borderColor: globalMode ? "#E8BE68" : "rgba(232,190,104,0.42)",
              color: globalMode ? "#FAF5EC" : "#E8BE68",
            }}
          >
            <IconCompass size={13} />
            <span>全库检索（8 议题 560 条真迹）</span>
          </button>

          {playableTopics.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setGlobalMode(false);
                setActiveTopicId(t.id);
              }}
              className={`cinema-ghost-link ${!globalMode && t.id === activeTopicId ? "is-active" : ""}`}
              style={{ flexShrink: 0, whiteSpace: "nowrap" }}
            >
              《{t.title}》
            </button>
          ))}
        </div>

        {/* Survivor Bias Metrics Bar */}
        <div className="ledger-metrics-grid">
          <div className="cinema-dark-panel" style={{ padding: isMobile ? "11px 12px" : "14px 16px" }}>
            <div className="cinema-kicker" style={{ fontSize: isMobile ? 10 : 11 }}>已核验真实原话</div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: isMobile ? 20 : 26, color: "#FAF5EC", marginTop: 4 }}>
              {stats.total} <span style={{ fontSize: 12, color: "#9D9182" }}>条实证</span>
            </div>
          </div>
          <div className="cinema-dark-panel" style={{ padding: isMobile ? "11px 12px" : "14px 16px" }}>
            <div className="cinema-kicker" style={{ fontSize: isMobile ? 10 : 11 }}>高赞 vs 中位数落差</div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: isMobile ? 19 : 24, color: "#E8BE68", marginTop: 4 }}>
              {pack.spectrum.maxVotes} 赞{" "}
              <span style={{ fontSize: 12, color: "#9D9182" }}>vs 中位 {pack.spectrum.medianVotes} 赞</span>
            </div>
          </div>
          <div className="cinema-dark-panel" style={{ padding: isMobile ? "11px 12px" : "14px 16px" }}>
            <div className="cinema-kicker" style={{ fontSize: isMobile ? 10 : 11 }}>沉默大多数（≤20 赞）</div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: isMobile ? 19 : 24, color: "#94B8D4", marginTop: 4 }}>
              {stats.whisperPct}%{" "}
              <span style={{ fontSize: 12, color: "#9D9182" }}>({stats.whisperCnt} 条)</span>
            </div>
          </div>
          <div className="cinema-dark-panel" style={{ padding: isMobile ? "11px 12px" : "14px 16px" }}>
            <div className="cinema-kicker" style={{ fontSize: isMobile ? 10 : 11 }}>立场真实分布</div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: isMobile ? 17 : 22, color: "#FAF5EC", marginTop: 6 }}>
              出发 {stats.goPct}% · 留守 {stats.stayPct}%
            </div>
          </div>
        </div>

        {/* Filters Row */}
        <div
          className="cinema-dark-panel"
          style={{
            padding: isMobile ? "12px 12px" : "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", width: isMobile ? "100%" : undefined }}>
            <div
              className={`cinema-tab-bar ${isMobile ? "mobile-scroll-row" : ""}`}
              style={isMobile ? { flexWrap: "nowrap", maxWidth: "100%" } : undefined}
            >
              {(
                [
                  ["all", "全部赞数"],
                  ["survivor", `高赞幸存者 ≥50赞 (${stats.survivorCnt})`],
                  ["whisper", `沉默大多数 ≤20赞 (${stats.whisperCnt})`],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setVoteFilter(k)}
                  className={`cinema-tab-btn ${voteFilter === k ? "is-active" : ""}`}
                  style={{ flexShrink: 0, whiteSpace: "nowrap", padding: isMobile ? "6px 12px" : undefined, fontSize: isMobile ? 12 : undefined }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div
              className={`cinema-tab-bar ${isMobile ? "mobile-scroll-row" : ""}`}
              style={isMobile ? { flexWrap: "nowrap", maxWidth: "100%" } : undefined}
            >
              {(
                [
                  ["all", "全部立场"],
                  ["go", "出发派"],
                  ["stay", "留守派"],
                  ["mixed", "清醒折中"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setStanceFilter(k)}
                  className={`cinema-tab-btn ${stanceFilter === k ? "is-active" : ""}`}
                  style={{ flexShrink: 0, whiteSpace: "nowrap", padding: isMobile ? "6px 12px" : undefined, fontSize: isMobile ? 12 : undefined }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div
              className={`cinema-tab-bar ${isMobile ? "mobile-scroll-row" : ""}`}
              style={isMobile ? { flexWrap: "nowrap", maxWidth: "100%" } : undefined}
            >
              {(
                [
                  ["all", "全部年份"],
                  ["y0", "决定前"],
                  ["y1", "第 1 年"],
                  ["y3", "第 2–3 年"],
                  ["y5", "第 5 年后"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setYearFilter(k)}
                  className={`cinema-tab-btn ${yearFilter === k ? "is-active" : ""}`}
                  style={{ flexShrink: 0, whiteSpace: "nowrap", padding: isMobile ? "6px 12px" : undefined, fontSize: isMobile ? 12 : undefined }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索关键词：薪资 / 延毕 / 房租 / 后悔…"
            className="cinema-line-input"
            style={{ width: isMobile ? "100%" : 260, fontSize: 13 }}
          />
        </div>

        {/* Stories Grid */}
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "#E8BE68", fontFamily: "var(--font-serif)" }}>
            正在调取真实知乎档案卷宗…
          </div>
        ) : filteredEvents.length === 0 ? (
          <div
            className="cinema-dark-panel"
            style={{
              padding: "36px 24px",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 16, color: "#FAF5EC" }}>
              当前筛选条件下暂无匹配的亲历切片
            </div>
            <button
              type="button"
              onClick={() => {
                setVoteFilter("all");
                setStanceFilter("all");
                setYearFilter("all");
                setSearchQuery("");
              }}
              className="cinema-ghost-link is-active"
            >
              重置全部筛选条件
            </button>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))",
              gap: isMobile ? 11 : 14,
            }}
          >
            {filteredEvents.slice(0, 36).map((ev) => {
              const isSurvivor = ev.votes >= 50;
              const evTopicId = ev.topicId || pack.topic.id;
              const evTopicTitle = topicTitleMap.get(evTopicId) || pack.topic.title;
              return (
                <div
                  key={ev.eventId}
                  className="cinema-dark-panel"
                  style={{
                    padding: "16px 18px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 12,
                    borderColor: isSurvivor
                      ? "rgba(232, 190, 104, 0.38)"
                      : "rgba(133, 170, 196, 0.28)",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontSize: 11.5,
                        color: isSurvivor ? "#E8BE68" : "#94B8D4",
                        marginBottom: 8,
                        gap: 6,
                      }}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
                        {isSurvivor ? <IconQuoteHigh size={13} /> : <IconQuoteSilent size={13} />}
                        <span>{ensureEventAuthorDisplay(ev)} · {ev.stage}</span>
                        {globalMode && (
                          <span
                            style={{
                              fontSize: 10.5,
                              padding: "1px 6px",
                              borderRadius: 999,
                              background: "rgba(255,248,232,0.09)",
                              color: "#D8CEBE",
                            }}
                          >
                            《{evTopicTitle}》
                          </span>
                        )}
                      </span>
                      <strong>{ev.votes} 赞</strong>
                    </div>

                    <div
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontSize: 14,
                        lineHeight: 1.7,
                        color: "#F3ECE0",
                      }}
                    >
                      “{ev.quote}”
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingTop: 10,
                      borderTop: "1px solid rgba(255, 248, 232, 0.1)",
                    }}
                  >
                    <a
                      href={ev.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontSize: 11.5, color: "#ABA090", textDecoration: "none" }}
                    >
                      知乎原答 ↗
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        onPlayFromStory(
                          evTopicId,
                          `看到知乎答主说“${ev.quote.slice(0, 26)}…”，站在《${evTopicTitle}》岔路口我该怎么选？`,
                        )
                      }
                      className="cinema-ghost-link"
                      style={{ fontSize: 11.5, padding: "4px 10px" }}
                    >
                      代入 TA 的处境推演 →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

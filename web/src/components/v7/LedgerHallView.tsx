import React, { useEffect, useMemo, useState } from "react";
import { fetchTopicPack } from "../../lib/api";
import { resolveDeskTheaterImage } from "../../lib/artRegistry";
import { ensureEventAuthorDisplay } from "../../lib/v5Enricher";
import type { Stance, TopicPack, TopicSummary } from "../../types/domain";
import { IconQuoteHigh, IconQuoteSilent } from "./LineIcons";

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
  const [pack, setPack] = useState<TopicPack>(initialPack);
  const [loading, setLoading] = useState(false);
  const [voteFilter, setVoteFilter] = useState<"all" | "survivor" | "whisper">("all");
  const [stanceFilter, setStanceFilter] = useState<"all" | Stance>("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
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
  }, [activeTopicId, pack.topic.id]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pack.events.filter((ev) => {
      if (voteFilter === "survivor" && ev.votes < 50) return false;
      if (voteFilter === "whisper" && ev.votes > 20) return false;
      if (stanceFilter !== "all" && ev.stance !== stanceFilter) return false;
      if (
        q &&
        !`${ev.quote} ${ev.title} ${ev.authorName} ${ev.stage}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [pack.events, voteFilter, stanceFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = Math.max(1, pack.events.length);
    const whisperCnt = pack.events.filter((e) => e.votes <= 20).length;
    const survivorCnt = pack.events.filter((e) => e.votes >= 50).length;
    const goCnt = pack.events.filter((e) => e.stance === "go").length;
    const stayCnt = pack.events.filter((e) => e.stance === "stay").length;
    return {
      total,
      whisperCnt,
      survivorCnt,
      whisperPct: Math.round((whisperCnt / total) * 100),
      goPct: Math.round((goCnt / total) * 100),
      stayPct: Math.round((stayCnt / total) * 100),
    };
  }, [pack.events]);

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
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <button type="button" onClick={onBack} className="cinema-ghost-link">
            ← 返回主舞台
          </button>
          <div>
            <div className="cinema-kicker" style={{ color: "#E8BE68" }}>
              ZHIHU REAL LIFE LEDGER · 真实人生账本馆 · 幸存者偏差对照墙
            </div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, fontWeight: 700, marginTop: 2 }}>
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
          padding: "22px 28px 56px",
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        {/* Topic Tabs */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {playableTopics.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTopicId(t.id)}
              className={`cinema-ghost-link ${t.id === activeTopicId ? "is-active" : ""}`}
            >
              《{t.title}》
            </button>
          ))}
        </div>

        {/* Survivor Bias Metrics Bar */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: 12,
          }}
        >
          <div className="cinema-dark-panel" style={{ padding: "14px 16px" }}>
            <div className="cinema-kicker">已核验真实原话</div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 26, color: "#FAF5EC", marginTop: 4 }}>
              {stats.total} <span style={{ fontSize: 13, color: "#9D9182" }}>条逐字实证</span>
            </div>
          </div>
          <div className="cinema-dark-panel" style={{ padding: "14px 16px" }}>
            <div className="cinema-kicker">高赞 vs 中位数落差</div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 24, color: "#E8BE68", marginTop: 4 }}>
              {pack.spectrum.maxVotes} 赞{" "}
              <span style={{ fontSize: 13, color: "#9D9182" }}>vs 中位 {pack.spectrum.medianVotes} 赞</span>
            </div>
          </div>
          <div className="cinema-dark-panel" style={{ padding: "14px 16px" }}>
            <div className="cinema-kicker">沉默大多数（≤20 赞）</div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 24, color: "#94B8D4", marginTop: 4 }}>
              {stats.whisperPct}%{" "}
              <span style={{ fontSize: 13, color: "#9D9182" }}>({stats.whisperCnt} 条真实声音)</span>
            </div>
          </div>
          <div className="cinema-dark-panel" style={{ padding: "14px 16px" }}>
            <div className="cinema-kicker">立场真实分布</div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 22, color: "#FAF5EC", marginTop: 6 }}>
              出发 {stats.goPct}% · 留守 {stats.stayPct}%
            </div>
          </div>
        </div>

        {/* Filters Row */}
        <div
          className="cinema-dark-panel"
          style={{
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <div className="cinema-tab-bar">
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
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="cinema-tab-bar">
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
            style={{ width: 260, fontSize: 13 }}
          />
        </div>

        {/* Stories Grid */}
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "#E8BE68", fontFamily: "var(--font-serif)" }}>
            正在调取真实知乎档案卷宗…
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
              gap: 14,
            }}
          >
            {filteredEvents.slice(0, 36).map((ev) => {
              const isSurvivor = ev.votes >= 50;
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
                      }}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        {isSurvivor ? <IconQuoteHigh size={13} /> : <IconQuoteSilent size={13} />}
                        {ensureEventAuthorDisplay(ev)} · {ev.stage}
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
                          pack.topic.id,
                          `看到知乎答主说“${ev.quote.slice(0, 26)}…”，站在《${pack.topic.title}》岔路口我该怎么选？`,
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

import React, { useEffect, useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import { type LiveSearchResponse, searchLiveAcrossPacksApi } from "../lib/api";
import {
  resolveHeroSplitImage,
  resolveTopicSignatureImage,
  type ProtagonistGender,
} from "../lib/artRegistry";
import { ensureEventAuthorDisplay } from "../lib/v5Enricher";
import { useIsMobile } from "../lib/useIsMobile";
import type { AuthMeResponse, TopicSummary } from "../types/domain";
import { IconArchive, IconCompass, IconQuoteSilent, IconSound } from "./v7/LineIcons";

const WHISPER_PROMPTS = [
  {
    badge: "大厂读博",
    text: "30岁在大厂天天熬夜，要不要裸辞去读博？",
    topicId: "bigtech-to-phd",
    previewScene: "night-desk",
  },
  {
    badge: "去留一线",
    text: "在深圳攒不下首付，该不该回省会老家？",
    topicId: "tier1-vs-hometown",
    previewScene: "train-sunset",
  },
  {
    badge: "体制内外",
    text: "应届生手握大厂offer和老家选调，怎么选？",
    topicId: "civil-service-vs-private",
    previewScene: "lab-lamp",
  },
  {
    badge: "跨界转AI",
    text: "传统行业干了四年，现在转行做大模型晚吗？",
    topicId: "pivot-to-ai",
    previewScene: "pack-box",
  },
  {
    badge: "出国留学",
    text: "拿出五十万积蓄出国读硕，回国真的值吗？",
    topicId: "study-abroad-vs-domestic",
    previewScene: "train-sunset",
  },
  {
    badge: "异地与事业",
    text: "为爱辞职奔赴伴侣的城市，还是守住自己的事业？",
    topicId: "love-vs-career",
    previewScene: "rain-convenience",
  },
  {
    badge: "裸辞自由",
    text: "厌倦了大公司螺丝钉，裸辞创业或自由职业能活吗？",
    topicId: "startup-vs-stable",
    previewScene: "morning-window",
  },
  {
    badge: "婚姻与独身",
    text: "30岁面对催婚，该步入婚姻还是享受高质量独身？",
    topicId: "marriage-vs-single",
    previewScene: "cover-ginkgo",
  },
];

interface OpeningSpreadProps {
  topics: TopicSummary[];
  selectedTopicId: string;
  onSelectTopic: (topicId: string) => void;
  onStartJourney: (dilemmaText: string, preferredTopicId?: string) => void;
  isStarting: boolean;
  character: CompanionCharacterConfig;
  onToggleCharacter: () => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  auth: AuthMeResponse;
  onLogoutZhihu?: () => void;
  gender?: ProtagonistGender;
  onToggleGender?: () => void;
  onSelectGender?: (next: ProtagonistGender) => void;
  onOpenQuiz?: () => void;
  onOpenLedger?: () => void;
  onOpenCodexDrawer?: () => void;
}

export const OpeningSpread: React.FC<OpeningSpreadProps> = ({
  topics,
  selectedTopicId,
  onSelectTopic,
  onStartJourney,
  isStarting,
  character,
  onToggleCharacter,
  soundMuted,
  onToggleSound,
  auth,
  onLogoutZhihu,
  gender = "she",
  onToggleGender,
  onSelectGender,
  onOpenQuiz,
  onOpenLedger,
  onOpenCodexDrawer,
}) => {
  const [lineInput, setLineInput] = useState("");
  const [inputFocused, setInputFocused] = useState(false);
  const [liveEcho, setLiveEcho] = useState<LiveSearchResponse | null>(null);
  const [colophonOpen, setColophonOpen] = useState(false);
  const [hoverTopicId, setHoverTopicId] = useState<string | null>(null);
  const isCompactMobile = useIsMobile(520);

  const heroPortraitSrc = `./${resolveHeroSplitImage(gender)}`;
  const isHoverPreview = Boolean(hoverTopicId);
  const selectGender = (next: ProtagonistGender) => {
    setHoverTopicId(null);
    if (onSelectGender) onSelectGender(next);
    else if (onToggleGender && next !== gender) onToggleGender();
  };

  useEffect(() => {
    const q = lineInput.trim();
    if (q.length < 2) {
      setLiveEcho(null);
      setHoverTopicId(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void searchLiveAcrossPacksApi(q, 3).then((res) => {
        if (cancelled || !res || !res.ok) return;
        setLiveEcho(res);
        const matchedWhisper = WHISPER_PROMPTS.find((w) => w.topicId === res.matchedTopicId);
        if (matchedWhisper) {
          setHoverTopicId(matchedWhisper.topicId);
        }
      });
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [lineInput]);

  const playableTopics = topics.filter((t) => t.playable !== false && t.tier !== "showcase");
  const activeTopic =
    playableTopics.find((t) => t.id === selectedTopicId) ?? playableTopics[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lineInput.trim();
    const effective =
      trimmed ||
      activeTopic?.sampleDilemmas?.[0] ||
      WHISPER_PROMPTS[0].text;
    onStartJourney(effective, trimmed ? undefined : activeTopic?.id);
  };

  const zhihuAuthNode =
    auth.enabled === true ? (
      auth.authenticated && auth.user ? (
        <span
          data-testid="zhihu-auth-status"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontFamily: "var(--font-serif)",
            fontSize: 12,
            color: "#5C4D3E",
          }}
        >
          <span>知乎 · {auth.user.fullname}</span>
          <span style={{ opacity: 0.45 }}>|</span>
          <button
            type="button"
            data-testid="zhihu-logout-btn"
            onClick={onLogoutZhihu}
            style={{
              appearance: "none",
              border: "none",
              background: "transparent",
              padding: 0,
              color: "#8A5612",
              fontFamily: "var(--font-serif)",
              fontSize: "inherit",
              cursor: "pointer",
              textDecoration: "underline",
              textUnderlineOffset: 2,
            }}
          >
            退出
          </button>
        </span>
      ) : (
        <a
          href="./api/auth/zhihu/login"
          data-testid="zhihu-login-link"
          style={{
            color: "#4A7298",
            textDecoration: "none",
            fontWeight: 600,
            fontFamily: "var(--font-serif)",
            fontSize: 12,
          }}
        >
          知乎登录 ↗
        </a>
      )
    ) : null;

  return (
    <div
      className="ink-bloom-enter"
      data-testid="zero-chrome-cover"
      style={{
        minHeight: "calc(100dvh - 52px)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        padding: isCompactMobile ? "8px 4px 28px" : "16px 16px 48px",
      }}
    >
      {/* Centered Single Cotton-Paper Title Page (Florence / Paper minimalist layout) */}
      <div
        style={{
          width: "100%",
          maxWidth: 660,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: isCompactMobile ? 12 : 13,
            letterSpacing: isCompactMobile ? 2.5 : 4,
            color: "#968676",
            marginBottom: 6,
          }}
        >
          如果当初 · 知乎平行人生
        </div>

        {/* Protagonist Split-Screen Hero Art (switches live between Female / Male protagonist) */}
        <div
          style={{
            position: "relative",
            width: "100%",
            maxWidth: 560,
            height: "clamp(192px, 50vw, 295px)",
            margin: "2px auto 12px",
            borderRadius: isCompactMobile ? 16 : 20,
            overflow: "hidden",
            border: "1px solid rgba(214, 198, 174, 0.85)",
            boxShadow: "0 16px 38px rgba(59, 49, 40, 0.13)",
            background: "#F5EEE0",
          }}
        >
          <img
            key={hoverTopicId ? `${gender}-${hoverTopicId}` : heroPortraitSrc}
            src={
              hoverTopicId
                ? `./${resolveTopicSignatureImage(hoverTopicId, gender)}`
                : heroPortraitSrc
            }
            alt={gender === "he" ? "男主角平行双屏画卷" : "女主角平行双屏画卷"}
            className="flow-media-kenburns ink-bloom-enter"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />

          <div
            style={{
              position: "absolute",
              inset: "auto 0 0 0",
              padding: isCompactMobile ? "20px 10px 8px" : "26px 12px 10px",
              background: "linear-gradient(180deg, rgba(16,18,24,0) 0%, rgba(16,18,24,0.68) 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 6,
            }}
          >
            <span
              style={{
                fontSize: isCompactMobile ? 11 : 11.5,
                color: "rgba(255, 250, 240, 0.94)",
                fontFamily: "var(--font-serif)",
                letterSpacing: 0.3,
              }}
            >
              {isHoverPreview
                ? "预览议题实景"
                : isCompactMobile
                  ? gender === "he"
                    ? "男主 · 留守 ⇄ 出发"
                    : "女主 · 留守 ⇄ 出发"
                  : gender === "he"
                    ? "男主视角 · 冷雨留守 ⇄ 暮色出发"
                    : "女主视角 · 冷雨留守 ⇄ 暮色出发"}
            </span>

            <div
              className="v6-gender-pill"
              data-testid="gender-toggle-btn"
              role="group"
              aria-label="选择男女主角视角"
              style={{
                background: "rgba(255, 253, 248, 0.92)",
                padding: 2,
              }}
            >
              <button
                type="button"
                className={`v6-gender-btn ${gender === "she" ? "is-active" : ""}`}
                onClick={() => selectGender("she")}
                style={{ padding: isCompactMobile ? "3px 8px" : "3px 10px", fontSize: 11.5 }}
              >
                女主 · 她
              </button>
              <button
                type="button"
                className={`v6-gender-btn ${gender === "he" ? "is-active" : ""}`}
                onClick={() => selectGender("he")}
                style={{ padding: isCompactMobile ? "3px 8px" : "3px 10px", fontSize: 11.5 }}
              >
                男主 · 他
              </button>
            </div>
          </div>
        </div>

        {/* Single Ruled Pencil-Baseline Prompt */}
        <form
          onSubmit={handleSubmit}
          style={{ width: "100%", maxWidth: 620, marginTop: 4 }}
        >
          <label
            htmlFor="opening-line-input"
            style={{
              display: "block",
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(18px, 4.8vw, 22px)",
              fontWeight: 600,
              color: "#3B3128",
              letterSpacing: 0.5,
              marginBottom: isCompactMobile ? 12 : 18,
            }}
          >
            写下你此刻最想写的一句话
          </label>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              borderBottom: inputFocused ? "1.5px solid #C88D32" : "1.5px solid #BCAE99",
              boxShadow: inputFocused ? "0 8px 18px -12px rgba(200, 141, 50, 0.35)" : "none",
              padding: "6px 4px 10px",
              transition: "border-color 0.25s ease, box-shadow 0.25s ease",
            }}
          >
            <input
              id="opening-line-input"
              data-testid="dilemma-input"
              type="text"
              value={lineInput}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              onChange={(e) => setLineInput(e.target.value)}
              placeholder="一句犹豫、一声叹息，或一个还没敢做的决定…"
              disabled={isStarting}
              style={{
                flex: 1,
                minWidth: 0,
                border: "none",
                background: "transparent",
                outline: "none",
                fontFamily: "var(--font-serif)",
                fontSize: 15.5,
                color: "#3B3128",
                padding: "4px 2px",
              }}
            />

            {lineInput && !isStarting && (
              <button
                type="button"
                aria-label="清空输入"
                onClick={() => setLineInput("")}
                style={{
                  appearance: "none",
                  border: "none",
                  background: "rgba(188, 174, 153, 0.25)",
                  color: "#7B6B5B",
                  width: 22,
                  height: 22,
                  borderRadius: "50%",
                  fontSize: 11,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                ✕
              </button>
            )}

            <button
              type="submit"
              data-testid="start-story-btn"
              disabled={isStarting}
              style={{
                appearance: "none",
                border: "none",
                background: lineInput.trim() ? "#3B3128" : "rgba(59, 49, 40, 0.86)",
                color: "#FAF6EE",
                fontFamily: "var(--font-serif)",
                fontSize: 14.5,
                fontWeight: 600,
                padding: "8px 18px",
                borderRadius: 999,
                cursor: isStarting ? "wait" : "pointer",
                flexShrink: 0,
                transition: "transform 0.18s ease, opacity 0.18s ease",
              }}
            >
              {isStarting ? "研墨装订中…" : "翻开 →"}
            </button>
          </div>

          {isStarting && (
            <div
              className="ink-bloom-enter"
              style={{
                marginTop: 10,
                fontSize: 12,
                fontFamily: "var(--font-serif)",
                color: "#8A5612",
              }}
            >
              正在翻检 2,372 篇知乎亲历问答，由独立叙事裁判为你装订双世界账本…
            </div>
          )}

          {!isStarting && liveEcho && liveEcho.results[0] && (
            <div
              className="ink-bloom-enter"
              data-testid="cover-live-echo"
              style={{
                marginTop: 10,
                padding: "8px 13px",
                borderRadius: 12,
                background: "rgba(253, 245, 228, 0.82)",
                border: "1px solid rgba(200, 141, 50, 0.36)",
                textAlign: "left",
                fontSize: 12,
                lineHeight: 1.5,
                color: "#57432C",
                fontFamily: "var(--font-serif)",
                display: "flex",
                flexDirection: "column",
                gap: 3,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6, fontSize: 11, color: "#8A5612" }}>
                <span>
                  实时共鸣 · 已对齐<strong>《{liveEcho.matchedTopicTitle}》</strong>（检索命中 {liveEcho.matchedCount} 条亲历原话）
                </span>
                <span>
                  @{ensureEventAuthorDisplay(liveEcho.results[0])} · {liveEcho.results[0].votes}赞
                </span>
              </div>
              <div style={{ color: "#3B3128" }}>
                “{liveEcho.results[0].quote.slice(0, 64)}
                {liveEcho.results[0].quote.length > 64 ? "…" : ""}”
              </div>
            </div>
          )}
        </form>

        {/* Minimalist Expansion Ribbon: Quiz / Ledger Hall / Archetype Codex */}
        <div
          data-testid="cover-expansion-ribbon"
          style={{
            marginTop: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          {onOpenQuiz && (
            <button
              type="button"
              data-testid="open-quiz-btn"
              onClick={onOpenQuiz}
              style={{
                appearance: "none",
                border: "1px solid #C88D32",
                background: "linear-gradient(135deg, #FFFDF8 0%, #FDF2DA 100%)",
                color: "#7C4D0E",
                borderRadius: 999,
                padding: "5px 13px",
                fontSize: 12,
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 2px 10px rgba(200, 141, 50, 0.14)",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <IconCompass size={13} />
              <span>决策性格快测 · 5 年推演</span>
            </button>
          )}

          {onOpenLedger && (
            <button
              type="button"
              data-testid="open-ledger-btn"
              onClick={onOpenLedger}
              style={{
                appearance: "none",
                border: "1px solid rgba(110, 140, 160, 0.55)",
                background: "rgba(238, 245, 250, 0.90)",
                color: "#2C485E",
                borderRadius: 999,
                padding: "5px 13px",
                fontSize: 12,
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <IconArchive size={13} />
              <span>知乎真实人生账本馆</span>
            </button>
          )}

          {onOpenCodexDrawer && (
            <button
              type="button"
              data-testid="open-codex-drawer-btn"
              onClick={onOpenCodexDrawer}
              style={{
                appearance: "none",
                border: "1px solid #D6C7B0",
                background: "#FFFDF8",
                color: "#5C4D3E",
                borderRadius: 999,
                padding: "5px 12px",
                fontSize: 12,
                fontFamily: "var(--font-serif)",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <IconQuoteSilent size={13} />
              <span>平行人格档案</span>
            </button>
          )}
        </div>

        {/* 8 Playable Topic Bookmark Whispers */}
        <div
          style={{
            marginTop: 18,
            width: "100%",
            maxWidth: 640,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 255px), 1fr))",
            gap: 8,
          }}
        >
          {WHISPER_PROMPTS.map((item, idx) => (
            <button
              key={item.topicId}
              type="button"
              data-testid={`sample-chip-${idx}`}
              disabled={isStarting}
              onClick={() => {
                setLineInput(item.text);
                onSelectTopic(item.topicId);
                onStartJourney(item.text, item.topicId);
              }}
              style={{
                appearance: "none",
                border: "1px solid rgba(214, 198, 174, 0.72)",
                background: "rgba(255, 253, 248, 0.76)",
                borderRadius: 12,
                padding: "7px 11px",
                textAlign: "left",
                fontFamily: "var(--font-serif)",
                fontSize: 12.5,
                lineHeight: 1.45,
                color: "#6E5E4F",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 7,
                transition: "all 0.18s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = "#332920";
                e.currentTarget.style.borderColor = "#C88D32";
                e.currentTarget.style.background = "rgba(253, 245, 228, 0.92)";
                e.currentTarget.style.transform = "translateY(-1px)";
                setHoverTopicId(item.topicId);
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = "#6E5E4F";
                e.currentTarget.style.borderColor = "rgba(214, 198, 174, 0.72)";
                e.currentTarget.style.background = "rgba(255, 253, 248, 0.76)";
                e.currentTarget.style.transform = "translateY(0)";
                setHoverTopicId(null);
              }}
              onFocus={() => setHoverTopicId(item.topicId)}
              onBlur={() => setHoverTopicId(null)}
            >
              <span
                style={{
                  flexShrink: 0,
                  padding: "2px 7px",
                  borderRadius: 999,
                  background: "#FAF2E1",
                  border: "1px solid rgba(200, 141, 50, 0.38)",
                  color: "#8A5612",
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {item.badge}
              </span>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                {item.text}
              </span>
            </button>
          ))}
        </div>

        {/* Clean Non-Overlapping Colophon & Sound Footer Row (safe on all mobile & desktop widths) */}
        <div
          style={{
            marginTop: 20,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          <button
            type="button"
            onClick={onToggleSound}
            data-testid="sound-mute-toggle"
            style={{
              appearance: "none",
              border: "none",
              background: "transparent",
              fontSize: 12,
              color: "#8E7E6E",
              opacity: 0.78,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontFamily: "var(--font-serif)",
            }}
          >
            <IconSound size={13} muted={soundMuted} />
            <span>{soundMuted ? "静音中 · 点击听雨夜与秋风" : "轻音已开 · 建议佩戴耳机"}</span>
          </button>

          <span style={{ color: "#D6C7B0", fontSize: 11 }}>·</span>

          <button
            type="button"
            onClick={() => setColophonOpen((v) => !v)}
            data-testid="scorecard-drawer-toggle"
            style={{
              appearance: "none",
              border: "none",
              background: "transparent",
              fontFamily: "var(--font-serif)",
              fontSize: 12.5,
              color: "#8E7E6E",
              opacity: 0.82,
              cursor: "pointer",
            }}
          >
            创作手记 · ⓘ
          </button>

          {zhihuAuthNode && (
            <>
              <span style={{ color: "#D6C7B0", fontSize: 11 }}>·</span>
              {zhihuAuthNode}
            </>
          )}
        </div>
      </div>

      {/* Colophon Modal: Topic Selector + G0-G3 Scorecard + Character IP Switch + OAuth */}
      {colophonOpen && (
        <div
          className="studio-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setColophonOpen(false);
          }}
        >
          <div
            className="studio-modal-card ink-bloom-enter"
            data-testid="scorecard-drawer"
            style={{ maxWidth: 680 }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 14,
              }}
            >
              <div>
                <div style={{ fontSize: 11.5, color: "#8E7E6E" }}>
                  COLOPHON · 实证语料门禁与议题目录
                </div>
                <h3
                  style={{
                    margin: "4px 0 0",
                    fontFamily: "var(--font-serif)",
                    fontSize: 19,
                    color: "#3B3128",
                  }}
                >
                  《如果当初 · 知乎平行人生》创作手记
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setColophonOpen(false)}
                className="ghost-pill-btn"
              >
                ✕ 合上
              </button>
            </div>

            <p style={{ fontSize: 13, lineHeight: 1.65, color: "#6D5E50", marginTop: 0 }}>
              每一册绘本的引用均来自知乎公开真实回答，经 100% 原文子串校验与独立裁判防幻觉核验。你可以直接在扉页写下任意一句话，也可以从下方直接翻阅指定议题包：
            </p>

            {/* Direct Topic Switcher */}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
              {playableTopics.map((t) => {
                const active = t.id === activeTopic?.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-testid={`topic-tab-${t.id}`}
                    onClick={() => {
                      onSelectTopic(t.id);
                      const sample = t.sampleDilemmas?.[0] || t.title;
                      setColophonOpen(false);
                      onStartJourney(sample, t.id);
                    }}
                    className="ghost-pill-btn"
                    style={{
                      borderColor: active ? "#C58D2C" : "var(--paper-border)",
                      background: active ? "#FDF5E4" : "#FFFDF8",
                      color: "#3B3128",
                      fontWeight: active ? 700 : 500,
                    }}
                  >
                    翻阅《{t.title}》 →
                  </button>
                );
              })}
            </div>

            {/* G0-G3 Scorecard Ledger */}
            <div
              style={{
                padding: "12px 14px",
                borderRadius: 14,
                background: "#FAF6EE",
                border: "1px solid var(--paper-border)",
                display: "flex",
                flexDirection: "column",
                gap: 7,
                marginBottom: 14,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: "#6D5E50" }}>
                流水线分级门禁账本（G0 语料 · G1 逐字引文 · G2 独立裁判 · G3 合规）
              </div>
              {topics.map((tp) => {
                const scRaw = (tp.scorecard || {}) as Record<string, unknown>;
                const gatesObj = (scRaw.gates || {}) as Record<string, unknown>;
                const g0Obj =
                  typeof gatesObj.G0 === "object" && gatesObj.G0
                    ? (gatesObj.G0 as Record<string, unknown>)
                    : {};
                const g1Obj =
                  typeof gatesObj.G1 === "object" && gatesObj.G1
                    ? (gatesObj.G1 as Record<string, unknown>)
                    : {};
                const corpusCnt = Number(scRaw.corpusCount ?? g0Obj.corpusCount ?? 20);
                const eventCnt = Number(
                  scRaw.eventCount ??
                    g1Obj.shippedEventsCount ??
                    g1Obj.verifiedEvents ??
                    tp.eventCount ??
                    0,
                );
                return (
                  <div
                    key={tp.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 6,
                      padding: "7px 10px",
                      borderRadius: 9,
                      background: "#FFFDF8",
                      border: "1px solid #EAE1CF",
                      fontSize: 12,
                    }}
                  >
                    <span>
                      <strong>{tp.title}</strong>{" "}
                      <span style={{ color: "#8E7E6E" }}>
                        ({tp.tier === "flagship" ? "旗舰" : tp.tier === "light" ? "轻量" : "展示"})
                      </span>
                    </span>
                    <span style={{ color: "#4B684E", fontWeight: 600 }}>
                      G0 {corpusCnt}篇 · {tp.playable ? `${eventCnt}条100%原话 ✓` : "G0就绪"}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Portability & Auth Footer */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
                fontSize: 12,
                color: "#8E7E6E",
              }}
            >
              <button
                type="button"
                onClick={onToggleCharacter}
                data-testid="character-ip-toggle"
                className="ghost-pill-btn"
              >
                陪伴角色层：{character.name}（点击切换）
              </button>

              {zhihuAuthNode}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

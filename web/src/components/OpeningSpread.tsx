import React, { useRef, useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import {
  resolveHeroSplitImage,
  resolveV6SceneImage,
  type ProtagonistGender,
} from "../lib/artRegistry";
import type { AuthMeResponse, TopicSummary } from "../types/domain";
import { KanshanPortrait } from "./KanshanPortrait";
import {
  IconArchive,
  IconCompass,
  IconLeaf,
  IconRain,
  IconSound,
  IconSplit,
} from "./v7/LineIcons";

const WHISPER_PROMPTS = [
  {
    text: "30岁在大厂天天熬夜，要不要裸辞去读博？",
    topicId: "bigtech-to-phd",
    tag: "大厂 vs 读博",
  },
  {
    text: "在深圳攒不下首付，该不该回省会老家？",
    topicId: "tier1-vs-hometown",
    tag: "一线 vs 老家",
  },
  {
    text: "应届生手握大厂offer和老家选调，怎么选？",
    topicId: "civil-service-vs-private",
    tag: "考公 vs 私企",
  },
];

interface OpeningSpreadProps {
  topics: TopicSummary[];
  selectedTopicId: string;
  gender: ProtagonistGender;
  codexCount: number;
  onSelectGender: (gender: ProtagonistGender) => void;
  onSelectTopic: (topicId: string) => void;
  onStartQuiz: () => void;
  onOpenCodex: () => void;
  onOpenLedger: () => void;
  onStartJourney: (dilemmaText: string, preferredTopicId?: string) => void;
  isStarting: boolean;
  character: CompanionCharacterConfig;
  onToggleCharacter: () => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  auth: AuthMeResponse;
}

export const OpeningSpread: React.FC<OpeningSpreadProps> = ({
  topics,
  selectedTopicId,
  gender,
  codexCount,
  onSelectGender,
  onSelectTopic,
  onStartQuiz,
  onOpenCodex,
  onOpenLedger,
  onStartJourney,
  isStarting,
  character,
  onToggleCharacter,
  soundMuted,
  onToggleSound,
  auth,
}) => {
  const [lineInput, setLineInput] = useState("");
  const [directInputOpen, setDirectInputOpen] = useState(false);
  const [colophonOpen, setColophonOpen] = useState(false);
  const [splitPct, setSplitPct] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const stageRef = useRef<HTMLDivElement | null>(null);

  const playableTopics = topics.filter((t) => t.playable !== false && t.tier !== "showcase");
  const activeTopic =
    playableTopics.find((t) => t.id === selectedTopicId) ?? playableTopics[0];

  const updateSplitFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(14, Math.min(86, raw)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lineInput.trim();
    const effective =
      trimmed ||
      activeTopic?.sampleDilemmas?.[0] ||
      WHISPER_PROMPTS[0].text;
    onStartJourney(effective, trimmed ? undefined : activeTopic?.id);
  };

  const heroSrc = `./${resolveHeroSplitImage(gender)}`;
  const stayPreviewSrc = `./${resolveV6SceneImage("night-desk", gender)}`;
  const goPreviewSrc = `./${resolveV6SceneImage("lab-lamp", gender)}`;
  const showInteractiveDual = Math.abs(splitPct - 50) > 4;

  const imgParallaxStyle: React.CSSProperties = {
    transform: `scale(1.06) translate3d(${(parallax.x * -10).toFixed(1)}px, ${(parallax.y * -7).toFixed(1)}px, 0)`,
    transition: dragging ? "none" : "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
  };

  return (
    <div
      ref={stageRef}
      className="cinema-stage-full ink-bloom-enter"
      data-testid="zero-chrome-cover"
      style={{ cursor: dragging ? "ew-resize" : "default" }}
      onPointerMove={(e) => {
        if (dragging) {
          updateSplitFromClientX(e.clientX);
        } else if (stageRef.current) {
          const rect = stageRef.current.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          setParallax({ x: nx, y: ny });
        }
      }}
      onPointerUp={() => setDragging(false)}
      onPointerLeave={() => {
        setDragging(false);
        setParallax({ x: 0, y: 0 });
      }}
    >
      {/* Full-Bleed Base Layer */}
      <div className="v6-split-layer" style={{ zIndex: 0 }}>
        <img
          src={showInteractiveDual ? goPreviewSrc : heroSrc}
          alt="暖金出发世界"
          className="cinema-bg-img"
          style={imgParallaxStyle}
        />
      </div>

      {/* Interactive Left Cool World revealed when dragging Fate Divider */}
      {showInteractiveDual && (
        <div
          className="v6-split-layer"
          style={{ clipPath: `inset(0 ${(100 - splitPct).toFixed(2)}% 0 0)`, zIndex: 1 }}
        >
          <img
            src={stayPreviewSrc}
            alt="冷蓝留守世界"
            className="cinema-bg-img"
            style={imgParallaxStyle}
          />
        </div>
      )}

      {/* Atmospheric Rain Streaks (Cool Left) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          clipPath: `inset(0 ${(100 - splitPct).toFixed(2)}% 0 0)`,
          pointerEvents: "none",
          zIndex: 2,
        }}
      >
        {[8, 18, 29, 39, 46].map((leftPct, i) => (
          <span
            key={leftPct}
            className="ambient-rain"
            style={{ left: `${leftPct}%`, top: `${(i * 17) % 45}%`, animationDelay: `${i * 0.42}s` }}
          />
        ))}
      </div>

      {/* Atmospheric Golden Ginkgo Petals (Warm Right) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          clipPath: `inset(0 0 0 ${splitPct.toFixed(2)}%)`,
          pointerEvents: "none",
          zIndex: 2,
        }}
      >
        {[56, 68, 79, 89].map((leftPct, i) => (
          <span
            key={leftPct}
            className="ambient-petal"
            style={{
              left: `${leftPct}%`,
              top: `${8 + i * 12}%`,
              width: 10,
              height: 8,
              background: "rgba(235, 184, 78, 0.78)",
              animationDelay: `${i * 1.25}s`,
            }}
          />
        ))}
      </div>

      {/* Cinematic Vignette */}
      <div className="cinema-scrim-bottom" />

      {/* Draggable Glowing Fate Divider */}
      <div
        className="v6-fate-divider"
        style={{ left: `${splitPct}%`, zIndex: 5 }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateSplitFromClientX(e.clientX);
        }}
      >
        <div
          className={`v6-fate-handle ${dragging ? "is-dragging" : ""}`}
          title="左右拖动命运分割线"
        >
          <IconSplit size={18} color="#2C241D" />
        </div>
      </div>

      {/* TOP MATTE-BLACK CINEMA LETTERBOX BAR */}
      <header className="cinema-letterbox-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              border: "1px solid rgba(232, 190, 104, 0.72)",
              color: "#E8BE68",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "var(--font-serif)",
              fontSize: 12,
              fontWeight: 700,
              background: "rgba(18, 17, 16, 0.5)",
            }}
          >
            初
          </span>
          <div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 15, letterSpacing: 2.2, color: "#FAF5EC" }}>
              如果当初 · 知乎平行人生
            </div>
            <div className="cinema-kicker" style={{ fontSize: 10, marginTop: 2 }}>
              966 VERIFIED ZHIHU STORIES · PERSONALITY × 5-YEAR FORECAST
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {/* Gender Toggle (他 / 她) */}
          <div
            data-testid="gender-selector"
            style={{
              display: "inline-flex",
              background: "rgba(18, 17, 16, 0.55)",
              border: "1px solid rgba(232, 190, 104, 0.3)",
              borderRadius: 999,
              padding: 3,
              backdropFilter: "blur(10px)",
            }}
          >
            <button
              type="button"
              data-testid="gender-btn-she"
              onClick={() => onSelectGender("she")}
              className={`cinema-tab-btn ${gender === "she" ? "is-active" : ""}`}
              style={{ padding: "5px 12px", fontSize: 12 }}
            >
              她 · 视角
            </button>
            <button
              type="button"
              data-testid="gender-btn-he"
              onClick={() => onSelectGender("he")}
              className={`cinema-tab-btn ${gender === "he" ? "is-active" : ""}`}
              style={{ padding: "5px 12px", fontSize: 12 }}
            >
              他 · 视角
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenLedger}
            data-testid="open-ledger-btn"
            className="cinema-ghost-link"
          >
            <span>真实人生账本馆</span>
          </button>

          <button
            type="button"
            onClick={onOpenCodex}
            data-testid="open-codex-btn"
            className="cinema-ghost-link"
          >
            <IconArchive size={14} />
            <span>命运图鉴 ({codexCount}/8)</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            data-testid="sound-mute-toggle"
            className="cinema-ghost-link"
          >
            <IconSound size={14} muted={soundMuted} />
            <span>{soundMuted ? "静音" : "声场"}</span>
          </button>

          <button
            type="button"
            onClick={() => setColophonOpen((v) => !v)}
            data-testid="scorecard-drawer-toggle"
            className="cinema-ghost-link"
          >
            手记
          </button>
        </div>
      </header>

      {/* Subtle Floating World Side Labels */}
      <div
        style={{
          position: "relative",
          zIndex: 4,
          display: "flex",
          justifyContent: "space-between",
          padding: "0 32px",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            letterSpacing: 1.4,
            color: "rgba(218, 232, 245, 0.85)",
            textShadow: "0 2px 12px rgba(0,0,0,0.6)",
          }}
        >
          <IconRain size={14} />
          <span>留守世界 · 确定性与消耗</span>
        </div>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            letterSpacing: 1.4,
            color: "rgba(252, 233, 190, 0.9)",
            textShadow: "0 2px 12px rgba(0,0,0,0.6)",
          }}
        >
          <IconLeaf size={14} />
          <span>出发世界 · 未知与跃迁</span>
        </div>
      </div>

      {/* BOTTOM CINEMA SUBTITLE DOCK — Editorial Typography Floating Directly Over the Canvas */}
      <div className="cinema-subtitle-dock">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.25fr) minmax(0, 0.75fr)",
            gap: 28,
            alignItems: "end",
          }}
        >
          <div>
            <div className="cinema-kicker" style={{ color: "#E8BE68", marginBottom: 8 }}>
              INTERACTIVE LIFE FORECAST · 拖动中线，偷看另一个平行世界
            </div>
            <h1 className="cinema-display-title" style={{ margin: "0 0 12px" }}>
              如果当初选了另一边，此刻的{gender === "he" ? "他" : "她"}过得好吗？
            </h1>
            <p className="cinema-lead-copy" style={{ margin: "0 0 22px", maxWidth: 640 }}>
              先用 5 道 3 秒直觉题测出你的「人生决策基因」，再借 966 位真实知乎亲历者的血泪与翻盘样本，
              推演你在两条平行世界里的 5 年命运轨迹。
            </p>

            {/* Primary & Secondary Cinema CTAs */}
            <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
              <button
                type="button"
                data-testid="start-personality-quiz-btn"
                onClick={onStartQuiz}
                className="cinema-gold-cta"
              >
                <IconCompass size={16} />
                <span>开始 5 题决策人格测绘 · 预测 5 年人生 →</span>
              </button>

              <button
                type="button"
                data-testid="toggle-direct-input-btn"
                onClick={() => setDirectInputOpen((v) => !v)}
                className="cinema-ghost-link"
                style={{ padding: "11px 18px", fontSize: 13.5 }}
              >
                {directInputOpen ? "收起直达输入" : "跳过测试 · 直接写下一句纠结"}
              </button>
            </div>

            {/* Expandable Minimal Hairline Input for Direct Dilemma Entry */}
            {directInputOpen && (
              <form
                onSubmit={handleSubmit}
                className="ink-bloom-enter"
                style={{
                  marginTop: 18,
                  padding: "14px 18px",
                  borderRadius: 14,
                  background: "rgba(18, 17, 16, 0.72)",
                  backdropFilter: "blur(14px)",
                  border: "1px solid rgba(232, 190, 104, 0.32)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <input
                    id="opening-line-input"
                    data-testid="dilemma-input"
                    type="text"
                    value={lineInput}
                    onChange={(e) => setLineInput(e.target.value)}
                    placeholder="写下你此刻放不下的人生岔路口…"
                    disabled={isStarting}
                    className="cinema-line-input"
                    style={{ flex: 1 }}
                  />
                  <button
                    type="submit"
                    data-testid="start-story-btn"
                    disabled={isStarting}
                    className="cinema-gold-cta"
                    style={{ padding: "9px 18px", fontSize: 13 }}
                  >
                    {isStarting ? "调档中…" : "直接推演 →"}
                  </button>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                  {WHISPER_PROMPTS.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      data-testid={`sample-chip-${idx}`}
                      disabled={isStarting}
                      onClick={() => {
                        setLineInput(item.text);
                        onSelectTopic(item.topicId);
                        onStartJourney(item.text, item.topicId);
                      }}
                      className="cinema-ghost-link"
                      style={{ fontSize: 11.5, padding: "4px 10px" }}
                    >
                      {item.tag} · {item.text.slice(0, 12)}…
                    </button>
                  ))}
                </div>
              </form>
            )}
          </div>

          {/* Right Quiet Companion Whisper */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "14px 16px",
              borderRadius: 14,
              background: "rgba(18, 17, 16, 0.62)",
              backdropFilter: "blur(14px)",
              border: "1px solid rgba(216, 179, 106, 0.24)",
            }}
          >
            <KanshanPortrait mood="sip-tea" size={52} />
            <div>
              <div style={{ fontSize: 11, letterSpacing: 1.4, color: "#E8BE68", marginBottom: 4 }}>
                {character.name} · 平行摆渡人
              </div>
              <div style={{ fontFamily: "var(--font-serif)", fontSize: 13, lineHeight: 1.6, color: "#E4D9C7" }}>
                “高赞回答都在晒翻盘，20 赞以下的沉默大多数才藏着真实账单。先测测你是哪种人，再决定推哪扇门。”
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dark Cinema Colophon Modal */}
      {colophonOpen && (
        <div
          className="studio-modal-backdrop"
          style={{ background: "rgba(10, 9, 8, 0.78)", backdropFilter: "blur(10px)" }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setColophonOpen(false);
          }}
        >
          <div
            className="ink-bloom-enter"
            data-testid="scorecard-drawer"
            style={{
              width: "100%",
              maxWidth: 680,
              background: "#161513",
              color: "#F3ECE0",
              border: "1px solid rgba(216, 179, 106, 0.35)",
              borderRadius: 16,
              padding: "24px 26px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div>
                <div className="cinema-kicker" style={{ color: "#E8BE68" }}>
                  COLOPHON · 实证语料门禁与议题目录
                </div>
                <h3 style={{ margin: "4px 0 0", fontFamily: "var(--font-serif)", fontSize: 19 }}>
                  《如果当初 · 知乎平行人生》创作手记
                </h3>
              </div>
              <button type="button" onClick={() => setColophonOpen(false)} className="cinema-ghost-link">
                合上 ✕
              </button>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
              {playableTopics.map((t) => (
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
                  className="cinema-ghost-link"
                >
                  翻阅《{t.title}》 →
                </button>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 7, marginBottom: 16 }}>
              {topics.map((tp) => {
                const scRaw = (tp.scorecard || {}) as Record<string, unknown>;
                const gatesObj = (scRaw.gates || {}) as Record<string, unknown>;
                const g0Obj = (gatesObj.G0 || {}) as Record<string, unknown>;
                const g1Obj = (gatesObj.G1 || {}) as Record<string, unknown>;
                const corpusCnt = Number(scRaw.corpusCount ?? g0Obj.corpusCount ?? 20);
                const eventCnt = Number(scRaw.eventCount ?? g1Obj.shippedEventsCount ?? tp.eventCount ?? 0);
                return (
                  <div
                    key={tp.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 12px",
                      borderRadius: 10,
                      background: "rgba(255,250,240,0.04)",
                      border: "1px solid rgba(255,248,232,0.1)",
                      fontSize: 12,
                    }}
                  >
                    <span>{tp.title}</span>
                    <span style={{ color: "#E8BE68" }}>
                      G0 {corpusCnt}篇 · {tp.playable ? `${eventCnt}条100%原话` : "G0就绪"}
                    </span>
                  </div>
                );
              })}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <button
                type="button"
                onClick={onToggleCharacter}
                data-testid="character-ip-toggle"
                className="cinema-ghost-link"
              >
                陪伴角色层：{character.name}
              </button>
              {auth.enabled &&
                (auth.authenticated && auth.user ? (
                  <span style={{ fontSize: 12, color: "#E8BE68" }}>知乎已连接 · {auth.user.fullname}</span>
                ) : (
                  <a href="./api/auth/zhihu/login" style={{ color: "#E8BE68", fontSize: 12 }}>
                    知乎账号登录 ↗
                  </a>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useState } from "react";
import {
  resolveTopicSignatureImage,
  resolveV6SceneImage,
  type ProtagonistGender,
} from "../../lib/artRegistry";
import { playKanshanPopSound, playPageFlipSound } from "../../lib/soundEngine";
import type { TopicSummary } from "../../types/domain";
import { KanshanPortrait } from "../KanshanPortrait";
import { GeneDiamondRadar } from "./CinemaCharts";
import { IconCompass, IconDownload } from "./LineIcons";
import {
  computePersonalityProfile,
  PERSONALITY_QUESTIONS,
  type PersonalityProfile,
  type QuizOption,
} from "./personalityEngine";
import { exportArchetypeCardPng } from "./posterExporter";

interface PersonalityQuizStageProps {
  topics: TopicSummary[];
  gender: ProtagonistGender;
  onSelectGender?: (next: ProtagonistGender) => void;
  isStarting: boolean;
  onCompleteAndLaunch: (
    profile: PersonalityProfile,
    dilemmaText: string,
    topicId?: string,
  ) => void;
  onBackToPrologue: () => void;
}

const CROSSROAD_CARDS = [
  {
    id: "bigtech-to-phd",
    title: "大厂裸辞读博",
    prompt: "30岁在大厂天天熬夜，要不要裸辞去读博换条赛道？",
    scene: "lab-lamp",
    meta: "知乎真实亲历账本",
  },
  {
    id: "tier1-vs-hometown",
    title: "留一线 vs 回老家",
    prompt: "在深圳攒不下首付，该不该回省会老家换松弛感？",
    scene: "train-sunset",
    meta: "知乎真实亲历账本",
  },
  {
    id: "civil-service-vs-private",
    title: "考公进体制 vs 进私企",
    prompt: "手握大厂 offer 和老家体制内编制，怎么选？",
    scene: "hometown-evening",
    meta: "知乎真实亲历账本",
  },
  {
    id: "pivot-to-ai",
    title: "传统行业转行做 AI",
    prompt: "传统行业干了四年，现在转行做大模型晚吗？",
    scene: "pack-box",
    meta: "知乎真实亲历账本",
  },
  {
    id: "study-abroad-vs-domestic",
    title: "花50万留学 vs 国内",
    prompt: "拿出五十万积蓄出国读硕，回国真的值吗？",
    scene: "train-sunset",
    meta: "知乎真实亲历账本",
  },
  {
    id: "love-vs-career",
    title: "为爱奔赴异地 vs 事业",
    prompt: "为爱辞职奔赴伴侣的城市，还是守住自己的事业？",
    scene: "rain-convenience",
    meta: "知乎真实亲历账本",
  },
  {
    id: "startup-vs-stable",
    title: "裸辞自由职业 vs 打工",
    prompt: "厌倦了大公司螺丝钉，裸辞创业或自由职业能活吗？",
    scene: "morning-window",
    meta: "知乎真实亲历账本",
  },
  {
    id: "marriage-vs-single",
    title: "30岁步入婚姻 vs 独身",
    prompt: "30岁面对催婚，该步入婚姻还是享受高质量独身？",
    scene: "night-desk",
    meta: "知乎真实亲历账本",
  },
];

export const PersonalityQuizStage: React.FC<PersonalityQuizStageProps> = ({
  topics,
  gender,
  onSelectGender,
  isStarting,
  onCompleteAndLaunch,
  onBackToPrologue,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [selections, setSelections] = useState<Record<string, QuizOption>>({});
  const [sliderValues, setSliderValues] = useState<Record<string, number>>({
    "q2-salary-slider": 20,
    "q5-city-slider": 50,
  });
  const [microNote, setMicroNote] = useState<string | null>(null);
  const [isDeveloping, setIsDeveloping] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [customDilemma, setCustomDilemma] = useState("");
  const [chosenTopicId, setChosenTopicId] = useState<string>("bigtech-to-phd");
  const [ideaCopied, setIdeaCopied] = useState(false);

  const isRevealStep = stepIdx >= PERSONALITY_QUESTIONS.length && !isDeveloping;
  const currentQ = PERSONALITY_QUESTIONS[Math.min(stepIdx, PERSONALITY_QUESTIONS.length - 1)];

  const profile = useMemo(
    () => computePersonalityProfile(selections),
    [selections],
  );

  const archetypePortraitSrc = `./art/v7/archetypes/${profile.archetype.id}.jpg`;

  useEffect(() => {
    setPortraitFailed(false);
  }, [profile.archetype.id]);

  const bgSrc = `./${resolveV6SceneImage(
    isRevealStep ? "morning-window" : currentQ.sceneTag,
    gender,
  )}`;

  const advanceWithOption = (opt: QuizOption) => {
    playKanshanPopSound();
    const nextSel = { ...selections, [currentQ.id]: opt };
    setSelections(nextSel);
    setMicroNote(opt.kanshanMicroNote || null);

    const isLast = stepIdx + 1 >= PERSONALITY_QUESTIONS.length;
    if (isLast) {
      const computed = computePersonalityProfile(nextSel);
      setChosenTopicId(computed.archetype.recommendedTopicId);
      setIsDeveloping(true);
      setStepIdx(PERSONALITY_QUESTIONS.length);
      window.setTimeout(() => {
        playPageFlipSound();
        setIsDeveloping(false);
        setMicroNote(null);
      }, 1150);
    } else {
      window.setTimeout(() => {
        setStepIdx((i) => i + 1);
      }, 520);
    }
  };

  const currentSliderVal =
    currentQ.sliderConfig
      ? (sliderValues[currentQ.id] ?? currentQ.sliderConfig.defaultValue)
      : 0;

  const currentSliderBand = useMemo(() => {
    if (!currentQ.sliderConfig) return null;
    return (
      currentQ.sliderConfig.bands.find(
        (b) => currentSliderVal >= b.min && currentSliderVal <= b.max,
      ) || currentQ.sliderConfig.bands[0]
    );
  }, [currentQ.sliderConfig, currentSliderVal]);

  const handleConfirmSlider = () => {
    if (!currentQ.sliderConfig || !currentSliderBand) return;
    advanceWithOption({
      id: `${currentQ.id}-val-${currentSliderVal}`,
      label: `${currentSliderVal}${currentQ.sliderConfig.unitSuffix} · ${currentSliderBand.label}`,
      subtext: currentSliderBand.subtext,
      delta: currentSliderBand.delta,
      kanshanMicroNote: currentSliderBand.kanshanMicroNote,
    });
  };

  const handleLaunchFromReveal = (topicId?: string, textOverride?: string) => {
    playPageFlipSound();
    const trimmed = (textOverride ?? customDilemma).trim();
    const fallbackCard =
      CROSSROAD_CARDS.find((c) => c.id === (topicId || chosenTopicId)) ||
      CROSSROAD_CARDS[0];
    const effectiveTopic = topics.find((t) => t.id === (topicId || chosenTopicId));
    const effectiveText =
      trimmed || effectiveTopic?.sampleDilemmas?.[0] || fallbackCard.prompt;
    onCompleteAndLaunch(
      profile,
      effectiveText,
      trimmed ? undefined : topicId || chosenTopicId,
    );
  };

  const handleDownloadArchetypeCard = () => {
    void exportArchetypeCardPng(
      profile,
      portraitFailed ? `./${resolveV6SceneImage("hero-split", gender)}` : archetypePortraitSrc,
    );
  };

  const handleCopyZhihuIdea = async () => {
    const expUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${window.location.pathname}`
        : "";
    const { archetype } = profile;
    const text = [
      `在《如果当初 · 知乎平行人生》测出了我的决策人格：【${archetype.name}】（${archetype.code} · 全网稀有度 ${archetype.rarityPct}%）`,
      `互补狐「${archetype.complementName}」｜镜像狐「${archetype.mirrorName}」——测测你是哪一只？`,
      `刘看山戳心原话：“${archetype.kanshanWhisper}”`,
      "#知乎黑客松 #如果当初平行人生",
      expUrl,
    ]
      .filter(Boolean)
      .join("\n");

    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setIdeaCopied(true);
      window.setTimeout(() => setIdeaCopied(false), 2400);
    } else {
      window.prompt("复制以下知乎想法文案：", text);
    }
  };

  return (
    <div className="cinema-stage-full ink-bloom-enter" data-testid="personality-quiz-stage">
      {/* Full-Bleed Atmospheric Watercolor Backdrop */}
      <img
        key={bgSrc}
        src={bgSrc}
        alt="情景画卷"
        className="cinema-bg-img flow-media-kenburns"
      />
      <div className="cinema-scrim-deep" />

      {/* Top Minimal Hairline Progress Bar */}
      <div className="cinema-overlay-top">
        <button
          type="button"
          onClick={
            stepIdx > 0 && !isRevealStep && !isDeveloping
              ? () => {
                  setMicroNote(null);
                  setStepIdx((i) => i - 1);
                }
              : onBackToPrologue
          }
          className="cinema-ghost-link"
        >
          {stepIdx > 0 && !isRevealStep && !isDeveloping ? "← 上一题" : "← 返回扉页"}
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

          <div style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            {PERSONALITY_QUESTIONS.map((q, idx) => (
              <span
                key={q.id}
                style={{
                  width: idx === stepIdx ? 18 : 8,
                  height: 2,
                  background:
                    idx < stepIdx
                      ? "#E8BE68"
                      : idx === stepIdx
                        ? "#FAF5EC"
                        : "rgba(255, 248, 232, 0.24)",
                  transition: "all 0.3s ease",
                }}
              />
            ))}
            <span className="cinema-kicker" style={{ marginLeft: 4 }}>
              {isDeveloping
                ? "DEVELOPING"
                : isRevealStep
                  ? "REVEALED"
                  : `0${stepIdx + 1} / 0${PERSONALITY_QUESTIONS.length}`}
            </span>
          </div>
        </div>
      </div>

      {/* Phase A: 1.15s Developing Ritual */}
      {isDeveloping ? (
        <div
          className="cinema-quiz-center ink-bloom-enter"
          style={{ textAlign: "center", alignItems: "center" }}
        >
          <KanshanPortrait mood="sip-tea" size={76} />
          <div className="cinema-kicker" style={{ color: "#E8BE68", marginTop: 18 }}>
            SCANNING 2,372 REAL ZHIHU TRAJECTORIES…
          </div>
          <h2
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: 26,
              color: "#FAF5EC",
              margin: "10px 0 8px",
              fontWeight: 600,
            }}
          >
            正在为你显影决策人格侧画像…
          </h2>
          <p style={{ fontSize: 13.5, color: "#CFC2B0", maxWidth: 460, lineHeight: 1.7 }}>
            结合你的 8 项直觉称重与知乎 560 条逐字亲历真迹，定位最像你的平行人格原型
          </p>
        </div>
      ) : !isRevealStep ? (
        /* Phase B: Hybrid 8-Question Quiz (Choice Cards + Tactile Reality Sliders) */
        <div className="cinema-quiz-center" key={currentQ.id}>
          <div className="cinema-kicker">{currentQ.kicker}</div>
          <h1 className="cinema-quiz-prompt">{currentQ.prompt}</h1>

          {currentQ.kind === "slider" && currentQ.sliderConfig && currentSliderBand ? (
            <div
              className="cinema-dark-panel"
              style={{
                width: "100%",
                padding: "24px 26px",
                borderRadius: 16,
                border: "1px solid rgba(232, 190, 104, 0.34)",
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <span style={{ fontSize: 12.5, color: "#B8AA96" }}>
                  拖动天平称量你心里的真实底线
                </span>
                <span
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: "clamp(24px, 6.2vw, 32px)",
                    fontWeight: 700,
                    color: "#E8BE68",
                  }}
                >
                  {currentSliderVal}
                  {currentQ.sliderConfig.unitSuffix}
                </span>
              </div>

              <input
                type="range"
                data-testid={`quiz-slider-${currentQ.id}`}
                min={currentQ.sliderConfig.min}
                max={currentQ.sliderConfig.max}
                step={currentQ.sliderConfig.step}
                value={currentSliderVal}
                onChange={(e) =>
                  setSliderValues((prev) => ({
                    ...prev,
                    [currentQ.id]: Number(e.target.value),
                  }))
                }
                style={{
                  width: "100%",
                  accentColor: "#E8BE68",
                  cursor: "pointer",
                  minHeight: 32,
                }}
              />

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                  color: "#A89B89",
                }}
              >
                <span>{currentQ.sliderConfig.leftLabel}</span>
                <span>{currentQ.sliderConfig.rightLabel}</span>
              </div>

              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: 10,
                  background: "rgba(232, 190, 104, 0.08)",
                  borderLeft: "3px solid #E8BE68",
                }}
              >
                <div
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: 15,
                    fontWeight: 700,
                    color: "#FAF5EC",
                  }}
                >
                  {currentSliderBand.label}
                </div>
                <div style={{ fontSize: 12.5, color: "#C9BCA9", marginTop: 4, lineHeight: 1.55 }}>
                  {currentSliderBand.subtext}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  data-testid="quiz-slider-confirm-btn"
                  onClick={handleConfirmSlider}
                  className="cinema-gold-cta"
                >
                  锁定这个刻度 · 下一题 →
                </button>
              </div>
            </div>
          ) : (
            <div className="cinema-choice-stack">
              {currentQ.options.map((opt, idx) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`quiz-opt-${idx}`}
                  onClick={() => advanceWithOption(opt)}
                  className="cinema-hairline-choice"
                >
                  <span className="cinema-choice-index">0{idx + 1}</span>
                  <div style={{ textAlign: "left", flex: 1 }}>
                    <div className="cinema-choice-title">{opt.label}</div>
                    <div className="cinema-choice-sub">{opt.subtext}</div>
                  </div>
                  <span className="cinema-choice-arrow">→</span>
                </button>
              ))}
            </div>
          )}

          {/* Live Liu Kanshan Micro-Reaction Strip */}
          {microNote && (
            <div
              className="ink-bloom-enter"
              style={{
                marginTop: 18,
                padding: "10px 14px",
                borderRadius: 12,
                background: "rgba(20, 22, 30, 0.84)",
                border: "1px solid rgba(232, 190, 104, 0.34)",
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
              }}
            >
              <KanshanPortrait mood="soften" size={34} />
              <span
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: 13,
                  color: "#EAE0D0",
                  lineHeight: 1.5,
                }}
              >
                看山记了一笔：“{microNote}”
              </span>
            </div>
          )}
        </div>
      ) : (
        /* Phase C: Collectible Archetype Portrait Reveal + Crossroad Launch */
        <div className="cinema-reveal-grid ink-bloom-enter" data-testid="archetype-reveal-panel">
          {/* Left: Collectible Archetype Portrait Card + 4-Gene Radar + Trait Tags */}
          <div className="cinema-reveal-left">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
              <div>
                <div className="cinema-kicker" style={{ color: "#E8BE68" }}>
                  {profile.archetype.code} · {profile.archetype.enTitle} · 全网稀有度 {profile.archetype.rarityPct}%
                </div>
                <h1 className="cinema-display-title" style={{ margin: "8px 0 6px" }}>
                  {profile.archetype.name}
                </h1>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <button
                  type="button"
                  data-testid="export-archetype-card-btn"
                  onClick={handleDownloadArchetypeCard}
                  className="cinema-ghost-link"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    borderColor: "rgba(232, 190, 104, 0.55)",
                    color: "#E8BE68",
                    fontSize: 12,
                  }}
                >
                  <IconDownload size={13} />
                  <span>保存 3:4 专属人格卡</span>
                </button>

                <button
                  type="button"
                  data-testid="copy-quiz-idea-btn"
                  onClick={() => void handleCopyZhihuIdea()}
                  className="cinema-ghost-link"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    borderColor: ideaCopied
                      ? "rgba(143, 227, 168, 0.78)"
                      : "rgba(232, 190, 104, 0.38)",
                    background: ideaCopied ? "rgba(75, 122, 84, 0.25)" : undefined,
                    color: ideaCopied ? "#A8F0BE" : "#EADBC2",
                    fontSize: 12,
                  }}
                >
                  <span>{ideaCopied ? "✓ 已复制想法文案" : "复制知乎想法文案"}</span>
                </button>
              </div>
            </div>

            <p className="cinema-lead-copy" style={{ margin: "0 0 12px" }}>
              {profile.archetype.tagline}
            </p>

            {/* 3 MBTI-Style Trait Pills */}
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 14 }}>
              {profile.archetype.traitTags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    fontSize: 11.5,
                    padding: "3px 10px",
                    borderRadius: 999,
                    background: "rgba(232, 190, 104, 0.13)",
                    border: "1px solid rgba(232, 190, 104, 0.36)",
                    color: "#E8BE68",
                    fontFamily: "var(--font-serif)",
                  }}
                >
                  # {tag}
                </span>
              ))}
            </div>

            {/* Portrait + Radar + Diagnosis Showcase */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 16,
                flexWrap: "wrap",
                padding: "16px 0",
                borderTop: "1px solid rgba(216, 179, 106, 0.24)",
                borderBottom: "1px solid rgba(216, 179, 106, 0.24)",
              }}
            >
              {!portraitFailed && (
                <div
                  style={{
                    width: 144,
                    height: 192,
                    borderRadius: 14,
                    overflow: "hidden",
                    border: "1.5px solid rgba(232, 190, 104, 0.52)",
                    boxShadow: "0 12px 32px rgba(0, 0, 0, 0.45)",
                    flexShrink: 0,
                    background: "#161820",
                  }}
                >
                  <img
                    src={archetypePortraitSrc}
                    alt={profile.archetype.name}
                    onError={() => setPortraitFailed(true)}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      display: "block",
                    }}
                  />
                </div>
              )}

              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", maxWidth: "100%" }}>
                <GeneDiamondRadar genes={profile.genes} size={166} />
              </div>

              <div style={{ flex: "1 1 220px", minWidth: 0, display: "flex", flexDirection: "column", gap: 9 }}>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.7, color: "#DCD0BE", fontFamily: "var(--font-serif)" }}>
                  {profile.archetype.diagnosis}
                </p>
                <div style={{ fontSize: 12.5, color: "#E8BE68" }}>
                  天赋优势 · <span style={{ color: "#EAE0D0" }}>{profile.archetype.strength}</span>
                </div>
                <div style={{ fontSize: 12.5, color: "#C98D76" }}>
                  潜在盲区 · <span style={{ color: "#D3C6B4" }}>{profile.archetype.blindspot}</span>
                </div>
                <div style={{ fontSize: 12, color: "#A99B87", paddingTop: 2 }}>
                  互补拍档：<strong style={{ color: "#E5D9C7" }}>{profile.archetype.complementName}</strong>
                  <span style={{ margin: "0 6px", opacity: 0.45 }}>｜</span>
                  镜像对照：<strong style={{ color: "#E5D9C7" }}>{profile.archetype.mirrorName}</strong>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 14 }}>
              <KanshanPortrait mood="sip-tea" size={46} />
              <div style={{ fontFamily: "var(--font-serif)", fontSize: 13.5, lineHeight: 1.6, color: "#E5D9C7" }}>
                “{profile.archetype.kanshanWhisper}”
              </div>
            </div>
          </div>

          {/* Right: Choose Which Real Zhihu Life Crossroad to Forecast */}
          <div className="cinema-reveal-right">
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#E8BE68", fontSize: 12, letterSpacing: 1.6 }}>
              <IconCompass size={15} />
              <span>NEXT · 带着你的决策基因进入真实知乎 5 年推演</span>
            </div>

            <h2
              style={{
                margin: "8px 0 14px",
                fontFamily: "var(--font-serif)",
                fontSize: 20,
                fontWeight: 600,
                color: "#FAF5EC",
              }}
            >
              选择一座你想预演的人生岔路口
            </h2>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 9,
                maxHeight: 276,
                overflowY: "auto",
                paddingRight: 4,
              }}
            >
              {CROSSROAD_CARDS.map((card) => {
                const isRec = card.id === profile.archetype.recommendedTopicId;
                const active = card.id === chosenTopicId;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setChosenTopicId(card.id)}
                    className={`cinema-topic-row ${active ? "is-selected" : ""}`}
                  >
                    <img
                      src={`./${resolveTopicSignatureImage(card.id, gender)}`}
                      alt={card.title}
                      style={{
                        width: 72,
                        height: 48,
                        borderRadius: 8,
                        objectFit: "cover",
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <span style={{ fontFamily: "var(--font-serif)", fontSize: 14.5, fontWeight: 700, color: "#FAF5EC" }}>
                          {card.title}
                        </span>
                        {isRec && (
                          <span style={{ fontSize: 10.5, padding: "1px 7px", border: "1px solid #E8BE68", color: "#E8BE68", borderRadius: 999, whiteSpace: "nowrap" }}>
                            与你性格最契合
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: "#B8AB99", marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {card.meta} · {card.prompt}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div style={{ marginTop: 14 }}>
              <input
                type="text"
                value={customDilemma}
                onChange={(e) => setCustomDilemma(e.target.value)}
                placeholder="或者，直接写下一句你此刻真实的纠结…"
                className="cinema-line-input"
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
              <button
                type="button"
                data-testid="launch-forecast-btn"
                disabled={isStarting}
                onClick={() => handleLaunchFromReveal(chosenTopicId)}
                className="cinema-gold-cta"
              >
                {isStarting ? "正在调取知乎真实亲历档案…" : "开启 5 年平行人生推演 →"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

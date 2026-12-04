import React, { useMemo, useState } from "react";
import { resolveV6SceneImage, type ProtagonistGender } from "../../lib/artRegistry";
import { playKanshanPopSound, playPageFlipSound } from "../../lib/soundEngine";
import type { TopicSummary } from "../../types/domain";
import { KanshanPortrait } from "../KanshanPortrait";
import { GeneDiamondRadar } from "./CinemaCharts";
import { IconCompass } from "./LineIcons";
import {
  computePersonalityProfile,
  PERSONALITY_QUESTIONS,
  type PersonalityProfile,
  type QuizOption,
} from "./personalityEngine";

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
  const [customDilemma, setCustomDilemma] = useState("");
  const [chosenTopicId, setChosenTopicId] = useState<string>("bigtech-to-phd");

  const isRevealStep = stepIdx >= PERSONALITY_QUESTIONS.length;
  const currentQ = PERSONALITY_QUESTIONS[Math.min(stepIdx, PERSONALITY_QUESTIONS.length - 1)];

  const profile = useMemo(
    () => computePersonalityProfile(selections),
    [selections],
  );

  const bgSrc = `./${resolveV6SceneImage(
    isRevealStep ? "morning-window" : currentQ.sceneTag,
    gender,
  )}`;

  const handleSelectOption = (opt: QuizOption) => {
    playKanshanPopSound();
    const nextSel = { ...selections, [currentQ.id]: opt };
    setSelections(nextSel);
    if (stepIdx + 1 >= PERSONALITY_QUESTIONS.length) {
      const computed = computePersonalityProfile(nextSel);
      setChosenTopicId(computed.archetype.recommendedTopicId);
    }
    setStepIdx((i) => i + 1);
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
          onClick={stepIdx > 0 && !isRevealStep ? () => setStepIdx((i) => i - 1) : onBackToPrologue}
          className="cinema-ghost-link"
        >
          {stepIdx > 0 && !isRevealStep ? "← 上一题" : "← 返回扉页"}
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
          {PERSONALITY_QUESTIONS.map((q, idx) => (
            <span
              key={q.id}
              style={{
                width: idx === stepIdx ? 28 : 14,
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
          <span className="cinema-kicker" style={{ marginLeft: 6 }}>
            {isRevealStep ? "ARCHETYPE REVEALED" : `0${stepIdx + 1} / 0${PERSONALITY_QUESTIONS.length}`}
          </span>
        </div>
      </div>

      {/* Main Content Floating Directly Over the Cinema Canvas */}
      {!isRevealStep ? (
        <div className="cinema-quiz-center" key={currentQ.id}>
          <div className="cinema-kicker">{currentQ.kicker}</div>
          <h1 className="cinema-quiz-prompt">{currentQ.prompt}</h1>

          <div className="cinema-choice-stack">
            {currentQ.options.map((opt, idx) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`quiz-opt-${idx}`}
                onClick={() => handleSelectOption(opt)}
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
        </div>
      ) : (
        <div className="cinema-reveal-grid ink-bloom-enter" data-testid="archetype-reveal-panel">
          {/* Left: Poetic Archetype Diagnosis + 4-Gene Radar */}
          <div className="cinema-reveal-left">
            <div className="cinema-kicker" style={{ color: "#E8BE68" }}>
              {profile.archetype.code} · {profile.archetype.enTitle} · 全网稀有度 {profile.archetype.rarityPct}%
            </div>
            <h1 className="cinema-display-title" style={{ margin: "10px 0 8px" }}>
              {profile.archetype.name}
            </h1>
            <p className="cinema-lead-copy" style={{ margin: "0 0 18px" }}>
              {profile.archetype.tagline}
            </p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                flexWrap: "wrap",
                padding: "16px 0",
                borderTop: "1px solid rgba(216, 179, 106, 0.24)",
                borderBottom: "1px solid rgba(216, 179, 106, 0.24)",
              }}
            >
              <GeneDiamondRadar genes={profile.genes} size={186} />
              <div style={{ flex: 1, minWidth: 210, display: "flex", flexDirection: "column", gap: 10 }}>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.72, color: "#DCD0BE", fontFamily: "var(--font-serif)" }}>
                  {profile.archetype.diagnosis}
                </p>
                <div style={{ fontSize: 12.5, color: "#E8BE68" }}>
                  天赋优势 · <span style={{ color: "#EAE0D0" }}>{profile.archetype.strength}</span>
                </div>
                <div style={{ fontSize: 12.5, color: "#C98D76" }}>
                  潜在盲区 · <span style={{ color: "#D3C6B4" }}>{profile.archetype.blindspot}</span>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 16 }}>
              <KanshanPortrait mood="sip-tea" size={48} />
              <div style={{ fontFamily: "var(--font-serif)", fontSize: 13.5, lineHeight: 1.6, color: "#E5D9C7" }}>
                “{profile.archetype.kanshanWhisper}”
              </div>
            </div>
          </div>

          {/* Right: Choose Which Real Zhihu Life Crossroad to Forecast */}
          <div className="cinema-reveal-right">
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#E8BE68", fontSize: 12, letterSpacing: 1.6 }}>
              <IconCompass size={15} />
              <span>STEP 06 · 带着你的决策基因进入真实知乎 5 年推演</span>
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
                      src={`./${resolveV6SceneImage(card.scene, gender)}`}
                      alt={card.title}
                      style={{
                        width: 72,
                        height: 48,
                        borderRadius: 8,
                        objectFit: "cover",
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, textAlign: "left" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontFamily: "var(--font-serif)", fontSize: 15, fontWeight: 700, color: "#FAF5EC" }}>
                          {card.title}
                        </span>
                        {isRec && (
                          <span style={{ fontSize: 10.5, padding: "1px 7px", border: "1px solid #E8BE68", color: "#E8BE68", borderRadius: 999 }}>
                            与你性格最契合
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: "#B8AB99", marginTop: 3 }}>
                        {card.meta} · {card.prompt.slice(0, 18)}…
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

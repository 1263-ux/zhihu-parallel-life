import React, { useEffect, useMemo, useState } from "react";
import type { CompanionCharacterConfig } from "../config/character";
import { askMentorVoices } from "../lib/api";
import {
  type ProtagonistGender,
  resolveKanshanMoodSticker,
  resolveTopicActImage,
} from "../lib/artRegistry";
import { playPageFlipSound } from "../lib/soundEngine";
import {
  SIX_CODEX_ENDINGS,
  getDualWorldEndingSummary,
  getParallelActBundle,
} from "../lib/parallelWorlds";
import {
  ENDING_MOOD_OPTIONS,
  type EndingMoodOption,
  formatRealityActionForClipboard,
  getRealityAction,
} from "../lib/realityActions";
import { ensureEventAuthorDisplay } from "../lib/v5Enricher";
import { useIsMobile } from "../lib/useIsMobile";
import type {
  ChoiceRecord,
  MentorResponse,
  ParallelEcho,
  ReplayPayload,
  StampValues,
  Stance,
  StoryEnding,
  StoryGraph,
  TopicPack,
} from "../types/domain";
import { buildReplayShareUrl } from "../video/shareCodec";
import { AliveSketchRenderer } from "./AliveSketchScene";
import { StampHeader } from "./StampHeader";
import { TimelineTreeBar } from "./TimelineTreeBar";
import {
  IconArchive,
  IconCompass,
  IconDownload,
  IconFilm,
  IconLeaf,
  IconRain,
  IconRewind,
  IconSliceKind,
} from "./v7/LineIcons";
import type { PersonalityProfile } from "./v7/personalityEngine";

const WASHI_COLORS = [
  "rgba(226, 184, 102, 0.62)",
  "rgba(148, 178, 198, 0.62)",
  "rgba(216, 152, 132, 0.58)",
  "rgba(154, 180, 156, 0.62)",
];

const MORNING_CHECKLIST_STORAGE_KEY = "zhpl_morning_checklist_v1";
const ENDING_MOOD_STORAGE_KEY = "zhpl_ending_mood_v1";

function loadMorningChecklistIds(): string[] {
  try {
    const raw = window.localStorage.getItem(MORNING_CHECKLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function saveMorningChecklistIds(ids: string[]): void {
  try {
    window.localStorage.setItem(MORNING_CHECKLIST_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

function loadEndingMoodMap(): Record<string, EndingMoodOption> {
  try {
    const raw = window.localStorage.getItem(ENDING_MOOD_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, EndingMoodOption>) : {};
  } catch {
    return {};
  }
}

function saveEndingMoodForTopic(topicId: string, mood: EndingMoodOption): void {
  try {
    const prev = loadEndingMoodMap();
    prev[topicId] = mood;
    window.localStorage.setItem(ENDING_MOOD_STORAGE_KEY, JSON.stringify(prev));
  } catch {
    // ignore storage errors
  }
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

interface ScrapbookEndingProps {
  pack: TopicPack;
  storyGraph: StoryGraph;
  userOpeningLine: string;
  ending: StoryEnding;
  parallelEcho?: ParallelEcho;
  stamps: StampValues;
  history: ChoiceRecord[];
  unlockedCodexIds: string[];
  gender?: ProtagonistGender;
  profile?: PersonalityProfile;
  replayPayload?: ReplayPayload;
  onRewindToAct: (targetActIndex: number) => void;
  closingReflection: string;
  character: CompanionCharacterConfig;
  useAltCharacter: boolean;
  onOpenVideoStudio: () => void;
  onOpenParallelChat?: () => void;
  onOpenLedger?: () => void;
  onExportV7Poster?: () => Promise<void> | void;
  onRestart: () => void;
}

export const ScrapbookEnding: React.FC<ScrapbookEndingProps> = ({
  pack,
  storyGraph,
  userOpeningLine,
  ending,
  parallelEcho,
  stamps,
  history,
  unlockedCodexIds,
  gender = "she",
  profile,
  replayPayload,
  onRewindToAct,
  closingReflection,
  character,
  useAltCharacter,
  onOpenVideoStudio,
  onOpenParallelChat,
  onOpenLedger,
  onExportV7Poster,
  onRestart,
}) => {
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});
  const [echoUnfolded, setEchoUnfolded] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [spectrumOpen, setSpectrumOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [ideaCopied, setIdeaCopied] = useState(false);
  const [actionCopied, setActionCopied] = useState(false);
  const [savedChecklistIds, setSavedChecklistIds] = useState<string[]>(() =>
    loadMorningChecklistIds(),
  );
  const [selectedMood, setSelectedMood] = useState<EndingMoodOption | null>(
    () => loadEndingMoodMap()[pack.topic.id] ?? null,
  );
  const [selectedSpectrumEventId, setSelectedSpectrumEventId] = useState<string | null>(null);
  const [posterState, setPosterState] = useState<"idle" | "saving" | "saved">("idle");
  const isMobile = useIsMobile(640);

  useEffect(() => {
    if (typeof window !== "undefined" && window.scrollY > 120) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  useEffect(() => {
    setSelectedSpectrumEventId(null);
    setSelectedMood(loadEndingMoodMap()[pack.topic.id] ?? null);
  }, [pack.topic.id]);

  const handleCopyReplayLink = async () => {
    if (!replayPayload) return;
    const shareUrl = buildReplayShareUrl(replayPayload);
    const ok = await copyTextSafe(shareUrl);
    if (ok) {
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2400);
    } else {
      window.prompt("复制以下平行时空回放链接分享给好友：", shareUrl);
    }
  };

  const handleCopyZhihuIdea = async () => {
    const expUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${window.location.pathname}`
        : "";
    const featuredEv =
      ending.citedEvents[0] ||
      history[history.length - 1]?.primaryEvent ||
      pack.events[0];
    const lines: string[] = [];
    if (profile) {
      const { archetype } = profile;
      lines.push(
        `在《如果当初 · 知乎平行人生》走完了「${pack.topic.title}」的 5 年推演，我的决策人格是【${archetype.name}】（${archetype.code} · 全网稀有度 ${archetype.rarityPct}%）`,
      );
      lines.push(
        `互补狐「${archetype.complementName}」｜镜像狐「${archetype.mirrorName}」——你在哪一侧？`,
      );
    } else {
      lines.push(
        `在《如果当初 · 知乎平行人生》走完了「${pack.topic.title}」的 5 年推演 · ${ending.title}`,
      );
    }
    if (featuredEv) {
      lines.push(
        `最戳心的一句知乎真话：“${featuredEv.quote}”（${ensureEventAuthorDisplay(featuredEv)} · ${featuredEv.votes}赞）`,
      );
    }
    lines.push("#知乎黑客松 #如果当初平行人生");
    if (expUrl) lines.push(expUrl);

    const text = lines.join("\n");
    const ok = await copyTextSafe(text);
    if (ok) {
      setIdeaCopied(true);
      window.setTimeout(() => setIdeaCopied(false), 2400);
    } else {
      window.prompt("复制以下知乎想法文案：", text);
    }
  };

  const handleSavePosterClick = async () => {
    if (!onExportV7Poster || posterState === "saving") return;
    setPosterState("saving");
    try {
      await onExportV7Poster();
      setPosterState("saved");
      window.setTimeout(() => setPosterState("idle"), 2600);
    } catch {
      setPosterState("idle");
    }
  };

  // Mentor Q&A inside collapsible drawer
  const [stanceFilter, setStanceFilter] = useState<Stance | "all">("all");
  const [mentorQuestion, setMentorQuestion] = useState("");
  const [mentorLoading, setMentorLoading] = useState(false);
  const [mentorReply, setMentorReply] = useState<MentorResponse | null>(null);

  const toggleCardFlip = (idx: number) => {
    playPageFlipSound();
    setFlippedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const pronoun = gender === "he" ? "他" : "她";
  const stayEndingArt = `./${resolveTopicActImage(pack.topic.id, "stay", 3, gender)}`;
  const goEndingArt = `./${resolveTopicActImage(pack.topic.id, "go", 3, gender)}`;
  const softenSticker = resolveKanshanMoodSticker("soften", useAltCharacter);
  const { stayEnding, goEnding } = useMemo(
    () => getDualWorldEndingSummary(pack, storyGraph),
    [pack, storyGraph],
  );
  const finalBundle = useMemo(
    () => getParallelActBundle(pack, storyGraph, 3),
    [pack, storyGraph],
  );
  const goCount = history.filter((h) => h.stance === "go").length;
  const stayCount = history.filter((h) => h.stance === "stay").length;
  const livedGoMore = goCount >= stayCount;
  const actionTendency =
    goCount > stayCount
      ? "go"
      : stayCount > goCount
        ? "stay"
        : ending.stance === "stay"
          ? "stay"
          : "go";

  const realityAction = useMemo(
    () => getRealityAction(pack.topic.id, actionTendency),
    [pack.topic.id, actionTendency],
  );
  const isRealityActionSaved = savedChecklistIds.includes(realityAction.id);

  const handleToggleSaveRealityAction = () => {
    setSavedChecklistIds((prev) => {
      const exists = prev.includes(realityAction.id);
      const next = exists
        ? prev.filter((id) => id !== realityAction.id)
        : [...prev, realityAction.id];
      saveMorningChecklistIds(next);
      return next;
    });
  };

  const handleCopyRealityAction = async () => {
    const text = formatRealityActionForClipboard(
      realityAction,
      pack.topic.title,
      character.name,
    );
    const ok = await copyTextSafe(text);
    if (ok) {
      setActionCopied(true);
      window.setTimeout(() => setActionCopied(false), 2400);
    } else {
      window.prompt("复制明早 15 分钟现实微行动：", text);
    }
  };

  const handleSelectEndingMood = (mood: EndingMoodOption) => {
    setSelectedMood(mood);
    saveEndingMoodForTopic(pack.topic.id, mood);
  };

  const sortedSpectrumPoints = useMemo(() => {
    const raw =
      pack.spectrum.points.length > 0 ? pack.spectrum.points : pack.events;
    return [...raw].sort((a, b) => b.votes - a.votes);
  }, [pack.spectrum.points, pack.events]);

  const silentMajorityStats = useMemo(() => {
    const total = Math.max(sortedSpectrumPoints.length, 1);
    const silentCount = sortedSpectrumPoints.filter((p) => p.votes <= 20).length;
    const survivorCount = sortedSpectrumPoints.filter((p) => p.votes > 20).length;
    return {
      silentCount,
      survivorCount,
      total,
      silentPct: Math.round((silentCount / total) * 100),
    };
  }, [sortedSpectrumPoints]);

  const displaySpectrumPoints = useMemo(() => {
    const pts = sortedSpectrumPoints;
    if (pts.length <= 18) return pts;
    const step = pts.length / 18;
    const sampled = Array.from(
      { length: 18 },
      (_, i) => pts[Math.min(pts.length - 1, Math.floor(i * step))],
    );
    if (sampled.every((p) => p.votes > 20)) {
      const silentAll = pts.filter((p) => p.votes <= 20);
      if (silentAll.length > 0) {
        sampled[sampled.length - 1] = silentAll[Math.floor(silentAll.length / 2)];
      }
    }
    return sampled;
  }, [sortedSpectrumPoints]);

  const firstSilentIdx = useMemo(
    () => displaySpectrumPoints.findIndex((p) => p.votes <= 20),
    [displaySpectrumPoints],
  );

  const defaultSilentPoint = useMemo(() => {
    const silentBars = displaySpectrumPoints.filter((p) => p.votes <= 20);
    if (silentBars.length > 0) {
      const substantive = silentBars.filter(
        (p) => p.votes >= 1 && p.quote.trim().length >= 16,
      );
      const pool = substantive.length > 0 ? substantive : silentBars;
      return pool[Math.floor(pool.length / 2)];
    }
    return (
      displaySpectrumPoints[displaySpectrumPoints.length - 1] ??
      sortedSpectrumPoints[0] ??
      null
    );
  }, [displaySpectrumPoints, sortedSpectrumPoints]);

  const selectedSpectrumPoint = useMemo(() => {
    if (selectedSpectrumEventId) {
      const hit = displaySpectrumPoints.find(
        (p) => p.eventId === selectedSpectrumEventId,
      );
      if (hit) return hit;
    }
    return defaultSilentPoint;
  }, [displaySpectrumPoints, selectedSpectrumEventId, defaultSilentPoint]);

  const maxLog = useMemo(() => {
    const top = Math.max(...sortedSpectrumPoints.map((p) => p.votes), 10);
    return Math.log10(top + 2);
  }, [sortedSpectrumPoints]);

  const handleAskMentor = async () => {
    const q = mentorQuestion.trim();
    if (!q) return;
    setMentorLoading(true);
    try {
      const res = await askMentorVoices({
        topicId: pack.topic.id,
        question: q,
        stance: stanceFilter,
        dilemmaText: userOpeningLine,
        pack,
      });
      setMentorReply(res);
    } finally {
      setMentorLoading(false);
    }
  };

  return (
    <div
      className="ink-bloom-enter"
      data-testid="scrapbook-ending"
      style={{ display: "flex", flexDirection: "column", gap: isMobile ? 14 : 18 }}
    >
      {/* Journal Cover Header: User's Opening Sentence + Primary Film CTA */}
      <div
        style={{
          background: "rgba(255, 253, 248, 0.94)",
          border: "1px solid var(--paper-border)",
          borderRadius: "20px 22px 19px 21px",
          padding: isMobile ? "15px 14px" : "20px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: isMobile ? 12 : 16,
          flexWrap: "wrap",
          boxShadow: "0 10px 28px rgba(59, 49, 40, 0.06)",
        }}
      >
        <div style={{ maxWidth: 640, minWidth: 0 }}>
          <div style={{ fontSize: 12, letterSpacing: isMobile ? 1.5 : 2.5, color: "#8E7E6E" }}>
            平行人生手账 · {ending.title}
          </div>
          <h1
            style={{
              margin: "6px 0 6px",
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(18px, 5vw, 23px)",
              lineHeight: 1.38,
              color: "#3B3128",
            }}
          >
            “{userOpeningLine}”
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 12, color: "#6D5E50" }}>
            {profile && (
              <span
                data-testid="ending-archetype-pill"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "2px 10px 2px 4px",
                  borderRadius: 999,
                  background: "#FDF5E4",
                  border: "1px solid #DFC58E",
                  color: "#7C4D0E",
                  fontFamily: "var(--font-serif)",
                  fontWeight: 700,
                }}
              >
                <img
                  src={`./art/v7/archetypes/${profile.archetype.id}.jpg`}
                  alt={profile.archetype.name}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    objectFit: "cover",
                    border: "1px solid #C88D32",
                  }}
                />
                <span>本局决策人格：{profile.archetype.name}</span>
              </span>
            )}
            <span>点击下方拍立得翻背，看真实走过这一步的知乎答主原话</span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            alignItems: "center",
            width: isMobile ? "100%" : undefined,
          }}
        >
          <button
            type="button"
            onClick={onOpenVideoStudio}
            className="amber-cta-btn"
            data-testid="open-video-studio-btn"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              flex: isMobile ? "1 1 100%" : undefined,
              padding: isMobile ? "10px 18px" : undefined,
            }}
          >
            <IconFilm size={14} />
            <span>放映 16 秒配乐短片</span>
          </button>

          {onOpenParallelChat && (
            <button
              type="button"
              onClick={onOpenParallelChat}
              className="ghost-pill-btn"
              data-testid="ending-parallel-chat-btn"
              style={{
                borderColor: "#6E8CA0",
                background: "#EEF4F8",
                color: "#2C485E",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                flex: isMobile ? "1 1 100%" : undefined,
                padding: isMobile ? "8px 14px" : undefined,
              }}
            >
              <IconSliceKind kind="chat" size={13} />
              <span>连线 3 年后平行自己</span>
            </button>
          )}

          {onExportV7Poster && (
            <button
              type="button"
              onClick={() => void handleSavePosterClick()}
              className="ghost-pill-btn"
              data-testid="export-v7-poster-btn"
              disabled={posterState === "saving"}
              style={{
                borderColor: posterState === "saved" ? "#4B7A54" : "#C88D32",
                background: posterState === "saved" ? "#EDF7EF" : "#FDF5E4",
                color: posterState === "saved" ? "#2E5936" : "#7C4D0E",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <IconDownload size={13} />
              <span>
                {posterState === "saving"
                  ? "海报绘制中…"
                  : posterState === "saved"
                    ? "✓ 9:16 海报已保存"
                    : "保存 9:16 海报"}
              </span>
            </button>
          )}

          {replayPayload && (
            <button
              type="button"
              onClick={() => void handleCopyReplayLink()}
              className="ghost-pill-btn"
              data-testid="copy-replay-link-btn"
              style={{
                borderColor: shareCopied ? "#4B7A54" : "var(--paper-border)",
                background: shareCopied ? "#EDF7EF" : "#FFFDF8",
                color: shareCopied ? "#2E5936" : "#5C4D3E",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <span>{shareCopied ? "✓ 已复制回放链接" : "复制回放链接"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleCopyZhihuIdea()}
            className="ghost-pill-btn"
            data-testid="copy-ending-idea-btn"
            style={{
              borderColor: ideaCopied ? "#4B7A54" : "#DFC58E",
              background: ideaCopied ? "#EDF7EF" : "#FFFDF8",
              color: ideaCopied ? "#2E5936" : "#7C4D0E",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <span>{ideaCopied ? "✓ 已复制想法文案" : "复制知乎想法文案"}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="ghost-pill-btn"
            data-testid="restart-book-btn"
            style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
          >
            <IconRewind size={13} />
            <span>新开一册</span>
          </button>
        </div>
      </div>

      {/* NEW HERO: Dual-World Same-Day Comparison Poster (双世界·五年后同日对照海报) */}
      <div
        data-testid="dual-world-poster"
        style={{
          borderRadius: "22px 24px 20px 22px",
          border: "1.5px solid #DFD3BC",
          overflow: "hidden",
          background: "#FFFDF8",
          boxShadow: "0 18px 46px rgba(59, 49, 40, 0.10)",
        }}
      >
        <div
          style={{
            padding: isMobile ? "11px 14px" : "12px 20px",
            borderBottom: "1px solid #EAE0CD",
            background:
              "linear-gradient(90deg, rgba(226,237,246,0.75) 0%, #FFFDF8 50%, rgba(253,243,221,0.75) 100%)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 6,
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-serif)",
              fontWeight: 700,
              fontSize: isMobile ? 14.5 : 15.5,
              color: "#3B3128",
            }}
          >
            双世界 · 五年后同日对照海报
          </span>
          <span style={{ fontSize: 11.5, color: "#6D5E50" }}>
            点击下方「时光树回溯」任意年份，即可穿越改拉向另一边
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
          }}
        >
          {/* Left: Stay Year-5 World */}
          <div
            className="dual-world-col-stay"
            style={{
              padding: isMobile ? "14px 14px" : "18px 20px",
              background: "linear-gradient(180deg, #EEF4F8 0%, #FFFDF8 100%)",
              opacity: !livedGoMore ? 1 : 0.84,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#2C485E",
                  fontFamily: "var(--font-serif)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <IconRain size={13} color="#4B6E87" />
                <span>留守的{pronoun} · 第 5 年清晨</span>
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "2px 9px",
                  borderRadius: 999,
                  background: !livedGoMore ? "#35556C" : "rgba(110,140,160,0.18)",
                  color: !livedGoMore ? "#FFFDF8" : "#48687D",
                }}
              >
                {!livedGoMore ? "你亲历的主线" : `平行线上的${pronoun}`}
              </span>
            </div>

            <div style={{ borderRadius: 14, overflow: "hidden", marginBottom: 10, height: 175 }}>
              <img
                key={stayEndingArt}
                src={stayEndingArt}
                alt={`留守的${pronoun}`}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            </div>

            <div
              style={{
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                fontSize: 16,
                color: "#263B4D",
                marginBottom: 4,
              }}
            >
              {stayEnding.title}
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.6, color: "#4A5A67" }}>
              {finalBundle.parallelTicker.stayBeat}
            </div>
          </div>

          {/* Right: Go Year-5 World */}
          <div
            style={{
              padding: isMobile ? "14px 14px" : "18px 20px",
              background: "linear-gradient(180deg, #FDF5E4 0%, #FFFDF8 100%)",
              opacity: livedGoMore ? 1 : 0.84,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#8A5612",
                  fontFamily: "var(--font-serif)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <IconLeaf size={13} color="#B8791E" />
                <span>出发的{pronoun} · 第 5 年清晨</span>
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "2px 9px",
                  borderRadius: 999,
                  background: livedGoMore ? "#B8791E" : "rgba(217,164,65,0.2)",
                  color: livedGoMore ? "#FFFDF8" : "#8A5612",
                }}
              >
                {livedGoMore ? "你亲历的主线" : `平行线上的${pronoun}`}
              </span>
            </div>

            <div style={{ borderRadius: 14, overflow: "hidden", marginBottom: 10, height: 175 }}>
              <img
                key={goEndingArt}
                src={goEndingArt}
                alt={`出发的${pronoun}`}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            </div>

            <div
              style={{
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                fontSize: 16,
                color: "#3B2B18",
                marginBottom: 4,
              }}
            >
              {goEnding.title}
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.6, color: "#5C4B37" }}>
              {finalBundle.parallelTicker.goBeat}
            </div>
          </div>
        </div>
      </div>

      {/* Time-Tree Rewind Bar + 6-Ending Codex Grid */}
      <TimelineTreeBar
        currentActIndex={4}
        history={history}
        unlockedCodexIds={unlockedCodexIds}
        onRewindToAct={onRewindToAct}
      />

      <div
        data-testid="six-ending-codex"
        style={{
          background: "rgba(255, 253, 248, 0.94)",
          border: "1px solid var(--paper-border)",
          borderRadius: "18px 20px 18px 19px",
          padding: isMobile ? "11px 13px" : codexOpen ? "15px 20px" : "11px 18px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: codexOpen ? 12 : 0,
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-serif)",
              fontWeight: 700,
              fontSize: 14.5,
              color: "#3B3128",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <IconArchive size={14} color="#8B5710" />
            <span>本议题多结局图鉴（已点亮 {unlockedCodexIds.length} / 6）</span>
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {!isMobile && (
              <span style={{ fontSize: 12, color: "#8E7E6E" }}>
                点上方年份节点即可回溯改选
              </span>
            )}
            <button
              type="button"
              onClick={() => setCodexOpen((v) => !v)}
              className="ghost-pill-btn"
              style={{ padding: "3px 11px", fontSize: 12 }}
            >
              {codexOpen ? "收起 ▴" : "查看全部 ▾"}
            </button>
          </div>
        </div>

        {codexOpen && (
          <div
            className="ink-bloom-enter"
            style={{
              display: "grid",
              gridTemplateColumns: isMobile
                ? "repeat(2, minmax(0, 1fr))"
                : "repeat(auto-fit, minmax(170px, 1fr))",
              gap: isMobile ? 8 : 10,
            }}
          >
            {SIX_CODEX_ENDINGS.map((item) => {
              const isUnlocked = unlockedCodexIds.includes(item.codexId);
              return (
                <div
                  key={item.codexId}
                  data-testid={`codex-slot-${item.codexId}`}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 12,
                    border: isUnlocked ? "1.5px solid #D9A441" : "1px dashed #D8CCB8",
                    background: isUnlocked ? "#FDF7EA" : "rgba(245, 239, 226, 0.45)",
                    opacity: isUnlocked ? 1 : 0.72,
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: 11,
                    }}
                  >
                    <span style={{ fontWeight: 700, color: isUnlocked ? "#9C6514" : "#8E7E6E" }}>
                      {item.badge}
                    </span>
                    {isUnlocked && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          color: "#B8472E",
                          border: "1px solid #B8472E",
                          padding: "0 5px",
                          borderRadius: 4,
                        }}
                      >
                        已点亮
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontWeight: 700,
                      fontSize: 13.5,
                      color: "#3B3128",
                    }}
                  >
                    {isUnlocked ? item.title : "？？？ · 待解锁"}
                  </div>
                  <div style={{ fontSize: 11, color: "#7B6B5B", lineHeight: 1.4 }}>
                    {item.unlockHint}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Double-Page Open Journal (`人生手账`) */}
      <div className="book-spread">
        {/* Left Journal Page: 4 Washi-Taped 3D Polaroid Cards */}
        <div className="book-left-page">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 6,
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-serif)",
                fontWeight: 700,
                fontSize: isMobile ? 15 : 16,
                color: "#3B3128",
              }}
            >
              你亲手选出的四幕人生切片
            </span>
            <span style={{ fontSize: 11.5, color: "#8E7E6E" }}>
              点按卡片 3D 翻面看真身
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 215px), 1fr))",
              gap: isMobile ? 14 : 16,
            }}
          >
            {history.map((h, idx) => {
              const flipped = Boolean(flippedMap[idx]);
              const ev = h.primaryEvent;
              const tilt = (idx % 2 === 0 ? -1.1 : 1.1) * (isMobile ? 0.35 : 1);

              return (
                <div
                  key={h.pageIndex}
                  className="flip-stage"
                  style={{ transform: `rotate(${tilt}deg)` }}
                >
                  <div className={`flip-inner ${flipped ? "is-flipped" : ""}`}>
                    {/* Polaroid Front */}
                    <div
                      className="flip-face flip-face-front"
                      data-testid={`scrapbook-card-front-${idx}`}
                      onClick={() => toggleCardFlip(idx)}
                      style={{
                        padding: "14px 12px 14px",
                        borderRadius: 14,
                        cursor: "pointer",
                        pointerEvents: flipped ? "none" : "auto",
                        zIndex: flipped ? 1 : 2,
                        background: "#FFFDF8",
                        position: "relative",
                      }}
                    >
                      {/* Washi Tape */}
                      <div
                        style={{
                          position: "absolute",
                          top: -6,
                          left: "50%",
                          transform: "translateX(-50%) rotate(-2deg)",
                          width: 68,
                          height: 16,
                          background: WASHI_COLORS[idx % WASHI_COLORS.length],
                          borderRadius: 3,
                        }}
                      />

                      <div style={{ borderRadius: 10, overflow: "hidden", marginBottom: 10 }}>
                        <AliveSketchRenderer
                          sceneTag={h.nextSceneTag || h.sceneTag}
                          timeSec={2.0}
                          washSrcOverride={`./${resolveTopicActImage(pack.topic.id, h.stance, idx, gender)}`}
                          videoSrcOverride={null}
                          height={132}
                        />
                      </div>

                      <div style={{ fontSize: 11, color: "#8E7E6E" }}>
                        第 {idx + 1} 年 · {h.stage}
                      </div>
                      <div
                        style={{
                          fontFamily: "var(--font-serif)",
                          fontWeight: 700,
                          fontSize: 13.5,
                          lineHeight: 1.45,
                          color: "#3B3128",
                          margin: "4px 0 10px",
                        }}
                      >
                        {h.label}
                      </div>

                      <button
                        type="button"
                        data-testid={`scrapbook-card-flip-${idx}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCardFlip(idx);
                        }}
                        style={{
                          width: "100%",
                          border: "1px dashed #DFCFAF",
                          background: "#FAF6EE",
                          borderRadius: 8,
                          padding: "5px 8px",
                          fontSize: 11.5,
                          color: "#7C5B2B",
                          fontFamily: "var(--font-serif)",
                          cursor: "pointer",
                        }}
                      >
                        ↻ 翻看知乎答主原话 ({ev.votes}赞)
                      </button>
                    </div>

                    {/* Polaroid Back: Real Zhihu Author + Verbatim Quote + Clean Link */}
                    <div
                      className="flip-face flip-face-back"
                      data-testid={`scrapbook-card-back-${idx}`}
                      style={{
                        padding: "14px 13px",
                        borderRadius: 14,
                        pointerEvents: flipped ? "auto" : "none",
                        zIndex: flipped ? 2 : 1,
                        background: "linear-gradient(180deg, #FFFDF8 0%, #F7EFE0 100%)",
                        justifyContent: "space-between",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            fontSize: 11.5,
                            marginBottom: 6,
                          }}
                        >
                          <strong style={{ color: "#3B3128" }}>
                            {ensureEventAuthorDisplay(ev)}
                          </strong>
                          <span style={{ color: "#9C6514", fontWeight: 700 }}>
                            {ev.votes} 赞
                          </span>
                        </div>
                        {ev.authorBadge && (
                          <div style={{ fontSize: 11, color: "#8E7E6E", marginBottom: 6 }}>
                            {ev.authorBadge}
                          </div>
                        )}
                        <div
                          style={{
                            fontFamily: "var(--font-serif)",
                            fontSize: 13,
                            lineHeight: 1.58,
                            color: "#3B3128",
                            paddingLeft: 8,
                            borderLeft: "2.5px solid #D9A441",
                            maxHeight: 120,
                            overflowY: "auto",
                          }}
                        >
                          “{ev.quote}”
                        </div>
                      </div>

                      <div
                        style={{
                          marginTop: 10,
                          paddingTop: 8,
                          borderTop: "1px dashed #E2D5BE",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          fontSize: 11.5,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => toggleCardFlip(idx)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#6D5E50",
                            cursor: "pointer",
                            padding: 0,
                          }}
                        >
                          ↩ 翻回画片
                        </button>
                        <a
                          href={ev.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid="scrapbook-zhihu-link"
                          style={{
                            color: "#4A7298",
                            fontWeight: 700,
                            textDecoration: "none",
                          }}
                        >
                          查看知乎原回答 ↗
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Journal Page: Ending Note + Unfoldable 「殊途·同归」 Vellum + Gentle Kanshan */}
        <div className="book-right-page" style={{ justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <div style={{ fontSize: 12, color: "#8E7E6E", marginBottom: 4 }}>
                手账终章 · 你的五年预演落笔
              </div>
              <h2
                style={{
                  margin: "0 0 8px",
                  fontFamily: "var(--font-serif)",
                  fontSize: 22,
                  color: "#3B3128",
                }}
              >
                {ending.title}
              </h2>
              <p
                style={{
                  margin: 0,
                  fontFamily: "var(--font-serif)",
                  fontSize: 15,
                  lineHeight: 1.8,
                  color: "#3B3128",
                }}
              >
                {ending.narrative}
              </p>
            </div>

            <StampHeader stamps={stamps} />

            {/* Unfoldable 「殊途 · 同归」 Vellum Fold */}
            {parallelEcho && (
              <div
                style={{
                  borderRadius: "16px 6px 18px 16px",
                  background: echoUnfolded
                    ? "rgba(253, 248, 236, 0.96)"
                    : "linear-gradient(135deg, #FFFDF8 0%, #F9EED7 82%, #ECD5A6 100%)",
                  border: "1.5px solid #DFC58E",
                  padding: "15px 17px",
                  boxShadow: "0 8px 22px rgba(59, 49, 40, 0.07)",
                  transition: "all 0.25s ease",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 10,
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: "#8C5D12",
                        background: "rgba(255,255,255,0.75)",
                        padding: "2px 8px",
                        borderRadius: 999,
                      }}
                    >
                      平行折页彩蛋
                    </span>
                    <div
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontWeight: 700,
                        fontSize: isMobile ? 15.5 : 16.5,
                        color: "#3B3128",
                        marginTop: 5,
                      }}
                    >
                      {parallelEcho.title}
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="parallel-echo-toggle"
                    onClick={() => {
                      playPageFlipSound();
                      setEchoUnfolded((v) => !v);
                    }}
                    className="curled-corner-btn"
                    style={{ padding: "7px 14px", fontSize: 12.5 }}
                  >
                    {echoUnfolded ? "收起折页" : "掀开「殊途 · 同归」折角"}
                  </button>
                </div>

                {echoUnfolded && (
                  <div
                    className="ink-bloom-enter"
                    data-testid="parallel-echo-panel"
                    style={{ marginTop: 12 }}
                  >
                    <p
                      style={{
                        margin: "0 0 12px",
                        fontSize: 13.5,
                        lineHeight: 1.65,
                        color: "#5C4D3E",
                      }}
                    >
                      {parallelEcho.insight}
                    </p>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                        gap: 10,
                      }}
                    >
                      {[
                        { badge: "选了向前一步的人", ev: parallelEcho.goEvent, tint: "#D9A441" },
                        { badge: "选了稳守当下的人", ev: parallelEcho.stayEvent, tint: "#6E8CA0" },
                      ].map((side, sIdx) => (
                        <div
                          key={sIdx}
                          style={{
                            padding: "11px 12px",
                            borderRadius: 12,
                            background: "#FFFDF8",
                            border: "1px solid #E5DBC7",
                            borderTop: `3px solid ${side.tint}`,
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            gap: 8,
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "#6D5E50", marginBottom: 5 }}>
                              {side.badge}
                            </div>
                            <div
                              style={{
                                fontFamily: "var(--font-serif)",
                                fontSize: 13,
                                lineHeight: 1.58,
                                color: "#3B3128",
                              }}
                            >
                              “{side.ev.quote}”
                            </div>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: 11,
                              color: "#8E7E6E",
                            }}
                          >
                            <span>
                              {ensureEventAuthorDisplay(side.ev)} · {side.ev.votes}赞
                            </span>
                            <a
                              href={side.ev.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: "#4A7298", textDecoration: "none", fontWeight: 600 }}
                            >
                              原答 ↗
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Liu Kanshan's Rare Gentle Closing Note */}
            <div
              data-testid="kanshan-gentle-closing"
              style={{
                padding: "15px 17px",
                borderRadius: "16px 18px 16px 14px",
                background: character.surfaceTint,
                border: `1px solid ${character.borderTint}`,
                display: "flex",
                gap: 13,
                alignItems: "flex-start",
              }}
            >
              {softenSticker && (
                <div className="kanshan-watercolor-avatar">
                  <img src={`./${softenSticker}`} alt={character.name} />
                </div>
              )}
              <div>
                <div
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontWeight: 700,
                    fontSize: 14,
                    color: "#3B3128",
                    marginBottom: 4,
                  }}
                >
                  {character.name} · 留在手账末页的真话
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: 14.5,
                    lineHeight: 1.68,
                    color: "#3B3128",
                  }}
                >
                  {parallelEcho?.kanshanGentleLine || closingReflection}
                </div>
                {closingReflection &&
                  parallelEcho?.kanshanGentleLine &&
                  closingReflection !== parallelEcho.kanshanGentleLine && (
                    <div
                      style={{
                        marginTop: 6,
                        fontSize: 12.5,
                        lineHeight: 1.6,
                        color: "#5C4D3E",
                      }}
                    >
                      {closingReflection}
                    </div>
                  )}
              </div>
            </div>

            {/* R1: Tomorrow-Morning 15-Min Reality Micro-Action Sticky Note */}
            <div
              data-testid="reality-action-sticky"
              style={{
                position: "relative",
                padding: "16px 18px 15px",
                borderRadius: "14px 4px 16px 14px",
                background: "linear-gradient(155deg, #FFFDF7 0%, #FDF4DE 100%)",
                border: "1.5px dashed #D7B472",
                boxShadow: "0 8px 20px rgba(59, 49, 40, 0.06)",
                overflow: "hidden",
              }}
            >
              {/* Torn / Folded Top-Right Sticky Corner */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  top: 0,
                  right: 0,
                  width: 24,
                  height: 24,
                  pointerEvents: "none",
                  background:
                    "linear-gradient(225deg, #FAF6EE 48%, #E4CA96 50%, #F7E8C5 100%)",
                  boxShadow: "-2px 2px 5px rgba(59, 49, 40, 0.12)",
                  borderBottomLeftRadius: 5,
                }}
              />

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 7,
                  paddingRight: 22,
                  marginBottom: 8,
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "2px 9px",
                    borderRadius: 999,
                    background: "#3B3128",
                    color: "#FAF6EE",
                    fontFamily: "var(--font-serif)",
                  }}
                >
                  明早 15 分钟现实微行动签
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "2px 9px",
                    borderRadius: 999,
                    background:
                      actionTendency === "go"
                        ? "rgba(217, 164, 65, 0.22)"
                        : "rgba(110, 140, 160, 0.20)",
                    color: actionTendency === "go" ? "#8A5612" : "#2C485E",
                    fontFamily: "var(--font-serif)",
                  }}
                >
                  {realityAction.tendencyLabel}
                </span>
                <span style={{ fontSize: 11, color: "#8E7E6E" }}>
                  {realityAction.durationHint}
                </span>
              </div>

              <div
                style={{
                  fontFamily: "var(--font-serif)",
                  fontWeight: 700,
                  fontSize: 15.5,
                  lineHeight: 1.45,
                  color: "#3B3128",
                  marginBottom: 8,
                }}
              >
                {realityAction.title}
              </div>

              <ol
                style={{
                  margin: "0 0 10px",
                  paddingLeft: 18,
                  display: "flex",
                  flexDirection: "column",
                  gap: 5,
                  fontSize: 12.8,
                  lineHeight: 1.6,
                  color: "#4B3D30",
                  fontFamily: "var(--font-serif)",
                }}
              >
                {realityAction.steps.map((step, sIdx) => (
                  <li key={sIdx}>{step}</li>
                ))}
              </ol>

              <div
                style={{
                  padding: "8px 10px",
                  borderRadius: 9,
                  background: "rgba(255, 253, 248, 0.78)",
                  border: "1px solid #EAD8B1",
                  fontSize: 12,
                  lineHeight: 1.55,
                  color: "#5C4D3E",
                  marginBottom: 11,
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                }}
              >
                <div>
                  <strong style={{ color: "#7C4D0E" }}>为什么有效：</strong>
                  <span>{realityAction.whyItWorks}</span>
                </div>
                <div>
                  <strong style={{ color: "#2C485E" }}>{character.name}轻叮嘱：</strong>
                  <span>{realityAction.kanshanTip}</span>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 8,
                  flexWrap: "wrap",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <button
                  type="button"
                  data-testid="reality-action-save-btn"
                  onClick={handleToggleSaveRealityAction}
                  className="ghost-pill-btn"
                  style={{
                    borderColor: isRealityActionSaved ? "#4B7A54" : "#C88D32",
                    background: isRealityActionSaved ? "#EDF7EF" : "#FFFDF8",
                    color: isRealityActionSaved ? "#2E5936" : "#7C4D0E",
                    fontWeight: 700,
                    fontSize: 12,
                    padding: "5px 12px",
                  }}
                >
                  {isRealityActionSaved ? "✓ 已收进明早清单" : "收进明早清单 ✓"}
                </button>

                <button
                  type="button"
                  data-testid="reality-action-copy-btn"
                  onClick={() => void handleCopyRealityAction()}
                  className="ghost-pill-btn"
                  style={{
                    borderColor: actionCopied ? "#4B7A54" : "#D8CCB6",
                    background: actionCopied ? "#EDF7EF" : "#FFFDF8",
                    color: actionCopied ? "#2E5936" : "#5C4D3E",
                    fontWeight: 600,
                    fontSize: 12,
                    padding: "5px 12px",
                  }}
                >
                  {actionCopied ? "✓ 已复制这一步" : "复制这一步"}
                </button>
              </div>

              <div
                style={{
                  borderTop: "1px dashed #E2D1AE",
                  paddingTop: 10,
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 7,
                }}
              >
                <span style={{ fontSize: 11.5, color: "#7B6B5B", fontFamily: "var(--font-serif)" }}>
                  合上这页手账前，此刻心里：
                </span>
                {ENDING_MOOD_OPTIONS.map((mood, mIdx) => {
                  const active = selectedMood === mood;
                  return (
                    <button
                      key={mood}
                      type="button"
                      data-testid={`ending-mood-btn-${mIdx}`}
                      aria-pressed={active}
                      onClick={() => handleSelectEndingMood(mood)}
                      style={{
                        appearance: "none",
                        border: active ? "1px solid #C88D32" : "1px solid #DFD1B5",
                        background: active ? "#3B3128" : "rgba(255, 253, 248, 0.85)",
                        color: active ? "#FAF6EE" : "#5C4D3E",
                        borderRadius: 999,
                        padding: "3px 10px",
                        fontSize: 11.5,
                        fontFamily: "var(--font-serif)",
                        fontWeight: active ? 700 : 500,
                        cursor: "pointer",
                        transition: "all 0.16s ease",
                      }}
                    >
                      {mood}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            <button
              type="button"
              onClick={onOpenVideoStudio}
              className="primary-cta-btn"
              style={{ width: "100%", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7 }}
            >
              <IconFilm size={15} />
              <span>
                {isMobile
                  ? "放映 16 秒配乐短片（导出 MP4 & 分享）"
                  : "放映我的 16 秒配乐平行短片（导出 MP4 & 分享链接）"}
              </span>
            </button>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                data-testid="spectrum-drawer-toggle"
                onClick={() => setSpectrumOpen((v) => !v)}
                className="ghost-pill-btn"
                style={{
                  flex: "1 1 200px",
                  minWidth: 0,
                  textAlign: "center",
                  whiteSpace: "normal",
                }}
              >
                {spectrumOpen
                  ? "收起「声音光谱 & 向真实语料追问」 ▴"
                  : `展开「声音光谱（${pack.spectrum.totalEvents}条样本）& 追问看山」 ▾`}
              </button>

              {onOpenLedger && (
                <button
                  type="button"
                  onClick={onOpenLedger}
                  className="ghost-pill-btn"
                  data-testid="ending-ledger-btn"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 5,
                    flex: isMobile ? "1 1 100%" : undefined,
                  }}
                >
                  <IconArchive size={13} />
                  <span>逛真实账本馆</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible Voice Spectrum & Single-Turn Mentor Drawer */}
      {spectrumOpen && (
        <div
          className="ink-bloom-enter"
          data-testid="voice-spectrum-ending"
          style={{
            background: "var(--paper-card)",
            border: "1px solid var(--paper-border)",
            borderRadius: isMobile ? 18 : 22,
            padding: isMobile ? "15px 13px" : "22px 26px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 10,
            }}
          >
            <h3 style={{ margin: 0, fontFamily: "var(--font-serif)", fontSize: isMobile ? 16 : 18, lineHeight: 1.4 }}>
              声音光谱 · 高赞幸存故事（最高 {pack.spectrum.maxVotes} 赞）vs 沉默日常（中位数{" "}
              {pack.spectrum.medianVotes} 赞）
            </h3>
            <span style={{ fontSize: 12, color: "#8E7E6E" }}>
              {pack.spectrum.methodologyNote}
            </span>
          </div>

          <div
            style={{
              padding: isMobile ? "12px 10px 8px" : "14px 14px 10px",
              background: "#FAF6EE",
              borderRadius: 14,
              border: "1px solid var(--paper-border)",
              marginBottom: 14,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 6,
                marginBottom: 10,
                fontSize: 11,
              }}
            >
              <span
                data-testid="spectrum-zone-survivor"
                style={{
                  padding: "2px 9px",
                  borderRadius: 999,
                  background: "#FDF5E4",
                  border: "1px solid #E5C98B",
                  color: "#8A5612",
                  fontWeight: 700,
                }}
              >
                ← 高赞幸存者区（&gt;20 赞 · {silentMajorityStats.survivorCount} 条）
              </span>
              <span
                data-testid="spectrum-zone-silent"
                style={{
                  padding: "2px 9px",
                  borderRadius: 999,
                  background: "#EEF4F8",
                  border: "1px solid #BED2DF",
                  color: "#2C485E",
                  fontWeight: 700,
                }}
              >
                ≤20 赞沉默大多数区（占 {silentMajorityStats.silentPct}% · {silentMajorityStats.silentCount} 条）→
              </span>
            </div>

            <div className={isMobile ? "mobile-scroll-row" : undefined}>
              <div
                style={{
                  height: 128,
                  minWidth: isMobile ? 432 : undefined,
                  display: "flex",
                  alignItems: "flex-end",
                  gap: 5,
                  padding: "4px 4px 6px",
                  borderBottom: "1.5px solid #D8CCB6",
                }}
              >
              {displaySpectrumPoints.map((pt, idx) => {
                const ratio = Math.max(0.14, Math.log10(pt.votes + 2) / maxLog);
                const barColor =
                  pt.stance === "go" ? "#D9A441" : pt.stance === "stay" ? "#6E8CA0" : "#7E9680";
                const isSelected = selectedSpectrumPoint?.eventId === pt.eventId;
                const showBoundary = firstSilentIdx > 0 && idx === firstSilentIdx;

                return (
                  <React.Fragment key={pt.eventId}>
                    {showBoundary && (
                      <div
                        aria-hidden="true"
                        title="高赞幸存者区 | ≤20 赞沉默大多数区分界"
                        style={{
                          width: 0,
                          height: "92%",
                          borderLeft: "1.5px dashed #B9A382",
                          margin: "0 2px",
                          alignSelf: "stretch",
                        }}
                      />
                    )}
                    <button
                      type="button"
                      data-testid={`spectrum-bar-${idx}`}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedSpectrumEventId(pt.eventId)}
                      title={`${pt.authorName} (${pt.votes}赞): ${pt.title}`}
                      style={{
                        flex: 1,
                        minWidth: 14,
                        height: "100%",
                        background: "transparent",
                        border: "none",
                        padding: 0,
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "flex-end",
                        alignItems: "center",
                        gap: 3,
                      }}
                    >
                      {isSelected && (
                        <span
                          style={{
                            fontSize: 9,
                            lineHeight: 1,
                            color: "#8A5612",
                            fontWeight: 700,
                          }}
                        >
                          ▼
                        </span>
                      )}
                      <div
                        style={{
                          width: "100%",
                          maxWidth: 24,
                          height: Math.round(ratio * 84),
                          background: barColor,
                          borderRadius: "6px 6px 2px 2px",
                          opacity: isSelected ? 1 : 0.72,
                          outline: isSelected ? "2px solid #3B3128" : "none",
                          boxShadow: isSelected
                            ? "0 0 0 3px rgba(217, 164, 65, 0.34)"
                            : "none",
                          transition: "all 0.16s ease",
                        }}
                      />
                      <span
                        style={{
                          fontSize: 10,
                          color: isSelected ? "#3B3128" : "#6D5E50",
                          fontWeight: isSelected ? 700 : 400,
                        }}
                      >
                        {pt.votes}
                      </span>
                    </button>
                  </React.Fragment>
                );
              })}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
                marginTop: 8,
                fontSize: 11.5,
                color: "#6D5E50",
              }}
            >
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <span>
                  <i style={{ display: "inline-block", width: 9, height: 9, borderRadius: 3, background: "#D9A441", marginRight: 4 }} />
                  出发 ({pack.spectrum.stanceCounts.go})
                </span>
                <span>
                  <i style={{ display: "inline-block", width: 9, height: 9, borderRadius: 3, background: "#6E8CA0", marginRight: 4 }} />
                  留守 ({pack.spectrum.stanceCounts.stay})
                </span>
                <span>
                  <i style={{ display: "inline-block", width: 9, height: 9, borderRadius: 3, background: "#7E9680", marginRight: 4 }} />
                  折中 ({pack.spectrum.stanceCounts.mixed})
                </span>
              </div>
              <span>{isMobile ? "左右滑动柱子 · 点按直看知乎答主原话" : "点击任意柱子直看对应知乎答主逐字原话"}</span>
            </div>
          </div>

          {/* Instant Selected Verbatim Quote Card */}
          {selectedSpectrumPoint && (
            <div
              data-testid="spectrum-selected-card"
              style={{
                padding: "13px 16px",
                borderRadius: 14,
                background: "#FFFDF8",
                border: "1.5px solid #DFD3BC",
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                  marginBottom: 7,
                }}
              >
                <div>
                  <strong style={{ fontSize: 13.5, color: "#3B3128" }}>
                    {selectedSpectrumPoint.authorName}
                  </strong>
                  {selectedSpectrumPoint.authorBadge && (
                    <span style={{ fontSize: 11.5, color: "#8E7E6E" }}>
                      {" "}· {selectedSpectrumPoint.authorBadge}
                    </span>
                  )}
                </div>
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    padding: "2px 9px",
                    borderRadius: 999,
                    background:
                      selectedSpectrumPoint.votes <= 20 ? "#EEF4F8" : "#FDF5E4",
                    color:
                      selectedSpectrumPoint.votes <= 20 ? "#2C485E" : "#8A5612",
                  }}
                >
                  {selectedSpectrumPoint.votes <= 20 ? "≤20 赞沉默大多数" : "高赞幸存者"} ·{" "}
                  {selectedSpectrumPoint.votes} 赞 · {selectedSpectrumPoint.stage}
                </span>
              </div>
              <div
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: 14,
                  lineHeight: 1.65,
                  color: "#3B3128",
                  paddingLeft: 10,
                  borderLeft: `3px solid ${
                    selectedSpectrumPoint.stance === "go"
                      ? "#D9A441"
                      : selectedSpectrumPoint.stance === "stay"
                        ? "#6E8CA0"
                        : "#7E9680"
                  }`,
                  marginBottom: 9,
                }}
              >
                “{selectedSpectrumPoint.quote}”
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                  fontSize: 12,
                }}
              >
                <span style={{ color: "#8E7E6E" }}>{selectedSpectrumPoint.title}</span>
                <a
                  href={selectedSpectrumPoint.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="spectrum-zhihu-link"
                  style={{ color: "#4A7298", fontWeight: 700, textDecoration: "none" }}
                >
                  查看知乎原回答 ↗
                </a>
              </div>
            </div>
          )}

          {/* Single-Turn Mentor Q&A */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            {(["all", "go", "stay", "mixed"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStanceFilter(st)}
                className="ghost-pill-btn"
                style={{
                  background: stanceFilter === st ? "#FDF5E4" : "#FFFDF8",
                  borderColor: stanceFilter === st ? "#D9A441" : "var(--paper-border)",
                }}
              >
                {st === "all" ? "全部立场" : st === "go" ? "出发派" : st === "stay" ? "留守派" : "折中派"}
              </button>
            ))}
            <input
              type="text"
              value={mentorQuestion}
              onChange={(e) => setMentorQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleAskMentor();
                }
              }}
              placeholder="向已校验语料追问一句现实顾虑…"
              data-testid="mentor-question-input"
              style={{
                flex: "1 1 200px",
                minWidth: 0,
                width: isMobile ? "100%" : undefined,
                padding: "9px 14px",
                borderRadius: 999,
                border: "1px solid #D8CCB6",
                background: "#FAF6EE",
                fontSize: 13,
              }}
            />
            <button
              type="button"
              onClick={() => void handleAskMentor()}
              disabled={mentorLoading}
              data-testid="mentor-ask-btn"
              className="ghost-pill-btn"
              style={{
                fontWeight: 700,
                color: "#3B3128",
                width: isMobile ? "100%" : undefined,
              }}
            >
              {mentorLoading ? "检索中…" : "检索原话回答"}
            </button>
          </div>

          {mentorReply && (
            <div
              data-testid="mentor-reply-box"
              style={{
                marginTop: 12,
                padding: "12px 15px",
                borderRadius: 12,
                background: "#F3F7FB",
                border: "1px solid #C6D8E6",
                fontSize: 13,
                lineHeight: 1.65,
              }}
            >
              <div>{mentorReply.answer}</div>
              <div style={{ marginTop: 6, fontSize: 11.5, color: "#6D5E50" }}>
                ※ {mentorReply.disclaimer}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

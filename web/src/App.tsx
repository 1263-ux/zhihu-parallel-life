import React, { useCallback, useEffect, useMemo, useState } from "react";
import { OpeningSpread } from "./components/OpeningSpread";
import { StorySpread } from "./components/StorySpread";
import { VoiceSpectrumEnding } from "./components/VoiceSpectrumEnding";
import { getActiveCharacter } from "./config/character";
import { FALLBACK_PACKS, FALLBACK_TOPICS_LIST } from "./data/fallbackPacks";
import {
  analyzeDilemma,
  fetchAuthStatus,
  fetchTopicPack,
  fetchTopicsList,
  generateClosingReflection,
  generatePersonalizedStory,
} from "./lib/api";
import { ensureArtInventory, resolvePaperTextureFile } from "./lib/artRegistry";
import "./styles/storybook.css";
import type {
  AuthMeResponse,
  ChoiceRecord,
  JudgeReport,
  Persona,
  ReplayPayload,
  StampValues,
  StoryChoice,
  StoryEnding,
  StoryGraph,
  TopicPack,
  TopicSummary,
} from "./types/domain";
import { VideoStudioCore, VideoStudioModal } from "./video/VideoStudioModal";
import { decodeReplayHash } from "./video/shareCodec";

type ActPhase = "opening" | "story" | "ending" | "replay-theater";

function clampStamp(n: number): number {
  return Math.max(8, Math.min(98, Math.round(n)));
}

function normalizeRuntimeStamps(s?: StampValues): StampValues {
  if (!s) return { savings: 68, passion: 66, timeline: 62, fallback: 65 };
  const conv = (v: number) => (v <= 5 ? Math.round(v * 20) : clampStamp(v));
  return {
    savings: conv(s.savings),
    passion: conv(s.passion),
    timeline: conv(s.timeline),
    fallback: conv(s.fallback),
  };
}

function scaleDeltaIfSmall(d: StampValues): StampValues {
  const maxAbs = Math.max(
    Math.abs(d.savings),
    Math.abs(d.passion),
    Math.abs(d.timeline),
    Math.abs(d.fallback),
  );
  const m = maxAbs > 0 && maxAbs <= 3 ? 12 : 1;
  return {
    savings: Math.round(d.savings * m),
    passion: Math.round(d.passion * m),
    timeline: Math.round(d.timeline * m),
    fallback: Math.round(d.fallback * m),
  };
}

function resolveReachedEnding(
  endings: StoryEnding[],
  records: ChoiceRecord[],
): StoryEnding {
  let goCount = 0;
  let stayCount = 0;
  for (const r of records) {
    if (r.stance === "go") goCount += 1;
    else if (r.stance === "stay") stayCount += 1;
  }
  const targetStance =
    goCount >= 3 ? "go" : stayCount >= 3 ? "stay" : "mixed";

  return (
    endings.find((e) => e.stance === targetStance) ??
    endings[0] ?? {
      id: "default-ending",
      stance: targetStance,
      title: "平行终章 · 与选择温柔和解",
      narrative: "走过四页真实亲历者的欢喜与叹息，你对自己的筹码与代价有了更清晰的答案。",
      sceneTag: "ending-morning",
      citedEventIds: [],
      citedEvents: [],
    }
  );
}

export const App: React.FC = () => {
  const initialReplay = useMemo(() => decodeReplayHash(window.location.hash), []);

  const [act, setAct] = useState<ActPhase>(
    initialReplay ? "replay-theater" : "opening",
  );
  const [theaterReplay, setTheaterReplay] = useState<ReplayPayload | null>(
    initialReplay,
  );

  const [useAltCharacter, setUseAltCharacter] = useState(false);
  const character = useMemo(
    () => getActiveCharacter(useAltCharacter),
    [useAltCharacter],
  );

  const [paperTexUrl, setPaperTexUrl] = useState<string | null>(() => {
    const f = resolvePaperTextureFile();
    return f ? `./${f}` : null;
  });

  const [topics, setTopics] = useState<TopicSummary[]>(FALLBACK_TOPICS_LIST);
  const [selectedTopicId, setSelectedTopicId] = useState<string>("bigtech-to-phd");
  const [auth, setAuth] = useState<AuthMeResponse>({
    enabled: false,
    authenticated: false,
    user: null,
  });

  // Journey state
  const [isStarting, setIsStarting] = useState(false);
  const [dilemmaText, setDilemmaText] = useState("");
  const [activePack, setActivePack] = useState<TopicPack>(
    FALLBACK_PACKS["bigtech-to-phd"],
  );
  const [storyGraph, setStoryGraph] = useState<StoryGraph>(
    FALLBACK_PACKS["bigtech-to-phd"].story,
  );
  const [persona, setPersona] = useState<Persona>({
    stageLabel: "30岁 · 深夜工位与学术理想的叩问者",
    coreTension: "高薪消耗 vs 学术署名权",
    concernTags: ["年龄红线", "机会成本", "课题不确定性"],
    openingReflection: "",
    initialStamps: { savings: 3, passion: 3, timeline: 3, fallback: 3 },
  });
  const [engineMode, setEngineMode] = useState<"llm" | "fallback">("fallback");
  const [judgeReport, setJudgeReport] = useState<JudgeReport | null>(null);

  const [pageIndex, setPageIndex] = useState(0);
  const [stamps, setStamps] = useState<StampValues>({
    savings: 3,
    passion: 3,
    timeline: 3,
    fallback: 3,
  });
  const [lastDelta, setLastDelta] = useState<StampValues | null>(null);
  const [pulseTick, setPulseTick] = useState(0);
  const [history, setHistory] = useState<ChoiceRecord[]>([]);
  const [flippedEventIds, setFlippedEventIds] = useState<string[]>([]);

  const [ending, setEnding] = useState<StoryEnding>(
    FALLBACK_PACKS["bigtech-to-phd"].story.endings[0],
  );
  const [closingReflection, setClosingReflection] = useState<string>("");
  const [closingMode, setClosingMode] = useState<"llm" | "fallback">("fallback");
  const [studioOpen, setStudioOpen] = useState(false);

  // Sync inventory, topics list, and optional auth status on mount
  useEffect(() => {
    void ensureArtInventory().then(() => {
      const f = resolvePaperTextureFile();
      if (f) setPaperTexUrl(`./${f}`);
    });
    void fetchTopicsList().then((list) => {
      if (list.length > 0) setTopics(list);
    });
    void fetchAuthStatus().then(setAuth);
  }, []);

  // Listen to URL #replay=... hash changes dynamically
  useEffect(() => {
    const onHashChange = () => {
      const parsed = decodeReplayHash(window.location.hash);
      if (parsed) {
        setTheaterReplay(parsed);
        setStudioOpen(false);
        setAct("replay-theater");
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const handleResetToCover = useCallback(() => {
    if (window.location.hash.startsWith("#replay=")) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
    setStudioOpen(false);
    setTheaterReplay(null);
    setAct("opening");
  }, []);

  const handleStartJourney = useCallback(
    async (rawDilemma: string, preferredTopicId?: string) => {
      setIsStarting(true);
      try {
        const dilemmaRes = await analyzeDilemma(rawDilemma, preferredTopicId);
        const pack = await fetchTopicPack(dilemmaRes.topicId);
        const storyRes = await generatePersonalizedStory(
          dilemmaRes.topicId,
          rawDilemma,
          dilemmaRes.persona,
          pack,
        );

        const initStamps = normalizeRuntimeStamps(
          dilemmaRes.persona.initialStamps || storyRes.story.initialStamps,
        );

        setSelectedTopicId(dilemmaRes.topicId);
        setDilemmaText(rawDilemma);
        setActivePack(pack);
        setStoryGraph(storyRes.story);
        setPersona(dilemmaRes.persona);
        setEngineMode(
          dilemmaRes.mode === "llm" || storyRes.mode === "llm" ? "llm" : "fallback",
        );
        setJudgeReport(storyRes.judge);

        setPageIndex(0);
        setStamps(initStamps);
        setLastDelta(null);
        setPulseTick(0);
        setHistory([]);
        setFlippedEventIds([]);
        setAct("story");
      } finally {
        setIsStarting(false);
      }
    },
    [],
  );

  const handleRecordFlip = useCallback((ids: string[]) => {
    setFlippedEventIds((prev) => Array.from(new Set([...prev, ...ids])));
  }, []);

  const handleChoose = useCallback(
    (choice: StoryChoice) => {
      const currentPage = storyGraph.pages[pageIndex];
      if (!currentPage) return;

      const scaledDelta = scaleDeltaIfSmall(choice.stampDelta);
      const currentNorm = normalizeRuntimeStamps(stamps);
      const nextStamps: StampValues = {
        savings: clampStamp(currentNorm.savings + scaledDelta.savings),
        passion: clampStamp(currentNorm.passion + scaledDelta.passion),
        timeline: clampStamp(currentNorm.timeline + scaledDelta.timeline),
        fallback: clampStamp(currentNorm.fallback + scaledDelta.fallback),
      };

      const matchedEvent =
        (choice.citedEventIds &&
          choice.citedEventIds
            .map((id) => activePack.events.find((e) => e.eventId === id))
            .find(Boolean)) ||
        currentPage.citedEvents[0] ||
        activePack.events[0];

      const record: ChoiceRecord = {
        pageIndex,
        pageTitle: currentPage.title,
        stage: currentPage.stage,
        sceneTag: currentPage.sceneTag,
        choiceId: choice.id,
        label: choice.label,
        stance: choice.stance,
        consequence: choice.consequence,
        primaryEvent: matchedEvent,
      };

      const nextHistory = [...history, record];
      setStamps(nextStamps);
      setLastDelta(scaledDelta);
      setPulseTick((t) => t + 1);
      setHistory(nextHistory);

      if (pageIndex + 1 < storyGraph.pages.length) {
        setPageIndex(pageIndex + 1);
      } else {
        const reached = resolveReachedEnding(storyGraph.endings, nextHistory);
        setEnding(reached);
        setClosingReflection(
          reached.kanshanNote || activePack.spectrum.kanshanInsight,
        );
        setClosingMode("fallback");
        setAct("ending");

        // Refine closing reflection asynchronously via backend AI engine
        void generateClosingReflection({
          topicId: activePack.topic.id,
          dilemmaText,
          choicesMade: nextHistory.map((h) => ({
            pageIndex: h.pageIndex,
            choiceId: h.choiceId,
            label: h.label,
            stance: h.stance,
          })),
          endingId: reached.id,
          flippedEventIds,
          pack: activePack,
        }).then((res) => {
          if (res.closingReflection) {
            setClosingReflection(res.closingReflection);
            setClosingMode(res.mode);
          }
        });
      }
    },
    [storyGraph, pageIndex, stamps, activePack, history, dilemmaText, flippedEventIds],
  );

  const currentReplayPayload: ReplayPayload = useMemo(() => {
    const bestQuote =
      ending.citedEvents[0]?.quote ||
      history[history.length - 1]?.primaryEvent.quote ||
      activePack.events[0]?.quote ||
      "以为换条路是上岸，其实是找到了自己愿意承担代价的节律。";

    return {
      v: 1,
      topicId: activePack.topic.id,
      topicTitle: activePack.topic.title,
      dilemma: dilemmaText || activePack.topic.subtitle,
      stageLabel: persona.stageLabel,
      endingTitle: ending.title,
      endingStance: ending.stance,
      closingQuote: bestQuote,
      kanshanReflection: closingReflection || activePack.spectrum.kanshanInsight,
      stamps,
      spectrumStats: {
        total: activePack.spectrum.totalEvents,
        medianVotes: activePack.spectrum.medianVotes,
        maxVotes: activePack.spectrum.maxVotes,
        whisperCount: activePack.spectrum.whisperCount,
      },
      cards: history.map((h) => ({
        stage: h.stage,
        pageTitle: h.pageTitle,
        choiceLabel: h.label,
        eventTitle: h.primaryEvent.title,
        quote: h.primaryEvent.quote,
        authorName: h.primaryEvent.authorName,
        votes: h.primaryEvent.votes,
        sentiment: h.primaryEvent.sentiment,
        stance: h.stance,
        sceneTag: h.sceneTag,
      })),
    };
  }, [activePack, dilemmaText, persona, ending, closingReflection, stamps, history]);

  return (
    <div className="storybook-root">
      {paperTexUrl && (
        <div
          className="paper-grain-layer"
          style={{ backgroundImage: `url(${paperTexUrl})` }}
        />
      )}

      <div className="storybook-container">
        {/* Global Top Bar */}
        <header className="storybook-topbar">
          <button
            type="button"
            onClick={handleResetToCover}
            className="brand-pill"
            data-testid="brand-home-btn"
          >
            <span className="brand-seal">平行</span>
            <span>如果当初 · 知乎平行人生</span>
          </button>

          <div className="topbar-actions">
            {act !== "opening" && act !== "replay-theater" && (
              <button
                type="button"
                onClick={handleResetToCover}
                className="ghost-pill-btn"
              >
                ← 回到绘本封面
              </button>
            )}

            <button
              type="button"
              onClick={() => setUseAltCharacter((v) => !v)}
              className="ghost-pill-btn"
              data-testid="character-ip-toggle"
              title={character.ipNotice}
            >
              陪伴角色：{character.name}
            </button>

            {auth.enabled && (
              auth.authenticated && auth.user ? (
                <span className="ghost-pill-btn" style={{ cursor: "default" }}>
                  知乎已连接 · {auth.user.fullname}
                </span>
              ) : (
                <a
                  href="./api/auth/zhihu/login"
                  className="ghost-pill-btn"
                  style={{ textDecoration: "none" }}
                >
                  知乎账号登录
                </a>
              )
            )}
          </div>
        </header>

        {/* Dedicated #replay=... Zero-Storage Theater View */}
        {act === "replay-theater" && theaterReplay && (
          <div
            className="studio-modal-card ink-bloom-enter"
            style={{
              maxWidth: "100%",
              maxHeight: "none",
              boxShadow: "0 20px 52px rgba(59, 49, 40, 0.10)",
            }}
          >
            <VideoStudioCore
              replay={theaterReplay}
              isStandaloneTheater
              onStartOwnBook={handleResetToCover}
            />
          </div>
        )}

        {/* Act 1: Opening Dilemma Hook */}
        {act === "opening" && (
          <OpeningSpread
            topics={topics}
            selectedTopicId={selectedTopicId}
            onSelectTopic={setSelectedTopicId}
            onStartJourney={(text, prefId) => void handleStartJourney(text, prefId)}
            isStarting={isStarting}
            character={character}
          />
        )}

        {/* Act 2: 4-Page Interactive Watercolor Picture Book */}
        {act === "story" && storyGraph.pages[pageIndex] && (
          <StorySpread
            topicTitle={activePack.topic.title}
            dilemmaText={dilemmaText}
            persona={persona}
            engineMode={engineMode}
            judgeReport={judgeReport}
            page={storyGraph.pages[pageIndex]}
            totalPages={storyGraph.pages.length}
            stamps={stamps}
            lastDelta={lastDelta}
            pulseTick={pulseTick}
            history={history}
            character={character}
            onChoose={handleChoose}
            onRecordFlip={handleRecordFlip}
          />
        )}

        {/* Act 3: Honest Ending — Voice Spectrum */}
        {act === "ending" && (
          <VoiceSpectrumEnding
            pack={activePack}
            dilemmaText={dilemmaText}
            ending={ending}
            stamps={stamps}
            history={history}
            flippedEventIds={flippedEventIds}
            closingReflection={closingReflection}
            closingMode={closingMode}
            character={character}
            onOpenVideoStudio={() => setStudioOpen(true)}
            onRestart={handleResetToCover}
          />
        )}

        {/* Act 4: 16s Remotion Short Film + 3-Way Delivery Modal */}
        {studioOpen && (
          <VideoStudioModal
            replay={currentReplayPayload}
            onClose={() => setStudioOpen(false)}
          />
        )}
      </div>
    </div>
  );
};

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { OpeningSpread } from "./components/OpeningSpread";
import { ScrapbookEnding } from "./components/ScrapbookEnding";
import { StorySpread } from "./components/StorySpread";
import { SurvivorBetCard } from "./components/SurvivorBetCard";
import { CodexDrawer } from "./components/v7/CodexDrawer";
import {
  loadCodex,
  recordArchetypeUnlock,
  recordEndingRun,
  type ParallelCodexState,
} from "./components/v7/codexStore";
import { LedgerHallView } from "./components/v7/LedgerHallView";
import { ParallelSelfChatModal } from "./components/v7/ParallelSelfChatModal";
import {
  DECISION_ARCHETYPES,
  type PersonalityProfile,
} from "./components/v7/personalityEngine";
import { PersonalityQuizStage } from "./components/v7/PersonalityQuizStage";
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
import {
  ensureArtInventory,
  toCanonicalSceneTag,
  type ProtagonistGender,
} from "./lib/artRegistry";
import { isSoundMuted, setSoundMuted } from "./lib/soundEngine";
import {
  enrichStoryForV5,
  ensureEventAuthorDisplay,
  resolveCausalStoryPage,
} from "./lib/v5Enricher";
import "./styles/storybook.css";
import type {
  AuthMeResponse,
  ChoiceRecord,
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

type ActPhase =
  | "opening"
  | "quiz"
  | "bet"
  | "story"
  | "ending"
  | "ledger"
  | "replay-theater";

const DEFAULT_PROFILE: PersonalityProfile = {
  genes: { leap: 64, anchor: 58, endurance: 62, regret: 60 },
  archetype: DECISION_ARCHETYPES[0],
  answers: [],
};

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
      sceneTag: "morning-window",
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
  const [gender, setGender] = useState<ProtagonistGender>("she");
  const [profile, setProfile] = useState<PersonalityProfile>(DEFAULT_PROFILE);
  const [codex, setCodex] = useState<ParallelCodexState>(() => loadCodex());
  const [codexOpen, setCodexOpen] = useState(false);
  const [parallelChatOpen, setParallelChatOpen] = useState(false);
  const [returnPhaseFromLedger, setReturnPhaseFromLedger] = useState<ActPhase>("opening");
  const [initialStampsSnapshot, setInitialStampsSnapshot] = useState<StampValues>({
    savings: 68,
    passion: 66,
    timeline: 62,
    fallback: 65,
  });
  const character = useMemo(
    () => getActiveCharacter(useAltCharacter),
    [useAltCharacter],
  );

  const [soundMutedState, setSoundMutedState] = useState<boolean>(() =>
    isSoundMuted(),
  );
  const handleToggleSound = useCallback(() => {
    setSoundMutedState((prev) => {
      const next = !prev;
      setSoundMuted(next);
      return next;
    });
  }, []);

  const [topics, setTopics] = useState<TopicSummary[]>(FALLBACK_TOPICS_LIST);
  const [selectedTopicId, setSelectedTopicId] = useState<string>("bigtech-to-phd");
  const [auth, setAuth] = useState<AuthMeResponse>({
    enabled: false,
    authenticated: false,
    user: null,
  });

  // Journey state
  const [isStarting, setIsStarting] = useState(false);
  const [userOpeningLine, setUserOpeningLine] = useState("");
  const [sourceNotice, setSourceNotice] = useState<string | undefined>(undefined);
  const [activePack, setActivePack] = useState<TopicPack>(
    FALLBACK_PACKS["bigtech-to-phd"],
  );
  const [storyGraph, setStoryGraph] = useState<StoryGraph>(
    FALLBACK_PACKS["bigtech-to-phd"].story,
  );
  const [, setPersona] = useState<Persona>({
    stageLabel: "30岁 · 深夜工位与学术理想的叩问者",
    coreTension: "高薪消耗 vs 学术署名权",
    concernTags: ["年龄红线", "机会成本", "课题不确定性"],
    openingReflection: "",
    initialStamps: { savings: 68, passion: 66, timeline: 62, fallback: 65 },
  });

  const [pageIndex, setPageIndex] = useState(0);
  const [stamps, setStamps] = useState<StampValues>({
    savings: 68,
    passion: 66,
    timeline: 62,
    fallback: 65,
  });
  const [lastDelta, setLastDelta] = useState<StampValues | null>(null);
  const [pulseTick, setPulseTick] = useState(0);
  const [history, setHistory] = useState<ChoiceRecord[]>([]);
  const [flippedEventIds, setFlippedEventIds] = useState<string[]>([]);

  const [ending, setEnding] = useState<StoryEnding>(
    FALLBACK_PACKS["bigtech-to-phd"].story.endings[0],
  );
  const [closingReflection, setClosingReflection] = useState<string>("");
  const [studioOpen, setStudioOpen] = useState(false);

  // Sync art inventory, topics list, and optional auth status on mount
  useEffect(() => {
    void ensureArtInventory();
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
    async (rawOpeningLine: string, preferredTopicId?: string) => {
      setIsStarting(true);
      try {
        const dilemmaRes = await analyzeDilemma(rawOpeningLine, preferredTopicId);
        const pack = await fetchTopicPack(dilemmaRes.topicId);
        const storyRes = await generatePersonalizedStory(
          dilemmaRes.topicId,
          rawOpeningLine,
          dilemmaRes.persona,
          pack,
        );

        const enrichedStory = enrichStoryForV5(
          storyRes.story,
          pack,
          storyRes.userOpeningLine || rawOpeningLine,
          storyRes.parallelEcho,
        );

        const initStamps = normalizeRuntimeStamps(
          dilemmaRes.persona.initialStamps || enrichedStory.initialStamps,
        );

        setSelectedTopicId(dilemmaRes.topicId);
        setUserOpeningLine(storyRes.userOpeningLine || rawOpeningLine);
        setSourceNotice(storyRes.sourceNotice);
        setActivePack(pack);
        setStoryGraph(enrichedStory);
        setPersona(dilemmaRes.persona);

        setPageIndex(0);
        setInitialStampsSnapshot(initStamps);
        setStamps(initStamps);
        setLastDelta(null);
        setPulseTick(0);
        setHistory([]);
        setFlippedEventIds([]);
        setAct("bet");
      } finally {
        setIsStarting(false);
      }
    },
    [],
  );

  const handleRecordFlip = useCallback((ids: string[]) => {
    setFlippedEventIds((prev) => Array.from(new Set([...prev, ...ids])));
  }, []);

  const handleRewindToPage = useCallback(
    (targetIdx: number) => {
      const trimmed = history.slice(0, targetIdx);
      let rebuilt = { ...initialStampsSnapshot };
      for (const h of trimmed) {
        const pg = storyGraph.pages[h.pageIndex];
        const ch = pg?.choices.find((c) => c.id === h.choiceId);
        if (ch) {
          const d = scaleDeltaIfSmall(ch.stampDelta);
          rebuilt = {
            savings: clampStamp(rebuilt.savings + d.savings),
            passion: clampStamp(rebuilt.passion + d.passion),
            timeline: clampStamp(rebuilt.timeline + d.timeline),
            fallback: clampStamp(rebuilt.fallback + d.fallback),
          };
        }
      }
      setHistory(trimmed);
      setStamps(rebuilt);
      setLastDelta(null);
      setPageIndex(targetIdx);
      setAct("story");
    },
    [history, initialStampsSnapshot, storyGraph.pages],
  );

  const resolvedCurrentPage = useMemo(() => {
    const rawPage = storyGraph.pages[pageIndex];
    if (!rawPage) return undefined;
    return resolveCausalStoryPage(rawPage, history);
  }, [storyGraph.pages, pageIndex, history]);

  const activePageSceneTag = useMemo(() => {
    if (!resolvedCurrentPage) return "night-desk";
    if (pageIndex > 0 && history[pageIndex - 1]?.nextSceneTag) {
      return history[pageIndex - 1].nextSceneTag;
    }
    return toCanonicalSceneTag(resolvedCurrentPage.sceneTag);
  }, [resolvedCurrentPage, pageIndex, history]);

  const handleChoose = useCallback(
    (choice: StoryChoice) => {
      const currentPage = resolvedCurrentPage;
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

      const chosenScene = toCanonicalSceneTag(
        choice.nextSceneTag || currentPage.sceneTag,
      );

      const record: ChoiceRecord = {
        pageIndex,
        pageTitle: currentPage.title,
        stage: currentPage.stage,
        sceneTag: activePageSceneTag,
        nextSceneTag: chosenScene,
        choiceId: choice.id,
        label: choice.label,
        stance: choice.stance,
        consequence: choice.consequence,
        kanshanRoast: choice.kanshanRoast,
        roastMood: choice.roastMood,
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
          storyGraph.parallelEcho?.kanshanGentleLine ||
            reached.kanshanNote ||
            activePack.spectrum.kanshanInsight,
        );
        setCodex(
          recordEndingRun({
            topicId: activePack.topic.id,
            topicTitle: activePack.topic.title,
            openingLine: userOpeningLine || activePack.topic.subtitle,
            archetypeId: profile.archetype.id,
            archetypeName: profile.archetype.name,
            endingId: reached.id,
            endingTitle: reached.title,
            endingStance: reached.stance,
          }),
        );
        setAct("ending");

        void generateClosingReflection({
          topicId: activePack.topic.id,
          dilemmaText: userOpeningLine,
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
          }
        });
      }
    },
    [
      storyGraph,
      resolvedCurrentPage,
      pageIndex,
      stamps,
      activePack,
      activePageSceneTag,
      history,
      userOpeningLine,
      flippedEventIds,
      profile.archetype.id,
      profile.archetype.name,
    ],
  );

  const currentReplayPayload: ReplayPayload = useMemo(() => {
    const bestQuote =
      ending.citedEvents[0]?.quote ||
      history[history.length - 1]?.primaryEvent.quote ||
      activePack.events[0]?.quote ||
      "以为换条路是上岸，其实是找到了自己愿意承担代价的节律。";

    const gentle =
      storyGraph.parallelEcho?.kanshanGentleLine ||
      closingReflection ||
      activePack.spectrum.kanshanInsight;

    return {
      v: 1,
      topicId: activePack.topic.id,
      topicTitle: activePack.topic.title,
      dilemma: userOpeningLine || activePack.topic.subtitle,
      openingLine: userOpeningLine || activePack.topic.subtitle,
      stageLabel: activePack.topic.title,
      endingTitle: ending.title,
      endingStance: ending.stance,
      closingQuote: bestQuote,
      kanshanReflection: closingReflection || gentle,
      kanshanGentleLine: gentle,
      chosenSceneTags: history.map((h) => h.nextSceneTag),
      chosenQuotes: history.map((h) => ({
        quote: h.primaryEvent.quote,
        authorName: ensureEventAuthorDisplay(h.primaryEvent),
        votes: h.primaryEvent.votes,
        stage: h.stage,
      })),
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
        authorName: ensureEventAuthorDisplay(h.primaryEvent),
        authorBadge: h.primaryEvent.authorBadge,
        sourceUrl: h.primaryEvent.sourceUrl,
        votes: h.primaryEvent.votes,
        sentiment: h.primaryEvent.sentiment,
        stance: h.stance,
        sceneTag: h.nextSceneTag,
      })),
    };
  }, [
    activePack,
    userOpeningLine,
    ending,
    storyGraph.parallelEcho,
    closingReflection,
    stamps,
    history,
  ]);

  const openLedgerFrom = useCallback(
    (from: ActPhase) => {
      setReturnPhaseFromLedger(from);
      setAct("ledger");
    },
    [],
  );

  return (
    <div className="cinema-app-shell">
      {/* Dedicated #replay=... Zero-Storage Theater View */}
      {act === "replay-theater" && theaterReplay && (
        <div
          style={{
            minHeight: "100vh",
            padding: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div className="studio-modal-card ink-bloom-enter" style={{ maxWidth: 980 }}>
            <VideoStudioCore
              replay={theaterReplay}
              isStandaloneTheater
              onStartOwnBook={handleResetToCover}
            />
          </div>
        </div>
      )}

      {/* Module 0: Direction D Shinkai Split-Screen Prologue */}
      {act === "opening" && (
        <OpeningSpread
          topics={topics}
          selectedTopicId={selectedTopicId}
          gender={gender}
          codexCount={codex.unlockedArchetypeIds.length}
          onSelectGender={setGender}
          onSelectTopic={setSelectedTopicId}
          onStartQuiz={() => setAct("quiz")}
          onOpenCodex={() => setCodexOpen(true)}
          onOpenLedger={() => openLedgerFrom("opening")}
          onStartJourney={(text, prefId) => void handleStartJourney(text, prefId)}
          isStarting={isStarting}
          character={character}
          onToggleCharacter={() => setUseAltCharacter((v) => !v)}
          soundMuted={soundMutedState}
          onToggleSound={handleToggleSound}
          auth={auth}
        />
      )}

      {/* Module 1: 5-Question Decision Personality Quiz + Archetype Reveal */}
      {act === "quiz" && (
        <PersonalityQuizStage
          topics={topics}
          gender={gender}
          isStarting={isStarting}
          onCompleteAndLaunch={(computedProfile, dilemmaText, topicId) => {
            setProfile(computedProfile);
            setCodex(recordArchetypeUnlock(computedProfile.archetype.id));
            void handleStartJourney(dilemmaText, topicId);
          }}
          onBackToPrologue={handleResetToCover}
        />
      )}

      {/* Module 2: Personality x Real Zhihu 5-Year Forecast & Survivor-Bias Bet */}
      {act === "bet" && (
        <SurvivorBetCard
          pack={activePack}
          userOpeningLine={userOpeningLine}
          gender={gender}
          profile={profile}
          onEnterStory={() => setAct("story")}
          onBack={() => setAct("quiz")}
        />
      )}

      {/* Module 3: Direction D Full-Bleed Split-Screen 4-Act Cinema Stage */}
      {act === "story" && resolvedCurrentPage && (
        <StorySpread
          pack={activePack}
          topicTitle={activePack.topic.title}
          userOpeningLine={userOpeningLine}
          sourceNotice={sourceNotice}
          gender={gender}
          page={resolvedCurrentPage}
          activeSceneTag={activePageSceneTag}
          totalPages={storyGraph.pages.length}
          stamps={stamps}
          lastDelta={lastDelta}
          pulseTick={pulseTick}
          history={history}
          character={character}
          useAltCharacter={useAltCharacter}
          onChoose={handleChoose}
          onRecordFlip={handleRecordFlip}
          onOpenParallelChat={() => setParallelChatOpen(true)}
          onOpenLedger={() => openLedgerFrom("story")}
          onResetToCover={handleResetToCover}
        />
      )}

      {/* Module 5: Direction C Archive Desk — Free-Browsing Zhihu Real-Life Ledger Hall */}
      {act === "ledger" && (
        <LedgerHallView
          topics={topics}
          initialPack={activePack}
          onBack={() => setAct(returnPhaseFromLedger)}
          onPlayFromStory={(topicId, prompt) => void handleStartJourney(prompt, topicId)}
        />
      )}

      {/* Module 6: 4-Tab Cinema Ending Archive + 9:16 Poster + Codex + Rewind */}
      {act === "ending" && (
        <ScrapbookEnding
          pack={activePack}
          userOpeningLine={userOpeningLine}
          gender={gender}
          profile={profile}
          codex={codex}
          ending={ending}
          parallelEcho={storyGraph.parallelEcho}
          stamps={stamps}
          history={history}
          closingReflection={closingReflection}
          character={character}
          useAltCharacter={useAltCharacter}
          onOpenVideoStudio={() => setStudioOpen(true)}
          onOpenParallelChat={() => setParallelChatOpen(true)}
          onOpenLedger={() => openLedgerFrom("ending")}
          onOpenCodex={() => setCodexOpen(true)}
          onRewindToPage={handleRewindToPage}
          onRestart={handleResetToCover}
        />
      )}

      {/* Module 4 Modal: Direction C Midnight Desk — Multi-Turn Chat with 3-Years-Later Parallel Self */}
      {parallelChatOpen && (
        <ParallelSelfChatModal
          pack={activePack}
          gender={gender}
          userOpeningLine={userOpeningLine || activePack.topic.subtitle}
          chosenStance={ending.stance || history[history.length - 1]?.stance || "go"}
          profile={profile}
          onClose={() => setParallelChatOpen(false)}
        />
      )}

      {/* Persistent Archive Codex Modal */}
      {codexOpen && (
        <CodexDrawer
          codex={codex}
          onClose={() => setCodexOpen(false)}
          onQuickLaunchTopic={(topicId, prompt) => void handleStartJourney(prompt, topicId)}
        />
      )}

      {/* 16s Remotion Musical Short Film Modal */}
      {studioOpen && (
        <VideoStudioModal
          replay={currentReplayPayload}
          onClose={() => setStudioOpen(false)}
        />
      )}
    </div>
  );
};

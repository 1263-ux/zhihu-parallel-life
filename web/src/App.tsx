import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FateEncounterModal } from "./components/FateEncounterModal";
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
  buildFiveYearForecast,
  DECISION_ARCHETYPES,
  deriveProfileFromJourney,
  type PersonalityProfile,
} from "./components/v7/personalityEngine";
import {
  IconArchive,
  IconCompass,
  IconRewind,
  IconSound,
} from "./components/v7/LineIcons";
import { PersonalityQuizStage } from "./components/v7/PersonalityQuizStage";
import { exportCinemaPosterPng } from "./components/v7/posterExporter";
import { getActiveCharacter } from "./config/character";
import { FALLBACK_PACKS, FALLBACK_TOPICS_LIST } from "./data/fallbackPacks";
import {
  analyzeDilemma,
  fetchAuthStatus,
  fetchTopicPack,
  fetchTopicsList,
  generateClosingReflection,
  generatePersonalizedStory,
  logoutZhihuAuth,
} from "./lib/api";
import {
  ensureArtInventory,
  type ProtagonistGender,
  resolveHeroSplitImage,
  resolvePaperTextureFile,
  toCanonicalSceneTag,
} from "./lib/artRegistry";
import {
  type BlackSwanSpec,
  drawAutoFateCard,
  drawManualFateCard,
  evaluateUnlockedCodexIds,
  getRemainingFateCardCount,
  loadUnlockedCodex,
  SIX_CODEX_ENDINGS,
  unlockCodexEnding,
} from "./lib/parallelWorlds";
import {
  isSoundMuted,
  playFateCardDealSound,
  playPageFlipSound,
  setSoundMuted,
} from "./lib/soundEngine";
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
  const [actSnapshots, setActSnapshots] = useState<StampValues[]>([]);
  const [unlockedCodexIds, setUnlockedCodexIds] = useState<string[]>(() =>
    loadUnlockedCodex("bigtech-to-phd"),
  );
  const [activeBlackSwan, setActiveBlackSwan] = useState<BlackSwanSpec | null>(null);
  const [drawnFateCardIds, setDrawnFateCardIds] = useState<string[]>([]);
  const [fateCardEcho, setFateCardEcho] = useState<{
    badge: string;
    kanshanLine: string;
  } | null>(null);
  const [survivedBlackSwan, setSurvivedBlackSwan] = useState(false);
  const [usedTimeRewind, setUsedTimeRewind] = useState(false);

  const [ending, setEnding] = useState<StoryEnding>(
    FALLBACK_PACKS["bigtech-to-phd"].story.endings[0],
  );
  const [closingReflection, setClosingReflection] = useState<string>("");
  const [studioOpen, setStudioOpen] = useState(false);

  // v7 Expansion Modules State (Gender, Personality Quiz, 5-Year Forecast, Parallel-Self Chat, Ledger Hall, Archetype Codex)
  const [gender, setGender] = useState<ProtagonistGender>(() => {
    try {
      const saved = window.localStorage.getItem("zhpl_gender");
      return saved === "he" ? "he" : "she";
    } catch {
      return "she";
    }
  });
  const [profile, setProfile] = useState<PersonalityProfile>(DEFAULT_PROFILE);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [v7Codex, setV7Codex] = useState<ParallelCodexState>(() => loadCodex());
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [codexDrawerOpen, setCodexDrawerOpen] = useState(false);
  const [ledgerReturnAct, setLedgerReturnAct] = useState<ActPhase>("opening");

  const handleSetGender = useCallback((next: ProtagonistGender) => {
    setGender(next);
    try {
      window.localStorage.setItem("zhpl_gender", next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleToggleGender = useCallback(() => {
    setGender((prev) => {
      const next = prev === "she" ? "he" : "she";
      try {
        window.localStorage.setItem("zhpl_gender", next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  // Sync art/stroke inventory, topics list, and optional auth status on mount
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
    setChatModalOpen(false);
    setTheaterReplay(null);
    setAct("opening");
  }, []);

  const handleLogoutZhihu = useCallback(async () => {
    const next = await logoutZhihuAuth();
    setAuth(next);
    void fetchAuthStatus().then(setAuth);
  }, []);

  const handleStartJourney = useCallback(
    async (rawOpeningLine: string, preferredTopicId?: string, goToBet = false) => {
      setIsStarting(true);
      try {
        const adaptiveOpts = {
          gender,
          userOpeningLine: rawOpeningLine,
          personalityProfile: {
            archetypeName: profile.archetype.name,
            genes: { ...profile.genes },
          },
        };
        const dilemmaRes = await analyzeDilemma(rawOpeningLine, preferredTopicId, adaptiveOpts);
        const pack = await fetchTopicPack(dilemmaRes.topicId);
        const storyRes = await generatePersonalizedStory(
          dilemmaRes.topicId,
          rawOpeningLine,
          dilemmaRes.persona,
          pack,
          adaptiveOpts,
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
        setSourceNotice(
          (dilemmaRes as { sourceNotice?: string }).sourceNotice || storyRes.sourceNotice,
        );
        setActivePack(pack);
        setStoryGraph(enrichedStory);
        setPersona(dilemmaRes.persona);

        setPageIndex(0);
        setStamps(initStamps);
        setActSnapshots([initStamps]);
        setLastDelta(null);
        setPulseTick(0);
        setHistory([]);
        setFlippedEventIds([]);
        setUnlockedCodexIds(loadUnlockedCodex(dilemmaRes.topicId));
        setActiveBlackSwan(null);
        setDrawnFateCardIds([]);
        setFateCardEcho(null);
        setSurvivedBlackSwan(false);
        setUsedTimeRewind(false);
        setAct(goToBet ? "bet" : "story");
      } finally {
        setIsStarting(false);
      }
    },
    [gender, profile],
  );

  const handleQuizCompleteAndLaunch = useCallback(
    (measuredProfile: PersonalityProfile, dilemmaText: string, topicId?: string) => {
      setProfile(measuredProfile);
      setQuizCompleted(true);
      setV7Codex(recordArchetypeUnlock(measuredProfile.archetype.id));
      void handleStartJourney(dilemmaText, topicId, true);
    },
    [handleStartJourney],
  );

  const handleRecordFlip = useCallback((ids: string[]) => {
    setFlippedEventIds((prev) => Array.from(new Set([...prev, ...ids])));
  }, []);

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
        sceneTag: chosenScene,
        nextSceneTag: chosenScene,
        choiceId: choice.id,
        label: choice.label,
        stance: choice.stance,
        consequence: choice.consequence,
        kanshanRoast: choice.kanshanRoast,
        roastMood: choice.roastMood,
        primaryEvent: matchedEvent,
      };

      const nextHistory = [...history.slice(0, pageIndex), record];
      const nextSnapshots = [...actSnapshots.slice(0, pageIndex + 1), nextStamps];
      setStamps(nextStamps);
      setActSnapshots(nextSnapshots);
      setLastDelta(scaledDelta);
      setPulseTick((t) => t + 1);
      setHistory(nextHistory);

      // Keep personality profile authentically grounded in actual choices if user skipped the 5-Q quiz
      const effectiveProfile = quizCompleted
        ? profile
        : deriveProfileFromJourney({
            history: nextHistory,
            stamps: nextStamps,
            survivedBlackSwan,
            usedTimeRewind,
          });
      if (!quizCompleted) {
        setProfile(effectiveProfile);
      }

      if (pageIndex + 1 < storyGraph.pages.length) {
        const fateCard = drawAutoFateCard({
          pack: activePack,
          pageIndex,
          stamps: nextStamps,
          lastStance: choice.stance,
          drawnCardIds: drawnFateCardIds,
        });
        if (fateCard) {
          setDrawnFateCardIds((prev) => [...prev, fateCard.id]);
          setActiveBlackSwan(fateCard);
          setFateCardEcho(null);
          playFateCardDealSound(fateCard.kind);
        } else {
          setFateCardEcho(null);
        }
        setPageIndex(pageIndex + 1);
      } else {
        const reached = resolveReachedEnding(storyGraph.endings, nextHistory);
        setEnding(reached);

        const newlyUnlocked = evaluateUnlockedCodexIds({
          records: nextHistory,
          survivedBlackSwan,
          usedTimeRewind,
        });
        let latestCodex = loadUnlockedCodex(activePack.topic.id);
        for (const cid of newlyUnlocked) {
          latestCodex = unlockCodexEnding(activePack.topic.id, cid);
        }
        setUnlockedCodexIds(latestCodex);
        if (!quizCompleted) {
          recordArchetypeUnlock(effectiveProfile.archetype.id);
        }
        setV7Codex(
          recordEndingRun({
            topicId: activePack.topic.id,
            topicTitle: activePack.topic.title,
            openingLine: userOpeningLine || activePack.topic.subtitle,
            archetypeId: effectiveProfile.archetype.id,
            archetypeName: effectiveProfile.archetype.name,
            endingId: reached.id,
            endingTitle: reached.title,
            endingStance: reached.stance,
          }),
        );

        setClosingReflection(
          storyGraph.parallelEcho?.kanshanGentleLine ||
            reached.kanshanNote ||
            activePack.spectrum.kanshanInsight,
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
      actSnapshots,
      drawnFateCardIds,
      survivedBlackSwan,
      usedTimeRewind,
      profile,
      quizCompleted,
    ],
  );

  const handleRewindToAct = useCallback(
    (targetActIndex: number) => {
      if (targetActIndex < 0 || targetActIndex >= storyGraph.pages.length) return;
      playPageFlipSound();
      const restoredStamps =
        actSnapshots[targetActIndex] ??
        normalizeRuntimeStamps(storyGraph.initialStamps);
      setHistory((prev) => prev.slice(0, targetActIndex));
      setActSnapshots((prev) => prev.slice(0, targetActIndex + 1));
      setStamps(restoredStamps);
      setLastDelta(null);
      setPulseTick((t) => t + 1);
      setUsedTimeRewind(true);
      setActiveBlackSwan(null);
      setFateCardEcho(null);
      setPageIndex(targetActIndex);
      setAct("story");
    },
    [actSnapshots, storyGraph.initialStamps, storyGraph.pages.length],
  );

  const handleDrawManualFateCard = useCallback(() => {
    const lastStance = history[history.length - 1]?.stance ?? "go";
    const card = drawManualFateCard({
      pack: activePack,
      stamps,
      lastStance,
      drawnCardIds: drawnFateCardIds,
    });
    if (!card) return;
    setDrawnFateCardIds((prev) => [...prev, card.id]);
    setActiveBlackSwan(card);
    playFateCardDealSound(card.kind);
  }, [activePack, stamps, history, drawnFateCardIds]);

  const remainingFateCards = useMemo(
    () => getRemainingFateCardCount(activePack, drawnFateCardIds),
    [activePack, drawnFateCardIds],
  );

  const handleResolveBlackSwan = useCallback(
    (optionIdx: 0 | 1) => {
      if (!activeBlackSwan) return;
      const opt = activeBlackSwan.options[optionIdx];
      setStamps((prev) => ({
        savings: clampStamp(prev.savings + opt.delta.savings),
        passion: clampStamp(prev.passion + opt.delta.passion),
        timeline: clampStamp(prev.timeline + opt.delta.timeline),
        fallback: clampStamp(prev.fallback + opt.delta.fallback),
      }));
      setLastDelta(opt.delta);
      setPulseTick((t) => t + 1);
      if (activeBlackSwan.kind === "crisis" && optionIdx === 0) {
        setSurvivedBlackSwan(true);
      }
      setFateCardEcho({
        badge: `${activeBlackSwan.badgeLabel.split("·")[0].trim()} · ${opt.shortStamp.replace(/[←→\s]/g, "")}`,
        kanshanLine: opt.kanshanLine,
      });
      setActiveBlackSwan(null);
    },
    [activeBlackSwan],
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

    const firstUnlockedBadge = SIX_CODEX_ENDINGS.find((c) =>
      unlockedCodexIds.includes(c.codexId),
    )?.title;

    return {
      v: 1,
      topicId: activePack.topic.id,
      topicTitle: activePack.topic.title,
      dilemma: userOpeningLine || activePack.topic.subtitle,
      openingLine: userOpeningLine || activePack.topic.subtitle,
      stageLabel: activePack.topic.title,
      archetypeName: profile.archetype.name,
      endingBadgeTitle: firstUnlockedBadge,
      gender,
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
    profile.archetype.name,
    unlockedCodexIds,
    gender,
  ]);

  const handleOpenLedger = useCallback(
    (returnTo: ActPhase) => {
      setLedgerReturnAct(returnTo);
      setAct("ledger");
    },
    [],
  );

  const handleExportV7Poster = useCallback(async () => {
    const ev =
      ending.citedEvents[0] ||
      history[history.length - 1]?.primaryEvent ||
      activePack.events[0];
    const forecast = buildFiveYearForecast(activePack, profile.genes);
    await exportCinemaPosterPng({
      heroImageUrl: `./art/v7/archetypes/${profile.archetype.id}.jpg`,
      topicTitle: activePack.topic.title,
      openingLine: userOpeningLine || activePack.topic.subtitle,
      endingTitle: ending.title,
      endingSummary: ending.subtitle || ending.narrative,
      parallelInsight:
        closingReflection ||
        storyGraph.parallelEcho?.kanshanGentleLine ||
        activePack.spectrum.kanshanInsight,
      realQuote: ev?.quote || currentReplayPayload.closingQuote,
      realQuoteMeta: ev
        ? `@${ensureEventAuthorDisplay(ev)} · ${ev.votes} 赞同 · ${ev.stage}`
        : "知乎真实亲历原话",
      profile,
      forecast,
    });
  }, [
    ending,
    history,
    activePack,
    profile,
    gender,
    userOpeningLine,
    closingReflection,
    storyGraph.parallelEcho,
    currentReplayPayload.closingQuote,
  ]);

  const isFullBleedStage = act === "quiz" || act === "bet" || act === "ledger";
  const latestChosenStance =
    history[history.length - 1]?.stance ?? ending.stance ?? "go";

  return (
    <div className={`storybook-root ${isFullBleedStage ? "is-full-bleed" : ""}`}>
      {paperTexUrl && !isFullBleedStage && (
        <div
          className="paper-grain-layer"
          style={{ backgroundImage: `url(${paperTexUrl})` }}
        />
      )}

      {/* Full-Bleed Expansion Stages (Quiz / 5-Year Forecast / Ledger Hall) */}
      {act === "quiz" && (
        <PersonalityQuizStage
          topics={topics}
          gender={gender}
          onSelectGender={handleSetGender}
          isStarting={isStarting}
          onCompleteAndLaunch={handleQuizCompleteAndLaunch}
          onBackToPrologue={handleResetToCover}
        />
      )}

      {act === "bet" && (
        <SurvivorBetCard
          pack={activePack}
          userOpeningLine={userOpeningLine || activePack.topic.subtitle}
          gender={gender}
          onSelectGender={handleSetGender}
          profile={profile}
          onEnterStory={() => setAct("story")}
          onBack={() => setAct(history.length > 0 ? "story" : "opening")}
        />
      )}

      {act === "ledger" && (
        <LedgerHallView
          topics={topics}
          initialPack={activePack}
          onBack={() => setAct(ledgerReturnAct)}
          onPlayFromStory={(tid, txt) => void handleStartJourney(txt, tid)}
        />
      )}

      {!isFullBleedStage && (
        <div className="storybook-container">
          {/* Global Top Bar — completely hidden on Act 0 Zero-Chrome Cover */}
          {act !== "opening" && (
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
                {act !== "replay-theater" && (
                  <button
                    type="button"
                    onClick={handleResetToCover}
                    className="ghost-pill-btn topbar-home-dup"
                    style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                  >
                    <IconRewind size={13} />
                    <span>回到扉页</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleOpenLedger(act)}
                  className="ghost-pill-btn"
                  data-testid="topbar-ledger-btn"
                  style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                >
                  <IconArchive size={13} />
                  <span>账本馆</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCodexDrawerOpen(true)}
                  className="ghost-pill-btn"
                  data-testid="topbar-codex-btn"
                  style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                >
                  <IconCompass size={13} />
                  <span>人格档案</span>
                </button>

                <div
                  className="v6-gender-pill"
                  data-testid="topbar-gender-toggle"
                  role="group"
                  aria-label="切换男女主角视角"
                  style={{ padding: 2 }}
                >
                  <button
                    type="button"
                    className={`v6-gender-btn ${gender === "she" ? "is-active" : ""}`}
                    onClick={() => handleSetGender("she")}
                    style={{ padding: "3px 9px", fontSize: 11.5 }}
                  >
                    女主 · 她
                  </button>
                  <button
                    type="button"
                    className={`v6-gender-btn ${gender === "he" ? "is-active" : ""}`}
                    onClick={() => handleSetGender("he")}
                    style={{ padding: "3px 9px", fontSize: 11.5 }}
                  >
                    男主 · 他
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleToggleSound}
                  className="ghost-pill-btn"
                  data-testid="topbar-sound-toggle"
                  title={soundMutedState ? "开启纸笔轻音" : "静音"}
                  style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                >
                  <IconSound size={13} muted={soundMutedState} />
                  <span>{soundMutedState ? "静音" : "轻音"}</span>
                </button>
              </div>
            </header>
          )}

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

          {/* Act 0: Zero-Chrome Minimalist Opening Spread + Expansion Ribbon */}
          {act === "opening" && (
            <OpeningSpread
              topics={topics}
              selectedTopicId={selectedTopicId}
              onSelectTopic={setSelectedTopicId}
              onStartJourney={(text, prefId) => void handleStartJourney(text, prefId)}
              isStarting={isStarting}
              character={character}
              onToggleCharacter={() => setUseAltCharacter((v) => !v)}
              soundMuted={soundMutedState}
              onToggleSound={handleToggleSound}
              auth={auth}
              onLogoutZhihu={() => void handleLogoutZhihu()}
              gender={gender}
              onToggleGender={handleToggleGender}
              onSelectGender={handleSetGender}
              onOpenQuiz={() => setAct("quiz")}
              onOpenLedger={() => handleOpenLedger("opening")}
              onOpenCodexDrawer={() => setCodexDrawerOpen(true)}
            />
          )}

          {/* Act 1: Cold/Warm Dual-Screen Parallel Life + Draggable Fate Divider */}
          {act === "story" && resolvedCurrentPage && (
            <StorySpread
              pack={activePack}
              storyGraph={storyGraph}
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
              unlockedCodexIds={unlockedCodexIds}
              remainingFateCards={remainingFateCards}
              fateCardEcho={fateCardEcho}
              character={character}
              useAltCharacter={useAltCharacter}
              onChoose={handleChoose}
              onDrawManualCard={handleDrawManualFateCard}
              onOpenParallelChat={() => setChatModalOpen(true)}
              onOpenForecast={() => setAct("bet")}
              onRewindToAct={handleRewindToAct}
              onRecordFlip={handleRecordFlip}
            />
          )}

          {/* Reigns-Style Sudden Fate Tarot Card Overlay (⚡黑天鹅 / ✨命运奇遇 / 📮平行来信) */}
          {activeBlackSwan && (
            <FateEncounterModal
              card={activeBlackSwan}
              drawnCount={drawnFateCardIds.length}
              onResolve={handleResolveBlackSwan}
            />
          )}

          {/* Act 2: Dual-World Same-Day Poster + 6-Ending Codex + Scrapbook */}
          {act === "ending" && (
            <ScrapbookEnding
              pack={activePack}
              storyGraph={storyGraph}
              userOpeningLine={userOpeningLine}
              ending={ending}
              parallelEcho={storyGraph.parallelEcho}
              stamps={stamps}
              history={history}
              unlockedCodexIds={unlockedCodexIds}
              gender={gender}
              profile={profile}
              replayPayload={currentReplayPayload}
              onRewindToAct={handleRewindToAct}
              closingReflection={closingReflection}
              character={character}
              useAltCharacter={useAltCharacter}
              onOpenVideoStudio={() => setStudioOpen(true)}
              onOpenParallelChat={() => setChatModalOpen(true)}
              onOpenLedger={() => handleOpenLedger("ending")}
              onExportV7Poster={handleExportV7Poster}
              onRestart={handleResetToCover}
            />
          )}

          {/* Act 3: Musical Choice-Stitched 16s Short Film Modal */}
          {studioOpen && (
            <VideoStudioModal
              replay={currentReplayPayload}
              onClose={() => setStudioOpen(false)}
            />
          )}
        </div>
      )}

      {/* Module 4: Multi-Turn AI Chat with 3-Years-Later Parallel Self */}
      {chatModalOpen && (
        <ParallelSelfChatModal
          pack={activePack}
          gender={gender}
          userOpeningLine={userOpeningLine || activePack.topic.subtitle}
          chosenStance={latestChosenStance}
          profile={profile}
          history={history}
          onClose={() => setChatModalOpen(false)}
        />
      )}

      {/* Module 6: 8-Archetype & Parallel Run Codex Drawer */}
      {codexDrawerOpen && (
        <CodexDrawer
          codex={v7Codex}
          onClose={() => setCodexDrawerOpen(false)}
          onQuickLaunchTopic={(tid, prompt) => void handleStartJourney(prompt, tid)}
        />
      )}
    </div>
  );
};

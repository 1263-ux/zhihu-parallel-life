export type StampValues = {
  savings: number;
  passion: number;
  timeline: number;
  fallback: number;
};

export type StampKey = keyof StampValues;

export type Stance = "go" | "stay" | "mixed";

export type StageName = "决定前" | "第1年" | "第2-3年" | "毕业/结局" | "之后" | string;

export type CardKind = "glimmer" | "crossroad" | "rainnight" | "reconcile";

export type RoastMood = "eye-roll" | "sip-tea" | "sigh" | "soften";

export type SlipStanceWeight = "go" | "stay" | "bridge";

export type V5SceneTag =
  | "cover-ginkgo"
  | "night-desk"
  | "pack-box"
  | "lab-lamp"
  | "rain-convenience"
  | "train-sunset"
  | "morning-window";

export interface StrokeItemSchema {
  id: string;
  pass: 1 | 2 | 3 | number;
  width: number;
  opacity?: number;
  color?: string;
  poseOnly?: null | 0 | 1;
  dSeeds: [string, string, string] | string[];
  tipPoints: Array<[number, number]>;
}

export interface SceneStrokePack {
  sceneTag: string;
  viewBox: string;
  washFile: string;
  strokes: StrokeItemSchema[];
}

export interface VerifiedEvent {
  eventId: string;
  topicId?: string;
  topicTitle?: string;
  contentId: string;
  sourceUrl: string;
  authorName: string;
  authorBadge: string;
  votes: number;
  stage: StageName;
  stance: Stance;
  sentiment: "positive" | "neutral" | "negative";
  kind: "experience" | "opinion";
  title: string;
  quote: string;
  questionTitle?: string;
  yearBucket?: "y0" | "y1" | "y3" | "y5" | string;
  geneAffinity?: Array<"leap" | "anchor" | "endurance" | "regret" | string>;
}

export interface Persona {
  stageLabel: string;
  coreTension: string;
  concernTags: string[];
  openingReflection: string;
  initialStamps: StampValues;
}

export interface StoryChoice {
  id: string;
  label: string;
  subtext?: string;
  stance: Stance;
  stampDelta: StampValues;
  citedEventIds?: string[];
  consequence?: string;
  /** v5: 22-42 char warm-snarky Liu Kanshan instant reaction */
  kanshanRoast?: string;
  /** v5: Liu Kanshan sticker mood */
  roastMood?: RoastMood;
  /** v5: Choice-routed human protagonist scene for next page & short film */
  nextSceneTag?: V5SceneTag | string;
}

export interface DecisionSlip {
  id: string;
  tag: string;
  label: string;
  surfacePromise: string;
  xrayNote: string;
  stanceWeight: SlipStanceWeight;
  previewSceneTag: V5SceneTag | string;
  hoverWhisper: string;
  hoverMood: RoastMood;
  stampDelta: StampValues;
  citedEventId: string;
  citedEvent?: VerifiedEvent;
}

export interface StayBranchPage {
  title: string;
  sceneTag: string;
  v5SceneTag?: V5SceneTag | string;
  narrative: string;
  kanshanComment: string;
  citedEventIds: string[];
  citedEvents: VerifiedEvent[];
  choices: [StoryChoice, StoryChoice];
  slips?: DecisionSlip[];
}

export interface StoryPage {
  pageIndex: number;
  id: string;
  stage: string;
  title: string;
  cardKind: CardKind;
  sceneTag: string;
  v5SceneTag?: V5SceneTag | string;
  narrative: string;
  kanshanComment: string;
  citedEventIds: string[];
  citedEvents: VerifiedEvent[];
  choices: [StoryChoice, StoryChoice];
  slips?: DecisionSlip[];
  stayBranch?: StayBranchPage;
  realitySlice?: {
    kind: "wechat" | "sms-bill" | "email" | "memo" | string;
    sender: string;
    timestamp: string;
    body: string;
  };
  parallelGhostLine?: string;
  clashVoices?: {
    highVoteSurvivor?: VerifiedEvent | null;
    silentWhisper?: VerifiedEvent | null;
  };
}

export interface StoryEnding {
  id: string;
  stance: Stance;
  title: string;
  subtitle?: string;
  narrative: string;
  sceneTag: string;
  citedEventIds: string[];
  citedEvents: VerifiedEvent[];
  kanshanNote?: string;
}

export interface ParallelEcho {
  title: string;
  insight: string;
  goEvent: VerifiedEvent;
  stayEvent: VerifiedEvent;
  kanshanGentleLine: string;
}

export interface StoryGraph {
  version?: string;
  userOpeningLine?: string;
  initialStamps: StampValues;
  pages: StoryPage[];
  endings: StoryEnding[];
  parallelEcho?: ParallelEcho;
  corpusStats?: {
    rawAnswersCount: number;
    verifiedEventsCount: number;
    highVoteCount: number;
    silentMajorityCount: number;
  };
  fiveYearBaseline?: {
    goCurve: number[];
    stayCurve: number[];
  };
  fiveYearForecast?: {
    years: string[];
    goCurve: number[];
    stayCurve: number[];
    dominantGene?: string;
    archetypeName?: string;
  };
}

export interface SpectrumPoint {
  eventId: string;
  title: string;
  quote: string;
  authorName: string;
  authorBadge: string;
  votes: number;
  stance: Stance;
  stage: string;
  sourceUrl: string;
  tier: "survivor" | "mid" | "whisper";
}

export interface VoiceSpectrumData {
  topicId: string;
  totalEvents: number;
  medianVotes: number;
  maxVotes: number;
  minVotes: number;
  whisperCount: number;
  survivorCount: number;
  stanceCounts: {
    go: number;
    stay: number;
    mixed: number;
  };
  kanshanInsight: string;
  methodologyNote: string;
  points: SpectrumPoint[];
}

export interface ScorecardData {
  topicId: string;
  tier?: "flagship" | "light" | "showcase";
  passedAll?: boolean;
  gates?: {
    G0?: { passed: boolean; corpusCount?: number; distinctQuestions?: number; minVotes?: number; maxVotes?: number };
    G1?: { passed: boolean; verifiedEvents?: number; passRate?: number; stagesCovered?: number; goRatio?: number; stayRatio?: number };
    G2?: { passed: boolean; pages?: number; reachableEndings?: number; judgeViolations?: number };
    G3?: { passed: boolean; cleanUrls?: boolean; nonImpersonation?: boolean };
  };
  summary?: string;
}

export interface TopicSummary {
  id: string;
  title: string;
  subtitle: string;
  tier: "flagship" | "light" | "showcase";
  playable: boolean;
  tags: string[];
  stances?: {
    go: string;
    stay: string;
  };
  sceneTags?: string[];
  sampleDilemmas?: string[];
  eventCount?: number;
  scorecard?: ScorecardData;
}

export interface TopicPack {
  topic: TopicSummary;
  events: VerifiedEvent[];
  story: StoryGraph;
  spectrum: VoiceSpectrumData;
  assets?: Record<string, string>;
  scorecard?: ScorecardData;
}

export interface JudgeReport {
  passed: boolean;
  autoHealed?: boolean;
  healedFields?: string[];
  checkedEventIds?: number;
  validEventIds?: number;
  toneCheck?: string;
  violations?: string[];
}

export interface DilemmaResponse {
  topicId: string;
  matchedTopicTitle: string;
  confidence: number;
  persona: Persona;
  mode: "llm" | "fallback";
  provider?: string;
  cached?: boolean;
  latencyMs?: number;
}

export interface StoryResponse {
  topicId: string;
  story: StoryGraph;
  judge: JudgeReport;
  mode: "llm" | "fallback";
  provider?: string;
  cached?: boolean;
  latencyMs?: number;
  sourceMode?: "curated-pack" | "live-zhihu-search" | "closest-pack-fallback";
  sourceNotice?: string;
  userOpeningLine?: string;
  parallelEcho?: ParallelEcho;
}

export interface ChoiceRecord {
  pageIndex: number;
  pageTitle: string;
  stage: string;
  sceneTag: string;
  nextSceneTag: string;
  choiceId: string;
  label: string;
  stance: Stance;
  consequence?: string;
  kanshanRoast?: string;
  roastMood?: RoastMood;
  primaryEvent: VerifiedEvent;
}

export interface ClosingResponse {
  topicId: string;
  endingId: string;
  closingReflection: string;
  spectrumSummary?: string;
  highlightedQuotes?: VerifiedEvent[];
  mode: "llm" | "fallback";
  provider?: string;
  cached?: boolean;
  latencyMs?: number;
}

export interface MentorResponse {
  topicId: string;
  stance: Stance | "all";
  answer: string;
  disclaimer: string;
  citations: VerifiedEvent[];
  mode: "llm" | "fallback";
  provider?: string;
  cached?: boolean;
  latencyMs?: number;
}

export interface AuthMeResponse {
  enabled: boolean;
  authenticated: boolean;
  user: null | {
    uid: string;
    hashId?: string;
    fullname: string;
    headline?: string;
    avatarUrl?: string;
  };
}

export interface ReplayCardBeat {
  stage: string;
  pageTitle: string;
  choiceLabel: string;
  eventTitle: string;
  quote: string;
  authorName: string;
  authorBadge?: string;
  sourceUrl?: string;
  votes: number;
  sentiment: "positive" | "neutral" | "negative";
  stance: Stance;
  sceneTag: string;
}

export interface ReplayPayload {
  v: 1;
  topicId: string;
  topicTitle: string;
  dilemma: string;
  openingLine?: string;
  stageLabel: string;
  archetypeName?: string;
  endingBadgeTitle?: string;
  gender?: "he" | "she";
  endingTitle: string;
  endingStance: Stance;
  closingQuote: string;
  kanshanReflection: string;
  kanshanGentleLine?: string;
  chosenSceneTags?: string[];
  chosenQuotes?: Array<{
    quote: string;
    authorName: string;
    votes: number;
    stage: string;
  }>;
  stamps: StampValues;
  spectrumStats: {
    total: number;
    medianVotes: number;
    maxVotes: number;
    whisperCount: number;
  };
  cards: ReplayCardBeat[];
}

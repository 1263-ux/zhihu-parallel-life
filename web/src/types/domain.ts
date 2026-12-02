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

export interface VerifiedEvent {
  eventId: string;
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
}

export interface StoryPage {
  pageIndex: number;
  id: string;
  stage: string;
  title: string;
  cardKind: CardKind;
  sceneTag: string;
  narrative: string;
  kanshanComment: string;
  citedEventIds: string[];
  citedEvents: VerifiedEvent[];
  choices: [StoryChoice, StoryChoice];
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

export interface StoryGraph {
  initialStamps: StampValues;
  pages: StoryPage[];
  endings: StoryEnding[];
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
  whisperCount: number; // votes <= 15
  survivorCount: number; // votes >= 100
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
}

export interface ChoiceRecord {
  pageIndex: number;
  pageTitle: string;
  stage: string;
  sceneTag: string;
  choiceId: string;
  label: string;
  stance: Stance;
  consequence?: string;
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
  stageLabel: string;
  endingTitle: string;
  endingStance: Stance;
  closingQuote: string;
  kanshanReflection: string;
  stamps: StampValues;
  spectrumStats: {
    total: number;
    medianVotes: number;
    maxVotes: number;
    whisperCount: number;
  };
  cards: ReplayCardBeat[];
}

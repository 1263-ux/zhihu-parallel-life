import { toCanonicalSceneTag } from "./artRegistry";
import {
  EXTRA_PARALLEL_TICKERS,
  buildExtraTopicFateDeck,
} from "./topicFateDecks";
import type {
  ChoiceRecord,
  StampKey,
  StampValues,
  Stance,
  StoryChoice,
  StoryEnding,
  StoryGraph,
  TopicPack,
  VerifiedEvent,
} from "../types/domain";

export interface ParallelSideSpec {
  side: "stay" | "go";
  badge: string;
  worldTitle: string;
  shortStatus: string;
  sceneTag: string;
  choice: StoryChoice;
  quote: VerifiedEvent;
  quoteRoleLabel: string;
  isHighVote: boolean;
}

export interface ParallelActBundle {
  pageIndex: number;
  stage: string;
  yearLabel: string;
  staySide: ParallelSideSpec;
  goSide: ParallelSideSpec;
  parallelTicker: {
    stayBeat: string;
    goBeat: string;
  };
}

export type FateCardKind = "crisis" | "windfall" | "echo_letter";

export interface FateCardOption {
  id: string;
  swipeDir: "right" | "left";
  shortStamp: string;
  label: string;
  subtext: string;
  delta: StampValues;
  kanshanLine: string;
}

export interface BlackSwanSpec {
  id: string;
  kind: FateCardKind;
  badgeLabel: string;
  tarotNumeral: string;
  sceneTag: string;
  triggeredStamp: StampKey;
  stampName: string;
  title: string;
  description: string;
  quote: VerifiedEvent;
  options: [FateCardOption, FateCardOption];
}

export interface CodexEndingMeta {
  codexId: string;
  badge: string;
  title: string;
  unlockHint: string;
  tint: "gold" | "blue" | "sage" | "terra";
}

export const SIX_CODEX_ENDINGS: CodexEndingMeta[] = [
  {
    codexId: "codex-go-pioneer",
    badge: "壹 · 旷野破局",
    title: "窄门里的追光人",
    unlockHint: "四幕中至少 3 次拉向右侧「出发世界」",
    tint: "gold",
  },
  {
    codexId: "codex-stay-anchor",
    badge: "贰 · 深水守城",
    title: "握紧余粮的掌舵者",
    unlockHint: "四幕中至少 3 次拉向左侧「留守世界」",
    tint: "blue",
  },
  {
    codexId: "codex-balanced-bridge",
    badge: "叁 · 冷暖双栖",
    title: "进退有据的折中派",
    unlockHint: "左右世界各押注 2 次，保持筹码均衡",
    tint: "sage",
  },
  {
    codexId: "codex-black-swan-phoenix",
    badge: "肆 · 绝地翻盘",
    title: "穿过黑天鹅的风暴客",
    unlockHint: "触发「突发黑天鹅」后正面迎战并走完全程",
    tint: "terra",
  },
  {
    codexId: "codex-midway-pivot",
    badge: "伍 · 蓄力变轨",
    title: "攒够底气再出发的人",
    unlockHint: "第 1 幕先留守攒粮，中途再变轨拉向出发",
    tint: "gold",
  },
  {
    codexId: "codex-sober-survivor",
    badge: "陆 · 幸存者清零",
    title: "撕掉高赞滤镜的明白人",
    unlockHint: "使用底部「时光树回溯」改写过至少一次过去的选择",
    tint: "sage",
  },
];

const CODEX_STORAGE_PREFIX = "zhihu_parallel_codex_v6_";

export function loadUnlockedCodex(topicId: string): string[] {
  try {
    const raw = window.localStorage.getItem(`${CODEX_STORAGE_PREFIX}${topicId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function unlockCodexEnding(topicId: string, codexId: string): string[] {
  const cur = new Set(loadUnlockedCodex(topicId));
  cur.add(codexId);
  const next = Array.from(cur);
  try {
    window.localStorage.setItem(
      `${CODEX_STORAGE_PREFIX}${topicId}`,
      JSON.stringify(next),
    );
  } catch {
    // ignore storage errors
  }
  return next;
}

export function evaluateUnlockedCodexIds(params: {
  records: ChoiceRecord[];
  survivedBlackSwan: boolean;
  usedTimeRewind: boolean;
}): string[] {
  const { records, survivedBlackSwan, usedTimeRewind } = params;
  const goCount = records.filter((r) => r.stance === "go").length;
  const stayCount = records.filter((r) => r.stance === "stay").length;

  const unlocked: string[] = [];
  if (goCount >= 3) unlocked.push("codex-go-pioneer");
  else if (stayCount >= 3) unlocked.push("codex-stay-anchor");
  else unlocked.push("codex-balanced-bridge");

  if (survivedBlackSwan) {
    unlocked.push("codex-black-swan-phoenix");
  }
  if (records[0]?.stance === "stay" && records.slice(1).some((r) => r.stance === "go")) {
    unlocked.push("codex-midway-pivot");
  }
  if (usedTimeRewind) {
    unlocked.push("codex-sober-survivor");
  }
  return unlocked;
}

const PARALLEL_TICKERS: Record<
  string,
  Array<{ stayBeat: string; goBeat: string }>
> = {
  "bigtech-to-phd": [
    {
      stayBeat: "第 1 年 · 你删掉备忘录里的离职信，保住了每月准时到账的高薪",
      goBeat: "第 1 年 · 另一个你交出工牌抱起纸箱，走进未知的校园秋风",
    },
    {
      stayBeat: "第 2 年 · 你在双屏工位改第 14 版晋升 PPT（卡里多存 20 万）",
      goBeat: "第 2 年 · 另一个你在实验室改开题报告到凌晨两点（月领 3500 补助）",
    },
    {
      stayBeat: "第 3 年 · 你面对部门架构重组与 35 岁倒计时暗自盘算退路",
      goBeat: "第 3 年 · 另一个你连收三封顶会审稿拒信，盯着延毕红线失眠",
    },
    {
      stayBeat: "第 4 年 · 你手握存款安全垫准备软着陆稳态岗，偶尔想起没读的博",
      goBeat: "第 4 年 · 另一个你熬通大论文盲审破晓，即将迎来不用救火的第 5 年清晨",
    },
  ],
  "tier1-vs-hometown": [
    {
      stayBeat: "第 1 年 · 你咬牙微信转账续签合租屋，留在北上广深的牌桌上",
      goBeat: "第 1 年 · 另一个你打包退租登上返乡高铁，告别三小时晚高峰",
    },
    {
      stayBeat: "第 2 年 · 你在雨夜便利店吃热关东煮，刚拿下核心项目涨薪",
      goBeat: "第 2 年 · 另一个你住进洒满阳光的大房子，却迎面撞上月薪腰斩与催婚",
    },
    {
      stayBeat: "第 3 年 · 你看着高昂首付门槛犹豫，但行业视野与履历愈发硬气",
      goBeat: "第 3 年 · 另一个你在熟人社会的茶局里学着磨平棱角、重建边界",
    },
    {
      stayBeat: "第 4 年 · 你把父母接来大城小住，在清爽边界感里扎下了根",
      goBeat: "第 4 年 · 另一个你晚饭后在江边慢悠悠散步，赎回了属于自己的时间",
    },
  ],
  "civil-service-vs-private": [
    {
      stayBeat: "第 1 年 · 你签下高薪私企三方合同，当月缴社保交出了应届身份",
      goBeat: "第 1 年 · 另一个你死守应届生黄金门票，在自习室灯下刷穿行测申论",
    },
    {
      stayBeat: "第 2 年 · 你在互联网大厂发版拿年终奖，深夜打车回出租屋",
      goBeat: "第 2 年 · 另一个你月到手六千写迎检公文，但双边四千公积金准时入账",
    },
    {
      stayBeat: "第 3 年 · 你攒下第一桶金，却在裁员风声里开始焦虑抗风险底座",
      goBeat: "第 3 年 · 另一个你治好了失业失眠，却困在五年服务期与一眼望到头的晋升里",
    },
    {
      stayBeat: "第 4 年 · 你凭过硬市场本事给自己筑起铁饭碗，去留皆自由",
      goBeat: "第 4 年 · 另一个你周末准时关掉工作群，陪家人吃上一顿安稳热乎饭",
    },
  ],
  ...EXTRA_PARALLEL_TICKERS,
};

function pickShowdownQuotes(
  pack: TopicPack,
  stayPool: VerifiedEvent[],
  goPool: VerifiedEvent[],
  pageIndex: number,
): { stayQuote: VerifiedEvent; goQuote: VerifiedEvent } {
  const all = pack.events;
  const highSurvivors = [...all]
    .filter((e) => e.votes >= 60)
    .sort((a, b) => b.votes - a.votes);
  const lowWhispers = [...all]
    .filter((e) => e.votes <= 20)
    .sort((a, b) => a.votes - b.votes);

  // Alternate or match stance so every act displays a stark High-Vote vs Low-Vote clash!
  const goHigh =
    goPool.find((e) => e.votes >= 60) ||
    highSurvivors.find((e) => e.stance === "go") ||
    highSurvivors[pageIndex % Math.max(1, highSurvivors.length)] ||
    goPool[0] ||
    all[0];

  const stayLow =
    stayPool.find((e) => e.votes <= 20 && e.eventId !== goHigh?.eventId) ||
    lowWhispers.find((e) => e.stance === "stay" && e.eventId !== goHigh?.eventId) ||
    lowWhispers[pageIndex % Math.max(1, lowWhispers.length)] ||
    stayPool.find((e) => e.eventId !== goHigh?.eventId) ||
    all[Math.min(1, all.length - 1)];

  // On odd acts (1, 3), flip if stayPool actually has a massive high-vote warning (e.g. 1460赞 / 197赞) vs low-vote go reality!
  if (pageIndex % 2 === 1) {
    const stayHigh =
      stayPool.find((e) => e.votes >= 80) ||
      highSurvivors.find((e) => e.stance === "stay");
    const goLow =
      goPool.find((e) => e.votes <= 20 && e.eventId !== stayHigh?.eventId) ||
      lowWhispers.find((e) => e.stance !== "stay" && e.eventId !== stayHigh?.eventId);
    if (stayHigh && goLow) {
      return { stayQuote: stayHigh, goQuote: goLow };
    }
  }

  return { stayQuote: stayLow, goQuote: goHigh };
}

const TOPIC_ACT_SCENE_MAP: Record<
  string,
  Array<{ stay: string; go: string }>
> = {
  "bigtech-to-phd": [
    { stay: "night-desk", go: "pack-box" },
    { stay: "phd-a1-stay", go: "lab-lamp" },
    { stay: "phd-a2-stay", go: "phd-a2-go" },
    { stay: "phd-a3-stay", go: "phd-a3-go" },
  ],
  "tier1-vs-hometown": [
    { stay: "t1h-a0-stay", go: "train-sunset" },
    { stay: "t1h-a1-stay", go: "t1h-a1-go" },
    { stay: "rain-convenience", go: "t1h-a2-go" },
    { stay: "morning-window", go: "t1h-a3-go" },
  ],
  "civil-service-vs-private": [
    { stay: "cvp-a0-stay", go: "cvp-a0-go" },
    { stay: "cvp-a1-stay", go: "cvp-a1-go" },
    { stay: "cvp-a2-stay", go: "cvp-a2-go" },
    { stay: "cvp-a3-stay", go: "cvp-a3-go" },
  ],
  "pivot-to-ai": [
    { stay: "night-desk", go: "lab-lamp" },
    { stay: "rain-convenience", go: "pack-box" },
    { stay: "night-desk", go: "train-sunset" },
    { stay: "morning-window", go: "cover-ginkgo" },
  ],
  "study-abroad-vs-domestic": [
    { stay: "night-desk", go: "pack-box" },
    { stay: "rain-convenience", go: "lab-lamp" },
    { stay: "night-desk", go: "train-sunset" },
    { stay: "morning-window", go: "cover-ginkgo" },
  ],
  "love-vs-career": [
    { stay: "night-desk", go: "train-sunset" },
    { stay: "rain-convenience", go: "morning-window" },
    { stay: "night-desk", go: "train-sunset" },
    { stay: "morning-window", go: "cover-ginkgo" },
  ],
  "startup-vs-stable": [
    { stay: "night-desk", go: "pack-box" },
    { stay: "rain-convenience", go: "lab-lamp" },
    { stay: "night-desk", go: "morning-window" },
    { stay: "morning-window", go: "cover-ginkgo" },
  ],
  "marriage-vs-single": [
    { stay: "rain-convenience", go: "morning-window" },
    { stay: "night-desk", go: "train-sunset" },
    { stay: "rain-convenience", go: "morning-window" },
    { stay: "morning-window", go: "cover-ginkgo" },
  ],
};

export function getParallelActBundle(
  pack: TopicPack,
  story: StoryGraph,
  pageIndex: number,
): ParallelActBundle {
  const rawPage = story.pages[pageIndex] ?? story.pages[0];
  const sb = rawPage.stayBranch;

  const goChoice =
    rawPage.choices.find((c) => c.stance === "go") ?? rawPage.choices[0];
  const stayChoiceFromMain =
    rawPage.choices.find((c) => c.stance === "stay") ?? rawPage.choices[1];
  const stayChoice = sb
    ? sb.choices.find((c) => c.stance === "stay") ?? sb.choices[1] ?? stayChoiceFromMain
    : stayChoiceFromMain;

  const exactScenePair = TOPIC_ACT_SCENE_MAP[pack.topic.id]?.[pageIndex];

  const stayScene = exactScenePair
    ? toCanonicalSceneTag(exactScenePair.stay)
    : pageIndex === 0
      ? toCanonicalSceneTag(stayChoice.nextSceneTag || "night-desk")
      : toCanonicalSceneTag(sb?.v5SceneTag || sb?.sceneTag || stayChoice.nextSceneTag || "rain-convenience");

  const goScene = exactScenePair
    ? toCanonicalSceneTag(exactScenePair.go)
    : pageIndex === 0
      ? toCanonicalSceneTag(goChoice.nextSceneTag || "pack-box")
      : toCanonicalSceneTag(rawPage.v5SceneTag || goChoice.nextSceneTag || rawPage.sceneTag || "lab-lamp");

  const stayPool = sb?.citedEvents?.length ? sb.citedEvents : rawPage.citedEvents;
  const goPool = rawPage.citedEvents;
  const { stayQuote, goQuote } = pickShowdownQuotes(
    pack,
    stayPool,
    goPool,
    pageIndex,
  );

  const tickers =
    PARALLEL_TICKERS[pack.topic.id] ?? PARALLEL_TICKERS["bigtech-to-phd"];
  const parallelTicker = tickers[pageIndex] ?? tickers[0];

  const yearLabels = ["第 1 年 · 抉择夜", "第 2 年 · 初入局", "第 3 年 · 深水区", "第 4 年 · 破晓前"];

  const stayTitle = sb ? sb.title.replace(/^第[一二三四]幕\s*·\s*/, "") : "留在熟悉轨道的你";
  const goTitle = rawPage.title.replace(/^第[一二三四]幕\s*·\s*/, "");

  const stayNarrative = sb ? sb.narrative : rawPage.narrative;
  const goNarrative = rawPage.narrative;

  const stayIsHigh = stayQuote.votes >= goQuote.votes;

  const resolvedStayScene = stayScene === goScene ? "night-desk" : stayScene;
  const resolvedGoScene = goScene === stayScene ? "pack-box" : goScene;

  return {
    pageIndex,
    stage: rawPage.stage,
    yearLabel: yearLabels[pageIndex] ?? `第 ${pageIndex + 1} 幕`,
    staySide: {
      side: "stay",
      badge: "🌧️ 冷蓝世界 · 留守的你",
      worldTitle: pageIndex === 0 ? "留守 · 握紧当下的确定性" : `留守线 · ${stayTitle}`,
      shortStatus: stayNarrative,
      sceneTag: resolvedStayScene,
      choice: { ...stayChoice, nextSceneTag: resolvedStayScene },
      quote: stayQuote,
      quoteRoleLabel: stayIsHigh
        ? `🔥 ${stayQuote.votes}赞 · 高赞过来人警钟`
        : `🕯️ ${stayQuote.votes}赞 · 沉默大多数实账`,
      isHighVote: stayIsHigh,
    },
    goSide: {
      side: "go",
      badge: "🍂 暖金世界 · 出发的你",
      worldTitle: pageIndex === 0 ? "出发 · 奔赴未曾走过的旷野" : `出发线 · ${goTitle}`,
      shortStatus: goNarrative,
      sceneTag: resolvedGoScene,
      choice: { ...goChoice, nextSceneTag: resolvedGoScene },
      quote: goQuote,
      quoteRoleLabel: !stayIsHigh
        ? `🔥 ${goQuote.votes}赞 · 高赞幸存者锋芒`
        : `🕯️ ${goQuote.votes}赞 · 低赞亲历者底牌`,
      isHighVote: !stayIsHigh,
    },
    parallelTicker,
  };
}

const STAMP_LABELS: Record<StampKey, string> = {
  savings: "底气（现金流）",
  passion: "心气（掌控感）",
  timeline: "时序（年龄窗）",
  fallback: "退路（容错率）",
};

function pickDistinctQuote(
  pack: TopicPack,
  usedEventIds: Set<string>,
  predicate: (e: VerifiedEvent) => boolean,
): VerifiedEvent {
  const hit =
    pack.events.find((e) => !usedEventIds.has(e.eventId) && predicate(e)) ||
    pack.events.find((e) => !usedEventIds.has(e.eventId)) ||
    pack.events[0];
  usedEventIds.add(hit.eventId);
  return hit;
}

export function buildTopicFateDeck(
  pack: TopicPack,
  lastStance: Stance,
  lowestStamp: StampKey,
): BlackSwanSpec[] {
  const isGo = lastStance === "go";
  const stampName = STAMP_LABELS[lowestStamp];
  const used = new Set<string>();

  const qLowNeg1 = pickDistinctQuote(
    pack,
    used,
    (e) => e.votes <= 25 && e.sentiment === "negative",
  );
  const qHighPos1 = pickDistinctQuote(
    pack,
    used,
    (e) => e.votes >= 120 && e.sentiment !== "negative",
  );
  const qEcho1 = pickDistinctQuote(
    pack,
    used,
    (e) => e.stance === (isGo ? "stay" : "go"),
  );
  const qMidPos2 = pickDistinctQuote(
    pack,
    used,
    (e) => e.votes >= 30 && e.sentiment === "positive",
  );
  const qLowNeg2 = pickDistinctQuote(pack, used, (e) => e.votes <= 35);
  const qEcho2 = pickDistinctQuote(pack, used, (e) => e.votes >= 60);

  const extraDeck = buildExtraTopicFateDeck({
    topicId: pack.topic.id,
    isGo,
    lastStance,
    lowestStamp,
    stampName,
    qLowNeg1,
    qHighPos1,
    qEcho1,
    qMidPos2,
    qLowNeg2,
    qEcho2,
  });
  if (extraDeck) {
    return extraDeck;
  }

  if (pack.topic.id === "tier1-vs-hometown") {
    return [
      {
        id: "tier1-crisis-1",
        kind: "crisis",
        badgeLabel: `⚡ 突发黑天鹅 · ${stampName}预警`,
        tarotNumeral: "XVI · 暴雨迁徙",
        sceneTag: isGo ? "rain-convenience" : "night-desk",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo
          ? "老家谈妥的省会岗位临时砍掉绩效包"
          : "暴雨夜房东违约收房 + 项目死线撞车",
        description: isGo
          ? `你的「${stampName}」亮起红灯：入职前一周 HR 突然通知年终绩效减半，而七大姑八大姨已经排着队给你塞相亲对象。`
          : `你的「${stampName}」亮起红灯：中介发来下周搬离通知还想克扣半个月押金，而你手里的核心上线明天早上十点就要评审。`,
        quote: qLowNeg1,
        options: [
          {
            id: "bs-fight",
            swipeDir: "right",
            shortStamp: "正面硬刚 →",
            label: isGo
              ? "当场重谈底薪保底条款，同步接起一线远程顾问私单"
              : "拿合同条款硬刚要回全额押金，周末闪电搬进地铁口小单间",
            subtext: "心气与底气强力回血，但短期时序更紧绷",
            delta: { savings: 11, passion: 13, timeline: -5, fallback: 8 },
            kanshanLine: "黑天鹅扑脸都没把你拍懵——这把逆风局算你立住了！",
          },
          {
            id: "bs-shield",
            swipeDir: "left",
            shortStamp: "← 稳守基本盘",
            label: "立刻收缩非必要开支启用备用金，先把睡眠与情绪稳住",
            subtext: "大幅补厚退路与时序，拒绝忙中出错",
            delta: { savings: 7, passion: -3, timeline: 9, fallback: 15 },
            kanshanLine: "风浪急的时候先收帆不丢人，留得青山在才翻得了下一篇。",
          },
        ],
      },
      {
        id: "tier1-windfall-1",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 意外东风",
        tarotNumeral: "X · 命运之轮",
        sceneTag: isGo ? "morning-window" : "pack-box",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo
          ? "前一线老总监找上门：愿签长期远程高薪顾问单"
          : "意外摇中人才安居公租房，通勤直降到 18 分钟",
        description: isGo
          ? "拿着准一线的时薪在老家阳台晒太阳喝茶！唯一的代价是每周有三个晚上八点到十一点要准时连线救火。"
          : "房租立省三分之一还能告别早高峰肉搏！但租约一签锁死两年，意味着两年内你很难再随时抽身离开这座城。",
        quote: qHighPos1,
        options: [
          {
            id: "wf-grab",
            swipeDir: "right",
            shortStamp: "果断接住 →",
            label: isGo
              ? "签下远程顾问合约，把双城套利打成自己的护城河"
              : "立刻签约搬家，把省下的两小时通勤全投进个人成长",
            subtext: "底气与心气双双起飞，吃下时代红利",
            delta: { savings: 15, passion: 11, timeline: -3, fallback: 6 },
            kanshanLine: "接得漂亮！成年人最爽的瞬间，就是突然发现自己居然能两头占便宜。",
          },
          {
            id: "wf-pass",
            swipeDir: "left",
            shortStamp: "← 留白不贪",
            label: "礼貌婉拒捆绑条款，把下班后的自由完整还给自己",
            subtext: "守住松弛时序与随时转身权",
            delta: { savings: 2, passion: 7, timeline: 12, fallback: 11 },
            kanshanLine: "居然忍住没贪这口肥肉？能给生活留白的人，心里都有杆秤。",
          },
        ],
      },
      {
        id: "tier1-echo-1",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 双城邮戳",
        tarotNumeral: "VI · 另一个你",
        sceneTag: isGo ? "train-sunset" : "morning-window",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo
          ? "来自「晚高峰挤在十号线地铁里的另一个你」"
          : "来自「六点半在省会江边散步的另一个你」",
        description: isGo
          ? "门缝里滑进一张带着地铁热风的便签：“嘿，我今年刚涨薪 30%，但妈妈寄来的春茶在丰巢放到过期了。替我多陪爸妈吃顿热乎晚饭吧。”"
          : "窗台上落着一张盖着老家邮戳的明信片：“嘿，我住进了 120 平的江景房，连晚霞都看腻了；只是路过写字楼大屏时，偶尔还会想念当年打硬仗的心跳。”",
        quote: qEcho1,
        options: [
          {
            id: "ec-embrace",
            swipeDir: "right",
            shortStamp: "收下回信 →",
            label: "把这张便签夹进手账扉页，不再美化没走的那条路",
            subtext: "彻底治愈幸存者偏差焦虑，心气与时序回升",
            delta: { savings: 4, passion: 14, timeline: 10, fallback: 6 },
            kanshanLine: "看清另一边的代价之后，脚下这条路是不是突然顺眼多了？",
          },
          {
            id: "ec-borrow",
            swipeDir: "left",
            shortStamp: "← 偷师对岸",
            label: "吸取平行世界的教训，今晚就给家人打个长电话并盘点存款",
            subtext: "补齐底气与退路短板，两边智慧兼收",
            delta: { savings: 10, passion: 6, timeline: 6, fallback: 12 },
            kanshanLine: "连平行世界的自己都能被你拿来抄作业，这波不亏！",
          },
        ],
      },
      {
        id: "tier1-windfall-2",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 第二曲线",
        tarotNumeral: "XVII · 破晓星光",
        sceneTag: "cover-ginkgo",
        triggeredStamp: lowestStamp,
        stampName,
        title: "随手发的双城生活算账帖意外在知乎万赞出圈",
        description:
          "三家品牌方和出版社编辑连夜私信约稿，第一笔副业稿费刚好够抵两个月房租。要不要趁热把账号做起来？",
        quote: qMidPos2,
        options: [
          {
            id: "wf2-go",
            swipeDir: "right",
            shortStamp: "趁热深耕 →",
            label: "固定每周更新两篇深度实录，攒下不看老板脸色的副业现金流",
            subtext: "底气与退路大幅加厚，拥有独立姓名",
            delta: { savings: 13, passion: 10, timeline: -4, fallback: 13 },
            kanshanLine: "在知乎写实话都能写出副业小金库，我替编辑部给你颁朵小红花！",
          },
          {
            id: "wf2-calm",
            swipeDir: "left",
            shortStamp: "← 当作纪念",
            label: "只接一单精品约稿买份礼物犒劳自己，不被流量绑架",
            subtext: "小幅回血，守住清净日常",
            delta: { savings: 6, passion: 8, timeline: 8, fallback: 6 },
            kanshanLine: "拿完稿费潇洒下线，这份定力比万赞还稀罕。",
          },
        ],
      },
      {
        id: "tier1-crisis-2",
        kind: "crisis",
        badgeLabel: "⚡ 突发黑天鹅 · 家书急电",
        tarotNumeral: "XV · 现实叩问",
        sceneTag: "rain-convenience",
        triggeredStamp: lowestStamp,
        stampName,
        title: "父母电话里云淡风轻说“小检查没事”，细问才知刚出院",
        description:
          "挂断电话站在便利店暖光下，手里的关东煮突然没了滋味——不管身在哪座城，你突然意识到父母真的开始变老了。",
        quote: qLowNeg2,
        options: [
          {
            id: "cr2-act",
            swipeDir: "right",
            shortStamp: "立刻行动 →",
            label: "当晚订票回家陪护三天，配齐年度深度体检与家庭医疗险",
            subtext: "花掉一笔积蓄，但换来踏实退路与无悔心气",
            delta: { savings: -6, passion: 12, timeline: 8, fallback: 15 },
            kanshanLine: "钱花在最在乎的人身上，从来不叫消耗，那叫真正的底气。",
          },
          {
            id: "cr2-plan",
            swipeDir: "left",
            shortStamp: "← 重排五年规划",
            label: "托本地发小先照应，加速攒够家庭应急基金并调整未来落脚城市",
            subtext: "底气与退路同步加固",
            delta: { savings: 10, passion: 4, timeline: 6, fallback: 12 },
            kanshanLine: "把愧疚变成实打实的家庭保障计划，你真的长成顶梁柱了。",
          },
        ],
      },
      {
        id: "tier1-echo-2",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 五年车票",
        tarotNumeral: "XXI · 出站口",
        sceneTag: "train-sunset",
        triggeredStamp: lowestStamp,
        stampName,
        title: "五年后的你从高铁出站口寄回的一张旧车票",
        description:
          "车票背面写着一行钢笔字：“无论留在霓虹里还是回到烟火中，只要你不再每天拿自己的短板去比别人的高光，你就已经上岸了。”",
        quote: qEcho2,
        options: [
          {
            id: "ec2-r",
            swipeDir: "right",
            shortStamp: "大步向前 →",
            label: "收好车票全速冲向终章，把选定的日子过得热气腾腾",
            subtext: "全维筹码温润回升",
            delta: { savings: 8, passion: 12, timeline: 8, fallback: 8 },
            kanshanLine: "走吧，出站口的晚霞已经替你留好了！",
          },
          {
            id: "ec2-l",
            swipeDir: "left",
            shortStamp: "← 从容收官",
            label: "放慢脚步整理行囊，给五年后的自己留足余粮与松弛",
            subtext: "退路与底气稳稳托底",
            delta: { savings: 11, passion: 6, timeline: 8, fallback: 11 },
            kanshanLine: "不慌不忙踩准自己的鼓点，这才是最体面的收官。",
          },
        ],
      },
    ];
  }

  if (pack.topic.id === "civil-service-vs-private") {
    return [
      {
        id: "civil-crisis-1",
        kind: "crisis",
        badgeLabel: `⚡ 突发黑天鹅 · ${stampName}告急`,
        tarotNumeral: "XVI · 围城骤雨",
        sceneTag: isGo ? "night-desk" : "rain-convenience",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo
          ? "刚入职就被抽调专项迎检，连轴写材料六十天"
          : "部门突发架构合并，应届生保护罩一夜清零",
        description: isGo
          ? `你的「${stampName}」亮起红灯：想象中的朝九晚五喝茶看报并未出现，凌晨十一点的办公室只剩你和发烫的打印机。`
          : `你的「${stampName}」亮起红灯：隔壁业务线闪电缩编，年终绩效重新洗牌，而你已经交出了仅此一次的应届生身份。`,
        quote: qLowNeg1,
        options: [
          {
            id: "bs-fight",
            swipeDir: "right",
            shortStamp: "迎难破局 →",
            label: "主动扛下最难啃的核心汇报，把它变成谁也替代不了的代表作",
            subtext: "心气暴涨，证明自己在哪张牌桌都能立住",
            delta: { savings: 9, passion: 14, timeline: -4, fallback: 9 },
            kanshanLine: "把危机当垫脚石踩上去——这股狠劲儿连我都得给你鼓个掌！",
          },
          {
            id: "bs-shield",
            swipeDir: "left",
            shortStamp: "← 守界攒退路",
            label: "守好健康与下班边界，业余悄悄考下跨界硬通货证书",
            subtext: "退路大幅加厚，拒绝情绪内耗",
            delta: { savings: 5, passion: 5, timeline: 8, fallback: 16 },
            kanshanLine: "不把身家性命绑死在一张工牌上，这才是真·人间清醒。",
          },
        ],
      },
      {
        id: "civil-windfall-1",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 破格通道",
        tarotNumeral: "X · 命运之轮",
        sceneTag: isGo ? "morning-window" : "pack-box",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo
          ? "上级核心专班点名借调你：干满一年有望破格提拔"
          : "负责的试点项目跑赢全司，VP 当场把你放进破格晋升池",
        description: isGo
          ? "这是无数人排队的快车道，能直接打开视野与关键人脉；代价是接下来一年几乎要告别准点下班。"
          : "总包有望直接跳涨 35% 并独立带小团队！代价是要签下硬核军令状扛住下季度翻倍指标。",
        quote: qHighPos1,
        options: [
          {
            id: "wf-grab",
            swipeDir: "right",
            shortStamp: "接下军令状 →",
            label: "趁年轻接住快车道门票，把平台势能吃干抹净",
            subtext: "底气与心气双高涨，时序略微吃紧",
            delta: { savings: 14, passion: 13, timeline: -4, fallback: 7 },
            kanshanLine: "机会敲门时敢一把拽住门把手，怪不得你能往上走！",
          },
          {
            id: "wf-pass",
            swipeDir: "left",
            shortStamp: "← 稳扎稳打",
            label: "婉拒透支型快车道，按自己的节奏守住生活与长期续航",
            subtext: "时序与退路稳步回血",
            delta: { savings: 4, passion: 6, timeline: 13, fallback: 11 },
            kanshanLine: "知道自己要的是长跑而不是百米冲刺，这份清醒值千金。",
          },
        ],
      },
      {
        id: "civil-echo-1",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 围城回音",
        tarotNumeral: "VI · 围城内外",
        sceneTag: isGo ? "train-sunset" : "cover-ginkgo",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo
          ? "来自「刚发双倍年终奖却在候机楼改方案的另一个你」"
          : "来自「周五五点半准时关电脑去打球的另一个你」",
        description: isGo
          ? "信封里掉出一张登机牌存根：“嘿，我今年攒下了人生第一个三十万，但三年搬了四次家。你那边的机关食堂红烧肉还热乎吗？”"
          : "办公桌抽屉里多出一张银杏书签：“嘿，我一眼能望到退休后的茶杯，安稳得没有一丝波澜；替我去外面的风浪里试试你到底能跳多高吧。”",
        quote: qEcho1,
        options: [
          {
            id: "ec-r",
            swipeDir: "right",
            shortStamp: "释怀前行 →",
            label: "笑着收起书签，彻底放下对围城另一头的滤镜与执念",
            subtext: "心气与时序大幅回暖",
            delta: { savings: 5, passion: 14, timeline: 10, fallback: 6 },
            kanshanLine: "围城内外本来就没有满分卷，看穿这一点你就自由了。",
          },
          {
            id: "ec-l",
            swipeDir: "left",
            shortStamp: "← 补齐护城河",
            label: "把平行世界的提醒写进备忘录：体制内练本事，体制外攒余粮",
            subtext: "底气与退路双双加固",
            delta: { savings: 11, passion: 6, timeline: 6, fallback: 13 },
            kanshanLine: "在岸上不忘练水性，在水里不忘备救生圈——高手！",
          },
        ],
      },
      {
        id: "civil-windfall-2",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 个人署名",
        tarotNumeral: "XVII · 暗夜微光",
        sceneTag: "lab-lamp",
        triggeredStamp: lowestStamp,
        stampName,
        title: "周末整理的行业实操方法论在知乎千赞破圈，受邀做闭门分享",
        description:
          "第一次发现脱掉单位抬头之后，光凭自己的名字也能换来尊重与合规稿酬！",
        quote: qMidPos2,
        options: [
          {
            id: "wf2-r",
            swipeDir: "right",
            shortStamp: "打磨作品集 →",
            label: "系统沉淀成个人方法论手册，攒下随时可迁移的硬核名片",
            subtext: "退路与心气暴涨",
            delta: { savings: 10, passion: 12, timeline: 4, fallback: 14 },
            kanshanLine: "工牌是公司借你的，写着你名字的真本事才是抢不走的！",
          },
          {
            id: "wf2-l",
            swipeDir: "left",
            shortStamp: "← 低调攒粮",
            label: "合规拿完稿费存入稳健理财账户，不在熟人圈高调张扬",
            subtext: "底气稳步回血，安全感拉满",
            delta: { savings: 13, passion: 6, timeline: 7, fallback: 9 },
            kanshanLine: "闷声发小财还不惹眼，深得职场长寿真传！",
          },
        ],
      },
      {
        id: "civil-crisis-2",
        kind: "crisis",
        badgeLabel: "⚡ 突发黑天鹅 · 周期寒潮",
        tarotNumeral: "XV · 逆风牌桌",
        sceneTag: "rain-convenience",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo
          ? "绩效津贴统一规范下调，原本宽松的月供突然吃紧"
          : "空降新主管推翻原有业务方向，老搭档接连离职",
        description:
          "深夜便利店的玻璃映出你略显疲惫的脸——原来没有任何一条赛道能一劳永逸免于周期颠簸。",
        quote: qLowNeg2,
        options: [
          {
            id: "cr2-r",
            swipeDir: "right",
            shortStamp: "主动求变 →",
            label: "迅速重构收支/业务打法，在牌桌重洗前抢先占住核心位",
            subtext: "心气与底气逆势上扬",
            delta: { savings: 11, passion: 11, timeline: 4, fallback: 8 },
            kanshanLine: "别人慌神的时候你先出牌，逆风局硬是被你盘活了！",
          },
          {
            id: "cr2-l",
            swipeDir: "left",
            shortStamp: "← 锁死安全垫",
            label: "砍掉高息负债、启动 12 个月现金流安全垫计划",
            subtext: "退路与时序稳如磐石",
            delta: { savings: 9, passion: 3, timeline: 8, fallback: 15 },
            kanshanLine: "手有余粮心不慌，寒潮来了你照样有热汤喝。",
          },
        ],
      },
      {
        id: "civil-echo-2",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 终章回响",
        tarotNumeral: "XXI · 殊途同归",
        sceneTag: "morning-window",
        triggeredStamp: lowestStamp,
        stampName,
        title: "五年后的你从清晨书桌寄回的一页手账",
        description:
          "纸页上带着淡淡的茶香：“五年过去了，当年吵翻天的‘体制内还是体制外’，最后拼的其实都是——下班后那三小时你有没有把自己弄丢。”",
        quote: qEcho2,
        options: [
          {
            id: "ec2-r",
            swipeDir: "right",
            shortStamp: "推窗迎光 →",
            label: "推开清晨的窗，带着笃定走向五年终章",
            subtext: "四项筹码均衡回暖",
            delta: { savings: 8, passion: 12, timeline: 8, fallback: 8 },
            kanshanLine: "这页手账写得真漂亮，咱们准备迎接终章吧！",
          },
          {
            id: "ec2-l",
            swipeDir: "left",
            shortStamp: "← 稳步落子",
            label: "泡一杯热茶复盘来路，把每一步筹码稳稳落袋",
            subtext: "底气与退路双双圆满",
            delta: { savings: 11, passion: 6, timeline: 8, fallback: 11 },
            kanshanLine: "稳稳当当走到第五年，你比当年刚毕业时通透太多了。",
          },
        ],
      },
    ];
  }

  // Flagship Default: bigtech-to-phd（30岁大厂裸辞读博）
  return [
    {
      id: "phd-crisis-1",
      kind: "crisis",
      badgeLabel: `⚡ 突发黑天鹅 · ${stampName}触底预警`,
      tarotNumeral: "XVI · 骤雨高塔",
      sceneTag: isGo ? "lab-lamp" : "night-desk",
      triggeredStamp: lowestStamp,
      stampName,
      title: isGo
        ? "课题主路线实验失败，博导暗示可能延毕一年"
        : "核心业务线突然架构重组，35 岁红线提前逼近",
      description: isGo
        ? `你的「${stampName}」跌至临界点：苦熬半年的实验基线被隔壁组抢发，同龄前大厂同事却在朋友圈晒出了晋升喜报。`
        : `你的「${stampName}」跌至临界点：熟悉的业务护城河一夜变天，汇报线连换两级，再拖一年连申博年龄窗都要彻底关闭。`,
      quote: qLowNeg1,
      options: [
        {
          id: "bs-fight",
          swipeDir: "right",
          shortStamp: "绝地反击 →",
          label: isGo
            ? "连夜找师兄果断切换务实子课题，死磕年内把小论文发出来"
            : "主动请缨带队重构大模型新业务，正面打赢这场硬仗",
          subtext: "强力拉回心气与进度，绝不坐以待毙",
          delta: { savings: 7, passion: 15, timeline: 9, fallback: 6 },
          kanshanLine: "越是黑天鹅砸脸越不手软——这波绝地反击够写进高赞回答了！",
        },
        {
          id: "bs-shield",
          swipeDir: "left",
          shortStamp: "← 断尾铺退路",
          label: isGo
            ? "同步对接前东家工业界联合实习兜底，锁死不内耗底线"
            : "立刻启动存款安全垫，同步联系稳态高校与外企研究院",
          subtext: "大幅补厚退路印章，守住全身而退权",
          delta: { savings: 11, passion: 3, timeline: 6, fallback: 16 },
          kanshanLine: "提前给自己铺好救生网，哪怕天塌下来你也能稳稳落地。",
        },
      ],
    },
    {
      id: "phd-windfall-1",
      kind: "windfall",
      badgeLabel: "✨ 命运奇遇 · 深夜橄榄枝",
      tarotNumeral: "X · 命运之轮",
      sceneTag: isGo ? "rain-convenience" : "cover-ginkgo",
      triggeredStamp: lowestStamp,
      stampName,
      title: isGo
        ? "前大厂总监深夜私信：新 AI Lab 愿开月薪 2 万聘你做兼职顾问"
        : "顶尖高校年轻博导看到你的知乎技术帖，主动询问读博意向",
      description: isGo
        ? "每周只需远程投入两天就能彻底治好脱产现金流焦虑！但博导一向忌讳学生校外兼职分心，你接不接？"
        : "对方手里刚好有充足算力与工业界横向经费，愿意为你保留明年名额，但需要你这三个月下班后先合作跑通一组预实验。",
      quote: qHighPos1,
      options: [
        {
          id: "wf-grab",
          swipeDir: "right",
          shortStamp: "一把抓住 →",
          label: isGo
            ? "坦诚沟通把顾问课题与博士大论文结合，实现学术与现金流双赢"
            : "立刻接下预实验试水，不用裸辞先低成本验明自己适不适合科研",
          subtext: "底气、心气与退路三线齐飞！",
          delta: { savings: 14, passion: 13, timeline: -3, fallback: 11 },
          kanshanLine: "神仙操作！别人做单选题你硬是做成了双赢多选题！",
        },
        {
          id: "wf-pass",
          swipeDir: "left",
          shortStamp: "← 专注主航道",
          label: "克制诱惑婉拒分心邀约，把全部精力砸在眼前的核心目标上",
          subtext: "时序与专注度拉满，心无旁骛",
          delta: { savings: 3, passion: 8, timeline: 14, fallback: 7 },
          kanshanLine: "连这种诱惑都能推掉？你这份定力干啥都能成。",
        },
      ],
    },
    {
      id: "phd-echo-1",
      kind: "echo_letter",
      badgeLabel: "📮 平行时空来信 · 跨界邮戳",
      tarotNumeral: "VI · 双生回信",
      sceneTag: isGo ? "night-desk" : "lab-lamp",
      triggeredStamp: lowestStamp,
      stampName,
      title: isGo
        ? "来自「留在双屏工位改完第 28 版 PPT 的另一个你」"
        : "来自「实验室凌晨两点刚跑通实验的另一个你」",
      description: isGo
        ? "门缝里塞进一张带着冷雨潮气的便签：“嘿，我今年卡里刚攒够 90 万，但体检单亮了四个箭头。你那边的银杏黄了吗？替我多睡一个不看飞书的整觉吧。”"
        : "键盘缝里夹着一张泛黄的公式草稿纸：“嘿，我这个月领着 3500 块补助在吃关东煮，虽然穷得叮当响，但昨晚推导出结果那一刻，我找回 22 岁发亮的眼睛了。”",
      quote: qEcho1,
      options: [
        {
          id: "ec-embrace",
          swipeDir: "right",
          shortStamp: "与自己和解 →",
          label: "把平行世界的来信贴进手账，不再替没选的那条路彻夜失眠",
          subtext: "彻底击碎幸存者滤镜，心气与时序大涨",
          delta: { savings: 4, passion: 15, timeline: 11, fallback: 6 },
          kanshanLine: "原来另一个你也在羡慕现在的你——这下终于不纠结了吧！",
        },
        {
          id: "ec-borrow",
          swipeDir: "left",
          shortStamp: "← 借对岸之智",
          label: "吸收平行世界的清醒提醒：读博不忘存粮，在职不忘护肝",
          subtext: "底气与退路双双补厚",
          delta: { savings: 11, passion: 6, timeline: 6, fallback: 13 },
          kanshanLine: "左右两个世界的经验值都被你一个人吃透了，高明！",
        },
      ],
    },
    {
      id: "phd-windfall-2",
      kind: "windfall",
      badgeLabel: "✨ 命运奇遇 · 意外高光",
      tarotNumeral: "XVII · 破晓微光",
      sceneTag: "morning-window",
      triggeredStamp: lowestStamp,
      stampName,
      title: isGo
        ? "随手开源的实验工具库冲上 GitHub Trending，顶会审稿人给高分"
        : "主导的技术攻坚拿满年度 S 绩效，还攒出一篇顶会工业界 Track",
      description:
        "无数个怀疑人生的深夜突然有了回响——大厂工程功底与学术敏锐度在你身上撞出了独一份的火花！",
      quote: qMidPos2,
      options: [
        {
          id: "wf2-r",
          swipeDir: "right",
          shortStamp: "乘胜追击 →",
          label: "趁势冲刺行业旗舰成果，打响学界与工业界通吃的个人招牌",
          subtext: "心气与退路大幅跃升",
          delta: { savings: 10, passion: 14, timeline: 6, fallback: 12 },
          kanshanLine: "漂亮的翻身仗！谁说 30 岁之后不能两边开花？",
        },
        {
          id: "wf2-l",
          swipeDir: "left",
          shortStamp: "← 落袋为安",
          label: "把成果转化为奖学金/奖金稳稳存好，强制给自己放一周长假",
          subtext: "底气与时序温润回血",
          delta: { savings: 13, passion: 7, timeline: 10, fallback: 8 },
          kanshanLine: "打完胜仗懂得停下来喘口气，这才是能跑完马拉松的聪明人。",
        },
      ],
    },
    {
      id: "phd-crisis-2",
      kind: "crisis",
      badgeLabel: "⚡ 突发黑天鹅 · 深夜急电",
      tarotNumeral: "XV · 现实暗礁",
      sceneTag: "rain-convenience",
      triggeredStamp: lowestStamp,
      stampName,
      title: "家里长辈突发急病住院需要周转，同辈压力与账单同时压顶",
      description:
        "站在雨夜医院走廊里看手机银行余额——这一刻所有宏大的理想叙事都退后了，只剩最真实的责任。",
      quote: qLowNeg2,
      options: [
        {
          id: "cr2-r",
          swipeDir: "right",
          shortStamp: "扛起责任 →",
          label: "果断动用应急储备安排最好治疗，同时用短期技术变现补齐缺口",
          subtext: "消耗部分积蓄，但心气与家庭退路无比坚实",
          delta: { savings: -4, passion: 12, timeline: 7, fallback: 15 },
          kanshanLine: "关键时刻顶得上去，你攒的本事没有一分是白练的。",
        },
        {
          id: "cr2-l",
          swipeDir: "left",
          shortStamp: "← 重构安全网",
          label: "理清医保与家庭共担方案，立刻建立独立于主业的兜底现金池",
          subtext: "底气与退路稳步回升",
          delta: { savings: 10, passion: 4, timeline: 7, fallback: 13 },
          kanshanLine: "经历过一次真风浪，你的财务与人生防线都升级成铁板了。",
        },
      ],
    },
    {
      id: "phd-echo-2",
      kind: "echo_letter",
      badgeLabel: "📮 平行时空来信 · 终章船票",
      tarotNumeral: "XXI · 世界回响",
      sceneTag: "train-sunset",
      triggeredStamp: lowestStamp,
      stampName,
      title: "五年后的你从落日列车寄回的一张金色银杏叶",
      description:
        "叶脉旁写着一行小字：“五年后我终于明白，大厂工牌和博士学位都只是渡船，真正渡你过河的，是你敢为自己拍板的那一刻。”",
      quote: qEcho2,
      options: [
        {
          id: "ec2-r",
          swipeDir: "right",
          shortStamp: "满怀热望 →",
          label: "夹好银杏叶，昂首推开第五年的清晨之窗",
          subtext: "全维筹码温润齐升",
          delta: { savings: 8, passion: 13, timeline: 8, fallback: 8 },
          kanshanLine: "五年风雪都走过来了，去揭晓你的专属终章吧！",
        },
        {
          id: "ec2-l",
          swipeDir: "left",
          shortStamp: "← 笃定收官",
          label: "清点好满手筹码与故事，从容迈向终章月台",
          subtext: "底气与退路圆满收官",
          delta: { savings: 11, passion: 6, timeline: 8, fallback: 11 },
          kanshanLine: "手握余粮、心有微光，这趟平行之旅值回票价！",
        },
      ],
    },
  ];
}

function findLowestStamp(stamps: StampValues): [StampKey, number] {
  const entries: Array<[StampKey, number]> = [
    ["savings", stamps.savings],
    ["passion", stamps.passion],
    ["timeline", stamps.timeline],
    ["fallback", stamps.fallback],
  ];
  entries.sort((a, b) => a[1] - b[1]);
  return entries[0];
}

export function drawAutoFateCard(params: {
  pack: TopicPack;
  pageIndex: number;
  stamps: StampValues;
  lastStance: Stance;
  drawnCardIds: string[];
}): BlackSwanSpec | null {
  const { pack, pageIndex, stamps, lastStance, drawnCardIds } = params;
  if (pageIndex >= 3) return null;

  const [lowestKey, lowestVal] = findLowestStamp(stamps);
  const deck = buildTopicFateDeck(pack, lastStance, lowestKey);
  const available = deck.filter((c) => !drawnCardIds.includes(c.id));
  if (available.length === 0) return null;

  // Transition 0 (Act 1 -> Act 2): 100% guaranteed first surprise pop-up!
  // Crisis if stamp <= 56, otherwise Windfall!
  if (pageIndex === 0) {
    const preferredKind: FateCardKind = lowestVal <= 56 ? "crisis" : "windfall";
    return available.find((c) => c.kind === preferredKind) ?? available[0];
  }

  // Transition 1 (Act 2 -> Act 3): 100% guaranteed Parallel-World Echo Letter!
  if (pageIndex === 1) {
    return available.find((c) => c.kind === "echo_letter") ?? available[0];
  }

  // Transition 2 (Act 3 -> Act 4): Trigger Crisis if stamp <= 55 or if player hasn't seen a Crisis yet!
  const seenCrisis = deck.some(
    (c) => c.kind === "crisis" && drawnCardIds.includes(c.id),
  );
  if (lowestVal <= 55 || !seenCrisis) {
    return available.find((c) => c.kind === "crisis") ?? available[0];
  }

  return null;
}

export function drawManualFateCard(params: {
  pack: TopicPack;
  stamps: StampValues;
  lastStance: Stance;
  drawnCardIds: string[];
}): BlackSwanSpec | null {
  const { pack, stamps, lastStance, drawnCardIds } = params;
  const [lowestKey] = findLowestStamp(stamps);
  const deck = buildTopicFateDeck(pack, lastStance, lowestKey);
  const available = deck.filter((c) => !drawnCardIds.includes(c.id));
  return available[0] ?? null;
}

export function getRemainingFateCardCount(
  pack: TopicPack,
  drawnCardIds: string[],
): number {
  const deck = buildTopicFateDeck(pack, "go", "savings");
  return Math.max(0, deck.filter((c) => !drawnCardIds.includes(c.id)).length);
}

export function checkBlackSwanTrigger(params: {
  pack: TopicPack;
  pageIndex: number;
  stamps: StampValues;
  lastStance: Stance;
  alreadyTriggered: boolean;
}): BlackSwanSpec | null {
  if (params.alreadyTriggered) return null;
  return drawAutoFateCard({
    pack: params.pack,
    pageIndex: params.pageIndex,
    stamps: params.stamps,
    lastStance: params.lastStance,
    drawnCardIds: [],
  });
}

export function getDualWorldEndingSummary(
  pack: TopicPack,
  story: StoryGraph,
): { stayEnding: StoryEnding; goEnding: StoryEnding } {
  const goEnding =
    story.endings.find((e) => e.stance === "go") ?? story.endings[0];
  const stayEnding =
    story.endings.find((e) => e.stance === "stay") ??
    story.endings[1] ??
    story.endings[0];
  void pack;
  return { stayEnding, goEnding };
}

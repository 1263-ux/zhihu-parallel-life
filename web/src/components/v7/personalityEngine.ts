import type { ChoiceRecord, StampValues, TopicPack } from "../../types/domain";

export interface DecisionGenes {
  /** 破局勇度：迈向不确定新世界的冲劲 (0-100) */
  leap: number;
  /** 秩序依赖：对现金流、稳定感与可预期生活的看重 (0-100) */
  anchor: number;
  /** 暗夜韧性：承受 2-3 年低谷与孤独的耐力 (0-100) */
  endurance: number;
  /** 遗憾敏度：更怕“一辈子没试过”而非“试了会吃亏” (0-100) */
  regret: number;
}

export interface QuizOption {
  id: string;
  label: string;
  subtext: string;
  delta: Partial<DecisionGenes>;
  topicHint?: string;
  kanshanMicroNote?: string;
}

export interface SliderBand {
  min: number;
  max: number;
  label: string;
  subtext: string;
  delta: Partial<DecisionGenes>;
  kanshanMicroNote: string;
}

export interface PersonalityQuestion {
  id: string;
  index: number;
  kind?: "choice" | "slider";
  kicker: string;
  prompt: string;
  sceneTag: string;
  options: QuizOption[];
  sliderConfig?: {
    leftLabel: string;
    rightLabel: string;
    unitSuffix: string;
    min: number;
    max: number;
    step: number;
    defaultValue: number;
    bands: SliderBand[];
  };
}

export interface DecisionArchetype {
  id: string;
  code: string;
  name: string;
  enTitle: string;
  rarityPct: number;
  accentHex: string;
  tagline: string;
  traitTags: [string, string, string];
  diagnosis: string;
  strength: string;
  blindspot: string;
  complementName: string;
  mirrorName: string;
  recommendedTopicId: string;
  kanshanWhisper: string;
}

export interface FiveYearPoint {
  yearLabel: string;
  goScore: number;
  stayScore: number;
  goNote: string;
  stayNote: string;
}

export interface PersonalityProfile {
  genes: DecisionGenes;
  archetype: DecisionArchetype;
  answers: Array<{ questionId: string; optionId: string; label: string }>;
}

export const PERSONALITY_QUESTIONS: PersonalityQuestion[] = [
  {
    id: "q1-midnight-ping",
    index: 1,
    kind: "choice",
    kicker: "01 · 边界与代价",
    prompt: "周五深夜 11 点，工作群突然亮起一条“周一早上要新版方案”。你的第一本能是？",
    sceneTag: "night-desk",
    options: [
      {
        id: "q1-a",
        label: "深吸一口气打开电脑，先把最难的那块啃完再睡",
        subtext: "习惯先兜底，哪怕心里已经悄悄攒了一笔账",
        delta: { anchor: 14, endurance: 12, leap: -5 },
        kanshanMicroNote: "靠谱是你的盔甲，但也是最容易被顺手透支的软肋。",
      },
      {
        id: "q1-b",
        label: "回复“收到”，然后关掉通知，明天白天再说",
        subtext: "留一条体面的边界，也给自己留一点喘息",
        delta: { anchor: 7, endurance: 6, regret: 4 },
        kanshanMicroNote: "懂得把“情绪”和“任务”拆开的人，通常能走更远。",
      },
      {
        id: "q1-c",
        label: "盯着屏幕发呆两分钟，突然打开招聘软件或读博/转行帖",
        subtext: "那一瞬间不是累，是意识到“我不想再过五年这样的周五”",
        delta: { leap: 16, regret: 14, anchor: -8 },
        topicHint: "bigtech-to-phd",
        kanshanMicroNote: "很多重大转向都不是宏大理想，而是某一个周五晚上的突然清醒。",
      },
    ],
  },
  {
    id: "q2-salary-slider",
    index: 2,
    kind: "slider",
    kicker: "02 · 现实天平（滑动称重）",
    prompt: "如果能换回每天 6 点准时下班、周末彻底失联的松弛感，你最多愿意降薪多少？",
    sceneTag: "train-sunset",
    options: [],
    sliderConfig: {
      leftLabel: "0% · 绝不降薪，先攒够筹码",
      rightLabel: "45% · 把人生时间买回手里",
      unitSuffix: "%",
      min: 0,
      max: 45,
      step: 5,
      defaultValue: 20,
      bands: [
        {
          min: 0,
          max: 10,
          label: "底气优先：先拿确定现金流，再谈松弛",
          subtext: "你深知没有存款托底的“自由”，很容易变成另一种焦虑",
          delta: { anchor: 16, endurance: 8, leap: -4 },
          kanshanMicroNote: "知乎 560 条真实账单里，最不后悔的人往往先算清了现金流。",
        },
        {
          min: 15,
          max: 25,
          label: "清醒置换：愿意让渡一部分溢价，换回可控生活",
          subtext: "你不贪心全要，只在乎投入产出比是否还算公道",
          delta: { anchor: 6, leap: 6, endurance: 8, regret: 6 },
          kanshanMicroNote: "20% 左右是绝大多数一线职场人心里最真实的“尊严交换线”。",
        },
        {
          min: 30,
          max: 45,
          label: "时间主权派：只要不透支生命，钱少点也能自洽",
          subtext: "比起账户数字，你更怕在最好的年纪把生活过成待机模式",
          delta: { leap: 14, regret: 12, anchor: -8 },
          kanshanMicroNote: "敢把 30% 以上薪水放上天平，说明你心里的疲惫已经攒满很久了。",
        },
      ],
    },
  },
  {
    id: "q3-windfall",
    index: 3,
    kind: "choice",
    kicker: "03 · 安全垫与赌注",
    prompt: "如果账户里突然多出一笔够花两年的闲钱，你最想用它买下什么？",
    sceneTag: "pack-box",
    options: [
      {
        id: "q3-a",
        label: "存进稳健账户或凑首付，先让夜里睡觉彻底踏实",
        subtext: "有底气托底，才谈得上自由",
        delta: { anchor: 16, leap: -6, endurance: 4 },
        topicHint: "tier1-vs-hometown",
        kanshanMicroNote: "手里握着“随时能说不”的底钱，比仓促裸辞更有安全感。",
      },
      {
        id: "q3-b",
        label: "买断两年“脱产重启权”，去读书、转行或彻底换座城",
        subtext: "钱能换回来的最贵东西，是一次不被催促的转向",
        delta: { leap: 18, regret: 12, anchor: -7 },
        topicHint: "bigtech-to-phd",
        kanshanMicroNote: "你最渴望的其实不是暴富，是一张“允许自己重来一次”的门票。",
      },
      {
        id: "q3-c",
        label: "一半锁进定期，一半拿去试错，绝不把船全烧掉",
        subtext: "既想看远方的海，也要确认救生艇还在甲板上",
        delta: { anchor: 9, leap: 9, endurance: 10 },
        kanshanMicroNote: "把浪漫放进预算表里，这是最难得的高阶清醒。",
      },
    ],
  },
  {
    id: "q4-dark-tunnel",
    index: 4,
    kind: "choice",
    kicker: "04 · 暗夜耐受度",
    prompt: "如果一条新路前 2 年收入腰斩、且没人能保证一定成，你能扛住多久？",
    sceneTag: "rain-convenience",
    options: [
      {
        id: "q4-a",
        label: "最多半年，看不见正反馈我会迅速自我怀疑",
        subtext: "你需要清晰的阶梯，而不是无尽的迷雾",
        delta: { endurance: -10, anchor: 14, leap: -6 },
        topicHint: "civil-service-vs-private",
        kanshanMicroNote: "诚实承认自己的耐受阈值，能帮你躲掉 80% 盲目跟风的坑。",
      },
      {
        id: "q4-b",
        label: "只要是我自己选的，扛 2 到 3 年低谷没问题",
        subtext: "吃苦不怕，最怕替别人的剧本吃苦",
        delta: { endurance: 18, leap: 10, regret: 8 },
        kanshanMicroNote: "极高的暗夜韧性——你真正怕的从来不是难，而是“不甘心”。",
      },
      {
        id: "q4-c",
        label: "我会先定一个精确止损线，到期不成立刻转身",
        subtext: "既敢入局，也敢体面认赔离场",
        delta: { endurance: 12, anchor: 10, leap: 7 },
        kanshanMicroNote: "懂得提前写好撤退预案的人，往往才最敢迈出第一步。",
      },
    ],
  },
  {
    id: "q5-city-slider",
    index: 5,
    kind: "slider",
    kicker: "05 · 未知引力（滑动称重）",
    prompt: "一边是熟悉安稳但一眼望到头的生活圈，一边是陌生孤单但上限翻倍的新战场，你偏向哪端？",
    sceneTag: "hometown-evening",
    options: [],
    sliderConfig: {
      leftLabel: "0 · 扎根熟悉的确定感",
      rightLabel: "100 · 奔赴陌生的可能性",
      unitSuffix: " 分",
      min: 0,
      max: 100,
      step: 10,
      defaultValue: 50,
      bands: [
        {
          min: 0,
          max: 30,
          label: "深耕熟悉土壤：更看重身边人与日常温度",
          subtext: "你相信把眼前的一亩三分地过踏实，胜过飘在半空的头衔",
          delta: { anchor: 14, regret: -6, endurance: 4 },
          kanshanMicroNote: "不是不敢去远方，是你比别人更早知道“归属感”有多贵。",
        },
        {
          min: 40,
          max: 60,
          label: "双城摆渡心态：一边贪恋浪潮，一边怀念灯火",
          subtext: "你同时看懂了两边的迷人之处，也同时背上了两边的拉扯",
          delta: { anchor: 5, leap: 5, regret: 10 },
          kanshanMicroNote: "卡在 50 分附近最煎熬——因为你两边的账单都算得太清楚了。",
        },
        {
          min: 70,
          max: 100,
          label: "天生破风者：宁可独自闯荡，也不愿提早定型",
          subtext: "“一眼望到头”对你来说比“暂时不稳定”更令人窒息",
          delta: { leap: 16, regret: 14, anchor: -8 },
          kanshanMicroNote: "对未知保持强烈引力的人，注定要在真实风浪里找答案。",
        },
      ],
    },
  },
  {
    id: "q6-envy-trigger",
    index: 6,
    kind: "choice",
    kicker: "06 · 真实焦虑源",
    prompt: "深夜刷朋友圈，哪一种同龄人的动态最容易让你心里轻轻咯噔一下？",
    sceneTag: "train-sunset",
    options: [
      {
        id: "q6-a",
        label: "对方晒出六点准时下班、落日散步与老家烟火气",
        subtext: "你羡慕的不是清闲，是生活重新回到自己手里",
        delta: { anchor: 11, regret: 6, leap: 5 },
        topicHint: "tier1-vs-hometown",
        kanshanMicroNote: "心里咯噔的那一下，其实是在提醒你：有多久没认真看过一场日落了？",
      },
      {
        id: "q6-b",
        label: "对方发了顶会录用、跨界创业或拿到海外新身份",
        subtext: "你心里那簇不甘心平庸的火，其实一直没灭",
        delta: { leap: 14, regret: 14, endurance: 6 },
        topicHint: "bigtech-to-phd",
        kanshanMicroNote: "嫉妒往往是藏起来的渴望——那条路你心里其实一直留着门缝。",
      },
      {
        id: "q6-c",
        label: "对方晒出晋升职级、买房钥匙与稳步上涨的资产曲线",
        subtext: "在充满变数的时代，你格外敬畏实打实的筹码",
        delta: { anchor: 15, leap: -5, regret: -3 },
        topicHint: "civil-service-vs-private",
        kanshanMicroNote: "敬畏现实筹码从来不丢人，知乎低赞真实回答里多的是吃过没底气亏的人。",
      },
    ],
  },
  {
    id: "q7-price-of-peace",
    index: 7,
    kind: "choice",
    kicker: "07 · 沉默成本测试",
    prompt: "如果已经投入了 3 年的一条路开始明显走下坡，但周围人都劝你“熬下去就稳了”，你会？",
    sceneTag: "lab-lamp",
    options: [
      {
        id: "q7-a",
        label: "咬牙先稳住局面，同时私下悄悄铺一条副线退路",
        subtext: "不掀桌、不赌气，在水下默默完成换轨",
        delta: { anchor: 10, endurance: 12, leap: 4 },
        topicHint: "pivot-to-ai",
        kanshanMicroNote: "最成熟的止损方式，往往看起来一点也不轰轰烈烈。",
      },
      {
        id: "q7-b",
        label: "认赔离场，哪怕前 3 年白费也不拿未来 5 年陪葬",
        subtext: "沉没成本不是成本，时间窗口才是",
        delta: { leap: 16, regret: 10, anchor: -6 },
        topicHint: "startup-vs-stable",
        kanshanMicroNote: "敢亲手砍掉 3 年沉没成本的人，全网不到 15%。",
      },
      {
        id: "q7-c",
        label: "先听听前辈和家人的意见，再观察半年看看大环境",
        subtext: "不轻易把船开进未知水域，审慎观察每一步",
        delta: { anchor: 12, endurance: 4, leap: -8 },
        topicHint: "civil-service-vs-private",
        kanshanMicroNote: "多看半年没坏处，但别让“再等等”悄悄替你做了最终决定。",
      },
    ],
  },
  {
    id: "q8-regret-compass",
    index: 8,
    kind: "choice",
    kicker: "08 · 终极遗憾罗盘",
    prompt: "如果 10 年后回头看今天，哪一种遗憾更让你难以释怀？",
    sceneTag: "morning-window",
    options: [
      {
        id: "q8-a",
        label: "冲动辞掉原本不错的一切，走了 3 年弯路才发现回不去了",
        subtext: "敬畏沉没成本，不愿拿现实底盘做豪赌",
        delta: { anchor: 15, regret: -14, leap: -7 },
        kanshanMicroNote: "你害怕的不是平庸，而是失去对生活的稳固掌控感。",
      },
      {
        id: "q8-b",
        label: "明明当年动过心，却因为害怕吃苦一辈子站在原地假设",
        subtext: "宁可撞一次南墙，也不想在安全区里反复问“如果当初”",
        delta: { regret: 20, leap: 14, endurance: 8 },
        kanshanMicroNote: "答案已经写在你心里了——现在去看看选了另一边的人过得怎么样吧。",
      },
    ],
  },
];

export const DECISION_ARCHETYPES: DecisionArchetype[] = [
  {
    id: "cliff-cartographer",
    code: "ARC-01",
    name: "悬崖边的冷静测绘师",
    enTitle: "THE CALM CARTOGRAPHER",
    rarityPct: 12,
    accentHex: "#D9A441",
    tagline: "既有纵身一跃的野心，又在起跳前算清了风速与落点。",
    traitTags: ["止损线强迫症", "清醒破局派", "高空算账师"],
    diagnosis: "你不是冲动型冒险家，而是在深夜把账本算到小数点后两位的清醒破局者。你最难受的不是吃苦，而是明明看清了天花板却还没动身。",
    strength: "抗压稳、懂得设止损线，一旦出发执行力极强",
    blindspot: "容易因过度推演最坏情况，在起跑线前内耗太久",
    complementName: "孤注一掷的浪漫赌徒",
    mirrorName: "微光里的现实筑墙人",
    recommendedTopicId: "bigtech-to-phd",
    kanshanWhisper: "你连退路都画好等高线了，其实心里早就偷偷收拾过行李了吧？",
  },
  {
    id: "night-voyager",
    code: "ARC-02",
    name: "暗夜执灯逆行者",
    enTitle: "THE NIGHT VOYAGER",
    rarityPct: 9,
    accentHex: "#D4825A",
    tagline: "宁可为自己选的路熬夜，也不愿替别人的剧本打卡。",
    traitTags: ["极高暗夜韧性", "反剧本孤勇", "延迟满足者"],
    diagnosis: "你对“一眼望到头”有着近乎本能的排斥，遗憾敏感度极高。相比稳妥地消耗自己，你更愿意用两三年低谷换一次真正由自己命名的人生。",
    strength: "延迟满足力强，能在无人喝彩的暗夜里独自推进",
    blindspot: "容易低估现金流断档与身边人的现实阻力",
    complementName: "静水深流的蓄力潜行者",
    mirrorName: "黄昏路口的温柔犹豫者",
    recommendedTopicId: "bigtech-to-phd",
    kanshanWhisper: "有股子孤勇劲儿是好事，但出发前记得先看一眼沉默大多数的账单。",
  },
  {
    id: "warm-architect",
    code: "ARC-03",
    name: "微光里的现实筑墙人",
    enTitle: "THE QUIET ARCHITECT",
    rarityPct: 19,
    accentHex: "#6E8CA0",
    tagline: "把风浪挡在门外，先为自己和在乎的人搭一座温暖的屋檐。",
    traitTags: ["确定性守夜人", "抗风险满级", "温柔现实派"],
    diagnosis: "你比绝大多数人更早看懂“确定性”的昂贵价值。你并非没有梦想，只是懂得自由的前提是手里握得住的现金流与安稳睡眠。",
    strength: "风险感知敏锐，极少陷入盲目追风口的沉没成本陷阱",
    blindspot: "偶尔会在平静的深夜里，忽然怀疑自己是不是太早妥协",
    complementName: "悬崖边的冷静测绘师",
    mirrorName: "孤注一掷的浪漫赌徒",
    recommendedTopicId: "civil-service-vs-private",
    kanshanWhisper: "稳妥从来不是怯懦，只是你比高赞鸡汤更早学会了算真实生活账。",
  },
  {
    id: "tide-ferryman",
    code: "ARC-04",
    name: "双城潮汐摆渡人",
    enTitle: "THE TIDE FERRYMAN",
    rarityPct: 16,
    accentHex: "#7E9680",
    tagline: "一边想要大城市的浪潮，一边怀念黄昏里慢慢亮起的灯火。",
    traitTags: ["双城拉扯体", "高敏共情者", "软着陆专家"],
    diagnosis: "你在“向上拼上限”与“向内要松弛”之间剧烈摆动。真正折磨你的往往不是哪边不够好，而是你同时看见了两边各自迷人又各自残酷的代价。",
    strength: "共情力与环境感知极强，善于寻找折中与软着陆方案",
    blindspot: "左右摇摆太久会同时透支心力与时间窗口",
    complementName: "清醒的双轨平衡师",
    mirrorName: "暗夜执灯逆行者",
    recommendedTopicId: "tier1-vs-hometown",
    kanshanWhisper: "成年人最难的课，就是承认没有两全的渡口，只能挑一条自己认账的船。",
  },
  {
    id: "amber-gambler",
    code: "ARC-05",
    name: "孤注一掷的浪漫赌徒",
    enTitle: "THE AMBER GAMBLER",
    rarityPct: 8,
    accentHex: "#C87A63",
    tagline: "先推开那扇门再说，风浪来了自有接招的办法。",
    traitTags: ["窗口期猎手", "不留遗憾派", "破风行动力"],
    diagnosis: "你对新世界的召唤极度敏感，最怕老去时只剩下“如果当初”。你自带破局者的锐气，但也很容易被知乎高赞幸存者的滤镜点燃冲动。",
    strength: "行动力爆表，能抓住别人犹豫时错过的窗口期",
    blindspot: "低谷期韧性容易被现实琐碎磨穿，需要提前留半年应急底气",
    complementName: "微光里的现实筑墙人",
    mirrorName: "静水深流的蓄力潜行者",
    recommendedTopicId: "startup-vs-stable",
    kanshanWhisper: "我拦不住你推门，但我得先把门后 20 赞以下的实话塞进你口袋。",
  },
  {
    id: "still-diver",
    code: "ARC-06",
    name: "静水深流的蓄力潜行者",
    enTitle: "THE STILL DIVER",
    rarityPct: 14,
    accentHex: "#5B7B8C",
    tagline: "表面风平浪静，水下早已悄悄攒够了翻盘的筹码。",
    traitTags: ["水下造翼者", "情绪极稳定", "低调换轨派"],
    diagnosis: "你拥有罕见的“高安全垫 + 高暗夜耐力”双组合。你不轻易辞职或掀桌，但一旦你开始默默准备，往往能比喧哗的人走得更稳、更远。",
    strength: "情绪稳定，极擅于在现有轨道内偷偷完成跃迁准备",
    blindspot: "有时太过克制，容易错过需要一点冒险精神的跃迁节点",
    complementName: "暗夜执灯逆行者",
    mirrorName: "孤注一掷的浪漫赌徒",
    recommendedTopicId: "pivot-to-ai",
    kanshanWhisper: "你这种人不声不响最吓人——等别人反应过来，你已经换好跑道了。",
  },
  {
    id: "twilight-drifter",
    code: "ARC-07",
    name: "黄昏路口的温柔犹豫者",
    enTitle: "THE TWILIGHT LISTENER",
    rarityPct: 13,
    accentHex: "#B58E63",
    tagline: "不是没想好去哪，而是太清楚每一次告别都有重量。",
    traitTags: ["细腻共鸣派", "重情惜别者", "真话倾听者"],
    diagnosis: "你对生活细节和情感牵绊有着细腻的感受力，既怕辜负眼下的安稳，又隐隐不甘心被日常磨平棱角。你需要的不是鸡血，而是一面照见真实代价的镜子。",
    strength: "审慎温柔，看人看事能听见喧嚣之外的真实细语",
    blindspot: "容易被身边人和网上的极端声音牵动情绪",
    complementName: "悬崖边的冷静测绘师",
    mirrorName: "清醒的双轨平衡师",
    recommendedTopicId: "love-vs-career",
    kanshanWhisper: "别急着逼自己立刻表态，先借几十个知乎过来人的眼睛走一遍再说。",
  },
  {
    id: "dual-navigator",
    code: "ARC-08",
    name: "清醒的双轨平衡师",
    enTitle: "THE DUAL NAVIGATOR",
    rarityPct: 9,
    accentHex: "#A88B56",
    tagline: "拒绝非黑即白的站队，擅长在缝隙里走出第三条路。",
    traitTags: ["第三条路派", "可逆实验家", "全局均衡感"],
    diagnosis: "你的四个决策维度异常均衡。你既不会被“辞职去远方”的口号洗脑，也不会被“体制/大厂最稳”的焦虑绑架，天生适合先小步验证、再切换主线。",
    strength: "全局视野极佳，能把每一次抉择拆成可逆的小实验",
    blindspot: "偶尔会因为太过理性，少了点不顾一切的酣畅感",
    complementName: "双城潮汐摆渡人",
    mirrorName: "黄昏路口的温柔犹豫者",
    recommendedTopicId: "marriage-vs-single",
    kanshanWhisper: "全网少见的清醒派——来试试看，真放到 3 年跨度里你会怎么落子。",
  },
];

function clampGene(v: number): number {
  return Math.max(15, Math.min(96, Math.round(v)));
}

function pickArchetypeFromGenes(genes: DecisionGenes): DecisionArchetype {
  if (genes.leap >= 64 && genes.anchor >= 54) {
    return DECISION_ARCHETYPES[0]; // cliff-cartographer
  }
  if (genes.leap >= 64 && genes.endurance >= 62) {
    return DECISION_ARCHETYPES[1]; // night-voyager
  }
  if (genes.leap >= 62 && genes.endurance < 62) {
    return DECISION_ARCHETYPES[4]; // amber-gambler
  }
  if (genes.anchor >= 68 && genes.endurance >= 58) {
    return DECISION_ARCHETYPES[5]; // still-diver
  }
  if (genes.anchor >= 64 && genes.leap < 52) {
    return DECISION_ARCHETYPES[2]; // warm-architect
  }
  if (genes.regret >= 58 && genes.anchor >= 52) {
    return DECISION_ARCHETYPES[3]; // tide-ferryman
  }
  if (genes.endurance < 52) {
    return DECISION_ARCHETYPES[6]; // twilight-drifter
  }
  return DECISION_ARCHETYPES[7]; // dual-navigator
}

export function computePersonalityProfile(
  selections: Record<string, QuizOption>,
): PersonalityProfile {
  const genes: DecisionGenes = {
    leap: 50,
    anchor: 50,
    endurance: 50,
    regret: 50,
  };

  const answers: PersonalityProfile["answers"] = [];
  for (const q of PERSONALITY_QUESTIONS) {
    const opt = selections[q.id];
    if (!opt) continue;
    answers.push({ questionId: q.id, optionId: opt.id, label: opt.label });
    genes.leap = clampGene(genes.leap + (opt.delta.leap ?? 0));
    genes.anchor = clampGene(genes.anchor + (opt.delta.anchor ?? 0));
    genes.endurance = clampGene(genes.endurance + (opt.delta.endurance ?? 0));
    genes.regret = clampGene(genes.regret + (opt.delta.regret ?? 0));
  }

  return { genes, archetype: pickArchetypeFromGenes(genes), answers };
}

/**
 * Dynamically derives an authentic PersonalityProfile from the player's actual
 * 4-act choices and stamp trajectory, so players who skip the 5-question quiz
 * still receive a genuine, choice-grounded archetype instead of a static default.
 */
export function deriveProfileFromJourney(params: {
  history: ChoiceRecord[];
  stamps: StampValues;
  survivedBlackSwan?: boolean;
  usedTimeRewind?: boolean;
}): PersonalityProfile {
  const { history, stamps, survivedBlackSwan = false, usedTimeRewind = false } = params;
  const goCount = history.filter((h) => h.stance === "go").length;
  const stayCount = history.filter((h) => h.stance === "stay").length;

  const genes: DecisionGenes = {
    leap: clampGene(46 + goCount * 11 - stayCount * 6 + (stamps.passion - 60) * 0.35),
    anchor: clampGene(46 + stayCount * 11 - goCount * 5 + (stamps.savings - 60) * 0.35 + (stamps.fallback - 60) * 0.2),
    endurance: clampGene(52 + (stamps.timeline - 55) * 0.3 + (survivedBlackSwan ? 14 : 0) + (history.length >= 4 ? 6 : 0)),
    regret: clampGene(48 + goCount * 8 + (usedTimeRewind ? 12 : 0) + (goCount > 0 && stayCount > 0 ? 8 : 0)),
  };

  return {
    genes,
    archetype: pickArchetypeFromGenes(genes),
    answers: history.map((h) => ({
      questionId: `act-${h.pageIndex + 1}`,
      optionId: h.choiceId,
      label: h.label,
    })),
  };
}

/**
 * Generates a realistic 5-year dual trajectory curve combining the player's
 * personality genes with the real Zhihu topic pack's stance & vote distribution.
 */
export function buildFiveYearForecast(
  pack: TopicPack,
  genes: DecisionGenes,
): FiveYearPoint[] {
  const sc = pack.spectrum.stanceCounts;
  const total = Math.max(1, (sc?.go || 0) + (sc?.stay || 0) + (sc?.mixed || 0));
  const zhihuGoShare = (sc?.go || 0) / total;
  const zhihuStayShare = (sc?.stay || 0) / total;

  const goFit = (genes.leap * 0.45 + genes.endurance * 0.35 + genes.regret * 0.2) / 100;
  const stayFit = (genes.anchor * 0.55 + (100 - genes.regret) * 0.25 + genes.endurance * 0.2) / 100;

  const y0Go = 56;
  const y0Stay = 58;

  // Year 1: Go path typically experiences reality shock / income drop; Stay feels stable
  const y1Go = Math.round(clampGene(40 + goFit * 24 + zhihuGoShare * 10));
  const y1Stay = Math.round(clampGene(54 + stayFit * 22 + zhihuStayShare * 8));

  // Year 2-3: Trough / divergence point
  const y3Go = Math.round(clampGene(42 + goFit * 34 + (genes.endurance - 50) * 0.28));
  const y3Stay = Math.round(clampGene(48 + stayFit * 26 - (genes.regret - 50) * 0.24));

  // Year 5: Long-term equilibrium based on personality fit + real Zhihu distribution
  const y5Go = Math.round(clampGene(50 + goFit * 38 + zhihuGoShare * 12));
  const y5Stay = Math.round(clampGene(52 + stayFit * 30 + zhihuStayShare * 12 - (genes.regret - 55) * 0.18));

  return [
    {
      yearLabel: "出发前",
      goScore: y0Go,
      stayScore: y0Stay,
      goNote: "理想滤镜最亮",
      stayNote: "熟悉但隐隐倦怠",
    },
    {
      yearLabel: "第 1 年",
      goScore: y1Go,
      stayScore: y1Stay,
      goNote: "现实落差与现金流紧缩期",
      stayNote: "收入稳定，偶有不甘",
    },
    {
      yearLabel: "第 3 年",
      goScore: y3Go,
      stayScore: y3Stay,
      goNote: "暗夜分水岭：韧性决定去留",
      stayNote: "筹码渐厚，天花板浮现",
    },
    {
      yearLabel: "第 5 年",
      goScore: y5Go,
      stayScore: y5Stay,
      goNote: "重建节律，与代价和解",
      stayNote: "自洽安稳，偶想起另一端",
    },
  ];
}

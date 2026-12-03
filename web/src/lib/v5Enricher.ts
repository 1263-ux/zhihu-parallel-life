import type {
  ChoiceRecord,
  DecisionSlip,
  ParallelEcho,
  RoastMood,
  StoryChoice,
  StoryGraph,
  StoryPage,
  TopicPack,
  V5SceneTag,
  VerifiedEvent,
} from "../types/domain";
import { toCanonicalSceneTag } from "./artRegistry";

interface ChoiceEnrichmentSpec {
  nextSceneTag: V5SceneTag;
  roastMood: RoastMood;
  kanshanRoast: string;
}

interface PageEnrichmentSpec {
  sceneTag: V5SceneTag;
  narrative?: string;
  go: ChoiceEnrichmentSpec;
  stay: ChoiceEnrichmentSpec;
}

const TOPIC_V5_ENRICHMENTS: Record<
  string,
  {
    pages: [PageEnrichmentSpec, PageEnrichmentSpec, PageEnrichmentSpec, PageEnrichmentSpec];
    echoTitle: string;
    echoInsight: string;
    kanshanGentleLine: string;
  }
> = {
  "bigtech-to-phd": {
    pages: [
      {
        sceneTag: "night-desk",
        go: {
          nextSceneTag: "pack-box",
          roastMood: "eye-roll",
          kanshanRoast:
            "嘴上说去追逐人类知识边界，我看你是想合法拒回凌晨两点的群消息吧？",
        },
        stay: {
          nextSceneTag: "rain-convenience",
          roastMood: "sip-tea",
          kanshanRoast:
            "离职信都在备忘录敲了三行半，一看下月房租账单，手指头又诚实地按了退格。",
        },
      },
      {
        sceneTag: "lab-lamp",
        go: {
          nextSceneTag: "lab-lamp",
          roastMood: "sigh",
          kanshanRoast:
            "恭喜你把写周报换成了改审稿意见——从有加班费的失眠，升级成了纯公益失眠。",
        },
        stay: {
          nextSceneTag: "night-desk",
          roastMood: "eye-roll",
          kanshanRoast:
            "一边骂工位是围城，一边把人体工学椅调到了最舒服的躺角，身体倒是很诚实嘛。",
        },
      },
      {
        sceneTag: "rain-convenience",
        go: {
          nextSceneTag: "train-sunset",
          roastMood: "soften",
          kanshanRoast:
            "三封审稿拒信都没把你劝退，行吧，我把毒舌咽回去，敬你这股不肯认输的轴劲。",
        },
        stay: {
          nextSceneTag: "lab-lamp",
          roastMood: "sip-tea",
          kanshanRoast:
            "不拿年龄红线去赌一口气不叫怂，成年人把退路算清楚，比喝十碗鸡汤都管用。",
        },
      },
      {
        sceneTag: "train-sunset",
        go: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "存款薄了一截，但醒来不用先摸手机看报警群——这笔账，你自己认领就值了。",
        },
        stay: {
          nextSceneTag: "train-sunset",
          roastMood: "soften",
          kanshanRoast:
            "看清了哪条赛道都得排队，至少今晚下班路上的晚风，不用再替别人叹气了。",
        },
      },
    ],
    echoTitle: "殊途 · 同归：凌晨一点半的同一盏灯",
    echoInsight:
      "一个交还工牌走进实验室，一个留在工位熬过寒冬——可翻到深夜那一页，他们都在学着和『没选的那条路』握手言和。",
    kanshanGentleLine:
      "前四页我嘴欠逗你的。真话只有一句：没有哪条路能免掉颠簸，但认真把苦甜都走成自己故事的人，都没白走。",
  },
  "tier1-vs-hometown": {
    pages: [
      {
        sceneTag: "night-desk",
        go: {
          nextSceneTag: "pack-box",
          roastMood: "sip-tea",
          kanshanRoast:
            "每次挤完晚八点的地铁都想连夜打包回老家，一查退租押金又默默坐回了小板凳。",
        },
        stay: {
          nextSceneTag: "rain-convenience",
          roastMood: "eye-roll",
          kanshanRoast:
            "嘴上嫌弃大城市只有便利店热关东煮，真让你明早离开，你又舍不得这口滚烫的自由。",
        },
      },
      {
        sceneTag: "train-sunset",
        go: {
          nextSceneTag: "lab-lamp",
          roastMood: "sigh",
          kanshanRoast:
            "回老家前两个月像神仙旅居，第三个月七大姑八大姨的相亲局就开始准时打卡咯。",
        },
        stay: {
          nextSceneTag: "night-desk",
          roastMood: "sip-tea",
          kanshanRoast:
            "学会按时下班不内耗，等于在一线城市给自己批了一张精神返乡证。",
        },
      },
      {
        sceneTag: "rain-convenience",
        go: {
          nextSceneTag: "train-sunset",
          roastMood: "soften",
          kanshanRoast:
            "不迷信回县城降维打击，守住自己的小家庭边界——这清醒劲儿省了你三年弯路。",
        },
        stay: {
          nextSceneTag: "pack-box",
          roastMood: "sigh",
          kanshanRoast:
            "承认老家排异反应不丢人，车票买得起，哪里能安放你的手艺哪里就是岸。",
        },
      },
      {
        sceneTag: "train-sunset",
        go: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "少了北上广深的光鲜抬头，换来每天晚饭后慢慢散步的一小时，这买卖不亏。",
        },
        stay: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "留下来不是被房租绑架，是你终于分清了什么是老板的KPI、什么是你自己的日子。",
        },
      },
    ],
    echoTitle: "殊途 · 同归：两座城市同一扇黄昏车窗",
    echoInsight:
      "离开的人在老家想念大城市的边界感，留下的人在地铁里羡慕老家的晚饭香——原来安全感不在地图上，在手里那门带得走的手艺里。",
    kanshanGentleLine:
      "别听网上非黑即白的站队啦。无论留在牌桌还是转身回家，能让你晚上睡个好觉的地方，就是对的坐标。",
  },
  "civil-service-vs-private": {
    pages: [
      {
        sceneTag: "lab-lamp",
        go: {
          nextSceneTag: "lab-lamp",
          roastMood: "eye-roll",
          kanshanRoast:
            "行测申论刚翻开第一页就开始算退休金了？先把资料分析错题改完再做梦喂！",
        },
        stay: {
          nextSceneTag: "night-desk",
          roastMood: "sip-tea",
          kanshanRoast:
            "签私企保底的时候豪气干云，一听同学晒双边公积金，手里的冰美式突然有点酸。",
        },
      },
      {
        sceneTag: "rain-convenience",
        go: {
          nextSceneTag: "train-sunset",
          roastMood: "sigh",
          kanshanRoast:
            "报录比低是有原因的，五年最低服务期不是表格上的一行字，是一千八百顿异乡晚饭。",
        },
        stay: {
          nextSceneTag: "pack-box",
          roastMood: "eye-roll",
          kanshanRoast:
            "白天跟需求扯皮，凌晨爬起来刷行测——年轻人的肝也不是永动机啊朋友。",
        },
      },
      {
        sceneTag: "night-desk",
        go: {
          nextSceneTag: "rain-convenience",
          roastMood: "soften",
          kanshanRoast:
            "周末终于敢把工作群调成免打扰了——虽然工资条波澜不惊，但胃病好了一半。",
        },
        stay: {
          nextSceneTag: "train-sunset",
          roastMood: "sip-tea",
          kanshanRoast:
            "别人攒工龄你攒本事，只要储蓄率够稳，你自己就是自己的铁饭碗。",
        },
      },
      {
        sceneTag: "train-sunset",
        go: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "低开稳走也是种本事，把虚名放平，下班接家人吃顿热乎饭比什么都强。",
        },
        stay: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "不再把上岸当成人生唯一的及格线，先上场再作答，你比当年从容多了。",
        },
      },
    ],
    echoTitle: "殊途 · 同归：围城内外都在找的那份踏实",
    echoInsight:
      "体制内的人在琐碎材料里怀念创造的锐气，私企里的人在深夜加班后渴望不断供的底气——两条斜率不同的曲线，终点都是与焦虑言和。",
    kanshanGentleLine:
      "哪有什么一劳永逸的岸呀。你今天每一次认真的权衡，都是在给五年后的自己攒底气。",
  },
};

function extractEchoKeyword(openingLine: string): string | null {
  const clean = openingLine.trim();
  if (!clean) return null;
  const match = clean.match(
    /(熬夜|裸辞|读博|30岁|35岁|深圳|北京|上海|广州|首付|老家|考公|选调|应届|大厂|迷茫|后悔|房贷|加班)/,
  );
  return match ? match[1] : null;
}

function buildFallbackParallelEcho(
  pack: TopicPack,
  spec: (typeof TOPIC_V5_ENRICHMENTS)[string],
  openingLine: string,
): ParallelEcho {
  const goCandidate =
    pack.events.find((e) => e.stance === "go" && e.quote.length >= 16) ??
    pack.events[0];
  const stayCandidate =
    pack.events.find(
      (e) =>
        e.stance === "stay" &&
        e.contentId !== goCandidate?.contentId &&
        e.authorName !== goCandidate?.authorName &&
        e.quote.length >= 16,
    ) ??
    pack.events.find(
      (e) =>
        e.contentId !== goCandidate?.contentId &&
        e.authorName !== goCandidate?.authorName &&
        e.quote.length >= 14,
    ) ??
    pack.events.find((e) => e.eventId !== goCandidate?.eventId) ??
    pack.events[0];

  const kw = extractEchoKeyword(openingLine);
  const gentlePrefix = kw ? `你在扉页写下「${kw}」的时候，大概也猜到了——` : "";

  return {
    title: spec.echoTitle,
    insight: spec.echoInsight,
    goEvent: goCandidate,
    stayEvent: stayCandidate,
    kanshanGentleLine: `${gentlePrefix}${spec.kanshanGentleLine}`,
  };
}

function synthesizeFallbackSlips(
  pageIdx: number,
  c0: StoryChoice,
  c1: StoryChoice,
  citedEvents: VerifiedEvent[],
  allEvents: VerifiedEvent[],
): DecisionSlip[] {
  const evGo = citedEvents.find((e) => e.stance === "go") ?? citedEvents[0] ?? allEvents[0];
  const evStay =
    citedEvents.find((e) => e.stance === "stay" && e.eventId !== evGo?.eventId) ??
    citedEvents[1] ??
    allEvents.find((e) => e.eventId !== evGo?.eventId) ??
    evGo;
  const evBridge =
    citedEvents.find((e) => e.eventId !== evGo?.eventId && e.eventId !== evStay?.eventId) ??
    allEvents.find((e) => e.stance === "mixed") ??
    evStay;

  return [
    {
      id: `fb-p${pageIdx + 1}-s1`,
      tag: "心气筹码",
      label: c0.label,
      surfacePromise: c0.subtext || "把不甘心放在前面，亲自试一次未知的可能",
      xrayNote: `${evGo?.votes ?? 1}赞实录：${(evGo?.quote || "新赛道的头两年往往伴随着隐形落差").slice(0, 34)}…`,
      stanceWeight: "go",
      previewSceneTag: toCanonicalSceneTag(c0.nextSceneTag || "pack-box"),
      hoverWhisper: "手刚碰到这张筹码，心气涨了，但现金流和时序可要跟着承压咯。",
      hoverMood: c0.roastMood || "eye-roll",
      stampDelta: c0.stampDelta,
      citedEventId: evGo?.eventId || "",
      citedEvent: evGo,
    },
    {
      id: `fb-p${pageIdx + 1}-s2`,
      tag: "底气筹码",
      label: c1.label,
      surfacePromise: c1.subtext || "先握紧看得见的确定性与现金流安全垫",
      xrayNote: `${evStay?.votes ?? 3}赞对照：${(evStay?.quote || "留在熟悉轨道同样要面对窗口期与消耗").slice(0, 34)}…`,
      stanceWeight: "stay",
      previewSceneTag: toCanonicalSceneTag(c1.nextSceneTag || "night-desk"),
      hoverWhisper: "稳字当头确实踏实，就是半夜偶尔还会想起没去试的那条路。",
      hoverMood: c1.roastMood || "sip-tea",
      stampDelta: c1.stampDelta,
      citedEventId: evStay?.eventId || "",
      citedEvent: evStay,
    },
    {
      id: `fb-p${pageIdx + 1}-s3`,
      tag: "退路筹码",
      label: "预留随时止损与转身的缓冲阀",
      surfacePromise: "不签孤注一掷的契约，给自己保留半年容错窗口",
      xrayNote: `${evBridge?.votes ?? 5}赞经验：${(evBridge?.quote || "提前留好备选方案的人，走哪边都不至于失速").slice(0, 34)}…`,
      stanceWeight: "bridge",
      previewSceneTag: "rain-convenience",
      hoverWhisper: "知道给自己留把雨伞再出门，这枚章盖得挺清醒。",
      hoverMood: "soften",
      stampDelta: { savings: 4, passion: 4, timeline: 4, fallback: 12 },
      citedEventId: evBridge?.eventId || "",
      citedEvent: evBridge,
    },
  ];
}

export function enrichStoryForV5(
  story: StoryGraph,
  pack: TopicPack,
  userOpeningLine: string,
  serverParallelEcho?: ParallelEcho,
): StoryGraph {
  const spec =
    TOPIC_V5_ENRICHMENTS[pack.topic.id] ?? TOPIC_V5_ENRICHMENTS["bigtech-to-phd"];
  const kw = extractEchoKeyword(userOpeningLine);
  const eventMap = new Map(pack.events.map((e) => [e.eventId, e]));

  const enrichSlipsList = (
    rawSlips: DecisionSlip[] | undefined,
    idx: number,
    c0: StoryChoice,
    c1: StoryChoice,
    citePool: VerifiedEvent[],
  ): DecisionSlip[] => {
    if (!rawSlips || rawSlips.length < 3) {
      return synthesizeFallbackSlips(idx, c0, c1, citePool, pack.events);
    }
    return rawSlips.map((s, sIdx) => {
      const resolvedEv =
        s.citedEvent ||
        eventMap.get(s.citedEventId) ||
        citePool[sIdx % Math.max(1, citePool.length)] ||
        pack.events[0];
      return {
        ...s,
        previewSceneTag: toCanonicalSceneTag(s.previewSceneTag),
        citedEvent: resolvedEv,
      };
    });
  };

  const pages = story.pages.map((page, idx) => {
    const pSpec = spec.pages[idx] ?? spec.pages[0];
    const [c0, c1] = page.choices;

    const enrichChoice = (
      ch: typeof c0,
      isFirst: boolean,
    ): typeof c0 => {
      const cSpec =
        ch.stance === "go"
          ? pSpec.go
          : ch.stance === "stay"
            ? pSpec.stay
            : isFirst
              ? pSpec.go
              : pSpec.stay;

      let roast = ch.kanshanRoast || cSpec.kanshanRoast;
      if (!ch.kanshanRoast && idx === 0 && kw && !roast.includes(kw)) {
        roast = `刚在扉页提了「${kw}」，这会儿倒挺干脆——${roast}`;
      }

      return {
        ...ch,
        kanshanRoast: roast,
        roastMood: ch.roastMood || cSpec.roastMood,
        nextSceneTag: ch.nextSceneTag
          ? toCanonicalSceneTag(ch.nextSceneTag)
          : cSpec.nextSceneTag,
      };
    };

    const enrichedChoices: [StoryChoice, StoryChoice] = [
      enrichChoice(c0, true),
      enrichChoice(c1, false),
    ];

    let enrichedStayBranch = page.stayBranch;
    if (page.stayBranch) {
      const [sbc0, sbc1] = page.stayBranch.choices;
      const sbChoices: [StoryChoice, StoryChoice] = [
        enrichChoice(sbc0, true),
        enrichChoice(sbc1, false),
      ];
      enrichedStayBranch = {
        ...page.stayBranch,
        v5SceneTag: toCanonicalSceneTag(
          page.stayBranch.v5SceneTag || page.stayBranch.sceneTag,
        ),
        choices: sbChoices,
        slips: enrichSlipsList(
          page.stayBranch.slips,
          idx,
          sbChoices[0],
          sbChoices[1],
          page.stayBranch.citedEvents,
        ),
      };
    }

    return {
      ...page,
      sceneTag: toCanonicalSceneTag(
        idx === 0 ? pSpec.sceneTag : page.v5SceneTag || page.sceneTag || pSpec.sceneTag,
      ),
      choices: enrichedChoices,
      slips: enrichSlipsList(
        page.slips,
        idx,
        enrichedChoices[0],
        enrichedChoices[1],
        page.citedEvents,
      ),
      ...(enrichedStayBranch ? { stayBranch: enrichedStayBranch } : {}),
    };
  });

  const parallelEcho: ParallelEcho =
    serverParallelEcho ||
    story.parallelEcho ||
    buildFallbackParallelEcho(pack, spec, userOpeningLine);

  return {
    ...story,
    pages,
    parallelEcho,
  };
}

/**
 * Causal Dual-Branch Router:
 * If the player has stayed on the conservative/anchor path so far (`!history.some(h => h.stance === "go")`)
 * on Acts 2-4 (`pageIndex >= 1`) and `page.stayBranch` exists, resolves the page into the genuine
 * `stayBranch` storyline (with its own title, narrative, scene, verbatim Zhihu quotes, and slips).
 * If they departed (`stance === "go"`) on Act 1 — or pivoted to `go` mid-way — resolves into the `go` track!
 */
export function resolveCausalStoryPage(
  page: StoryPage,
  history: ChoiceRecord[],
): StoryPage {
  const hasDepartedSoFar = history.some((h) => h.stance === "go");
  if (page.pageIndex >= 1 && history.length > 0 && !hasDepartedSoFar && page.stayBranch) {
    const sb = page.stayBranch;
    return {
      ...page,
      id: `${page.id}-staybranch`,
      title: sb.title,
      sceneTag: toCanonicalSceneTag(sb.v5SceneTag || sb.sceneTag),
      narrative: sb.narrative,
      kanshanComment: sb.kanshanComment,
      citedEventIds: sb.citedEventIds,
      citedEvents: sb.citedEvents,
      choices: sb.choices,
      slips: sb.slips || page.slips,
    };
  }
  return page;
}

export function ensureEventAuthorDisplay(ev: VerifiedEvent): string {
  const name = (ev.authorName || "").trim();
  if (!name) return "知乎用户";
  return name;
}

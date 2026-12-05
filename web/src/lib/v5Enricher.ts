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
  "pivot-to-ai": {
    pages: [
      {
        sceneTag: "night-desk",
        go: {
          nextSceneTag: "lab-lamp",
          roastMood: "soften",
          kanshanRoast:
            "把下班刷短视频的时间全换成调接口和看报错日志，这股狠劲先给你记一功。",
        },
        stay: {
          nextSceneTag: "night-desk",
          roastMood: "sip-tea",
          kanshanRoast:
            "不交两万块智商税、先拿老板的老业务练手——这波稳健操作我给满分。",
        },
      },
      {
        sceneTag: "lab-lamp",
        go: {
          nextSceneTag: "lab-lamp",
          roastMood: "sigh",
          kanshanRoast:
            "五十份简历换来三个已读不回还肯继续改仓库，你总算摸到真工程门槛了。",
        },
        stay: {
          nextSceneTag: "rain-convenience",
          roastMood: "eye-roll",
          kanshanRoast:
            "把三天报表缩成两小时千万别声张太快，不然明天老板就给你加双倍KPI咯。",
        },
      },
      {
        sceneTag: "rain-convenience",
        go: {
          nextSceneTag: "train-sunset",
          roastMood: "soften",
          kanshanRoast:
            "泡沫退潮后还能替公司真金白银省下成本的人，从来不怕模型每周换代。",
        },
        stay: {
          nextSceneTag: "night-desk",
          roastMood: "sip-tea",
          kanshanRoast:
            "懂五年行业黑话又会搭自动化工作流，这碗复合饭可比纯卷算法香多了。",
        },
      },
      {
        sceneTag: "train-sunset",
        go: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "从外行硬啃成能扛生产系统的老手，这四年的报错日志没白熬。",
        },
        stay: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "没跟风裸辞也稳稳吃到了技术红利，适合自己节奏的转型才最抗周期。",
        },
      },
    ],
    echoTitle: "殊途 · 同归：技术浪潮退去后留下的真手艺",
    echoInsight:
      "全力跨界的人在工程深水区补齐业务课，守住本行的人把新工具长成了护城河——真正值钱的从来不是风口标签，而是解决真问题的能力。",
    kanshanGentleLine:
      "别怕自己入场晚。每一次技术浪潮里，最后站稳脚跟的都是把小事做扎实的人。",
  },
  "study-abroad-vs-domestic": {
    pages: [
      {
        sceneTag: "night-desk",
        go: {
          nextSceneTag: "pack-box",
          roastMood: "eye-roll",
          kanshanRoast:
            "汇率刚算完三遍就敢点确认缴纳押金，看来你是真想去异国超市练厨艺了！",
        },
        stay: {
          nextSceneTag: "night-desk",
          roastMood: "sip-tea",
          kanshanRoast:
            "把几十万学费留在卡里吃利息、直接进组攒三年工龄，这算盘珠子打得够响。",
        },
      },
      {
        sceneTag: "lab-lamp",
        go: {
          nextSceneTag: "rain-convenience",
          roastMood: "sigh",
          kanshanRoast:
            "赶完英文Due在雨夜自己煮挂面的时候，才懂什么叫花钱买一场高密度成年礼。",
        },
        stay: {
          nextSceneTag: "lab-lamp",
          roastMood: "sip-tea",
          kanshanRoast:
            "朋友圈看同学晒欧洲雪景是有点酸，但看看自己涨起来的年终奖又瞬间治愈了。",
        },
      },
      {
        sceneTag: "rain-convenience",
        go: {
          nextSceneTag: "train-sunset",
          roastMood: "soften",
          kanshanRoast:
            "跨时区凌晨三点投秋招还没崩心态，这身抗压皮实劲儿早就值回半张机票了。",
        },
        stay: {
          nextSceneTag: "train-sunset",
          roastMood: "soften",
          kanshanRoast:
            "别人还在倒时差海投时你已经独立带项目了，时间差换来的身位很实在。",
        },
      },
      {
        sceneTag: "train-sunset",
        go: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "不再拿起薪除学费算回本周期了？恭喜你，那段独自闯世界的底气已经长进骨头里。",
        },
        stay: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "没花那笔留学预算，你也靠实战攒出了随时能买机票看世界的自由。",
        },
      },
    ],
    echoTitle: "殊途 · 同归：五十万预算买回的两种开阔",
    echoInsight:
      "远渡重洋的人用孤独换来了在陌生规则里求生的韧性，留在主场的人用实战攒下了踏实的行业筹码——见天地与见自己，本就不止一条航线。",
    kanshanGentleLine:
      "世界不会因为一张机票突然变简单，也不会因为留在原地就关上窗户。你认真走过的路都算数。",
  },
  "love-vs-career": {
    pages: [
      {
        sceneTag: "train-sunset",
        go: {
          nextSceneTag: "pack-box",
          roastMood: "sigh",
          kanshanRoast:
            "退掉攒了三年人脉的城市工位去奔赴同城——记得把自己的简历也一起打包好呀。",
        },
        stay: {
          nextSceneTag: "night-desk",
          roastMood: "sip-tea",
          kanshanRoast:
            "高铁票积分都快攒成白金卡了，守住上升期饭碗的清醒我先替你点个赞。",
        },
      },
      {
        sceneTag: "rain-convenience",
        go: {
          nextSceneTag: "rain-convenience",
          roastMood: "eye-roll",
          kanshanRoast:
            "终于不用周日晚上在检票口抹眼泪了，但新城市面试压薪水的时候可别委屈往肚里咽。",
        },
        stay: {
          nextSceneTag: "lab-lamp",
          roastMood: "sigh",
          kanshanRoast:
            "升职庆功宴散场后对着屏幕吃一人份外卖，异地恋最怕的果然不是距离是时差。",
        },
      },
      {
        sceneTag: "night-desk",
        go: {
          nextSceneTag: "train-sunset",
          roastMood: "soften",
          kanshanRoast:
            "在新城市重新长出了自己的朋友圈和主业底盘，这才是真正的双向奔赴嘛。",
        },
        stay: {
          nextSceneTag: "train-sunset",
          roastMood: "soften",
          kanshanRoast:
            "约定了明确汇合时间表而不是无限消耗，成熟大人的感情就该这么敞亮。",
        },
      },
      {
        sceneTag: "train-sunset",
        go: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "当年担心的牺牲感没变成怨气，因为你从来没把自我一块儿交出去。",
        },
        stay: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "先站稳自己的脚跟再去拥抱别人，无论结局哪一种，你都没有辜负当年的自己。",
        },
      },
    ],
    echoTitle: "殊途 · 同归：晚点高铁与不曾熄灭的独立灯火",
    echoInsight:
      "奔赴同城的人在烟火日常里重建事业坐标，留守主场的人在成长阵痛里确认爱的边界——最好的亲密关系，从来不需要以弄丢自己为赎金。",
    kanshanGentleLine:
      "勇敢去爱和勇敢爱自己从来不冲突。只要手心里还握着随时出发的能力，选哪座城都不算输。",
  },
  "startup-vs-stable": {
    pages: [
      {
        sceneTag: "night-desk",
        go: {
          nextSceneTag: "pack-box",
          roastMood: "eye-roll",
          kanshanRoast:
            "刚交完工牌就觉得自己是乔布斯分斯了？下个月全额自缴社保的时候可别肉疼喂！",
        },
        stay: {
          nextSceneTag: "night-desk",
          roastMood: "sip-tea",
          kanshanRoast:
            "白天用公司咖啡机续命，晚上回家偷偷搞副业MVP——这波旱涝保收属实让你玩明白了。",
        },
      },
      {
        sceneTag: "rain-convenience",
        go: {
          nextSceneTag: "lab-lamp",
          roastMood: "sigh",
          kanshanRoast:
            "以前在大厂只管写核心逻辑，现在连开发票和催尾款都得自己上，自由的标价挺真实吧？",
        },
        stay: {
          nextSceneTag: "rain-convenience",
          roastMood: "eye-roll",
          kanshanRoast:
            "看着周报里八百字的跨部门对齐黑话叹气，但月底工资到账提示音还是挺悦耳的。",
        },
      },
      {
        sceneTag: "lab-lamp",
        go: {
          nextSceneTag: "train-sunset",
          roastMood: "soften",
          kanshanRoast:
            "砍掉虚荣排面、守住正向现金流闭环，活下来的小而美比PPT独角兽酷多了。",
        },
        stay: {
          nextSceneTag: "train-sunset",
          roastMood: "sip-tea",
          kanshanRoast:
            "主业稳拿高绩效、下班保有随时单干的客户池，这安全垫厚得我都羡慕。",
        },
      },
      {
        sceneTag: "train-sunset",
        go: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "不再羡慕别人的大厂职级抬头，能自己决定周三下午去晒太阳，就是你的勋章。",
        },
        stay: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "把平台当杠杆而不是拐杖，留在牌桌上稳扎稳打的人同样掌着自己的方向盘。",
        },
      },
    ],
    echoTitle: "殊途 · 同归：工牌内外都在修炼的反脆弱账本",
    echoInsight:
      "裸辞单干的人在风浪里学会了敬畏现金流，留在平台的人在周期里攒足了随时独立的手艺——所谓自由，不是没有老板，而是随时拥有说不的底气。",
    kanshanGentleLine:
      "不管是做一艘闯海的快艇，还是在大船上练好掌舵，只要账本清醒、手艺在身，风往哪吹都不慌。",
  },
  "marriage-vs-single": {
    pages: [
      {
        sceneTag: "night-desk",
        go: {
          nextSceneTag: "train-sunset",
          roastMood: "soften",
          kanshanRoast:
            "不是为了应付过年催婚才点头，是真想和这个人搭伙过日子——那看山先备好份子钱啦。",
        },
        stay: {
          nextSceneTag: "morning-window",
          roastMood: "sip-tea",
          kanshanRoast:
            "把催婚亲戚群一键折叠，周末睡到自然醒去逛花市——高质量独身的快乐谁懂啊。",
        },
      },
      {
        sceneTag: "rain-convenience",
        go: {
          nextSceneTag: "night-desk",
          roastMood: "sigh",
          kanshanRoast:
            "浪漫滤镜一过就是谁洗碗和两家过年回谁家的辩论赛，烟火气里全是沟通学分。",
        },
        stay: {
          nextSceneTag: "rain-convenience",
          roastMood: "sigh",
          kanshanRoast:
            "平时自由得像风，就是半夜发烧自己爬起来找退烧药的时候，确实有点考验心态。",
        },
      },
      {
        sceneTag: "lab-lamp",
        go: {
          nextSceneTag: "train-sunset",
          roastMood: "soften",
          kanshanRoast:
            "给彼此留出独处半小时的树洞空间，搭伙过日子最舒服的状态就是亲密有间。",
        },
        stay: {
          nextSceneTag: "lab-lamp",
          roastMood: "soften",
          kanshanRoast:
            "重疾险、体检卡和三五老友搭子全配齐，你把一个人的抗风险系统搭得比谁都稳。",
        },
      },
      {
        sceneTag: "train-sunset",
        go: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "风雨夜回家永远有盏留给你的玄关灯，这份热气腾腾的羁绊，值得你当初的勇敢。",
        },
        stay: {
          nextSceneTag: "morning-window",
          roastMood: "soften",
          kanshanRoast:
            "不因年龄数字仓促交卷，三十五岁的清晨阳光洒在自己的书桌上，体面又敞亮。",
        },
      },
    ],
    echoTitle: "殊途 · 同归：两扇窗里的万家灯火与自在人间",
    echoInsight:
      "步入婚姻的人在琐碎磨合里修出了并肩抗风浪的默契，选择独身的人在清醒规划里活出了丰盈舒展的秩序——幸福从没有标准课时表。",
    kanshanGentleLine:
      "三十岁不是交卷铃声，只是你终于看清自己想要什么生活的开场哨。两个人热闹好，一个人清欢也好。",
  },
};

function extractEchoKeyword(openingLine: string): string | null {
  const clean = openingLine.trim();
  if (!clean) return null;
  const match = clean.match(
    /(熬夜|裸辞|读博|30岁|35岁|深圳|北京|上海|广州|首付|老家|考公|选调|应届|大厂|转行|大模型|留学|异地|创业|自由职业|结婚|催婚|单身|独身|迷茫|后悔|房贷|加班)/,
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

    const fallbackSlices = [
      {
        kind: "wechat",
        sender: "置顶好友",
        timestamp: "23:42",
        body: `刚看你还在纠结「${(userOpeningLine || pack.topic.title).slice(0, 22)}」，不管最后选哪边，周末出来吃顿热乎的。`,
      },
      {
        kind: "sms-bill",
        sender: "月度账单提醒",
        timestamp: "09:15",
        body: "第 2 年磨合期收支已结算：褪去最初的新鲜感，规律作息与应急储备金成了最踏实的锚。",
      },
      {
        kind: "email",
        sender: "阶段回执",
        timestamp: "18:06",
        body: `关于《${pack.topic.title}》第 3 年深水区的确认函：熬过排异期后，你攒下的真实作品开始说话了。`,
      },
      {
        kind: "memo",
        sender: "深夜备忘录",
        timestamp: "01:18",
        body: "写给当初站在岔路口的自己：不必替没走的那条路叹气，认真走过的每一步都算数。",
      },
    ];

    return {
      ...page,
      sceneTag: toCanonicalSceneTag(
        idx === 0 ? pSpec.sceneTag : page.v5SceneTag || page.sceneTag || pSpec.sceneTag,
      ),
      choices: enrichedChoices,
      realitySlice: page.realitySlice || fallbackSlices[idx] || fallbackSlices[0],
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

/** Strip redundant outer quotation marks so wrapping with `“...”` never produces `““`. */
export function stripOuterQuotes(text: string): string {
  return String(text || "")
    .trim()
    .replace(/^[“"「『]+/, "")
    .replace(/[”"」』]+$/, "")
    .trim();
}

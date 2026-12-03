#!/usr/bin/env node
/**
 * scripts/upgrade-interactive-stories.mjs
 * 为三大核心可玩议题注入：
 * 1. 纯净真人知乎引文（剔除机构号/跑题句/重复答主）
 * 2. 第 2-4 幕真·因果双线分叉（go 主线 vs stayBranch 留守线，各自独立叙事、插画与真实知乎原答）
 * 3. 每幕「3 选 2 落章取舍便签 (slips)」+「掀折角红笔探雷批注 (xrayNote)」+「悬停实时画面/印章拉扯预演」
 * 4. 同步写入 topics/<id>/story.json 与 web/public/topics/<id>/story.json
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

function loadEventsMap(topicId) {
  const raw = JSON.parse(
    fs.readFileSync(path.join(ROOT, "topics", topicId, "events.json"), "utf8")
  );
  const list = Array.isArray(raw) ? raw : raw.events || [];
  return new Map(list.map((e) => [e.eventId, e]));
}

function hydrateIds(eventsMap, ids, context) {
  return ids.map((id) => {
    const ev = eventsMap.get(id);
    if (!ev) {
      throw new Error(`[upgrade-interactive-stories] Missing eventId "${id}" in ${context}`);
    }
    return structuredClone(ev);
  });
}

const UPGRADES = {
  // ===========================================================================
  // 1. 大厂裸辞读博 (bigtech-to-phd)
  // ===========================================================================
  "bigtech-to-phd": {
    parallelEcho: {
      title: "殊途 · 同归：凌晨一点半的同一盏灯",
      goEventId: "bigtech-to-phd-ev-04",
      stayEventId: "bigtech-to-phd-ev-05",
      insight:
        "一个交出工牌走进实验室改审稿意见，一个留在双屏工位熬过架构重组——翻到深夜那一页，两边都在学着为自己的选择认账。",
      kanshanGentleLine:
        "前四页我嘴欠逗你的。真话只有一句：没有哪条路能免掉颠簸，但把暗坑看清了再迈步的人，走哪边都不算输。",
    },
    pages: [
      // -------------------- 第 1 幕（决定前 · 起点共线） --------------------
      {
        pageIndex: 0,
        title: "第一幕 · 雨夜工牌与拟录取通知",
        narrative:
          "凌晨一点的写字楼外飘着细雨，双屏上还挂着没合入的代码，手机却亮起博导发来的拟录取确认。一边是每月准时落袋的体面年包，一边是再不试就彻底关门的学术门票。",
        kanshanComment:
          "先别急着拍板——掀开右下角折角看看，813赞的少年意气和1赞里少赚百万的账单，写的可是同一扇门。",
        citedEventIds: [
          "bigtech-to-phd-ev-58",
          "bigtech-to-phd-ev-21",
          "bigtech-to-phd-ev-01",
        ],
        choices: {
          go: {
            kanshanRoast: "嘴上说去追逐人类知识边界，我看你是想合法拒回凌晨两点的报警群吧？",
            roastMood: "eye-roll",
            nextSceneTag: "pack-box",
            citedEventIds: ["bigtech-to-phd-ev-58", "bigtech-to-phd-ev-35"],
          },
          stay: {
            kanshanRoast: "离职信在备忘录敲了三行半，一算四年少赚一百万，手指头又诚实地按了退格。",
            roastMood: "sip-tea",
            nextSceneTag: "night-desk",
            citedEventIds: ["bigtech-to-phd-ev-21", "bigtech-to-phd-ev-05"],
          },
        },
        slips: [
          {
            id: "b2p-p1-s1",
            tag: "心气筹码",
            label: "奔赴论文写自己名字的四年",
            surfacePromise: "告别给业务拧螺丝，攒一份带得走的学术资产",
            xrayNote: "1赞实账：脱产4到5年账面少赚一百多万，月均补助仅三千出头",
            stanceWeight: "go",
            previewSceneTag: "pack-box",
            hoverWhisper: "手刚碰到离职箱，顶上的『底气』印章就已经开始发抖咯。",
            hoverMood: "eye-roll",
            stampDelta: { savings: -18, passion: 18, timeline: -8, fallback: -8 },
            citedEventId: "bigtech-to-phd-ev-35",
          },
          {
            id: "b2p-p1-s2",
            tag: "底气筹码",
            label: "攥紧每月准时落袋的大厂现金流",
            surfacePromise: "不断社保不断粮，用银行卡余额抵抗大环境寒意",
            xrayNote: "4赞痛点：重复迭代消耗心气，再拖两年就彻底撞上35岁申博与考编红线",
            stanceWeight: "stay",
            previewSceneTag: "night-desk",
            hoverWhisper: "想保住工资条？行，那明天早会继续对齐颗粒度，别叹气就行。",
            hoverMood: "sip-tea",
            stampDelta: { savings: 16, passion: -12, timeline: 6, fallback: 8 },
            citedEventId: "bigtech-to-phd-ev-21",
          },
          {
            id: "b2p-p1-s3",
            tag: "退路筹码",
            label: "锁死「随时可转硕或撤回」的安全阀",
            surfacePromise: "不签卖身契，先探清导师人品与毕业底线再押注",
            xrayNote: "813赞铁律：哪怕真去读，也得保住搞抑郁前随时quit或转硕的退路权",
            stanceWeight: "bridge",
            previewSceneTag: "rain-convenience",
            hoverWhisper: "哟，学聪明了，知道带把降落伞再往外跳？这枚章盖得不亏。",
            hoverMood: "soften",
            stampDelta: { savings: 2, passion: 4, timeline: 4, fallback: 14 },
            citedEventId: "bigtech-to-phd-ev-04",
          },
        ],
      },

      // -------------------- 第 2 幕（第 1 年 · 真双线分叉！） --------------------
      {
        pageIndex: 1,
        // GO 主线：真的辞职进了实验室
        title: "第二幕 · 工牌归零后的实验室台灯",
        narrative:
          "脱产博一的秋天静得让人心慌。以前在大厂发版有人喝彩，如今从早坐到晚看文献改PPT到凌晨，银行卡每月只进账三千五补助，开题构思还被导师一句话推翻。",
        kanshanComment:
          "欢迎来到没有加班费的纯公益熬夜局——掀开折角看看，博一最怕的不是做错实验，是不敢动手。",
        citedEventIds: [
          "bigtech-to-phd-ev-44",
          "bigtech-to-phd-ev-51",
          "bigtech-to-phd-ev-24",
        ],
        choices: {
          go: {
            kanshanRoast: "把写周报换成了啃台架数据，虽然月底准时月光，但眼神比在工位时亮多了。",
            roastMood: "soften",
            nextSceneTag: "lab-lamp",
            citedEventIds: ["bigtech-to-phd-ev-47", "bigtech-to-phd-ev-24"],
          },
          stay: {
            kanshanRoast: "一边改开题PPT一边偷偷刷招聘软件——承认心里打鼓不丢人，留条后路睡得香。",
            roastMood: "sigh",
            nextSceneTag: "rain-convenience",
            citedEventIds: ["bigtech-to-phd-ev-40", "bigtech-to-phd-ev-51"],
          },
        },
        slips: [
          {
            id: "b2p-p2-go-s1",
            tag: "心气筹码",
            label: "泡在实验室摸透每台设备脾气",
            surfacePromise: "放下前大厂身段从打杂做起，把工程底子炼成科研手感",
            xrayNote: "74赞实录：头半年看文献看到眼酸，一个半月构思常被现实一击即碎",
            stanceWeight: "go",
            previewSceneTag: "lab-lamp",
            hoverWhisper: "绿罩台灯一开就是十一点，博士那点补助可不够你点夜宵外卖啊。",
            hoverMood: "sigh",
            stampDelta: { savings: -10, passion: 14, timeline: 4, fallback: -4 },
            citedEventId: "bigtech-to-phd-ev-47",
          },
          {
            id: "b2p-p2-go-s2",
            tag: "底气筹码",
            label: "接点老东家远程私活补贴空钱包",
            surfacePromise: "不当伸手向家里要钱的大龄学生，守住体面生活线",
            xrayNote: "116赞提醒：精力分叉极易拖慢开题节点，时间节点在博一格外要命",
            stanceWeight: "stay",
            previewSceneTag: "rain-convenience",
            hoverWhisper: "便利店关东煮配外包代码？钱包回血了，小心组会上被导师点名。",
            hoverMood: "eye-roll",
            stampDelta: { savings: 12, passion: -6, timeline: -8, fallback: 8 },
            citedEventId: "bigtech-to-phd-ev-51",
          },
          {
            id: "b2p-p2-go-s3",
            tag: "退路筹码",
            label: "死盯三年毕业硬指标，绝不恋战冷门坑",
            surfacePromise: "只选有算力与师兄带路的方向，把按期毕业刻在桌角",
            xrayNote: "71赞前车之鉴：有人博一果断换课题止损，才换来第三年末顺利答辩",
            stanceWeight: "bridge",
            previewSceneTag: "lab-lamp",
            hoverWhisper: "经历过职场毒打的人就是不一样，知道先把毕业路线图焊死。",
            hoverMood: "sip-tea",
            stampDelta: { savings: 0, passion: 4, timeline: 10, fallback: 10 },
            citedEventId: "bigtech-to-phd-ev-24",
          },
        ],
        // STAY 分支：第 1 幕选了留在工位！彻底告别假分支！
        stayBranch: {
          title: "第二幕 · 留在工位的晋升榜与深夜冷美式",
          sceneTag: "office-rain",
          v5SceneTag: "rain-convenience",
          narrative:
            "婉拒脱产后第一年，银行卡多了二十万存款，可新一轮组织架构调整也如期而至。同组有人连升两级春风得意，也有人一年半没产出开始内部流转，你端着便利店热汤看着窗外雨丝出神。",
          kanshanComment:
            "留在大厂也不是旱涝保收的保险箱——掀开折角看看，有人连升两级，也有人因为不愿死卷绩效落在了校招生后面。",
          citedEventIds: [
            "bigtech-to-phd-ev-63",
            "bigtech-to-phd-ev-33",
            "bigtech-to-phd-ev-56",
          ],
          choices: [
            {
              id: "p2-staybranch-go",
              label: "白天扛住业务，夜里偷偷备考套磁留火种",
              subtext: "不断现金流的前提下，花四个月试探学术门票",
              stance: "go",
              stampDelta: { savings: 6, passion: 12, timeline: -6, fallback: 6 },
              consequence: "你在下班后的台灯下重新摊开文献，不裸辞先拿稳筹码。",
              kanshanRoast: "白天改线上Bug晚上啃论文？行，这波『带薪备考』把算盘珠子拨得噼啪响。",
              roastMood: "eye-roll",
              nextSceneTag: "lab-lamp",
              citedEventIds: ["bigtech-to-phd-ev-56", "bigtech-to-phd-ev-31"],
            },
            {
              id: "p2-staybranch-stay",
              label: "彻底放下读博执念，扑进大模型核心业务抢职级",
              subtext: "既然留下来了就别三心二意，先把市场身价打出来",
              stance: "stay",
              stampDelta: { savings: 14, passion: 4, timeline: 8, fallback: 10 },
              consequence: "你关掉了高校招生简章，主动接下了团队最硬的业务重构。",
              kanshanRoast: "想通了『硕士够在代码堆里混口好饭吃』？不内耗的打工人最可怕。",
              roastMood: "sip-tea",
              nextSceneTag: "night-desk",
              citedEventIds: ["bigtech-to-phd-ev-63", "bigtech-to-phd-ev-79"],
            },
          ],
          slips: [
            {
              id: "b2p-p2-stay-s1",
              tag: "底气筹码",
              label: "死磕核心业务产出，冲刺年内晋升涨薪",
              surfacePromise: "留在牌桌上就要赢筹码，把年包再往上抬一个台阶",
              xrayNote: "98赞观察：跟对核心产品线能连升两级，但一旦业务变动照样流转",
              stanceWeight: "stay",
              previewSceneTag: "night-desk",
              hoverWhisper: "人体工学椅调直了？看来今晚这顿加班餐你是准备主动报销啊。",
              hoverMood: "sip-tea",
              stampDelta: { savings: 14, passion: 2, timeline: 6, fallback: 6 },
              citedEventId: "bigtech-to-phd-ev-63",
            },
            {
              id: "b2p-p2-stay-s2",
              tag: "心气筹码",
              label: "下班后雷打不动学四小时，带薪套磁申博",
              surfacePromise: "不丢饭碗先拿录取offer，拒绝盲目裸辞空窗",
              xrayNote: "596赞亲历：白天上班晚上备考连轴转四个月，作息极度考验体力",
              stanceWeight: "go",
              previewSceneTag: "lab-lamp",
              hoverWhisper: "偷偷在工位背单词看顶会？只要别投屏时切错窗口，我看好你。",
              hoverMood: "eye-roll",
              stampDelta: { savings: 4, passion: 12, timeline: -6, fallback: 8 },
              citedEventId: "bigtech-to-phd-ev-56",
            },
            {
              id: "b2p-p2-stay-s3",
              tag: "退路筹码",
              label: "拒绝无意义996消耗，骑驴找马看国央企与外企",
              surfacePromise: "趁未满35岁黄金线，用大厂技术履历换更稳的岸",
              xrayNote: "5赞实情：在稳态单位若不肯卷加班，绩效可能还不如刚来的校招生",
              stanceWeight: "bridge",
              previewSceneTag: "rain-convenience",
              hoverWhisper: "不拿命换绩效，留点力气挑下家，这才是老油条的生存智慧嘛。",
              hoverMood: "soften",
              stampDelta: { savings: 6, passion: 2, timeline: 6, fallback: 12 },
              citedEventId: "bigtech-to-phd-ev-33",
            },
          ],
        },
      },

      // -------------------- 第 3 幕（第 2-3 年 · 深水区分水岭） --------------------
      {
        pageIndex: 2,
        title: "第三幕 · 审稿拒信与三十五岁时钟",
        narrative:
          "博三的梅雨季格外漫长。小论文连续三次被拒，周末不想出门却在实验室坐立难安；更刺眼的是朋友圈里前同事晒出新房钥匙，而你离 35 岁教职年龄红线只剩两年。",
        kanshanComment:
          "1460赞的博士长文写透了这种失重感——掀开折角看看，硬熬顶会还是务实保毕业，代价天差地别。",
        citedEventIds: [
          "bigtech-to-phd-ev-61",
          "bigtech-to-phd-ev-41",
          "bigtech-to-phd-ev-28",
        ],
        choices: {
          go: {
            kanshanRoast: "三封拒信都没把你劝退，行，我把毒舌咽回去，敬你这股不肯认输的轴劲。",
            roastMood: "soften",
            nextSceneTag: "train-sunset",
            citedEventIds: ["bigtech-to-phd-ev-61", "bigtech-to-phd-ev-70"],
          },
          stay: {
            kanshanRoast: "不跟顶会死磕面子、先把学位证揣兜里——能在35岁前全身而退就是赢家。",
            roastMood: "sip-tea",
            nextSceneTag: "rain-convenience",
            citedEventIds: ["bigtech-to-phd-ev-28", "bigtech-to-phd-ev-37"],
          },
        },
        slips: [
          {
            id: "b2p-p3-go-s1",
            tag: "心气筹码",
            label: "咬牙重做核心实验，哪怕延毕半年也要发顶刊",
            surfacePromise: "没有硬核一作敲不开好高校的门，宁可慢一点也要代表作",
            xrayNote: "4赞血泪：预估四年结果延了一年半，36岁拿证时公办本科教职已超龄",
            stanceWeight: "go",
            previewSceneTag: "lab-lamp",
            hoverWhisper: "想赌顶刊？先算算身份证上的年份，35岁那道闸门可不讲人情哦。",
            hoverMood: "sigh",
            stampDelta: { savings: -12, passion: 14, timeline: -14, fallback: -8 },
            citedEventId: "bigtech-to-phd-ev-37",
          },
          {
            id: "b2p-p3-go-s2",
            tag: "时序筹码",
            label: "收敛野心先凑齐毕业小论文，死保按期拿证",
            surfacePromise: "先下牌桌保住年龄窗口，绝不让自己在实验室耗成孤岛",
            xrayNote: "71赞双刃剑：提前答辩虽能避开延毕，但论文未正式见刊时求职也会卡壳",
            stanceWeight: "stay",
            previewSceneTag: "train-sunset",
            hoverWhisper: "先毕业再谈理想，这句大实话多少人延到博六才悟出来。",
            hoverMood: "sip-tea",
            stampDelta: { savings: 6, passion: -4, timeline: 12, fallback: 10 },
            citedEventId: "bigtech-to-phd-ev-41",
          },
          {
            id: "b2p-p3-go-s3",
            tag: "退路筹码",
            label: "同步对接大模型工业界实习，不吊死在教职一棵树",
            surfacePromise: "有大厂前底子加持，进可去研究所、退可回产业拿高薪",
            xrayNote: "66赞现实：非大模型方向HC缩水严重，尽早贴近产业热点才能握住议价权",
            stanceWeight: "bridge",
            previewSceneTag: "rain-convenience",
            hoverWhisper: "两条腿走路最稳当，高校嫌你没帽子的时候，大厂还认你的工程底子。",
            hoverMood: "soften",
            stampDelta: { savings: 10, passion: 4, timeline: 4, fallback: 12 },
            citedEventId: "bigtech-to-phd-ev-61",
          },
        ],
        stayBranch: {
          title: "第三幕 · 三十二岁的裁员风声与窗口倒计时",
          sceneTag: "library-lamp",
          v5SceneTag: "train-sunset",
          narrative:
            "留在职场第三年，存款跨过了体面门槛，但部门缩编与 35 岁焦虑越来越近。当年去读博的前同事还在苦熬论文，而站在高铁窗前的你，也在算手里的筹码该往哪张牌桌挪。",
          kanshanComment:
            "没去读博省下了四年青春和百万工资，但职场下半场的考题一样不轻松——掀开折角看看过来人的出路。",
          citedEventIds: [
            "bigtech-to-phd-ev-66",
            "bigtech-to-phd-ev-05",
            "bigtech-to-phd-ev-73",
          ],
          choices: [
            {
              id: "p3-staybranch-go",
              label: "趁积蓄厚实转身去海外/港校读四年制全奖博",
              subtext: "兜里有粮心不慌，带着工业界视野做真正想做的方向",
              stance: "go",
              stampDelta: { savings: -8, passion: 14, timeline: -6, fallback: 6 },
              consequence: "你揣着攒够的安全垫踏上求学列车，这次不为逃避只为进阶。",
              kanshanRoast: "攒够老婆饼本钱再去读书，底气比当年裸辞硬气了不止一星半点！",
              roastMood: "soften",
              nextSceneTag: "train-sunset",
              citedEventIds: ["bigtech-to-phd-ev-86", "bigtech-to-phd-ev-80"],
            },
            {
              id: "p3-staybranch-stay",
              label: "卡在 35 岁红线前转轨国央企科技岗或二线研究所",
              subtext: "不断粮直接软着陆，省去五年读博的不确定折腾",
              stance: "stay",
              stampDelta: { savings: 10, passion: 4, timeline: 12, fallback: 14 },
              consequence: "你用扎实的大厂履历敲开了稳态岗位的门，绕开了学历内卷窄桥。",
              kanshanRoast: "别人读完博想进的稳当单位，你用硕士加履历直接抄近道进去了？精明！",
              roastMood: "eye-roll",
              nextSceneTag: "morning-window",
              citedEventIds: ["bigtech-to-phd-ev-05", "bigtech-to-phd-ev-78"],
            },
          ],
          slips: [
            {
              id: "b2p-p3-stay-s1",
              tag: "时序筹码",
              label: "卡住 35 岁窗口平移去研究所或国企科技岗",
              surfacePromise: "不脱产不赌延毕，直接兑换大厂履历拿稳下半场船票",
              xrayNote: "197赞铁律：选调、国企与多数稳态岗卡死35岁，硕士早占坑比晚拿博更稳",
              stanceWeight: "stay",
              previewSceneTag: "train-sunset",
              hoverWhisper: "趁还没过35岁检票口直接换乘慢车，这算盘打得连我都挑不出刺。",
              hoverMood: "sip-tea",
              stampDelta: { savings: 8, passion: 2, timeline: 12, fallback: 14 },
              citedEventId: "bigtech-to-phd-ev-05",
            },
            {
              id: "b2p-p3-stay-s2",
              tag: "心气筹码",
              label: "带着百万存款底气，去申学制更短的港校/海外博",
              surfacePromise: "不用为三千补助发愁，纯为打造技术堡垒去深造",
              xrayNote: "74赞对比：港博四年若方向对口上限更高，但同样要扛住高强度发文章压力",
              stanceWeight: "go",
              previewSceneTag: "lab-lamp",
              hoverWhisper: "兜里有存款再去实验室，至少导师画饼的时候你敢优雅地喝口茶。",
              hoverMood: "soften",
              stampDelta: { savings: -8, passion: 14, timeline: -6, fallback: 4 },
              citedEventId: "bigtech-to-phd-ev-86",
            },
            {
              id: "b2p-p3-stay-s3",
              tag: "底气筹码",
              label: "抱紧大模型核心业务线，继续吃透高薪红利",
              surfacePromise: "趁行业还在给头部方向开高价，把家庭资产池彻底筑牢",
              xrayNote: "66赞警示：非核心AI岗位缩招明显，一旦脱离主航道极易陷入被动流转",
              stanceWeight: "stay",
              previewSceneTag: "night-desk",
              hoverWhisper: "继续在风暴眼里淘金？记得每年体检报告出来先给我瞄一眼。",
              hoverMood: "eye-roll",
              stampDelta: { savings: 16, passion: 4, timeline: -4, fallback: 4 },
              citedEventId: "bigtech-to-phd-ev-73",
            },
          ],
        },
      },

      // -------------------- 第 4 幕（毕业/结局 · 五年出站口） --------------------
      {
        pageIndex: 3,
        title: "第四幕 · 拨穗清晨与重新排队的站台",
        narrative:
          "五年翻到最后一页。通过答辩那天没有想象中的狂喜，只有大病初愈般的平静——面前一边是年薪砍到三分之一却不用凌晨救火的高校教职，一边是重返产业界的高薪邀约。",
        kanshanComment:
          "掀开最后一页折角吧：121赞的潇洒和4赞的感慨并排摆着，哪份标价你认账，哪条路就是正解。",
        citedEventIds: [
          "bigtech-to-phd-ev-10",
          "bigtech-to-phd-ev-39",
          "bigtech-to-phd-ev-87",
        ],
        choices: {
          go: {
            kanshanRoast: "存款薄了一截，但醒来不用先摸手机看报警群——这笔账，你自己认领就值了。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
            citedEventIds: ["bigtech-to-phd-ev-10", "bigtech-to-phd-ev-39"],
          },
          stay: {
            kanshanRoast: "兜了一圈带着博士头衔杀回产业界拿高薪，合着这五年你是去练绝世武功了？",
            roastMood: "sip-tea",
            nextSceneTag: "morning-window",
            citedEventIds: ["bigtech-to-phd-ev-87", "bigtech-to-phd-ev-75"],
          },
        },
        slips: [
          {
            id: "b2p-p4-go-s1",
            tag: "心气筹码",
            label: "签下高校或博后教职，赎回不用凌晨救火的人生",
            surfacePromise: "寒暑假与自由支配的书桌，是当年辞职最想换回的东西",
            xrayNote: "4赞实情：普通院校年包约18到22万且杂事不少，得坦然接受收入砍半",
            stanceWeight: "go",
            previewSceneTag: "morning-window",
            hoverWhisper: "推开窗晒太阳不用看钉钉红点，少赚的那点钱就当买清风明月啦。",
            hoverMood: "soften",
            stampDelta: { savings: -4, passion: 16, timeline: 8, fallback: 8 },
            citedEventId: "bigtech-to-phd-ev-39",
          },
          {
            id: "b2p-p4-go-s2",
            tag: "底气筹码",
            label: "带着博士成果杀回AI硬科技企业，把四年亏损赚回来",
            surfacePromise: "工程履历叠加上顶会成果，谈薪职级直接连跨两档",
            xrayNote: "74赞印证：成果过硬时工业界上限极高，但依旧要面对965/996的业务节奏",
            stanceWeight: "stay",
            previewSceneTag: "night-desk",
            hoverWhisper: "刚脱下学位服又要戴回工牌？不过这次你的工牌含金量可不一样咯。",
            hoverMood: "eye-roll",
            stampDelta: { savings: 18, passion: 6, timeline: 6, fallback: 8 },
            citedEventId: "bigtech-to-phd-ev-87",
          },
          {
            id: "b2p-p4-go-s3",
            tag: "退路筹码",
            label: "放下“上岸”滤镜，与窄赛道上的平凡自己握手言和",
            surfacePromise: "不拿顶薪衡量成败，也不拿头衔绑架下半生",
            xrayNote: "121赞心声：这年代能按自己舒服的节奏把日子过好，老了就不算遗憾",
            stanceWeight: "bridge",
            previewSceneTag: "morning-window",
            hoverWhisper: "这枚章盖下去最轻巧，却最需要这五年的摔打才盖得稳。",
            hoverMood: "soften",
            stampDelta: { savings: 6, passion: 10, timeline: 8, fallback: 12 },
            citedEventId: "bigtech-to-phd-ev-10",
          },
        ],
        stayBranch: {
          title: "第四幕 · 第五年的晨光与未寄出的那封申请信",
          sceneTag: "ending-morning",
          v5SceneTag: "morning-window",
          narrative:
            "五年过去，你没有博士头衔，却靠着不断档的积累换到了作息可控的岗位与厚实的存款。偶尔刷到当年同期读博的人刚走出答辩室，你泡了一杯热茶，终于不再追问如果当初。",
          kanshanComment:
            "掀开折角看看那些走过五年职场路的人怎么说：看清每条路都有标价，留下来深耕一样海阔天空。",
          citedEventIds: [
            "bigtech-to-phd-ev-08",
            "bigtech-to-phd-ev-78",
            "bigtech-to-phd-ev-64",
          ],
          choices: [
            {
              id: "p4-staybranch-go",
              label: "用攒下的财务自由度开启业余研究与个人创造",
              subtext: "不靠学位证加冕，依然保留探索热爱的心气",
              stance: "go",
              stampDelta: { savings: 6, passion: 14, timeline: 8, fallback: 10 },
              consequence: "清晨阳光铺满木桌，你翻开笔记本写下完全属于自己的新课题。",
              kanshanRoast: "不用看审稿人脸色、花自己的钱研究喜欢的事——这才是隐藏版真·自由学者！",
              roastMood: "soften",
              nextSceneTag: "morning-window",
              citedEventIds: ["bigtech-to-phd-ev-78", "bigtech-to-phd-ev-11"],
            },
            {
              id: "p4-staybranch-stay",
              label: "稳稳握住手里的生活底盘，珍惜眼前的烟火日常",
              subtext: "不美化未曾走过的路，把当下的每一天过扎实",
              stance: "stay",
              stampDelta: { savings: 14, passion: 8, timeline: 10, fallback: 12 },
              consequence: "晚风拂过自家的阳台，你彻底与五年前那个纠结的雨夜和解了。",
              kanshanRoast: "看清了哪条赛道都得排队，今晚下班路上的晚风，终于不用再替别人叹气啦。",
              roastMood: "soften",
              nextSceneTag: "morning-window",
              citedEventIds: ["bigtech-to-phd-ev-08", "bigtech-to-phd-ev-64"],
            },
          ],
          slips: [
            {
              id: "b2p-p4-stay-s1",
              tag: "底气筹码",
              label: "守住五年攒下的房车与存款安全垫",
              surfacePromise: "家人看病、生活兜底全在手里，不为虚名清零重来",
              xrayNote: "197赞复盘：四五年职场攒下的房产人脉与职级，本就是极昂贵的机会成本",
              stanceWeight: "stay",
              previewSceneTag: "morning-window",
              hoverWhisper: "实打实的存款数字躺卡里，比任何画在天上的饼都催眠助眠。",
              hoverMood: "sip-tea",
              stampDelta: { savings: 14, passion: 4, timeline: 8, fallback: 12 },
              citedEventId: "bigtech-to-phd-ev-08",
            },
            {
              id: "b2p-p4-stay-s2",
              tag: "心气筹码",
              label: "在稳态节奏里重拾八小时外的阅读与创造",
              surfacePromise: "不被文凭定义好奇心，下班后的书桌依然属于自己",
              xrayNote: "297赞对照：切入节奏稳定的研究所或新方向后，生活与思考终于能兼顾",
              stanceWeight: "go",
              previewSceneTag: "lab-lamp",
              hoverWhisper: "不用发愁毕不了业的读书，才是最纯粹的快乐呀。",
              hoverMood: "soften",
              stampDelta: { savings: 4, passion: 14, timeline: 6, fallback: 8 },
              citedEventId: "bigtech-to-phd-ev-78",
            },
            {
              id: "b2p-p4-stay-s3",
              tag: "退路筹码",
              label: "与五年前没选的那条平行线温柔道别",
              surfacePromise: "承认每条路都有遗憾，从此只看脚下不回头张望",
              xrayNote: "98赞印证：兜兜转转带团队深耕业务的人，回头看当年不折腾反而是福气",
              stanceWeight: "bridge",
              previewSceneTag: "morning-window",
              hoverWhisper: "合上这页手账，你已经不用借别人的学历来证明自己咯。",
              hoverMood: "soften",
              stampDelta: { savings: 8, passion: 8, timeline: 10, fallback: 12 },
              citedEventId: "bigtech-to-phd-ev-64",
            },
          ],
        },
      },
    ],
  },

  // ===========================================================================
  // 2. 留一线（北上广深）vs 回老家 (tier1-vs-hometown)
  // ===========================================================================
  "tier1-vs-hometown": {
    parallelEcho: {
      title: "殊途 · 同归：两座城市同一扇黄昏车窗",
      goEventId: "tier1-vs-hometown-ev-53",
      stayEventId: "tier1-vs-hometown-ev-35",
      insight:
        "回乡的人在洒满阳光的大房子里怀念大城市的边界感，留守的人在深夜地铁里羡慕老家的热汤——原来安全感不在地图上，在自己手里。",
      kanshanGentleLine:
        "别信网上非黑即白的地域站队啦。无论留在牌桌还是转身回家，能让你晚上踏实睡着的地方，就是对的坐标。",
    },
    pages: [
      {
        pageIndex: 0,
        title: "第一幕 · 续租账单与返乡高铁票",
        narrative:
          "来回三小时的晚高峰地铁把人摇得发木，房东微信弹出涨租三百的通知；另一边父母发来老家南北通透新房的视频。站在续签与退租的路口，今年你往哪边走？",
        kanshanComment:
          "掀开折角看看：209赞晒着老家全天晒到太阳的屋子，0赞却冷冷写着『回去八个月不是降薪，是资产清零』。",
        citedEventIds: [
          "tier1-vs-hometown-ev-02",
          "tier1-vs-hometown-ev-53",
          "tier1-vs-hometown-ev-20",
        ],
        choices: {
          go: {
            kanshanRoast: "每次挤完晚八点地铁都想连夜打包回老家，这次真退押金了，倒敬你是条汉子！",
            roastMood: "sip-tea",
            nextSceneTag: "pack-box",
            citedEventIds: ["tier1-vs-hometown-ev-53", "tier1-vs-hometown-ev-30"],
          },
          stay: {
            kanshanRoast: "嘴上嫌弃出租屋只有十平米，真让你明早离开，你又舍不得这口滚烫的自由。",
            roastMood: "eye-roll",
            nextSceneTag: "rain-convenience",
            citedEventIds: ["tier1-vs-hometown-ev-11", "tier1-vs-hometown-ev-35"],
          },
        },
        slips: [
          {
            id: "t1h-p1-s1",
            tag: "时序筹码",
            label: "退租打包回老家，赎回每天三小时通勤生命",
            surfacePromise: "告别合租屋，住进南北通透晒满太阳的宽敞家里",
            xrayNote: "5赞铁律：没有亲友兜底与本地资源仓促回乡，新潮技能极易水土不服",
            stanceWeight: "go",
            previewSceneTag: "pack-box",
            hoverWhisper: "纸箱一封口，北上广深的早高峰就再也挤不到你啦——但先想好回去干啥哦。",
            hoverMood: "sip-tea",
            stampDelta: { savings: 10, passion: -6, timeline: 14, fallback: 6 },
            citedEventId: "tier1-vs-hometown-ev-53",
          },
          {
            id: "t1h-p1-s2",
            tag: "心气筹码",
            label: "咬牙续签留在一线，吃透平台定价的行业复利",
            surfacePromise: "留在规则更透明、高薪岗位最密集的主航道继续升值",
            xrayNote: "217赞痛感：郊区往返市区三小时度日如年，房租吞掉大半张工资条",
            stanceWeight: "stay",
            previewSceneTag: "night-desk",
            hoverWhisper: "选择继续当都市追光者？那今晚这碗便利店关东煮我陪你吃。",
            hoverMood: "eye-roll",
            stampDelta: { savings: -8, passion: 16, timeline: -8, fallback: 4 },
            citedEventId: "tier1-vs-hometown-ev-11",
          },
          {
            id: "t1h-p1-s3",
            tag: "退路筹码",
            label: "绝不裸退，先摸清老家对口岗或新一线省会跳板",
            surfacePromise: "用三年一线履历当筹码，骑驴找马再决定落脚城市",
            xrayNote: "0赞忠告：普通家庭无本地资源者，小城安稳岗往往轮不到外人空降",
            stanceWeight: "bridge",
            previewSceneTag: "rain-convenience",
            hoverWhisper: "先把下家坑位占住再退房押金，成年人的体面全在算盘里。",
            hoverMood: "soften",
            stampDelta: { savings: 8, passion: 4, timeline: 4, fallback: 14 },
            citedEventId: "tier1-vs-hometown-ev-20",
          },
        ],
      },
      {
        pageIndex: 1,
        title: "第二幕 · 返乡蜜月期后的熟人江湖",
        narrative:
          "回老家头两个月没有996睡觉都香，可到了第三个月：对口岗位寥寥无几、薪资直接腰斩，长辈安排的相亲局不能一口回绝，连办张工资卡都被笑问是不是大城市回来的大龄单身。",
        kanshanComment:
          "掀开折角看看66赞和30赞的返乡实录：省下了房租，但人情世故这张考卷才刚发下来。",
        citedEventIds: [
          "tier1-vs-hometown-ev-14",
          "tier1-vs-hometown-ev-18",
          "tier1-vs-hometown-ev-46",
        ],
        choices: {
          go: {
            kanshanRoast: "脱下大厂高冷范儿陪七大姑唠家常——既图离家近就不既要又要，心态稳！",
            roastMood: "soften",
            nextSceneTag: "lab-lamp",
            citedEventIds: ["tier1-vs-hometown-ev-55", "tier1-vs-hometown-ev-27"],
          },
          stay: {
            kanshanRoast: "试了半年发现受不了熟人圈排异反应？买张高铁票杀回省会不丢人！",
            roastMood: "sigh",
            nextSceneTag: "train-sunset",
            citedEventIds: ["tier1-vs-hometown-ev-31", "tier1-vs-hometown-ev-29"],
          },
        },
        slips: [
          {
            id: "t1h-p2-go-s1",
            tag: "底气筹码",
            label: "放下身段入职本地稳态岗或备考家乡编制",
            surfacePromise: "月供一千多毫无压力，稳稳守住低成本高舒适度日常",
            xrayNote: "66赞现实：小城岗位有限，常需从基础岗做起且收入腰斩，人情网错综复杂",
            stanceWeight: "go",
            previewSceneTag: "lab-lamp",
            hoverWhisper: "把北上广的PPT黑话收进抽屉，先学会在本地饭桌上敬茶吧。",
            hoverMood: "sip-tea",
            stampDelta: { savings: 10, passion: -4, timeline: 12, fallback: 8 },
            citedEventId: "tier1-vs-hometown-ev-14",
          },
          {
            id: "t1h-p2-go-s2",
            tag: "心气筹码",
            label: "承认水土不服，果断收拾行囊杀回一线或省会",
            surfacePromise: "趁专业技能还没荒废，回到按能力出价的大市场",
            xrayNote: "0赞洞察：平台定价型人才硬留小城八个月等于资产清零，及时折返反而是止损",
            stanceWeight: "stay",
            previewSceneTag: "train-sunset",
            hoverWhisper: "当一回『回笼漂』怎么啦？试过才知道哪双鞋真合脚。",
            hoverMood: "eye-roll",
            stampDelta: { savings: 6, passion: 14, timeline: -6, fallback: 8 },
            citedEventId: "tier1-vs-hometown-ev-29",
          },
          {
            id: "t1h-p2-go-s3",
            tag: "退路筹码",
            label: "肉身住老家省房租，网线接一线远程业务赚差价",
            surfacePromise: "不掺和本地酒局圈子，用大城市客源养小城神仙日子",
            xrayNote: "209赞体验：吃住成本极低但村镇同龄朋友少，得耐得住线下社交的冷清",
            stanceWeight: "bridge",
            previewSceneTag: "morning-window",
            hoverWhisper: "赚北上广的钱花老家的物价？这波地理套利被你玩明白了！",
            hoverMood: "soften",
            stampDelta: { savings: 14, passion: 8, timeline: 6, fallback: 10 },
            citedEventId: "tier1-vs-hometown-ev-54",
          },
        ],
        stayBranch: {
          title: "第二幕 · 拼车三十五分钟与大城升级战",
          sceneTag: "office-rain",
          v5SceneTag: "night-desk",
          narrative:
            "留在北上广深第二年，你找了同小区邻居拼车把通勤压到了三十五分钟，脸皮练厚了不再为领导眼色内耗，下班顺手考证攒筹码——只是深夜空屋里偶尔还是会想念老家的热汤。",
          kanshanComment:
            "掀开折角看看217赞答主一年后的反转：留在一线不靠打鸡血硬熬，靠的是把通勤与心态理顺。",
          citedEventIds: [
            "tier1-vs-hometown-ev-04",
            "tier1-vs-hometown-ev-34",
            "tier1-vs-hometown-ev-35",
          ],
          choices: [
            {
              id: "p2-t1h-stay-go",
              label: "攒够履历与首付底子后，阶梯式跳往新一线省会",
              subtext: "不在超一线硬磕天价房，去成都杭州武汉拿高职级",
              stance: "go",
              stampDelta: { savings: 12, passion: 8, timeline: 8, fallback: 14 },
              consequence: "你把一线练出的复杂项目经验打包，稳稳瞄准了省会核心岗。",
              kanshanRoast: "先在一线镀完真金再回省会当骨干，这路线比应届裸回高明多了！",
              roastMood: "soften",
              nextSceneTag: "train-sunset",
              citedEventIds: ["tier1-vs-hometown-ev-04", "tier1-vs-hometown-ev-36"],
            },
            {
              id: "p2-t1h-stay-stay",
              label: "死磕更复杂的头部项目，把自己的市场定价拉满",
              subtext: "一线奖励持续升级的人，用不可替代性换议价权",
              stance: "stay",
              stampDelta: { savings: 14, passion: 12, timeline: -4, fallback: 8 },
              consequence: "你在高标准项目里连打几场胜仗，薪资斜率彻底拉开了身位。",
              kanshanRoast: "学会按时下班还不耽误涨身价，等于在一线给自己批了张精神返乡证。",
              roastMood: "sip-tea",
              nextSceneTag: "lab-lamp",
              citedEventIds: ["tier1-vs-hometown-ev-35", "tier1-vs-hometown-ev-04"],
            },
          ],
          slips: [
            {
              id: "t1h-p2-stay-s1",
              tag: "心气筹码",
              label: "接手高复杂度大项目，借高标准训练抬高身价",
              surfacePromise: "把每一次高压实战都变成简历上别人抢不走的复利",
              xrayNote: "7赞真话：前几年房租贵加班多很狼狈，但被高标准训练过的人市场出价最高",
              stanceWeight: "stay",
              previewSceneTag: "night-desk",
              hoverWhisper: "在大池子里跟高手过招确实累，但涨本事也是真快。",
              hoverMood: "sip-tea",
              stampDelta: { savings: 12, passion: 12, timeline: -6, fallback: 6 },
              citedEventId: "tier1-vs-hometown-ev-35",
            },
            {
              id: "t1h-p2-stay-s2",
              tag: "退路筹码",
              label: "拼车减通勤 + 准点下班考证，绝不被职场PUA消耗",
              surfacePromise: "守住身心边界，把冷板凳时间变成自我增值窗口",
              xrayNote: "217赞亲测：三十五分钟拼车加厚脸皮按时下班，焦虑感瞬间消掉大半",
              stanceWeight: "bridge",
              previewSceneTag: "rain-convenience",
              hoverWhisper: "不被老板的脸色绑架，你在哪座城市都能活得挺滋润。",
              hoverMood: "soften",
              stampDelta: { savings: 6, passion: 6, timeline: 8, fallback: 14 },
              citedEventId: "tier1-vs-hometown-ev-04",
            },
            {
              id: "t1h-p2-stay-s3",
              tag: "时序筹码",
              label: "瞄准强省会与新一线机会，准备带资软着陆",
              surfacePromise: "既有产业上下游承接本事，又能买得起带阳台的房",
              xrayNote: "2赞现实：一线普通人若无首付托底极难扎根，转战强二线是高性价比折中",
              stanceWeight: "go",
              previewSceneTag: "train-sunset",
              hoverWhisper: "进可攻退可守，高房价这把镰刀算是割不到你咯。",
              hoverMood: "eye-roll",
              stampDelta: { savings: 10, passion: 4, timeline: 10, fallback: 10 },
              citedEventId: "tier1-vs-hometown-ev-51",
            },
          ],
        },
      },
      {
        pageIndex: 2,
        title: "第三幕 · 小城慢时光里的得失对账",
        narrative:
          "返乡满三年，亲友婚礼、周末野餐成了常态，人生进度条明显加快；只是夜深刷到一线新行业的浪潮时，看着本地三年未变的岗位薪资，心里偶尔还会泛起一丝微澜。",
        kanshanComment:
          "掀开折角看看9赞与1赞的三年复盘：老家治好了孤独，却也需要你亲手调低对搞钱的执念。",
        citedEventIds: [
          "tier1-vs-hometown-ev-26",
          "tier1-vs-hometown-ev-41",
          "tier1-vs-hometown-ev-43",
        ],
        choices: {
          go: {
            kanshanRoast: "把攀比心关掉之后，小城一顿三百块四个人吃撑的火锅就是顶级治愈。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
            citedEventIds: ["tier1-vs-hometown-ev-41", "tier1-vs-hometown-ev-26"],
          },
          stay: {
            kanshanRoast: "觉得太安逸像牢笼？那就用自媒体和副业把触角伸出去，谁说小城不能看世界。",
            roastMood: "sip-tea",
            nextSceneTag: "lab-lamp",
            citedEventIds: ["tier1-vs-hometown-ev-43", "tier1-vs-hometown-ev-36"],
          },
        },
        slips: [
          {
            id: "t1h-p3-go-s1",
            tag: "时序筹码",
            label: "安心扎根世俗烟火，把陪伴父母与小家放在首位",
            surfacePromise: "不用挤春运抢票，每一顿热乎晚饭都算数",
            xrayNote: "9赞感叹：十几年来第一次感到脚踏实地的生活，亲情归属感无可替代",
            stanceWeight: "go",
            previewSceneTag: "morning-window",
            hoverWhisper: "父母渐渐白了头发的时候，你在身边就是千金不换的底气。",
            hoverMood: "soften",
            stampDelta: { savings: 8, passion: 6, timeline: 14, fallback: 8 },
            citedEventId: "tier1-vs-hometown-ev-41",
          },
          {
            id: "t1h-p3-go-s2",
            tag: "心气筹码",
            label: "拒绝精神闭塞，靠线上业务保持一线行业敏锐度",
            surfacePromise: "身在低成本小城，脑子依然留在时代前沿",
            xrayNote: "9赞反面提醒：若彻底放弃目标感，小城一眼望到头的日子久了也像温柔牢笼",
            stanceWeight: "stay",
            previewSceneTag: "lab-lamp",
            hoverWhisper: "身在桃源心系江湖，这股不服老的劲儿我喜欢。",
            hoverMood: "eye-roll",
            stampDelta: { savings: 12, passion: 12, timeline: -2, fallback: 8 },
            citedEventId: "tier1-vs-hometown-ev-43",
          },
          {
            id: "t1h-p3-go-s3",
            tag: "底气筹码",
            label: "严控物欲与投资冲动，守好手里的现金存款",
            surfacePromise: "不在熟人忽悠下盲目开店创业，稳吃低物价红利",
            xrayNote: "1赞教训：小城好地段与客源高度固化，盲目投钱做小生意极易踩坑",
            stanceWeight: "bridge",
            previewSceneTag: "rain-convenience",
            hoverWhisper: "捂紧钱袋子不瞎折腾开店，你就已经跑赢九成返乡人啦！",
            hoverMood: "sip-tea",
            stampDelta: { savings: 14, passion: 2, timeline: 4, fallback: 12 },
            citedEventId: "tier1-vs-hometown-ev-26",
          },
        ],
        stayBranch: {
          title: "第三幕 · 站在智能经济潮头与故乡灯火之间",
          sceneTag: "crossroad-mist",
          v5SceneTag: "lab-lamp",
          narrative:
            "留城第三年，新兴产业70%的机会依然聚在一线，你的薪水翻过了当年的坎；只是每次春节返程关上老家房门那一刻，看着父母站在路口挥手，心里还是会酸一下。",
          kanshanComment:
            "掀开折角看看68赞与7赞的行业真相：一线不会因为你辛苦多给钱，只会因为你的能力稀缺而出高价。",
          citedEventIds: [
            "tier1-vs-hometown-ev-12",
            "tier1-vs-hometown-ev-36",
            "tier1-vs-hometown-ev-50",
          ],
          choices: [
            {
              id: "p3-t1h-stay-go",
              label: "带着一线攒够的首付，在省会安家把父母接来常住",
              subtext: "用前几年的拼搏兑换一家人团聚的折中解",
              stance: "go",
              stampDelta: { savings: 8, passion: 10, timeline: 12, fallback: 12 },
              consequence: "你在高铁两小时圈的省会买下新居，终于兼顾了事业与至亲。",
              kanshanRoast: "不是狼狈退场，而是揣着筹码优雅换城——这波操作满分。",
              roastMood: "soften",
              nextSceneTag: "train-sunset",
              citedEventIds: ["tier1-vs-hometown-ev-36", "tier1-vs-hometown-ev-03"],
            },
            {
              id: "p3-t1h-stay-stay",
              label: "继续锚定一线核心生态，用更高收入组建自己的港湾",
              subtext: "绝不当被榨干的干电池，往不可替代的管理与专家位走",
              stance: "stay",
              stampDelta: { savings: 16, passion: 12, timeline: 4, fallback: 8 },
              consequence: "你在产业最前沿站稳了脚跟，也有能力随时为家人买一张头等舱机票。",
              kanshanRoast: "把异乡熬成了主场，这份狠劲和清醒确实配得上高溢价。",
              roastMood: "sip-tea",
              nextSceneTag: "morning-window",
              citedEventIds: ["tier1-vs-hometown-ev-12", "tier1-vs-hometown-ev-35"],
            },
          ],
          slips: [
            {
              id: "t1h-p3-stay-s1",
              tag: "底气筹码",
              label: "卡位一线AI与高附加值赛道，吃透区位溢价",
              surfacePromise: "留在买家最集中的市场，让每一年经验都算复利",
              xrayNote: "7赞洞察：小城不是你不努力，是市场本身给不出更高报价，一线才有斜率",
              stanceWeight: "stay",
              previewSceneTag: "lab-lamp",
              hoverWhisper: "站在风口最密集的地方，连跳槽谈薪的腰杆都硬三分。",
              hoverMood: "sip-tea",
              stampDelta: { savings: 16, passion: 10, timeline: 2, fallback: 6 },
              citedEventId: "tier1-vs-hometown-ev-36",
            },
            {
              id: "t1h-p3-stay-s2",
              tag: "时序筹码",
              label: "在强省会置业安家，缩短与父母的物理距离",
              surfacePromise: "告别天价老破小，换取两小时高铁可达的团圆",
              xrayNote: "217赞追问：孩子教育与双方老人照料终究要落地，省会往往是最优最大公约数",
              stanceWeight: "go",
              previewSceneTag: "train-sunset",
              hoverWhisper: "退半步海阔天空，省会既有地铁咖啡也有爸妈炖的汤。",
              hoverMood: "soften",
              stampDelta: { savings: 8, passion: 6, timeline: 12, fallback: 12 },
              citedEventId: "tier1-vs-hometown-ev-03",
            },
            {
              id: "t1h-p3-stay-s3",
              tag: "退路筹码",
              label: "拒绝高杠杆背满房贷，保持高现金流随时自由迁徙",
              surfacePromise: "租好房住舒服点，绝不让三十年房贷锁死人生选择权",
              xrayNote: "2赞警醒：没有家里厚实托底硬上车超一线房贷，极易沦为不敢停工的干电池",
              stanceWeight: "bridge",
              previewSceneTag: "morning-window",
              hoverWhisper: "不背沉重房贷的一线打工人，才是真正来去自如的潇洒客！",
              hoverMood: "eye-roll",
              stampDelta: { savings: 12, passion: 8, timeline: 4, fallback: 14 },
              citedEventId: "tier1-vs-hometown-ev-50",
            },
          ],
        },
      },
      {
        pageIndex: 3,
        title: "第四幕 · 万家灯火里属于你的那一盏",
        narrative:
          "五年落定。站在洒满晨光的窗前，你终于看懂了那笔账：回老家不是认输，留一线也不是执念——知道自己的本事在哪儿出价、心在哪儿安宁，就够了。",
        kanshanComment:
          "最后一页折角里藏着0赞神评：同样是回老家四个字，对有人是上岸，对有人是拆船——而你已经修好了自己的船。",
        citedEventIds: [
          "tier1-vs-hometown-ev-28",
          "tier1-vs-hometown-ev-42",
          "tier1-vs-hometown-ev-36",
        ],
        choices: {
          go: {
            kanshanRoast: "少了超一线的光鲜抬头，换来每天晚饭后慢慢散步的一小时，这买卖不亏。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
            citedEventIds: ["tier1-vs-hometown-ev-42", "tier1-vs-hometown-ev-28"],
          },
          stay: {
            kanshanRoast: "留下来不是被房租绑架，是你终于分清了什么是老板的KPI、什么是自己的日子。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
            citedEventIds: ["tier1-vs-hometown-ev-36", "tier1-vs-hometown-ev-35"],
          },
        },
        slips: [
          {
            id: "t1h-p4-s1",
            tag: "时序筹码",
            label: "拥抱低负债慢节奏，把时间花在具体的人身上",
            surfacePromise: "三餐四季、家人常伴，不再拿别人的尺子量自己",
            xrayNote: "9赞温暖印记：老家人情紧密带来的归属感，能稳稳接住前半生的漂泊疲惫",
            stanceWeight: "go",
            previewSceneTag: "morning-window",
            hoverWhisper: "窗台上的花开了，不用赶早高峰的早晨真好呀。",
            hoverMood: "soften",
            stampDelta: { savings: 8, passion: 10, timeline: 12, fallback: 10 },
            citedEventId: "tier1-vs-hometown-ev-42",
          },
          {
            id: "t1h-p4-s2",
            tag: "底气筹码",
            label: "握紧随时可跨城流动的核心手艺与存款",
            surfacePromise: "无论身在哪座城，自己就是自己最稳的屋檐",
            xrayNote: "0赞金句：看清通用定价与平台定价的边界，去留皆是主动选择",
            stanceWeight: "stay",
            previewSceneTag: "morning-window",
            hoverWhisper: "兜里有钱、手里有活，地图上哪座城市都拦不住你。",
            hoverMood: "sip-tea",
            stampDelta: { savings: 14, passion: 10, timeline: 6, fallback: 12 },
            citedEventId: "tier1-vs-hometown-ev-28",
          },
          {
            id: "t1h-p4-s3",
            tag: "心气筹码",
            label: "彻底戒掉地域比较焦虑，活好自己选定的时区",
            surfacePromise: "不在大城羡慕安逸，也不在小城懊恼薪水",
            xrayNote: "7赞总结：城市从不自动给人未来，清醒匹配需求的人在何处都自在",
            stanceWeight: "bridge",
            previewSceneTag: "morning-window",
            hoverWhisper: "能和没选的那座城市笑着挥手道别，这册手账就算圆满啦。",
            hoverMood: "soften",
            stampDelta: { savings: 6, passion: 14, timeline: 8, fallback: 10 },
            citedEventId: "tier1-vs-hometown-ev-36",
          },
        ],
        stayBranch: {
          title: "第四幕 · 把异乡灯火熬成自己的主场",
          sceneTag: "ending-morning",
          v5SceneTag: "morning-window",
          narrative:
            "在大城市扎根的第五年清晨，阳光穿过落地窗洒在手账本上。你没有沦为随波逐流的干电池，而是攒下了随时能给父母买房或转身的底气——去或留，早已不再困住你。",
          kanshanComment:
            "掀开折角看看：真正让你安心的从来不是北上广深四个字，而是这五年被高标准锻造出来的你自己。",
          citedEventIds: [
            "tier1-vs-hometown-ev-35",
            "tier1-vs-hometown-ev-29",
            "tier1-vs-hometown-ev-05",
          ],
          choices: [
            {
              id: "p4-t1h-staybranch-go",
              label: "带着丰厚积蓄开启双城自由生活，工作家庭两不误",
              subtext: "把一线积累的势能转化为下半场的舒展",
              stance: "go",
              stampDelta: { savings: 10, passion: 10, timeline: 12, fallback: 12 },
              consequence: "你在繁华与烟火之间搭起了自由往返的桥。",
              kanshanRoast: "既有大城市的眼界又有随时回家的车票，这波属于两边好处都让你占了！",
              roastMood: "soften",
              nextSceneTag: "morning-window",
              citedEventIds: ["tier1-vs-hometown-ev-05", "tier1-vs-hometown-ev-35"],
            },
            {
              id: "p4-t1h-staybranch-stay",
              label: "留在开阔多元的大城潮汐里，按自己的意愿自在生长",
              subtext: "享受清晰的社交边界与持续向上的生命力",
              stance: "stay",
              stampDelta: { savings: 14, passion: 14, timeline: 6, fallback: 10 },
              consequence: "推开晨窗微风拂面，你在偌大的城市里活出了笃定的秩序。",
              kanshanRoast: "把漂泊过成了定居，今天这杯手冲咖啡算我敬你的韧劲。",
              roastMood: "soften",
              nextSceneTag: "morning-window",
              citedEventIds: ["tier1-vs-hometown-ev-05", "tier1-vs-hometown-ev-29"],
            },
          ],
          slips: [
            {
              id: "t1h-p4-stay-s1",
              tag: "心气筹码",
              label: "享受大城清爽边界感，按自己喜欢的节奏生活",
              surfacePromise: "不被催婚和熟人面子工程裹挟，活出舒展自我",
              xrayNote: "51赞共鸣：多元包容的大城让人看到人生不止一套固定模板",
              stanceWeight: "stay",
              previewSceneTag: "morning-window",
              hoverWhisper: "周末一个人看展喝咖啡也没人催婚，这份清净确实千金难买。",
              hoverMood: "soften",
              stampDelta: { savings: 8, passion: 14, timeline: 6, fallback: 10 },
              citedEventId: "tier1-vs-hometown-ev-05",
            },
            {
              id: "t1h-p4-stay-s2",
              tag: "底气筹码",
              label: "持续沉淀平台核心资产，把抗风险护城河筑深",
              surfacePromise: "手里有不可替代的专业筹码，无惧任何行业洗牌",
              xrayNote: "7赞印证：吃过的复杂项目苦，最终都兑现成了别人拿不走的市场定价",
              stanceWeight: "stay",
              previewSceneTag: "lab-lamp",
              hoverWhisper: "自己长成了大树，风往哪边吹都不慌。",
              hoverMood: "sip-tea",
              stampDelta: { savings: 16, passion: 10, timeline: 4, fallback: 12 },
              citedEventId: "tier1-vs-hometown-ev-35",
            },
            {
              id: "t1h-p4-stay-s3",
              tag: "退路筹码",
              label: "定期接父母来小住，用厚实收入弥补距离遗憾",
              surfacePromise: "不一定非要回县城才算尽孝，换种方式护住家人",
              xrayNote: "0赞清醒账：守住了高收入底盘，反而更有能力给家人提供高质量医疗与保障",
              stanceWeight: "go",
              previewSceneTag: "train-sunset",
              hoverWhisper: "能把爸妈接来看风景，当年的咬牙坚持就全都值回票价啦。",
              hoverMood: "soften",
              stampDelta: { savings: 6, passion: 8, timeline: 12, fallback: 12 },
              citedEventId: "tier1-vs-hometown-ev-29",
            },
          ],
        },
      },
    ],
  },

  // ===========================================================================
  // 3. 应届考公 vs 进私企 (civil-service-vs-private)
  // ===========================================================================
  "civil-service-vs-private": {
    parallelEcho: {
      title: "殊途 · 同归：围城内外都在找的那份踏实",
      goEventId: "civil-service-vs-private-ev-10",
      stayEventId: "civil-service-vs-private-ev-31",
      insight:
        "体制内的人在琐碎材料里怀念破局的锐气，私企里的人在深夜加班后向往不断供的公积金——两条斜率不同的曲线，终点都是学会给自己兜底。",
      kanshanGentleLine:
        "哪有什么一劳永逸的铁饭碗呀。不管是编制给的底线，还是本事给的上限，认认真真把牌打好的人都值得鼓掌。",
    },
    pages: [
      {
        pageIndex: 0,
        title: "第一幕 · 三方协议与仅此一次的应届身份",
        narrative:
          "秋招倒计时最后三天：桌左是月薪过万但当月缴社保的大厂私企合同，桌右是报录比友好得多的「仅限应届」国考岗位表。应届身份只有一次，这局开场你签哪一边？",
        kanshanComment:
          "掀开折角看看：3527赞教你算清真实报录比，而1赞长文痛心写着『随手缴了社保才懂应届保护罩有多贵』。",
        citedEventIds: [
          "civil-service-vs-private-ev-03",
          "civil-service-vs-private-ev-21",
          "civil-service-vs-private-ev-34",
        ],
        choices: {
          go: {
            kanshanRoast: "行测申论刚翻开第一页就开始算退休金了？先把资料分析错题改完再做梦喂！",
            roastMood: "eye-roll",
            nextSceneTag: "lab-lamp",
            citedEventIds: ["civil-service-vs-private-ev-03", "civil-service-vs-private-ev-44"],
          },
          stay: {
            kanshanRoast: "签私企合同的时候豪气干云，一听同学晒双边四千公积金，手里的冰美式突然有点酸。",
            roastMood: "sip-tea",
            nextSceneTag: "night-desk",
            citedEventIds: ["civil-service-vs-private-ev-34", "civil-service-vs-private-ev-38"],
          },
        },
        slips: [
          {
            id: "cvp-p1-s1",
            tag: "时序筹码",
            label: "死守应届生黄金身份，全力冲刺国省考与选调",
            surfacePromise: "抓住报录比最友好的唯一窗口，一步锁定终身稳态底座",
            xrayNote: "1赞前车之鉴：全职死磕若落榜极易陷入多年简历空窗，三年损失二十万收入与晋升期",
            stanceWeight: "go",
            previewSceneTag: "lab-lamp",
            hoverWhisper: "把应届王牌押在考场上？闭馆音乐响之前可不许刷短视频哦。",
            hoverMood: "eye-roll",
            stampDelta: { savings: -12, passion: 6, timeline: 10, fallback: 12 },
            citedEventId: "civil-service-vs-private-ev-22",
          },
          {
            id: "cvp-p1-s2",
            tag: "底气筹码",
            label: "签下高薪私企Offer落袋为安，先把第一桶金赚到手",
            surfacePromise: "拒绝脱产啃老焦虑，在真刀真枪的业务里快速涨身价",
            xrayNote: "1赞代价：正式合同当月缴社保即失去应届资格，日后社招考公常是几百人抢一岗",
            stanceWeight: "stay",
            previewSceneTag: "night-desk",
            hoverWhisper: "第一个月工资到账确实爽，就是应届生那张保护罩得当场交出去咯。",
            hoverMood: "sip-tea",
            stampDelta: { savings: 16, passion: 10, timeline: -4, fallback: -6 },
            citedEventId: "civil-service-vs-private-ev-21",
          },
          {
            id: "cvp-p1-s3",
            tag: "退路筹码",
            label: "拒绝跟风盲报偏远坑岗，春招保底与公考两手抓",
            surfacePromise: "不赌三千公里外的五年服务期，不把上岸当唯一救命草",
            xrayNote: "3527赞算式：报录比300里真正认真复习的对手约45人，选对岗位友好度胜过盲目苦熬",
            stanceWeight: "bridge",
            previewSceneTag: "rain-convenience",
            hoverWhisper: "不孤注一掷的人考场心态最松弛，往往反而超常发挥！",
            hoverMood: "soften",
            stampDelta: { savings: 6, passion: 6, timeline: 6, fallback: 14 },
            citedEventId: "civil-service-vs-private-ev-03",
          },
        ],
      },
      {
        pageIndex: 1,
        title: "第二幕 · 双边四千公积金与基层材料夜",
        narrative:
          "上岸第一年，月到手六千出头比大厂同学少了一大截，但手机里双边四千多的公积金短信准时跳出；只是新手期刚过，迎检公文与能者多劳的杂务也摆满了桌面。",
        kanshanComment:
          "掀开折角看看1赞与5赞的体制内真话：治好了裁员失眠是真的，干得好变成部门万能螺丝钉也是真的。",
        citedEventIds: [
          "civil-service-vs-private-ev-16",
          "civil-service-vs-private-ev-20",
          "civil-service-vs-private-ev-10",
        ],
        choices: {
          go: {
            kanshanRoast: "周末终于敢把工作群设免打扰了——虽然工资条波澜不惊，但胃病好了一大半。",
            roastMood: "soften",
            nextSceneTag: "train-sunset",
            citedEventIds: ["civil-service-vs-private-ev-16", "civil-service-vs-private-ev-10"],
          },
          stay: {
            kanshanRoast: "看着亮灯的写字楼念叨『三十万是我干三年才能攒下的钱』？围城定律诚不我欺！",
            roastMood: "eye-roll",
            nextSceneTag: "rain-convenience",
            citedEventIds: ["civil-service-vs-private-ev-48", "civil-service-vs-private-ev-20"],
          },
        },
        slips: [
          {
            id: "cvp-p2-go-s1",
            tag: "退路筹码",
            label: "稳守不断供的公积金底座，放平升官发财执念",
            surfacePromise: "不再害怕周一开会裁员，把下班时间还给家人与健康",
            xrayNote: "154赞现实：省城十万全包还完房贷交完学费后手头紧巴，需彻底调低高消费预期",
            stanceWeight: "go",
            previewSceneTag: "morning-window",
            hoverWhisper: "图稳就别眼红同学的年终奖，能准点陪家人散步就是你的隐形年薪。",
            hoverMood: "soften",
            stampDelta: { savings: 4, passion: 6, timeline: 10, fallback: 14 },
            citedEventId: "civil-service-vs-private-ev-16",
          },
          {
            id: "cvp-p2-go-s2",
            tag: "心气筹码",
            label: "把协调与材料本事练精，争取向上遴选去更大平台",
            surfacePromise: "不当混日子的边缘人，在规则之内争取更高职级台阶",
            xrayNote: "1赞教训：基层缺人手时能力太出众极易包揽几个人的活，还得防备无休止借调",
            stanceWeight: "go",
            previewSceneTag: "lab-lamp",
            hoverWhisper: "想当笔杆子骨干？那迎检周的浓茶可得提前备好两罐咯。",
            hoverMood: "sip-tea",
            stampDelta: { savings: 6, passion: 12, timeline: 8, fallback: 4 },
            citedEventId: "civil-service-vs-private-ev-20",
          },
          {
            id: "cvp-p2-go-s3",
            tag: "底气筹码",
            label: "保持市场技能不生锈，不把一辈子锁死在单一格子间",
            surfacePromise: "业余深耕专业证书与新工具，留足随时可转身的能力底牌",
            xrayNote: "1赞警醒：纯公文协调技能一旦离开体制性价比暴跌，保留一门硬手艺才真安心",
            stanceWeight: "stay",
            previewSceneTag: "rain-convenience",
            hoverWhisper: "端着铁饭碗还偷偷练硬本事？你这危机意识我给满分。",
            hoverMood: "eye-roll",
            stampDelta: { savings: 10, passion: 8, timeline: 2, fallback: 10 },
            citedEventId: "civil-service-vs-private-ev-27",
          },
        ],
        stayBranch: {
          title: "第二幕 · 拆不完的OKR周会与凌晨三点半的台灯",
          sceneTag: "office-rain",
          v5SceneTag: "night-desk",
          narrative:
            "进了私企第一年，银行卡数字涨得飞快，可日会周会复盘抢活占满了白天。听说大学室友稳稳上岸后，你在加班打车回家的雨夜里，第一次犹豫要不要定个凌晨看书的闹钟。",
          kanshanComment:
            "掀开折角看看0赞产品新人和216赞在职考公人的实录：私企给钱痛快，但每一分都标着工时与心力的价签。",
          citedEventIds: [
            "civil-service-vs-private-ev-12",
            "civil-service-vs-private-ev-08",
            "civil-service-vs-private-ev-26",
          ],
          choices: [
            {
              id: "p2-cvp-stay-go",
              label: "保住工资不断粮，早起三小时开启硬核在职备考",
              subtext: "绝不裸辞赌博，用职场实战经验去面试场降维打击",
              stance: "go",
              stampDelta: { savings: 8, passion: 8, timeline: 4, fallback: 14 },
              consequence: "你在清晨安静的书桌前摊开真题，手里有工资心里一点不慌。",
              kanshanRoast: "白天跟需求扯皮、清晨刷资料分析——这股狠劲拿去考场，面试官都得高看一眼！",
              roastMood: "eye-roll",
              nextSceneTag: "lab-lamp",
              citedEventIds: ["civil-service-vs-private-ev-08", "civil-service-vs-private-ev-11"],
            },
            {
              id: "p2-cvp-stay-stay",
              label: "砍掉考公杂念全力冲刺核心项目，三年实现薪资翻倍",
              subtext: "不在两头摇摆中耗光精力，靠硬核业绩拿到市场话语权",
              stance: "stay",
              stampDelta: { savings: 16, passion: 12, timeline: 6, fallback: 4 },
              consequence: "你把行测书送了人，一头扎进最能出成果的业务主航道。",
              kanshanRoast: "不跟风去挤几百比一的独木桥，把本事练成随时能跳槽的硬通货，敞亮！",
              roastMood: "sip-tea",
              nextSceneTag: "rain-convenience",
              citedEventIds: ["civil-service-vs-private-ev-31", "civil-service-vs-private-ev-18"],
            },
          ],
          slips: [
            {
              id: "cvp-p2-stay-s1",
              tag: "底气筹码",
              label: "聚焦能写进简历的核心项目，三年拼出翻倍年薪",
              surfacePromise: "趁二十多岁精力最旺，快速从基层执行升到项目负责人",
              xrayNote: "1赞案例：有人三次公考失利后专心互联网，三年做到项目负责人年薪翻三倍",
              stanceWeight: "stay",
              previewSceneTag: "night-desk",
              hoverWhisper: "与其在扯皮会里内耗，不如拿下一个硬仗把身价打出来。",
              hoverMood: "sip-tea",
              stampDelta: { savings: 16, passion: 10, timeline: 6, fallback: 2 },
              citedEventId: "civil-service-vs-private-ev-31",
            },
            {
              id: "cvp-p2-stay-s2",
              tag: "退路筹码",
              label: "绝不裸辞，用清晨与周末时间稳扎稳打在职备考",
              surfacePromise: "工资照拿、社保照交，考上了是惊喜、没考上也不伤筋骨",
              xrayNote: "216赞经验：一天上班10小时后硬学效率极低，把作息倒过来清晨看书才坐得住",
              stanceWeight: "go",
              previewSceneTag: "lab-lamp",
              hoverWhisper: "不断粮在职考，就算差0.5分也不会沦落到出租屋里怀疑人生。",
              hoverMood: "soften",
              stampDelta: { savings: 6, passion: 6, timeline: -2, fallback: 14 },
              citedEventId: "civil-service-vs-private-ev-08",
            },
            {
              id: "cvp-p2-stay-s3",
              tag: "心气筹码",
              label: "强制储蓄五成以上工资，拒掉高消费负债陷阱",
              surfacePromise: "不被高薪幻觉推高房贷车贷，给自己攒随时说不的底金",
              xrayNote: "3赞痛点：行业波动降薪时，真正压垮32岁打工人的往往是高预期下背满的房贷",
              stanceWeight: "bridge",
              previewSceneTag: "rain-convenience",
              hoverWhisper: "存钱才是打工人自建的『野生编制』，这枚章盖得太清醒了。",
              hoverMood: "soften",
              stampDelta: { savings: 14, passion: 4, timeline: 4, fallback: 12 },
              citedEventId: "civil-service-vs-private-ev-26",
            },
          ],
        },
      },
      {
        pageIndex: 2,
        title: "第三幕 · 第三年的复印机日常与30万诱惑",
        narrative:
          "进体制满三年，日子安稳得像复印机里吐出来的纸，一张张一模一样。某天前同事猎头打来电话，开出三十万年薪邀你出山当业务负责人——窗外高楼灯火亮得晃眼。",
        kanshanComment:
          "掀开折角看看154赞与20赞的围城心理战：三十万是你在机关干三年才能攒下的钱，可一旦迈出去就没有回头船。",
        citedEventIds: [
          "civil-service-vs-private-ev-45",
          "civil-service-vs-private-ev-48",
          "civil-service-vs-private-ev-42",
        ],
        choices: {
          go: {
            kanshanRoast: "挂掉猎头电话下楼陪家人骑车——看透了前高后低的薪资曲线，你坐得挺稳嘛！",
            roastMood: "soften",
            nextSceneTag: "morning-window",
            citedEventIds: ["civil-service-vs-private-ev-42", "civil-service-vs-private-ev-10"],
          },
          stay: {
            kanshanRoast: "嫌一眼望到头的日子磨灭心气？趁年轻闯出去试试水深，至少老了不念叨如果。",
            roastMood: "eye-roll",
            nextSceneTag: "pack-box",
            citedEventIds: ["civil-service-vs-private-ev-47", "civil-service-vs-private-ev-48"],
          },
        },
        slips: [
          {
            id: "cvp-p3-go-s1",
            tag: "退路筹码",
            label: "婉拒高薪挖角，稳坐40年不断流的确定性牌桌",
            surfacePromise: "算清全生命周期总账，不拿半生安稳换三年泡沫高薪",
            xrayNote: "20赞实话：在地方市县有编制加早年积蓄已属优渥，跳回私企直面35岁裁员悬剑",
            stanceWeight: "go",
            previewSceneTag: "morning-window",
            hoverWhisper: "三十万听着烫手，可外面的末位淘汰季风也刮得正紧呢。",
            hoverMood: "sip-tea",
            stampDelta: { savings: 4, passion: 6, timeline: 10, fallback: 14 },
            citedEventId: "civil-service-vs-private-ev-42",
          },
          {
            id: "cvp-p3-go-s2",
            tag: "底气筹码",
            label: "趁三十岁前果断跳出围城，去市场兑现三年攒下的资源",
            surfacePromise: "拒绝一眼望到退休的复印机人生，趁年轻搏一把资产跃迁",
            xrayNote: "154赞挣扎：三十万抵得上体制内攒三年，但跳出去那一刻就彻底告别了兜底保护",
            stanceWeight: "stay",
            previewSceneTag: "pack-box",
            hoverWhisper: "别人挤破头想进的城你往外跳？行，是个狠人！",
            hoverMood: "eye-roll",
            stampDelta: { savings: 16, passion: 12, timeline: -4, fallback: -10 },
            citedEventId: "civil-service-vs-private-ev-48",
          },
          {
            id: "cvp-p3-go-s3",
            tag: "心气筹码",
            label: "用八小时外的合法写作与爱好，治好复印机式精神倦怠",
            surfacePromise: "主业求稳保底盘，副业与热爱安放表达欲和创造力",
            xrayNote: "3527赞榜样：机关材料狗下班写书做乐评一样风生水起，工作不必承载全部意义",
            stanceWeight: "bridge",
            previewSceneTag: "lab-lamp",
            hoverWhisper: "班上得稳稳当当，下班活得热气腾腾，这才是体制内高段位玩家。",
            hoverMood: "soften",
            stampDelta: { savings: 8, passion: 14, timeline: 6, fallback: 10 },
            citedEventId: "civil-service-vs-private-ev-45",
          },
        ],
        stayBranch: {
          title: "第三幕 · 裁员潮掠过工位与放宽到38岁的报名表",
          sceneTag: "crossroad-mist",
          v5SceneTag: "train-sunset",
          narrative:
            "私企打拼满三年，你攒下了一笔硬核存款，却也亲眼目睹隔壁项目组一天之内清电脑退工牌；恰好省考传来部分岗位放宽至38周岁的消息，你站在十字路口重新盘点手里的牌。",
          kanshanComment:
            "掀开折角看看1赞与3赞的职场中场复盘：赚够首付再考上岸成了新神话，但全职裸考依然是大忌。",
          citedEventIds: [
            "civil-service-vs-private-ev-17",
            "civil-service-vs-private-ev-32",
            "civil-service-vs-private-ev-13",
          ],
          choices: [
            {
              id: "p3-cvp-stay-go",
              label: "揣着三年攒下的存款在职冲刺省直/市直岗，赢则软着陆",
              subtext: "前半程赚够市场高薪，后半程换取不焦虑的下半生",
              stance: "go",
              stampDelta: { savings: 8, passion: 8, timeline: 10, fallback: 14 },
              consequence: "你带着三年私企练出的沉稳走进面试场，对答如流毫不怯场。",
              kanshanRoast: "先把大厂的钱揣兜里再考进岸上？这波『先富后稳』属实把版本答案玩透了！",
              roastMood: "soften",
              nextSceneTag: "morning-window",
              citedEventIds: ["civil-service-vs-private-ev-32", "civil-service-vs-private-ev-11"],
            },
            {
              id: "p3-cvp-stay-stay",
              label: "不被裁员恐慌吓退，凭核心业务战绩跃升管理与专家岗",
              subtext: "拒绝窝回出租屋脱产刷题，在市场浪潮里握紧主动权",
              stance: "stay",
              stampDelta: { savings: 16, passion: 12, timeline: 4, fallback: 8 },
              consequence: "你在行业洗牌期接下了最关键的业务盘子，成了公司离不开的中坚。",
              kanshanRoast: "别人慌着抢救生圈的时候你在掌舵，只要本事够硬，哪家公司都得给你发船票。",
              roastMood: "sip-tea",
              nextSceneTag: "train-sunset",
              citedEventIds: ["civil-service-vs-private-ev-31", "civil-service-vs-private-ev-17"],
            },
          ],
          slips: [
            {
              id: "cvp-p3-stay-s1",
              tag: "退路筹码",
              label: "带着大厂积蓄在职投考，尝试「先赚够钱再上岸」路线",
              surfacePromise: "有存款托底完全输得起，面试还能用实战案例降维打击",
              xrayNote: "5赞经验：考官极青睐来了就能干活协调的成熟职场人，私企学费全能变现",
              stanceWeight: "go",
              previewSceneTag: "train-sunset",
              hoverWhisper: "兜里有几十万存款去考公，连涂答题卡的铅笔都比别人稳当。",
              hoverMood: "soften",
              stampDelta: { savings: 8, passion: 8, timeline: 8, fallback: 14 },
              citedEventId: "civil-service-vs-private-ev-32",
            },
            {
              id: "cvp-p3-stay-s2",
              tag: "底气筹码",
              label: "深耕高壁垒业务线，把个人品牌与行业人脉打通",
              surfacePromise: "摆脱单一雇主依赖，走到哪都有老客户与猎头买单",
              xrayNote: "1赞警示：大厂优化不看苦劳只看性价比，唯有掌握核心业务闭环才能防裁",
              stanceWeight: "stay",
              previewSceneTag: "night-desk",
              hoverWhisper: "把公司平台变成你的个人跳板，这才是市场派的真护城河。",
              hoverMood: "sip-tea",
              stampDelta: { savings: 16, passion: 10, timeline: 4, fallback: 8 },
              citedEventId: "civil-service-vs-private-ev-17",
            },
            {
              id: "cvp-p3-stay-s3",
              tag: "心气筹码",
              label: "严守「绝不脱产三战」红线，拒绝孔乙己式长衫内耗",
              surfacePromise: "哪怕换赛道也保持职场在场感，绝不关在屋里赌运气",
              xrayNote: "5赞血泪：全职备考屡败极易从自信滑向怨天尤人，保住现金流才能保住心态",
              stanceWeight: "bridge",
              previewSceneTag: "morning-window",
              hoverWhisper: "死守不断粮底线，你就永远不会掉进脱产焦虑的漩涡里。",
              hoverMood: "eye-roll",
              stampDelta: { savings: 10, passion: 6, timeline: 8, fallback: 12 },
              citedEventId: "civil-service-vs-private-ev-13",
            },
          ],
        },
      },
      {
        pageIndex: 3,
        title: "第四幕 · 第五年的走廊晨光与心安账本",
        narrative:
          "五年翻到末页。走在熟悉的单位走廊里，工资涨幅虽慢但下个月永远都在；私企历练过的人情统筹或是应届直入的踏实，都已经长成了你从容生活的一部分。",
        kanshanComment:
          "掀开最后一页折角：体制给的是地板高度，市场给的是天花板弹性——认清自己要哪一头，就不再眼红另一头。",
        citedEventIds: [
          "civil-service-vs-private-ev-10",
          "civil-service-vs-private-ev-11",
          "civil-service-vs-private-ev-33",
        ],
        choices: {
          go: {
            kanshanRoast: "低开稳走也是种本事，把虚名放平，下班接家人吃顿热乎饭比什么都强。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
            citedEventIds: ["civil-service-vs-private-ev-10", "civil-service-vs-private-ev-42"],
          },
          stay: {
            kanshanRoast: "在稳态底盘上还保持着随时能战斗的锐气，你把日子过成活水啦。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
            citedEventIds: ["civil-service-vs-private-ev-11", "civil-service-vs-private-ev-31"],
          },
        },
        slips: [
          {
            id: "cvp-p4-s1",
            tag: "退路筹码",
            label: "安心享受穿越周期的确定感，把温柔留给家人与健康",
            surfacePromise: "失眠好了、胃病不犯了，周末能关掉工作群踏实晒太阳",
            xrayNote: "5赞感言：不再害怕手机半夜响起的那份踏实，是用少赚的账面溢价换来的",
            stanceWeight: "go",
            previewSceneTag: "morning-window",
            hoverWhisper: "平平安安把小日子过热乎，本就是人间顶配的福气。",
            hoverMood: "soften",
            stampDelta: { savings: 6, passion: 10, timeline: 10, fallback: 14 },
            citedEventId: "civil-service-vs-private-ev-10",
          },
          {
            id: "cvp-p4-s2",
            tag: "心气筹码",
            label: "不拿稳定当躺平借口，持续保持学习与做事的锋芒",
            surfacePromise: "不管在体制内还是市场外，自己有货才永远受人尊重",
            xrayNote: "5赞体悟：领导心里都有杆秤，真正解决问题的实干能力在任何地方都发光",
            stanceWeight: "stay",
            previewSceneTag: "morning-window",
            hoverWhisper: "敬你到了第五年还没把心气磨平！",
            hoverMood: "sip-tea",
            stampDelta: { savings: 10, passion: 14, timeline: 8, fallback: 8 },
            citedEventId: "civil-service-vs-private-ev-11",
          },
          {
            id: "cvp-p4-s3",
            tag: "底气筹码",
            label: "算清扣除房租后的真实净结余，与当年的选择坦然和解",
            surfacePromise: "不眼红别人的账面四十万，也不妄自菲薄手里的十余万",
            xrayNote: "2赞精算：超一线三十多万年包扣完税与合租开销，年末净结余未必赢过家乡稳岗",
            stanceWeight: "bridge",
            previewSceneTag: "morning-window",
            hoverWhisper: "把虚荣税滤掉之后，你手里的日子其实比想象中厚实得多。",
            hoverMood: "soften",
            stampDelta: { savings: 12, passion: 8, timeline: 8, fallback: 12 },
            citedEventId: "civil-service-vs-private-ev-35",
          },
        ],
        stayBranch: {
          title: "第四幕 · 第五年的自由航道与自建安全垫",
          sceneTag: "ending-morning",
          v5SceneTag: "morning-window",
          narrative:
            "留在市场打拼的第五年，你没有铁饭碗工牌，却靠实打实的储蓄和项目口碑建起了自己的防波堤。回想毕业那年没随波逐流去挤独木桥，你笑着合上了手账。",
          kanshanComment:
            "掀开折角看看：不是只有考上编制才叫上岸——手里有随时换桌子的本事，整片海都是你的岸。",
          citedEventIds: [
            "civil-service-vs-private-ev-31",
            "civil-service-vs-private-ev-38",
            "civil-service-vs-private-ev-35",
          ],
          choices: [
            {
              id: "p4-cvp-staybranch-go",
              label: "放慢狂奔脚步，转入节奏更从容的外企或自营咨询阶段",
              subtext: "前半程攒够了底金，后半程把生活主动权拿回来",
              stance: "go",
              stampDelta: { savings: 10, passion: 10, timeline: 10, fallback: 14 },
              consequence: "你不再需要用熬夜证明价值，在舒展的节奏里享受成熟的果实。",
              kanshanRoast: "能冲也能随时踩刹车看风景，这才是真本事换来的底气。",
              roastMood: "soften",
              nextSceneTag: "morning-window",
              citedEventIds: ["civil-service-vs-private-ev-38", "civil-service-vs-private-ev-35"],
            },
            {
              id: "p4-cvp-staybranch-stay",
              label: "继续驰骋开放市场，拥抱凭本事定价的广阔天地",
              subtext: "不再把考编当成唯一的标准答案，自在奔赴下一程",
              stance: "stay",
              stampDelta: { savings: 16, passion: 14, timeline: 6, fallback: 8 },
              consequence: "清晨阳光洒在宽敞的书桌上，你步履轻快地走向下一个五年。",
              kanshanRoast: "当年没被焦虑劝退的少年，如今真把自由活成铁饭碗咯！",
              roastMood: "soften",
              nextSceneTag: "morning-window",
              citedEventIds: ["civil-service-vs-private-ev-31", "civil-service-vs-private-ev-18"],
            },
          ],
          slips: [
            {
              id: "cvp-p4-stay-s1",
              tag: "心气筹码",
              label: "拥抱职场成就感与自由选择权，不慕围城安逸",
              surfacePromise: "自己掌舵风浪，每一分回报都写着能力的定价",
              xrayNote: "1赞心声：当初以为考公是唯一的路，走出来才发现自由选择的人生同样值得奔赴",
              stanceWeight: "stay",
              previewSceneTag: "morning-window",
              hoverWhisper: "海阔凭鱼跃，你不属于复印机式的格子间。",
              hoverMood: "soften",
              stampDelta: { savings: 14, passion: 14, timeline: 6, fallback: 8 },
              citedEventId: "civil-service-vs-private-ev-31",
            },
            {
              id: "cvp-p4-stay-s2",
              tag: "底气筹码",
              label: "守稳五年积累的被动收益与应急缓冲金",
              surfacePromise: "哪怕明天休息半年也毫不慌张，自己给家庭兜底",
              xrayNote: "5赞提醒：抵抗风险靠的是持续积累的现金缓冲垫，而非任何单一头衔",
              stanceWeight: "bridge",
              previewSceneTag: "morning-window",
              hoverWhisper: "自己攒出来的养老金和缓冲垫，花起来最硬气。",
              hoverMood: "sip-tea",
              stampDelta: { savings: 16, passion: 6, timeline: 6, fallback: 14 },
              citedEventId: "civil-service-vs-private-ev-14",
            },
            {
              id: "cvp-p4-stay-s3",
              tag: "时序筹码",
              label: "给紧绷了五年的发条松绑，把健康与陪伴补回来",
              surfacePromise: "事业已上轨道，学会拒绝无效加班与精神内耗",
              xrayNote: "20赞对照：无论赚四十万还是十万，保住好身体与尊严才是下半场的本钱",
              stanceWeight: "go",
              previewSceneTag: "morning-window",
              hoverWhisper: "拼了五年也该疼惜一下自己啦，今晚早点关电脑回家！",
              hoverMood: "soften",
              stampDelta: { savings: 6, passion: 10, timeline: 12, fallback: 12 },
              citedEventId: "civil-service-vs-private-ev-40",
            },
          ],
        },
      },
    ],
  },
};

for (const [topicId, spec] of Object.entries(UPGRADES)) {
  const storyPath = path.join(ROOT, "topics", topicId, "story.json");
  const pubStoryPath = path.join(ROOT, "web", "public", "topics", topicId, "story.json");
  const eventsMap = loadEventsMap(topicId);
  const story = JSON.parse(fs.readFileSync(storyPath, "utf8"));

  story.version = "5.2.0";

  // 1. 升级 parallelEcho
  if (spec.parallelEcho) {
    const [goEv] = hydrateIds(eventsMap, [spec.parallelEcho.goEventId], `${topicId}.parallelEcho.go`);
    const [stayEv] = hydrateIds(eventsMap, [spec.parallelEcho.stayEventId], `${topicId}.parallelEcho.stay`);
    story.parallelEcho = {
      title: spec.parallelEcho.title,
      insight: spec.parallelEcho.insight,
      goEvent: goEv,
      stayEvent: stayEv,
      kanshanGentleLine: spec.parallelEcho.kanshanGentleLine,
    };
  }

  // 2. 升级 4 幕（含真双线 stayBranch 与 3选2 slips）
  story.pages = story.pages.map((basePage, idx) => {
    const pUp = spec.pages[idx];
    if (!pUp) return basePage;

    const hydratedMain = hydrateIds(eventsMap, pUp.citedEventIds, `${topicId}.page[${idx}]`);

    const updatedChoices = basePage.choices.map((ch) => {
      const cUp = ch.stance === "go" ? pUp.choices.go : pUp.choices.stay;
      // 校验 citedEventIds 均存在
      hydrateIds(eventsMap, cUp.citedEventIds, `${topicId}.page[${idx}].choice.${ch.stance}`);
      return {
        ...ch,
        citedEventIds: cUp.citedEventIds,
        kanshanRoast: cUp.kanshanRoast,
        roastMood: cUp.roastMood,
        nextSceneTag: cUp.nextSceneTag,
      };
    });

    // 校验 slips 的 citedEventId
    for (const s of pUp.slips) {
      hydrateIds(eventsMap, [s.citedEventId], `${topicId}.page[${idx}].slip[${s.id}]`);
    }

    let stayBranchOut = undefined;
    if (pUp.stayBranch) {
      const sb = pUp.stayBranch;
      const sbEvents = hydrateIds(eventsMap, sb.citedEventIds, `${topicId}.page[${idx}].stayBranch`);
      for (const ch of sb.choices) {
        hydrateIds(eventsMap, ch.citedEventIds, `${topicId}.page[${idx}].stayBranch.choice[${ch.id}]`);
      }
      for (const s of sb.slips) {
        hydrateIds(eventsMap, [s.citedEventId], `${topicId}.page[${idx}].stayBranch.slip[${s.id}]`);
      }
      stayBranchOut = {
        ...sb,
        citedEvents: sbEvents,
      };
    }

    return {
      ...basePage,
      title: pUp.title,
      narrative: pUp.narrative,
      kanshanComment: pUp.kanshanComment,
      citedEventIds: pUp.citedEventIds,
      citedEvents: hydratedMain,
      choices: updatedChoices,
      slips: pUp.slips,
      ...(stayBranchOut ? { stayBranch: stayBranchOut } : {}),
    };
  });

  const serialized = JSON.stringify(story, null, 2) + "\n";
  fs.writeFileSync(storyPath, serialized, "utf8");
  if (fs.existsSync(path.dirname(pubStoryPath))) {
    fs.writeFileSync(pubStoryPath, serialized, "utf8");
  }
  console.log(`✅ Upgraded interactive dual-branch story.json for ${topicId}`);
}

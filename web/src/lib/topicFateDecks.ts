import type { StampKey, Stance, VerifiedEvent } from "../types/domain";
import type { BlackSwanSpec } from "./parallelWorlds";

export const EXTRA_PARALLEL_TICKERS: Record<
  string,
  Array<{ stayBeat: string; goBeat: string }>
> = {
  "pivot-to-ai": [
    {
      stayBeat: "第 0 年 · 你守住原行业稳定现金流，悄悄用大模型把周报缩到十分钟",
      goBeat: "第 0 年 · 另一个你熬夜搭出第一个开源 AI Demo，把简历全面翻新",
    },
    {
      stayBeat: "第 1 年 · 你成了部门里最懂智能化提效的隐形骨干，薪资稳步上浮",
      goBeat: "第 1 年 · 另一个你在五十份已读不回后，终于拿下首个真实落地项目",
    },
    {
      stayBeat: "第 3 年 · 你靠「行业老兵 + AI 杠杆」在洗牌期稳稳接管核心小组",
      goBeat: "第 3 年 · 另一个你熬过套壳泡沫退潮，转型全链路 AI 产品增长负责人",
    },
    {
      stayBeat: "第 5 年 · 你在熟悉的赛道里长出新翅膀，从容不迫、退路极厚",
      goBeat: "第 5 年 · 另一个你已在新赛道站稳脚跟，再也不怕下一波技术换代",
    },
  ],
  "study-abroad-vs-domestic": [
    {
      stayBeat: "第 0 年 · 你把存单还给父母，一头扎进国内秋招提前拿到实战工龄",
      goBeat: "第 0 年 · 另一个你背上行囊飞越重洋，在陌生时区开启独立新章",
    },
    {
      stayBeat: "第 1 年 · 你卡里攒下自己赚的第一桶金，早已摸清职场真实规则",
      goBeat: "第 1 年 · 另一个你在异国冬雨里自己做饭、熬夜写英文论文与跨时区面试",
    },
    {
      stayBeat: "第 3 年 · 你凭三年硬核实战拿下晋升，甚至拿到了公费出海机会",
      goBeat: "第 3 年 · 另一个你褪去海归滤镜，在跨国业务与出海谈判桌上发光",
    },
    {
      stayBeat: "第 5 年 · 你用自己赚的钱带父母远行，底气长在自己身上",
      goBeat: "第 5 年 · 另一个人把异乡风雨酿成开阔眼界，世界真正成了旷野",
    },
  ],
  "love-vs-career": [
    {
      stayBeat: "第 0 年 · 你坦诚守住上升期核心事业，拒绝交出全部底牌",
      goBeat: "第 0 年 · 另一个你打包行李奔赴对方城市，结束漫长的高铁异地恋",
    },
    {
      stayBeat: "第 1 年 · 你拿下漂亮绩效与涨薪，和对方商议「第三座城」同频方案",
      goBeat: "第 1 年 · 另一个你在同城烟火里消化薪资落差，努力重建本地社交圈",
    },
    {
      stayBeat: "第 3 年 · 你手握远程与跨城挑岗硬底气，在势均力敌的时刻迎向未来",
      goBeat: "第 3 年 · 另一个你熬过柴米油盐磨合期，把陌生城市活成了自己的主场",
    },
    {
      stayBeat: "第 5 年 · 你自带光源、经济独立，拥有随时爱人与随时转身的自由",
      goBeat: "第 5 年 · 另一个人在万家灯火里牵手散步，把当年的勇气熬成了温柔日常",
    },
  ],
  "startup-vs-stable": [
    {
      stayBeat: "第 0 年 · 你把老板当成免费天使投资人，拿着月薪悄悄孵化副业",
      goBeat: "第 0 年 · 另一个你退出二十个工作群，开启零打卡的一人单干模式",
    },
    {
      stayBeat: "第 1 年 · 你主业副业双引擎齐发，储蓄速度甚至跑赢了不少小老板",
      goBeat: "第 1 年 · 另一个人熬过三周零询盘与催尾款，把散活升级为标准化产品",
    },
    {
      stayBeat: "第 3 年 · 你在大环境波动里淡定自如，随时拥有说『不』的底气",
      goBeat: "第 3 年 · 另一个人克制盲目扩编，把极简小团队跑出极高净利率",
    },
    {
      stayBeat: "第 5 年 · 你在安稳与自由之间找到黄金步频，财务底座固若金汤",
      goBeat: "第 5 年 · 另一个人的名字成了最好名片，彻底拿回了时间与定价主权",
    },
  ],
  "marriage-vs-single": [
    {
      stayBeat: "第 0 年 · 你把三观、家务与财务边界摊开聊透，用心挑选人生战友",
      goBeat: "第 0 年 · 另一个你谢绝凑合相亲，买齐重疾险开启高质量独身规划",
    },
    {
      stayBeat: "第 1 年 · 你在柴米油盐里建立透明账本与独处日，把小家理得井井有条",
      goBeat: "第 1 年 · 另一个你享受随时出发的自由，也搭起了同城挚友互助圈",
    },
    {
      stayBeat: "第 3 年 · 你在父母体检与生活风浪里，体会到并肩战友托底的安心",
      goBeat: "第 3 年 · 另一个你买下按自己审美装修的小屋，彻底和催婚时钟和解",
    },
    {
      stayBeat: "第 5 年 · 你在长明灯火里收获细水长流的默契，踏实而温柔",
      goBeat: "第 5 年 · 另一个人在三十五岁的盛夏里清风自来，把独处过成了盛宴",
    },
  ],
};

export interface ExtraFateDeckContext {
  topicId: string;
  isGo: boolean;
  lastStance: Stance;
  lowestStamp: StampKey;
  stampName: string;
  qLowNeg1: VerifiedEvent;
  qHighPos1: VerifiedEvent;
  qEcho1: VerifiedEvent;
  qMidPos2: VerifiedEvent;
  qLowNeg2: VerifiedEvent;
  qEcho2: VerifiedEvent;
}

export function buildExtraTopicFateDeck(ctx: ExtraFateDeckContext): BlackSwanSpec[] | null {
  const {
    topicId,
    isGo,
    lowestStamp,
    stampName,
    qLowNeg1,
    qHighPos1,
    qEcho1,
    qMidPos2,
    qLowNeg2,
    qEcho2,
  } = ctx;

  if (topicId === "pivot-to-ai") {
    return [
      {
        id: "ai-crisis-1",
        kind: "crisis",
        badgeLabel: `⚡ 突发黑天鹅 · ${stampName}预警`,
        tarotNumeral: "XVI · 算力寒潮",
        sceneTag: isGo ? "lab-lamp" : "night-desk",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo ? "刚学完的框架一夜过时 + 面试连挂" : "行业裁员传闻四起，旧技能加速贬值",
        description: isGo
          ? `你的「${stampName}」亮起红灯：熬夜啃了两个月的工具链突然大改版，连续三场技术面都被面试官追问线上高并发经验。`
          : `你的「${stampName}」亮起红灯：隔壁部门因为引入自动化工具直接缩编三成，老板开始在周会上反复强调『降本增效』。`,
        quote: qLowNeg1,
        options: [
          {
            id: "ai-c1-r",
            swipeDir: "right",
            shortStamp: "硬核补课 →",
            label: "沉下心做一个真实可部署的垂直场景 Agent，用线上数据说话",
            subtext: "心气与退路强力拉升，短期更耗精力",
            delta: { savings: -4, passion: 14, timeline: -4, fallback: 12 },
            kanshanLine: "框架会换代，但解决真问题的工程手感永远不会贬值。",
          },
          {
            id: "ai-c1-l",
            swipeDir: "left",
            shortStamp: "← 借力老本行",
            label: "停掉盲目刷题，直接拿原行业痛点做出一套内部提效方案",
            subtext: "底气与时序稳步回升",
            delta: { savings: 12, passion: 6, timeline: 8, fallback: 10 },
            kanshanLine: "把老本行经验当护城河，跨界胜率瞬间翻倍！",
          },
        ],
      },
      {
        id: "ai-windfall-1",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 技术红利",
        tarotNumeral: "X · 奇点微光",
        sceneTag: "morning-window",
        triggeredStamp: lowestStamp,
        stampName,
        title: "你随手开源的自动化脚本突然收获千星转发",
        description:
          "周末写来帮自己省事的小工具被行业大 V 转发，后台瞬间涌进三个付费定制咨询和一封头部团队的内推邀约。",
        quote: qHighPos1,
        options: [
          {
            id: "ai-w1-r",
            swipeDir: "right",
            shortStamp: "顺势接单 →",
            label: "周末接下高价垂直定制单，把作品直接变现成第一桶 AI 收入",
            subtext: "底气与心气双双大涨",
            delta: { savings: 15, passion: 12, timeline: -4, fallback: 8 },
            kanshanLine: "市场愿意真金白银掏钱，就是对你转型最好的盖章！",
          },
          {
            id: "ai-w1-l",
            swipeDir: "left",
            shortStamp: "← 趁势内推",
            label: "把开源战绩写进简历置顶，稳稳拿下免笔试核心岗内推",
            subtext: "退路与时序大幅稳固",
            delta: { savings: 10, passion: 8, timeline: 10, fallback: 14 },
            kanshanLine: "拿开源作品当敲门砖，比海投一百份简历都管用。",
          },
        ],
      },
      {
        id: "ai-echo-1",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 深夜回响",
        tarotNumeral: "XVII · 硅基星辰",
        sceneTag: "rain-convenience",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo ? "留守原岗的另一个你发来深夜语音" : "跨行做 AI 的另一个你发来报错截图",
        description: isGo
          ? "对方说：『我留在老行业虽然安稳，但每天看着新技术迭代心里总发慌，挺佩服你真的迈出了那一步。』"
          : "对方说：『新赛道每天都在卷新模型，累是真累，但偶尔挺羡慕你不断薪还能慢慢打磨副业的从容。』",
        quote: qEcho1,
        options: [
          {
            id: "ai-e1-r",
            swipeDir: "right",
            shortStamp: "坚定探索 →",
            label: "把焦虑转成作品迭代的燃料，继续打磨自己的杀手级应用",
            subtext: "心气拉满，节奏更有方向",
            delta: { savings: 2, passion: 14, timeline: 6, fallback: 6 },
            kanshanLine: "行动是治疗技术焦虑唯一的特效药。",
          },
          {
            id: "ai-e1-l",
            swipeDir: "left",
            shortStamp: "← 稳守复利",
            label: "不跟风追逐每个热词，把现金流和核心壁垒守成铁板",
            subtext: "底气与退路扎实提升",
            delta: { savings: 12, passion: 4, timeline: 8, fallback: 12 },
            kanshanLine: "热搜天天变，能落袋的本事才算数。",
          },
        ],
      },
      {
        id: "ai-windfall-2",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 行业破圈",
        tarotNumeral: "XIX · 跨界旭日",
        sceneTag: "train-sunset",
        triggeredStamp: lowestStamp,
        stampName,
        title: "受邀在行业峰会分享『非科班如何落地 AI』",
        description:
          "你的实战复盘文章被主办方看到，台下坐着几十位传统企业老板和招聘负责人，会后递来了一叠名片。",
        quote: qMidPos2,
        options: [
          {
            id: "ai-w2-r",
            swipeDir: "right",
            shortStamp: "打造个人品牌 →",
            label: "持续输出实战案例专栏，把行业影响力做成长期复利",
            subtext: "心气与退路双双起飞",
            delta: { savings: 8, passion: 14, timeline: 4, fallback: 12 },
            kanshanLine: "从追着岗位跑变成机会追着你跑，质变开始了！",
          },
          {
            id: "ai-w2-l",
            swipeDir: "left",
            shortStamp: "← 筛选高价值合作",
            label: "挑出两家最靠谱的企业签下年度顾问合同，稳健增收",
            subtext: "底气与退路双稳",
            delta: { savings: 14, passion: 6, timeline: 8, fallback: 10 },
            kanshanLine: "把影响力直接换成确定现金流，高明！",
          },
        ],
      },
      {
        id: "ai-crisis-2",
        kind: "crisis",
        badgeLabel: "⚡ 命运暗礁 · 培训陷阱",
        tarotNumeral: "XV · 焦虑溢价",
        sceneTag: "night-desk",
        triggeredStamp: lowestStamp,
        stampName,
        title: "高价『保就业大模型训练营』疯狂弹出限时优惠",
        description:
          "销售打来电话说『现在不交 19800 明年就彻底没机会了』，而你刚看清课程大纲里八成都是免费官方文档的拼盘。",
        quote: qLowNeg2,
        options: [
          {
            id: "ai-c2-r",
            swipeDir: "right",
            shortStamp: "果断拉黑 →",
            label: "拒绝焦虑营销，用免费开源社区和真实项目硬啃出真本事",
            subtext: "底气与心气同时回血",
            delta: { savings: 14, passion: 10, timeline: 6, fallback: 10 },
            kanshanLine: "省下两万块智商税，你的清醒值回十倍票价。",
          },
          {
            id: "ai-c2-l",
            swipeDir: "left",
            shortStamp: "← 小额精准付费",
            label: "只花几百块买最顶级的算力额度与原版书，把钱花在刀刃上",
            subtext: "全维稳步小涨",
            delta: { savings: 10, passion: 10, timeline: 8, fallback: 10 },
            kanshanLine: "花小钱买真工具，绝不给焦虑税买单。",
          },
        ],
      },
      {
        id: "ai-echo-2",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 终章船票",
        tarotNumeral: "XXI · 世界回响",
        sceneTag: "morning-window",
        triggeredStamp: lowestStamp,
        stampName,
        title: "五年后的你发来一条极简的终端日志",
        description:
          "屏幕上只有一行绿字：『Status: 200 OK — 谢谢五年前那个没有只停在收藏夹、而是真正敲下第一行代码的你。』",
        quote: qEcho2,
        options: [
          {
            id: "ai-e2-r",
            swipeDir: "right",
            shortStamp: "满怀热望 →",
            label: "合上终端，昂首推开第五年的清晨之窗",
            subtext: "全维筹码温润齐升",
            delta: { savings: 8, passion: 14, timeline: 8, fallback: 10 },
            kanshanLine: "从零到一你都走过来了，去揭晓你的专属终章吧！",
          },
          {
            id: "ai-e2-l",
            swipeDir: "left",
            shortStamp: "← 笃定收官",
            label: "清点好满手作品与底气，从容步入第五年",
            subtext: "底气与退路圆满收官",
            delta: { savings: 12, passion: 8, timeline: 8, fallback: 12 },
            kanshanLine: "手里有活、心里不慌，这趟旅程满分！",
          },
        ],
      },
    ];
  }

  if (topicId === "study-abroad-vs-domestic") {
    return [
      {
        id: "abroad-crisis-1",
        kind: "crisis",
        badgeLabel: `⚡ 突发黑天鹅 · ${stampName}预警`,
        tarotNumeral: "XVI · 汇率风暴",
        sceneTag: isGo ? "rain-convenience" : "night-desk",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo ? "海外房租暴涨 + 归国提前批简历石沉大海" : "国内部门学历卡线 + 同届海归空降竞争",
        description: isGo
          ? `你的「${stampName}」亮起红灯：汇率连涨三个月让预算吃紧，国内秋招网申系统又连续发来三封感谢信。`
          : `你的「${stampName}」亮起红灯：心仪的头部岗位写着『硕士优先』，而你手里只有本科学历与两年项目经验。`,
        quote: qLowNeg1,
        options: [
          {
            id: "ab-c1-r",
            swipeDir: "right",
            shortStamp: "硬核破局 →",
            label: isGo ? "直投海外初创与出海业务岗，用真项目替代纯学历标签" : "整理一份亮眼业务战绩作品集，直接找业务负责人内推免初筛",
            subtext: "心气与退路强力回升",
            delta: { savings: 6, passion: 14, timeline: -2, fallback: 12 },
            kanshanLine: "打破学历滤镜的最好方式，永远是拿硬核战绩直接拍桌上。",
          },
          {
            id: "ab-c1-l",
            swipeDir: "left",
            shortStamp: "← 精算止损",
            label: isGo ? "严控异国开销并申请助教补贴，同时拉长求职周期稳步投递" : "先在现平台拿下核心晋升，再评估低成本在职提升路径",
            subtext: "底气与时序稳健回血",
            delta: { savings: 14, passion: 4, timeline: 8, fallback: 10 },
            kanshanLine: "不慌不乱先稳住基本盘，翻盘就在下一回合。",
          },
        ],
      },
      {
        id: "abroad-windfall-1",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 全球通行证",
        tarotNumeral: "X · 跨海顺风",
        sceneTag: "train-sunset",
        triggeredStamp: lowestStamp,
        stampName,
        title: "一份全英文跨国项目邀请突然落进邮箱",
        description:
          "对方看中你既懂国内市场节奏又能流畅用英语沟通，开出极具诚意的薪资与远程弹性工作制。",
        quote: qHighPos1,
        options: [
          {
            id: "ab-w1-r",
            swipeDir: "right",
            shortStamp: "果断接住 →",
            label: "接下这份跨国项目，把眼界和语言真正变成长期溢价",
            subtext: "底气与心气双双大涨",
            delta: { savings: 14, passion: 14, timeline: 4, fallback: 10 },
            kanshanLine: "这下谁再质疑投入产出比，直接拿 offer 说话！",
          },
          {
            id: "ab-w1-l",
            swipeDir: "left",
            shortStamp: "← 谈妥退路条款",
            label: "谈妥国内落户/社保配套方案后再签约，兼顾远方与安全垫",
            subtext: "底气与退路全面加固",
            delta: { savings: 12, passion: 8, timeline: 8, fallback: 14 },
            kanshanLine: "既要看世界也要落袋为安，谈判高手！",
          },
        ],
      },
      {
        id: "abroad-echo-1",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 时差明信片",
        tarotNumeral: "XVII · 跨洋微风",
        sceneTag: "morning-window",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo ? "留在国内的你寄来一张加班夜的咖啡杯照片" : "远赴海外的你寄来一张冬日校园明信片",
        description: isGo
          ? "背面写着：『我这边存款涨得很快，但偶尔也想知道，独自在陌生国家过完整个冬天是什么滋味。』"
          : "背面写着：『这里的落日很美，但发烧自己扛的时候，也真羡慕你在熟悉城市里的踏实。』",
        quote: qEcho1,
        options: [
          {
            id: "ab-e1-r",
            swipeDir: "right",
            shortStamp: "珍惜当下 →",
            label: "不再羡慕没走的那条路，把眼前的筹码打到极致",
            subtext: "心气与时序同步回暖",
            delta: { savings: 4, passion: 14, timeline: 8, fallback: 8 },
            kanshanLine: "每一条路都有自己的晚霞和泥泞，走好脚下这一程就赢了。",
          },
          {
            id: "ab-e1-l",
            swipeDir: "left",
            shortStamp: "← 吸收对方优点",
            label: "既保留开阔视野，也像另一边的自己一样精打细算攒底气",
            subtext: "底气与退路双双回升",
            delta: { savings: 12, passion: 6, timeline: 8, fallback: 12 },
            kanshanLine: "把两个平行世界的优点全偷师过来，聪明！",
          },
        ],
      },
      {
        id: "abroad-windfall-2",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 意外之喜",
        tarotNumeral: "XIX · 晨光奖章",
        sceneTag: "lab-lamp",
        triggeredStamp: lowestStamp,
        stampName,
        title: "你的深度留学/求职避坑复盘引爆知乎万赞",
        description:
          "你把真实花费、求职数据与心态起伏坦诚写出来后，收获了无数同路人的感谢，还顺带结识了几位业内前辈。",
        quote: qMidPos2,
        options: [
          {
            id: "ab-w2-r",
            swipeDir: "right",
            shortStamp: "链接贵人 →",
            label: "主动约前辈喝咖啡请教行业趋势，把流量沉淀成高质量人脉",
            subtext: "心气与退路双提升",
            delta: { savings: 6, passion: 14, timeline: 6, fallback: 14 },
            kanshanLine: "真诚分享换来的连接，比刻意社交靠谱一百倍。",
          },
          {
            id: "ab-w2-l",
            swipeDir: "left",
            shortStamp: "← 轻咨询变现",
            label: "业余做良心选校/简历咨询，顺手把当年的一部分花费赚回来",
            subtext: "底气大涨",
            delta: { savings: 15, passion: 8, timeline: 4, fallback: 8 },
            kanshanLine: "自己淋过雨，帮别人撑把伞顺便赚点咖啡钱，双赢！",
          },
        ],
      },
      {
        id: "abroad-crisis-2",
        kind: "crisis",
        badgeLabel: "⚡ 命运暗礁 · 家庭账本",
        tarotNumeral: "XII · 父母白发",
        sceneTag: "rain-convenience",
        triggeredStamp: lowestStamp,
        stampName,
        title: "视频通话里，你突然注意到父母鬓角添了不少白发",
        description:
          "他们嘴上总说『家里钱够用，你只管往前飞』，但你从亲戚嘴里得知他们连体检套餐都舍不得升档。",
        quote: qLowNeg2,
        options: [
          {
            id: "ab-c2-r",
            swipeDir: "right",
            shortStamp: "立刻回馈 →",
            label: "直接给父母订好全套深度体检与度假机票，用行动给他们底气",
            subtext: "心气与家庭连接无比温暖",
            delta: { savings: -4, passion: 14, timeline: 8, fallback: 12 },
            kanshanLine: "能反过来照顾父母的那一刻，才算真正长大了。",
          },
          {
            id: "ab-c2-l",
            swipeDir: "left",
            shortStamp: "← 筑牢家庭保障",
            label: "专门设立父母医疗备用金账户，把未来五年的保障提前铺齐",
            subtext: "底气与退路稳步增强",
            delta: { savings: 10, passion: 6, timeline: 8, fallback: 14 },
            kanshanLine: "把牵挂落实成实打实的保障，这是最踏实的爱。",
          },
        ],
      },
      {
        id: "abroad-echo-2",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 终章船票",
        tarotNumeral: "XXI · 世界回响",
        sceneTag: "train-sunset",
        triggeredStamp: lowestStamp,
        stampName,
        title: "五年后的你寄回一张盖满邮戳的登机牌",
        description:
          "背面写着：『无论是用文凭还是用工龄开局，最终决定你飞多远的，是你心里那张永不设限的地图。』",
        quote: qEcho2,
        options: [
          {
            id: "ab-e2-r",
            swipeDir: "right",
            shortStamp: "自由启程 →",
            label: "收好登机牌，笑着推开第五年的清晨之窗",
            subtext: "全维筹码温润齐升",
            delta: { savings: 8, passion: 14, timeline: 8, fallback: 10 },
            kanshanLine: "世界那么大，你的下一程才刚刚开始！",
          },
          {
            id: "ab-e2-l",
            swipeDir: "left",
            shortStamp: "← 笃定归航",
            label: "清点好五年攒下的眼界与余粮，稳稳走向终章",
            subtext: "底气与退路圆满收官",
            delta: { savings: 12, passion: 8, timeline: 8, fallback: 12 },
            kanshanLine: "看得见远方，也守得住烟火，圆满！",
          },
        ],
      },
    ];
  }

  if (topicId === "love-vs-career") {
    return [
      {
        id: "love-crisis-1",
        kind: "crisis",
        badgeLabel: `⚡ 突发黑天鹅 · ${stampName}预警`,
        tarotNumeral: "XVI · 暴雨站台",
        sceneTag: isGo ? "rain-convenience" : "night-desk",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo ? "新城市岗位裁员 + 深夜冷战无处可去" : "节假日抢票失败 + 异地争吵濒临崩溃",
        description: isGo
          ? `你的「${stampName}」亮起红灯：刚入职的新公司突然缩编，偏偏当晚又因为家务小事大吵一架，你站在陌生街头突然鼻子发酸。`
          : `你的「${stampName}」亮起红灯：连续三个月因为加班取消见面，对方在电话里沉默许久，问你这段关系到底还有没有未来。`,
        quote: qLowNeg1,
        options: [
          {
            id: "lv-c1-r",
            swipeDir: "right",
            shortStamp: "摊牌重构 →",
            label: "不赌气也不委屈，坐下来把底线、分工与共同时间表彻底聊透",
            subtext: "心气与退路双双回升",
            delta: { savings: 4, passion: 14, timeline: 6, fallback: 12 },
            kanshanLine: "能经得起摊牌深聊的感情，才配得上陪你走后半生。",
          },
          {
            id: "lv-c1-l",
            swipeDir: "left",
            shortStamp: "← 先稳自己",
            label: "先把简历、存款与独立朋友圈拉回满格，绝不在情绪低谷交出主动权",
            subtext: "底气与退路硬核加固",
            delta: { savings: 14, passion: 4, timeline: 6, fallback: 14 },
            kanshanLine: "先把自己接住，天就永远塌不下来。",
          },
        ],
      },
      {
        id: "love-windfall-1",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 双向惊喜",
        tarotNumeral: "VI · 同频恋人",
        sceneTag: "morning-window",
        triggeredStamp: lowestStamp,
        stampName,
        title: "对方悄悄考下了跨城调动资格 / 拿到远程办公许可",
        description:
          "原来在你默默权衡的时候，对方也在用实实在在的行动向你靠拢，递来了一份不用你单方面牺牲的新方案。",
        quote: qHighPos1,
        options: [
          {
            id: "lv-w1-r",
            swipeDir: "right",
            shortStamp: "双向拥抱 →",
            label: "一起敲定兼顾彼此事业的同城计划，把爱变成共同成长的杠杆",
            subtext: "心气爆棚，全维回暖",
            delta: { savings: 8, passion: 16, timeline: 8, fallback: 10 },
            kanshanLine: "双向奔赴的浪漫，比单方面牺牲动人一万倍！",
          },
          {
            id: "lv-w1-l",
            swipeDir: "left",
            shortStamp: "← 签好财务公约",
            label: "开心之余依然保持各自独立账户与成长空间，让爱更长久",
            subtext: "底气与退路双稳",
            delta: { savings: 12, passion: 10, timeline: 8, fallback: 14 },
            kanshanLine: "热恋里还能保持这份清醒，你们一定走得远。",
          },
        ],
      },
      {
        id: "love-echo-1",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 晚风回声",
        tarotNumeral: "XVII · 双星轨迹",
        sceneTag: "train-sunset",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo ? "留守事业的另一个你发来升职庆功照" : "奔赴同城的另一个你发来晚饭热汤照",
        description: isGo
          ? "对方笑道：『我升了总监买了新房，但偶尔加班到十一点回家，也会想念有人留一盏灯的感觉。』"
          : "对方笑道：『我每天下班都有热饭吃，但偶尔翻到旧工牌，也会想念当年在核心战场冲锋的意气风发。』",
        quote: qEcho1,
        options: [
          {
            id: "lv-e1-r",
            swipeDir: "right",
            shortStamp: "兼修事业与爱 →",
            label: "绝不把人生过成单行道，在当下选择里把另一半遗憾亲手补全",
            subtext: "心气与退路同步提升",
            delta: { savings: 6, passion: 14, timeline: 8, fallback: 10 },
            kanshanLine: "成年人最酷的事，就是在自己选的路上开出两朵花。",
          },
          {
            id: "lv-e1-l",
            swipeDir: "left",
            shortStamp: "← 笃定守心",
            label: "接纳每条路都有代价，把全部真心留给此刻最珍贵的人和事",
            subtext: "底气与时序沉稳增长",
            delta: { savings: 10, passion: 10, timeline: 10, fallback: 10 },
            kanshanLine: "不内耗、不回头望，幸福感立马翻倍。",
          },
        ],
      },
      {
        id: "love-windfall-2",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 职场破局",
        tarotNumeral: "XIX · 独立高光",
        sceneTag: "lab-lamp",
        triggeredStamp: lowestStamp,
        stampName,
        title: "一份全远程高薪岗位主动抛来橄榄枝",
        description:
          "凭借你过硬的专业口碑，猎头推来一个不限办公城市的核心机会，让你彻底打破了『爱人与事业地理绑定』的魔咒。",
        quote: qMidPos2,
        options: [
          {
            id: "lv-w2-r",
            swipeDir: "right",
            shortStamp: "拿下自由 →",
            label: "果断拿下远程高薪位，同时握紧爱情与独立事业",
            subtext: "底气、心气、退路三丰收",
            delta: { savings: 14, passion: 14, timeline: 8, fallback: 14 },
            kanshanLine: "实力足够强的时候，地理距离根本困不住你！",
          },
          {
            id: "lv-w2-l",
            swipeDir: "left",
            shortStamp: "← 借势加薪",
            label: "用这份外部 offer 作为筹码，在现平台谈下涨薪与混合办公",
            subtext: "底气与退路双双拉满",
            delta: { savings: 16, passion: 8, timeline: 8, fallback: 12 },
            kanshanLine: "手握选择权，谈什么条件都从容。",
          },
        ],
      },
      {
        id: "love-crisis-2",
        kind: "crisis",
        badgeLabel: "⚡ 命运暗礁 · 观念碰撞",
        tarotNumeral: "XV · 边界考验",
        sceneTag: "rain-convenience",
        triggeredStamp: lowestStamp,
        stampName,
        title: "对方长辈暗示『婚后应该以家庭为主，工作别太拼』",
        description:
          "饭桌上一句看似轻描淡写的关心，却像一根小刺扎在心里——你立刻意识到，现在划不清的边界，日后会变成十倍的委屈。",
        quote: qLowNeg2,
        options: [
          {
            id: "lv-c2-r",
            swipeDir: "right",
            shortStamp: "温柔亮底线 →",
            label: "微笑但坚定地表明立场：事业是我的精神锚点，不会为了谁放弃成长",
            subtext: "心气与退路大幅提升",
            delta: { savings: 6, passion: 14, timeline: 6, fallback: 14 },
            kanshanLine: "漂亮！尊重都是自己亮明底线赢回来的。",
          },
          {
            id: "lv-c2-l",
            swipeDir: "left",
            shortStamp: "← 看伴侣态度",
            label: "观察伴侣是否坚定站在你这边维护边界，用现实行动检验真心",
            subtext: "底气与清醒度飙升",
            delta: { savings: 10, passion: 8, timeline: 8, fallback: 14 },
            kanshanLine: "一次饭桌试金石，比一百句甜言蜜语都准。",
          },
        ],
      },
      {
        id: "love-echo-2",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 终章船票",
        tarotNumeral: "XXI · 世界回响",
        sceneTag: "morning-window",
        triggeredStamp: lowestStamp,
        stampName,
        title: "五年后的你寄回一张褪色的高铁票根",
        description:
          "票根背面写着：『爱情和事业从不是死敌，当你不再用委屈去换爱，全世界都会向你温柔倾斜。』",
        quote: qEcho2,
        options: [
          {
            id: "lv-e2-r",
            swipeDir: "right",
            shortStamp: "向光而行 →",
            label: "夹好票根，带着满格底气走向第五年终章",
            subtext: "全维筹码温润齐升",
            delta: { savings: 8, passion: 14, timeline: 8, fallback: 10 },
            kanshanLine: "既爱人又爱己，这趟旅程你答得真漂亮！",
          },
          {
            id: "lv-e2-l",
            swipeDir: "left",
            shortStamp: "← 笃定收官",
            label: "收好满手独立与温柔，从容推开终章之门",
            subtext: "底气与退路圆满收官",
            delta: { savings: 12, passion: 8, timeline: 8, fallback: 12 },
            kanshanLine: "心有归处、脚下有风，祝你永远发光。",
          },
        ],
      },
    ];
  }

  if (topicId === "startup-vs-stable") {
    return [
      {
        id: "st-crisis-1",
        kind: "crisis",
        badgeLabel: `⚡ 突发黑天鹅 · ${stampName}预警`,
        tarotNumeral: "XVI · 现金断流",
        sceneTag: isGo ? "rain-convenience" : "night-desk",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo ? "大客户拖欠尾款两个月 + 自缴社保扣款提醒" : "大厂突发架构优化 + 副业被同事匿名举报",
        description: isGo
          ? `你的「${stampName}」亮起红灯：熬夜交付的项目尾款迟迟不到账，房租和全额社保扣款短信却准时在周一早上响起。`
          : `你的「${stampName}」亮起红灯：主业部门传出裁员名单，偏偏这时有人在背后打听你周末接私单的事。`,
        quote: qLowNeg1,
        options: [
          {
            id: "st-c1-r",
            swipeDir: "right",
            shortStamp: "铁腕重构 →",
            label: isGo ? "依法发函催款并立下『50% 预付款』铁规，同步开发小额预付产品" : "彻底合规剥离副业边界，把副业做成独立公开产品随时可切全职",
            subtext: "心气与退路强势回血",
            delta: { savings: 10, passion: 14, timeline: 2, fallback: 12 },
            kanshanLine: "吃过一次现金流和规则的亏，你才真正长出了老板的铁脊梁。",
          },
          {
            id: "st-c1-l",
            swipeDir: "left",
            shortStamp: "← 收缩保命",
            label: "立刻砍掉非必要开支，拉高现金储备水位稳住半年口粮",
            subtext: "底气与时序稳健修复",
            delta: { savings: 16, passion: 2, timeline: 8, fallback: 12 },
            kanshanLine: "活着就有下一局，现金流就是创业者的氧气瓶。",
          },
        ],
      },
      {
        id: "st-windfall-1",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 爆款复购",
        tarotNumeral: "X · 睡后收入",
        sceneTag: "morning-window",
        triggeredStamp: lowestStamp,
        stampName,
        title: "你打磨的标准化模板/服务突然迎来自然复购潮",
        description:
          "老客户主动帮你转介绍了五家新公司，而且全部愿意先付全款——你第一次体会到口碑复利的威力。",
        quote: qHighPos1,
        options: [
          {
            id: "st-w1-r",
            swipeDir: "right",
            shortStamp: "趁势提价 →",
            label: "把服务升级为高毛利精品套餐，用更少工时赚更高利润",
            subtext: "底气与心气齐飞",
            delta: { savings: 16, passion: 14, timeline: 6, fallback: 8 },
            kanshanLine: "不靠低价卷死自己，靠口碑拿定价权，这才是高手！",
          },
          {
            id: "st-w1-l",
            swipeDir: "left",
            shortStamp: "← 沉淀自动化",
            label: "把交付流程彻底 SOP 化和工具化，解放双手扩大安全垫",
            subtext: "底气与退路双双大涨",
            delta: { savings: 12, passion: 8, timeline: 10, fallback: 14 },
            kanshanLine: "能离开你双手自己转的业务，才叫真正的资产。",
          },
        ],
      },
      {
        id: "st-echo-1",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 深夜咖啡馆",
        tarotNumeral: "XVII · 自由代价",
        sceneTag: "lab-lamp",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo ? "留在大厂的你发来季度奖金截图" : "裸辞单干的你发来工作日海边照片",
        description: isGo
          ? "对方说：『大厂钱确实稳，但每天开完六场对齐会，真羡慕你能决定自己明天干什么。』"
          : "对方说：『海风很舒服，但每个月自己算现金流的时候，也偶尔怀念不用操心获客的准时发薪日。』",
        quote: qEcho1,
        options: [
          {
            id: "st-e1-r",
            swipeDir: "right",
            shortStamp: "深耕主权 →",
            label: "把时间自由变成极致产出，用作品和利润证明自己的选择",
            subtext: "心气与底气同步增长",
            delta: { savings: 8, passion: 14, timeline: 6, fallback: 8 },
            kanshanLine: "所有自由都有标价，你付得起也享得起。",
          },
          {
            id: "st-e1-l",
            swipeDir: "left",
            shortStamp: "← 双轨兜底",
            label: "建立多元收入池，绝不把身家性命押在单一雇主或单一客户上",
            subtext: "底气与退路固若金汤",
            delta: { savings: 14, passion: 6, timeline: 8, fallback: 14 },
            kanshanLine: "三条小溪汇成江，风浪再大也不怕干涸。",
          },
        ],
      },
      {
        id: "st-windfall-2",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 贵人合流",
        tarotNumeral: "XIX · 小而美联盟",
        sceneTag: "train-sunset",
        triggeredStamp: lowestStamp,
        stampName,
        title: "两位能力互补的独立开发者邀你组建轻量工作室",
        description:
          "不租昂贵写字楼、不养闲人，按项目透明分账，你们正好补齐了彼此在技术、设计与获客上的短板。",
        quote: qMidPos2,
        options: [
          {
            id: "st-w2-r",
            swipeDir: "right",
            shortStamp: "轻资产结盟 →",
            label: "签好权责清晰的合作协议，组队拿下单人接不住的大单",
            subtext: "底气与心气强势提升",
            delta: { savings: 14, passion: 14, timeline: 6, fallback: 10 },
            kanshanLine: "轻资产、强互补、明算账，这才是当代创业的黄金公式！",
          },
          {
            id: "st-w2-l",
            swipeDir: "left",
            shortStamp: "← 保持松散协作",
            label: "按单结算不绑定股权，保留绝对自由的同时共享客源",
            subtext: "退路与底气稳步增加",
            delta: { savings: 12, passion: 8, timeline: 8, fallback: 14 },
            kanshanLine: "先一起赚到钱再谈长期绑定，老江湖的智慧！",
          },
        ],
      },
      {
        id: "st-crisis-2",
        kind: "crisis",
        badgeLabel: "⚡ 命运暗礁 · 孤岛倦怠",
        tarotNumeral: "IX · 深夜独行",
        sceneTag: "rain-convenience",
        triggeredStamp: lowestStamp,
        stampName,
        title: "连续宅家工作一个月，突然陷入极度孤独与效率滑坡",
        description:
          "没有同事聊八卦也没有上下班分界线，白天效率低下、晚上愧疚熬夜，整个人像被困在房间里的永动机。",
        quote: qLowNeg2,
        options: [
          {
            id: "st-c2-r",
            swipeDir: "right",
            shortStamp: "重启节奏 →",
            label: "办一张家附近的共享办公卡与健身卡，强行划清工作与生活边界",
            subtext: "心气与时序迅速满血",
            delta: { savings: -2, passion: 14, timeline: 12, fallback: 10 },
            kanshanLine: "走出房间晒晒太阳，灵感和状态立马回来。",
          },
          {
            id: "st-c2-l",
            swipeDir: "left",
            shortStamp: "← 加入同频社群",
            label: "每周约两位独立创业朋友复盘喝茶，打破信息孤岛",
            subtext: "心气与退路双双回暖",
            delta: { savings: 4, passion: 12, timeline: 8, fallback: 12 },
            kanshanLine: "单干不等于孤军奋战，找群靠谱搭子能多走十年。",
          },
        ],
      },
      {
        id: "st-echo-2",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 终章船票",
        tarotNumeral: "XXI · 世界回响",
        sceneTag: "morning-window",
        triggeredStamp: lowestStamp,
        stampName,
        title: "五年后的你寄回一本写满收支的牛皮纸账本",
        description:
          "扉页写着：『打工还是创业从来不是立场题，能算清现金流、护住热爱的人，走到哪都是自己的老板。』",
        quote: qEcho2,
        options: [
          {
            id: "st-e2-r",
            swipeDir: "right",
            shortStamp: "主权在握 →",
            label: "合上账本，迎着上午十点的阳光推开终章之窗",
            subtext: "全维筹码温润齐升",
            delta: { savings: 10, passion: 14, timeline: 8, fallback: 10 },
            kanshanLine: "船长，恭喜你把自己的小船稳稳开进了丰收港！",
          },
          {
            id: "st-e2-l",
            swipeDir: "left",
            shortStamp: "← 笃定收官",
            label: "清点好满手现金流与作品，从容步入第五年",
            subtext: "底气与退路圆满收官",
            delta: { savings: 14, passion: 8, timeline: 8, fallback: 12 },
            kanshanLine: "账面健康、心里敞亮，满分收官！",
          },
        ],
      },
    ];
  }

  if (topicId === "marriage-vs-single") {
    return [
      {
        id: "ms-crisis-1",
        kind: "crisis",
        badgeLabel: `⚡ 突发黑天鹅 · ${stampName}预警`,
        tarotNumeral: "XVI · 深夜急诊",
        sceneTag: "rain-convenience",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo ? "深夜急性肠胃炎独自去医院挂水" : "婚后第一次因双方父母观念爆发大争吵",
        description: isGo
          ? `你的「${stampName}」亮起红灯：凌晨两点在急诊大厅独自排队缴费，看着旁边互相搀扶的夫妻，心里泛起一阵真实的酸楚。`
          : `你的「${stampName}」亮起红灯：从过年回谁家到育儿观念，两个原生家庭的习惯撞了个满怀，你突然怀念起一个人清净的日子。`,
        quote: qLowNeg1,
        options: [
          {
            id: "ms-c1-r",
            swipeDir: "right",
            shortStamp: "建立系统 →",
            label: isGo ? "病愈后立刻签约专业陪诊服务，并与三位同城挚友互设紧急联系人" : "和伴侣关起门来对齐统一战线：小家边界由两人共同守护",
            subtext: "心气与退路双双大涨",
            delta: { savings: 4, passion: 14, timeline: 6, fallback: 14 },
            kanshanLine: "脆弱并不可怕，把脆弱的地方用制度和信任补上，你就无敌了。",
          },
          {
            id: "ms-c1-l",
            swipeDir: "left",
            shortStamp: "← 升级底牌",
            label: "把医疗险、应急现金池和健康作息全面拉满，把安全感焊在自己身上",
            subtext: "底气与退路稳健回升",
            delta: { savings: 14, passion: 6, timeline: 8, fallback: 14 },
            kanshanLine: "先把自己照料成钢铁堡垒，风吹雨打都不慌。",
          },
        ],
      },
      {
        id: "ms-windfall-1",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 自洽高光",
        tarotNumeral: "X · 黄金三十岁",
        sceneTag: "morning-window",
        triggeredStamp: lowestStamp,
        stampName,
        title: "你的从容状态让曾经最爱催婚的亲戚闭嘴点赞",
        description:
          "家族聚会上，你气色红润、谈吐舒展，随手帮长辈解决了棘手的理财与体检难题——那一刻，所有人都不再拿『结婚没』来定义你。",
        quote: qHighPos1,
        options: [
          {
            id: "ms-w1-r",
            swipeDir: "right",
            shortStamp: "大方做自己 →",
            label: "笑着举杯感谢关心，继续按自己的节奏把生活过成高配版",
            subtext: "心气与时序大幅拉升",
            delta: { savings: 6, passion: 16, timeline: 10, fallback: 10 },
            kanshanLine: "当你过得足够好，全世界的杂音都会自动静音。",
          },
          {
            id: "ms-w1-l",
            swipeDir: "left",
            shortStamp: "← 稳健攒底气",
            label: "趁势把未来五年的置业与养老资产配置落实到位",
            subtext: "底气与退路全面加固",
            delta: { savings: 16, passion: 6, timeline: 8, fallback: 14 },
            kanshanLine: "实力才是成年人最体面的防催婚盾牌。",
          },
        ],
      },
      {
        id: "ms-echo-1",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 三十三岁夜谈",
        tarotNumeral: "XVII · 各自晴朗",
        sceneTag: "train-sunset",
        triggeredStamp: lowestStamp,
        stampName,
        title: isGo ? "已婚的另一个你发来深夜哄睡后的吐槽" : "独身的另一个你发来雪山日出照片",
        description: isGo
          ? "对方笑道：『虽然被娃折腾得没睡过整觉，但小家伙奶声奶气喊我的时候心都化了；也真羡慕你随时能买票去看雪山。』"
          : "对方笑道：『雪山超美、时间全归我，就是跨年夜烟花放完那两分钟，偶尔也想有个人一起分一碗热汤。』",
        quote: qEcho1,
        options: [
          {
            id: "ms-e1-r",
            swipeDir: "right",
            shortStamp: "与遗憾和解 →",
            label: "承认每种生活都有得有失，把眼前的幸福稳稳握在掌心",
            subtext: "心气与时序温柔拉升",
            delta: { savings: 6, passion: 14, timeline: 10, fallback: 8 },
            kanshanLine: "不贪心『既要又要』，反而能把当下活出十倍甜度。",
          },
          {
            id: "ms-e1-l",
            swipeDir: "left",
            shortStamp: "← 保持弹性",
            label: "不给自己贴死标签，三十五岁以后照样保留重新选择的自由",
            subtext: "退路与心气双提升",
            delta: { savings: 8, passion: 10, timeline: 10, fallback: 14 },
            kanshanLine: "人生不是一锤子买卖，松弛的人永远有后手。",
          },
        ],
      },
      {
        id: "ms-windfall-2",
        kind: "windfall",
        badgeLabel: "✨ 命运奇遇 · 心灵同盟",
        tarotNumeral: "XIX · 温暖圈层",
        sceneTag: "morning-window",
        triggeredStamp: lowestStamp,
        stampName,
        title: "你和几位同频好友聊出了一份超酷的『未来十年互助公约』",
        description:
          "无论婚否，大家约定每年一起旅行一次、彼此做紧急联系人，把友情和社区支持经营成了稳固的第二家庭。",
        quote: qMidPos2,
        options: [
          {
            id: "ms-w2-r",
            swipeDir: "right",
            shortStamp: "共建温暖圈 →",
            label: "认真投入时间经营这份高质量友情，让晚年和当下都不孤单",
            subtext: "心气与退路齐飞",
            delta: { savings: 4, passion: 16, timeline: 8, fallback: 14 },
            kanshanLine: "爱从来不止一种形态，有这群挚友在，人生热乎得很！",
          },
          {
            id: "ms-w2-l",
            swipeDir: "left",
            shortStamp: "← 共享理财信息",
            label: "顺便组建稳健理财与健康打卡小组，一起变富变健康",
            subtext: "底气与时序双稳",
            delta: { savings: 14, passion: 8, timeline: 10, fallback: 12 },
            kanshanLine: "一起变富、一起变老、一起看世界，顶配搭子！",
          },
        ],
      },
      {
        id: "ms-crisis-2",
        kind: "crisis",
        badgeLabel: "⚡ 命运暗礁 · 时钟焦虑",
        tarotNumeral: "XV · 社会噪音",
        sceneTag: "night-desk",
        triggeredStamp: lowestStamp,
        stampName,
        title: "深夜刷到几篇贩卖『35 岁不婚/婚姻围城』焦虑的爆文",
        description:
          "评论区吵得不可开交，仿佛无论选哪一边都会被判『迟早后悔』，看得你胸口微微发闷。",
        quote: qLowNeg2,
        options: [
          {
            id: "ms-c2-r",
            swipeDir: "right",
            shortStamp: "关屏睡觉 →",
            label: "直接划走焦虑营销号，早睡早起去跑五公里，把感受还给自己",
            subtext: "心气与时序迅速回满",
            delta: { savings: 4, passion: 14, timeline: 12, fallback: 10 },
            kanshanLine: "互联网吵架的人不会替你过日子，关掉屏幕世界立马清净。",
          },
          {
            id: "ms-c2-l",
            swipeDir: "left",
            shortStamp: "← 用数据祛魅",
            label: "翻翻真实过来人的长文账本，看清极少数极端案例不代表全部",
            subtext: "底气与退路双双回升",
            delta: { savings: 10, passion: 8, timeline: 8, fallback: 14 },
            kanshanLine: "看过两端真实样本，就再也没人能用焦虑拿捏你了。",
          },
        ],
      },
      {
        id: "ms-echo-2",
        kind: "echo_letter",
        badgeLabel: "📮 平行时空来信 · 终章船票",
        tarotNumeral: "XXI · 世界回响",
        sceneTag: "morning-window",
        triggeredStamp: lowestStamp,
        stampName,
        title: "三十五岁的你寄回一张写着『自在』的书签",
        description:
          "背面写着：『恭喜你没被别人的时钟吓住——无论牵手还是独行，忠于自己的日子永远自带光芒。』",
        quote: qEcho2,
        options: [
          {
            id: "ms-e2-r",
            swipeDir: "right",
            shortStamp: "清风自来 →",
            label: "收好书签，微笑推开三十五岁的盛夏之窗",
            subtext: "全维筹码温润齐升",
            delta: { savings: 8, passion: 14, timeline: 10, fallback: 10 },
            kanshanLine: "你把人生最难的一道题，活成了最舒展的样子！",
          },
          {
            id: "ms-e2-l",
            swipeDir: "left",
            shortStamp: "← 笃定收官",
            label: "手握满格健康、底气与好心态，从容步入终章",
            subtext: "底气与退路圆满收官",
            delta: { savings: 12, passion: 10, timeline: 10, fallback: 12 },
            kanshanLine: "自在自洽，万事胜意！",
          },
        ],
      },
    ];
  }

  return null;
}

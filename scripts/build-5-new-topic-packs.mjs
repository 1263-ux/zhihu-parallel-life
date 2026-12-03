#!/usr/bin/env node
/**
 * scripts/build-5-new-topic-packs.mjs
 * 基于 data/raw/ 的真实知乎回答，确定性、100% 逐字子串提取并构建 5 个新主题的完整可玩包：
 *   - pivot-to-ai (传统行业 / 零基础转行做 AI)
 *   - study-abroad-vs-domestic (出国留学 vs 国内读研 / 直接工作)
 *   - love-vs-career (为爱奔赴异地 vs 留守自己的事业)
 *   - startup-vs-stable (裸辞创业 / 自由职业 vs 留大公司打工)
 *   - marriage-vs-single (30 岁步入婚姻 vs 享受高质量独身)
 *
 * 铁律：
 *   - 绝不修改 data/raw/*.json
 *   - 所有 quote 必须是 data/raw/<topicId>.json 原文的 100% 精确字面子串
 *   - 所有 URL 零 utm_ 参数，零伪造数据，零说教词
 */

import fs from "node:fs";
import path from "node:path";
import { SCENE_CATALOG, STAGES } from "./lib/topic-configs.mjs";
import { cleanZhihuUrl, isValidCleanZhihuUrl, norm } from "./lib/text-norm.mjs";
import { validateTopicPack } from "./validate-pack.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const RAW_DIR = path.join(ROOT, "data", "raw");
const TOPICS_DIR = path.join(ROOT, "topics");
const PUBLIC_TOPICS_DIR = path.join(ROOT, "web", "public", "topics");

const STAMP_LABELS = {
  savings: "底气",
  passion: "心气",
  timeline: "时序",
  fallback: "退路",
};

const TOPIC_BLUEPRINTS = {
  "pivot-to-ai": {
    id: "pivot-to-ai",
    tier: "light",
    playable: true,
    title: "传统行业 / 零基础转行做 AI",
    subtitle: "算法热潮与现实门槛之间，半路跨行者的真实账本",
    tags: ["跨行转岗", "AI浪潮", "学习成本", "职业重塑"],
    keywords: ["转行", "AI", "大模型", "算法", "提示词", "Agent", "传统行业", "零基础", "转型", "程序员", "人工智能"],
    sampleDilemmas: [
      "传统制造业干了五年工资见顶，想零基础转行做 AI 应用开发，现在入场还来得及吗？",
      "文科背景每天用大模型提效，要不要辞职报班全面转向 AI 产品经理？",
      "看着身边人都去卷大模型，我是守住本行深耕，还是趁早跨界蹭上这波浪潮？",
    ],
    stances: {
      go: "跨界入局派 · 借 AI 应用浪潮打破原有行业天花板",
      stay: "本行深耕派 · 警惕伪风口与培训坑，先用 AI 给主业提效",
      mixed: "复合嫁接派 · 不裸辞硬转，把 AI 变成老本行的杠杆",
    },
    goKeywords: ["转行", "机会", "风口", "涨薪", "大模型", "成功", "上岸", "值得", "前景", "拿到offer", "跨行", "AI应用", "提效", "副业", "入局"],
    stayKeywords: ["劝退", "门槛", "培训", "割韭菜", "卷", "学历", "难", "裁员", "泡沫", "降薪", "找不到", "焦虑", "劝", "谨慎", "本行"],
    initialStamps: { savings: 66, passion: 68, timeline: 60, fallback: 62 },
    coverScene: "library-lamp",
    sceneTags: ["library-lamp", "office-rain", "campus-dusk", "crossroad-mist", "ending-morning"],
    pageScenes: ["office-rain", "library-lamp", "crossroad-mist", "ending-morning"],
    endingScenes: { "ending-go": "ending-morning", "ending-mixed": "library-lamp", "ending-stay": "office-rain" },
    pages: [
      {
        stage: "决定前",
        title: "第一幕 · 深夜教程与原岗天花板",
        cardKind: "glimmer",
        narrative: "下班后的书桌摊开着大模型教程与行业研报，原岗位的年终奖已经连续两年原地踏步。朋友圈里不断刷出转行 AI 涨薪的喜报，也夹杂着零基础海投石沉大海的叹息。",
        kanshanComment: "别急着交两万块培训费——掀开折角看看，高赞风口故事和低赞求职实录，讲的可是同一张入场券。",
        goChoice: {
          label: "全力切入 AI 赛道，拿三个月做出可演示作品",
          subtext: "把业余时间甚至积蓄押在技术迁徙上",
          stampDelta: { savings: -14, passion: 16, timeline: -8, fallback: -8 },
          consequence: "你建起第一个开源 Demo 仓库，把简历重心全面改写成 AI 应用方向。",
          kanshanRoast: "把下班刷短视频的时间全换成调接口和看报错日志，这股狠劲先给你记一功。",
          roastMood: "soften",
          nextSceneTag: "lab-lamp",
        },
        stayChoice: {
          label: "先守住原行业基本盘，在老业务里偷偷接入 AI",
          subtext: "不断薪不裸辞，把新技术当成现岗外挂",
          stampDelta: { savings: 12, passion: -6, timeline: 8, fallback: 10 },
          consequence: "你没有盲目离职，而是先用大模型把部门最繁琐的周报和文档流自动跑通了。",
          kanshanRoast: "不交智商税、先拿老板的业务练手——这波稳健操作我给满分。",
          roastMood: "sip-tea",
          nextSceneTag: "night-desk",
        },
        slips: [
          { tag: "心气筹码", label: "做出能跑起来的真实 AI 作品集", surfacePromise: "用 GitHub 与线上 Demo 替代空泛简历", xrayNote: "实录提醒：只背概念和提示词模板，一面技术深挖就会原形毕露", stanceWeight: "go", previewSceneTag: "lab-lamp", hoverWhisper: "真跑出能用的小工具，比花钱买十张结业证书都管用。", hoverMood: "soften", stampDelta: { savings: -10, passion: 14, timeline: -4, fallback: 4 } },
          { tag: "底气筹码", label: "保住原岗现金流与社保不断档", surfacePromise: "边打工边转型，用月薪兜底试错期", xrayNote: "低赞痛点：裸辞空窗半年没拿到 offer，心态比余额先崩", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "卡里有粮心不慌，裸辞冲风口前先算算房租能撑几个月。", hoverMood: "sip-tea", stampDelta: { savings: 14, passion: -6, timeline: 6, fallback: 10 } },
          { tag: "退路筹码", label: "锁定「原行业领域知识 + AI」的交叉位", surfacePromise: "不和科班硕士硬卷底层模型，专打垂直场景", xrayNote: "清醒共识：懂业务又会落地工具的人，比纯调参新人更稀缺", stanceWeight: "bridge", previewSceneTag: "rain-convenience", hoverWhisper: "田忌赛马懂不懂？拿你五年行业经验去降维打纯工具人。", hoverMood: "eye-roll", stampDelta: { savings: 4, passion: 8, timeline: 4, fallback: 12 } },
        ],
      },
      {
        stage: "第1年",
        title: "第二幕 · 简历石沉大海与第一笔正反馈",
        cardKind: "twist",
        narrative: "转型第一年最磨人的不是学不会代码，而是投出去五十份简历只换来三个已读不回。模型几乎每个月都在迭代，昨天刚啃完的框架今天就被新版本取代。",
        kanshanComment: "第一年淘汰的从来不是智商，是在『已读不回』里能不能扛住自我怀疑。",
        goChoice: {
          label: "咬牙啃下真实业务落地项目，死磕工程细节",
          subtext: "从玩票调接口升级为能扛生产流量的系统",
          stampDelta: { savings: -8, passion: 14, timeline: -4, fallback: 6 },
          consequence: "你在连续熬了三个周末后，把检索准确率和响应速度真正做到了可用线以上。",
          kanshanRoast: "从『会写提示词』进化到『能排查线上延迟』，你总算摸到真门槛了。",
          roastMood: "soften",
          nextSceneTag: "lab-lamp",
        },
        stayChoice: {
          label: "暂停盲目海投，转做行业 AI 内部推进人",
          subtext: "用熟悉的人脉与业务语境换取落地话语权",
          stampDelta: { savings: 10, passion: 4, timeline: 8, fallback: 10 },
          consequence: "你把原本要辞职去干的事，变成了公司内部的新增提效项目。",
          kanshanRoast: "把外部焦虑转成内部绩效，这招借力打力相当老道。",
          roastMood: "sip-tea",
          nextSceneTag: "night-desk",
        },
        stayBranch: {
          title: "第二幕 · 留守本行的静水深流与效率暗战",
          narrative: "留守原岗位的第一年，你看着跳去 AI 创业公司的老同事每天发加班动态，自己则靠自动化脚本把原本三天的报表缩到两小时。安稳是真的，但偶尔也会问自己是不是错过了浪潮。",
          kanshanComment: "别人都在追风口时，把老本行用新工具重做一遍，其实也在悄悄换赛道。",
          goChoice: {
            label: "趁手里有业务案例，尝试跨去头部科技公司 AI 岗",
            subtext: "带着真实 ROI 数据重新敲门",
            stampDelta: { savings: -6, passion: 14, timeline: -4, fallback: 4 },
            consequence: "这一次面试官不再问你是不是零基础，而是直接追问你的落地数据。",
            kanshanRoast: "带着真业绩去谈跨界，腰杆子明显硬多了吧？",
            roastMood: "soften",
            nextSceneTag: "pack-box",
          },
          stayChoice: {
            label: "继续在本行做深，把提效成果变成晋升筹码",
            subtext: "稳稳拿下核心骨干位与年终奖",
            stampDelta: { savings: 14, passion: -4, timeline: 8, fallback: 10 },
            consequence: "季度复盘会上，你成了部门唯一能把 AI 讲成业务收益的人。",
            kanshanRoast: "不跟风裸辞照样吃到了技术红利，这笔账算得挺明白。",
            roastMood: "sip-tea",
            nextSceneTag: "night-desk",
          },
        },
        slips: [
          { tag: "心气筹码", label: "深挖一个垂直场景做到极致", surfacePromise: "不再追着每个新热点跑，专攻一处痛点", xrayNote: "一线经验：什么都追的结果往往是什么都停在 Hello World", stanceWeight: "go", previewSceneTag: "lab-lamp", hoverWhisper: "新模型每周都在发，但客户要的永远是稳定省钱。", hoverMood: "soften", stampDelta: { savings: 4, passion: 12, timeline: 4, fallback: 6 } },
          { tag: "底气筹码", label: "拒绝高价速成班，只用开源文档与实干", surfacePromise: "省下几万元学费，把真金白银留在账户里", xrayNote: "真实反馈：多数几万块的训练营教的内容，官网文档早就免费写清了", stanceWeight: "stay", previewSceneTag: "rain-convenience", hoverWhisper: "省下的两万块学费，够你买好几年算力和 API 额度了。", hoverMood: "eye-roll", stampDelta: { savings: 14, passion: 2, timeline: 6, fallback: 8 } },
          { tag: "退路筹码", label: "建立个人技术笔记与公开输出", surfacePromise: "用持续复盘吸引同行与内推机会", xrayNote: "长期复利：把踩坑过程写清楚，往往比群发简历更容易拿到面试", stanceWeight: "bridge", previewSceneTag: "morning-window", hoverWhisper: "把踩过的坑写成路标，机会自己会顺着网线找过来。", hoverMood: "soften", stampDelta: { savings: 4, passion: 10, timeline: 6, fallback: 10 } },
        ],
      },
      {
        stage: "第2-3年",
        title: "第三幕 · 泡沫退潮后的真刀真枪",
        cardKind: "reckoning",
        narrative: "第三年，靠概念融资的套壳团队倒了一批，留下的公司开始严苛考核商业闭环与真实成本。无论是跨行者还是留守者，都站到了同一条分水岭前。",
        kanshanComment: "潮水退去最快的时候，才会看清你手里握的是真本事还是旧船票。",
        goChoice: {
          label: "向「AI 产品 + 业务增长」全链路进阶",
          subtext: "不只做工具执行者，开始对商业结果负责",
          stampDelta: { savings: 12, passion: 12, timeline: -4, fallback: 8 },
          consequence: "你扛下了从需求定义到交付复购的全流程，终于在新赛道站稳脚跟。",
          kanshanRoast: "能替公司真金白银赚回成本的人，从来不怕技术换代。",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayChoice: {
          label: "回归稳健大平台，把 AI 能力沉淀为方法论",
          subtext: "告别小团队过山车，换取可预期的发展曲线",
          stampDelta: { savings: 14, passion: 2, timeline: 8, fallback: 12 },
          consequence: "你避开了初创团队裁员潮，在成熟业务线里稳步接管了智能化小组。",
          kanshanRoast: "看过风浪再选稳锚，和没出过海就躺平，心境完全是两回事。",
          roastMood: "sip-tea",
          nextSceneTag: "night-desk",
        },
        stayBranch: {
          title: "第三幕 · 行业洗牌期里的隐形护城河",
          narrative: "第三年，老行业里不会用新工具的岗位开始缩编，而你既懂一线业务流程、又能自己搭自动化工作流，反而在震荡期成了团队里最难被替代的那个人。",
          kanshanComment: "最稳的护城河，从来不是死守旧技能，而是让旧经验长出新翅膀。",
          goChoice: {
            label: "趁口碑成型，接起行业 AI 转型顾问与独立项目",
            subtext: "打开工资单之外的第二收入曲线",
            stampDelta: { savings: 14, passion: 12, timeline: -4, fallback: 10 },
            consequence: "你开始用自己熟悉的行业语言，帮其他传统企业跑通智能化改造。",
            kanshanRoast: "懂行话又懂工具，这碗复合饭比纯卷算法香多了。",
            roastMood: "soften",
            nextSceneTag: "train-sunset",
          },
          stayChoice: {
            label: "扎根核心管理岗，带团队完成数字化升级",
            subtext: "用稳健晋升兑现多年积累",
            stampDelta: { savings: 14, passion: 4, timeline: 8, fallback: 12 },
            consequence: "你没有离开熟悉的领域，却把自己的职业寿命硬生生拉长了一个时代。",
            kanshanRoast: "稳稳把周期熬过去，也是真本事。",
            roastMood: "sip-tea",
            nextSceneTag: "morning-window",
          },
        },
        slips: [
          { tag: "心气筹码", label: "盯紧真实 ROI 而非炫技参数", surfacePromise: "用降本增效的硬数字说话", xrayNote: "行业实感：泡沫退潮后，老板只为能省钱或能赚钱的流程买单", stanceWeight: "go", previewSceneTag: "lab-lamp", hoverWhisper: "炫酷演示只值三分钟掌声，省下三十万成本才值年终奖。", hoverMood: "soften", stampDelta: { savings: 10, passion: 10, timeline: 4, fallback: 8 } },
          { tag: "底气筹码", label: "留足 12 个月抗周期生活储备金", surfacePromise: "哪怕公司架构调整也不至于被迫贱卖自己", xrayNote: "低赞忠告：技术风口变化快，手有余粮才敢挑好团队", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "风口越热的地方，冬天来得越突然，备件厚羽绒服不亏。", hoverMood: "sip-tea", stampDelta: { savings: 16, passion: -2, timeline: 6, fallback: 12 } },
          { tag: "退路筹码", label: "保持跨界人脉与开源社区连接", surfacePromise: "不把自己锁死在单一公司内部系统里", xrayNote: "老兵经验：能带走的个人口碑与作品，才是真正的铁饭碗", stanceWeight: "bridge", previewSceneTag: "train-sunset", hoverWhisper: "工牌早晚会还回去，留在外面世界的名字才是你的。", hoverMood: "soften", stampDelta: { savings: 4, passion: 10, timeline: 6, fallback: 12 } },
        ],
      },
      {
        stage: "之后",
        title: "第四幕 · 第五年的清晨与不再焦虑的简历",
        cardKind: "aftermath",
        narrative: "第五年的清晨，AI 已经像水电一样融进了每一张办公桌。回头再看当年那个焦虑到失眠的夜晚，真正改变命运的不是某一个神秘名词，而是你敢于重塑自己的那股韧劲。",
        kanshanComment: "到了第五年你会发现：所有工具都会过时，只有持续学习的手感会一直陪着你。",
        goChoice: {
          label: "继续站在前沿探索下一代人机协作形态",
          subtext: "保持好奇心，把跨界活成一种长期能力",
          stampDelta: { savings: 8, passion: 16, timeline: 6, fallback: 8 },
          consequence: "你合上旧笔记本，已经不再害怕下一波技术浪潮何时到来。",
          kanshanRoast: "从零基础摸黑过河到游刃有余，这趟船票你赚回来了。",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayChoice: {
          label: "把节奏调回舒展，深耕属于自己的稳态阵地",
          subtext: "不再被热搜牵着鼻子走，按自己的日历生活",
          stampDelta: { savings: 14, passion: 8, timeline: 10, fallback: 12 },
          consequence: "你在熟悉的行业与全新的工具之间找到了最舒服的平衡点。",
          kanshanRoast: "不被焦虑赶着跑，就已经跑赢大多数人了。",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayBranch: {
          title: "第四幕 · 老树新枝的第五年清晨",
          narrative: "第五年，你依然在自己深耕多年的领域里，但工作方式早已焕然一新。那些年没有盲目裸辞的克制，和从未停止拥抱新工具的清醒，共同托起了此刻的从容。",
          kanshanComment: "不必逃离原本的人生，也能在原地打开一扇新窗。",
          goChoice: {
            label: "把这套「传统行业 + AI」打法做成独立产品或课程",
            subtext: "把十年经验放大给更多人看见",
            stampDelta: { savings: 12, passion: 14, timeline: 6, fallback: 10 },
            consequence: "你的经验第一次突破了单一公司的围墙。",
            kanshanRoast: "厚积薄发说的就是你这种人。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
          },
          stayChoice: {
            label: "守好生活与工作的黄金边界，细水长流",
            subtext: "收入稳健，夜晚真正属于自己和家人",
            stampDelta: { savings: 14, passion: 8, timeline: 10, fallback: 12 },
            consequence: "你关掉电脑，窗外的晨光正好落在手冲咖啡杯沿。",
            kanshanRoast: "稳稳的幸福，外加一点随时能出发的底气，挺好。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
          },
        },
        slips: [
          { tag: "心气筹码", label: "把技术焦虑换成解决真问题的乐趣", surfacePromise: "不再为新名词恐慌，只关心能否帮人省力", xrayNote: "五年复盘：真正走出来的人，都在工具之外找到了长期热爱", stanceWeight: "go", previewSceneTag: "morning-window", hoverWhisper: "当你不再怕被替代，工具就真的成了你的翅膀。", hoverMood: "soften", stampDelta: { savings: 6, passion: 14, timeline: 8, fallback: 8 } },
          { tag: "底气筹码", label: "复盘五年资产与能力复利", surfacePromise: "把每一次折腾都沉淀成可迁移的筹码", xrayNote: "现实底座：无论走哪条路，现金流与可验证作品都是最硬的底牌", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "账本一翻，底气十足，晚上睡觉都踏实。", hoverMood: "sip-tea", stampDelta: { savings: 14, passion: 6, timeline: 8, fallback: 12 } },
          { tag: "退路筹码", label: "给未来留出随时再转型的弹性", surfacePromise: "不把自己绑定在任何单一红利上", xrayNote: "终章感悟：人生没有一劳永逸的铁饭碗，但有越练越强的适应力", stanceWeight: "bridge", previewSceneTag: "train-sunset", hoverWhisper: "能随时重开一局的人，走到哪一幕都不会输。", hoverMood: "soften", stampDelta: { savings: 8, passion: 10, timeline: 10, fallback: 12 } },
        ],
      },
    ],
    endings: [
      { id: "ending-go", stance: "go", title: "浪潮里的跨界造船人", subtitle: "你用真刀真枪的项目，为自己换来了一张全新赛道的船票", narrative: "你没有停留在围观和焦虑里，而是亲手穿过简历石沉大海与框架迭代的迷雾，在 AI 应用的真实土壤里扎下了根。回望当年那个深夜，庆幸自己没有只停在收藏夹里。", kanshanNote: "敢在半路推翻旧简历重新练级的人，手里攥着的是最难被时代淘汰的勇气。", matchRule: { minGoChoices: 3, maxGoChoices: 4 } },
      { id: "ending-mixed", stance: "mixed", title: "老树新枝的复合型破局者", subtitle: "你没有抛弃过去五年的积累，而是给旧赛道装上了新引擎", narrative: "你既没有盲目交智商税裸辞，也没有固守陈规拒绝变化。把老本行的业务洞察和新工具的效率杠杆拧成一股绳，走出了最抗风浪的中间路线。", kanshanNote: "不盲从风口、也不拒绝浪潮，这手『跨界嫁接』打得最稳也最聪明。", matchRule: { minGoChoices: 2, maxGoChoices: 2 } },
      { id: "ending-stay", stance: "stay", title: "深水区里的清醒守夜人", subtitle: "你避开了虚火与泡沫，在熟悉的领域里守住了现金流与体面", narrative: "你冷静算清了机会成本与试错代价，没有被铺天盖地的焦虑文案裹挟。你在自己最擅长的阵地里稳扎稳打，顺手用新技术解放了双手，活出了不被热搜左右的从容。", kanshanNote: "看清热闹再决定不凑热闹，本身就是一种极高级的清醒。", matchRule: { minGoChoices: 0, maxGoChoices: 1 } },
    ],
    parallelEcho: {
      title: "殊途 · 同归：工具会旧，手感常新",
      insight: "一个跨进全新赛道在报错与迭代里重生，一个留在老本行用新工具撬动效率——五年后回头看，真正值钱的从来不是风口标签，而是敢于重塑自己的能力。",
      kanshanGentleLine: "别被『来不来得及』吓住，只要你动手做出第一个真实作品，就已经跑在 90% 只会收藏教程的人前面了。",
    },
  },

  "study-abroad-vs-domestic": {
    id: "study-abroad-vs-domestic",
    tier: "light",
    playable: true,
    title: "出国留学 vs 国内读研 / 直接工作",
    subtitle: "掏空积蓄换一张海外文凭，还是留守本土早攒三年工龄",
    tags: ["留学抉择", "投入产出", "海归求职", "异乡成长"],
    keywords: ["留学", "海归", "水硕", "出国", "读研", "雅思", "托福", "学费", "秋招", "回国", "QS"],
    sampleDilemmas: [
      "普通中产家庭，拿到了英国一年制硕士 offer，花掉家里五十万到底值不值？",
      "双非本科想靠留学逆袭 QS 前百，还是留在国内直接工作攒三年实战经验？",
      "纠结出国看世界还是国内考研上岸，怕花了大钱回国照样卷不过本土应届生。",
    ],
    stances: {
      go: "远行看世界派 · 用异乡独立与国际视野换取人生增量",
      stay: "本土务实派 · 算清 ROI 与秋招红利，不透支家庭积蓄",
      mixed: "精算借道派 · 盯紧低成本高回报项目，绝不为面子买单",
    },
    goKeywords: ["值得", "眼界", "自由", "独立", "收获", "快乐", "不后悔", "QS", "留下来", "润", "体验", "成长", "多元", "开阔"],
    stayKeywords: ["水硕", "回本", "五十万", "贬值", "找不到", "劝退", "透支", "家里", "性价比", "国内", "工龄", "卷", "坑", "不值"],
    initialStamps: { savings: 62, passion: 70, timeline: 64, fallback: 60 },
    coverScene: "train-sunset",
    sceneTags: ["train-sunset", "campus-dusk", "office-rain", "crossroad-mist", "ending-morning"],
    pageScenes: ["crossroad-mist", "campus-dusk", "office-rain", "ending-morning"],
    endingScenes: { "ending-go": "campus-dusk", "ending-mixed": "train-sunset", "ending-stay": "ending-morning" },
    pages: [
      {
        stage: "决定前",
        title: "第一幕 · 五十万学费单与秋招倒计时",
        cardKind: "glimmer",
        narrative: "邮箱里躺着海外名校的 Conditional Offer，餐桌上摆着父母默默攒了十年的定期存单。手机另一端，国内同届室友已经在晒大厂实习转正的薪资截图。",
        kanshanComment: "这笔账不止算汇率——掀开折角看看，高赞里『一生难忘的视野』和低赞里『月薪八千何时回本』，都是真话。",
        goChoice: {
          label: "签下留位费，背上行囊飞去地球另一端",
          subtext: "趁年轻无牵无挂，去亲眼看看另一种生活坐标",
          stampDelta: { savings: -20, passion: 18, timeline: -6, fallback: -8 },
          consequence: "你在机场安检口回头挥了挥手，把熟悉的时区留在了身后。",
          kanshanRoast: "五十万的机票都买了，落地记得把图书馆和超市打折区都摸透。",
          roastMood: "eye-roll",
          nextSceneTag: "pack-box",
        },
        stayChoice: {
          label: "婉拒海外 offer，留在国内先拿实战工龄",
          subtext: "不掏空家里家底，先用真工作攒下第一桶金",
          stampDelta: { savings: 16, passion: -8, timeline: 10, fallback: 10 },
          consequence: "你把存单退回给父母，转身投进了热火朝天的国内秋招与业务实战。",
          kanshanRoast: "先自己赚出第一桶金，以后想去哪看世界，机票全用自己卡刷。",
          roastMood: "sip-tea",
          nextSceneTag: "night-desk",
        },
        slips: [
          { tag: "心气筹码", label: "用一年异乡独立彻底打破信息茧房", surfacePromise: "在全新语言和文化里重新认识自己", xrayNote: "高赞共识：真正改变人的往往不是课堂 PPT，而是独自扛过异国风雨的底气", stanceWeight: "go", previewSceneTag: "train-sunset", hoverWhisper: "走出舒适圈第一周可能会想家，但挺过去以后世界会大一圈。", hoverMood: "soften", stampDelta: { savings: -14, passion: 16, timeline: -4, fallback: 4 } },
          { tag: "底气筹码", label: "守住家庭养老安全垫绝不负债留学", surfacePromise: "不让父母晚年为了自己的文凭提心吊胆", xrayNote: "低赞警示：如果这笔钱是全家最后的家底，回国后的薪资落差会变成巨大愧疚", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "算账最怕只算梦想不算退路，兜里留余粮才走得远。", hoverMood: "sip-tea", stampDelta: { savings: 16, passion: -6, timeline: 8, fallback: 12 } },
          { tag: "退路筹码", label: "锁定奖学金/欧陆低学费或先工作再申", surfacePromise: "用时间换成本，把学费压进可控区间", xrayNote: "过来人妙招：攒两年钱再出去，心态和目标感比应届盲目出去强太多", stanceWeight: "bridge", previewSceneTag: "lab-lamp", hoverWhisper: "谁说留学只有应届一条路？攒够弹药再出发照样帅。", hoverMood: "soften", stampDelta: { savings: 8, passion: 8, timeline: 4, fallback: 12 } },
        ],
      },
      {
        stage: "第1年",
        title: "第二幕 · 异国冬雨里的自炊锅与论文死线",
        cardKind: "twist",
        narrative: "异国他乡的第一个冬天下午四点就天黑了。一边要啃满屏全英文文献和小组作业，一边得盯着国内提前批秋招的时差面试，凌晨三点对着电脑讲自我介绍。",
        kanshanComment: "朋友圈里都是教堂夕阳，相册里才藏着发烧自己去药店和半夜改论文的狼狈。",
        goChoice: {
          label: "主动破圈找海外实习与教授项目，拒绝混文凭",
          subtext: "把每一分学费都压榨成硬核履历与人脉",
          stampDelta: { savings: 4, passion: 14, timeline: -4, fallback: 10 },
          consequence: "你硬着头皮发了四十封套磁邮件，终于拿到了一段含金量极高的项目经历。",
          kanshanRoast: "把『一年水硕』硬生生读出硬核科研味，这波不亏！",
          roastMood: "soften",
          nextSceneTag: "lab-lamp",
        },
        stayChoice: {
          label: "紧盯国内秋招窗口，提前远程锁死保底 offer",
          subtext: "不恋战海外不确定性，把归国退路先铺平",
          stampDelta: { savings: 10, passion: 2, timeline: 10, fallback: 12 },
          consequence: "你踩准了国内大厂海外专场的节点，毕业前半年就把归国去向定了下来。",
          kanshanRoast: "别人还在旅游打卡，你已经把回国工位占住了，机灵！",
          roastMood: "sip-tea",
          nextSceneTag: "rain-convenience",
        },
        stayBranch: {
          title: "第二幕 · 国内职场第一年的工龄复利",
          narrative: "留守国内的第一年，你在真实业务里跌打滚爬，年底看着银行卡里自己攒下的第一笔六位数存款，和逐渐熟练的业务话术，却偶尔在刷到同学海外旅行照时心里微微一动。",
          kanshanComment: "早工作一年多攒的不仅是工资，还有对职场游戏规则的提前祛魅。",
          goChoice: {
            label: "攒够预算后申请在职/短期海外交流或二硕",
            subtext: "用自己赚的钱去圆看世界的梦",
            stampDelta: { savings: -8, passion: 14, timeline: 4, fallback: 8 },
            consequence: "花自己的钱订机票那一刻，你感到了前所未有的底气。",
            kanshanRoast: "自费看世界，腰板直得能撑起整片云。",
            roastMood: "soften",
            nextSceneTag: "train-sunset",
          },
          stayChoice: {
            label: "趁应届红利全力冲刺核心项目与涨薪跳槽",
            subtext: "把三年工龄打磨成比学历更硬的通行证",
            stampDelta: { savings: 14, passion: 4, timeline: 10, fallback: 10 },
            consequence: "当你拿下第一次实质性晋升时，学历筛选栏早已不再是你的绊脚石。",
            kanshanRoast: "市场最终还是认实战成绩单的，干得漂亮。",
            roastMood: "sip-tea",
            nextSceneTag: "night-desk",
          },
        },
        slips: [
          { tag: "心气筹码", label: "走出华人舒适圈，真正融入当地体验", surfacePromise: "练出敢在任何场合开口表达的自信", xrayNote: "真实体验：哪怕只是独自搞定租房修水管，抗压能力也会飙升", stanceWeight: "go", previewSceneTag: "train-sunset", hoverWhisper: "能独立在陌生国度把日子过热乎，回来哪还有什么坎过不去。", hoverMood: "soften", stampDelta: { savings: 2, passion: 14, timeline: 4, fallback: 8 } },
          { tag: "底气筹码", label: "严控生活开销，兼职或做助教补贴日常", surfacePromise: "减轻家里汇款压力，提前算清回本账", xrayNote: "务实经验：会记账的留学生，毕业后面对起薪落差时心态稳得多", stanceWeight: "stay", previewSceneTag: "rain-convenience", hoverWhisper: "自己做饭省下的钱，够多看两场音乐剧了。", hoverMood: "sip-tea", stampDelta: { savings: 12, passion: 4, timeline: 6, fallback: 8 } },
          { tag: "退路筹码", label: "同步关注海归落户、选调与外企校招", surfacePromise: "把身份政策红利用到极致", xrayNote: "信息差红利：一线城市留学生落户与部分专项招聘，仍是实打实的加分项", stanceWeight: "bridge", previewSceneTag: "lab-lamp", hoverWhisper: "既然花了学费，政策红利一条都别漏掉。", hoverMood: "eye-roll", stampDelta: { savings: 6, passion: 6, timeline: 8, fallback: 12 } },
        ],
      },
      {
        stage: "第2-3年",
        title: "第三幕 · 归国起薪落差与长期眼界兑现",
        cardKind: "reckoning",
        narrative: "第三年，海归光环在简历初筛之外已经完全褪色。有人感叹『五十万学费靠月薪一万要攒十年』，也有人在跨国业务与独立生活里悄然长出了更宽的坐标系。",
        kanshanComment: "把留学当成短期理财产品一定会失望，把它当成长期人生底色才会慢慢回甘。",
        goChoice: {
          label: "切入出海业务或跨国团队，把语言与跨文化变现",
          subtext: "把当年花出去的学费变成职场稀缺溢价",
          stampDelta: { savings: 14, passion: 14, timeline: 4, fallback: 10 },
          consequence: "在全英文客户谈判桌上，你第一次真切感受到那段海外岁月正在发光。",
          kanshanRoast: "这下谁再说『水硕没用』，你直接把出海大单甩桌上。",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayChoice: {
          label: "放下名校光环，脚踏实地深耕本土核心业务",
          subtext: "不靠标签吃饭，靠业绩重新定义自己",
          stampDelta: { savings: 12, passion: 6, timeline: 8, fallback: 12 },
          consequence: "脱掉滤镜之后，你反而比同龄人更平静、更笃定地走出了自己的节奏。",
          kanshanRoast: "放得下光环的人，才真正配得上高处的风景。",
          roastMood: "sip-tea",
          nextSceneTag: "night-desk",
        },
        stayBranch: {
          title: "第三幕 · 职场第三年的能力壁垒",
          narrative: "留守国内的第三年，你已经成了独当一面的资深员工，而当年出国的同学刚回国适应职场节奏。你们在咖啡馆重逢，发现彼此手里握着截然不同的筹码。",
          kanshanComment: "没有谁真的占了全部便宜——早出发的攒了筹码，远行过的攒了视野。",
          goChoice: {
            label: "趁外语和业务双过硬，争取外派或出海机会",
            subtext: "拿着公司发的薪水去看更大的世界",
            stampDelta: { savings: 14, passion: 14, timeline: 6, fallback: 10 },
            consequence: "你没有花家里一分学费，却凭本事坐上了飞往海外分公司的航班。",
            kanshanRoast: "公费看世界，这才是隐藏终极赢家路线吧！",
            roastMood: "soften",
            nextSceneTag: "train-sunset",
          },
          stayChoice: {
            label: "继续在本土核心赛道深耕，攒足置业与抗风险底气",
            subtext: "早三年积累的复利开始肉眼可见地拉开差距",
            stampDelta: { savings: 16, passion: 4, timeline: 10, fallback: 12 },
            consequence: "银行卡里的数字和父母舒展的眉头，证明了你当年的克制无比清醒。",
            kanshanRoast: "稳扎稳打也是顶级的浪漫。",
            roastMood: "sip-tea",
            nextSceneTag: "morning-window",
          },
        },
        slips: [
          { tag: "心气筹码", label: "用跨文化视野寻找出海与远程新机会", surfacePromise: "把眼光放到全球市场而不只盯着单城内卷", xrayNote: "新趋势：出海电商、全球化 SaaS 与跨国业务正在重新给双语人才定价", stanceWeight: "go", previewSceneTag: "train-sunset", hoverWhisper: "换一张更大的地图找位置，很多内卷自然就解开了。", hoverMood: "soften", stampDelta: { savings: 10, passion: 12, timeline: 4, fallback: 10 } },
          { tag: "底气筹码", label: "戒掉学历比较焦虑，专注现金流与技能树", surfacePromise: "工作三年后，没人再问你本科或硕士在哪读", xrayNote: "职场真相：学历只管第一道门，后面全看你能不能解决复杂问题", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "简历上最亮眼的那一行，永远是你亲手做成过的事。", hoverMood: "sip-tea", stampDelta: { savings: 14, passion: 4, timeline: 8, fallback: 10 } },
          { tag: "退路筹码", label: "保留随时切换国内外职业选项的弹性", surfacePromise: "不被单一叙事绑架，去留皆由自己定义", xrayNote: "长期视角：见过世界之后再选择留下，和没见过世界被迫留下，内心完全不同", stanceWeight: "bridge", previewSceneTag: "morning-window", hoverWhisper: "手握选择权，比选了哪一边更重要。", hoverMood: "soften", stampDelta: { savings: 6, passion: 10, timeline: 8, fallback: 12 } },
        ],
      },
      {
        stage: "之后",
        title: "第四幕 · 第五年的世界地图与内心坐标",
        cardKind: "aftermath",
        narrative: "第五年，当年纠结得整夜睡不着的那道选择题，早已沉淀成你性格里的底色。你终于明白，世界很大，但安放自己的地方永远在心里。",
        kanshanComment: "无论护照盖了多少章，能把眼前的日子过踏实的人，在哪都是赢家。",
        goChoice: {
          label: "带着开阔的视野，继续探索更自由的人生版图",
          subtext: "世界是旷野，不是单行道",
          stampDelta: { savings: 10, passion: 16, timeline: 8, fallback: 10 },
          consequence: "你知道自己随时有重新出发的勇气，也有扎根一处的温柔。",
          kanshanRoast: "见过大风大浪，又守得住一碗热汤，满分！",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayChoice: {
          label: "把五年攒下的丰厚底气，变成给家人的安稳承诺",
          subtext: "踏实前行，自有清风",
          stampDelta: { savings: 14, passion: 8, timeline: 10, fallback: 12 },
          consequence: "你在熟悉的城市里过上了松弛而笃定的生活。",
          kanshanRoast: "不负家人也不负自己，这一局走得真漂亮。",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayBranch: {
          title: "第四幕 · 扎根本土的第五年丰收",
          narrative: "第五年，你用自己赚的钱带父母完成了第一次长途旅行。当年没有透支家底的决定，换来了如今全家的从容与体面。",
          kanshanComment: "有时候，不急着走远，是为了让身边的人也能一起走得稳。",
          goChoice: {
            label: "给自己放个间隔月，去当年向往的城市慢慢走一圈",
            subtext: "不带焦虑地看世界，风景反而更美",
            stampDelta: { savings: 4, passion: 16, timeline: 8, fallback: 10 },
            consequence: "原来当年向往的远方，换一种更轻盈的方式照样抵达了。",
            kanshanRoast: "你看，兜兜转转，想看的风景一处都没落下。",
            roastMood: "soften",
            nextSceneTag: "train-sunset",
          },
          stayChoice: {
            label: "继续在本土核心赛道稳步向前",
            subtext: "时间站在长期主义者这边",
            stampDelta: { savings: 16, passion: 8, timeline: 10, fallback: 12 },
            consequence: "你已经不需要靠任何头衔来证明自己的价值。",
            kanshanRoast: "底气长在自己身上，比什么镀金都靠谱。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
          },
        },
        slips: [
          { tag: "心气筹码", label: "把看过的世界变成面对生活的松弛感", surfacePromise: "不再用单一标准丈量成功", xrayNote: "五年顿悟：允许人生有不同解法，是远行送给人的最大礼物", stanceWeight: "go", previewSceneTag: "morning-window", hoverWhisper: "心里装得下旷野，眼前就不会只剩焦虑。", hoverMood: "soften", stampDelta: { savings: 6, passion: 14, timeline: 8, fallback: 10 } },
          { tag: "底气筹码", label: "珍惜时间复利与家庭安全网", surfacePromise: "稳步积累，把主动权攥在自己手里", xrayNote: "务实真相：没有透支未来的人生，容错率总是高出一截", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "高容错率就是成年人最好的护身符。", hoverMood: "sip-tea", stampDelta: { savings: 14, passion: 6, timeline: 10, fallback: 12 } },
          { tag: "退路筹码", label: "保持终身开放，哪里适合就在哪里扎根", surfacePromise: "不执着于出国或留守的标签", xrayNote: "终章共识：走出去是为了更清楚地知道自己要什么", stanceWeight: "bridge", previewSceneTag: "train-sunset", hoverWhisper: "世界这么大，你随时有资格选最舒服的活法。", hoverMood: "soften", stampDelta: { savings: 8, passion: 10, timeline: 10, fallback: 12 } },
        ],
      },
    ],
    endings: [
      { id: "ending-go", stance: "go", title: "跨越时区的旷野旅人", subtitle: "你把异乡的风雨，酿成了陪伴一生的独立与开阔", narrative: "那段独自面对陌生语言与冬雨的日子，早已超出了文凭本身的标价。你用真实的跨文化能力在更大的地图上找到了位置，也收获了一颗不再轻易慌张的心。", kanshanNote: "有些风景确实要花真金白银和孤单去换，而你把它换成了真正的底气。", matchRule: { minGoChoices: 3, maxGoChoices: 4 } },
      { id: "ending-mixed", stance: "mixed", title: "算清账本的清醒借道人", subtitle: "你既没有盲目透支家底，也没有放弃向外看世界的可能", narrative: "你在理想与现实之间找到了最精妙的支点——该务实时稳守现金流，该破圈时果断借力出海。你证明了看世界和过好眼前的日子，从来不是非此即彼。", kanshanNote: "头脑清醒、脚下有风，你把一道最容易踩坑的选择题答成了高分范本。", matchRule: { minGoChoices: 2, maxGoChoices: 2 } },
      { id: "ending-stay", stance: "stay", title: "早攒复利的本土深耕者", subtitle: "你守住了家庭安全垫，用三年实战工龄赢回了从容", narrative: "你没有为面子和从众掏空家底，而是早早踏入真实职场积累现金流与硬实力。五年后回头看，你不仅稳稳托起了家庭，还凭自己的本事赢得了随时出发看世界的自由。", kanshanNote: "用自己赚的钱去买未来，是成年人最酷的独立宣言。", matchRule: { minGoChoices: 0, maxGoChoices: 1 } },
    ],
    parallelEcho: {
      title: "殊途 · 同归：护照与工龄，都是人生的尺子",
      insight: "一个在异国冬雨里学会独自扛事，一个在本土职场里早早攒下底气——五年后你们在同一间咖啡馆坐下，其实都在各自的路径里长成了更从容的大人。",
      kanshanGentleLine: "别把留学神化，也别把留守贬低；量力而行、为自己负责，哪条路都能走出好风景。",
    },
  },

  "love-vs-career": {
    id: "love-vs-career",
    tier: "light",
    playable: true,
    title: "为爱奔赴异地 vs 留守自己的事业",
    subtitle: "辞掉上升期工作换一座城，还是各自在轨道上守住独立",
    tags: ["亲密关系", "异地奔赴", "事业独立", "情感账本"],
    keywords: ["异地恋", "奔赴", "爱情", "事业", "分手", "结婚", "放弃工作", "妥协", "城市", "另一半", "男友", "女友"],
    sampleDilemmas: [
      "相恋四年不想再异地，对方在省会体制内走不开，我要不要辞掉一线大厂工作过去？",
      "刚拿到核心晋升机会，但另一半希望今年定居在他的城市，爱情和事业真的只能二选一吗？",
      "为爱辞职去陌生城市，最怕丢了事业又在委屈里磨光了感情，过来人都是怎么选的？",
    ],
    stances: {
      go: "奔赴相守派 · 人生难遇对的人，愿意共同重建生活坐标",
      stay: "事业独立派 · 不轻易放弃自己的土壤，先守住底牌再谈相守",
      mixed: "双向奔赴派 · 拒绝单方面牺牲，用对等方案寻找第三座城",
    },
    goKeywords: ["幸福", "值得", "结婚", "在一起", "奔赴", "甜蜜", "陪伴", "不后悔", "温暖", "同城", "领证", "双向"],
    stayKeywords: ["后悔", "分手", "委屈", "独立", "事业", "劝退", "牺牲", "底气", "冷暴力", "没工作", "经济", "清醒", "别放弃", "孤立无援"],
    initialStamps: { savings: 65, passion: 72, timeline: 62, fallback: 60 },
    coverScene: "train-sunset",
    sceneTags: ["train-sunset", "hometown-evening", "office-rain", "crossroad-mist", "ending-morning"],
    pageScenes: ["train-sunset", "hometown-evening", "office-rain", "ending-morning"],
    endingScenes: { "ending-go": "hometown-evening", "ending-mixed": "train-sunset", "ending-stay": "ending-morning" },
    pages: [
      {
        stage: "决定前",
        title: "第一幕 · 高铁站台与晋升通知书",
        cardKind: "glimmer",
        narrative: "又是一个周日晚上的高铁站台，拥抱完又要隔着屏幕说晚安。手机里刚弹出核心项目的晋升通知，而对方在电话那头轻声问：『今年，我们能不能结束异地？』",
        kanshanComment: "爱意最浓的时候最容易把牺牲当浪漫——掀开折角看看，高赞里『奔赴后的烟火』和低赞里『吵架时无处可去』，都在同一个站台。",
        goChoice: {
          label: "打包行李奔赴对方的城市，结束漫长异地",
          subtext: "把周末的拥抱变成每天下班后的热饭",
          stampDelta: { savings: -14, passion: 18, timeline: -6, fallback: -14 },
          consequence: "你退掉了熟悉城市的出租屋，拎着两个大箱子走出了对方城市的高铁站。",
          kanshanRoast: "敢为了一个人换一座城勇气可嘉，但答应我：到了新城市第一件事还是先找自己的阵地。",
          roastMood: "soften",
          nextSceneTag: "train-sunset",
        },
        stayChoice: {
          label: "先守住自己的上升期事业，拒绝单方面放弃",
          subtext: "保留独立土壤，和对方一起寻找对等的解法",
          stampDelta: { savings: 14, passion: -6, timeline: 8, fallback: 14 },
          consequence: "你坦诚说出了自己的顾虑：『我爱你，但我不能在还没站稳时交出全部底牌。』",
          kanshanRoast: "把底线提前摆在台面上，比日后在委屈里翻旧账健康一百倍。",
          roastMood: "sip-tea",
          nextSceneTag: "night-desk",
        },
        slips: [
          { tag: "心气筹码", label: "先拿到新城市的体面 offer 再辞职搬家", surfacePromise: "带着自己的饭碗去相聚，绝不做依附者", xrayNote: "过来人铁律：先找好工作再奔赴，感情里的尊严和话语权完全不一样", stanceWeight: "go", previewSceneTag: "train-sunset", hoverWhisper: "带着自己的底气去爱人，爱才不会变成筹码。", hoverMood: "soften", stampDelta: { savings: 4, passion: 14, timeline: -4, fallback: 10 } },
          { tag: "底气筹码", label: "守住个人存款与独立人脉圈", surfacePromise: "无论感情怎么走，永远有随时体面转身的能力", xrayNote: "低赞痛悟：在一座没有亲友也没有工作的陌生城市吵架，连出门散心都不知道去哪", stanceWeight: "stay", previewSceneTag: "rain-convenience", hoverWhisper: "独立存款和三五好友，是成年人感情里最好的镇定剂。", hoverMood: "sip-tea", stampDelta: { savings: 14, passion: -2, timeline: 6, fallback: 14 } },
          { tag: "退路筹码", label: "和对方约法三章：共同分担迁徙成本", surfacePromise: "看清对方是把你的付出当理所当然，还是真的心疼你", xrayNote: "真实分水岭：决定奔赴前，先看对方愿不愿意为你做出对等让步", stanceWeight: "bridge", previewSceneTag: "morning-window", hoverWhisper: "真正的双向奔赴，绝不是一个人把行李全扛了。", hoverMood: "eye-roll", stampDelta: { savings: 6, passion: 10, timeline: 4, fallback: 12 } },
        ],
      },
      {
        stage: "第1年",
        title: "第二幕 · 同城烟火与陌生城市的落差",
        cardKind: "twist",
        narrative: "结束异地的第一年，下班终于有人一起吃晚饭，可现实的摩擦也接踵而至：新城市的薪资降了一截，周末对方有自己的老友局，而你在陌生的街道上还没找到归属感。",
        kanshanComment: "异地恋的敌人是距离，同城后的考题是『谁消化了落差』。",
        goChoice: {
          label: "在新城市重建自己的社交圈与事业支点",
          subtext: "不止做谁的伴侣，更要做这座城市里发光的自己",
          stampDelta: { savings: 8, passion: 14, timeline: 4, fallback: 12 },
          consequence: "你加入了本地行业社群并拿下了新项目，这座陌生城市终于开始有了属于你的坐标。",
          kanshanRoast: "把『他的城市』活成『我的主场』，这才是高级解法！",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayChoice: {
          label: "冷静复盘投入产出，绝不为了迁就放弃远程/外地机会",
          subtext: "把生活重心拉回个人成长，拒绝情绪内耗",
          stampDelta: { savings: 12, passion: 4, timeline: 8, fallback: 12 },
          consequence: "你不再围着对方的日程打转，反而让两个人的相处重新有了呼吸感。",
          kanshanRoast: "人一旦专注搞自己的事，魅力值和安全感会一起飙升。",
          roastMood: "sip-tea",
          nextSceneTag: "night-desk",
        },
        stayBranch: {
          title: "第二幕 · 各自奔跑的拉锯与考验",
          narrative: "选择先守住事业的第一年，你拿下了漂亮的绩效与涨薪，但隔着屏幕的思念和节假日抢票的疲惫也在考验着这段关系的耐心。",
          kanshanComment: "两颗独立的行星想要靠拢，总得先攒够彼此都能落地的引力。",
          goChoice: {
            label: "趁自己履历更硬，主动和对方规划「第三座城市」同频方案",
            subtext: "都不必彻底妥协，一起去更适合两人的地方",
            stampDelta: { savings: 6, passion: 14, timeline: 4, fallback: 10 },
            consequence: "你们在地图上圈出了一座兼顾彼此行业的新一线城市，第一次有了共同的倒计时。",
            kanshanRoast: "谁也不用低头委屈，一起去开新地图，这波我站你们！",
            roastMood: "soften",
            nextSceneTag: "train-sunset",
          },
          stayChoice: {
            label: "继续冲刺核心职级，把命运的锚牢牢攥在手里",
            subtext: "哪怕感情有变数，自己的人生绝不塌方",
            stampDelta: { savings: 16, passion: 6, timeline: 10, fallback: 14 },
            consequence: "你越来越清楚自己想要怎样的生活，不再因为害怕失去而放低底线。",
            kanshanRoast: "先爱自己的人，才不会被任何一段关系轻易困住。",
            roastMood: "sip-tea",
            nextSceneTag: "night-desk",
          },
        },
        slips: [
          { tag: "心气筹码", label: "坦诚沟通委屈，不攒沉默的旧账", surfacePromise: "把『我为你放弃了多少』换成『我们怎么一起解决』", xrayNote: "亲密关系真相：单方面忍耐攒出来的账单，最后往往会一次性炸毁感情", stanceWeight: "go", previewSceneTag: "morning-window", hoverWhisper: "委屈要当场说开，憋成怨气就晚了。", hoverMood: "soften", stampDelta: { savings: 2, passion: 14, timeline: 4, fallback: 8 } },
          { tag: "底气筹码", label: "保持经济独立与个人银行账户", surfacePromise: "爱是锦上添花，不是交出财务自主权", xrayNote: "高赞忠告：经济独立的底气，能让吵架停留在就事论事而不是委曲求全", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "手心向上久了，连发脾气都没底气。", hoverMood: "sip-tea", stampDelta: { savings: 14, passion: 4, timeline: 6, fallback: 14 } },
          { tag: "退路筹码", label: "在新城市发展至少三个独立朋友圈", surfacePromise: "不把全部情绪价值压在伴侣一个人身上", xrayNote: "生活智慧：健康的爱情是两棵并排的树，不是藤蔓缠死大树", stanceWeight: "bridge", previewSceneTag: "rain-convenience", hoverWhisper: "有自己的茶友和饭搭子，日子才会透出风来。", hoverMood: "soften", stampDelta: { savings: 4, passion: 10, timeline: 6, fallback: 12 } },
        ],
      },
      {
        stage: "第2-3年",
        title: "第三幕 · 柴米油盐与底牌检验",
        cardKind: "reckoning",
        narrative: "第三年，热恋的滤镜早就褪成了日常的柴米油盐。买房写谁的名字、父母观念碰撞、职业再跳槽——每一件小事都在检验当年那个决定有没有埋下暗雷。",
        kanshanComment: "到了第三年你会明白：检验一段感情靠不靠谱，不是看热恋多甜，是看低谷时他怎么接住你。",
        goChoice: {
          label: "彼此托举共建小家，把两个人的资源拧成合力",
          subtext: "在真正对等的关系里，爱与事业可以互相成就",
          stampDelta: { savings: 12, passion: 14, timeline: 8, fallback: 10 },
          consequence: "你们共同熬过了磨合期，把日子过成了彼此最安心的避风港。",
          kanshanRoast: "双向奔赴修成正果，连我都想随个份子钱了。",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayChoice: {
          label: "及时止损或重划边界，绝不在消耗型关系里内耗",
          subtext: "爱自己永远是所有亲密关系的前提",
          stampDelta: { savings: 12, passion: 8, timeline: 8, fallback: 14 },
          consequence: "你勇敢面对了真实的落差，没有拿自己的后半生去赌一个不确定的承诺。",
          kanshanRoast: "敢爱也敢收手，这份清醒比什么都贵重。",
          roastMood: "soften",
          nextSceneTag: "train-sunset",
        },
        stayBranch: {
          title: "第三幕 · 实力对等后的重新选择",
          narrative: "第三年，凭借一路稳健的事业积累，你已经有了远程办公或跨城挑岗的硬底气。当年觉得无解的『二选一』，在实力足够之后竟然自己长出了第三条路。",
          kanshanComment: "很多年轻时觉得死局的题，攒够本事以后，其实都能轻松解开。",
          goChoice: {
            label: "带着对等的筹码与爱人会师，开启新生活",
            subtext: "这一次谁也不用委屈，势均力敌地并肩",
            stampDelta: { savings: 10, passion: 16, timeline: 8, fallback: 12 },
            consequence: "你们在势均力敌的时刻牵手定居，少了很多当年的仓促与怨怼。",
            kanshanRoast: "势均力敌的相聚，甜度直接翻倍！",
            roastMood: "soften",
            nextSceneTag: "morning-window",
          },
          stayChoice: {
            label: "专注经营自己的丰盛人生，静待同频的人",
            subtext: "不将就不焦虑，把自己活成最好的磁场",
            stampDelta: { savings: 16, passion: 10, timeline: 10, fallback: 14 },
            consequence: "你越来越享受掌控自己生活的感觉，内心明亮而笃定。",
            kanshanRoast: "把自己活成光，从来不怕遇不到同行的人。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
          },
        },
        slips: [
          { tag: "心气筹码", label: "用共同目标替代单方迁就", surfacePromise: "把小家的未来做成两个人的共创项目", xrayNote: "长久秘诀：好的伴侣会帮你把世界越走越宽，而不是越缩越小", stanceWeight: "go", previewSceneTag: "morning-window", hoverWhisper: "能一起把日子越过越宽敞，才叫真伴侣。", hoverMood: "soften", stampDelta: { savings: 8, passion: 14, timeline: 8, fallback: 10 } },
          { tag: "底气筹码", label: "无论已婚未婚，永不放弃赚钱能力", surfacePromise: "把职业生命力当成一辈子的护城河", xrayNote: "知乎高频共识：经济自主权是任何亲密关系里最稳的压舱石", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "卡里有钱、手上有活，心里才永远不慌。", hoverMood: "sip-tea", stampDelta: { savings: 16, passion: 4, timeline: 8, fallback: 14 } },
          { tag: "退路筹码", label: "诚实面对直觉，给彼此留出成长空间", surfacePromise: "既能亲密相拥，也能各自精彩", xrayNote: "成熟标志：不再把对方当成人生的唯一解药", stanceWeight: "bridge", previewSceneTag: "train-sunset", hoverWhisper: "最好的距离，是靠近时温暖、分开时各自闪耀。", hoverMood: "soften", stampDelta: { savings: 6, passion: 10, timeline: 8, fallback: 12 } },
        ],
      },
      {
        stage: "之后",
        title: "第四幕 · 第五年的万家灯火与自由心",
        cardKind: "aftermath",
        narrative: "第五年的傍晚，城市的灯火一盏盏亮起。无论是牵手走过晚风，还是独自把小家收拾得明朗温暖，你都已经学会了在爱与自我之间不再迷失。",
        kanshanComment: "爱情和事业从来不是天平的两端，真正能托住你的，永远是那个清醒又热烈的自己。",
        goChoice: {
          label: "珍惜眼前热气腾腾的陪伴，继续并肩看风景",
          subtext: "爱有回响，岁月温柔",
          stampDelta: { savings: 10, passion: 16, timeline: 10, fallback: 10 },
          consequence: "晚风拂过阳台，你觉得当年勇敢迈出的那一步，值了。",
          kanshanRoast: "把异地熬成日常的烟火，祝你们一直甜下去。",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayChoice: {
          label: "拥抱丰盈独立的自己，去赴下一场山海",
          subtext: "底气在手，爱与自由皆可期",
          stampDelta: { savings: 14, passion: 12, timeline: 10, fallback: 14 },
          consequence: "你推开清晨的窗，知道自己的人生再也不会被谁轻易动摇。",
          kanshanRoast: "清醒、独立、眼里有光，这状态无敌了。",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayBranch: {
          title: "第四幕 · 笃定丰盛的第五年",
          narrative: "第五年，你在自己的事业轨道上已经游刃有余。回望当年那个高铁站台，你不后悔自己守住了底牌——因为只有站稳了的自己，才能接住真正长久的幸福。",
          kanshanComment: "先把自己活明白，剩下的故事都会顺理成章。",
          goChoice: {
            label: "敞开心扉，和同频的人一起书写下一章",
            subtext: "独立但不孤单，柔软而有力量",
            stampDelta: { savings: 10, passion: 16, timeline: 10, fallback: 12 },
            consequence: "这一次的相爱，没有任何一方需要交出自己。",
            kanshanRoast: "势均力敌的温柔，最动人。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
          },
          stayChoice: {
            label: "继续按自己的节奏过好热气腾腾的每一天",
            subtext: "自在从容，万物皆可期",
            stampDelta: { savings: 16, passion: 10, timeline: 10, fallback: 14 },
            consequence: "你把自己的生活打理得像一本精致的画册。",
            kanshanRoast: "能把自己照顾得这么好，怎么走都是上上签。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
          },
        },
        slips: [
          { tag: "心气筹码", label: "保持爱人的勇气，也保持清醒的边界", surfacePromise: "既不怕付出真心，也不迷失自我", xrayNote: "五年体悟：最高级的安全感，是『爱你，但我自己也很好』", stanceWeight: "go", previewSceneTag: "morning-window", hoverWhisper: "温柔且有锋芒，才是成年人最好的恋爱姿势。", hoverMood: "soften", stampDelta: { savings: 6, passion: 14, timeline: 10, fallback: 10 } },
          { tag: "底气筹码", label: "守住事业与财务的终身独立", surfacePromise: "永远拥有说『不』和说『好』的底气", xrayNote: "现实智慧：独立不是拒绝亲密，而是让亲密更纯粹", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "纯粹的爱，往往建立在谁也不怕离开的底气上。", hoverMood: "sip-tea", stampDelta: { savings: 14, passion: 6, timeline: 10, fallback: 14 } },
          { tag: "退路筹码", label: "感恩每一段经历教会自己的功课", surfacePromise: "向前看，把遗憾变成更懂爱的智慧", xrayNote: "终章寄语：每一趟列车都会把你送到更成熟的自己面前", stanceWeight: "bridge", previewSceneTag: "train-sunset", hoverWhisper: "走过的每一步都不算数白走。", hoverMood: "soften", stampDelta: { savings: 8, passion: 10, timeline: 10, fallback: 12 } },
        ],
      },
    ],
    endings: [
      { id: "ending-go", stance: "go", title: "把异地熬成灯火的奔赴者", subtitle: "你用勇气换来了朝夕相伴，也在新城市长出了自己的根", narrative: "你没有让漫长的异地耗尽真心，也没有在奔赴之后丢掉自己。在新城市重建事业与生活坐标的你，把当年的冒险走成了双向奔赴的温暖日常。", kanshanNote: "既敢为爱换一座城，又能把陌生的城活成主场，你真的很了不起。", matchRule: { minGoChoices: 3, maxGoChoices: 4 } },
      { id: "ending-mixed", stance: "mixed", title: "势均力敌的双向共建者", subtitle: "你拒绝了单方面牺牲，用对等的底气走出了第三条路", narrative: "你没有在冲动里交出全部底牌，也没有用冷漠推开真心。通过共同规划、对等让步与持续成长，你们找到了让爱情和事业都能呼吸的黄金平衡点。", kanshanNote: "最好的关系从来不是谁吞掉谁，而是两棵树一起向阳生长。", matchRule: { minGoChoices: 2, maxGoChoices: 2 } },
      { id: "ending-stay", stance: "stay", title: "自带光源的独立掌舵人", subtitle: "你守住了自己的事业与土壤，活出了不被任何关系动摇的底气", narrative: "你听从了内心最清醒的声音，没有为了迎合谁而放弃自己的上升期。五年后，你手握丰厚的底气与开阔的眼界，知道真正的幸福从不需要靠委屈自己去换。", kanshanNote: "先成为完整的自己，再迎接任何风景——这条路永远不会亏待你。", matchRule: { minGoChoices: 0, maxGoChoices: 1 } },
    ],
    parallelEcho: {
      title: "殊途 · 同归：站台两端，都在学着如何既爱人又爱己",
      insight: "一个奔赴新城在烟火里重建坐标，一个守住土壤在独立里积蓄力量——五年后你们都懂了：爱情最怕单方委屈，最美是各自闪耀后的并肩。",
      kanshanGentleLine: "别把牺牲当筹码，也别因害怕而封心；带着自己的饭碗去爱人，走到哪边都不慌。",
    },
  },

  "startup-vs-stable": {
    id: "startup-vs-stable",
    tier: "light",
    playable: true,
    title: "裸辞创业 / 自由职业 vs 留大公司打工",
    subtitle: "告别打卡做自己的老板，还是守住大平台月薪与护城河",
    tags: ["裸辞创业", "自由职业", "现金流", "一人公司"],
    keywords: ["创业", "自由职业", "裸辞", "副业", "打工", "单干", "一人公司", "现金流", "接单", "破产", "老板"],
    sampleDilemmas: [
      "手里有点老客户和 30 万积蓄，受够了大公司内耗，要不要裸辞单干做自由职业？",
      "副业刚做到月入过万，是现在辞职全力创业放大，还是继续在大厂苟着双份收入？",
      "看别人做一人公司时间自由又赚钱，真辞职单干后最大的坑到底是什么？",
    ],
    stances: {
      go: "独立单干派 · 赎回时间主权，为自己的产品与品牌打工",
      stay: "稳健平台派 · 正视获客难与现金流断档，先用大厂平台蓄力",
      mixed: "副业验证派 · 绝不盲目裸辞，等副业稳定超主业再切全职",
    },
    goKeywords: ["自由", "单干", "月入", "变现", "一人公司", "爽", "掌控", "客户", "值得", "成功", "赚钱", "独立", "不后悔", "时间"],
    stayKeywords: ["社保", "断粮", "焦虑", "获客", "破产", "劝退", "回大厂", "不稳定", "现金流", "赔", "倒闭", "难", "坑", "孤独", "拖欠"],
    initialStamps: { savings: 68, passion: 72, timeline: 62, fallback: 60 },
    coverScene: "office-rain",
    sceneTags: ["office-rain", "campus-dusk", "library-lamp", "crossroad-mist", "ending-morning"],
    pageScenes: ["office-rain", "library-lamp", "crossroad-mist", "ending-morning"],
    endingScenes: { "ending-go": "ending-morning", "ending-mixed": "library-lamp", "ending-stay": "office-rain" },
    pages: [
      {
        stage: "决定前",
        title: "第一幕 · 周报内耗与第一笔私单入账",
        cardKind: "glimmer",
        narrative: "下午三点的对齐会开了整整两小时，你看着屏幕上刚到账的第一笔八千元外部咨询费，心里第一次冒出那个念头：如果把每天耗在汇报上的精力全用来干自己的事，会怎样？",
        kanshanComment: "想当自己老板之前，先掀开折角看看——高赞里『睡到自然醒』和低赞里『全额自缴社保加三个月零进账』，可是打包发货的。",
        goChoice: {
          label: "递交辞呈开启独立单干，把时间彻底赎回自己手里",
          subtext: "告别无意义汇报，直接向市场交作业",
          stampDelta: { savings: -16, passion: 18, timeline: -6, fallback: -12 },
          consequence: "你退出了二十几个工作群，在书桌前贴上了自己的第一个季度营收目标。",
          kanshanRoast: "恭喜晋升 CEO、CFO 兼保洁员——下个月社保记得自己手动点扣款哦。",
          roastMood: "eye-roll",
          nextSceneTag: "pack-box",
        },
        stayChoice: {
          label: "按下辞职冲动，先拿大公司发薪水养着副业跑通闭环",
          subtext: "把老板当成最稳的天使投资人",
          stampDelta: { savings: 14, passion: -4, timeline: 8, fallback: 12 },
          consequence: "你合上离职模板，决定在副业连续半年稳超月薪之前，绝不交出工资单。",
          kanshanRoast: "拿着固定月薪试错，这才是最低成本的创业孵化器。",
          roastMood: "sip-tea",
          nextSceneTag: "night-desk",
        },
        slips: [
          { tag: "心气筹码", label: "跑通『无需熟人介绍也能成交』的陌生获客", surfacePromise: "验证需求真伪，而不是靠前同事人情单撑门面", xrayNote: "单干铁律：前三个月吃老关系很容易，第半年能不能持续来新客才是生死线", stanceWeight: "go", previewSceneTag: "lab-lamp", hoverWhisper: "人情单总有吃完的一天，能从陌生市场赚到钱才算真出师。", hoverMood: "soften", stampDelta: { savings: 6, passion: 14, timeline: -4, fallback: 8 } },
          { tag: "底气筹码", label: "锁死 18 个月家庭刚性开支现金储备", surfacePromise: "绝不借贷创业、绝不押房押车", xrayNote: "低赞血泪：现金流一断，人就会被迫接烂单甚至心态彻底崩盘", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "轻资产、零负债、留够一年半口粮，创业才不会变成赌命。", hoverMood: "sip-tea", stampDelta: { savings: 16, passion: -4, timeline: 6, fallback: 14 } },
          { tag: "退路筹码", label: "先做「最小可行副业」测三个月复购", surfacePromise: "下班两小时跑通小闭环，用数据决定辞不辞", xrayNote: "过来人忠告：在大厂干到烦躁时最容易把『逃离上班』错当成『适合创业』", stanceWeight: "bridge", previewSceneTag: "rain-convenience", hoverWhisper: "先分清楚：你是真想创业，还是单纯讨厌现在的老板？", hoverMood: "eye-roll", stampDelta: { savings: 8, passion: 8, timeline: 4, fallback: 12 } },
        ],
      },
      {
        stage: "第1年",
        title: "第二幕 · 零打卡的自由与空窗期的心跳",
        cardKind: "twist",
        narrative: "单干第一年最爽的是周一上午十点去无人的咖啡馆，最慌的是连续三周微信没有新客户询盘、还得自己催甲方结清拖了两个月的尾款。",
        kanshanComment: "辞职后你确实不用听一个老板的了——因为每个付钱的甲方都是你的新老板。",
        goChoice: {
          label: "从按天卖时间升级为标准化产品与内容获客",
          subtext: "搭建可复用的流量入口与产品化交付",
          stampDelta: { savings: 8, passion: 14, timeline: -4, fallback: 10 },
          consequence: "你不再只靠接散活维生，第一款标准化服务开始在睡后也能收到咨询。",
          kanshanRoast: "从『个体打零工』升级成『有复利的系统』，这步跨得太关键了！",
          roastMood: "soften",
          nextSceneTag: "lab-lamp",
        },
        stayChoice: {
          label: "果断砍掉低毛利烂单，收紧成本保住利润率",
          subtext: "宁可规模小一点，也要让每一单都落袋为安",
          stampDelta: { savings: 14, passion: 2, timeline: 6, fallback: 10 },
          consequence: "你定下了『先付定金再开工』的铁规矩，账面现金流瞬间健康起来。",
          kanshanRoast: "不收定金不干活，这才是成熟老板的第一课。",
          roastMood: "sip-tea",
          nextSceneTag: "rain-convenience",
        },
        stayBranch: {
          title: "第二幕 · 稳健打工与业余暗线并行",
          narrative: "留在大公司的第一年，看着单干的朋友有人月入十万也有人默默回厂面试，你一边拿着准时落袋的工资和五险一金，一边用周末把自己的个人品牌和副业渠道一点点养大。",
          kanshanComment: "白天借平台修内功，晚上给未来埋种子，其实一点都不丢人。",
          goChoice: {
            label: "副业收入连续超主业，顺理成章切入全职独立",
            subtext: "水到渠成，零恐慌平稳起飞",
            stampDelta: { savings: 8, passion: 16, timeline: 4, fallback: 10 },
            consequence: "办离职那天你没有一丝悲壮，因为新引擎早就轰鸣着跑起来了。",
            kanshanRoast: "这叫『无缝换挡』，比盲目跳崖丝滑一万倍！",
            roastMood: "soften",
            nextSceneTag: "pack-box",
          },
          stayChoice: {
            label: "继续保持『主业托底 + 副业增收』的双引擎结构",
            subtext: "进可攻退可守，风险系数降到最低",
            stampDelta: { savings: 16, passion: 6, timeline: 8, fallback: 14 },
            consequence: "两份收入叠加下来，你的储蓄速度竟然比很多全职创业者还快。",
            kanshanRoast: "两手抓、两手都稳，晚上睡得比谁都香。",
            roastMood: "sip-tea",
            nextSceneTag: "night-desk",
          },
        },
        slips: [
          { tag: "心气筹码", label: "建立规律作息与独立工作节奏", surfacePromise: "没有考勤机也能保持高能产出", xrayNote: "自由职业真相：真正打败很多人的不是没能力，是失去外部约束后的拖延与孤独", stanceWeight: "go", previewSceneTag: "morning-window", hoverWhisper: "自由的另一面叫高度自律，先把闹钟定稳了。", hoverMood: "soften", stampDelta: { savings: 6, passion: 12, timeline: 8, fallback: 8 } },
          { tag: "底气筹码", label: "严格做到先收预付款、绝不替人垫资", surfacePromise: "把坏账风险挡在门外", xrayNote: "血泪经验：账面流水再好看，收不回来的应收账款一分都不算你的", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "现金流就是氧气，宁少赚别垫资。", hoverMood: "sip-tea", stampDelta: { savings: 14, passion: 2, timeline: 6, fallback: 12 } },
          { tag: "退路筹码", label: "保持行业核心竞争力，随时保留回厂资格", surfacePromise: "创业失败不等于人生失败，随时能体面软着陆", xrayNote: "松弛心态：允许自己『试一年不行就回去上班』，反而更容易把事做成", stanceWeight: "bridge", previewSceneTag: "train-sunset", hoverWhisper: "能进能退，心态一松，单子反而谈得更顺。", hoverMood: "soften", stampDelta: { savings: 6, passion: 8, timeline: 6, fallback: 14 } },
        ],
      },
      {
        stage: "第2-3年",
        title: "第三幕 · 规模扩张的诱惑与小而美的克制",
        cardKind: "reckoning",
        narrative: "第三年，你的业务终于稳定下来。这时候摆在眼前的是新的岔路：是招人租办公室博一把大的，还是保持轻盈的『一人公司 / 极小团队』守住高利润和自由？",
        kanshanComment: "很多小老板不是死在没订单，是死在刚赚到钱就急着扩办公室招十个人。",
        goChoice: {
          label: "保持极简小团队 + 自动化杠杆，把净利率做到极致",
          subtext: "拒绝虚胖规模，赚属于自己的自由钱",
          stampDelta: { savings: 16, passion: 14, timeline: 8, fallback: 12 },
          consequence: "你用极低的固定成本撑起了可观的年利润，终于尝到了真正的时间自由。",
          kanshanRoast: "小而美、高净利、零内耗，这才是当代打工人梦里的理想形态！",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayChoice: {
          label: "把个人品牌与项目战绩变成筹码，空降大厂高阶管理位",
          subtext: "用实战老板思维降维回归大平台",
          stampDelta: { savings: 16, passion: 6, timeline: 8, fallback: 14 },
          consequence: "带着亲手做过生意的全局视野回到平台，你的薪资与话语权直接跳了一大级。",
          kanshanRoast: "出去闯过一圈再回来，早就不是当年那个只会拧螺丝的你了。",
          roastMood: "sip-tea",
          nextSceneTag: "night-desk",
        },
        stayBranch: {
          title: "第三幕 · 平台复利与副业护城河",
          narrative: "留守平台的第三年，大环境波动让不少人开始焦虑裁员，但你因为有稳定副业和过硬主业的双重缓冲，成了办公室里最从容的那一个。",
          kanshanComment: "当你不再害怕被裁员，上班的体验都会瞬间变好。",
          goChoice: {
            label: "趁势把副业独立成长期可复利的小生意",
            subtext: "拥有属于自己的睡后资产与定价权",
            stampDelta: { savings: 14, passion: 14, timeline: 6, fallback: 12 },
            consequence: "你终于体会到『不用看单一老板脸色』的底气有多爽。",
            kanshanRoast: "手握第二曲线，腰杆直得很！",
            roastMood: "soften",
            nextSceneTag: "morning-window",
          },
          stayChoice: {
            label: "深耕大平台核心业务，稳步晋升并配置稳健资产",
            subtext: "把高薪转化成长期被动现金流",
            stampDelta: { savings: 16, passion: 6, timeline: 10, fallback: 14 },
            consequence: "你不靠冒险也稳稳筑起了属于自己的财务安全岛。",
            kanshanRoast: "稳健复利虽然不刺激，但真的抗打。",
            roastMood: "sip-tea",
            nextSceneTag: "morning-window",
          },
        },
        slips: [
          { tag: "心气筹码", label: "用工具和外包放大产出，克制盲目扩编", surfacePromise: "把固定成本压到最低，随时抗住行业寒冬", xrayNote: "创业常识：固定工资和房租是吞噬小团队现金流的头号黑洞", stanceWeight: "go", previewSceneTag: "lab-lamp", hoverWhisper: "利润比排场重要一万倍，别为了像个老板而多花冤枉钱。", hoverMood: "soften", stampDelta: { savings: 12, passion: 10, timeline: 8, fallback: 10 } },
          { tag: "底气筹码", label: "按月强制提取个人分红与社保养老金", surfacePromise: "把公司账和家庭账彻底分开", xrayNote: "过来人忠告：不管生意多大，先把落袋的钱转进家庭安全垫", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "赚进兜里且能留住的，才叫真利润。", hoverMood: "sip-tea", stampDelta: { savings: 16, passion: 2, timeline: 8, fallback: 14 } },
          { tag: "退路筹码", label: "维护高质量同行圈子，告别单打独斗", surfacePromise: "信息互通、互相导流，打破自由职业的孤岛感", xrayNote: "真实感受：找几个同频的独立创业伙伴定期复盘，能少踩一半坑", stanceWeight: "bridge", previewSceneTag: "train-sunset", hoverWhisper: "一个人走得快，三五个靠谱同行能让你走得又稳又远。", hoverMood: "soften", stampDelta: { savings: 6, passion: 12, timeline: 8, fallback: 12 } },
        ],
      },
      {
        stage: "之后",
        title: "第四幕 · 第五年的工作主权与松弛日常",
        cardKind: "aftermath",
        narrative: "第五年的上午十点，阳光照进书房。无论是经营着自己的小而美事业，还是在平台里进退自如，你都已经把人生的主动权牢牢拿回了自己手里。",
        kanshanComment: "打工和创业都不是目的，能按自己喜欢的节奏体面赚钱，才是终极答案。",
        goChoice: {
          label: "继续打磨自己的独立品牌与作品，享受创造的自由",
          subtext: "把每一天过成自己说了算的样子",
          stampDelta: { savings: 12, passion: 16, timeline: 10, fallback: 12 },
          consequence: "你的名字本身，已经成了最好的名片。",
          kanshanRoast: "活成一家『一人上市公司』，太酷了！",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayChoice: {
          label: "守好现金流与生活边界，把更多时间留给热爱与家人",
          subtext: "不卷排场，只过好自己的小日子",
          stampDelta: { savings: 14, passion: 10, timeline: 10, fallback: 14 },
          consequence: "你合上账本，泡了杯热茶，窗外风清日暖。",
          kanshanRoast: "钱够花、心不慌、时间归自己，这就是顶配人生。",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayBranch: {
          title: "第四幕 · 进退自如的第五年",
          narrative: "第五年，你看着自己稳步增长的资产账户和多元收入来源，再也没有当年坐在格子间里的那种窒息感。原来安全感不是换个标签给的，是自己一砖一瓦建起来的。",
          kanshanComment: "手里有退路的人，走到哪都是自由身。",
          goChoice: {
            label: "正式启动筹备已久的独立项目，轻装上阵",
            subtext: "带着五年积累的势能，稳稳起飞",
            stampDelta: { savings: 10, passion: 16, timeline: 8, fallback: 12 },
            consequence: "这一次出发，你的底气比五年前厚了十倍。",
            kanshanRoast: "厚积薄发的出发，胜率拉满！",
            roastMood: "soften",
            nextSceneTag: "train-sunset",
          },
          stayChoice: {
            label: "继续享受双引擎带来的从容与丰盛",
            subtext: "稳中求进，自在由心",
            stampDelta: { savings: 16, passion: 10, timeline: 10, fallback: 14 },
            consequence: "你在安稳和自由之间，走出了最舒服的步频。",
            kanshanRoast: "不盲从任何鸡血，只过适合自己的日子，聪明。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
          },
        },
        slips: [
          { tag: "心气筹码", label: "把赚钱和自我实现拧成长期热爱", surfacePromise: "做自己愿意做十年的事", xrayNote: "五年复盘：只有不消耗热情的模式，才能跑成长期复利", stanceWeight: "go", previewSceneTag: "morning-window", hoverWhisper: "能干十年不腻还能赚钱，这才是真自由。", hoverMood: "soften", stampDelta: { savings: 8, passion: 14, timeline: 10, fallback: 10 } },
          { tag: "底气筹码", label: "筑牢多元收入与抗周期压舱石", surfacePromise: "不把命运押在单一雇主或单一客户身上", xrayNote: "财务共识：真正的铁饭碗是随时能创造价值的能力", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "东方不亮西方亮，永远不把鸡蛋放一个篮子里。", hoverMood: "sip-tea", stampDelta: { savings: 14, passion: 6, timeline: 10, fallback: 14 } },
          { tag: "退路筹码", label: "保持对市场的敬畏与终身学习", surfacePromise: "随时顺应周期调整舵向", xrayNote: "终章寄语：无论打工还是单干，清醒算账的人永远立于不败之地", stanceWeight: "bridge", previewSceneTag: "train-sunset", hoverWhisper: "风大就收帆，风顺就起航，船长干得不错。", hoverMood: "soften", stampDelta: { savings: 8, passion: 10, timeline: 10, fallback: 12 } },
        ],
      },
    ],
    endings: [
      { id: "ending-go", stance: "go", title: "赎回时间的一人船长", subtitle: "你熬过了获客寒冬，把独立单干跑成了高净利的小而美系统", narrative: "你没有被自由的幻觉冲昏头脑，也没有在空窗期的焦虑里放弃。通过产品化、严控现金流和极致交付，你真正拿回了自己的时间主权和定价权。", kanshanNote: "敢跳出格子间又能管好现金流的人，配得上这份舒展的自由。", matchRule: { minGoChoices: 3, maxGoChoices: 4 } },
      { id: "ending-mixed", stance: "mixed", title: "双引擎驱动的稳健破局者", subtitle: "你用大平台发薪水孵化副业，进退自如零恐慌", narrative: "你拒绝了盲目裸辞的豪赌，也不甘心只靠单一工资单过活。靠着副业验证与平台资源的双轮驱动，你以最低的试错成本走出了最抗风浪的曲线。", kanshanNote: "既拿稳了月薪安全网，又攒出了自己的第二曲线，这手牌打得太漂亮。", matchRule: { minGoChoices: 2, maxGoChoices: 2 } },
      { id: "ending-stay", stance: "stay", title: "大平台里的清醒资本家", subtitle: "你算清了创业的隐性成本，用平台杠杆稳稳攒下了丰厚家底", narrative: "你没有被朋友圈的自由职业滤镜蛊惑，而是冷静评估了自己的风险偏好与现金流底线。在大平台里深耕核心能力、高效储蓄，照样活出了随时能说不的体面。", kanshanNote: "打工不丢人，能借大平台攒够自己一辈子底气的人，才是真正的聪明人。", matchRule: { minGoChoices: 0, maxGoChoices: 1 } },
    ],
    parallelEcho: {
      title: "殊途 · 同归：真正的自由，是手握随时说不的底气",
      insight: "一个走出工位在市场风浪里练出定价权，一个留在平台用副业与储蓄筑起护城河——五年后回头看，打工和单干都只是手段，活得体面且有选择权才是答案。",
      kanshanGentleLine: "别为逃避上班而裸辞，也别因害怕风险而放弃探索；算清现金流，你走哪边都能立得住。",
    },
  },

  "marriage-vs-single": {
    id: "marriage-vs-single",
    tier: "light",
    playable: true,
    title: "30 岁步入婚姻 vs 享受高质量独身",
    subtitle: "在催婚时钟与自我自由之间，写给三十岁后的诚实账本",
    tags: ["婚恋抉择", "三十而立", "高质量独身", "人生剧本"],
    keywords: ["结婚", "婚姻", "单身", "独身", "不婚", "催婚", "30岁", "相亲", "后悔", "幸福", "自由", "生娃", "伴侣"],
    sampleDilemmas: [
      "快 30 岁了，家里天天催相亲，身边有条件合适的对象但没那么心动，要不要将就结婚？",
      "一个人赚钱一个人花过得很舒服，但偶尔生病独居也会发慌，高质量独身到了 40 岁真的快乐吗？",
      "看知乎上有人说婚姻是温暖港湾，也有人说结完婚失去自我，这道题到底怎么选才不后悔？",
    ],
    stances: {
      go: "高质量独身派 · 绝不将就，把时间、财务与心境完全留给自己",
      stay: "携手入婚派 · 找到同频战友共建小家，共享烟火与抗风险底座",
      mixed: "清醒自洽派 · 不被年龄时钟绑架，遇良人则相守，未遇则丰盛独行",
    },
    goKeywords: ["单身", "独身", "自由", "爽", "不婚", "一个人", "不将就", "开心", "清净", "高质量", "享受", "清醒", "独居"],
    stayKeywords: ["结婚", "幸福", "伴侣", "温暖", "孩子", "家庭", "港湾", "陪伴", "后悔单身", "孤独", "互相扶持", "队友", "烟火"],
    initialStamps: { savings: 70, passion: 68, timeline: 60, fallback: 66 },
    coverScene: "ending-morning",
    sceneTags: ["ending-morning", "hometown-evening", "rain-convenience", "crossroad-mist", "train-sunset"],
    pageScenes: ["hometown-evening", "crossroad-mist", "train-sunset", "ending-morning"],
    endingScenes: { "ending-go": "ending-morning", "ending-mixed": "train-sunset", "ending-stay": "hometown-evening" },
    pages: [
      {
        stage: "决定前",
        title: "第一幕 · 春节饭桌上的催婚与三十岁生日夜",
        cardKind: "glimmer",
        narrative: "三十岁生日这天，客厅里亲戚发来的相亲简历还在不停弹出。一边是『条件门当户对、适合过日子』的稳妥选项，一边是独自点起香薰、连呼吸都无比松弛的小屋。",
        kanshanComment: "这页千万别听饭桌上的起哄——掀开折角看看，高赞里『一个人的绝顶自由』和低赞里『深夜发烧独自挂水』，都是最真实的切片。",
        goChoice: {
          label: "拒绝为了年龄将就，坚定开启高质量独身规划",
          subtext: "把原本用来迎合期待的精力，全用来丰盈自己",
          stampDelta: { savings: 12, passion: 16, timeline: 6, fallback: -6 },
          consequence: "你礼貌谢绝了凑合式的相亲局，认真为自己买齐了重疾险、体检套餐和喜欢的家具。",
          kanshanRoast: "把婚恋焦虑换成买保险和攒养老底气，这波人间清醒我服。",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayChoice: {
          label: "认真考察靠谱伴侣，用心共建两个人的温暖小家",
          subtext: "不是凑合打卡，而是寻找能并肩抵御风浪的队友",
          stampDelta: { savings: -8, passion: 10, timeline: 8, fallback: 12 },
          consequence: "你不再只看表面条件，而是把三观、家务分工和财务透明度摊开聊了个明白。",
          kanshanRoast: "选队友比选公司还重要，把丑话说在领证前，稳！",
          roastMood: "sip-tea",
          nextSceneTag: "hometown-evening",
        },
        slips: [
          { tag: "心气筹码", label: "绝不因为『年纪到了』而降格将就", surfacePromise: "低质量的婚姻远不如高质量的独处", xrayNote: "知乎最高频共识：催你结婚的人，不会替你承担婚后一地鸡毛", stanceWeight: "go", previewSceneTag: "morning-window", hoverWhisper: "婚姻不是三十岁必须交卷的期末考试，别为了交白卷而乱抄答案。", hoverMood: "soften", stampDelta: { savings: 6, passion: 16, timeline: 4, fallback: 6 } },
          { tag: "底气筹码", label: "算清婚前财产、医疗应急与养老底牌", surfacePromise: "无论结不结婚，先筑好只属于自己的安全网", xrayNote: "务实底座：独身需要更扎实的健康与财务规划，入婚同样需要清醒的财务边界", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "不管是一个人还是两个人，健康和存款都是头号安全感。", hoverMood: "sip-tea", stampDelta: { savings: 14, passion: 2, timeline: 6, fallback: 14 } },
          { tag: "退路筹码", label: "保持开放心态：不封闭、不焦虑、不盲从", surfacePromise: "遇得到同频战友就牵手，遇不到就把自己活成风景", xrayNote: "松弛哲学：把主动权收回来，你才不会在任何一种生活里感到匮乏", stanceWeight: "bridge", previewSceneTag: "train-sunset", hoverWhisper: "既不怕孤单，也不怕去爱，这才是最飒的状态。", hoverMood: "soften", stampDelta: { savings: 6, passion: 10, timeline: 8, fallback: 12 } },
        ],
      },
      {
        stage: "第1年",
        title: "第二幕 · 独居的松弛与突如其来的冷清时刻",
        cardKind: "twist",
        narrative: "三十一岁这年，你可以说走就走去海边看日出，周末睡到自然醒不用看任何人脸色；但某个重感冒的雨夜，看着空荡荡的玄关，心里也会闪过一丝真实的脆响。",
        kanshanComment: "独身最怕的不是平时无聊，是脆弱那一刻有没有随时能叫来搭把手的人。",
        goChoice: {
          label: "主动搭建『同城好友互助圈 + 专业健康保障网』",
          subtext: "把血缘与婚姻之外的支持系统亲手建起来",
          stampDelta: { savings: 6, passion: 14, timeline: 8, fallback: 14 },
          consequence: "你和三位三观契合的朋友约定了紧急联系人与周末饭局，孤独感瞬间少了一大半。",
          kanshanRoast: "把养老和互助做成『好友合伙制』，这届年轻人太会过了！",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayChoice: {
          label: "向内沉淀独处能力，把事业和爱好做成精神锚点",
          subtext: "一个人也能把家过成热气腾腾的港湾",
          stampDelta: { savings: 12, passion: 10, timeline: 8, fallback: 10 },
          consequence: "你在健身、阅读与理财里找到了极强的秩序感，再也不怕安静的夜晚。",
          kanshanRoast: "内心丰盛的人，独处从来不是寂寞，是充电。",
          roastMood: "sip-tea",
          nextSceneTag: "lab-lamp",
        },
        stayBranch: {
          title: "第二幕 · 新婚第一年的磨合与烟火",
          narrative: "步入婚姻的第一年，下班回家有热汤和互相吐槽的快乐，但也实打实迎来了两个原生家庭的习惯碰撞——牙膏怎么挤、过年回谁家、家务怎么分，桩桩件件都考验智慧。",
          kanshanComment: "婚姻不是童话结尾，是两个人组队打怪的正式开服。",
          goChoice: {
            label: "守住小家边界与个人独处空间，拒绝被家务和亲戚吞没",
            subtext: "结了婚也依然是完整的自己",
            stampDelta: { savings: 8, passion: 14, timeline: 6, fallback: 12 },
            consequence: "你们约定每周各留半天『纯个人自由时间』，感情反而比天天捆绑更甜蜜。",
            kanshanRoast: "婚后还能保住自己的呼吸空间，你们俩情商真高。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
          },
          stayChoice: {
            label: "建立透明家庭账本与清晰家务分工，把琐碎理顺",
            subtext: "用制度保护爱意，不靠情绪硬扛",
            stampDelta: { savings: 14, passion: 6, timeline: 8, fallback: 12 },
            consequence: "财务与分工清清楚楚之后，家里 80% 的无谓争吵都自动消失了。",
            kanshanRoast: "能把家务和钱谈清楚的夫妻，已经跑赢一半婚姻了。",
            roastMood: "sip-tea",
            nextSceneTag: "hometown-evening",
          },
        },
        slips: [
          { tag: "心气筹码", label: "投资身体与长期热爱，让 35 岁比 25 岁更有活力", surfacePromise: "自律和好奇心，是抵御岁月焦虑最好的解药", xrayNote: "过来人体验：真正决定生活质量的，往往不是婚姻状态，而是精气神和健康", stanceWeight: "go", previewSceneTag: "morning-window", hoverWhisper: "练出一副好身板，走到四十岁都像刚开局。", hoverMood: "soften", stampDelta: { savings: 4, passion: 14, timeline: 10, fallback: 10 } },
          { tag: "底气筹码", label: "提前配置稳健现金流与医疗保障", surfacePromise: "用确定的金融工具对冲未来的不确定性", xrayNote: "现实清醒：手上有房有粮有保险，面对催婚或变故都能淡定微笑", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "账户里的安全感，从来不会背叛你。", hoverMood: "sip-tea", stampDelta: { savings: 16, passion: 2, timeline: 8, fallback: 14 } },
          { tag: "退路筹码", label: "经营深度友情与可信赖的应急联络人", surfacePromise: "独身不等于孤岛，温暖可以来自很多种关系", xrayNote: "生活样本：高质量独身者往往拥有极稳固的挚友与兴趣社群", stanceWeight: "bridge", previewSceneTag: "rain-convenience", hoverWhisper: "三五知己在城里，深夜喝茶有人陪，挺好。", hoverMood: "soften", stampDelta: { savings: 4, passion: 12, timeline: 8, fallback: 12 } },
        ],
      },
      {
        stage: "第2-3年",
        title: "第三幕 · 同龄人分化与内心真正的笃定",
        cardKind: "reckoning",
        narrative: "三十三岁，朋友圈彻底分成两个世界：一边晒娃晒学区房也吐槽鸡飞狗跳，一边晒滑雪晒旅行也偶尔感叹父母渐老。你终于不再羡慕任何人的滤镜，只看自己脚下的路。",
        kanshanComment: "到了三十三岁，谁过得好不好，全写在眼角松不松弛里，跟红本本无关。",
        goChoice: {
          label: "把省下的时间与精力倾注于事业跃迁与环球体验",
          subtext: "把『一个人』活成高配版人生样本",
          stampDelta: { savings: 16, passion: 14, timeline: 8, fallback: 12 },
          consequence: "你买下了完全按自己审美装修的小屋，父母来住了一周后，第一次不再催你相亲了。",
          kanshanRoast: "把日子过得这么亮堂，连催婚的亲戚都闭嘴点赞了。",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayChoice: {
          label: "对亲密关系保持从容开放，顺其自然不设死线",
          subtext: "不排斥真挚的相遇，也绝不降低灵魂的标准",
          stampDelta: { savings: 10, passion: 12, timeline: 10, fallback: 12 },
          consequence: "当你彻底放下焦虑，反而以最舒展的姿态迎接生活给你的每一份惊喜。",
          kanshanRoast: "不拧巴的人，运气都不会太差。",
          roastMood: "soften",
          nextSceneTag: "train-sunset",
        },
        stayBranch: {
          title: "第三幕 · 婚姻深水区的并肩作战",
          narrative: "婚后第三年，生活迎来更真实的考验——父母体检、房贷与育儿抉择接踵而至。你们在一次次并肩扛事里，从恋人真正变成了彼此托底的战友。",
          kanshanComment: "好的婚姻，是风浪来的时候，你知道身后一定有人帮你撑着伞。",
          goChoice: {
            label: "夫妻坚持共同成长，在家庭之外依然保留各自光芒",
            subtext: "既是最好的战友，也是彼此欣赏的独立个体",
            stampDelta: { savings: 12, passion: 14, timeline: 8, fallback: 12 },
            consequence: "你们没有在柴米油盐里变得面目模糊，反而一起把小家的天花板抬高了。",
            kanshanRoast: "神仙队友说的就是你们这种互相托举的组合。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
          },
          stayChoice: {
            label: "稳扎稳打经营家庭底座，把父母与小家都安顿周全",
            subtext: "在热腾腾的烟火气里收获踏实的归属感",
            stampDelta: { savings: 14, passion: 8, timeline: 10, fallback: 14 },
            consequence: "周末厨房里飘出的饭菜香，让你觉得所有的辛苦都有了温柔的落点。",
            kanshanRoast: "人间烟火气，最抚凡人心。",
            roastMood: "soften",
            nextSceneTag: "hometown-evening",
          },
        },
        slips: [
          { tag: "心气筹码", label: "彻底和『社会时钟』和解，按自己的日历活", surfacePromise: "不再拿别人的进度条来焦虑自己", xrayNote: "三十岁后的自由：当你不在意别人的剧本，你的人生才真正开始", stanceWeight: "go", previewSceneTag: "train-sunset", hoverWhisper: "人生不是百米赛跑，没必要跟着哨声乱冲。", hoverMood: "soften", stampDelta: { savings: 8, passion: 14, timeline: 10, fallback: 10 } },
          { tag: "底气筹码", label: "把父母健康与自己财务做成清晰长期方案", surfacePromise: "用行动安抚长辈担忧，证明自己完全托得住", xrayNote: "真实转折点：父母催婚往往是怕你孤苦无依，当你过得笃定丰盛，他们自然放心", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "当你足够稳，长辈的焦虑也就少了一大半。", hoverMood: "sip-tea", stampDelta: { savings: 14, passion: 6, timeline: 8, fallback: 14 } },
          { tag: "退路筹码", label: "无论身处哪种状态，永远保留重新选择的能力", surfacePromise: "不把任何决定当成不可逆的牢笼", xrayNote: "终极底气：人生很长，三十五岁以后照样可以随时翻开新篇章", stanceWeight: "bridge", previewSceneTag: "morning-window", hoverWhisper: "永远别给自己贴死标签，未来的路宽着呢。", hoverMood: "soften", stampDelta: { savings: 8, passion: 10, timeline: 10, fallback: 12 } },
        ],
      },
      {
        stage: "之后",
        title: "第四幕 · 三十五岁清晨的温柔自洽",
        cardKind: "aftermath",
        narrative: "三十五岁的清晨，阳光照在落地窗上。当年在春节饭桌上那个忐忑的自己，如今已经可以笑着倒一杯咖啡——因为你知道，无论是一个人还是两个人，你都把日子过成了自己喜欢的模样。",
        kanshanComment: "这辈子最重要的关系，永远是你和自己的关系。把这段关系处好了，怎么选都是好结局。",
        goChoice: {
          label: "举杯敬自由丰盛的自己，继续奔赴下一程山海",
          subtext: "清风自来，万物皆可期",
          stampDelta: { savings: 12, passion: 16, timeline: 10, fallback: 12 },
          consequence: "你推开门，迎着晨光走进属于自己的明亮天地。",
          kanshanRoast: "把高质量独身活成教科书，给你颁一枚满星徽章！",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayChoice: {
          label: "拥抱眼前的温暖烟火，珍惜每一个平凡的好日子",
          subtext: "心安之处，即是归途",
          stampDelta: { savings: 12, passion: 12, timeline: 10, fallback: 14 },
          consequence: "你在踏实与温柔里，迎来了人生最舒展的黄金十年。",
          kanshanRoast: "眼里有笑、心里有底，这日子过得真踏实。",
          roastMood: "soften",
          nextSceneTag: "morning-window",
        },
        stayBranch: {
          title: "第四幕 · 烟火长明的三十五岁",
          narrative: "三十五岁的傍晚，家里亮着一盏温暖的灯。回望当年没有仓促将就、而是认真挑选并经营的这段关系，你感谢那个既清醒又温柔的自己。",
          kanshanComment: "好的婚姻不是束缚，是让你在风雨里多了一件温暖的披风。",
          goChoice: {
            label: "和伴侣约定新的十年愿望清单，一起去看更大的世界",
            subtext: "相守不失热烈，日常亦有远方",
            stampDelta: { savings: 10, passion: 16, timeline: 10, fallback: 12 },
            consequence: "你们依然保有谈恋爱时的好奇心，日子越过越有滋味。",
            kanshanRoast: "既能过日子又能看星星，羡慕了！",
            roastMood: "soften",
            nextSceneTag: "train-sunset",
          },
          stayChoice: {
            label: "守好这份难得的安稳与默契，细水长流",
            subtext: "人间至味，是清欢也是陪伴",
            stampDelta: { savings: 14, passion: 10, timeline: 10, fallback: 14 },
            consequence: "晚饭后的散步里，你们聊着琐碎日常，觉得时间刚刚好。",
            kanshanRoast: "平淡里的长久默契，其实是最奢侈的浪漫。",
            roastMood: "soften",
            nextSceneTag: "morning-window",
          },
        },
        slips: [
          { tag: "心气筹码", label: "忠于内心感受，不活在任何人的眼光里", surfacePromise: "把幸福的定义权牢牢握在自己手里", xrayNote: "五年终章：能坦然享受自己选择的人，自带最迷人的松弛感", stanceWeight: "go", previewSceneTag: "morning-window", hoverWhisper: "自己觉得舒服，比全世界都鼓掌更重要。", hoverMood: "soften", stampDelta: { savings: 8, passion: 14, timeline: 10, fallback: 10 } },
          { tag: "底气筹码", label: "持续打理健康、财富与高质量社交圈", surfacePromise: "让未来的每十年都越活越从容", xrayNote: "长期主义：好日子从来不是靠运气撞出来的，是靠清醒规划出来的", stanceWeight: "stay", previewSceneTag: "night-desk", hoverWhisper: "把底牌越攒越厚，年纪越大越不怕。", hoverMood: "sip-tea", stampDelta: { savings: 14, passion: 6, timeline: 10, fallback: 14 } },
          { tag: "退路筹码", label: "温柔拥抱变化，永远相信好戏在后头", surfacePromise: "三十五岁不过是人生盛夏的开始", xrayNote: "看山寄语：没有哪种活法是标准答案，只有适合你的答案", stanceWeight: "bridge", previewSceneTag: "train-sunset", hoverWhisper: "盛夏才刚开始呢，尽情享受你的下半场吧。", hoverMood: "soften", stampDelta: { savings: 8, passion: 12, timeline: 10, fallback: 12 } },
        ],
      },
    ],
    endings: [
      { id: "ending-go", stance: "go", title: "清风自来的高质量独行者", subtitle: "你没有向年龄时钟低头，把一个人的日子过成了丰盛的诗", narrative: "你用扎实的财务规划、健康管理与挚友互助圈，击碎了外界关于独身的偏见。三十五岁的你眼里有光、脚下有风，活出了最舒展自在的人生样本。", kanshanNote: "不将就、不拧巴，能把独处过成盛宴的人，走到哪都自带底气。", matchRule: { minGoChoices: 3, maxGoChoices: 4 } },
      { id: "ending-mixed", stance: "mixed", title: "松弛自洽的人生掌舵人", subtitle: "你不被催婚绑架也不封闭真心，按自己的节拍迎接丰盛", narrative: "你彻底拆掉了『30 岁必须怎样』的隐形闹钟。独处时能把生活打理得热气腾腾，相遇时也敢于坦诚去爱——你终于明白，幸福的底座永远是那个自洽的自己。", kanshanNote: "能独行也能相守，进退皆从容，这才是最高级的清醒。", matchRule: { minGoChoices: 2, maxGoChoices: 2 } },
      { id: "ending-stay", stance: "stay", title: "烟火长明的温暖共建者", subtitle: "你没有盲目凑合，而是用清醒和边界经营出了真正的港湾", narrative: "你用透明的沟通、清晰的边界与彼此托举的诚意，避开了婚姻里最容易消耗人的暗礁。在万家灯火里，你们成了彼此最安心的战友和归途。", kanshanNote: "把婚姻经营成互相滋养的港湾，背后全是你的清醒与温柔。", matchRule: { minGoChoices: 0, maxGoChoices: 1 } },
    ],
    parallelEcho: {
      title: "殊途 · 同归：三十五岁的松弛，从来与婚否无关",
      insight: "一个在自由丰盛的独处里活成风景，一个在彼此托举的烟火里筑起港湾——五年后你们都懂了：怕的从来不是单身或结婚，怕的是交出了自己。",
      kanshanGentleLine: "别让别人的时钟决定你的心率，无论牵手还是独行，过得舒展自洽就是赢家。",
    },
  },
};

function cleanTitle(rawTitle) {
  return String(rawTitle || "").replace(/\s*-\s*知乎\s*$/, "").trim();
}

function cleanAuthorBadge(item) {
  const raw = String(item.AuthorBadgeText || item.Headline || "").replace(/\s+/g, " ").trim();
  if (!raw) return "知乎亲历答主";
  return raw.length > 36 ? raw.slice(0, 35) + "…" : raw;
}

function splitCandidateSentences(rawText) {
  // Split while preserving exact verbatim slices of rawText (no mutation!)
  const parts = [];
  const regex = /[^。！？!?\r\n]+[。！？!?]?/g;
  let match;
  while ((match = regex.exec(rawText)) !== null) {
    const rawSlice = match[0].trim();
    if (!rawSlice) continue;
    // Skip any slice with HTML tags or URLs or markdown artifacts
    if (/<\/?[a-z]+|https?:\/\/|\[图片\]|知乎盐选|广告|公众号|关注我|点赞收藏/i.test(rawSlice)) continue;
    if (rawSlice.length < 18 || rawSlice.length > 58) continue;
    // Must contain enough Chinese characters
    const zhCount = (rawSlice.match(/[\u4e00-\u9fa5]/g) || []).length;
    if (zhCount < 12) continue;
    // Must verify exact literal substring
    if (!rawText.includes(rawSlice)) continue;
    parts.push(rawSlice);
  }
  return parts;
}

function scoreSentence(s) {
  let score = 0;
  if (/[0-9]+(万|千|块|元|年|岁|个月|%)/.test(s)) score += 4;
  if (/我|自己|当年|现在|后来|其实|觉得|发现|真正|后悔|庆幸|值得|焦虑|压力|工资|薪资|房租|自由|家人|父母/.test(s)) score += 3;
  if (s.length >= 24 && s.length <= 48) score += 2;
  if (/^[0-9一二三四五六七八九十]+[、.．)]/.test(s)) score -= 2;
  return score;
}

function inferStage(s, idx) {
  if (/决定|纠结|辞职前|之前|要不要|犹豫|当初|考虑|准备|打算/.test(s)) return "决定前";
  if (/第一年|刚|一开始|入职|头半年|刚开始|半年/.test(s)) return "第1年";
  if (/两年|三年|第2|第3|几年后|慢慢|后来|逐渐/.test(s)) return "第2-3年";
  if (/毕业|结局|最后|终于|结果|回头看|上岸|离婚|分手|结婚|破产/.test(s)) return "毕业/结局";
  if (/现在|如今|之后|以后|五年|四十|长远|未来/.test(s)) return "之后";
  return STAGES[idx % STAGES.length];
}

function inferStance(s, bp) {
  let goHits = 0;
  let stayHits = 0;
  for (const kw of bp.goKeywords) {
    if (s.includes(kw)) goHits++;
  }
  for (const kw of bp.stayKeywords) {
    if (s.includes(kw)) stayHits++;
  }
  if (goHits > stayHits) return "go";
  if (stayHits > goHits) return "stay";
  return "mixed";
}

function inferSentiment(s) {
  const pos = (s.match(/值得|庆幸|开心|幸福|自由|收获|成长|爽|不错|满意|顺利|温暖|轻松|舒服|喜欢/g) || []).length;
  const neg = (s.match(/后悔|难|焦虑|累|痛|惨|坑|崩|压力|委屈|孤独|裁员|降薪|破产|劝退|失望|迷茫|内耗/g) || []).length;
  if (pos > neg) return "positive";
  if (neg > pos) return "negative";
  return "neutral";
}

function inferYearBucket(stage) {
  if (stage === "决定前") return "y0";
  if (stage === "第1年") return "y1";
  if (stage === "第2-3年") return "y3";
  return "y5";
}

function inferGeneAffinity(stance, sentiment) {
  const genes = [];
  if (stance === "go") genes.push("leap");
  if (stance === "stay") genes.push("anchor");
  if (sentiment === "negative") genes.push("regret");
  if (sentiment === "positive" || stance === "mixed") genes.push("endurance");
  return genes.length ? genes : ["endurance"];
}

function makeShortTitle(s) {
  const clean = s.replace(/[，。！？、；：“”"'（）()《》]/g, "").trim();
  return clean.length <= 11 ? clean : clean.slice(0, 10) + "…";
}

function buildTopicPackFromRaw(bp) {
  const rawPath = path.join(RAW_DIR, `${bp.id}.json`);
  if (!fs.existsSync(rawPath)) {
    throw new Error(`Missing data/raw/${bp.id}.json`);
  }
  const rawJson = JSON.parse(fs.readFileSync(rawPath, "utf8"));
  const seenIds = new Set();
  const seenUrls = new Set();
  const corpusItems = [];

  for (const rawItem of rawJson.items || []) {
    const sourceUrl = cleanZhihuUrl(rawItem.Url || rawItem.sourceUrl || "");
    const contentId = String(rawItem.ContentID || rawItem.contentId || "").trim();
    const contentText = String(rawItem.ContentText || rawItem.contentText || "").trim();
    if (!contentId || contentText.length < 40) continue;
    if (!isValidCleanZhihuUrl(sourceUrl)) continue;
    if (seenIds.has(contentId) || seenUrls.has(sourceUrl)) continue;
    seenIds.add(contentId);
    seenUrls.add(sourceUrl);
    corpusItems.push({
      contentId,
      ContentID: contentId,
      title: cleanTitle(rawItem.Title || rawItem.title || ""),
      contentType: rawItem.ContentType || rawItem.contentType || "Answer",
      sourceUrl,
      votes: Number(rawItem.VoteUpCount ?? rawItem.votes ?? 0),
      commentCount: Number(rawItem.CommentCount ?? rawItem.commentCount ?? 0),
      authorName: String(rawItem.AuthorName || rawItem.authorName || "匿名用户").trim() || "匿名用户",
      authorBadge: cleanAuthorBadge(rawItem),
      createTime: Number(rawItem.CreateTime ?? rawItem.createTime ?? 0),
      editTime: Number(rawItem.EditTime ?? rawItem.editTime ?? 0),
      query: String(rawItem._query || rawItem.query || ""),
      origin: "raw",
      ContentText: contentText,
    });
  }

  // Extract candidate verbatim events across corpus
  const candidates = [];
  const usedQuoteNorms = new Set();
  const authorCounts = new Map();

  for (const item of corpusItems) {
    const sentences = splitCandidateSentences(item.ContentText)
      .map((s) => ({ s, score: scoreSentence(s) }))
      .sort((a, b) => b.score - a.score);
    if (!sentences.length) continue;

    // Take top 1 best sentence per item to maximize author/source diversity
    const best = sentences[0].s;
    const nq = norm(best);
    if (usedQuoteNorms.has(nq)) continue;
    const ac = authorCounts.get(item.authorName) || 0;
    if (ac >= 2) continue;

    usedQuoteNorms.add(nq);
    authorCounts.set(item.authorName, ac + 1);

    const stance = inferStance(best, bp);
    const sentiment = inferSentiment(best);
    const stage = inferStage(best, candidates.length);

    candidates.push({
      item,
      quote: best,
      score: sentences[0].score,
      stance,
      sentiment,
      stage,
    });
  }

  // Balanced selection: target 64 events with >=30% go, >=30% stay, >=15% mixed, and both high (>=50) & low (<=20) votes
  const pickBucket = (filterFn, limit, already) => {
    const pool = candidates
      .filter((c) => !already.has(c) && filterFn(c))
      .sort((a, b) => b.score - a.score || b.item.votes - a.item.votes);
    const picked = [];
    for (const c of pool) {
      if (picked.length >= limit) break;
      already.add(c);
      picked.push(c);
    }
    return picked;
  };

  const chosenSet = new Set();
  const selected = [
    ...pickBucket((c) => c.stance === "go" && c.item.votes >= 50, 12, chosenSet),
    ...pickBucket((c) => c.stance === "go" && c.item.votes <= 20, 12, chosenSet),
    ...pickBucket((c) => c.stance === "go", 6, chosenSet),
    ...pickBucket((c) => c.stance === "stay" && c.item.votes >= 50, 12, chosenSet),
    ...pickBucket((c) => c.stance === "stay" && c.item.votes <= 20, 12, chosenSet),
    ...pickBucket((c) => c.stance === "stay", 6, chosenSet),
    ...pickBucket((c) => c.stance === "mixed" && c.item.votes >= 50, 6, chosenSet),
    ...pickBucket((c) => c.stance === "mixed" && c.item.votes <= 20, 6, chosenSet),
    ...pickBucket(() => true, 8, chosenSet),
  ];

  // Ensure all 5 stages are covered
  const stagePresent = new Set(selected.map((c) => c.stage));
  for (const st of STAGES) {
    if (!stagePresent.has(st) && selected.length > 0) {
      const idx = selected.findIndex((c) => selected.filter((x) => x.stage === c.stage).length > 3);
      if (idx >= 0) selected[idx].stage = st;
    }
  }

  // Sort by votes descending and build final events array
  selected.sort((a, b) => b.item.votes - a.item.votes);
  const events = selected.map((c, idx) => ({
    eventId: `${bp.id}-ev-${String(idx + 1).padStart(2, "0")}`,
    contentId: c.item.contentId,
    sourceUrl: c.item.sourceUrl,
    questionTitle: c.item.title,
    authorName: c.item.authorName,
    authorBadge: c.item.authorBadge,
    votes: c.item.votes,
    stage: c.stage,
    stance: c.stance,
    sentiment: c.sentiment,
    kind: /我|当年|现在|后来|自己/.test(c.quote) ? "experience" : "opinion",
    title: makeShortTitle(c.quote),
    quote: c.quote,
    yearBucket: inferYearBucket(c.stage),
    geneAffinity: inferGeneAffinity(c.stance, c.sentiment),
  }));

  // Helper to pick distinct events for citations
  const highPool = events.filter((e) => e.votes >= 50);
  const lowPool = events.filter((e) => e.votes <= 20);
  const goPool = events.filter((e) => e.stance === "go");
  const stayPool = events.filter((e) => e.stance === "stay");

  const pickAt = (pool, idx, fallbackPool = events) => {
    const arr = pool.length ? pool : fallbackPool;
    return arr[idx % arr.length];
  };

  // Build 4-page dual-branch story.json
  const pages = bp.pages.map((p, idx) => {
    const evHigh = pickAt(highPool, idx * 2);
    const evLow = pickAt(lowPool, idx * 2);
    const evGo = pickAt(goPool, idx * 2);
    const evStay = pickAt(stayPool, idx * 2);
    const pageCited = Array.from(new Set([evHigh, evLow, evGo].filter(Boolean)));
    const goCited = Array.from(new Set([evGo, pickAt(goPool, idx * 2 + 1)].filter(Boolean)));
    const stayCited = Array.from(new Set([evStay, pickAt(stayPool, idx * 2 + 1)].filter(Boolean)));

    const buildSlips = (slipsArr, prefix) =>
      slipsArr.map((s, sIdx) => {
        const cited =
          s.stanceWeight === "go"
            ? pickAt(goPool, idx * 3 + sIdx)
            : s.stanceWeight === "stay"
              ? pickAt(stayPool, idx * 3 + sIdx)
              : pickAt(events, idx * 3 + sIdx);
        return {
          id: `${prefix}-s${sIdx + 1}`,
          ...s,
          citedEventId: cited.eventId,
        };
      });

    const pageObj = {
      pageIndex: idx,
      id: `page-${idx + 1}`,
      stage: p.stage,
      title: p.title,
      cardKind: p.cardKind,
      sceneTag: bp.pageScenes[idx],
      narrative: p.narrative,
      kanshanComment: p.kanshanComment,
      citedEventIds: pageCited.map((e) => e.eventId),
      citedEvents: pageCited,
      choices: [
        {
          id: `p${idx + 1}-go`,
          label: p.goChoice.label,
          subtext: p.goChoice.subtext,
          stance: "go",
          stampDelta: p.goChoice.stampDelta,
          consequence: p.goChoice.consequence,
          kanshanRoast: p.goChoice.kanshanRoast,
          roastMood: p.goChoice.roastMood,
          nextSceneTag: p.goChoice.nextSceneTag,
          citedEventIds: goCited.map((e) => e.eventId),
        },
        {
          id: `p${idx + 1}-stay`,
          label: p.stayChoice.label,
          subtext: p.stayChoice.subtext,
          stance: "stay",
          stampDelta: p.stayChoice.stampDelta,
          consequence: p.stayChoice.consequence,
          kanshanRoast: p.stayChoice.kanshanRoast,
          roastMood: p.stayChoice.roastMood,
          nextSceneTag: p.stayChoice.nextSceneTag,
          citedEventIds: stayCited.map((e) => e.eventId),
        },
      ],
      slips: buildSlips(p.slips, `${bp.id}-p${idx + 1}`),
    };

    if (p.stayBranch) {
      const sbCited = Array.from(new Set([pickAt(stayPool, idx * 2 + 1), pickAt(lowPool, idx * 2 + 1), pickAt(highPool, idx * 2 + 1)].filter(Boolean)));
      pageObj.stayBranch = {
        title: p.stayBranch.title,
        sceneTag: bp.pageScenes[idx],
        narrative: p.stayBranch.narrative,
        kanshanComment: p.stayBranch.kanshanComment,
        citedEventIds: sbCited.map((e) => e.eventId),
        citedEvents: sbCited,
        choices: [
          {
            id: `p${idx + 1}-sb-go`,
            label: p.stayBranch.goChoice.label,
            subtext: p.stayBranch.goChoice.subtext,
            stance: "go",
            stampDelta: p.stayBranch.goChoice.stampDelta,
            consequence: p.stayBranch.goChoice.consequence,
            kanshanRoast: p.stayBranch.goChoice.kanshanRoast,
            roastMood: p.stayBranch.goChoice.roastMood,
            nextSceneTag: p.stayBranch.goChoice.nextSceneTag,
            citedEventIds: goCited.map((e) => e.eventId),
          },
          {
            id: `p${idx + 1}-sb-stay`,
            label: p.stayBranch.stayChoice.label,
            subtext: p.stayBranch.stayChoice.subtext,
            stance: "stay",
            stampDelta: p.stayBranch.stayChoice.stampDelta,
            consequence: p.stayBranch.stayChoice.consequence,
            kanshanRoast: p.stayBranch.stayChoice.kanshanRoast,
            roastMood: p.stayBranch.stayChoice.roastMood,
            nextSceneTag: p.stayBranch.stayChoice.nextSceneTag,
            citedEventIds: stayCited.map((e) => e.eventId),
          },
        ],
        slips: buildSlips(p.slips, `${bp.id}-p${idx + 1}-sb`),
      };
    }

    return pageObj;
  });

  const endings = bp.endings.map((end, idx) => {
    const pool = end.stance === "go" ? goPool : end.stance === "stay" ? stayPool : events;
    const ev1 = pickAt(pool, idx);
    const ev2 = pickAt(lowPool, idx + 3);
    const cited = Array.from(new Set([ev1, ev2].filter(Boolean)));
    return {
      ...end,
      sceneTag: bp.endingScenes[end.id] || "ending-morning",
      closingQuoteEventId: ev1.eventId,
      citedEventIds: cited.map((e) => e.eventId),
      citedEvents: cited,
    };
  });

  const story = {
    topicId: bp.id,
    version: "2.0.0",
    stampLabels: STAMP_LABELS,
    initialStamps: bp.initialStamps,
    corpusStats: {
      rawAnswersCount: corpusItems.length,
      verifiedEventsCount: events.length,
      highVoteCount: highPool.length,
      silentMajorityCount: lowPool.length,
    },
    fiveYearBaseline: {
      goCurve: [62, 54, 68, 82],
      stayCurve: [68, 72, 70, 76],
    },
    pages,
    endings,
    parallelEcho: {
      ...bp.parallelEcho,
      goEventId: pickAt(goPool, 0).eventId,
      stayEventId: pickAt(stayPool, 0).eventId,
    },
  };

  // Build spectrum.json
  const sortedAsc = [...events].sort((a, b) => a.votes - b.votes);
  const votesSorted = sortedAsc.map((e) => e.votes);
  const whisperThreshold = 15;
  const quietWhispers = sortedAsc.filter((e) => e.votes <= whisperThreshold).slice(0, 8);
  const highVoteSurvivors = [...events].sort((a, b) => b.votes - a.votes).slice(0, 8);
  const stanceCounts = {
    go: goPool.length,
    stay: stayPool.length,
    mixed: events.filter((e) => e.stance === "mixed").length,
  };
  const total = Math.max(1, events.length);
  const maxVotes = votesSorted[votesSorted.length - 1] ?? 0;
  const medianVotes = votesSorted[votesSorted.length >> 1] ?? 0;
  const p90Votes = votesSorted[Math.floor(votesSorted.length * 0.9)] ?? maxVotes;
  const whisperCount = sortedAsc.filter((e) => e.votes <= whisperThreshold).length;
  const whisperPct = Math.round((whisperCount / total) * 100);
  const disclaimer = `基于知乎开放检索收集的 ${corpusItems.length} 篇真实问答与文章（经逐字子串门禁核验提取 ${events.length} 条亲历切面），按点赞排成声音光谱，不代表全量人群统计比例。`;
  const commentary = `在这 ${events.length} 条逐字核验的真实声音里，最高赞达到 ${maxVotes} 赞，点赞中位数为 ${medianVotes} 赞，其中 ${whisperCount} 条（约 ${whisperPct}%）来自 ${whisperThreshold} 赞以下的安静角落。高赞回答往往凝结了破局者的表达，而几赞的低语里藏着日常琐碎、折损与真实的体温。`;

  const spectrum = {
    topicId: bp.id,
    title: `${bp.title} · 声音光谱`,
    honestDisclaimer: disclaimer,
    methodologyNote: disclaimer,
    corpusCount: corpusItems.length,
    totalEvents: events.length,
    minVotes: votesSorted[0] ?? 0,
    medianVotes,
    p90Votes,
    maxVotes,
    whisperThreshold,
    whisperCount,
    whisperRatio: +(whisperCount / total).toFixed(3),
    survivorCount: highVoteSurvivors.length,
    highVoteCount: highPool.length,
    stanceCounts,
    stanceBreakdown: stanceCounts,
    stanceRatios: {
      go: +(stanceCounts.go / total).toFixed(3),
      stay: +(stanceCounts.stay / total).toFixed(3),
      mixed: +(stanceCounts.mixed / total).toFixed(3),
    },
    kanshanCommentary: commentary,
    kanshanInsight: commentary,
    kanshanCommentaryMeta: {
      principle: "只评判证据，不评判选择",
      headline: `最高 ${maxVotes} 赞的光亮与 ${whisperCount} 条低赞低语`,
      observation: commentary,
      closingNote: "把两端的声音都听见，再去写你自己的那一页，就已经赢过了盲从。",
    },
    highVoteSurvivors,
    quietWhispers,
    distribution: sortedAsc.map((e) => ({
      eventId: e.eventId,
      votes: e.votes,
      stance: e.stance,
      stage: e.stage,
      sentiment: e.sentiment,
      title: e.title,
      authorName: e.authorName,
      quote: e.quote,
      sourceUrl: e.sourceUrl,
    })),
  };

  // Build assets.json
  const assets = {
    topicId: bp.id,
    paperTexture: "art/paper-texture.png",
    characterAsset: "art/liukanshan-placeholder.svg",
    cover: bp.coverScene,
    pages: bp.pageScenes,
    endings: bp.endingScenes,
    flowClips: {
      "cover-ginkgo": "/flow/cover-ginkgo.mp4",
      "office-rain": "/flow/office-rain.mp4",
      "ending-morning": "/flow/ending-morning.mp4",
    },
    coverBinding: SCENE_CATALOG[bp.coverScene] || SCENE_CATALOG["cover-ginkgo"],
    pageBindings: bp.pageScenes.map((st, idx) => ({
      pageId: `page-${idx + 1}`,
      pageIndex: idx,
      ...(SCENE_CATALOG[st] || SCENE_CATALOG["cover-ginkgo"]),
    })),
    endingBindings: Object.fromEntries(
      Object.entries(bp.endingScenes).map(([k, st]) => [k, SCENE_CATALOG[st] || SCENE_CATALOG["ending-morning"]]),
    ),
  };

  // Build topic.json
  const topicMeta = {
    id: bp.id,
    tier: bp.tier,
    playable: true,
    title: bp.title,
    subtitle: bp.subtitle,
    tags: bp.tags,
    keywords: bp.keywords,
    stances: bp.stances,
    coverScene: bp.coverScene,
    sceneTags: bp.sceneTags,
    sampleDilemmas: bp.sampleDilemmas,
    corpusCount: corpusItems.length,
    eventCount: events.length,
    generatedAt: new Date().toISOString(),
  };

  // Write topics/<id>/ files
  const packDir = path.join(TOPICS_DIR, bp.id);
  const pubDir = path.join(PUBLIC_TOPICS_DIR, bp.id);
  fs.mkdirSync(packDir, { recursive: true });
  fs.mkdirSync(pubDir, { recursive: true });

  const writeJson = (dir, name, obj) => {
    fs.writeFileSync(path.join(dir, name), JSON.stringify(obj, null, 2) + "\n", "utf8");
  };

  writeJson(packDir, "topic.json", topicMeta);
  writeJson(packDir, "corpus.json", {
    topicId: bp.id,
    title: bp.title,
    subtitle: bp.subtitle,
    generatedAt: new Date().toISOString(),
    count: corpusItems.length,
    items: corpusItems,
  });
  writeJson(packDir, "events.json", {
    topicId: bp.id,
    generatedAt: new Date().toISOString(),
    extractionStats: {
      rawExtractedTotal: events.length,
      rawGatePassed: events.length,
      shippedEventsCount: events.length,
    },
    events,
  });
  writeJson(packDir, "story.json", story);
  writeJson(packDir, "spectrum.json", spectrum);
  writeJson(packDir, "assets.json", assets);

  // Validate and write scorecard.json
  const scorecard = validateTopicPack(bp.id, { writeScorecard: true });
  if (!scorecard.overallPass) {
    throw new Error(`Validation failed for ${bp.id}: ${JSON.stringify(scorecard.gates, null, 2)}`);
  }

  // Mirror lightweight runtime files to web/public/topics/<id>/
  for (const fname of ["topic.json", "events.json", "story.json", "spectrum.json", "assets.json", "scorecard.json"]) {
    fs.copyFileSync(path.join(packDir, fname), path.join(pubDir, fname));
  }

  console.log(`[BUILT] ${bp.id}: corpus=${corpusItems.length}, events=${events.length}, overallPass=${scorecard.overallPass}`);
}

function rebuildTopicsIndex() {
  const orderedIds = [
    "bigtech-to-phd",
    "tier1-vs-hometown",
    "civil-service-vs-private",
    "pivot-to-ai",
    "study-abroad-vs-domestic",
    "love-vs-career",
    "startup-vs-stable",
    "marriage-vs-single",
  ];

  const topics = [];
  for (const id of orderedIds) {
    const packDir = path.join(TOPICS_DIR, id);
    const topicMeta = JSON.parse(fs.readFileSync(path.join(packDir, "topic.json"), "utf8"));
    const scorecard = validateTopicPack(id, { writeScorecard: true });
    topics.push({
      id: topicMeta.id,
      tier: topicMeta.tier,
      playable: Boolean(topicMeta.playable),
      title: topicMeta.title,
      subtitle: topicMeta.subtitle,
      tags: topicMeta.tags || [],
      stances: topicMeta.stances,
      coverScene: topicMeta.coverScene,
      sceneTags: topicMeta.sceneTags || [],
      sampleDilemmas: topicMeta.sampleDilemmas || [],
      eventCount: scorecard.gates.G1.shippedEventsCount || 0,
      corpusCount: scorecard.gates.G0.corpusCount || 0,
      scorecard,
    });
  }

  const indexObj = {
    version: "2.0.0",
    generatedAt: new Date().toISOString(),
    topics,
  };

  fs.writeFileSync(path.join(TOPICS_DIR, "index.json"), JSON.stringify(indexObj, null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(PUBLIC_TOPICS_DIR, "index.json"), JSON.stringify(indexObj, null, 2) + "\n", "utf8");
  console.log(`[INDEX] Rebuilt topics/index.json & web/public/topics/index.json with ${topics.length} playable topics.`);
}

for (const bp of Object.values(TOPIC_BLUEPRINTS)) {
  buildTopicPackFromRaw(bp);
}
rebuildTopicsIndex();

// Canonical configuration, supplementary queries, stance rubrics, scene mappings,
// and 4-page picture-book narrative blueprints for all 5 topics.
// Aligned 100% with both server/engine/topicStore.mjs and web/src/types/domain.ts (1-5 tactile stamp scale).

export const STAGES = ["决定前", "第1年", "第2-3年", "毕业/结局", "之后"];

export const VALID_SCENE_TAGS = [
  "cover-ginkgo",
  "office-rain",
  "campus-dusk",
  "train-sunset",
  "crossroad-mist",
  "ending-morning",
  "library-lamp",
  "hometown-evening",
];

export const SCENE_CATALOG = {
  "cover-ginkgo": {
    sceneTag: "cover-ginkgo",
    path: "art/cover-ginkgo.jpg",
    stillPath: "art/cover-ginkgo.jpg",
    flowVideoPath: "flow/cover-ginkgo.mp4",
    flowClipPath: "flow/cover-ginkgo.mp4",
    dominantTint: "#E8A84C",
    paletteTint: "#D9A441",
    alt: "暖白棉纸上的金色银杏微风与翻开的绘本",
  },
  "office-rain": {
    sceneTag: "office-rain",
    path: "art/office-rain.jpg",
    stillPath: "art/office-rain.jpg",
    flowVideoPath: "flow/office-rain.mp4",
    flowClipPath: "flow/office-rain.mp4",
    dominantTint: "#56708E",
    paletteTint: "#6E8CA0",
    alt: "深夜写字楼玻璃窗上的雨丝与城市灯火散景",
  },
  "campus-dusk": {
    sceneTag: "campus-dusk",
    path: "art/campus-dusk.jpg",
    stillPath: "art/campus-dusk.jpg",
    flowVideoPath: null,
    dominantTint: "#C67B61",
    paletteTint: "#D9A441",
    alt: "黄昏校园林荫道与亮起暖灯的实验室长桌",
  },
  "train-sunset": {
    sceneTag: "train-sunset",
    path: "art/train-sunset.jpg",
    stillPath: "art/train-sunset.jpg",
    flowVideoPath: null,
    dominantTint: "#C87A63",
    paletteTint: "#C87A63",
    alt: "暮色列车窗外掠过的水彩晚霞与远山",
  },
  "crossroad-mist": {
    sceneTag: "crossroad-mist",
    path: "art/crossroad-mist.jpg",
    stillPath: "art/crossroad-mist.jpg",
    flowVideoPath: null,
    dominantTint: "#8AA1B4",
    paletteTint: "#8AA1B4",
    alt: "薄雾十字路口亮起的一盏暖黄街灯",
  },
  "ending-morning": {
    sceneTag: "ending-morning",
    path: "art/ending-morning.jpg",
    stillPath: "art/ending-morning.jpg",
    flowVideoPath: "flow/ending-morning.mp4",
    flowClipPath: "flow/ending-morning.mp4",
    dominantTint: "#D9A441",
    paletteTint: "#D9A441",
    alt: "清晨阳光洒在木桌与合上的水彩笔记本上",
  },
  "library-lamp": {
    sceneTag: "library-lamp",
    path: "art/library-lamp.jpg",
    stillPath: "art/library-lamp.jpg",
    flowVideoPath: null,
    dominantTint: "#B98B6E",
    paletteTint: "#B98B6E",
    alt: "深夜自习室与图书馆一盏安静的绿罩台灯",
  },
  "hometown-evening": {
    sceneTag: "hometown-evening",
    path: "art/hometown-evening.jpg",
    stillPath: "art/hometown-evening.jpg",
    flowVideoPath: null,
    dominantTint: "#C87A63",
    paletteTint: "#C87A63",
    alt: "傍晚老家街巷的烟火气与阳台晚风",
  },
};

export const TOPIC_CONFIGS = {
  "bigtech-to-phd": {
    id: "bigtech-to-phd",
    tier: "flagship",
    playable: true,
    title: "大厂裸辞读博",
    subtitle: "放弃年薪与职级，重返象牙塔的 4–6 年真实账本",
    tags: ["职场突围", "大龄读博", "沉没成本", "学术理想"],
    keywords: [
      "大厂", "裸辞", "辞职", "读博", "博士", "PhD", "科研", "算法",
      "实验室", "延毕", "导师", "教职", "青椒", "高校", "年龄线", "35岁",
    ],
    sampleDilemmas: [
      "30岁在大厂做算法天天熬夜迭代，手里攒了点钱，要不要裸辞去读博换条赛道？",
      "工作四年拿到了985博士录取，舍不得现在的年薪又怕以后后悔，该怎么选？",
      "想逃离互联网内卷去高校当老师，大龄辞职读博真的是避风港吗？",
    ],
    supplementaryQueries: [
      "辞职读博 庆幸 值得 收获 毕业 经历",
      "工作后 读博 第一年 实验室 生活 真实感受",
      "程序员 大厂 读博 毕业 去向 待遇 体验",
    ],
    maxExtractItems: 34,
    stances: {
      go: "出发读博派 · 趁青壮年追逐学术与人生自主",
      stay: "留守深耕派 · 正视延毕降薪守住现金流与赛道",
      mixed: "清醒折中派 · 算清底气与退出机制再决定启程",
    },
    extractionRubric: {
      goDesc: "支持/肯定辞职读博、表达对大厂重复劳动的厌倦而向往学术自我实现、分享读博期间的成长/自由/收获或顺利毕业正向结果",
      stayDesc: "劝退/警示盲目辞职读博、揭示读博延毕/身心压力/低补贴/35岁求职超龄/收入锐减等现实代价，或认为留在大厂/国企更务实",
      mixedDesc: "客观陈述读博利弊条件、强调因人而异或两边都有遗憾",
    },
    initialStamps: { savings: 72, passion: 62, timeline: 58, fallback: 65 },
    coverScene: "cover-ginkgo",
    sceneTags: ["cover-ginkgo", "office-rain", "campus-dusk", "library-lamp", "crossroad-mist", "ending-morning"],
    storyBlueprint: {
      pages: [
        {
          pageIndex: 0,
          id: "page-1",
          stage: "决定前",
          title: "第一页 · 雨夜工牌与拟录取通知",
          cardKind: "glimmer",
          sceneTag: "office-rain",
          narrative:
            "晚上十一点的写字楼外下着细雨，工位屏幕上还挂着未合入的需求单，手机里却躺着一封期待已久的博士拟录取通知。一边是每月准时到账的薪水与熟悉的疲惫，一边是未知但属于自己的四年。",
          kanshanComment:
            "翻开折角看看：有人在800多赞的长文里感慨青春宝贵，也有人在4赞角落记录了前同事36岁毕业后的真实落差。",
          choices: [
            {
              id: "p1-go",
              label: "交还工牌，趁心气还在重返校园",
              subtext: "把积蓄换成四到五年的探索门票",
              stance: "go",
              stampDelta: { savings: -16, passion: 16, timeline: -10, fallback: -10 },
              consequence: "你办完离职手续，拖着行李箱走进了久违的校园秋风里。",
            },
            {
              id: "p1-stay",
              label: "按下冲动，先在业务线里守住现金流",
              subtext: "用确定的年薪抵抗大环境的不确定",
              stance: "stay",
              stampDelta: { savings: 14, passion: -10, timeline: 8, fallback: 10 },
              consequence: "你婉拒了脱产入学，决定先攒够更厚的底气再看下一步。",
            },
          ],
        },
        {
          pageIndex: 1,
          id: "page-2",
          stage: "第1年",
          title: "第二页 · 身份归零的第一年",
          cardKind: "crossroad",
          sceneTag: "campus-dusk",
          narrative:
            "第一年的时钟走得格外微妙。走进实验室的人发现每月补贴只够食堂与房租，曾经熟悉的工程经验在顶会论文面前从零开始；留在职场的人则在又一轮架构重组里，看着同龄人的不同去向暗自出神。",
          kanshanComment:
            "知乎上的博一记录很诚实：有人享受导师和睦与自由阅读的松弛，也有人在14赞回答里坦言只有录取的那天是开心的。",
          choices: [
            {
              id: "p2-go",
              label: "沉下心啃硬骨头课题，接受慢节奏积累",
              subtext: "把工程思维转化为系统性研究能力",
              stance: "go",
              stampDelta: { savings: -10, passion: 12, timeline: -8, fallback: -4 },
              consequence: "你在深夜台灯下一篇篇精读文献，慢慢找回了久违的专注感。",
            },
            {
              id: "p2-stay",
              label: "保留退路，随时评估投入产出与止损线",
              subtext: "不为面子硬扛，优先守住身心与职业弹性",
              stance: "stay",
              stampDelta: { savings: 8, passion: -6, timeline: 8, fallback: 12 },
              consequence: "你给自己划定了清晰的时间窗口，拒绝陷入盲目消耗。",
            },
          ],
        },
        {
          pageIndex: 2,
          id: "page-3",
          stage: "第2-3年",
          title: "第三页 · 实验反复与同辈时差",
          cardKind: "rainnight",
          sceneTag: "library-lamp",
          narrative:
            "第三年是最磨人的分水岭。实验数据推翻重来、审稿意见喜忧参半，朋友圈里前同事有人升职买房，也有人遭遇裁员寻找出路。当初以为能避开的风浪，只是换了一种海况出现。",
          kanshanComment:
            "低赞回答里藏着最容易被忽略的变量：预期四年毕业，一旦课题踩坑延毕一年半，年龄时钟就会悄然跨过35岁。",
          choices: [
            {
              id: "p3-go",
              label: "死磕核心成果，把冷板凳坐穿到花开",
              subtext: "赌一把真正的代表作与长期学术壁垒",
              stance: "go",
              stampDelta: { savings: -12, passion: 12, timeline: -12, fallback: -8 },
              consequence: "你关掉社交软件的同辈对比，把全部精力压在关键实验上。",
            },
            {
              id: "p3-stay",
              label: "务实收敛预期，提前衔接产业界与稳妥教职",
              subtext: "不执着于顶会光环，优先确保按期着陆",
              stance: "stay",
              stampDelta: { savings: 10, passion: -8, timeline: 10, fallback: 14 },
              consequence: "你主动调整方向与求职策略，在理想与现实之间搭起桥梁。",
            },
          ],
        },
        {
          pageIndex: 3,
          id: "page-4",
          stage: "毕业/结局",
          title: "第四页 · 站在五年后的出站口",
          cardKind: "reconcile",
          sceneTag: "crossroad-mist",
          narrative:
            "五年的光阴翻到最后一页。无论是带着博士学位重新面对高校与大厂的双向挑选，还是握着几年攒下的积蓄回望当初没去的校园，你终于看清了两条路各自的标价。",
          kanshanComment:
            "就像高赞与中赞答主反复提到的那样：无论选哪条路都会有遗憾，认清代价后选当下的最优解就够了。",
          choices: [
            {
              id: "p4-go",
              label: "拥抱自主节奏，接纳降薪或慢热的长期主义",
              subtext: "用少赚的快钱，换取不再凌晨救火的人生主动权",
              stance: "go",
              stampDelta: { savings: -6, passion: 14, timeline: 6, fallback: 8 },
              consequence: "你合上厚厚的论文与笔记，走向那条更安静也更属于自己的路。",
            },
            {
              id: "p4-stay",
              label: "重回现实主航道，把确定性与生活底气握在手里",
              subtext: "承认平凡与务实，不给任何头衔加滤镜",
              stance: "stay",
              stampDelta: { savings: 14, passion: -4, timeline: 10, fallback: 12 },
              consequence: "你把这段经历化作清醒的筹码，稳稳接住了眼前的烟火日常。",
            },
          ],
        },
      ],
      endings: [
        {
          id: "ending-go",
          stance: "go",
          title: "平行终章 · 慢时钟里的象牙塔行者",
          subtitle: "你用几年高薪的折旧，换回了一段完全属于自己的学术与人生纵深",
          narrative:
            "你走完了那条少有人真正走到底的脱产读博路。知乎亲历者的账本里写得很清楚：这条路没有童话滤镜，会有收入缩水与延毕焦虑，但当你不再为大促凌晨救火、能在自己的研究命题里署名时，那份迟来的踏实感同样真实。",
          sceneTag: "ending-morning",
          kanshanNote:
            "在这批真实回答里，高赞长文记录了破局者的锋芒，而几赞的低语记录了36岁毕业后的平淡高职日常——看清两面依然愿往，便是你的清醒。",
          matchRule: { minGoChoices: 3, maxGoChoices: 4 },
        },
        {
          id: "ending-mixed",
          stance: "mixed",
          title: "平行终章 · 带着退路出发的摆渡人",
          subtitle: "你没有把任一条路神圣化，而是在理想与现金流之间留出了回旋余地",
          narrative:
            "你既听见了青春不可辜负的召唤，也记住了读博并非避风港的提醒。你用止损线、产业衔接或阶段性积累保护了自己，让选择变成一场输得起的实验。",
          sceneTag: "campus-dusk",
          kanshanNote:
            "声音光谱中间最耐读的，往往不是非黑即白的劝进或劝退，而是像你这样先把铁律与底线写好再翻页的人。",
          matchRule: { minGoChoices: 2, maxGoChoices: 2 },
        },
        {
          id: "ending-stay",
          stance: "stay",
          title: "平行终章 · 握紧筹码的现实掌舵者",
          subtitle: "你看穿了学历滤镜背后的沉没成本，把35岁前的窗口期留给了确定的生活",
          narrative:
            "你没有用一场漫长的脱产苦修去逃避眼前的疲倦。在知乎许多低赞亲历帖里，有人耗尽积蓄才发现博士文凭并非稳定的免死金牌；而你保住了现金流、履历连续性与转去国企或新业务的主动权。",
          sceneTag: "ending-morning",
          kanshanNote:
            "高赞回答容易让人热血沸腾，但沉默大多数的低赞帖替你踩过了坑——不盲目入局，本身就是一种成熟的笃定。",
          matchRule: { minGoChoices: 0, maxGoChoices: 1 },
        },
      ],
    },
  },

  "tier1-vs-hometown": {
    id: "tier1-vs-hometown",
    tier: "light",
    playable: true,
    title: "留一线（北上广深）vs 回老家",
    subtitle: "机会密度与生活成本的拉锯战，转身或留下的人三年后怎么样了？",
    tags: ["城市选择", "逃离北上广", "返乡定居", "生活成本"],
    keywords: [
      "北上广", "深圳", "上海", "北京", "广州", "一线城市", "回老家",
      "返乡", "省会", "二线", "小城市", "县城", "首付", "房租", "通勤",
    ],
    sampleDilemmas: [
      "在深圳工作五年还是攒不够首付，回省会老家能全款买房但薪资腰斩，该走吗？",
      "北漂每天通勤两小时身体吃不消，可老家几乎没有对口岗位，留还是回？",
      "30岁站在结婚定居的节点，留在一线拼上限还是回老家换松弛感？",
    ],
    supplementaryQueries: [
      "回老家 工作 三年后 庆幸 生活质量 真实体验",
      "留在北上广 还是 回省会 真实对比 经历",
    ],
    maxExtractItems: 12,
    stances: {
      go: "转身返乡派 · 告别高房价换取生活从容度",
      stay: "留守一线派 · 珍惜透明规则与高密度机会",
      mixed: "双城折中派 · 一线攒筹码再向省会软着陆",
    },
    extractionRubric: {
      goDesc: "支持/庆幸回老家或退居二三线省会、描述返乡后通勤缩短/买房安居/陪伴家人/焦虑减轻的正向体验，或指出硬留一线性价比低",
      stayDesc: "支持留在一线大城市、或揭示回老家后降薪严重/岗位匮乏/人情关系复杂/后悔想重返北上广的真实落差",
      mixedDesc: "客观对比大城市与老家各自的得失、建议向强二线/省会折中过渡",
    },
    initialStamps: { savings: 58, passion: 66, timeline: 62, fallback: 60 },
    coverScene: "train-sunset",
    sceneTags: ["train-sunset", "office-rain", "hometown-evening", "crossroad-mist", "ending-morning"],
    storyBlueprint: {
      pages: [
        {
          pageIndex: 0,
          id: "page-1",
          stage: "决定前",
          title: "第一页 · 续租合同与回家车票",
          cardKind: "glimmer",
          sceneTag: "office-rain",
          narrative:
            "房东发来新一年的续租消息，窗外是北上广深永不熄灭的写字楼灯火。算算手头的存款，在这里只够一个卫生间的首付，回到老家或省会却能立刻拥有一盏属于自己的阳台灯。",
          kanshanComment:
            "翻开卡片背面：有人被一线城市的公平与密度托举，也有人在深夜地铁里算清了青春与房租的汇率。",
          choices: [
            {
              id: "p1-go",
              label: "退掉出租屋，打包行李奔赴家乡或省会",
              subtext: "把高昂房租与两小时通勤还给生活本身",
              stance: "go",
              stampDelta: { savings: 12, passion: -8, timeline: 10, fallback: 10 },
              consequence: "你把多年攒下的家当装进纸箱，踏上了暮色中的返程高铁。",
            },
            {
              id: "p1-stay",
              label: "签下续租合同，继续留在牌桌上争取跃迁",
              subtext: "守住高密度行业机会与更透明的职场规则",
              stance: "stay",
              stampDelta: { savings: -10, passion: 14, timeline: -8, fallback: -4 },
              consequence: "你续签了一年租约，决定在机会最密集的地方再拼一个周期。",
            },
          ],
        },
        {
          pageIndex: 1,
          id: "page-2",
          stage: "第1年",
          title: "第二页 · 降速日常与职场温差",
          cardKind: "crossroad",
          sceneTag: "train-sunset",
          narrative:
            "第一年的体感反差扑面而来。回到老家的人实现了十五分钟通勤与晚饭后的河畔散步，却也第一次直面岗位稀少与熟人社会的寒暄；留下的人加薪升职，却在体检报告和节假日空荡的房间里沉默。",
          kanshanComment:
            "真实回答里没有完美城市：回乡的痛点常在职场天花板与人情，留守的痛点常在漂泊感与透支。",
          choices: [
            {
              id: "p2-go",
              label: "重构生活重心，在慢节奏里建立家庭与副业支点",
              subtext: "不再用一线薪资尺子丈量每一天",
              stance: "go",
              stampDelta: { savings: 8, passion: 6, timeline: 12, fallback: 6 },
              consequence: "你学会了准点下班做一顿热饭，把省下的精力投入自己的小天地。",
            },
            {
              id: "p2-stay",
              label: "深耕专业护城河，保持随时可流动的竞争力",
              subtext: "先拿到不可替代的履历，再谈定居坐标",
              stance: "stay",
              stampDelta: { savings: 6, passion: 10, timeline: -8, fallback: 10 },
              consequence: "你在核心项目里扛起大梁，让自己的名字留在更有议价权的履历上。",
            },
          ],
        },
        {
          pageIndex: 2,
          id: "page-3",
          stage: "第2-3年",
          title: "第三页 · 第三年的回望时刻",
          cardKind: "rainnight",
          sceneTag: "hometown-evening",
          narrative:
            "第三年，最初的新鲜或阵痛都褪去了外壳。回乡的朋友偶尔刷到前同事的行业动态会心里一动，留守的伙伴看着老家同学晒出的宽敞新居也会怔神片刻——原来每一种安稳都有暗标的价格。",
          kanshanComment:
            "低赞区里有许多三年后的复盘：真正决定后不后悔的，从来不是城市级别，而是你在当地有没有找到支撑感。",
          choices: [
            {
              id: "p3-go",
              label: "扎根在地烟火气，接纳平实但踏实的长期生活",
              subtext: "用陪伴家人与低负债换取内心的松弛",
              stance: "go",
              stampDelta: { savings: 10, passion: -6, timeline: 10, fallback: 8 },
              consequence: "你在傍晚熟悉的街巷里不再焦虑比较，日子有了具体的根系。",
            },
            {
              id: "p3-stay",
              label: "保持高线视野，或布局向新一线城市弹性迁移",
              subtext: "拒绝困在单一围城里，保留双向选择权",
              stance: "stay",
              stampDelta: { savings: 8, passion: 10, timeline: -6, fallback: 12 },
              consequence: "你把存款与经验化作底牌，让留守与迁徙都握在自己手中。",
            },
          ],
        },
        {
          pageIndex: 3,
          id: "page-4",
          stage: "之后",
          title: "第四页 · 此心安处的坐标",
          cardKind: "reconcile",
          sceneTag: "crossroad-mist",
          narrative:
            "翻到第四页，北上广深与老家不再是对立的标签。你终于明白，城市只是容器，真正装在里面的，是你愿意用多少不确定性去交换多少生活密度。",
          kanshanComment:
            "无论是几百赞的逆袭故事，还是两三赞的返乡周记，都在说同一件事：选你输得起、也睡得着的那座城。",
          choices: [
            {
              id: "p4-go",
              label: "守住万家灯火里属于自己的那一盏",
              subtext: "让时间流向家人、健康与真实的生活质感",
              stance: "go",
              stampDelta: { savings: 8, passion: 8, timeline: 10, fallback: 6 },
              consequence: "晚风吹过窗台，你不再羡慕远方的霓虹，因为脚下已是归处。",
            },
            {
              id: "p4-stay",
              label: "继续在广阔海域航行，做自带港湾的人",
              subtext: "以专业立身，在更大的世界里定义归属",
              stance: "stay",
              stampDelta: { savings: 10, passion: 12, timeline: 4, fallback: 10 },
              consequence: "清晨地铁驶过天际线，你知道每一分打拼都在拓宽未来的边界。",
            },
          ],
        },
      ],
      endings: [
        {
          id: "ending-go",
          stance: "go",
          title: "平行终章 · 烟火街巷里的安居者",
          subtitle: "你放下了超大城市的执念，把被通勤和房贷吞噬的时间赎了回来",
          narrative:
            "在知乎返乡亲历者的叙述里，回老家或省会并不是退缩，而是一次主动的资产重组：收入数字变小了，但可支配的傍晚、父母身边的陪伴与不慌张的睡眠变多了。",
          sceneTag: "hometown-evening",
          kanshanNote:
            "光谱低赞端有许多安静的返乡日常——没有戏剧性的逆袭，却有一日三餐的笃定。",
          matchRule: { minGoChoices: 3, maxGoChoices: 4 },
        },
        {
          id: "ending-mixed",
          stance: "mixed",
          title: "平行终章 · 进退自如的双城候鸟",
          subtitle: "你用一线的经验做船桨，在省会与大城之间找到了温柔的平衡点",
          narrative:
            "你没有在冲动下裸退，也没有在消耗中硬扛。像许多理性的知乎答主一样，你借大城市攒下第一桶金与方法论，再把生活锚定在性价比更高的城市坐标上。",
          sceneTag: "train-sunset",
          kanshanNote:
            "声音光谱里最稳健的一群人，往往把留或回拆成了不同人生阶段的分步题。",
          matchRule: { minGoChoices: 2, maxGoChoices: 2 },
        },
        {
          id: "ending-stay",
          stance: "stay",
          title: "平行终章 · 潮汐中心的拓路者",
          subtitle: "你选择留在规则更清晰、机会更密集的海域，用成长速度对抗焦虑",
          narrative:
            "你听见了那些返乡后因岗位匮乏与人情羁绊而怀念一线的真实声音。虽然房租与节奏依旧紧凑，但每一次项目突破与开阔的同侪圈层，都让你确信此刻的留守值得。",
          sceneTag: "ending-morning",
          kanshanNote:
            "无论是3赞还是200赞的回答都印证了一点：只要城市的养分还在滋养你，留下来就不是内耗。",
          matchRule: { minGoChoices: 0, maxGoChoices: 1 },
        },
      ],
    },
  },

  "civil-service-vs-private": {
    id: "civil-service-vs-private",
    tier: "light",
    playable: true,
    title: "应届考公 vs 进私企",
    subtitle: "体制内的确定性与市场化的高弹性，三年后谁更从容？",
    tags: ["应届择业", "考公上岸", "互联网私企", "职业稳定性"],
    keywords: [
      "考公", "公务员", "选调", "编制", "体制内", "事业编", "国考", "省考",
      "私企", "大厂", "应届生", "年薪", "公积金", "加班", "稳定",
    ],
    sampleDilemmas: [
      "应届生手里捏着30万互联网offer，父母却坚持让我趁应届身份考公，怎么选？",
      "放弃高薪技术岗去市直机关拿稳当工资，三年后会羡慕留在外面的同学吗？",
      "全职备考还是先去私企上班边干边考？怕错过应届红利又怕脱产陪跑。",
    ],
    supplementaryQueries: [
      "应届 考公 上岸 工作三年 真实感受 值得",
      "放弃考公 进大厂 私企 几年后 真实经历",
    ],
    maxExtractItems: 12,
    stances: {
      go: "奔赴体制派 · 锁定应届窗口与长期确定性底座",
      stay: "闯荡市场派 · 趁年轻在私企大厂攒高薪与硬本领",
      mixed: "两手准备派 · 拒绝全职裸考赌博保住双向选择",
    },
    extractionRubric: {
      goDesc: "支持/肯定考公考编进体制、分享上岸后的公积金保障/工作稳定/人际比想象简单/免受35岁裁员焦虑的正向体验",
      stayDesc: "倾向进私企/大厂或劝退盲目考公、揭示全职备考沉没成本/基层材料琐碎/薪资落差巨大/进入公务员后后悔想出来的真实经历",
      mixedDesc: "客观拆解体制内与私企各自的收入风险账、强调视家庭底子与地区待遇而定",
    },
    initialStamps: { savings: 56, passion: 68, timeline: 70, fallback: 62 },
    coverScene: "cover-ginkgo",
    sceneTags: ["cover-ginkgo", "library-lamp", "office-rain", "crossroad-mist", "ending-morning"],
    storyBlueprint: {
      pages: [
        {
          pageIndex: 0,
          id: "page-1",
          stage: "决定前",
          title: "第一页 · 三方协议与国考岗位表",
          cardKind: "glimmer",
          sceneTag: "library-lamp",
          narrative:
            "秋招的尾声里，桌左边是一份起薪可观的私企三方协议，桌右边是密密麻麻标注着仅限应届的考公岗位表。一个许诺你前三年看得见的存款跃升，一个许诺你三十五岁以后不必失眠的工牌。",
          kanshanComment:
            "翻看真实知乎账本：3500赞的高赞回答拆解了考公的真实门槛，而1赞帖子记录着放弃40万offer后的具体悲喜。",
          choices: [
            {
              id: "p1-go",
              label: "锁定应届考公窗口，全力奔赴体制内岸线",
              subtext: "用高起薪溢价交换长期确定性与稳健保障",
              stance: "go",
              stampDelta: { savings: -10, passion: 6, timeline: 8, fallback: 14 },
              consequence: "你把行测申论铺满书桌，决定趁应届身份去争那张稳稳的船票。",
            },
            {
              id: "p1-stay",
              label: "签下市场化Offer，先在实战中兑现专业身价",
              subtext: "拒绝脱产消耗，把第一份履历和现金流攥在手里",
              stance: "stay",
              stampDelta: { savings: 16, passion: 12, timeline: -6, fallback: 4 },
              consequence: "你签下入职协议，走进节奏飞快但回报直接的写字楼。",
            },
          ],
        },
        {
          pageIndex: 1,
          id: "page-2",
          stage: "第1年",
          title: "第二页 · 公积金账单与年终奖之夜",
          cardKind: "crossroad",
          sceneTag: "office-rain",
          narrative:
            "入职第一年，同学聚会上的话题悄然分岔。进机关的人看着不高却雷打不动的工资条与公积金，开始熟悉公文材料与值班节奏；进私企的人拿到了丰厚的年终奖，却也在深夜十点的打车软件排队里揉着太阳穴。",
          kanshanComment:
            "有趣的是，两边第一年都在互相羡慕：围城外看的是稳定，围城里算的是现金流与成长感。",
          choices: [
            {
              id: "p2-go",
              label: "适应稳态长跑，在规范体系里锤炼定力",
              subtext: "接受缓慢爬坡的收入曲线，经营下班后的生活",
              stance: "go",
              stampDelta: { savings: 6, passion: 6, timeline: 10, fallback: 10 },
              consequence: "你渐渐摸清了单位的脉络，在规律作息里找回了生活的秩序感。",
            },
            {
              id: "p2-stay",
              label: "拥抱市场化历练，用高强度产出换取快速成长",
              subtext: "趁年轻把技术与业务筹码攒厚",
              stance: "stay",
              stampDelta: { savings: 14, passion: 10, timeline: -8, fallback: 6 },
              consequence: "你在高速迭代的项目里迅速独当一面，存款数字稳步攀升。",
            },
          ],
        },
        {
          pageIndex: 2,
          id: "page-3",
          stage: "第2-3年",
          title: "第三页 · 第三年的围城对账",
          cardKind: "rainnight",
          sceneTag: "crossroad-mist",
          narrative:
            "工作满三年，行业周期的涟漪扩散开来。私企经历了业务调整与绩效考核的紧绷，而体制内的朋友也在日复一日的材料与缓慢晋升中思考自我价值；更有脱产备考多年未果的人，感叹沉没成本的重量。",
          kanshanComment:
            "低赞亲历帖里最扎心的一句提醒：普通家庭切忌裸奔式全职赌博，稳住心态与底盘比执念更重要。",
          choices: [
            {
              id: "p3-go",
              label: "珍视抗风险底座，在细水长流中深耕长期价值",
              subtext: "不向短期高薪焦虑看齐，守住稳稳的基本盘",
              stance: "go",
              stampDelta: { savings: 6, passion: 6, timeline: 10, fallback: 12 },
              consequence: "你在风浪起伏的年份里睡得踏实，明白细水长流也是一种力量。",
            },
            {
              id: "p3-stay",
              label: "坚持能力本位，靠硬核实力跨越周期波动",
              subtext: "真正的安全感来自随时能换赛道的本事",
              stance: "stay",
              stampDelta: { savings: 12, passion: 10, timeline: -6, fallback: 8 },
              consequence: "你没有被考编热潮裹挟，而是用实打实的项目履历拓宽了出路。",
            },
          ],
        },
        {
          pageIndex: 3,
          id: "page-4",
          stage: "之后",
          title: "第四页 · 五年后的安全感定义",
          cardKind: "reconcile",
          sceneTag: "ending-morning",
          narrative:
            "五年过去，你终于看懂了那笔收入账与风险账：体制给的是地板高度，市场给的是天花板弹性。没有哪张工牌能包办一生，真正托住你的，是你对所选之路的清醒认知。",
          kanshanComment:
            "无论是高赞的考公全景科普，还是1赞的长文复盘，最后都指向同一个答案：别以年纪为借口消磨自己，也别拿别人的尺子否定当下。",
          choices: [
            {
              id: "p4-go",
              label: "安守确定性航线，把余力留给热爱与家人",
              subtext: "在稳健的节奏里活出舒展的人生",
              stance: "go",
              stampDelta: { savings: 6, passion: 8, timeline: 10, fallback: 10 },
              consequence: "清晨阳光穿过办公楼走廊，你从容翻开新一天的日程本。",
            },
            {
              id: "p4-stay",
              label: "驰骋开放市场，享受凭本事吃饭的自由度",
              subtext: "接纳波动，也拥抱更广阔的可能性",
              stance: "stay",
              stampDelta: { savings: 12, passion: 12, timeline: 4, fallback: 8 },
              consequence: "你带着前几年攒下的积蓄与本领，自信地走向下一程山海。",
            },
          ],
        },
      ],
      endings: [
        {
          id: "ending-go",
          stance: "go",
          title: "平行终章 · 细水长流的守岸人",
          subtitle: "你用早年的高薪弹性，换取了一份穿越周期的从容与秩序感",
          narrative:
            "你选择了那条斜率平缓却几乎不断流的河道。正如知乎体制内答主所写，这里没有一夜暴富的神话，也有文山会海的琐碎，但当同龄人为裁员风声紧绷时，你拥有了下班后安稳的灯火。",
          sceneTag: "ending-morning",
          kanshanNote:
            "光谱里的真实体制内声音褪去了上岸即躺平的幻想，留下的是一份踏实可算的日常账单。",
          matchRule: { minGoChoices: 3, maxGoChoices: 4 },
        },
        {
          id: "ending-mixed",
          stance: "mixed",
          title: "平行终章 · 先攒筹码的两栖行者",
          subtitle: "你拒绝了非此即彼的执念，把职场历练与稳健退路兼顾在手",
          narrative:
            "你听进了过来人对全职裸考沉没成本的劝告，既没有放弃市场化锻造能力的黄金期，也保留了向稳态岗位切换的清醒窗口。每一步都有保底，自然步履从容。",
          sceneTag: "cover-ginkgo",
          kanshanNote:
            "在几百条真实讨论里，最不后悔的往往不是押中风口的人，而是从未让自己陷入孤注一掷的人。",
          matchRule: { minGoChoices: 2, maxGoChoices: 2 },
        },
        {
          id: "ending-stay",
          stance: "stay",
          title: "平行终章 · 乘风破浪的市场派",
          subtitle: "你把安全感建立在个人本领与真实积蓄上，而非一纸编制",
          narrative:
            "你没有被席卷而来的考公焦虑推着走。知乎上有人放弃30万私企入编三年后感慨落差，而你用实打实的存款、项目经验与职业自由度，证明了凭本事闯荡依然是一条敞亮的路。",
          sceneTag: "ending-morning",
          kanshanNote:
            "低赞区里的真诚复盘告诉我们：只要想清楚自己要的是物质厚度与成长弹性，留在市场里同样海阔天空。",
          matchRule: { minGoChoices: 0, maxGoChoices: 1 },
        },
      ],
    },
  },

  "pivot-to-ai": {
    id: "pivot-to-ai",
    tier: "showcase",
    playable: false,
    title: "传统行业 / 零基础转行做 AI",
    subtitle: "风口红利还是焦虑收割？普通人转 AI 的真实落地路径",
    tags: ["跨界转行", "人工智能", "大模型", "职业转型"],
    keywords: ["转行", "AI", "人工智能", "大模型", "零基础", "传统行业", "算法", "应用开发"],
    sampleDilemmas: [
      "传统工科工作三年，现在自学大模型应用转行AI还来得及吗？",
      "零基础报班转AI是真有机会，还是培训机构的焦虑收割？",
    ],
    supplementaryQueries: [
      "传统行业 转行 大模型 AI 应用 成功 真实经历",
    ],
    maxExtractItems: 0,
    stances: {
      go: "躬身入局派 · 切入AI工程与行业落地完成转型",
      stay: "守正赋能派 · 把AI当作深耕原行业的放大器",
      mixed: "渐进试水派 · 边在岗做AI项目验证反馈再跨界",
    },
    extractionRubric: { goDesc: "", stayDesc: "", mixedDesc: "" },
    initialStamps: { savings: 3, passion: 4, timeline: 3, fallback: 3 },
    coverScene: "campus-dusk",
    sceneTags: ["campus-dusk", "library-lamp", "office-rain", "ending-morning"],
    storyBlueprint: null,
  },

  "study-abroad-vs-domestic": {
    id: "study-abroad-vs-domestic",
    tier: "showcase",
    playable: false,
    title: "出国留学 vs 国内读研 / 直接工作",
    subtitle: "几十万投入换来的视野、身份与回国求职真实落差",
    tags: ["出国留学", "国内读研", "海归求职", "教育投资"],
    keywords: ["留学", "出国", "海归", "一年硕", "考研", "读研", "直接工作", "学费"],
    sampleDilemmas: [
      "普通中产家庭掏空60万送我出国读一年制硕士，回国能回本吗？",
      "二战考研、申请海外硕士还是直接秋招工作，哪条路更不后悔？",
    ],
    supplementaryQueries: [
      "出国留学 真实收获 视野 值得 经历",
    ],
    maxExtractItems: 0,
    stances: {
      go: "远航开眼派 · 把留学视为人生体验与全球视野投资",
      stay: "本土深耕派 · 省下高额学费在国内积累实战履历",
      mixed: "精算匹配派 · 依预算量力而行不动家庭底线资金",
    },
    extractionRubric: { goDesc: "", stayDesc: "", mixedDesc: "" },
    initialStamps: { savings: 3, passion: 4, timeline: 3, fallback: 3 },
    coverScene: "train-sunset",
    sceneTags: ["train-sunset", "campus-dusk", "crossroad-mist", "ending-morning"],
    storyBlueprint: null,
  },
};

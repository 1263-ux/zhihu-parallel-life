export type PlayableTopicId =
  | "bigtech-to-phd"
  | "tier1-vs-hometown"
  | "civil-service-vs-private"
  | "pivot-to-ai"
  | "study-abroad-vs-domestic"
  | "love-vs-career"
  | "startup-vs-stable"
  | "marriage-vs-single";

export type RealityTendency = "go" | "stay";

export type EndingMoodOption =
  | "心里松了一点"
  | "看清了关键账本"
  | "还想再拉一次时空缝";

export const ENDING_MOOD_OPTIONS: readonly EndingMoodOption[] = [
  "心里松了一点",
  "看清了关键账本",
  "还想再拉一次时空缝",
] as const;

export interface RealityActionItem {
  id: string;
  topicId: PlayableTopicId;
  tendency: RealityTendency;
  tendencyLabel: string;
  title: string;
  durationHint: string;
  steps: [string, string, string];
  whyItWorks: string;
  kanshanTip: string;
}

export const REALITY_ACTIONS: Record<
  PlayableTopicId,
  Record<RealityTendency, RealityActionItem>
> = {
  "bigtech-to-phd": {
    go: {
      id: "bigtech-to-phd:go",
      topicId: "bigtech-to-phd",
      tendency: "go",
      tendencyLabel: "本局倾向 · 出发读博派",
      title: "算清脱产现金流底线 & 查 2 位导师近 3 年毕业去向",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "打开记账本算一笔硬账：博士每月补助减去房租、社保和必要生活费，未来 4 年总现金净缺口是多少。",
        "打开 2 位目标导师实验室主页，重点看近 3 届博士的平均毕业年限与实际去向，而非只看发论文海报。",
        "在备忘录写下一条不可妥协的 quit 止损线（例如满几年未开题或导师长期失联即体面退出）。",
      ],
      whyItWorks:
        "把「逃离加班」的模糊情绪拆成可验证的现金流数字与导师口碑样本，防止靠热血交掉离职信。",
      kanshanTip:
        "先看清实验室的灯是不是也熬夜，再决定要不要换一只灯泡。",
    },
    stay: {
      id: "bigtech-to-phd:stay",
      topicId: "bigtech-to-phd",
      tendency: "stay",
      tendencyLabel: "本局倾向 · 留守深耕派",
      title: "盘点 6 个月应急底仓 + 划掉 1 项伪需求内耗",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "登录工资卡确认「不依赖下月薪资还能安稳生活几个月的净储蓄」，把安全垫精确到数字。",
        "挑出下周日程里最消耗情绪、产出却最低的 1 个对齐会或伪需求，发消息和上级对齐剥离或降频。",
        "约 1 位留在本赛道 4 年以上的前辈喝 15 分钟早咖啡，只问一个问题：这行再干三年最值钱的护城河是什么。",
      ],
      whyItWorks:
        "留守不是被动熬着，用 15 分钟重夺 1 项日常边界，能立刻缓解「被工位绑架」的无力感。",
      kanshanTip:
        "留下来赚到的每一笔现金流，都该买回一点今晚十点前关机的权利。",
    },
  },
  "tier1-vs-hometown": {
    go: {
      id: "tier1-vs-hometown:go",
      topicId: "tier1-vs-hometown",
      tendency: "go",
      tendencyLabel: "本局倾向 · 转身返乡派",
      title: "拉 5 条省会/老家真实在招薪资 + 算净结余账",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "把招聘 App 定位切到目标老家或省会，搜 5 个真实在招对口岗位，记录实际中位薪资而非海报上限。",
        "用「一线税后减去房租通勤」对比「老家税后减去人情与交通」，算清每月真正能落袋的净结余差额。",
        "给 1 位已经返乡满两年的同龄人发一条微信，问他目前下班后最真实的一件开心事和一件憋屈事。",
      ],
      whyItWorks:
        "返乡最怕带着滤镜想象松弛感；真实 JD 和两年后同路人的近况，能瞬间帮你挤掉水分。",
      kanshanTip:
        "回去不是撤退，前提是你算过新城市的工资条和熟人边界，心里有数。",
    },
    stay: {
      id: "tier1-vs-hometown:stay",
      topicId: "tier1-vs-hometown",
      tendency: "stay",
      tendencyLabel: "本局倾向 · 留守一线派",
      title: "写下留下必拿的 1 个硬筹码 + 砍掉通勤消耗",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "在便签写清：未来 12 个月留在一线城市，你唯一要换取的硬筹码是「存款数字」还是「履历背书」。",
        "花 5 分钟查一遍所在区的人才公租房或通勤 30 分钟内的合租预算，看清能否把每天两小时地铁还给自己。",
        "把「如果不达目标就离开的日期」写进日历备忘，给无期限的漂泊设一个有尊严的期限。",
      ],
      whyItWorks:
        "一线生活最伤人的是没有期限的消耗；明确交换筹码与止损期限后，留下也会变得主动。",
      kanshanTip:
        "大城市风大，记得先给自己留一件挡风的睡衣和一盏到点就灭的灯。",
    },
  },
  "civil-service-vs-private": {
    go: {
      id: "civil-service-vs-private:go",
      topicId: "civil-service-vs-private",
      tendency: "go",
      tendencyLabel: "本局倾向 · 奔赴体制派",
      title: "核对目标岗近两年进面分 + 5 年服务期条款",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "查清楚省考或国考去年同岗位的最低进面分数线与实际报录比，用真实数字评估一次上岸概率。",
        "逐字核对职位表备注里的「最低服务年限」「基层工作要求」与「加班出差说明」，确认自己能接受下限。",
        "明早抽 15 分钟做 10 道资料分析真题并计时，测一测自己对行测套路的真实手感和耐受度。",
      ],
      whyItWorks:
        "把对体制内的浪漫想象拉回到岗位备注和真题手感上，比听十场上岸经验贴更管用。",
      kanshanTip:
        "编制给的是下限兜底，不是免苦金牌；看清备注栏再交报名费。",
    },
    stay: {
      id: "civil-service-vs-private:stay",
      topicId: "civil-service-vs-private",
      tendency: "stay",
      tendencyLabel: "本局倾向 · 闯荡市场派",
      title: "盘点 3 项可带走的硬技能 + 设死储蓄自动转存",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "写下当前或拟入职岗位上，哪怕离开这家大公司抬头依然有人愿意付钱的 3 项硬产出能力。",
        "打开银行卡设置发薪日次日自动转存 15%–25% 到独立应急账户，自己给自己发一份「市场编制」。",
        "收藏 2 个行业内隐形高护城河的下游岗位 JD，看清 3 年后自己的可迁移退路在哪里。",
      ],
      whyItWorks:
        "进私企最慌的是把平台光环误当成个人实力；提前构建可带走的技能账和现金缓冲能稳住心态。",
      kanshanTip:
        "既然选了风浪大一点的海面，就先把救生衣系在自己身上。",
    },
  },
  "pivot-to-ai": {
    go: {
      id: "pivot-to-ai:go",
      topicId: "pivot-to-ai",
      tendency: "go",
      tendencyLabel: "本局倾向 · 跨界入局派",
      title: "不买付费课，用免费工具跑通 1 个老本行痛点",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "不交一分钱学费，明早挑 1 个你老本行里最烦人的重复表格、纪要或检索任务。",
        "用免费在线文档与现成开源示例跑通一个最小可用工作流，记录中间卡壳报错的真实瞬间。",
        "搜 3 个真实在招 AI 应用或产品岗 JD，划掉「热爱大模型」等虚词，只圈出必须拿出的作品集要求。",
      ],
      whyItWorks:
        "15 分钟真实动手报错的体感，胜过花几千块买焦虑培训课；先验证兴趣与耐心再谈辞职。",
      kanshanTip:
        "别急着买船票，先拿个小木盆下水试一试水温到底烫不烫。",
    },
    stay: {
      id: "pivot-to-ai:stay",
      topicId: "pivot-to-ai",
      tendency: "stay",
      tendencyLabel: "本局倾向 · 本行深耕派",
      title: "把主业最耗时 1 环改造成 AI 半自动模板",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "列出本周耗掉你 2 小时以上、却高度规律的 1 项日常业务流程。",
        "花 10 分钟写 1 份带输入格式与人工复核红线的标准提示词模板，把 AI 变成你的下属。",
        "把省下来的时间拿去补觉或沉淀行业核心资源，而不是立刻主动揽下双倍 KPI。",
      ],
      whyItWorks:
        "行业经验 × 新工具往往比零基础硬转更稀缺；用 15 分钟让工具替你打工，直接提升主业议价权。",
      kanshanTip:
        "工具换代很快，但你在原本行当里攒下的行业直觉，大模型可抄不走。",
    },
  },
  "study-abroad-vs-domestic": {
    go: {
      id: "study-abroad-vs-domestic:go",
      topicId: "study-abroad-vs-domestic",
      tendency: "go",
      tendencyLabel: "本局倾向 · 远行看世界派",
      title: "核对总开销占比 + 目标项目海归秋招时间差",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "拉一张包含学费、房租、机票与 10% 汇率浮动的全额清单，算清它占家庭可动用流动资金的真实比例。",
        "查清楚目标项目毕业月份与国内大厂/国企秋招、选调窗口是否撞车，避免陷入「既错春招又错秋招」的空档。",
        "写下「除了学校排名之外，这一年必须带回的 1 项可验证能力或项目经历」。",
      ],
      whyItWorks:
        "留学焦虑多来自把钱花掉后的不确定感；提前核对时间差与资金安全线，能大幅降低回国落差。",
      kanshanTip:
        "去看更大的世界很棒，但别让家里把最后一件棉袄也当掉凑路费。",
    },
    stay: {
      id: "study-abroad-vs-domestic:stay",
      topicId: "study-abroad-vs-domestic",
      tendency: "stay",
      tendencyLabel: "本局倾向 · 本土务实派",
      title: "算清 2 年工龄复利 + 排 1 个低成本看世界方案",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "估算早工作 2 年的累计税后收入、社保工龄与晋升先发优势，摆在留学总支出的天平另一端。",
        "搜 1 个外企远程协作、跨国业务组或国际会议志愿者要求，看看不出国门能否接入英文或跨文化工作流。",
        "在年度预算里划一笔不透支积蓄的旅行基金，规划一次年内独自完成的短途出境或长线探索。",
      ],
      whyItWorks:
        "不花五十万不代表放弃「看世界」的体验；拆解开学历投资与个人见识后，选择会从容很多。",
      kanshanTip:
        "留在本土攒下的工龄和现金，照样能买得起看世界的高铁票和机票。",
    },
  },
  "love-vs-career": {
    go: {
      id: "love-vs-career:go",
      topicId: "love-vs-career",
      tendency: "go",
      tendencyLabel: "本局倾向 · 奔赴相守派",
      title: "搜对方城市 10 个真实岗位 + 对齐过渡期底线",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "把招聘 App 定位改到对方城市，认真刷 10 个对口岗位，记录薪资降幅与面试活跃度。",
        "写下自己过去半年单独存下的「个人迁徙缓冲金」，保证即使落地不顺也有 6 个月独立退路。",
        "给伴侣发一条温柔但具体的消息：约定如果我过去，前半年租房、家务和适应期分工怎么共同扛。",
      ],
      whyItWorks:
        "为爱奔赴最怕变成「单方面孤注一掷」；把岗位密度和共同分担摊在明面上，爱意才不会被委屈磨平。",
      kanshanTip:
        "真心值得奔赴，但你自己的银行卡密码和职业尊严，永远不用打包托运。",
    },
    stay: {
      id: "love-vs-career:stay",
      topicId: "love-vs-career",
      tendency: "stay",
      tendencyLabel: "本局倾向 · 事业独立派",
      title: "写下 1 年职业锚点 + 定一张异地汇合时间表",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "写下未来 12 个月你在本地事业上必须守住的 1 个关键里程碑（晋升、项目落地或转正窗口）。",
        "在共享日历标出下一次见面的确定车票日期，以及 6 个月后两人重新评估工作机会的复盘节点。",
        "明早或今晚约定一个 10 分钟通话，只聊具体可执行的时间节点，不翻「谁更自私」的旧账。",
      ],
      whyItWorks:
        "异地最消耗人的是看不见尽头；把守住事业的这段路标出里程碑和汇合日，关系反而更稳。",
      kanshanTip:
        "先把自己站稳成一棵树，两棵树才能在风里并排长得更好。",
    },
  },
  "startup-vs-stable": {
    go: {
      id: "startup-vs-stable:go",
      topicId: "startup-vs-stable",
      tendency: "go",
      tendencyLabel: "本局倾向 · 独立单干派",
      title: "算清 12 个月自缴社保底线 + 约 1 个付费验证",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "查清楚本地灵活就业医保与养老每月自缴金额，加上房租吃饭，算出断薪后 12 个月的硬生存红线。",
        "翻通讯录列出 3 位最有可能先付钱的老同事、老客户或朋友名字，不要只停在「产品做好再找人」。",
        "明早就给其中 1 位发一条具体的服务或产品试探消息，看对方愿不愿意先约 15 分钟聊聊真实痛点。",
      ],
      whyItWorks:
        "创业和自由职业真正的分水岭不是Logo，而是有没有人愿意为你掏第一笔钱、你能不能撑过前半年冷启动。",
      kanshanTip:
        "当自己的老板听起来很酷，但发薪日第一个要喂饱的员工也是你自己。",
    },
    stay: {
      id: "startup-vs-stable:stay",
      topicId: "startup-vs-stable",
      tendency: "stay",
      tendencyLabel: "本局倾向 · 稳健平台派",
      title: "用「发薪孵化」思维跑 1 个零成本副业小验证",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "在周历里圈出下班后或周末每周能稳定守住的 4 小时「个人孵化时段」。",
        "挑 1 个与本职无竞业冲突的小需求，用 10 分钟写出一页能发给陌生人的清晰服务介绍。",
        "写下硬门槛：副业连续 3 个月稳定超过主业月薪 50%，才有资格打开辞职信文档。",
      ],
      whyItWorks:
        "把大厂月薪当成免费的「天使轮融资」，既治好内耗焦虑，又不用拿全家生计裸奔。",
      kanshanTip:
        "月薪发着发着就当成了自己的孵化器投资人，这笔账其实挺划算的。",
    },
  },
  "marriage-vs-single": {
    go: {
      id: "marriage-vs-single:go",
      topicId: "marriage-vs-single",
      tendency: "go",
      tendencyLabel: "本局倾向 · 高质量独身派",
      title: "补齐「一人抗风险三件套」现实检查清单",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "核对一遍自己的医保、百万医疗险与重疾保障，确认独居突发住院时赔付额度与垫付流程清晰。",
        "在手机备忘录整理一份应急联系人、备用医疗金专户与体检日历，把一个人的安全网织实。",
        "给 1 位同城靠谱挚友发一条消息，约好本周末一起吃顿早午饭或散步，主动经营非血缘支持圈。",
      ],
      whyItWorks:
        "高质量独身的底气不靠口号，靠可验证的抗风险预案与真实能敲门的朋友圈。",
      kanshanTip:
        "一个人把日子过得又暖又结实，本来就是很厉害的本事。",
    },
    stay: {
      id: "marriage-vs-single:stay",
      topicId: "marriage-vs-single",
      tendency: "stay",
      tendencyLabel: "本局倾向 · 携手入婚派",
      title: "写下 3 条「不靠忍让解决」的婚前核对题",
      durationHint: "明早 15 分钟 · 零成本现实校验",
      steps: [
        "围绕金钱支配、家务育儿分工、双方原生家庭边界，各写 1 个具体的现实场景小考题。",
        "挑出你心里最怕日后爆发的那 1 题，约定今晚花 10 分钟心平气和地问出彼此真实的底线。",
        "问自己最后一遍：我决定携手的是眼前「具体的人」，还是耳边「到点了的时钟」。",
      ],
      whyItWorks:
        "婚前躲过的每一次具体摩擦，婚后都会连本带利变成日常内耗；提前核对才是对彼此最大的诚意。",
      kanshanTip:
        "好的战友是能一起坐下来看账本、也愿意分你一半雨伞的人。",
    },
  },
};

export function getRealityAction(
  topicId: string,
  tendency: RealityTendency,
): RealityActionItem {
  const byTopic =
    REALITY_ACTIONS[topicId as PlayableTopicId] ??
    REALITY_ACTIONS["bigtech-to-phd"];
  return byTopic[tendency] ?? byTopic.go;
}

export function formatRealityActionForClipboard(
  action: RealityActionItem,
  topicTitle: string,
  companionName = "刘看山",
): string {
  return [
    `【明早 15 分钟现实微行动签】${topicTitle}`,
    `倾向：${action.tendencyLabel}`,
    `行动：${action.title}`,
    `1. ${action.steps[0]}`,
    `2. ${action.steps[1]}`,
    `3. ${action.steps[2]}`,
    `为什么有效：${action.whyItWorks}`,
    `${companionName}轻叮嘱：${action.kanshanTip}`,
  ].join("\n");
}

# 《如果当初 · 知乎平行人生》产品与技术完整设计方案（v4/v5 终极定稿）

> **赛事**：知乎黑客松 S3｜湾区共创季（提交截止 `2026-12-07 10:00`）  
> **赛道**：**02 · AI × 陪伴与交互**（互动叙事 × 真实社区声音陪伴 × 刘看山官方 IP）  
> **核心原则**：**先把一个旗舰议题打磨到极致，再把它沉淀为可复制、可验证的议题包流水线；用「零壳层活页手稿 × 落笔成画 × 殊途同归手账 × 带配乐短片」打穿体验峰值。**  
> **视觉定调**：**风格 A · 暖棉纸水彩手绘绘本**（定调锚点：[art-direction-watercolor.jpg](file:///home/chenfeng/projects/active/zhihu-parallel-life/docs/assets/art-direction-watercolor.jpg)）  
> **关联文档**：[API_CONTRACT_V5.md](file:///home/chenfeng/projects/active/zhihu-parallel-life/docs/API_CONTRACT_V5.md) · [TEAM_PLAN_V5.md](file:///home/chenfeng/projects/active/zhihu-parallel-life/docs/TEAM_PLAN_V5.md) · [FLOW_V3_KIT.md](file:///home/chenfeng/projects/active/zhihu-parallel-life/docs/FLOW_V3_KIT.md) · [PORTABILITY_AND_RECIPE.md](file:///home/chenfeng/projects/active/zhihu-parallel-life/docs/PORTABILITY_AND_RECIPE.md) · [manifest.json](file:///home/chenfeng/projects/active/zhihu-parallel-life/assets-pack/manifest.json)

---

## 0. 评分权重驱动的 v4 架构收敛

根据官方评审细则，初审与决赛权重决定了工程投入的优先级：

| 评审维度 | 初审权重 | 决赛权重 | v4 架构关键响应 |
| :--- | :---: | :---: | :--- |
| **AI 场景价值** | **40%** | **35%** | AI 不止步于离线抽数，而是贯穿在线 **「理解纠结 → 编织剧情 → 独立裁判 → 光谱寄语」** 4 阶段实时闭环 |
| **创新度** | **25%** | **25%** | **逐字可溯源知乎原话 × 声音光谱（取代伪人群统计）× 浏览器直出 16s 水彩人生短片** 三位一体 |
| **完成度** | **25%** | **25%** | K-Station / 直答 / 本地确定性议题包 **三级无感降级**（429 限流或断网 `<=1s` 兜底），零数据库适配 AI Works |
| **产品体验与设计感** | **10%** | **8%** | 砍掉冗余视觉堆砌，聚焦 **8 张水彩光栅插画 + 1 张无缝棉纸纹 + 3 段 Veo 3.1 循环镜头**，确保网页与导出视频像素级一致 |
| **计划书与路演** | — | **7%** | 1 个旗舰议题深度体验 + 2 个轻量议题即切即玩 + 2 个展示议题现场亮出流水线 `scorecard.json` |

> [!IMPORTANT]
> **一句话定位（v4）**：写下你此刻的人生纠结，AI 从真实知乎亲历者的声音里，为你翻开一本 4 页的水彩绘本，让你预演另一种人生；结局以诚实的「声音光谱」作结，并装订成一支可回放、可导出的 16 秒专属水彩短片。

---

## 1. AI 四加一全链路闭环（回应 40% AI 场景价值）

传统「人生重开模拟器」痛点是 AI 凭空编段子、替用户下鸡汤定论；而纯静态卡牌又无法理解千人千面的现实处境。v4 采用 **「受控生成 + 原文绑定 + 独立裁判」** 架构：

```mermaid
flowchart LR
    U["用户写下一句话纠结"] --> S1["① AI 理解纠结\nPOST /api/dilemma\n议题匹配 + 主角画像"]
    S1 --> S2["② AI 编织 4 页剧情\nPOST /api/story\n仅允许引用已校验 eventId"]
    S2 --> S3{"③ 独立叙事裁判\nID/原话完整性校验\n+ 反说教语态审查"}
    S3 -- "违规自动修复" --> Pack["本地已过门禁\ntopics/<id>/story.json"]
    Pack --> P["4 页暖纸水彩绘本\n掀折角看知乎逐字原话"]
    S3 -- "零违规通过" --> P
    P --> S4["④ AI 结局光谱寄语\nPOST /api/closing\n刘看山：只评判证据，不评判选择"]
    S4 --> V["16s Remotion 专属短片\n#replay 链接 / 视频导出 / 明信片"]
```

| 阶段 | 接口 / 脚本 | AI 承担的不可替代职责 | 防幻觉与稳定性护栏 |
| :--- | :--- | :--- | :--- |
| **① 理解纠结** | `POST /api/dilemma` | 解析自然语言纠结，匹配最佳 `topicId`，提取主角画像（`stageLabel`、`coreTension`、`concernTags`、初始四维印章） | 超时（`>4.5s`）或无 Key 时，`<=100ms` 退回关键词/TF-IDF 匹配与预设画像 |
| **② 编织剧情** | `POST /api/story` | 按用户处境定制 4 页叙事铺垫与双选项文案，**强制只能通过 `citedEventIds` 引用真实事件** | 模型绝对不输出引文正文；`quote` 与 `sourceUrl` 一律由后端从 `events.json` 按 ID 回填 |
| **③ 独立裁判** | `server/engine/judge` | 校验全部 `citedEventIds` 合法性、双立场覆盖，并审查叙事是否替用户下武断结论或灌鸡汤 | 确定性校验 + 语态检查与生成方解耦；一旦违规立即从 `story.json` 自动局部自愈（`autoHealed`） |
| **④ 结局寄语 & 前辈问答** | `POST /api/closing`<br>`POST /api/mentor` | 结合玩家本局翻开的原话与 `spectrum.json` 生成两句清醒温柔的个人寄语；可选单轮追问不同立场真实样本 | 严禁冒充单一知乎答主，每次回答必须附带真实 `citations[]` 与原答链接 |
| **⑤ 离线事件抽取** | `scripts/build-topic-pack.mjs` | 调用知乎直答模型（`zhida-fast-1p5`）从长回答中抽取带阶段、立场与逐字原句的人生事件 | 单路串行 + 磁盘缓存 + 指数退避 + `G1` 归一化子串硬门禁（出厂 `events.json` 100% 逐字命中原文） |

### 多模型限流发现与三级 Provider 路由
实测知乎直答接口（`https://developer.zhihu.com/v1/chat/completions`）每日额度约 100 次，且 3 路并发时 19 次请求触发 16 次 HTTP 429（p50 `1.6s`，p90 `5.3s`）。为此后端实现统一 OpenAI 兼容 Provider 链：
1. **主力线上通道（K-Station / OpenAI-Compatible）**：通过 `LLM_BASE_URL`、`LLM_API_KEY`、`LLM_MODEL` 接入官方 **\$800 看山工作台 Token 补贴**，承载评审与活动广场并发流量，并配输入哈希 LRU 内存缓存；
2. **知乎开放能力通道（Zhihu Zhida）**：带 `X-Request-Timestamp` 签名头、令牌桶限流与 429 熔断器，用于离线抽取及低频「听听前辈声音」场景；
3. **零延迟确定性兜底（Local Topic Pack Fallback）**：任何网络抖动、额度耗尽或无环境变量启动时，`<=100ms` 无感切换至 `topics/<topicId>/` 预审议题包（前端亦内置静态副本兜底）。

---

## 2. 四幕式 3 分钟核心体验与「声音光谱」诚实表达

### 第一幕 · 一句话纠结入局（`<=15s` 进入故事）
- 暖白棉纸画布（`#FAF6EE` + 像素烘焙 `paper-texture.png`），绘本封面嵌有无缝循环水彩镜头 `cover-ginkgo`（银杏微风与黄昏写字楼对照）；
- 核心入口是一句轻声提问：**「写下你此刻的人生纠结……」**，下方附 3 枚一键示例书签（如 *“30岁在大厂天天熬夜，要不要裸辞去读博？”*）及议题切换栏；
- 提交后 `<=5s` 浮现主角处境画像印记，墨迹晕染直接翻入第 1 页。

### 第二幕 · 4 页水彩绘本抉择 × 3D 折角翻背看真话
- **四枚水彩心境印章**：摒弃生硬的 RPG 数值条，顶部展示 `底气（savings）`、`心气（passion）`、`时序（timeline）`、`退路（fallback）` 四枚暖色印章随抉择温润变化；
- **四类绘本卡调性**：`glimmer`（日常微光）、`crossroad`（岔路抉择）、`rainnight`（现实雨夜，配 `office-rain` 循环镜头）、`reconcile`（终章和解）；
- **标志性微交互「掀开折角」**：每页卡片右下角带有呼吸卷曲折角（标注 *「掀开折角 · 看真实知乎原话 · N赞」*），点击触发 3D `rotateY` 翻背，完整展示逐字校验通过的知乎原话、答主身份摘要、点赞数与干净无追踪参数的「去知乎看原答」直链。

### 第三幕 · 诚实结局：「声音光谱（Voice Spectrum）」替代伪人群分布
- **数据诚实性洞察**：5 个议题的 99 条实抓语料中，点赞中位数仅为 **2–14 赞**，而极少数头部回答高达 **813 / 1867 / 3527 赞**。搜索样本并非随机抽样，**绝不能虚假宣称「X% 的人后悔」**。
- **产品化升华**：将真实回答按点赞数排布成一条**「声音光谱」**——高赞端往往是幸存者写就的顺风故事，低赞端（`<=15` 赞）则藏着大量沉默亲历者的具体账本（超龄焦虑、收入腰斩、或是终于睡上整觉的平静）。
- **刘看山角色准则**：独立封装于角色适配层，秉持**「只评判证据，不评判选择」**，只温柔指出你听到了光谱哪一端的声音，从不替用户做人生裁决。

### 第四幕 · 16 秒 Remotion 专属短片与三栖零存储交付
网页与视频共用同一套 React 水彩视觉语法（`9:16` 竖屏，`540×960` / `1080×1920`，`30fps`，`16s = 480 frames`：`0–3s` 封面入局 → `3–12s` 四页抉择与真实引文卡飞入 → `12–16s` 声音光谱与晨光落款明信片）：
1. **主交付 · 零存储 URL Hash 回放链接（`#replay=<base64url>`）**：将单局轨迹编码进 URL Hash，无需服务端数据库，手机/桌面打开链接即刻进入剧场模式播放专属短片；
2. **硬核交付 · 浏览器端视频直出（V2）**：基于 `@remotion/web-renderer`（`canRenderMediaOnWeb` + `renderMediaOnWeb`）在用户浏览器内通过 WebCodecs 渲染下载 `540×960` 视频（实测验收线 `<=60s`）；
3. **100% 保底交付 · 高清绘本明信片导出**：通过 `renderStillOnWeb` / Canvas 一键导出竖版水彩纪念明信片 PNG，全平台浏览器 100% 成功。

---

## 3. 光栅水彩渲染架构（解决 Remotion Web-Renderer 滤镜限制）

> [!WARNING]
> **关键技术约束**：`@remotion/web-renderer` 在浏览器内通过 Canvas + WebCodecs 模拟 DOM 渲染，**不支持 SVG `feTurbulence` / `feDisplacementMap` 程序化噪点水彩滤镜**，且 Safari 下复杂 CSS `filter` 同样失效。若网页依赖 SVG 滤镜做水彩边缘，导出的 MP4/WebM 会退化成生硬色块。

### 100% 像素级一致方案（`assets-pack/` -> `web/public/art/`）
所有水彩质感（多倍频冷压棉纸凹凸纹理、湿画法边缘水痕 `wet-edge pigment ring`、减色法釉染与铅笔淡彩笔触）**全部离线烘焙为真实光栅图像（`.jpg` / `.png`）**，运行时仅使用全端兼容的 `<Img>` / `<img>`、圆角阴影与基础 CSS `transform` / `opacity`：

| 资产类别 | 文件清单（位于 `assets-pack/`，总计 `1.4MB`） | 规格与运行时用途 |
| :--- | :--- | :--- |
| **无缝棉纸底纹** | `paper-texture.png` | `512×512` 周期频域合成冷压棉纸纹（`#FAF6EE`，接缝误差 `<0.7%`），供 DOM 与 Remotion `<Img>` 共用 |
| **8 张语义水彩插画** | `cover-ginkgo.jpg`、`office-rain.jpg`、`campus-dusk.jpg`、`train-sunset.jpg`、`crossroad-mist.jpg`、`ending-morning.jpg`、`library-lamp.jpg`、`hometown-evening.jpg` | `1280×720` 高清光栅水彩画（单张 `121–157KB`），按场景标签跨议题复用，零文字杂讯 |
| **3 段 Flow 循环镜头** | `cover-ginkgo.mp4`、`office-rain.mp4`、`ending-morning.mp4`（制作规范见 [FLOW_V3_KIT.md](file:///home/chenfeng/projects/active/zhihu-parallel-life/docs/FLOW_V3_KIT.md)） | Veo 3.1 首尾同帧 `8s` 无缝循环，`960×540` H.264 无音轨 `<=1.5MB`；缺省时无缝回退同名 `.jpg` + Ken Burns |
| **角色 IP 隔离层** | `liukanshan-placeholder.svg`、`companion-fox-generic.svg`、`character-adapter.json` | 比赛期可无缝替换飞书官方 `看山三视图.zip` / `刘看山动态.zip`；赛后一键切换自有「纸鸢向导」形象，严格遵守刘看山非商用规范 |
| **资产路由清单** | `manifest.json`、`flow-prompts.json` | 统一声明每个 `sceneTag` 的光栅路径、主辅色板、`cardKind`（`glimmer/crossroad/rainnight/reconcile`）与镜头动效参数 |

---

## 4. 议题包（Topic Pack）流水线与六级质量门禁

旗舰议题跑通后，引擎代码完全冻结，新增任何人生岔路口只需产出一个纯数据目录 `topics/<topicId>/`：

```text
topics/<topicId>/
├── topic.json        # 议题元数据、检索词、go/stay 立场定义、示例纠结
├── corpus.json       # zhihu-cli 抓取去重后的原始语料（清洗全部 ?utm_* 参数）
├── events.json       # 100% 通过逐字子串校验的真实经历事件（含 contentId/sourceUrl/votes/stage/stance）
├── story.json        # 4 页 × 2 选项 → 3 种非评判结局，全量以 citedEventIds 引用
├── spectrum.json     # 声音光谱统计（高赞幸存者 vs <=15 赞低语、中位赞数、刘看山证据洞察）
├── assets.json       # 封面、4 页与 3 结局到 assets-pack 8 大语义场景标签的映射
└── scorecard.json    # G0–G3 自动化门禁机器打分账本
```

### 六级分级门禁（`scripts/validate-pack.mjs`）
- **G0 语料门禁**：语料去重条数充足，`>=3` 个独立知乎问题/专栏来源，同时覆盖低赞（`<=20`）与高赞（`>=50`）样本。
- **G1 抽取与逐字引文门禁**：归一化子串校验 `norm(raw.ContentText).includes(norm(ev.quote))` 通过率 `>=95%`（未通过条目剔除，确保交付 `events.json` **100% 逐字真迹**）；旗舰有效事件 `>=16` 条（轻量 `>=12` 条），覆盖 `>=4` 个人生阶段，`go` 与 `stay` 立场各占 `>=20%`（旗舰目标 `>=25%`）。
- **G2 剧情与独立裁判门禁**：`story.json` 每页至少引用 1 条真实 `eventId` 且全部存在于 `events.json`；`4 页 × 2 选项` 全部可达 3 种结局；独立裁判零编造、零居高临下说教。
- **G3 合规与安全门禁**：全部 `sourceUrl` 为合法 `zhihu.com` / `zhuanlan.zhihu.com` 链接且不含 `utm_` 追踪串，零答主身份冒充，全仓零密钥残留。
- **G4 资产覆盖门禁**：`assets.json` 引用的全部 `sceneTag` 在 `assets-pack/manifest.json` 中均有对应光栅图与色调定义。
- **G5 人工抽检门禁**：上线前 10 分钟抽检 20% 卡片翻背原话与外链体验。

### 参赛议题分层矩阵（1 旗舰 + 2 轻量 + 2 展示）

| 分层 | 议题 ID 与名称 | 交付深度 | 核心看点 |
| :--- | :--- | :--- | :--- |
| **旗舰议题（极致打磨）** | `bigtech-to-phd` · 大厂裸辞读博 | 完整可玩 + 3 段 Flow 镜头 + 深度剧情精修 | 年薪百万光环与延毕/年龄门槛的最强理想现实反差 |
| **轻量议题（流水线实装）** | `tier1-vs-hometown` · 留一线 vs 回老家<br>`civil-service-vs-private` · 应届考公 vs 进私企 | 完整可玩，复用同一绘本与短片引擎及 8 张水彩插画库 | 受众最广的两大国民级人生岔路口，验证引擎零改动复用 |
| **展示议题（扩展性证明）** | `pivot-to-ai` · 传统行业转行做 AI<br>`study-abroad-vs-domestic` · 出国留学 vs 国内发展 | 前端展示议题徽章与真实 `scorecard.json` 指标抽屉 | 路演现场直观证明「30 分钟即可扩展一个新议题」的平台化潜力 |

---

## 5. 目录结构与 AI Works 一键部署规范

```text
zhihu-parallel-life/
├── assets-pack/          # 离线烘焙水彩光栅插画库、无缝纸纹、刘看山适配层与 manifest.json
├── docs/                 # SPEC.md (v4)、FLOW_V3_KIT.md、PORTABILITY_AND_RECIPE.md、定调图
├── topics/               # 标准化议题包（index.json + 各议题纯数据目录与 scorecard.json）
├── data/                 # zhihu-cli 原始抓取语料（只读）与离线抽取磁盘缓存
├── scripts/              # fetch-zhihu.mjs、build-topic-pack.mjs、validate-pack.mjs
├── server/               # 零原生依赖 Node.js 后端（多 Provider 路由、4 阶段 AI 引擎、独立裁判、可选知乎 OAuth）
├── web/                  # Vite + React + TypeScript + Remotion Player & Web-Renderer 前端
└── deploy/               # pack-aiworks.sh（构建自包含无 node_modules、无密钥的腾讯云 CloudBase / AI Works 部署包）
```

---

## 6. 六项关键验证实验（V1–V6）与冲刺里程碑

| 编号 | 验证实验 | 量化通过线 | 对应日期 |
| :--- | :--- | :--- | :---: |
| **V1** | 旗舰议题全量串行抽取与门禁 | 有效逐字校验事件 `>=16` 条，覆盖 `>=4` 阶段，双立场均衡，`scorecard.json` 全绿 | 12/02 |
| **V2** | Chrome 浏览器内导出 Remotion 短片 | `16s` `540×960` 视频 `<=60s` 导出成功、可正常播放、与网页水彩视觉一致 | 12/02 |
| **V3** | Google Flow 生成水彩无缝循环镜头 | 首尾同帧无跳帧、与定调图色温一致、H.264 压制后单段 `<=1.5MB` | 12/02 |
| **V4** | 知乎 AI Works 部署包全链路验证 | `aiworks-bundle.zip` 不含 `node_modules` 与任何密钥，解压启动后 `/` 与 `/api/topics` 返回 HTTP 200 | 12/02–12/03 |
| **V5** | 在线 AI 闭环延迟与限流降级 | 纠结输入 → 首页出现 `<=5s`；无 Key / 429 / 超时 `<=1s` 无缝降级至本地议题包 | 12/02–12/03 |
| **V6** | 陌生用户冷启动试玩与最终提报 | **12/04 23:59 前完成官方报名**；**12/05 10:00** 首版上线攒人气；**12/06** 完成 3 人盲测；**12/07 10:00 前** 锁定最终提交 | 12/04–12/07 |

---

## 7. v5 终极打磨升级：零壳层活页手稿 × 落笔成画 × 殊途同归手账 × 带配乐成片

基于实机试玩反馈与 `@remotion/web-renderer@4.0.548` 编译源码实测，v5 在冻结 v4 稳定性底座之上完成了五项决定性体验跃迁（冻结契约见 [API_CONTRACT_V5.md](file:///home/chenfeng/projects/active/zhihu-parallel-life/docs/API_CONTRACT_V5.md)，双人零冲突协作手册见 [TEAM_PLAN_V5.md](file:///home/chenfeng/projects/active/zhihu-parallel-life/docs/TEAM_PLAN_V5.md)）：

1. **Act 0 · 零壳层极简开页（对标 *Florence* / *Paper by FiftyThree*）**：
   - 封面态彻底隐藏全局导航栏与全部工程徽章（`G0–G3` 门禁账本、议题切换、IP 角色切换与 OAuth 全部收纳入右下角极淡的 **`创作手记 · ⓘ`** 扉页印记抽屉，评委一键可查，读者零干扰）；
   - 整张 `#FAF6EE` 暖棉纸中央仅呈现 **1 幅无边框主角实景描摹速写（`night-desk`）** + **1 条铅笔底线输入框（`写下你此刻最想写的一句话`）** + 3 行无框轻声示例。
2. **Act 1 · 钢笔实景描摹（`<AliveSketchScene />` + `<PenNibCursor />`）与看山秒级吐槽**：
   - 精选打磨 **6 幕有人物温度的动作原画**（`night-desk` 凌晨双屏揉眼、`pack-box` 抱纸箱出闸机、`lab-lamp` 绿罩台灯啃书卷、`rain-convenience` 雨夜便利店捧热汤、`train-sunset` 高铁靠窗听歌、`morning-window` 清晨推窗见银杏）；
   - 每幕由有序单笔中心线 `<tag>.strokes.json`（含精确弧长采样 `tipPoints`、`pass` 1/2/3 分层笔顺、3 组 `±0.9px` 手绘微颤种子与 `poseOnly: 0|1` 双姿态动作）叠加无黑线羽化湿水彩 `<tag>.wash.jpg`（`62–75KB`）构成：`0–1.25s` 可见钢笔尖沿墨线实时作画 → `0.45–1.55s` 湿水彩晕染 → `1.55s+` 进入 `5fps` 手稿呼吸与双姿态微表演；
   - 点击任意分支选项瞬间（`0ms`），弹出刘看山 **「嘴硬心软」四态表情贴纸**（`kanshan-{eye-roll,sip-tea,sigh,soften}.svg`）与 `kanshanRoast` 气泡（只调侃处境拉扯，绝不嘲讽人），并通过 `choice.nextSceneTag` 让不同选择拼出 $2^4 = 16$ 种不同动画分镜。
3. **Act 2 · 摊开式双页《人生手账》与「殊途 · 同归」平行折页**：
   - 以玩家开场写下的那句话作为手账题名，双页贴有本局走过的 **4 张和纸胶带拍立得手账卡**，点击任意卡片触发 **3D `rotateY(180deg)` 翻背**，查看真实知乎答主昵称（匿名保留 `知乎用户`）、认证、赞数、100% 逐字原话与干净原链；
   - 手账末尾附 **1 处可掀开的「殊途 · 同归（`ParallelEcho`）」半透明折页**，并置两位做了截然相反选择的真实知乎答主却高度共鸣的深夜感悟，由卸下毒舌的刘看山写下最后一句温柔托底。
4. **Act 3 · 带原创温暖配乐的分支短片直出（H.264 + AAC `.mp4`）**：
   - 离线合成 **16.0s 原创 CC0 治愈配乐 `bgm-warm-sketchbook.wav`**（`Fmaj7–Em7–Dm7–Cmaj9` 毛毡钢琴 + 尼龙弦木吉他分解和弦，`22050Hz` 16-bit PCM）；
   - 利用 `@remotion/web-renderer` 内置 `@mediabunny/aac-encoder`，按玩家本局选出的 4 个 `nextSceneTag` 实时拼装专属动画与原话字幕，浏览器端侧一键导出 **同时包含 `avc1` 视频轨与 `mp4a` AAC 音乐轨** 的竖屏 `.mp4`，首尾呼应 *“这不是别人的故事，也是我们的故事”*。
5. **题库外「任意一句话 → 实时知乎检索」双轨实证引擎（Track B 并行合流）**：
   - 命中 3 个精修议题时走满配剧本；当评委输入题库外冷门纠结时，服务端通过 `GET /api/v1/content/zhihu_search` 实时检索并经确定性子串校验提取真实知乎原话动态装订成书（无密钥或限流时 `<15ms` 优雅降级），稳守 **40% AI 场景价值** 与 **100% 零幻觉底线**。

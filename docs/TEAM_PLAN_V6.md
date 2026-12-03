# 《如果当初 · 知乎平行人生》v6 全量重构分工作战计划（A 极简审美核 20% × B 重装全栈主力 80%）

> **目标升级**：彻底告别 v5 的“简笔画 + 4 页图文问卷”，重构为 **「冷暖双屏平行演进 × 可选主角性别（他/她）电影级水彩 & Flow 微动 × 拟物现实切片 × 966 条真实知乎高赞/沉默大多数对撞」**。  
> **数据底座已就绪**：`data/raw/` 已完成 **6 大议题共 966 条去重真实知乎回答**（每议题 146–176 条），可直接用于全量精炼！  
> **重构主分支**：`feat/v6-parallel-rebuild`  
> **关键红线**：官方报名截止 **2026-12-04 23:59** ｜ AI Works 提报窗口 **2026-12-05 10:00 — 2026-12-07 10:00**

---

## 一、v6 分工总览：A 专注美术拍板与双屏核心画布（~20%），B 扛起全部数据、引擎、音视频联调与上线（~80%）

按**物理文件硬隔离**划分独占写权限，彻底消除 Git 冲突，把全部数据工程、后端 AI/检索/统计、前端数据层/声场/短片渲染以及部署文案全权交给 **Track B（及 B 侧编码 Agent）**：

| 维度 | **Track A（极简核 ~20% · 审美拍板 & 双屏交互画布）** | **Track B（重装主力 ~80% · 966 条数据、全栈引擎、声场短片与上线）** |
| :--- | :--- | :--- |
| **独占可写目录** | `assets-pack/**`、`media/flow/**`、`web/public/art/**`、`web/public/flow/**`、`web/src/components/**`、`web/src/styles/**`、`web/src/lib/artRegistry.ts` | `data/curated/**`、`topics/**`、`web/public/topics/**`、`scripts/**`、`server/**`、`web/src/types/**`、`web/src/lib/{api,normalizer,soundEngine,v5Enricher}.ts`、`web/src/video/**`、`deploy/**`、`docs/PITCH_DECK.md` |
| **核心交付** | 1. 电影级水彩原画库（含「他/她」双性别配对图 + 手绘刘看山 4 表情）<br>2. Google Flow 4–6 段无缝微动循环<br>3. 冷暖双屏 + 可拖拽命运分割线 + 拟物切片与双锁屏结局 UI 组件 | **B1**：966 条真知乎语料精炼 → 6 议题全可玩 + 拟物现实切片 + 黑天鹅事件<br>**B2**：后端性别/原话自适应 AI 编织 + 独立裁判刻薄词护栏<br>**B3**：题库外实时知乎检索 + 同路人选择占比 API + 前端 `api.ts`/`normalizer.ts`/`domain.ts`<br>**B4**：Web Audio 双轨声场实时混音引擎（`soundEngine.ts`）+ Remotion 分屏 16s 短片升级（`web/src/video/**`）<br>**B5**：官方报名锁死 + \$800 K-Station 接入 + 知乎 OAuth + AI Works 上线 + 《产品说明计划书》 |

---

## 二、v6 融合契约（A / B 唯一对接面）

### 1. 主角性别与开场入局参数
- 请求 `POST /api/dilemma` 与 `POST /api/story` 新增可选字段：`gender?: "he" | "she"`（默认 `"she"` 或由前端开页「他 / 她」印章透传）。
- 前端据此自动切换对应性别的电影级水彩原画（`hero-split-he/she`、`stay-office-rain-he/she`、`go-campus-dusk-he/she` 等），后端据此微调第二/第三人称细节与称谓语境。

### 2. 每一幕扩展字段（向后兼容 v5，缺省优雅降级）
```ts
export interface RealitySliceV6 {
  kind: "wechat" | "email" | "sms-bill" | "medical" | "letter";
  sender: string;        // 例："银行账单提醒" / "导师 · 王教授" / "妈妈"
  timestamp: string;     // 例："第 1 年 · 凌晨 01:42"
  headline: string;      // 10-22 字一眼戳心标题
  body: string;          // 35-75 字真实感细节（含具体数字或生活瞬间）
}

export interface ClashVoicesV6 {
  survivorQuote: { eventId: string; authorName: string; votes: number; quote: string; sourceUrl: string };
  silentQuote:   { eventId: string; authorName: string; votes: number; quote: string; sourceUrl: string };
}

export interface BlackSwanEventV6 {
  triggerStamp: "cash" | "passion" | "time" | "fallback";
  threshold: number;     // 筹码跌破阈值触发，如 <= 28
  title: string;
  slice: RealitySliceV6;
  eventId: string;       // 必须 100% 源自 events.json
}
```
- 每页补充：`parallelGhostLine: string`（20–40 字，另一侧平行世界同一天正在发生的事）。
- 顶层补充：`corpusStats: { totalCorpus: number; goRatio: number; stayRatio: number; highVoteGoRatio: number; lowVoteStayRatio: number }`（驱动开局「幸存者偏差赌局卡」）。
- 新增同路人占比接口：`POST /api/telemetry/choice` `{ topicId, pageId, choiceId }` → `{ choiceRatio: number, sampleSize: number, sourceLabel: string }`。

---

## 三、966 条真实知乎原始数据盘点（已入库 `data/raw/`）

| 议题 ID | 议题名称 | 原始去重知乎回答数 | B1 目标状态 |
| :--- | :--- | :---: | :--- |
| `bigtech-to-phd` | 大厂裸辞读博 | **159** | `playable: true`（旗舰） |
| `tier1-vs-hometown` | 留一线（北上广深）vs 回老家 | **172** | `playable: true` |
| `civil-service-vs-private` | 应届考公 / 进体制 vs 进私企大厂 | **176** | `playable: true` |
| `pivot-to-ai` | 传统行业 / 零基础转行做 AI | **146** | `playable: true`（从 showcase 升级） |
| `study-abroad-vs-domestic` | 出国留学 vs 国内读研 / 直接工作 | **160** | `playable: true`（从 showcase 升级） |
| `love-vs-career` | 为爱奔赴异地 vs 留守自己的事业 | **153** | `playable: true`（v6 新增高共鸣议题） |
| **合计** | **6 大人生岔路口** | **966 条** | **全部 6/6 可玩，G0–G3 逐字门禁全绿** |

---

## 四、Track B 全套任务包（B1–B5，每段可直接复制给 B 侧编码 Agent 独立闭环执行）

### Task B1 · 966 条语料全量精炼 → 6 大可玩议题 + 拟物现实切片 + 黑天鹅事件

```markdown
请先阅读 `docs/TEAM_PLAN_V6.md`、`data/raw/manifest.json`、`scripts/build-topic-pack.mjs`、`scripts/upgrade-interactive-stories.mjs` 与 `scripts/validate-pack.mjs`。

【严格目录边界】
- 只修改：`data/curated/**`、`topics/**`、`web/public/topics/**`、`scripts/**`。
- 严禁修改：`web/src/components/**`、`assets-pack/**`、`media/**`。
- 铁律：严禁捏造或改写任何知乎原话！所有 `quote` 必须是 `data/raw/<topicId>.json` 中 `ContentText` 去 `<em>` 后的 100% 精确子串，`sourceUrl` 零 `utm_` 参数。

【任务目标】
1. 基于 `data/raw/` 中刚刚抓取的 6 大议题共 966 条真实知乎回答，升级并运行构建脚本：
   - 将全部 6 个议题（含 `pivot-to-ai`、`study-abroad-vs-domestic`、`love-vs-career`）升级为 `playable: true`；
   - 每个议题产出 **70–130 条**高信息密度逐字事件（优先挑选含年龄、薪资、房租、延毕/跳槽年限、心理崩溃或和解细节的原话），高赞（>=50赞）与沉默大多数（<=20赞）比例均衡。
2. 为 6 个议题的 `story.json`（真双分支 4 幕）补齐 v6 融合字段：
   - 顶层 `corpusStats`（真实统计出高赞与低赞的观点割裂）；
   - 每幕/每个选择补齐 `realitySlice`（拟物微信/邮件/银行账单/体检单/辞职信）、`parallelGhostLine`（20–40 字平行宇宙同日对照）、`clashVoices`（1 条高赞 + 1 条 <=20 赞逐字对线原话）、`kanshanRoast`（22–42 字嘴硬心软吐槽）；
   - 每议题配 2 张 `blackSwanEvents`（筹码见底触发的真实突发卡，绑定真实 `eventId`）与 `parallelEcho`。
   - 同步镜像到 `web/public/topics/`，更新 `topics/index.json`。
3. 升级 `scripts/validate-pack.mjs` 校验全部 6 个议题的 G0–G3 与 v6 字段完整性。

【验收标准】
`node scripts/validate-pack.mjs` 6/6 全 PASS，`node server/test.mjs` 全 PASS。
```

---

### Task B2 · 后端性别/原话自适应编织 + 独立裁判安全护栏（`server/engine/**`）

```markdown
请先阅读 `docs/TEAM_PLAN_V6.md`、`server/engine/storyEngine.mjs`、`server/engine/judge.mjs`、`server/engine/topicStore.mjs`、`server/test.mjs`。

【严格目录边界】
- 只修改：`server/engine/**`、`server/test.mjs`。
- 严禁修改：`web/src/components/**`、`assets-pack/**`。

【任务目标】
1. 升级 `storyEngine.mjs` 与 `topicStore.mjs`：
   - 接收并透传 `gender: "he" | "she"`、`userOpeningLine` 以及全部 v6 字段（`corpusStats`、`realitySlice`、`parallelGhostLine`、`clashVoices`、`blackSwanEvents`、`parallelEcho`）；
   - 当配置 K-Station / OpenAI 兼容 LLM 时，提取用户开场原话里的处境词（年龄、城市、月薪/房租、专业、伴侣等）与所选性别视角，自然融入开局赌局点评、第 1 幕现实切片与双锁屏结局寄语；
   - 铁律：全部 `quote`/`authorName`/`votes`/`sourceUrl` 100% 由服务端按 `eventId` 从 `events.json` 硬回填。
2. 升级 `judge.mjs`：
   - 对 `kanshanRoast` 与 `realitySlice.body` 增加刻薄词/人身贬低/制造极端恐慌/居高临下说教拦截，命中时自动从本地精修池局部自愈（`autoHealed: true`）。
3. 在 `server/test.mjs` 补充单测验证 v6 字段透传、性别参数、原话注入与违规自愈。

【验收标准】
`node server/test.mjs` 全 PASS，无密钥降级延迟 `<= 25ms`。
```

---

### Task B3 · 题库外实时知乎检索 + 同路人占比 API + 前端数据层契约升级

```markdown
请先阅读 `docs/TEAM_PLAN_V6.md`、`server/engine/dilemmaMatcher.mjs`、`server/index.mjs`、`web/src/types/domain.ts`、`web/src/lib/api.ts`、`web/src/lib/normalizer.ts`。

【严格目录边界】
- 只修改：`server/**`、`web/src/types/domain.ts`、`web/src/lib/api.ts`、`web/src/lib/normalizer.ts`、`web/src/lib/v5Enricher.ts`。
- 严禁修改：`web/src/components/**`、`assets-pack/**`，严禁在任何地方打印或硬编码 `ZHIHU_ACCESS_SECRET`！

【任务目标】
1. 实现 `server/engine/liveSearchPack.mjs`：当输入心事匹配 6 大议题置信度 `< 0.65` 且配置 `ZHIHU_ACCESS_SECRET` 时，实时调用 `zhihu_search`（`AbortSignal.timeout(2000)` + SHA-256 缓存 + `utm_` 清洗），确定性提取 100% 精确子串原话，配对 `clashVoices` 组装完整 v6 故事；无 Key/超时/429 时 `< 15ms` 优雅降级。
2. 实现 `server/engine/telemetryStore.mjs` 与路由 `POST /api/telemetry/choice`、`GET /api/telemetry/stats/:topicId`：零数据库，以知乎样本真实分布为先验基数叠加玩家选择，返回 `{ choiceRatio, sampleSize, sourceLabel }`，带轻度防刷限流。
3. 同步升级 `web/src/types/domain.ts`、`web/src/lib/api.ts`、`web/src/lib/normalizer.ts`，完整定义并透传 `gender`、`corpusStats`、`realitySlice`、`parallelGhostLine`、`clashVoices`、`blackSwanEvents` 及 `submitChoiceTelemetry()` API。
4. 在 `server/test.mjs` 用 Mock `fetch` 完整测试实时检索、429 降级、原文子串断言与 telemetry 接口。

【验收标准】
`node server/test.mjs` 与 `cd web && npm run build` 100% PASS。
```

---

### Task B4 · Web Audio 双轨沉浸声场混音引擎 + Remotion 分屏 16s 短片升级

```markdown
请先阅读 `docs/TEAM_PLAN_V6.md`、`web/src/lib/soundEngine.ts`、`web/src/video/ParallelLifeVideo.tsx`、`web/src/video/VideoStudioModal.tsx`、`web/src/video/shareCodec.ts`。

【严格目录边界】
- 只修改：`web/src/lib/soundEngine.ts`、`web/src/video/**`。
- 严禁修改：`web/src/components/**`、`assets-pack/**`。

【任务目标】
1. 升级 `web/src/lib/soundEngine.ts` 为「冷暖双轨实时混音引擎」（纯 Web Audio API 程序化合成 + 零外部大音频依赖）：
   - 暴露 `setSplitAudioBalance(ratio: number)`（`0` = 纯冷蓝雨夜：细腻雨丝粉红噪声 + 偶尔柔和键盘/时钟滴答；`1` = 纯暖金出发世界：柔和微风低通沙沙 + 温暖五声音阶风铃/和弦铺底），玩家左右拖动命运分割线时双轨平滑交叉淡入淡出（smooth `setTargetAtTime`），支持一键静音与自动解锁 AudioContext；
   - 新增拟物交互音效：`playPhoneVibrateSound()`（微信/短信震动嗡鸣）、`playStampThudSound()`（长按落章沉稳盖章声）、`playBlackSwanAlertSound()`（低沉心跳警示音）。
2. 升级 `web/src/video/ParallelLifeVideo.tsx` 与 `shareCodec.ts`：
   - 适配新版电影级水彩原画（根据 `gender` 读取对应 `art/v6/*.jpg`）与冷暖分屏构图，告别旧版简笔画 SVG；
   - 16s 竖屏短片编排升级为：`0-3s` 冷暖分屏开场（含用户原话）→ `3-11s` 4 幕人生抉择与拟物现实切片快剪 → `11-16s` 3 年后平行人生双世界对照卡 + 真实知乎金句落款；
   - 确保 `@remotion/web-renderer` 端侧导出带 AAC 配乐的 `.mp4` 稳定通过，URL Hash 分享码携带 `gender`。

【验收标准】
`cd web && npm run build` 零报错通过。
```

---

### Task B5 · 官方报名锁定、\$800 K-Station 接入、OAuth、AI Works 上线与《产品说明计划书》

1. **【死线：12/04 23:59 前】**：锁定知乎黑客松双人官方报名；申领并配置 \$800 K-Station API Key，实测全链路延迟 `<= 2.5s`；配置知乎 OAuth 回调地址。
2. **【死线：12/05 10:00 当天】**：合入主干后执行 `bash deploy/pack-aiworks.sh` 打包并上传知乎 AI Works 发布公网可玩 URL，第一时间完成提报。
3. **撰写 [docs/PITCH_DECK.md](file:///home/chenfeng/projects/active/zhihu-parallel-life/docs/PITCH_DECK.md)**：整理产品亮点、966 条真实知乎样本 G0–G3 逐字门禁实测表、冷暖双屏机制与零数据库安全架构，供评委评审直接阅读。

---

## 五、Track A 极简任务清单（~20%，主要由 A 侧 Agent 自动完成，人类仅做审美拍板）

- **A1**：全套电影级水彩原画（`he`/`she` 双性别核心场景 + 通用场景 + 切好的 4 张手绘刘看山表情）+ Google Flow 4–6 段无缝循环微动。
- **A2**：全屏冷暖双屏主舞台 UI（`OpeningSpread` 极简画卷 +「他/她」选择 + 开局幸存者偏差赌局卡、`SplitParallelStage` 可拖拽命运分割线 + 拟物现实切片 + 高赞/低赞隔空对线 + 长按落章、`ScrapbookEnding` 3 年后双手机锁屏对照 + 节点回溯重选）。
- **A3**：最终视觉把关与 90 秒一镜到底演示视频录制。

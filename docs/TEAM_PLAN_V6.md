# 《如果当初 · 知乎平行人生》v7 终版分工作战计划（方向 D+C 新海诚电影 × 5 大拓展模块 × 2,500+ 真知乎数据）

> **视觉定调（已拍板）**：**方向 D（纯粹新海诚光影胶片 × 双屏裂隙风，全屏电影黑边 + 强光影张力）** 为主舞台，融合 **方向 C（拟物深夜书桌 × 发光未来手机 × 档案账本桌）** 用于私密对话与账本馆场景；彻底清零白底圆角框与 Emoji，支持 **主角性别（他 / 她）切换**。  
> **数据底座（海量扩容）**：`data/raw/` 正在从 966 条扩容至 **8 大人生岔路口 · ~2,000–2,600 条去重真实知乎回答**（新增「裸辞创业/自由职业 vs 打工」「30 岁步入婚姻 vs 高质量独身」）。  
> **产品闭环（6 大模块，100% 复用现有骨架）**：
> 1. 扉页 · 新海诚双屏光隙宽银幕  
> 2. **模块 ① · 5–6 题情景快测「人生决策性格」+ 8 大原型卡**  
> 3. **模块 ② · 性格 × 千条知乎真数据「5 年平行人生预测曲线」**  
> 4. **模块 ③ · 冷暖光隙双屏 4 幕推演（复用现有双分支引擎 + 现实切片 + 黑天鹅）**  
> 5. **模块 ④ · 和「3 年后平行宇宙的自己」多轮 AI 对话（方向 C 深夜书桌剧场）**  
> 6. **模块 ⑤ · 独立可逛「知乎真实人生账本馆 / 幸存者偏差对照墙」（方向 C 档案桌）**  
> 7. **模块 ⑥ · 终极结局档案厅（双锁屏对照 + 多结局图鉴 + 一键保存 9:16 电影级海报 + 时光回溯 + Remotion 16s 短片）**

---

## 一、零冲突硬隔离分工（Track A 极简审美核 ~20% × Track B 重装主力 ~80%）

| 维度 | **Track A（~20% · 美术原画、Flow 动效 & 方向 D+C 前台舞台）** | **Track B（~80% · 2,500 条数据精炼、全栈 AI/对话/账本引擎、声场短片与上线）** |
| :--- | :--- | :--- |
| **独占可写目录** | `assets-pack/**`、`media/flow/**`、`web/public/art/**`、`web/public/flow/**`、`web/src/components/**`、`web/src/styles/**`、`web/src/lib/artRegistry.ts`、`web/src/App.tsx` | `data/curated/**`、`topics/**`、`web/public/topics/**`、`scripts/**`、`server/**`、`web/src/types/**`、`web/src/lib/{api,normalizer,soundEngine,v5Enricher}.ts`、`web/src/video/**`、`deploy/**`、`docs/PITCH_DECK.md` |
| **核心交付** | 1. 方向 D（新海诚光影，含他/她）+ 方向 C（深夜书桌/账本桌）统一高清原画集 + Google Flow 动态循环<br>2. 全屏宽银幕 6 大模块前端完整交互闭环（先以本地真实语料跑通，无阻塞等后端） | **B1**：8 大议题 2,000+ 真知乎回答清洗精炼 + 性格基因打标 + 6–8 题全可玩剧本与现实切片<br>**B2**：后端性别/性格/原话自适应编织 + 独立裁判护栏<br>**B3**：`/api/parallel-self/chat`（3 年后平行自己多轮 AI 对话）+ `/api/ledger/:topicId`（账本馆筛选）+ 实时知乎检索 + 同路人占比 API<br>**B4**：Web Audio 冷暖双轨声场混音 + Remotion 16s 短片适配新海诚原画<br>**B5**：**12/04 23:59 前锁死报名** + \$800 K-Station 接入 + OAuth + **12/05 10:00 AI Works 公网发布** + 《产品说明计划书》 |

---

## 二、Track B 全套重装任务包（B1–B5，可直接复制给 B 侧编码 Agent 闭环执行）

### Task B1 · 8 大议题 2,000+ 真知乎语料精炼 + 性格基因打标 + 全量可玩剧本池

```markdown
请先阅读 `docs/TEAM_PLAN_V6.md`、`data/raw/manifest.json`、`scripts/build-topic-pack.mjs`、`scripts/upgrade-interactive-stories.mjs` 与 `scripts/validate-pack.mjs`。

【严格目录边界】
- 只修改：`data/curated/**`、`topics/**`、`web/public/topics/**`、`scripts/**`。
- 严禁修改：`web/src/components/**`、`assets-pack/**`、`media/**`。
- 铁律：严禁捏造或改写任何知乎原话！所有 `quote` 必须是 `data/raw/<topicId>.json` 清洗 `<em>` 后的 100% 精确子串，`sourceUrl` 零 `utm_` 参数。

【任务目标】
1. 基于 `data/raw/` 中最新扩充的 **8 大议题共 2,000+ 条真实知乎回答**（含新增的 `pivot-to-ai`、`study-abroad-vs-domestic`、`love-vs-career`、`startup-vs-stable`、`marriage-vs-single`），重跑并升级提炼脚本：
   - 将 **全部 8 个议题**升级为 `playable: true`，每个议题产出 **100–200 条**高质量逐字事件（保留年龄、薪资、房租、延毕/跳槽/婚姻/负债等血肉细节），严格保证高赞（>=50赞）与沉默大多数（<=20赞）配比均衡；
   - 为每条事件自动标注 `geneAffinity: ("leap" | "anchor" | "endurance" | "regret")[]` 与 `yearBucket: "y0" | "y1" | "y3" | "y5"`，供「5 年预测曲线」与「知乎真实人生账本馆」按维度筛选；
2. 为 8 个议题的 `story.json` 补齐 v7 字段：`corpusStats`、`fiveYearBaseline`、每幕 `realitySlice`（拟物微信/邮件/银行账单/备忘录）、`parallelGhostLine`、`clashVoices`、`blackSwanEvents`、`kanshanRoast`、`parallelEcho`；
3. 同步镜像到 `web/public/topics/` 与 `topics/index.json`，更新 `scripts/validate-pack.mjs` 实现 8/8 全绿校验。

【验收标准】
`node scripts/validate-pack.mjs` 8/8 全 PASS，`node server/test.mjs` 全 PASS。
```

---

### Task B2 · 后端「性格 × 性别 × 原话」自适应推演 + 独立裁判安全护栏

```markdown
请先阅读 `docs/TEAM_PLAN_V6.md`、`server/engine/storyEngine.mjs`、`server/engine/judge.mjs`、`server/test.mjs`。

【严格目录边界】
- 只修改：`server/engine/**`、`server/test.mjs`。

【任务目标】
1. 升级 `POST /api/story` 与 `POST /api/dilemma`：接收并透传 `gender: "he" | "she"`、`personalityProfile`（4 维基因与原型名）、`userOpeningLine` 及全部 v7 字段（`fiveYearForecast`、`realitySlice`、`parallelGhostLine`、`clashVoices`、`blackSwanEvents`）；
2. 在配置了 K-Station / OpenAI 兼容 LLM 时，结合用户性格原型、性别与开场原话织入开局点评、第 1 幕现实切片与双锁屏结局寄语；所有知乎引文 100% 由服务端按 `eventId` 硬回填；
3. 升级 `judge.mjs` 拦截刻薄/恐慌/说教词并自动自愈，在 `server/test.mjs` 补全单测。

【验收标准】
`node server/test.mjs` 100% PASS，无 Key 降级响应 `<= 25ms`。
```

---

### Task B3 · 新增「3 年后平行自己多轮对话」+「真实人生账本馆」+「实时知乎检索 & 同路人占比」API

```markdown
请先阅读 `docs/TEAM_PLAN_V6.md`、`server/index.mjs`、`server/engine/dilemmaMatcher.mjs`、`web/src/types/domain.ts`、`web/src/lib/api.ts`。

【严格目录边界】
- 只修改：`server/**`、`web/src/types/domain.ts`、`web/src/lib/api.ts`、`web/src/lib/normalizer.ts`、`web/src/lib/v5Enricher.ts`。
- 严禁打印或硬编码 `ZHIHU_ACCESS_SECRET`！

【任务目标】
1. 新增 `POST /api/parallel-self/chat`（核心 AI 陪伴模块）：
   - 入参：`{ topicId, gender, archetypeName, userOpeningLine, chosenStance, messages: [{ role, content }] }`；
   - 扮演「3 年后选了相反道路的平行宇宙里的你」，以温暖克制、真实略带烟火气的口吻多轮回复用户追问，每次回复强制锚定并返回 1–2 条来自本议题 `events.json` 的真实知乎佐证原话（防幻觉、零鸡汤）；无 LLM Key 时走智能关键词检索本地真实语料生成高共鸣拟人回复；
2. 新增 `GET /api/ledger/:topicId`（真实人生账本馆筛选）：支持 `?stance=go|stay|mixed&tier=survivor|whisper&q=关键词&limit=40`，返回统计摘要 + 逐字原话卡片；
3. 实现 `server/engine/liveSearchPack.mjs`（题库外任意一句话实时调用 `zhihu_search` 动态装订，`<15ms` 优雅降级）与 `POST /api/telemetry/choice`（同路人选择占比无数据库统计）；
4. 同步在 `web/src/lib/api.ts` 与 `web/src/types/domain.ts` 暴露对应客户端函数与类型，并在 `server/test.mjs` 补齐单测。

【验收标准】
`node server/test.mjs` 与 `cd web && npm run build` 100% PASS。
```

---

### Task B4 · Web Audio 冷暖双轨声场混音 + Remotion 16s 短片适配方向 D 新海诚原画

```markdown
请先阅读 `docs/TEAM_PLAN_V6.md`、`web/src/lib/soundEngine.ts`、`web/src/video/**`。

【严格目录边界】
- 只修改：`web/src/lib/soundEngine.ts`、`web/src/video/**`。

【任务目标】
1. 升级 `web/src/lib/soundEngine.ts`：纯 Web Audio API 实现 `setSplitAudioBalance(ratio)`（左冷雨夜细雨声 ↔ 右暖黄昏微风/五声风铃实时交叉淡入淡出）+ 震动/落章/黑天鹅音效；
2. 升级 `web/src/video/ParallelLifeVideo.tsx` 与 `shareCodec.ts`：适配方向 D 新海诚原画（`art/v7/*.jpg`）、电影黑边画幅、性格原型徽章与 5 年曲线转场，保证 `@remotion/web-renderer` 端侧稳定导出带 AAC 配乐的 `.mp4`。

【验收标准】
`cd web && npm run build` 零报错。
```

---

### Task B5 · 官方报名锁定、\$800 K-Station 接入、知乎 OAuth、AI Works 上线与《产品说明计划书》

1. **【死线：2026-12-04 23:59 前】**：锁定知乎黑客松双人官方报名，申领配置 \$800 K-Station API Key，验证 OAuth 闭环；
2. **【死线：2026-12-05 10:00 当天】**：合入主干后执行 `bash deploy/pack-aiworks.sh`，上传知乎 AI Works 发布公网可玩链接并提报；
3. **撰写 `docs/PITCH_DECK.md`**：围绕「2,000+ 真知乎样本 × 新海诚电影双屏 × 性格测绘与 5 年预测 × 平行自己 AI 对话 × 真实人生账本馆」完成高含金量评审说明稿。

---

## 三、终版封板同步与最后交卷分工（2026-12-04 同步 @向东）

> **当前主干状态**：`origin/main` 与 `origin/feat/art` 已对齐封板（`8ccacb7` 及本条同步提交），所有模块已无损合入并通过全套自动化校验：
> - **数据门禁**：8/8 议题 `[PASS]`（共 **2,372 篇**去重真实问答、**560 条** 100% 逐字真迹，机构搬运号与营销签名已全部提纯清零）；
> - **后端引擎**：13/13 单测全绿（含 `/api/parallel-self/chat` 多轮去重引文、`/api/ledger/:topicId`、`/api/search/live` 跨库检索、`/api/telemetry/*` 同路人占比、知乎直答配额守卫及 HTTP 206 视频流）；
> - **前台体验**：完整保留全流程「女主 · 她 / 男主 · 他」视角切换与全库检索，并叠加扉页实时知乎原话回声条、窄屏底部防重叠、每幕「生活切片」展开卡、桌面端 `← / → / Enter / Esc` 键盘操控、终章一键复制 `#replay` 链接与海报保存状态反馈；
> - **云端部署包**：`deploy/aiworks-bundle.zip` 已按精简规则重新打包并通过独立沙盒冒烟校验（`70.32 MB`，199 个干净文件）。

### 待办交卷三步（12/04 23:59 锁报名 · 12/05 10:00 开启提报 · 12/07 10:00 截止）
- [ ] **1. 锁定报名 & 云端上线**：确认知乎黑客松双人报名锁定，将 `deploy/aiworks-bundle.zip` 上传至 AI Works（启动命令 `node server/index.mjs`），配置 `LLM_*` / `ZHIHU_ACCESS_SECRET` / `ZHIHU_CLIENT_*` 环境变量，拿到公网 HTTPS 地址；
- [ ] **2. 录制 90 秒演示视频**：按 `docs/PITCH_DECK.md` 末尾黄金动线录屏（含冷雨/暖弦混音与 16 秒配乐短片），上传拿到公开播放链接；
- [ ] **3. 回填链接 & 正式交卷**：将公网体验地址与演示视频链接回填至 `docs/PITCH_DECK.md` 第 6–7 行并推送，确认 GitHub 仓库设为 `Public` 后提交大赛表单。

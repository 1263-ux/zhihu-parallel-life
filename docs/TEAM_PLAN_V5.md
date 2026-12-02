# 《如果当初 · 知乎平行人生》v5 双人 + 双 Agent 零冲突协作作战手册

> **截止红线**：报名截止 **2026-12-04 23:59** ｜ 作品提报窗口 **2026-12-05 10:00 — 2026-12-07 10:00**  
> **仓库地址**：`https://github.com/1263-ux/zhihu-parallel-life`  
> **配套接口契约**：[API_CONTRACT_V5.md](file:///home/chenfeng/projects/active/zhihu-parallel-life/docs/API_CONTRACT_V5.md) · [SPEC.md](file:///home/chenfeng/projects/active/zhihu-parallel-life/docs/SPEC.md)

---

## 一、零合并冲突铁律：物理目录硬隔离

当两位开发者同时使用编码 Agent 高速推进时，避免 Git 冲突的唯一可靠方式是**按物理目录划定独占写权限**，双方仅通过冻结的 [API_CONTRACT_V5.md](file:///home/chenfeng/projects/active/zhihu-parallel-life/docs/API_CONTRACT_V5.md) 对接：

| 协作维度 | **Track A（体验、手绘分镜与配乐短片线）** | **Track B（AI 灵魂、精修台词与知乎实时检索线）** |
| :--- | :--- | :--- |
| **推荐分支前缀** | `feat/v5-a1-assets`、`feat/v5-a2-storybook` 等 | `feat/v5-b1-copy`、`feat/v5-b2-engine`、`feat/v5-b3-livesearch` |
| **独占可写目录** | `web/**`、`assets-pack/**` | `server/**`、`topics/**`、`scripts/**`、`deploy/**` |
| **严禁触碰目录** | 禁改 `server/**`、`topics/**`、`scripts/**` | 禁改 `web/**`、`assets-pack/**` |
| **共享只读基准** | `docs/API_CONTRACT_V5.md`、`.github/workflows/ci.yml` | 同左 |
| **人类主审焦点** | 首屏够不够静谧干净、钢笔尖描摹顺不顺、双页手账 3D 翻卡质感、导出的 `.mp4` 音画是否动人 | 叙事够不够诙谐带酸、看山吐槽能不能让人会心一笑、随便输一句冷门心事能否搜回真实知乎原答 |

---

## 二、GitHub 日常协作四步法

1. **拉取最新主干建分支**：
   ```bash
   git checkout main && git pull origin main
   git checkout -b feat/v5-b1-soul-copy
   ```
2. **本地自检三件套（与 `.github/workflows/ci.yml` 完全一致，耗时 `<20s`）**：
   ```bash
   node scripts/validate-pack.mjs
   node server/test.mjs
   cd web && npm run build
   ```
3. **严守密钥零入库底线**：
   - `ZHIHU_ACCESS_SECRET`、`LLM_API_KEY`、`LLM_BASE_URL`、`ZHIHU_CLIENT_SECRET` 仅通过本地 `~/.config/zhihu-cli/env` 或云平台环境变量注入，**绝不写入代码、测试快照或提交 `.env`**。
4. **小步提交 PR + 晚间 15 分钟互玩挑刺**：
   - 每完成一个独立子任务（如 B1、B2、B3）即提 PR 合入 `main`；
   - 每晚合并后，两人各自输入 3 句真实或刁钻的人生纠结实机走完 4 幕，当场修掉不好笑的吐槽或突兀的衔接。

---

## 三、Track B 队友专属：可直接复制给编码 Agent 的任务提示词（Task B1–B4）

> [!TIP]
> **使用方法**：队友 `git clone` 仓库后，直接将下方任意一个代码块**整段复制粘贴**给自己的编码 Agent（Claude Code / Antigravity / Codex / Cursor）即可独立闭环执行并自验。

### Task B1 · 「诙谐带酸 + 嘴硬心软」文案精修与 `殊途·同归` 配对

```markdown
请先完整阅读仓库内的 `docs/API_CONTRACT_V5.md`、`topics/bigtech-to-phd/events.json`、`topics/bigtech-to-phd/story.json` 和 `scripts/validate-pack.mjs`。

【严格目录边界】
- 你只能修改：`topics/**` 和 `scripts/validate-pack.mjs`。
- 严禁修改：`web/**`、`assets-pack/**`、`server/**`，且严禁改动任何 `events.json` 中的 `quote`、`sourceUrl`、`authorName`、`votes` 原始实证数据！

【任务目标】
升级 3 个可玩议题包（优先极致打磨旗舰 `topics/bigtech-to-phd/story.json`，同步升级 `topics/tier1-vs-hometown/story.json` 与 `topics/civil-service-vs-private/story.json`）：
1. 将每页 `narrative`（60–95字）打磨为「温暖但藏着成年人辛酸的轻幽默」——有具体生活细节（如凌晨工位冷掉的美式、导师邮件、房租账单、父母电话），拒绝苦情鸡汤、拒绝宏大官话。
2. 为每个 `choices[]` 补充 `docs/API_CONTRACT_V5.md` 定义的 3 个 v5 字段：
   - `kanshanRoast`：22–42 字刘看山「嘴硬心软」即时吐槽（点选瞬间弹出；只调侃成年人在现实筹码前的逞强与拉扯，严禁嘲讽玩家人格或知乎答主，让人会心一笑）；
   - `roastMood`：从 `"eye-roll" | "sip-tea" | "sigh" | "soften"` 中精准匹配；
   - `nextSceneTag`：从 `"night-desk" | "pack-box" | "lab-lamp" | "rain-convenience" | "train-sunset" | "morning-window"` 中为 `go` 与 `stay` 分配不同镜头，使不同选择拼出真正不同的短片分镜。
3. 在每个可玩议题的 `story.json` 顶层新增 `parallelEcho`（「殊途 · 同归」折页）：从本议题 `events.json` 中精选 1 条 `go` 真实事件与 1 条 `stay` 真实事件，写出 `title`、`insight`（<=55字，点破两条相反选择撞上的同一种人生况味）以及 `kanshanGentleLine`（手账末尾看山卸下嘴硬后的唯一一句温柔真话）。
4. 更新 `scripts/validate-pack.mjs`：新增校验 `kanshanRoast` 长度/非空、`roastMood` 与 `nextSceneTag` 枚举合法性、`parallelEcho` 引用的事件与 `events.json` 100% 一致，且零居高临下说教词。

【验收标准】
运行 `node scripts/validate-pack.mjs` 与 `node server/test.mjs` 100% 通过，且 `git status` 确认未触碰 `web/` 与 `assets-pack/`。
```

---

### Task B2 · 用户开场原话贯穿 + Prompt 调优 + 独立裁判刻薄词护栏

```markdown
请先阅读 `docs/API_CONTRACT_V5.md` 以及 `server/engine/dilemmaMatcher.mjs`、`server/engine/storyEngine.mjs`、`server/engine/judge.mjs`、`server/test.mjs`。

【严格目录边界】
- 你只能修改：`server/engine/**` 和 `server/test.mjs`。
- 严禁修改：`web/**`、`assets-pack/**`。

【任务目标】
1. 用户开场原话首尾贯穿：
   - 在 `POST /api/story` 响应中透传 `userOpeningLine`（即用户在极简扉页输入的那句话）以及 `parallelEcho`；
   - 优化 `storyEngine.mjs` 的在线编织与 `POST /api/closing` Prompt：提取用户原话里的具体处境词（如年龄、城市、熬夜/首付/专业等），自然融入第 1 幕开篇铺垫、选项 `kanshanRoast` 微调以及手账结尾寄语，呼应「这不是别人的故事，也是我们的故事」。
   - 严守铁律：LLM 依然只允许引用真实 `eventId`，`quote` 与 `sourceUrl` 必须 100% 由服务端从 `events.json` 按 ID 硬回填！
2. 升级独立裁判 `server/engine/judge.mjs`：
   - 在现有 `citedEventIds` 存在性校验与反说教校验基础上，新增对 `kanshanRoast` 的安全审查（拦截任何辱骂、人身贬低、制造恐慌或替用户武断下定论的语句）；
   - 一旦检测到某条 `kanshanRoast` 违规或缺失，自动从本地 `story.json` 人工精修池局部自愈（标记 `autoHealed: true`），绝不报错中断请求。
3. 在 `server/test.mjs` 中新增单元测试：验证 `userOpeningLine` 透传、`parallelEcho` 完整性、以及恶意/刻薄 `kanshanRoast` 被 `judge.mjs` 100% 拦截自愈。

【验收标准】
运行 `node server/test.mjs` 全部 PASS，无外部 Key 时降级响应 `<=20ms`。
```

---

### Task B3 · 题库外「任意一句话 → 实时知乎检索」双轨兜底引擎

```markdown
请先阅读 `docs/API_CONTRACT_V5.md`（§3.2 实时检索契约）、`server/engine/dilemmaMatcher.mjs`、`server/engine/storyEngine.mjs` 和 `server/index.mjs`。

【严格目录边界】
- 你只能新增/修改：`server/engine/liveSearchPack.mjs`、`server/engine/{dilemmaMatcher,storyEngine}.mjs`、`server/index.mjs`、`server/test.mjs`。
- 严禁修改：`web/**`、`assets-pack/**`，严禁打印、回显或硬编码 `ZHIHU_ACCESS_SECRET`！

【任务目标】
实现 `server/engine/liveSearchPack.mjs`，解决评委在开页随手输入题库外话题（如“谈了五年异地恋要不要辞职去他在的城市”“35岁被裁要不要回县城开店”）时的真实知乎故事驱动：
1. 触发条件：当 `analyzeDilemma` 匹配现有议题的 `confidence < 0.68`（且未强制指定已知 `preferredTopicId`）时：
   - 若配置了 `process.env.ZHIHU_ACCESS_SECRET`，使用原生 `fetch` 调用 `GET https://developer.zhihu.com/api/v1/content/zhihu_search?Query=<提炼的2-4个核心检索词>&Count=8`，携带 `Authorization: Bearer $ZHIHU_ACCESS_SECRET` 与 `X-Request-Timestamp: <unix_seconds>`，`AbortSignal.timeout(1800)`，并做进程内 SHA-256 查询缓存。
2. 100% 逐字真话抽取（零幻觉）：
   - 清理返回项 `ContentText` 中的 `<em>`/`</em>` 标签，剥离 `Url` 中的 `?utm_*` 参数；
   - 用确定性分句逻辑提取 `18–68` 字含真实经历语境的完整原句作为 `quote`，强制断言 `cleanContentText.includes(quote) === true`；
   - 保留真实 `AuthorName`（空值统一兜底为 `"知乎用户"`）、`AuthorBadgeText`、`VoteUpCount`。
3. 动态组装符合 `StoryResponseV5` 契约的 4 幕故事（分配 `night-desk -> pack-box -> rain-convenience -> morning-window` 通用主角镜头 + 温和机智的通用看山吐槽 + 由两条不同倾向回答构成的 `parallelEcho`），标记 `sourceMode: "live-zhihu-search"` 与 `sourceNotice: "已实时从知乎检索 N 条同路人真实回答装订"`。
4. 优雅降级：若未配置密钥、网络超时、`429` 或有效原句不足 3 条，在 `<15ms` 内无缝回退至最近似精修包，标记 `sourceMode: "closest-pack-fallback"` 并附诚实 `sourceNotice`。
5. 在 `server/test.mjs` 中通过 Mock `fetch` 完整测试：① 正常实时检索装订与 `utm_` 清洗、② `429`/超时极速降级、③ 原文字串 100% 一致性断言。

【验收标准】
运行 `node server/test.mjs` 100% 通过。
```

---

### Task B4 · 官方报名、\$800 K-Station 接入、知乎 OAuth 与 AI Works 真机上线

```markdown
【关键时间节点与操作清单（Track B 人类 + Agent 配合）】
1. 【12/04 23:59 报名死线前】登录知乎黑客松官方报名页完成双人组队信息锁定，联系官方助手申领 $800 K-Station（看山工作台）API 额度。
2. 拿到 K-Station Key 后，在本地（勿入 Git）配置：
   export LLM_BASE_URL="<K-Station OpenAI 兼容地址>"
   export LLM_API_KEY="<你的 Key>"
   export LLM_MODEL="<推荐高速模型>"
   启动 `node server/index.mjs`，实测 `/api/dilemma` + `/api/story` 端到端延迟 <= 2.5s。
3. （可选冲最佳社区人气奖）在开放平台配置知乎 OAuth 回调地址，设置 `ZHIHU_CLIENT_ID` 与 `ZHIHU_CLIENT_SECRET`，实测登录、显示昵称与退出闭环。
4. 【12/05 10:00 提报开启当天】运行 `bash deploy/pack-aiworks.sh` 生成最新 `deploy/aiworks-bundle.zip`（确认 0 密钥、0 node_modules），上传知乎 AI Works / CloudBase 公网环境，第一时间提交可玩链接开始积累社区点赞与试玩人气！
```

---

## 四、Track A 任务全景对照（`web/**` & `assets-pack/**`）

- **Task A1（已完成）**：`assets-pack/` 6 幕人物湿水彩 `<tag>.wash.jpg` + 中心线笔顺 `<tag>.strokes.json`（含 `tipPoints` 与双姿态微动）+ 4 枚看山吐槽表情贴纸 + 16.0s 原创治愈配乐 `bgm-warm-sketchbook.wav`。
- **Task A2**：零壳层 *Florence* 极简开页（单条铅笔横线 `写下你此刻最想写的一句话` + 右下角隐藏式 `创作手记 · ⓘ`）+ `<AliveSketchScene />` & `<PenNibCursor />` 钢笔尖实时作画 + 点击选项 `0ms` 刘看山气泡吐槽节拍。
- **Task A3**：摊开式双页《人生手账》（`ScrapbookEnding.tsx`）— 4 张和纸胶带拍立得手账卡支持 **3D 翻转查看真实知乎答主原话与原链** + 1 处可掀开的 **「殊途 · 同归」半透明硫酸纸折页**。
- **Task A4**：分支拼接配乐短片（`ParallelLifeVideo.tsx`）— 按玩家本局 4 次选择的 `nextSceneTag` 动态拼装 16s 手绘短片 + `<Audio>` 合成温暖配乐，`renderMediaOnWeb` 端侧直出带 H.264 视频轨与 AAC 音轨的 `.mp4`。

---

## 五、五日冲刺甘特里程碑（12/02 → 12/07 10:00）

| 日期 | Track A（体验与短片线） | Track B（AI 灵魂与上线线） | 当日合流验收线 |
| :--- | :--- | :--- | :--- |
| **12/02** | 完成 A1–A4 核心闭环与本地构建验证 | 认领分支；完成官方报名组队；启动 Task B1 精修台词池 | 本地跑通「极简一句话入局 → 钢笔实景作画 → 手账翻卡 → 带配乐 MP4 导出」 |
| **12/03** | 精调钢笔落笔手感、翻书音效与窄屏排版 | 完成 Task B1 + B2（原话贯穿与裁判护栏）+ B3（`zhihu_search` 实时检索） | 合并 `main`，题库内外任意输入一句话均能流畅装订成书 |
| **12/04** | 全量视觉走查与导出耗时压测（`<=45s`） | **23:59 前锁死官方报名！** 接入 \$800 K-Station Key 与 OAuth 联调 | 全功能 Feature Freeze |
| **12/05** | 邀请 3 位陌生用户冷启动盲测，微调文案笑点与留白 | **10:00 通道开启即上传 AI Works 上线公网版**，抢占活动广场首日曝光 | 公网 URL 零报错稳定试玩 |
| **12/06–12/07** | 录制 **90 秒一镜到底高感染力演示视频** | 撰写高含金量《产品说明计划书》+ 终版密钥安全复检 | **12/07 10:00 截止前提前锁定全部终审材料** |

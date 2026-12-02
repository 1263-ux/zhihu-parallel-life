# 《如果当初 · 知乎平行人生》六层可移植性与 Auto-Research 配方反哺深度研究

> **文档定位**：面向赛后工程演进、跨平台迁移与主线项目反哺的架构研究报告  
> **交叉对标基线（只读调研）**：  
> - 主线纲领：`Auto-Research-核心纲领.md`（P0–P3 路线图、CP0–CP3 里程碑、受控执行与独立盲审准则）  
> - 执行与配方底座：`/home/chenfeng/projects/active/auto-research-agentarts`（`src/autoresearch/engine.py`、`research_recipe.py`、`docs/recipe-research/rsi-delivery.md`、`docs/portable-workbench.md`）  
> - 外部记忆底座：`/home/chenfeng/projects/evergreen/open-knowledge-studio`（文件化信任边界 `raw/ -> drafts/ -> wiki/`、Node-BM25 零向量库精准召回）  
> **核心结论**：本项目不仅是一部参赛互动绘本，更是一次在真实外部 API 限流（429 / 日配额 100）、浏览器端无服务端算力（WebCodecs 导出）、严格证据保真（100% 逐字引文门禁）约束下跑通的 **「定性社区语料 Auto-Research 最小闭环验证」**。

---

## 第一部分：六层可移植性架构矩阵（6-Layer Portability Matrix）

为了让作品在比赛期间稳稳跑在知乎 AI Works（腾讯云 CloudBase），并在赛后**零重构迁移**至任意云平台、任意大模型、任意社区数据源及自有商业安全 IP，系统在设计上严格切分为六个正交解耦层：

```mermaid
flowchart TB
    L6["Layer 6 · 角色与 IP 隔离层\ncharacter-adapter.json / character.ts\n比赛期：刘看山官方素材 ⇄ 赛后：纸鸢向导自有 IP"]
    L5["Layer 5 · 跨端视频与光栅视觉层\nParallelLifeVideo + assets-pack 光栅烘焙\n@remotion/player 实时预览 · renderMediaOnWeb 浏览器导出 · CLI 1080p 渲染"]
    L1["Layer 1 · 纯数据议题包层\ntopics/<topicId>/{topic,corpus,events,story,spectrum,assets,scorecard}.json\n引擎代码冻结，新增议题 = 跑一遍流水线"]
    L3["Layer 3 · 多模型 Provider 路由层\nK-Station ($800) → 知乎直答 (熔断保护) → 本地 <100ms 确定性兜底"]
    L2["Layer 2 · 部署运行时适配层\nAI Works ZIP (CloudBase) · Vercel / CF Workers · 纯静态 GitHub Pages"]
    L4["Layer 4 · 内容源适配器层\n比赛期锁定 zhihu-cli ⇄ 赛后扩展 Reddit / HN / 小红书 / ArXiv 访谈"]

    L4 --> L1
    L1 --> L3
    L3 --> L2
    L1 --> L5
    L6 --> L5
```

### 六层解耦总览表

| 层级 | 核心契约 / 边界文件 | 比赛期实现（Hackathon Mode） | 赛后迁移目标（Post-Contest Mode） | 切换改动量 |
| :--- | :--- | :--- | :--- | :---: |
| **1. 议题包层**<br>*(Topic Pack)* | `topics/<topicId>/*.json`<br>`topics/index.json` | 1 旗舰（`bigtech-to-phd`）+ 2 轻量（`tier1-vs-hometown`、`civil-service-vs-private`）+ 2 展示 | 任意人生/职业/医疗决策/科研选题议题包；支持热加载目录与静态预打包 | **0 行引擎代码**（仅新增数据目录） |
| **2. 部署运行时层**<br>*(Runtime)* | `server/index.mjs`<br>`deploy/pack-aiworks.sh`<br>`web/public/topics/` | 知乎 AI Works（腾讯云 CloudBase 无状态 Node ZIP，不含 `node_modules`，无写盘 DB） | ① Vercel / Cloudflare Workers 边缘函数；<br>② Docker / 自建 VPS；<br>③ **100% 纯静态托管**（OSS / GitHub Pages） | 仅改部署脚本或直接托管 `web/dist` |
| **3. 大模型层**<br>*(LLM Provider)* | `server/providers/`<br>`server/.env.example` | 主力 K-Station（`LLM_BASE_URL` 兼容 OpenAI）+ 副通道知乎直答（带 `X-Request-Timestamp` 与 429 熔断）+ 本地确定性降级 | DeepSeek / OpenAI / Claude 代理 / 本地 Ollama / vLLM，共享同一套超时、哈希 LRU 缓存与自动降级 | **仅改 3 个环境变量** |
| **4. 内容源适配层**<br>*(Data Source)* | `scripts/fetch-zhihu.mjs`<br>`corpus.json` 标准结构 | 严格仅调用知乎官方 `zhihu-cli search zhihu` | 插件化接入 Reddit、Hacker News、豆瓣/小红书公开经验帖、口述史、ArXiv 论文审稿回复 | 新增 1 个 `fetch-<source>.mjs` 适配器 |
| **5. 视频与渲染层**<br>*(Video Engine)* | `ParallelLifeVideo.tsx`<br>`assets-pack/manifest.json` | 离线烘焙水彩光栅图 + `@remotion/player` + `renderMediaOnWeb`（WebCodecs）+ `#replay=` 零存储回放 | 本地 `@remotion/cli` 批量渲染 1080p/4K 视频矩阵、播客视频化组件库 | **0 行组件改动**（三端共用同一组件） |
| **6. 角色与 IP 层**<br>*(Character / IP)* | `assets-pack/character-adapter.json`<br>`web/src/config/character.ts` | `activeProfile: "hackathon-liukanshan"`（接入飞书官方《看山三视图》《刘看山动态》，仅限赛事期非商用） | `activeProfile: "post-contest-open"`（一键切换内置 MIT/CC-BY 开源形象「纸鸢向导」`companion-fox-generic.svg` 或品牌自有 IP） | **修改 1 行配置字段** |

---

### 各层关键工程细节与避坑实证

#### 1.1 部署运行时层：从 CloudBase 无状态约束到「三级栖息能力」
知乎 AI Works 部署环境存在三大硬约束：**上传包禁带 `node_modules`**、**后端容器无持久化本地磁盘/数据库**、**公网评审期突发访问不可控**。我们的应对架构天然赋予了项目极强的跨平台生命力：
- **零原生依赖（Zero Native Addons）**：`server/` 仅使用 Node.js 20/24 原生 `node:http`、`node:crypto`、`fetch` 与纯 JS 模块，避免 `better-sqlite3`、`canvas`、`sharp` 等 C++ 编译包在云端构建失败。
- **状态外置到 URL 与静态包**：单局轨迹不存服务端数据库，而是经紧凑编码写入 `#replay=<base64url>`；议题资产在构建期同步注入 `web/public/topics/`。即便后端完全下线，`web/dist` 放到任何静态文件服务器依然是一套完整可玩、可回放、可导出视频的独立应用（与 `auto-research-agentarts/docs/portable-workbench.md` 的「零外部服务独立只读交接包」理念完全同构）。

#### 1.2 内容源适配层：统一 `RawCorpusItem` 契约
抽取门禁（`G1`）与故事编织器（`G2`）只依赖标准化的 `topics/<topicId>/corpus.json` 数组，不耦合知乎私有字段：
```json
{
  "contentId": "source-unique-id",
  "sourceType": "zhihu | reddit | hackernews | interview",
  "sourceUrl": "https://www.zhihu.com/question/.../answer/...",
  "title": "问题或帖子标题",
  "authorName": "匿名或脱敏署名",
  "authorBadge": "领域/背景标签",
  "votes": 14,
  "ContentText": "原始连续正文文本（供 G1 确定性归一化子串门禁校验）"
}
```
赛后扩展至英文社区（如 Reddit `r/PhD` vs `r/cscareerquestions`「Leave FAANG for PhD?」）时，只需新增 `scripts/fetch-reddit.mjs` 输出上述结构，下游串行抽取、逐字子串门禁、声音光谱分位数计算即可原样复用。

#### 1.3 视频与渲染层：为什么「离线光栅烘焙」是跨浏览器一致性的唯一正解
在早期技术探针中我们发现：`@remotion/web-renderer`（`renderMediaOnWeb`）通过在 Canvas 上模拟绘制 DOM 并送入 WebCodecs 编码，**不支持 SVG `feTurbulence` / `feDisplacementMap` 滤镜**，且 Safari 对复杂 CSS `filter` 兼容性极差。
- **架构裁决**：将多倍频周期冷压棉纸纹理（`paper-texture.png`）、湿画法边缘水痕（capillary pigment ring）与减色法水彩釉染全部离线烘焙为 `assets-pack/*.jpg` 真实像素，运行时仅使用 `<img>`/`<Img>` 与 `transform` / `opacity`。
- **可移植收益**：无论是桌面 Chrome、移动端 Safari WebView、浏览器端 WebCodecs 导出，还是服务端 Remotion CLI 渲染，四处看到的画面**逐像素一致**，且彻底消除了实时 SVG 滤镜带来的移动端掉帧。

#### 1.4 角色与 IP 隔离层：严格履行官方非商用条款
根据官方手册《原创、内容与知识产权》条款：**“比赛开放的刘看山形象仅可在比赛期间使用；赛后相关元素禁止商用，商用需联系知乎取得正式授权。”**
为此我们将所有与刘看山相关的视觉路径、称谓、角色口吻抽离至 `assets-pack/character-adapter.json`：
- **赛事期间**：`activeProfile = "hackathon-liukanshan"`，支持无缝挂载官方飞书附件 `看山三视图.zip` 与 `刘看山动态.zip` 的多表情槽位（`idle / curious / gentle / spectrum`）；
- **赛后开源或商业化孵化**：将 `activeProfile` 切为 `"post-contest-open"`，系统自动切换为原创折纸飞鸟形象 **「纸鸢向导」**（`companion-fox-generic.svg`）及通用观察员文案，彻底杜绝赛后 IP 侵权隐患。

---

## 第二部分：反哺 Auto-Research 与 Open Knowledge Studio 的完整蓝图

仔细对照 `Auto-Research-核心纲领.md`、`auto-research-agentarts` 源码与本项目的工程实践，可以发现两者并非松散类比，而是在**核心控制流、防幻觉门禁、预算/限流账本与科学诚实性边界**上存在严格的**同构映射（Isomorphism）**。

### 2.1 核心概念逐项映射表

| Auto-Research / OKS 核心机制 | 主线仓库对应模块（只读核对） | 本项目（`zhihu-parallel-life`）实装形态 | 可直接反哺主线的工程经验 |
| :--- | :--- | :--- | :--- |
| **参数化研究配方**<br>*(Research Recipe)* | `src/autoresearch/research_recipe.py`<br>`research-recipe-v1`（8 字段受限 JSON，`ordered_methods` + `evaluation_ref`） | `scripts/build-topic-pack.mjs` + `topic.json`：<br>`G0 语料 -> G1 串行抽取 -> G2a 剧情编织 -> G2b 独立裁判 -> G3 合规光谱` | 为 Auto-Research 提供首个**非数值表格类（定性文本证据合成）标准配方样例** `qualitative-evidence-pack-v1` |
| **生成与裁判分离**<br>*(Generate vs. Judge)* | `engine.py`：`observe()` 剥离 `final_evaluation`；`submit()` 强制核验 `observation_sha256` 与 `evidence_trial_ids` | **双层隔离裁判**：<br>① 确定性子串校验 `norm(raw).includes(norm(quote))` + 后端按 `eventId` 强制回填原文；<br>② 独立叙事裁判检查立场平衡与反说教语态 | 证明「**模型只许输出证据 ID，宿主按 ID 回填原文**」能以 0 额外 Token 成本根除引文幻觉 |
| **受控串行、幂等预留与中断核对**<br>*(Serial Harness & Reconcile)* | `engine.py`：SQLite `BEGIN IMMEDIATE` 串行锁、`request_id + fingerprint` 幂等、失败计入预算、`reconcile_interrupted(..., confirm_stopped=True)` | 直答 3 并发触发 `16/19` 429 后的架构演进：单并发串行、`>=2.5s` 间隔、指数退避、`.cache/<contentId>.json` 磁盘幂等快照 | 验证了外部受限 API 下「未知中断绝不盲目重跑，按确定性内容指纹恢复」的工程必要性 |
| **外环 RSI 采用/回退状态机**<br>*(Keep / Revert / Pending)* | `docs/recipe-research/rsi-delivery.md`：`recipe_improvement.py` 基于冻结基准与目标对裁决 `keep / revert / pending` | **旗舰黄金样本回归门禁**：每次修改抽取/编织提示词后先重跑旗舰 `bigtech-to-phd` 比对 `scorecard.json`；线上违规自动 `autoHealed` 回退 `story.json` | 将 `scorecard.json` 升级为 `recipe-improvement-result-v1` 兼容件，即可直接跑通文本配方 Level-A RSI |
| **科学诚实性与反过度外推**<br>*(Scientific Honesty)* | `research_recipe.py` 固定输出 `scientific_validation: false`；`DESIGN.md` 严禁把复算或样本相关性包装成因果新发现 | **「声音光谱」替代「人群分布」**：明确揭示搜索样本中位赞数仅 `2–14` 赞，拒绝捏造「X% 的人读博后悔」，刘看山「只评判证据，不评判选择」 | 为面向公众的 AI 研究产品提供了兼顾**统计学诚实性**与**情感共鸣力**的交互范式 |
| **文件化分层记忆与精准召回**<br>*(OKS Memory & Node-BM25)* | `open-knowledge-studio`：`raw/ -> drafts/ -> 人审 -> wiki/` + SQLite FTS5 `Node-BM25`（`R@1=0.825~0.920`，`p50=31~93ms`） | `data/raw/`（原始语料）→ `.cache/`（抽取候选）→ `G1–G5` 门禁与 20% 人工抽检 → `topics/<id>/events.json`（可信记忆） | 赛后可直接用 OKS `Node-BM25` 索引全部议题 `events.json`，实现零向量库、30ms 级跨议题真实经历精准召回 |

---

### 2.2 把「议题包流水线」形式化为 Auto-Research 标准配方

在 `auto-research-agentarts/src/autoresearch/research_recipe.py` 中，一份合法的 `research-recipe-v1` 只包含 8 个受限字段（`schema_version`、`id`、`version`、`question`、`scope_match`、`need`、`ordered_methods`、`on_no_match`），每个方法必须绑定精确的 `(method_id, evaluation_ref)` 二元组。

本项目的议题包构建流程可以直接表达为如下 `research-recipe-v1` 规范件（赛后可直接迁入 `auto-research-agentarts/examples/research-recipes/narrative-evidence-pack-v1.json`）：

```json
{
  "schema_version": "research-recipe-v1",
  "id": "narrative-evidence-pack",
  "version": 1,
  "question": "如何从有偏社区长文语料中抽取零幻觉亲历事件，并组装为双立场均衡、非评判性的交互证据包？",
  "scope_match": {
    "domain": "qualitative-corpus",
    "contract": "topic-pack-v4"
  },
  "need": "build_verified_pack",
  "ordered_methods": [
    {
      "method_id": "corpus.dedup-and-clean-urls",
      "evaluation_ref": "g0-corpus-diversity-and-utm-strip-v1"
    },
    {
      "method_id": "extract.serial-verbatim-events",
      "evaluation_ref": "g1-normalized-substring-and-stage-balance-v1"
    },
    {
      "method_id": "synthesize.id-bound-branching-story",
      "evaluation_ref": "g2a-citation-id-referential-integrity-v1"
    },
    {
      "method_id": "judge.independent-non-judgmental-audit",
      "evaluation_ref": "g2b-blind-stance-and-tone-judge-v1"
    },
    {
      "method_id": "summarize.upvote-voice-spectrum",
      "evaluation_ref": "g3-compliance-and-sample-honesty-v1"
    }
  ],
  "on_no_match": "wait"
}
```

#### 配套方法卡（`research-method-card-v1`）的知识沉淀价值
在 `research_recipe.py` 的 `validate_method_card` 设计中，`applicability`（`requires / not_applicable / uncertain`）与 `feedback_branches`（观察到的异常 → 下一步建议 → 所需证据）专门用于记录经验教训而不越权执行代码。我们在黑客松实测中踩出的三条关键经验，恰好构成标准方法卡条目：
1. **并发限流分支**：当观察到 `HTTP 429 rate > 10%` 或日配额 `<= 100` 时 → 切换 `concurrency=1` + `spacing>=2500ms` + 基于 `sha256(prompt + contentId)` 的磁盘幂等账本；
2. **纯观点噪音分支**：当回答仅有宏大议论而无个人时间线经历时 → 抽取器合法返回 `events: []`，绝不强行凑数（实测知乎直答在此规则下实现了 `16/16` 原文逐字校验通过）；
3. **高赞幸存者偏差分支**：当 `median(votes) <= 15` 且 `max(votes) >= 500` 时 → 禁用饼图/百分比结论，强制路由至 `summarize.upvote-voice-spectrum` 呈现沉默大多数低语。

---

### 2.3 账本对账（Ledger Reconcile）与 Level-A RSI 自进化闭环设计

在 `Auto-Research-核心纲领.md` 的 **CP1（护栏与预算账本）** 与 **CP3（固定代码与模型，迭代 Recipe 并给出 `keep / rollback / inconclusive` 结论）** 中，最核心的工程难点是：**如何在不重跑昂贵请求的前提下，可复验地比较两版 Recipe 的优劣？**

本项目演进出的 **「双层账本（`.cache/` + `scorecard.json`）」** 与 `auto-research-agentarts` 的 **SQLite `trials` + 外环 `recipe-improvement-result-v1`** 形成如下闭环：

```mermaid
flowchart LR
    subgraph Inner["内环：受控幂等执行 (对应 engine.py)"]
        Raw["冻结语料快照\ncorpus.json (data_sha256)"] --> Cache["幂等请求账本\n.cache/<contentId>.json\n记录模型/耗时/429重试/原始输出"]
        Cache --> Gate["确定性门禁 G0-G3\nvalidate-pack.mjs"]
        Gate --> Score["单轮证据账本\nscorecard.json"]
    end

    subgraph Outer["外环：配方 RSI 裁决 (对应 recipe_improvement.py)"]
        Score --> Compare{"对比黄金基准\n(如旗舰 bigtech-to-phd)"}
        Compare -- "G1逐字率不降 & 阶段/立场覆盖提升\n& 独立裁判 0 违规" --> Keep["keep：晋升有效配方 v(N+1)"]
        Compare -- "任一硬门禁退化或触发幻觉" --> Revert["revert：保留原配方 vN\n失败消耗仍记入账本"]
        Compare -- "限流中断 / 缓存未齐备" --> Pending["pending：执行 reconcile 核对\n绝不静默跳过"]
    end
```

#### 从 `scorecard.json` 到 Auto-Research 复验包的字段对齐
```json
{
  "schemaVersion": "topic-scorecard-v4",
  "topicId": "bigtech-to-phd",
  "corpusSha256": "<frozen-corpus-sha256>",
  "recipeRef": { "id": "narrative-evidence-pack", "version": 4 },
  "gates": {
    "G0_corpus": { "passed": true, "itemCount": 30, "distinctSources": 6, "medianVotes": 11 },
    "G1_verbatim": { "passed": true, "rawPassRate": 0.97, "shippedVerbatimRate": 1.0, "eventCount": 22, "stagesCovered": 5, "stanceRatio": { "go": 0.41, "stay": 0.36, "mixed": 0.23 } },
    "G2_story_judge": { "passed": true, "allCitedIdsExist": true, "reachableEndings": 3, "judgeViolations": 0 },
    "G3_compliance": { "passed": true, "cleanUrls": true, "impersonationCount": 0, "secretsFound": 0 }
  },
  "scientificValidation": false
}
```
- **零回归基准（CP2/CP3 对照）**：将 `topics/bigtech-to-phd/` 冻结为黄金锚点集（如同 Auto-Research 中的 `matbench-steels-v1` 或 CP2 的 Python/Java 锚点题）。任何针对抽取提示词或分镜编织策略的修改（候选配方 `v5`），必须先在固定模型条件下重跑门禁：只有当 `G0–G3` 全部 `passed: true`、逐字率无退化且低赞样本覆盖度提升时，外环才输出 `keep`；否则一律 `revert`。

---

### 2.4 与 Open Knowledge Studio（OKS）的赛后深度合流路线

`open-knowledge-studio` 的核心哲学是**「一套 Git 可审计的文件系统装下所有记忆，人工审核是晋升 Wiki 的唯一入口，Node-BM25 三层召回压制幻觉」**。赛后将《平行人生》沉淀为通用「人生与科研决策参考工作台」时，可按以下三步无缝合流：

1. **目录信任边界直连**：
   - `topics/<id>/corpus.json` → 映射为 OKS `raw/{YYYY}/{MM}/{DD}/zhihu/`（原始外部证据，不可直接当作结论注入）；
   - LLM 抽取的初步事件 → 映射为 OKS `drafts/`（Candidate 待审提议）；
   - 通过 `G1–G4` 机器门禁 + `G5` 10 分钟 20% 人工抽检的 `events.json` → 正式晋升为 OKS `wiki/experiences/<topicId>.md`（每个 `## [eventId] 阶段 · 标题` 作为一个独立 Markdown Node）。
2. **用 OKS `Node-BM25` 升级 `/api/dilemma` 与 `/api/mentor` 召回**：
   - OKS 实测表明，在中文实体与具体处境词汇（如“32岁”“延毕”“选调”“深圳首付”）高度重合的语料库上，SQLite FTS5 `Node-BM25` 不仅比 Embedding 向量检索快 **197 倍**（`p50 = 31ms~93ms`，零外部 API 依赖），而且字面精准度显著更高（`R@1 = 0.825 ~ 0.920`），完美契合无 GPU 轻量部署环境。
3. **用 OKS `Soul Boost` 优先浮现「反模式与低赞踩坑教训」**：
   - OKS 注入层的 `Soul Boost` 支持给 `anti-pattern`（失败教训/踩坑实录）赋予 `×1.5` 权重提升。将其与本项目的**「声音光谱」**结合，就能在用户提问时自动对抗高赞幸存者偏差，优先把那些只有 4 赞、14 赞却写满真实代价的前人经验精准送到用户面前。

---

## 第三部分：赛后 48 小时脱敏与开源/平台化检查清单

比赛于 `2026-12-19` 决赛路演结束后，若需将本项目转为长期开源仓库或并入 `Auto-Research` 示范工程，仅需按序执行以下 5 步（预计耗时 `< 30 分钟`）：

1. **切换角色配置（IP 合规）**：将 `assets-pack/character-adapter.json`（及前端副本）中的 `"activeProfile"` 从 `"hackathon-liukanshan"` 改为 `"post-contest-open"`，并从发布分支移除任何飞书官方刘看山专有图片压缩包。
2. **清理赛事专属密钥配置**：确认 `.env` 未入库，仅保留 `server/.env.example` 通用 OpenAI 兼容变量（`LLM_BASE_URL`、`LLM_API_KEY`、`LLM_MODEL`）。
3. **抽取通用配方模板**：将 `scripts/build-topic-pack.mjs` 与 `scripts/validate-pack.mjs` 中的 `G0–G3` 门禁逻辑打包为 `narrative-evidence-pack-v1`，归档至 `auto-research-agentarts/examples/research-recipes/`。
4. **挂载多源 Fetcher**：在 `scripts/` 下按 `RawCorpusItem` 契约补充公开数据源适配器（如 Hacker News Algolia API / Reddit JSON / 本地 Markdown 访谈目录）。
5. **接入 OKS 索引（可选）**：运行单脚本将 `topics/*/events.json` 导出为带 `##` 节点头的 OKS Wiki Markdown，启用 `oks recall --explain` 可观测召回。

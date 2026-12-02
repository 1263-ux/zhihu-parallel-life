# 《如果当初 · 知乎平行人生》v5 冻结版前后端与资产契约（`API_CONTRACT_V5`）

> **契约状态**：`FROZEN (v5.0.0)` — 供 **Track A（`web/**`、`assets-pack/**`）** 与 **Track B（`server/**`、`topics/**`、`scripts/**`、`deploy/**`）** 零冲突并行开发使用。  
> **核心兼容铁律**：v5 所有新增服务端响应字段均为 **向后兼容可选字段（Optional Fields）**。Track B 尚未合入前，Track A 前端通过客户端 `v5Enricher` 自动补齐缺省值；Track B 合入后，前端优先展示后端返回的精修字段与实时知乎检索结果，双方无需互等阻塞。

---

## 1. 六幕人物手绘场景标签枚举（`SceneTagV5`）

v5 采用 **「6 幕高精人物原画 × 选项级镜头路由（`choice.nextSceneTag`）」** 架构。玩家在 4 幕中每次选 `go` 或 `stay` 将切入不同镜头序列，6 套资产可拼出 $2^4 = 16$ 条不同分镜的人生动画短片：

| `SceneTagV5` | 画面主角动作（Pass 1）与双姿态呼吸（`poseOnly: 0 ⇄ 1`） | 典型适用语境 |
| :--- | :--- | :--- |
| `"night-desk"` | 凌晨 1:30 双屏工位揉酸涩眉心 ⇄ 端起热马克杯望向雨夜窗外（小看山蜷卧桌角） | 开页封面默认底画、大厂加班、深夜改方案/赶实验 |
| `"pack-box"` | 怀抱装有键盘与小绿植的纸箱（工牌搭在箱沿）走出闸机 ⇄ 回头望一眼亮灯高楼 | 裸辞出发、离开一线城市、换赛道转折点 |
| `"lab-lamp"` | 绿罩台灯下弓背批注成摞文献/行测卷 ⇄ 靠回椅背长舒一口气 | 读博科研、备考公职、深夜啃硬核论文 |
| `"rain-convenience"` | 雨夜 24h 便利店窗边双手捧热关东煮/热汤面 ⇄ 挑起一筷子看窗外雨丝 | 租房独居、低谷期自我治愈、省钱过渡期 |
| `"train-sunset"` | 暮色高铁靠窗戴耳机看落日远山与金色河湾 ⇄ 低头看腿上亮起消息的手机 | 返乡归途、异地奔赴、奔向新城市/新学校 |
| `"morning-window"` | 清晨站在木桌前单手推开木窗见金色银杏 ⇄ 合上手账本对小看山温柔微笑 | 全议题和解终章、走出内耗、迎来新节奏 |

*(注：v4 原有 8 个场景标签 `cover-ginkgo`、`office-rain`、`campus-dusk`、`crossroad-mist`、`ending-morning`、`library-lamp`、`hometown-evening`、`train-sunset` 的静态 `.jpg` 仍完整保留于 `assets-pack/` 作为向后兼容兜底。)*

---

## 2. TypeScript 接口定义（v4 基础上的 v5 增量契约）

```ts
export type Stance = "go" | "stay" | "mixed";
export type RoastMood = "eye-roll" | "sip-tea" | "sigh" | "soften";

export type SceneTagV5 =
  | "night-desk"
  | "pack-box"
  | "lab-lamp"
  | "rain-convenience"
  | "train-sunset"
  | "morning-window";

export interface StampValues {
  savings: number;  // 底气（积蓄）
  passion: number;  // 心气（热情）
  timeline: number; // 时序（年岁）
  fallback: number; // 退路（容错）
}

export interface VerifiedEvent {
  eventId: string;
  contentId: string;
  sourceUrl: string;   // 干净知乎链接（严禁包含 ?utm_* 追踪串）
  authorName: string;  // 真实答主昵称；匿名用户必须保留 "知乎用户"
  authorBadge: string; // 答主认证或签名摘要
  votes: number;
  stage: string;       // "决定前" | "第1年" | "第2-3年" | "毕业/结局" | "之后"
  stance: Stance;
  sentiment: "positive" | "neutral" | "negative";
  kind: "experience" | "opinion";
  title: string;
  quote: string;       // 100% 原文连续子串（norm(raw).includes(norm(quote)) === true）
}

// ============================================================================
// [v5 增量 1] 选项级看山秒级吐槽 + 下一幕动画路由
// ============================================================================
export interface StoryChoiceV5 {
  id: string;
  label: string;
  subtext?: string;
  stance: Stance;
  stampDelta: StampValues;
  citedEventIds?: string[];
  consequence?: string;

  // --- v5 新增可选字段 ---
  /** 22–42 字「嘴硬心软」即时吐槽（点选瞬间 0ms 弹出；只调侃成年人处境拉扯，严禁嘲讽人格或答主） */
  kanshanRoast?: string;
  /** 对应 assets-pack/kanshan-<roastMood>.svg 贴纸表情 */
  roastMood?: RoastMood;
  /** 点选该分支后切入的下一幕人物手绘镜头（亦用于拼装最终 16s 短片） */
  nextSceneTag?: SceneTagV5 | string;
}

// ============================================================================
// [v5 增量 2] 「殊途 · 同归」平行折页数据结构（手账末尾彩蛋）
// ============================================================================
export interface ParallelEcho {
  /** 例：「殊途 · 同归：凌晨两点的同一盏灯」 */
  title: string;
  /** <=55 字洞察：点破两条截然相反的选择，却在某个瞬间撞上同一种人生况味 */
  insight: string;
  /** 选了「向前一步 (go)」的真实知乎亲历者原话 */
  goEvent: VerifiedEvent;
  /** 选了「稳守当下 (stay)」的真实知乎亲历者原话 */
  stayEvent: VerifiedEvent;
  /** 手账最后一页，刘看山卸下嘴硬后的唯一一句温柔托底真话 */
  kanshanGentleLine: string;
}

// ============================================================================
// [v5 增量 3] POST /api/story 响应契约（支持题库外实时知乎检索双轨模式）
// ============================================================================
export type StorySourceMode =
  | "curated-pack"          // 命中 3 个精修议题包
  | "live-zhihu-search"     // 题库外话题，实时调用 zhihu_search 抓取真话动态装订
  | "closest-pack-fallback";// 无密钥 / 超时 / 429 时降级至最近似精修包

export interface StoryResponseV5 {
  topicId: string;
  story: {
    initialStamps: StampValues;
    pages: Array<{
      pageIndex: number; // 0..3
      id: string;
      stage: string;
      title: string;
      cardKind: "glimmer" | "crossroad" | "rainnight" | "reconcile";
      sceneTag: SceneTagV5 | string;
      narrative: string; // v5 风格：60–95字，温暖但藏着成年人辛酸的轻幽默
      kanshanComment: string;
      citedEventIds: string[];
      citedEvents: VerifiedEvent[];
      choices: [StoryChoiceV5, StoryChoiceV5];
    }>;
    endings: Array<{
      id: string;
      stance: Stance;
      title: string;
      subtitle?: string;
      narrative: string;
      sceneTag: SceneTagV5 | string;
      citedEventIds: string[];
      citedEvents: VerifiedEvent[];
      kanshanNote?: string;
    }>;
    parallelEcho?: ParallelEcho;
  };
  judge: {
    passed: boolean;
    autoHealed: boolean;
    healedFields: string[];
    checkedEventIds: number;
    validEventIds: number;
    toneCheck: string;
    violations: string[];
  };
  mode: "llm" | "fallback";
  provider: string;
  cached: boolean;
  latencyMs: number;

  // --- v5 新增顶层可选字段 ---
  sourceMode?: StorySourceMode;
  /** 例：「已实时从知乎检索 6 条同路人真实回答装订」 */
  sourceNotice?: string;
  /** 原样回传用户在极简扉页写下的那句话（作为《人生手账》书名与短片片头句） */
  userOpeningLine?: string;
  /** 顶层便捷读取的殊途·同归折页（与 story.parallelEcho 同步） */
  parallelEcho?: ParallelEcho;
}
```

---

## 3. 各 HTTP 路由行为与护栏规范（Track B 实现准则）

### 3.1 `POST /api/dilemma`
- **请求体**：`{ "text": string, "preferredTopicId"?: string }`
- **响应关键字段**：`{ topicId, matchedTopicTitle, confidence: 0..1, persona, mode, latencyMs }`
- **双轨分流阈值**：
  - 当 `confidence >= 0.68`（或指定了 `preferredTopicId`）时，走精修议题包（`sourceMode: "curated-pack"`）；
  - 当 `confidence < 0.68`（例如评委输入 *“谈了五年异地恋要不要辞职去他在的城市”*、*“35岁程序员被裁要不要去开咖啡馆”*）且环境变量存在 `ZHIHU_ACCESS_SECRET` 时，触发 `liveSearchPack.mjs`（`sourceMode: "live-zhihu-search"`）。

### 3.2 题库外实时知乎检索契约（`server/engine/liveSearchPack.mjs`）
- **上游官方端点**：
  `GET https://developer.zhihu.com/api/v1/content/zhihu_search?Query=<encodedKeywords>&Count=8`
- **必传请求头**：
  - `Authorization: Bearer ${process.env.ZHIHU_ACCESS_SECRET}`
  - `X-Request-Timestamp: ${Math.floor(Date.now() / 1000)}`
- **超时与缓存保护**：
  - `AbortSignal.timeout(1800)`（严控在 `1.8s` 内返回，超时立即切 `closest-pack-fallback`）；
  - 以 `sha256(normalizedQuery)` 做进程内 LRU 缓存，避免重复消耗搜索配额。
- **100% 零幻觉抽取铁律**：
  1. 先剥离 `ContentText` 中的高亮标签 `<em>` / `</em>`，清洗 `Url` 中的 `?utm_*` 参数；
  2. 通过确定性标点分句正则挑选包含第一人称经历词（如“我”“当时”“后来”“辞职”“后悔”“庆幸”）的 `18–68` 字完整原句作为 `quote`；
  3. 强制执行 `cleanContentText.includes(quote) === true` 断言，保留原始 `AuthorName`（空或匿名统一为 `"知乎用户"`）、`AuthorBadgeText`、`VoteUpCount`；
  4. 将提取出的 `4–8` 条真实事件按顺序绑定至 4 幕通用人物镜头（`night-desk -> pack-box -> rain-convenience -> morning-window`），绝不允许 LLM 自行编造任何一句 `quote` 或 `sourceUrl`！

### 3.3 刘看山「嘴硬心软」安全护栏（`server/engine/judge.mjs`）
- **创作红线**：调侃的永远是**“成年人在现实筹码面前的纠结、逞强与算盘”**，绝不能人身攻击玩家、绝不能贬损知乎答主、绝不能居高临下灌成功学鸡汤。
- **自动拦截与自愈**：`judge.mjs` 对 `kanshanRoast` 与 `narrative` 做违禁/刻薄词扫描（如辱骂词、宿命论恐吓词、“你注定失败”“蠢”“废物”及武断说教词“你必须”“唯一正确”）。一旦命中，立即回退至 `topics/<id>/story.json` 中经人工审校的 `kanshanRoast` 金句池，并标记 `judge.autoHealed = true`。

---

## 4. 冻结版手绘笔迹与音频资产契约（`assets-pack/` -> `web/public/art/`）

### 4.1 `<sceneTag>.strokes.json` 结构规范
```json
{
  "sceneTag": "night-desk",
  "viewBox": "0 0 640 480",
  "washFile": "art/night-desk.wash.jpg",
  "strokes": [
    {
      "id": "s1",
      "pass": 1,
      "width": 2.8,
      "opacity": 0.92,
      "color": "#3B3128",
      "poseOnly": null,
      "dSeeds": [
        "M 343.3 182.9 C ...",
        "M 343.6 182.5 C ...",
        "M 342.9 183.2 C ..."
      ],
      "tipPoints": [[343.3, 182.9], [334.1, 198.4], [312.0, 206.0]]
    }
  ]
}
```
- **分层时序（`pass`）**：
  - `pass: 1`（`0.00s – 0.65s`）：主角头肩手动作与桌角小看山（读者第一眼看清“人正在做什么”）；
  - `pass: 2`（`0.45s – 0.95s`）：核心交互道具（双屏显示器、纸箱与工牌、绿罩台灯、热汤碗、高铁桌板、木窗与手账本）；
  - `pass: 3`（`0.85s – 1.25s`）：远景窗框、雨丝、落日山脊、飘落银杏叶。
- **微动作姿态（`poseOnly`）**：
  - `null`：常驻基础线条；
  - `0` / `1`：`1.55s` 落笔完成后按 `~2.4s` 周期交替显隐的双姿态动作笔触，配合 `dSeeds[Math.floor(t * 5) % 3]` 实现 `5fps` 吉卜力/绘本手稿呼吸感。
- **几何配准保证**：`<tag>.wash.jpg` 为 `1280×720` 无墨线羽化湿水彩，其中心 `960×720` 区域与 `viewBox="0 0 640 480"`（`1.5×` 缩放）严格做到 **`0.0px` 零误差对齐**。

### 4.2 贴纸与原创配乐路径
- **看山四态贴纸**：`art/kanshan-eye-roll.svg`、`art/kanshan-sip-tea.svg`、`art/kanshan-sigh.svg`、`art/kanshan-soften.svg`（通过 `character-adapter.json` 隔离，赛后一键切换 `companion-fox-generic.svg`）。
- **原创温暖配乐**：`art/bgm-warm-sketchbook.wav`（`16.0s`，`22050Hz` 16-bit 单声道 PCM WAV，`Fmaj7–Em7–Dm7–Cmaj9` 毛毡钢琴 + 尼龙弦木吉他分解和弦，CC0 原创零版权风险，原生支持 `@remotion/web-renderer` 内置 `@mediabunny/aac-encoder` 合成导出带音轨 `.mp4`）。

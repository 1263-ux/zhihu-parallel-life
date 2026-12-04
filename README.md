# 《如果当初 · 知乎平行人生》(Zhihu Parallel Life)

> **知乎黑客松 S3｜湾区共创季** · 赛道：**02 · AI × 陪伴与交互**（互动叙事 × 真实社区声音陪伴 × 刘看山官方 IP）  
> **写下你此刻最难下决定的那一句话**——AI 从真实知乎亲历者的声音里，为你拉出一道冷暖对照的手撕时空裂缝，带你 3 分钟预演另一种人生的五年晴雨；结局不替你灌鸡汤、不下对错定论，而是交给你一本每句话都可直达知乎原答的《人生手账》、一场与「3 年后另一个自己」的深夜对话，以及一支带原创配乐的 16 秒专属短片。

📄 **产品说明计划书**：[`docs/PITCH_DECK.md`](docs/PITCH_DECK.md) ｜ 📐 **立项架构总纲**：[`docs/SPEC.md`](docs/SPEC.md) ｜ 🔁 **跨平台移植指南**：[`docs/PORTABILITY_AND_RECIPE.md`](docs/PORTABILITY_AND_RECIPE.md)

---

## 核心亮点

1. **8 大国民级人生岔路口 × 2,372 条实抓语料 × 560 条 100% 逐字真迹**
   - 覆盖「大厂裸辞读博」「留一线 vs 回老家」「应届考公 vs 进私企」「传统行业转行做 AI」「出国留学 vs 国内发展」「为爱奔赴异地 vs 留守事业」「裸辞创业/自由职业 vs 打工」「30 岁步入婚姻 vs 高质量独身」全部 8 个可玩议题包。
   - 所有事件经 `G0–G3` 自动化门禁校验与去机构号提纯，**100% 为知乎原答逐字子串**、清除全部 `utm_*` 追踪参数、支持一键 `原答 ↗` 回流知乎阅读完整上下文。
2. **「声音光谱」替代伪人群统计，守护「只评判证据，不评判选择」**
   - 560 条实证真迹中 **324 条（57.9%）** 来自点赞稀少的「沉默大多数」，与最高 **6,209 赞 / 3,527 赞** 的头部幸存者回答形成鲜明对照；每幕双屏并置高赞与低赞两面真话，绝不编造“XX% 的人后悔”。
3. **题库外「任意一句话 → 实时知乎搜索成书」**
   - 输入 8 预设议题之外的冷门纠结时，服务端自动调用知乎开放搜索 API（`zhihu_search`）实时检索真实亲历回答，经 `G1` 逐字校验动态装订为可玩 4 幕手账（无 Key 或超时 `<2.6s` 无感降级）。
4. **冷暖双屏手撕纸缝 × 25 段动画镜头 × 30 张手绘命运塔罗**
   - 左右拖拽手撕纸缝即可实时对比「冷蓝留守世界」与「暖金出发世界」的 24fps 微动画与 Web Audio 双轨环境声场（细雨 ⇄ 黄昏微风），穿插 30 张命运塔罗黑天鹅与 5 年时光树一键回溯。
5. **多轮 AI 陪伴 × 独立裁判防幻觉 × 端侧 16 秒配乐短片直出**
   - **3 年后平行自己多轮对话**（`POST /api/parallel-self/chat`）：记住你的决策人格原型与 4 步选择轨迹，每轮附带去重后的真实知乎同路人佐证；
   - **独立叙事裁判**（`server/engine/judge.mjs`）：拦截幻觉 ID、篡改引文与说教文案并自动局部自愈；
   - **三栖零存储交付**：`#replay=<base64url>` 零数据库回放链接 + `@remotion/web-renderer` 浏览器端侧直出 16 秒 H.264/AAC 配乐 `.mp4` + 1080×1920 电影级人格海报 PNG。

---

## 快速本地启动（零数据库 / 零原生依赖）

要求 **Node.js >= 20.0.0**：

```bash
# 1. 构建前端静态资源
cd web && npm install && npm run build

# 2. 启动无状态 Node 服务端（默认 http://localhost:8787）
cd .. && node server/index.mjs
```

### 可选环境变量（不配置也可 `<100ms` 完整本地兜底体验）

| 变量名 | 用途 |
| :--- | :--- |
| `ZHIHU_ACCESS_SECRET` | 开启题库外实时知乎搜索（`zhihu_search`）与知乎直答（`zhida-fast-1p5`，自带 429 熔断、LRU 缓存与每日配额守卫） |
| `LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL` | 可选主 OpenAI 兼容 LLM 通道（优先于知乎直答，适合活动广场高并发） |
| `ZHIHU_OAUTH_APP_ID` / `ZHIHU_OAUTH_APP_KEY` / `ZHIHU_OAUTH_REDIRECT_URI` | 开启黑客松知乎 OAuth 无状态登录（`HttpOnly` HMAC 签名 Cookie + 64 位无损 `uid`） |

---

## 自动化测试与一键打包

```bash
# 后端全链路测试（9/9 PASS：降级、缓存、429 熔断、超时、独立裁判、OAuth、密钥扫描、实时搜索、平行对话）
cd server && npm test

# 8 大议题包 G0-G3 逐字引文与合规门禁校验（8/8 PASS）
node scripts/validate-pack.mjs

# 前端 TypeScript 严格校验与构建
cd web && npx tsc --noEmit && npm run build

# 打包自包含 AI Works / CloudBase 部署 ZIP（零 node_modules、零密钥）
bash deploy/pack-aiworks.sh
```

---

## 目录结构

```text
zhihu-parallel-life/
├── topics/                 # 8 大已过 G0-G3 门禁的标准化议题包（560 条逐字真迹）
├── assets-pack/            # 离线烘焙水彩光栅、手绘塔罗牌、棉纸底纹与角色 IP 适配层
├── server/                 # 零依赖 Node.js 后端
│   ├── index.mjs           # HTTP 路由、Range 静态托管与健康诊断
│   ├── auth/zhihuOAuth.mjs # 黑客松无状态 OAuth 与 64 位无损 uid 解析
│   ├── engine/             # dilemmaMatcher / liveSearchPack / storyEngine / judge / topicStore
│   ├── providers/          # 多 Provider 路由、LRU 缓存、限流与直答配额守卫
│   └── test.mjs            # 9 项自动化集成与安全测试
├── web/                    # Vite + React + TypeScript + Remotion 前端
│   └── src/
│       ├── components/     # OpeningSpread / StorySpread / ScrapbookEnding / FateEncounterModal / v7 扩展模块
│       ├── config/         # character.ts（刘看山官方 IP 与赛后自有 IP 一键隔离层）
│       ├── lib/            # api / artRegistry / parallelWorlds / soundEngine / topicFateDecks
│       └── video/          # ParallelLifeVideo / VideoStudioModal / shareCodec（#replay 编解码）
├── scripts/                # fetch-zhihu / build-topic-pack / validate-pack 流水线脚本
├── deploy/pack-aiworks.sh  # 一键自包含部署包构建脚本
└── docs/                   # PITCH_DECK.md（产品说明计划书）、SPEC.md 与移植文档
```

---

## 合规与版权声明

- 本项目所引用的全部知乎内容均通过官方开放平台接口在合规频次内获取，严格保留逐字原话与原答直链，绝不冒充单一知乎答主，全仓零密钥残留。
- 刘看山形象素材仅在知乎黑客松 S3 赛事期间按官方规范使用，已通过 [`web/src/config/character.ts`](web/src/config/character.ts) 完全解耦，赛后可一键切换为自有「纸鸢向导」形象。

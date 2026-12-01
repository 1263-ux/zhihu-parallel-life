# 如果当初 · 知乎平行人生 (Zhihu Parallel Life)

> **知乎黑客松 S3 参赛作品** · 赛道：**02 · AI × 陪伴与交互**（轻量交互叙事 × 沉浸式故事体验 × 刘看山 IP）  
> **刘看山带你重开的「真·知乎人生模拟器」**：以精美收藏级卡牌与电影级动效演绎人生岔路口，翻开卡背即是真实知乎亲历原答；融合 **Google Flow 氛围镜头** 与 **Remotion 代码生成视频**，玩完一键生成你的专属 15 秒平行人生短片。

## 核心优势（为什么它不只是一个“人生模拟器”）

1. **沉浸式动效卡牌叙事（Framer Motion）**  
   告别枯燥对话气泡：开局抽取初始特质（存款 / 心态 / 进度 / 退路），逐年翻牌推进，支持 `日常卡` / `转折闪卡` / `现实暴击卡` / `平行结局卡` 四级视觉动效与平行世界撕裂转场。
2. **卡背即真相 + 刘看山毒舌裁判（真实知乎底座）**  
   每张事件卡均抽取自 `zhihu-cli` 官方接口拉取的真实知乎亲历回答，并通过**确定性原文子串门禁**校验可追溯；**刘看山**作为发牌官与陪伴者贯穿全程，在结局拉开幕布，以独立「幸存者偏差裁判」视角拆解高赞幸存者与沉默大多数的真实分布。
3. **Google Flow 电影镜头 × 代码生成专属短片（双轨视频引擎）**  
   - **Google Flow 预制层**：提前为关键岔路口（开场入局 / 深夜抉择 / 平行结局）生成统一画风的轻量电影级短片素材，随前端静态打包，AI Works 零延迟播放；
   - **Remotion 代码视频层**：基于同一套 React 视觉组件，将用户本局抽到的事件卡、数值曲线、真实知乎金句、幸存者偏差指数与 Flow 镜头实时编排成 15–20 秒竖屏「我的平行人生」短片，支持在线预览与一键导出分享（并可直接渲染 1080p 路演宣传片）。
4. **AI Works 零数据库一键部署友好**  
   全栈 TypeScript（Vite + React + Framer Motion + Remotion Player + Node），离线/本地预抓取并校验 5 大人生岔路口 JSON 语料包，无需外部数据库或服务端 FFmpeg。

## 目录结构

```text
zhihu-parallel-life/
├── docs/
│   ├── architecture.md   # 赛道 02 架构、卡牌动效与双轨视频设计（含 Mermaid 图）
│   └── assets/           # 概念图与 UI 原型视觉资产
├── data/
│   ├── topics.json       # 5 大人生岔路口选题与知乎检索种子词
│   ├── raw/              # zhihu-cli 抓取的原始问答 JSON（本地生成）
│   └── curated/          # 经过引文门禁校验的卡牌事件池与统计分布
├── media/
│   └── flow/             # Google Flow 预制轻量电影氛围短片（.mp4/.webm）
├── scripts/              # 数据抓取、卡牌抽取与引文校验脚本
├── server/               # Node/TS 后端（受控发牌引擎、幸存者偏差裁判、召唤前辈 API）
└── web/                  # Vite + React + Framer Motion + Remotion Player 前端
```

## 本地 + 云端（Remote Agents）协作约定

- **本地 WSL 负责**：运行 `zhihu-cli` 抓取真实知乎数据写入 `data/raw/`、使用 `antigravity-flow` 生成核心 Flow 视频片段写入 `media/flow/`、保管密钥（`.env` 不入库）、最终 UI 动效验收与 AI Works ZIP 打包。
- **云端 Remote Agents 负责**：读取已入库的 `data/raw/` 与 `docs/architecture.md`，并行开发 `scripts/` 卡牌抽取与引文门禁、`server/` 发牌与偏差裁判接口、`web/` 沉浸式卡牌动效界面与 Remotion 代码视频模块。

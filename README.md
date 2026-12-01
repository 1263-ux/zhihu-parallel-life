# 如果当初 · 知乎平行人生 (Zhihu Parallel Life)

> **知乎黑客松 S3 参赛作品** · 赛道：**02 · AI × 陪伴与交互**（轻量交互叙事 × 沉浸式故事体验 × 刘看山 IP）  
> **一本由真实知乎亲历者共同写就的「暖纸水彩绘本人生模拟器」**：一页页翻开人生岔路口，掀起折角即是真实知乎亲历原答；融合 **精美水彩卡片动效 × Google Flow 绘本微动镜头 × Remotion 代码生成视频**，玩完一键装订成你的专属 16 秒平行人生短片。  
> 📐 **完整设计总纲**：[`docs/SPEC.md`](docs/SPEC.md) ｜ 🎨 **视觉定调锚点（风格 A · 暖纸水彩）**：[`docs/assets/art-direction-watercolor.jpg`](docs/assets/art-direction-watercolor.jpg)

## 核心优势（为什么它不只是一个“人生模拟器”）

1. **暖纸水彩互动绘本（Framer Motion）**  
   彻底告别冷冰冰的工具看板感：暖白棉纸画布 + 4 枚水彩印章（底气 / 心气 / 时序 / 退路），逐页翻开 `日常微光卡` / `命运岔路卡` / `现实雨夜卡` / `平行和解卡`，配合翻页、墨水晕染与双页平行对照动效。
2. **折角翻背即真相 + 刘看山温柔裁判（真实知乎底座）**  
   每张事件卡均抽取自 `zhihu-cli` 官方接口拉取的 99 条真实知乎亲历长文，并通过**确定性原文子串门禁**校验可追溯；**刘看山**全程温柔陪伴翻书，在结局揭开「高赞幸存者 vs 沉默大多数」偏差，并支持点击 3 枚手绘书签「召唤前辈」追问。
3. **Google Flow 绘本微动 × Remotion 代码生成专属短片（三位一体）**  
   - **Google Flow 预制层**：基于统一定调锚点预制 **6 段 4 秒轻量水彩循环镜头**（封面银杏 / 深夜雨窗 / 黄昏校园 / 暮色列车 / 薄雾路口 / 晨光木桌），随前端打包，AI Works 零延迟播放；
   - **Remotion 代码视频层**：基于同一套 React 水彩组件，将本局抽到的卡片、心境曲线、真实知乎金句与 Flow 镜头实时编排成 16 秒竖屏微电影，支持 `@remotion/player` 在线回放、URL Hash 零存储分享与浏览器导出（并可 CLI 导出 1080p 路演宣传片）。
4. **AI Works 零数据库一键部署友好**  
   全栈 TypeScript（Vite + React + Framer Motion + Remotion Player + Node），离线/本地预抓取并校验 5 大人生岔路口 JSON 语料包，无需外部数据库或服务端 FFmpeg。

## 目录结构

```text
zhihu-parallel-life/
├── docs/
│   ├── SPEC.md           # v3 完整产品与技术总纲（先读这个）
│   ├── architecture.md   # 赛道 02 架构与数据流图（含 Mermaid 图）
│   └── assets/           # art-direction-watercolor.jpg 定调锚点等视觉资产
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
- **云端 Remote Agents 负责**：读取已入库的 `data/raw/`、`docs/SPEC.md` 与 `docs/assets/art-direction-watercolor.jpg`，并行开发 `scripts/` 卡牌抽取与引文门禁、`server/` 发牌与偏差裁判接口、`web/` 暖纸水彩绘本前端与 Remotion 代码视频模块。

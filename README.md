# 如果当初 · 知乎平行人生 (Zhihu Parallel Life)

> **知乎黑客松 S3 参赛作品** · 赛道：**AI × 知识与探索**  
> 不是 AI 瞎编的鸡汤模拟器，而是由**真实知乎高赞/低赞亲历回答**驱动的、带**独立幸存者偏差裁判**的平行人生推演引擎。

## 核心亮点

1. **真实引文门禁（Quote-Verified Trajectory）**  
   每条人生分支的节点、转折点与现实代价，均抽取自真实知乎回答，并通过**确定性子串校验门禁**验证原文可追溯、可一键跳转原答。
2. **生成与裁判分离（Generate vs. Judge）**  
   推演引擎负责依据真实事件 ID 生成沉浸式分支剧情；独立的「幸存者偏差裁判」审查样本分布（高赞幸存者 vs 沉默大多数/劝退样本），实时给出认知盲区预警。
3. **召唤前辈（Archetype Q&A）**  
   基于聚合视角原型（如「稳健上岸派」「止损转型派」「硬扛留守派」）进行多视角对话，绝不冒充单一知乎答主，所有论点附带真实出处。
4. **AI Works 零数据库一键部署友好**  
   全栈 TypeScript（Vite + React + Node），离线/本地预抓取并校验 5 大高频人生岔路口 JSON 语料包，天然适配知乎 AI Works 静态 JSON 部署规范。

## 目录结构

```text
zhihu-parallel-life/
├── docs/
│   ├── architecture.md   # 系统架构、数据流与模块拆分（含 Mermaid 图）
│   └── assets/           # 概念图与 UI 原型视觉资产
├── data/
│   ├── topics.json       # 5 大人生岔路口选题与知乎检索种子词
│   ├── raw/              # zhihu-cli 抓取的原始问答 JSON（本地生成）
│   └── curated/          # 经过引文门禁校验的分支轨迹数据包
├── scripts/              # 数据抓取、轨迹抽取与引文校验脚本
├── server/               # Node/TS 后端（推演引擎、偏差裁判、前辈对话 API）
└── web/                  # Vite + React + Tailwind 前端（互动叙事 + 报告卡）
```

## 本地 + 云端（Remote Agents）协作约定

- **本地 WSL 负责**：运行 `zhihu-cli` 抓取真实知乎数据写入 `data/raw/`、保管密钥（`.env` 不入库）、最终 UI 实机验收与 AI Works ZIP 打包。
- **云端 Remote Agents 负责**：读取已入库的 `data/raw/` 与 `docs/architecture.md`，并行开发 `scripts/` 校验流水线、`server/` 推演与裁判接口、`web/` 互动前端与单测。

# 赛道 02 系统架构与交互视频设计

> 赛道定位：**AI × 陪伴与交互**（轻量交互叙事 / 沉浸式故事体验 / 官方 IP 刘看山融入）

## 1. 整体架构（真实知乎底座 × 卡牌动效引擎 × 双轨视频演出）

```mermaid
flowchart LR
    subgraph Local["本地 WSL 资产层"]
        T["data/topics.json\n5 大人生岔路口"] --> F["zhihu-cli 官方检索\nsearch zhihu"]
        F --> R["data/raw/*.json\n真实知乎问答语料"]
        G["Google Flow (antigravity-flow)"] --> M["media/flow/*.mp4\n开场 / 转折 / 结局电影氛围镜头"]
    end

    subgraph Gate["确定性引文校验门禁"]
        R --> E["卡牌事件抽取器\n分级：日常 / 闪卡 / 现实暴击 / 结局"]
        E --> V{"原文子串校验\n& 原答 URL 可追溯"}
        V -- "未通过" --> E
        V -- "通过" --> C["data/curated/*.json\n可信事件卡池 + 样本分布"]
    end

    subgraph Runtime["AI Works 前端互动与双轨视频运行时"]
        C --> D["受控发牌与推演引擎\n绑定 Event ID + 4 维属性演化"]
        C --> J["刘看山 · 幸存者偏差裁判\n高赞样本 vs 沉默代价拆解"]
        M --> Stage["沉浸式人生模拟器舞台\nFramer Motion 3D 翻牌 / 撕裂转场"]
        D --> Stage
        J --> Stage
        Stage --> Vid["Remotion Player 代码生成视频\n动态合成 15s 专属平行人生短片"]
    end
```

## 2. 用户 3 分钟沉浸式体验流

```mermaid
flowchart TD
    S1["1. 开场电影镜头 (Google Flow)\n刘看山登场发牌：选择人生岔路口"] --> S2["2. 分配初始特质\n存款 / 心态 / 进度 / 退路（10 点自由分配）"]
    S2 --> S3["3. 逐年翻牌抉择 (3-4 轮)\n精美事件卡动效 + 随时翻转卡背看真实知乎原答"]
    S3 --> S4["4. 平行世界撕裂对照\n同龄人选另一条路的真实样本走向"]
    S4 --> S5["5. 刘看山真相揭幕\n独立幸存者偏差裁判 + 召唤前辈三方视角追问"]
    S5 --> S6["6. 一键生成我的平行人生短片\nRemotion 实时播放 + 浏览器端导出分享 + 原答回流"]
```

## 3. 核心卡牌与视频数据结构（JSON-Only，适配 AI Works）

- `data/curated/<topicId>.json`：
  - `stats`：确定性代码统计的正向 / 中性 / 劝退占比、常见耗时与经济代价区间；
  - `cards[]`：带 `card_id`、`year`、`rarity`（`normal | foil | shock | ending`）、`title`、`summary`、`choices[]`（含 4 维属性增量）、`quote`（原文精确子串）、`source_url`、`upvotes`、`liukanshan_comment`；
  - `archetypes[]`：3 类聚合前辈立场（如「稳健上岸派」「止损转型派」「硬扛留守派」）；
  - `flowClips`：对应开场 / 高潮 / 结局的 `media/flow/*.mp4` 路径映射。

## 4. 模块并行分工（本地 vs 云端 Remote Agents）

| 模块 | 路径 | 核心技术 | 执行环境 |
| :--- | :--- | :--- | :--- |
| 真实知乎数据抓取 | `scripts/fetch-zhihu.mjs` | `zhihu-cli` | **本地 WSL** |
| Google Flow 电影镜头 | `media/flow/` | `antigravity-flow` | **本地浏览器（Flow）** |
| 卡牌抽取与引文校验门禁 | `scripts/extract-cards.ts` | TypeScript + 子串校验 | 云端 Remote Agent |
| 沉浸式卡牌动效前端 | `web/src/simulator/` | Vite + React + Framer Motion | 云端 Remote Agent |
| 代码生成专属人生短片 | `web/src/video/` | Remotion Player + Canvas 导出 | 云端 Remote Agent |
| 发牌/偏差裁判/前辈后端 | `server/` | Node + TypeScript (JSON-only) | 云端 Remote Agent |

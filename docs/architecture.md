# 系统架构与产品概念设计

## 1. 整体架构（本地抓数 + 校验门禁 + 推演/裁判分离）

```mermaid
flowchart LR
    subgraph Local["本地 WSL 数据层 (zhihu-cli)"]
        T["data/topics.json\n5 大人生岔路口"] --> F["zhihu-cli 检索\nsearch zhihu / question answers"]
        F --> R["data/raw/*.json\n真实知乎问答语料"]
    end

    subgraph Gate["确定性校验层 (Quote-Verified Gate)"]
        R --> E["轨迹抽取器\nLLM 结构化提取阶段/转折/代价"]
        E --> V{"原文子串校验\n& URL 可追溯检查"}
        V -- "未通过：丢弃或重试" --> E
        V -- "通过" --> C["data/curated/*.json\n可信轨迹图谱 + 统计分布"]
    end

    subgraph Runtime["AI Works 运行时 (Vite + React + Node)"]
        C --> N["受控叙事引擎\n严格绑定 Event ID"]
        C --> J["独立幸存者偏差裁判\n审查高赞偏差 & 沉默代价"]
        C --> P["召唤前辈原型对话\n多立场聚合视角"]
        N --> UI["互动平行人生前端\n分支卡片 + 刘看山向导 + 报告卡"]
        J --> UI
        P --> UI
    end
```

## 2. 用户核心体验流（3 分钟闭环）

```mermaid
flowchart TD
    S1["1. 选择人生岔路口\n例：大厂裸辞读博 / 考公 vs 私企"] --> S2["2. 设定初始画像\n存款 / 抗风险 / 城市 / 家庭支持"]
    S2 --> S3["3. 进入 3-4 轮关键抉择\n每轮展示真实知乎亲历引文卡片"]
    S3 --> S4["4. 触发平行世界对照\n查看同期走另一条路的真实分布"]
    S4 --> S5["5. 幸存者偏差裁判介入\n拆解你忽略的隐性代价与样本偏差"]
    S5 --> S6["6. 召唤前辈追问 / 生成分享报告卡\n一键保存长图 + 跳转原答延伸阅读"]
```

## 3. 核心数据结构（JSON-Only，适配 AI Works）

- `data/topics.json`：议题元数据、初始维度配置、知乎检索关键词组合。
- `data/raw/<topicId>.json`：`zhihu-cli` 原始返回快照（保留问题 ID、回答 ID、点赞数、原文摘要、原链接）。
- `data/curated/<topicId>.json`：
  - `stats`：代码确定性统计的正向/中性/劝退比例、常见耗时与经济代价区间；
  - `events[]`：带 `event_id`、`stage`、`quote`（必须为原文精确子串）、`source_url`、`upvotes`、`sentiment` 的结构化事件库；
  - `archetypes[]`：3 类聚合前辈立场卡（如「稳健上岸派」「中途止损派」「硬扛逆袭派」）。

## 4. 模块并行分工（适合拆给 Remote Agents）

| 模块 | 路径 | 依赖 | 适合执行环境 |
| :--- | :--- | :--- | :--- |
| 数据抓取脚本 | `scripts/fetch-zhihu.ts` | 本机 `zhihu-cli` + 密钥 | **本地 WSL** |
| 轨迹抽取与引文校验门禁 | `scripts/extract-curated.ts` | `data/raw/*.json` | 云端 Remote Agent / 本地 |
| 后端推理与偏差裁判 | `server/` | `data/curated/*.json` | 云端 Remote Agent |
| 前端互动界面与报告卡 | `web/` | API 契约 + 概念图 | 云端 Remote Agent |
| AI Works 打包脚本 | `scripts/pack-aiworks.sh` | `web/dist` + `server/` | 本地 WSL 验收 |

# 《如果当初 · 知乎平行人生》 AI Works 部署指南 (V4)

本目录提供面向 **知乎黑客松 AI Works（底层腾讯云 CloudBase）** 以及任意标准 Node.js Serverless / 容器平台的一键无状态打包工具。

## 1. 一键生成部署包

在仓库根目录执行：

```bash
bash deploy/pack-aiworks.sh
```

产出物：
- `deploy/staging/`：可直接检视的自包含部署目录树
- `deploy/aiworks-bundle.zip`：可直接上传至 AI Works 的部署压缩包

### 包内结构

```text
aiworks-bundle.zip
├── package.json          # "start": "node server/index.mjs"（零原生扩展、零外部运行时依赖）
├── server/               # 多模型 AI 路由 + 独立叙事裁判 + 无状态 OAuth + 静态托管
├── topics/               # 经逐字门禁校验的议题包（不含 data/raw 原始抓取库）
└── web/dist/             # Vite 静态构建产物 + 暖纸水彩栅格插画 + 可选 Flow 微动循环短片
```

### 安全与体积门禁（打包脚本自动校验）
- **严格剔除**：`node_modules/`、`.env*`、`.git/`、`data/raw/`、`*.pem`、`*.key`、`*.log`
- **零外部 npm 运行时依赖**：后端仅使用 Node.js 20+ 标准库（`node:http`、`node:crypto`、`node:fs`、原生 `fetch`），云端 `npm install` 秒级完成且绝无原生模块编译失败风险。
- **密钥扫描**：打包阶段自动扫描全部源码与 JSON，拒绝任何硬编码 API Key 或 `ZHIHU_ACCESS_SECRET`。

---

## 2. 本地解压模拟云端验收（V4 验证命令）

环境中若无 `unzip` 命令，可直接使用 Python 标准库 `zipfile` 解压并在临时目录冷启动验证：

```bash
VERIFY_DIR="/tmp/aiworks-verify-$$"
python3 -m zipfile -e deploy/aiworks-bundle.zip "${VERIFY_DIR}"
cd "${VERIFY_DIR}"
PORT=8799 /home/chenfeng/.local/bin/node server/index.mjs &
SERVER_PID=$!
sleep 1
curl -fsS http://127.0.0.1:8799/api/health
curl -fsS http://127.0.0.1:8799/api/topics | head -c 300
curl -fsSI http://127.0.0.1:8799/
kill "${SERVER_PID}"
```

---

## 3. AI Works 云端环境变量配置

在 AI Works 控制台设置以下环境变量（全部为可选；未配置任何密钥时，服务端将在 `<50ms` 内无感降级到本地已校验议题包与确定性画像引擎）：

| 变量名 | 必填 | 说明 |
| :--- | :---: | :--- |
| `PORT` | 自动注入 | 服务监听端口（默认 `8787`，自动适配平台注入的 `PORT`） |
| `LLM_BASE_URL` | 推荐 | 主力模型接口地址（如看山工作台 K-Station $800 额度或兼容 OpenAI `/v1` 地址） |
| `LLM_API_KEY` | 推荐 | 主力模型密钥 |
| `LLM_MODEL` | 可选 | 主力模型名称（默认 `deepseek-v3`） |
| `ZHIHU_ACCESS_SECRET` | 可选 | 次级知乎直答接口凭证（内置 `10 RPM` 滑动限流与 `429` 熔断保护） |
| `ZHIHU_CLIENT_ID` | 可选 | 知乎黑客松 OAuth `app_id`（兼容 `ZHIHU_OAUTH_APP_ID`） |
| `ZHIHU_CLIENT_SECRET` | 可选 | 知乎黑客松 OAuth `app_key`（兼容 `ZHIHU_OAUTH_APP_KEY`） |
| `ZHIHU_REDIRECT_URI` | 可选 | 知乎赛事后台登记的完整 HTTPS 回调地址 `/api/auth/zhihu/callback` |
| `SESSION_SECRET` | 可选 | 无状态 `HttpOnly` 会话 Cookie 签名密钥 |

---

## 4. GitHub 双人 + Agent 零冲突协作工具 (v5)

- **GitHub Actions 自动门禁 (`.github/workflows/ci.yml`)**：每次 `push` / `pull_request` 自动运行密钥与违禁产物扫描、`node scripts/validate-pack.mjs`（G0–G3 逐字门禁）、`node server/test.mjs`（V5 路由与独立裁判单测）以及 `cd web && npm ci && npm run build`。
- **一键创建 Track B1–B4 & Track A1–A4 协作 Issues (`deploy/publish-v5-issues.sh`)**：
  - 本地安全预览（默认 `--dry-run`，零远端请求）：
    ```bash
    bash deploy/publish-v5-issues.sh --dry-run
    ```
  - 确认无误后推送至远端 GitHub Issues（需已登录 `gh auth status`）：
    ```bash
    bash deploy/publish-v5-issues.sh --apply
    ```

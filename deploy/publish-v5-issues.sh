#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# 《如果当初 · 知乎平行人生》 v5 GitHub 双人 + Agent 协作 Issues 一键创建脚本
#
# Safety Default: Runs in DRY-RUN mode unless `--apply` is explicitly passed!
#   Preview only (safe, zero network calls):
#     bash deploy/publish-v5-issues.sh
#     bash deploy/publish-v5-issues.sh --dry-run
#
#   Publish labels & 8 issues (Track B1-B4 & Track A1-A4) to GitHub remote:
#     bash deploy/publish-v5-issues.sh --apply [--repo 1263-ux/zhihu-parallel-life]
# ==============================================================================

MODE="dry-run"
REPO="${GITHUB_REPO:-1263-ux/zhihu-parallel-life}"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --apply|--execute)
      MODE="apply"
      shift
      ;;
    --dry-run|-n)
      MODE="dry-run"
      shift
      ;;
    --repo)
      REPO="${2:?Missing value for --repo}"
      shift 2
      ;;
    --help|-h)
      sed -n '3,14p' "$0"
      exit 0
      ;;
    *)
      echo "Unknown option: $1 (use --dry-run or --apply [--repo owner/name])" >&2
      exit 1
      ;;
  esac
done

ensure_label() {
  local name="$1"
  local color="$2"
  local desc="$3"
  if [[ "${MODE}" == "dry-run" ]]; then
    printf '[DRY-RUN] gh label create %q --repo %q --color %q --description %q --force\n' \
      "${name}" "${REPO}" "${color}" "${desc}"
  else
    gh label create "${name}" --repo "${REPO}" --color "${color}" --description "${desc}" --force
  fi
}

publish_issue() {
  local code="$1"
  local title="$2"
  local labels="$3"
  local body="$4"

  if [[ "${MODE}" == "dry-run" ]]; then
    echo "------------------------------------------------------------------------------"
    echo "[DRY-RUN ISSUE ${code}] ${title}"
    echo "  Repo   : ${REPO}"
    echo "  Labels : ${labels}"
    echo "  Preview: $(printf '%s' "${body}" | head -n 3 | tr '\n' ' ')"
  else
    echo "[CREATING ${code}] ${title} ..."
    gh issue create \
      --repo "${REPO}" \
      --title "${title}" \
      --label "${labels}" \
      --body "${body}"
  fi
}

echo "=== Mode: ${MODE} | Target Repo: ${REPO} ==="
if [[ "${MODE}" == "apply" ]]; then
  command -v gh >/dev/null 2>&1 || { echo "Error: GitHub CLI (gh) is not installed." >&2; exit 1; }
  gh auth status >/dev/null 2>&1 || { echo "Error: gh is not authenticated. Run 'gh auth login' first." >&2; exit 1; }
fi

ensure_label "v5-polish" "D9A441" "v5 Alive Sketchbook & Soul Polish milestone"
ensure_label "track:B-soul-engine" "6E8CA0" "Track B (Teammate + Agent): server/, topics/, scripts/, deploy/"
ensure_label "track:A-storybook" "C87A63" "Track A (Lead + Agent): web/, assets-pack/"

# ==============================================================================
# Track B Issues (Teammate + Agent: server/**, topics/**, scripts/**, deploy/**)
# ==============================================================================

read -r -d '' BODY_B1 <<'EOF' || true
## 背景与目标
参照 `docs/TEAM_PLAN_V5.md` 与 `docs/API_CONTRACT_V5.md`，在不改动 `events.json` 任何逐字真实知乎原话的前提下，将 3 个可玩议题包（旗舰 `bigtech-to-phd` 优先打透，同步覆盖 `tier1-vs-hometown`、`civil-service-vs-private`）升级为 **「温暖但藏着成年人辛酸的轻幽默 + 嘴硬心软看山秒吐 + 殊途·同归平行折页」**。

## 物理目录边界（零冲突铁律）
- **允许修改**：`topics/**`、`scripts/validate-pack.mjs`
- **禁止修改**：`web/**`、`assets-pack/**`（由 Track A 独占维护）

## 具体交付项
1. **升级每幕 `narrative`（60–95 字）**：温暖但带一点成年人自嘲与现实辛酸，拒绝苦情鸡汤与官话。
2. **为每个 `choice` 补充 v5 增量字段**：
   - `kanshanRoast`（22–42 字「嘴硬心软」即时吐槽：只调侃处境与纠结本身，绝不嘲讽用户或真实答主）
   - `roastMood`：`"eye-roll" | "sip-tea" | "sigh" | "soften"`
   - `nextSceneTag`：从 6 幕主角手绘镜头（`night-desk` / `pack-box` / `lab-lamp` / `rain-convenience` / `train-sunset` / `morning-window`）中为 `go` 与 `stay` 分配不同镜头路由，使不同选择拼出不同动画短片。
3. **新增手账末尾 `parallelEcho`（「殊途 · 同归」折页数据）**：
   - 从该议题 `events.json` 中精选 1 条 `go` 与 1 条 `stay` 的真实高共鸣回答，填写 `{ title, insight, goEvent, stayEvent, kanshanGentleLine }`。
4. **更新 `scripts/validate-pack.mjs`**：校验上述可选 v5 字段格式合法、`nextSceneTag` 枚举有效、零说教词与零篡改引文。

## 可直接复制给 Agent 的执行提示词
> 请先阅读 `docs/TEAM_PLAN_V5.md` 和 `docs/API_CONTRACT_V5.md`。严格只修改 `topics/**` 与 `scripts/validate-pack.mjs`（绝不改动 `events.json` 原话，绝不触碰 `web/` 或 `assets-pack/`），完成 Task B1 的 4 项交付并确保 `node scripts/validate-pack.mjs` 与 `node server/test.mjs` 100% 通过。

## 验收命令
```bash
node scripts/validate-pack.mjs
node server/test.mjs
```
EOF

publish_issue "B1" \
  "[Track B1] 「诙谐带酸 + 嘴硬心软」精修文案池与「殊途·同归」配对 (topics/**, scripts/validate-pack.mjs)" \
  "v5-polish,track:B-soul-engine" \
  "${BODY_B1}"

read -r -d '' BODY_B2 <<'EOF' || true
## 背景与目标
参照 `docs/TEAM_PLAN_V5.md` 与 `docs/API_CONTRACT_V5.md`，让用户在极简扉页写下的那句心事真正贯穿「第 1 幕开场独白 → 看山吐槽微调 → 人生手账结尾信」，同时升级独立叙事裁判 `judge.mjs` 拦截任何刻薄或说教表达。

## 物理目录边界（零冲突铁律）
- **允许修改**：`server/engine/{dilemmaMatcher,storyEngine,judge}.mjs`、`server/test.mjs`
- **禁止修改**：`web/**`、`assets-pack/**`

## 具体交付项
1. **用户开场原话贯穿 (`storyEngine.mjs`)**：
   - 在 `/api/story` 响应中透传 `userOpeningLine`、`sourceMode` 与 `parallelEcho`；
   - 调优在线 LLM Prompt（与确定性降级模板），将用户的年龄、城市或疲惫关键词自然织入第 1 幕叙述与手账结语，呼应 *“这不是别人的故事，也是我们的故事”*。
2. **独立裁判刻薄词护栏 (`judge.mjs`)**：
   - 除 100% 校验 `citedEventIds` 与逐字 `quote` 外，对 LLM 生成的 `kanshanRoast` 做攻击性/刻薄/说教词检测；一旦违规自动自愈回退到 `story.json` 人工精写金句池，并记录到 `judge.healedFields`。
3. **补充单测 (`server/test.mjs`)**：新增 `kanshanRoast` 刻薄词拦截自愈与 `userOpeningLine`/`parallelEcho` 字段回归测试。

## 可直接复制给 Agent 的执行提示词
> 请先阅读 `docs/TEAM_PLAN_V5.md` 和 `docs/API_CONTRACT_V5.md`。严格只修改 `server/engine/**` 与 `server/test.mjs`（绝不触碰 `web/` 或 `assets-pack/`），完成 Task B2 交付并确保 `node server/test.mjs` 全绿。

## 验收命令
```bash
node server/test.mjs
```
EOF

publish_issue "B2" \
  "[Track B2] Prompt 调优 + 用户开场原话贯穿 + 独立裁判刻薄词护栏 (server/engine/**)" \
  "v5-polish,track:B-soul-engine" \
  "${BODY_B2}"

read -r -d '' BODY_B3 <<'EOF' || true
## 背景与目标
评委现场试玩时极可能输入 3 个精修议题之外的冷门纠结（如 *“谈了五年异地恋要不要辞职去他在的城市”*）。利用知乎开放平台独立的 `GET /api/v1/content/zhihu_search` 接口构建实时双轨实证兜底，稳拿 **40% AI 场景价值分**。

## 物理目录边界（零冲突铁律）
- **允许修改/新增**：`server/engine/liveSearchPack.mjs`、`server/engine/{dilemmaMatcher,storyEngine}.mjs`、`server/test.mjs`
- **禁止修改**：`web/**`、`assets-pack/**`

## 具体交付项
1. **新建 `server/engine/liveSearchPack.mjs`**：
   - 当 `analyzeDilemma` 判定置信度低于阈值（`confidence < 0.68`）且配置了 `ZHIHU_ACCESS_SECRET` 时，用原生 `fetch` 调用 `https://developer.zhihu.com/api/v1/content/zhihu_search?Query=<关键词>&Count=8`（带 `Authorization: Bearer ...` 与 `X-Request-Timestamp`，硬超时 `1800ms`，SHA-256 LRU 缓存防刷额度）。
2. **100% 原文子串截取校验**：
   - 先剥离 `<em>` 高亮标签与 URL `?utm_*` 参数，从真实 `ContentText` 截取干净原句作为 `quote`，强制执行 `rawContentText.includes(quote)` 校验，保留真实 `AuthorName`、`AuthorBadgeText`、`VoteUpCount`。
3. **动态装订 4 幕通用分镜绘本**：
   - 绑定 6 幕通用人物手绘 `sceneTag`，返回 `sourceMode: "live-zhihu-search"` 与诚实提示 `sourceNotice: "已实时从知乎检索 N 条同路人真实回答装订"`；
   - 若未配密钥、超时或触发 429，在 `<15ms` 内无感降级为 `sourceMode: "closest-pack-fallback"`。
4. **Mock 单测 (`server/test.mjs`)**：覆盖题库外输入命中 Mock `zhihu_search`、子串门禁校验及超时/429 降级。

## 验收命令
```bash
node server/test.mjs
```
EOF

publish_issue "B3" \
  "[Track B3] 题库外「任意一句话 → 实时知乎检索」双轨兜底引擎 (server/engine/liveSearchPack.mjs)" \
  "v5-polish,track:B-soul-engine" \
  "${BODY_B3}"

read -r -d '' BODY_B4 <<'EOF' || true
## 背景与目标
完成赛事报名组队（**12/04 23:59 硬截止**）、接入 $800 看山工作台 K-Station 主力模型额度、验证可选知乎 OAuth，并在 **12/05 10:00** 提报开启当天完成 AI Works 公网部署上线攒人气。

## 物理目录边界
- **允许修改**：`deploy/**`、`server/auth/**`（禁止把任何真实密钥写入代码或提交 `.env`！）

## 具体交付清单
1. **12/04 23:59 前**：两人在知乎黑客松活动页完成报名与队伍绑定，领取 $800 K-Station Token 补贴，在线上环境变量配置 `LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL` 并实测首屏响应 `<2.2s`。
2. **可选知乎 OAuth 联调**：在赛事后台获取 `app_id` / `app_key`，配置公网 HTTPS `/api/auth/zhihu/callback` 验证登录、64 位 `uid` 无损读取与退出闭环。
3. **12/05 线上部署与冒烟测试**：运行 `bash deploy/pack-aiworks.sh` 生成 `deploy/aiworks-bundle.zip` 上传 AI Works，验证 `/`、`/api/topics`、`/api/dilemma`、`/api/story`、MP4 导出与零密钥泄露。

## 验收命令
```bash
bash deploy/pack-aiworks.sh
node server/test.mjs
```
EOF

publish_issue "B4" \
  "[Track B4] 报名组队、\$800 K-Station 额度、知乎 OAuth 与 AI Works 真机上线 (deploy/**, server/auth/**)" \
  "v5-polish,track:B-soul-engine" \
  "${BODY_B4}"

# ==============================================================================
# Track A Issues (Lead + Agent: web/**, assets-pack/**)
# ==============================================================================

read -r -d '' BODY_A1 <<'EOF' || true
## 背景与目标
参照 `docs/TEAM_PLAN_V5.md`，构建 6 幕高表现力人类主角手绘双层资产包（无黑线湿水彩底图 `.wash.jpg` + 有序单笔中心线矢量笔迹 `.strokes.json`）、4 枚刘看山吐槽表情贴纸与 16 秒原创温暖背景配乐。

## 物理目录边界
- **允许修改**：`assets-pack/**`（构建时自动同步至 `web/public/art/`）
- **禁止修改**：`server/**`、`topics/**`、`scripts/**`

## 具体交付项
1. **6 幕主角动作场景**：`night-desk`、`pack-box`、`lab-lamp`、`rain-convenience`、`train-sunset`、`morning-window`（每幕含羽化融入 `#FAF6EE` 的 `<tag>.wash.jpg` + 含 `pass 1/2/3`、`poseOnly 0/1`、`dSeeds[3]`、`tipPoints` 的 `<tag>.strokes.json`）。
2. **4 枚刘看山表情贴纸**：`kanshan-{eye-roll,sip-tea,sigh,soften}.svg` 并接入 `character-adapter.json`。
3. **16.0s 原创温暖音轨**：`bgm-warm-sketchbook.wav`（CC0 原创木吉他/毡音钢琴分解和弦，零削波，适配 Remotion `<Audio>` 与 WebCodecs AAC 导出）。
EOF

publish_issue "A1" \
  "[Track A1] 6 幕人物手绘资产包 (.wash.jpg + .strokes.json)、看山贴纸与 16s 原创温暖音轨 (assets-pack/**)" \
  "v5-polish,track:A-storybook" \
  "${BODY_A1}"

read -r -d '' BODY_A2 <<'EOF' || true
## 背景与目标
砍掉首屏全部工程噪音，打造 *Florence* / *Paper* 级零壳层暖棉纸极简扉页，并实现可见钢笔尖实时一笔笔勾勒人物动作 + 湿水彩晕染 + 5fps 呼吸微动 + 点选瞬间 0ms 刘看山吐槽节拍。

## 物理目录边界
- **允许修改**：`web/src/**`
- **禁止修改**：`server/**`、`topics/**`、`scripts/**`

## 具体交付项
1. **零壳层扉页 (`OpeningSpread.tsx`, `App.tsx`)**：隐藏开页顶部栏，居中呈现无框实时手绘 `<AliveSketchScene sceneTag="night-desk" />` + 唯一一条铅笔横线输入 *「写下你此刻最想写的一句话」* + 3 行极淡页边低语 + 右下角 `创作手记 · ⓘ` 收纳门禁账本与设置。
2. **实时钢笔描摹引擎 (`AliveSketchScene.tsx`, `PenNibCursor.tsx`)**：`0–1.25s` 倾斜钢笔尖沿 `tipPoints` 作画 → `0.45–1.55s` 湿水彩晕开 → `1.55s+` `5fps` 手绘微颤与双姿态切换（100% 兼容 `@remotion/web-renderer`）。
3. **0ms 看山吐槽气泡 (`StorySpread.tsx`, `soundEngine.ts`)**：点击选项瞬间弹出看山贴纸与 `kanshanRoast` 嘴硬心软吐槽 + 可静音轻音效。

## 验收命令
```bash
cd web && npm run build
```
EOF

publish_issue "A2" \
  "[Track A2] 零壳层极简开页 + 钢笔实景描摹绘本 (<AliveSketchScene />) + 看山 0ms 吐槽 (web/src/components/**)" \
  "v5-polish,track:A-storybook" \
  "${BODY_A2}"

read -r -d '' BODY_A3 <<'EOF' || true
## 背景与目标
用温暖开放的双页《人生手账》升级结局页：扉页印上玩家开场写下的那句话，贴上本局走过的 4 张拍立得水彩手账卡，支持 3D 翻背查看逐字知乎原话，并附上可掀开的「殊途 · 同归」半透明硫酸纸折页。

## 物理目录边界
- **允许修改**：`web/src/components/**`、`web/src/styles/**`
- **禁止修改**：`server/**`、`topics/**`、`scripts/**`

## 具体交付项
1. **双页《人生手账》 (`ScrapbookEnding.tsx`)**：展示用户开场原话标题 + 4 张胶带粘贴的水彩手账卡。
2. **3D 翻卡看真实答主**：每张卡支持 `rotateY(180deg)` 翻面展示真实知乎答主昵称（保留匿名 `知乎用户`）、认证徽章、赞同数、100% 逐字原话与干净知乎回链。
3. **「殊途 · 同归」平行折页**：掀开折角对照两位相反选择答主的相似深夜感悟 + 刘看山卸下毒舌的温柔结语 + 可展开的「声音光谱 & 追问看山」抽屉。

## 验收命令
```bash
cd web && npm run build
```
EOF

publish_issue "A3" \
  "[Track A3] 双页《人生手账》+ 3D 翻卡看真实答主 +「殊途·同归」平行折页 (web/src/components/**)" \
  "v5-polish,track:A-storybook" \
  "${BODY_A3}"

read -r -d '' BODY_A4 <<'EOF' || true
## 背景与目标
升级 `ParallelLifeVideo.tsx` 与 `VideoStudioModal.tsx`：按玩家 4 次选择路由出的 `nextSceneTag` 实时拼接专属人物手绘动画短片，合成 16 秒原创温暖背景音乐，支持浏览器端导出带 `avc1` 视频轨 + `mp4a` AAC 音频轨的 `.mp4` 以及 `#replay=` 零存储链接回放。

## 物理目录边界
- **允许修改**：`web/src/video/**`
- **禁止修改**：`server/**`、`topics/**`、`scripts/**`

## 具体交付项
1. **选项驱动分镜拼接**：片头浮现用户开场原话 → 中段依次演绎玩家实际走过的 4 个 `nextSceneTag` `<AliveSketchScene />` 镜头与真实答主金句字幕 → 片尾收束于 *「这不是别人的故事，也是我们的故事」*。
2. **WebCodecs H.264 + AAC 配乐导出**：接入 Remotion `<Audio src={resolveVideoAssetUrl("art/bgm-warm-sketchbook.wav")} />`，确保 `renderMediaOnWeb` 导出的 `.mp4` 同时包含视频轨与 AAC 音乐轨（导出耗时 `<=60s`）。

## 验收命令
```bash
cd web && npm run build
```
EOF

publish_issue "A4" \
  "[Track A4] 分支拼接 + 带 AAC 配乐的 Remotion 16s 短片升级 (web/src/video/**)" \
  "v5-polish,track:A-storybook" \
  "${BODY_A4}"

echo "------------------------------------------------------------------------------"
if [[ "${MODE}" == "dry-run" ]]; then
  echo "Dry-run complete (8 issues previewed: Track B1-B4 & Track A1-A4; 0 remote API calls made)."
  echo "When ready to create issues on GitHub, run: bash deploy/publish-v5-issues.sh --apply"
else
  echo "All 8 v5 collaboration issues published successfully to ${REPO}!"
fi

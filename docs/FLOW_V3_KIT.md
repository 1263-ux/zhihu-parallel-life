# Google Flow (Veo 3.1) 无缝循环水彩镜头制作套件（V3 规范）

> **所属版本**：v4 收敛版架构（回应评分权重：视觉占 10%，聚焦「够惊艳的最小集」）  
> **镜头收敛策略**：从早期 6 段收敛为 **3 段高杠杆无缝循环镜头**（`cover-ginkgo`、`office-rain`、`ending-morning`），其余 5 个场景直接使用 `assets-pack/*.jpg` 水彩光栅静帧 + CSS Ken Burns 微动，确保与 `@remotion/web-renderer` 100% 像素级一致。  
> **配套机器配置**：[flow-prompts.json](file:///home/chenfeng/projects/active/zhihu-parallel-life/assets-pack/flow-prompts.json) · [manifest.json](file:///home/chenfeng/projects/active/zhihu-parallel-life/assets-pack/manifest.json)

---

## 1. 为什么只做这 3 段镜头？（v4 预算与包体积决策）

1. **体验锚点最大化**：用户在 3 分钟闭环中最敏感的三个情绪峰值分别是 **翻开绘本的第 1 秒（`cover-ginkgo`）**、**直面现实沉没成本的深夜时刻（`office-rain`）**、以及 **走完 4 轮抉择与自己和解的清晨终章（`ending-morning`）**。把预算集中在这 3 处即可建立强烈的「会呼吸的绘本」记忆点。
2. **AI Works 部署包体积红线（V4 对齐）**：知乎 AI Works 底层基于腾讯云 CloudBase ZIP 上传，无外部数据库且对整包体积敏感。每段压制在 `<= 1.5MB`（目标 `0.95–1.35MB`），3 段合计仅 **`~3.3MB`**；即使 V4 实测包体积上限极严，也可一键退回 2 段或静态光栅降级（`FlowBackdrop` 自动回退 `art/<tag>.jpg`）。
3. **Remotion 浏览器端导出稳定性（V2 对齐）**：浏览器内 `renderMediaOnWeb` 导出 16 秒短片时，栅格静帧 `art/<tag>.jpg` + 轻量 `transform: scale/translate` 解码零阻塞，而网页舞台 `<video muted loop playsInline>` 叠加上这 3 段无缝循环 MP4 即可兼顾秒开与电影感。

---

## 2. Veo 3.1 `Frames-to-Video` 首尾同帧无缝循环 SOP

在 Google Flow（Veo 3.1）中生成水彩微动镜头时，如果只用单张首帧（Image-to-Video），第 8 秒末帧必然发生构图漂移，导致网页 `<video loop>` 循环点出现刺眼跳帧。**必须严格执行「首尾同帧锁定法」**：

```mermaid
flowchart LR
    A["assets-pack/<tag>.jpg\n1280×720 暖棉纸水彩静帧"] --> B["Start Frame 槽位\n上传原图"]
    A --> C["End Frame 槽位\n上传同一张原图"]
    B --> D["Veo 3.1 Frames-to-Video\n8s · 16:9 · Locked Camera"]
    C --> D
    D --> E["FFmpeg H.264 压制\n960×540 · -an · <=1.5MB"]
    E --> F["web/public/flow/<tag>.mp4\n零跳帧循环 + 静帧无缝对齐"]
```

### 标准操作步骤（每段耗时约 3–5 分钟）

1. 打开 **Google Flow**，新建项目，选择模型 **Veo 3.1 — Quality / Fast (`Frames to Video` 模式)**，画幅设为 **`16:9` Landscape**，时长设为 **`8s`**。
2. **锁死首尾帧**：
   - **Start Frame（首帧）**：上传 `assets-pack/<tag>.jpg`；
   - **End Frame（尾帧）**：再次上传**完全相同**的 `assets-pack/<tag>.jpg`。
   - *额外收益*：因为视频第 0 帧与 `web/public/art/<tag>.jpg` 像素完全一致，前端在弱网下从 `poster="/art/<tag>.jpg"` 切换到 `<video>` 播放时**零闪烁、零构图跳变**！
3. **填入周期性微动提示词（Cyclical Motion Prompt）**：
   - 从下方第 3 节或 [flow-prompts.json](file:///home/chenfeng/projects/active/zhihu-parallel-life/assets-pack/flow-prompts.json) 复制对应英文 Prompt；
   - 核心原则：**锁死机位（`locked static camera`）**，只描述**稳态粒子流（雨丝、蒸汽、浮尘）**或**往复简谐微动（窗帘轻拂回位、树冠微摇回位、光晕呼吸）**，严禁让人物跨步走出原位或发生推拉摇移。
4. **验收抽检（V3 实验标准）**：
   - 画风与 [art-direction-watercolor.jpg](file:///home/chenfeng/projects/active/zhihu-parallel-life/docs/assets/art-direction-watercolor.jpg) 的 `#FAF6EE` 棉纸底色、铅笔淡彩轮廓一致；
   - 在浏览器循环播放 3 遍，第 `8.0s -> 0.0s` 衔接处无肉眼可见跳帧；
   - 画面内无任何 AI 乱码文字或水印。

---

## 3. 三段核心镜头精确参数卡

### Clip 1 · `cover-ginkgo`（开场封面 · 银杏大道与黄昏楼宇）
- **输入首帧 / 尾帧**：`assets-pack/cover-ginkgo.jpg`（双槽位同图）
- **输出路径**：`web/public/flow/cover-ginkgo.mp4`（降级静帧：`web/public/art/cover-ginkgo.jpg`）
- **出现位置**：第一幕绘本封面主视觉窗、Remotion 短片 `0.0s–3.0s` 开场底片
- **Veo 3.1 Prompt**：
  ```text
  Hand-painted warm cotton-paper watercolor storybook illustration, locked static camera, seamless 8-second cyclical loop returning smoothly to the exact starting pose. A gentle autumn breeze sways the golden ginkgo tree canopy on the right; a few golden fan-shaped ginkgo leaves drift softly across the sunlit avenue while warm amber office window lights on the left shimmer faintly. Soft sepia-pencil outlines, cold-press watercolor paper texture #FAF6EE, honey-amber and dusty slate-blue gouache washes, zero camera movement, zero text.
  ```

### Clip 2 · `office-rain`（现实雨夜 · 深夜写字楼雨窗与热茶）
- **输入首帧 / 尾帧**：`assets-pack/office-rain.jpg`（双槽位同图）
- **输出路径**：`web/public/flow/office-rain.mp4`（降级静帧：`web/public/art/office-rain.jpg`）
- **出现位置**：第二幕「现实雨夜卡」（大厂加班、留一线高压、职业倦怠等跨议题复用）
- **Veo 3.1 Prompt**：
  ```text
  Hand-painted warm cotton-paper watercolor storybook illustration, locked static camera, seamless 8-second cyclical loop returning smoothly to the exact starting frame. Fine diagonal rain streaks glide softly down the tall night office windowpane; out-of-focus warm honey-amber city lights glimmer gently in the rain mist; inside on the wooden sill, delicate translucent wisps of steam curl upward from the terracotta ceramic mug beside the glowing warm desk lamp. Soft sepia-pencil outlines, cold-press watercolor washes, tranquil contemplative mood, zero camera movement, zero text.
  ```

### Clip 3 · `ending-morning`（终章和解 · 晨光木桌与翻开的绘本）
- **输入首帧 / 尾帧**：`assets-pack/ending-morning.jpg`（双槽位同图）
- **输出路径**：`web/public/flow/ending-morning.mp4`（降级静帧：`web/public/art/ending-morning.jpg`）
- **出现位置**：第三幕「声音光谱」结局背景、Remotion 短片 `12.0s–16.0s` 落款明信片
- **Veo 3.1 Prompt**：
  ```text
  Hand-painted warm cotton-paper watercolor storybook illustration, locked static camera, seamless 8-second cyclical loop returning smoothly to the exact starting frame. Peaceful morning sunlight streams diagonally through the open casement window; sheer cream curtains breathe gently inward and back with a soft morning breeze; golden ginkgo leaves in the small glass bottle quiver lightly while tiny warm dust motes float in the sunbeam above the open watercolor sketchbook on the wooden desk. Soft sepia-pencil outlines, luminous honey-gold and sky-blue watercolor washes on #FAF6EE cotton paper, zero camera movement, zero text.
  ```

---

## 4. `< 1.5MB` H.264 跨端无声压制命令（Chrome / Safari / 移动端全兼容）

Google Flow 导出的原始 8s 720p/1080p MP4 通常在 `6MB–14MB` 且带有空音轨，直接放入前端会拖慢首屏并撑爆 AI Works 部署包。下载原始文件至 `media/flow/raw/<tag>-raw.mp4` 后，执行以下压制命令：

```bash
mkdir -p web/public/flow

for tag in cover-ginkgo office-rain ending-morning; do
  ffmpeg -y -i "media/flow/raw/${tag}-raw.mp4" \
    -an \
    -vf "scale=960:540:flags=lanczos,fps=24" \
    -c:v libx264 \
    -profile:v main \
    -level 3.1 \
    -pix_fmt yuv420p \
    -crf 24 \
    -maxrate 1350k \
    -bufsize 2700k \
    -preset slow \
    -movflags +faststart \
    "web/public/flow/${tag}.mp4"

  ls -lh "web/public/flow/${tag}.mp4"
done
```

### 参数工程说明
- **`-an`**：彻底剥离音轨，确保 iOS Safari / Android 微信内嵌 WebView 无需用户手势即可 `autoplay muted loop playsInline` 静音自动播放，同时节省 `~120KB/段`。
- **`scale=960:540:flags=lanczos,fps=24`**：水彩绘本笔触柔和，540p 在绘本插画窗（CSS 显示宽度 `480px–680px`）与竖屏短片内嵌框中清晰度无损，且与电影手绘动画经典 24fps 帧率契合。
- **`-crf 24 -maxrate 1350k -bufsize 2700k`**：8 秒 × `1350 kbps` 严格封顶在 **`1.35 MB` 以内**（水彩锁机位画面帧间冗余极高，实测通常仅 **`0.85 MB – 1.20 MB`**）。
- **`-pix_fmt yuv420p -profile:v main -movflags +faststart`**：100% 兼容桌面 Chrome、Safari、Firefox 及手机端浏览器硬件解码，`moov` 头前置实现边下边播。

---

## 5. 前端优雅降级契约（与 `@storybook` 对齐）

前端 `FlowBackdrop` 组件遵循**静帧先行、视频渐进增强**原则：
1. 始终以 `/art/<tag>.jpg` 作为底层栅格插画（同时附带轻柔 CSS `transform: scale(...) translate(...)` Ken Burns 呼吸动效）；
2. 仅当 `manifest.scenes[tag].hasFlowLoop === true` 时尝试异步加载 `/flow/<tag>.mp4`；
3. 若处于纯静态无视频构建、弱网超时、`prefers-reduced-motion: reduce` 或浏览器端 `renderMediaOnWeb` 导出短片阶段，自动锁定使用 `/art/<tag>.jpg` 光栅静帧，**零报错、零黑屏、导出视频与屏幕画面视觉完全一致**。

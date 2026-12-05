import React, { useEffect, useMemo, useState } from "react";
import { Player } from "@remotion/player";
import {
  canRenderMediaOnWeb,
  renderMediaOnWeb,
  renderStillOnWeb,
  type WebRendererContainer,
} from "@remotion/web-renderer";
import { useIsMobile } from "../lib/useIsMobile";
import type { ReplayPayload } from "../types/domain";
import {
  DURATION,
  FPS,
  POSTCARD_STILL_FRAME,
  ParallelLifeVideo,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  type ParallelLifeProps,
} from "./ParallelLifeVideo";
import { buildReplayShareUrl } from "./shareCodec";

function renderFallbackCanvasPostcard(replay: ReplayPayload): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Canvas 2D unavailable"));
      return;
    }

    ctx.fillStyle = "#FAF6EE";
    ctx.fillRect(0, 0, 1080, 1920);

    ctx.fillStyle = "#FFFDF8";
    ctx.strokeStyle = "#DFD3BC";
    ctx.lineWidth = 4;
    ctx.fillRect(64, 64, 952, 1792);
    ctx.strokeRect(64, 64, 952, 1792);

    ctx.fillStyle = "#D9A441";
    ctx.fillRect(64, 64, 952, 18);

    ctx.fillStyle = "#8C5D12";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText(`如果当初 · 知乎平行人生｜${replay.topicTitle}`, 120, 168);

    ctx.fillStyle = "#3B3128";
    ctx.font = "bold 56px serif";
    ctx.fillText(replay.endingTitle, 120, 265);

    const wrap = (text: string, x: number, y: number, maxWidth: number, lineHeight: number) => {
      let line = "";
      let cy = y;
      for (const ch of text) {
        const test = line + ch;
        if (ctx.measureText(test).width > maxWidth && line) {
          ctx.fillText(line, x, cy);
          line = ch;
          cy += lineHeight;
        } else {
          line = test;
        }
      }
      if (line) {
        ctx.fillText(line, x, cy);
        cy += lineHeight;
      }
      return cy;
    };

    ctx.fillStyle = "#6D5E50";
    ctx.font = "32px serif";
    let curY = wrap(`扉页原话：“${replay.openingLine || replay.dilemma}”`, 120, 360, 840, 50);

    curY += 36;
    ctx.fillStyle = "#FAF6EE";
    ctx.fillRect(110, curY, 860, 340);
    ctx.fillStyle = "#D9A441";
    ctx.fillRect(110, curY, 10, 340);

    ctx.fillStyle = "#3B3128";
    ctx.font = "38px serif";
    wrap(`“${replay.closingQuote}”`, 150, curY + 70, 790, 58);

    curY += 410;
    ctx.fillStyle = "#3B3128";
    ctx.font = "bold 32px serif";
    ctx.fillText("刘看山 · 留在手账末页的话：", 120, curY);
    ctx.font = "30px sans-serif";
    ctx.fillStyle = "#574739";
    wrap(replay.kanshanGentleLine || replay.kanshanReflection, 120, curY + 58, 840, 48);

    ctx.fillStyle = "#3B3128";
    ctx.font = "bold 34px serif";
    ctx.fillText("“这不是别人的故事，也是我们的故事。”", 120, 1710);

    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Canvas PNG blob failed"));
    }, "image/png");
  });
}

function triggerDownload(blobUrl: string, filename: string): void {
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

interface VideoStudioCoreProps {
  replay: ReplayPayload;
  isStandaloneTheater?: boolean;
  onStartOwnBook?: () => void;
  onClose?: () => void;
}

export const VideoStudioCore: React.FC<VideoStudioCoreProps> = ({
  replay,
  isStandaloneTheater = false,
  onStartOwnBook,
  onClose,
}) => {
  const isMobile = useIsMobile(640);
  const videoProps: ParallelLifeProps = useMemo(() => ({ replay }), [replay]);
  const shareUrl = useMemo(() => buildReplayShareUrl(replay), [replay]);

  const [copyStatus, setCopyStatus] = useState<"idle" | "copied">("idle");
  const [renderSupport, setRenderSupport] = useState<{
    checked: boolean;
    canRender: boolean;
    container: WebRendererContainer;
    muted: boolean;
    note: string;
  }>({
    checked: false,
    canRender: true,
    container: "mp4",
    muted: false,
    note: "正在检测 H.264 + AAC 音频编码器…",
  });

  const [videoState, setVideoState] = useState<{
    phase: "idle" | "rendering" | "done" | "error";
    progress: number;
    blobUrl: string | null;
    filename: string;
    detail: string;
  }>({
    phase: "idle",
    progress: 0,
    blobUrl: null,
    filename: `parallel-life-${replay.topicId}.mp4`,
    detail: "",
  });

  const [postcardState, setPostcardState] = useState<{
    phase: "idle" | "rendering" | "done" | "error";
    blobUrl: string | null;
    detail: string;
  }>({
    phase: "idle",
    blobUrl: null,
    detail: "",
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // 1. Primary: MP4 with H.264 video + AAC audio (muted: false)
        const mp4AudioCheck = await canRenderMediaOnWeb({
          container: "mp4",
          width: VIDEO_WIDTH,
          height: VIDEO_HEIGHT,
          muted: false,
        });
        if (!cancelled && mp4AudioCheck.canRender) {
          setRenderSupport({
            checked: true,
            canRender: true,
            container: "mp4",
            muted: false,
            note: `已就绪 · MP4 (${mp4AudioCheck.resolvedVideoCodec ?? "h264"} + ${mp4AudioCheck.resolvedAudioCodec ?? "aac"} 配乐)`,
          });
          return;
        }

        // 2. Secondary: WebM with audio
        const webmAudioCheck = await canRenderMediaOnWeb({
          container: "webm",
          width: VIDEO_WIDTH,
          height: VIDEO_HEIGHT,
          muted: false,
        });
        if (!cancelled && webmAudioCheck.canRender) {
          setRenderSupport({
            checked: true,
            canRender: true,
            container: "webm",
            muted: false,
            note: `已就绪 · WebM (${webmAudioCheck.resolvedVideoCodec ?? "vp8"} + 配乐)`,
          });
          return;
        }

        // 3. Fallback: muted MP4/WebM if audio encoder unavailable
        const mp4Muted = await canRenderMediaOnWeb({
          container: "mp4",
          width: VIDEO_WIDTH,
          height: VIDEO_HEIGHT,
          muted: true,
        });
        if (!cancelled && mp4Muted.canRender) {
          setRenderSupport({
            checked: true,
            canRender: true,
            container: "mp4",
            muted: true,
            note: "已就绪 · MP4 540×960",
          });
          return;
        }

        if (!cancelled) {
          setRenderSupport({
            checked: true,
            canRender: false,
            container: "mp4",
            muted: false,
            note:
              mp4AudioCheck.issues[0]?.message ||
              "当前浏览器未开启 WebCodecs，请复制回放链接或导出高清明信片",
          });
        }
      } catch {
        if (!cancelled) {
          setRenderSupport({
            checked: true,
            canRender: false,
            container: "mp4",
            muted: false,
            note: "WebCodecs 不可用，推荐复制回放链接或保存明信片",
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCopyReplayUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyStatus("copied");
    } catch {
      const input = document.createElement("textarea");
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopyStatus("copied");
    }
    window.setTimeout(() => setCopyStatus("idle"), 2600);
  };

  const handleExportVideo = async () => {
    const t0 = performance.now();
    const container = renderSupport.container;
    const ext = container === "webm" ? "webm" : "mp4";
    const filename = `zhihu-parallel-life-${replay.topicId}.${ext}`;

    setVideoState({
      phase: "rendering",
      progress: 1,
      blobUrl: null,
      filename,
      detail: "正在合成手绘笔迹与温暖配乐音轨…",
    });

    try {
      const { getBlob } = await renderMediaOnWeb({
        composition: {
          id: "parallel-life",
          component: ParallelLifeVideo,
          durationInFrames: DURATION,
          fps: FPS,
          width: VIDEO_WIDTH,
          height: VIDEO_HEIGHT,
          defaultProps: videoProps,
        },
        inputProps: videoProps,
        container,
        muted: renderSupport.muted,
        onProgress: (p) => {
          const pct = Math.max(1, Math.min(99, Math.round((p.progress ?? 0) * 100)));
          setVideoState((prev) => ({
            ...prev,
            progress: pct,
            detail: `已合成 ${p.encodedFrames}/${DURATION} 帧 (${pct}%)`,
          }));
        },
      });

      const blob = await getBlob();
      const url = URL.createObjectURL(blob);
      const elapsed = ((performance.now() - t0) / 1000).toFixed(1);
      const kb = (blob.size / 1024).toFixed(0);

      setVideoState({
        phase: "done",
        progress: 100,
        blobUrl: url,
        filename,
        detail: `导出完成 · ${kb} KB · 耗时 ${elapsed}s (${blob.type || ext})`,
      });
      triggerDownload(url, filename);
    } catch (err) {
      setVideoState((prev) => ({
        ...prev,
        phase: "error",
        detail: `导出受限：${(err as Error).message}（可使用上方回放链接或下方明信片）`,
      }));
    }
  };

  const handleExportPostcard = async () => {
    const t0 = performance.now();
    const filename = `zhihu-parallel-postcard-${replay.topicId}.png`;
    setPostcardState({
      phase: "rendering",
      blobUrl: null,
      detail: "正在冲印高清竖版手账明信片…",
    });

    try {
      let blob: Blob;
      try {
        const still = await renderStillOnWeb({
          composition: {
            id: "parallel-life-postcard",
            component: ParallelLifeVideo,
            durationInFrames: DURATION,
            fps: FPS,
            width: VIDEO_WIDTH,
            height: VIDEO_HEIGHT,
            defaultProps: videoProps,
          },
          inputProps: videoProps,
          frame: POSTCARD_STILL_FRAME,
          scale: 2,
        });
        blob = await still.blob({ format: "png" });
      } catch {
        blob = await renderFallbackCanvasPostcard(replay);
      }

      const url = URL.createObjectURL(blob);
      const elapsed = ((performance.now() - t0) / 1000).toFixed(1);
      setPostcardState({
        phase: "done",
        blobUrl: url,
        detail: `明信片已生成 · ${(blob.size / 1024).toFixed(0)} KB · ${elapsed}s`,
      });
      triggerDownload(url, filename);
    } catch (err) {
      setPostcardState({
        phase: "error",
        blobUrl: null,
        detail: `生成失败：${(err as Error).message}`,
      });
    }
  };

  return (
    <div data-testid="video-studio-view">
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 18,
          paddingBottom: 12,
          borderBottom: "1px dashed var(--paper-border)",
        }}
      >
        <div>
          <span
            style={{
              fontSize: 11.5,
              padding: "3px 10px",
              borderRadius: 999,
              background: "#FDF5E4",
              color: "#8C5D12",
              fontWeight: 700,
            }}
          >
            {isStandaloneTheater ? "零存储配乐回放剧场 · #replay" : "16 秒专属配乐平行短片放映室"}
          </span>
          <h2
            style={{
              margin: "6px 0 0",
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(18px, 4.8vw, 22px)",
              color: "#3B3128",
            }}
          >
            《{replay.topicTitle}》· {replay.endingTitle}
          </h2>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {isStandaloneTheater && onStartOwnBook && (
            <button
              type="button"
              onClick={onStartOwnBook}
              className="amber-cta-btn"
              data-testid="replay-start-own-btn"
            >
              📖 我也翻开我的一页
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="ghost-pill-btn"
              data-testid="close-video-studio-btn"
            >
              ✕ 返回人生手账
            </button>
          )}
        </div>
      </div>

      {/* Main Split */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
          gap: isMobile ? 16 : 24,
          alignItems: "start",
        }}
      >
        {/* Left: Live 9:16 Remotion Player */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
          }}
        >
          <div
            style={{
              borderRadius: isMobile ? 16 : 20,
              overflow: "hidden",
              border: "2px solid #DFD3BC",
              boxShadow: "0 18px 42px rgba(59, 49, 40, 0.18)",
              background: "#FAF6EE",
              maxWidth: "100%",
            }}
          >
            <Player
              component={ParallelLifeVideo}
              inputProps={videoProps}
              durationInFrames={DURATION}
              fps={FPS}
              compositionWidth={VIDEO_WIDTH}
              compositionHeight={VIDEO_HEIGHT}
              style={{
                width: isMobile ? 225 : 315,
                height: isMobile ? 400 : 560,
                maxWidth: "100%",
              }}
              controls
              loop
              autoPlay
            />
          </div>
          <div style={{ fontSize: 12, color: "#8E7E6E", textAlign: "center" }}>
            已按你刚才选出的 4 幕分支实时拼接手绘描摹与原创配乐
          </div>
        </div>

        {/* Right: 3-Way Delivery Cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: isMobile ? 12 : 14 }}>
          {/* Delivery 1 */}
          <div
            style={{
              padding: isMobile ? "14px 14px" : "16px 18px",
              borderRadius: 16,
              background: "#FFFDF8",
              border: "1.5px solid #E5C17B",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 6,
                marginBottom: 6,
              }}
            >
              <strong style={{ fontFamily: "var(--font-serif)", fontSize: 16 }}>
                ① 零存储专属回放链接（首选分享）
              </strong>
              <span
                style={{
                  fontSize: 11,
                  padding: "2px 8px",
                  borderRadius: 999,
                  background: "#FDF5E4",
                  color: "#8C5D12",
                  fontWeight: 700,
                }}
              >
                全端秒开 · 带配乐回放
              </span>
            </div>
            <div style={{ fontSize: 12.5, color: "#6D5E50", marginBottom: 10 }}>
              你的开页原话、4 幕镜头组合与真实知乎金句已编码进 URL Hash，发给朋友点开即可播放。
            </div>
            <div
              style={{
                padding: "8px 11px",
                borderRadius: 10,
                background: "#FAF6EE",
                border: "1px solid #E5DBC7",
                fontSize: 11.5,
                color: "#6D5E50",
                wordBreak: "break-all",
                maxHeight: 54,
                overflow: "hidden",
                marginBottom: 10,
              }}
              data-testid="replay-share-url"
            >
              {shareUrl}
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <button
                type="button"
                onClick={() => void handleCopyReplayUrl()}
                className="amber-cta-btn"
                data-testid="copy-replay-btn"
                style={{ padding: "9px 18px", fontSize: 13.5 }}
              >
                {copyStatus === "copied" ? "✓ 已复制回放链接" : "🔗 复制回放分享链接"}
              </button>
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="open-replay-tab-link"
                className="ghost-pill-btn"
                style={{ textDecoration: "none", fontWeight: 600 }}
              >
                新标签页打开回放剧场 ↗
              </a>
            </div>
          </div>

          {/* Delivery 2 */}
          <div
            style={{
              padding: "16px 18px",
              borderRadius: 16,
              background: "#FFFDF8",
              border: "1px solid var(--paper-border)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
                marginBottom: 6,
              }}
            >
              <strong style={{ fontFamily: "var(--font-serif)", fontSize: 16 }}>
                ② 浏览器直出带配乐 MP4（H.264 + AAC）
              </strong>
              <span style={{ fontSize: 11.5, color: "#6D5E50" }}>{renderSupport.note}</span>
            </div>
            <div style={{ fontSize: 12.5, color: "#6D5E50", marginBottom: 12 }}>
              在浏览器本地逐帧渲染 4 幕实时描摹画面并混音编码温暖木吉他/钢片琴配乐。
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => void handleExportVideo()}
                disabled={
                  videoState.phase === "rendering" ||
                  (renderSupport.checked && !renderSupport.canRender)
                }
                className="primary-cta-btn"
                data-testid="export-video-btn"
                style={{ padding: "9px 20px", fontSize: 13.5 }}
              >
                {videoState.phase === "rendering"
                  ? `正在合成配乐短片 ${videoState.progress}%…`
                  : "⬇ 导出 16s 配乐短片 (.mp4)"}
              </button>
              {videoState.blobUrl && (
                <a
                  href={videoState.blobUrl}
                  download={videoState.filename}
                  data-testid="download-video-link"
                  style={{ fontSize: 12.5, fontWeight: 700, color: "#4A7298" }}
                >
                  再次保存 {videoState.filename}
                </a>
              )}
            </div>

            {videoState.phase !== "idle" && (
              <div style={{ marginTop: 10 }}>
                <div
                  style={{
                    height: 8,
                    borderRadius: 999,
                    background: "#EFE7D6",
                    overflow: "hidden",
                    marginBottom: 6,
                  }}
                >
                  <div
                    data-testid="video-export-progress-bar"
                    style={{
                      width: `${videoState.progress}%`,
                      height: "100%",
                      background:
                        videoState.phase === "error"
                          ? "#C87A63"
                          : "linear-gradient(90deg, #D9A441, #7E9680)",
                      transition: "width 0.2s ease",
                    }}
                  />
                </div>
                <div
                  data-testid="video-export-status"
                  data-phase={videoState.phase}
                  style={{ fontSize: 12, color: "#6D5E50" }}
                >
                  {videoState.detail}
                </div>
              </div>
            )}

            {videoState.blobUrl && (
              <video
                src={videoState.blobUrl}
                controls
                playsInline
                data-testid="exported-video-preview"
                style={{
                  marginTop: 10,
                  width: 160,
                  borderRadius: 10,
                  border: "1px solid var(--paper-border)",
                }}
              />
            )}
          </div>

          {/* Delivery 3 */}
          <div
            style={{
              padding: isMobile ? "14px 14px" : "16px 18px",
              borderRadius: 16,
              background: "#FFFDF8",
              border: "1px solid var(--paper-border)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 6,
                marginBottom: 6,
              }}
            >
              <strong style={{ fontFamily: "var(--font-serif)", fontSize: 16 }}>
                ③ 一键冲印高清手账明信片（100% 兼容保底）
              </strong>
              <span style={{ fontSize: 11.5, color: "#466248" }}>1080×1920 PNG</span>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => void handleExportPostcard()}
                disabled={postcardState.phase === "rendering"}
                className="ghost-pill-btn"
                data-testid="export-postcard-btn"
                style={{
                  padding: "9px 18px",
                  borderColor: "#3B3128",
                  color: "#3B3128",
                  fontWeight: 700,
                }}
              >
                {postcardState.phase === "rendering" ? "正在冲印明信片…" : "🖼 保存高清明信片 PNG"}
              </button>
              {postcardState.detail && (
                <span
                  data-testid="postcard-export-status"
                  data-phase={postcardState.phase}
                  style={{ fontSize: 12, color: "#6D5E50" }}
                >
                  {postcardState.detail}
                </span>
              )}
            </div>
            {postcardState.blobUrl && (
              <img
                src={postcardState.blobUrl}
                alt="平行人生明信片预览"
                data-testid="exported-postcard-preview"
                style={{
                  marginTop: 10,
                  width: 135,
                  borderRadius: 10,
                  border: "1px solid var(--paper-border)",
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface VideoStudioModalProps {
  replay: ReplayPayload;
  onClose: () => void;
}

export const VideoStudioModal: React.FC<VideoStudioModalProps> = ({
  replay,
  onClose,
}) => {
  return (
    <div
      className="studio-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="studio-modal-card ink-bloom-enter">
        <VideoStudioCore replay={replay} onClose={onClose} />
      </div>
    </div>
  );
};

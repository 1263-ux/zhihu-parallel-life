import React, { useEffect, useMemo, useState } from "react";
import { Player } from "@remotion/player";
import {
  canRenderMediaOnWeb,
  renderMediaOnWeb,
  renderStillOnWeb,
  type WebRendererContainer,
} from "@remotion/web-renderer";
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
    ctx.font = "bold 58px serif";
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
    let curY = wrap(`你的纠结：“${replay.dilemma}”`, 120, 360, 840, 50);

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
    ctx.fillText("刘看山 · 只评判证据，不评判选择：", 120, curY);
    ctx.font = "30px sans-serif";
    ctx.fillStyle = "#574739";
    wrap(replay.kanshanReflection, 120, curY + 58, 840, 48);

    ctx.fillStyle = "#8E7E6E";
    ctx.font = "26px sans-serif";
    ctx.fillText("100% 真实知乎问答逐字校验 · 零存储回放明信片", 120, 1790);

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
  const videoProps: ParallelLifeProps = useMemo(() => ({ replay }), [replay]);
  const shareUrl = useMemo(() => buildReplayShareUrl(replay), [replay]);

  const [copyStatus, setCopyStatus] = useState<"idle" | "copied">("idle");
  const [renderSupport, setRenderSupport] = useState<{
    checked: boolean;
    canRender: boolean;
    container: WebRendererContainer;
    note: string;
  }>({
    checked: false,
    canRender: true,
    container: "mp4",
    note: "正在检测 WebCodecs 编码器…",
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
        const mp4Check = await canRenderMediaOnWeb({
          container: "mp4",
          width: VIDEO_WIDTH,
          height: VIDEO_HEIGHT,
          muted: true,
        });
        if (!cancelled && mp4Check.canRender) {
          setRenderSupport({
            checked: true,
            canRender: true,
            container: "mp4",
            note: `已就绪 · MP4 (${mp4Check.resolvedVideoCodec ?? "h264"}) 540×960 30fps`,
          });
          return;
        }

        const webmCheck = await canRenderMediaOnWeb({
          container: "webm",
          width: VIDEO_WIDTH,
          height: VIDEO_HEIGHT,
          muted: true,
        });
        if (!cancelled && webmCheck.canRender) {
          setRenderSupport({
            checked: true,
            canRender: true,
            container: "webm",
            note: `已就绪 · WebM (${webmCheck.resolvedVideoCodec ?? "vp8"}) 540×960 30fps`,
          });
          return;
        }

        if (!cancelled) {
          setRenderSupport({
            checked: true,
            canRender: false,
            container: "mp4",
            note:
              mp4Check.issues[0]?.message ||
              "当前浏览器环境未开启 WebCodecs，请使用回放分享链接或导出高清明信片",
          });
        }
      } catch {
        if (!cancelled) {
          setRenderSupport({
            checked: true,
            canRender: false,
            container: "mp4",
            note: "WebCodecs 不可用，推荐复制回放链接或导出高清明信片",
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
      detail: "正在启动 WebCodecs 逐帧合成…",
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
        muted: true,
        onProgress: (p) => {
          const pct = Math.max(1, Math.min(99, Math.round((p.progress ?? 0) * 100)));
          setVideoState((prev) => ({
            ...prev,
            progress: pct,
            detail: `已编码 ${p.encodedFrames}/${DURATION} 帧 (${pct}%)`,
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
        detail: `导出受限：${(err as Error).message}（可使用上方回放链接或下方明信片保底）`,
      }));
    }
  };

  const handleExportPostcard = async () => {
    const t0 = performance.now();
    const filename = `zhihu-parallel-postcard-${replay.topicId}.png`;
    setPostcardState({
      phase: "rendering",
      blobUrl: null,
      detail: "正在冲印高清竖版水彩明信片…",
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
            {isStandaloneTheater ? "零存储回放剧场 · #replay" : "第四幕 · 16 秒专属水彩短片装订室"}
          </span>
          <h2
            style={{
              margin: "6px 0 0",
              fontFamily: "var(--font-serif)",
              fontSize: 23,
              color: "#3B3128",
            }}
          >
            《{replay.topicTitle}》· {replay.endingTitle}
          </h2>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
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
              ✕ 返回绘本终章
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Left Remotion Player | Right 3-Way Delivery */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(290px, 340px) minmax(300px, 1fr)",
          gap: 24,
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
              borderRadius: 20,
              overflow: "hidden",
              border: "2px solid #DFD3BC",
              boxShadow: "0 18px 42px rgba(59, 49, 40, 0.18)",
              background: "#FAF6EE",
            }}
          >
            <Player
              component={ParallelLifeVideo}
              inputProps={videoProps}
              durationInFrames={DURATION}
              fps={FPS}
              compositionWidth={VIDEO_WIDTH}
              compositionHeight={VIDEO_HEIGHT}
              style={{ width: 315, height: 560 }}
              controls
              loop
              autoPlay
            />
          </div>
          <div style={{ fontSize: 12, color: "#8E7E6E", textAlign: "center" }}>
            16.0 秒 · 30fps · 9:16 竖屏水彩合成（画面与导出文件 100% 一致）
          </div>
        </div>

        {/* Right: 3-Way Delivery Cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Delivery 1: Zero-Storage URL Hash Replay Link */}
          <div
            style={{
              padding: "16px 18px",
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
                全端秒开 · 零数据库依赖
              </span>
            </div>
            <div style={{ fontSize: 12.5, color: "#6D5E50", marginBottom: 10 }}>
              你的抉择轨迹、真实知乎金句与四维印章已压缩进 URL Hash，发给朋友点开即可直接播放这支短片。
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

          {/* Delivery 2: In-Browser Video Export (@remotion/web-renderer V2) */}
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
                ② 浏览器端直出视频文件（WebCodecs V2）
              </strong>
              <span style={{ fontSize: 11.5, color: "#6D5E50" }}>{renderSupport.note}</span>
            </div>
            <div style={{ fontSize: 12.5, color: "#6D5E50", marginBottom: 12 }}>
              无需服务端 FFmpeg，直接在浏览器本地合成 540×960 竖屏短片并下载保存。
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => void handleExportVideo()}
                disabled={videoState.phase === "rendering" || (renderSupport.checked && !renderSupport.canRender)}
                className="primary-cta-btn"
                data-testid="export-video-btn"
                style={{ padding: "9px 20px", fontSize: 13.5 }}
              >
                {videoState.phase === "rendering"
                  ? `正在合成视频 ${videoState.progress}%…`
                  : "⬇ 导出 16s 短片视频"}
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

          {/* Delivery 3: 100% Guaranteed Postcard PNG Export */}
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
                marginBottom: 6,
              }}
            >
              <strong style={{ fontFamily: "var(--font-serif)", fontSize: 16 }}>
                ③ 一键冲印高清明信片（100% 兼容保底）
              </strong>
              <span style={{ fontSize: 11.5, color: "#466248" }}>1080×1920 PNG</span>
            </div>
            <div style={{ fontSize: 12.5, color: "#6D5E50", marginBottom: 10 }}>
              定格终章水彩插画、触动你的真实知乎原话与刘看山寄语，生成可收藏竖版明信片。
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

import type { DecisionGenes, FiveYearPoint, PersonalityProfile } from "./personalityEngine";

export interface CinemaPosterInput {
  heroImageUrl: string;
  topicTitle: string;
  openingLine: string;
  endingTitle: string;
  endingSummary: string;
  parallelInsight: string;
  realQuote: string;
  realQuoteMeta: string;
  profile: PersonalityProfile;
  forecast: FiveYearPoint[];
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Draws an image strictly clipped inside [0, 0, targetW, targetH] using cover fit
 * with top-biased framing (focusY=0.14 for portraits so faces/heads are NEVER cropped),
 * plus subtle top vignette and seamless bottom fade into bgColor.
 */
function drawClippedHeroImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
  bgColor: string,
  focusY = 0.14,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, targetW, targetH);
  ctx.clip();

  const scale = Math.max(targetW / img.width, targetH / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = (targetW - dw) / 2;
  const dy = -Math.max(0, (dh - targetH) * focusY);
  ctx.drawImage(img, dx, dy, dw, dh);

  // Subtle top vignette for masthead legibility
  const topGrad = ctx.createLinearGradient(0, 0, 0, 145);
  topGrad.addColorStop(0, "rgba(18, 17, 15, 0.72)");
  topGrad.addColorStop(1, "rgba(18, 17, 15, 0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, targetW, 145);

  // Seamless bottom fade completely down to targetH (zero hard seam!)
  const fadeStart = Math.max(0, targetH - 290);
  const botGrad = ctx.createLinearGradient(0, fadeStart, 0, targetH);
  botGrad.addColorStop(0, "rgba(20, 19, 17, 0)");
  botGrad.addColorStop(0.58, "rgba(20, 19, 17, 0.78)");
  botGrad.addColorStop(1, bgColor);
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, fadeStart, targetW, targetH - fadeStart);

  ctx.restore();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4,
): number {
  const chars = Array.from(text);
  let line = "";
  let lineCount = 0;
  let curY = y;

  for (let i = 0; i < chars.length; i++) {
    const test = line + chars[i];
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lineCount++;
      if (lineCount >= maxLines) {
        ctx.fillText(line.slice(0, -1) + "…", x, curY);
        return curY + lineHeight;
      }
      ctx.fillText(line, x, curY);
      line = chars[i];
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

function drawGeneDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  genes: DecisionGenes,
) {
  const axes = [
    { label: `破局 ${genes.leap}`, val: genes.leap / 100, angle: -Math.PI / 2 },
    { label: `韧性 ${genes.endurance}`, val: genes.endurance / 100, angle: 0 },
    { label: `秩序 ${genes.anchor}`, val: genes.anchor / 100, angle: Math.PI / 2 },
    { label: `遗憾 ${genes.regret}`, val: genes.regret / 100, angle: Math.PI },
  ];

  // Concentric diamond guides
  for (const frac of [0.35, 0.7, 1]) {
    ctx.beginPath();
    axes.forEach((a, idx) => {
      const px = cx + Math.cos(a.angle) * radius * frac;
      const py = cy + Math.sin(a.angle) * radius * frac;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = "rgba(216, 179, 106, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Axis crosshairs
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx, cy + radius);
  ctx.moveTo(cx - radius, cy);
  ctx.lineTo(cx + radius, cy);
  ctx.strokeStyle = "rgba(216, 179, 106, 0.16)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Gene polygon
  ctx.beginPath();
  axes.forEach((a, idx) => {
    const px = cx + Math.cos(a.angle) * radius * a.val;
    const py = cy + Math.sin(a.angle) * radius * a.val;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = "rgba(217, 164, 65, 0.28)";
  ctx.fill();
  ctx.strokeStyle = "#E8BF6A";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Vertex dots
  for (const a of axes) {
    const px = cx + Math.cos(a.angle) * radius * a.val;
    const py = cy + Math.sin(a.angle) * radius * a.val;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#FAF5EC";
    ctx.fill();
  }

  // Axis labels (strictly kept well inside outer border)
  ctx.font = '500 21px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillStyle = "#E6DAC6";
  ctx.textAlign = "center";
  ctx.fillText(axes[0].label, cx, cy - radius - 16);
  ctx.fillText(axes[2].label, cx, cy + radius + 30);
  ctx.textAlign = "left";
  ctx.fillText(axes[1].label, cx + radius + 12, cy + 7);
  ctx.textAlign = "right";
  ctx.fillText(axes[3].label, cx - radius - 12, cy + 7);
  ctx.textAlign = "left";
}

/**
 * Generates and downloads a museum-grade 1080x1920 (9:16) Cinema Personality & Parallel Life Poster PNG.
 */
export async function exportCinemaPosterPng(input: CinemaPosterInput): Promise<void> {
  const W = 1080;
  const H = 1920;
  const BG = "#151412";
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);

  // Top half strictly clipped artwork (never leaks into lower section, preserves top character face)
  const hero = await loadImg(input.heroImageUrl);
  if (hero) {
    drawClippedHeroImage(ctx, hero, W, 860, BG, 0.14);
  }

  // Hairline museum gold outer frame
  ctx.strokeStyle = "rgba(216, 179, 106, 0.42)";
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  // Top Masthead
  ctx.fillStyle = "rgba(255, 250, 240, 0.90)";
  ctx.font = '600 24px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillText("IF ONLY · 如 果 当 初  |  知 乎 平 行 人 生 档 案", 84, 102);

  // Archetype Header
  const { archetype, genes } = input.profile;
  ctx.fillStyle = "#E8BF6A";
  ctx.font = '600 22px "PingFang SC", system-ui, sans-serif';
  ctx.fillText(
    `${archetype.code}  ·  ${archetype.enTitle}  ·  全网稀有度 ${archetype.rarityPct}%`,
    84,
    760,
  );

  ctx.fillStyle = "#FAF5EC";
  ctx.font = '700 64px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillText(archetype.name, 84, 842);

  ctx.fillStyle = "#CFC3B2";
  ctx.font = '400 27px "Songti SC", "Noto Serif SC", Georgia, serif';
  drawWrappedText(ctx, archetype.tagline, 84, 898, W - 168, 42, 2);

  // Divider line
  ctx.strokeStyle = "rgba(216, 179, 106, 0.3)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(84, 968);
  ctx.lineTo(W - 84, 968);
  ctx.stroke();

  // Middle Left: 4-Gene Radar Diamond (well inside left margin)
  drawGeneDiamond(ctx, 278, 1164, 98, genes);

  // Middle Right: Opening Dilemma & Ending Summary (strictly wrapped inside right margin)
  const rightX = 492;
  const rightW = W - rightX - 84;
  ctx.fillStyle = "#9C8E7C";
  ctx.font = '500 21px "PingFang SC", system-ui, sans-serif';
  drawWrappedText(ctx, `岔路议题 · 《${input.topicTitle}》`, rightX, 1022, rightW, 30, 1);

  ctx.fillStyle = "#F5EDE0";
  ctx.font = '600 28px "Songti SC", "Noto Serif SC", Georgia, serif';
  const afterDilemma = drawWrappedText(
    ctx,
    `“${input.openingLine}”`,
    rightX,
    1068,
    rightW,
    42,
    3,
  );

  ctx.fillStyle = "#E8BF6A";
  ctx.font = '600 23px "Songti SC", "Noto Serif SC", Georgia, serif';
  const afterEnding = drawWrappedText(
    ctx,
    `推演结局 · ${input.endingTitle}`,
    rightX,
    afterDilemma + 18,
    rightW,
    34,
    2,
  );

  ctx.fillStyle = "#C4B7A4";
  ctx.font = '400 22px "Songti SC", "Noto Serif SC", Georgia, serif';
  drawWrappedText(ctx, input.parallelInsight, rightX, afterEnding + 10, rightW, 34, 3);

  // Lower Section: Real Verbatim Zhihu Quote Box
  ctx.fillStyle = "rgba(255, 250, 240, 0.05)";
  ctx.fillRect(84, 1390, W - 168, 290);
  ctx.strokeStyle = "rgba(216, 179, 106, 0.35)";
  ctx.strokeRect(84, 1390, W - 168, 290);

  ctx.fillStyle = "#E8BF6A";
  ctx.font = '600 21px "PingFang SC", system-ui, sans-serif';
  ctx.fillText("ZHIHU VERBATIM ARCHIVE · 100% 真实知乎亲历原话", 120, 1444);

  ctx.fillStyle = "#FAF5EC";
  ctx.font = '500 28px "Songti SC", "Noto Serif SC", Georgia, serif';
  drawWrappedText(ctx, `“${input.realQuote}”`, 120, 1500, W - 240, 44, 3);

  ctx.fillStyle = "#A59684";
  ctx.font = '400 21px "PingFang SC", system-ui, sans-serif';
  drawWrappedText(ctx, input.realQuoteMeta, 120, 1646, W - 240, 30, 1);

  // Footer
  ctx.fillStyle = "#8C7F6F";
  ctx.font = '400 21px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillText("基于真实知乎亲历样本 · 性格基因 × 5 年平行人生推演", 84, 1798);
  ctx.fillStyle = "#E8BF6A";
  ctx.textAlign = "right";
  ctx.fillText("如果当初 · 知乎平行人生", W - 84, 1798);
  ctx.textAlign = "left";

  const link = document.createElement("a");
  link.download = `parallel-life-${archetype.id}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

/**
 * Generates and downloads a 1080x1440 (3:4 Xiaohongshu / Moments ratio) Collectible Archetype Portrait Card PNG.
 */
export async function exportArchetypeCardPng(
  profile: PersonalityProfile,
  portraitImageUrl?: string,
): Promise<void> {
  const W = 1080;
  const H = 1440;
  const BG = "#141311";
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { archetype, genes } = profile;

  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);

  // Top 690px strictly clipped full-bleed Liu Kanshan archetype portrait (preserves full head & scene, zero bleed below)
  if (portraitImageUrl) {
    const img = await loadImg(portraitImageUrl);
    if (img) {
      drawClippedHeroImage(ctx, img, W, 690, BG, 0.12);
    }
  }

  // Hairline museum gold outer frame
  ctx.strokeStyle = "rgba(232, 190, 104, 0.48)";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Top Masthead (over subtle top vignette)
  ctx.fillStyle = "rgba(255, 250, 240, 0.90)";
  ctx.font = '600 22px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillText("IF ONLY · 如 果 当 初  |  决 策 人 格 侧 画 像", 76, 90);

  // Archetype Header tucked seamlessly into the bottom of the top hero fade
  ctx.fillStyle = "#E8BE68";
  ctx.font = '600 21px "PingFang SC", system-ui, sans-serif';
  ctx.fillText(
    `${archetype.code}  ·  ${archetype.enTitle}  ·  全网稀有度 ${archetype.rarityPct}%`,
    76,
    622,
  );

  ctx.fillStyle = "#FAF5EC";
  ctx.font = '700 58px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillText(archetype.name, 76, 696);

  ctx.fillStyle = "#D4C8B5";
  ctx.font = '400 25px "Songti SC", "Noto Serif SC", Georgia, serif';
  drawWrappedText(ctx, archetype.tagline, 76, 744, W - 152, 38, 2);

  // 3 MBTI-Style Trait Pills
  let tagX = 76;
  ctx.font = '600 20px "PingFang SC", system-ui, sans-serif';
  for (const tag of archetype.traitTags) {
    const label = `# ${tag}`;
    const tw = ctx.measureText(label).width + 30;
    ctx.fillStyle = "rgba(232, 190, 104, 0.14)";
    ctx.fillRect(tagX, 796, tw, 38);
    ctx.strokeStyle = "rgba(232, 190, 104, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(tagX, 796, tw, 38);
    ctx.fillStyle = "#E8BE68";
    ctx.fillText(label, tagX + 15, 822);
    tagX += tw + 12;
  }

  // Subtle divider
  ctx.strokeStyle = "rgba(232, 190, 104, 0.22)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(76, 862);
  ctx.lineTo(W - 76, 862);
  ctx.stroke();

  // Middle Left: 4-Gene Radar Diamond (centered cleanly inside [76..455], zero clipping!)
  drawGeneDiamond(ctx, 266, 1052, 86, genes);

  // Middle Right: Diagnosis + Wrapped Strength / Blindspot / Pairs (strictly inside W - 76!)
  const colX = 472;
  const colW = W - colX - 76;

  ctx.fillStyle = "#E8DFCE";
  ctx.font = '400 23px "Songti SC", "Noto Serif SC", Georgia, serif';
  let curY = drawWrappedText(ctx, archetype.diagnosis, colX, 910, colW, 36, 4);

  curY += 12;
  ctx.fillStyle = "#E8BE68";
  ctx.font = '600 20px "PingFang SC", system-ui, sans-serif';
  curY = drawWrappedText(ctx, `天赋优势 · ${archetype.strength}`, colX, curY, colW, 31, 2);

  curY += 8;
  ctx.fillStyle = "#C98D76";
  curY = drawWrappedText(ctx, `潜在盲区 · ${archetype.blindspot}`, colX, curY, colW, 31, 2);

  curY += 10;
  ctx.fillStyle = "#A99B87";
  ctx.font = '500 19px "PingFang SC", system-ui, sans-serif';
  drawWrappedText(
    ctx,
    `互补拍档：${archetype.complementName}  ·  镜像对照：${archetype.mirrorName}`,
    colX,
    curY,
    colW,
    29,
    2,
  );

  // Bottom Liu Kanshan Whisper Bar
  ctx.strokeStyle = "rgba(232, 190, 104, 0.26)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(76, 1266);
  ctx.lineTo(W - 76, 1266);
  ctx.stroke();

  ctx.fillStyle = "#EAE0D0";
  ctx.font = '500 23px "Songti SC", "Noto Serif SC", Georgia, serif';
  drawWrappedText(ctx, `刘看山悄悄话：“${archetype.kanshanWhisper}”`, 76, 1316, W - 152, 35, 2);

  const link = document.createElement("a");
  link.download = `zhihu-archetype-${archetype.code.toLowerCase()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

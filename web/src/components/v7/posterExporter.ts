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
    { label: `遗憾敏度 ${genes.regret}`, val: genes.regret / 100, angle: Math.PI },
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

  // Axis labels
  ctx.font = '500 24px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillStyle = "#E6DAC6";
  ctx.textAlign = "center";
  ctx.fillText(axes[0].label, cx, cy - radius - 18);
  ctx.fillText(axes[2].label, cx, cy + radius + 34);
  ctx.textAlign = "left";
  ctx.fillText(axes[1].label, cx + radius + 16, cy + 8);
  ctx.textAlign = "right";
  ctx.fillText(axes[3].label, cx - radius - 16, cy + 8);
  ctx.textAlign = "left";
}

/**
 * Generates and downloads a museum-grade 1080x1920 (9:16) Cinema Personality & Parallel Life Poster PNG.
 */
export async function exportCinemaPosterPng(input: CinemaPosterInput): Promise<void> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Deep cinema charcoal backdrop
  ctx.fillStyle = "#151412";
  ctx.fillRect(0, 0, W, H);

  // Top half full-bleed watercolor painting
  const hero = await loadImg(input.heroImageUrl);
  if (hero) {
    const targetH = 820;
    const scale = Math.max(W / hero.width, targetH / hero.height);
    const dw = hero.width * scale;
    const dh = hero.height * scale;
    ctx.drawImage(hero, (W - dw) / 2, (targetH - dh) / 2, dw, dh);
  }

  // Smooth film gradient blend into dark charcoal lower half
  const grad = ctx.createLinearGradient(0, 260, 0, 880);
  grad.addColorStop(0, "rgba(21, 20, 18, 0.08)");
  grad.addColorStop(0.55, "rgba(21, 20, 18, 0.56)");
  grad.addColorStop(1, "#151412");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 260, W, 620);

  // Hairline museum gold outer frame
  ctx.strokeStyle = "rgba(216, 179, 106, 0.42)";
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  // Top Masthead
  ctx.fillStyle = "rgba(255, 250, 240, 0.88)";
  ctx.font = '600 24px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillText("IF ONLY · 如 果 当 初  |  知 乎 平 行 人 生 档 案", 84, 106);

  // Archetype Header
  const { archetype, genes } = input.profile;
  ctx.fillStyle = "#E8BF6A";
  ctx.font = '600 22px "PingFang SC", system-ui, sans-serif';
  ctx.fillText(
    `${archetype.code}  ·  ${archetype.enTitle}  ·  全网稀有度 ${archetype.rarityPct}%`,
    84,
    735,
  );

  ctx.fillStyle = "#FAF5EC";
  ctx.font = '700 66px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillText(archetype.name, 84, 822);

  ctx.fillStyle = "#CFC3B2";
  ctx.font = '400 29px "Songti SC", "Noto Serif SC", Georgia, serif';
  drawWrappedText(ctx, archetype.tagline, 84, 880, W - 168, 44, 2);

  // Divider line
  ctx.strokeStyle = "rgba(216, 179, 106, 0.3)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(84, 956);
  ctx.lineTo(W - 84, 956);
  ctx.stroke();

  // Middle Left: 4-Gene Radar Diamond
  drawGeneDiamond(ctx, 290, 1150, 118, genes);

  // Middle Right: Opening Dilemma & Ending Summary
  ctx.fillStyle = "#9C8E7C";
  ctx.font = '500 22px "PingFang SC", system-ui, sans-serif';
  ctx.fillText(`岔路议题 · 《${input.topicTitle}》`, 510, 1018);

  ctx.fillStyle = "#F5EDE0";
  ctx.font = '600 30px "Songti SC", "Noto Serif SC", Georgia, serif';
  const afterDilemma = drawWrappedText(
    ctx,
    `“${input.openingLine}”`,
    510,
    1066,
    480,
    44,
    3,
  );

  ctx.fillStyle = "#E8BF6A";
  ctx.font = '600 24px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillText(`推演结局 · ${input.endingTitle}`, 510, afterDilemma + 26);

  ctx.fillStyle = "#C4B7A4";
  ctx.font = '400 24px "Songti SC", "Noto Serif SC", Georgia, serif';
  drawWrappedText(ctx, input.parallelInsight, 510, afterDilemma + 70, 480, 38, 3);

  // Lower Section: Real Verbatim Zhihu Quote Box
  ctx.fillStyle = "rgba(255, 250, 240, 0.05)";
  ctx.fillRect(84, 1380, W - 168, 300);
  ctx.strokeStyle = "rgba(216, 179, 106, 0.35)";
  ctx.strokeRect(84, 1380, W - 168, 300);

  ctx.fillStyle = "#E8BF6A";
  ctx.font = '600 22px "PingFang SC", system-ui, sans-serif';
  ctx.fillText("ZHIHU VERBATIM ARCHIVE · 100% 真实知乎亲历原话", 120, 1436);

  ctx.fillStyle = "#FAF5EC";
  ctx.font = '500 30px "Songti SC", "Noto Serif SC", Georgia, serif';
  drawWrappedText(ctx, `“${input.realQuote}”`, 120, 1495, W - 240, 46, 3);

  ctx.fillStyle = "#A59684";
  ctx.font = '400 22px "PingFang SC", system-ui, sans-serif';
  ctx.fillText(input.realQuoteMeta, 120, 1648);

  // Footer
  ctx.fillStyle = "#8C7F6F";
  ctx.font = '400 22px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillText("基于真实知乎亲历样本 · 性格基因 × 5 年平行人生推演", 84, 1795);
  ctx.fillStyle = "#E8BF6A";
  ctx.textAlign = "right";
  ctx.fillText("如果当初 · 知乎平行人生", W - 84, 1795);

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
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { archetype, genes } = profile;

  ctx.fillStyle = "#141311";
  ctx.fillRect(0, 0, W, H);

  if (portraitImageUrl) {
    const img = await loadImg(portraitImageUrl);
    if (img) {
      const topH = 660;
      const scale = Math.max(W / img.width, topH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (W - dw) / 2, (topH - dh) / 2, dw, dh);
    }
  }

  const fade = ctx.createLinearGradient(0, 320, 0, 700);
  fade.addColorStop(0, "rgba(20, 19, 17, 0.05)");
  fade.addColorStop(0.65, "rgba(20, 19, 17, 0.72)");
  fade.addColorStop(1, "#141311");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 320, W, 400);

  ctx.strokeStyle = "rgba(232, 190, 104, 0.48)";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.fillStyle = "rgba(255, 250, 240, 0.85)";
  ctx.font = '600 22px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillText("IF ONLY · 如 果 当 初  |  决 策 人 格 侧 画 像", 76, 94);

  ctx.fillStyle = "#E8BE68";
  ctx.font = '600 22px "PingFang SC", system-ui, sans-serif';
  ctx.fillText(
    `${archetype.code}  ·  ${archetype.enTitle}  ·  全网稀有度 ${archetype.rarityPct}%`,
    76,
    622,
  );

  ctx.fillStyle = "#FAF5EC";
  ctx.font = '700 62px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillText(archetype.name, 76, 704);

  ctx.fillStyle = "#D4C8B5";
  ctx.font = '400 26px "Songti SC", "Noto Serif SC", Georgia, serif';
  drawWrappedText(ctx, archetype.tagline, 76, 756, W - 152, 40, 2);

  // Trait pills
  let tagX = 76;
  ctx.font = '600 21px "PingFang SC", system-ui, sans-serif';
  for (const tag of archetype.traitTags) {
    const label = `# ${tag}`;
    const tw = ctx.measureText(label).width + 32;
    ctx.fillStyle = "rgba(232, 190, 104, 0.14)";
    ctx.fillRect(tagX, 818, tw, 40);
    ctx.strokeStyle = "rgba(232, 190, 104, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(tagX, 818, tw, 40);
    ctx.fillStyle = "#E8BE68";
    ctx.fillText(label, tagX + 16, 845);
    tagX += tw + 14;
  }

  // Radar on left + diagnosis on right
  drawGeneDiamond(ctx, 270, 1060, 106, genes);

  ctx.fillStyle = "#E8DFCE";
  ctx.font = '400 24px "Songti SC", "Noto Serif SC", Georgia, serif';
  const afterDiag = drawWrappedText(ctx, archetype.diagnosis, 495, 940, 505, 38, 4);

  ctx.fillStyle = "#E8BE68";
  ctx.font = '600 21px "PingFang SC", system-ui, sans-serif';
  ctx.fillText(`天赋优势 · ${archetype.strength}`, 495, afterDiag + 18);

  ctx.fillStyle = "#C98D76";
  ctx.fillText(`潜在盲区 · ${archetype.blindspot}`, 495, afterDiag + 54);

  ctx.fillStyle = "#A99B87";
  ctx.fillText(`互补拍档：${archetype.complementName}  ｜  镜像对照：${archetype.mirrorName}`, 495, afterDiag + 94);

  // Bottom whisper bar
  ctx.strokeStyle = "rgba(232, 190, 104, 0.28)";
  ctx.beginPath();
  ctx.moveTo(76, 1272);
  ctx.lineTo(W - 76, 1272);
  ctx.stroke();

  ctx.fillStyle = "#EAE0D0";
  ctx.font = '500 24px "Songti SC", "Noto Serif SC", Georgia, serif';
  drawWrappedText(ctx, `刘看山悄悄话：“${archetype.kanshanWhisper}”`, 76, 1322, W - 152, 36, 2);

  const link = document.createElement("a");
  link.download = `zhihu-archetype-${archetype.code.toLowerCase()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

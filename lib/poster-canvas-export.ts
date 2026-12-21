import {
  getGradientById,
  type PosterDraftData,
  type PosterFieldKey,
  type PosterTemplate,
} from "@/lib/programmes-posters-data";

function hasField(template: PosterTemplate, key: PosterFieldKey): boolean {
  return template.enabledFields.includes(key);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function fitSingleLineText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  const clean = text.trim();
  if (!clean || ctx.measureText(clean).width <= maxWidth) return clean;
  let out = clean;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

async function renderProgrammeSheetCanvas(
  draft: PosterDraftData,
  template: PosterTemplate
): Promise<HTMLCanvasElement> {
  const width = 2048;
  const height = 2560;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const bgSrc = template.backgroundImageUrl || "/posters/programme.png";
  ctx.fillStyle = "#4C0612";
  ctx.fillRect(0, 0, width, height);

  try {
    const img = await loadImage(bgSrc);
    const scale = Math.max(width / img.width, height / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    ctx.drawImage(img, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
  } catch {
    // Keep solid maroon fallback if image fails
  }

  // Optional team pill top-right
  if (draft.teamName) {
    ctx.save();
    ctx.font = "600 40px system-ui, -apple-system, sans-serif";
    const badgeW = ctx.measureText(draft.teamName).width + 64;
    const badgeX = width - 154 - badgeW;
    const badgeY = 114;
    ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, 68, 34);
    ctx.fill();
    ctx.strokeStyle = "rgba(244, 211, 178, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#F9DFC2";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(draft.teamName, badgeX + badgeW / 2, badgeY + 35);
    ctx.restore();
  }

  ctx.save();
  ctx.fillStyle = "#FFF6EC";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = "600 58px system-ui, -apple-system, sans-serif";

  // Top 5 rows aligned to exact label vertical midpoints on public/posters/programme.png
  if (hasField(template, "qiraath") && draft.qiraath.trim()) {
    ctx.fillText(fitSingleLineText(ctx, draft.qiraath, 1300), 524, 280);
  }
  if (hasField(template, "welcomeSpeech") && draft.welcomeSpeech.trim()) {
    ctx.fillText(fitSingleLineText(ctx, draft.welcomeSpeech, 980), 852, 372);
  }
  if (hasField(template, "inaugurator") && draft.inaugurator.trim()) {
    ctx.fillText(fitSingleLineText(ctx, draft.inaugurator, 1130), 700, 452);
  }
  if (hasField(template, "anchor") && draft.anchor.trim()) {
    ctx.fillText(fitSingleLineText(ctx, draft.anchor, 1330), 500, 543);
  }
  if (hasField(template, "reviewer") && draft.reviewer.trim()) {
    ctx.fillText(fitSingleLineText(ctx, draft.reviewer, 1270), 561, 626);
  }

  // Middle-Right: Motivator & Q-Talk (baseline centered)
  ctx.font = "500 50px system-ui, -apple-system, sans-serif";
  if (hasField(template, "motivator") && draft.motivator.trim()) {
    ctx.fillText(fitSingleLineText(ctx, draft.motivator, 560), 1308, 932);
  }
  if (hasField(template, "qTalk") && draft.qTalk.trim()) {
    ctx.fillText(fitSingleLineText(ctx, draft.qTalk, 630), 1239, 1016);
  }

  // Bottom: Topic (baseline centered)
  if (hasField(template, "topic") && draft.topic.trim()) {
    ctx.font = "600 54px system-ui, -apple-system, sans-serif";
    const topicLines = wrapTextLines(ctx, draft.topic, 1140).slice(0, 2);
    if (topicLines.length === 1) {
      ctx.fillText(topicLines[0], 684, 2267);
    } else if (topicLines.length >= 2) {
      ctx.fillText(topicLines[0], 684, 2238);
      ctx.fillText(topicLines[1], 684, 2302);
    }
  }

  ctx.textBaseline = "top";

  // Middle-Left: Orators :- (13 per column, auto 2-column overflow when > 13)
  if (hasField(template, "speakers")) {
    const orators = draft.speakers.filter((s) => s.trim().length > 0).slice(0, 26);
    const twoCols = orators.length > 13;
    ctx.font = twoCols
      ? "500 36px system-ui, -apple-system, sans-serif"
      : "500 40px system-ui, -apple-system, sans-serif";
    const colSize = 13;
    orators.forEach((name, idx) => {
      const col = twoCols ? Math.floor(idx / colSize) : 0;
      const row = twoCols ? idx % colSize : idx;
      const ox = col === 0 ? 248 : 574;
      const oy = 938 + row * 52;
      const maxW = twoCols ? 305 : 635;
      ctx.fillText(fitSingleLineText(ctx, `${idx + 1}. ${name}`, maxW), ox, oy);
    });
  }

  // Middle-Right: Debaters (auto 2-column overflow when > 5)
  if (hasField(template, "debaters")) {
    const debaters = draft.debaters
      .filter((d) => d.trim().length > 0)
      .slice(0, 10);
    const twoCols = debaters.length > 5;
    ctx.font = twoCols
      ? "500 44px system-ui, -apple-system, sans-serif"
      : "500 48px system-ui, -apple-system, sans-serif";
    const colSize = 5;
    debaters.forEach((name, idx) => {
      const col = twoCols ? Math.floor(idx / colSize) : 0;
      const row = twoCols ? idx % colSize : idx;
      const dx = col === 0 ? 1036 : 1444;
      const dy = 1182 + row * 76;
      const maxW = twoCols ? 385 : 800;
      ctx.fillText(fitSingleLineText(ctx, `${idx + 1}. ${name}`, maxW), dx, dy);
    });
  }

  // Lower Section: Singers :- List with automatic 3-column overflow (4 per column)
  if (hasField(template, "singers")) {
    const singers = draft.singers
      .filter((s) => s.trim().length > 0)
      .slice(0, 12);
    ctx.font = "500 48px system-ui, -apple-system, sans-serif";
    const colSize = 4;
    singers.forEach((name, idx) => {
      const col = Math.floor(idx / colSize);
      const row = idx % colSize;
      const sx = 244 + col * 538;
      const sy = 1802 + row * 78;
      ctx.fillText(fitSingleLineText(ctx, `${idx + 1}. ${name}`, 505), sx, sy);
    });
  }

  ctx.restore();
  return canvas;
}

export async function renderPosterToCanvas(
  draft: PosterDraftData,
  template: PosterTemplate
): Promise<HTMLCanvasElement> {
  if (
    template.layoutMode === "programme-sheet" ||
    template.backgroundImageUrl === "/posters/programme.png"
  ) {
    return renderProgrammeSheetCanvas(draft, template);
  }

  const width = 1080;
  const height = template.aspectRatio === "1:1" ? 1080 : 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const grad = getGradientById(template.gradientId);

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, grad.from);
  bg.addColorStop(0.5, grad.via);
  bg.addColorStop(1, grad.to);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Optional uploaded background image cover-cropped with dark overlay
  if (template.backgroundImageUrl) {
    try {
      const img = await loadImage(template.backgroundImageUrl);
      const scale = Math.max(width / img.width, height / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (width - drawW) / 2;
      const dy = (height - drawH) / 2;
      ctx.drawImage(img, dx, dy, drawW, drawH);

      const overlay = ctx.createLinearGradient(0, 0, 0, height);
      overlay.addColorStop(0, "rgba(15, 23, 42, 0.52)");
      overlay.addColorStop(0.55, "rgba(15, 23, 42, 0.48)");
      overlay.addColorStop(1, "rgba(15, 23, 42, 0.72)");
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, width, height);
    } catch {
      // Fallback safely to gradient if image fails to load
    }
  }

  // Decorative subtle circles
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.10)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(width - 90, 110, 220, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(100, height - 120, 260, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Outer card frame border
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 44, 44, width - 88, height - 88, 36);
  ctx.stroke();
  ctx.restore();

  let cursorY = 104;

  // Top association + slot pill
  ctx.save();
  ctx.font = "700 24px system-ui, -apple-system, sans-serif";
  const topLabel = `${draft.associationName}  ·  ${draft.subtitleBadge}`;
  const pillW = Math.min(width - 140, ctx.measureText(topLabel).width + 64);
  const pillX = (width - pillW) / 2;
  ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
  drawRoundedRect(ctx, pillX, cursorY, pillW, 52, 26);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(topLabel, width / 2, cursorY + 26);
  ctx.restore();
  cursorY += 96;

  // Programme Title
  if (hasField(template, "programmeTitle")) {
    ctx.save();
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = "700 58px system-ui, -apple-system, sans-serif";
    const titleLines = wrapTextLines(ctx, draft.programmeTitle, width - 170);
    for (const line of titleLines.slice(0, 2)) {
      ctx.fillText(line, width / 2, cursorY);
      cursorY += 70;
    }
    ctx.restore();
    cursorY += 16;
  }

  // Date & Venue Pills
  if (hasField(template, "dateTime") || hasField(template, "venue")) {
    ctx.save();
    ctx.font = "600 24px system-ui, -apple-system, sans-serif";
    const metaParts: string[] = [];
    if (hasField(template, "dateTime")) {
      metaParts.push(`${draft.dateDisplay}  ·  ${draft.timeLabel}`);
    }
    if (hasField(template, "venue")) {
      metaParts.push(draft.venue);
    }
    const metaStr = metaParts.join("   |   ");
    ctx.fillStyle = "rgba(224, 242, 254, 0.95)";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(metaStr, width / 2, cursorY);
    ctx.restore();
    cursorY += 58;
  }

  // Topic Glass Card
  if (hasField(template, "topic") && draft.topic.trim()) {
    ctx.save();
    ctx.font = "600 32px system-ui, -apple-system, sans-serif";
    const topicLines = wrapTextLines(ctx, draft.topic, width - 230).slice(0, 2);
    const boxH = 66 + topicLines.length * 42;
    const boxX = 88;
    const boxW = width - 176;

    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    drawRoundedRect(ctx, boxX, cursorY, boxW, boxH, 24);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = grad.accent;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = "700 18px system-ui, -apple-system, sans-serif";
    ctx.fillText("WEEKLY THEME / TOPIC", width / 2, cursorY + 20);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 32px system-ui, -apple-system, sans-serif";
    let tY = cursorY + 52;
    for (const l of topicLines) {
      ctx.fillText(l, width / 2, tY);
      tY += 42;
    }
    ctx.restore();
    cursorY += boxH + 34;
  }

  // Leadership Role Cards (Inaugurator, Chair, Anchor)
  const roleCards: { label: string; value: string }[] = [];
  if (hasField(template, "inaugurator")) {
    roleCards.push({ label: "INAUGURATOR", value: draft.inaugurator });
  }
  if (hasField(template, "chair")) {
    roleCards.push({ label: "CHAIRPERSON", value: draft.chair });
  }
  if (hasField(template, "anchor")) {
    roleCards.push({ label: "ANCHOR", value: draft.anchor });
  }

  if (roleCards.length > 0) {
    ctx.save();
    const totalW = width - 176;
    const gap = 18;
    const cardW = (totalW - gap * (roleCards.length - 1)) / roleCards.length;
    const cardH = 112;

    roleCards.forEach((rc, idx) => {
      const cx = 88 + idx * (cardW + gap);
      ctx.fillStyle = "rgba(18, 22, 30, 0.34)";
      drawRoundedRect(ctx, cx, cursorY, cardW, cardH, 22);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.fillStyle = grad.accent;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.font = "700 17px system-ui, -apple-system, sans-serif";
      ctx.fillText(rc.label, cx + cardW / 2, cursorY + 22);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "600 26px system-ui, -apple-system, sans-serif";
      const valLines = wrapTextLines(ctx, rc.value, cardW - 28);
      ctx.fillText(valLines[0] ?? "TBA", cx + cardW / 2, cursorY + 54);
    });
    ctx.restore();
    cursorY += cardH + 34;
  }

  // Speakers Panel
  if (hasField(template, "speakers") && draft.speakers.length > 0) {
    ctx.save();
    const maxSpeakers = template.aspectRatio === "1:1" ? 3 : 4;
    const items = draft.speakers.slice(0, maxSpeakers);
    const panelH = 68 + items.length * 48 + 18;
    const panelW = width - 176;

    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    drawRoundedRect(ctx, 88, cursorY, panelW, panelH, 26);
    ctx.fill();

    ctx.fillStyle = "#0F172A";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = "700 20px system-ui, -apple-system, sans-serif";
    ctx.fillText("FEATURED SPEAKERS", 124, cursorY + 24);

    let sY = cursorY + 64;
    items.forEach((sp, i) => {
      // Number pill
      ctx.fillStyle = "#12161E";
      drawRoundedRect(ctx, 124, sY, 32, 32, 16);
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "700 16px system-ui, -apple-system, sans-serif";
      ctx.fillText(String(i + 1), 140, sY + 16);

      ctx.fillStyle = "#1E293B";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = "600 23px system-ui, -apple-system, sans-serif";
      const line = wrapTextLines(ctx, sp, panelW - 110)[0] ?? sp;
      ctx.fillText(line, 174, sY + 16);
      sY += 48;
    });
    ctx.restore();
  }

  // Footer Bar
  if (hasField(template, "footerNote") && draft.footerNote.trim()) {
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.font = "500 22px system-ui, -apple-system, sans-serif";
    ctx.fillText(draft.footerNote, width / 2, height - 76);
    ctx.restore();
  }

  return canvas;
}

export async function exportPosterPng(
  draft: PosterDraftData,
  template: PosterTemplate,
  filenamePrefix?: string
): Promise<void> {
  const canvas = await renderPosterToCanvas(draft, template);
  const dataUrl = canvas.toDataURL("image/png");
  const slug = draft.dateIso || "poster";
  const prefix = filenamePrefix
    ? filenamePrefix.toLowerCase().replace(/[^a-z0-9-]+/g, "-")
    : "samajam-poster";
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `${prefix}-${slug}.png`;
  a.click();
}

export async function exportPosterPrintPdf(
  draft: PosterDraftData,
  template: PosterTemplate
): Promise<boolean> {
  const canvas = await renderPosterToCanvas(draft, template);
  const dataUrl = canvas.toDataURL("image/png");
  const printWin = window.open("", "_blank", "width=840,height=1020");
  if (!printWin) return false;

  const doc = printWin.document;
  doc.open();
  doc.write(`<!doctype html>
<html>
  <head>
    <title>${draft.programmeTitle} — Poster PDF</title>
    <style>
      @page { margin: 0; size: auto; }
      body {
        margin: 0;
        display: flex;
        min-height: 100vh;
        align-items: center;
        justify-content: center;
        background: #0f172a;
      }
      img {
        display: block;
        max-width: 100vw;
        max-height: 100vh;
        object-fit: contain;
      }
    </style>
  </head>
  <body>
    <img id="poster-img" src="${dataUrl}" alt="Samajam Poster" />
    <script>
      window.addEventListener("load", function () {
        setTimeout(function () { window.print(); }, 180);
      });
    </script>
  </body>
</html>`);
  doc.close();
  return true;
}

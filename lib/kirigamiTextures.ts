import * as THREE from "three";
import type { ActDefinition } from "@/lib/storyData";

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not acquire 2D canvas context");
  }
  return { canvas, ctx };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function drawWrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  firstLineIndent = 0
): number {
  const words = text.split(/\s+/);
  let line = "";
  let curY = y;
  let lineIndex = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const limit = lineIndex === 0 ? maxWidth - firstLineIndent : maxWidth;
    if (ctx.measureText(testLine).width > limit && line) {
      ctx.fillText(line, lineIndex === 0 ? x + firstLineIndent : x, curY);
      line = words[i];
      curY += lineHeight;
      lineIndex++;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, lineIndex === 0 ? x + firstLineIndent : x, curY);
    curY += lineHeight;
  }
  return curY;
}

// Helper: punch crisp filigree cutout holes along an arc or path
function punchHole(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot = 0
) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function strokeGoldRim(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot = 0,
  color = "rgba(218, 173, 92, 0.72)",
  width = 2
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.ellipse(x, y, rx + 2, ry + 2, rot, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPaperBaseGradient(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tint: "ivory" | "warm-wood" | "parlor" | "frost" = "ivory"
) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (tint === "warm-wood") {
    grad.addColorStop(0, "#5c3921");
    grad.addColorStop(0.45, "#472a17");
    grad.addColorStop(1, "#2f1b0e");
  } else if (tint === "parlor") {
    grad.addColorStop(0, "#4b2520");
    grad.addColorStop(0.5, "#371a18");
    grad.addColorStop(1, "#241110");
  } else if (tint === "frost") {
    grad.addColorStop(0, "#ede8de");
    grad.addColorStop(0.5, "#dfd5c3");
    grad.addColorStop(1, "#c8b89e");
  } else {
    grad.addColorStop(0, "#fbf2e1");
    grad.addColorStop(0.55, "#f2e1c1");
    grad.addColorStop(1, "#dfc499");
  }
  return grad;
}

// ── 1. Walnut Desk & Leather Cover ───────────────────────────────────────────

export function createWalnutDeskTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 1024);
  const bg = ctx.createRadialGradient(512, 480, 60, 512, 512, 680);
  bg.addColorStop(0, "#3a2415");
  bg.addColorStop(0.55, "#23140c");
  bg.addColorStop(1, "#110906");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  // Fine walnut wood grain streaks
  for (let i = 0; i < 240; i++) {
    const y = (i / 240) * 1024;
    ctx.strokeStyle =
      i % 3 === 0
        ? "rgba(85, 52, 28, 0.16)"
        : i % 2 === 0
        ? "rgba(12, 6, 3, 0.28)"
        : "rgba(130, 82, 42, 0.08)";
    ctx.lineWidth = 1 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 64) {
      const wave = Math.sin(x * 0.008 + i * 0.35) * 4;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  return finalizeTexture(canvas);
}

export function createLeatherCoverTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, "#321c12");
  grad.addColorStop(0.5, "#24130b");
  grad.addColorStop(1, "#180c07");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle leather pebble grain
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 512;
    const y = (i * 139) % 512;
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(255,215,165,0.03)" : "rgba(0,0,0,0.08)";
    ctx.fillRect(x, y, 2, 2);
  }

  // Embossed antique gold borders
  ctx.strokeStyle = "#c79a4b";
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 476);
  ctx.strokeStyle = "rgba(215, 174, 96, 0.6)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, 456, 456);

  return finalizeTexture(canvas);
}

// ── 2. Printed Open-Book Parchment Pages ─────────────────────────────────────

export function createBookPageTexture(
  act: ActDefinition,
  side: "left" | "right"
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 1024);

  // Warm cream antique parchment with subtle radial glow
  const base = ctx.createRadialGradient(
    side === "left" ? 580 : 440,
    460,
    80,
    512,
    512,
    720
  );
  base.addColorStop(0, "#fbf0d8");
  base.addColorStop(0.58, "#f0ddb8");
  base.addColorStop(0.88, "#e2c89b");
  base.addColorStop(1, "#cfa976");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle parchment fibers
  for (let i = 0; i < 900; i++) {
    const x = (i * 173) % 1024;
    const y = (i * 257) % 1024;
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(128, 86, 42, 0.045)" : "rgba(255, 248, 232, 0.06)";
    ctx.fillRect(x, y, 6 + (i % 9), 1.5);
  }

  // Soft gutter shadow on inner spine edge
  const gutterX = side === "left" ? 1024 : 0;
  const gutterGrad = ctx.createLinearGradient(
    gutterX,
    0,
    side === "left" ? 860 : 164,
    0
  );
  gutterGrad.addColorStop(0, "rgba(42, 22, 10, 0.52)");
  gutterGrad.addColorStop(0.35, "rgba(72, 42, 20, 0.18)");
  gutterGrad.addColorStop(1, "rgba(72, 42, 20, 0)");
  ctx.fillStyle = gutterGrad;
  ctx.fillRect(side === "left" ? 860 : 0, 0, 164, 1024);

  // Subtle decorative etched ink road / motifs on upper & middle page
  ctx.save();
  ctx.strokeStyle = "rgba(92, 58, 30, 0.34)";
  ctx.lineWidth = 3;
  if (side === "left") {
    // Curving inked monastery / garden / garret path
    ctx.beginPath();
    ctx.moveTo(640, 560);
    ctx.bezierCurveTo(790, 620, 810, 740, 660, 830);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(705, 550);
    ctx.bezierCurveTo(855, 615, 875, 748, 745, 845);
    ctx.stroke();
    // Fine ink hatching beside path
    ctx.lineWidth = 1.4;
    for (let t = 0; t < 18; t++) {
      const py = 580 + t * 14;
      ctx.beginPath();
      ctx.moveTo(620 + Math.sin(t * 0.4) * 35, py);
      ctx.lineTo(652 + Math.sin(t * 0.4) * 35, py - 3);
      ctx.stroke();
    }
  } else {
    // Subtle warm candlelight golden wash on page where the right set-piece rests
    const warmPool = ctx.createRadialGradient(500, 520, 30, 500, 520, 330);
    warmPool.addColorStop(0, "rgba(255, 198, 96, 0.34)");
    warmPool.addColorStop(0.6, "rgba(255, 168, 66, 0.12)");
    warmPool.addColorStop(1, "rgba(255, 168, 66, 0)");
    ctx.fillStyle = warmPool;
    ctx.fillRect(100, 180, 820, 640);
  }
  ctx.restore();

  // Delicate double-rule page border
  ctx.strokeStyle = "rgba(116, 78, 40, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, 912, 912);
  ctx.strokeStyle = "rgba(168, 120, 56, 0.28)";
  ctx.lineWidth = 1;
  ctx.strokeRect(66, 66, 892, 892);

  // Page numeral at top outer corner
  ctx.fillStyle = "#5b3b22";
  ctx.font = '600 22px Georgia, "Times New Roman", serif';
  ctx.textAlign = side === "left" ? "left" : "right";
  ctx.fillText(
    side === "left" ? act.leftPageNum : act.rightPageNum,
    side === "left" ? 88 : 936,
    108
  );

  // Running header in subtle Cyrillic
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(110, 68, 36, 0.72)";
  ctx.font = 'italic 20px Georgia, "Times New Roman", serif';
  ctx.fillText(
    side === "left" ? act.leftCyrillic : act.rightCyrillic,
    512,
    112
  );

  // Printed literary passage on lower foreground of the open page (clearly legible beneath the kirigami!)
  const heading = side === "left" ? act.leftHeading : act.rightHeading;
  const excerpt = side === "left" ? act.leftExcerpt : act.rightExcerpt;

  // Ornamental divider rule
  ctx.strokeStyle = "rgba(142, 40, 29, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(180, 650);
  ctx.lineTo(844, 650);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#412714";
  ctx.font = '700 30px Georgia, "Times New Roman", serif';
  ctx.fillText(heading, 512, 696);

  ctx.fillStyle = "#8e281d";
  ctx.font = '600 20px Georgia, "Times New Roman", serif';
  ctx.fillText(`ACT ${act.roman}.`, 512, 728);

  // Crimson illuminated drop cap on left page, clean classic serif on both
  ctx.textAlign = "left";
  if (side === "left") {
    const firstChar = excerpt.charAt(0);
    const rest = excerpt.slice(1);
    ctx.fillStyle = "#8e281d";
    ctx.font = '700 72px Georgia, "Times New Roman", serif';
    ctx.fillText(firstChar, 108, 814);

    ctx.fillStyle = "#362012";
    ctx.font = '25px Georgia, "Times New Roman", serif';
    drawWrapText(ctx, rest, 108, 774, 780, 34, 62);
  } else {
    ctx.fillStyle = "#362012";
    ctx.font = '25px Georgia, "Times New Roman", serif';
    drawWrapText(ctx, excerpt, 118, 774, 788, 35, 32);
  }

  return finalizeTexture(canvas);
}

// ── 3. Open-Air Kirigami Paper-Cut Layers ────────────────────────────────────

// Act I Left: Ornate White-and-Gold Russian Orthodox Monastery Filigree Archway
export function createMonasteryArchTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 960);

  // Outer carved gothic/Russian ogee arch silhouette
  ctx.fillStyle = drawPaperBaseGradient(ctx, 1024, 960, "ivory");
  ctx.beginPath();
  ctx.moveTo(88, 960);
  ctx.lineTo(88, 520);
  ctx.bezierCurveTo(88, 250, 290, 128, 512, 62);
  ctx.bezierCurveTo(734, 128, 936, 250, 936, 520);
  ctx.lineTo(936, 960);
  ctx.closePath();
  ctx.fill();

  // Scalloped outer filigree edge
  for (let i = 0; i < 22; i++) {
    const t = i / 21;
    const ang = Math.PI + t * Math.PI;
    const rx = 512 + Math.cos(ang) * 432;
    const ry = 515 + Math.sin(ang) * 425;
    ctx.beginPath();
    ctx.arc(rx, ry, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Punch wide open-air central archway so Zossima's cameo & candle glow right through!
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(240, 960);
  ctx.lineTo(240, 560);
  ctx.bezierCurveTo(240, 340, 365, 250, 512, 238);
  ctx.bezierCurveTo(659, 250, 784, 340, 784, 560);
  ctx.lineTo(784, 960);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Punch intricate trefoil & floral lace cutouts around the arch ring
  for (let i = 0; i < 15; i++) {
    const t = (i + 0.5) / 15;
    const ang = Math.PI + t * Math.PI;
    const cx = 512 + Math.cos(ang) * 350;
    const cy = 545 + Math.sin(ang) * 355;
    if (cy < 900) {
      punchHole(ctx, cx, cy, 24, 18, ang + Math.PI / 2);
      strokeGoldRim(ctx, cx, cy, 24, 18, ang + Math.PI / 2);
    }
  }

  // Punch vertical lacy pillar cutouts on left & right piers
  for (const px of [162, 862]) {
    for (let y = 590; y <= 880; y += 64) {
      punchHole(ctx, px, y, 22, 20, 0);
      strokeGoldRim(ctx, px, y, 22, 20, 0);
    }
  }

  // Gilded filigree borders along inner & outer arch
  ctx.strokeStyle = "#d4a44e";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(242, 956);
  ctx.lineTo(242, 560);
  ctx.bezierCurveTo(242, 342, 366, 252, 512, 240);
  ctx.bezierCurveTo(658, 252, 782, 342, 782, 560);
  ctx.lineTo(782, 956);
  ctx.stroke();

  // Ornate gilded Russian Orthodox Cross medallion at the arch apex
  ctx.fillStyle = "#543518";
  ctx.beginPath();
  ctx.arc(512, 160, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f2cc78";
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.strokeStyle = "#ffe29a";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(512, 118);
  ctx.lineTo(512, 202);
  ctx.moveTo(494, 134);
  ctx.lineTo(530, 134);
  ctx.moveTo(482, 155);
  ctx.lineTo(542, 155);
  ctx.moveTo(492, 188);
  ctx.lineTo(532, 176);
  ctx.stroke();

  return finalizeTexture(canvas);
}

// Act I Left Back: Gilded Russian Orthodox Onion-Dome Cathedral Skyline
export function createOnionDomeSkylineTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 960);

  const drawTower = (
    cx: number,
    baseY: number,
    w: number,
    h: number,
    domeR: number,
    goldDome: boolean
  ) => {
    // Ivory paper tower body
    ctx.fillStyle = drawPaperBaseGradient(ctx, 1024, 960, "ivory");
    ctx.fillRect(cx - w / 2, baseY - h, w, h);

    // Subtle ivory molding bands
    ctx.fillStyle = "#d9af5d";
    ctx.fillRect(cx - w / 2 - 6, baseY - h, w + 12, 10);
    ctx.fillRect(cx - w / 2 - 4, baseY - h * 0.55, w + 8, 8);

    // Drum neck
    const neckW = domeR * 1.1;
    const neckH = domeR * 0.85;
    ctx.fillStyle = "#f5e6ca";
    ctx.fillRect(cx - neckW / 2, baseY - h - neckH, neckW, neckH);

    // Onion dome
    const domeBaseY = baseY - h - neckH;
    const domeGrad = ctx.createRadialGradient(
      cx - domeR * 0.3,
      domeBaseY - domeR * 0.7,
      domeR * 0.1,
      cx,
      domeBaseY - domeR * 0.4,
      domeR * 1.25
    );
    if (goldDome) {
      domeGrad.addColorStop(0, "#fff2b2");
      domeGrad.addColorStop(0.45, "#e6b44c");
      domeGrad.addColorStop(1, "#9a661e");
    } else {
      domeGrad.addColorStop(0, "#fff7e8");
      domeGrad.addColorStop(0.6, "#e8cfa2");
      domeGrad.addColorStop(1, "#b8955c");
    }
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.moveTo(cx - neckW * 0.48, domeBaseY);
    ctx.bezierCurveTo(
      cx - domeR * 1.35,
      domeBaseY - domeR * 0.55,
      cx - domeR * 0.75,
      domeBaseY - domeR * 1.35,
      cx,
      domeBaseY - domeR * 1.95
    );
    ctx.bezierCurveTo(
      cx + domeR * 0.75,
      domeBaseY - domeR * 1.35,
      cx + domeR * 1.35,
      domeBaseY - domeR * 0.55,
      cx + neckW * 0.48,
      domeBaseY
    );
    ctx.closePath();
    ctx.fill();

    // Tall golden spire & cross
    const topY = domeBaseY - domeR * 1.95;
    ctx.strokeStyle = "#f2c96d";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx, topY - 56);
    ctx.moveTo(cx - 16, topY - 38);
    ctx.lineTo(cx + 16, topY - 38);
    ctx.stroke();

    // Punch arched bell-tower windows so candlelight glows through
    for (let wy = baseY - h + 46; wy < baseY - 120; wy += 90) {
      punchHole(ctx, cx, wy, w * 0.2, 26, 0);
      strokeGoldRim(ctx, cx, wy, w * 0.2, 26, 0);
    }
  };

  drawTower(250, 960, 140, 420, 56, false);
  drawTower(775, 960, 150, 470, 62, true);
  drawTower(390, 960, 165, 510, 66, true);
  drawTower(635, 960, 165, 510, 66, true);
  drawTower(512, 960, 210, 595, 86, true);

  return finalizeTexture(canvas);
}

// Openwork lacy birch / winter trees
export function createBirchTreeLayerTexture(
  snowy = false
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(768, 960);

  const drawBranch = (
    x: number,
    y: number,
    len: number,
    angle: number,
    width: number,
    depth: number
  ) => {
    if (depth <= 0 || len < 14) return;
    const x2 = x + Math.cos(angle) * len;
    const y2 = y + Math.sin(angle) * len;
    ctx.strokeStyle = snowy ? "#ece7dc" : "#f4e5c8";
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      (x + x2) / 2 + (depth % 2 === 0 ? 8 : -8),
      (y + y2) / 2,
      x2,
      y2
    );
    ctx.stroke();

    // Subtle birch bark dash marks on thicker trunks
    if (width > 10) {
      ctx.strokeStyle = snowy
        ? "rgba(88, 96, 114, 0.35)"
        : "rgba(104, 72, 42, 0.35)";
      ctx.lineWidth = 2;
      for (let t = 0.2; t < 0.85; t += 0.22) {
        const bx = x + (x2 - x) * t;
        const by = y + (y2 - y) * t;
        ctx.beginPath();
        ctx.moveTo(bx - width * 0.32, by);
        ctx.lineTo(bx + width * 0.32, by);
        ctx.stroke();
      }
    }

    // Small lacy leaf / frost buds near tips
    if (depth <= 2) {
      ctx.fillStyle = snowy ? "#f6f4ee" : "#f7ebd1";
      for (let k = -1; k <= 1; k += 2) {
        ctx.beginPath();
        ctx.ellipse(
          x2 + k * 10,
          y2 - 4,
          9,
          4.5,
          angle + k * 0.7,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    drawBranch(x2, y2, len * 0.72, angle - 0.42, width * 0.66, depth - 1);
    drawBranch(x2, y2, len * 0.68, angle + 0.38, width * 0.64, depth - 1);
    if (depth >= 4) {
      drawBranch(x2, y2, len * 0.56, angle + 0.04, width * 0.52, depth - 2);
    }
  };

  drawBranch(210, 955, 225, -Math.PI / 2 - 0.07, 26, 5);
  drawBranch(555, 955, 210, -Math.PI / 2 + 0.08, 22, 5);

  return finalizeTexture(canvas);
}

// Act I Left Front: Delicate Filigree Paper-Cut Horse-Drawn Carriage (Fyodor)
export function createFiligreeCarriageTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 512);

  // Dark antique bronze & gold paper-cut silhouette
  const ink = "#2b190f";
  const gold = "#d9a952";

  ctx.fillStyle = ink;
  ctx.strokeStyle = gold;

  // Coach cabin (left-center)
  ctx.beginPath();
  ctx.moveTo(155, 360);
  ctx.quadraticCurveTo(130, 240, 175, 165);
  ctx.lineTo(395, 165);
  ctx.quadraticCurveTo(435, 240, 412, 360);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.stroke();

  // Ornate curved coach roof + lantern
  ctx.beginPath();
  ctx.moveTo(155, 168);
  ctx.quadraticCurveTo(285, 128, 415, 168);
  ctx.lineTo(400, 180);
  ctx.lineTo(170, 180);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Punch carriage window open so warm glow shines through
  punchHole(ctx, 285, 245, 58, 48, 0);
  strokeGoldRim(ctx, 285, 245, 58, 48, 0, gold, 4);

  // Coachman box & driver silhouette
  ctx.fillStyle = ink;
  ctx.fillRect(410, 220, 74, 90);
  ctx.beginPath();
  ctx.arc(448, 178, 16, 0, Math.PI * 2);
  ctx.fill();
  // Top hat
  ctx.fillRect(434, 146, 28, 22);
  ctx.fillRect(426, 164, 44, 5);
  // Torso
  ctx.beginPath();
  ctx.moveTo(426, 224);
  ctx.lineTo(448, 192);
  ctx.lineTo(472, 224);
  ctx.closePath();
  ctx.fill();

  // Chassis frame & shafts
  ctx.strokeStyle = ink;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(140, 378);
  ctx.lineTo(488, 378);
  ctx.moveTo(470, 345);
  ctx.lineTo(745, 305);
  ctx.stroke();

  // Spoked filigree carriage wheels
  const drawWheel = (cx: number, cy: number, r: number) => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 6, 0, Math.PI * 2);
    ctx.stroke();

    for (let s = 0; s < 10; s++) {
      const ang = (s / 10) * Math.PI * 2;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * (r - 2), cy + Math.sin(ang) * (r - 2));
      ctx.stroke();
    }
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
  };

  drawWheel(205, 405, 76);
  drawWheel(405, 418, 62);

  // Two prancing silhouette horses
  const drawHorse = (ox: number, oy: number, shade: string) => {
    ctx.fillStyle = shade;
    // Body
    ctx.beginPath();
    ctx.ellipse(ox, oy, 78, 36, -0.06, 0, Math.PI * 2);
    ctx.fill();
    // Neck & head
    ctx.beginPath();
    ctx.moveTo(ox + 50, oy - 12);
    ctx.quadraticCurveTo(ox + 92, oy - 78, ox + 118, oy - 84);
    ctx.lineTo(ox + 148, oy - 62);
    ctx.lineTo(ox + 136, oy - 48);
    ctx.lineTo(ox + 106, oy - 54);
    ctx.lineTo(ox + 80, oy + 12);
    ctx.closePath();
    ctx.fill();
    // Tail
    ctx.strokeStyle = shade;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(ox - 74, oy - 6);
    ctx.quadraticCurveTo(ox - 108, oy + 18, ox - 92, oy + 72);
    ctx.stroke();
    // Legs
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    const legs: [number, number, number, number][] = [
      [ox - 46, oy + 22, ox - 64, oy + 122],
      [ox - 24, oy + 26, ox - 18, oy + 124],
      [ox + 34, oy + 22, ox + 56, oy + 118],
      [ox + 56, oy + 20, ox + 98, oy + 96],
    ];
    for (const [x1, y1, x2, y2] of legs) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    // Gold harness line
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(465, 200);
    ctx.quadraticCurveTo(ox + 20, oy - 35, ox + 112, oy - 72);
    ctx.stroke();
  };

  drawHorse(735, 326, "#412617");
  drawHorse(685, 344, ink);

  return finalizeTexture(canvas);
}

// Act I Right: Shared Carved Open-Air "THE METROPOLIS TAVERN" Archway
export function createMetropolisTavernArchTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1152, 860);

  // Outer carved wooden Victorian-Russian scrollwork frame
  ctx.fillStyle = drawPaperBaseGradient(ctx, 1152, 860, "warm-wood");
  ctx.beginPath();
  ctx.moveTo(42, 860);
  ctx.lineTo(42, 270);
  ctx.bezierCurveTo(42, 130, 260, 72, 576, 56);
  ctx.bezierCurveTo(892, 72, 1110, 130, 1110, 270);
  ctx.lineTo(1110, 860);
  ctx.closePath();
  ctx.fill();

  // Punch HUGE open-air tavern proscenium opening (NO front wall!)
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(132, 860);
  ctx.lineTo(132, 340);
  ctx.bezierCurveTo(132, 240, 310, 212, 576, 212);
  ctx.bezierCurveTo(842, 212, 1020, 240, 1020, 340);
  ctx.lineTo(1020, 860);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Punch lacy scrollwork cutouts along top arch spandrels & pillars
  for (let i = 0; i < 12; i++) {
    const x = 148 + i * 78;
    if (Math.abs(x - 576) > 155) {
      const y = 152 + Math.pow((x - 576) / 480, 2) * 86;
      punchHole(ctx, x, y, 24, 17, 0);
      strokeGoldRim(ctx, x, y, 24, 17, 0, "rgba(235, 188, 98, 0.78)", 2.5);
    }
  }
  for (const px of [86, 1066]) {
    for (let y = 330; y <= 790; y += 68) {
      punchHole(ctx, px, y, 18, 22, 0);
      strokeGoldRim(ctx, px, y, 18, 22, 0, "rgba(235, 188, 98, 0.65)", 2);
    }
  }

  // Warm gold double-trim around inner proscenium arch
  ctx.strokeStyle = "#e0b059";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(134, 856);
  ctx.lineTo(134, 340);
  ctx.bezierCurveTo(134, 242, 312, 214, 576, 214);
  ctx.bezierCurveTo(840, 214, 1018, 242, 1018, 340);
  ctx.lineTo(1018, 856);
  ctx.stroke();

  // Ornate central signboard plaque: "THE METROPOLIS TAVERN"
  ctx.fillStyle = "#24130a";
  ctx.strokeStyle = "#e7bd68";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(410, 96, 332, 134, 22);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(235, 194, 110, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(422, 108, 308, 110, 15);
  ctx.stroke();

  ctx.fillStyle = "#f7d993";
  ctx.textAlign = "center";
  ctx.font = '600 22px Georgia, "Times New Roman", serif';
  ctx.fillText("THE", 576, 140);
  ctx.font = '700 32px Georgia, "Times New Roman", serif';
  ctx.fillText("METROPOLIS", 576, 176);
  ctx.font = '600 24px Georgia, "Times New Roman", serif';
  ctx.fillText("TAVERN", 576, 206);

  return finalizeTexture(canvas);
}

// Act I Right Back: Warm backlit tavern interior screen (chandelier + arched windows + distant patrons)
export function createTavernBackdropTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 720);

  // Warm golden candlelit translucent backdrop screen
  const glow = ctx.createRadialGradient(512, 380, 40, 512, 360, 520);
  glow.addColorStop(0, "rgba(255, 210, 118, 0.94)");
  glow.addColorStop(0.55, "rgba(224, 152, 62, 0.88)");
  glow.addColorStop(1, "rgba(116, 62, 24, 0.92)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 720);

  // Cut out upper outer corners to follow arch contour
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(1024, 0);
  ctx.lineTo(1024, 210);
  ctx.bezierCurveTo(960, 75, 760, 30, 512, 30);
  ctx.bezierCurveTo(264, 30, 64, 75, 0, 210);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Arched wooden panelling ribs & distant tavern bar silhouette
  ctx.strokeStyle = "rgba(88, 46, 18, 0.65)";
  ctx.lineWidth = 10;
  for (let i = 0; i < 4; i++) {
    const x = 148 + i * 240;
    ctx.beginPath();
    ctx.moveTo(x - 75, 520);
    ctx.lineTo(x - 75, 220);
    ctx.arc(x, 220, 75, Math.PI, 0);
    ctx.lineTo(x + 75, 520);
    ctx.stroke();
  }

  // Hanging brass chandelier silhouette
  ctx.strokeStyle = "#4d2810";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(512, 34);
  ctx.lineTo(512, 165);
  ctx.moveTo(410, 165);
  ctx.quadraticCurveTo(512, 205, 614, 165);
  ctx.stroke();
  for (const lx of [410, 462, 512, 562, 614]) {
    ctx.fillStyle = "#fff3b8";
    ctx.beginPath();
    ctx.arc(lx, 152, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle distant patrons & counter silhouettes in deep warm sepia
  ctx.fillStyle = "rgba(74, 38, 16, 0.56)";
  ctx.fillRect(0, 510, 1024, 210);
  for (const px of [155, 290, 520, 745, 865]) {
    ctx.beginPath();
    ctx.arc(px, 430, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(px, 500, 44, 52, 0, Math.PI, 0);
    ctx.fill();
  }

  return finalizeTexture(canvas);
}

// Act II Left: Starlit Monastery Garden Arch (Alyosha)
export function createStarlitGardenArchTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 960);

  ctx.fillStyle = drawPaperBaseGradient(ctx, 1024, 960, "ivory");
  ctx.beginPath();
  ctx.moveTo(96, 960);
  ctx.lineTo(96, 480);
  ctx.bezierCurveTo(96, 200, 295, 88, 512, 62);
  ctx.bezierCurveTo(729, 88, 928, 200, 928, 480);
  ctx.lineTo(928, 960);
  ctx.closePath();
  ctx.fill();

  // Wide open-air starlit arch cutout
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(232, 960);
  ctx.lineTo(232, 530);
  ctx.bezierCurveTo(232, 315, 360, 232, 512, 224);
  ctx.bezierCurveTo(664, 232, 792, 315, 792, 530);
  ctx.lineTo(792, 960);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Cutout star & filigree medallions along the arch crown
  for (let i = 0; i < 11; i++) {
    const t = (i + 0.5) / 11;
    const ang = Math.PI + t * Math.PI;
    const cx = 512 + Math.cos(ang) * 355;
    const cy = 505 + Math.sin(ang) * 340;
    punchHole(ctx, cx, cy, 20, 20, 0);
    strokeGoldRim(ctx, cx, cy, 20, 20, 0, "#e6c06d", 2.5);
  }

  // Gilded crescent moon & 8-pointed star at top center
  ctx.fillStyle = "#f2cf7e";
  ctx.beginPath();
  ctx.arc(512, 146, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#efe0be";
  ctx.beginPath();
  ctx.arc(526, 140, 29, 0, Math.PI * 2);
  ctx.fill();

  // Small gilded stars
  const starPts = [
    [390, 174, 12],
    [634, 174, 12],
    [300, 245, 10],
    [724, 245, 10],
  ];
  ctx.fillStyle = "#e6b859";
  for (const [sx, sy, sr] of starPts) {
    ctx.beginPath();
    ctx.moveTo(sx, sy - sr);
    ctx.lineTo(sx + sr * 0.28, sy - sr * 0.28);
    ctx.lineTo(sx + sr, sy);
    ctx.lineTo(sx + sr * 0.28, sy + sr * 0.28);
    ctx.lineTo(sx, sy + sr);
    ctx.lineTo(sx - sr * 0.28, sy + sr * 0.28);
    ctx.lineTo(sx - sr, sy);
    ctx.lineTo(sx - sr * 0.28, sy - sr * 0.28);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = "#d9ad59";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(234, 956);
  ctx.lineTo(234, 530);
  ctx.bezierCurveTo(234, 316, 362, 234, 512, 226);
  ctx.bezierCurveTo(662, 234, 790, 316, 790, 530);
  ctx.lineTo(790, 956);
  ctx.stroke();

  return finalizeTexture(canvas);
}

// Act II Right: Shared Open-Air Mokroe Banquet Pavilion Arch (Grushenka & Dmitry)
export function createMokroePavilionArchTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1152, 860);

  // Russian carved gable inn roofline
  ctx.fillStyle = drawPaperBaseGradient(ctx, 1152, 860, "warm-wood");
  ctx.beginPath();
  ctx.moveTo(42, 860);
  ctx.lineTo(42, 260);
  ctx.lineTo(22, 248);
  ctx.lineTo(576, 46);
  ctx.lineTo(1130, 248);
  ctx.lineTo(1110, 260);
  ctx.lineTo(1110, 860);
  ctx.closePath();
  ctx.fill();

  // Wide open twin pavilion bays with delicate central lace column
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  // Left bay (Grushenka)
  ctx.beginPath();
  ctx.moveTo(128, 860);
  ctx.lineTo(128, 320);
  ctx.quadraticCurveTo(334, 210, 540, 320);
  ctx.lineTo(540, 860);
  ctx.closePath();
  ctx.fill();
  // Right bay (Dmitry)
  ctx.beginPath();
  ctx.moveTo(612, 860);
  ctx.lineTo(612, 320);
  ctx.quadraticCurveTo(818, 210, 1024, 320);
  ctx.lineTo(1024, 860);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Punch folk-lace diamonds along gable rafters
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const lx = 110 + t * 410;
    const ly = 235 - t * 135;
    punchHole(ctx, lx, ly, 16, 16, 0);
    strokeGoldRim(ctx, lx, ly, 16, 16, 0, "#ebbd66", 2);
    const rx = 1042 - t * 410;
    punchHole(ctx, rx, ly, 16, 16, 0);
    strokeGoldRim(ctx, rx, ly, 16, 16, 0, "#ebbd66", 2);
  }

  // Hanging glowing paper lantern garlands across both bays!
  const drawGarland = (x1: number, x2: number, y: number) => {
    ctx.strokeStyle = "#e6b85c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.quadraticCurveTo((x1 + x2) / 2, y + 65, x2, y);
    ctx.stroke();

    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      const lx = x1 + (x2 - x1) * t;
      const ly = y + Math.sin(t * Math.PI) * 58 + 18;
      const lg = ctx.createRadialGradient(lx, ly, 3, lx, ly, 26);
      lg.addColorStop(0, "#fff8cf");
      lg.addColorStop(0.55, "#ffb444");
      lg.addColorStop(1, "rgba(255, 140, 40, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe396";
      ctx.beginPath();
      ctx.ellipse(lx, ly, 11, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawGarland(130, 540, 315);
  drawGarland(612, 1022, 315);

  // Carved gable plaque: MOKROE INN
  ctx.fillStyle = "#26140b";
  ctx.strokeStyle = "#e7bc68";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(458, 128, 236, 76, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f9dfa0";
  ctx.textAlign = "center";
  ctx.font = '700 28px Georgia, "Times New Roman", serif';
  ctx.fillText("MOKROE", 576, 176);

  return finalizeTexture(canvas);
}

// Act III Left: Shuttered Garret Window Arch (Smerdyakov)
export function createGarretArchTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(896, 896);

  ctx.fillStyle = drawPaperBaseGradient(ctx, 896, 896, "frost");
  // Steep garret gable silhouette with carved side shutters
  ctx.beginPath();
  ctx.moveTo(96, 896);
  ctx.lineTo(96, 290);
  ctx.lineTo(448, 66);
  ctx.lineTo(800, 290);
  ctx.lineTo(800, 896);
  ctx.closePath();
  ctx.fill();

  // Wide open garret window bay
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(222, 896);
  ctx.lineTo(222, 355);
  ctx.quadraticCurveTo(448, 200, 674, 355);
  ctx.lineTo(674, 896);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Carved shutter slats on left & right wings
  for (const sx of [158, 738]) {
    for (let y = 340; y < 830; y += 52) {
      punchHole(ctx, sx, y, 28, 10, 0);
      strokeGoldRim(ctx, sx, y, 28, 10, 0, "rgba(110, 92, 74, 0.55)", 2);
    }
  }

  // Attic rose filigree at gable peak
  punchHole(ctx, 448, 178, 34, 34, 0);
  strokeGoldRim(ctx, 448, 178, 34, 34, 0, "#b9935a", 4);

  // Subtle frost & antique sepia outline
  ctx.strokeStyle = "#8a6d49";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(222, 892);
  ctx.lineTo(222, 355);
  ctx.quadraticCurveTo(448, 202, 674, 355);
  ctx.lineTo(674, 892);
  ctx.stroke();

  return finalizeTexture(canvas);
}

// Act III Center: Lone Carved Wrought-Iron Gas Streetlamp (Ivan, zero hut!)
export function createStreetlampTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 960);

  const iron = "#1e1a1b";
  const brass = "#d8ad5c";

  // Decorative cast-iron pedestal base & slender fluted lamp post
  ctx.fillStyle = iron;
  ctx.beginPath();
  ctx.moveTo(192, 950);
  ctx.quadraticCurveTo(212, 870, 238, 820);
  ctx.lineTo(246, 330);
  ctx.lineTo(266, 330);
  ctx.lineTo(274, 820);
  ctx.quadraticCurveTo(300, 870, 320, 950);
  ctx.closePath();
  ctx.fill();

  // Scrollwork cross-bar near lantern
  ctx.strokeStyle = iron;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(180, 352);
  ctx.lineTo(332, 352);
  ctx.moveTo(205, 352);
  ctx.quadraticCurveTo(225, 392, 246, 392);
  ctx.moveTo(307, 352);
  ctx.quadraticCurveTo(287, 392, 266, 392);
  ctx.stroke();

  // Warm amber gas-flame halo inside open lantern hood
  const glow = ctx.createRadialGradient(256, 224, 10, 256, 224, 128);
  glow.addColorStop(0, "rgba(255, 244, 194, 0.96)");
  glow.addColorStop(0.4, "rgba(255, 184, 78, 0.65)");
  glow.addColorStop(1, "rgba(255, 150, 48, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(256, 224, 128, 0, Math.PI * 2);
  ctx.fill();

  // Glass lantern cage
  ctx.strokeStyle = iron;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(212, 328);
  ctx.lineTo(188, 178);
  ctx.lineTo(324, 178);
  ctx.lineTo(300, 328);
  ctx.closePath();
  ctx.stroke();

  // Finial cap
  ctx.fillStyle = iron;
  ctx.beginPath();
  ctx.moveTo(176, 178);
  ctx.quadraticCurveTo(256, 108, 336, 178);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(256, 114, 10, 0, Math.PI * 2);
  ctx.fill();

  // Brass accents
  ctx.strokeStyle = brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(234, 822);
  ctx.lineTo(278, 822);
  ctx.moveTo(212, 328);
  ctx.lineTo(300, 328);
  ctx.stroke();

  return finalizeTexture(canvas);
}

// Act III Right: Ornate Gilded Parlor Archway with Antique Mirror Crest (Ivan's Devil)
export function createParlorMirrorArchTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(896, 896);

  ctx.fillStyle = drawPaperBaseGradient(ctx, 896, 896, "parlor");
  ctx.beginPath();
  ctx.moveTo(86, 896);
  ctx.lineTo(86, 320);
  ctx.bezierCurveTo(86, 145, 250, 74, 448, 56);
  ctx.bezierCurveTo(646, 74, 810, 145, 810, 320);
  ctx.lineTo(810, 896);
  ctx.closePath();
  ctx.fill();

  // Wide open parlor mirror arch
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(204, 896);
  ctx.lineTo(204, 385);
  ctx.bezierCurveTo(204, 240, 315, 198, 448, 194);
  ctx.bezierCurveTo(581, 198, 692, 240, 692, 385);
  ctx.lineTo(692, 896);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Rococo filigree lace cutouts
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const ang = Math.PI + t * Math.PI;
    const cx = 448 + Math.cos(ang) * 305;
    const cy = 410 + Math.sin(ang) * 285;
    if (cy < 840) {
      punchHole(ctx, cx, cy, 20, 16, ang + Math.PI / 2);
      strokeGoldRim(ctx, cx, cy, 20, 16, ang + Math.PI / 2, "#e0a54f", 3);
    }
  }

  // Ornate gilded double molding & crimson-gold crown medallion
  ctx.strokeStyle = "#dfa34d";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(206, 892);
  ctx.lineTo(206, 385);
  ctx.bezierCurveTo(206, 242, 316, 200, 448, 196);
  ctx.bezierCurveTo(580, 200, 690, 242, 690, 385);
  ctx.lineTo(690, 892);
  ctx.stroke();

  // Antique gilded mirror-crest oval at top
  ctx.fillStyle = "#5c1b1b";
  ctx.strokeStyle = "#f2c66d";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(448, 128, 56, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  return finalizeTexture(canvas);
}

// Act IV Spanning: ONE Grand Neoclassical Courthouse Colonnade Arch with Scales of Justice
export function createCourthouseColonnadeTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1600, 860);

  ctx.fillStyle = drawPaperBaseGradient(ctx, 1600, 860, "ivory");
  // Classical pediment + colonnade facade spanning both pages
  ctx.beginPath();
  ctx.moveTo(40, 860);
  ctx.lineTo(40, 250);
  ctx.lineTo(460, 250);
  ctx.lineTo(800, 56);
  ctx.lineTo(1140, 250);
  ctx.lineTo(1560, 250);
  ctx.lineTo(1560, 860);
  ctx.closePath();
  ctx.fill();

  // Punch THREE grand open-air colonnade bays (Katerina left, Fetyukovich center, Dmitry right)
  const bays = [
    { x1: 145, x2: 515 },
    { x1: 605, x2: 995 },
    { x1: 1085, x2: 1455 },
  ];
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (const bay of bays) {
    const mid = (bay.x1 + bay.x2) / 2;
    const rad = (bay.x2 - bay.x1) / 2;
    ctx.beginPath();
    ctx.moveTo(bay.x1, 860);
    ctx.lineTo(bay.x1, 445);
    ctx.arc(mid, 445, rad, Math.PI, 0);
    ctx.lineTo(bay.x2, 860);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Fluted classical column grooves & Ionic capitals
  const colCenters = [92, 560, 1040, 1508];
  for (const cx of colCenters) {
    ctx.strokeStyle = "rgba(162, 122, 62, 0.55)";
    ctx.lineWidth = 2.5;
    for (const dx of [-22, -8, 8, 22]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, 310);
      ctx.lineTo(cx + dx, 845);
      ctx.stroke();
    }
    // Gold capital & base bands
    ctx.fillStyle = "#d9ad59";
    ctx.fillRect(cx - 46, 294, 92, 16);
    ctx.fillRect(cx - 48, 836, 96, 18);
  }

  // Entablature gold cornice lines & lacy frieze cutouts
  ctx.fillStyle = "#cfa04d";
  ctx.fillRect(42, 252, 1516, 12);
  ctx.fillRect(42, 282, 1516, 8);

  for (let x = 140; x <= 1460; x += 68) {
    if (Math.abs(x - 800) > 220) {
      punchHole(ctx, x, 271, 14, 8, 0);
    }
  }

  // Gilded Pediment Outline + Scales of Justice at Center Pediment
  ctx.strokeStyle = "#d6a54b";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(492, 246);
  ctx.lineTo(800, 74);
  ctx.lineTo(1108, 246);
  ctx.closePath();
  ctx.stroke();

  // Scales of Justice emblem in gold
  ctx.strokeStyle = "#c89032";
  ctx.fillStyle = "#e6b858";
  ctx.lineWidth = 5;
  ctx.beginPath();
  // Pillar
  ctx.moveTo(800, 122);
  ctx.lineTo(800, 232);
  ctx.moveTo(772, 232);
  ctx.lineTo(828, 232);
  // Balance beam
  ctx.moveTo(726, 154);
  ctx.lineTo(874, 154);
  // Left & right pan cords
  ctx.moveTo(726, 154);
  ctx.lineTo(706, 202);
  ctx.moveTo(726, 154);
  ctx.lineTo(746, 202);
  ctx.moveTo(874, 154);
  ctx.lineTo(854, 202);
  ctx.moveTo(874, 154);
  ctx.lineTo(894, 202);
  ctx.stroke();
  // Pans
  ctx.beginPath();
  ctx.arc(726, 202, 22, 0, Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(874, 202, 22, 0, Math.PI);
  ctx.fill();

  // Gold arch trim around all 3 bays
  ctx.strokeStyle = "#d6a54b";
  ctx.lineWidth = 4;
  for (const bay of bays) {
    const mid = (bay.x1 + bay.x2) / 2;
    const rad = (bay.x2 - bay.x1) / 2;
    ctx.beginPath();
    ctx.moveTo(bay.x1, 856);
    ctx.lineTo(bay.x1, 445);
    ctx.arc(mid, 445, rad, Math.PI, 0);
    ctx.lineTo(bay.x2, 856);
    ctx.stroke();
  }

  return finalizeTexture(canvas);
}

// ── 4. Seamless Antique Cameo Portrait Standees ──────────────────────────────

export function createCameoPortraitTexture(
  avatarUrl: string,
  displayName: string
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 620);
  const texture = finalizeTexture(canvas);

  const renderFrame = (img?: HTMLImageElement) => {
    ctx.clearRect(0, 0, 512, 620);

    // Ornate carved paper-cut scalloped outer cameo frame + stand base
    ctx.fillStyle = "#f2dfb9";
    ctx.beginPath();
    ctx.ellipse(256, 270, 212, 242, 0, 0, Math.PI * 2);
    ctx.fill();

    // Small decorative kirigami base plinth so portrait rises naturally off the book
    ctx.fillStyle = "#dfc390";
    ctx.beginPath();
    ctx.moveTo(156, 568);
    ctx.quadraticCurveTo(256, 505, 356, 568);
    ctx.lineTo(382, 608);
    ctx.lineTo(130, 608);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#c99844";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Outer double gold filigree border
    ctx.strokeStyle = "#d6a248";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(256, 270, 200, 230, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Clip to inner portrait oval
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(256, 270, 184, 214, 0, 0, Math.PI * 2);
    ctx.clip();

    // Warm antique oil background
    const bg = ctx.createRadialGradient(256, 230, 24, 256, 270, 230);
    bg.addColorStop(0, "#5c3b20");
    bg.addColorStop(0.65, "#331e11");
    bg.addColorStop(1, "#1c0f08");
    ctx.fillStyle = bg;
    ctx.fillRect(60, 40, 392, 460);

    if (img && img.naturalWidth > 0) {
      // Cover-fit image cleanly inside oval with slight upward framing for faces
      const targetW = 390;
      const targetH = 440;
      const scale = Math.max(
        targetW / img.naturalWidth,
        targetH / img.naturalHeight
      );
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = 256 - dw / 2;
      const dy = 264 - dh / 2;
      ctx.drawImage(img, dx, dy, dw, dh);

      // Warm candlelit sepia/oil glaze so digital avatars read as antique miniatures
      ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle = "rgba(255, 198, 122, 0.45)";
      ctx.fillRect(60, 40, 392, 460);

      ctx.globalCompositeOperation = "multiply";
      const sepia = ctx.createRadialGradient(256, 245, 70, 256, 270, 224);
      sepia.addColorStop(0, "rgba(255, 242, 218, 0.96)");
      sepia.addColorStop(0.7, "rgba(226, 186, 134, 0.92)");
      sepia.addColorStop(1, "rgba(68, 36, 18, 0.98)");
      ctx.fillStyle = sepia;
      ctx.fillRect(60, 40, 392, 460);
    } else {
      // Graceful monogram placeholder while image loads
      ctx.fillStyle = "#e8c47a";
      ctx.textAlign = "center";
      ctx.font = '700 104px Georgia, "Times New Roman", serif';
      ctx.fillText(displayName.charAt(0).toUpperCase(), 256, 305);
    }
    ctx.restore();

    // Crisp inner gold rim & delicate bead highlights
    ctx.strokeStyle = "#f2cc7b";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(256, 270, 184, 214, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#fce09e";
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const bx = 256 + Math.cos(ang) * 193;
      const by = 270 + Math.sin(ang) * 223;
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    texture.needsUpdate = true;
  };

  renderFrame();

  if (typeof window !== "undefined") {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => renderFrame(img);
    img.src = avatarUrl;
  }

  return texture;
}

// ── 5. Single Disciplined Golden Calligraphic Quote Ribbon ───────────────────

export function createQuoteRibbonTexture(
  quote: string,
  attribution: string
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1280, 220);

  // Soft translucent warm amber aura ribbon band
  const band = ctx.createLinearGradient(0, 0, 1280, 0);
  band.addColorStop(0, "rgba(255, 194, 96, 0)");
  band.addColorStop(0.12, "rgba(255, 194, 96, 0.16)");
  band.addColorStop(0.5, "rgba(255, 214, 128, 0.24)");
  band.addColorStop(0.88, "rgba(255, 194, 96, 0.16)");
  band.addColorStop(1, "rgba(255, 194, 96, 0)");
  ctx.fillStyle = band;
  ctx.beginPath();
  ctx.roundRect(60, 26, 1160, 168, 84);
  ctx.fill();

  // Delicate upper & lower glowing gold filigree threads
  const lineGrad = ctx.createLinearGradient(60, 0, 1220, 0);
  lineGrad.addColorStop(0, "rgba(255, 216, 132, 0)");
  lineGrad.addColorStop(0.18, "rgba(255, 216, 132, 0.78)");
  lineGrad.addColorStop(0.5, "rgba(255, 238, 184, 0.96)");
  lineGrad.addColorStop(0.82, "rgba(255, 216, 132, 0.78)");
  lineGrad.addColorStop(1, "rgba(255, 216, 132, 0)");

  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(90, 38);
  ctx.quadraticCurveTo(640, 16, 1190, 38);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(110, 182);
  ctx.quadraticCurveTo(640, 204, 1170, 182);
  ctx.stroke();

  // Luminous golden italic calligraphic prose (clamped cleanly to 2 lines)
  const clean = quote.replace(/^[“"]|[”"]$/g, "").trim();
  const displayQuote =
    clean.length > 118 ? `${clean.slice(0, 114).replace(/\s+\S*$/, "")}…` : clean;

  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff1ca";
  ctx.shadowColor = "rgba(255, 166, 48, 0.95)";
  ctx.shadowBlur = 16;
  ctx.font = 'italic 34px Georgia, "Times New Roman", serif';

  const words = `“${displayQuote}”`.split(/\s+/);
  let line1 = "";
  let line2 = "";
  for (const w of words) {
    if (!line2 && ctx.measureText(`${line1} ${w}`.trim()).width < 1020) {
      line1 = `${line1} ${w}`.trim();
    } else {
      line2 = `${line2} ${w}`.trim();
    }
  }

  if (line2) {
    ctx.fillText(line1, 640, 92);
    ctx.fillText(line2, 640, 134);
  } else {
    ctx.fillText(line1, 640, 112);
  }

  ctx.shadowBlur = 10;
  ctx.fillStyle = "#f2c878";
  ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
  ctx.fillText(attribution, 880, 168);
  ctx.restore();

  return finalizeTexture(canvas);
}

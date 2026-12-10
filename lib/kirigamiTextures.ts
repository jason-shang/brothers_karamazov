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

// Deterministic hash for natural hand-cut / cotton-rag organic texture variation
function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Multi-line drop-cap-aware serif wrapper (indents first `indentLines` lines cleanly)
function drawWrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  firstLineIndent = 0,
  indentLines = 1
): number {
  const words = text.split(/\s+/);
  let line = "";
  let curY = y;
  let lineIndex = 0;

  for (let i = 0; i < words.length; i++) {
    const indent = lineIndex < indentLines ? firstLineIndent : 0;
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const limit = maxWidth - indent;
    if (ctx.measureText(testLine).width > limit && line) {
      ctx.fillText(line, x + indent, curY);
      line = words[i];
      curY += lineHeight;
      lineIndex++;
    } else {
      line = testLine;
    }
  }
  if (line) {
    const indent = lineIndex < indentLines ? firstLineIndent : 0;
    ctx.fillText(line, x + indent, curY);
    curY += lineHeight;
  }
  return curY;
}

// Tactile 300gsm handmade cotton-rag paper grain pass (respects existing alpha cutouts)
function applyHandmadePaperGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts?: { fiberCount?: number; warm?: boolean; darkStock?: boolean }
) {
  const fiberCount = opts?.fiberCount ?? 720;
  const darkStock = opts?.darkStock ?? false;

  ctx.save();
  ctx.globalCompositeOperation = "source-atop";

  // Soft tonal paper mottling (handmade deckle stock never has flat digital gradient)
  for (let i = 0; i < 24; i++) {
    const cx = hash01(i * 19.3 + w) * w;
    const cy = hash01(i * 41.7 + h) * h;
    const r = 70 + hash01(i * 11.1) * 160;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    if (darkStock) {
      g.addColorStop(
        0,
        i % 2 === 0 ? "rgba(180, 126, 70, 0.045)" : "rgba(12, 6, 3, 0.08)"
      );
    } else {
      g.addColorStop(
        0,
        i % 2 === 0 ? "rgba(148, 102, 52, 0.055)" : "rgba(255, 250, 238, 0.065)"
      );
    }
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // Fine irregular cotton fibers & paper tooth
  for (let i = 0; i < fiberCount; i++) {
    const fx = hash01(i * 3.17 + 1.2) * w;
    const fy = hash01(i * 7.43 + 4.9) * h;
    const len = 3 + hash01(i * 13.7) * 11;
    const ang = hash01(i * 23.1) * Math.PI;
    ctx.strokeStyle = darkStock
      ? i % 3 === 0
        ? "rgba(235, 195, 130, 0.045)"
        : "rgba(8, 4, 2, 0.09)"
      : i % 3 === 0
      ? "rgba(255, 252, 242, 0.09)"
      : "rgba(116, 76, 36, 0.065)";
    ctx.lineWidth = 0.8 + hash01(i * 5.9) * 0.9;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
    ctx.stroke();
  }

  ctx.restore();
}

// ── Authentic Russian Vytynanka / Orthodox Paper-Cut Motif Helpers ──────────

// Pointed cusped Orthodox lancet window cutout with recessed paper-edge shadow & gilt lip
function punchLancetWindow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  rimColor = "rgba(216, 170, 88, 0.72)",
  shadowColor = "rgba(88, 52, 22, 0.48)"
) {
  const halfW = w / 2;
  const halfH = h / 2;
  const shoulderY = cy - halfH * 0.2;

  const tracePath = (expand = 0) => {
    const ew = halfW + expand;
    const eh = halfH + expand;
    const esy = shoulderY;
    ctx.beginPath();
    ctx.moveTo(cx - ew, cy + eh);
    ctx.lineTo(cx - ew, esy);
    ctx.quadraticCurveTo(cx - ew * 0.92, cy - eh * 0.72, cx, cy - eh);
    ctx.quadraticCurveTo(cx + ew * 0.92, cy - eh * 0.72, cx + ew, esy);
    ctx.lineTo(cx + ew, cy + eh);
    ctx.closePath();
  };

  // Cut out interior
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  tracePath(0);
  ctx.fill();
  ctx.restore();

  // Warm sepia cut-edge thickness shadow + delicate gilt hairline
  ctx.save();
  ctx.strokeStyle = shadowColor;
  ctx.lineWidth = 3.2;
  tracePath(1.8);
  ctx.stroke();

  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 1.6;
  tracePath(3.6);
  ctx.stroke();
  ctx.restore();
}

// Three-lobed Russian/Gothic trefoil arch rosette cutout
function punchTrefoilArch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rot = 0,
  rimColor = "rgba(216, 170, 88, 0.72)",
  shadowColor = "rgba(88, 52, 22, 0.45)"
) {
  const drawLobes = (expand: number) => {
    const lr = r * 0.56 + expand;
    const off = r * 0.46;
    const pts: [number, number][] = [
      [0, -off],
      [-off * 0.92, off * 0.62],
      [off * 0.92, off * 0.62],
    ];
    for (const [lx, ly] of pts) {
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42 + expand, 0, Math.PI * 2);
    ctx.fill();
  };

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  // Subtle recessed sepia halo before cut
  ctx.strokeStyle = shadowColor;
  ctx.lineWidth = 3;
  const off = r * 0.46;
  const lr = r * 0.56;
  for (const [lx, ly] of [
    [0, -off],
    [-off * 0.92, off * 0.62],
    [off * 0.92, off * 0.62],
  ] as [number, number][]) {
    ctx.beginPath();
    ctx.arc(lx, ly, lr + 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.globalCompositeOperation = "destination-out";
  drawLobes(0);
  ctx.restore();

  // Delicate outer gilt accent frame around trefoil
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -off, lr + 3.6, Math.PI * 0.85, Math.PI * 2.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-off * 0.92, off * 0.62, lr + 3.6, Math.PI * 0.25, Math.PI * 1.48);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(off * 0.92, off * 0.62, lr + 3.6, -Math.PI * 0.48, Math.PI * 0.75);
  ctx.stroke();
  ctx.restore();
}

// Slender Russian rezba carved diamond / ogee lozenge cutout
function punchDiamondFretwork(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot = 0,
  rimColor = "rgba(222, 178, 94, 0.7)",
  shadowColor = "rgba(76, 44, 18, 0.46)"
) {
  const trace = (expand = 0) => {
    const erx = rx + expand;
    const ery = ry + expand;
    ctx.beginPath();
    ctx.moveTo(0, -ery);
    ctx.quadraticCurveTo(erx * 0.34, -ery * 0.34, erx, 0);
    ctx.quadraticCurveTo(erx * 0.34, ery * 0.34, 0, ery);
    ctx.quadraticCurveTo(-erx * 0.34, ery * 0.34, -erx, 0);
    ctx.quadraticCurveTo(-erx * 0.34, -ery * 0.34, 0, -ery);
    ctx.closePath();
  };

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  ctx.globalCompositeOperation = "destination-out";
  trace(0);
  ctx.fill();

  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = shadowColor;
  ctx.lineWidth = 2.6;
  trace(1.5);
  ctx.stroke();

  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 1.4;
  trace(3.2);
  ctx.stroke();
  ctx.restore();
}

// Layered Russian kokoshnik ogee crest gable
function drawKokoshnikCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  fillStyle: string | CanvasGradient,
  rimColor = "#d4a44e"
) {
  const hw = w / 2;
  ctx.save();
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.moveTo(cx - hw, baseY);
  ctx.bezierCurveTo(
    cx - hw * 0.96,
    baseY - h * 0.58,
    cx - hw * 0.25,
    baseY - h * 0.68,
    cx,
    baseY - h
  );
  ctx.bezierCurveTo(
    cx + hw * 0.25,
    baseY - h * 0.68,
    cx + hw * 0.96,
    baseY - h * 0.58,
    cx + hw,
    baseY
  );
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Inner recessed ogee line
  ctx.strokeStyle = "rgba(126, 84, 38, 0.45)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - hw * 0.72, baseY - 4);
  ctx.bezierCurveTo(
    cx - hw * 0.68,
    baseY - h * 0.44,
    cx - hw * 0.18,
    baseY - h * 0.52,
    cx,
    baseY - h * 0.74
  );
  ctx.bezierCurveTo(
    cx + hw * 0.18,
    baseY - h * 0.52,
    cx + hw * 0.68,
    baseY - h * 0.44,
    cx + hw * 0.72,
    baseY - 4
  );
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
    grad.addColorStop(0, "#593822");
    grad.addColorStop(0.45, "#432716");
    grad.addColorStop(1, "#2a170c");
  } else if (tint === "parlor") {
    grad.addColorStop(0, "#4e2420");
    grad.addColorStop(0.5, "#381917");
    grad.addColorStop(1, "#230f0e");
  } else if (tint === "frost") {
    grad.addColorStop(0, "#eee7db");
    grad.addColorStop(0.5, "#ddd1bc");
    grad.addColorStop(1, "#c2b093");
  } else {
    grad.addColorStop(0, "#fbf2df");
    grad.addColorStop(0.52, "#edd9b5");
    grad.addColorStop(1, "#d5b584");
  }
  return grad;
}

// ── 1. Walnut Desk, Leather Cover, Stacked Pages & Candlelit Study Backdrop ──

export function createWalnutDeskTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 1024);
  const bg = ctx.createRadialGradient(512, 490, 50, 512, 512, 720);
  bg.addColorStop(0, "#3d2515");
  bg.addColorStop(0.48, "#26160d");
  bg.addColorStop(0.82, "#170d08");
  bg.addColorStop(1, "#110906");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  // Fine walnut wood grain streaks
  for (let i = 0; i < 260; i++) {
    const y = (i / 260) * 1024;
    ctx.strokeStyle =
      i % 3 === 0
        ? "rgba(92, 56, 30, 0.16)"
        : i % 2 === 0
        ? "rgba(12, 6, 3, 0.3)"
        : "rgba(138, 86, 44, 0.08)";
    ctx.lineWidth = 1 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 64) {
      const wave = Math.sin(x * 0.008 + i * 0.35) * 4.5;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  // Subtle inlaid antique oxblood-walnut leather desk blotter with blind-tooled brass rule
  ctx.save();
  ctx.fillStyle = "rgba(30, 14, 10, 0.44)";
  ctx.fillRect(140, 180, 744, 650);
  ctx.strokeStyle = "rgba(196, 148, 72, 0.24)";
  ctx.lineWidth = 2;
  ctx.strokeRect(156, 196, 712, 618);
  ctx.strokeStyle = "rgba(196, 148, 72, 0.12)";
  ctx.lineWidth = 1;
  ctx.strokeRect(166, 206, 692, 598);
  ctx.restore();

  // Warm pooled candlelight aura directly beneath the open folio
  const pool = ctx.createRadialGradient(512, 505, 40, 512, 505, 390);
  pool.addColorStop(0, "rgba(255, 190, 96, 0.16)");
  pool.addColorStop(0.6, "rgba(210, 130, 52, 0.06)");
  pool.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, 1024, 1024);

  return finalizeTexture(canvas);
}

// Warm candlelit Russian study backdrop behind the desk (eliminates stark pitch-black void & horizon seam)
export function createStudyBackdropTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 512);

  // Vertical umber gradient: warm candle-washed walnut near desk rising into deep library shadow
  const bg = ctx.createLinearGradient(0, 512, 0, 0);
  bg.addColorStop(0, "#24140b");
  bg.addColorStop(0.28, "#2c1a0f");
  bg.addColorStop(0.62, "#1b1009");
  bg.addColorStop(1, "#110a06");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  // Warm centered candlelit halo behind the book silhouette
  const halo = ctx.createRadialGradient(512, 370, 40, 512, 340, 460);
  halo.addColorStop(0, "rgba(214, 138, 62, 0.26)");
  halo.addColorStop(0.45, "rgba(136, 76, 30, 0.12)");
  halo.addColorStop(1, "rgba(18, 10, 6, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle recessed dark-wood library wall paneling / distant bookshelf verticals in deep shadow
  for (let i = 0; i < 8; i++) {
    const px = 64 + i * 124;
    ctx.strokeStyle = "rgba(8, 4, 2, 0.36)";
    ctx.lineWidth = 4;
    ctx.strokeRect(px, 56, 98, 360);
    ctx.strokeStyle = "rgba(176, 124, 62, 0.055)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 8, 64, 82, 344);
  }

  // Soft horizontal wainscoting dado rail blending smoothly toward the desk surface
  const rail = ctx.createLinearGradient(0, 396, 0, 424);
  rail.addColorStop(0, "rgba(92, 54, 26, 0.2)");
  rail.addColorStop(0.5, "rgba(14, 8, 4, 0.45)");
  rail.addColorStop(1, "rgba(32, 18, 10, 0.18)");
  ctx.fillStyle = rail;
  ctx.fillRect(0, 396, 1024, 28);

  return finalizeTexture(canvas);
}

export function createLeatherCoverTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, "#351c12");
  grad.addColorStop(0.5, "#25130b");
  grad.addColorStop(1, "#170b06");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Tactile Morocco leather pebble grain
  for (let i = 0; i < 2000; i++) {
    const x = hash01(i * 5.7) * 512;
    const y = hash01(i * 11.3) * 512;
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(255, 215, 165, 0.035)" : "rgba(0, 0, 0, 0.1)";
    ctx.fillRect(x, y, 2, 2);
  }

  // Blind-tooled & tarnished antique gold borders
  ctx.strokeStyle = "#b98a42";
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 476);
  ctx.strokeStyle = "rgba(208, 164, 88, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, 456, 456);

  return finalizeTexture(canvas);
}
// Artisanal 19th-century gold-tooled Morocco leather front cover ("The Brothers Karamazov")
export function createFrontBookCoverTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 1280);

  // Rich aged oxblood-mahogany Moroccan leather base with warm candlelight vignette
  const baseGrad = ctx.createRadialGradient(470, 520, 60, 512, 640, 820);
  baseGrad.addColorStop(0, "#5a1f16");
  baseGrad.addColorStop(0.42, "#3f140e");
  baseGrad.addColorStop(0.78, "#290c08");
  baseGrad.addColorStop(1, "#180604");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 1024, 1280);

  // Spine hinge crease & subtle raised spine shadow along left edge
  const spineShadow = ctx.createLinearGradient(0, 0, 115, 0);
  spineShadow.addColorStop(0, "rgba(8, 2, 1, 0.72)");
  spineShadow.addColorStop(0.32, "rgba(25, 8, 5, 0.35)");
  spineShadow.addColorStop(0.55, "rgba(255, 205, 130, 0.06)");
  spineShadow.addColorStop(0.68, "rgba(10, 3, 1, 0.22)");
  spineShadow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = spineShadow;
  ctx.fillRect(0, 0, 115, 1280);

  // Tactile Moroccan leather pebble grain & subtle antique patina
  for (let i = 0; i < 6500; i++) {
    const x = hash01(i * 5.7 + 1.1) * 1024;
    const y = hash01(i * 11.3 + 2.3) * 1280;
    const sz = 1.6 + hash01(i * 3.1) * 2.2;
    ctx.fillStyle =
      i % 3 === 0
        ? "rgba(255, 212, 156, 0.036)"
        : "rgba(6, 2, 1, 0.12)";
    ctx.fillRect(x, y, sz, sz);
  }

  // Blind-tooled recessed bevel frame
  ctx.strokeStyle = "rgba(10, 3, 2, 0.55)";
  ctx.lineWidth = 10;
  ctx.strokeRect(72, 62, 888, 1156);

  // Tarnished gold-leaf outer & inner borders
  const goldGrad = ctx.createLinearGradient(80, 60, 940, 1220);
  goldGrad.addColorStop(0, "#ebd08c");
  goldGrad.addColorStop(0.35, "#cfa04d");
  goldGrad.addColorStop(0.65, "#f0d38c");
  goldGrad.addColorStop(1, "#a77730");

  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 5;
  ctx.strokeRect(86, 76, 860, 1128);

  ctx.strokeStyle = "rgba(222, 179, 98, 0.65)";
  ctx.lineWidth = 2;
  ctx.strokeRect(104, 94, 824, 1092);

  // Delicate Russian corner filigree flourishes inside the inner gilt frame
  const drawCornerFlourish = (cx: number, cy: number, sx: number, sy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.strokeStyle = goldGrad;
    ctx.fillStyle = "#e6c478";
    ctx.lineWidth = 2.4;

    ctx.beginPath();
    ctx.moveTo(0, 88);
    ctx.quadraticCurveTo(8, 14, 88, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.bezierCurveTo(24, 52, 52, 24, 56, 0);
    ctx.stroke();

    // Small gilt diamond & trefoil rosette at corner
    ctx.beginPath();
    ctx.moveTo(24, 14);
    ctx.lineTo(34, 24);
    ctx.lineTo(24, 34);
    ctx.lineTo(14, 24);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(64, 18, 3.2, 0, Math.PI * 2);
    ctx.arc(18, 64, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawCornerFlourish(108, 98, 1, 1);
  drawCornerFlourish(924, 98, -1, 1);
  drawCornerFlourish(108, 1182, 1, -1);
  drawCornerFlourish(924, 1182, -1, -1);

  const cx = 520; // Slightly right of geometric center to account for left spine crease

  // Top Cyrillic author header
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(236, 200, 126, 0.85)";
  ctx.font = '500 24px Georgia, "Times New Roman", serif';
  ctx.fillText("Ф. М. ДОСТОЕВСКИЙ", cx, 198);

  // Fine gilt ornamental rule under Cyrillic header
  ctx.strokeStyle = "rgba(218, 174, 92, 0.6)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 180, 224);
  ctx.lineTo(cx - 22, 224);
  ctx.moveTo(cx + 22, 224);
  ctx.lineTo(cx + 180, 224);
  ctx.stroke();
  ctx.fillStyle = "#e6c478";
  ctx.beginPath();
  ctx.moveTo(cx, 216);
  ctx.lineTo(cx + 9, 224);
  ctx.lineTo(cx, 232);
  ctx.lineTo(cx - 9, 224);
  ctx.closePath();
  ctx.fill();

  // Main Gold-Stamped Title: THE BROTHERS KARAMAZOV
  const drawStampedText = (
    label: string,
    y: number,
    font: string,
    color: string | CanvasGradient = goldGrad
  ) => {
    ctx.font = font;
    // Recessed blind-stamp shadow
    ctx.fillStyle = "rgba(10, 3, 2, 0.72)";
    ctx.fillText(label, cx + 2, y + 3);
    // Gold-leaf face
    ctx.fillStyle = color;
    ctx.fillText(label, cx, y);
  };

  drawStampedText("THE BROTHERS", 346, '700 66px Georgia, "Times New Roman", serif');
  drawStampedText("KARAMAZOV", 436, '700 84px Georgia, "Times New Roman", serif');

  // Ornamental gold leaf cartouche & stylized Russian onion-dome / arch emblem in center
  const my = 676;
  ctx.save();
  ctx.translate(cx, my);

  // Outer double lozenge / oval medallion
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 148, 168, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(228, 186, 102, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 132, 152, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Cardinal gilt diamonds around medallion
  ctx.fillStyle = "#ebd08c";
  for (const [dx, dy] of [
    [0, -168],
    [0, 168],
    [-148, 0],
    [148, 0],
  ]) {
    ctx.beginPath();
    ctx.moveTo(dx, dy - 10);
    ctx.lineTo(dx + 10, dy);
    ctx.lineTo(dx, dy + 10);
    ctx.lineTo(dx - 10, dy);
    ctx.closePath();
    ctx.fill();
  }

  // Stylized Russian cathedral arch & three onion domes engraved in hairline gold leaf
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 2.6;
  // Base plinth lines
  ctx.beginPath();
  ctx.moveTo(-78, 86);
  ctx.lineTo(78, 86);
  ctx.moveTo(-66, 96);
  ctx.lineTo(66, 96);
  ctx.stroke();

  // Center ogee arch
  ctx.beginPath();
  ctx.moveTo(-48, 86);
  ctx.lineTo(-48, 12);
  ctx.quadraticCurveTo(-48, -28, 0, -44);
  ctx.quadraticCurveTo(48, -28, 48, 12);
  ctx.lineTo(48, 86);
  ctx.stroke();

  // Inner slender lancet arch
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-24, 86);
  ctx.lineTo(-24, 24);
  ctx.quadraticCurveTo(-24, -4, 0, -16);
  ctx.quadraticCurveTo(24, -4, 24, 24);
  ctx.lineTo(24, 86);
  ctx.stroke();

  // Helper for gold-leaf onion dome + cross
  const drawEngravedDome = (dx: number, baseY: number, r: number, h: number) => {
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(dx - r * 0.65, baseY);
    ctx.bezierCurveTo(dx - r * 1.15, baseY - h * 0.42, dx - r * 0.35, baseY - h * 0.78, dx, baseY - h);
    ctx.bezierCurveTo(dx + r * 0.35, baseY - h * 0.78, dx + r * 1.15, baseY - h * 0.42, dx + r * 0.65, baseY);
    ctx.closePath();
    ctx.stroke();
    // Slender cross
    ctx.beginPath();
    ctx.moveTo(dx, baseY - h);
    ctx.lineTo(dx, baseY - h - 24);
    ctx.moveTo(dx - 8, baseY - h - 14);
    ctx.lineTo(dx + 8, baseY - h - 14);
    ctx.stroke();
  };

  drawEngravedDome(0, -44, 30, 56);
  drawEngravedDome(-56, -8, 18, 36);
  drawEngravedDome(56, -8, 18, 36);

  // Subtle star dots in the upper medallion sky
  ctx.fillStyle = "#f2da96";
  for (const [sx, sy, sr] of [
    [-68, -74, 2.2],
    [68, -74, 2.2],
    [-38, -104, 1.8],
    [38, -104, 1.8],
    [0, -132, 2.5],
  ]) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Author Name in spaced antique caps
  drawStampedText(
    "FYODOR DOSTOYEVSKY",
    952,
    '600 32px Georgia, "Times New Roman", serif',
    "#e8c67c"
  );

  // Russian subtitle & Skotoprigonyevsk colophon
  ctx.strokeStyle = "rgba(218, 174, 92, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 190, 992);
  ctx.lineTo(cx + 190, 992);
  ctx.stroke();

  ctx.fillStyle = "rgba(232, 198, 130, 0.82)";
  ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
  ctx.fillText("Translated by Constance Garnett", cx, 1040);

  ctx.fillStyle = "rgba(214, 174, 104, 0.72)";
  ctx.font = '500 18px Georgia, "Times New Roman", serif';
  ctx.fillText("БРАТЬЯ КАРАМАЗОВЫ  ·  SKOTOPRIGONYEVSK", cx, 1126);

  return finalizeTexture(canvas);
}

// Rounded antique leather spine with five raised gilt-tooled bands
export function createBookSpineTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 1024);

  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, "#190604");
  grad.addColorStop(0.28, "#3e140e");
  grad.addColorStop(0.55, "#4d1a12");
  grad.addColorStop(0.82, "#2d0d09");
  grad.addColorStop(1, "#140503");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 1024);

  // Leather grain
  for (let i = 0; i < 1600; i++) {
    const x = hash01(i * 4.3) * 256;
    const y = hash01(i * 9.7) * 1024;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255, 215, 165, 0.035)" : "rgba(0, 0, 0, 0.14)";
    ctx.fillRect(x, y, 2, 2);
  }

  // Five raised horizontal spine bands with gold fillet tooling
  const bands = [110, 290, 512, 734, 914];
  for (const by of bands) {
    const bg = ctx.createLinearGradient(0, by - 16, 0, by + 16);
    bg.addColorStop(0, "rgba(8, 2, 1, 0.65)");
    bg.addColorStop(0.35, "rgba(110, 42, 28, 0.6)");
    bg.addColorStop(0.5, "rgba(232, 192, 112, 0.55)");
    bg.addColorStop(0.75, "rgba(38, 12, 8, 0.7)");
    bg.addColorStop(1, "rgba(8, 2, 1, 0.65)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, by - 14, 256, 28);

    ctx.strokeStyle = "#d9af5e";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(16, by - 18);
    ctx.lineTo(240, by - 18);
    ctx.moveTo(16, by + 18);
    ctx.lineTo(240, by + 18);
    ctx.stroke();
  }

  return finalizeTexture(canvas);
}

// Finely striated stacked paper leaves edge texture (replaces flat yellow BoxGeometry blocks!)
export function createStackedPagesEdgeTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "#e6cfa4");
  grad.addColorStop(0.45, "#cfb07e");
  grad.addColorStop(1, "#a78452");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  // Horizontal finely layered cream/sepia sheet lines
  for (let y = 2; y < 126; y += 3) {
    const shade = hash01(y * 13.3);
    ctx.strokeStyle =
      shade > 0.5
        ? `rgba(74, 46, 20, ${0.18 + shade * 0.18})`
        : `rgba(255, 246, 224, ${0.22 + shade * 0.18})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y + (shade - 0.5) * 0.8);
    ctx.stroke();
  }

  // Subtle tarnished gilt edge sheen across the center
  const sheen = ctx.createLinearGradient(0, 0, 512, 0);
  sheen.addColorStop(0, "rgba(42, 24, 10, 0.34)");
  sheen.addColorStop(0.25, "rgba(232, 190, 104, 0.14)");
  sheen.addColorStop(0.75, "rgba(232, 190, 104, 0.14)");
  sheen.addColorStop(1, "rgba(42, 24, 10, 0.34)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 128);

  return finalizeTexture(canvas);
}

// Soft Gaussian bokeh mote sprite (kills hard 3x3 square WebGL point pixels!)
export function createSoftMoteTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, "rgba(255, 246, 214, 0.95)");
  g.addColorStop(0.28, "rgba(255, 214, 134, 0.62)");
  g.addColorStop(0.62, "rgba(244, 174, 82, 0.18)");
  g.addColorStop(1, "rgba(244, 174, 82, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return finalizeTexture(canvas);
}

// Delicate beeswax teardrop candle flame sprite (replaces flat white-egg SphereGeometry!)
export function createCandleFlameTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(64, 128);

  // Outer soft warm candlelight halo
  const halo = ctx.createRadialGradient(32, 74, 2, 32, 72, 30);
  halo.addColorStop(0, "rgba(255, 224, 138, 0.72)");
  halo.addColorStop(0.5, "rgba(255, 162, 58, 0.26)");
  halo.addColorStop(1, "rgba(255, 120, 30, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 64, 128);

  // Teardrop outer amber flame
  const outerGrad = ctx.createLinearGradient(32, 22, 32, 106);
  outerGrad.addColorStop(0, "rgba(255, 190, 74, 0.0)");
  outerGrad.addColorStop(0.22, "rgba(255, 178, 62, 0.85)");
  outerGrad.addColorStop(0.7, "rgba(255, 226, 132, 0.96)");
  outerGrad.addColorStop(1, "rgba(180, 96, 36, 0.6)");
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.moveTo(32, 24);
  ctx.bezierCurveTo(46, 52, 48, 86, 32, 104);
  ctx.bezierCurveTo(16, 86, 18, 52, 32, 24);
  ctx.closePath();
  ctx.fill();

  // Bright ivory-gold inner flame core
  const coreGrad = ctx.createLinearGradient(32, 48, 32, 98);
  coreGrad.addColorStop(0, "rgba(255, 248, 214, 0.95)");
  coreGrad.addColorStop(0.75, "rgba(255, 255, 240, 1)");
  coreGrad.addColorStop(1, "rgba(255, 216, 126, 0.3)");
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.moveTo(32, 48);
  ctx.bezierCurveTo(39, 66, 39, 88, 32, 96);
  ctx.bezierCurveTo(25, 88, 25, 66, 32, 48);
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(canvas);
}

// ── 2. Printed Open-Book Parchment Pages (Zero Drop-Cap Overlap or Clipping) ─

export function createBookPageTexture(
  act: ActDefinition,
  side: "left" | "right"
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 1024);

  // Warm handmade rag parchment with natural aging toward outer edges
  const base = ctx.createRadialGradient(
    side === "left" ? 560 : 464,
    460,
    70,
    512,
    512,
    720
  );
  base.addColorStop(0, "#fbf0d8");
  base.addColorStop(0.58, "#f0ddb8");
  base.addColorStop(0.88, "#e1c596");
  base.addColorStop(1, "#cca56f");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 1024, 1024);

  // Handmade rag fibers across page
  for (let i = 0; i < 1100; i++) {
    const x = hash01(i * 9.3 + 2) * 1024;
    const y = hash01(i * 17.1 + 7) * 1024;
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(124, 82, 38, 0.045)" : "rgba(255, 248, 232, 0.065)";
    ctx.fillRect(x, y, 5 + (i % 9), 1.4);
  }

  // Deep realistic gutter crease shadow along the inner spine edge
  const gutterX = side === "left" ? 1024 : 0;
  const gutterGrad = ctx.createLinearGradient(
    gutterX,
    0,
    side === "left" ? 840 : 184,
    0
  );
  gutterGrad.addColorStop(0, "rgba(44, 24, 11, 0.42)");
  gutterGrad.addColorStop(0.18, "rgba(58, 32, 14, 0.22)");
  gutterGrad.addColorStop(0.52, "rgba(72, 42, 20, 0.08)");
  gutterGrad.addColorStop(1, "rgba(72, 42, 20, 0)");
  ctx.fillStyle = gutterGrad;
  ctx.fillRect(side === "left" ? 840 : 0, 0, 184, 1024);

  // Subtle decorative etched ink road / candlelight wash on upper & middle page
  ctx.save();
  ctx.strokeStyle = "rgba(92, 58, 30, 0.3)";
  ctx.lineWidth = 2.6;
  if (side === "left") {
    ctx.beginPath();
    ctx.moveTo(640, 520);
    ctx.bezierCurveTo(780, 570, 795, 650, 675, 700);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(700, 510);
    ctx.bezierCurveTo(835, 565, 855, 652, 745, 710);
    ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let t = 0; t < 12; t++) {
      const py = 535 + t * 14;
      ctx.beginPath();
      ctx.moveTo(626 + Math.sin(t * 0.4) * 30, py);
      ctx.lineTo(656 + Math.sin(t * 0.4) * 30, py - 3);
      ctx.stroke();
    }
  } else {
    const warmPool = ctx.createRadialGradient(500, 500, 30, 500, 500, 330);
    warmPool.addColorStop(0, "rgba(255, 198, 96, 0.3)");
    warmPool.addColorStop(0.6, "rgba(255, 168, 66, 0.1)");
    warmPool.addColorStop(1, "rgba(255, 168, 66, 0)");
    ctx.fillStyle = warmPool;
    ctx.fillRect(100, 160, 820, 600);
  }
  ctx.restore();

  // Delicate engraved double-rule bookplate border
  ctx.strokeStyle = "rgba(116, 78, 40, 0.36)";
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

  // Printed literary passage on lower foreground — generous margins & 2-line drop-cap indent!
  const heading = side === "left" ? act.leftHeading : act.rightHeading;
  const chapterRef = side === "left" ? act.leftChapterRef : act.rightChapterRef;
  const excerpt = side === "left" ? act.leftExcerpt : act.rightExcerpt;

  // Ornamental crimson divider rule with center diamond
  ctx.strokeStyle = "rgba(142, 40, 29, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(180, 672);
  ctx.lineTo(486, 672);
  ctx.moveTo(538, 672);
  ctx.lineTo(844, 672);
  ctx.stroke();
  ctx.fillStyle = "#8e281d";
  ctx.beginPath();
  ctx.moveTo(512, 666);
  ctx.lineTo(520, 672);
  ctx.lineTo(512, 678);
  ctx.lineTo(504, 672);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = "center";
  ctx.fillStyle = "#412714";
  // Auto-fit long authentic chapter titles inside the double-rule frame
  let headingSize = 27;
  ctx.font = `700 ${headingSize}px Georgia, "Times New Roman", serif`;
  while (ctx.measureText(heading).width > 740 && headingSize > 19) {
    headingSize -= 1;
    ctx.font = `700 ${headingSize}px Georgia, "Times New Roman", serif`;
  }
  ctx.fillText(heading, 512, 716);

  ctx.fillStyle = "#8e281d";
  ctx.font = '600 17.5px Georgia, "Times New Roman", serif';
  ctx.fillText(chapterRef, 512, 744);

  // Crimson illuminated drop cap on left page with 2-line indent so line 2 NEVER collides & outer margins stay well inside frame!
  ctx.textAlign = "left";
  if (side === "left") {
    const firstChar = excerpt.charAt(0);
    const rest = excerpt.slice(1);
    ctx.fillStyle = "#8e281d";
    ctx.font = '700 62px Georgia, "Times New Roman", serif';
    ctx.fillText(firstChar, 174, 820);

    // Delicate decorative box around drop cap
    ctx.strokeStyle = "rgba(142, 40, 29, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(166, 766, 58, 62);

    ctx.fillStyle = "#362012";
    ctx.font = '22.5px Georgia, "Times New Roman", serif';
    drawWrapText(ctx, rest, 174, 788, 686, 31, 66, 2);
  } else {
    ctx.fillStyle = "#362012";
    ctx.font = '22.5px Georgia, "Times New Roman", serif';
    drawWrapText(ctx, excerpt, 142, 788, 690, 31, 28, 1);
  }

  return finalizeTexture(canvas);
}

// ── 3. Hand-Cut Russian Vytynanka Open-Air Kirigami Layers ───────────────────

// Act I Left: Hand-Cut Orthodox Monastery Arch with Kokoshnik Crown & Lancet Tracery
export function createMonasteryArchTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 960);
  const ivoryGrad = drawPaperBaseGradient(ctx, 1024, 960, "ivory");

  // Outer carved Russian ogee arch body
  ctx.fillStyle = ivoryGrad;
  ctx.beginPath();
  ctx.moveTo(86, 960);
  ctx.lineTo(86, 510);
  ctx.bezierCurveTo(86, 250, 294, 134, 512, 72);
  ctx.bezierCurveTo(730, 134, 938, 250, 938, 510);
  ctx.lineTo(938, 960);
  ctx.closePath();
  ctx.fill();

  // Layered Russian kokoshnik ogee gables along upper shoulders & crest (NO gear circles!)
  const kokoshniks: [number, number, number, number][] = [
    [224, 342, 138, 86],
    [800, 342, 138, 86],
    [340, 224, 152, 92],
    [684, 224, 152, 92],
    [512, 166, 210, 124],
  ];
  for (const [kx, ky, kw, kh] of kokoshniks) {
    drawKokoshnikCrest(ctx, kx, ky, kw, kh, ivoryGrad, "#d1a04a");
  }

  // Subtle exterior stepped pilaster bases on outer piers
  ctx.fillStyle = "#e3caa0";
  ctx.fillRect(72, 916, 174, 44);
  ctx.fillRect(778, 916, 174, 44);

  // Punch wide open-air central ogee archway so Zossima & beeswax candle glow cleanly through
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(238, 960);
  ctx.lineTo(238, 558);
  ctx.bezierCurveTo(238, 342, 368, 256, 512, 232);
  ctx.bezierCurveTo(656, 256, 786, 342, 786, 558);
  ctx.lineTo(786, 960);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Authentic Russian vytynanka trefoils & diamond fretwork around the upper arch ring
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const ang = Math.PI + t * Math.PI;
    if (Math.abs(t - 0.5) < 0.08) continue; // Keep space for Orthodox Cross medallion
    const cx = 512 + Math.cos(ang) * 356;
    const cy = 548 + Math.sin(ang) * 348;
    if (cy < 870) {
      if (i % 2 === 0) {
        punchTrefoilArch(ctx, cx, cy, 22, ang + Math.PI / 2);
      } else {
        punchDiamondFretwork(ctx, cx, cy, 15, 26, ang + Math.PI / 2);
      }
    }
  }

  // Tall pointed Orthodox lancet windows & carved diamond panels on left & right piers
  for (const px of [162, 862]) {
    punchLancetWindow(ctx, px, 640, 44, 108);
    punchDiamondFretwork(ctx, px, 744, 18, 26, 0);
    punchLancetWindow(ctx, px, 842, 44, 96);
  }

  // Tactile handmade cotton paper grain over the carved ivory stock
  applyHandmadePaperGrain(ctx, 1024, 960, { fiberCount: 780 });

  // Double gilt filigree borders & cut-edge depth shadow along inner archway
  ctx.strokeStyle = "rgba(92, 56, 22, 0.45)";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(240, 956);
  ctx.lineTo(240, 558);
  ctx.bezierCurveTo(240, 344, 370, 258, 512, 234);
  ctx.bezierCurveTo(654, 258, 784, 344, 784, 558);
  ctx.lineTo(784, 956);
  ctx.stroke();

  ctx.strokeStyle = "#d4a44e";
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Ornate gilded Russian Orthodox Cross medallion at the kokoshnik apex
  ctx.fillStyle = "#4d2f16";
  ctx.beginPath();
  ctx.arc(512, 148, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e8be6a";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 232, 168, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(512, 148, 42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#fce09c";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(512, 110);
  ctx.lineTo(512, 186);
  ctx.moveTo(496, 124);
  ctx.lineTo(528, 124);
  ctx.moveTo(486, 143);
  ctx.lineTo(538, 143);
  ctx.moveTo(494, 174);
  ctx.lineTo(530, 164);
  ctx.stroke();

  return finalizeTexture(canvas);
}

// Act I Left Back: Layered Gilded Russian Orthodox Onion-Dome Cathedral Skyline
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
    const ivoryGrad = drawPaperBaseGradient(ctx, 1024, 960, "ivory");

    // Ivory paper cathedral tower body with subtle edge shading
    ctx.fillStyle = ivoryGrad;
    ctx.fillRect(cx - w / 2, baseY - h, w, h);

    // Vertical recessed pilaster relief lines
    ctx.strokeStyle = "rgba(138, 96, 48, 0.34)";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - w / 2 + 8, baseY - h + 14, w - 16, h - 18);

    // Gilded cornice bands
    ctx.fillStyle = "#cfa04d";
    ctx.fillRect(cx - w / 2 - 6, baseY - h, w + 12, 9);
    ctx.fillRect(cx - w / 2 - 4, baseY - h * 0.56, w + 8, 7);

    // Kokoshnik collar crowning tower before drum
    const collarCount = 3;
    const cw = w / collarCount;
    for (let k = 0; k < collarCount; k++) {
      const kx = cx - w / 2 + cw * (k + 0.5);
      drawKokoshnikCrest(ctx, kx, baseY - h + 4, cw * 1.04, 34, ivoryGrad, "#caa052");
    }

    // Slotted drum neck
    const neckW = domeR * 1.08;
    const neckH = domeR * 0.88;
    ctx.fillStyle = "#f2e2c4";
    ctx.fillRect(cx - neckW / 2, baseY - h - neckH, neckW, neckH);
    ctx.strokeStyle = "rgba(132, 90, 44, 0.4)";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(cx - neckW / 2, baseY - h - neckH, neckW, neckH);

    // Delicate narrow lancet drum slits
    for (const dx of [-neckW * 0.24, 0, neckW * 0.24]) {
      punchLancetWindow(ctx, cx + dx, baseY - h - neckH * 0.48, 9, neckH * 0.52);
    }

    // Onion dome with hand-gilded faceted ribs
    const domeBaseY = baseY - h - neckH;
    const domeGrad = ctx.createRadialGradient(
      cx - domeR * 0.28,
      domeBaseY - domeR * 0.72,
      domeR * 0.08,
      cx,
      domeBaseY - domeR * 0.42,
      domeR * 1.25
    );
    if (goldDome) {
      domeGrad.addColorStop(0, "#fff2ba");
      domeGrad.addColorStop(0.45, "#dfac48");
      domeGrad.addColorStop(1, "#8d5b1a");
    } else {
      domeGrad.addColorStop(0, "#faf1e0");
      domeGrad.addColorStop(0.6, "#dfc394");
      domeGrad.addColorStop(1, "#a6824d");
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

    // Fine vertical rib lines on onion dome
    ctx.strokeStyle = "rgba(96, 58, 16, 0.3)";
    ctx.lineWidth = 1.5;
    for (const rf of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.moveTo(cx + rf * neckW * 0.42, domeBaseY);
      ctx.quadraticCurveTo(
        cx + rf * domeR * 1.15,
        domeBaseY - domeR * 0.9,
        cx,
        domeBaseY - domeR * 1.95
      );
      ctx.stroke();
    }

    // Tall golden spire & Orthodox cross
    const topY = domeBaseY - domeR * 1.95;
    ctx.strokeStyle = "#ecc266";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx, topY - 56);
    ctx.moveTo(cx - 14, topY - 38);
    ctx.lineTo(cx + 14, topY - 38);
    ctx.moveTo(cx - 9, topY - 22);
    ctx.lineTo(cx + 9, topY - 26);
    ctx.stroke();

    // Pointed Orthodox lancet bell-tower windows (NO oval polka dots!)
    for (let wy = baseY - h + 68; wy < baseY - 125; wy += 108) {
      punchLancetWindow(ctx, cx, wy, w * 0.34, 62);
    }
  };

  drawTower(250, 960, 142, 420, 56, false);
  drawTower(775, 960, 150, 470, 62, true);
  drawTower(390, 960, 165, 510, 66, true);
  drawTower(635, 960, 165, 510, 66, true);
  drawTower(512, 960, 212, 595, 86, true);

  applyHandmadePaperGrain(ctx, 1024, 960, { fiberCount: 700 });
  return finalizeTexture(canvas);
}

// Hand-Cut Weeping Russian Birch Trees (Beryozka — sinuous trunks + drooping boughs, NO L-system!)
export function createBirchTreeLayerTexture(
  snowy = false
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(768, 960);

  const barkMain = snowy ? "#ece6da" : "#f3e3c3";
  const barkShadow = snowy ? "#cfc5b4" : "#d8be90";
  const lenticel = snowy
    ? "rgba(84, 92, 112, 0.38)"
    : "rgba(92, 60, 32, 0.38)";
  const foliage = snowy ? "#f5f2ea" : "#f5e6c8";

  const drawWeepingBirch = (
    baseX: number,
    baseY: number,
    height: number,
    lean: number,
    trunkW: number,
    seed: number
  ) => {
    const topX = baseX + lean;
    const topY = baseY - height;
    const cp1x = baseX - lean * 0.45;
    const cp1y = baseY - height * 0.36;
    const cp2x = baseX + lean * 1.15;
    const cp2y = baseY - height * 0.74;

    const ptAt = (t: number) => {
      const mt = 1 - t;
      const x =
        mt * mt * mt * baseX +
        3 * mt * mt * t * cp1x +
        3 * mt * t * t * cp2x +
        t * t * t * topX;
      const y =
        mt * mt * mt * baseY +
        3 * mt * mt * t * cp1y +
        3 * mt * t * t * cp2y +
        t * t * t * topY;
      return { x, y };
    };

    // Tapered organic curved birch trunk
    ctx.fillStyle = barkMain;
    ctx.beginPath();
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = ptAt(t);
      const half = trunkW * 0.5 * (1 - t * 0.76);
      if (i === 0) ctx.moveTo(p.x - half, p.y);
      else ctx.lineTo(p.x - half, p.y);
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const p = ptAt(t);
      const half = trunkW * 0.5 * (1 - t * 0.76);
      ctx.lineTo(p.x + half, p.y);
    }
    ctx.closePath();
    ctx.fill();

    // Subtle shadowed right side of trunk
    ctx.strokeStyle = barkShadow;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Natural irregular birch bark lenticels (horizontal dark markings)
    ctx.strokeStyle = lenticel;
    for (let i = 1; i < 16; i++) {
      const t = 0.06 + (i / 17) * 0.82;
      const p = ptAt(t);
      const half = trunkW * 0.44 * (1 - t * 0.72);
      const jitter = (hash01(seed + i * 7.3) - 0.5) * half * 0.5;
      ctx.lineWidth = 1.6 + hash01(seed + i * 3.1) * 1.8;
      ctx.beginPath();
      ctx.moveTo(p.x - half * 0.7 + jitter, p.y);
      ctx.lineTo(p.x + half * 0.75 + jitter, p.y + (hash01(seed + i) - 0.5) * 2);
      ctx.stroke();
    }

    // Asymmetric arching boughs with delicate drooping weeping twigs & hand-cut paper leaves
    const boughCount = 9;
    for (let b = 0; b < boughCount; b++) {
      const t = 0.38 + (b / (boughCount - 1)) * 0.58;
      const origin = ptAt(t);
      const side = b % 2 === 0 ? -1 : 1;
      const spread = (95 + hash01(seed + b * 11.7) * 105) * (1.15 - t * 0.45);
      const archRise = 36 + hash01(seed + b * 5.3) * 48;
      const endX = origin.x + side * spread;
      const endY = origin.y - archRise + 42 + hash01(seed + b * 17.9) * 35;

      ctx.strokeStyle = barkMain;
      ctx.lineWidth = Math.max(2.6, trunkW * 0.28 * (1 - t * 0.45));
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.quadraticCurveTo(
        origin.x + side * spread * 0.52,
        origin.y - archRise,
        endX,
        endY
      );
      ctx.stroke();

      // Delicate weeping hanging birch twigs (signature Russian beryozka silhouette!)
      const twigCount = 3 + (b % 3);
      for (let tw = 0; tw < twigCount; tw++) {
        const u = 0.35 + (tw / Math.max(1, twigCount - 1)) * 0.65;
        const mu = 1 - u;
        const cpx = origin.x + side * spread * 0.52;
        const cpy = origin.y - archRise;
        const tx = mu * mu * origin.x + 2 * mu * u * cpx + u * u * endX;
        const ty = mu * mu * origin.y + 2 * mu * u * cpy + u * u * endY;
        const dropLen = 48 + hash01(seed + b * 31 + tw * 13) * 74;
        const sway = side * (8 + hash01(seed + b * 19 + tw * 7) * 16);

        ctx.strokeStyle = barkMain;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(tx + sway * 0.4, ty + dropLen * 0.55, tx + sway, ty + dropLen);
        ctx.stroke();

        // Pointed paper-cut birch leaf teardrops along the drooping twig
        ctx.fillStyle = foliage;
        for (let lf = 1; lf <= 4; lf++) {
          const lt = lf / 4.3;
          const lx = tx + sway * lt;
          const ly = ty + dropLen * lt;
          const lSide = lf % 2 === 0 ? 1 : -1;
          ctx.save();
          ctx.translate(lx + lSide * 5, ly);
          ctx.rotate(lSide * 0.55 + 0.35);
          ctx.beginPath();
          ctx.moveTo(0, -8);
          ctx.quadraticCurveTo(6, -1, 0, 8);
          ctx.quadraticCurveTo(-6, -1, 0, -8);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }
  };

  drawWeepingBirch(215, 956, 730, -34, 30, 11);
  drawWeepingBirch(545, 956, 650, 42, 24, 37);

  applyHandmadePaperGrain(ctx, 768, 960, { fiberCount: 420 });
  return finalizeTexture(canvas);
}

// Act I Left Front: Delicate Filigree Paper-Cut Horse-Drawn Carriage (Fyodor)
export function createFiligreeCarriageTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 512);

  const ink = "#2b190f";
  const gold = "#d9a952";

  ctx.fillStyle = ink;
  ctx.strokeStyle = gold;

  // Coach cabin
  ctx.beginPath();
  ctx.moveTo(155, 360);
  ctx.quadraticCurveTo(130, 240, 175, 165);
  ctx.lineTo(395, 165);
  ctx.quadraticCurveTo(435, 240, 412, 360);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.stroke();

  // Ornate curved coach roof
  ctx.beginPath();
  ctx.moveTo(155, 168);
  ctx.quadraticCurveTo(285, 128, 415, 168);
  ctx.lineTo(400, 180);
  ctx.lineTo(170, 180);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pointed arched carriage window cutout
  punchLancetWindow(ctx, 285, 248, 108, 92, gold, "rgba(18, 9, 4, 0.7)");

  // Coachman box & driver silhouette
  ctx.fillStyle = ink;
  ctx.fillRect(410, 220, 74, 90);
  ctx.beginPath();
  ctx.arc(448, 178, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(434, 146, 28, 22);
  ctx.fillRect(426, 164, 44, 5);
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
    ctx.beginPath();
    ctx.ellipse(ox, oy, 78, 36, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ox + 50, oy - 12);
    ctx.quadraticCurveTo(ox + 92, oy - 78, ox + 118, oy - 84);
    ctx.lineTo(ox + 148, oy - 62);
    ctx.lineTo(ox + 136, oy - 48);
    ctx.lineTo(ox + 106, oy - 54);
    ctx.lineTo(ox + 80, oy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = shade;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(ox - 74, oy - 6);
    ctx.quadraticCurveTo(ox - 108, oy + 18, ox - 92, oy + 72);
    ctx.stroke();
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
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(465, 200);
    ctx.quadraticCurveTo(ox + 20, oy - 35, ox + 112, oy - 72);
    ctx.stroke();
  };

  drawHorse(735, 326, "#412617");
  drawHorse(685, 344, ink);

  applyHandmadePaperGrain(ctx, 1024, 512, { fiberCount: 360, darkStock: true });
  return finalizeTexture(canvas);
}

// Act I Right: Shared Carved Open-Air "THE METROPOLIS TAVERN" Archway (Rezba Fretwork, NO Filmstrip Ovals!)
export function createMetropolisTavernArchTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1152, 860);

  ctx.fillStyle = drawPaperBaseGradient(ctx, 1152, 860, "warm-wood");
  ctx.beginPath();
  ctx.moveTo(42, 860);
  ctx.lineTo(42, 266);
  ctx.bezierCurveTo(42, 126, 260, 68, 576, 52);
  ctx.bezierCurveTo(892, 68, 1110, 126, 1110, 266);
  ctx.lineTo(1110, 860);
  ctx.closePath();
  ctx.fill();

  // Wide open-air proscenium arch opening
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

  // Carved Russian rezba diamond fretwork & trefoils along upper spandrels
  for (const sx of [162, 236, 314, 838, 916, 990]) {
    const sy = 152 + Math.pow((sx - 576) / 475, 2) * 84;
    if (sx === 236 || sx === 916) {
      punchTrefoilArch(ctx, sx, sy, 20, 0, "rgba(232, 184, 96, 0.72)", "rgba(24, 12, 5, 0.6)");
    } else {
      punchDiamondFretwork(ctx, sx, sy, 22, 15, 0, "rgba(232, 184, 96, 0.72)", "rgba(24, 12, 5, 0.6)");
    }
  }

  // Tall pointed lancets & diamond fretwork down the piers (ZERO 35mm filmstrip ovals!)
  for (const px of [86, 1066]) {
    punchLancetWindow(ctx, px, 412, 34, 118, "rgba(232, 184, 96, 0.66)", "rgba(22, 11, 5, 0.62)");
    punchDiamondFretwork(ctx, px, 526, 18, 28, 0, "rgba(232, 184, 96, 0.66)", "rgba(22, 11, 5, 0.62)");
    punchLancetWindow(ctx, px, 646, 34, 118, "rgba(232, 184, 96, 0.66)", "rgba(22, 11, 5, 0.62)");
    punchDiamondFretwork(ctx, px, 762, 18, 26, 0, "rgba(232, 184, 96, 0.66)", "rgba(22, 11, 5, 0.62)");
  }

  applyHandmadePaperGrain(ctx, 1152, 860, { fiberCount: 680, darkStock: true });

  // Warm gold double-trim around inner proscenium arch
  ctx.strokeStyle = "#d9a752";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(134, 856);
  ctx.lineTo(134, 340);
  ctx.bezierCurveTo(134, 242, 312, 214, 576, 214);
  ctx.bezierCurveTo(840, 214, 1018, 242, 1018, 340);
  ctx.lineTo(1018, 856);
  ctx.stroke();

  // Ornate central carved signboard plaque: "THE METROPOLIS TAVERN"
  ctx.fillStyle = "#211109";
  ctx.strokeStyle = "#dfae5c";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(408, 94, 336, 134, 8);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(235, 194, 110, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(418, 104, 316, 114);

  ctx.fillStyle = "#f5d792";
  ctx.textAlign = "center";
  ctx.font = '600 20px Georgia, "Times New Roman", serif';
  ctx.fillText("THE", 576, 138);
  ctx.font = '700 31px Georgia, "Times New Roman", serif';
  ctx.fillText("METROPOLIS", 576, 174);
  ctx.font = '600 23px Georgia, "Times New Roman", serif';
  ctx.fillText("TAVERN", 576, 204);

  return finalizeTexture(canvas);
}

// Act I Right Back: Bespoke Candlelit Tavern Interior (Leaded Mullion Windows + Chandelier, ZERO Bowling-Pin Patrons!)
export function createTavernBackdropTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 720);

  // Warm amber candlelit glass & timber glow
  const glow = ctx.createRadialGradient(512, 360, 35, 512, 360, 520);
  glow.addColorStop(0, "rgba(255, 208, 118, 0.94)");
  glow.addColorStop(0.55, "rgba(210, 138, 54, 0.88)");
  glow.addColorStop(1, "rgba(92, 48, 20, 0.94)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 720);

  // Contour upper arch edge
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

  // Four leaded arched mullion tavern windows with diamond panes
  for (let i = 0; i < 4; i++) {
    const wx = 148 + i * 242;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(wx - 74, 486);
    ctx.lineTo(wx - 74, 224);
    ctx.arc(wx, 224, 74, Math.PI, 0);
    ctx.lineTo(wx + 74, 486);
    ctx.closePath();
    ctx.clip();

    // Warm leaded diamond lattice mullions
    ctx.strokeStyle = "rgba(86, 44, 16, 0.42)";
    ctx.lineWidth = 2.5;
    for (let d = -240; d < 320; d += 34) {
      ctx.beginPath();
      ctx.moveTo(wx - 90, 200 + d);
      ctx.lineTo(wx + 90, 380 + d);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx + 90, 200 + d);
      ctx.lineTo(wx - 90, 380 + d);
      ctx.stroke();
    }
    ctx.restore();

    // Heavy timber arch casing
    ctx.strokeStyle = "rgba(74, 38, 15, 0.78)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(wx - 74, 486);
    ctx.lineTo(wx - 74, 224);
    ctx.arc(wx, 224, 74, Math.PI, 0);
    ctx.lineTo(wx + 74, 486);
    ctx.stroke();
  }

  // Carved dark walnut wainscoting panels across lower wall
  ctx.fillStyle = "rgba(58, 30, 13, 0.86)";
  ctx.fillRect(0, 486, 1024, 234);
  ctx.strokeStyle = "rgba(186, 134, 64, 0.32)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 492);
  ctx.lineTo(1024, 492);
  ctx.stroke();
  for (let p = 0; p < 6; p++) {
    ctx.strokeStyle = "rgba(28, 13, 5, 0.65)";
    ctx.lineWidth = 4;
    ctx.strokeRect(36 + p * 164, 514, 132, 166);
    ctx.strokeStyle = "rgba(176, 126, 58, 0.2)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(46 + p * 164, 524, 112, 146);
  }

  // Hanging wrought-brass tavern chandelier with glowing tapers
  ctx.strokeStyle = "#3f200d";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(512, 34);
  ctx.lineTo(512, 174);
  ctx.moveTo(396, 166);
  ctx.quadraticCurveTo(512, 210, 628, 166);
  ctx.stroke();
  for (const lx of [396, 454, 512, 570, 628]) {
    ctx.fillStyle = "#f4e6c6";
    ctx.fillRect(lx - 3, 142, 6, 20);
    const tg = ctx.createRadialGradient(lx, 134, 1, lx, 134, 18);
    tg.addColorStop(0, "rgba(255, 250, 214, 0.98)");
    tg.addColorStop(0.45, "rgba(255, 186, 74, 0.5)");
    tg.addColorStop(1, "rgba(255, 160, 50, 0)");
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.arc(lx, 134, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  applyHandmadePaperGrain(ctx, 1024, 720, { fiberCount: 520, darkStock: true });
  return finalizeTexture(canvas);
}

// Act II Right Back: Bespoke Starlit Mokroe Wooden Veranda & Hanging Paper Lanterns
export function createMokroeBackdropTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 720);

  // Deep indigo starlit night sky blending down into warm golden feast glow
  const sky = ctx.createLinearGradient(0, 30, 0, 680);
  sky.addColorStop(0, "rgba(22, 26, 48, 0.96)");
  sky.addColorStop(0.42, "rgba(42, 36, 56, 0.92)");
  sky.addColorStop(0.76, "rgba(156, 92, 38, 0.9)");
  sky.addColorStop(1, "rgba(74, 36, 16, 0.96)");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 720);

  // Contour gable silhouette top
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(1024, 0);
  ctx.lineTo(1024, 215);
  ctx.lineTo(512, 34);
  ctx.lineTo(0, 215);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Scattered hand-pricked silver-gold night stars
  for (let i = 0; i < 42; i++) {
    const sx = 64 + hash01(i * 19.7) * 896;
    const sy = 96 + hash01(i * 7.3) * 240;
    const sr = 1.2 + hash01(i * 3.9) * 2.4;
    ctx.fillStyle = `rgba(255, 238, 194, ${0.42 + hash01(i * 11.1) * 0.5})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant silhouetted birch grove along the veranda horizon
  ctx.strokeStyle = "rgba(28, 22, 30, 0.65)";
  for (let i = 0; i < 11; i++) {
    const bx = 78 + i * 88 + (hash01(i * 5.3) - 0.5) * 28;
    ctx.lineWidth = 7 + (i % 3) * 3;
    ctx.beginPath();
    ctx.moveTo(bx, 520);
    ctx.quadraticCurveTo(bx + (i % 2 === 0 ? 12 : -12), 360, bx + (i % 2 === 0 ? -8 : 10), 210);
    ctx.stroke();
  }

  // Warm hanging paper lanterns reflected over the veranda
  for (const [lx, ly] of [
    [220, 278],
    [370, 304],
    [512, 268],
    [654, 304],
    [804, 278],
  ] as [number, number][]) {
    const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, 68);
    lg.addColorStop(0, "rgba(255, 240, 178, 0.92)");
    lg.addColorStop(0.45, "rgba(255, 166, 62, 0.42)");
    lg.addColorStop(1, "rgba(255, 130, 40, 0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe08e";
    ctx.beginPath();
    ctx.ellipse(lx, ly, 11, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Carved Russian wooden veranda balustrade across lower third
  ctx.fillStyle = "rgba(44, 22, 11, 0.9)";
  ctx.fillRect(0, 486, 1024, 22);
  ctx.fillRect(0, 620, 1024, 100);
  for (let x = 28; x < 1000; x += 48) {
    ctx.fillRect(x, 508, 18, 112);
    ctx.strokeStyle = "rgba(218, 168, 86, 0.25)";
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x + 3, 514, 12, 100);
  }

  applyHandmadePaperGrain(ctx, 1024, 720, { fiberCount: 520, darkStock: true });
  return finalizeTexture(canvas);
}

// Act IV Spanning Back: Bespoke Neoclassical Courtroom Clerestory Windows & Crimson Judicial Canopy (ZERO Tavern Patrons!)
export function createCourtroomBackdropTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1440, 720);

  // Warm-parchment & deep-walnut neoclassical courtroom interior wash
  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  bg.addColorStop(0, "#3a291c");
  bg.addColorStop(0.48, "#563b24");
  bg.addColorStop(1, "#2a190e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1440, 720);

  // Contour classical roofline
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(1440, 0);
  ctx.lineTo(1440, 118);
  ctx.lineTo(980, 118);
  ctx.lineTo(720, 18);
  ctx.lineTo(460, 118);
  ctx.lineTo(0, 118);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Tall neoclassical arched clerestory windows on left & right galleries with crisp wintry light
  const winXs = [190, 380, 1060, 1250];
  for (const wx of winXs) {
    const wg = ctx.createLinearGradient(wx, 140, wx, 490);
    wg.addColorStop(0, "rgba(246, 232, 198, 0.88)");
    wg.addColorStop(0.65, "rgba(224, 196, 142, 0.72)");
    wg.addColorStop(1, "rgba(154, 112, 62, 0.5)");
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(wx - 58, 488);
    ctx.lineTo(wx - 58, 222);
    ctx.arc(wx, 222, 58, Math.PI, 0);
    ctx.lineTo(wx + 58, 488);
    ctx.closePath();
    ctx.fill();

    // Window mullions
    ctx.strokeStyle = "rgba(66, 42, 22, 0.72)";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx, 164);
    ctx.lineTo(wx, 488);
    ctx.moveTo(wx - 58, 286);
    ctx.lineTo(wx + 58, 286);
    ctx.moveTo(wx - 58, 384);
    ctx.lineTo(wx + 58, 384);
    ctx.stroke();

    // Diagonal winter light shaft slanting into the courtroom
    const shaft = ctx.createLinearGradient(wx, 180, wx + 130, 620);
    shaft.addColorStop(0, "rgba(255, 240, 200, 0.22)");
    shaft.addColorStop(1, "rgba(255, 220, 150, 0)");
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(wx - 48, 220);
    ctx.lineTo(wx + 48, 220);
    ctx.lineTo(wx + 190, 640);
    ctx.lineTo(wx + 60, 640);
    ctx.closePath();
    ctx.fill();
  }

  // Draped crimson-sepia judicial canopy behind the central bay
  const canopyGrad = ctx.createLinearGradient(520, 110, 920, 520);
  canopyGrad.addColorStop(0, "#5c1b18");
  canopyGrad.addColorStop(0.5, "#74231e");
  canopyGrad.addColorStop(1, "#3b110f");
  ctx.fillStyle = canopyGrad;
  ctx.fillRect(528, 126, 384, 376);

  // Subtle vertical drapery folds
  for (let f = 0; f < 10; f++) {
    const fx = 546 + f * 38;
    ctx.strokeStyle = f % 2 === 0 ? "rgba(24, 6, 5, 0.42)" : "rgba(220, 162, 92, 0.14)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(fx, 130);
    ctx.lineTo(fx, 496);
    ctx.stroke();
  }
  // Gilt valance trim on judicial canopy
  ctx.strokeStyle = "#d9a952";
  ctx.lineWidth = 4;
  ctx.strokeRect(536, 134, 368, 360);

  // Fluted pilaster gallery & dark oak courtroom paneling below
  ctx.fillStyle = "rgba(42, 24, 13, 0.9)";
  ctx.fillRect(0, 494, 1440, 226);
  ctx.strokeStyle = "rgba(208, 162, 84, 0.36)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 498);
  ctx.lineTo(1440, 498);
  ctx.stroke();
  for (let p = 0; p < 9; p++) {
    ctx.strokeStyle = "rgba(20, 10, 5, 0.65)";
    ctx.lineWidth = 4;
    ctx.strokeRect(24 + p * 156, 520, 128, 164);
  }

  applyHandmadePaperGrain(ctx, 1440, 720, { fiberCount: 680, darkStock: true });
  return finalizeTexture(canvas);
}

// Act II Left: Starlit Monastery Garden Arch (Alyosha — Trefoils & Star Cutouts, NO Drill Holes!)
export function createStarlitGardenArchTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 960);

  ctx.fillStyle = drawPaperBaseGradient(ctx, 1024, 960, "ivory");
  ctx.beginPath();
  ctx.moveTo(94, 960);
  ctx.lineTo(94, 480);
  ctx.bezierCurveTo(94, 200, 295, 88, 512, 62);
  ctx.bezierCurveTo(729, 88, 930, 200, 930, 480);
  ctx.lineTo(930, 960);
  ctx.closePath();
  ctx.fill();

  // Wide open-air pointed starlit arch cutout
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(232, 960);
  ctx.lineTo(232, 530);
  ctx.bezierCurveTo(232, 315, 360, 232, 512, 220);
  ctx.bezierCurveTo(664, 232, 792, 315, 792, 530);
  ctx.lineTo(792, 960);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Alternating trefoils and carved diamond stars around the arch crown
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const ang = Math.PI + t * Math.PI;
    if (Math.abs(t - 0.5) < 0.08) continue;
    const cx = 512 + Math.cos(ang) * 356;
    const cy = 508 + Math.sin(ang) * 342;
    if (i % 2 === 0) {
      punchDiamondFretwork(ctx, cx, cy, 14, 24, ang + Math.PI / 2);
    } else {
      punchTrefoilArch(ctx, cx, cy, 20, ang + Math.PI / 2);
    }
  }

  // Pointed lancets on lower piers
  for (const px of [162, 862]) {
    punchLancetWindow(ctx, px, 640, 40, 102);
    punchLancetWindow(ctx, px, 818, 40, 102);
  }

  applyHandmadePaperGrain(ctx, 1024, 960, { fiberCount: 700 });

  // Gilded crescent moon & engraved 8-pointed stars at top center
  ctx.fillStyle = "#e6bc66";
  ctx.beginPath();
  ctx.arc(512, 144, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#efe0be";
  ctx.beginPath();
  ctx.arc(526, 138, 28, 0, Math.PI * 2);
  ctx.fill();

  const starPts = [
    [392, 174, 13],
    [632, 174, 13],
    [304, 245, 11],
    [720, 245, 11],
  ];
  ctx.fillStyle = "#d9a94c";
  for (const [sx, sy, sr] of starPts) {
    ctx.beginPath();
    ctx.moveTo(sx, sy - sr);
    ctx.lineTo(sx + sr * 0.25, sy - sr * 0.25);
    ctx.lineTo(sx + sr, sy);
    ctx.lineTo(sx + sr * 0.25, sy + sr * 0.25);
    ctx.lineTo(sx, sy + sr);
    ctx.lineTo(sx - sr * 0.25, sy + sr * 0.25);
    ctx.lineTo(sx - sr, sy);
    ctx.lineTo(sx - sr * 0.25, sy - sr * 0.25);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = "#d2a24e";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(234, 956);
  ctx.lineTo(234, 530);
  ctx.bezierCurveTo(234, 316, 362, 234, 512, 222);
  ctx.bezierCurveTo(662, 234, 790, 316, 790, 530);
  ctx.lineTo(790, 956);
  ctx.stroke();

  return finalizeTexture(canvas);
}

// Act II Right: Shared Open-Air Mokroe Banquet Pavilion Arch (Carved Rezba Gable Diamonds)
export function createMokroePavilionArchTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1152, 860);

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
  ctx.beginPath();
  ctx.moveTo(128, 860);
  ctx.lineTo(128, 320);
  ctx.quadraticCurveTo(334, 210, 540, 320);
  ctx.lineTo(540, 860);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(612, 860);
  ctx.lineTo(612, 320);
  ctx.quadraticCurveTo(818, 210, 1024, 320);
  ctx.lineTo(1024, 860);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Carved Russian rezba diamond fretwork along gable rafters (NO circles!)
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8;
    const lx = 114 + t * 395;
    const ly = 234 - t * 130;
    punchDiamondFretwork(ctx, lx, ly, 16, 12, -0.34, "rgba(235, 188, 102, 0.72)", "rgba(20, 10, 4, 0.6)");
    const rx = 1038 - t * 395;
    punchDiamondFretwork(ctx, rx, ly, 16, 12, 0.34, "rgba(235, 188, 102, 0.72)", "rgba(20, 10, 4, 0.6)");
  }

  // Slender lancets on outer & center veranda posts
  for (const px of [84, 576, 1068]) {
    punchLancetWindow(ctx, px, 455, 28, 110, "rgba(232, 184, 96, 0.62)", "rgba(20, 10, 4, 0.6)");
    punchLancetWindow(ctx, px, 685, 28, 110, "rgba(232, 184, 96, 0.62)", "rgba(20, 10, 4, 0.6)");
  }

  applyHandmadePaperGrain(ctx, 1152, 860, { fiberCount: 680, darkStock: true });

  // Hanging glowing paper lantern garlands across both bays
  const drawGarland = (x1: number, x2: number, y: number) => {
    ctx.strokeStyle = "#d9a952";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.quadraticCurveTo((x1 + x2) / 2, y + 60, x2, y);
    ctx.stroke();

    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      const lx = x1 + (x2 - x1) * t;
      const ly = y + Math.sin(t * Math.PI) * 54 + 16;
      const lg = ctx.createRadialGradient(lx, ly, 3, lx, ly, 24);
      lg.addColorStop(0, "#fff8cf");
      lg.addColorStop(0.55, "#ffb444");
      lg.addColorStop(1, "rgba(255, 140, 40, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe396";
      ctx.beginPath();
      ctx.ellipse(lx, ly, 10, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawGarland(130, 540, 315);
  drawGarland(612, 1022, 315);

  // Carved gable plaque: MOKROE
  ctx.fillStyle = "#221109";
  ctx.strokeStyle = "#e0b35e";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(458, 126, 236, 74, 8);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(235, 194, 110, 0.45)";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(468, 136, 216, 54);
  ctx.fillStyle = "#f7dc9b";
  ctx.textAlign = "center";
  ctx.font = '700 27px Georgia, "Times New Roman", serif';
  ctx.fillText("MOKROE", 576, 173);

  return finalizeTexture(canvas);
}

// Act III Left: Hand-Carved Frosted Garret Window Arch (Smerdyakov — Louvered Shutters & Attic Trefoil, NO Doghouse Pills!)
export function createGarretArchTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(896, 896);

  ctx.fillStyle = drawPaperBaseGradient(ctx, 896, 896, "frost");
  // Steep Russian nalichnik carved garret gable with decorative eaves
  ctx.beginPath();
  ctx.moveTo(92, 896);
  ctx.lineTo(92, 294);
  ctx.lineTo(64, 282);
  ctx.lineTo(448, 56);
  ctx.lineTo(832, 282);
  ctx.lineTo(804, 294);
  ctx.lineTo(804, 896);
  ctx.closePath();
  ctx.fill();

  // Wide open garret window bay
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(222, 896);
  ctx.lineTo(222, 355);
  ctx.quadraticCurveTo(448, 204, 674, 355);
  ctx.lineTo(674, 896);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Pointed trefoil rose & carved gable diamonds at peak
  punchTrefoilArch(ctx, 448, 174, 30, 0, "#b48d56", "rgba(92, 72, 52, 0.5)");
  punchDiamondFretwork(ctx, 326, 216, 16, 12, -0.45, "#b48d56", "rgba(92, 72, 52, 0.45)");
  punchDiamondFretwork(ctx, 570, 216, 16, 12, 0.45, "#b48d56", "rgba(92, 72, 52, 0.45)");

  // Traditional carved wooden angled louver slats & corner lancets on side shutters (NO capsule pills!)
  for (const sx of [158, 738]) {
    const dir = sx < 448 ? 1 : -1;
    punchDiamondFretwork(ctx, sx, 344, 18, 26, 0, "#a88552", "rgba(88, 70, 52, 0.48)");
    for (let y = 410; y < 780; y += 38) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.moveTo(sx - 30, y + dir * 5);
      ctx.lineTo(sx + 30, y - dir * 5);
      ctx.lineTo(sx + 30, y + 9 - dir * 5);
      ctx.lineTo(sx - 30, y + 9 + dir * 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "rgba(104, 84, 62, 0.48)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    punchDiamondFretwork(ctx, sx, 834, 18, 24, 0, "#a88552", "rgba(88, 70, 52, 0.48)");
  }

  applyHandmadePaperGrain(ctx, 896, 896, { fiberCount: 620 });

  // Carved sepia-frost inner trim
  ctx.strokeStyle = "#8a6d49";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(222, 892);
  ctx.lineTo(222, 355);
  ctx.quadraticCurveTo(448, 206, 674, 355);
  ctx.lineTo(674, 892);
  ctx.stroke();

  return finalizeTexture(canvas);
}

// Act III Center: Lone Carved Wrought-Iron Gas Streetlamp (Ivan)
export function createStreetlampTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 960);

  const iron = "#1d191b";
  const brass = "#d8ad5c";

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

  const glow = ctx.createRadialGradient(256, 224, 10, 256, 224, 128);
  glow.addColorStop(0, "rgba(255, 244, 194, 0.96)");
  glow.addColorStop(0.4, "rgba(255, 184, 78, 0.62)");
  glow.addColorStop(1, "rgba(255, 150, 48, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(256, 224, 128, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = iron;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(212, 328);
  ctx.lineTo(188, 178);
  ctx.lineTo(324, 178);
  ctx.lineTo(300, 328);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = iron;
  ctx.beginPath();
  ctx.moveTo(176, 178);
  ctx.quadraticCurveTo(256, 108, 336, 178);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(256, 114, 10, 0, Math.PI * 2);
  ctx.fill();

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

// Act III Right: Ornate Gilded Parlor Archway with Antique Mirror Crest (Ivan's Devil — Trefoils & Lancets, NO Drill Holes!)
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

  // Rococo carved diamond & trefoil cutouts (ZERO round holes!)
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7;
    if (Math.abs(t - 0.5) < 0.1) continue;
    const ang = Math.PI + t * Math.PI;
    const cx = 448 + Math.cos(ang) * 304;
    const cy = 408 + Math.sin(ang) * 282;
    if (cy < 820) {
      if (i % 2 === 0) {
        punchDiamondFretwork(ctx, cx, cy, 14, 24, ang + Math.PI / 2, "#e0a64f", "rgba(18, 6, 6, 0.65)");
      } else {
        punchTrefoilArch(ctx, cx, cy, 18, ang + Math.PI / 2, "#e0a64f", "rgba(18, 6, 6, 0.65)");
      }
    }
  }

  for (const px of [144, 752]) {
    punchLancetWindow(ctx, px, 520, 34, 112, "#d8a04c", "rgba(18, 6, 6, 0.65)");
    punchDiamondFretwork(ctx, px, 646, 16, 26, 0, "#d8a04c", "rgba(18, 6, 6, 0.65)");
    punchLancetWindow(ctx, px, 772, 34, 112, "#d8a04c", "rgba(18, 6, 6, 0.65)");
  }

  applyHandmadePaperGrain(ctx, 896, 896, { fiberCount: 620, darkStock: true });

  // Gilded double molding around inner parlor arch
  ctx.strokeStyle = "#dfa34d";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(206, 892);
  ctx.lineTo(206, 385);
  ctx.bezierCurveTo(206, 242, 316, 200, 448, 196);
  ctx.bezierCurveTo(580, 200, 690, 242, 690, 385);
  ctx.lineTo(690, 892);
  ctx.stroke();

  // Antique beveled gilded mirror-crest oval at top with subtle smoky glass sheen
  const mGrad = ctx.createLinearGradient(396, 98, 500, 158);
  mGrad.addColorStop(0, "#4e1e1e");
  mGrad.addColorStop(0.42, "#7e4438");
  mGrad.addColorStop(0.55, "#b38362");
  mGrad.addColorStop(1, "#351212");
  ctx.fillStyle = mGrad;
  ctx.strokeStyle = "#f0c46c";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(448, 128, 56, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  return finalizeTexture(canvas);
}

// Act IV Spanning: Grand Neoclassical Courthouse Colonnade Arch with Scales of Justice
export function createCourthouseColonnadeTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1600, 860);

  ctx.fillStyle = drawPaperBaseGradient(ctx, 1600, 860, "ivory");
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

  // THREE grand open-air colonnade bays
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

  // Crisp classical frieze diamond-and-triglyph fretwork (NO oval holes!)
  for (let x = 136; x <= 1464; x += 72) {
    if (Math.abs(x - 800) > 224) {
      punchDiamondFretwork(ctx, x, 270, 14, 9, 0);
    }
  }

  applyHandmadePaperGrain(ctx, 1600, 860, { fiberCount: 920 });

  // Fluted classical column grooves & capitals
  const colCenters = [92, 560, 1040, 1508];
  for (const cx of colCenters) {
    ctx.strokeStyle = "rgba(150, 110, 54, 0.56)";
    ctx.lineWidth = 2.4;
    for (const dx of [-22, -8, 8, 22]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, 310);
      ctx.lineTo(cx + dx, 842);
      ctx.stroke();
    }
    ctx.fillStyle = "#d5a754";
    ctx.fillRect(cx - 46, 294, 92, 16);
    ctx.fillRect(cx - 48, 836, 96, 18);
  }

  // Entablature cornice rules
  ctx.fillStyle = "#cca04e";
  ctx.fillRect(42, 250, 1516, 11);
  ctx.fillRect(42, 282, 1516, 8);

  // Gilded Pediment Outline + Scales of Justice
  ctx.strokeStyle = "#d1a04a";
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(492, 246);
  ctx.lineTo(800, 74);
  ctx.lineTo(1108, 246);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = "#c0892f";
  ctx.fillStyle = "#e0b156";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(800, 122);
  ctx.lineTo(800, 232);
  ctx.moveTo(772, 232);
  ctx.lineTo(828, 232);
  ctx.moveTo(726, 154);
  ctx.lineTo(874, 154);
  ctx.moveTo(726, 154);
  ctx.lineTo(706, 202);
  ctx.moveTo(726, 154);
  ctx.lineTo(746, 202);
  ctx.moveTo(874, 154);
  ctx.lineTo(854, 202);
  ctx.moveTo(874, 154);
  ctx.lineTo(894, 202);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(726, 202, 22, 0, Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(874, 202, 22, 0, Math.PI);
  ctx.fill();

  // Gold arch trim around all 3 bays
  ctx.strokeStyle = "#d1a04a";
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

// ── 4. Hand-Tinted 19th-Century Mezzotint Cameo Portraits + Connected Scroll Pedestal ──

export function createCameoPortraitTexture(
  avatarUrl: string,
  displayName: string
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 620);
  const texture = finalizeTexture(canvas);

  const renderFrame = (img?: HTMLImageElement) => {
    ctx.clearRect(0, 0, 512, 620);

    // 1. CONTINUOUS Carved Kirigami Cameo Silhouette + Connected Scroll Pedestal (ZERO Floating Air Gap!)
    const paperGrad = ctx.createLinearGradient(0, 24, 0, 616);
    paperGrad.addColorStop(0, "#f7e8c9");
    paperGrad.addColorStop(0.62, "#ebd4a9");
    paperGrad.addColorStop(1, "#cfb07e");
    ctx.fillStyle = paperGrad;

    // Small decorative top laurel ribbon crest
    ctx.beginPath();
    ctx.moveTo(212, 54);
    ctx.quadraticCurveTo(256, 12, 300, 54);
    ctx.closePath();
    ctx.fill();

    // Connected carved acanthus scroll pedestal merging seamlessly into the lower oval (y = 435..614)
    ctx.beginPath();
    ctx.moveTo(186, 446);
    ctx.bezierCurveTo(188, 502, 168, 544, 126, 566);
    ctx.quadraticCurveTo(106, 580, 120, 614);
    ctx.lineTo(392, 614);
    ctx.quadraticCurveTo(406, 580, 386, 566);
    ctx.bezierCurveTo(344, 544, 324, 502, 326, 446);
    ctx.closePath();
    ctx.fill();

    // Main outer oval paper frame (centered at y = 264, extends down to 494 overlapping pedestal!)
    ctx.beginPath();
    ctx.ellipse(256, 264, 210, 230, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle paper grain across frame & connected pedestal
    applyHandmadePaperGrain(ctx, 512, 620, { fiberCount: 380 });

    // Engraved scroll linework & fold-crease shadow along the pedestal
    ctx.strokeStyle = "#b88940";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(132, 608);
    ctx.lineTo(380, 608);
    ctx.moveTo(164, 564);
    ctx.quadraticCurveTo(256, 540, 348, 564);
    ctx.stroke();

    // Delicate side acanthus curls on pedestal
    ctx.strokeStyle = "rgba(136, 92, 40, 0.55)";
    ctx.lineWidth = 2.4;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(256 + dir * 70, 496);
      ctx.bezierCurveTo(
        256 + dir * 92,
        526,
        256 + dir * 116,
        558,
        256 + dir * 96,
        584
      );
      ctx.stroke();
    }

    // Basal book-contact fold crease shadow
    const baseShadow = ctx.createLinearGradient(0, 584, 0, 616);
    baseShadow.addColorStop(0, "rgba(74, 44, 18, 0)");
    baseShadow.addColorStop(1, "rgba(56, 30, 12, 0.34)");
    ctx.fillStyle = baseShadow;
    ctx.fillRect(118, 584, 276, 32);

    // Outer engraved double gold rim
    ctx.strokeStyle = "#c8953e";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(256, 264, 198, 218, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(104, 66, 26, 0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(256, 264, 190, 210, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Inner Hand-Tinted 19th-Century Sepia & Gouache Mezzotint Portrait
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(256, 264, 180, 200, 0, 0, Math.PI * 2);
    ctx.clip();

    // Antique vellum ground inside oval
    const vellumBg = ctx.createRadialGradient(256, 232, 20, 256, 264, 215);
    vellumBg.addColorStop(0, "#ebd7b2");
    vellumBg.addColorStop(0.65, "#c59e6a");
    vellumBg.addColorStop(1, "#5c3b20");
    ctx.fillStyle = vellumBg;
    ctx.fillRect(66, 54, 380, 420);

    if (img && img.naturalWidth > 0) {
      // Deterministic pixel-level sepia-and-gouache duotone harmonization
      // Strips harsh digital neon teal/orange/green backgrounds into an authentic lithograph!
      const pw = 380;
      const ph = 420;
      const off = makeCanvas(pw, ph);
      const octx = off.ctx;
      const scale = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      octx.drawImage(img, (pw - dw) / 2, (ph - dh) / 2 - 4, dw, dh);

      try {
        const imgData = octx.getImageData(0, 0, pw, ph);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          // Perceived luminance with gentle mezzotint S-curve contrast
          let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          lum = Math.max(0, Math.min(1, (lum - 0.5) * 1.12 + 0.5));

          // 3-stop hand-tinted lithograph ramp: #22130a -> #b98c58 -> #f7e9cc
          let sr: number;
          let sg: number;
          let sb: number;
          if (lum < 0.52) {
            const t = lum / 0.52;
            sr = 34 + t * (185 - 34);
            sg = 19 + t * (140 - 19);
            sb = 10 + t * (88 - 10);
          } else {
            const t = (lum - 0.52) / 0.48;
            sr = 185 + t * (247 - 185);
            sg = 140 + t * (233 - 140);
            sb = 88 + t * (204 - 88);
          }

          // Keep ~19% muted original local gouache tint for character recognition
          d[i] = Math.round(sr * 0.81 + r * 0.19);
          d[i + 1] = Math.round(sg * 0.81 + g * 0.19);
          d[i + 2] = Math.round(sb * 0.81 + b * 0.19);
        }
        octx.putImageData(imgData, 0, 0);
      } catch {
        // Fallback if canvas is ever tainted
      }

      ctx.drawImage(off.canvas, 66, 54);

      // Subtle copperplate diagonal cross-hatching lines (engraving print texture)
      ctx.save();
      ctx.strokeStyle = "rgba(44, 24, 10, 0.095)";
      ctx.lineWidth = 1;
      for (let h = -220; h < 660; h += 6) {
        ctx.beginPath();
        ctx.moveTo(66 + h, 54);
        ctx.lineTo(66 + h - 180, 474);
        ctx.stroke();
      }
      ctx.restore();

      // Feathered antique-vellum + deep sepia edge vignette dissolving digital backdrops
      const vig = ctx.createRadialGradient(256, 244, 72, 256, 264, 204);
      vig.addColorStop(0, "rgba(255, 242, 214, 0)");
      vig.addColorStop(0.62, "rgba(188, 144, 88, 0.16)");
      vig.addColorStop(0.84, "rgba(92, 54, 24, 0.54)");
      vig.addColorStop(1, "rgba(38, 20, 9, 0.88)");
      ctx.fillStyle = vig;
      ctx.fillRect(66, 54, 380, 420);
    } else {
      ctx.fillStyle = "#5a391e";
      ctx.textAlign = "center";
      ctx.font = '700 96px Georgia, "Times New Roman", serif';
      ctx.fillText(displayName.charAt(0).toUpperCase(), 256, 298);
    }
    ctx.restore();

    // Crisp inner gold bezel & engraved double-beaded filigree ring
    ctx.strokeStyle = "#ecc574";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(256, 264, 180, 200, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#fae0a2";
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2;
      const bx = 256 + Math.cos(ang) * 190;
      const by = 264 + Math.sin(ang) * 210;
      ctx.beginPath();
      ctx.arc(bx, by, i % 3 === 0 ? 2.8 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Small engraved gold fleuron at top crown of cameo
    ctx.fillStyle = "#dfb25a";
    ctx.beginPath();
    ctx.moveTo(256, 24);
    ctx.lineTo(265, 38);
    ctx.lineTo(256, 50);
    ctx.lineTo(247, 38);
    ctx.closePath();
    ctx.fill();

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

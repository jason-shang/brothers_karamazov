import * as THREE from "three";
import type { ActDefinition, Encounter, InteriorTheme } from "@/lib/storyData";

export type FacadeStyle =
  | "monastery"
  | "carriage"
  | "tavern"
  | "cloister"
  | "mokroe"
  | "cottage"
  | "snowyAlcove"
  | "townhouse"
  | "courthouse";

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to acquire 2D canvas context");
  }
  return { canvas, ctx };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/** Subtle deterministic paper-grain noise so parchment and paper-cut flats feel tactile */
function drawPaperGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  alpha = 0.06
) {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  ctx.save();
  for (let i = 0; i < 1800; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 0.6 + rand() * 1.8;
    const dark = rand() > 0.45;
    ctx.fillStyle = dark
      ? `rgba(42, 26, 14, ${alpha * (0.4 + rand() * 0.8)})`
      : `rgba(255, 250, 235, ${alpha * (0.4 + rand() * 0.6)})`;
    ctx.fillRect(x, y, r, r);
  }
  // Fine horizontal laid-paper ribs
  ctx.strokeStyle = `rgba(92, 68, 42, ${alpha * 0.35})`;
  ctx.lineWidth = 0.7;
  for (let y = 8; y < h; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Fine woodcut hatch lines for antique Russian book illustration feel */
function drawWoodcutHatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  spacing = 8,
  color = "rgba(42, 27, 16, 0.16)"
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let i = -h; i < w + h; i += spacing) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i - h * 0.35, y + h);
    ctx.stroke();
  }
  ctx.restore();
}

/** Antique leather cover texture with embossed gold filigree */
export function createLeatherCoverTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, "#2c130e");
  grad.addColorStop(0.5, "#3a1912");
  grad.addColorStop(1, "#1e0c08");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  drawPaperGrain(ctx, 512, 512, 404, 0.12);

  // Double tooled gold frame
  ctx.strokeStyle = "#b98e46";
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, 468, 468);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(34, 34, 444, 444);

  // Corner fleurons
  const corners = [
    [48, 48],
    [464, 48],
    [48, 464],
    [464, 464],
  ];
  ctx.fillStyle = "#c99f54";
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#e6c67e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.stroke();
  }

  return finalizeTexture(canvas);
}

/** Stacked gilded page edges texture for the book thickness block */
export function createPageEdgeTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 128);
  ctx.fillStyle = "#d9c49a";
  ctx.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? "rgba(120, 88, 44, 0.45)" : "rgba(246, 228, 186, 0.5)";
    ctx.fillRect(0, y, 256, 1.5);
  }
  const sheen = ctx.createLinearGradient(0, 0, 256, 0);
  sheen.addColorStop(0, "rgba(70, 46, 18, 0.35)");
  sheen.addColorStop(0.5, "rgba(255, 226, 152, 0.28)");
  sheen.addColorStop(1, "rgba(70, 46, 18, 0.35)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 256, 128);
  return finalizeTexture(canvas, 2, 1);
}

/** Dark rubbed mahogany table surface texture */
export function createMahoganyDeskTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = "#160b07";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal wood grain streaks
  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * 512;
    ctx.strokeStyle =
      i % 3 === 0 ? "rgba(64, 32, 19, 0.28)" : "rgba(10, 4, 2, 0.35)";
    ctx.lineWidth = 1 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + Math.sin(i) * 5, 340, y - Math.cos(i) * 5, 512, y);
    ctx.stroke();
  }

  // Radial vignette warmth in center
  const rad = ctx.createRadialGradient(256, 256, 40, 256, 256, 310);
  rad.addColorStop(0, "rgba(78, 42, 22, 0.25)");
  rad.addColorStop(1, "rgba(6, 3, 2, 0.85)");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 512, 512);

  return finalizeTexture(canvas);
}

/** High-resolution open parchment page texture tailored to each Act & side */
export function createBookPageTexture(
  side: "left" | "right",
  act: ActDefinition
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 1024);
  const { pageTintHex, pageInkHex, pageAccentHex } = act.atmosphere;

  // Base rag parchment fill
  ctx.fillStyle = pageTintHex;
  ctx.fillRect(0, 0, 1024, 1024);

  // Warm parchment edge aging
  const edgeGrad = ctx.createRadialGradient(512, 512, 220, 512, 512, 720);
  edgeGrad.addColorStop(0, "rgba(255, 250, 240, 0.22)");
  edgeGrad.addColorStop(0.7, "rgba(180, 148, 102, 0.08)");
  edgeGrad.addColorStop(1, "rgba(96, 68, 38, 0.32)");
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  drawPaperGrain(ctx, 1024, 1024, act.index * 97 + (side === "left" ? 11 : 53), 0.07);

  // Subtle gutter shadow along the spine edge
  const gutterGrad =
    side === "left"
      ? ctx.createLinearGradient(880, 0, 1024, 0)
      : ctx.createLinearGradient(144, 0, 0, 0);
  gutterGrad.addColorStop(0, "rgba(35, 20, 10, 0)");
  gutterGrad.addColorStop(0.75, "rgba(35, 20, 10, 0.16)");
  gutterGrad.addColorStop(1, "rgba(22, 12, 6, 0.42)");
  ctx.fillStyle = gutterGrad;
  ctx.fillRect(side === "left" ? 880 : 0, 0, 144, 1024);

  // Double gilt / ink frame border
  const margin = 42;
  ctx.strokeStyle = pageAccentHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(margin, margin, 1024 - margin * 2, 1024 - margin * 2);

  ctx.strokeStyle = pageInkHex;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(margin + 12, margin + 12, 1024 - (margin + 12) * 2, 1024 - (margin + 12) * 2);
  ctx.globalAlpha = 1;

  // Decorative Russian corner brackets
  const drawCorner = (x: number, y: number, sx: number, sy: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.strokeStyle = pageAccentHex;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 28);
    ctx.lineTo(0, 0);
    ctx.lineTo(28, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(10, 10, 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  drawCorner(62, 62, 1, 1);
  drawCorner(962, 62, -1, 1);
  drawCorner(62, 962, 1, -1);
  drawCorner(962, 962, -1, -1);

  // Running literary header
  ctx.fillStyle = pageInkHex;
  ctx.textAlign = "center";
  ctx.font = "600 22px Georgia, serif";
  const headerText =
    side === "left"
      ? `ACT ${act.roman}  ·  ${act.russianTitle.toUpperCase()}`
      : `THE BROTHERS KARAMAZOV  ·  ${act.timePeriod.toUpperCase()}`;
  ctx.fillText(headerText, 512, 95);

  // Ornamental divider rule under header
  ctx.strokeStyle = pageAccentHex;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(190, 112);
  ctx.lineTo(834, 112);
  ctx.stroke();

  // Illustrated ground-plan map printed onto the parchment page
  ctx.save();
  if (act.id === "scene1") {
    // Late summer meadow washes & winding dusty carriage road
    ctx.fillStyle = "rgba(156, 174, 118, 0.17)";
    ctx.beginPath();
    ctx.ellipse(side === "left" ? 420 : 610, 480, 340, 250, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Winding inked carriage road across the spread
    ctx.strokeStyle = "rgba(126, 94, 54, 0.45)";
    ctx.lineWidth = 52;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (side === "left") {
      ctx.moveTo(190, 360);
      ctx.bezierCurveTo(420, 480, 680, 620, 1024, 650);
    } else {
      ctx.moveTo(0, 650);
      ctx.bezierCurveTo(280, 665, 580, 610, 840, 560);
    }
    ctx.stroke();

    // Dashed wheel ruts
    ctx.strokeStyle = "rgba(72, 48, 28, 0.35)";
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (act.id === "scene2") {
    // Starlight midnight wash & warm Mokroe road lantern pools
    ctx.fillStyle =
      side === "left" ? "rgba(42, 62, 112, 0.16)" : "rgba(196, 128, 48, 0.16)";
    ctx.beginPath();
    ctx.ellipse(512, 510, 360, 280, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inked cobbled courtyard & Mokroe approach
    ctx.strokeStyle = "rgba(56, 68, 98, 0.38)";
    ctx.lineWidth = 44;
    ctx.beginPath();
    if (side === "left") {
      ctx.moveTo(260, 520);
      ctx.quadraticCurveTo(640, 640, 1024, 600);
    } else {
      ctx.moveTo(0, 600);
      ctx.quadraticCurveTo(360, 560, 790, 520);
    }
    ctx.stroke();
  } else if (act.id === "scene3") {
    // Winter snowdrifts & indigo wind-swept snow contours
    ctx.fillStyle = "rgba(255, 255, 255, 0.36)";
    ctx.beginPath();
    ctx.ellipse(480, 540, 380, 290, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(86, 112, 146, 0.35)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(120, 280 + i * 105);
      ctx.bezierCurveTo(360, 250 + i * 105, 650, 320 + i * 105, 900, 275 + i * 105);
      ctx.stroke();
    }
  } else {
    // Neoclassical checkerboard courtroom floorplan tiles
    ctx.save();
    ctx.strokeStyle = "rgba(116, 94, 64, 0.22)";
    ctx.lineWidth = 1.5;
    for (let x = 120; x <= 900; x += 65) {
      ctx.beginPath();
      ctx.moveTo(x, 220);
      ctx.lineTo(x, 820);
      ctx.stroke();
    }
    for (let y = 220; y <= 820; y += 65) {
      ctx.beginPath();
      ctx.moveTo(120, y);
      ctx.lineTo(900, y);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // Subtle paper fold crease marks
  ctx.strokeStyle = "rgba(90, 68, 44, 0.14)";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.moveTo(140, 540);
  ctx.lineTo(884, 540);
  ctx.stroke();
  ctx.setLineDash([]);

  // Bottom page caption & folio numeral
  ctx.fillStyle = pageInkHex;
  ctx.globalAlpha = 0.85;
  ctx.font = "italic 21px Georgia, serif";
  ctx.fillText(
    side === "left" ? act.leftPageCaption : act.rightPageCaption,
    512,
    928
  );
  ctx.font = "500 18px Georgia, serif";
  const pageNum = act.index * 2 + (side === "left" ? 1 : 2);
  ctx.fillText(`— ${pageNum} —`, 512, 958);
  ctx.globalAlpha = 1;

  return finalizeTexture(canvas);
}

/** Detailed procedural architectural paper-cut facades */
export function createFacadeTexture(
  style: FacadeStyle,
  signText?: string
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);

  if (style === "monastery" || style === "cloister") {
    // Creamy whitewashed Russian monastery plaster
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, style === "cloister" ? "#dcdce8" : "#f5eedc");
    bg.addColorStop(1, style === "cloister" ? "#b6bdd4" : "#e1d3b5");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);
    drawPaperGrain(ctx, 512, 512, 101, 0.08);
    drawWoodcutHatch(ctx, 0, 380, 512, 132, 9, "rgba(62, 48, 34, 0.14)");

    // Stone plinth & gilded frieze band
    ctx.fillStyle = "#c9b894";
    ctx.fillRect(0, 448, 512, 64);
    ctx.fillStyle = "#c79a44";
    ctx.fillRect(0, 46, 512, 14);
    ctx.strokeStyle = "#4d3822";
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 492, 492);

    // Decorative Russian kokoshnik arches along the top cornice
    ctx.strokeStyle = "#7a5c34";
    ctx.lineWidth = 3;
    for (let x = 44; x < 480; x += 86) {
      ctx.beginPath();
      ctx.arc(x + 40, 96, 36, Math.PI, 0);
      ctx.stroke();
    }

    // Twin glowing arched lancet windows
    const drawArchWindow = (cx: number, cy: number, w: number, h: number) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, cy + h / 2);
      ctx.lineTo(cx - w / 2, cy - h / 6);
      ctx.arc(cx, cy - h / 6, w / 2, Math.PI, 0);
      ctx.lineTo(cx + w / 2, cy + h / 2);
      ctx.closePath();

      const wGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, h * 0.7);
      wGrad.addColorStop(0, "#fff2bd");
      wGrad.addColorStop(0.6, "#e8a848");
      wGrad.addColorStop(1, "#7d4a1e");
      ctx.fillStyle = wGrad;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#5c4329";
      ctx.stroke();

      // Mullions
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#46311d";
      ctx.beginPath();
      ctx.moveTo(cx, cy - h / 2 - 4);
      ctx.lineTo(cx, cy + h / 2);
      ctx.moveTo(cx - w / 2, cy + 10);
      ctx.lineTo(cx + w / 2, cy + 10);
      ctx.stroke();
      ctx.restore();
    };
    drawArchWindow(118, 260, 82, 165);
    drawArchWindow(394, 260, 82, 165);

    // Central arched wooden sanctuary portal
    ctx.fillStyle = "#54341e";
    ctx.beginPath();
    ctx.moveTo(192, 500);
    ctx.lineTo(192, 265);
    ctx.arc(256, 265, 64, Math.PI, 0);
    ctx.lineTo(320, 500);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#c89b44";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Small gilt Orthodox cross medallion above doorway
    ctx.fillStyle = "#d9af58";
    ctx.beginPath();
    ctx.arc(256, 152, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#4a3016";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(256, 136);
    ctx.lineTo(256, 168);
    ctx.moveTo(245, 148);
    ctx.lineTo(267, 148);
    ctx.stroke();
  } else if (style === "carriage") {
    // Lacquered deep burgundy & ebony 19th-century Russian barouche coach
    ctx.fillStyle = "#2d1414";
    ctx.fillRect(0, 0, 512, 512);
    drawPaperGrain(ctx, 512, 512, 202, 0.08);

    // Rich crimson-mahogany lacquer body panels
    ctx.fillStyle = "#5b1f1c";
    ctx.fillRect(28, 56, 456, 396);
    ctx.strokeStyle = "#d4ab5c";
    ctx.lineWidth = 5;
    ctx.strokeRect(36, 64, 440, 380);
    ctx.lineWidth = 2;
    ctx.strokeRect(52, 80, 408, 348);

    // Coach window with velvet curtains & amber lamp glow
    const winGrad = ctx.createLinearGradient(0, 110, 0, 285);
    winGrad.addColorStop(0, "#f5cf84");
    winGrad.addColorStop(1, "#a65424");
    ctx.fillStyle = winGrad;
    ctx.fillRect(118, 114, 276, 165);
    ctx.strokeStyle = "#2c170f";
    ctx.lineWidth = 8;
    ctx.strokeRect(118, 114, 276, 165);

    // Drawn crimson tassels / curtains inside coach window
    ctx.fillStyle = "#4d1414";
    ctx.beginPath();
    ctx.moveTo(122, 118);
    ctx.quadraticCurveTo(175, 175, 138, 275);
    ctx.lineTo(122, 275);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(390, 118);
    ctx.quadraticCurveTo(337, 175, 374, 275);
    ctx.lineTo(390, 275);
    ctx.closePath();
    ctx.fill();

    // Brass carriage door handle & gilded crest
    ctx.fillStyle = "#e0b865";
    ctx.beginPath();
    ctx.arc(256, 354, 34, 0, Math.PI * 2);
    ctx.strokeStyle = "#e0b865";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = "bold 28px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("К", 256, 364);
  } else if (style === "tavern" || style === "mokroe") {
    // Rich carved Russian timber izba logs
    const isMokroe = style === "mokroe";
    ctx.fillStyle = isMokroe ? "#4c2818" : "#5a351e";
    ctx.fillRect(0, 0, 512, 512);

    // Horizontal log beams with shading
    for (let y = 0; y < 512; y += 36) {
      const logGrad = ctx.createLinearGradient(0, y, 0, y + 36);
      logGrad.addColorStop(0, isMokroe ? "#6e3b22" : "#78492a");
      logGrad.addColorStop(0.5, isMokroe ? "#4f2716" : "#5c351d");
      logGrad.addColorStop(1, "#2a140a");
      ctx.fillStyle = logGrad;
      ctx.fillRect(0, y, 512, 36);
    }
    drawPaperGrain(ctx, 512, 512, isMokroe ? 309 : 303, 0.09);

    // Carved lace cornice (prichelina) along the eaves
    ctx.fillStyle = "#efe0be";
    for (let x = 0; x < 512; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 14, 34);
      ctx.lineTo(x + 28, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing frosted multi-pane tavern windows with carved white/gold nalichniki frames
    const drawNalichnikWindow = (x: number, y: number, w: number, h: number) => {
      // Carved outer frame
      ctx.fillStyle = isMokroe ? "#e6c78a" : "#ebd8b2";
      ctx.fillRect(x - 14, y - 22, w + 28, h + 38);
      ctx.strokeStyle = "#3d2210";
      ctx.lineWidth = 3;
      ctx.strokeRect(x - 14, y - 22, w + 28, h + 38);

      // Triangular carved pediment cap
      ctx.beginPath();
      ctx.moveTo(x - 22, y - 20);
      ctx.lineTo(x + w / 2, y - 52);
      ctx.lineTo(x + w + 22, y - 20);
      ctx.closePath();
      ctx.fillStyle = isMokroe ? "#d49b4a" : "#d9be8c";
      ctx.fill();
      ctx.stroke();

      // Warm glowing amber window glass
      const glow = ctx.createRadialGradient(
        x + w / 2,
        y + h / 2,
        8,
        x + w / 2,
        y + h / 2,
        w * 0.9
      );
      glow.addColorStop(0, "#fff8cf");
      glow.addColorStop(0.55, isMokroe ? "#ff9e3b" : "#f2ad49");
      glow.addColorStop(1, isMokroe ? "#9e3718" : "#874719");
      ctx.fillStyle = glow;
      ctx.fillRect(x, y, w, h);

      // Wood mullions
      ctx.strokeStyle = "#3f2210";
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, w, h);
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w / 2, y + h);
      ctx.moveTo(x, y + h * 0.45);
      ctx.lineTo(x + w, y + h * 0.45);
      ctx.stroke();
    };

    drawNalichnikWindow(68, 190, 126, 175);
    drawNalichnikWindow(318, 190, 126, 175);

    // Painted Russian wooden signboard
    ctx.fillStyle = isMokroe ? "#6e1c17" : "#261c17";
    ctx.fillRect(96, 64, 320, 56);
    ctx.strokeStyle = "#e0b760";
    ctx.lineWidth = 3;
    ctx.strokeRect(96, 64, 320, 56);
    ctx.fillStyle = "#f7dfa8";
    ctx.font = "bold 24px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(
      signText ?? (isMokroe ? "МОКРОЕ" : "ТРАКТИРЪ"),
      256,
      100
    );
  } else if (style === "cottage" || style === "snowyAlcove") {
    // Weathered dark winter timber & frosted snowdrifts
    ctx.fillStyle = style === "cottage" ? "#282c36" : "#222f42";
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? "rgba(18, 22, 30, 0.65)" : "rgba(56, 68, 84, 0.42)";
      ctx.fillRect(0, y, 512, 30);
    }
    drawPaperGrain(ctx, 512, 512, 411, 0.08);

    // Snowdrifts banked along eaves & sill
    ctx.fillStyle = "#e4edf7";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(512, 0);
    ctx.lineTo(512, 48);
    ctx.quadraticCurveTo(360, 72, 240, 44);
    ctx.quadraticCurveTo(110, 68, 0, 42);
    ctx.closePath();
    ctx.fill();

    // Shuttered window with dim eerie candle slit
    ctx.fillStyle = "#181d26";
    ctx.fillRect(156, 148, 200, 195);
    const slitGrad = ctx.createRadialGradient(256, 240, 6, 256, 240, 100);
    slitGrad.addColorStop(0, style === "cottage" ? "#ffe3a8" : "#c7e0ff");
    slitGrad.addColorStop(0.55, style === "cottage" ? "#a66d2e" : "#4b6d96");
    slitGrad.addColorStop(1, "#161d29");
    ctx.fillStyle = slitGrad;
    ctx.fillRect(182, 168, 148, 155);

    // Crooked wooden shutters flanking window
    ctx.fillStyle = "#3a3536";
    ctx.strokeStyle = "#12151c";
    ctx.lineWidth = 4;
    ctx.fillRect(118, 152, 58, 188);
    ctx.strokeRect(118, 152, 58, 188);
    ctx.fillRect(336, 152, 58, 188);
    ctx.strokeRect(336, 152, 58, 188);

    // Snow on window sill
    ctx.fillStyle = "#edf4fc";
    ctx.fillRect(142, 336, 228, 22);
  } else if (style === "townhouse") {
    // Ivan's snow-dusted provincial nobleman's townhouse
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, "#434f61");
    bg.addColorStop(1, "#2a3240");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);
    drawPaperGrain(ctx, 512, 512, 521, 0.07);

    // Pale plaster trim & pilasters
    ctx.fillStyle = "#cfd7e3";
    ctx.fillRect(24, 24, 34, 464);
    ctx.fillRect(454, 24, 34, 464);
    ctx.fillRect(0, 20, 512, 26);

    // Tall parlor windows with warm firelight glow behind damask drapes
    const drawParlorWin = (x: number, y: number, w: number, h: number) => {
      const fire = ctx.createRadialGradient(
        x + w / 2,
        y + h * 0.65,
        8,
        x + w / 2,
        y + h * 0.5,
        h * 0.75
      );
      fire.addColorStop(0, "#ffdd99");
      fire.addColorStop(0.55, "#c96932");
      fire.addColorStop(1, "#381c1a");
      ctx.fillStyle = fire;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "#dce3ed";
      ctx.lineWidth = 7;
      ctx.strokeRect(x, y, w, h);

      // Mullion grid
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w / 2, y + h);
      ctx.moveTo(x, y + h * 0.36);
      ctx.lineTo(x + w, y + h * 0.36);
      ctx.stroke();

      // Snow on sill
      ctx.fillStyle = "#f2f7fc";
      ctx.fillRect(x - 10, y + h - 4, w + 20, 16);
    };

    drawParlorWin(96, 118, 128, 250);
    drawParlorWin(288, 118, 128, 250);
  } else {
    // Neoclassical Skotoprigonyevsk Courthouse (imperial ochre & cream columns)
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, "#e7d8b5");
    bg.addColorStop(1, "#cbb587");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);
    drawPaperGrain(ctx, 512, 512, 601, 0.08);
    drawWoodcutHatch(ctx, 0, 410, 512, 102, 8, "rgba(58, 46, 30, 0.14)");

    // Entablature & frieze
    ctx.fillStyle = "#f5ecda";
    ctx.fillRect(0, 26, 512, 56);
    ctx.strokeStyle = "#6e5534";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 26, 512, 56);

    ctx.fillStyle = "#4d3820";
    ctx.font = "bold 22px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(signText ?? "ОКРУЖНОЙ СУДЪ", 256, 62);

    // Fluted white neoclassical columns
    const colXs = [36, 164, 316, 444];
    for (const cx of colXs) {
      ctx.fillStyle = "#f7f0e1";
      ctx.fillRect(cx, 84, 34, 390);
      ctx.strokeStyle = "#8a714d";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx, 84, 34, 390);
      for (let f = cx + 8; f < cx + 30; f += 8) {
        ctx.beginPath();
        ctx.moveTo(f, 94);
        ctx.lineTo(f, 464);
        ctx.stroke();
      }
    }

    // Tall courtroom arched window between center columns
    ctx.beginPath();
    ctx.moveTo(212, 410);
    ctx.lineTo(212, 192);
    ctx.arc(256, 192, 44, Math.PI, 0);
    ctx.lineTo(300, 410);
    ctx.closePath();
    const courtGlow = ctx.createLinearGradient(0, 150, 0, 410);
    courtGlow.addColorStop(0, "#fff8e6");
    courtGlow.addColorStop(0.55, "#d8c49a");
    courtGlow.addColorStop(1, "#6c593c");
    ctx.fillStyle = courtGlow;
    ctx.fill();
    ctx.strokeStyle = "#5c4528";
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  return finalizeTexture(canvas);
}

/** Gilded onion-dome fluted gold-leaf texture */
export function createGoldDomeTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#fff0b3");
  grad.addColorStop(0.4, "#d9a443");
  grad.addColorStop(0.85, "#8f611b");
  grad.addColorStop(1, "#54360d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Vertical gilded flutes
  for (let x = 0; x < 256; x += 16) {
    ctx.strokeStyle = "rgba(255, 244, 198, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
    ctx.strokeStyle = "rgba(80, 48, 10, 0.35)";
    ctx.beginPath();
    ctx.moveTo(x + 8, 0);
    ctx.lineTo(x + 8, 256);
    ctx.stroke();
  }
  return finalizeTexture(canvas);
}

/** Painted miniature theater cyclorama inside each open cutaway stage */
export function createInteriorBackdropTexture(
  theme: InteriorTheme,
  accentHex: string
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);

  // Warm dark theatrical base
  const grad = ctx.createRadialGradient(256, 230, 30, 256, 256, 360);
  if (theme === "canaStars") {
    grad.addColorStop(0, "#243a6b");
    grad.addColorStop(0.55, "#111b36");
    grad.addColorStop(1, "#070b18");
  } else if (theme === "snowyLane" || theme === "smerdyakovGarret") {
    grad.addColorStop(0, "#2a3b52");
    grad.addColorStop(0.6, "#141d2b");
    grad.addColorStop(1, "#090d14");
  } else if (
    theme === "courtWitness" ||
    theme === "courtDefense" ||
    theme === "courtDock"
  ) {
    grad.addColorStop(0, "#5e4a32");
    grad.addColorStop(0.6, "#302318");
    grad.addColorStop(1, "#140e0a");
  } else {
    grad.addColorStop(0, "#63381d");
    grad.addColorStop(0.55, "#2f190e");
    grad.addColorStop(1, "#120905");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Theatrical arch & drapery framing the vignette
  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 260, 210, Math.PI, 0);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Theme-specific miniature painted details
  if (theme === "zossimaCell") {
    // Gilded Orthodox icon corner & candle halos
    ctx.strokeStyle = "#e6ba5e";
    ctx.lineWidth = 3;
    ctx.strokeRect(198, 92, 116, 138);
    ctx.fillStyle = "rgba(255, 224, 145, 0.25)";
    ctx.fillRect(206, 100, 100, 122);
    // Warm icon lamp halo
    const halo = ctx.createRadialGradient(256, 155, 6, 256, 155, 95);
    halo.addColorStop(0, "rgba(255, 232, 162, 0.55)");
    halo.addColorStop(1, "rgba(255, 180, 70, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(140, 50, 232, 220);
  } else if (theme === "canaStars") {
    // Starry sky dome over monastery silhouette
    ctx.fillStyle = "#f4f7ff";
    for (let i = 0; i < 85; i++) {
      const sx = ((i * 73) % 460) + 26;
      const sy = ((i * 41) % 280) + 24;
      const r = i % 7 === 0 ? 2.8 : 1.3;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crescent moon
    ctx.fillStyle = "#fce7b0";
    ctx.beginPath();
    ctx.arc(370, 115, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#162445";
    ctx.beginPath();
    ctx.arc(382, 108, 25, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === "mokroeFeast") {
    // Festive chandelier & garland lights
    ctx.strokeStyle = "#f2c56d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, 110);
    ctx.quadraticCurveTo(256, 180, 472, 110);
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const lx = 80 + i * 58;
      const ly = 128 + Math.sin((i / 6) * Math.PI) * 28;
      const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 26);
      lg.addColorStop(0, "#fff4c7");
      lg.addColorStop(0.5, "rgba(245, 136, 58, 0.7)");
      lg.addColorStop(1, "rgba(245, 136, 58, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, 26, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === "snowyLane") {
    // Glowing gas streetlamp halo & swirling snow streaks
    const lamp = ctx.createRadialGradient(256, 145, 8, 256, 145, 135);
    lamp.addColorStop(0, "rgba(255, 240, 195, 0.85)");
    lamp.addColorStop(0.4, "rgba(154, 194, 242, 0.3)");
    lamp.addColorStop(1, "rgba(20, 32, 52, 0)");
    ctx.fillStyle = lamp;
    ctx.fillRect(100, 10, 312, 280);
    ctx.fillStyle = "rgba(240, 247, 255, 0.75)";
    for (let i = 0; i < 70; i++) {
      ctx.beginPath();
      ctx.arc(((i * 67) % 480) + 16, ((i * 53) % 460) + 20, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === "ivanParlor") {
    // Damask wallpaper stripes & firelight glow
    ctx.fillStyle = "rgba(128, 36, 28, 0.28)";
    for (let x = 24; x < 490; x += 44) {
      ctx.fillRect(x, 0, 16, 512);
    }
    const hearth = ctx.createRadialGradient(256, 360, 20, 256, 360, 210);
    hearth.addColorStop(0, "rgba(235, 122, 52, 0.45)");
    hearth.addColorStop(1, "rgba(235, 122, 52, 0)");
    ctx.fillStyle = hearth;
    ctx.fillRect(0, 120, 512, 392);
  } else if (
    theme === "courtWitness" ||
    theme === "courtDefense" ||
    theme === "courtDock"
  ) {
    // Mahogany courtroom wainscot & winter sunlit tall window shafts
    ctx.fillStyle = "rgba(255, 245, 214, 0.16)";
    ctx.beginPath();
    ctx.moveTo(150, 0);
    ctx.lineTo(270, 0);
    ctx.lineTo(390, 512);
    ctx.lineTo(210, 512);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(218, 182, 108, 0.35)";
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 340, 416, 130);
  } else {
    // Warm candlelit wooden wainscot & oil lamp halo
    const lamp = ctx.createRadialGradient(256, 185, 10, 256, 185, 165);
    lamp.addColorStop(0, "rgba(255, 232, 175, 0.45)");
    lamp.addColorStop(1, "rgba(255, 160, 70, 0)");
    ctx.fillStyle = lamp;
    ctx.fillRect(60, 30, 392, 340);
  }

  // Painted stage floorboard perspective lines
  ctx.fillStyle = "rgba(18, 11, 7, 0.65)";
  ctx.fillRect(0, 412, 512, 100);
  ctx.strokeStyle = "rgba(212, 175, 104, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 412);
  ctx.lineTo(512, 412);
  ctx.stroke();

  return finalizeTexture(canvas);
}

/** Paper-cut Russian birch or winter spruce tree card texture (with alpha cutout) */
export function createTreeCutoutTexture(
  variant: "birchGold" | "birchNight" | "spruceSnow" | "birchWinter"
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 384);
  ctx.clearRect(0, 0, 256, 384);

  if (variant === "spruceSnow") {
    // Layered paper-cut winter pine silhouette with snow caps
    const tiers = [
      { y: 78, w: 46, h: 74 },
      { y: 138, w: 68, h: 86 },
      { y: 204, w: 90, h: 98 },
      { y: 274, w: 108, h: 90 },
    ];
    // Trunk
    ctx.fillStyle = "#3a291f";
    ctx.fillRect(116, 315, 24, 65);
    for (const t of tiers) {
      ctx.fillStyle = "#1d313d";
      ctx.beginPath();
      ctx.moveTo(128, t.y - t.h * 0.5);
      ctx.lineTo(128 - t.w, t.y + t.h * 0.5);
      ctx.lineTo(128 + t.w, t.y + t.h * 0.5);
      ctx.closePath();
      ctx.fill();

      // Crisp paper snow cap
      ctx.fillStyle = "#e4effa";
      ctx.beginPath();
      ctx.moveTo(128, t.y - t.h * 0.5);
      ctx.lineTo(128 - t.w * 0.52, t.y - t.h * 0.02);
      ctx.lineTo(128, t.y + t.h * 0.08);
      ctx.lineTo(128 + t.w * 0.52, t.y - t.h * 0.02);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Layered Russian paper-cut birch tree
    const canopyColor =
      variant === "birchGold"
        ? "#c99238"
        : variant === "birchNight"
          ? "#3b4e73"
          : "#c7d4e3";
    const canopyHi =
      variant === "birchGold"
        ? "#e8be66"
        : variant === "birchNight"
          ? "#607ba8"
          : "#eef5fc";

    // Crown puffs
    const puffs = [
      [128, 128, 72],
      [82, 168, 52],
      [174, 168, 52],
      [128, 198, 62],
    ];
    for (const [px, py, pr] of puffs) {
      const g = ctx.createRadialGradient(px - 12, py - 12, 8, px, py, pr);
      g.addColorStop(0, canopyHi);
      g.addColorStop(1, canopyColor);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(38, 25, 16, 0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // White birch trunk with black horizontal lenticels
    ctx.fillStyle = "#f2ede2";
    ctx.beginPath();
    ctx.moveTo(118, 380);
    ctx.lineTo(123, 145);
    ctx.lineTo(133, 145);
    ctx.lineTo(138, 380);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#362b23";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#2b2420";
    for (let y = 175; y < 365; y += 22) {
      ctx.fillRect(121 + (y % 4), y, 10, 2.5);
    }
  }

  return finalizeTexture(canvas);
}

/** Framed gilt theater standee texture combining the character portrait PNG */
export function createStandeeTexture(encounter: Encounter): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(384, 512);
  const tex = finalizeTexture(canvas);

  const renderCard = (img?: HTMLImageElement) => {
    ctx.clearRect(0, 0, 384, 512);

    // Ornate scalloped paper-cut theater card base
    ctx.fillStyle = "#20130d";
    ctx.beginPath();
    ctx.roundRect(22, 18, 340, 476, [170, 170, 22, 22]);
    ctx.fill();

    // Antique gold double frame
    ctx.strokeStyle = "#dfb868";
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.strokeStyle = "#f4dc9e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(34, 30, 316, 452, [158, 158, 16, 16]);
    ctx.stroke();

    // Portrait oval cameo window
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(192, 212, 126, 152, 0, 0, Math.PI * 2);
    ctx.clip();

    if (img) {
      // Cover-crop portrait nicely inside the oval cameo
      const scale = Math.max(264 / img.width, 316 / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, 192 - dw / 2, 208 - dh / 2, dw, dh);
      // Warm theatrical sepia vignette glaze
      const glaze = ctx.createRadialGradient(192, 200, 50, 192, 212, 158);
      glaze.addColorStop(0, "rgba(255, 232, 184, 0.04)");
      glaze.addColorStop(0.75, "rgba(62, 34, 16, 0.22)");
      glaze.addColorStop(1, "rgba(20, 10, 5, 0.65)");
      ctx.fillStyle = glaze;
      ctx.fillRect(50, 40, 284, 340);
    } else {
      const ph = ctx.createRadialGradient(192, 190, 14, 192, 212, 155);
      ph.addColorStop(0, "#5c3c24");
      ph.addColorStop(1, "#1e110b");
      ctx.fillStyle = ph;
      ctx.fillRect(50, 40, 284, 340);
    }
    ctx.restore();

    // Gold cameo rim
    ctx.strokeStyle = "#e5be6e";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(192, 212, 126, 152, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Nameplate banner below portrait
    ctx.fillStyle = "#f2e5cb";
    ctx.beginPath();
    ctx.roundRect(52, 386, 280, 68, 8);
    ctx.fill();
    ctx.strokeStyle = "#a67d39";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#26160c";
    ctx.textAlign = "center";
    ctx.font = "bold 25px Georgia, serif";
    ctx.fillText(encounter.displayName, 192, 418, 260);

    ctx.fillStyle = "#6e4d26";
    ctx.font = "italic 16px Georgia, serif";
    ctx.fillText(encounter.sublocation, 192, 442, 260);

    tex.needsUpdate = true;
  };

  // Immediate render before async PNG decode
  renderCard();

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    renderCard(img);
  };
  img.src = encounter.avatarUrl;

  return tex;
}

/** Theatrical proscenium sky arch backdrop rising behind the open book */
export function createSkyArchTexture(act: ActDefinition): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 512);
  ctx.clearRect(0, 0, 1024, 512);

  // Scalloped Russian toy-theatre paper arch cutout
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(24, 512);
  ctx.lineTo(24, 240);
  ctx.bezierCurveTo(24, 50, 240, 18, 512, 18);
  ctx.bezierCurveTo(784, 18, 1000, 50, 1000, 240);
  ctx.lineTo(1000, 512);
  ctx.closePath();
  ctx.clip();

  const grad = ctx.createLinearGradient(0, 18, 0, 512);
  if (act.id === "scene1") {
    grad.addColorStop(0, "#24192b");
    grad.addColorStop(0.5, "#6b4338");
    grad.addColorStop(0.85, "#cc8b4e");
    grad.addColorStop(1, "#e8ba78");
  } else if (act.id === "scene2") {
    grad.addColorStop(0, "#090f24");
    grad.addColorStop(0.55, "#18284d");
    grad.addColorStop(1, "#2f3d5e");
  } else if (act.id === "scene3") {
    grad.addColorStop(0, "#0d1626");
    grad.addColorStop(0.6, "#1f324d");
    grad.addColorStop(1, "#4e647d");
  } else {
    grad.addColorStop(0, "#2e3540");
    grad.addColorStop(0.55, "#747d85");
    grad.addColorStop(1, "#d9ccb4");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  drawPaperGrain(ctx, 1024, 512, 700 + act.index, 0.06);

  // Stars / moon / dusk clouds / winter sun rays depending on Act
  if (act.id === "scene2") {
    ctx.fillStyle = "#f5f8ff";
    for (let i = 0; i < 110; i++) {
      const x = ((i * 89) % 920) + 52;
      const y = ((i * 37) % 300) + 46;
      const r = i % 9 === 0 ? 2.6 : 1.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gilded crescent moon
    ctx.fillStyle = "#fae2a0";
    ctx.beginPath();
    ctx.arc(270, 150, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#121e3c";
    ctx.beginPath();
    ctx.arc(286, 140, 32, 0, Math.PI * 2);
    ctx.fill();
  } else if (act.id === "scene1") {
    // Late summer sunset halo & paper-cut cloud silhouettes
    const sun = ctx.createRadialGradient(512, 380, 20, 512, 380, 290);
    sun.addColorStop(0, "rgba(255, 224, 152, 0.7)");
    sun.addColorStop(1, "rgba(255, 160, 80, 0)");
    ctx.fillStyle = sun;
    ctx.fillRect(140, 80, 744, 420);
  } else if (act.id === "scene3") {
    // Swirling snow cloud bands
    ctx.strokeStyle = "rgba(220, 234, 250, 0.22)";
    ctx.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(80, 120 + i * 62);
      ctx.bezierCurveTo(320, 80 + i * 62, 680, 170 + i * 62, 944, 110 + i * 62);
      ctx.stroke();
    }
  } else {
    // Crisp winter morning sunbeams
    ctx.fillStyle = "rgba(255, 246, 224, 0.14)";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(470 + i * 16, 40);
      ctx.lineTo(540 + i * 16, 40);
      ctx.lineTo(220 + i * 160, 512);
      ctx.lineTo(130 + i * 160, 512);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Distant woodcut Russian town/forest horizon silhouette
  ctx.fillStyle =
    act.id === "scene1"
      ? "rgba(42, 24, 18, 0.55)"
      : act.id === "scene4"
        ? "rgba(46, 39, 32, 0.42)"
        : "rgba(10, 16, 28, 0.65)";
  ctx.beginPath();
  ctx.moveTo(0, 512);
  ctx.lineTo(0, 420);
  for (let x = 0; x <= 1024; x += 32) {
    const ridge = 408 + Math.sin(x * 0.015 + act.index) * 24 + ((x * 13) % 18);
    ctx.lineTo(x, ridge);
  }
  ctx.lineTo(1024, 512);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Gilt proscenium paper-cut arch border
  ctx.strokeStyle = "#cfa558";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(26, 510);
  ctx.lineTo(26, 240);
  ctx.bezierCurveTo(26, 52, 242, 20, 512, 20);
  ctx.bezierCurveTo(782, 20, 998, 52, 998, 240);
  ctx.lineTo(998, 510);
  ctx.stroke();

  return finalizeTexture(canvas);
}

/** Soft glowing circular particle sprite */
export function createParticleSprite(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(255, 255, 255, 1)");
  g.addColorStop(0.35, "rgba(255, 250, 232, 0.72)");
  g.addColorStop(1, "rgba(255, 250, 232, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return finalizeTexture(canvas);
}

/** Small brass medallion nameplate sprite floating delicately over each landmark */
export function createMedallionTexture(
  orderNum: number,
  label: string,
  accentHex: string
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 96);
  ctx.clearRect(0, 0, 256, 96);

  // Dark parchment-mahogany lozenge with gilt border
  ctx.fillStyle = "rgba(22, 13, 9, 0.92)";
  ctx.beginPath();
  ctx.roundRect(12, 16, 232, 62, 31);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Order medallion circle
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(44, 47, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#180e08";
  ctx.font = "bold 19px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(String(orderNum), 44, 54);

  // Character name
  ctx.fillStyle = "#f5e8ce";
  ctx.font = "600 22px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(label, 72, 54, 158);

  return finalizeTexture(canvas);
}

/** Paper-cut silhouette of a Russian troika / carriage horse team with gilded harness */
export function createTroikaCutoutTexture(
  variant: "dusk" | "night"
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(384, 224);
  ctx.clearRect(0, 0, 384, 224);

  const bodyFill = variant === "dusk" ? "#2e1c14" : "#181d2c";
  const rimStroke = variant === "dusk" ? "#d9a954" : "#e6b96c";

  // Draw two overlapping rearing Russian carriage horses in woodcut silhouette
  const drawHorse = (ox: number, oy: number, scale: number, tint: string) => {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    ctx.fillStyle = tint;
    ctx.strokeStyle = rimStroke;
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    // Back & croup
    ctx.moveTo(42, 128);
    ctx.quadraticCurveTo(90, 118, 134, 122);
    // Arching neck & proud head
    ctx.quadraticCurveTo(156, 86, 178, 72);
    ctx.lineTo(194, 78);
    ctx.lineTo(206, 98);
    ctx.lineTo(192, 108);
    ctx.quadraticCurveTo(174, 104, 162, 128);
    // Chest & prancing forelegs
    ctx.quadraticCurveTo(158, 152, 174, 198);
    ctx.lineTo(160, 200);
    ctx.lineTo(144, 158);
    ctx.lineTo(132, 198);
    ctx.lineTo(118, 198);
    ctx.lineTo(126, 154);
    // Belly & hind legs
    ctx.quadraticCurveTo(88, 158, 66, 156);
    ctx.lineTo(54, 200);
    ctx.lineTo(40, 200);
    ctx.lineTo(48, 156);
    ctx.lineTo(28, 196);
    ctx.lineTo(16, 194);
    ctx.lineTo(36, 142);
    // Flowing tail
    ctx.quadraticCurveTo(14, 146, 8, 170);
    ctx.quadraticCurveTo(14, 128, 42, 128);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Traditional Russian arched wooden yoke (duga) above the horse's neck
    ctx.strokeStyle = rimStroke;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(146, 112, 42, Math.PI * 1.15, Math.PI * 1.88);
    ctx.stroke();

    // Tiny golden sleigh bell hanging from the duga
    ctx.fillStyle = "#f5d484";
    ctx.beginPath();
    ctx.arc(146, 76, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  drawHorse(14, 8, 0.94, variant === "dusk" ? "#472b1e" : "#252c40");
  drawHorse(126, 16, 0.98, bodyFill);

  return finalizeTexture(canvas);
}

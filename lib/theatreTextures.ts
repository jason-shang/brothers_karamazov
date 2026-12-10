import * as THREE from "three";
import type { SceneId } from "./storyData";
import { getCameoAvatarUrl } from "./cameos";

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

function addCanvasGrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  seed: number,
  paintedOnly = false
) {
  const random = seededRandom(seed);
  ctx.save();
  if (paintedOnly) ctx.globalCompositeOperation = "source-atop";
  for (let i = 0; i < Math.floor(width * height * 0.018); i++) {
    const light = random() > 0.48;
    ctx.fillStyle = light
      ? `rgba(244,229,195,${0.018 + random() * 0.028})`
      : `rgba(32,20,13,${0.016 + random() * 0.026})`;
    ctx.fillRect(random() * width, random() * height, 0.6 + random(), 0.6 + random());
  }
  ctx.strokeStyle = "rgba(232,214,178,0.035)";
  ctx.lineWidth = 0.55;
  for (let y = 2 + random() * 3; y < height; y += 4 + random() * 2) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y + (random() - 0.5) * 1.5);
    ctx.stroke();
  }
  const sag = ctx.createLinearGradient(0, 0, 0, Math.min(100, height * 0.14));
  sag.addColorStop(0, "rgba(20,10,6,0.22)");
  sag.addColorStop(0.22, "rgba(20,10,6,0.07)");
  sag.addColorStop(1, "rgba(20,10,6,0)");
  ctx.fillStyle = sag;
  ctx.fillRect(0, 0, width, Math.min(100, height * 0.14));
  ctx.restore();
}

function dryBrushScumble(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  seed: number
) {
  const random = seededRandom(seed);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (let i = 0; i < 30; i++) {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random());
    const x = cx + Math.cos(angle) * rx * radius;
    const y = cy + Math.sin(angle) * ry * radius;
    ctx.globalAlpha = 0.035 + random() * 0.075;
    ctx.lineWidth = 3 + random() * 17;
    ctx.beginPath();
    ctx.moveTo(x - rx * (0.1 + random() * 0.3), y + (random() - 0.5) * 12);
    ctx.quadraticCurveTo(
      x,
      y + (random() - 0.5) * ry * 0.3,
      x + rx * (0.12 + random() * 0.36),
      y + (random() - 0.5) * 12
    );
    ctx.stroke();
  }
  ctx.restore();
}

function taperedBrushStroke(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  color: string,
  width: number
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (let i = 1; i < points.length; i++) {
    const p = i / (points.length - 1);
    ctx.lineWidth = Math.max(0.6, width * Math.sin(Math.PI * p));
    ctx.beginPath();
    ctx.moveTo(points[i - 1][0], points[i - 1][1]);
    ctx.lineTo(points[i][0], points[i][1]);
    ctx.stroke();
  }
  ctx.restore();
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  opts?: { repeatX?: number; repeatY?: number; srgb?: boolean }
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts?.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (opts?.repeatX || opts?.repeatY) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createVelvetTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const random = seededRandom(1819);
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, "#39070c");
  grad.addColorStop(0.16, "#6e1018");
  grad.addColorStop(0.32, "#31060a");
  grad.addColorStop(0.5, "#79131c");
  grad.addColorStop(0.68, "#35070c");
  grad.addColorStop(0.84, "#681018");
  grad.addColorStop(1.0, "#36070c");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 7200; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const alpha = 0.025 + random() * 0.065;
    ctx.fillStyle = random() > 0.52
      ? `rgba(225,157,133,${alpha})`
      : `rgba(15,2,3,${alpha})`;
    ctx.fillRect(x, y, 0.7 + random(), 3 + random() * 7);
  }

  for (let i = 0; i < 34; i++) {
    const x = random() * 512;
    const streak = ctx.createLinearGradient(x, 0, x + 7, 0);
    streak.addColorStop(0, "rgba(236,166,139,0)");
    streak.addColorStop(0.5, `rgba(236,166,139,${0.018 + random() * 0.04})`);
    streak.addColorStop(1, "rgba(236,166,139,0)");
    ctx.fillStyle = streak;
    ctx.fillRect(x - 4, 0, 14, 512);
  }

  const dust = ctx.createLinearGradient(0, 0, 0, 100);
  dust.addColorStop(0, "rgba(179,142,108,0.25)");
  dust.addColorStop(0.35, "rgba(142,107,83,0.07)");
  dust.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = dust;
  ctx.fillRect(0, 0, 512, 100);
  const hemShade = ctx.createLinearGradient(0, 380, 0, 512);
  hemShade.addColorStop(0, "rgba(0,0,0,0)");
  hemShade.addColorStop(1, "rgba(10,2,3,0.46)");
  ctx.fillStyle = hemShade;
  ctx.fillRect(0, 380, 512, 132);
  addCanvasGrain(ctx, 512, 512, 917);

  return finalizeTexture(canvas, { repeatX: 2, repeatY: 1 });
}

export function createStagePlankTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = "#2b1911";
  ctx.fillRect(0, 0, 1024, 512);

  const plankCount = 12;
  const plankH = 512 / plankCount;

  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    const shade = (i % 3) * 6 - 6;
    ctx.fillStyle = `rgb(${48 + shade}, ${28 + Math.floor(shade * 0.6)}, ${18 + Math.floor(shade * 0.4)})`;
    ctx.fillRect(0, y, 1024, plankH - 2);

    // Wood grain lines
    for (let g = 0; g < 22; g++) {
      const gy = y + 3 + Math.random() * (plankH - 6);
      ctx.strokeStyle = `rgba(${g % 2 === 0 ? "20,10,5" : "94,60,36"}, ${0.12 + Math.random() * 0.14})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(320, gy + (Math.random() - 0.5) * 4, 700, gy + (Math.random() - 0.5) * 4, 1024, gy);
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = "#120804";
    ctx.fillRect(0, y + plankH - 2, 1024, 2);

    // Staggered vertical plank joints & tiny brass nail dots
    const jointX = ((i * 277 + 140) % 860) + 80;
    ctx.fillRect(jointX, y, 2, plankH);
    ctx.fillStyle = "rgba(182, 140, 74, 0.35)";
    ctx.beginPath();
    ctx.arc(jointX - 8, y + plankH * 0.3, 2, 0, Math.PI * 2);
    ctx.arc(jointX - 8, y + plankH * 0.7, 2, 0, Math.PI * 2);
    ctx.arc(jointX + 10, y + plankH * 0.3, 2, 0, Math.PI * 2);
    ctx.arc(jointX + 10, y + plankH * 0.7, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, { repeatX: 2, repeatY: 2 });
}

export function createMahoganyTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, "#1c0b08");
  grad.addColorStop(0.5, "#33140e");
  grad.addColorStop(1, "#180806");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 256;
    ctx.strokeStyle = i % 2 === 0 ? "rgba(92,38,24,0.16)" : "rgba(10,3,2,0.22)";
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 8, 170, x - 8, 340, x, 512);
    ctx.stroke();
  }

  return finalizeTexture(canvas, { repeatX: 1, repeatY: 2 });
}

export function createCarvedWoodTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const random = seededRandom(1847);
  ctx.fillStyle = "#b9a486";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 46; i++) {
    const cx = 60 + random() * 440;
    const cy = random() * 512;
    ctx.strokeStyle = `rgba(50,31,19,${0.05 + random() * 0.13})`;
    for (let ring = 0; ring < 4; ring++) {
      ctx.lineWidth = 0.7 + random() * 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 12 + ring * 9 + random() * 4, 34 + ring * 23, random() * 0.18, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  for (let i = 0; i < 90; i++) {
    const x = random() * 512;
    const y = random() * 512;
    ctx.fillStyle = random() > 0.5 ? "rgba(239,218,180,0.075)" : "rgba(37,23,15,0.075)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4 + random() * 15, y - 2 - random() * 8);
    ctx.lineTo(x + 10 + random() * 20, y + 3 + random() * 10);
    ctx.closePath();
    ctx.fill();
  }

  for (let i = 0; i < 170; i++) {
    const x = random() * 512;
    const y = random() * 512;
    ctx.fillStyle = `rgba(45,29,20,${0.08 + random() * 0.18})`;
    ctx.fillRect(x, y, 1 + random() * 4, 1 + random() * 2);
  }
  addCanvasGrain(ctx, 512, 512, 811);
  return finalizeTexture(canvas, { repeatX: 2, repeatY: 2 });
}

export function createFabricTexture(
  silhouette: string,
  baseColor: string,
  accentColor: string
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const random = seededRandom(hashSeed(`${silhouette}:${baseColor}:${accentColor}`));
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  ctx.lineWidth = 0.65;
  for (let x = 0; x < 512; x += 3) {
    ctx.strokeStyle = x % 9 === 0 ? "rgba(238,225,197,0.11)" : "rgba(15,12,10,0.12)";
    ctx.beginPath();
    ctx.moveTo(x + (random() - 0.5), 0);
    ctx.lineTo(x + (random() - 0.5), 512);
    ctx.stroke();
  }
  for (let y = 0; y < 512; y += 4) {
    ctx.strokeStyle = y % 12 === 0 ? "rgba(235,220,191,0.075)" : "rgba(12,10,9,0.1)";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y + (random() - 0.5) * 1.4);
    ctx.stroke();
  }

  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = random() > 0.5 ? "rgba(238,219,181,0.035)" : "rgba(20,13,10,0.055)";
    ctx.beginPath();
    ctx.ellipse(random() * 512, random() * 512, 3 + random() * 19, 1 + random() * 7, random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = accentColor;
  ctx.fillStyle = accentColor;
  if (silhouette === "gown") {
    ctx.globalAlpha = 0.42;
    for (const y of [428, 468]) {
      ctx.lineWidth = y === 428 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    for (let x = 18; x < 530; x += 43) {
      const jx = x + (random() - 0.5) * 8;
      const jy = 448 + (random() - 0.5) * 5;
      ctx.save();
      ctx.translate(jx, jy);
      ctx.rotate((random() - 0.5) * 0.3);
      for (let petal = 0; petal < 5; petal++) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, 7, 3, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  } else if (silhouette === "tunic" || silhouette === "coat") {
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 3;
    for (const x of [168, 344]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x - 14, 170, x + 13, 340, x, 512);
      ctx.stroke();
    }
  } else if (silhouette === "cassock" || silhouette === "robe") {
    ctx.globalAlpha = 0.13;
    ctx.lineWidth = 1;
    for (let y = 14; y < 512; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y + random() * 4);
      ctx.lineTo(512, y + random() * 4);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  addCanvasGrain(ctx, 512, 512, hashSeed(baseColor));
  return finalizeTexture(canvas, { repeatX: 2, repeatY: 2 });
}

export function createTarnishedGiltTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const random = seededRandom(1796);
  const base = ctx.createLinearGradient(0, 0, 512, 512);
  base.addColorStop(0, "#9a6a29");
  base.addColorStop(0.28, "#d1aa55");
  base.addColorStop(0.54, "#aa7d34");
  base.addColorStop(0.78, "#d0a654");
  base.addColorStop(1, "#765021");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 900; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const radius = 1 + random() * 15;
    ctx.fillStyle = random() > 0.77
      ? `rgba(91,34,24,${0.08 + random() * 0.24})`
      : `rgba(54,37,19,${0.035 + random() * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * (0.25 + random()), random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 120; i++) {
    ctx.strokeStyle = `rgba(246,215,139,${0.07 + random() * 0.17})`;
    ctx.lineWidth = 0.5 + random() * 1.6;
    const x = random() * 512;
    const y = random() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 5 + random() * 24, y + (random() - 0.5) * 5);
    ctx.stroke();
  }
  addCanvasGrain(ctx, 512, 512, 611);
  return finalizeTexture(canvas, { repeatX: 2, repeatY: 2 });
}

export function createBullionFringeTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 96);
  const random = seededRandom(1871);
  ctx.clearRect(0, 0, 1024, 96);
  const braid = ctx.createLinearGradient(0, 0, 0, 26);
  braid.addColorStop(0, "#795022");
  braid.addColorStop(0.45, "#d4ad58");
  braid.addColorStop(1, "#6c441d");
  ctx.fillStyle = braid;
  ctx.fillRect(0, 0, 1024, 23);
  for (let x = 2; x < 1024; x += 5) {
    const length = 46 + random() * 34;
    ctx.strokeStyle = random() > 0.45 ? "#b88b3f" : "#80602c";
    ctx.lineWidth = 1.2 + random() * 1.7;
    ctx.beginPath();
    ctx.moveTo(x, 19);
    ctx.quadraticCurveTo(x + (random() - 0.5) * 5, 48, x + (random() - 0.5) * 7, length);
    ctx.stroke();
    ctx.fillStyle = "#c49a4b";
    ctx.beginPath();
    ctx.ellipse(x, length, 2.3, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(canvas, { repeatX: 2, repeatY: 1 });
}

export function createParticleTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64, 64);
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 31);
  glow.addColorStop(0, "rgba(255,244,214,0.95)");
  glow.addColorStop(0.2, "rgba(255,235,196,0.62)");
  glow.addColorStop(0.6, "rgba(255,224,181,0.14)");
  glow.addColorStop(1, "rgba(255,224,181,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  return finalizeTexture(canvas);
}

export function createPedimentCrestTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 256);
  ctx.clearRect(0, 0, 1024, 256);

  // Dark mahogany plaque with gilded double border
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, "#2b110c");
  bg.addColorStop(0.5, "#1d0b08");
  bg.addColorStop(1, "#2b110c");
  ctx.fillStyle = bg;
  ctx.fillRect(16, 16, 992, 224);

  const goldGrad = ctx.createLinearGradient(0, 16, 1024, 240);
  goldGrad.addColorStop(0, "#a9782c");
  goldGrad.addColorStop(0.28, "#f0cf7b");
  goldGrad.addColorStop(0.5, "#c9953e");
  goldGrad.addColorStop(0.75, "#f4d786");
  goldGrad.addColorStop(1, "#9a6c25");

  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 8;
  ctx.strokeRect(22, 22, 980, 212);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(36, 36, 952, 184);

  // Corner theatrical rosettes
  const corners = [
    [54, 54],
    [970, 54],
    [54, 202],
    [970, 202],
  ];
  ctx.fillStyle = goldGrad;
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ornamental side filigree lines
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(90, 128);
  ctx.lineTo(155, 128);
  ctx.moveTo(869, 128);
  ctx.lineTo(934, 128);
  ctx.stroke();

  // Main gilded lettering
  ctx.fillStyle = goldGrad;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '600 62px Georgia, "Times New Roman", serif';
  ctx.fillText("S K O T O P R I G O N Y E V S K", 512, 114);

  ctx.font = '500 28px Georgia, "Times New Roman", serif';
  ctx.fillStyle = "#e6c477";
  ctx.fillText("—  I  ·  I I  ·  I I I  ·  I V  —", 512, 182);

  return finalizeTexture(canvas);
}

export function createCheckeredClothTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#4b3026";
  ctx.fillRect(0, 0, 256, 256);
  const step = 32;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      if ((x / step + y / step) % 2 === 0) {
        ctx.fillStyle = "#624133";
        ctx.fillRect(x, y, step, step);
      }
      ctx.strokeStyle = "rgba(217, 124, 78, 0.28)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
    }
  }
  ctx.lineWidth = 0.55;
  for (let y = 1; y < 256; y += 3) {
    ctx.strokeStyle = "rgba(230,211,181,0.09)";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + (y % 2));
    ctx.stroke();
  }
  addCanvasGrain(ctx, 256, 256, 666);
  return finalizeTexture(canvas, { repeatX: 2, repeatY: 2 });
}

function drawOnionDome(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  radius: number,
  height: number,
  fill: string,
  crossColor: string
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.72, baseY);
  ctx.bezierCurveTo(
    cx - radius * 1.15,
    baseY - height * 0.45,
    cx - radius * 0.35,
    baseY - height * 0.8,
    cx,
    baseY - height
  );
  ctx.bezierCurveTo(
    cx + radius * 0.35,
    baseY - height * 0.8,
    cx + radius * 1.15,
    baseY - height * 0.45,
    cx + radius * 0.72,
    baseY
  );
  ctx.closePath();
  ctx.fill();

  // Orthodox cross atop spire
  ctx.strokeStyle = crossColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, baseY - height);
  ctx.lineTo(cx, baseY - height - radius * 1.05);
  ctx.moveTo(cx - radius * 0.35, baseY - height - radius * 0.65);
  ctx.lineTo(cx + radius * 0.35, baseY - height - radius * 0.65);
  ctx.moveTo(cx - radius * 0.22, baseY - height - radius * 0.28);
  ctx.lineTo(cx + radius * 0.22, baseY - height - radius * 0.38);
  ctx.stroke();
}

export function createBackdropTexture(sceneId: SceneId): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1600, 900);

  if (sceneId === "scene1") {
    // Act I: Twilight Skotoprigonyevsk monastery skyline & warm tavern dusk
    const sky = ctx.createLinearGradient(0, 0, 0, 900);
    sky.addColorStop(0.0, "#1c1324");
    sky.addColorStop(0.35, "#3e2234");
    sky.addColorStop(0.65, "#874837");
    sky.addColorStop(0.84, "#d18a52");
    sky.addColorStop(1.0, "#3a2219");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1600, 900);

    const duskRandom = seededRandom(1101);
    for (let i = 0; i < 22; i++) {
      const cx = duskRandom() * 1600;
      const cy = 80 + duskRandom() * 390;
      dryBrushScumble(ctx, cx, cy, 90 + duskRandom() * 130, 24 + duskRandom() * 50, "#e7b47e", 1200 + i);
    }

    // Distant monastery ridge (left-center)
    ctx.fillStyle = "#2b181d";
    ctx.beginPath();
    ctx.moveTo(0, 900);
    ctx.lineTo(0, 595);
    ctx.quadraticCurveTo(360, 505, 760, 575);
    ctx.quadraticCurveTo(1180, 625, 1600, 545);
    ctx.lineTo(1600, 900);
    ctx.closePath();
    ctx.fill();

    // Monastery walls & bell tower silhouette on the left hill
    ctx.fillStyle = "#231317";
    ctx.fillRect(210, 465, 340, 130);
    ctx.fillRect(340, 370, 74, 110);
    ctx.fillRect(245, 420, 52, 60);
    ctx.fillRect(460, 420, 52, 60);

    drawOnionDome(ctx, 377, 372, 34, 62, "#d8a94e", "#f7dc94");
    drawOnionDome(ctx, 271, 422, 22, 42, "#b6833c", "#f3d589");
    drawOnionDome(ctx, 486, 422, 22, 42, "#b6833c", "#f3d589");

    // Uneven glazed-amber window brush marks
    for (const wx of [265, 315, 372, 428, 480]) {
      const jx = (duskRandom() - 0.5) * 4;
      ctx.fillStyle = duskRandom() > 0.4 ? "#c58b45" : "#aa7138";
      ctx.beginPath();
      ctx.moveTo(wx + jx, 505);
      ctx.lineTo(wx + 10 + jx, 506 + duskRandom() * 2);
      ctx.lineTo(wx + 9 + jx, 523);
      ctx.lineTo(wx + jx - 1, 522 - duskRandom() * 2);
      ctx.closePath();
      ctx.fill();
    }

    // Skotoprigonyevsk wooden gables & Metropolis Tavern glow on the right
    ctx.fillStyle = "#261515";
    ctx.fillRect(1020, 470, 420, 160);
    ctx.beginPath();
    ctx.moveTo(1000, 475);
    ctx.lineTo(1230, 395);
    ctx.lineTo(1460, 475);
    ctx.closePath();
    ctx.fill();

    for (const [windowIndex, wx] of [1075, 1165, 1255, 1345].entries()) {
      dryBrushScumble(ctx, wx + 22, 535, 70, 75, "#dc9148", 1400 + windowIndex);
      ctx.fillStyle = windowIndex % 2 ? "#c99048" : "#bd813e";
      ctx.beginPath();
      ctx.moveTo(wx + 1, 513);
      ctx.lineTo(wx + 43, 512 + duskRandom() * 3);
      ctx.lineTo(wx + 44, 563);
      ctx.lineTo(wx - 1, 562 + duskRandom() * 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#3a1b10";
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, 512, 44, 52);
      ctx.beginPath();
      ctx.moveTo(wx + 22, 512);
      ctx.lineTo(wx + 22, 564);
      ctx.moveTo(wx, 538);
      ctx.lineTo(wx + 44, 538);
      ctx.stroke();
    }

    // Winding twilight road
    ctx.fillStyle = "#3b241b";
    ctx.beginPath();
    ctx.moveTo(420, 595);
    ctx.quadraticCurveTo(720, 680, 860, 900);
    ctx.lineTo(540, 900);
    ctx.quadraticCurveTo(560, 710, 355, 595);
    ctx.closePath();
    ctx.fill();
  } else if (sceneId === "scene2") {
    // Act II: Deep Starry Russian Night (Cana of Galilee & Mokroe)
    const sky = ctx.createLinearGradient(0, 0, 0, 900);
    sky.addColorStop(0.0, "#070b1a");
    sky.addColorStop(0.42, "#0f1936");
    sky.addColorStop(0.75, "#1b2848");
    sky.addColorStop(1.0, "#14111b");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1600, 900);

    // Milky Way celestial veil over Cana of Galilee
    const milky = ctx.createLinearGradient(180, 80, 1300, 580);
    milky.addColorStop(0, "rgba(202, 214, 255, 0)");
    milky.addColorStop(0.5, "rgba(218, 224, 255, 0.14)");
    milky.addColorStop(1, "rgba(202, 214, 255, 0)");
    ctx.fillStyle = milky;
    ctx.beginPath();
    ctx.ellipse(760, 270, 680, 110, -0.22, 0, Math.PI * 2);
    ctx.fill();

    const nightRandom = seededRandom(2202);
    for (let i = 0; i < 240; i++) {
      const sx = 10 + nightRandom() * 1580;
      const sy = 18 + nightRandom() * 520;
      const r = 0.65 + Math.pow(nightRandom(), 2) * 3.1;
      ctx.globalAlpha = 0.45 + nightRandom() * 0.5;
      ctx.fillStyle = nightRandom() > 0.8 ? "#e7ce91" : "#d5dfed";
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      if (i % 17 === 0) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(nightRandom() * Math.PI);
        ctx.strokeStyle = "rgba(230, 207, 145, 0.48)";
        ctx.lineWidth = 0.6 + nightRandom();
        ctx.beginPath();
        ctx.moveTo(-6 - nightRandom() * 5, 0);
        ctx.lineTo(6 + nightRandom() * 5, 0);
        ctx.moveTo(0, -6 - nightRandom() * 5);
        ctx.lineTo(0, 6 + nightRandom() * 5);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;

    // Golden crescent moon over the monastery
    ctx.fillStyle = "#f4d78b";
    ctx.beginPath();
    ctx.arc(360, 175, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0e1730";
    ctx.beginPath();
    ctx.arc(376, 165, 38, 0, Math.PI * 2);
    ctx.fill();

    // Pine forest horizon
    ctx.fillStyle = "#0e1320";
    ctx.fillRect(0, 585, 1600, 315);
    for (let x = -15; x < 1620; x += 34 + nightRandom() * 35) {
      const h = 60 + nightRandom() * 90;
      const halfWidth = 18 + nightRandom() * 17;
      const lean = (nightRandom() - 0.5) * 16;
      ctx.globalAlpha = 0.76 + nightRandom() * 0.24;
      ctx.beginPath();
      ctx.moveTo(x - halfWidth, 610 + nightRandom() * 9);
      ctx.lineTo(x + lean, 610 - h);
      ctx.lineTo(x + halfWidth, 610 + nightRandom() * 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Left: serene monastery dome under starlight
    ctx.fillStyle = "#161b2c";
    ctx.fillRect(190, 495, 240, 125);
    drawOnionDome(ctx, 310, 495, 32, 58, "#c7a45a", "#f5de9a");

    for (let i = 0; i < 9; i++) {
      dryBrushScumble(ctx, 1050 + nightRandom() * 270, 440 + nightRandom() * 210, 170, 110, i % 2 ? "#b84d32" : "#d77b44", 2500 + i);
    }

    ctx.fillStyle = "#2b1314";
    ctx.fillRect(960, 470, 460, 160);
    for (const wx of [1010, 1105, 1200, 1295]) {
      ctx.fillStyle = nightRandom() > 0.5 ? "#c58b45" : "#b7793c";
      ctx.beginPath();
      ctx.moveTo(wx + 1, 516);
      ctx.lineTo(wx + 51, 515 + nightRandom() * 3);
      ctx.lineTo(wx + 52, 577);
      ctx.lineTo(wx - 1, 575 + nightRandom() * 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#4d1414";
      ctx.lineWidth = 4;
      ctx.strokeRect(wx, 515, 52, 62);
    }
  } else if (sceneId === "scene3") {
    // Act III: Prussian-Blue Russian Winter Snowstorm
    const sky = ctx.createLinearGradient(0, 0, 0, 900);
    sky.addColorStop(0.0, "#091422");
    sky.addColorStop(0.4, "#13263d");
    sky.addColorStop(0.74, "#243f5c");
    sky.addColorStop(1.0, "#1c2d40");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1600, 900);

    dryBrushScumble(ctx, 780, 210, 175, 160, "#b7d2e6", 3301);
    dryBrushScumble(ctx, 770, 205, 80, 75, "#e0e8e8", 3302);

    const stormRandom = seededRandom(3303);
    for (let i = 0; i < 24; i++) {
      const y = 50 + i * 33 + (stormRandom() - 0.5) * 22;
      const points: Array<[number, number]> = [];
      for (let p = 0; p <= 24; p++) {
        const x = -40 + p * 70;
        points.push([x, y + Math.sin(p * 0.55 + i) * 22 + (stormRandom() - 0.5) * 12]);
      }
      taperedBrushStroke(ctx, points, `rgba(195,222,246,${0.045 + stormRandom() * 0.07})`, 14 + stormRandom() * 25);
    }

    // Snowdrifts & dark Russian town wooden eaves
    ctx.fillStyle = "#162434";
    ctx.fillRect(0, 560, 1600, 340);

    // Left: humble timber cottage silhouette (Marya Kondratyevna's)
    ctx.fillStyle = "#121b26";
    ctx.fillRect(120, 440, 340, 190);
    ctx.beginPath();
    ctx.moveTo(95, 445);
    ctx.lineTo(290, 355);
    ctx.lineTo(485, 445);
    ctx.closePath();
    ctx.fill();
    // Single dim tallow candle window
    ctx.fillStyle = "#c98b3e";
    ctx.fillRect(255, 495, 44, 54);

    // Right: Ivan's grander town parlor house silhouette
    ctx.fillStyle = "#151f2c";
    ctx.fillRect(1080, 415, 390, 225);
    ctx.fillStyle = "rgba(218, 134, 72, 0.55)";
    ctx.fillRect(1165, 480, 62, 86);
    ctx.fillRect(1285, 480, 62, 86);

    // Painted snowbanks across bottom
    const snowGrad = ctx.createLinearGradient(0, 610, 0, 900);
    snowGrad.addColorStop(0, "#7f9bb4");
    snowGrad.addColorStop(0.45, "#425972");
    snowGrad.addColorStop(1, "#1c2836");
    ctx.fillStyle = snowGrad;
    ctx.beginPath();
    ctx.moveTo(0, 900);
    ctx.lineTo(0, 650);
    ctx.quadraticCurveTo(420, 595, 820, 645);
    ctx.quadraticCurveTo(1240, 690, 1600, 625);
    ctx.lineTo(1600, 900);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 220; i++) {
      const x = stormRandom() * 1600;
      const y = stormRandom() * 860;
      ctx.fillStyle = `rgba(226,238,246,${0.22 + stormRandom() * 0.48})`;
      ctx.beginPath();
      ctx.arc(x, y, 0.7 + stormRandom() * 3.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Act IV: Grand Oak-Paneled Skotoprigonyevsk Courtroom
    const bg = ctx.createLinearGradient(0, 0, 0, 900);
    bg.addColorStop(0, "#1c110d");
    bg.addColorStop(0.5, "#2f1c13");
    bg.addColorStop(1, "#1a0f0a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1600, 900);

    // Tall arched courtroom windows letting in pale winter light
    for (const wx of [290, 800, 1310]) {
      const winGrad = ctx.createLinearGradient(wx, 110, wx, 590);
      winGrad.addColorStop(0, "#4c5c70");
      winGrad.addColorStop(0.55, "#8393a3");
      winGrad.addColorStop(1, "#4c5259");
      ctx.fillStyle = winGrad;
      ctx.beginPath();
      ctx.arc(wx, 230, 115, Math.PI, 0);
      ctx.lineTo(wx + 115, 575);
      ctx.lineTo(wx - 115, 575);
      ctx.closePath();
      ctx.fill();

      // Mullion grid
      ctx.strokeStyle = "#2b1911";
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx, 115);
      ctx.lineTo(wx, 575);
      ctx.moveTo(wx - 115, 290);
      ctx.lineTo(wx + 115, 290);
      ctx.moveTo(wx - 115, 430);
      ctx.lineTo(wx + 115, 430);
      ctx.stroke();
    }

    // Fluted oak pilasters & gilded mouldings between arches
    for (const px of [90, 545, 1055, 1510]) {
      ctx.fillStyle = "#3a2216";
      ctx.fillRect(px - 36, 90, 72, 740);
      ctx.strokeStyle = "#c99b49";
      ctx.lineWidth = 4;
      ctx.strokeRect(px - 36, 90, 72, 740);
      // Gilded capital
      ctx.fillStyle = "#c99b49";
      ctx.fillRect(px - 46, 86, 92, 22);
    }

    // Lower oak wainscot paneling
    ctx.fillStyle = "#26150e";
    ctx.fillRect(0, 590, 1600, 310);
    ctx.strokeStyle = "#9d7434";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 592);
    ctx.lineTo(1600, 592);
    ctx.stroke();

    for (let x = 35; x < 1560; x += 155) {
      ctx.strokeStyle = "rgba(182, 134, 62, 0.42)";
      ctx.lineWidth = 3;
      ctx.strokeRect(x, 620, 122, 185);
    }

    // Crimson imperial judicial banner behind the center bench
    ctx.fillStyle = "#5c1118";
    ctx.fillRect(670, 595, 260, 230);
    ctx.strokeStyle = "#d9ad54";
    ctx.lineWidth = 5;
    ctx.strokeRect(676, 601, 248, 218);
  }

  // Subtle painted theatre canvas vignette
  const vig = ctx.createRadialGradient(800, 440, 260, 800, 440, 960);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(8,4,3,0.48)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1600, 900);

  addCanvasGrain(ctx, 1600, 900, hashSeed(sceneId));
  return finalizeTexture(canvas);
}

export function createStageWingTexture(
  sceneId: SceneId,
  side: "left" | "right"
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 1024);
  ctx.clearRect(0, 0, 512, 1024);

  const random = seededRandom(hashSeed(`${sceneId}:${side}:wing`));

  if (sceneId === "scene1" || sceneId === "scene3") {
    // Painted Russian birch tree wing with alpha cutout edges
    const isWinter = sceneId === "scene3";
    // Birch trunks
    const trunks = side === "left"
      ? [{ x: 45, w: 69 }, { x: 153, w: 48 }, { x: 257, w: 31 }]
      : [{ x: 72, w: 45 }, { x: 139, w: 66 }, { x: 246, w: 39 }, { x: 314, w: 24 }];
    for (const t of trunks) {
      const grad = ctx.createLinearGradient(t.x, 0, t.x + t.w, 0);
      grad.addColorStop(0, isWinter ? "#7e95aa" : "#a89886");
      grad.addColorStop(0.55, isWinter ? "#d5e4f0" : "#e5d7c1");
      grad.addColorStop(1, isWinter ? "#546b80" : "#6c5b4b");
      ctx.fillStyle = grad;
      ctx.fillRect(t.x, 40, t.w, 984);

      // Birch bark horizontal marks
      ctx.fillStyle = isWinter ? "#243547" : "#2c221d";
      for (let y = 60 + random() * 25; y < 980; y += 23 + random() * 28) {
        const bw = t.w * (0.22 + random() * 0.55);
        const bx = t.x + random() * Math.max(8, t.w - bw);
        ctx.globalAlpha = 0.55 + random() * 0.42;
        ctx.fillRect(bx, y, bw, 2 + random() * 5);
      }
      ctx.globalAlpha = 1;
    }

    // Upper theatrical foliage / snow-laden canopy cutout
    ctx.fillStyle = isWinter ? "#253b52" : "#2d2119";
    for (let i = 0; i < 12 + (side === "right" ? 3 : 0); i++) {
      ctx.globalAlpha = 0.78 + random() * 0.22;
      ctx.beginPath();
      ctx.arc(45 + random() * 300, 65 + random() * 280, 48 + random() * 58, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (isWinter) {
      ctx.fillStyle = "rgba(218, 236, 250, 0.72)";
      for (let i = 0; i < 11; i++) {
        ctx.beginPath();
        ctx.ellipse(55 + random() * 275, 58 + random() * 230, 38 + random() * 42, 13 + random() * 22, (random() - 0.5) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Autumn dusk russet leaves
      ctx.fillStyle = "rgba(182, 108, 48, 0.55)";
      for (let i = 0; i < 16; i++) {
        ctx.globalAlpha = 0.35 + random() * 0.4;
        ctx.beginPath();
        ctx.arc(55 + random() * 285, 90 + random() * 280, 25 + random() * 42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  } else if (sceneId === "scene2") {
    // Act II: Left = moonlit monastery cypress/birch; Right = Mokroe red-gold feast banner & troika silhouette
    if (side === "left") {
      ctx.fillStyle = "#141d30";
      ctx.fillRect(0, 0, 175, 1024);
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.arc(165 + (i % 2) * 55, 110 + i * 95, 86, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(182, 206, 250, 0.25)";
      ctx.lineWidth = 4;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(170 + (i % 2) * 50, 110 + i * 95, 82, -0.7, 0.9);
        ctx.stroke();
      }
    } else {
      // Mokroe crimson & gold feast drapery + troika horse silhouette at bottom
      ctx.fillStyle = "#62131c";
      ctx.fillRect(0, 0, 220, 1024);
      ctx.strokeStyle = "#deb152";
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, 200, 1000);

      // Gold Russian Folk ornamental diamonds
      ctx.fillStyle = "#e0b354";
      for (let y = 110; y < 860; y += 108 + random() * 48) {
        const x = 104 + (random() - 0.5) * 22;
        const size = 25 + random() * 14;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((random() - 0.5) * 0.22);
        ctx.globalAlpha = 0.65 + random() * 0.32;
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.lineTo(size, 0);
        ctx.lineTo(0, size);
        ctx.lineTo(-size, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // Stylized troika horse head silhouette emerging near lower wing edge
      ctx.fillStyle = "#1c0e0e";
      ctx.beginPath();
      ctx.moveTo(180, 960);
      ctx.quadraticCurveTo(280, 820, 355, 760);
      ctx.quadraticCurveTo(385, 735, 360, 710);
      ctx.quadraticCurveTo(310, 695, 270, 730);
      ctx.lineTo(220, 770);
      ctx.lineTo(180, 790);
      ctx.closePath();
      ctx.fill();
      // Troika harness arch (duga)
      ctx.strokeStyle = "#e2b254";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(270, 750, 66, Math.PI * 1.05, Math.PI * 1.92);
      ctx.stroke();
    }
  } else {
    // Act IV: Carved oak courtroom balustrade & heavy crimson drapery wing
    ctx.fillStyle = "#2b170f";
    ctx.fillRect(0, 0, 195, 1024);
    ctx.strokeStyle = "#c99846";
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 178, 1004);

    // Crimson courtroom swag curtain on upper half
    ctx.fillStyle = "#5c1118";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(340, 0);
    ctx.quadraticCurveTo(295, 330, 180, 560);
    ctx.lineTo(0, 610);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#d9ad54";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(335, 0);
    ctx.quadraticCurveTo(290, 330, 176, 558);
    ctx.stroke();
  }

  addCanvasGrain(ctx, 512, 1024, hashSeed(`${sceneId}:${side}:grain`), true);
  return finalizeTexture(canvas);
}

export type StageFlatKind =
  | "monastery-arch"
  | "carriage"
  | "courtyard-arch"
  | "mokroe-arch"
  | "lodging-window"
  | "mirror-frame";

export function createStageFlatTexture(kind: StageFlatKind): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(640, 640);
  ctx.clearRect(0, 0, 640, 640);

  if (kind === "monastery-arch") {
    // Stone monastery cell archway with glowing icon-lamp inside
    ctx.fillStyle = "#3a2e28";
    ctx.beginPath();
    ctx.moveTo(56, 636);
    ctx.lineTo(56, 250);
    ctx.arc(320, 250, 264, Math.PI, 0);
    ctx.lineTo(584, 636);
    ctx.closePath();
    ctx.fill();

    // Inner recessed arch
    ctx.fillStyle = "#1b1210";
    ctx.beginPath();
    ctx.moveTo(132, 636);
    ctx.lineTo(132, 268);
    ctx.arc(320, 268, 188, Math.PI, 0);
    ctx.lineTo(508, 636);
    ctx.closePath();
    ctx.fill();

    // Painted stone blocks around arch
    ctx.strokeStyle = "rgba(218, 190, 148, 0.25)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(320, 258, 224, Math.PI, 0);
    ctx.stroke();

    dryBrushScumble(ctx, 320, 225, 120, 120, "#e6a44f", 4101);
    dryBrushScumble(ctx, 320, 220, 52, 64, "#f0cf83", 4102);

    // Icon frame
    ctx.fillStyle = "#8a5c22";
    ctx.fillRect(274, 165, 92, 114);
    ctx.strokeStyle = "#f2cf78";
    ctx.lineWidth = 5;
    ctx.strokeRect(274, 165, 92, 114);
    // Halo silhouette
    ctx.strokeStyle = "#fce092";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(320, 214, 24, 0, Math.PI * 2);
    ctx.stroke();
    // Hanging lamp chains
    ctx.strokeStyle = "#d9a94e";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(320, 82);
    ctx.lineTo(320, 142);
    ctx.stroke();
    ctx.fillStyle = "#ffdf8c";
    ctx.beginPath();
    ctx.arc(320, 148, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "carriage") {
    // 19th-Century painted wooden Russian carriage flat
    ctx.fillStyle = "#2b1610";
    ctx.strokeStyle = "#c99644";
    ctx.lineWidth = 5;

    // Carriage cabin
    ctx.beginPath();
    ctx.roundRect(140, 270, 285, 185, 24);
    ctx.fill();
    ctx.stroke();

    // Warm lantern-lit carriage window
    ctx.fillStyle = "#e6b45c";
    ctx.fillRect(210, 305, 140, 82);
    ctx.strokeStyle = "#3c1e12";
    ctx.lineWidth = 4;
    ctx.strokeRect(210, 305, 140, 82);

    // Coachman box
    ctx.fillStyle = "#361b12";
    ctx.fillRect(415, 320, 75, 115);
    ctx.strokeStyle = "#c99644";
    ctx.strokeRect(415, 320, 75, 115);

    // Carriage lamp
    dryBrushScumble(ctx, 485, 330, 46, 46, "#efbc67", 4201);

    // Spoked wooden wheels
    for (const [wx, wy, r] of [
      [195, 515, 76],
      [425, 528, 62],
    ]) {
      ctx.strokeStyle = "#b9863c";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(wx, wy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 3.5;
      for (let a = 0; a < 8; a++) {
        const rad = (a * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + Math.cos(rad) * r, wy + Math.sin(rad) * r);
        ctx.stroke();
      }
    }

    // Silhouette of harnessed horse in front
    ctx.fillStyle = "#1e120f";
    ctx.beginPath();
    ctx.ellipse(545, 425, 68, 36, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(575, 410);
    ctx.lineTo(605, 335);
    ctx.lineTo(632, 355);
    ctx.lineTo(600, 425);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(508, 445, 12, 130);
    ctx.fillRect(568, 445, 12, 130);
  } else if (kind === "courtyard-arch") {
    // Monastery courtyard stone wall & wrought iron arch with sacred lantern
    ctx.fillStyle = "#1d2436";
    ctx.fillRect(40, 290, 560, 345);
    ctx.fillStyle = "#0e1424";
    ctx.beginPath();
    ctx.arc(320, 330, 175, Math.PI, 0);
    ctx.lineTo(495, 635);
    ctx.lineTo(145, 635);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#8ca1c2";
    ctx.lineWidth = 5;
    ctx.stroke();

    // Wrought-iron filigree bars
    ctx.strokeStyle = "#182032";
    ctx.lineWidth = 5;
    for (let x = 185; x <= 455; x += 45) {
      ctx.beginPath();
      ctx.moveTo(x, 220);
      ctx.lineTo(x, 635);
      ctx.stroke();
    }

    // Sacred golden courtyard lantern
    dryBrushScumble(ctx, 320, 245, 135, 135, "#e5aa55", 4301);
    dryBrushScumble(ctx, 320, 242, 55, 70, "#f0d38b", 4302);
    ctx.fillStyle = "#ffe599";
    ctx.fillRect(304, 224, 32, 42);
    ctx.strokeStyle = "#483016";
    ctx.lineWidth = 4;
    ctx.strokeRect(304, 224, 32, 42);
  } else if (kind === "mokroe-arch") {
    // Festive Mokroe inn red-and-gold arch
    ctx.fillStyle = "#5c1218";
    ctx.beginPath();
    ctx.moveTo(30, 636);
    ctx.lineTo(30, 120);
    ctx.lineTo(610, 120);
    ctx.lineTo(610, 636);
    ctx.lineTo(525, 636);
    ctx.lineTo(525, 275);
    ctx.arc(320, 275, 205, 0, Math.PI, true);
    ctx.lineTo(115, 636);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#e2b254";
    ctx.lineWidth = 9;
    ctx.stroke();

    const rosetteRandom = seededRandom(2841);
    for (let x = 105; x <= 540; x += 68 + rosetteRandom() * 32) {
      const radius = 12 + rosetteRandom() * 10;
      ctx.save();
      ctx.translate(x, 166 + (rosetteRandom() - 0.5) * 10);
      ctx.rotate(rosetteRandom() * Math.PI);
      ctx.globalAlpha = 0.55 + rosetteRandom() * 0.35;
      ctx.fillStyle = rosetteRandom() > 0.5 ? "#d7b465" : "#c49a50";
      for (let petal = 0; petal < 6; petal++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.ellipse(0, radius * 0.55, radius * 0.28, radius * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } else if (kind === "lodging-window") {
    // Marya Kondratyevna's angled timber wall & frosted shuttered window
    ctx.fillStyle = "#1c1f24";
    ctx.fillRect(70, 50, 500, 586);
    ctx.strokeStyle = "#363a42";
    ctx.lineWidth = 6;
    ctx.strokeRect(70, 50, 500, 586);

    // Timber log lines
    ctx.strokeStyle = "rgba(10,12,16,0.55)";
    ctx.lineWidth = 4;
    for (let y = 100; y < 620; y += 52) {
      ctx.beginPath();
      ctx.moveTo(70, y);
      ctx.lineTo(570, y);
      ctx.stroke();
    }

    // Cold winter blue window pane
    const wg = ctx.createLinearGradient(200, 150, 440, 390);
    wg.addColorStop(0, "#4e7296");
    wg.addColorStop(0.55, "#2b4562");
    wg.addColorStop(1, "#18283b");
    ctx.fillStyle = wg;
    ctx.fillRect(210, 155, 220, 235);
    ctx.strokeStyle = "#10141a";
    ctx.lineWidth = 10;
    ctx.strokeRect(210, 155, 220, 235);
    ctx.beginPath();
    ctx.moveTo(320, 155);
    ctx.lineTo(320, 390);
    ctx.moveTo(210, 272);
    ctx.lineTo(430, 272);
    ctx.stroke();

    // Half-open dark wooden shutters
    ctx.fillStyle = "#292320";
    ctx.fillRect(128, 155, 76, 235);
    ctx.fillRect(436, 155, 76, 235);
  } else {
    // Ivan's Parlor ornate gilded mirror frame
    const gold = ctx.createLinearGradient(120, 40, 520, 580);
    gold.addColorStop(0, "#9c6d24");
    gold.addColorStop(0.35, "#f0cf7b");
    gold.addColorStop(0.7, "#b68232");
    gold.addColorStop(1, "#ebd080");

    // Outer ornate baroque oval
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.ellipse(320, 325, 215, 275, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner smoky spectral mirror glass
    const glass = ctx.createRadialGradient(290, 270, 20, 320, 325, 235);
    glass.addColorStop(0, "#3b4252");
    glass.addColorStop(0.5, "#1f2330");
    glass.addColorStop(1, "#101119");
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.ellipse(320, 325, 174, 234, 0, 0, Math.PI * 2);
    ctx.fill();

    // Diagonal antique mirror sheen
    ctx.strokeStyle = "rgba(235, 226, 206, 0.22)";
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(210, 175);
    ctx.lineTo(400, 465);
    ctx.stroke();

    // Top baroque crown crest
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(320, 48, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  addCanvasGrain(ctx, 640, 640, hashSeed(kind), true);
  return finalizeTexture(canvas);
}

const cameoCache = new Map<string, THREE.CanvasTexture>();

export function createCameoFaceTexture(avatarUrl: string): THREE.CanvasTexture {
  const existing = cameoCache.get(avatarUrl);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);
  const bg = ctx.createRadialGradient(256, 236, 30, 256, 256, 256);
  bg.addColorStop(0, "#e8d5b0");
  bg.addColorStop(0.72, "#b7976c");
  bg.addColorStop(1, "#4b3020");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  const tex = finalizeTexture(canvas);
  cameoCache.set(avatarUrl, tex);

  if (typeof window !== "undefined") {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      ctx.clearRect(0, 0, 512, 512);
      ctx.drawImage(img, 0, 0, 512, 512);

      ctx.save();
      ctx.globalCompositeOperation = "source-atop";
      const rim = ctx.createRadialGradient(256, 240, 142, 256, 256, 252);
      rim.addColorStop(0, "rgba(255,242,220,0)");
      rim.addColorStop(0.75, "rgba(74,42,24,0.12)");
      rim.addColorStop(1, "rgba(38,18,10,0.58)");
      ctx.fillStyle = rim;
      ctx.fillRect(0, 0, 512, 512);

      ctx.fillStyle = "rgba(139,52,43,0.075)";
      ctx.beginPath();
      ctx.ellipse(181, 286, 34, 20, -0.2, 0, Math.PI * 2);
      ctx.ellipse(331, 286, 34, 20, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(65,36,25,0.11)";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(159, 208);
      ctx.quadraticCurveTo(190, 192, 218, 207);
      ctx.moveTo(294, 207);
      ctx.quadraticCurveTo(324, 192, 353, 209);
      ctx.stroke();
      ctx.strokeStyle = "rgba(115,43,38,0.12)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(225, 346);
      ctx.quadraticCurveTo(256, 357, 287, 345);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = "rgba(183,139,70,0.82)";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.ellipse(256, 256, 236, 244, 0, 0, Math.PI * 2);
      ctx.stroke();
      tex.needsUpdate = true;
    };
    img.src = getCameoAvatarUrl(avatarUrl);
  }

  return tex;
}

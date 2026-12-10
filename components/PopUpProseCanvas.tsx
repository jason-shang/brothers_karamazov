"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import {
  ACTS,
  getActById,
  type ActDefinition,
  type CharacterEncounter,
  type PassageResult,
  type SceneId,
} from "@/lib/storyData";

export interface PopUpProseCanvasProps {
  activeScene: SceneId;
  selectedEncounter: CharacterEncounter | null;
  visitedIds: Set<string>;
  activePassages: PassageResult[];
  proseBurstNonce: number;
  onSelectEncounter: (encounter: CharacterEncounter) => void;
  onHoverEncounter?: (encounter: CharacterEncounter | null) => void;
}

interface StageRef {
  encounter: CharacterEncounter;
  root: THREE.Group;
  foldPivot: THREE.Group;
  facadePivot: THREE.Group;
  interiorLight: THREE.PointLight;
  standee: THREE.Mesh;
  pennant: THREE.Sprite;
  hitMesh: THREE.Mesh;
  openProgress: number;
  baseY: number;
}

interface FloatingWordItem {
  sprite: THREE.Sprite;
  baseX: number;
  baseZ: number;
  phase: number;
  speed: number;
  heightSpan: number;
}

interface ProseRibbonItem {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  texture: THREE.CanvasTexture;
  origin: THREE.Vector3;
  target: THREE.Vector3;
  phase: number;
  age: number;
  speed: number;
  arcRadius: number;
  laneOffset: number;
}

// Parabolic open-book page profile so every pop-up sits flush on the arched spread
function getPageSurfaceY(x: number): number {
  const ax = Math.min(Math.abs(x), 6.35);
  if (ax < 0.08) return 0.05;
  const u = ax / 6.35; // 0 at spine -> 1 at fore-edge
  const arch = Math.sin(u * Math.PI * 0.88) * 0.34;
  return 0.05 + arch + (1 - u) * 0.02;
}

function createArchedPageGeometry(side: -1 | 1, width = 6.25, depth = 8.45): THREE.BufferGeometry {
  const segX = 28;
  const segZ = 8;
  const geom = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const localX = pos.getX(i); // -width/2 .. +width/2
    const worldX = side === -1 ? localX - width / 2 : localX + width / 2;
    pos.setX(i, worldX);
    pos.setY(i, getPageSurfaceY(worldX));
  }
  geom.computeVertexNormals();
  return geom;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  firstLineIndent = 0
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  let lineIdx = 0;

  for (const word of words) {
    const allowed = lineIdx === 0 ? maxWidth - firstLineIndent : maxWidth;
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > allowed && current) {
      lines.push(current);
      current = word;
      lineIdx += 1;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function createPageTexture(act: ActDefinition, side: "left" | "right"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1280;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Aged cotton-rag parchment background
  const bg = ctx.createLinearGradient(side === "left" ? 1024 : 0, 0, side === "left" ? 0 : 1024, 0);
  bg.addColorStop(0, "#d8c6a3"); // subtle gutter shadow
  bg.addColorStop(0.08, "#efe2c6");
  bg.addColorStop(0.55, "#f4e8ce");
  bg.addColorStop(0.94, "#ebd9b7");
  bg.addColorStop(1, "#d9c29c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1280);

  // Soft paper fibers & foxing speckles
  for (let i = 0; i < 650; i++) {
    const fx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const fy = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const x = Math.abs(fx) * 1024;
    const y = Math.abs(fy) * 1280;
    const r = 0.6 + (i % 4) * 0.6;
    ctx.fillStyle = i % 3 === 0 ? "rgba(116, 86, 48, 0.055)" : "rgba(255, 250, 238, 0.07)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle engraved road & river map marks on the parchment
  ctx.save();
  ctx.strokeStyle = "rgba(86, 62, 40, 0.17)";
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  if (side === "left") {
    ctx.moveTo(220, 320);
    ctx.bezierCurveTo(390, 480, 620, 590, 990, 740);
    ctx.moveTo(410, 880);
    ctx.quadraticCurveTo(680, 960, 1010, 980);
  } else {
    ctx.moveTo(20, 740);
    ctx.bezierCurveTo(310, 690, 560, 520, 760, 360);
    ctx.moveTo(10, 980);
    ctx.quadraticCurveTo(330, 1010, 740, 880);
  }
  ctx.stroke();

  // Faint inked river band near lower spread
  ctx.setLineDash([]);
  ctx.strokeStyle =
    act.atmosphere === "snowstorm"
      ? "rgba(92, 118, 148, 0.24)"
      : act.atmosphere === "starlight"
        ? "rgba(68, 96, 138, 0.25)"
        : "rgba(94, 110, 122, 0.22)";
  ctx.lineWidth = 42;
  ctx.beginPath();
  if (side === "left") {
    ctx.moveTo(140, 1045);
    ctx.bezierCurveTo(460, 990, 720, 1060, 1024, 1015);
  } else {
    ctx.moveTo(0, 1015);
    ctx.bezierCurveTo(320, 970, 620, 1055, 920, 1005);
  }
  ctx.stroke();
  ctx.restore();

  // Double gold/sepia engraved border frame
  const mx = 66;
  const my = 66;
  ctx.strokeStyle = "rgba(128, 92, 46, 0.55)";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(mx, my, 1024 - mx * 2, 1280 - my * 2);
  ctx.strokeStyle = "rgba(176, 134, 62, 0.42)";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(mx + 10, my + 10, 1024 - (mx + 10) * 2, 1280 - (my + 10) * 2);

  // Running header
  ctx.fillStyle = "#5c4128";
  ctx.font = "600 22px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "center";
  const header = side === "left" ? act.runningHeaderLeft : act.runningHeaderRight;
  ctx.fillText(header, 512, 124);

  // Decorative hairline rule below header
  ctx.strokeStyle = "rgba(138, 98, 48, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(150, 144);
  ctx.lineTo(874, 144);
  ctx.stroke();

  // Chapter heading & Cyrillic epigraph
  ctx.fillStyle = "#7a231d";
  ctx.font = "italic 600 30px Georgia, serif";
  ctx.fillText(
    side === "left" ? `${act.actLabel} · ${act.title}` : act.russianTitle,
    512,
    196
  );

  ctx.fillStyle = "#5a3d27";
  ctx.font = "italic 23px Georgia, serif";
  const epigraph = side === "left" ? act.leftEpigraphRu : act.rightEpigraphRu;
  const epLines = wrapLines(ctx, epigraph, 740);
  epLines.slice(0, 2).forEach((ln, idx) => {
    ctx.fillText(ln, 512, 236 + idx * 30);
  });

  // Printed English literary prose paragraphs
  const paragraphs = side === "left" ? act.leftPageProse : act.rightPageProse;
  const dropCap = side === "left" ? act.dropCapLeft : act.dropCapRight;

  // Ornate illuminated drop-cap box
  const colX = 118;
  const colW = 788;
  let cursorY = 318;

  ctx.save();
  ctx.fillStyle = "rgba(136, 36, 30, 0.12)";
  ctx.fillRect(colX, cursorY - 8, 86, 86);
  ctx.strokeStyle = "#8a2922";
  ctx.lineWidth = 2;
  ctx.strokeRect(colX, cursorY - 8, 86, 86);
  ctx.fillStyle = "#8a2922";
  ctx.font = "700 68px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(dropCap, colX + 43, cursorY + 58);
  ctx.restore();

  ctx.textAlign = "left";
  ctx.fillStyle = "#2b1d14";
  ctx.font = "400 28px Georgia, 'Times New Roman', serif";

  paragraphs.forEach((para, pIdx) => {
    const textBody = pIdx === 0 ? para.slice(1) : para;
    const indent = pIdx === 0 ? 102 : 34;
    const lines = wrapLines(ctx, textBody, colW, indent);
    lines.forEach((ln, lIdx) => {
      if (cursorY > 1135) return;
      const xOffset = pIdx === 0 && lIdx < 3 ? colX + 102 : colX + (lIdx === 0 ? 34 : 0);
      ctx.fillText(ln, xOffset, cursorY + 24);
      cursorY += 40;
    });
    cursorY += 24;
  });

  // Subtle woodcut fleuron divider & folio page number
  ctx.fillStyle = "#7a5b38";
  ctx.font = "italic 24px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("❦", 512, 1148);
  ctx.font = "600 24px Georgia, serif";
  ctx.fillText(side === "left" ? act.pageNumbers[0] : act.pageNumbers[1], 512, 1188);

  // Subtle gutter shadow gradient overlay
  const gutterGrad = ctx.createLinearGradient(
    side === "left" ? 915 : 0,
    0,
    side === "left" ? 1024 : 109,
    0
  );
  if (side === "left") {
    gutterGrad.addColorStop(0, "rgba(32, 20, 12, 0)");
    gutterGrad.addColorStop(1, "rgba(28, 17, 10, 0.34)");
  } else {
    gutterGrad.addColorStop(0, "rgba(28, 17, 10, 0.34)");
    gutterGrad.addColorStop(1, "rgba(32, 20, 12, 0)");
  }
  ctx.fillStyle = gutterGrad;
  ctx.fillRect(side === "left" ? 915 : 0, 0, 109, 1280);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createPaperWoodcutTexture(
  baseHex: string,
  inkHex: string,
  variant: "facade" | "timber" | "roof" | "stone" | "interior"
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = inkHex;
  ctx.globalAlpha = 0.24;

  if (variant === "timber") {
    for (let y = 16; y < 256; y += 22) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.14;
    for (let x = 0; x < 256; x += 14) {
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 8, 256);
      ctx.stroke();
    }
  } else if (variant === "roof") {
    ctx.lineWidth = 1.6;
    for (let y = 12; y < 256; y += 18) {
      for (let x = (y % 36 === 0 ? 0 : 12); x < 256; x += 24) {
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI);
        ctx.stroke();
      }
    }
  } else if (variant === "stone") {
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 10; row++) {
      const y = row * 26;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      const offset = row % 2 === 0 ? 0 : 28;
      for (let x = offset; x < 256; x += 56) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 26);
        ctx.stroke();
      }
    }
  } else if (variant === "interior") {
    // Warm damask / wallpaper engraving lines
    ctx.globalAlpha = 0.18;
    for (let x = 12; x < 256; x += 24) {
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  } else {
    // Archival paper facade with fine woodcut hatching & carved trim border
    ctx.lineWidth = 1;
    for (let i = -256; i < 512; i += 14) {
      ctx.globalAlpha = 0.08;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 256);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 236, 236);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPennantTexture(
  name: string,
  landmark: string,
  visited: boolean,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 148;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, 512, 148);

  // Dark walnut cartouche with gold double border
  const r = 18;
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 114, r);
  ctx.fillStyle = "rgba(21, 15, 11, 0.88)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = visited ? "#f0cf7b" : accentHex;
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(21, 21, 470, 100, r - 5);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(235, 205, 138, 0.35)";
  ctx.stroke();

  // Name & short landmark
  ctx.fillStyle = "#f7ecd7";
  ctx.font = "600 34px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(visited ? `✦ ${name}` : name, 256, 66);

  ctx.fillStyle = "#d9bc82";
  ctx.font = "italic 23px Georgia, serif";
  ctx.fillText(landmark, 256, 102);

  // Small downward pointer pip
  ctx.fillStyle = visited ? "#f0cf7b" : accentHex;
  ctx.beginPath();
  ctx.moveTo(244, 128);
  ctx.lineTo(268, 128);
  ctx.lineTo(256, 144);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBilingualWordTexture(ru: string, en: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, 512, 128);
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(246, 201, 108, 0.72)";
  ctx.shadowBlur = 14;

  ctx.fillStyle = "rgba(255, 232, 178, 0.94)";
  ctx.font = "italic 600 38px Georgia, serif";
  ctx.fillText(`${ru}  ·  ${en}`, 256, 76);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createProseRibbonTexture(line: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, 1024, 160);

  // Translucent gilded parchment-ink ribbon strip
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, "rgba(245, 204, 114, 0)");
  grad.addColorStop(0.1, "rgba(245, 204, 114, 0.28)");
  grad.addColorStop(0.5, "rgba(255, 226, 152, 0.42)");
  grad.addColorStop(0.9, "rgba(245, 204, 114, 0.28)");
  grad.addColorStop(1, "rgba(245, 204, 114, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 38, 1024, 84);

  // Fine top & bottom golden calligraphic rules
  ctx.strokeStyle = "rgba(255, 224, 146, 0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, 42);
  ctx.lineTo(984, 42);
  ctx.moveTo(40, 118);
  ctx.lineTo(984, 118);
  ctx.stroke();

  // Glowing real Dostoevsky prose text
  ctx.save();
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#fff4d4";
  ctx.font = "italic 600 33px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const display = line.length > 74 ? `${line.slice(0, 72).trim()}…` : line;
  ctx.fillText(`“${display}”`, 512, 82);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCameoStandeeTexture(
  avatarUrl: string,
  accentHex: string,
  displayName: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const drawFrame = (img?: HTMLImageElement) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, 384, 512);

    // Arched cardstock silhouette
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(28, 494);
    ctx.lineTo(28, 190);
    ctx.arc(192, 190, 164, Math.PI, 0, false);
    ctx.lineTo(356, 494);
    ctx.closePath();
    ctx.fillStyle = "#1c130e";
    ctx.fill();
    ctx.clip();

    if (img) {
      const aspect = img.width / img.height;
      const targetW = 340;
      const targetH = 440;
      let drawW = targetW;
      let drawH = targetW / aspect;
      if (drawH < targetH) {
        drawH = targetH;
        drawW = targetH * aspect;
      }
      ctx.drawImage(img, 192 - drawW / 2, 24, drawW, drawH);

      // Warm candlelit vignette over portrait
      const vig = ctx.createRadialGradient(192, 210, 65, 192, 240, 230);
      vig.addColorStop(0, "rgba(255, 218, 155, 0.04)");
      vig.addColorStop(1, "rgba(18, 10, 6, 0.56)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, 384, 512);
    } else {
      ctx.fillStyle = "#3a281d";
      ctx.fillRect(0, 0, 384, 512);
    }

    // Bottom name ribbon inside cameo
    ctx.fillStyle = "rgba(18, 12, 9, 0.86)";
    ctx.fillRect(24, 424, 336, 72);
    ctx.fillStyle = "#f4e5c4";
    ctx.font = "600 26px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(displayName, 192, 466);
    ctx.restore();

    // Gold-leaf arched border
    ctx.beginPath();
    ctx.moveTo(28, 494);
    ctx.lineTo(28, 190);
    ctx.arc(192, 190, 164, Math.PI, 0, false);
    ctx.lineTo(356, 494);
    ctx.closePath();
    ctx.lineWidth = 10;
    ctx.strokeStyle = accentHex;
    ctx.stroke();

    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fff1c9";
    ctx.stroke();

    tex.needsUpdate = true;
  };

  drawFrame();

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => drawFrame(img);
  img.src = avatarUrl;

  return tex;
}

function createBirchTree(foliageHex: string, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: "#efe6d6",
    roughness: 0.85,
  });
  const markMat = new THREE.MeshStandardMaterial({ color: "#2b211b", roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: foliageHex,
    roughness: 0.75,
    side: THREE.DoubleSide,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.052, 0.95 * scale, 6), trunkMat);
  trunk.position.y = 0.47 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  // Subtle dark birch bark bands
  for (let i = 0; i < 3; i++) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.08), markMat);
    band.position.y = (0.22 + i * 0.22) * scale;
    g.add(band);
  }

  // Layered paper-cut leaf fans
  for (let i = 0; i < 3; i++) {
    const fan = new THREE.Mesh(
      new THREE.ConeGeometry((0.34 - i * 0.07) * scale, (0.42 - i * 0.05) * scale, 5),
      leafMat
    );
    fan.scale.z = 0.35; // Flat cardstock cut-out aesthetic!
    fan.position.y = (0.72 + i * 0.24) * scale;
    fan.rotation.y = i * 0.55;
    fan.castShadow = true;
    g.add(fan);
  }
  return g;
}

function createDecorativeIzba(
  paperTex: THREE.CanvasTexture,
  roofTex: THREE.CanvasTexture,
  timberTex: THREE.CanvasTexture,
  isSnowy: boolean
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.58, 0.62),
    new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.82 })
  );
  body.position.y = 0.29;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 0.42, 4),
    new THREE.MeshStandardMaterial({
      map: roofTex,
      color: isSnowy ? "#d7dfe8" : "#6e4730",
      roughness: 0.8,
    })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.78;
  roof.castShadow = true;
  g.add(roof);

  // Warm paper-lit window
  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.2),
    new THREE.MeshBasicMaterial({ color: "#ffcb77" })
  );
  win.position.set(0, 0.31, 0.316);
  g.add(win);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.25, 0.02),
    new THREE.MeshStandardMaterial({ map: paperTex, color: "#f5ebd6" })
  );
  frame.position.set(0, 0.31, 0.305);
  g.add(frame);

  return g;
}

function createMonasteryBackdrop(
  paperTex: THREE.CanvasTexture,
  goldMat: THREE.MeshStandardMaterial,
  isSnowy: boolean
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    color: isSnowy ? "#eef1f5" : "#f4e8d2",
    roughness: 0.82,
  });

  // Main sanctuary nave
  const nave = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.95, 0.85), wallMat);
  nave.position.y = 0.475;
  nave.castShadow = true;
  g.add(nave);

  // Central drum & golden onion dome
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.48, 12), wallMat);
  drum.position.set(0, 1.15, 0);
  g.add(drum);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), goldMat);
  dome.scale.set(1, 1.25, 1);
  dome.position.set(0, 1.54, 0);
  dome.castShadow = true;
  g.add(dome);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 8), goldMat);
  spire.position.set(0, 1.98, 0);
  g.add(spire);

  // Orthodox cross
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.24, 0.025), goldMat);
  crossV.position.set(0, 2.24, 0);
  g.add(crossV);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.025), goldMat);
  crossH.position.set(0, 2.27, 0);
  g.add(crossH);

  // Flanking smaller golden domes
  [-0.5, 0.5].forEach((ox) => {
    const sideDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 10), wallMat);
    sideDrum.position.set(ox, 1.06, 0.08);
    g.add(sideDrum);
    const sideDome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), goldMat);
    sideDome.scale.set(1, 1.2, 1);
    sideDome.position.set(ox, 1.32, 0.08);
    g.add(sideDome);
  });

  return g;
}

function createArchingBridge(timberTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: timberTex, color: "#7d5438", roughness: 0.85 });
  const deckSegments = 7;
  for (let i = 0; i < deckSegments; i++) {
    const u = i / (deckSegments - 1) - 0.5; // -0.5..0.5
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.72), woodMat);
    plank.position.set(u * 1.9, 0.16 + Math.cos(u * Math.PI) * 0.24, 0);
    plank.rotation.z = -Math.sin(u * Math.PI) * 0.32;
    plank.castShadow = true;
    g.add(plank);
  }
  // Bridge side rails
  [-0.32, 0.32].forEach((rz) => {
    for (let p = -2; p <= 2; p++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.05), woodMat);
      post.position.set(p * 0.42, 0.36 + (1 - Math.abs(p) * 0.2) * 0.12, rz);
      g.add(post);
    }
  });
  return g;
}

function createStreetLantern(): THREE.Group {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: "#26211e", metalness: 0.6, roughness: 0.4 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.76, 6), iron);
  post.position.y = 0.38;
  g.add(post);

  const glow = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    new THREE.MeshBasicMaterial({ color: "#ffd27d" })
  );
  glow.position.y = 0.8;
  g.add(glow);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.1, 4), iron);
  cap.position.y = 0.89;
  g.add(cap);
  return g;
}

function createTroikaSilhouette(): THREE.Group {
  const g = new THREE.Group();
  const darkPaper = new THREE.MeshStandardMaterial({ color: "#2d1f18", roughness: 0.8 });
  const goldTrim = new THREE.MeshStandardMaterial({ color: "#d4af5f", metalness: 0.6, roughness: 0.35 });

  // Carriage body
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.36), darkPaper);
  cabin.position.set(-0.15, 0.34, 0);
  cabin.castShadow = true;
  g.add(cabin);

  const goldBand = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.38), goldTrim);
  goldBand.position.set(-0.15, 0.36, 0);
  g.add(goldBand);

  // Wheels
  [-0.36, 0.06].forEach((wx) => {
    [-0.2, 0.2].forEach((wz) => {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 6, 12), darkPaper);
      wheel.position.set(wx, 0.15, wz);
      g.add(wheel);
    });
  });

  // Two stylized paper-cut horse silhouettes ahead
  [-0.09, 0.09].forEach((hz) => {
    const horse = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.06), darkPaper);
    horse.position.set(0.45, 0.26, hz);
    g.add(horse);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.05), darkPaper);
    neck.position.set(0.62, 0.4, hz);
    neck.rotation.z = -0.35;
    g.add(neck);
  });

  return g;
}

function buildCharacterStage(
  encounter: CharacterEncounter,
  visited: boolean,
  textures: {
    paperTex: THREE.CanvasTexture;
    timberTex: THREE.CanvasTexture;
    roofTex: THREE.CanvasTexture;
    stoneTex: THREE.CanvasTexture;
    interiorTex: THREE.CanvasTexture;
  },
  goldMat: THREE.MeshStandardMaterial
): StageRef {
  const root = new THREE.Group();
  const [px, pz] = encounter.position;
  const baseY = getPageSurfaceY(px);
  root.position.set(px, baseY, pz);
  root.rotation.y = encounter.facingAngle;

  // Fold pivot at bottom edge so the whole pop-up building folds flat during page turn!
  const foldPivot = new THREE.Group();
  root.add(foldPivot);

  const style = encounter.buildingStyle;
  const isWide = style === "courthouse-bench" || style === "inn-hall" || style === "monastery";
  const stageW = isWide ? 1.56 : 1.32;
  const stageH = style.startsWith("courthouse") ? 1.48 : style === "monastery" ? 1.42 : 1.24;
  const stageD = 1.08;

  // Scored paper baseplate seated on the book page
  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(stageW + 0.34, 0.045, stageD + 0.34),
    new THREE.MeshStandardMaterial({
      color: "#e6d5b4",
      roughness: 0.9,
    })
  );
  basePlate.position.y = 0.022;
  basePlate.receiveShadow = true;
  foldPivot.add(basePlate);

  // Gold filigree trim on baseplate
  const plateEdge = new THREE.Mesh(
    new THREE.BoxGeometry(stageW + 0.38, 0.018, stageD + 0.38),
    goldMat
  );
  plateEdge.position.y = 0.009;
  foldPivot.add(plateEdge);

  // Interior theater walls (back, left, right, floor, ceiling)
  const interiorBgHex =
    style === "inn-hall" || style === "parlor"
      ? "#4a1f1c"
      : style === "lodging"
        ? "#2c362c"
        : style === "courtyard" || style === "lane"
          ? "#1e2a3b"
          : "#3b291e";

  const interiorMat = new THREE.MeshStandardMaterial({
    map: textures.interiorTex,
    color: interiorBgHex,
    roughness: 0.85,
  });

  const exteriorMat = new THREE.MeshStandardMaterial({
    map:
      style === "monastery" || style.startsWith("courthouse")
        ? textures.stoneTex
        : style === "carriage"
          ? textures.paperTex
          : textures.timberTex,
    color:
      style === "monastery"
        ? "#f5ebd8"
        : style.startsWith("courthouse")
          ? "#e8decb"
          : style === "carriage"
            ? "#36201a"
            : style === "inn-hall" || style === "inn-side"
              ? "#9c5e3c"
              : "#d6bf9b",
    roughness: 0.78,
  });

  // Floor inside stage
  const stageFloor = new THREE.Mesh(
    new THREE.BoxGeometry(stageW - 0.04, 0.04, stageD - 0.04),
    new THREE.MeshStandardMaterial({ color: "#4d3221", roughness: 0.85 })
  );
  stageFloor.position.y = 0.055;
  stageFloor.receiveShadow = true;
  foldPivot.add(stageFloor);

  // Back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(stageW, stageH, 0.06), interiorMat);
  backWall.position.set(0, stageH / 2 + 0.04, -stageD / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  foldPivot.add(backWall);

  // Exterior back skin
  const backOuter = new THREE.Mesh(new THREE.BoxGeometry(stageW + 0.02, stageH, 0.03), exteriorMat);
  backOuter.position.set(0, stageH / 2 + 0.04, -stageD / 2 - 0.04);
  foldPivot.add(backOuter);

  // Left & Right side walls
  [-1, 1].forEach((dir) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, stageH, stageD), exteriorMat);
    sideWall.position.set((dir * stageW) / 2, stageH / 2 + 0.04, 0);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    foldPivot.add(sideWall);

    // Gilded proscenium arch pilasters on front corners
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.075, stageH + 0.04, 0.08), goldMat);
    pilaster.position.set((dir * stageW) / 2, stageH / 2 + 0.04, stageD / 2 - 0.01);
    foldPivot.add(pilaster);
  });

  // Top proscenium cornice
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(stageW + 0.14, 0.08, stageD + 0.08), goldMat);
  cornice.position.set(0, stageH + 0.07, 0);
  foldPivot.add(cornice);

  // Architectural roof / crown distinctive to each landmark!
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofTex,
    color:
      style === "monastery"
        ? "#405c4d"
        : style.startsWith("courthouse")
          ? "#3b3530"
          : style === "carriage"
            ? "#241612"
            : style === "lane" || style === "lodging"
              ? "#cdd8e3"
              : "#693827",
    roughness: 0.78,
  });

  if (style === "monastery") {
    const gable = new THREE.Mesh(new THREE.BoxGeometry(stageW + 0.06, 0.2, stageD + 0.04), roofMat);
    gable.position.set(0, stageH + 0.2, 0);
    foldPivot.add(gable);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.32, 12), exteriorMat);
    drum.position.set(0, stageH + 0.44, -0.05);
    foldPivot.add(drum);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), goldMat);
    dome.scale.set(1, 1.24, 1);
    dome.position.set(0, stageH + 0.76, -0.05);
    foldPivot.add(dome);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.24, 0.025), goldMat);
    crossV.position.set(0, stageH + 1.18, -0.05);
    foldPivot.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.025), goldMat);
    crossH.position.set(0, stageH + 1.21, -0.05);
    foldPivot.add(crossH);
  } else if (style.startsWith("courthouse")) {
    // Classical pediment + golden scales crest
    const pediment = new THREE.Mesh(new THREE.ConeGeometry(stageW * 0.65, 0.5, 4), roofMat);
    pediment.rotation.y = Math.PI / 4;
    pediment.scale.z = 0.72;
    pediment.position.set(0, stageH + 0.34, 0);
    pediment.castShadow = true;
    foldPivot.add(pediment);

    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
    crest.position.set(0, stageH + 0.64, 0.05);
    foldPivot.add(crest);
  } else if (style === "carriage") {
    // Curved coach roof + gilded brass coach wheels on the flanks
    const coachRoof = new THREE.Mesh(
      new THREE.CylinderGeometry(stageD * 0.52, stageD * 0.55, stageW + 0.06, 10, 1, false, 0, Math.PI),
      roofMat
    );
    coachRoof.rotation.z = Math.PI / 2;
    coachRoof.position.set(0, stageH + 0.08, 0);
    foldPivot.add(coachRoof);

    [-stageW * 0.42, stageW * 0.42].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 8, 16), goldMat);
      wheel.position.set(wx, 0.24, stageD / 2 + 0.06);
      foldPivot.add(wheel);
    });
  } else if (style === "courtyard" || style === "lane") {
    // Open starry archway / snow-draped timber gate
    const archTop = new THREE.Mesh(
      new THREE.TorusGeometry(stageW * 0.48, 0.075, 8, 18, Math.PI),
      exteriorMat
    );
    archTop.position.set(0, stageH + 0.08, 0);
    foldPivot.add(archTop);
    const lantern = createStreetLantern();
    lantern.position.set(stageW * 0.56, 0.04, stageD * 0.35);
    foldPivot.add(lantern);
  } else {
    // Traditional pitched Russian roof with carved gable & chimney
    const roof = new THREE.Mesh(new THREE.ConeGeometry(stageW * 0.72, 0.62, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.z = 0.86;
    roof.position.set(0, stageH + 0.39, 0);
    roof.castShadow = true;
    foldPivot.add(roof);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.14), exteriorMat);
    chimney.position.set(stageW * 0.25, stageH + 0.52, -0.15);
    foldPivot.add(chimney);
  }

  // Interior miniature props (icon / table / velvet sofa / witness rail / candle)
  const propWood = new THREE.MeshStandardMaterial({ color: "#5e3622", roughness: 0.75 });
  if (style === "monastery") {
    const iconFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.04), goldMat);
    iconFrame.position.set(-0.34, 0.78, -stageD / 2 + 0.06);
    foldPivot.add(iconFrame);
  } else if (style === "tavern-west" || style === "tavern-east" || style === "inn-hall") {
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.32, 10), propWood);
    table.position.set(0.34, 0.22, 0.12);
    foldPivot.add(table);
    const lampShade = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.1, 10),
      new THREE.MeshStandardMaterial({ color: "#2d6b47", emissive: "#1a422b", roughness: 0.5 })
    );
    lampShade.position.set(0.34, 0.88, 0.12);
    foldPivot.add(lampShade);
  } else if (style === "parlor") {
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.26, 0.26),
      new THREE.MeshStandardMaterial({ color: "#781f22", roughness: 0.85 })
    );
    sofa.position.set(-0.28, 0.18, -0.15);
    foldPivot.add(sofa);
  } else if (style.startsWith("courthouse")) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(stageW - 0.18, 0.26, 0.07), propWood);
    rail.position.set(0, 0.2, 0.28);
    foldPivot.add(rail);
  }

  // Glowing miniature candle inside every stage
  const candleStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.032, 0.18, 8),
    new THREE.MeshStandardMaterial({ color: "#faf0d7", roughness: 0.6 })
  );
  candleStick.position.set(-stageW * 0.32, 0.15, 0.22);
  foldPivot.add(candleStick);

  const flame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.048, 0),
    new THREE.MeshBasicMaterial({ color: "#ffe191" })
  );
  flame.position.set(-stageW * 0.32, 0.28, 0.22);
  foldPivot.add(flame);

  // Character arched gilded cameo standee waiting inside the stage
  const standeeTex = createCameoStandeeTexture(
    encounter.avatar,
    encounter.accentColor,
    encounter.displayName
  );
  const standeeMat = new THREE.MeshStandardMaterial({
    map: standeeTex,
    transparent: true,
    alphaTest: 0.1,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const standee = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.0), standeeMat);
  standee.position.set(0, 0.58, -0.06);
  foldPivot.add(standee);

  // Warm interior theatrical PointLight (ramps up when cutaway stage opens)
  const interiorLight = new THREE.PointLight(encounter.interiorGlow, 0.55, 4.6, 1.6);
  interiorLight.position.set(0, stageH * 0.7, 0.25);
  foldPivot.add(interiorLight);

  // HINGED FRONT PAPER FACADE (pivots open along the left crease!)
  const facadePivot = new THREE.Group();
  facadePivot.position.set(-stageW / 2, 0.04, stageD / 2);
  foldPivot.add(facadePivot);

  const facadeMesh = new THREE.Mesh(
    new THREE.BoxGeometry(stageW, stageH, 0.055),
    new THREE.MeshStandardMaterial({
      map: textures.paperTex,
      color:
        style === "carriage"
          ? "#3b221a"
          : style === "monastery"
            ? "#f5ebd5"
            : style.startsWith("courthouse")
              ? "#efe5d1"
              : "#e6d2b1",
      roughness: 0.8,
    })
  );
  facadeMesh.position.set(stageW / 2, stageH / 2, 0);
  facadeMesh.castShadow = true;
  facadeMesh.receiveShadow = true;
  facadePivot.add(facadeMesh);

  // Woodcut architectural door & glowing paper-cut windows on the front facade
  const doorMat = new THREE.MeshStandardMaterial({ color: "#4a2c1c", roughness: 0.8 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.58, 0.025), doorMat);
  door.position.set(stageW / 2, 0.3, 0.032);
  facadePivot.add(door);

  const doorTrim = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.62, 0.015), goldMat);
  doorTrim.position.set(stageW / 2, 0.31, 0.026);
  facadePivot.add(doorTrim);

  // Warm glowing cut-paper windows flanking the door
  [-stageW * 0.29, stageW * 0.29].forEach((wx) => {
    const winGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.28),
      new THREE.MeshBasicMaterial({ color: encounter.interiorGlow })
    );
    winGlow.position.set(stageW / 2 + wx, stageH * 0.62, 0.032);
    facadePivot.add(winGlow);

    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.016), goldMat);
    winFrame.position.set(stageW / 2 + wx, stageH * 0.62, 0.026);
    facadePivot.add(winFrame);
  });

  // Floating museum-style gilded pennant above building
  const pennantTex = createPennantTexture(
    encounter.displayName,
    encounter.shortLandmark,
    visited,
    encounter.accentColor
  );
  const pennantMat = new THREE.SpriteMaterial({
    map: pennantTex,
    transparent: true,
    depthWrite: false,
  });
  const pennant = new THREE.Sprite(pennantMat);
  pennant.scale.set(1.92, 0.56, 1);
  pennant.position.set(0, stageH + (style === "monastery" ? 1.56 : 1.05), 0);
  foldPivot.add(pennant);

  // Generous invisible raycast hit box covering the building & pennant
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(stageW + 0.55, stageH + 1.6, stageD + 0.55),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.set(0, (stageH + 1.2) / 2, 0);
  hitMesh.userData = { encounterId: encounter.id };
  foldPivot.add(hitMesh);

  return {
    encounter,
    root,
    foldPivot,
    facadePivot,
    interiorLight,
    standee,
    pennant,
    hitMesh,
    openProgress: 0,
    baseY,
  };
}

export default function PopUpProseCanvas({
  activeScene,
  selectedEncounter,
  visitedIds,
  activePassages,
  proseBurstNonce,
  onSelectEncounter,
  onHoverEncounter,
}: PopUpProseCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Keep fresh props accessible inside the animation loop without remounting WebGL
  const scenePropRef = useRef<SceneId>(activeScene);
  const selectedRef = useRef<CharacterEncounter | null>(selectedEncounter);
  const visitedRef = useRef<Set<string>>(visitedIds);
  const passagesRef = useRef<PassageResult[]>(activePassages);
  const onSelectRef = useRef(onSelectEncounter);
  const onHoverRef = useRef(onHoverEncounter);

  // Imperative hooks into the Three.js scene triggered by prop changes
  const triggerActTurnRef = useRef<((nextScene: SceneId) => void) | null>(null);
  const triggerRibbonUpdateRef = useRef<((passages: PassageResult[], burst: boolean) => void) | null>(
    null
  );
  const refreshPennantsRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelectEncounter;
    onHoverRef.current = onHoverEncounter;
  }, [onSelectEncounter, onHoverEncounter]);

  useEffect(() => {
    selectedRef.current = selectedEncounter;
  }, [selectedEncounter]);

  useEffect(() => {
    visitedRef.current = visitedIds;
    refreshPennantsRef.current?.();
  }, [visitedIds]);

  useEffect(() => {
    passagesRef.current = activePassages;
    triggerRibbonUpdateRef.current?.(activePassages, false);
  }, [activePassages]);

  useEffect(() => {
    if (proseBurstNonce > 0) {
      triggerRibbonUpdateRef.current?.(passagesRef.current, true);
    }
  }, [proseBurstNonce]);

  useEffect(() => {
    if (scenePropRef.current !== activeScene) {
      scenePropRef.current = activeScene;
      triggerActTurnRef.current?.(activeScene);
    }
  }, [activeScene]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Renderer, Scene, Camera
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialAct = getActById(scenePropRef.current);
    scene.background = new THREE.Color(initialAct.skyTint);
    scene.fog = new THREE.FogExp2(initialAct.skyTint, 0.028);

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      90
    );
    camera.position.set(0, 8.8, 11.4);

    // 2. Lighting — warm candlelit reading library + directional ink-paper highlights
    const hemiLight = new THREE.HemisphereLight(initialAct.lampColor, "#1a120d", 0.78);
    scene.add(hemiLight);

    const keyLamp = new THREE.SpotLight(initialAct.lampColor, 3.2, 42, Math.PI * 0.42, 0.55, 1.1);
    keyLamp.position.set(1.5, 13.5, 6.2);
    keyLamp.castShadow = true;
    keyLamp.shadow.mapSize.set(2048, 2048);
    keyLamp.shadow.bias = -0.0005;
    scene.add(keyLamp);

    const rimLight = new THREE.DirectionalLight("#9db8e0", 0.55);
    rimLight.position.set(-9, 7, -8);
    scene.add(rimLight);

    // 3. Shared Procedural Textures & Materials
    const sharedTextures = {
      paperTex: createPaperWoodcutTexture("#f3e6cc", "#3b291d", "facade"),
      timberTex: createPaperWoodcutTexture("#c8a87e", "#3d2415", "timber"),
      roofTex: createPaperWoodcutTexture("#6e402b", "#24130b", "roof"),
      stoneTex: createPaperWoodcutTexture("#ede2cc", "#4b3b2d", "stone"),
      interiorTex: createPaperWoodcutTexture("#5c2d25", "#240f0c", "interior"),
    };

    const goldMat = new THREE.MeshStandardMaterial({
      color: "#d9b35b",
      metalness: 0.72,
      roughness: 0.3,
    });

    // 4. Antique Dark Library Study Desk
    const desk = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 42),
      new THREE.MeshStandardMaterial({
        color: "#140e0a",
        roughness: 0.92,
        metalness: 0.06,
      })
    );
    desk.rotation.x = -Math.PI / 2;
    desk.position.y = -0.58;
    desk.receiveShadow = true;
    scene.add(desk);

    // 5. The Open Antique Leather-Bound Edition of The Brothers Karamazov
    const bookGroup = new THREE.Group();
    scene.add(bookGroup);

    const leatherMat = new THREE.MeshStandardMaterial({
      color: "#2b1410",
      roughness: 0.72,
      metalness: 0.1,
    });

    // Left & right hardcover leather boards
    const leftBoard = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 9.15), leatherMat);
    leftBoard.position.set(-3.45, -0.46, 0);
    leftBoard.receiveShadow = true;
    bookGroup.add(leftBoard);

    const rightBoard = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 9.15), leatherMat);
    rightBoard.position.set(3.45, -0.46, 0);
    rightBoard.receiveShadow = true;
    bookGroup.add(rightBoard);

    // Embossed gold corner filigree plates on hardcover boards
    [
      [-6.55, -4.28],
      [-6.55, 4.28],
      [6.55, -4.28],
      [6.55, 4.28],
    ].forEach(([cx, cz]) => {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.55), goldMat);
      corner.position.set(cx, -0.455, cz);
      bookGroup.add(corner);
    });

    // Bound central spine cylinder with 5 gold ribs
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 9.18, 16), leatherMat);
    spine.rotation.x = Math.PI / 2;
    spine.position.set(0, -0.34, 0);
    bookGroup.add(spine);

    for (let r = -2; r <= 2; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.022, 8, 18), goldMat);
      rib.position.set(0, -0.34, r * 1.7);
      bookGroup.add(rib);
    }

    // Gilded stacked page blocks beneath left & right spreads
    const gildedEdgeMat = new THREE.MeshStandardMaterial({
      color: "#cca85e",
      metalness: 0.45,
      roughness: 0.42,
    });
    const leftBlock = new THREE.Mesh(new THREE.BoxGeometry(6.24, 0.42, 8.44), gildedEdgeMat);
    leftBlock.position.set(-3.14, -0.17, 0);
    leftBlock.castShadow = true;
    leftBlock.receiveShadow = true;
    bookGroup.add(leftBlock);

    const rightBlock = new THREE.Mesh(new THREE.BoxGeometry(6.24, 0.42, 8.44), gildedEdgeMat);
    rightBlock.position.set(3.14, -0.17, 0);
    rightBlock.castShadow = true;
    rightBlock.receiveShadow = true;
    bookGroup.add(rightBlock);

    // Cache procedural page textures per Act
    const pageTextureCache = new Map<
      SceneId,
      { left: THREE.CanvasTexture; right: THREE.CanvasTexture }
    >();
    const getActPages = (id: SceneId) => {
      const cached = pageTextureCache.get(id);
      if (cached) return cached;
      const actDef = getActById(id);
      const pair = {
        left: createPageTexture(actDef, "left"),
        right: createPageTexture(actDef, "right"),
      };
      pageTextureCache.set(id, pair);
      return pair;
    };

    const initPages = getActPages(initialAct.id);
    const leftPageMat = new THREE.MeshStandardMaterial({
      map: initPages.left,
      roughness: 0.88,
      metalness: 0.02,
    });
    const rightPageMat = new THREE.MeshStandardMaterial({
      map: initPages.right,
      roughness: 0.88,
      metalness: 0.02,
    });

    const leftPageMesh = new THREE.Mesh(createArchedPageGeometry(-1), leftPageMat);
    leftPageMesh.receiveShadow = true;
    bookGroup.add(leftPageMesh);

    const rightPageMesh = new THREE.Mesh(createArchedPageGeometry(1), rightPageMat);
    rightPageMesh.receiveShadow = true;
    bookGroup.add(rightPageMesh);

    // Crimson silk bookmark ribbon draped down the central spine & spilling over the fore-edge
    const ribbonPoints = [
      new THREE.Vector3(0, 0.08, -4.3),
      new THREE.Vector3(0.03, 0.08, 0),
      new THREE.Vector3(0.1, 0.08, 4.18),
      new THREE.Vector3(0.18, -0.22, 4.55),
      new THREE.Vector3(0.28, -0.5, 5.15),
    ];
    const ribbonCurve = new THREE.CatmullRomCurve3(ribbonPoints);
    const silkRibbon = new THREE.Mesh(
      new THREE.TubeGeometry(ribbonCurve, 28, 0.055, 6, false),
      new THREE.MeshStandardMaterial({ color: "#8c1f24", roughness: 0.65 })
    );
    silkRibbon.scale.set(1.6, 0.32, 1);
    bookGroup.add(silkRibbon);

    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 8), goldMat);
    tassel.position.set(0.45, -0.45, 5.22);
    tassel.rotation.x = Math.PI * 0.42;
    bookGroup.add(tassel);

    // 6. Mechanical 3D Turning Page Sheet (arcs smoothly across the spine during Act switch!)
    const turnGeom = new THREE.PlaneGeometry(6.24, 8.44, 24, 6);
    turnGeom.rotateX(-Math.PI / 2);
    turnGeom.translate(3.12, 0, 0); // Anchor pivot right at x = 0 spine
    const turnBaseX = new Float32Array(turnGeom.attributes.position.count);
    const turnBaseZ = new Float32Array(turnGeom.attributes.position.count);
    for (let i = 0; i < turnGeom.attributes.position.count; i++) {
      turnBaseX[i] = turnGeom.attributes.position.getX(i);
      turnBaseZ[i] = turnGeom.attributes.position.getZ(i);
    }

    const turningPageMat = new THREE.MeshStandardMaterial({
      map: initPages.right,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const turningPageMesh = new THREE.Mesh(turnGeom, turningPageMat);
    turningPageMesh.position.set(0, 0.14, 0);
    turningPageMesh.visible = false;
    turningPageMesh.castShadow = true;
    bookGroup.add(turningPageMesh);

    // 7. Dynamic Act Diorama Container, Floating Bilingual Words, & Atmospheric Particles
    const dioramaRoot = new THREE.Group();
    scene.add(dioramaRoot);

    const floatingWordGroup = new THREE.Group();
    scene.add(floatingWordGroup);

    const proseRibbonGroup = new THREE.Group();
    scene.add(proseRibbonGroup);

    let activeStages: StageRef[] = [];
    let decorativePivots: THREE.Group[] = [];
    let floatingWords: FloatingWordItem[] = [];
    let activeRibbons: ProseRibbonItem[] = [];

    // Atmospheric seasonal particles (gold dusk dust / starlight / snowstorm / courtroom dust)
    const PARTICLE_COUNT = 260;
    const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
    const particleSpeeds = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 18;
      particlePositions[i * 3 + 1] = 0.5 + Math.random() * 8.5;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
      particleSpeeds[i] = 0.25 + Math.random() * 0.75;
    }
    const particleGeom = new THREE.BufferGeometry();
    particleGeom.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: "#ffe3a3",
      size: 0.085,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const atmosphereParticles = new THREE.Points(particleGeom, particleMat);
    scene.add(atmosphereParticles);

    // Golden Prose Word-Motes surging off the open page into the cutaway stage
    const MOTE_COUNT = 95;
    const motePositions = new Float32Array(MOTE_COUNT * 3);
    const motePhases = new Float32Array(MOTE_COUNT);
    for (let i = 0; i < MOTE_COUNT; i++) {
      motePhases[i] = Math.random();
    }
    const moteGeom = new THREE.BufferGeometry();
    moteGeom.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: "#ffd97d",
      size: 0.11,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const proseMotes = new THREE.Points(moteGeom, moteMat);
    scene.add(proseMotes);

    let moteBurstEnergy = 0;

    function disposeObjectTree(obj: THREE.Object3D) {
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (mesh.geometry) mesh.geometry.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            if (!m || m === goldMat) return;
            const std = m as THREE.MeshStandardMaterial;
            if (
              std.map &&
              std.map !== sharedTextures.paperTex &&
              std.map !== sharedTextures.timberTex &&
              std.map !== sharedTextures.roofTex &&
              std.map !== sharedTextures.stoneTex &&
              std.map !== sharedTextures.interiorTex
            ) {
              std.map.dispose();
            }
            m.dispose();
          });
        } else if ((child as THREE.Sprite).isSprite) {
          const sprite = child as THREE.Sprite;
          sprite.material.map?.dispose();
          sprite.material.dispose();
        }
      });
    }

    function clearProseRibbons() {
      activeRibbons.forEach((r) => {
        proseRibbonGroup.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.texture.dispose();
        r.material.dispose();
      });
      activeRibbons = [];
    }

    function spawnProseRibbons(passages: PassageResult[], burst: boolean) {
      clearProseRibbons();
      const targetEnc = selectedRef.current;
      if (!targetEnc || passages.length === 0) return;

      const stage = activeStages.find((s) => s.encounter.id === targetEnc.id);
      if (!stage) return;

      const [sx, sz] = targetEnc.position;
      const baseY = getPageSurfaceY(sx);

      // Compute world direction in front of the open cutaway stage
      const forward = new THREE.Vector3(
        Math.sin(targetEnc.facingAngle),
        0,
        Math.cos(targetEnc.facingAngle)
      );
      const right = new THREE.Vector3(forward.z, 0, -forward.x);

      const count = Math.min(passages.length, 4);
      for (let i = 0; i < count; i++) {
        const passage = passages[i];
        const tex = createProseRibbonTexture(passage.ribbonLine, targetEnc.accentColor);
        const geom = new THREE.PlaneGeometry(2.55, 0.34, 28, 2);
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const mesh = new THREE.Mesh(geom, mat);
        proseRibbonGroup.add(mesh);

        const lateral = (i - (count - 1) / 2) * 0.65;
        const origin = new THREE.Vector3(sx, baseY + 0.08, sz)
          .addScaledVector(forward, 1.45 + (i % 2) * 0.35)
          .addScaledVector(right, lateral);
        const target = new THREE.Vector3(sx, baseY + 1.05 + (i % 3) * 0.28, sz)
          .addScaledVector(forward, 0.38)
          .addScaledVector(right, lateral * 0.35);

        activeRibbons.push({
          mesh,
          material: mat,
          texture: tex,
          origin,
          target,
          phase: i * 0.24,
          age: burst ? 0 : i * 0.22,
          speed: 0.15 + i * 0.018,
          arcRadius: 0.32 + (i % 2) * 0.18,
          laneOffset: lateral,
        });
      }

      moteBurstEnergy = burst ? 1.5 : 0.9;
    }

    function mountActDiorama(act: ActDefinition, startFolded: boolean) {
      // Clear previous diorama & bilingual words
      while (dioramaRoot.children.length > 0) {
        const c = dioramaRoot.children[0];
        dioramaRoot.remove(c);
        disposeObjectTree(c);
      }
      while (floatingWordGroup.children.length > 0) {
        const c = floatingWordGroup.children[0];
        floatingWordGroup.remove(c);
        disposeObjectTree(c);
      }
      clearProseRibbons();
      activeStages = [];
      decorativePivots = [];
      floatingWords = [];

      const isSnowy = act.atmosphere === "snowstorm";

      // Update atmosphere & lighting
      scene.background = new THREE.Color(act.skyTint);
      (scene.fog as THREE.FogExp2).color.set(act.skyTint);
      hemiLight.color.set(act.lampColor);
      keyLamp.color.set(act.lampColor);
      particleMat.color.set(
        isSnowy ? "#edf4ff" : act.atmosphere === "starlight" ? "#cfe2ff" : "#ffdf99"
      );
      particleMat.size = isSnowy ? 0.11 : 0.08;

      // Helper to add fold-animated pop-up props
      const addPopUpProp = (obj: THREE.Object3D, x: number, z: number, rotY = 0) => {
        const wrap = new THREE.Group();
        wrap.position.set(x, getPageSurfaceY(x), z);
        wrap.rotation.y = rotY;
        const pivot = new THREE.Group();
        pivot.rotation.x = startFolded ? -Math.PI * 0.48 : 0;
        pivot.add(obj);
        wrap.add(pivot);
        dioramaRoot.add(wrap);
        decorativePivots.push(pivot);
      };

      // 1. Iconic Orthodox Monastery silhouette on the upper-left rise (unless Act I has interactive Monastery right there)
      if (act.id !== "scene1") {
        addPopUpProp(
          createMonasteryBackdrop(sharedTextures.paperTex, goldMat, isSnowy),
          -4.55,
          -2.75,
          0.32
        );
      } else {
        // Additional monastery belfry beside Zossima's cell
        const belfry = createMonasteryBackdrop(sharedTextures.paperTex, goldMat, false);
        belfry.scale.setScalar(0.76);
        addPopUpProp(belfry, -5.1, -2.8, 0.25);
      }

      // 2. Arching wooden pop-up bridge uniting the left & right pages across the lower gutter
      addPopUpProp(createArchingBridge(sharedTextures.timberTex), 0, 2.75, 0.05);

      // 3. Birch groves framing the town
      const birchSpots: Array<[number, number, number]> = [
        [-5.35, -0.4, 1.05],
        [-5.1, 2.4, 0.92],
        [-2.75, -3.15, 0.95],
        [-0.95, -2.95, 0.82],
        [1.15, -3.15, 0.9],
        [4.95, -2.85, 1.08],
        [5.35, 0.15, 0.96],
        [4.95, 2.75, 0.88],
        [1.45, 2.95, 0.85],
        [-1.35, 3.05, 0.86],
      ];
      birchSpots.forEach(([bx, bz, sc]) => {
        addPopUpProp(createBirchTree(act.foliageColor, sc), bx, bz, bx * 0.4);
      });

      // 4. Background Russian carved wooden izbas, picket fences, & lanterns
      const izbaSpots: Array<[number, number, number]> = [
        [-4.95, 1.15, 0.35],
        [4.95, -1.45, -0.45],
        [2.75, -3.05, -0.15],
        [-3.2, 3.0, 0.2],
      ];
      izbaSpots.forEach(([ix, iz, rot]) => {
        addPopUpProp(
          createDecorativeIzba(
            sharedTextures.paperTex,
            sharedTextures.roofTex,
            sharedTextures.timberTex,
            isSnowy
          ),
          ix,
          iz,
          rot
        );
      });

      // Troika / carriage silhouette on the inked road
      if (act.id !== "scene1") {
        const troika = createTroikaSilhouette();
        addPopUpProp(troika, -0.85, 0.9, 0.22);
      }

      // Warm gas street lanterns along the avenues
      [
        [-1.05, -0.55],
        [1.05, 0.65],
        [2.55, 2.45],
        [-2.65, 2.35],
      ].forEach(([lx, lz]) => {
        addPopUpProp(createStreetLantern(), lx, lz, 0);
      });

      // 5. Interactive Cutaway Paper Stages for every canonical character in this Act
      act.characters.forEach((enc) => {
        const stageRef = buildCharacterStage(
          enc,
          visitedRef.current.has(enc.id),
          sharedTextures,
          goldMat
        );
        if (startFolded) {
          stageRef.foldPivot.rotation.x = -Math.PI * 0.48;
        }
        dioramaRoot.add(stageRef.root);
        activeStages.push(stageRef);
      });

      // 6. Bilingual thematic ink-steam words gently rising off the open pages
      act.bilingualWords.forEach((pair, idx) => {
        const tex = createBilingualWordTexture(pair.ru, pair.en);
        const mat = new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const sprite = new THREE.Sprite(mat);
        sprite.scale.set(2.05, 0.52, 1);

        const angle = (idx / act.bilingualWords.length) * Math.PI * 2 + 0.4;
        const bx = Math.cos(angle) * (idx % 2 === 0 ? 4.4 : 2.3);
        const bz = Math.sin(angle) * 2.8;
        sprite.position.set(bx, getPageSurfaceY(bx) + 0.6, bz);
        floatingWordGroup.add(sprite);

        floatingWords.push({
          sprite,
          baseX: bx,
          baseZ: bz,
          phase: idx * 0.87,
          speed: 0.12 + (idx % 3) * 0.03,
          heightSpan: 2.1,
        });
      });
    }

    mountActDiorama(initialAct, false);

    // 8. Mechanical Page-Turn Controller
    const pageTurnState = {
      active: false,
      progress: 0,
      duration: 1.32,
      direction: 1 as 1 | -1,
      swapped: false,
      fromScene: initialAct.id,
      toScene: initialAct.id,
    };

    triggerActTurnRef.current = (nextScene: SceneId) => {
      const fromIdx = ACTS.findIndex((a) => a.id === pageTurnState.toScene);
      const toIdx = ACTS.findIndex((a) => a.id === nextScene);
      pageTurnState.fromScene = pageTurnState.toScene;
      pageTurnState.toScene = nextScene;
      pageTurnState.direction = toIdx >= fromIdx ? 1 : -1;
      pageTurnState.progress = 0;
      pageTurnState.swapped = false;
      pageTurnState.active = true;

      const fromPages = getActPages(pageTurnState.fromScene);
      turningPageMat.map = pageTurnState.direction === 1 ? fromPages.right : fromPages.left;
      turningPageMat.needsUpdate = true;
    };

    triggerRibbonUpdateRef.current = (passages: PassageResult[], burst: boolean) => {
      spawnProseRibbons(passages, burst);
    };

    refreshPennantsRef.current = () => {
      activeStages.forEach((st) => {
        const oldMap = st.pennant.material.map;
        const nextMap = createPennantTexture(
          st.encounter.displayName,
          st.encounter.shortLandmark,
          visitedRef.current.has(st.encounter.id),
          st.encounter.accentColor
        );
        st.pennant.material.map = nextMap;
        st.pennant.material.needsUpdate = true;
        oldMap?.dispose();
      });
    };

    // 9. Smooth Camera Exploration (WASD/Arrows street glide + drag orbit + scroll zoom + stage focus)
    const camState = {
      yaw: 0,
      targetYaw: 0,
      pitch: 0.64, // Radians above horizon
      targetPitch: 0.64,
      distance: 13.8,
      targetDistance: 13.8,
      focus: new THREE.Vector3(0, 0.4, 0.25),
      targetFocus: new THREE.Vector3(0, 0.4, 0.25),
      lookAtCurrent: new THREE.Vector3(0, 0.4, 0.25),
      mouseNdc: new THREE.Vector2(0, 0),
      isDragging: false,
      dragMoved: false,
      lastX: 0,
      lastY: 0,
    };

    const keysDown = new Set<string>();
    const raycaster = new THREE.Raycaster();
    let hoveredStageId: string | null = null;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? "").toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      keysDown.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.key.toLowerCase());
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      camState.isDragging = true;
      camState.dragMoved = false;
      camState.lastX = e.clientX;
      camState.lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      camState.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      camState.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (camState.isDragging) {
        const dx = e.clientX - camState.lastX;
        const dy = e.clientY - camState.lastY;
        if (Math.abs(dx) + Math.abs(dy) > 3) camState.dragMoved = true;
        camState.lastX = e.clientX;
        camState.lastY = e.clientY;

        if (!selectedRef.current) {
          camState.targetYaw -= dx * 0.0055;
          camState.targetPitch = THREE.MathUtils.clamp(
            camState.targetPitch + dy * 0.0045,
            0.28,
            1.15
          );
        }
        return;
      }

      // Raycast hover check over character stages
      raycaster.setFromCamera(camState.mouseNdc, camera);
      const hitMeshes = activeStages.map((s) => s.hitMesh);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      const nextId = hits.length > 0 ? (hits[0].object.userData.encounterId as string) : null;

      if (nextId !== hoveredStageId) {
        hoveredStageId = nextId;
        renderer.domElement.style.cursor = nextId ? "pointer" : "grab";
        const enc = activeStages.find((s) => s.encounter.id === nextId)?.encounter ?? null;
        onHoverRef.current?.(enc);
      }
    };

    const onPointerUp = () => {
      const wasClick = camState.isDragging && !camState.dragMoved;
      camState.isDragging = false;
      if (!wasClick) return;

      raycaster.setFromCamera(camState.mouseNdc, camera);
      const hits = raycaster.intersectObjects(
        activeStages.map((s) => s.hitMesh),
        false
      );
      if (hits.length > 0) {
        const id = hits[0].object.userData.encounterId as string;
        const match = activeStages.find((s) => s.encounter.id === id);
        if (match) {
          onSelectRef.current(match.encounter);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (selectedRef.current) return;
      e.preventDefault();
      camState.targetDistance = THREE.MathUtils.clamp(
        camState.targetDistance + e.deltaY * 0.009,
        5.2,
        16.8
      );
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", handleResize);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

    // 10. Main Render & Animation Loop
    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // A. Page-turn unfolding mechanics
      if (pageTurnState.active) {
        pageTurnState.progress += dt / pageTurnState.duration;
        const t = Math.min(pageTurnState.progress, 1);

        // Phase 1 (0 -> 0.32): fold outgoing pop-ups flat
        if (t < 0.34 && !pageTurnState.swapped) {
          const foldU = THREE.MathUtils.smoothstep(t, 0, 0.32);
          const angle = -foldU * Math.PI * 0.48;
          decorativePivots.forEach((p) => {
            p.rotation.x = angle;
          });
          activeStages.forEach((s) => {
            s.foldPivot.rotation.x = angle;
          });
        }

        // Phase 2 (0.18 -> 0.82): glowing curved parchment leaf arcs across the spine
        if (t >= 0.18 && t <= 0.84) {
          turningPageMesh.visible = true;
          const turnU = THREE.MathUtils.smoothstep(t, 0.18, 0.82);
          const theta =
            pageTurnState.direction === 1 ? turnU * Math.PI : (1 - turnU) * Math.PI;
          const posAttr = turnGeom.attributes.position;
          const bendAmp = Math.sin(turnU * Math.PI) * 0.92;

          for (let i = 0; i < posAttr.count; i++) {
            const r = turnBaseX[i]; // 0 .. 6.24
            const frac = r / 6.24;
            const localAngle = theta - Math.sin(frac * Math.PI) * 0.24 * Math.sin(turnU * Math.PI);
            const nx = Math.cos(localAngle) * r;
            const ny = Math.sin(localAngle) * r + Math.sin(frac * Math.PI) * bendAmp;
            posAttr.setXYZ(i, nx, ny, turnBaseZ[i]);
          }
          posAttr.needsUpdate = true;
          turnGeom.computeVertexNormals();

          // Swap visible texture on the back of the turning leaf past 90 deg
          if (turnU > 0.5 && !pageTurnState.swapped) {
            pageTurnState.swapped = true;
            const nextPages = getActPages(pageTurnState.toScene);
            leftPageMat.map = nextPages.left;
            rightPageMat.map = nextPages.right;
            leftPageMat.needsUpdate = true;
            rightPageMat.needsUpdate = true;
            turningPageMat.map =
              pageTurnState.direction === 1 ? nextPages.left : nextPages.right;
            turningPageMat.needsUpdate = true;

            mountActDiorama(getActById(pageTurnState.toScene), true);
          }
        } else {
          turningPageMesh.visible = false;
        }

        // Phase 3 (0.56 -> 1.0): hinge new Act's pop-up town upright with crisp paper settle
        if (pageTurnState.swapped && t >= 0.56) {
          const riseU = THREE.MathUtils.clamp((t - 0.56) / 0.44, 0, 1);
          // Slight damped overshoot like stiff paper pop-up tabs springing open
          const eased = 1 - Math.pow(1 - riseU, 3) * Math.cos(riseU * Math.PI * 0.65);
          const angle = -(1 - Math.min(eased, 1.02)) * Math.PI * 0.48;
          decorativePivots.forEach((p, idx) => {
            const stagger = THREE.MathUtils.clamp((riseU - (idx % 5) * 0.03) / 0.85, 0, 1);
            p.rotation.x = -(1 - stagger) * Math.PI * 0.48;
          });
          activeStages.forEach((s) => {
            s.foldPivot.rotation.x = angle;
          });
        }

        if (t >= 1) {
          pageTurnState.active = false;
          turningPageMesh.visible = false;
          decorativePivots.forEach((p) => {
            p.rotation.x = 0;
          });
          activeStages.forEach((s) => {
            s.foldPivot.rotation.x = 0;
          });
        }
      }

      // B. Cutaway Stage Facade Hinges & Warm Theatrical Flicker
      const selected = selectedRef.current;
      activeStages.forEach((st) => {
        const isSelected = selected?.id === st.encounter.id;
        const isHovered = hoveredStageId === st.encounter.id;
        const targetOpen = isSelected ? 1 : isHovered ? 0.16 : 0;
        st.openProgress = THREE.MathUtils.lerp(st.openProgress, targetOpen, 1 - Math.exp(-7 * dt));

        // Hinge front paper facade wide open (-116 deg when selected)
        st.facadePivot.rotation.y = -st.openProgress * (Math.PI * 0.64);

        // Candlelit interior warmth ramps up dramatically as stage opens
        const flicker = 0.92 + Math.sin(elapsed * 7.5 + st.baseY * 12) * 0.08;
        st.interiorLight.intensity = (0.45 + st.openProgress * 2.8) * flicker;

        // Subtle breathing hover on cameo standee
        st.standee.position.y = 0.58 + Math.sin(elapsed * 2.1 + st.encounter.position[0]) * 0.025;

        // Pennant gentle float & highlight scale
        const targetScale = isSelected ? 1.15 : isHovered ? 1.08 : 0.94;
        st.pennant.scale.x = THREE.MathUtils.lerp(st.pennant.scale.x, 1.92 * targetScale, 0.1);
        st.pennant.scale.y = THREE.MathUtils.lerp(st.pennant.scale.y, 0.56 * targetScale, 0.1);
        st.pennant.material.opacity = isSelected ? 0.98 : isHovered ? 0.95 : 0.78;
      });

      // C. Camera Movement (Street-level WASD glide OR cutaway theater stage framing)
      if (selected) {
        const [sx, sz] = selected.position;
        const sy = getPageSurfaceY(sx);
        const forward = new THREE.Vector3(
          Math.sin(selected.facingAngle),
          0,
          Math.cos(selected.facingAngle)
        );
        const right = new THREE.Vector3(forward.z, 0, -forward.x);

        // Position camera down at street level facing the open cutaway stage,
        // offset slightly right in lookAt so the open stage frames heroically on the left half
        // while FolioChatPanel sits cleanly on the right!
        const desiredCam = new THREE.Vector3(sx, sy + 1.55, sz)
          .addScaledVector(forward, 3.85)
          .addScaledVector(right, 0.65);
        const desiredLook = new THREE.Vector3(sx, sy + 0.88, sz)
          .addScaledVector(right, 1.15);

        camera.position.lerp(desiredCam, 1 - Math.exp(-4.2 * dt));
        camState.lookAtCurrent.lerp(desiredLook, 1 - Math.exp(-5.0 * dt));
        camera.lookAt(camState.lookAtCurrent);
      } else {
        // Free exploration glide along the open-book streets (WASD / Arrow keys)
        const moveSpeed = 4.6 * dt;
        const forwardX = -Math.sin(camState.yaw);
        const forwardZ = -Math.cos(camState.yaw);
        const rightX = Math.cos(camState.yaw);
        const rightZ = -Math.sin(camState.yaw);

        if (keysDown.has("w") || keysDown.has("arrowup")) {
          camState.targetFocus.x += forwardX * moveSpeed;
          camState.targetFocus.z += forwardZ * moveSpeed;
        }
        if (keysDown.has("s") || keysDown.has("arrowdown")) {
          camState.targetFocus.x -= forwardX * moveSpeed;
          camState.targetFocus.z -= forwardZ * moveSpeed;
        }
        if (keysDown.has("a") || keysDown.has("arrowleft")) {
          camState.targetFocus.x -= rightX * moveSpeed;
          camState.targetFocus.z -= rightZ * moveSpeed;
        }
        if (keysDown.has("d") || keysDown.has("arrowright")) {
          camState.targetFocus.x += rightX * moveSpeed;
          camState.targetFocus.z += rightZ * moveSpeed;
        }

        camState.targetFocus.x = THREE.MathUtils.clamp(camState.targetFocus.x, -4.8, 4.8);
        camState.targetFocus.z = THREE.MathUtils.clamp(camState.targetFocus.z, -3.2, 3.2);

        const damp = 1 - Math.exp(-6.5 * dt);
        camState.yaw = THREE.MathUtils.lerp(camState.yaw, camState.targetYaw, damp);
        camState.pitch = THREE.MathUtils.lerp(camState.pitch, camState.targetPitch, damp);
        camState.distance = THREE.MathUtils.lerp(camState.distance, camState.targetDistance, damp);
        camState.focus.lerp(camState.targetFocus, damp);

        // Subtle cursor parallax for museum-diorama depth
        const parallaxX = camState.mouseNdc.x * 0.35;
        const parallaxY = camState.mouseNdc.y * 0.22;

        const horiz = Math.cos(camState.pitch) * camState.distance;
        const desiredPos = new THREE.Vector3(
          camState.focus.x + Math.sin(camState.yaw) * horiz + parallaxX,
          camState.focus.y + Math.sin(camState.pitch) * camState.distance + parallaxY,
          camState.focus.z + Math.cos(camState.yaw) * horiz
        );

        camera.position.lerp(desiredPos, 1 - Math.exp(-7 * dt));
        camState.lookAtCurrent.lerp(camState.focus, 1 - Math.exp(-7 * dt));
        camera.lookAt(camState.lookAtCurrent);
      }

      // D. Living Prose Calligraphic Ribbons Physically Rising Off the Open Book Page!
      activeRibbons.forEach((ribbon) => {
        ribbon.age += dt * ribbon.speed;
        const cycle = (ribbon.age + ribbon.phase) % 1; // 0 = detaching from printed page -> 1 = drifting into stage glow

        const ease = 1 - Math.pow(1 - cycle, 2.2);
        const pos = new THREE.Vector3().lerpVectors(ribbon.origin, ribbon.target, ease);
        // Graceful curling lift off the parchment
        pos.y += Math.sin(cycle * Math.PI) * 0.95 + cycle * 0.55;
        pos.x += Math.sin(elapsed * 1.15 + ribbon.phase * 10) * ribbon.arcRadius * 0.4;
        pos.z += Math.cos(elapsed * 0.9 + ribbon.phase * 8) * ribbon.arcRadius * 0.28;

        ribbon.mesh.position.copy(pos);
        ribbon.mesh.lookAt(camera.position);

        // Undulate ribbon vertices like silk calligraphic scrolls in lamplight
        const pAttr = ribbon.mesh.geometry.attributes.position;
        for (let i = 0; i < pAttr.count; i++) {
          const vx = pAttr.getX(i);
          const wave = Math.sin(vx * 2.2 - elapsed * 2.6 + ribbon.phase * 12) * 0.085;
          pAttr.setZ(i, wave);
        }
        pAttr.needsUpdate = true;

        // Smooth fade-in from book page & soft shimmer fade-out inside stage lamplight
        const fadeIn = THREE.MathUtils.smoothstep(cycle, 0, 0.16);
        const fadeOut = 1 - THREE.MathUtils.smoothstep(cycle, 0.78, 1);
        ribbon.material.opacity = fadeIn * fadeOut * 0.92;
      });

      // E. Golden Word-Motes rising from the open page into the active cutaway stage
      if (selected) {
        moteBurstEnergy = Math.max(0.55, moteBurstEnergy - dt * 0.35);
        moteMat.opacity = THREE.MathUtils.lerp(moteMat.opacity, 0.85 * Math.min(moteBurstEnergy, 1.15), 0.08);
        const [sx, sz] = selected.position;
        const sy = getPageSurfaceY(sx);
        const forward = new THREE.Vector3(
          Math.sin(selected.facingAngle),
          0,
          Math.cos(selected.facingAngle)
        );
        const mAttr = moteGeom.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < MOTE_COUNT; i++) {
          motePhases[i] = (motePhases[i] + dt * (0.22 + (i % 5) * 0.04) * moteBurstEnergy) % 1;
          const u = motePhases[i];
          const swirlAngle = u * Math.PI * 3.2 + i * 0.7;
          const spread = (1 - u * 0.65) * 1.15;
          const mx =
            sx +
            forward.x * (1.35 * (1 - u * 0.82)) +
            Math.cos(swirlAngle) * spread * 0.6;
          const my = sy + 0.08 + u * 2.15;
          const mz =
            sz +
            forward.z * (1.35 * (1 - u * 0.82)) +
            Math.sin(swirlAngle) * spread * 0.6;
          mAttr.setXYZ(i, mx, my, mz);
        }
        mAttr.needsUpdate = true;
      } else {
        moteMat.opacity = THREE.MathUtils.lerp(moteMat.opacity, 0, 0.1);
      }

      // F. Ambient Bilingual Ink-Steam Words floating softly above the town
      const pointerWorldX = camState.mouseNdc.x * 6.0;
      const pointerWorldZ = -camState.mouseNdc.y * 4.0;
      floatingWords.forEach((fw) => {
        const u = (elapsed * fw.speed + fw.phase) % 1;
        fw.sprite.position.x = fw.baseX + Math.sin(elapsed * 0.55 + fw.phase) * 0.25;
        fw.sprite.position.y = getPageSurfaceY(fw.baseX) + 0.45 + u * fw.heightSpan;
        fw.sprite.position.z = fw.baseZ + Math.cos(elapsed * 0.45 + fw.phase) * 0.18;

        const distToPointer = Math.hypot(fw.baseX - pointerWorldX, fw.baseZ - pointerWorldZ);
        const hoverBoost = Math.max(0, 1 - distToPointer / 3.5) * 0.34;
        const baseEnv = Math.sin(u * Math.PI);
        const dimForStage = selected ? 0.35 : 1;
        fw.sprite.material.opacity = baseEnv * (0.22 + hoverBoost) * dimForStage;
      });

      // G. Seasonal Atmospheric Particles (snow falls, dust drifts, stars shimmer)
      const currentAct = getActById(pageTurnState.toScene);
      const pPos = particleGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        let px = pPos.getX(i);
        let py = pPos.getY(i);
        let pz = pPos.getZ(i);
        const sp = particleSpeeds[i];

        if (currentAct.atmosphere === "snowstorm") {
          py -= dt * (1.15 + sp * 0.9);
          px += Math.sin(elapsed * 1.4 + i) * dt * 0.65;
          if (py < 0.15) {
            py = 8.5;
            px = (Math.random() - 0.5) * 16;
            pz = (Math.random() - 0.5) * 12;
          }
        } else if (currentAct.atmosphere === "starlight") {
          py += Math.sin(elapsed * 0.8 + i) * dt * 0.08;
        } else {
          py += dt * (0.12 + sp * 0.12);
          px += Math.sin(elapsed * 0.6 + i) * dt * 0.12;
          if (py > 8.6) py = 0.4;
        }
        pPos.setXYZ(i, px, py, pz);
      }
      pPos.needsUpdate = true;

      // Subtle silk tassel sway
      tassel.rotation.z = Math.sin(elapsed * 1.6) * 0.08;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("wheel", onWheel);

      clearProseRibbons();
      disposeObjectTree(dioramaRoot);
      disposeObjectTree(floatingWordGroup);
      disposeObjectTree(bookGroup);
      pageTextureCache.forEach((pair) => {
        pair.left.dispose();
        pair.right.dispose();
      });
      Object.values(sharedTextures).forEach((t) => t.dispose());
      goldMat.dispose();
      particleGeom.dispose();
      particleMat.dispose();
      moteGeom.dispose();
      moteMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 h-full w-full select-none overflow-hidden"
      aria-label="Interactive 3D Pop-Up Book of Skotoprigonyevsk"
    />
  );
}

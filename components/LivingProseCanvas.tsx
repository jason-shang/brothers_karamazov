"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  ACT_MAP,
  BILINGUAL_SNOW_WORDS,
  FACADE_PROSE_BLOCKS,
  STREET_PROSE_LINES,
  type ActId,
  type CharacterNode,
  type PassageExcerpt,
} from "@/lib/storyData";

interface LivingProseCanvasProps {
  activeAct: ActId;
  selectedCharacter: CharacterNode | null;
  activePassages: PassageExcerpt[];
  passageRevision: number;
  isChatOpen: boolean;
  onSelectCharacter: (character: CharacterNode) => void;
  onNearbyLandmarkChange?: (label: string) => void;
}

interface CharacterRig {
  node: CharacterNode;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  portraitSprite: THREE.Sprite;
  baseY: number;
}

interface ActiveRibbon {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  texture: THREE.CanvasTexture;
  spawnTime: number;
  liftDuration: number;
  startOffset: THREE.Vector3;
  orbitRadius: number;
  orbitHeight: number;
  orbitSpeed: number;
  orbitTiltX: number;
  orbitTiltZ: number;
  phase: number;
  center: THREE.Vector3;
  dying: boolean;
  fadeStart: number;
}

interface SnowParticle {
  sprite: THREE.Sprite;
  speedY: number;
  phase: number;
  swirlRadius: number;
  baseX: number;
  baseZ: number;
}

interface SparkParticle {
  sprite: THREE.Sprite;
  baseX: number;
  baseZ: number;
  speedY: number;
  phase: number;
  maxY: number;
}

interface GroundRipple {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  birth: number;
}

function createFacadeTexture(
  proseLines: string[],
  options: {
    baseColor: string;
    inkColor: string;
    windowColor: string;
    rows: number;
    cols: number;
    signText?: string;
    isCourthouse?: boolean;
    isMonastery?: boolean;
  }
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  // Deep archival ink-paper base
  ctx.fillStyle = options.baseColor;
  ctx.fillRect(0, 0, 1024, 1024);

  // Architectural horizontal timber planks or stone masonry courses
  ctx.strokeStyle = "rgba(218, 185, 126, 0.14)";
  ctx.lineWidth = 2;
  const plankStep = options.isCourthouse ? 64 : 38;
  for (let y = 0; y < 1024; y += plankStep) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Vertical architectural ink pilasters / corner quoins
  ctx.strokeStyle = "rgba(225, 195, 140, 0.28)";
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 988, 988);
  ctx.strokeRect(32, 32, 960, 960);

  // Flowing glowing Dostoevsky bilingual typography etched across the facade
  ctx.save();
  ctx.textBaseline = "top";
  let yCursor = 54;
  let lineIdx = 0;
  while (yCursor < 970) {
    const line = proseLines[lineIdx % proseLines.length];
    const isHeading = lineIdx % proseLines.length === 0;
    ctx.font = isHeading
      ? "600 28px Georgia, 'Times New Roman', serif"
      : lineIdx % 2 === 0
      ? "italic 23px Georgia, 'Times New Roman', serif"
      : "400 22px Georgia, 'Times New Roman', serif";
    ctx.fillStyle = isHeading
      ? "rgba(245, 211, 144, 0.44)"
      : "rgba(232, 206, 158, 0.29)";

    // Wrap text neatly across the facade width
    const words = line.split(" ");
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width > 910) {
        ctx.fillText(current, 54, yCursor);
        yCursor += 31;
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) {
      ctx.fillText(current, 54, yCursor);
      yCursor += 38;
    }
    lineIdx += 1;
  }
  ctx.restore();

  // Warm candlelit Russian windows with wooden mullions
  const padX = 110;
  const padY = options.signText ? 210 : 140;
  const availW = 1024 - padX * 2;
  const availH = 1024 - padY - 110;
  const cellW = availW / Math.max(options.cols, 1);
  const cellH = availH / Math.max(options.rows, 1);

  for (let r = 0; r < options.rows; r += 1) {
    for (let c = 0; c < options.cols; c += 1) {
      const winW = Math.min(cellW * 0.52, 145);
      const winH = Math.min(cellH * 0.56, 200);
      const cx = padX + c * cellW + cellW * 0.5;
      const cy = padY + r * cellH + cellH * 0.5;
      const wx = cx - winW * 0.5;
      const wy = cy - winH * 0.5;

      // Some upper windows warmly lit, some softly amber
      const isWarmLit = (r + c) % 3 !== 2 || options.isMonastery || options.isCourthouse;

      // Soft outer lantern bleed on facade
      if (isWarmLit) {
        const halo = ctx.createRadialGradient(cx, cy, winW * 0.1, cx, cy, winW * 1.15);
        halo.addColorStop(0, "rgba(255, 193, 98, 0.34)");
        halo.addColorStop(0.6, "rgba(240, 154, 62, 0.11)");
        halo.addColorStop(1, "rgba(240, 154, 62, 0)");
        ctx.fillStyle = halo;
        ctx.fillRect(cx - winW * 1.2, cy - winH * 1.1, winW * 2.4, winH * 2.2);
      }

      // Window opening (arched for monastery/courthouse, rectangular with carved lintel for houses)
      ctx.save();
      ctx.beginPath();
      if (options.isMonastery || options.isCourthouse) {
        const radius = winW * 0.5;
        ctx.arc(cx, wy + radius, radius, Math.PI, 0, false);
        ctx.lineTo(wx + winW, wy + winH);
        ctx.lineTo(wx, wy + winH);
        ctx.closePath();
      } else {
        ctx.rect(wx, wy, winW, winH);
      }

      if (isWarmLit) {
        const grad = ctx.createLinearGradient(wx, wy, wx, wy + winH);
        grad.addColorStop(0, "#ffe1a1");
        grad.addColorStop(0.55, options.windowColor);
        grad.addColorStop(1, "#9b561c");
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = "rgba(18, 24, 42, 0.88)";
      }
      ctx.fill();

      // Etched window sill & frame outline
      ctx.strokeStyle = options.inkColor;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Mullion crossbars
      ctx.strokeStyle = "rgba(18, 15, 22, 0.78)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, wy);
      ctx.lineTo(cx, wy + winH);
      ctx.moveTo(wx, wy + winH * 0.45);
      ctx.lineTo(wx + winW, wy + winH * 0.45);
      ctx.stroke();

      // Decorative Russian carved lintel crown above rectangular windows
      if (!options.isMonastery && !options.isCourthouse) {
        ctx.strokeStyle = options.inkColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(wx - 12, wy - 8);
        ctx.lineTo(cx, wy - 26);
        ctx.lineTo(wx + winW + 12, wy - 8);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Optional glowing architectural signboard (Metropolis Tavern, Inn at Mokroe, Courthouse)
  if (options.signText) {
    ctx.save();
    ctx.fillStyle = "rgba(10, 12, 22, 0.88)";
    ctx.fillRect(110, 74, 804, 92);
    ctx.strokeStyle = "#e8c274";
    ctx.lineWidth = 4;
    ctx.strokeRect(110, 74, 804, 92);
    ctx.strokeRect(120, 84, 784, 72);

    ctx.fillStyle = "#f7d999";
    ctx.font = "600 36px Georgia, 'Times New Roman', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(options.signText, 512, 121);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createStreetProseTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  ctx.fillStyle = "#121524";
  ctx.fillRect(0, 0, 1024, 1024);

  // Cobblestone grid & ink wheel ruts
  ctx.strokeStyle = "rgba(170, 152, 120, 0.12)";
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 32; row += 1) {
    const y = row * 32;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
    const offset = (row % 2) * 32;
    for (let col = -1; col < 17; col += 1) {
      const x = col * 64 + offset;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }

  // Luminous curb ink lines along left & right edges of road
  ctx.strokeStyle = "rgba(222, 188, 124, 0.45)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(42, 0);
  ctx.lineTo(42, 1024);
  ctx.moveTo(982, 0);
  ctx.lineTo(982, 1024);
  ctx.stroke();

  // Softly glowing etched Dostoevsky sentences inlaid directly in the street
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < 16; i += 1) {
    const line = STREET_PROSE_LINES[i % STREET_PROSE_LINES.length];
    const y = 32 + i * 64;
    ctx.font =
      i % 2 === 0
        ? "italic 23px Georgia, 'Times New Roman', serif"
        : "400 20px Georgia, 'Times New Roman', serif";
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(242, 206, 138, 0.34)" : "rgba(176, 198, 232, 0.25)";
    ctx.fillText(line, 512, y, 880);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createWordSnowTexture(word: { en: string; ru: string }): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, 320, 96);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Soft golden-frost halo behind text
  ctx.shadowColor = "rgba(255, 224, 168, 0.85)";
  ctx.shadowBlur = 12;

  ctx.font = "italic 600 28px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = "rgba(255, 245, 224, 0.92)";
  ctx.fillText(word.ru, 160, 34);

  ctx.font = "400 18px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = "rgba(232, 204, 152, 0.78)";
  ctx.fillText(word.en, 160, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLampGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, "rgba(255, 245, 212, 1)");
  grad.addColorStop(0.28, "rgba(255, 198, 108, 0.65)");
  grad.addColorStop(0.62, "rgba(232, 146, 52, 0.18)");
  grad.addColorStop(1, "rgba(232, 146, 52, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCharacterMedallionTexture(
  node: CharacterNode,
  img?: HTMLImageElement
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, 512, 640);

  const cx = 256;
  const cy = 228;
  const radius = 164;

  // Soft outer lantern aura
  const aura = ctx.createRadialGradient(cx, cy, radius * 0.65, cx, cy, 246);
  aura.addColorStop(0, "rgba(246, 196, 104, 0.38)");
  aura.addColorStop(0.65, "rgba(232, 166, 72, 0.12)");
  aura.addColorStop(1, "rgba(232, 166, 72, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, 246, 0, Math.PI * 2);
  ctx.fill();

  // Dark sepia ink backing circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#14131f";
  ctx.fill();
  ctx.clip();

  if (img) {
    const scale = Math.max((radius * 2) / img.width, (radius * 2) / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    ctx.filter = "sepia(0.28) contrast(1.06) brightness(0.95)";
    ctx.drawImage(img, cx - drawW * 0.5, cy - drawH * 0.5, drawW, drawH);
    ctx.filter = "none";

    // Subtle warm ink vignette over portrait edge
    const vig = ctx.createRadialGradient(cx, cy, radius * 0.55, cx, cy, radius);
    vig.addColorStop(0, "rgba(18, 15, 24, 0)");
    vig.addColorStop(1, "rgba(14, 12, 22, 0.68)");
    ctx.fillStyle = vig;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  } else {
    ctx.fillStyle = "#e8c47a";
    ctx.font = "600 108px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(node.displayName.charAt(0), cx, cy);
  }
  ctx.restore();

  // Double engraved gold ink border rings
  ctx.strokeStyle = "#f2cc80";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(242, 204, 128, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 16, 0, Math.PI * 2);
  ctx.stroke();

  // Nameplate scroll plaque below portrait
  ctx.fillStyle = "rgba(10, 12, 22, 0.88)";
  ctx.strokeStyle = "rgba(232, 190, 114, 0.72)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(24, 424, 464, 178, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#f8e8c6";
  ctx.font = "600 38px Georgia, 'Times New Roman', serif";
  ctx.fillText(node.displayName, cx, 468, 430);

  ctx.fillStyle = "#e4ba6e";
  ctx.font = "italic 25px Georgia, 'Times New Roman', serif";
  ctx.fillText(node.cyrillicName, cx, 508, 430);

  ctx.fillStyle = "rgba(216, 206, 188, 0.84)";
  ctx.font = "400 20px Inter, system-ui, sans-serif";
  ctx.fillText(node.landmark, cx, 550, 434);

  ctx.fillStyle = "rgba(244, 198, 108, 0.9)";
  ctx.font = "500 17px Inter, system-ui, sans-serif";
  ctx.fillText(`CLICK TO CONVERSE · ${node.roleBadge.toUpperCase()}`, cx, 582, 430);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createQuoteHaloTexture(quoteEn: string, quoteRu: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, 2048, 128);

  // Subtle translucent parchment ribbon band
  ctx.fillStyle = "rgba(242, 198, 112, 0.08)";
  ctx.fillRect(0, 18, 2048, 92);
  ctx.strokeStyle = "rgba(242, 198, 112, 0.42)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.lineTo(2048, 20);
  ctx.moveTo(0, 108);
  ctx.lineTo(2048, 108);
  ctx.stroke();

  const text = `✦  ${quoteEn}   ·   ${quoteRu}   ✦   ${quoteEn}   ·   ${quoteRu}  `;
  ctx.font = "italic 34px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = "#fce7bc";
  ctx.shadowColor = "rgba(255, 196, 98, 0.8)";
  ctx.shadowBlur = 10;
  ctx.textBaseline = "middle";
  ctx.fillText(text, 24, 65, 2000);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createProseRibbonTexture(passage: PassageExcerpt): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, 2048, 192);

  // Glowing golden ink scroll backdrop tapering gracefully at the ends
  const grad = ctx.createLinearGradient(0, 0, 2048, 0);
  grad.addColorStop(0, "rgba(244, 190, 92, 0)");
  grad.addColorStop(0.08, "rgba(38, 28, 16, 0.78)");
  grad.addColorStop(0.5, "rgba(48, 34, 18, 0.88)");
  grad.addColorStop(0.92, "rgba(38, 28, 16, 0.78)");
  grad.addColorStop(1, "rgba(244, 190, 92, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 18, 2048, 156);

  // Illuminated gold hairline borders
  const borderGrad = ctx.createLinearGradient(0, 0, 2048, 0);
  borderGrad.addColorStop(0, "rgba(255, 212, 128, 0)");
  borderGrad.addColorStop(0.12, "rgba(255, 212, 128, 0.92)");
  borderGrad.addColorStop(0.88, "rgba(255, 212, 128, 0.92)");
  borderGrad.addColorStop(1, "rgba(255, 212, 128, 0)");
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 24);
  ctx.lineTo(2048, 24);
  ctx.moveTo(0, 168);
  ctx.lineTo(2048, 168);
  ctx.stroke();

  // Real retrieved Dostoevsky sentence in crisp glowing calligraphy
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(255, 194, 88, 0.95)";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#fff1cf";
  ctx.font = "italic 600 44px Georgia, 'Times New Roman', serif";
  ctx.fillText(`“${passage.ribbonLine}”`, 1024, 84, 1840);

  // Book & chapter citation along bottom of ribbon
  ctx.shadowBlur = 6;
  ctx.fillStyle = "#ebc071";
  ctx.font = "500 24px Georgia, 'Times New Roman', serif";
  ctx.fillText(`— ${passage.book} · ${passage.chapter} —`, 1024, 140, 1780);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds a gracefully curved 3D ribbon strip along a helical arc so
 * real Dostoevsky prose sentences physically swirl through the air.
 */
function buildCurvedRibbonGeometry(
  arcSpanRadians: number,
  radius: number,
  ribbonHeight: number,
  segments = 72
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const angle = (t - 0.5) * arcSpanRadians;
    const waveY = Math.sin(t * Math.PI * 2) * 0.28 + (t - 0.5) * 0.45;
    const r = radius + Math.sin(t * Math.PI) * 0.24;

    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;

    // Top vertex & bottom vertex
    positions.push(x, waveY + ribbonHeight * 0.5, z);
    positions.push(x, waveY - ribbonHeight * 0.5, z);

    // Flip U so text reads left-to-right from outside facing the viewer
    const u = 1 - t;
    uvs.push(u, 1);
    uvs.push(u, 0);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createOnionDomeGeometry(radius: number, height: number): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [];
  const steps = 18;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    let r: number;
    if (t < 0.15) {
      r = radius * (0.65 + (t / 0.15) * 0.32);
    } else if (t < 0.45) {
      const u = (t - 0.15) / 0.3;
      r = radius * (0.97 + Math.sin(u * Math.PI) * 0.2);
    } else {
      const u = (t - 0.45) / 0.55;
      r = radius * 0.97 * Math.pow(1 - u, 1.55);
    }
    points.push(new THREE.Vector2(Math.max(r, 0.01), t * height));
  }
  return new THREE.LatheGeometry(points, 18);
}

export default function LivingProseCanvas({
  activeAct,
  selectedCharacter,
  activePassages,
  passageRevision,
  isChatOpen,
  onSelectCharacter,
  onNearbyLandmarkChange,
}: LivingProseCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [hoveredCharacter, setHoveredCharacter] = useState<CharacterNode | null>(null);

  // Sync latest props into refs so the WebGL animation loop never restarts unnecessarily
  const activeActRef = useRef<ActId>(activeAct);
  const selectedCharRef = useRef<CharacterNode | null>(selectedCharacter);
  const isChatOpenRef = useRef<boolean>(isChatOpen);
  const onSelectRef = useRef(onSelectCharacter);
  const onNearbyRef = useRef(onNearbyLandmarkChange);

  useEffect(() => {
    activeActRef.current = activeAct;
  }, [activeAct]);

  useEffect(() => {
    selectedCharRef.current = selectedCharacter;
  }, [selectedCharacter]);

  useEffect(() => {
    isChatOpenRef.current = isChatOpen;
  }, [isChatOpen]);

  useEffect(() => {
    onSelectRef.current = onSelectCharacter;
  }, [onSelectCharacter]);

  useEffect(() => {
    onNearbyRef.current = onNearbyLandmarkChange;
  }, [onNearbyLandmarkChange]);

  // Imperative bridge callbacks populated once WebGL initializes
  const actChangeBridgeRef = useRef<((actId: ActId) => void) | null>(null);
  const focusCharBridgeRef = useRef<((char: CharacterNode | null) => void) | null>(null);
  const spawnRibbonsBridgeRef = useRef<
    ((passages: PassageExcerpt[], anchor: THREE.Vector3) => void) | null
  >(null);

  // Trigger act transition in 3D world whenever activeAct changes
  useEffect(() => {
    actChangeBridgeRef.current?.(activeAct);
  }, [activeAct]);

  // Smooth camera glide when a character is selected or deselected
  useEffect(() => {
    focusCharBridgeRef.current?.(selectedCharacter);
  }, [selectedCharacter]);

  // Spawn live 3D calligraphic prose ribbons whenever passages refresh!
  useEffect(() => {
    if (!activePassages.length) return;
    const anchor = selectedCharacter
      ? new THREE.Vector3(
          selectedCharacter.position[0],
          selectedCharacter.position[1] + 2.35,
          selectedCharacter.position[2]
        )
      : new THREE.Vector3(
          ACT_MAP[activeAct].cameraLookAt[0],
          3.4,
          ACT_MAP[activeAct].cameraLookAt[2]
        );
    spawnRibbonsBridgeRef.current?.(activePassages, anchor);
  }, [activePassages, passageRevision, selectedCharacter, activeAct]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initialAct = ACT_MAP[activeActRef.current];

    // 1. Core Three.js Renderer, Scene, Fog, Camera
    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(initialAct.palette.skyHex);
    const fogColor = new THREE.Color(initialAct.palette.fogHex);
    scene.background = skyColor.clone();
    const fog = new THREE.FogExp2(fogColor.getHex(), initialAct.palette.fogDensity);
    scene.fog = fog;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(54, width / height, 0.2, 220);
    camera.position.set(...initialAct.cameraStart);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    // Track disposable resources for clean unmount
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // 2. Dynamic Act-Responsive Lighting
    const ambientLight = new THREE.AmbientLight(0xd9c6a5, initialAct.palette.ambientIntensity);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x88a2d4, 0x1b1620, 0.55);
    scene.add(hemiLight);

    const moonLight = new THREE.DirectionalLight(0xc8d8f8, 0.52);
    moonLight.position.set(-22, 42, -18);
    scene.add(moonLight);

    // Shared dynamic ink wireframe material (smoothly shifts palette per Act!)
    const sharedInkLineMat = track(
      new THREE.LineBasicMaterial({
        color: new THREE.Color(initialAct.palette.inkLineHex),
        transparent: true,
        opacity: 0.72,
      })
    );

    const goldInkLineMat = track(
      new THREE.LineBasicMaterial({
        color: new THREE.Color("#f0c670"),
        transparent: true,
        opacity: 0.9,
      })
    );

    const lampGlowTex = track(createLampGlowTexture());

    // Helper: create an ink-etched architectural volume with EdgesGeometry wireframe
    const addArchitecturalBox = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      material: THREE.Material,
      lineMat: THREE.LineBasicMaterial = sharedInkLineMat,
      rotY = 0
    ): THREE.Mesh => {
      const geo = track(new THREE.BoxGeometry(w, h, d));
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotY;
      const edges = track(new THREE.EdgesGeometry(geo));
      const wire = new THREE.LineSegments(edges, lineMat);
      mesh.add(wire);
      parent.add(mesh);
      return mesh;
    };

    const addPitchedRoof = (
      parent: THREE.Object3D,
      w: number,
      roofH: number,
      d: number,
      x: number,
      y: number,
      z: number,
      rotY = 0
    ) => {
      const roofGeo = track(new THREE.ConeGeometry(Math.hypot(w, d) * 0.54, roofH, 4));
      roofGeo.rotateY(Math.PI / 4);
      const roofMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x121523,
          roughness: 0.88,
          metalness: 0.12,
        })
      );
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.set(x, y, z);
      roof.rotation.y = rotY;
      const edges = track(new THREE.EdgesGeometry(roofGeo));
      roof.add(new THREE.LineSegments(edges, sharedInkLineMat));
      parent.add(roof);
    };

    // 3. Starfield Vault (Shines brightest in Act II Cana of Galilee!)
    const starCount = 950;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.18 + Math.random() * 0.82);
      const r = 95 + Math.random() * 45;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = track(new THREE.BufferGeometry());
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = track(
      new THREE.PointsMaterial({
        color: 0xf7e8c8,
        size: 0.65,
        transparent: true,
        opacity: initialAct.palette.starOpacity,
        sizeAttenuation: true,
      })
    );
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // 4. Ground Snow/Ink Plane & Illuminated Prose Cobblestone Streets
    const groundGeo = track(new THREE.PlaneGeometry(240, 240));
    const groundMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(initialAct.palette.streetTintHex),
        roughness: 0.94,
        metalness: 0.06,
      })
    );
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -0.02;
    scene.add(groundMesh);

    const streetTex = track(createStreetProseTexture());
    const streetMat = track(
      new THREE.MeshStandardMaterial({
        map: streetTex,
        emissiveMap: streetTex,
        emissive: new THREE.Color(0x8e7246),
        emissiveIntensity: 0.48,
        roughness: 0.82,
        metalness: 0.14,
      })
    );
    const mainRoadGeo = track(new THREE.PlaneGeometry(11.5, 92));
    const mainRoad = new THREE.Mesh(mainRoadGeo, streetMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(0, 0.01, -2);
    scene.add(mainRoad);

    // Branch road leading east to The Inn at Mokroe
    const mokroeTex = track(createStreetProseTexture());
    mokroeTex.repeat.set(1, 3.2);
    const mokroeRoadMat = track(
      new THREE.MeshStandardMaterial({
        map: mokroeTex,
        emissiveMap: mokroeTex,
        emissive: new THREE.Color(0x9a7542),
        emissiveIntensity: 0.45,
        roughness: 0.85,
      })
    );
    const mokroeRoad = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 26)), mokroeRoadMat);
    mokroeRoad.rotation.x = -Math.PI / 2;
    mokroeRoad.rotation.z = Math.PI / 2;
    mokroeRoad.position.set(11.5, 0.015, -15.5);
    scene.add(mokroeRoad);

    // Clickable walking surface list
    const walkableMeshes: THREE.Object3D[] = [groundMesh, mainRoad, mokroeRoad];

    // 5. Procedural Living Prose Facade Textures
    const tavernTex = track(
      createFacadeTexture(FACADE_PROSE_BLOCKS[1], {
        baseColor: "#141321",
        inkColor: "#e6be74",
        windowColor: "#f7a846",
        rows: 2,
        cols: 3,
        signText: "ТРАКТИРЪ «СТОЛИЧНЫЙ» · METROPOLIS",
      })
    );
    const monasteryTex = track(
      createFacadeTexture(FACADE_PROSE_BLOCKS[0], {
        baseColor: "#171625",
        inkColor: "#e8c474",
        windowColor: "#f7c262",
        rows: 2,
        cols: 3,
        isMonastery: true,
      })
    );
    const mokroeTexFacade = track(
      createFacadeTexture(FACADE_PROSE_BLOCKS[2], {
        baseColor: "#141626",
        inkColor: "#e9be70",
        windowColor: "#ffb856",
        rows: 2,
        cols: 3,
        signText: "МОКРОЕ · THE INN AT MOKROE",
      })
    );
    const winterHouseTex = track(
      createFacadeTexture(FACADE_PROSE_BLOCKS[3], {
        baseColor: "#0e1526",
        inkColor: "#9cc3e4",
        windowColor: "#eea347",
        rows: 2,
        cols: 2,
      })
    );
    const courthouseTex = track(
      createFacadeTexture(FACADE_PROSE_BLOCKS[4], {
        baseColor: "#131722",
        inkColor: "#dab984",
        windowColor: "#e8a54c",
        rows: 2,
        cols: 4,
        signText: "СУДЪ · A JUDICIAL ERROR",
        isCourthouse: true,
      })
    );
    const townhouseTexA = track(
      createFacadeTexture(FACADE_PROSE_BLOCKS[0], {
        baseColor: "#121422",
        inkColor: "#cfa96a",
        windowColor: "#ed9f44",
        rows: 2,
        cols: 2,
      })
    );
    const townhouseTexB = track(
      createFacadeTexture(FACADE_PROSE_BLOCKS[2], {
        baseColor: "#111524",
        inkColor: "#b8c7de",
        windowColor: "#f0a94c",
        rows: 2,
        cols: 2,
      })
    );

    const makeLitFacadeMat = (tex: THREE.CanvasTexture, emissiveIntensity = 0.62) =>
      track(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity,
          roughness: 0.78,
          metalness: 0.08,
        })
      );

    const tavernMat = makeLitFacadeMat(tavernTex, 0.72);
    const monasteryMat = makeLitFacadeMat(monasteryTex, 0.68);
    const mokroeMat = makeLitFacadeMat(mokroeTexFacade, 0.76);
    const winterHouseMat = makeLitFacadeMat(winterHouseTex, 0.62);
    const courthouseMat = makeLitFacadeMat(courthouseTex, 0.66);
    const townhouseMatA = makeLitFacadeMat(townhouseTexA, 0.56);
    const townhouseMatB = makeLitFacadeMat(townhouseTexB, 0.56);

    const darkInkTimberMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x131624,
        roughness: 0.85,
        metalness: 0.14,
      })
    );
    const goldDomeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd9a84c,
        emissive: 0x7a4e12,
        emissiveIntensity: 0.55,
        roughness: 0.32,
        metalness: 0.78,
      })
    );

    // 6. LANDMARK 1: THE MONASTERY ON THE HILL (North, z = -34 to -47)
    const monasteryGroup = new THREE.Group();
    scene.add(monasteryGroup);

    // Raised monastery courtyard terrace & ink steps
    const hillBase = addArchitecturalBox(
      monasteryGroup,
      26,
      1.35,
      18,
      0,
      0.675,
      -40,
      darkInkTimberMat,
      sharedInkLineMat
    );
    walkableMeshes.push(hillBase);
    for (let s = 0; s < 4; s += 1) {
      addArchitecturalBox(
        monasteryGroup,
        10.5 - s * 0.4,
        0.32,
        1.1,
        0,
        0.16 + s * 0.32,
        -30.5 - s * 0.85,
        darkInkTimberMat,
        goldInkLineMat
      );
    }

    // Monastery cathedral nave & Father Zossima's cell wing
    addArchitecturalBox(monasteryGroup, 14, 9.5, 9.5, 0, 6.1, -43.2, monasteryMat, goldInkLineMat);
    addArchitecturalBox(monasteryGroup, 6.4, 5.4, 6.6, -9.2, 4.05, -39.2, monasteryMat, sharedInkLineMat);
    addArchitecturalBox(monasteryGroup, 6.0, 5.2, 6.4, 9.2, 3.95, -39.5, monasteryMat, sharedInkLineMat);

    // Golden Russian Onion Domes + Orthodox Crosses
    const domeSpecs = [
      { x: 0, y: 12.6, z: -43.2, r: 2.3, h: 4.5, drumR: 1.65, drumH: 2.1 },
      { x: -4.4, y: 11.4, z: -42.5, r: 1.35, h: 2.9, drumR: 0.95, drumH: 1.4 },
      { x: 4.4, y: 11.4, z: -42.5, r: 1.35, h: 2.9, drumR: 0.95, drumH: 1.4 },
    ];
    for (const d of domeSpecs) {
      const drumGeo = track(new THREE.CylinderGeometry(d.drumR, d.drumR, d.drumH, 16));
      const drum = new THREE.Mesh(drumGeo, monasteryMat);
      drum.position.set(d.x, d.y - d.drumH * 0.5, d.z);
      drum.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(drumGeo)), goldInkLineMat));
      monasteryGroup.add(drum);

      const domeGeo = track(createOnionDomeGeometry(d.r, d.h));
      const dome = new THREE.Mesh(domeGeo, goldDomeMat);
      dome.position.set(d.x, d.y, d.z);
      dome.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(domeGeo, 18)), goldInkLineMat));
      monasteryGroup.add(dome);

      // Orthodox cross silhouette above cupola
      const crossH = d.r * 0.85;
      const crossGroup = new THREE.Group();
      crossGroup.position.set(d.x, d.y + d.h + crossH * 0.45, d.z);
      const vert = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, crossH, 0.11)), goldDomeMat);
      const bar1 = new THREE.Mesh(track(new THREE.BoxGeometry(crossH * 0.56, 0.09, 0.09)), goldDomeMat);
      bar1.position.y = crossH * 0.16;
      const bar2 = new THREE.Mesh(track(new THREE.BoxGeometry(crossH * 0.34, 0.08, 0.08)), goldDomeMat);
      bar2.position.y = -crossH * 0.18;
      bar2.rotation.z = 0.25;
      crossGroup.add(vert, bar1, bar2);
      monasteryGroup.add(crossGroup);
    }

    // 7. LANDMARK 2: WOODEN ARCH BRIDGE & IVAN'S CARRIAGE (z = -17 to -24)
    const bridgeGroup = new THREE.Group();
    scene.add(bridgeGroup);

    // Misty ink brook running beneath the bridge
    const brookGeo = track(new THREE.PlaneGeometry(46, 5.2));
    const brookMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0b1629,
        emissive: 0x162b4a,
        emissiveIntensity: 0.4,
        roughness: 0.18,
        metalness: 0.72,
      })
    );
    const brook = new THREE.Mesh(brookGeo, brookMat);
    brook.rotation.x = -Math.PI / 2;
    brook.position.set(-4, 0.025, -24.5);
    bridgeGroup.add(brook);

    // Bridge timber deck & ink side trusses
    addArchitecturalBox(bridgeGroup, 11.4, 0.35, 6.2, 0, 0.26, -24.5, darkInkTimberMat, sharedInkLineMat);
    for (const side of [-5.5, 5.5]) {
      addArchitecturalBox(bridgeGroup, 0.22, 1.15, 6.4, side, 0.95, -24.5, darkInkTimberMat, goldInkLineMat);
      for (const pz of [-27.4, -24.5, -21.6]) {
        addArchitecturalBox(bridgeGroup, 0.32, 1.5, 0.32, side, 1.0, pz, darkInkTimberMat, goldInkLineMat);
      }
    }

    // Ivan's Carriage silhouette parked on the Monastery Road (Act I Fyodor)
    const carriageGroup = new THREE.Group();
    carriageGroup.position.set(7.6, 0, -21.0);
    carriageGroup.rotation.y = -0.22;
    addArchitecturalBox(carriageGroup, 2.3, 1.75, 3.6, 0, 1.65, 0, townhouseMatA, goldInkLineMat);
    addArchitecturalBox(carriageGroup, 2.1, 0.4, 1.2, 0, 1.4, 2.2, darkInkTimberMat, goldInkLineMat);
    const wheelGeo = track(new THREE.TorusGeometry(0.68, 0.07, 8, 20));
    for (const wx of [-1.22, 1.22]) {
      for (const wz of [-1.15, 1.15]) {
        const wheel = new THREE.Mesh(wheelGeo, darkInkTimberMat);
        wheel.rotation.y = Math.PI / 2;
        wheel.position.set(wx, 0.72, wz);
        wheel.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(wheelGeo)), goldInkLineMat));
        carriageGroup.add(wheel);
      }
    }
    scene.add(carriageGroup);

    // 8. LANDMARK 3: THE METROPOLIS TAVERN (West side, z = -1.5)
    const tavernGroup = new THREE.Group();
    addArchitecturalBox(tavernGroup, 9.6, 8.6, 12.8, -12.6, 4.3, -1.6, tavernMat, goldInkLineMat);
    addPitchedRoof(tavernGroup, 10.6, 3.6, 13.8, -12.6, 10.4, -1.6);
    scene.add(tavernGroup);

    // 9. LANDMARK 4: THE INN AT MOKROE (East avenue, x = +22.8, z = -15)
    const mokroeGroup = new THREE.Group();
    addArchitecturalBox(mokroeGroup, 10.2, 8.2, 14.5, 22.8, 4.1, -15.0, mokroeMat, goldInkLineMat);
    addPitchedRoof(mokroeGroup, 11.2, 3.8, 15.6, 22.8, 10.1, -15.0);
    // Glowing veranda roof
    addArchitecturalBox(mokroeGroup, 2.8, 0.25, 13.8, 16.4, 3.4, -15.0, darkInkTimberMat, goldInkLineMat);
    for (const pz of [-21.4, -17.2, -12.8, -8.6]) {
      addArchitecturalBox(mokroeGroup, 0.24, 3.4, 0.24, 15.2, 1.7, pz, darkInkTimberMat, goldInkLineMat);
    }
    scene.add(mokroeGroup);

    // 10. LANDMARK 5 & 6: MARYA KONDRATYEVNA'S LODGING (West) & IVAN'S HOUSE (East)
    const lodgingGroup = new THREE.Group();
    addArchitecturalBox(lodgingGroup, 7.6, 5.4, 8.4, -13.8, 2.7, 12.4, winterHouseMat, sharedInkLineMat, 0.06);
    addPitchedRoof(lodgingGroup, 8.5, 3.1, 9.2, -13.8, 6.95, 12.4, 0.06);
    scene.add(lodgingGroup);

    const ivanHouseGroup = new THREE.Group();
    addArchitecturalBox(ivanHouseGroup, 8.2, 7.6, 9.8, 13.8, 3.8, 12.6, winterHouseMat, sharedInkLineMat, -0.04);
    addPitchedRoof(ivanHouseGroup, 9.0, 3.2, 10.4, 13.8, 9.2, 12.6, -0.04);
    scene.add(ivanHouseGroup);

    // 11. LANDMARK 7: THE COURTHOUSE (South, z = +37 to +45)
    const courthouseGroup = new THREE.Group();
    scene.add(courthouseGroup);

    // Stepped portico dais
    const courtPortico = addArchitecturalBox(
      courthouseGroup,
      24,
      0.55,
      15,
      0,
      0.275,
      36.5,
      darkInkTimberMat,
      sharedInkLineMat
    );
    walkableMeshes.push(courtPortico);

    // Main neoclassical hall
    addArchitecturalBox(courthouseGroup, 22, 11.5, 10, 0, 6.3, 41.8, courthouseMat, goldInkLineMat);

    // 6 tall fluted wireframe columns along the Courthouse portico
    const colGeo = track(new THREE.CylinderGeometry(0.45, 0.52, 9.4, 12));
    for (const cx of [-8.8, -5.3, -1.8, 1.8, 5.3, 8.8]) {
      const col = new THREE.Mesh(colGeo, darkInkTimberMat);
      col.position.set(cx, 5.25, 36.0);
      col.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(colGeo)), goldInkLineMat));
      courthouseGroup.add(col);
    }

    // Neoclassical pediment cornice & triangular gable
    addArchitecturalBox(courthouseGroup, 21.8, 1.1, 4.4, 0, 10.5, 36.8, darkInkTimberMat, goldInkLineMat);
    const pedGeo = track(new THREE.ConeGeometry(12.2, 3.8, 3));
    pedGeo.rotateY(Math.PI / 2);
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-11, 0);
    pedShape.lineTo(11, 0);
    pedShape.lineTo(0, 3.8);
    pedShape.closePath();
    const pedExtrude = track(
      new THREE.ExtrudeGeometry(pedShape, { depth: 3.6, bevelEnabled: false })
    );
    const pediment = new THREE.Mesh(pedExtrude, darkInkTimberMat);
    pediment.position.set(0, 11.05, 34.8);
    pediment.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(pedExtrude)), goldInkLineMat));
    courthouseGroup.add(pediment);

    // Towering Courthouse gallery architectural lines framing the square
    for (const gx of [-12.5, 12.5]) {
      for (const gz of [27, 31.5]) {
        addArchitecturalBox(courthouseGroup, 0.35, 9.2, 0.35, gx, 4.6, gz, darkInkTimberMat, sharedInkLineMat);
      }
      addArchitecturalBox(courthouseGroup, 0.4, 0.4, 11, gx, 9.2, 32, darkInkTimberMat, sharedInkLineMat);
    }

    // 12. FLANKING RUSSIAN TOWNHOUSES, PICKET FENCES & WROUGHT-IRON LAMPPOSTS
    const flankingHouses: Array<{
      x: number;
      z: number;
      w: number;
      h: number;
      d: number;
      rotY: number;
      mat: THREE.Material;
    }> = [
      { x: -13.6, z: -15.5, w: 7.5, h: 6.2, d: 8.6, rotY: 0.08, mat: townhouseMatA },
      { x: -14.2, z: -29.5, w: 7.2, h: 5.8, d: 8.0, rotY: -0.05, mat: townhouseMatB },
      { x: 13.8, z: -30.0, w: 7.4, h: 6.0, d: 8.2, rotY: 0.06, mat: townhouseMatA },
      { x: 13.4, z: -2.2, w: 8.2, h: 7.2, d: 9.6, rotY: -0.04, mat: townhouseMatB },
      { x: -13.8, z: 23.2, w: 7.6, h: 6.4, d: 8.6, rotY: 0.03, mat: townhouseMatA },
      { x: 14.0, z: 23.4, w: 7.8, h: 6.6, d: 8.8, rotY: -0.05, mat: townhouseMatB },
      { x: -22.0, z: 4.0, w: 8.4, h: 8.4, d: 9.4, rotY: 0.14, mat: townhouseMatB },
      { x: 22.8, z: 2.5, w: 8.2, h: 7.6, d: 9.2, rotY: -0.1, mat: townhouseMatA },
    ];

    for (const h of flankingHouses) {
      addArchitecturalBox(scene, h.w, h.h, h.d, h.x, h.h * 0.5, h.z, h.mat, sharedInkLineMat, h.rotY);
      addPitchedRoof(scene, h.w + 0.9, 2.8, h.d + 0.9, h.x, h.h + 1.4, h.z, h.rotY);
    }

    // Russian wooden picket fences along both sidewalks
    const fenceSegments = [
      { x: -6.4, zStart: -20, zEnd: -9.5 },
      { x: -6.4, zStart: 5.5, zEnd: 20.5 },
      { x: 6.4, zStart: -8.5, zEnd: 20.5 },
    ];
    for (const seg of fenceSegments) {
      const len = seg.zEnd - seg.zStart;
      const midZ = (seg.zStart + seg.zEnd) * 0.5;
      addArchitecturalBox(scene, 0.14, 0.14, len, seg.x, 1.02, midZ, darkInkTimberMat, sharedInkLineMat);
      addArchitecturalBox(scene, 0.14, 0.14, len, seg.x, 0.48, midZ, darkInkTimberMat, sharedInkLineMat);
      for (let z = seg.zStart; z <= seg.zEnd; z += 1.05) {
        addArchitecturalBox(scene, 0.12, 1.28, 0.12, seg.x, 0.64, z, darkInkTimberMat, sharedInkLineMat);
      }
    }

    // Wrought-iron streetlamps with glowing amber halos and warm point lights
    const lampPosts: Array<[number, number, number, boolean]> = [
      [-6.0, 0, -29.0, true],
      [6.0, 0, -29.0, false],
      [-6.0, 0, -16.0, true],
      [6.0, 0, -16.0, false],
      [-6.0, 0, -3.0, true],
      [6.0, 0, -3.0, false],
      [-6.0, 0, 9.5, true],
      [6.0, 0, 9.5, false],
      [-6.0, 0, 22.0, true],
      [6.0, 0, 22.0, false],
      [14.2, 0, -19.2, true],
      [14.2, 0, -11.4, false],
      [-7.8, 0.55, 31.8, true],
      [7.8, 0.55, 31.8, false],
    ];
    const lampLights: THREE.PointLight[] = [];
    const postGeo = track(new THREE.CylinderGeometry(0.08, 0.13, 4.6, 8));
    const lanternGeo = track(new THREE.OctahedronGeometry(0.28, 0));
    const lanternMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffdf9a,
      })
    );
    const haloSpriteMat = track(
      new THREE.SpriteMaterial({
        map: lampGlowTex,
        color: new THREE.Color(initialAct.palette.lampHex),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );

    for (const [lx, ly, lz, hasLight] of lampPosts) {
      const post = new THREE.Mesh(postGeo, darkInkTimberMat);
      post.position.set(lx, ly + 2.3, lz);
      post.add(new THREE.LineSegments(track(new THREE.EdgesGeometry(postGeo)), sharedInkLineMat));
      scene.add(post);

      const lantern = new THREE.Mesh(lanternGeo, lanternMat);
      lantern.position.set(lx, ly + 4.75, lz);
      scene.add(lantern);

      const glow = new THREE.Sprite(haloSpriteMat);
      glow.position.set(lx, ly + 4.75, lz);
      glow.scale.set(3.2, 3.2, 1);
      scene.add(glow);

      if (hasLight) {
        const pt = new THREE.PointLight(
          new THREE.Color(initialAct.palette.lampHex),
          14,
          20,
          1.7
        );
        pt.position.set(lx, ly + 4.6, lz);
        scene.add(pt);
        lampLights.push(pt);
      }
    }

    // 13. WORD-SNOWFALL 3D PARTICLE SYSTEM (Bilingual English + Cyrillic)
    const wordTextures = BILINGUAL_SNOW_WORDS.map((w) => track(createWordSnowTexture(w)));
    const snowParticles: SnowParticle[] = [];
    const snowGroup = new THREE.Group();
    scene.add(snowGroup);

    const snowMats = wordTextures.map((tex) =>
      track(
        new THREE.SpriteMaterial({
          map: tex,
          color: new THREE.Color(initialAct.palette.snowTintHex),
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );

    for (let i = 0; i < 250; i += 1) {
      const mat = snowMats[i % snowMats.length];
      const sprite = new THREE.Sprite(mat);
      const bx = (Math.random() - 0.5) * 62;
      const by = 1.2 + Math.random() * 21;
      const bz = -46 + Math.random() * 94;
      sprite.position.set(bx, by, bz);
      const scale = 1.25 + Math.random() * 1.15;
      sprite.scale.set(scale * 2.1, scale * 0.65, 1);
      snowGroup.add(sprite);
      snowParticles.push({
        sprite,
        speedY: 0.5 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        swirlRadius: 0.5 + Math.random() * 1.4,
        baseX: bx,
        baseZ: bz,
      });
    }

    // Champagne-amber sparks rising over the Inn at Mokroe (vibrant in Act II!)
    const sparkMat = track(
      new THREE.SpriteMaterial({
        map: lampGlowTex,
        color: 0xffc766,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const mokroeSparks: SparkParticle[] = [];
    for (let i = 0; i < 42; i += 1) {
      const sprite = new THREE.Sprite(sparkMat);
      const bx = 14 + Math.random() * 14;
      const bz = -23 + Math.random() * 16;
      const maxY = 12 + Math.random() * 9;
      sprite.position.set(bx, 1 + Math.random() * maxY, bz);
      const sc = 0.45 + Math.random() * 0.55;
      sprite.scale.set(sc, sc, 1);
      scene.add(sprite);
      mokroeSparks.push({
        sprite,
        baseX: bx,
        baseZ: bz,
        speedY: 0.9 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
        maxY,
      });
    }

    // 14. ACTIVE ACT CHARACTER PEDESTALS (Strictly canon per Act)
    const charactersGroup = new THREE.Group();
    scene.add(charactersGroup);
    let characterRigs: CharacterRig[] = [];
    let characterDisposables: Array<{ dispose: () => void }> = [];

    const clearCharacters = () => {
      for (const rig of characterRigs) {
        charactersGroup.remove(rig.group);
      }
      for (const d of characterDisposables) {
        d.dispose();
      }
      characterRigs = [];
      characterDisposables = [];
    };

    const mountActCharacters = (actId: ActId) => {
      clearCharacters();
      const act = ACT_MAP[actId];

      for (const charNode of act.characters) {
        const group = new THREE.Group();
        const [cx, cy, cz] = charNode.position;
        group.position.set(cx, cy, cz);

        // Etched octagonal ink pedestal
        const plinthGeo = new THREE.CylinderGeometry(0.95, 1.15, 0.34, 8);
        const plinth = new THREE.Mesh(plinthGeo, darkInkTimberMat);
        plinth.position.y = 0.17;
        const plinthEdges = new THREE.EdgesGeometry(plinthGeo);
        plinth.add(new THREE.LineSegments(plinthEdges, goldInkLineMat));
        group.add(plinth);
        characterDisposables.push(plinthGeo, plinthEdges);

        // Glowing floor waypoint ring
        const ringGeo = new THREE.RingGeometry(1.15, 1.38, 36);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xf4c468,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = -Math.PI / 2;
        ringMesh.position.y = 0.04;
        group.add(ringMesh);
        characterDisposables.push(ringGeo, ringMat);

        // Subtle vertical ink column of light
        const beamGeo = new THREE.CylinderGeometry(0.04, 0.72, 3.8, 12, 1, true);
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xf4be64,
          transparent: true,
          opacity: 0.09,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.y = 1.9;
        group.add(beam);
        characterDisposables.push(beamGeo, beamMat);

        // Luminous portrait medallion sprite (starts with monogram, upgrades on image load)
        const initialTex = createCharacterMedallionTexture(charNode);
        const spriteMat = new THREE.SpriteMaterial({
          map: initialTex,
          transparent: true,
          depthWrite: false,
        });
        const portraitSprite = new THREE.Sprite(spriteMat);
        portraitSprite.position.set(0, 2.35, 0);
        portraitSprite.scale.set(2.35, 2.94, 1);
        group.add(portraitSprite);
        characterDisposables.push(initialTex, spriteMat);

        // Load actual /static/avatars/*.png portrait cleanly
        const avatarImg = new Image();
        avatarImg.crossOrigin = "anonymous";
        avatarImg.onload = () => {
          if (!charactersGroup.children.includes(group)) return;
          const loadedTex = createCharacterMedallionTexture(charNode, avatarImg);
          spriteMat.map?.dispose();
          spriteMat.map = loadedTex;
          spriteMat.needsUpdate = true;
          characterDisposables.push(loadedTex);
        };
        avatarImg.src = charNode.avatar;

        // Floating rotating Quote Halo cylinder around the character
        const haloTex = createQuoteHaloTexture(charNode.haloQuoteEn, charNode.haloQuoteRu);
        const haloGeo = new THREE.CylinderGeometry(1.72, 1.72, 0.34, 48, 1, true);
        const haloMat = new THREE.MeshBasicMaterial({
          map: haloTex,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const haloMesh = new THREE.Mesh(haloGeo, haloMat);
        haloMesh.position.y = 3.55;
        group.add(haloMesh);
        characterDisposables.push(haloTex, haloGeo, haloMat);

        // Invisible generous raycast hitbox for effortless clicking
        const hitGeo = new THREE.CylinderGeometry(1.45, 1.45, 4.0, 12);
        const hitMat = new THREE.MeshBasicMaterial({ visible: false });
        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.position.y = 2.0;
        hitMesh.userData = { characterId: charNode.id };
        group.add(hitMesh);
        characterDisposables.push(hitGeo, hitMat);

        // Warm dedicated lantern pool light
        const charLight = new THREE.PointLight(0xffc970, 9.5, 12, 1.8);
        charLight.position.set(0, 3.4, 0);
        group.add(charLight);

        charactersGroup.add(group);
        characterRigs.push({
          node: charNode,
          group,
          hitMesh,
          ringMesh,
          haloMesh,
          portraitSprite,
          baseY: 2.35,
        });
      }
    };

    mountActCharacters(activeActRef.current);

    // 15. LIVE 3D CALLIGRAPHIC PROSE RIBBONS (The Killer Mechanic!)
    const ribbonsGroup = new THREE.Group();
    scene.add(ribbonsGroup);
    const activeRibbons: ActiveRibbon[] = [];
    const sharedRibbonGeos = [
      track(buildCurvedRibbonGeometry(Math.PI * 1.18, 2.55, 0.56, 72)),
      track(buildCurvedRibbonGeometry(Math.PI * 1.24, 3.05, 0.52, 72)),
      track(buildCurvedRibbonGeometry(Math.PI * 1.14, 3.52, 0.48, 72)),
      track(buildCurvedRibbonGeometry(Math.PI * 1.2, 3.95, 0.46, 72)),
    ];

    const clock = new THREE.Clock();

    const spawnProseRibbons = (passages: PassageExcerpt[], anchor: THREE.Vector3) => {
      const now = clock.getElapsedTime();

      // Gracefully fade out previous ribbons into golden ink mist
      for (const r of activeRibbons) {
        if (!r.dying) {
          r.dying = true;
          r.fadeStart = now;
        }
      }

      const subset = passages.slice(0, 4);
      subset.forEach((passage, idx) => {
        const tex = createProseRibbonTexture(passage);
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const geo = sharedRibbonGeos[idx % sharedRibbonGeos.length];
        const mesh = new THREE.Mesh(geo, mat);

        // Physically lift off from surrounding buildings & street cobbles!
        const liftAngle = (idx / Math.max(subset.length, 1)) * Math.PI * 2 + Math.random() * 0.6;
        const startOffset = new THREE.Vector3(
          Math.cos(liftAngle) * (5.2 + idx * 1.4),
          -anchor.y + 0.35 + (idx % 2) * 2.4, // From cobbles or adjacent wall
          Math.sin(liftAngle) * (5.2 + idx * 1.4)
        );

        mesh.position.copy(anchor).add(startOffset);
        mesh.scale.setScalar(0.32);
        ribbonsGroup.add(mesh);

        activeRibbons.push({
          mesh,
          material: mat,
          texture: tex,
          spawnTime: now + idx * 0.16,
          liftDuration: 1.75 + idx * 0.2,
          startOffset,
          orbitRadius: 2.55 + idx * 0.45,
          orbitHeight: 0.35 + (idx - 1.2) * 0.72,
          orbitSpeed: (idx % 2 === 0 ? 1 : -1) * (0.24 + idx * 0.045),
          orbitTiltX: (idx % 2 === 0 ? 1 : -1) * (0.14 + idx * 0.04),
          orbitTiltZ: (idx % 2 === 0 ? -1 : 1) * 0.12,
          phase: idx * ((Math.PI * 2) / Math.max(subset.length, 1)),
          center: anchor.clone(),
          dying: false,
          fadeStart: 0,
        });
      });
    };

    // Ground click ripples
    const groundRipples: GroundRipple[] = [];
    const rippleGeo = track(new THREE.RingGeometry(0.18, 0.32, 32));
    const spawnGroundRipple = (pt: THREE.Vector3) => {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf4c772,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pt.x, pt.y + 0.05, pt.z);
      scene.add(mesh);
      groundRipples.push({ mesh, material: mat, birth: clock.getElapsedTime() });
    };

    // 16. FIRST-PERSON WALKING + SMOOTH CAMERA GLIDE ENGINE
    const euler = new THREE.Euler(0, 0, 0, "YXZ");
    const initLook = new THREE.Vector3(...initialAct.cameraLookAt);
    camera.lookAt(initLook);
    euler.setFromQuaternion(camera.quaternion, "YXZ");

    let targetYaw = euler.y;
    let targetPitch = euler.x;
    let currentYaw = euler.y;
    let currentPitch = euler.x;

    let glideActive = false;
    const glideTargetPos = new THREE.Vector3(...initialAct.cameraStart);
    let glideTargetYaw = targetYaw;
    let glideTargetPitch = targetPitch;

    const startGlideTo = (pos: THREE.Vector3, lookAtPt: THREE.Vector3) => {
      glideTargetPos.copy(pos);
      const dummy = new THREE.PerspectiveCamera();
      dummy.position.copy(pos);
      dummy.lookAt(lookAtPt);
      const e = new THREE.Euler().setFromQuaternion(dummy.quaternion, "YXZ");
      glideTargetYaw = e.y;
      glideTargetPitch = Math.max(-0.48, Math.min(0.45, e.x));
      glideActive = true;
    };

    const focusOnCharacter = (char: CharacterNode | null) => {
      if (!char) return;
      const charPos = new THREE.Vector3(...char.position);
      const dir = new THREE.Vector3(Math.sin(char.facingYaw), 0, Math.cos(char.facingYaw));

      // Position camera ~7.2 units in front of character
      const camPos = charPos.clone().addScaledVector(dir, 7.6);
      camPos.y = charPos.y + 2.85;

      // On wide screens where the right-side dialogue salon is open,
      // shift look-at slightly to the camera's RIGHT so the character + swirling ribbons sit cleanly on the LEFT half!
      const isDesktop = (container.clientWidth || window.innerWidth) >= 1024;
      const rightVec = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
      const lookAtPt = charPos.clone().add(new THREE.Vector3(0, 2.35, 0));
      if (isDesktop) {
        lookAtPt.addScaledVector(rightVec, 2.35);
      }

      startGlideTo(camPos, lookAtPt);
    };

    // Wire imperative bridges
    actChangeBridgeRef.current = (actId: ActId) => {
      mountActCharacters(actId);
      const act = ACT_MAP[actId];
      startGlideTo(
        new THREE.Vector3(...act.cameraStart),
        new THREE.Vector3(...act.cameraLookAt)
      );
    };

    focusCharBridgeRef.current = (char: CharacterNode | null) => {
      focusOnCharacter(char);
    };

    spawnRibbonsBridgeRef.current = (passages: PassageExcerpt[], anchor: THREE.Vector3) => {
      spawnProseRibbons(passages, anchor);
    };

    // Keyboard movement state
    const keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
    };

    const isTypingInField = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target.isContentEditable
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingInField(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup") {
        keys.forward = true;
        glideActive = false;
      } else if (k === "s" || k === "arrowdown") {
        keys.backward = true;
        glideActive = false;
      } else if (k === "a" || k === "arrowleft") {
        keys.left = true;
        glideActive = false;
      } else if (k === "d" || k === "arrowright") {
        keys.right = true;
        glideActive = false;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup") keys.forward = false;
      else if (k === "s" || k === "arrowdown") keys.backward = false;
      else if (k === "a" || k === "arrowleft") keys.left = false;
      else if (k === "d" || k === "arrowright") keys.right = false;
    };

    // Pointer drag-look & click-to-walk / click-character raycasting
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let isDragging = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let hoveredRigId: string | null = null;

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      isDragging = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;

        if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 4) {
          glideActive = false;
          targetYaw -= dx * 0.0038;
          targetPitch = Math.max(-0.55, Math.min(0.55, targetPitch - dy * 0.0032));
        }
        return;
      }

      // Hover raycast against active act's characters
      updatePointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hitMeshes = characterRigs.map((r) => r.hitMesh);
      const hits = raycaster.intersectObjects(hitMeshes, false);

      if (hits.length > 0) {
        const charId = hits[0].object.userData.characterId as string;
        if (hoveredRigId !== charId) {
          hoveredRigId = charId;
          const found = characterRigs.find((r) => r.node.id === charId)?.node ?? null;
          setHoveredCharacter(found);
          renderer.domElement.style.cursor = "pointer";
        }
      } else if (hoveredRigId !== null) {
        hoveredRigId = null;
        setHoveredCharacter(null);
        renderer.domElement.style.cursor = "grab";
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;

      const movedDist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (movedDist > 7) return; // Was a drag-look, not a click

      updatePointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);

      // 1. Check click on character pedestal
      const charHits = raycaster.intersectObjects(
        characterRigs.map((r) => r.hitMesh),
        false
      );
      if (charHits.length > 0) {
        const charId = charHits[0].object.userData.characterId as string;
        const rig = characterRigs.find((r) => r.node.id === charId);
        if (rig) {
          onSelectRef.current(rig.node);
          focusOnCharacter(rig.node);
          return;
        }
      }

      // 2. Otherwise click-to-glide along the Skotoprigonyevsk street!
      const groundHits = raycaster.intersectObjects(walkableMeshes, false);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        const clampedX = Math.max(-24, Math.min(26, pt.x));
        const clampedZ = Math.max(-42, Math.min(36, pt.z));
        const dest = new THREE.Vector3(clampedX, Math.max(pt.y, 0) + 2.95, clampedZ);
        const lookAhead = dest
          .clone()
          .add(
            new THREE.Vector3(
              -Math.sin(currentYaw) * 8,
              -0.15,
              -Math.cos(currentYaw) * 8
            )
          );
        spawnGroundRipple(new THREE.Vector3(clampedX, Math.max(pt.y, 0), clampedZ));
        startGlideTo(dest, lookAhead);
      }
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("resize", handleResize);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    renderer.domElement.style.cursor = "grab";

    // Palette lerp targets
    const targetSkyColor = new THREE.Color();
    const targetFogColor = new THREE.Color();
    const targetInkColor = new THREE.Color();
    const targetLampColor = new THREE.Color();
    const targetSnowColor = new THREE.Color();
    const targetStreetColor = new THREE.Color();

    let lastLandmarkCheck = 0;
    let lastReportedLandmark = "";

    const computeNearbyLandmark = (pos: THREE.Vector3): string => {
      if (pos.z < -29) return "The Monastery on the Hill";
      if (pos.x > 11 && pos.z < -5) return "The Inn at Mokroe";
      if (pos.z < -16) return "Wooden Bridge · Monastery Road";
      if (pos.z < 4) return "The Metropolis Tavern · Main Street";
      if (pos.z < 20) return "Snowy Lane · Ivan's House & Smerdyakov's Lodging";
      return "Courthouse Square";
    };

    // 17. MAIN 60FPS ANIMATION LOOP
    let rafId = 0;
    const forwardVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();
    const moveVec = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const palette = ACT_MAP[activeActRef.current].palette;

      // Smoothly interpolate Act-responsive world palette
      targetSkyColor.set(palette.skyHex);
      targetFogColor.set(palette.fogHex);
      targetInkColor.set(palette.inkLineHex);
      targetLampColor.set(palette.lampHex);
      targetSnowColor.set(palette.snowTintHex);
      targetStreetColor.set(palette.streetTintHex);

      skyColor.lerp(targetSkyColor, dt * 2.2);
      scene.background = skyColor;
      fog.color.lerp(targetFogColor, dt * 2.2);
      fog.density += (palette.fogDensity - fog.density) * dt * 2.2;
      sharedInkLineMat.color.lerp(targetInkColor, dt * 2.2);
      haloSpriteMat.color.lerp(targetLampColor, dt * 2.2);
      groundMat.color.lerp(targetStreetColor, dt * 2.2);
      starMat.opacity += (palette.starOpacity - starMat.opacity) * dt * 2.0;
      ambientLight.intensity += (palette.ambientIntensity - ambientLight.intensity) * dt * 2.0;

      for (const sm of snowMats) {
        sm.color.lerp(targetSnowColor, dt * 2.0);
      }
      for (const pl of lampLights) {
        pl.color.lerp(targetLampColor, dt * 2.0);
      }

      // Gently shimmer inlaid street prose lines
      streetTex.offset.y = -(elapsed * 0.014) % 1;

      // Camera glide vs. WASD walking
      if (glideActive) {
        camera.position.lerp(glideTargetPos, Math.min(1, dt * 3.2));

        // Shortest-angle yaw lerp
        let yawDiff = glideTargetYaw - currentYaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        currentYaw += yawDiff * Math.min(1, dt * 3.6);
        targetYaw = currentYaw;

        currentPitch += (glideTargetPitch - currentPitch) * Math.min(1, dt * 3.6);
        targetPitch = currentPitch;

        if (
          camera.position.distanceTo(glideTargetPos) < 0.06 &&
          Math.abs(yawDiff) < 0.01
        ) {
          glideActive = false;
        }
      } else {
        currentYaw += (targetYaw - currentYaw) * Math.min(1, dt * 10);
        currentPitch += (targetPitch - currentPitch) * Math.min(1, dt * 10);

        const moveSpeed = 9.2 * dt;
        forwardVec.set(-Math.sin(currentYaw), 0, -Math.cos(currentYaw)).normalize();
        rightVec.set(Math.cos(currentYaw), 0, -Math.sin(currentYaw)).normalize();
        moveVec.set(0, 0, 0);

        if (keys.forward) moveVec.add(forwardVec);
        if (keys.backward) moveVec.sub(forwardVec);
        if (keys.right) moveVec.add(rightVec);
        if (keys.left) moveVec.sub(rightVec);

        if (moveVec.lengthSq() > 0) {
          moveVec.normalize().multiplyScalar(moveSpeed);
          camera.position.add(moveVec);
          camera.position.x = Math.max(-24, Math.min(26, camera.position.x));
          camera.position.z = Math.max(-42, Math.min(36, camera.position.z));

          // Gentle elevation step onto the Monastery hill or Courthouse portico
          const targetY =
            camera.position.z < -31
              ? 4.25
              : camera.position.z > 28
              ? 3.45
              : 2.95;
          camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 5);
        }
      }

      // Subtle cinematic breath when idle in dialogue
      const idleBreath = isChatOpenRef.current ? Math.sin(elapsed * 0.7) * 0.03 : 0;
      euler.set(currentPitch + idleBreath * 0.15, currentYaw, 0, "YXZ");
      camera.quaternion.setFromEuler(euler);

      // Animate Bilingual Word-Snowfall
      for (const p of snowParticles) {
        p.sprite.position.y -= p.speedY * palette.snowSpeed * dt;
        p.sprite.position.x =
          p.baseX + Math.sin(elapsed * 0.55 * palette.snowSwirl + p.phase) * p.swirlRadius;
        p.sprite.position.z =
          p.baseZ + Math.cos(elapsed * 0.42 * palette.snowSwirl + p.phase) * p.swirlRadius;

        if (p.sprite.position.y < 0.3) {
          p.sprite.position.y = 18 + Math.random() * 5;
        }
      }

      // Animate Champagne-Amber Mokroe Sparks (glowing warmly in Act II)
      const targetSparkOp = activeActRef.current === "scene2" ? 0.85 : 0.14;
      sparkMat.opacity += (targetSparkOp - sparkMat.opacity) * dt * 2.0;
      for (const sp of mokroeSparks) {
        sp.sprite.position.y += sp.speedY * dt;
        sp.sprite.position.x = sp.baseX + Math.sin(elapsed * 1.4 + sp.phase) * 0.75;
        if (sp.sprite.position.y > sp.maxY) {
          sp.sprite.position.y = 1.2;
        }
      }

      // Animate Character Pedestals & Floating Quote Halos
      const activeId = selectedCharRef.current?.id ?? null;
      for (const rig of characterRigs) {
        const isSelected = rig.node.id === activeId;
        const isHovered = rig.node.id === hoveredRigId;
        rig.haloMesh.rotation.y += dt * (isSelected ? 0.38 : 0.22);
        rig.portraitSprite.position.y =
          rig.baseY + Math.sin(elapsed * 1.6 + rig.node.position[2]) * 0.08;

        const targetScale = isSelected ? 1.12 : isHovered ? 1.07 : 1.0;
        const sx = 2.35 * targetScale;
        const sy = 2.94 * targetScale;
        rig.portraitSprite.scale.x += (sx - rig.portraitSprite.scale.x) * dt * 6;
        rig.portraitSprite.scale.y += (sy - rig.portraitSprite.scale.y) * dt * 6;

        const pulse = 1 + Math.sin(elapsed * 2.6) * 0.06;
        rig.ringMesh.scale.setScalar(isSelected ? 1.24 * pulse : pulse);
      }

      // Animate Live 3D Calligraphic Prose Ribbons (Lift-off -> Swirling Orbit -> Fade)
      for (let i = activeRibbons.length - 1; i >= 0; i -= 1) {
        const r = activeRibbons[i];
        const age = elapsed - r.spawnTime;
        if (age < 0) continue;

        if (r.dying) {
          const fadeAge = elapsed - r.fadeStart;
          const fadeT = Math.min(1, fadeAge / 0.85);
          r.material.opacity = Math.max(0, (1 - fadeT) * 0.92);
          r.mesh.position.y += dt * 1.4;
          r.mesh.rotation.y += dt * 0.65;
          if (fadeT >= 1) {
            ribbonsGroup.remove(r.mesh);
            r.material.dispose();
            r.texture.dispose();
            activeRibbons.splice(i, 1);
          }
          continue;
        }

        const liftT = Math.min(1, age / r.liftDuration);
        // Smooth cubic ease-out lift off from buildings/cobbles into orbital flight
        const eased = 1 - Math.pow(1 - liftT, 3);

        const targetCenter = new THREE.Vector3(
          r.center.x,
          r.center.y + r.orbitHeight + Math.sin(elapsed * 1.1 + r.phase) * 0.22,
          r.center.z
        );
        const startPos = r.center.clone().add(r.startOffset);
        // Sweeping upward helical arc during lift-off
        const arcBoost = Math.sin(liftT * Math.PI) * 1.65;

        r.mesh.position.lerpVectors(startPos, targetCenter, eased);
        r.mesh.position.y += arcBoost;

        const scaleVal = 0.35 + eased * 0.65;
        r.mesh.scale.setScalar(scaleVal);

        r.mesh.rotation.y = r.phase + elapsed * r.orbitSpeed + (1 - eased) * 1.4;
        r.mesh.rotation.x = r.orbitTiltX + Math.sin(elapsed * 0.7 + r.phase) * 0.06;
        r.mesh.rotation.z = r.orbitTiltZ + Math.cos(elapsed * 0.6 + r.phase) * 0.05;

        r.material.opacity = Math.min(0.94, eased * 0.94);
      }

      // Animate Ground Click Ripples
      for (let i = groundRipples.length - 1; i >= 0; i -= 1) {
        const rip = groundRipples[i];
        const age = elapsed - rip.birth;
        if (age > 0.9) {
          scene.remove(rip.mesh);
          rip.material.dispose();
          groundRipples.splice(i, 1);
        } else {
          const t = age / 0.9;
          rip.mesh.scale.setScalar(1 + t * 5.2);
          rip.material.opacity = (1 - t) * 0.85;
        }
      }

      // Throttled landmark proximity check
      if (elapsed - lastLandmarkCheck > 0.4) {
        lastLandmarkCheck = elapsed;
        const label = computeNearbyLandmark(camera.position);
        if (label !== lastReportedLandmark) {
          lastReportedLandmark = label;
          onNearbyRef.current?.(label);
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);

      actChangeBridgeRef.current = null;
      focusCharBridgeRef.current = null;
      spawnRibbonsBridgeRef.current = null;

      clearCharacters();
      for (const r of activeRibbons) {
        ribbonsGroup.remove(r.mesh);
        r.material.dispose();
        r.texture.dispose();
      }
      for (const rip of groundRipples) {
        scene.remove(rip.mesh);
        rip.material.dispose();
      }
      for (const d of disposables) {
        d.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full" aria-label="3D Living Prose Skotoprigonyevsk" />

      {/* Subtle archival vignette around edges */}
      <div className="living-prose-vignette pointer-events-none absolute inset-0" />

      {/* Hover character cue when roaming the 3D street */}
      {hoveredCharacter && !isChatOpen && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-20 -translate-x-1/2 rounded-full border border-amber-300/35 bg-[#0b0e1b]/85 px-5 py-2 text-center shadow-2xl backdrop-blur-md">
          <p className="font-display text-lg tracking-wide text-amber-100">
            {hoveredCharacter.displayName}{" "}
            <span className="italic text-amber-300/80">· {hoveredCharacter.cyrillicName}</span>
          </p>
          <p className="text-[11px] uppercase tracking-[0.2em] text-amber-200/70">
            Click to approach · {hoveredCharacter.landmark}
          </p>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  getActById,
  getLaneCenterX,
  LENSES,
  type CharacterEncounter,
  type LensId,
  type SceneId,
} from "@/lib/storyData";
import type { SpatialAudioEngine } from "@/lib/spatialAudio";

export interface LanternPolyphonicCanvasProps {
  scene: SceneId;
  lens: LensId;
  activeCharacterId: string | null;
  walkTargetCharacterId: string | null;
  walkRequestNonce: number;
  isStreaming: boolean;
  isChatOpen: boolean;
  audioEngineRef: React.MutableRefObject<SpatialAudioEngine | null>;
  onSelectCharacter: (characterId: string) => void;
  onNearestLandmarkChange: (label: string, whisper: string) => void;
}

function createBirchBarkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#d9d6cc";
    ctx.fillRect(0, 0, 128, 256);
    // Subtle vertical silver-grey shading
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(120, 118, 112, ${0.06 + Math.random() * 0.1})`;
      ctx.fillRect(Math.random() * 128, 0, 2 + Math.random() * 6, 256);
    }
    // Classic Russian birch dark horizontal lenticels
    for (let i = 0; i < 85; i++) {
      const y = Math.random() * 256;
      const x = Math.random() * 128;
      const w = 10 + Math.random() * 34;
      const h = 1.5 + Math.random() * 3.5;
      ctx.fillStyle = `rgba(24, 21, 20, ${0.45 + Math.random() * 0.45})`;
      ctx.fillRect(x, y, w, h);
    }
    // Dark base moss
    const grad = ctx.createLinearGradient(0, 200, 0, 256);
    grad.addColorStop(0, "rgba(25,22,19,0)");
    grad.addColorStop(1, "rgba(22,19,17,0.85)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 200, 128, 56);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#b8c0cf";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = 1 + Math.random() * 4;
      const shade = 165 + Math.floor(Math.random() * 65);
      ctx.fillStyle = `rgba(${shade}, ${shade + 6}, ${shade + 16}, 0.25)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Subtle icy glint specks
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWindowGlowTexture(warmColor = "#ffbe6b"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 86, 8, 64, 86, 85);
    grad.addColorStop(0, "#fff2cf");
    grad.addColorStop(0.45, warmColor);
    grad.addColorStop(1, "#5c2b12");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 160);

    // Traditional Russian muntin crossbars
    ctx.fillStyle = "#1a120d";
    ctx.fillRect(60, 0, 8, 160);
    ctx.fillRect(0, 74, 128, 8);
    ctx.fillRect(0, 0, 128, 8);
    ctx.fillRect(0, 152, 128, 8);
    ctx.fillRect(0, 0, 8, 160);
    ctx.fillRect(120, 0, 8, 160);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.35, "rgba(255,255,255,0.65)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function getTerrainHeight(x: number, z: number): number {
  const laneX = getLaneCenterX(z);
  const distFromLane = Math.abs(x - laneX);
  // Flat road bed, snowbanks rising along the sides
  const bank =
    distFromLane > 2.4
      ? Math.min(2.6, Math.pow(distFromLane - 2.4, 1.38) * 0.16)
      : -0.06 * Math.cos((distFromLane / 2.4) * Math.PI * 0.5);
  // Subtle northern hill slope leading up to the Monastery
  const hill = z < -30 ? Math.pow((-30 - z) * 0.16, 1.4) * 0.85 : 0;
  // Gentle natural snowdrift undulation
  const drift =
    Math.sin(x * 0.25 + z * 0.17) * 0.12 + Math.cos(x * 0.13 - z * 0.21) * 0.08;
  return bank + hill + drift * Math.min(1, distFromLane * 0.3);
}

export default function LanternPolyphonicCanvas({
  scene,
  lens,
  activeCharacterId,
  walkTargetCharacterId,
  walkRequestNonce,
  isStreaming,
  isChatOpen,
  audioEngineRef,
  onSelectCharacter,
  onNearestLandmarkChange,
}: LanternPolyphonicCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [hoveredCharacterId, setHoveredCharacterId] = useState<string | null>(
    null
  );

  // Refs synced from React props so the 60fps WebGL loop never restarts on state changes
  const sceneRef = useRef<SceneId>(scene);
  const lensRef = useRef<LensId>(lens);
  const isStreamingRef = useRef<boolean>(isStreaming);
  const isChatOpenRef = useRef<boolean>(isChatOpen);
  const activeCharacterRef = useRef<string | null>(activeCharacterId);
  const onSelectRef = useRef(onSelectCharacter);
  const onNearestRef = useRef(onNearestLandmarkChange);

  // Navigation command ref updated when user clicks a bottom HUD beacon
  const navCommandRef = useRef<{
    targetPos: THREE.Vector3;
    lookAt: THREE.Vector3;
    openCharacterId: string | null;
  } | null>(null);

  // Trigger rebuild of act-specific markers when scene changes
  const actChangeCallbackRef = useRef<((nextScene: SceneId) => void) | null>(
    null
  );

  useEffect(() => {
    onSelectRef.current = onSelectCharacter;
  }, [onSelectCharacter]);

  useEffect(() => {
    onNearestRef.current = onNearestLandmarkChange;
  }, [onNearestLandmarkChange]);

  useEffect(() => {
    lensRef.current = lens;
  }, [lens]);

  useEffect(() => {
    isStreamingRef.current = isStreaming;
  }, [isStreaming]);

  useEffect(() => {
    isChatOpenRef.current = isChatOpen;
  }, [isChatOpen]);

  useEffect(() => {
    activeCharacterRef.current = activeCharacterId;
  }, [activeCharacterId]);

  useEffect(() => {
    sceneRef.current = scene;
    actChangeCallbackRef.current?.(scene);
  }, [scene]);

  useEffect(() => {
    if (!walkTargetCharacterId) return;
    const act = getActById(sceneRef.current);
    const char = act.characters.find((c) => c.id === walkTargetCharacterId);
    if (!char) return;
    navCommandRef.current = {
      targetPos: new THREE.Vector3(...char.vantage),
      lookAt: new THREE.Vector3(...char.position),
      openCharacterId: char.id,
    };
  }, [walkTargetCharacterId, walkRequestNonce]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ------------------------------------------------------------------
    // 1. Renderer, Main 3D Scene, Camera, and Optical Prism Overlay Pass
    // ------------------------------------------------------------------
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.autoClear = false;
    container.appendChild(renderer.domElement);

    const worldScene = new THREE.Scene();
    const initialLens = LENSES[lensRef.current];
    const initialAct = getActById(sceneRef.current);
    const fog = new THREE.FogExp2(
      new THREE.Color(initialLens.fogHex),
      initialAct.weather.fogDensity
    );
    worldScene.fog = fog;
    worldScene.background = new THREE.Color(initialLens.fogHex);

    const camera = new THREE.PerspectiveCamera(
      58,
      container.clientWidth / container.clientHeight,
      0.1,
      200
    );
    camera.position.set(...initialAct.spawnPosition);
    worldScene.add(camera);

    // Subtle global moonlight + hemisphere ambient so dark silhouettes remain legible
    const hemiLight = new THREE.HemisphereLight(0x3a4a72, 0x16141a, 0.42);
    worldScene.add(hemiLight);
    const moonLight = new THREE.DirectionalLight(0x7d95c9, 0.34);
    moonLight.position.set(-22, 34, -18);
    worldScene.add(moonLight);

    // Shared procedural textures
    const birchTex = createBirchBarkTexture();
    const snowTex = createSnowTexture();
    const warmWindowTex = createWindowGlowTexture("#ffbf68");
    const paleWindowTex = createWindowGlowTexture("#d8c285");
    const festiveWindowTex = createWindowGlowTexture("#ff9852");
    const particleTex = createSoftParticleTexture();

    // ------------------------------------------------------------------
    // 2. Custom GLSL Sky Dome (Stars + Alyosha Halo + Ivan Euclidean Arcs)
    // ------------------------------------------------------------------
    const skyUniforms = {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(initialLens.skyTopHex) },
      uBottomColor: { value: new THREE.Color(initialLens.skyBottomHex) },
      uStarIntensity: { value: initialAct.weather.starIntensity },
      uAlyosha: { value: lensRef.current === "alyosha" ? 1 : 0 },
      uIvan: { value: lensRef.current === "ivan" ? 1 : 0 },
      uDmitri: { value: lensRef.current === "dmitri" ? 1 : 0 },
    };

    const skyGeo = new THREE.SphereGeometry(135, 36, 24);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uTopColor;
        uniform vec3 uBottomColor;
        uniform float uStarIntensity;
        uniform float uAlyosha;
        uniform float uIvan;
        uniform float uDmitri;
        varying vec3 vWorldDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y * 1.15 + 0.08, 0.0, 1.0);
          vec3 col = mix(uBottomColor, uTopColor, pow(h, 0.65));

          // Crisp twinkling winter stars
          if (dir.y > 0.04) {
            vec2 skyUv = dir.xz / (dir.y + 0.35);
            vec2 cell = floor(skyUv * 42.0);
            vec2 fracUv = fract(skyUv * 42.0) - 0.5;
            float rnd = hash(cell);
            if (rnd > 0.968) {
              float d = length(fracUv);
              float twinkle = 0.65 + 0.35 * sin(uTime * (2.0 + rnd * 4.0) + rnd * 60.0);
              float star = smoothstep(0.16, 0.0, d) * twinkle * smoothstep(0.04, 0.25, dir.y);
              col += vec3(0.92, 0.94, 1.0) * star * (0.45 + uStarIntensity * 0.95);
            }
          }

          // Alyosha: Sacred golden halo behind the northern Monastery hill (dir.z < 0)
          vec3 northBeacon = normalize(vec3(0.0, 0.14, -1.0));
          float haloDot = max(dot(dir, northBeacon), 0.0);
          float sacredHalo = pow(haloDot, 9.0) * 0.42 + pow(haloDot, 36.0) * 0.35;
          col += vec3(0.98, 0.78, 0.42) * sacredHalo * uAlyosha;

          // Ivan: Celestial Euclidean golden-ratio geometry arcs across the night sky
          if (uIvan > 0.01 && dir.y > -0.02) {
            float az = atan(dir.x, -dir.z);
            float el = asin(clamp(dir.y, -1.0, 1.0));
            float meridians = smoothstep(0.018, 0.0, abs(fract((az / 3.14159) * 6.0 + uTime * 0.012) - 0.5));
            float parallels = smoothstep(0.016, 0.0, abs(fract(el * 5.2 - uTime * 0.008) - 0.5));
            // Golden spiral projection in northern sky
            float r = length(vec2(az, el - 0.35));
            float theta = atan(el - 0.35, az);
            float spiral = smoothstep(0.032, 0.0, abs(fract(r * 3.8 - theta / 6.28318 * 1.618 + uTime * 0.03) - 0.5));
            float skyFade = smoothstep(0.0, 0.25, dir.y) * smoothstep(1.35, 0.25, r);
            float geom = max(max(meridians * 0.45, parallels * 0.45), spiral * 0.9) * skyFade;
            col += mix(vec3(0.45, 0.72, 1.0), vec3(0.95, 0.79, 0.42), spiral) * geom * 0.52 * uIvan;
          }

          // Dmitri: Smoldering crimson-amber passion glow along the Mokroe horizon
          float horizonBand = exp(-abs(dir.y - 0.03) * 10.0) * (0.5 + 0.5 * smoothstep(-0.3, 0.8, dir.x));
          col += vec3(0.68, 0.2, 0.12) * horizonBand * 0.48 * uDmitri;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    worldScene.add(skyMesh);

    // ------------------------------------------------------------------
    // 3. Sculpted Winter Terrain + Custom GLSL Polyphonic Ground Overlay
    // ------------------------------------------------------------------
    const groundGeo = new THREE.PlaneGeometry(110, 110, 110, 110);
    groundGeo.rotateX(-Math.PI / 2);
    const posAttr = groundGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const gx = posAttr.getX(i);
      const gz = posAttr.getZ(i);
      posAttr.setY(i, getTerrainHeight(gx, gz));
    }
    groundGeo.computeVertexNormals();

    const groundMat = new THREE.MeshStandardMaterial({
      map: snowTex,
      color: new THREE.Color("#9aa5b8"),
      roughness: 0.86,
      metalness: 0.04,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.name = "snow-ground";
    worldScene.add(groundMesh);

    // Custom GLSL Polyphonic Ground Projection (Bootprints, Troika Tracks, Ivan Grid, Alyosha Blessing)
    const groundOverlayGeo = groundGeo.clone();
    const groundOverlayUniforms = {
      uTime: { value: 0 },
      uLanternHit: { value: new THREE.Vector3(0, 0, 0) },
      uAlyosha: { value: lensRef.current === "alyosha" ? 1 : 0 },
      uIvan: { value: lensRef.current === "ivan" ? 1 : 0 },
      uDmitri: { value: lensRef.current === "dmitri" ? 1 : 0 },
    };

    const groundOverlayMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: groundOverlayUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec3 lifted = position + vec3(0.0, 0.035, 0.0);
          vec4 wp = modelMatrix * vec4(lifted, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uLanternHit;
        uniform float uAlyosha;
        uniform float uIvan;
        uniform float uDmitri;
        varying vec3 vWorldPos;

        float laneCenter(float z) {
          return sin(z * 0.068) * 2.15 + cos(z * 0.031) * 0.65;
        }

        void main() {
          float lx = laneCenter(vWorldPos.z);
          float dx = vWorldPos.x - lx;
          float distToBeam = length(vWorldPos.xz - uLanternHit.xz);
          float beamMask = smoothstep(13.5, 1.2, distToBeam);

          vec3 col = vec3(0.0);
          float alpha = 0.0;

          // Subtle snowy bootprints meandering along the center lane
          float stepZ = fract(vWorldPos.z * 0.95);
          float sideSign = mod(floor(vWorldPos.z * 0.95), 2.0) * 2.0 - 1.0;
          float bootDist = length(vec2((dx - sideSign * 0.24) * 3.2, (stepZ - 0.5) * 2.2));
          float bootPrint = smoothstep(0.45, 0.12, bootDist) * smoothstep(26.0, -34.0, vWorldPos.z) * beamMask;
          col += vec3(0.28, 0.24, 0.22) * bootPrint * 0.45;
          alpha += bootPrint * 0.22;

          // Alyosha: Soft luminous golden warmth radiating from the earth beneath the lantern beam
          if (uAlyosha > 0.01) {
            float pulse = 0.75 + 0.25 * sin(uTime * 1.4 - distToBeam * 0.6);
            float warmPool = smoothstep(9.0, 0.5, distToBeam) * pulse * 0.22 * uAlyosha;
            float pathGlow = exp(-abs(dx) * 1.1) * 0.06 * uAlyosha * smoothstep(24.0, -34.0, vWorldPos.z);
            col += vec3(0.95, 0.74, 0.36) * (warmPool + pathGlow);
            alpha += (warmPool + pathGlow) * 0.75;
          }

          // Ivan: Glowing golden Euclidean coordinate grid & concentric geometric arcs on the snow
          if (uIvan > 0.01) {
            vec2 grid = abs(fract(vWorldPos.xz * 0.5 - 0.5) - 0.5) / fwidth(vWorldPos.xz * 0.5);
            float line = 1.0 - min(min(grid.x, grid.y), 1.0);
            float ringWave = smoothstep(0.08, 0.0, abs(fract(distToBeam * 0.28 - uTime * 0.14) - 0.5));
            float geomMask = smoothstep(22.0, 2.0, distToBeam);
            float ivanAmt = (line * 0.42 + ringWave * 0.55) * geomMask * uIvan;
            col += mix(vec3(0.42, 0.7, 1.0), vec3(0.96, 0.78, 0.38), ringWave) * ivanAmt;
            alpha += ivanAmt * 0.8;
          }

          // Dmitri: Glowing ember-amber troika wheel tracks curving down the Mokroe lane
          if (uDmitri > 0.01) {
            float trackLeft = exp(-pow((dx + 0.92) * 5.2, 2.0));
            float trackRight = exp(-pow((dx - 0.92) * 5.2, 2.0));
            float emberPulse = 0.65 + 0.35 * sin(vWorldPos.z * 0.6 + uTime * 3.1);
            float tracks = (trackLeft + trackRight) * emberPulse * uDmitri * smoothstep(24.0, -32.0, vWorldPos.z);
            col += vec3(1.0, 0.42, 0.16) * tracks * 0.58;
            alpha += tracks * 0.65;
          }

          // Fade distant edges cleanly
          float distFade = smoothstep(46.0, 12.0, length(vWorldPos.xz));
          alpha *= distFade;
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
        }
      `,
    });
    const groundOverlay = new THREE.Mesh(groundOverlayGeo, groundOverlayMat);
    worldScene.add(groundOverlay);

    // ------------------------------------------------------------------
    // 4. Skotoprigonyevsk Architectural Landmarks & Foliage
    // ------------------------------------------------------------------
    const woodDarkMat = new THREE.MeshStandardMaterial({
      color: 0x261e1a,
      roughness: 0.92,
    });
    const woodMidMat = new THREE.MeshStandardMaterial({
      color: 0x382c24,
      roughness: 0.88,
    });
    const roofSnowMat = new THREE.MeshStandardMaterial({
      color: 0xbac3d4,
      roughness: 0.85,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x767c8a,
      roughness: 0.9,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1a1c22,
      roughness: 0.45,
      metalness: 0.72,
    });
    const goldDomeMat = new THREE.MeshStandardMaterial({
      color: 0xd9a84e,
      roughness: 0.32,
      metalness: 0.78,
      emissive: 0x3b2608,
      emissiveIntensity: 0.45,
    });

    // Collection of Ivan's Lens 3D Euclidean wireframe overlays on buildings
    const euclideanWireframes: THREE.LineSegments[] = [];

    function addEuclideanWireframe(
      parent: THREE.Object3D,
      geo: THREE.BufferGeometry,
      pos: [number, number, number],
      rotY = 0
    ) {
      const edges = new THREE.EdgesGeometry(geo);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0xe6c36e,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const wire = new THREE.LineSegments(edges, lineMat);
      wire.position.set(...pos);
      wire.rotation.y = rotY;
      parent.add(wire);
      euclideanWireframes.push(wire);
    }

    function buildTimberBuilding(opts: {
      x: number;
      z: number;
      width: number;
      height: number;
      depth: number;
      rotY: number;
      windowTex?: THREE.Texture;
      windowCount?: number;
      balcony?: boolean;
      sign?: boolean;
    }): THREE.Group {
      const group = new THREE.Group();
      const baseY = getTerrainHeight(opts.x, opts.z) - 0.25;
      group.position.set(opts.x, baseY, opts.z);
      group.rotation.y = opts.rotY;

      // Main timber body
      const bodyGeo = new THREE.BoxGeometry(opts.width, opts.height, opts.depth);
      const body = new THREE.Mesh(bodyGeo, woodDarkMat);
      body.position.y = opts.height * 0.5;
      group.add(body);
      addEuclideanWireframe(group, bodyGeo, [0, opts.height * 0.5, 0]);

      // Steep Russian pitched roof with snow cap
      const roofH = opts.width * 0.34;
      const roofGeo = new THREE.ConeGeometry(
        Math.max(opts.width, opts.depth) * 0.76,
        roofH,
        4
      );
      roofGeo.rotateY(Math.PI / 4);
      const roof = new THREE.Mesh(roofGeo, roofSnowMat);
      roof.position.y = opts.height + roofH * 0.46;
      group.add(roof);
      addEuclideanWireframe(group, roofGeo, [0, opts.height + roofH * 0.46, 0]);

      // Chimney
      const chimney = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 1.7, 0.65),
        stoneMat
      );
      chimney.position.set(opts.width * 0.22, opts.height + roofH * 0.62, 0);
      group.add(chimney);

      // Glowing amber windows facing the lane (+x or -x handled by rotY so +z faces street)
      const winCount = opts.windowCount ?? 2;
      const wMat = new THREE.MeshBasicMaterial({
        map: opts.windowTex ?? warmWindowTex,
        color: 0xffe4b8,
      });
      for (let i = 0; i < winCount; i++) {
        const offset =
          winCount === 1
            ? 0
            : ((i / (winCount - 1)) - 0.5) * (opts.width * 0.56);
        const winMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.38), wMat);
        winMesh.position.set(offset, opts.height * 0.46, opts.depth * 0.5 + 0.04);
        group.add(winMesh);

        // Carved timber sill
        const sill = new THREE.Mesh(
          new THREE.BoxGeometry(1.24, 0.14, 0.18),
          woodMidMat
        );
        sill.position.set(
          offset,
          opts.height * 0.46 - 0.74,
          opts.depth * 0.5 + 0.08
        );
        group.add(sill);
      }

      if (opts.balcony) {
        const deck = new THREE.Mesh(
          new THREE.BoxGeometry(opts.width * 0.85, 0.18, 1.15),
          woodMidMat
        );
        deck.position.set(0, opts.height * 0.68, opts.depth * 0.5 + 0.55);
        group.add(deck);
      }

      if (opts.sign) {
        const arm = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.08, 1.3),
          ironMat
        );
        arm.position.set(opts.width * 0.36, opts.height * 0.72, opts.depth * 0.5 + 0.6);
        group.add(arm);
        const plaque = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.62, 0.85),
          woodMidMat
        );
        plaque.position.set(
          opts.width * 0.36,
          opts.height * 0.72 - 0.4,
          opts.depth * 0.5 + 0.95
        );
        group.add(plaque);
      }

      worldScene.add(group);
      return group;
    }

    // Build canonical town streetscape along both sides of the winding lane
    // West side: Metropolis Tavern (Act I) & Marya Kondratyevna's Lodging (Act III)
    buildTimberBuilding({
      x: -9.6,
      z: 2.2,
      width: 6.4,
      height: 4.8,
      depth: 5.2,
      rotY: Math.PI * 0.48,
      windowTex: warmWindowTex,
      windowCount: 3,
      sign: true,
    });
    // West cottages south & north
    buildTimberBuilding({
      x: -10.5,
      z: 14.5,
      width: 4.8,
      height: 3.4,
      depth: 4.2,
      rotY: Math.PI * 0.44,
      windowTex: paleWindowTex,
      windowCount: 2,
    });
    buildTimberBuilding({
      x: -9.8,
      z: -12.5,
      width: 5.2,
      height: 3.8,
      depth: 4.4,
      rotY: Math.PI * 0.52,
      windowTex: warmWindowTex,
      windowCount: 2,
    });
    // Monastery Hermitage / Zossima's Cell Lodge on upper west slope
    buildTimberBuilding({
      x: -8.2,
      z: -28.0,
      width: 5.4,
      height: 4.0,
      depth: 4.6,
      rotY: Math.PI * 0.36,
      windowTex: warmWindowTex,
      windowCount: 2,
    });

    // East side: The Inn at Mokroe (Act II)
    buildTimberBuilding({
      x: 10.2,
      z: -6.5,
      width: 7.4,
      height: 5.2,
      depth: 5.4,
      rotY: -Math.PI * 0.5,
      windowTex: festiveWindowTex,
      windowCount: 3,
      balcony: true,
    });
    // East side: Ivan's Parlor Townhouse (Act III)
    buildTimberBuilding({
      x: 9.6,
      z: -18.8,
      width: 5.6,
      height: 5.4,
      depth: 5.0,
      rotY: -Math.PI * 0.46,
      windowTex: paleWindowTex,
      windowCount: 2,
    });
    // East cottage near south entry
    buildTimberBuilding({
      x: 9.8,
      z: 9.0,
      width: 4.8,
      height: 3.6,
      depth: 4.4,
      rotY: -Math.PI * 0.54,
      windowTex: warmWindowTex,
      windowCount: 2,
    });

    // --- Ivan's Carriage along Monastery Road (Act I highlight, parked neatly off-lane) ---
    const carriageGroup = new THREE.Group();
    const carriageY = getTerrainHeight(5.8, -7.5);
    carriageGroup.position.set(5.8, carriageY, -7.5);
    carriageGroup.rotation.y = -0.26;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.5, 2.4), woodDarkMat);
    cabin.position.y = 1.35;
    carriageGroup.add(cabin);
    const cabinWin = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.65),
      new THREE.MeshBasicMaterial({ map: warmWindowTex })
    );
    cabinWin.position.set(-0.89, 1.48, 0);
    cabinWin.rotation.y = -Math.PI / 2;
    carriageGroup.add(cabinWin);
    const wheelGeo = new THREE.TorusGeometry(0.55, 0.06, 8, 16);
    wheelGeo.rotateY(Math.PI / 2);
    [
      [-0.92, 0.58, 0.85],
      [0.92, 0.58, 0.85],
      [-0.92, 0.58, -0.85],
      [0.92, 0.58, -0.85],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, ironMat);
      w.position.set(wx, wy, wz);
      carriageGroup.add(w);
    });
    const carriageLamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffc66e })
    );
    carriageLamp.position.set(-0.88, 1.88, 1.2);
    carriageGroup.add(carriageLamp);
    worldScene.add(carriageGroup);

    // --- District Courthouse Neoclassical Facade (prominent in Act IV) ---
    const courthouseGroup = new THREE.Group();
    const chY = getTerrainHeight(0, -27.5);
    courthouseGroup.position.set(0, chY - 0.2, -28.5);
    const chBodyGeo = new THREE.BoxGeometry(13.5, 6.4, 5.2);
    const chBody = new THREE.Mesh(chBodyGeo, stoneMat);
    chBody.position.y = 3.2;
    courthouseGroup.add(chBody);
    addEuclideanWireframe(courthouseGroup, chBodyGeo, [0, 3.2, 0]);
    // 4 fluted portico columns
    for (let i = 0; i < 4; i++) {
      const colMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.32, 5.4, 12),
        stoneMat
      );
      colMesh.position.set(-4.2 + i * 2.8, 2.9, 3.0);
      courthouseGroup.add(colMesh);
    }
    // Triangular classical pediment
    const pedGeo = new THREE.ConeGeometry(8.2, 2.2, 3);
    pedGeo.rotateY(Math.PI / 6);
    const ped = new THREE.Mesh(pedGeo, stoneMat);
    ped.scale.set(1.15, 1, 0.45);
    ped.position.set(0, 7.2, 2.2);
    courthouseGroup.add(ped);
    // Tall arched courthouse windows
    [-3.6, 0, 3.6].forEach((wx) => {
      const cw = new THREE.Mesh(
        new THREE.PlaneGeometry(1.4, 2.5),
        new THREE.MeshBasicMaterial({ map: warmWindowTex, color: 0xffd9a0 })
      );
      cw.position.set(wx, 3.3, 2.64);
      courthouseGroup.add(cw);
    });
    courthouseGroup.visible = sceneRef.current === "scene4";
    worldScene.add(courthouseGroup);

    // --- Orthodox Monastery & Bell Tower on the Northern Hill ---
    const monasteryGroup = new THREE.Group();
    const monY = getTerrainHeight(0, -50);
    monasteryGroup.position.set(0, monY - 0.5, -50);

    // Monastery stone enclosure wall
    const wall = new THREE.Mesh(new THREE.BoxGeometry(24, 3.8, 1.4), stoneMat);
    wall.position.set(0, 1.9, 6);
    monasteryGroup.add(wall);

    // Main nave
    const naveGeo = new THREE.BoxGeometry(9.5, 7.5, 8.5);
    const nave = new THREE.Mesh(naveGeo, stoneMat);
    nave.position.set(0, 3.75, 0);
    monasteryGroup.add(nave);
    addEuclideanWireframe(monasteryGroup, naveGeo, [0, 3.75, 0]);

    // Tall Orthodox Bell Tower
    const towerLower = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 9.5, 3.8),
      stoneMat
    );
    towerLower.position.set(0, 10.5, 1.8);
    monasteryGroup.add(towerLower);

    const belfryArch = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.85, 3.4, 8),
      stoneMat
    );
    belfryArch.position.set(0, 16.5, 1.8);
    monasteryGroup.add(belfryArch);

    // Helper for gilded onion domes + Orthodox cross
    function addOnionDome(dx: number, dy: number, dz: number, scale: number) {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(scale, 14, 12),
        goldDomeMat
      );
      dome.scale.set(1, 1.32, 1);
      dome.position.set(dx, dy, dz);
      monasteryGroup.add(dome);

      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(scale * 0.45, scale * 1.3, 8),
        goldDomeMat
      );
      spire.position.set(dx, dy + scale * 1.45, dz);
      monasteryGroup.add(spire);

      const crossV = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, scale * 1.4, 0.08),
        goldDomeMat
      );
      crossV.position.set(dx, dy + scale * 2.4, dz);
      monasteryGroup.add(crossV);

      const crossH = new THREE.Mesh(
        new THREE.BoxGeometry(scale * 0.85, 0.08, 0.08),
        goldDomeMat
      );
      crossH.position.set(dx, dy + scale * 2.6, dz);
      monasteryGroup.add(crossH);
    }

    addOnionDome(0, 18.8, 1.8, 1.45);
    addOnionDome(-3.6, 9.2, -1.0, 1.05);
    addOnionDome(3.6, 9.2, -1.0, 1.05);

    // Sacred golden halo sprite behind the monastery domes (glows brightly under Alyosha's lens)
    const monasteryHaloMat = new THREE.SpriteMaterial({
      map: particleTex,
      color: new THREE.Color(initialLens.monasteryHaloHex),
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const monasteryHalo = new THREE.Sprite(monasteryHaloMat);
    monasteryHalo.position.set(0, 14.5, -2.5);
    monasteryHalo.scale.set(26, 26, 1);
    monasteryGroup.add(monasteryHalo);

    // Custom GLSL concentric sound-wave ring pulsing from the Monastery Bell Tower
    const bellWaveUniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color("#f0c678") },
    };
    const bellWaveMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: bellWaveUniforms,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float wave = fract(r * 3.0 - uTime * 0.28);
          float ring = smoothstep(0.06, 0.0, abs(wave - 0.5)) * (1.0 - r);
          float alpha = ring * 0.5;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });
    const bellWaveDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      bellWaveMat
    );
    bellWaveDisc.position.set(0, 16.5, 2.2);
    monasteryGroup.add(bellWaveDisc);

    worldScene.add(monasteryGroup);

    // --- Rough Wooden Picket Fences Along the Winding Lane ---
    const fencePostGeo = new THREE.BoxGeometry(0.11, 1.05, 0.11);
    const fenceRailGeo = new THREE.BoxGeometry(0.07, 0.08, 1.65);
    for (let z = -26; z <= 18; z += 1.6) {
      // Leave tasteful gaps near entrances & intersections
      if (Math.abs(z - 2) < 2.2 || Math.abs(z + 6.5) < 2.4 || Math.abs(z + 18) < 2.2) {
        continue;
      }
      const lx = getLaneCenterX(z);
      [-4.2, 4.2].forEach((side) => {
        const fx = lx + side;
        const fy = getTerrainHeight(fx, z);
        const post = new THREE.Mesh(fencePostGeo, woodMidMat);
        post.position.set(fx, fy + 0.45, z);
        post.rotation.z = (Math.sin(z * 1.9 + side) * 0.06);
        worldScene.add(post);

        const rail = new THREE.Mesh(fenceRailGeo, woodDarkMat);
        rail.position.set(fx, fy + 0.62, z + 0.8);
        worldScene.add(rail);
      });
    }

    // --- Russian White Birch Trees ---
    const birchTrunkMat = new THREE.MeshStandardMaterial({
      map: birchTex,
      roughness: 0.78,
    });
    const branchMat = new THREE.MeshStandardMaterial({
      color: 0x2a2420,
      roughness: 0.9,
    });
    const birchCoords: Array<[number, number, number]> = [
      [-5.8, 17, 6.2],
      [6.1, 15.5, 5.8],
      [-6.5, 9.2, 6.8],
      [5.9, 4.0, 5.5],
      [-5.6, -5.5, 6.4],
      [-12.5, -3.0, 7.2],
      [13.5, 1.5, 7.0],
      [-6.4, -18.5, 6.6],
      [6.4, -24.5, 6.2],
      [-11.8, -22.0, 7.6],
      [11.6, -26.5, 7.4],
      [-9.5, -34.0, 7.8],
      [9.2, -35.5, 7.5],
      [-14.0, -40.0, 8.2],
      [13.8, -41.0, 8.0],
      [-5.2, -37.5, 6.8],
      [5.6, -36.0, 6.5],
    ];
    birchCoords.forEach(([bx, bz, h], idx) => {
      const tree = new THREE.Group();
      const by = getTerrainHeight(bx, bz);
      tree.position.set(bx, by - 0.1, bz);

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.18, h, 8),
        birchTrunkMat
      );
      trunk.position.y = h * 0.5;
      trunk.rotation.z = Math.sin(idx * 2.3) * 0.05;
      tree.add(trunk);

      // Bare winter boughs
      for (let b = 0; b < 4; b++) {
        const bough = new THREE.Mesh(
          new THREE.CylinderGeometry(0.02, 0.05, 1.7 + (b % 2) * 0.6, 5),
          branchMat
        );
        bough.position.y = h * (0.55 + b * 0.1);
        bough.rotation.z = (b % 2 === 0 ? 1 : -1) * (0.55 + b * 0.12);
        bough.rotation.y = b * 1.55 + idx;
        tree.add(bough);
      }
      worldScene.add(tree);
    });

    // --- Wrought-Iron Streetlamps Along the Lane ---
    const streetlampCoords: Array<[number, number]> = [
      [-4.1, 10.5],
      [4.5, -0.5],
      [-4.3, -10.0],
      [4.8, -18.2], // Right beside Ivan's Parlor where the Devil leans in Act III!
    ];
    streetlampCoords.forEach(([sx, sz]) => {
      const lamp = new THREE.Group();
      const sy = getTerrainHeight(sx, sz);
      lamp.position.set(sx, sy, sz);

      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.1, 4.1, 8),
        ironMat
      );
      pole.position.y = 2.05;
      lamp.add(pole);

      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.15, 0.45, 6),
        new THREE.MeshBasicMaterial({ color: 0xffd796 })
      );
      glass.position.y = 4.25;
      lamp.add(glass);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.25, 6), ironMat);
      cap.position.y = 4.58;
      lamp.add(cap);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: particleTex,
          color: 0xffc876,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.position.y = 4.25;
      halo.scale.set(2.4, 2.4, 1);
      lamp.add(halo);

      worldScene.add(lamp);
    });

    // --- Ivan's Lens Floating Golden-Ratio Geometric Arcs Along the Street ---
    const streetArcGroup = new THREE.Group();
    const streetArcMaterials: THREE.LineBasicMaterial[] = [];
    for (let i = 0; i < 6; i++) {
      const zPos = 8 - i * 7.5;
      const curvePts: THREE.Vector3[] = [];
      const radius = 5.4 + (i % 2) * 1.4;
      for (let a = 0; a <= 36; a++) {
        const theta = (a / 36) * Math.PI;
        curvePts.push(
          new THREE.Vector3(
            getLaneCenterX(zPos) + Math.cos(theta) * radius,
            Math.sin(theta) * radius * 0.85 + 0.3,
            zPos
          )
        );
      }
      const arcGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
      const arcMat = new THREE.LineBasicMaterial({
        color: i % 2 === 0 ? 0xe6c36e : 0x7cb0ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      streetArcMaterials.push(arcMat);
      streetArcGroup.add(new THREE.Line(arcGeo, arcMat));
    }
    worldScene.add(streetArcGroup);

    // ------------------------------------------------------------------
    // 5. Foreground 3D Antique Brass Oil Lantern + Dynamic Spot/Point Lights
    // ------------------------------------------------------------------
    const lanternRig = new THREE.Group();
    lanternRig.position.set(0.41, -0.35, -0.76);
    camera.add(lanternRig);

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xb88b43,
      roughness: 0.32,
      metalness: 0.84,
    });
    const darkBrassMat = new THREE.MeshStandardMaterial({
      color: 0x5c411d,
      roughness: 0.5,
      metalness: 0.72,
    });
    const lanternGlassMat = new THREE.MeshStandardMaterial({
      color: 0xffd592,
      emissive: 0xffa644,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.42,
      roughness: 0.15,
    });

    // Oil fount base
    const baseFount = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.085, 0.075, 16),
      brassMat
    );
    baseFount.position.y = -0.11;
    lanternRig.add(baseFount);

    // Lower collar ring
    const lowerCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.009, 8, 20),
      darkBrassMat
    );
    lowerCollar.rotation.x = Math.PI / 2;
    lowerCollar.position.y = -0.07;
    lanternRig.add(lowerCollar);

    // Glass chimney cylinder
    const chimneyGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.052, 0.145, 16, 1, true),
      lanternGlassMat
    );
    chimneyGlass.position.y = 0.005;
    lanternRig.add(chimneyGlass);

    // Four antique protective vertical brass cage struts
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const strut = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0045, 0.0045, 0.17, 6),
        brassMat
      );
      strut.position.set(Math.cos(ang) * 0.066, 0.01, Math.sin(ang) * 0.066);
      lanternRig.add(strut);
    }

    // Upper brass crown & chimney vent
    const crownCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.082, 0.062, 16),
      brassMat
    );
    crownCap.position.y = 0.105;
    lanternRig.add(crownCap);

    const ventCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.036, 0.036, 12),
      darkBrassMat
    );
    ventCap.position.y = 0.146;
    lanternRig.add(ventCap);

    // Carrying ring
    const bailRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.045, 0.0045, 8, 18),
      brassMat
    );
    bailRing.position.y = 0.185;
    lanternRig.add(bailRing);

    // Custom GLSL Flickering Inner Flame Cone
    const flameUniforms = {
      uTime: { value: 0 },
      uFlameColor: { value: new THREE.Color(initialLens.beamHex) },
      uPulse: { value: 1.0 },
    };
    const flameMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: flameUniforms,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPulse;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float sway = sin(uTime * 11.0 + p.y * 45.0) * 0.006 * uv.y;
          p.x += sway;
          p.y *= (0.92 + 0.18 * uPulse);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uFlameColor;
        uniform float uPulse;
        varying vec2 vUv;
        void main() {
          float core = smoothstep(0.55, 0.0, abs(vUv.x - 0.5)) * (1.0 - vUv.y * 0.65);
          vec3 col = mix(uFlameColor, vec3(1.0, 0.98, 0.9), smoothstep(0.35, 0.95, core));
          float alpha = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.25, vUv.y) * core * (0.85 + 0.3 * uPulse);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `,
    });
    const flameMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.022, 0.075, 10),
      flameMat
    );
    flameMesh.position.y = -0.015;
    lanternRig.add(flameMesh);

    // Real-time flickering SpotLight + close PointLight cast by the brass lantern
    const lanternSpot = new THREE.SpotLight(
      new THREE.Color(initialLens.beamHex),
      24,
      46,
      Math.PI * 0.24,
      0.62,
      1.25
    );
    lanternSpot.position.set(0, 0.02, -0.05);
    const lanternTarget = new THREE.Object3D();
    lanternTarget.position.set(0, -0.1, -12);
    camera.add(lanternTarget);
    lanternSpot.target = lanternTarget;
    lanternRig.add(lanternSpot);

    const lanternPoint = new THREE.PointLight(
      new THREE.Color(initialLens.beamHex),
      4.2,
      14,
      1.6
    );
    lanternPoint.position.set(0, 0.01, 0);
    lanternRig.add(lanternPoint);

    // ------------------------------------------------------------------
    // 6. Active Act Character Landmarks, Silhouettes & Acoustic Wave Rings
    // ------------------------------------------------------------------
    const actMarkersGroup = new THREE.Group();
    worldScene.add(actMarkersGroup);

    interface ActiveMarkerEntry {
      encounter: CharacterEncounter;
      group: THREE.Group;
      hitMesh: THREE.Mesh;
      ringMat: THREE.ShaderMaterial;
      orbMat: THREE.MeshBasicMaterial;
      pointLight: THREE.PointLight;
      devilMaterials?: THREE.MeshStandardMaterial[];
      devilHaloRing?: THREE.Mesh;
      worldAnchor: THREE.Vector3;
    }

    let activeMarkers: ActiveMarkerEntry[] = [];

    const soundRingVertexShader = /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;
    const soundRingFragmentShader = /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float wave = fract(r * 3.2 - uTime * 0.42);
        float ring = smoothstep(0.08, 0.0, abs(wave - 0.5)) * smoothstep(1.0, 0.12, r);
        float centerGlow = smoothstep(0.32, 0.0, r) * 0.24;
        float alpha = (ring * 0.65 + centerGlow) * uBoost;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.9));
      }
    `;

    function clearActiveMarkers() {
      activeMarkers.forEach((m) => {
        m.ringMat.dispose();
        m.orbMat.dispose();
        m.devilMaterials?.forEach((dm) => dm.dispose());
        actMarkersGroup.remove(m.group);
      });
      activeMarkers = [];
    }

    function buildActiveMarkersForScene(sceneId: SceneId) {
      clearActiveMarkers();
      const act = getActById(sceneId);
      courthouseGroup.visible = sceneId === "scene4";
      carriageGroup.visible = sceneId === "scene1";

      act.characters.forEach((char) => {
        const g = new THREE.Group();
        const groundY = getTerrainHeight(char.position[0], char.position[2]);
        g.position.set(char.position[0], groundY, char.position[2]);

        // Stylized atmospheric silhouette figure
        const isDevil = Boolean(char.spectralShift);
        const devilMats: THREE.MeshStandardMaterial[] = [];

        const coatMat = new THREE.MeshStandardMaterial({
          color: isDevil ? 0x1e2236 : 0x1b1718,
          emissive: new THREE.Color(char.beaconColor),
          emissiveIntensity: isDevil ? 0.42 : 0.16,
          roughness: 0.72,
          transparent: isDevil,
          opacity: isDevil ? 0.36 : 0.96,
        });
        if (isDevil) devilMats.push(coatMat);

        // Coat / torso
        const torso = new THREE.Mesh(
          new THREE.CylinderGeometry(0.2, 0.36, 1.32, 10),
          coatMat
        );
        torso.position.y = 0.68;
        g.add(torso);

        // Head
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 12, 10),
          coatMat
        );
        head.position.y = 1.54;
        g.add(head);

        let devilHaloRing: THREE.Mesh | undefined;
        if (isDevil) {
          // Jaunty shabby gentleman's bowler / top hat
          const brim = new THREE.Mesh(
            new THREE.CylinderGeometry(0.28, 0.28, 0.03, 12),
            coatMat
          );
          brim.position.y = 1.71;
          brim.rotation.z = 0.12;
          g.add(brim);

          const crown = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.18, 0.24, 12),
            coatMat
          );
          crown.position.set(-0.02, 1.84, 0);
          crown.rotation.z = 0.12;
          g.add(crown);

          // Tilted walking cane leaning casually
          const cane = new THREE.Mesh(
            new THREE.CylinderGeometry(0.02, 0.018, 1.05, 6),
            coatMat
          );
          cane.position.set(0.32, 0.52, 0.14);
          cane.rotation.z = -0.22;
          g.add(cane);

          // Glowing Euclidean ring behind the Devil (flares up under Ivan's lens!)
          const haloMat = new THREE.MeshBasicMaterial({
            color: 0x90baff,
            transparent: true,
            opacity: 0.18,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          devilHaloRing = new THREE.Mesh(
            new THREE.RingGeometry(0.55, 0.62, 32),
            haloMat
          );
          devilHaloRing.position.set(0, 1.35, -0.08);
          g.add(devilHaloRing);
        }

        // Warm voice-lantern orb hovering near shoulder/window
        const orbMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(char.beaconColor),
          transparent: true,
          opacity: 0.9,
        });
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), orbMat);
        orb.position.set(0, 2.05, 0);
        g.add(orb);

        // Local warm spill light
        const ptLight = new THREE.PointLight(
          new THREE.Color(char.beaconColor),
          isDevil ? 2.6 : 3.2,
          10,
          1.7
        );
        ptLight.position.set(0, 2.0, 0.4);
        g.add(ptLight);

        // Custom GLSL concentric sound-wave rings pulsing gently from the landmark
        const ringMat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uTime: { value: Math.random() * 10 },
            uColor: { value: new THREE.Color(char.beaconColor) },
            uBoost: { value: 0.72 },
          },
          vertexShader: soundRingVertexShader,
          fragmentShader: soundRingFragmentShader,
        });

        // Ground-parallel acoustic ring + vertical window-facing acoustic wave
        const ringHoriz = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), ringMat);
        ringHoriz.rotation.x = -Math.PI / 2;
        ringHoriz.position.y = 0.08;
        g.add(ringHoriz);

        const ringVert = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), ringMat);
        ringVert.position.set(0, 1.8, 0);
        g.add(ringVert);

        // Generous clickable raycast target (always active, including Ivan's Devil!)
        const hitMesh = new THREE.Mesh(
          new THREE.SphereGeometry(1.55, 10, 10),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitMesh.position.set(0, 1.4, 0);
        hitMesh.userData = { characterId: char.id };
        g.add(hitMesh);

        actMarkersGroup.add(g);

        activeMarkers.push({
          encounter: char,
          group: g,
          hitMesh,
          ringMat,
          orbMat,
          pointLight: ptLight,
          devilMaterials: isDevil ? devilMats : undefined,
          devilHaloRing,
          worldAnchor: new THREE.Vector3(
            char.position[0],
            groundY + 2.45,
            char.position[2]
          ),
        });
      });
    }

    buildActiveMarkersForScene(sceneRef.current);

    // Ground click brass waypoint ring
    const waypointMat = new THREE.MeshBasicMaterial({
      color: 0xf0c777,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const waypointRing = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.44, 28),
      waypointMat
    );
    waypointRing.rotation.x = -Math.PI / 2;
    worldScene.add(waypointRing);

    // ------------------------------------------------------------------
    // 7. Snowfall & Polyphonic Lens Secondary Particles
    // ------------------------------------------------------------------
    const snowCount = 950;
    const snowPositions = new Float32Array(snowCount * 3);
    const snowSpeeds = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 52;
      snowPositions[i * 3 + 1] = Math.random() * 18;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 70 - 8;
      snowSpeeds[i] = 0.65 + Math.random() * 1.1;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
    const snowPointsMat = new THREE.PointsMaterial({
      map: particleTex,
      color: 0xdce6f7,
      size: 0.22,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const snowPoints = new THREE.Points(snowGeo, snowPointsMat);
    worldScene.add(snowPoints);

    // Rising polyphonic spirit/blessing/ember/shard particles
    const moteCount = 260;
    const motePositions = new Float32Array(moteCount * 3);
    const motePhases = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      const z = (Math.random() - 0.5) * 58 - 6;
      motePositions[i * 3] = getLaneCenterX(z) + (Math.random() - 0.5) * 18;
      motePositions[i * 3 + 1] = Math.random() * 8;
      motePositions[i * 3 + 2] = z;
      motePhases[i] = Math.random() * Math.PI * 2;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      map: particleTex,
      color: new THREE.Color(initialLens.accentHex),
      size: 0.28,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const motePoints = new THREE.Points(moteGeo, moteMat);
    worldScene.add(motePoints);

    // ------------------------------------------------------------------
    // 8. Custom GLSL Full-Screen Optical Prism / Psychological Lens Pass
    // ------------------------------------------------------------------
    const overlayScene = new THREE.Scene();
    const overlayCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const prismUniforms = {
      uTime: { value: 0 },
      uResolution: {
        value: new THREE.Vector2(container.clientWidth, container.clientHeight),
      },
      uAimUv: { value: new THREE.Vector2(0.5, 0.5) },
      uAlyosha: { value: lensRef.current === "alyosha" ? 1 : 0 },
      uIvan: { value: lensRef.current === "ivan" ? 1 : 0 },
      uDmitri: { value: lensRef.current === "dmitri" ? 1 : 0 },
      uPulse: { value: 0 },
    };
    const prismMat = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: prismUniforms,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec2 uResolution;
        uniform vec2 uAimUv;
        uniform float uAlyosha;
        uniform float uIvan;
        uniform float uDmitri;
        uniform float uPulse;
        varying vec2 vUv;

        void main() {
          float aspect = uResolution.x / max(uResolution.y, 1.0);
          vec2 delta = (vUv - uAimUv) * vec2(aspect, 1.0);
          float dist = length(delta);
          float angle = atan(delta.y, delta.x);

          // Delicate optical brass-lens prism ring synced to lantern aim
          float ringRadius = 0.24 + uPulse * 0.025 + sin(uTime * 1.6) * 0.004;
          float outerRing = smoothstep(0.012, 0.0, abs(dist - ringRadius));
          float innerRing = smoothstep(0.006, 0.0, abs(dist - (ringRadius * 0.72)));

          // Chromatic prism dispersion (most vivid under Ivan's analytical/hallucinatory lens)
          float rRing = smoothstep(0.016, 0.0, abs(dist - (ringRadius + 0.008)));
          float bRing = smoothstep(0.016, 0.0, abs(dist - (ringRadius - 0.008)));
          vec3 prismCol = vec3(rRing * 0.95, outerRing * 0.75, bRing * 1.0) * (0.14 + uIvan * 0.24);

          // Ivan: fine Euclidean reticle ticks + subtle refractive ripple around the beam
          float ticks = smoothstep(0.96, 1.0, cos(angle * 24.0)) * smoothstep(0.022, 0.0, abs(dist - (ringRadius + 0.028)));
          float ivanRipple = smoothstep(0.008, 0.0, abs(fract(dist * 9.0 - uTime * 0.45) - 0.5)) * smoothstep(0.36, 0.14, dist);
          vec3 ivanCol = (vec3(0.92, 0.77, 0.42) * ticks * 0.45 + vec3(0.55, 0.78, 1.0) * ivanRipple * 0.14) * uIvan;

          // Alyosha: warm sacred golden halo rim
          float alyoshaGlow = exp(-pow((dist - ringRadius) * 9.0, 2.0)) * 0.18 * uAlyosha;
          vec3 alyoshaCol = vec3(0.98, 0.8, 0.45) * (alyoshaGlow + outerRing * 0.16 * uAlyosha);

          // Dmitri: ember shimmer & crimson-gold pulse along prism rim
          float shimmer = 0.65 + 0.35 * sin(angle * 8.0 + uTime * 4.5);
          float dmitriGlow = exp(-pow((dist - ringRadius) * 8.0, 2.0)) * shimmer * 0.22 * uDmitri;
          vec3 dmitriCol = vec3(0.98, 0.46, 0.24) * (dmitriGlow + innerRing * 0.18 * uDmitri);

          // Subtle atmospheric dark vignette around far viewport corners
          vec2 centerDelta = (vUv - 0.5) * vec2(aspect * 0.8, 1.0);
          float vig = smoothstep(0.42, 0.98, length(centerDelta));
          vec3 vigColor = mix(
            vec3(0.03, 0.04, 0.07),
            mix(vec3(0.02, 0.04, 0.1), vec3(0.09, 0.02, 0.03), uDmitri),
            uIvan + uDmitri
          );

          vec3 addLight = prismCol + ivanCol + alyoshaCol + dmitriCol;
          float addAlpha = clamp(length(addLight) * 0.85, 0.0, 0.55);
          float vigAlpha = vig * 0.44;

          vec3 finalCol = mix(vigColor, addLight / max(addAlpha, 0.001), clamp(addAlpha / max(addAlpha + vigAlpha, 0.001), 0.0, 1.0));
          float finalAlpha = clamp(addAlpha + vigAlpha, 0.0, 0.62);
          gl_FragColor = vec4(finalCol, finalAlpha);
        }
      `,
    });
    const prismQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), prismMat);
    overlayScene.add(prismQuad);

    // ------------------------------------------------------------------
    // 9. First-Person Walk, Mouse Lantern Aim, Drag Look, and Raycasting
    // ------------------------------------------------------------------
    const keys = new Set<string>();
    const pointerNdc = new THREE.Vector2(0, 0);
    const smoothedAimNdc = new THREE.Vector2(0, 0);
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragDistance = 0;

    // Camera yaw/pitch state
    let yaw = 0; // 0 looks toward -Z (north toward Monastery)
    let pitch = -0.02;
    let targetYaw = 0;
    let targetPitch = -0.02;
    let walkPhase = 0;

    // Smooth camera spawn transition when switching Acts
    function snapOrGlideToAct(nextScene: SceneId) {
      const nextAct = getActById(nextScene);
      buildActiveMarkersForScene(nextScene);
      navCommandRef.current = null;
      camera.position.set(...nextAct.spawnPosition);
      const dx = nextAct.spawnLookAt[0] - nextAct.spawnPosition[0];
      const dz = nextAct.spawnLookAt[2] - nextAct.spawnPosition[2];
      yaw = Math.atan2(-dx, -dz);
      targetYaw = yaw;
      pitch = -0.02;
      targetPitch = -0.02;
    }
    actChangeCallbackRef.current = snapOrGlideToAct;

    // Initialize spawn facing
    {
      const dx = initialAct.spawnLookAt[0] - initialAct.spawnPosition[0];
      const dz = initialAct.spawnLookAt[2] - initialAct.spawnPosition[2];
      yaw = Math.atan2(-dx, -dz);
      targetYaw = yaw;
    }

    const raycaster = new THREE.Raycaster();
    let waypointFade = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isChatOpenRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const code = e.code;
      if (
        code === "KeyW" ||
        code === "KeyA" ||
        code === "KeyS" ||
        code === "KeyD" ||
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "ArrowLeft" ||
        code === "ArrowRight"
      ) {
        keys.add(code);
        navCommandRef.current = null; // Manual walk cancels auto-walk
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerNdc.set(nx, ny);

      if (isDragging && !isChatOpenRef.current) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragDistance += Math.abs(dx) + Math.abs(dy);
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        targetYaw -= dx * 0.0045;
        targetPitch = THREE.MathUtils.clamp(targetPitch - dy * 0.003, -0.42, 0.45);
        navCommandRef.current = null;
      }

      // Hover check on active character hit-spheres
      if (!isChatOpenRef.current) {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(
          activeMarkers.map((m) => m.hitMesh),
          false
        );
        const hitCharId =
          hits.length > 0
            ? (hits[0].object.userData.characterId as string)
            : null;
        renderer.domElement.style.cursor = hitCharId ? "pointer" : "crosshair";
        setHoveredCharacterId((prev) => (prev === hitCharId ? prev : hitCharId));
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (isChatOpenRef.current) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragDistance = 0;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const wasClick = isDragging && dragDistance < 7;
      isDragging = false;
      if (!wasClick || isChatOpenRef.current) return;

      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);

      // 1. Check click on active Act character beacon
      const charHits = raycaster.intersectObjects(
        activeMarkers.map((m) => m.hitMesh),
        false
      );
      if (charHits.length > 0) {
        const charId = charHits[0].object.userData.characterId as string;
        const act = getActById(sceneRef.current);
        const char = act.characters.find((c) => c.id === charId);
        if (char) {
          const vantage = new THREE.Vector3(...char.vantage);
          if (camera.position.distanceTo(vantage) < 3.4) {
            onSelectRef.current(char.id);
          } else {
            navCommandRef.current = {
              targetPos: vantage,
              lookAt: new THREE.Vector3(...char.position),
              openCharacterId: char.id,
            };
          }
          return;
        }
      }

      // 2. Otherwise click on snow ground to walk along the path
      const groundHits = raycaster.intersectObject(groundMesh, false);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        const clampedZ = THREE.MathUtils.clamp(pt.z, -28, 21);
        const laneX = getLaneCenterX(clampedZ);
        const clampedX = THREE.MathUtils.clamp(pt.x, laneX - 4.4, laneX + 4.4);
        const clampedY = getTerrainHeight(clampedX, clampedZ);
        waypointRing.position.set(clampedX, clampedY + 0.06, clampedZ);
        waypointFade = 1.0;

        navCommandRef.current = {
          targetPos: new THREE.Vector3(clampedX, clampedY + 1.68, clampedZ),
          lookAt: new THREE.Vector3(clampedX, clampedY + 1.75, clampedZ - 4),
          openCharacterId: null,
        };
      }
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      prismUniforms.uResolution.value.set(w, h);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("resize", handleResize);
    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointerup", handlePointerUp);

    // ------------------------------------------------------------------
    // 10. Main Animation Loop (60fps Lens Morphing, Shaders, Walk & Audio)
    // ------------------------------------------------------------------
    const clock = new THREE.Clock();
    let rafId = 0;

    // Smoothly lerped lens weights
    const lensWeights = {
      alyosha: lensRef.current === "alyosha" ? 1 : 0,
      ivan: lensRef.current === "ivan" ? 1 : 0,
      dmitri: lensRef.current === "dmitri" ? 1 : 0,
    };

    const currentFogColor = new THREE.Color(initialLens.fogHex);
    const currentBeamColor = new THREE.Color(initialLens.beamHex);
    const currentSkyTop = new THREE.Color(initialLens.skyTopHex);
    const currentSkyBottom = new THREE.Color(initialLens.skyBottomHex);
    const currentHaloColor = new THREE.Color(initialLens.monasteryHaloHex);
    const currentMoteColor = new THREE.Color(initialLens.accentHex);

    const tempForward = new THREE.Vector3();
    const tempRight = new THREE.Vector3();
    const tempMove = new THREE.Vector3();
    const tempProj = new THREE.Vector3();
    const beamHitPoint = new THREE.Vector3();
    let lastNearestId = "";
    let streamingPulse = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      const activeLens = LENSES[lensRef.current];
      const activeAct = getActById(sceneRef.current);

      // Lerp polyphonic lens weights
      const lerpAmt = 1 - Math.exp(-dt * 3.4);
      lensWeights.alyosha +=
        ((lensRef.current === "alyosha" ? 1 : 0) - lensWeights.alyosha) *
        lerpAmt;
      lensWeights.ivan +=
        ((lensRef.current === "ivan" ? 1 : 0) - lensWeights.ivan) * lerpAmt;
      lensWeights.dmitri +=
        ((lensRef.current === "dmitri" ? 1 : 0) - lensWeights.dmitri) * lerpAmt;

      // Lerp colors & weather fog
      currentFogColor.lerp(new THREE.Color(activeLens.fogHex), lerpAmt);
      currentBeamColor.lerp(new THREE.Color(activeLens.beamHex), lerpAmt);
      currentSkyTop.lerp(new THREE.Color(activeLens.skyTopHex), lerpAmt);
      currentSkyBottom.lerp(new THREE.Color(activeLens.skyBottomHex), lerpAmt);
      currentHaloColor.lerp(new THREE.Color(activeLens.monasteryHaloHex), lerpAmt);
      currentMoteColor.lerp(new THREE.Color(activeLens.accentHex), lerpAmt);

      fog.color.copy(currentFogColor);
      worldScene.background = currentFogColor;
      fog.density += (activeAct.weather.fogDensity - fog.density) * lerpAmt;

      // Update sky & ground overlay uniforms
      skyUniforms.uTime.value = elapsed;
      skyUniforms.uTopColor.value.copy(currentSkyTop);
      skyUniforms.uBottomColor.value.copy(currentSkyBottom);
      skyUniforms.uStarIntensity.value +=
        (activeAct.weather.starIntensity - skyUniforms.uStarIntensity.value) *
        lerpAmt;
      skyUniforms.uAlyosha.value = lensWeights.alyosha;
      skyUniforms.uIvan.value = lensWeights.ivan;
      skyUniforms.uDmitri.value = lensWeights.dmitri;

      groundOverlayUniforms.uTime.value = elapsed;
      groundOverlayUniforms.uAlyosha.value = lensWeights.alyosha;
      groundOverlayUniforms.uIvan.value = lensWeights.ivan;
      groundOverlayUniforms.uDmitri.value = lensWeights.dmitri;

      bellWaveUniforms.uTime.value = elapsed;
      bellWaveUniforms.uColor.value.copy(currentHaloColor);
      monasteryHaloMat.color.copy(currentHaloColor);
      monasteryHaloMat.opacity =
        0.24 +
        lensWeights.alyosha * 0.44 +
        Math.sin(elapsed * 1.4) * 0.05;

      // Ivan's Lens 3D Euclidean wireframe overlays on cottages & street arcs
      const wireTargetOpacity = lensWeights.ivan * 0.56;
      euclideanWireframes.forEach((w) => {
        (w.material as THREE.LineBasicMaterial).opacity = wireTargetOpacity;
      });
      streetArcMaterials.forEach((mat, i) => {
        mat.opacity =
          lensWeights.ivan * (0.28 + 0.14 * Math.sin(elapsed * 1.8 + i * 0.9));
      });

      // ------------------------------------------------------------------
      // First-Person Movement (WASD/Arrows or Smooth Auto-Walk)
      // ------------------------------------------------------------------
      let movedDist = 0;
      const walkSpeed = 4.9;

      if (navCommandRef.current && !isChatOpenRef.current) {
        const cmd = navCommandRef.current;
        const toTarget = new THREE.Vector3().subVectors(
          cmd.targetPos,
          camera.position
        );
        toTarget.y = 0;
        const dist = toTarget.length();
        if (dist > 0.28) {
          toTarget.normalize();
          const step = Math.min(dist, walkSpeed * 1.18 * dt);
          camera.position.x += toTarget.x * step;
          camera.position.z += toTarget.z * step;
          movedDist = step;

          // Steer gaze smoothly toward destination / character
          const lookDirX = cmd.lookAt.x - camera.position.x;
          const lookDirZ = cmd.lookAt.z - camera.position.z;
          const desiredYaw = Math.atan2(-lookDirX, -lookDirZ);
          let diff = desiredYaw - targetYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          targetYaw += diff * Math.min(1, dt * 3.8);
          targetPitch += (0.01 - targetPitch) * Math.min(1, dt * 3.5);
        } else {
          // Arrived!
          const lookDirX = cmd.lookAt.x - camera.position.x;
          const lookDirZ = cmd.lookAt.z - camera.position.z;
          targetYaw = Math.atan2(-lookDirX, -lookDirZ);
          const openChar = cmd.openCharacterId;
          navCommandRef.current = null;
          if (openChar) {
            onSelectRef.current(openChar);
          }
        }
      } else if (!isChatOpenRef.current) {
        tempForward.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
        tempRight.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();
        tempMove.set(0, 0, 0);

        if (keys.has("KeyW") || keys.has("ArrowUp")) tempMove.add(tempForward);
        if (keys.has("KeyS") || keys.has("ArrowDown")) tempMove.sub(tempForward);
        if (keys.has("KeyD") || keys.has("ArrowRight")) tempMove.add(tempRight);
        if (keys.has("KeyA") || keys.has("ArrowLeft")) tempMove.sub(tempRight);

        if (tempMove.lengthSq() > 0) {
          tempMove.normalize().multiplyScalar(walkSpeed * dt);
          camera.position.add(tempMove);
          movedDist = tempMove.length();
        }
      }

      // Clamp camera cleanly within the walkable Skotoprigonyevsk lane
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -28.5, 21.5);
      const centerLaneX = getLaneCenterX(camera.position.z);
      camera.position.x = THREE.MathUtils.clamp(
        camera.position.x,
        centerLaneX - 4.7,
        centerLaneX + 4.7
      );

      if (movedDist > 0.001) {
        walkPhase += movedDist * 2.75;
        audioEngineRef.current?.recordWalkDistance(movedDist);
      }

      const groundAtCam = getTerrainHeight(camera.position.x, camera.position.z);
      const bobY = Math.sin(walkPhase) * (movedDist > 0.001 ? 0.055 : 0.0);
      camera.position.y +=
        (groundAtCam + 1.68 + bobY - camera.position.y) * Math.min(1, dt * 12);

      // Gentle cursor-led gaze & lantern swing
      smoothedAimNdc.lerp(
        isChatOpenRef.current ? new THREE.Vector2(-0.22, 0.04) : pointerNdc,
        1 - Math.exp(-dt * 6.5)
      );

      // Subtle gaze turn toward pointer edges when not dragging or chatting
      if (!isDragging && !isChatOpenRef.current && !navCommandRef.current) {
        if (Math.abs(pointerNdc.x) > 0.55) {
          targetYaw -= (pointerNdc.x - Math.sign(pointerNdc.x) * 0.55) * dt * 0.72;
        }
      }

      yaw += (targetYaw - yaw) * Math.min(1, dt * 6.0);
      pitch +=
        (THREE.MathUtils.clamp(targetPitch + smoothedAimNdc.y * 0.14, -0.38, 0.42) -
          pitch) *
        Math.min(1, dt * 6.0);

      camera.rotation.order = "YXZ";
      camera.rotation.y = yaw - smoothedAimNdc.x * 0.14;
      camera.rotation.x = pitch;

      // Sync spatial audio listener to 3D camera
      camera.getWorldDirection(tempForward);
      audioEngineRef.current?.updateListener(
        camera.position.x,
        camera.position.y,
        camera.position.z,
        tempForward.x,
        tempForward.y,
        tempForward.z
      );

      // ------------------------------------------------------------------
      // Brass Lantern Sway, Flame Flicker, Streaming Pulse & Beam Hit
      // ------------------------------------------------------------------
      streamingPulse +=
        ((isStreamingRef.current ? 1.0 : 0.0) - streamingPulse) *
        Math.min(1, dt * 5.0);

      const flicker =
        1.0 +
        Math.sin(elapsed * activeLens.flickerSpeed * 2.1) *
          activeLens.flickerDepth *
          0.6 +
        Math.sin(elapsed * activeLens.flickerSpeed * 5.7 + 1.3) *
          activeLens.flickerDepth *
          0.4 +
        streamingPulse * (0.28 + 0.14 * Math.sin(elapsed * 9.5));

      lanternSpot.color.copy(currentBeamColor);
      lanternPoint.color.copy(currentBeamColor);
      lanternGlassMat.emissive.copy(currentBeamColor);
      lanternSpot.intensity = 25 * flicker;
      lanternPoint.intensity = 4.4 * flicker;

      flameUniforms.uTime.value = elapsed;
      flameUniforms.uFlameColor.value.copy(currentBeamColor);
      flameUniforms.uPulse.value = flicker + streamingPulse * 0.6;

      // Natural walking sway + cursor aim offset on the carried brass lantern
      const swayX = Math.cos(walkPhase * 0.5) * 0.022 + smoothedAimNdc.x * 0.12;
      const swayY = Math.abs(Math.sin(walkPhase * 0.5)) * 0.024 + smoothedAimNdc.y * 0.08;
      lanternRig.position.set(0.4 + swayX, -0.35 + swayY, -0.75);
      lanternRig.rotation.z = -swayX * 1.4;
      lanternRig.rotation.x = swayY * 0.7;

      // Aim SpotLight along cursor ray
      lanternTarget.position.set(
        smoothedAimNdc.x * 7.5,
        smoothedAimNdc.y * 4.5 - 0.6,
        -12
      );
      lanternTarget.getWorldPosition(beamHitPoint);
      groundOverlayUniforms.uLanternHit.value.copy(beamHitPoint);

      // Optical prism overlay synced to lantern aim
      prismUniforms.uTime.value = elapsed;
      prismUniforms.uAimUv.value.set(
        smoothedAimNdc.x * 0.5 + 0.5,
        smoothedAimNdc.y * 0.5 + 0.5
      );
      prismUniforms.uAlyosha.value = lensWeights.alyosha;
      prismUniforms.uIvan.value = lensWeights.ivan;
      prismUniforms.uDmitri.value = lensWeights.dmitri;
      prismUniforms.uPulse.value = streamingPulse;

      // Fade ground click waypoint ring
      if (waypointFade > 0.005) {
        waypointFade = Math.max(0, waypointFade - dt * 0.8);
        waypointMat.opacity = waypointFade * 0.7;
        const s = 1 + (1 - waypointFade) * 0.65;
        waypointRing.scale.set(s, s, 1);
      } else {
        waypointMat.opacity = 0;
      }

      // ------------------------------------------------------------------
      // Update Active Character Markers, Ivan's Devil Spectral Shift & Labels
      // ------------------------------------------------------------------
      let nearestChar: CharacterEncounter | null = null;
      let nearestDist = Infinity;

      activeMarkers.forEach((m, idx) => {
        const dist = camera.position.distanceTo(m.worldAnchor);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestChar = m.encounter;
        }

        const isSelected = activeCharacterRef.current === m.encounter.id;
        m.ringMat.uniforms.uTime.value = elapsed + idx * 1.4;
        m.ringMat.uniforms.uBoost.value = isSelected ? 1.15 : 0.72;

        // Subtle living breathing sway
        m.group.rotation.y = Math.sin(elapsed * 0.7 + idx * 2.1) * 0.08;

        // Special Act III Mashup Mechanic: Ivan's Devil snaps into razor-sharp
        // clarity under Ivan's Lens while remaining ephemeral (yet clickable!) otherwise
        if (m.encounter.spectralShift && m.devilMaterials) {
          const clarity = THREE.MathUtils.lerp(0.32, 1.0, lensWeights.ivan);
          m.devilMaterials.forEach((mat) => {
            mat.opacity = clarity;
            mat.emissiveIntensity = 0.22 + lensWeights.ivan * 0.75;
          });
          m.pointLight.intensity = 1.8 + lensWeights.ivan * 3.8;
          if (m.devilHaloRing) {
            m.devilHaloRing.rotation.z = elapsed * 0.55;
            (m.devilHaloRing.material as THREE.MeshBasicMaterial).opacity =
              0.08 + lensWeights.ivan * 0.72;
          }
        }

        // Project 3D landmark anchor to screen space for crisp DOM label
        const labelEl = labelRefs.current[m.encounter.id];
        if (labelEl) {
          tempProj.copy(m.worldAnchor).project(camera);
          const inFront = tempProj.z > -1 && tempProj.z < 1;
          const sx = (tempProj.x * 0.5 + 0.5) * container.clientWidth;
          const sy = (-tempProj.y * 0.5 + 0.5) * container.clientHeight;
          const visible =
            inFront &&
            !isChatOpenRef.current &&
            sx > -80 &&
            sx < container.clientWidth + 80 &&
            sy > 40 &&
            sy < container.clientHeight - 70;

          if (visible) {
            const distAlpha = THREE.MathUtils.clamp(
              1.18 - dist / 42,
              0.38,
              1.0
            );
            labelEl.style.opacity = String(distAlpha);
            labelEl.style.pointerEvents = "auto";
            labelEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            labelEl.style.opacity = "0";
            labelEl.style.pointerEvents = "none";
          }
        }
      });

      if (nearestChar) {
        const chosen = nearestChar as CharacterEncounter;
        if (chosen.id !== lastNearestId) {
          lastNearestId = chosen.id;
          onNearestRef.current(chosen.landmark, chosen.whisper);
        }
      }

      // ------------------------------------------------------------------
      // Update Snowfall & Polyphonic Lens Particles
      // ------------------------------------------------------------------
      const snowAttr = snowGeo.attributes.position as THREE.BufferAttribute;
      const windPush =
        activeAct.weather.windSpeed * (1.2 + lensWeights.ivan * 0.7);
      snowPointsMat.opacity = 0.25 + activeAct.weather.snowDensity * 0.58;
      for (let i = 0; i < snowCount; i++) {
        let sx = snowAttr.getX(i);
        let sy = snowAttr.getY(i);
        let sz = snowAttr.getZ(i);
        sy -= dt * (0.85 + activeAct.weather.snowDensity * 1.65) * snowSpeeds[i];
        sx +=
          Math.sin(elapsed * 0.8 + i) * dt * 0.35 + dt * windPush * 0.9;
        sz += dt * windPush * 0.35;
        if (sy < 0) {
          sy = 16 + Math.random() * 4;
          sx = camera.position.x + (Math.random() - 0.5) * 44;
          sz = camera.position.z + (Math.random() - 0.5) * 48 - 6;
        }
        snowAttr.setXYZ(i, sx, sy, sz);
      }
      snowAttr.needsUpdate = true;

      // Secondary rising polyphonic particles (Alyosha blessings, Ivan shards, Dmitri embers)
      const moteAttr = moteGeo.attributes.position as THREE.BufferAttribute;
      moteMat.color.copy(currentMoteColor);
      moteMat.size = 0.24 + lensWeights.dmitri * 0.12 + lensWeights.alyosha * 0.08;
      for (let i = 0; i < moteCount; i++) {
        let mx = moteAttr.getX(i);
        let my = moteAttr.getY(i);
        let mz = moteAttr.getZ(i);
        const phase = motePhases[i];
        const riseSpeed =
          0.35 + lensWeights.dmitri * 0.85 + lensWeights.alyosha * 0.25;
        my += dt * riseSpeed;
        mx += Math.sin(elapsed * (1.2 + lensWeights.dmitri * 2.0) + phase) * dt * 0.4;
        if (my > 9.5) {
          my = 0.1;
          mz = camera.position.z + (Math.random() - 0.5) * 40 - 4;
          mx = getLaneCenterX(mz) + (Math.random() - 0.5) * 14;
        }
        moteAttr.setXYZ(i, mx, my, mz);
      }
      moteAttr.needsUpdate = true;

      // Render 3D scene, then Optical Prism Lens Overlay pass
      renderer.clear();
      renderer.render(worldScene, camera);
      renderer.clearDepth();
      renderer.render(overlayScene, overlayCamera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      clearActiveMarkers();

      birchTex.dispose();
      snowTex.dispose();
      warmWindowTex.dispose();
      paleWindowTex.dispose();
      festiveWindowTex.dispose();
      particleTex.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      groundOverlayGeo.dispose();
      groundOverlayMat.dispose();
      snowGeo.dispose();
      snowPointsMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      prismMat.dispose();
      flameMat.dispose();
      bellWaveMat.dispose();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [audioEngineRef]);

  const currentAct = getActById(scene);
  const currentLens = LENSES[lens];

  return (
    <div ref={containerRef} className="fixed inset-0 z-0 overflow-hidden bg-[#070910]">
      {/* Projected 3D Landmark & Voice Labels */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {currentAct.characters.map((char) => {
          const isHovered = hoveredCharacterId === char.id;
          const isSpectralHidden =
            Boolean(char.spectralShift) && lens !== "ivan";

          return (
            <button
              key={`${scene}:${char.id}`}
              ref={(el) => {
                labelRefs.current[char.id] = el;
              }}
              type="button"
              onClick={() => {
                navCommandRef.current = {
                  targetPos: new THREE.Vector3(...char.vantage),
                  lookAt: new THREE.Vector3(...char.position),
                  openCharacterId: char.id,
                };
              }}
              style={{
                opacity: 0,
                borderColor: isHovered
                  ? currentLens.accentHex
                  : "rgba(215, 184, 128, 0.28)",
              }}
              className="group pointer-events-none absolute left-0 top-0 flex flex-col items-center rounded-sm border bg-[#090c14]/75 px-3 py-1.5 text-center backdrop-blur-md transition-[border-color,background-color] duration-300 hover:bg-[#121726]/90"
            >
              <span className="flex items-center gap-1.5 font-display text-[13px] font-medium tracking-[0.06em] text-[#f3ead8]">
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: char.beaconColor,
                    boxShadow: `0 0 8px ${char.beaconColor}`,
                  }}
                />
                {char.displayName}
              </span>
              <span className="mt-0.5 font-sans text-[10px] tracking-[0.08em] text-[#bfb39d]/85">
                {char.landmark}
              </span>
              {isSpectralHidden && (
                <span className="mt-0.5 font-serif text-[10px] italic text-[#98baff]/80">
                  Faint apparition · Press 2 (Ivan) to sharpen
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

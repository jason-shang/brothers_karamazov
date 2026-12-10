"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  ACTS,
  getActById,
  getCharactersForScene,
  type CharacterEncounter,
  type SceneId,
} from "@/lib/storyData";
import {
  createBirchTreeLayerTexture,
  createBookPageTexture,
  createCameoPortraitTexture,
  createCourthouseColonnadeTexture,
  createFiligreeCarriageTexture,
  createGarretArchTexture,
  createLeatherCoverTexture,
  createMetropolisTavernArchTexture,
  createMokroePavilionArchTexture,
  createMonasteryArchTexture,
  createOnionDomeSkylineTexture,
  createParlorMirrorArchTexture,
  createQuoteRibbonTexture,
  createStarlitGardenArchTexture,
  createStreetlampTexture,
  createTavernBackdropTexture,
  createWalnutDeskTexture,
} from "@/lib/kirigamiTextures";

export interface RibbonQuoteData {
  quote: string;
  attribution: string;
}

interface KirigamiBookCanvasProps {
  scene: SceneId;
  activeCharacter: CharacterEncounter | null;
  onSelectCharacter: (encounter: CharacterEncounter) => void;
  ribbonQuote: RibbonQuoteData | null;
}

interface HingePlane {
  hinge: THREE.Group;
  delay: number;
}

interface CharacterNode {
  encounter: CharacterEncounter;
  standee: THREE.Mesh;
  hinge: THREE.Group;
  baseY: number;
  material: THREE.MeshStandardMaterial;
}

interface ActSceneBundle {
  root: THREE.Group;
  hinges: HingePlane[];
  characters: CharacterNode[];
  flickerLights: { light: THREE.PointLight; baseIntensity: number; phase: number }[];
}

function createCurvedPageGeometry(
  width: number,
  depth: number,
  side: "left" | "right"
): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(width, depth, 28, 12);
  geom.rotateX(-Math.PI / 2);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    // Normalize u in [0, 1] from spine (0) to outer edge (1)
    const u =
      side === "left"
        ? (width / 2 - x) / width
        : (x + width / 2) / width;
    // Gentle real-book arch: dips slightly into spine gutter, arches softly across page
    const arch = Math.sin(u * Math.PI) * 0.24 - Math.exp(-u * 6) * 0.08;
    pos.setY(i, arch);
  }
  geom.computeVertexNormals();
  return geom;
}

function createKirigamiSheet(
  texture: THREE.Texture,
  width: number,
  height: number,
  opts?: {
    emissive?: number;
    emissiveIntensity?: number;
    roughness?: number;
    transparent?: boolean;
    alphaTest?: number;
  }
): THREE.Mesh {
  const geom = new THREE.PlaneGeometry(width, height);
  // Shift geometry upward so y=0 sits precisely on the book page hinge line
  geom.translate(0, height / 2, 0);
  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    transparent: opts?.transparent ?? true,
    alphaTest: opts?.alphaTest ?? 0.42,
    side: THREE.DoubleSide,
    roughness: opts?.roughness ?? 0.72,
    metalness: 0.08,
    emissive: new THREE.Color(opts?.emissive ?? 0x3a210c),
    emissiveIntensity: opts?.emissiveIntensity ?? 0.16,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createQuoteRibbonGeometry(
  width: number,
  height: number
): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(width, height, 36, 4);
  const pos = geom.attributes.position;
  const halfW = width / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const normX = x / halfW; // [-1, 1]
    // Graceful eyebrow halo arch curving over the active archway, unmirrored & crisp
    const archY = Math.cos(normX * (Math.PI / 2)) * 0.18;
    const curveZ = -normX * normX * 0.22;
    pos.setY(i, y + archY);
    pos.setZ(i, curveZ);
  }
  geom.computeVertexNormals();
  return geom;
}

// Estimate page surface height at a given world X so every set-piece seats flush on the curved page
function pageSurfaceY(worldX: number): number {
  const u = Math.min(1, Math.abs(worldX) / 4.25);
  return 0.18 + Math.sin(u * Math.PI) * 0.23 - Math.exp(-u * 6) * 0.07;
}

export default function KirigamiBookCanvas({
  scene,
  activeCharacter,
  onSelectCharacter,
  ribbonQuote,
}: KirigamiBookCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isTurning, setIsTurning] = useState(false);

  // Refs synced with latest React props so the 60fps loop never tears down WebGL
  const sceneRef = useRef<SceneId>(scene);
  const activeCharRef = useRef<CharacterEncounter | null>(activeCharacter);
  const hoveredIdRef = useRef<string | null>(null);
  const onSelectRef = useRef(onSelectCharacter);
  const ribbonQuoteRef = useRef<RibbonQuoteData | null>(ribbonQuote);

  // Trigger page-turn state shared with animation loop
  const turnStateRef = useRef<{
    currentScene: SceneId;
    targetScene: SceneId;
    phase: "idle" | "folding" | "turning" | "unfolding";
    progress: number;
    direction: 1 | -1;
  }>({
    currentScene: scene,
    targetScene: scene,
    phase: "unfolding",
    progress: 0,
    direction: 1,
  });

  const ribbonRebuildRef = useRef<((q: RibbonQuoteData | null) => void) | null>(
    null
  );

  useEffect(() => {
    onSelectRef.current = onSelectCharacter;
  }, [onSelectCharacter]);

  useEffect(() => {
    activeCharRef.current = activeCharacter;
  }, [activeCharacter]);

  useEffect(() => {
    hoveredIdRef.current = hoveredId;
  }, [hoveredId]);

  useEffect(() => {
    ribbonQuoteRef.current = ribbonQuote;
    if (ribbonRebuildRef.current) {
      ribbonRebuildRef.current(ribbonQuote);
    }
  }, [ribbonQuote]);

  useEffect(() => {
    const prev = sceneRef.current;
    sceneRef.current = scene;
    if (prev !== scene) {
      const prevIdx = ACTS.findIndex((a) => a.id === prev);
      const nextIdx = ACTS.findIndex((a) => a.id === scene);
      turnStateRef.current = {
        currentScene: turnStateRef.current.currentScene,
        targetScene: scene,
        phase: "folding",
        progress: 0,
        direction: nextIdx >= prevIdx ? 1 : -1,
      };
      setIsTurning(true);
    }
  }, [scene]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const disposableTextures: THREE.Texture[] = [];
    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];

    const trackTex = <T extends THREE.Texture>(t: T): T => {
      disposableTextures.push(t);
      return t;
    };

    // ── Renderer & Scene Setup ────────────────────────────────────────────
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

    const threeScene = new THREE.Scene();
    threeScene.background = new THREE.Color(0x140d09);
    threeScene.fog = new THREE.FogExp2(0x160e09, 0.036);

    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      60
    );
    camera.position.set(0, 4.15, 7.65);
    const currentLookAt = new THREE.Vector3(0, 1.05, 0.08);
    camera.lookAt(currentLookAt);

    // ── Warm Museum Candlelight Rig ───────────────────────────────────────
    const hemiLight = new THREE.HemisphereLight(0xffe6bd, 0x26150c, 0.72);
    threeScene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffd79e, 1.35);
    keyLight.position.set(-2.2, 7.2, 4.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.001;
    threeScene.add(keyLight);

    // Warm golden backlight shining THROUGH the lacy kirigami paper cutouts!
    const backGlowLight = new THREE.PointLight(0xffa947, 5.2, 13, 1.5);
    backGlowLight.position.set(0, 2.2, -2.55);
    threeScene.add(backGlowLight);

    // Soft hover / focus spotlight that glides smoothly to whichever character is hovered or active
    const focusSpot = new THREE.PointLight(0xffcb74, 0, 5.5, 1.7);
    focusSpot.position.set(0, 2.1, 1.2);
    threeScene.add(focusSpot);

    // ── Dark Walnut Library Desk ──────────────────────────────────────────
    const deskTex = trackTex(createWalnutDeskTexture());
    const deskGeom = new THREE.PlaneGeometry(28, 18);
    disposableGeometries.push(deskGeom);
    const deskMat = new THREE.MeshStandardMaterial({
      map: deskTex,
      roughness: 0.62,
      metalness: 0.08,
    });
    disposableMaterials.push(deskMat);
    const deskMesh = new THREE.Mesh(deskGeom, deskMat);
    deskMesh.rotation.x = -Math.PI / 2;
    deskMesh.position.y = -0.14;
    deskMesh.receiveShadow = true;
    threeScene.add(deskMesh);

    // ── Antique Leather-Bound Open Folio ──────────────────────────────────
    const bookGroup = new THREE.Group();
    threeScene.add(bookGroup);

    const leatherTex = trackTex(createLeatherCoverTexture());
    const leatherMat = new THREE.MeshStandardMaterial({
      map: leatherTex,
      roughness: 0.72,
      metalness: 0.14,
    });
    disposableMaterials.push(leatherMat);

    // Left & right embossed leather covers
    const coverGeom = new THREE.BoxGeometry(4.56, 0.12, 5.64);
    disposableGeometries.push(coverGeom);
    const leftCover = new THREE.Mesh(coverGeom, leatherMat);
    leftCover.position.set(-2.34, -0.06, 0);
    leftCover.receiveShadow = true;
    bookGroup.add(leftCover);

    const rightCover = new THREE.Mesh(coverGeom, leatherMat);
    rightCover.position.set(2.34, -0.06, 0);
    rightCover.receiveShadow = true;
    bookGroup.add(rightCover);

    // Central spine cradle
    const spineGeom = new THREE.CylinderGeometry(0.22, 0.22, 5.66, 16, 1, false, Math.PI / 2, Math.PI);
    spineGeom.rotateX(Math.PI / 2);
    disposableGeometries.push(spineGeom);
    const spineMesh = new THREE.Mesh(spineGeom, leatherMat);
    spineMesh.position.set(0, -0.04, 0);
    bookGroup.add(spineMesh);

    // Stacked gilt-edged parchment blocks underneath the curved top spread
    const blockGeom = new THREE.BoxGeometry(4.26, 0.2, 5.26);
    disposableGeometries.push(blockGeom);
    const giltEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xd9b372,
      roughness: 0.52,
      metalness: 0.25,
    });
    disposableMaterials.push(giltEdgeMat);
    const leftBlock = new THREE.Mesh(blockGeom, giltEdgeMat);
    leftBlock.position.set(-2.17, 0.08, 0);
    leftBlock.castShadow = true;
    leftBlock.receiveShadow = true;
    bookGroup.add(leftBlock);

    const rightBlock = new THREE.Mesh(blockGeom, giltEdgeMat);
    rightBlock.position.set(2.17, 0.08, 0);
    rightBlock.castShadow = true;
    rightBlock.receiveShadow = true;
    bookGroup.add(rightBlock);

    // Crimson silk bookmark ribbon draped down the front gutter
    const ribbonBookmarkGeom = new THREE.PlaneGeometry(0.18, 1.35);
    disposableGeometries.push(ribbonBookmarkGeom);
    const ribbonBookmarkMat = new THREE.MeshStandardMaterial({
      color: 0x7d1c17,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    disposableMaterials.push(ribbonBookmarkMat);
    const ribbonBookmark = new THREE.Mesh(ribbonBookmarkGeom, ribbonBookmarkMat);
    ribbonBookmark.rotation.x = -Math.PI / 2 + 0.16;
    ribbonBookmark.position.set(0, 0.05, 2.88);
    bookGroup.add(ribbonBookmark);

    // Pre-generate printed parchment spread textures for all 4 Acts
    const pageTextures: Record<
      SceneId,
      { left: THREE.CanvasTexture; right: THREE.CanvasTexture }
    > = {
      scene1: {
        left: trackTex(createBookPageTexture(getActById("scene1"), "left")),
        right: trackTex(createBookPageTexture(getActById("scene1"), "right")),
      },
      scene2: {
        left: trackTex(createBookPageTexture(getActById("scene2"), "left")),
        right: trackTex(createBookPageTexture(getActById("scene2"), "right")),
      },
      scene3: {
        left: trackTex(createBookPageTexture(getActById("scene3"), "left")),
        right: trackTex(createBookPageTexture(getActById("scene3"), "right")),
      },
      scene4: {
        left: trackTex(createBookPageTexture(getActById("scene4"), "left")),
        right: trackTex(createBookPageTexture(getActById("scene4"), "right")),
      },
    };

    const leftPageGeom = createCurvedPageGeometry(4.24, 5.2, "left");
    const rightPageGeom = createCurvedPageGeometry(4.24, 5.2, "right");
    disposableGeometries.push(leftPageGeom, rightPageGeom);

    const leftPageMat = new THREE.MeshStandardMaterial({
      map: pageTextures[sceneRef.current].left,
      roughness: 0.85,
      metalness: 0.02,
    });
    const rightPageMat = new THREE.MeshStandardMaterial({
      map: pageTextures[sceneRef.current].right,
      roughness: 0.85,
      metalness: 0.02,
    });
    disposableMaterials.push(leftPageMat, rightPageMat);

    const leftPageMesh = new THREE.Mesh(leftPageGeom, leftPageMat);
    leftPageMesh.position.set(-2.12, 0.19, 0);
    leftPageMesh.receiveShadow = true;
    bookGroup.add(leftPageMesh);

    const rightPageMesh = new THREE.Mesh(rightPageGeom, rightPageMat);
    rightPageMesh.position.set(2.12, 0.19, 0);
    rightPageMesh.receiveShadow = true;
    bookGroup.add(rightPageMesh);

    // Physical 3D turning parchment page hinged cleanly along central spine (x = 0)
    const turnPagePivot = new THREE.Group();
    turnPagePivot.position.set(0, 0.21, 0);
    turnPagePivot.visible = false;
    bookGroup.add(turnPagePivot);

    const turnPageGeom = new THREE.PlaneGeometry(4.22, 5.18, 16, 4);
    turnPageGeom.rotateX(-Math.PI / 2);
    turnPageGeom.translate(2.11, 0, 0);
    disposableGeometries.push(turnPageGeom);
    const turnPageMat = new THREE.MeshStandardMaterial({
      map: pageTextures.scene1.right,
      roughness: 0.82,
      side: THREE.DoubleSide,
    });
    disposableMaterials.push(turnPageMat);
    const turnPageMesh = new THREE.Mesh(turnPageGeom, turnPageMat);
    turnPagePivot.add(turnPageMesh);

    // ── Shared Procedural Kirigami Textures ───────────────────────────────
    const texMonasteryArch = trackTex(createMonasteryArchTexture());
    const texOnionSkyline = trackTex(createOnionDomeSkylineTexture());
    const texBirchWarm = trackTex(createBirchTreeLayerTexture(false));
    const texBirchSnow = trackTex(createBirchTreeLayerTexture(true));
    const texCarriage = trackTex(createFiligreeCarriageTexture());
    const texTavernArch = trackTex(createMetropolisTavernArchTexture());
    const texTavernBack = trackTex(createTavernBackdropTexture());
    const texGardenArch = trackTex(createStarlitGardenArchTexture());
    const texMokroeArch = trackTex(createMokroePavilionArchTexture());
    const texGarretArch = trackTex(createGarretArchTexture());
    const texStreetlamp = trackTex(createStreetlampTexture());
    const texParlorArch = trackTex(createParlorMirrorArchTexture());
    const texCourtColonnade = trackTex(createCourthouseColonnadeTexture());

    // Helper: add a hinged kirigami paper plane onto an Act bundle
    const addHingedLayer = (
      bundle: ActSceneBundle,
      mesh: THREE.Object3D,
      x: number,
      z: number,
      delay: number,
      rotY = 0
    ): THREE.Group => {
      const hinge = new THREE.Group();
      hinge.position.set(x, pageSurfaceY(x), z);
      hinge.rotation.y = rotY;
      hinge.add(mesh);
      bundle.root.add(hinge);
      bundle.hinges.push({ hinge, delay });
      return hinge;
    };

    // Helper: add an antique cameo portrait standee for a canonical encounter
    const addCameoStandee = (
      bundle: ActSceneBundle,
      encounter: CharacterEncounter,
      width: number,
      height: number,
      delay: number,
      rotY = 0
    ) => {
      const cameoTex = trackTex(
        createCameoPortraitTexture(encounter.avatar, encounter.displayName)
      );
      const geom = new THREE.PlaneGeometry(width, height);
      geom.translate(0, height / 2, 0);
      disposableGeometries.push(geom);
      const mat = new THREE.MeshStandardMaterial({
        map: cameoTex,
        transparent: true,
        alphaTest: 0.42,
        side: THREE.DoubleSide,
        roughness: 0.56,
        metalness: 0.12,
        emissive: new THREE.Color(0x523114),
        emissiveIntensity: 0.22,
      });
      disposableMaterials.push(mat);
      const mesh = new THREE.Mesh(geom, mat);
      mesh.castShadow = true;
      mesh.userData = { encounterId: encounter.id };

      const hinge = addHingedLayer(
        bundle,
        mesh,
        encounter.worldPos[0],
        encounter.worldPos[2],
        delay,
        rotY
      );

      bundle.characters.push({
        encounter,
        standee: mesh,
        hinge,
        baseY: pageSurfaceY(encounter.worldPos[0]),
        material: mat,
      });
    };

    // Helper: small glowing miniature brass candle / oil lamp prop (open-air)
    const createBrassLampProp = (
      bundle: ActSceneBundle,
      scale = 1,
      lightColor = 0xffb347,
      lightIntensity = 2.8
    ): THREE.Group => {
      const prop = new THREE.Group();
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xd4a44a,
        roughness: 0.3,
        metalness: 0.78,
      });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xfff3bf });
      disposableMaterials.push(brassMat, flameMat);

      const baseGeom = new THREE.CylinderGeometry(0.08 * scale, 0.12 * scale, 0.08 * scale, 12);
      const stemGeom = new THREE.CylinderGeometry(0.03 * scale, 0.04 * scale, 0.14 * scale, 10);
      const globeGeom = new THREE.SphereGeometry(0.085 * scale, 12, 10);
      disposableGeometries.push(baseGeom, stemGeom, globeGeom);

      const base = new THREE.Mesh(baseGeom, brassMat);
      base.position.y = 0.04 * scale;
      const stem = new THREE.Mesh(stemGeom, brassMat);
      stem.position.y = 0.15 * scale;
      const globe = new THREE.Mesh(globeGeom, flameMat);
      globe.scale.set(0.85, 1.35, 0.85);
      globe.position.y = 0.3 * scale;

      const light = new THREE.PointLight(lightColor, lightIntensity, 4.2, 1.8);
      light.position.set(0, 0.36 * scale, 0.08);
      bundle.flickerLights.push({
        light,
        baseIntensity: lightIntensity,
        phase: Math.random() * Math.PI * 2,
      });

      prop.add(base, stem, globe, light);
      return prop;
    };

    // ── Build All 4 Canonical Act Kirigami Pop-Up Sets ────────────────────
    const actBundles: Record<SceneId, ActSceneBundle> = {
      scene1: { root: new THREE.Group(), hinges: [], characters: [], flickerLights: [] },
      scene2: { root: new THREE.Group(), hinges: [], characters: [], flickerLights: [] },
      scene3: { root: new THREE.Group(), hinges: [], characters: [], flickerLights: [] },
      scene4: { root: new THREE.Group(), hinges: [], characters: [], flickerLights: [] },
    };

    // --- ACT I: Monastery Arch & Carriage (Left) + Shared Metropolis Tavern (Right) ---
    {
      const b = actBundles.scene1;
      const chars = getCharactersForScene("scene1");
      const zossima = chars.find((c) => c.character === "Father Zossima")!;
      const fyodor = chars.find((c) => c.character === "Fyodor")!;
      const ivan = chars.find((c) => c.character === "Ivan-roleplay")!;
      const alyosha = chars.find((c) => c.character === "Alyosha-roleplay")!;

      // Left page layered kirigami: Onion-dome skyline -> Birch foliage -> Zossima + Candle -> Monastery Lace Arch -> Carriage + Fyodor
      addHingedLayer(b, createKirigamiSheet(texOnionSkyline, 2.95, 2.85), -2.05, -1.35, 0.0, 0.06);
      addHingedLayer(b, createKirigamiSheet(texBirchWarm, 1.75, 2.35), -3.52, -0.45, 0.06, 0.14);
      addHingedLayer(b, createKirigamiSheet(texBirchWarm, 1.35, 1.95), -0.78, -0.82, 0.08, -0.1);

      addCameoStandee(b, zossima, 1.05, 1.28, 0.14, 0.08);
      const zossimaCandle = createBrassLampProp(b, 0.85, 0xffbe63, 2.6);
      addHingedLayer(b, zossimaCandle, -1.62, -0.22, 0.16);

      addHingedLayer(b, createKirigamiSheet(texMonasteryArch, 2.65, 2.52), -2.18, 0.12, 0.2, 0.08);

      // Foreground inked road filigree carriage + Fyodor cameo
      addHingedLayer(b, createKirigamiSheet(texCarriage, 2.15, 1.08), -2.25, 1.32, 0.28, 0.06);
      addCameoStandee(b, fyodor, 0.82, 1.0, 0.32, 0.1);

      // Right page: ONE shared open-air Metropolis Tavern Archway framing Ivan & Alyosha across ONE candlelit table!
      addHingedLayer(
        b,
        createKirigamiSheet(texTavernBack, 2.75, 1.95, {
          emissive: 0x8f4d14,
          emissiveIntensity: 0.42,
          alphaTest: 0.2,
        }),
        2.06,
        -0.82,
        0.05,
        -0.06
      );

      // Single miniature tavern table with glowing brass oil lamp & two Russian glass tea tumblers
      const tableGroup = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({
        color: 0x4d2b15,
        roughness: 0.65,
      });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xd96b27,
        emissive: 0x702408,
        emissiveIntensity: 0.4,
        roughness: 0.2,
        metalness: 0.15,
      });
      disposableMaterials.push(woodMat, glassMat);
      const topGeom = new THREE.CylinderGeometry(0.56, 0.56, 0.055, 22);
      const legGeom = new THREE.CylinderGeometry(0.06, 0.14, 0.52, 12);
      const teaGeom = new THREE.CylinderGeometry(0.045, 0.04, 0.11, 10);
      disposableGeometries.push(topGeom, legGeom, teaGeom);

      const tableTop = new THREE.Mesh(topGeom, woodMat);
      tableTop.position.y = 0.52;
      tableTop.castShadow = true;
      const tableLeg = new THREE.Mesh(legGeom, woodMat);
      tableLeg.position.y = 0.26;

      const tavernLamp = createBrassLampProp(b, 1.05, 0xffb347, 3.8);
      tavernLamp.position.y = 0.55;

      const teaLeft = new THREE.Mesh(teaGeom, glassMat);
      teaLeft.position.set(-0.24, 0.6, 0.06);
      const teaRight = new THREE.Mesh(teaGeom, glassMat);
      teaRight.position.set(0.24, 0.6, 0.06);

      tableGroup.add(tableTop, tableLeg, tavernLamp, teaLeft, teaRight);
      addHingedLayer(b, tableGroup, 2.06, 0.32, 0.16);

      // Ivan (left seat) & Alyosha (right seat) cleanly flanking the same candlelit table
      addCameoStandee(b, ivan, 0.96, 1.18, 0.2, 0.14);
      addCameoStandee(b, alyosha, 0.96, 1.18, 0.22, -0.16);

      // Carved open-air Metropolis Tavern proscenium arch (ZERO front wall!)
      addHingedLayer(b, createKirigamiSheet(texTavernArch, 3.05, 2.28), 2.06, 0.72, 0.26, -0.04);
    }

    // --- ACT II: Starlit Monastery Garden Arch (Left) + Shared Mokroe Banquet Pavilion (Right) ---
    {
      const b = actBundles.scene2;
      const chars = getCharactersForScene("scene2");
      const alyosha = chars.find((c) => c.character === "Alyosha")!;
      const grushenka = chars.find((c) => c.character === "Grushenka")!;
      const dmitry = chars.find((c) => c.character === "Dmitry")!;

      // Left page: Starlit garden birch foliage + Alyosha + garden lantern + Starlit Arch
      addHingedLayer(b, createKirigamiSheet(texBirchWarm, 1.85, 2.4), -3.35, -0.68, 0.04, 0.14);
      addHingedLayer(b, createKirigamiSheet(texBirchWarm, 1.55, 2.1), -0.95, -0.82, 0.06, -0.12);
      addCameoStandee(b, alyosha, 1.04, 1.26, 0.15, 0.06);
      addHingedLayer(b, createBrassLampProp(b, 0.9, 0xffca7a, 2.8), -1.55, 0.45, 0.18);
      addHingedLayer(b, createKirigamiSheet(texGardenArch, 2.62, 2.48), -2.1, 0.62, 0.24, 0.06);

      // Right page: ONE shared Mokroe Banquet Pavilion Arch framing Grushenka & Dmitry
      addHingedLayer(
        b,
        createKirigamiSheet(texTavernBack, 2.85, 2.0, {
          emissive: 0x994910,
          emissiveIntensity: 0.46,
          alphaTest: 0.2,
        }),
        2.12,
        -0.78,
        0.06,
        -0.05
      );
      addCameoStandee(b, grushenka, 0.98, 1.2, 0.18, 0.08);
      addCameoStandee(b, dmitry, 0.98, 1.2, 0.2, -0.08);
      addHingedLayer(b, createBrassLampProp(b, 1.0, 0xffad42, 3.6), 2.12, 0.26, 0.16);
      addHingedLayer(b, createKirigamiSheet(texMokroeArch, 3.12, 2.34), 2.12, 0.72, 0.26, -0.04);
    }

    // --- ACT III: Garret Arch (Left) + Lone Snowy Streetlamp (Center) + Parlor Mirror Arch (Right) ---
    {
      const b = actBundles.scene3;
      const chars = getCharactersForScene("scene3");
      const smerdyakov = chars.find((c) => c.character === "Smerdyakov")!;
      const ivan = chars.find((c) => c.character === "Ivan")!;
      const devil = chars.find((c) => c.character === "Ivan's Devil")!;

      // Left page: Snow-laden birches + Smerdyakov + dim candle + Garret Window Arch
      addHingedLayer(b, createKirigamiSheet(texBirchSnow, 1.7, 2.35), -3.45, -0.75, 0.04, 0.12);
      addCameoStandee(b, smerdyakov, 0.98, 1.2, 0.14, 0.1);
      addHingedLayer(b, createBrassLampProp(b, 0.75, 0xffba6b, 2.2), -2.02, 0.12, 0.16);
      addHingedLayer(b, createKirigamiSheet(texGarretArch, 2.25, 2.25), -2.42, 0.48, 0.22, 0.12);

      // Center (completely open-air, zero hut!): Lone carved Wrought-Iron Streetlamp + Ivan in the snowy lane
      addHingedLayer(b, createKirigamiSheet(texBirchSnow, 1.5, 2.15), -0.35, -1.05, 0.06, 0.04);
      addHingedLayer(b, createKirigamiSheet(texStreetlamp, 1.12, 2.12, { alphaTest: 0.22 }), -0.46, 0.52, 0.18, 0.02);
      const lampLight = new THREE.PointLight(0xffbe63, 3.4, 4.6, 1.7);
      lampLight.position.set(-0.44, 1.85, 0.65);
      b.root.add(lampLight);
      b.flickerLights.push({ light: lampLight, baseIntensity: 3.4, phase: 1.4 });
      addCameoStandee(b, ivan, 0.96, 1.18, 0.24, 0.0);

      // Right page: Parlor Mirror Arch + crimson-amber shimmer + Ivan's Devil
      addCameoStandee(b, devil, 0.98, 1.2, 0.18, -0.1);
      addHingedLayer(b, createBrassLampProp(b, 0.85, 0xff7b42, 2.9), 2.86, 0.12, 0.2);
      addHingedLayer(b, createKirigamiSheet(texParlorArch, 2.28, 2.28), 2.42, 0.5, 0.26, -0.1);
    }

    // --- ACT IV: ONE Grand Spanning Neoclassical Courthouse Colonnade Arch ---
    {
      const b = actBundles.scene4;
      const chars = getCharactersForScene("scene4");
      const katerina = chars.find((c) => c.character === "Katerina")!;
      const fetyukovich = chars.find((c) => c.character === "Fetyukovich")!;
      const dmitry = chars.find((c) => c.character === "Dmitry")!;

      // Backlit courtroom gallery screen
      addHingedLayer(
        b,
        createKirigamiSheet(texTavernBack, 5.4, 2.15, {
          emissive: 0x704a1e,
          emissiveIntensity: 0.36,
          alphaTest: 0.2,
        }),
        0,
        -0.98,
        0.04,
        0
      );

      // Three canonical figures framed cleanly inside the 3 grand colonnade bays
      addCameoStandee(b, katerina, 0.98, 1.2, 0.14, 0.08);
      addCameoStandee(b, fetyukovich, 1.02, 1.24, 0.16, 0.0);
      addCameoStandee(b, dmitry, 0.98, 1.2, 0.18, -0.08);

      // Warm courtroom chandelier glow lights
      addHingedLayer(b, createBrassLampProp(b, 0.88, 0xffc670, 3.0), -1.12, 0.25, 0.16);
      addHingedLayer(b, createBrassLampProp(b, 0.88, 0xffc670, 3.0), 1.12, 0.25, 0.16);

      // ONE spanning Neoclassical Courthouse Colonnade Arch across both pages!
      addHingedLayer(b, createKirigamiSheet(texCourtColonnade, 6.75, 2.85), 0, 0.72, 0.24, 0);
    }

    // Mount all Act bundles (only active scene visible initially)
    (Object.keys(actBundles) as SceneId[]).forEach((id) => {
      const b = actBundles[id];
      b.root.visible = id === sceneRef.current;
      bookGroup.add(b.root);
    });

    // ── Single Disciplined Golden Calligraphic Quote Ribbon ───────────────
    const ribbonGroup = new THREE.Group();
    ribbonGroup.visible = false;
    threeScene.add(ribbonGroup);

    const ribbonGeom = createQuoteRibbonGeometry(2.68, 0.48);
    disposableGeometries.push(ribbonGeom);

    const initialRibbonTex = trackTex(
      createQuoteRibbonTexture(
        getActById("scene1").defaultQuote,
        getActById("scene1").defaultAttribution
      )
    );
    const ribbonMat = new THREE.MeshBasicMaterial({
      map: initialRibbonTex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    disposableMaterials.push(ribbonMat);

    const ribbonMesh = new THREE.Mesh(ribbonGeom, ribbonMat);
    ribbonGroup.add(ribbonMesh);

    let dynamicRibbonTex: THREE.CanvasTexture | null = null;
    ribbonRebuildRef.current = (q: RibbonQuoteData | null) => {
      if (!q) return;
      const nextTex = createQuoteRibbonTexture(q.quote, q.attribution);
      if (dynamicRibbonTex) dynamicRibbonTex.dispose();
      dynamicRibbonTex = nextTex;
      ribbonMat.map = nextTex;
      ribbonMat.needsUpdate = true;
    };
    if (ribbonQuoteRef.current) {
      ribbonRebuildRef.current(ribbonQuoteRef.current);
    }

    // ── Subtle Candlelight Golden Dust Motes ──────────────────────────────
    const moteCount = 64;
    const motePositions = new Float32Array(moteCount * 3);
    const moteSpeeds = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = (Math.random() - 0.5) * 8.4;
      motePositions[i * 3 + 1] = 0.4 + Math.random() * 3.1;
      motePositions[i * 3 + 2] = (Math.random() - 0.5) * 4.4;
      moteSpeeds[i] = 0.14 + Math.random() * 0.22;
    }
    const moteGeom = new THREE.BufferGeometry();
    moteGeom.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
    disposableGeometries.push(moteGeom);

    const moteMat = new THREE.PointsMaterial({
      color: 0xffd78a,
      size: 0.055,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposableMaterials.push(moteMat);
    const motes = new THREE.Points(moteGeom, moteMat);
    threeScene.add(motes);

    // ── Pointer Parallax & Direct 3D Raycast Interaction ──────────────────
    const pointerNdc = new THREE.Vector2(0, 0);
    const targetParallax = new THREE.Vector2(0, 0);
    const smoothParallax = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerNdc.set(nx, ny);
      targetParallax.set(nx, ny);

      // Raycast against active Act's character standees for direct 3D hover
      const activeBundle = actBundles[turnStateRef.current.currentScene];
      if (activeBundle && turnStateRef.current.phase === "idle") {
        raycaster.setFromCamera(pointerNdc, camera);
        const meshes = activeBundle.characters.map((c) => c.standee);
        const hits = raycaster.intersectObjects(meshes, false);
        if (hits.length > 0) {
          const id = hits[0].object.userData.encounterId as string;
          if (hoveredIdRef.current !== id) {
            hoveredIdRef.current = id;
            setHoveredId(id);
          }
          renderer.domElement.style.cursor = "pointer";
        } else {
          if (hoveredIdRef.current !== null) {
            // Only clear if not hovering an HTML nameplate button
            const targetEl = e.target as HTMLElement | null;
            if (!targetEl?.closest("[data-character-plate]")) {
              hoveredIdRef.current = null;
              setHoveredId(null);
            }
          }
          renderer.domElement.style.cursor = "default";
        }
      }
    };

    const handleClick = (e: MouseEvent) => {
      if (turnStateRef.current.phase !== "idle") return;
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
      const activeBundle = actBundles[turnStateRef.current.currentScene];
      const meshes = activeBundle.characters.map((c) => c.standee);
      const hits = raycaster.intersectObjects(meshes, false);
      if (hits.length > 0) {
        const id = hits[0].object.userData.encounterId as string;
        const found = activeBundle.characters.find((c) => c.encounter.id === id);
        if (found) {
          onSelectRef.current(found.encounter);
        }
      }
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("click", handleClick);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // ── Smooth Animation Loop ─────────────────────────────────────────────
    const clock = new THREE.Clock();
    const desiredCamPos = new THREE.Vector3(0, 4.15, 7.65);
    const desiredLookAt = new THREE.Vector3(0, 1.05, 0.08);
    const projVec = new THREE.Vector3();
    let ribbonOpacity = 0;
    let rafId = 0;

    const applyFold = (bundle: ActSceneBundle, openAmount: number) => {
      for (const item of bundle.hinges) {
        // Staggered paper-engineering unfold from flat (-PI/2) to upright (0)
        const local = THREE.MathUtils.clamp(
          (openAmount - item.delay * 0.45) / (1 - item.delay * 0.45),
          0,
          1
        );
        // Smooth cubic ease-out with tiny gentle paper settle
        const eased = 1 - Math.pow(1 - local, 3);
        item.hinge.rotation.x = THREE.MathUtils.lerp(-Math.PI / 2 + 0.04, 0, eased);
        item.hinge.scale.y = THREE.MathUtils.lerp(0.05, 1, eased);
      }
    };

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      // 1. Page-turn & kirigami fold/unfold choreography
      const turn = turnStateRef.current;
      const activeBundle = actBundles[turn.currentScene];

      if (turn.phase === "folding") {
        turn.progress = Math.min(1, turn.progress + dt * 2.5);
        applyFold(activeBundle, 1 - turn.progress);
        if (turn.progress >= 1) {
          activeBundle.root.visible = false;
          turn.phase = "turning";
          turn.progress = 0;
          turnPagePivot.visible = true;
          turnPageMat.map =
            turn.direction === 1
              ? pageTextures[turn.currentScene].right
              : pageTextures[turn.targetScene].right;
          turnPageMat.needsUpdate = true;
          if (turn.direction === 1) {
            rightPageMat.map = pageTextures[turn.targetScene].right;
            rightPageMat.needsUpdate = true;
          } else {
            leftPageMat.map = pageTextures[turn.targetScene].left;
            leftPageMat.needsUpdate = true;
          }
        }
      } else if (turn.phase === "turning") {
        turn.progress = Math.min(1, turn.progress + dt * 2.1);
        const smooth =
          turn.progress < 0.5
            ? 2 * turn.progress * turn.progress
            : 1 - Math.pow(-2 * turn.progress + 2, 2) / 2;
        turnPagePivot.rotation.z =
          turn.direction === 1
            ? smooth * Math.PI
            : (1 - smooth) * Math.PI;
        // Subtle lift at mid-turn so turning sheet never z-fights flat pages
        turnPagePivot.position.y = 0.22 + Math.sin(smooth * Math.PI) * 0.16;

        if (turn.progress >= 1) {
          turnPagePivot.visible = false;
          turn.currentScene = turn.targetScene;
          leftPageMat.map = pageTextures[turn.currentScene].left;
          rightPageMat.map = pageTextures[turn.currentScene].right;
          leftPageMat.needsUpdate = true;
          rightPageMat.needsUpdate = true;

          const nextBundle = actBundles[turn.currentScene];
          nextBundle.root.visible = true;
          applyFold(nextBundle, 0);
          turn.phase = "unfolding";
          turn.progress = 0;

          // Adjust subtle ambient warmth for Act mood (snowy blue-amber in Act III, starlit in Act II)
          const actMeta = getActById(turn.currentScene);
          backGlowLight.color.setHex(actMeta.candleColor);
          hemiLight.groundColor.setHex(actMeta.ambientTint);
          moteMat.color.setHex(
            turn.currentScene === "scene3" ? 0xdbe7ff : 0xffd78a
          );
        }
      } else if (turn.phase === "unfolding") {
        turn.progress = Math.min(1, turn.progress + dt * 1.65);
        applyFold(actBundles[turn.currentScene], turn.progress);
        if (turn.progress >= 1) {
          turn.phase = "idle";
          setIsTurning(false);
        }
      }

      // 2. Smooth pointer parallax & Zero-Clip Camera Framing
      smoothParallax.lerp(targetParallax, Math.min(1, dt * 4));
      const activeChar = activeCharRef.current;
      const isWide = container.clientWidth >= 1024;

      if (activeChar && activeChar.scene === turn.currentScene) {
        // Frame the active open-air arch & quote ribbon cleanly in the left 58% below the top title
        if (isWide) {
          desiredCamPos.set(
            activeChar.cameraPos[0] + 0.42 + smoothParallax.x * 0.12,
            activeChar.cameraPos[1] + 0.22 + smoothParallax.y * 0.08,
            activeChar.cameraPos[2] + 0.85
          );
          desiredLookAt.set(
            activeChar.cameraTarget[0] + 0.38,
            activeChar.cameraTarget[1] + 0.18,
            activeChar.cameraTarget[2]
          );
        } else {
          desiredCamPos.set(
            activeChar.worldPos[0] + smoothParallax.x * 0.1,
            activeChar.cameraPos[1] + 0.15,
            activeChar.cameraPos[2] + 0.4
          );
          desiredLookAt.set(
            activeChar.worldPos[0],
            activeChar.cameraTarget[1],
            activeChar.cameraTarget[2]
          );
        }
      } else {
        // Overview 3/4 framing matching reference composition
        const aspectBoost = camera.aspect < 1.35 ? 1.1 : 0;
        desiredCamPos.set(
          smoothParallax.x * 0.28,
          4.18 + smoothParallax.y * 0.12 + aspectBoost * 0.35,
          7.62 + aspectBoost
        );
        desiredLookAt.set(0, 1.04, 0.08);
      }

      const camLerp = Math.min(1, dt * 3.6);
      camera.position.lerp(desiredCamPos, camLerp);
      currentLookAt.lerp(desiredLookAt, camLerp);
      camera.lookAt(currentLookAt);

      // 3. Candlelight flicker & hover/active highlight glow
      const liveBundle = actBundles[turn.currentScene];
      for (const fl of liveBundle.flickerLights) {
        fl.light.intensity =
          fl.baseIntensity +
          Math.sin(elapsed * 5.2 + fl.phase) * 0.24 +
          Math.sin(elapsed * 11.7 + fl.phase * 1.7) * 0.12;
      }

      let highlightedChar: CharacterNode | null = null;
      for (const c of liveBundle.characters) {
        const isHovered = hoveredIdRef.current === c.encounter.id;
        const isActive = activeChar?.id === c.encounter.id;
        if (isHovered || isActive) {
          highlightedChar = c;
        }
        const targetEmissive = isActive ? 0.56 : isHovered ? 0.46 : 0.2;
        c.material.emissiveIntensity = THREE.MathUtils.lerp(
          c.material.emissiveIntensity,
          targetEmissive,
          Math.min(1, dt * 8)
        );
        const targetLift = isActive || isHovered ? 0.07 : 0;
        c.hinge.position.y = THREE.MathUtils.lerp(
          c.hinge.position.y,
          c.baseY + targetLift,
          Math.min(1, dt * 8)
        );
      }

      if (highlightedChar && turn.phase === "idle") {
        focusSpot.position.lerp(
          new THREE.Vector3(
            highlightedChar.encounter.worldPos[0],
            highlightedChar.encounter.worldPos[1] + 0.55,
            highlightedChar.encounter.worldPos[2] + 0.95
          ),
          Math.min(1, dt * 6)
        );
        focusSpot.intensity = THREE.MathUtils.lerp(
          focusSpot.intensity,
          3.4,
          Math.min(1, dt * 6)
        );
      } else {
        focusSpot.intensity = THREE.MathUtils.lerp(
          focusSpot.intensity,
          0,
          Math.min(1, dt * 5)
        );
      }

      // 4. Single disciplined glowing golden quote arc ONLY while conversing
      const showRibbon =
        !!activeChar &&
        activeChar.scene === turn.currentScene &&
        turn.phase === "idle";
      ribbonOpacity = THREE.MathUtils.lerp(
        ribbonOpacity,
        showRibbon ? 0.92 : 0,
        Math.min(1, dt * 4)
      );
      ribbonMat.opacity = ribbonOpacity;
      ribbonGroup.visible = ribbonOpacity > 0.02;

      if (activeChar && ribbonGroup.visible) {
        // Position quote ribbon neatly above the arch while staying clear of the top-left masthead
        const clampedX = THREE.MathUtils.clamp(activeChar.ribbonPos[0] + 0.25, -1.55, 2.05);
        const clampedY = THREE.MathUtils.clamp(
          activeChar.ribbonPos[1] - 0.36 + Math.sin(elapsed * 1.1) * 0.03,
          2.38,
          2.76
        );
        const clampedZ = THREE.MathUtils.clamp(activeChar.ribbonPos[2], -0.45, 0.45);
        ribbonGroup.position.lerp(
          new THREE.Vector3(clampedX, clampedY, clampedZ),
          Math.min(1, dt * 5)
        );
      }

      // 5. Gentle floating candlelight dust motes
      const mPos = moteGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < moteCount; i++) {
        let my = mPos.getY(i) + moteSpeeds[i] * dt;
        if (my > 3.6) my = 0.35;
        const mx = mPos.getX(i) + Math.sin(elapsed * 0.5 + i) * 0.002;
        mPos.setXY(i, mx, my);
      }
      mPos.needsUpdate = true;

      // 6. Render WebGL frame
      renderer.render(threeScene, camera);

      // 7. Project crisp HTML character nameplates at 60fps via direct DOM refs
      const width = container.clientWidth;
      const height = container.clientHeight;
      for (const c of liveBundle.characters) {
        const el = labelRefs.current[c.encounter.id];
        if (!el) continue;

        if (turn.phase !== "idle" || (activeChar && activeChar.id !== c.encounter.id)) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          continue;
        }

        projVec.set(
          c.encounter.labelPos[0],
          c.encounter.labelPos[1],
          c.encounter.labelPos[2]
        );
        projVec.project(camera);

        const sx = (projVec.x * 0.5 + 0.5) * width;
        const sy = (-projVec.y * 0.5 + 0.5) * height;
        const isOnScreen =
          projVec.z < 1 &&
          sx > 56 &&
          sx < width - (activeChar && isWide ? 430 : 56) &&
          sy > 84 &&
          sy < height - 96;

        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = isOnScreen ? "1" : "0";
        el.style.pointerEvents = isOnScreen ? "auto" : "none";
      }
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("click", handleClick);
      ribbonRebuildRef.current = null;
      if (dynamicRibbonTex) dynamicRibbonTex.dispose();
      disposableTextures.forEach((t) => t.dispose());
      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const visibleCharacters = getCharactersForScene(scene);

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      {/* Full-viewport 3D Kirigami Open Book Stage */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Warm subtle cinematic vignette framing edges without muddying the book */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10"
        style={{
          background:
            "radial-gradient(ellipse at 50% 52%, transparent 56%, rgba(12, 7, 4, 0.56) 100%)",
        }}
      />

      {/* Crisp Projected Character Nameplates directly over each figure on the open book */}
      <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
        {visibleCharacters.map((char) => {
          const isSelected = activeCharacter?.id === char.id;
          const isHovered = hoveredId === char.id;
          return (
            <button
              key={char.id}
              type="button"
              data-character-plate="true"
              ref={(node) => {
                labelRefs.current[char.id] = node;
              }}
              onMouseEnter={() => {
                hoveredIdRef.current = char.id;
                setHoveredId(char.id);
              }}
              onMouseLeave={() => {
                hoveredIdRef.current = null;
                setHoveredId(null);
              }}
              onClick={() => onSelectCharacter(char)}
              disabled={isTurning}
              className={`group absolute left-0 top-0 flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-left transition-[opacity,background-color,border-color,box-shadow] duration-200 cursor-pointer ${
                isSelected
                  ? "border-[#f3cb77] bg-[#24160c]/95 text-[#fff4d6] shadow-[0_0_24px_rgba(243,195,94,0.52)]"
                  : isHovered
                  ? "border-[#e7bc66] bg-[#1e120a]/95 text-[#fff1cc] shadow-[0_0_20px_rgba(232,179,78,0.45)]"
                  : "border-[#c79a4b]/60 bg-[#170f09]/85 text-[#f4e2bc] shadow-[0_4px_16px_rgba(0,0,0,0.65)] backdrop-blur-sm hover:border-[#ebd69d]"
              }`}
              style={{ opacity: 0, willChange: "transform, opacity" }}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full transition-transform duration-200 ${
                  isSelected || isHovered
                    ? "scale-125 bg-[#ffd980] shadow-[0_0_8px_#ffd980]"
                    : "animate-pulse bg-[#e6ae4e]"
                }`}
              />
              <span className="font-serif text-[13.5px] font-medium tracking-[0.01em] whitespace-nowrap">
                {char.pageLabel}
              </span>
              <span
                className={`text-[11px] font-sans uppercase tracking-[0.08em] text-[#f3ca74] transition-all duration-200 ${
                  isHovered || isSelected
                    ? "ml-0.5 max-w-[70px] opacity-100"
                    : "max-w-0 overflow-hidden opacity-0"
                }`}
              >
                Speak →
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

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
  createBookSpineTexture,
  createCameoPortraitTexture,
  createCandleFlameTexture,
  createCourthouseColonnadeTexture,
  createCourtroomBackdropTexture,
  createFiligreeCarriageTexture,
  createFrontBookCoverTexture,
  createGarretArchTexture,
  createLeatherCoverTexture,
  createMetropolisTavernArchTexture,
  createMokroeBackdropTexture,
  createMokroePavilionArchTexture,
  createMonasteryArchTexture,
  createOnionDomeSkylineTexture,
  createParlorMirrorArchTexture,
  createSoftMoteTexture,
  createStackedPagesEdgeTexture,
  createStarlitGardenArchTexture,
  createStreetlampTexture,
  createStudyBackdropTexture,
  createTavernBackdropTexture,
  createWalnutDeskTexture,
} from "@/lib/kirigamiTextures";

export interface RibbonQuoteData {
  quote: string;
  attribution: string;
}

interface KirigamiBookCanvasProps {
  isBookOpen: boolean;
  onOpenBook: () => void;
  scene: SceneId;
  activeCharacter: CharacterEncounter | null;
  onSelectCharacter: (encounter: CharacterEncounter) => void;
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
  flickerLights: {
    light: THREE.PointLight;
    flame?: THREE.Sprite;
    baseIntensity: number;
    baseFlameScale?: number;
    phase: number;
  }[];
}

// Wall-clock page-turn & book-opening choreography durations (framerate-independent)
const FOLD_MS = 260;
const TURN_MS = 340;
const UNFOLD_MS = 380;
const BOOK_OPEN_MS = 1350;
const BOOK_CLOSE_MS = 900;

function createCurvedPageGeometry(
  width: number,
  depth: number,
  side: "left" | "right"
): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(width, depth, 32, 12);
  geom.rotateX(-Math.PI / 2);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    // Normalize u in [0, 1] from spine crease (0) to outer page fore-edge (1)
    const u =
      side === "left"
        ? (width / 2 - x) / width
        : (x + width / 2) / width;
    // Smooth natural book-page arch dipping cleanly into a shared V-gutter at u = 0
    const arch = Math.sin(u * Math.PI) * 0.23 - Math.exp(-u * 6.5) * 0.085;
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
    roughness: opts?.roughness ?? 0.78,
    metalness: 0.05,
    emissive: new THREE.Color(opts?.emissive ?? 0x3a210c),
    emissiveIntensity: opts?.emissiveIntensity ?? 0.14,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Notched-V-tail crimson silk bookmark ribbon shape
function createNotchedRibbonGeometry(width: number, length: number): THREE.ShapeGeometry {
  const hw = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, -length);
  shape.lineTo(0, -length + width * 0.72);
  shape.lineTo(-hw, -length);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

// Estimate page surface height at a given world X so every set-piece seats flush on the curved page
function pageSurfaceY(worldX: number): number {
  const u = Math.min(1, Math.abs(worldX) / 4.28);
  return 0.19 + Math.sin(u * Math.PI) * 0.23 - Math.exp(-u * 6.5) * 0.085;
}

export default function KirigamiBookCanvas({
  isBookOpen,
  onOpenBook,
  scene,
  activeCharacter,
  onSelectCharacter,
}: KirigamiBookCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isTurning, setIsTurning] = useState(false);

  // Refs synced with latest React props so the animation loop never tears down WebGL
  const sceneRef = useRef<SceneId>(scene);
  const isBookOpenRef = useRef<boolean>(isBookOpen);
  const bookOpenAnimRef = useRef<{
    from: number;
    to: number;
    value: number;
    startMs: number;
    durationMs: number;
  }>({
    from: isBookOpen ? 1 : 0,
    to: isBookOpen ? 1 : 0,
    value: isBookOpen ? 1 : 0,
    startMs: 0,
    durationMs: BOOK_OPEN_MS,
  });
  const hoveredBookRef = useRef<boolean>(false);
  const activeCharRef = useRef<CharacterEncounter | null>(activeCharacter);
  const hoveredIdRef = useRef<string | null>(null);
  const onSelectRef = useRef(onSelectCharacter);
  const onOpenBookRef = useRef(onOpenBook);

  const turnStateRef = useRef<{
    currentScene: SceneId;
    targetScene: SceneId;
    phase: "idle" | "folding" | "turning" | "unfolding";
    progress: number;
    phaseStartMs: number;
    direction: 1 | -1;
  }>({
    currentScene: scene,
    targetScene: scene,
    phase: "idle",
    progress: 1,
    phaseStartMs: 0,
    direction: 1,
  });

  useEffect(() => {
    onSelectRef.current = onSelectCharacter;
  }, [onSelectCharacter]);

  useEffect(() => {
    onOpenBookRef.current = onOpenBook;
  }, [onOpenBook]);

  useEffect(() => {
    if (isBookOpenRef.current !== isBookOpen) {
      isBookOpenRef.current = isBookOpen;
      const anim = bookOpenAnimRef.current;
      anim.from = anim.value;
      anim.to = isBookOpen ? 1 : 0;
      anim.startMs = performance.now();
      anim.durationMs = isBookOpen ? BOOK_OPEN_MS : BOOK_CLOSE_MS;
      if (!isBookOpen) {
        hoveredIdRef.current = null;
      }
    }
  }, [isBookOpen]);

  useEffect(() => {
    activeCharRef.current = activeCharacter;
  }, [activeCharacter]);

  useEffect(() => {
    hoveredIdRef.current = hoveredId;
  }, [hoveredId]);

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
        phaseStartMs: performance.now(),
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
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    const threeScene = new THREE.Scene();
    threeScene.background = new THREE.Color(0x160e09);
    threeScene.fog = new THREE.FogExp2(0x19100a, 0.028);

    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      60
    );
    if (isBookOpenRef.current) {
      camera.position.set(0, 4.15, 7.65);
    } else {
      camera.position.set(0.36, 5.55, 7.15);
    }
    const currentLookAt = new THREE.Vector3(
      0,
      isBookOpenRef.current ? 1.04 : 0.02,
      isBookOpenRef.current ? 0.08 : 0.36
    );
    camera.lookAt(currentLookAt);

    // ── Warm Museum Candlelight Rig ───────────────────────────────────────
    // A shadowless fill stands in for a HemisphereLight, which since three r188 also adds a
    // specular sheen that washes out the dark leather and wood.
    const fillLight = new THREE.DirectionalLight(0xffe6bd, 0.71);
    fillLight.position.set(0, 1, 0.5);
    threeScene.add(fillLight);

    const keyLight = new THREE.DirectionalLight(0xffd79e, 1.32);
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

    // Warm golden backlight shining THROUGH the hand-cut Russian vytynanka paper cutouts
    const backGlowLight = new THREE.PointLight(0xffa947, 5.0, 13, 1.5);
    backGlowLight.position.set(0, 2.2, -2.55);
    threeScene.add(backGlowLight);

    // Soft hover / focus spotlight that glides smoothly to whichever character is hovered or active
    const focusSpot = new THREE.PointLight(0xffcb74, 0, 5.5, 1.7);
    focusSpot.position.set(0, 2.1, 1.2);
    threeScene.add(focusSpot);

    // ── Warm Candlelit Study Backdrop (Eliminates Flat Pitch-Black Void & Horizon Seam) ──
    const studyBackTex = trackTex(createStudyBackdropTexture());
    const studyBackGeom = new THREE.CylinderGeometry(
      14.5,
      14.5,
      10.5,
      36,
      1,
      true,
      Math.PI * 0.65,
      Math.PI * 0.7
    );
    disposableGeometries.push(studyBackGeom);
    const studyBackMat = new THREE.MeshBasicMaterial({
      map: studyBackTex,
      side: THREE.BackSide,
      fog: false,
    });
    disposableMaterials.push(studyBackMat);
    const studyBackdrop = new THREE.Mesh(studyBackGeom, studyBackMat);
    studyBackdrop.position.set(0, 4.3, 4.8);
    threeScene.add(studyBackdrop);

    // ── Dark Walnut Library Desk with Inlaid Blotter ──────────────────────
    const deskTex = trackTex(createWalnutDeskTexture());
    const deskGeom = new THREE.PlaneGeometry(30, 22);
    disposableGeometries.push(deskGeom);
    const deskMat = new THREE.MeshStandardMaterial({
      map: deskTex,
      roughness: 0.66,
      metalness: 0.06,
    });
    disposableMaterials.push(deskMat);
    const deskMesh = new THREE.Mesh(deskGeom, deskMat);
    deskMesh.rotation.x = -Math.PI / 2;
    deskMesh.position.y = -0.14;
    deskMesh.receiveShadow = true;
    threeScene.add(deskMesh);

    // ── Antique Leather-Bound Open Folio with Seamless Spine & Striated Page Blocks ──
    const bookGroup = new THREE.Group();
    threeScene.add(bookGroup);

    const leatherTex = trackTex(createLeatherCoverTexture());
    const frontCoverTex = trackTex(createFrontBookCoverTexture());
    const spineTex = trackTex(createBookSpineTexture());

    const leatherMat = new THREE.MeshStandardMaterial({
      map: leatherTex,
      roughness: 0.76,
      metalness: 0.1,
    });
    const frontCoverTopMat = new THREE.MeshStandardMaterial({
      map: frontCoverTex,
      roughness: 0.56,
      metalness: 0.2,
    });
    const closedSpineMat = new THREE.MeshStandardMaterial({
      map: spineTex,
      roughness: 0.62,
      metalness: 0.18,
    });
    const coverBrassMat = new THREE.MeshStandardMaterial({
      color: 0xc99c4c,
      roughness: 0.36,
      metalness: 0.78,
    });
    disposableMaterials.push(leatherMat, frontCoverTopMat, closedSpineMat, coverBrassMat);

    // Hinged Front Cover (becomes the open left cover once swung 180 deg around the spine!)
    const coverGeom = new THREE.BoxGeometry(4.56, 0.12, 5.64);
    const cornerCapGeom = new THREE.BoxGeometry(0.42, 0.138, 0.42);
    disposableGeometries.push(coverGeom, cornerCapGeom);

    const frontCoverPivot = new THREE.Group();
    frontCoverPivot.position.set(0, 0.46, 0);
    bookGroup.add(frontCoverPivot);

    const frontCoverMats = [
      leatherMat,
      leatherMat,
      frontCoverTopMat, // +Y face: Gold-tooled "THE BROTHERS KARAMAZOV" front cover when closed
      leatherMat,       // -Y face: Becomes upward-facing open left leather cover once rotated PI
      leatherMat,
      leatherMat,
    ];
    const frontCoverMesh = new THREE.Mesh(coverGeom, frontCoverMats);
    frontCoverMesh.position.set(2.3, 0, 0);
    frontCoverMesh.castShadow = true;
    frontCoverMesh.receiveShadow = true;
    frontCoverMesh.userData = { isClosedBook: true };
    frontCoverPivot.add(frontCoverMesh);

    // Antique brass corner protectors on the fore-edge corners of the front cover
    const topRightCorner = new THREE.Mesh(cornerCapGeom, coverBrassMat);
    topRightCorner.position.set(4.4, 0.002, -2.64);
    topRightCorner.userData = { isClosedBook: true };
    const bottomRightCorner = new THREE.Mesh(cornerCapGeom, coverBrassMat);
    bottomRightCorner.position.set(4.4, 0.002, 2.64);
    bottomRightCorner.userData = { isClosedBook: true };
    frontCoverPivot.add(topRightCorner, bottomRightCorner);

    // Back (Right) embossed Morocco leather cover resting on the walnut desk
    const rightCover = new THREE.Mesh(coverGeom, leatherMat);
    rightCover.position.set(2.3, -0.06, 0);
    rightCover.castShadow = true;
    rightCover.receiveShadow = true;
    rightCover.userData = { isClosedBook: true };
    bookGroup.add(rightCover);

    // Thick rounded antique leather spine with raised gilt bands (visible while book is closed/opening)
    const closedSpineGeom = new THREE.CylinderGeometry(
      0.3,
      0.3,
      5.66,
      20,
      1,
      false,
      Math.PI,
      Math.PI
    );
    closedSpineGeom.rotateX(Math.PI / 2);
    disposableGeometries.push(closedSpineGeom);
    const closedSpineMesh = new THREE.Mesh(closedSpineGeom, closedSpineMat);
    closedSpineMesh.position.set(0.02, 0.2, 0);
    closedSpineMesh.castShadow = true;
    closedSpineMesh.receiveShadow = true;
    closedSpineMesh.userData = { isClosedBook: true };
    bookGroup.add(closedSpineMesh);

    // Recessed open-book leather spine cradle seated strictly beneath the seamless V-gutter
    const spineGeom = new THREE.CylinderGeometry(
      0.18,
      0.18,
      5.64,
      16,
      1,
      false,
      Math.PI / 2,
      Math.PI
    );
    spineGeom.rotateX(Math.PI / 2);
    disposableGeometries.push(spineGeom);
    const spineMesh = new THREE.Mesh(spineGeom, leatherMat);
    spineMesh.position.set(0, -0.08, 0);
    bookGroup.add(spineMesh);

    // Finely striated stacked parchment blocks underneath the curved top spread
    const stackedEdgeTex = trackTex(createStackedPagesEdgeTexture());
    const blockGeom = new THREE.BoxGeometry(4.26, 0.2, 5.24);
    disposableGeometries.push(blockGeom);
    const pageEdgeMat = new THREE.MeshStandardMaterial({
      map: stackedEdgeTex,
      roughness: 0.72,
      metalness: 0.08,
    });
    const pageTopUnderMat = new THREE.MeshStandardMaterial({
      color: 0xdcc090,
      roughness: 0.85,
      metalness: 0.02,
    });
    disposableMaterials.push(pageEdgeMat, pageTopUnderMat);
    const blockMats = [
      pageEdgeMat,
      pageEdgeMat,
      pageTopUnderMat,
      pageTopUnderMat,
      pageEdgeMat,
      pageEdgeMat,
    ];

    const leftBlock = new THREE.Mesh(blockGeom, blockMats);
    leftBlock.position.set(-2.14, 0.06, 0);
    leftBlock.castShadow = true;
    leftBlock.receiveShadow = true;
    bookGroup.add(leftBlock);

    const rightBlock = new THREE.Mesh(blockGeom, blockMats);
    rightBlock.position.set(2.14, 0.06, 0);
    rightBlock.castShadow = true;
    rightBlock.receiveShadow = true;
    rightBlock.userData = { isClosedBook: true };
    bookGroup.add(rightBlock);

    const closedBookHitTargets: THREE.Object3D[] = [
      frontCoverMesh,
      topRightCorner,
      bottomRightCorner,
      rightCover,
      rightBlock,
      closedSpineMesh,
    ];

    // Notched-V-tail crimson silk bookmark ribbon draped over the front gutter onto the desk
    const ribbonBookmarkGeom = createNotchedRibbonGeometry(0.19, 1.48);
    disposableGeometries.push(ribbonBookmarkGeom);
    const ribbonBookmarkMat = new THREE.MeshStandardMaterial({
      color: 0x7a1b16,
      roughness: 0.62,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    disposableMaterials.push(ribbonBookmarkMat);
    const ribbonBookmark = new THREE.Mesh(ribbonBookmarkGeom, ribbonBookmarkMat);
    ribbonBookmark.rotation.x = -Math.PI / 2 + 0.14;
    ribbonBookmark.position.set(0, 0.12, 2.38);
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

    // Pages meet FLUSH at x = 0 with a realistic continuous V-dip crease (zero gap!)
    const leftPageGeom = createCurvedPageGeometry(4.28, 5.2, "left");
    const rightPageGeom = createCurvedPageGeometry(4.28, 5.2, "right");
    disposableGeometries.push(leftPageGeom, rightPageGeom);

    const leftPageMat = new THREE.MeshStandardMaterial({
      map: pageTextures[sceneRef.current].left,
      roughness: 0.88,
      metalness: 0.01,
    });
    const rightPageMat = new THREE.MeshStandardMaterial({
      map: pageTextures[sceneRef.current].right,
      roughness: 0.88,
      metalness: 0.01,
    });
    disposableMaterials.push(leftPageMat, rightPageMat);

    const leftPageMesh = new THREE.Mesh(leftPageGeom, leftPageMat);
    leftPageMesh.position.set(-2.13, 0.19, 0);
    leftPageMesh.receiveShadow = true;
    bookGroup.add(leftPageMesh);

    const rightPageMesh = new THREE.Mesh(rightPageGeom, rightPageMat);
    rightPageMesh.position.set(2.13, 0.19, 0);
    rightPageMesh.receiveShadow = true;
    bookGroup.add(rightPageMesh);

    // Physical 3D turning parchment page hinged cleanly along central spine (x = 0)
    const turnPagePivot = new THREE.Group();
    turnPagePivot.position.set(0, 0.21, 0);
    turnPagePivot.visible = false;
    bookGroup.add(turnPagePivot);

    const turnPageGeom = new THREE.PlaneGeometry(4.26, 5.18, 16, 4);
    turnPageGeom.rotateX(-Math.PI / 2);
    turnPageGeom.translate(2.13, 0, 0);
    disposableGeometries.push(turnPageGeom);
    const turnPageMat = new THREE.MeshStandardMaterial({
      map: pageTextures.scene1.right,
      roughness: 0.84,
      side: THREE.DoubleSide,
    });
    disposableMaterials.push(turnPageMat);
    const turnPageMesh = new THREE.Mesh(turnPageGeom, turnPageMat);
    turnPagePivot.add(turnPageMesh);

    // ── Shared Handcrafted Kirigami Textures ──────────────────────────────
    const texMonasteryArch = trackTex(createMonasteryArchTexture());
    const texOnionSkyline = trackTex(createOnionDomeSkylineTexture());
    const texBirchWarm = trackTex(createBirchTreeLayerTexture(false));
    const texBirchSnow = trackTex(createBirchTreeLayerTexture(true));
    const texCarriage = trackTex(createFiligreeCarriageTexture());
    const texTavernArch = trackTex(createMetropolisTavernArchTexture());
    const texTavernBack = trackTex(createTavernBackdropTexture());
    const texMokroeBack = trackTex(createMokroeBackdropTexture());
    const texCourtBack = trackTex(createCourtroomBackdropTexture());
    const texGardenArch = trackTex(createStarlitGardenArchTexture());
    const texMokroeArch = trackTex(createMokroePavilionArchTexture());
    const texGarretArch = trackTex(createGarretArchTexture());
    const texStreetlamp = trackTex(createStreetlampTexture());
    const texParlorArch = trackTex(createParlorMirrorArchTexture());
    const texCourtColonnade = trackTex(createCourthouseColonnadeTexture());
    const texCandleFlame = trackTex(createCandleFlameTexture());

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

    // Helper: add a hand-tinted mezzotint cameo portrait standee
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
        roughness: 0.68,
        metalness: 0.06,
        emissive: new THREE.Color(0x4b2c12),
        emissiveIntensity: 0.18,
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

    // Shared materials for slender ivory beeswax taper candles (replaces white-egg SphereGeometry!)
    const tarnishedBrassMat = new THREE.MeshStandardMaterial({
      color: 0xb6873b,
      roughness: 0.44,
      metalness: 0.68,
    });
    const beeswaxMat = new THREE.MeshStandardMaterial({
      color: 0xf4e3be,
      roughness: 0.78,
      metalness: 0.02,
      emissive: new THREE.Color(0x6e4318),
      emissiveIntensity: 0.22,
    });
    const candleFlameSpriteMat = new THREE.SpriteMaterial({
      map: texCandleFlame,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposableMaterials.push(tarnishedBrassMat, beeswaxMat, candleFlameSpriteMat);

    const createBeeswaxCandleProp = (
      bundle: ActSceneBundle,
      scale = 1,
      lightColor = 0xffb347,
      lightIntensity = 2.6
    ): THREE.Group => {
      const prop = new THREE.Group();

      // Tarnished brass saucer & candle cup
      const saucerGeom = new THREE.CylinderGeometry(
        0.105 * scale,
        0.078 * scale,
        0.028 * scale,
        14
      );
      const cupGeom = new THREE.CylinderGeometry(
        0.044 * scale,
        0.036 * scale,
        0.045 * scale,
        12
      );
      // Slender ivory beeswax taper + slight melted wax rim
      const taperGeom = new THREE.CylinderGeometry(
        0.026 * scale,
        0.031 * scale,
        0.22 * scale,
        10
      );
      const dripGeom = new THREE.TorusGeometry(0.028 * scale, 0.008 * scale, 6, 12);
      dripGeom.rotateX(Math.PI / 2);
      disposableGeometries.push(saucerGeom, cupGeom, taperGeom, dripGeom);

      const saucer = new THREE.Mesh(saucerGeom, tarnishedBrassMat);
      saucer.position.y = 0.014 * scale;
      const cup = new THREE.Mesh(cupGeom, tarnishedBrassMat);
      cup.position.y = 0.045 * scale;
      const taper = new THREE.Mesh(taperGeom, beeswaxMat);
      taper.position.y = 0.165 * scale;
      const drip = new THREE.Mesh(dripGeom, beeswaxMat);
      drip.position.y = 0.268 * scale;

      // Delicate billboarded teardrop flame sprite
      const flame = new THREE.Sprite(candleFlameSpriteMat);
      const flameW = 0.14 * scale;
      const flameH = 0.24 * scale;
      flame.scale.set(flameW, flameH, 1);
      flame.position.y = 0.345 * scale;

      const light = new THREE.PointLight(lightColor, lightIntensity, 4.2, 1.8);
      light.position.set(0, 0.38 * scale, 0.08);
      bundle.flickerLights.push({
        light,
        flame,
        baseIntensity: lightIntensity,
        baseFlameScale: scale,
        phase: Math.random() * Math.PI * 2,
      });

      prop.add(saucer, cup, taper, drip, flame, light);
      return prop;
    };

    // ── Build All 4 Canonical Act Kirigami Pop-Up Sets ────────────────────
    const actBundles: Record<SceneId, ActSceneBundle> = {
      scene1: { root: new THREE.Group(), hinges: [], characters: [], flickerLights: [] },
      scene2: { root: new THREE.Group(), hinges: [], characters: [], flickerLights: [] },
      scene3: { root: new THREE.Group(), hinges: [], characters: [], flickerLights: [] },
      scene4: { root: new THREE.Group(), hinges: [], characters: [], flickerLights: [] },
    };

    // --- ACT I: Monastery Arch & De-Stacked Carriage (Left) + Shared Metropolis Tavern (Right) ---
    {
      const b = actBundles.scene1;
      const chars = getCharactersForScene("scene1");
      const zossima = chars.find((c) => c.character === "Father Zossima")!;
      const fyodor = chars.find((c) => c.character === "Fyodor")!;
      const ivan = chars.find((c) => c.character === "Ivan-roleplay")!;
      const alyosha = chars.find((c) => c.character === "Alyosha-roleplay")!;

      // Left page layered kirigami: Onion-dome skyline -> Weeping Birches -> Zossima + Beeswax Candle -> Monastery Arch -> De-Stacked Carriage & Fyodor
      addHingedLayer(b, createKirigamiSheet(texOnionSkyline, 2.95, 2.85), -2.05, -1.35, 0.0, 0.06);
      addHingedLayer(b, createKirigamiSheet(texBirchWarm, 1.78, 2.38), -3.52, -0.45, 0.06, 0.14);
      addHingedLayer(b, createKirigamiSheet(texBirchWarm, 1.38, 1.98), -0.78, -0.82, 0.08, -0.1);

      addCameoStandee(b, zossima, 1.04, 1.28, 0.14, 0.08);
      addHingedLayer(b, createBeeswaxCandleProp(b, 0.9, 0xffbe63, 2.5), -1.62, -0.22, 0.16);

      addHingedLayer(b, createKirigamiSheet(texMonasteryArch, 2.65, 2.52), -2.18, 0.12, 0.2, 0.08);

      // De-stacked foreground: Carriage sits fore-left (-2.72) and Fyodor stands cleanly to its right (-1.18),
      // leaving Father Zossima inside the Monastery Arch 100% unobstructed!
      addHingedLayer(b, createKirigamiSheet(texCarriage, 1.88, 0.94), -2.72, 1.26, 0.28, 0.08);
      addCameoStandee(b, fyodor, 0.84, 1.02, 0.32, 0.12);

      // Right page: Shared open-air Metropolis Tavern Archway with bespoke leaded-window backdrop
      addHingedLayer(
        b,
        createKirigamiSheet(texTavernBack, 2.75, 1.95, {
          emissive: 0x8f4d14,
          emissiveIntensity: 0.38,
          alphaTest: 0.2,
        }),
        2.06,
        -0.82,
        0.05,
        -0.06
      );

      // Low-profile slender carved tavern table (y = 0.34) sitting cleanly BELOW Ivan & Alyosha's portraits!
      const tableGroup = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({
        color: 0x452512,
        roughness: 0.72,
      });
      const teaGlassMat = new THREE.MeshStandardMaterial({
        color: 0xd46b24,
        emissive: 0x6e2708,
        emissiveIntensity: 0.36,
        roughness: 0.22,
        metalness: 0.12,
      });
      disposableMaterials.push(woodMat, teaGlassMat);

      const topGeom = new THREE.CylinderGeometry(0.42, 0.4, 0.04, 20);
      const legGeom = new THREE.CylinderGeometry(0.042, 0.095, 0.32, 12);
      const teaGeom = new THREE.CylinderGeometry(0.036, 0.032, 0.088, 10);
      const samovarGeom = new THREE.CylinderGeometry(0.055, 0.065, 0.16, 12);
      disposableGeometries.push(topGeom, legGeom, teaGeom, samovarGeom);

      const tableTop = new THREE.Mesh(topGeom, woodMat);
      tableTop.position.y = 0.32;
      tableTop.castShadow = true;
      const tableLeg = new THREE.Mesh(legGeom, woodMat);
      tableLeg.position.y = 0.16;

      const tavernCandle = createBeeswaxCandleProp(b, 0.88, 0xffb347, 3.6);
      tavernCandle.position.set(0, 0.34, 0.04);

      const samovar = new THREE.Mesh(samovarGeom, tarnishedBrassMat);
      samovar.position.set(0, 0.42, -0.14);

      const teaLeft = new THREE.Mesh(teaGeom, teaGlassMat);
      teaLeft.position.set(-0.2, 0.38, 0.08);
      const teaRight = new THREE.Mesh(teaGeom, teaGlassMat);
      teaRight.position.set(0.2, 0.38, 0.08);

      tableGroup.add(tableTop, tableLeg, tavernCandle, samovar, teaLeft, teaRight);
      addHingedLayer(b, tableGroup, 2.06, 0.32, 0.16);

      // Ivan (left seat) & Alyosha (right seat) framing the low tea table cleanly
      addCameoStandee(b, ivan, 0.96, 1.18, 0.2, 0.14);
      addCameoStandee(b, alyosha, 0.96, 1.18, 0.22, -0.16);

      // Carved open-air Metropolis Tavern proscenium arch
      addHingedLayer(b, createKirigamiSheet(texTavernArch, 3.05, 2.28), 2.06, 0.72, 0.26, -0.04);
    }

    // --- ACT II: Starlit Monastery Garden Arch (Left) + Shared Mokroe Banquet Pavilion (Right) ---
    {
      const b = actBundles.scene2;
      const chars = getCharactersForScene("scene2");
      const alyosha = chars.find((c) => c.character === "Alyosha")!;
      const grushenka = chars.find((c) => c.character === "Grushenka")!;
      const dmitry = chars.find((c) => c.character === "Dmitry")!;

      // Left page: Starlit garden weeping birches + Alyosha + garden taper + Starlit Arch
      addHingedLayer(b, createKirigamiSheet(texBirchWarm, 1.85, 2.4), -3.35, -0.68, 0.04, 0.14);
      addHingedLayer(b, createKirigamiSheet(texBirchWarm, 1.55, 2.1), -0.95, -0.82, 0.06, -0.12);
      addCameoStandee(b, alyosha, 1.04, 1.26, 0.15, 0.06);
      addHingedLayer(b, createBeeswaxCandleProp(b, 0.9, 0xffca7a, 2.8), -1.55, 0.45, 0.18);
      addHingedLayer(b, createKirigamiSheet(texGardenArch, 2.62, 2.48), -2.1, 0.62, 0.24, 0.06);

      // Right page: Bespoke Mokroe starlit veranda backdrop + Grushenka & Dmitry + Mokroe Pavilion Arch
      addHingedLayer(
        b,
        createKirigamiSheet(texMokroeBack, 2.85, 2.0, {
          emissive: 0x6b3a16,
          emissiveIntensity: 0.4,
          alphaTest: 0.2,
        }),
        2.12,
        -0.78,
        0.06,
        -0.05
      );
      addCameoStandee(b, grushenka, 0.98, 1.2, 0.18, 0.08);
      addCameoStandee(b, dmitry, 0.98, 1.2, 0.2, -0.08);
      addHingedLayer(b, createBeeswaxCandleProp(b, 0.95, 0xffad42, 3.4), 2.12, 0.26, 0.16);
      addHingedLayer(b, createKirigamiSheet(texMokroeArch, 3.12, 2.34), 2.12, 0.72, 0.26, -0.04);
    }

    // --- ACT III: Garret Arch (Left) + Lone Snowy Streetlamp (Center) + Parlor Mirror Arch (Right) ---
    {
      const b = actBundles.scene3;
      const chars = getCharactersForScene("scene3");
      const smerdyakov = chars.find((c) => c.character === "Smerdyakov")!;
      const ivan = chars.find((c) => c.character === "Ivan")!;
      const devil = chars.find((c) => c.character === "Ivan's Devil")!;

      addHingedLayer(b, createKirigamiSheet(texBirchSnow, 1.7, 2.35), -3.45, -0.75, 0.04, 0.12);
      addCameoStandee(b, smerdyakov, 0.98, 1.2, 0.14, 0.1);
      addHingedLayer(b, createBeeswaxCandleProp(b, 0.78, 0xffba6b, 2.2), -2.02, 0.12, 0.16);
      addHingedLayer(b, createKirigamiSheet(texGarretArch, 2.25, 2.25), -2.42, 0.48, 0.22, 0.12);

      // Center open-air lane: Snow-laden birch + Lone Wrought-Iron Streetlamp + Ivan
      addHingedLayer(b, createKirigamiSheet(texBirchSnow, 1.5, 2.15), -0.35, -1.05, 0.06, 0.04);
      addHingedLayer(
        b,
        createKirigamiSheet(texStreetlamp, 1.12, 2.12, { alphaTest: 0.22 }),
        -0.46,
        0.52,
        0.18,
        0.02
      );
      const lampLight = new THREE.PointLight(0xffbe63, 3.2, 4.6, 1.7);
      lampLight.position.set(-0.44, 1.85, 0.65);
      b.root.add(lampLight);
      b.flickerLights.push({ light: lampLight, baseIntensity: 3.2, phase: 1.4 });
      addCameoStandee(b, ivan, 0.96, 1.18, 0.24, 0.0);

      // Right page: Parlor Mirror Arch + beeswax candle + Ivan's Devil
      addCameoStandee(b, devil, 0.98, 1.2, 0.18, -0.1);
      addHingedLayer(b, createBeeswaxCandleProp(b, 0.85, 0xff7b42, 2.8), 2.86, 0.12, 0.2);
      addHingedLayer(b, createKirigamiSheet(texParlorArch, 2.28, 2.28), 2.42, 0.5, 0.26, -0.1);
    }

    // --- ACT IV: Grand Spanning Neoclassical Courthouse Colonnade Arch + Bespoke Courtroom Backdrop ---
    {
      const b = actBundles.scene4;
      const chars = getCharactersForScene("scene4");
      const katerina = chars.find((c) => c.character === "Katerina")!;
      const fetyukovich = chars.find((c) => c.character === "Fetyukovich")!;
      const dmitry = chars.find((c) => c.character === "Dmitry")!;

      // Bespoke neoclassical courtroom clerestory & crimson judicial canopy backdrop (ZERO tavern patrons!)
      addHingedLayer(
        b,
        createKirigamiSheet(texCourtBack, 5.55, 2.25, {
          emissive: 0x5c3e1b,
          emissiveIntensity: 0.34,
          alphaTest: 0.2,
        }),
        0,
        -0.98,
        0.04,
        0
      );

      addCameoStandee(b, katerina, 0.98, 1.2, 0.14, 0.08);
      addCameoStandee(b, fetyukovich, 1.02, 1.24, 0.16, 0.0);
      addCameoStandee(b, dmitry, 0.98, 1.2, 0.18, -0.08);

      addHingedLayer(b, createBeeswaxCandleProp(b, 0.88, 0xffc670, 2.8), -1.12, 0.25, 0.16);
      addHingedLayer(b, createBeeswaxCandleProp(b, 0.88, 0xffc670, 2.8), 1.12, 0.25, 0.16);

      addHingedLayer(b, createKirigamiSheet(texCourtColonnade, 6.75, 2.85), 0, 0.72, 0.24, 0);
    }

    const applyFold = (bundle: ActSceneBundle, openAmount: number) => {
      for (const item of bundle.hinges) {
        const local = THREE.MathUtils.clamp(
          (openAmount - item.delay * 0.45) / (1 - item.delay * 0.45),
          0,
          1
        );
        const eased = 1 - Math.pow(1 - local, 3);
        item.hinge.rotation.x = THREE.MathUtils.lerp(-Math.PI / 2 + 0.04, 0, eased);
        item.hinge.scale.y = THREE.MathUtils.lerp(0.05, 1, eased);
      }
    };

    // Mount all Act bundles — kept folded inside when landing on the closed book
    (Object.keys(actBundles) as SceneId[]).forEach((id) => {
      const b = actBundles[id];
      const isInitialOpen = isBookOpenRef.current && id === sceneRef.current;
      b.root.visible = isInitialOpen;
      applyFold(b, isInitialOpen ? 1 : 0);
      bookGroup.add(b.root);
    });

    // ── Soft Candlelight Bokeh Motes (Gaussian Sprite — Zero Square Pixels!) ──
    const moteTex = trackTex(createSoftMoteTexture());
    const moteCount = 46;
    const motePositions = new Float32Array(moteCount * 3);
    const moteSpeeds = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      // Confined to the warm candlelight cone directly above the open book (never over top-left masthead)
      motePositions[i * 3] = (Math.random() - 0.5) * 7.2;
      motePositions[i * 3 + 1] = 0.45 + Math.random() * 2.15;
      motePositions[i * 3 + 2] = (Math.random() - 0.5) * 3.1;
      moteSpeeds[i] = 0.1 + Math.random() * 0.16;
    }
    const moteGeom = new THREE.BufferGeometry();
    moteGeom.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
    disposableGeometries.push(moteGeom);

    const moteMat = new THREE.PointsMaterial({
      map: moteTex,
      color: 0xffd78a,
      size: 0.13,
      transparent: true,
      alphaTest: 0.005,
      opacity: 0.44,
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

    const canInteract = () => {
      if (!isBookOpenRef.current || bookOpenAnimRef.current.value < 0.88) {
        return false;
      }
      const t = turnStateRef.current;
      return t.phase === "idle" || (t.phase === "unfolding" && t.progress >= 0.55);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerNdc.set(nx, ny);
      targetParallax.set(nx, ny);

      // Closed-book landing hover: invite opening when pointer rests on the leather folio
      if (!isBookOpenRef.current && bookOpenAnimRef.current.value < 0.15) {
        raycaster.setFromCamera(pointerNdc, camera);
        const bookHits = raycaster.intersectObjects(closedBookHitTargets, false);
        hoveredBookRef.current = bookHits.length > 0;
        renderer.domElement.style.cursor = hoveredBookRef.current ? "pointer" : "default";
        return;
      }
      hoveredBookRef.current = false;

      const activeBundle = actBundles[turnStateRef.current.currentScene];
      if (activeBundle && canInteract()) {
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
            const targetEl = e.target as HTMLElement | null;
            if (!targetEl?.closest("[data-character-plate]")) {
              hoveredIdRef.current = null;
              setHoveredId(null);
            }
          }
          renderer.domElement.style.cursor = "default";
        }
      } else {
        renderer.domElement.style.cursor = "default";
      }
    };

    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);

      // Clicking anywhere on the closed book opens it into Act I
      if (!isBookOpenRef.current) {
        const bookHits = raycaster.intersectObjects(closedBookHitTargets, false);
        if (bookHits.length > 0) {
          hoveredBookRef.current = false;
          onOpenBookRef.current();
        }
        return;
      }

      if (!canInteract()) return;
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

    // ── Wall-Clock Driven Animation Loop (Zero THREE.Clock, Framerate-Independent) ──
    const startMs = performance.now();
    let prevMs = startMs;
    let lastAppliedOpenVal = bookOpenAnimRef.current.value;
    const desiredCamPos = new THREE.Vector3(0, 4.15, 7.65);
    const desiredLookAt = new THREE.Vector3(0, 1.04, 0.08);
    const projVec = new THREE.Vector3();
    let rafId = 0;

    const animate = (nowMs: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.06, Math.max(0.001, (nowMs - prevMs) / 1000));
      prevMs = nowMs;
      const elapsed = (nowMs - startMs) / 1000;

      // 0. Wall-clock Closed-to-Open Leather Book & Pop-Up Unfolding Choreography
      const openAnim = bookOpenAnimRef.current;
      if (openAnim.value !== openAnim.to) {
        const rawT = Math.min(
          1,
          Math.max(0, (nowMs - openAnim.startMs) / Math.max(1, openAnim.durationMs))
        );
        // Smooth cubic ease-in-out
        const eased =
          rawT < 0.5
            ? 4 * rawT * rawT * rawT
            : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
        openAnim.value = THREE.MathUtils.lerp(openAnim.from, openAnim.to, eased);
        if (rawT >= 1) {
          openAnim.value = openAnim.to;
        }
      }

      const openVal = openAnim.value;
      const coverT = THREE.MathUtils.smoothstep(openVal, 0.0, 0.62);
      const popT = THREE.MathUtils.smoothstep(openVal, 0.48, 1.0);

      // Center the closed book on the desk (x = -2.28), gliding smoothly to x = 0 as it opens
      bookGroup.position.x = THREE.MathUtils.lerp(-2.28, 0, coverT);
      bookGroup.rotation.y = THREE.MathUtils.lerp(-0.09, 0, coverT);

      // Gentle inviting cover lift on hover while closed
      const hoverBreath =
        !isBookOpenRef.current && openVal < 0.02
          ? hoveredBookRef.current
            ? 0.055 + Math.sin(elapsed * 3.0) * 0.008
            : Math.sin(elapsed * 1.4) * 0.004
          : 0;

      // Swing hinged front cover from closed (0) -> flat open left cover (+PI)
      frontCoverPivot.rotation.z = coverT * Math.PI + hoverBreath;
      frontCoverPivot.position.y = THREE.MathUtils.lerp(0.46, -0.06, coverT);

      // Rounded closed spine recedes smoothly into the open spine cradle
      closedSpineMesh.visible = coverT < 0.68;
      if (closedSpineMesh.visible) {
        const spScale = 1 - THREE.MathUtils.smoothstep(coverT, 0.0, 0.68);
        closedSpineMesh.scale.set(
          Math.max(0.01, spScale),
          Math.max(0.01, spScale),
          1
        );
        closedSpineMesh.position.y = THREE.MathUtils.lerp(0.2, -0.06, coverT);
      }
      spineMesh.visible = coverT > 0.25;

      // Page blocks: thick unified stack under closed cover -> split left & right blocks when open
      rightBlock.scale.y = THREE.MathUtils.lerp(2.12, 1.0, coverT);
      rightBlock.position.y = THREE.MathUtils.lerp(0.21, 0.06, coverT);

      leftBlock.visible = coverT > 0.42;
      if (leftBlock.visible) {
        const lbT = THREE.MathUtils.smoothstep(coverT, 0.42, 1.0);
        leftBlock.scale.y = Math.max(0.05, lbT);
        leftBlock.position.y = THREE.MathUtils.lerp(0.01, 0.06, lbT);
      }

      // Printed parchment pages reveal seamlessly once the leather cover lifts
      rightPageMesh.visible = coverT > 0.06;
      rightPageMesh.position.y = THREE.MathUtils.lerp(0.39, 0.19, coverT);
      leftPageMesh.visible = coverT > 0.56;
      leftPageMesh.position.y = THREE.MathUtils.lerp(0.08, 0.19, THREE.MathUtils.smoothstep(coverT, 0.56, 1.0));

      // Crimson silk ribbon peeks from bottom page edge when closed, glides to gutter when open
      ribbonBookmark.position.set(
        THREE.MathUtils.lerp(1.38, 0, coverT),
        THREE.MathUtils.lerp(0.03, 0.12, coverT),
        THREE.MathUtils.lerp(2.55, 2.38, coverT)
      );

      // 1. Wall-clock page-turn & kirigami fold/unfold choreography
      const turn = turnStateRef.current;
      const activeBundle = actBundles[turn.currentScene];

      if (openVal !== lastAppliedOpenVal || openVal < 1) {
        // Always apply the final openVal === 1 frame even if a slow rAF step jumps straight to completion
        activeBundle.root.visible = popT > 0.01;
        applyFold(activeBundle, popT);
        lastAppliedOpenVal = openVal;
      }

      if (turn.phase === "folding") {
        turn.progress = Math.min(1, (nowMs - turn.phaseStartMs) / FOLD_MS);
        applyFold(activeBundle, 1 - turn.progress);
        if (turn.progress >= 1) {
          activeBundle.root.visible = false;
          turn.phase = "turning";
          turn.progress = 0;
          turn.phaseStartMs = nowMs;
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
        turn.progress = Math.min(1, (nowMs - turn.phaseStartMs) / TURN_MS);
        const smooth =
          turn.progress < 0.5
            ? 2 * turn.progress * turn.progress
            : 1 - Math.pow(-2 * turn.progress + 2, 2) / 2;
        turnPagePivot.rotation.z =
          turn.direction === 1
            ? smooth * Math.PI
            : (1 - smooth) * Math.PI;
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
          turn.phaseStartMs = nowMs;

          const actMeta = getActById(turn.currentScene);
          backGlowLight.color.setHex(actMeta.candleColor);
          moteMat.color.setHex(
            turn.currentScene === "scene3" ? 0xdbe7ff : 0xffd78a
          );
        }
      } else if (turn.phase === "unfolding") {
        turn.progress = Math.min(1, (nowMs - turn.phaseStartMs) / UNFOLD_MS);
        applyFold(actBundles[turn.currentScene], turn.progress);
        if (turn.progress >= 0.55) {
          setIsTurning(false);
        }
        if (turn.progress >= 1) {
          turn.phase = "idle";
          setIsTurning(false);
        }
      }

      // 2. Smooth pointer parallax & Zero-Clip Camera Framing
      smoothParallax.lerp(targetParallax, Math.min(1, dt * 4));
      const activeChar = activeCharRef.current;
      const isWide = container.clientWidth >= 1024;

      if (!isBookOpenRef.current || openVal < 0.35) {
        const aspectBoost = camera.aspect < 1.35 ? 1.1 : 0;
        desiredCamPos.set(
          0.36 + smoothParallax.x * 0.22,
          5.55 + smoothParallax.y * 0.1 + aspectBoost * 0.35,
          7.15 + aspectBoost
        );
        desiredLookAt.set(0, 0.02, 0.36);
      } else if (activeChar && activeChar.scene === turn.currentScene) {
        if (isWide) {
          desiredCamPos.set(
            activeChar.cameraPos[0] + 0.42 + smoothParallax.x * 0.1,
            activeChar.cameraPos[1] + 0.18 + smoothParallax.y * 0.06,
            activeChar.cameraPos[2] + 0.9
          );
          desiredLookAt.set(
            activeChar.cameraTarget[0] + 0.36,
            activeChar.cameraTarget[1] + 0.14,
            activeChar.cameraTarget[2]
          );
        } else {
          desiredCamPos.set(
            activeChar.worldPos[0] + smoothParallax.x * 0.08,
            activeChar.cameraPos[1] + 0.15,
            activeChar.cameraPos[2] + 0.45
          );
          desiredLookAt.set(
            activeChar.worldPos[0],
            activeChar.cameraTarget[1],
            activeChar.cameraTarget[2]
          );
        }
      } else {
        const aspectBoost = camera.aspect < 1.35 ? 1.15 : 0;
        desiredCamPos.set(
          smoothParallax.x * 0.25,
          4.16 + smoothParallax.y * 0.1 + aspectBoost * 0.35,
          7.65 + aspectBoost
        );
        desiredLookAt.set(0, 1.04, 0.08);
      }

      const camLerp = Math.min(1, dt * 4.0);
      camera.position.lerp(desiredCamPos, camLerp);
      currentLookAt.lerp(desiredLookAt, camLerp);
      camera.lookAt(currentLookAt);

      // 3. Organic beeswax candle flame flicker & hover/active glow
      const liveBundle = actBundles[turn.currentScene];
      for (const fl of liveBundle.flickerLights) {
        const wave =
          Math.sin(elapsed * 5.4 + fl.phase) * 0.22 +
          Math.sin(elapsed * 11.9 + fl.phase * 1.7) * 0.1;
        fl.light.intensity = fl.baseIntensity + wave;
        if (fl.flame && fl.baseFlameScale) {
          const s = fl.baseFlameScale;
          fl.flame.scale.set(
            0.14 * s * (1 + wave * 0.12),
            0.24 * s * (1 + wave * 0.22),
            1
          );
        }
      }

      let highlightedChar: CharacterNode | null = null;
      for (const c of liveBundle.characters) {
        const isHovered = hoveredIdRef.current === c.encounter.id;
        const isActive = activeChar?.id === c.encounter.id;
        if (isHovered || isActive) {
          highlightedChar = c;
        }
        const targetEmissive = isActive ? 0.48 : isHovered ? 0.4 : 0.16;
        c.material.emissiveIntensity = THREE.MathUtils.lerp(
          c.material.emissiveIntensity,
          targetEmissive,
          Math.min(1, dt * 8)
        );
        const targetLift = isActive || isHovered ? 0.06 : 0;
        c.hinge.position.y = THREE.MathUtils.lerp(
          c.hinge.position.y,
          c.baseY + targetLift,
          Math.min(1, dt * 8)
        );
      }

      if (!isBookOpenRef.current && openVal < 0.2) {
        focusSpot.position.lerp(
          new THREE.Vector3(0.2 + smoothParallax.x * 0.6, 2.6, 0.8),
          Math.min(1, dt * 4)
        );
        focusSpot.intensity = THREE.MathUtils.lerp(
          focusSpot.intensity,
          hoveredBookRef.current ? 4.4 : 2.5,
          Math.min(1, dt * 5)
        );
      } else if (highlightedChar && canInteract()) {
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
          3.2,
          Math.min(1, dt * 6)
        );
      } else {
        focusSpot.intensity = THREE.MathUtils.lerp(
          focusSpot.intensity,
          0,
          Math.min(1, dt * 5)
        );
      }

      // 4. Gentle floating candlelight bokeh dust motes
      const mPos = moteGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < moteCount; i++) {
        let my = mPos.getY(i) + moteSpeeds[i] * dt;
        if (my > 2.75) my = 0.42;
        const mx = mPos.getX(i) + Math.sin(elapsed * 0.45 + i) * 0.0018;
        mPos.setXY(i, mx, my);
      }
      mPos.needsUpdate = true;

      // 5. Render WebGL frame
      renderer.render(threeScene, camera);

      // 6. Project engraved museum bookplate nameplates at 60fps via direct DOM refs
      const width = container.clientWidth;
      const height = container.clientHeight;
      const platesAllowed = canInteract();
      const rightSafeEdge = activeChar && isWide ? width - 442 : width - 64;

      for (const c of liveBundle.characters) {
        const el = labelRefs.current[c.encounter.id];
        if (!el) continue;

        // While conversing: hide the ACTIVE character's redundant floating nameplate,
        // while keeping OTHER characters in this Act clickable directly on the stage!
        const isCurrentActive = activeChar?.id === c.encounter.id;
        if (!platesAllowed || isCurrentActive) {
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

        const rawX = (projVec.x * 0.5 + 0.5) * width;
        const rawY = (-projVec.y * 0.5 + 0.5) * height;
        const isOnScreen =
          projVec.z < 1 &&
          rawX > 52 &&
          rawX < rightSafeEdge &&
          rawY > 92 &&
          rawY < height - 86;

        const clampedX = THREE.MathUtils.clamp(rawX, 76, Math.max(84, rightSafeEdge));
        const clampedY = THREE.MathUtils.clamp(rawY, 96, height - 88);

        el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = isOnScreen ? (activeChar ? "0.84" : "1") : "0";
        el.style.pointerEvents = isOnScreen ? "auto" : "none";
      }
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("click", handleClick);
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

      {/* Warm subtle candlelight vignette framing edges without muddying the book */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10"
        style={{
          background:
            "radial-gradient(ellipse at 50% 52%, transparent 56%, rgba(14, 8, 4, 0.52) 100%)",
        }}
      />

      {/* Engraved Museum Gallery Bookplates anchored at the foot of each cameo */}
      <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
        {visibleCharacters.map((char) => {
          const isHovered = isBookOpen && hoveredId === char.id;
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
              className={`bookbinder-plaque group absolute left-0 top-0 inline-flex items-center gap-1.5 whitespace-nowrap rounded-[2px] border px-2.5 py-1 text-left transition-[opacity,background-color,border-color,box-shadow] duration-200 cursor-pointer ${
                isHovered
                  ? "border-[#e5ba64] bg-[#24150b] text-[#fff2d2] shadow-[0_6px_22px_rgba(0,0,0,0.72),0_0_16px_rgba(229,186,100,0.34)]"
                  : "border-[#b98c44]/80 bg-[#1a1009]/95 text-[#f2dfba] shadow-[0_5px_16px_rgba(0,0,0,0.68)] hover:border-[#e5ba64]"
              }`}
              style={{ opacity: 0, willChange: "transform, opacity" }}
            >
              <span
                aria-hidden="true"
                className={`text-[10px] leading-none transition-colors duration-200 ${
                  isHovered ? "text-[#f8d784]" : "text-[#c89a4d]"
                }`}
              >
                ✦
              </span>
              <span className="font-display text-[14px] font-semibold tracking-[0.04em] whitespace-nowrap">
                {char.pageLabel}
              </span>
              {char.roleHint && (
                <span className="border-l border-[#c89a4d]/35 pl-1.5 font-serif text-[12px] italic text-[#d8ba84] whitespace-nowrap">
                  {char.roleHint}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

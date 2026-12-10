"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import {
  ACTS,
  type ActDefinition,
  type Encounter,
  type SceneId,
} from "@/lib/storyData";
import {
  createBookPageTexture,
  createFacadeTexture,
  createGoldDomeTexture,
  createInteriorBackdropTexture,
  createLeatherCoverTexture,
  createMahoganyDeskTexture,
  createMedallionTexture,
  createPageEdgeTexture,
  createParticleSprite,
  createSkyArchTexture,
  createStandeeTexture,
  createTreeCutoutTexture,
  createTroikaCutoutTexture,
  type FacadeStyle,
} from "@/lib/popupTextures";

export interface HoveredLandmarkInfo {
  encounter: Encounter;
  x: number;
  y: number;
}

interface PopUpTownCanvasProps {
  activeScene: SceneId;
  selectedEncounterId: string | null;
  visitedIds: string[];
  onSelectEncounter: (encounterId: string) => void;
  onHoverEncounter?: (info: HoveredLandmarkInfo | null) => void;
}

interface HingePiece {
  pivot: THREE.Group;
  delay: number;
  /** Target upright angle (0) vs folded flat (-Math.PI / 2) */
  currentFold: number;
  velocity: number;
}

interface CutawayStageController {
  encounter: Encounter;
  rootGroup: THREE.Group;
  worldCenter: THREE.Vector3;
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  doorOpenAmount: number;
  standeeMesh: THREE.Mesh;
  interiorLight: THREE.PointLight;
  flameMesh: THREE.Mesh;
  medallionSprite: THREE.Sprite;
  medallionBaseY: number;
  hitMeshes: THREE.Object3D[];
}

interface ActDiorama {
  act: ActDefinition;
  group: THREE.Group;
  hinges: HingePiece[];
  stages: CutawayStageController[];
  leftPageTex: THREE.CanvasTexture;
  rightPageTex: THREE.CanvasTexture;
}

/** Gently arched open book page geometry */
function createArchedPageGeometry(side: "left" | "right"): THREE.PlaneGeometry {
  const width = 6.9;
  const height = 8.9;
  const geo = new THREE.PlaneGeometry(width, height, 28, 6);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i); // -width/2 .. +width/2
    // Normalized distance from the center spine (0 at spine, 1 at outer page edge)
    const t =
      side === "left"
        ? (width / 2 - lx) / width
        : (lx + width / 2) / width;

    // Arch gracefully upward from the spine gutter, then slope softly down toward the edge
    const arch = Math.sin(t * Math.PI) * 0.28 + Math.sin(t * Math.PI * 0.5) * 0.08;
    // Slight crease trough at spine
    const spineDip = Math.exp(-t * 9) * -0.14;
    pos.setY(i, arch + spineDip);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Build a gilded Russian Orthodox onion dome with cross finial */
function createOnionDome(
  goldMat: THREE.MeshStandardMaterial,
  scale = 1
): THREE.Group {
  const group = new THREE.Group();

  // Drum base
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24 * scale, 0.27 * scale, 0.34 * scale, 16),
    new THREE.MeshStandardMaterial({
      color: "#efe4cc",
      roughness: 0.78,
    })
  );
  drum.position.y = 0.17 * scale;
  drum.castShadow = true;
  group.add(drum);

  // Onion dome profile via LatheGeometry
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.24 * scale, 0.0),
    new THREE.Vector2(0.36 * scale, 0.12 * scale),
    new THREE.Vector2(0.41 * scale, 0.28 * scale),
    new THREE.Vector2(0.33 * scale, 0.48 * scale),
    new THREE.Vector2(0.16 * scale, 0.68 * scale),
    new THREE.Vector2(0.05 * scale, 0.85 * scale),
    new THREE.Vector2(0.0, 0.96 * scale),
  ];
  const domeGeo = new THREE.LatheGeometry(pts, 20);
  const dome = new THREE.Mesh(domeGeo, goldMat);
  dome.position.y = 0.32 * scale;
  dome.castShadow = true;
  group.add(dome);

  // Delicate Orthodox cross finial
  const crossMat = new THREE.MeshStandardMaterial({
    color: "#f2ca6b",
    metalness: 0.75,
    roughness: 0.25,
  });
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015 * scale, 0.018 * scale, 0.36 * scale, 8),
    crossMat
  );
  stem.position.y = 1.4 * scale;
  group.add(stem);

  const barMain = new THREE.Mesh(
    new THREE.BoxGeometry(0.19 * scale, 0.025 * scale, 0.025 * scale),
    crossMat
  );
  barMain.position.y = 1.46 * scale;
  group.add(barMain);

  const barLower = new THREE.Mesh(
    new THREE.BoxGeometry(0.12 * scale, 0.02 * scale, 0.02 * scale),
    crossMat
  );
  barLower.position.y = 1.34 * scale;
  barLower.rotation.z = 0.28;
  group.add(barLower);

  return group;
}

/** Build a split-UV front door pair so a single architectural facade cleanly splits open on brass hinges */
function buildSplitDoorGeometry(
  halfWidth: number,
  height: number,
  side: "left" | "right"
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(halfWidth, height);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    uv.setX(i, side === "left" ? u * 0.5 : 0.5 + u * 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

/** Build a miniature paper-cut picket fence strip */
function createPicketFence(length: number, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.85,
  });
  const count = Math.max(4, Math.floor(length / 0.26));
  const picketGeo = new THREE.BoxGeometry(0.08, 0.42, 0.04);
  for (let i = 0; i < count; i++) {
    const x = -length / 2 + (i + 0.5) * (length / count);
    const picket = new THREE.Mesh(picketGeo, mat);
    picket.position.set(x, 0.21, 0);
    picket.castShadow = true;
    group.add(picket);
  }
  const railGeo = new THREE.BoxGeometry(length, 0.05, 0.05);
  const topRail = new THREE.Mesh(railGeo, mat);
  topRail.position.y = 0.31;
  const botRail = new THREE.Mesh(railGeo, mat);
  botRail.position.y = 0.12;
  group.add(topRail, botRail);
  return group;
}

/** Miniature wrought-iron gas/oil streetlamp */
function createStreetLamp(glowHex = "#ffda8a"): THREE.Group {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({
    color: "#22242a",
    roughness: 0.55,
    metalness: 0.5,
  });
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.055, 1.35, 8),
    ironMat
  );
  post.position.y = 0.675;
  post.castShadow = true;
  group.add(post);

  const globe = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 1),
    new THREE.MeshBasicMaterial({ color: glowHex })
  );
  globe.position.y = 1.42;
  group.add(globe);

  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.14, 6),
    ironMat
  );
  cap.position.y = 1.56;
  group.add(cap);

  return group;
}

/** Carriage wheels & paper-cut horse silhouette accents for Fyodor's Monastery Road coach */
function attachCarriageDetails(stageRoot: THREE.Group, width: number) {
  const wheelMat = new THREE.MeshStandardMaterial({
    color: "#3d2214",
    roughness: 0.6,
    metalness: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: "#d9b059",
    roughness: 0.35,
    metalness: 0.7,
  });

  const wheelPositions = [-width * 0.36, width * 0.36];
  for (const wx of wheelPositions) {
    const wheelGroup = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 20), wheelMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 10), brassMat);
    hub.rotation.x = Math.PI / 2;
    wheelGroup.add(rim, hub);
    for (let s = 0; s < 6; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.025, 0.025), brassMat);
      spoke.rotation.z = (s * Math.PI) / 6;
      wheelGroup.add(spoke);
    }
    wheelGroup.position.set(wx, 0.36, 0.66);
    stageRoot.add(wheelGroup);
  }

  // Brass coach lanterns on the front corners
  for (const side of [-1, 1]) {
    const lantern = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.2, 0.14),
      new THREE.MeshBasicMaterial({ color: "#ffdd88" })
    );
    lantern.position.set(side * (width * 0.5 + 0.08), 1.45, 0.62);
    stageRoot.add(lantern);
  }
}

/** Miniature Orthodox bell tower flanking the Monastery on the Hill */
function createBellTower(
  wallMat: THREE.MeshStandardMaterial,
  goldMat: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();

  // Lower whitewashed stone shaft
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.55, 0.76), wallMat);
  base.position.y = 0.775;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Belfry arched columns & hanging brass bell
  const colGeo = new THREE.BoxGeometry(0.11, 0.72, 0.11);
  for (const sx of [-0.26, 0.26]) {
    for (const sz of [-0.26, 0.26]) {
      const col = new THREE.Mesh(colGeo, wallMat);
      col.position.set(sx, 1.91, sz);
      col.castShadow = true;
      group.add(col);
    }
  }

  const bell = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.26, 12),
    new THREE.MeshStandardMaterial({
      color: "#c89b44",
      metalness: 0.75,
      roughness: 0.3,
    })
  );
  bell.position.y = 1.92;
  group.add(bell);

  // Belfry cornice + tall slender gilded spire dome
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.84), wallMat);
  cap.position.y = 2.34;
  group.add(cap);

  const spire = createOnionDome(goldMat, 0.56);
  spire.position.y = 2.4;
  group.add(spire);

  return group;
}

/** Festive string of glowing amber paper lanterns for the Inn at Mokroe */
function createLanternGarland(span: number): THREE.Group {
  const group = new THREE.Group();
  const count = 6;
  const lanternMat = new THREE.MeshBasicMaterial({ color: "#ffb852" });
  const redLanternMat = new THREE.MeshBasicMaterial({ color: "#f0683c" });
  const cordPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const x = (t - 0.5) * span;
    const sag = Math.sin(t * Math.PI) * -0.42;
    cordPts.push(new THREE.Vector3(x, 2.35 + sag, 0));
  }
  const cordGeo = new THREE.BufferGeometry().setFromPoints(cordPts);
  const cord = new THREE.Line(
    cordGeo,
    new THREE.LineBasicMaterial({ color: "#4a3320" })
  );
  group.add(cord);

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = (t - 0.5) * span;
    const sag = Math.sin(t * Math.PI) * -0.42;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 8, 8),
      i % 2 === 0 ? lanternMat : redLanternMat
    );
    bulb.position.set(x, 2.26 + sag, 0);
    group.add(bulb);
  }
  return group;
}

export default function PopUpTownCanvas({
  activeScene,
  selectedEncounterId,
  visitedIds,
  onSelectEncounter,
  onHoverEncounter,
}: PopUpTownCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fallbackRef = useRef<HTMLDivElement | null>(null);

  // Refs synced from React props so the 60fps animation loop reads fresh values without re-mounting WebGL
  const activeSceneRef = useRef<SceneId>(activeScene);
  const selectedIdRef = useRef<string | null>(selectedEncounterId);
  const visitedSetRef = useRef<Set<string>>(new Set(visitedIds));
  const onSelectRef = useRef(onSelectEncounter);
  const onHoverRef = useRef(onHoverEncounter);

  useEffect(() => {
    activeSceneRef.current = activeScene;
  }, [activeScene]);

  useEffect(() => {
    selectedIdRef.current = selectedEncounterId;
  }, [selectedEncounterId]);

  useEffect(() => {
    visitedSetRef.current = new Set(visitedIds);
  }, [visitedIds]);

  useEffect(() => {
    onSelectRef.current = onSelectEncounter;
    onHoverRef.current = onHoverEncounter;
  }, [onSelectEncounter, onHoverEncounter]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch {
      fallbackRef.current?.classList.remove("hidden");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialAct = ACTS.find((a) => a.id === activeSceneRef.current) ?? ACTS[0];
    const currentBg = new THREE.Color(initialAct.atmosphere.bgHex);
    const currentFog = new THREE.Color(initialAct.atmosphere.fogHex);
    scene.background = currentBg;
    scene.fog = new THREE.FogExp2(currentFog.getHex(), 0.028);

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      90
    );
    camera.position.set(0, 8.8, 12.6);

    // Track disposable textures/geometries/materials
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // --- LIGHTING RIG ---
    const hemiLight = new THREE.HemisphereLight(
      initialAct.atmosphere.keyLightHex,
      "#1c120d",
      0.85
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      initialAct.atmosphere.keyLightHex,
      initialAct.atmosphere.keyLightIntensity
    );
    keyLight.position.set(6.5, 13.5, 8.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 34;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(
      initialAct.atmosphere.fillLightHex,
      initialAct.atmosphere.fillLightIntensity
    );
    fillLight.position.set(-8, 6.5, 5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(
      initialAct.atmosphere.rimLightHex,
      0.95
    );
    rimLight.position.set(0, 7.5, -10.5);
    scene.add(rimLight);

    // --- MAHOGANY TABLE VOID ---
    const deskTex = track(createMahoganyDeskTexture());
    const deskMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(58, 42)),
      track(
        new THREE.MeshStandardMaterial({
          map: deskTex,
          roughness: 0.72,
          metalness: 0.08,
        })
      )
    );
    deskMesh.rotation.x = -Math.PI / 2;
    deskMesh.position.y = -0.48;
    deskMesh.receiveShadow = true;
    scene.add(deskMesh);

    // --- OPEN ANTIQUE LEATHER-BOUND BOOK ---
    const bookGroup = new THREE.Group();
    scene.add(bookGroup);

    const leatherTex = track(createLeatherCoverTexture());
    const leatherMat = track(
      new THREE.MeshStandardMaterial({
        map: leatherTex,
        roughness: 0.62,
        metalness: 0.14,
      })
    );
    const pageEdgeTex = track(createPageEdgeTexture());
    const pageEdgeMat = track(
      new THREE.MeshStandardMaterial({
        map: pageEdgeTex,
        roughness: 0.78,
        metalness: 0.08,
      })
    );

    // Left & right thick embossed leather cover boards
    const coverGeo = track(new THREE.BoxGeometry(7.35, 0.18, 9.45));
    const leftCover = new THREE.Mesh(coverGeo, leatherMat);
    leftCover.position.set(-3.75, -0.35, 0);
    leftCover.rotation.z = 0.025;
    leftCover.receiveShadow = true;
    leftCover.castShadow = true;
    bookGroup.add(leftCover);

    const rightCover = new THREE.Mesh(coverGeo, leatherMat);
    rightCover.position.set(3.75, -0.35, 0);
    rightCover.rotation.z = -0.025;
    rightCover.receiveShadow = true;
    rightCover.castShadow = true;
    bookGroup.add(rightCover);

    // Central curved leather spine cradle & gilt bands
    const spineMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.45, 0.45, 9.48, 16, 1, false, 0, Math.PI)),
      leatherMat
    );
    spineMesh.rotation.z = Math.PI;
    spineMesh.rotation.x = Math.PI / 2;
    spineMesh.position.set(0, -0.22, 0);
    bookGroup.add(spineMesh);

    // Gilded stacked page blocks underneath left and right arched leaves
    const blockGeo = track(new THREE.BoxGeometry(6.92, 0.24, 8.92));
    const leftBlock = new THREE.Mesh(blockGeo, pageEdgeMat);
    leftBlock.position.set(-3.52, -0.14, 0);
    leftBlock.castShadow = true;
    leftBlock.receiveShadow = true;
    bookGroup.add(leftBlock);

    const rightBlock = new THREE.Mesh(blockGeo, pageEdgeMat);
    rightBlock.position.set(3.52, -0.14, 0);
    rightBlock.castShadow = true;
    rightBlock.receiveShadow = true;
    bookGroup.add(rightBlock);

    // Left & right gently arched open parchment pages
    const leftPageGeo = track(createArchedPageGeometry("left"));
    const rightPageGeo = track(createArchedPageGeometry("right"));

    const leftPageMat = track(
      new THREE.MeshStandardMaterial({
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    const rightPageMat = track(
      new THREE.MeshStandardMaterial({
        roughness: 0.88,
        metalness: 0.02,
      })
    );

    const leftPageMesh = new THREE.Mesh(leftPageGeo, leftPageMat);
    leftPageMesh.position.set(-3.46, 0.01, 0);
    leftPageMesh.receiveShadow = true;
    bookGroup.add(leftPageMesh);

    const rightPageMesh = new THREE.Mesh(rightPageGeo, rightPageMat);
    rightPageMesh.position.set(3.46, 0.01, 0);
    rightPageMesh.receiveShadow = true;
    bookGroup.add(rightPageMesh);

    // Crimson silk bookmark ribbon draping out the front bottom edge of the spine
    const ribbonMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.28, 2.2)),
      track(
        new THREE.MeshStandardMaterial({
          color: "#7e1d1b",
          roughness: 0.7,
          side: THREE.DoubleSide,
        })
      )
    );
    ribbonMesh.rotation.x = -Math.PI / 2 + 0.18;
    ribbonMesh.position.set(0.08, -0.12, 5.25);
    bookGroup.add(ribbonMesh);

    // Animated physical turning parchment page leaf hinged at the spine (x = 0)
    const turnLeafPivot = new THREE.Group();
    turnLeafPivot.position.set(0, 0.05, 0);
    turnLeafPivot.visible = false;
    bookGroup.add(turnLeafPivot);

    const turnLeafGeo = track(new THREE.PlaneGeometry(6.88, 8.88, 16, 4));
    turnLeafGeo.rotateX(-Math.PI / 2);
    turnLeafGeo.translate(3.44, 0, 0);
    const turnLeafMat = track(
      new THREE.MeshStandardMaterial({
        color: "#efe2c8",
        roughness: 0.86,
        side: THREE.DoubleSide,
      })
    );
    const turnLeafMesh = new THREE.Mesh(turnLeafGeo, turnLeafMat);
    turnLeafMesh.castShadow = true;
    turnLeafPivot.add(turnLeafMesh);

    // Shared materials used across landmarks
    const goldDomeTex = track(createGoldDomeTexture());
    const goldDomeMat = track(
      new THREE.MeshStandardMaterial({
        map: goldDomeTex,
        metalness: 0.68,
        roughness: 0.28,
      })
    );
    const paperWallMat = track(
      new THREE.MeshStandardMaterial({
        color: "#ece0c5",
        roughness: 0.86,
      })
    );
    const brassMat = track(
      new THREE.MeshStandardMaterial({
        color: "#d4ab55",
        metalness: 0.72,
        roughness: 0.3,
      })
    );

    // Helper: create a pop-up cutaway stage building with physical brass-hinged front doors
    function createCutawayStage(opts: {
      encounter: Encounter;
      facadeStyle: FacadeStyle;
      signText?: string;
      position: [number, number, number];
      rotationY?: number;
      width: number;
      height: number;
      depth: number;
      roofStyle:
        | "monastery"
        | "carriage"
        | "gable"
        | "gableSnow"
        | "cloister"
        | "mansard"
        | "courthouseWing"
        | "courthouseCenter";
      roofColor?: string;
      hingeDelay: number;
      hinges: HingePiece[];
      stages: CutawayStageController[];
    }): THREE.Group {
      const {
        encounter,
        facadeStyle,
        signText,
        position,
        rotationY = 0,
        width,
        height,
        depth,
        roofStyle,
        roofColor = "#4e2a1b",
        hingeDelay,
        hinges,
        stages,
      } = opts;

      // Outer placement group on the book page
      const placeGroup = new THREE.Group();
      placeGroup.position.set(position[0], position[1], position[2]);
      placeGroup.rotation.y = rotationY;

      // Pop-up mechanical fold hinge along the base back/bottom edge
      const foldPivot = new THREE.Group();
      placeGroup.add(foldPivot);

      const stageGroup = new THREE.Group();
      foldPivot.add(stageGroup);

      const hitMeshes: THREE.Object3D[] = [];
      const tagHit = (mesh: THREE.Object3D) => {
        mesh.userData.encounterId = encounter.id;
        hitMeshes.push(mesh);
      };

      // Stage plinth / base tab glued to the parchment page
      const plinth = new THREE.Mesh(
        track(new THREE.BoxGeometry(width + 0.16, 0.1, depth + 0.18)),
        paperWallMat
      );
      plinth.position.set(0, 0.05, 0);
      plinth.receiveShadow = true;
      plinth.castShadow = true;
      stageGroup.add(plinth);

      // Recessed cutaway interior walls (back, left, right, floor, ceiling)
      const backTex = track(
        createInteriorBackdropTexture(encounter.interiorTheme, encounter.accentHex)
      );
      const backWall = new THREE.Mesh(
        track(new THREE.PlaneGeometry(width - 0.08, height - 0.08)),
        track(
          new THREE.MeshStandardMaterial({
            map: backTex,
            roughness: 0.82,
            emissive: new THREE.Color(encounter.accentHex),
            emissiveIntensity: 0.12,
          })
        )
      );
      backWall.position.set(0, height / 2 + 0.06, -depth / 2 + 0.05);
      stageGroup.add(backWall);
      tagHit(backWall);

      const sideWallMat = track(
        new THREE.MeshStandardMaterial({
          color: "#2b1b13",
          roughness: 0.85,
          side: THREE.DoubleSide,
        })
      );
      const outerSideMat = track(
        new THREE.MeshStandardMaterial({
          color:
            facadeStyle === "monastery" || facadeStyle === "cloister"
              ? "#dfd1b5"
              : facadeStyle === "courthouse"
                ? "#d8c69d"
                : facadeStyle === "cottage" || facadeStyle === "snowyAlcove"
                  ? "#29313d"
                  : "#472919",
          roughness: 0.85,
        })
      );

      // Thick left & right side walls
      const sideGeo = track(new THREE.BoxGeometry(0.1, height, depth));
      const leftWall = new THREE.Mesh(sideGeo, outerSideMat);
      leftWall.position.set(-width / 2 + 0.05, height / 2 + 0.06, 0);
      leftWall.castShadow = true;
      leftWall.receiveShadow = true;
      stageGroup.add(leftWall);
      tagHit(leftWall);

      const rightWall = new THREE.Mesh(sideGeo, outerSideMat);
      rightWall.position.set(width / 2 - 0.05, height / 2 + 0.06, 0);
      rightWall.castShadow = true;
      rightWall.receiveShadow = true;
      stageGroup.add(rightWall);
      tagHit(rightWall);

      // Solid back shell behind cyclorama so back view looks like tidy paper-cut craft
      const backShell = new THREE.Mesh(
        track(new THREE.BoxGeometry(width, height, 0.08)),
        outerSideMat
      );
      backShell.position.set(0, height / 2 + 0.06, -depth / 2);
      backShell.castShadow = true;
      stageGroup.add(backShell);

      // Interior ceiling soffit
      const ceiling = new THREE.Mesh(
        track(new THREE.BoxGeometry(width, 0.08, depth)),
        sideWallMat
      );
      ceiling.position.set(0, height + 0.06, 0);
      stageGroup.add(ceiling);

      // Decorative gilded proscenium arch frame around the front opening
      const frameThickness = 0.07;
      const topFrame = new THREE.Mesh(
        track(new THREE.BoxGeometry(width + 0.06, frameThickness, 0.08)),
        brassMat
      );
      topFrame.position.set(0, height + 0.05, depth / 2 + 0.01);
      stageGroup.add(topFrame);

      // --- INTERIOR CHARACTER PORTRAIT STANDEE ---
      const standeeTex = track(createStandeeTexture(encounter));
      const standeeH = Math.min(height * 0.78, 1.55);
      const standeeW = standeeH * 0.75;
      const standeeMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(standeeW, standeeH)),
        track(
          new THREE.MeshStandardMaterial({
            map: standeeTex,
            transparent: true,
            alphaTest: 0.1,
            roughness: 0.55,
            side: THREE.DoubleSide,
          })
        )
      );
      standeeMesh.position.set(0, standeeH / 2 + 0.13, -depth * 0.08);
      stageGroup.add(standeeMesh);
      tagHit(standeeMesh);

      // Tiny brass oil lamp / candle on the right inside the stage
      const lampBase = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.05, 0.07, 0.18, 8)),
        brassMat
      );
      lampBase.position.set(width * 0.34, 0.19, depth * 0.16);
      stageGroup.add(lampBase);

      const flameMesh = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.055, 8, 8)),
        track(new THREE.MeshBasicMaterial({ color: "#ffe596" }))
      );
      flameMesh.position.set(width * 0.34, 0.33, depth * 0.16);
      stageGroup.add(flameMesh);

      // Dedicated interior candlelight PointLight
      const interiorLight = new THREE.PointLight(
        new THREE.Color(encounter.accentHex).lerp(new THREE.Color("#ffdca3"), 0.55),
        0.2,
        4.6,
        1.8
      );
      interiorLight.position.set(0, height * 0.62, depth * 0.18);
      stageGroup.add(interiorLight);

      // --- PHYSICAL BRASS-HINGED DOUBLE CUTAWAY FRONT DOORS ---
      const facadeTex = track(createFacadeTexture(facadeStyle, signText));
      const doorHalfW = width / 2;
      const frontZ = depth / 2 + 0.025;

      const leftDoorMat = track(
        new THREE.MeshStandardMaterial({
          map: facadeTex,
          roughness: 0.72,
          side: THREE.FrontSide,
        })
      );
      const rightDoorMat = track(
        new THREE.MeshStandardMaterial({
          map: facadeTex,
          roughness: 0.72,
          side: THREE.FrontSide,
        })
      );
      const doorBackMat = track(
        new THREE.MeshStandardMaterial({
          color: "#362015",
          roughness: 0.82,
        })
      );

      // Left hinged door
      const leftDoorPivot = new THREE.Group();
      leftDoorPivot.position.set(-width / 2, 0.08, frontZ);
      stageGroup.add(leftDoorPivot);

      const leftDoorFront = new THREE.Mesh(
        track(buildSplitDoorGeometry(doorHalfW, height, "left")),
        leftDoorMat
      );
      leftDoorFront.position.set(doorHalfW / 2, height / 2, 0.015);
      leftDoorFront.castShadow = true;
      leftDoorPivot.add(leftDoorFront);
      tagHit(leftDoorFront);

      const leftDoorBack = new THREE.Mesh(
        track(new THREE.PlaneGeometry(doorHalfW, height)),
        doorBackMat
      );
      leftDoorBack.rotation.y = Math.PI;
      leftDoorBack.position.set(doorHalfW / 2, height / 2, 0.01);
      leftDoorPivot.add(leftDoorBack);

      // Brass hinge barrel pins on left edge
      for (const hy of [height * 0.22, height * 0.78]) {
        const pin = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 8)),
          brassMat
        );
        pin.position.set(0, hy, 0.02);
        leftDoorPivot.add(pin);
      }

      // Right hinged door
      const rightDoorPivot = new THREE.Group();
      rightDoorPivot.position.set(width / 2, 0.08, frontZ);
      stageGroup.add(rightDoorPivot);

      const rightDoorFront = new THREE.Mesh(
        track(buildSplitDoorGeometry(doorHalfW, height, "right")),
        rightDoorMat
      );
      rightDoorFront.position.set(-doorHalfW / 2, height / 2, 0.015);
      rightDoorFront.castShadow = true;
      rightDoorPivot.add(rightDoorFront);
      tagHit(rightDoorFront);

      const rightDoorBack = new THREE.Mesh(
        track(new THREE.PlaneGeometry(doorHalfW, height)),
        doorBackMat
      );
      rightDoorBack.rotation.y = Math.PI;
      rightDoorBack.position.set(-doorHalfW / 2, height / 2, 0.01);
      rightDoorPivot.add(rightDoorBack);

      for (const hy of [height * 0.22, height * 0.78]) {
        const pin = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 8)),
          brassMat
        );
        pin.position.set(0, hy, 0.02);
        rightDoorPivot.add(pin);
      }

      // --- ARCHITECTURAL ROOF / CROWN GEOMETRY ---
      const roofMat = track(
        new THREE.MeshStandardMaterial({
          color: roofColor,
          roughness: 0.76,
        })
      );
      const roofBaseY = height + 0.1;

      if (roofStyle === "monastery") {
        // Stepped cream cornice + grand central gold onion dome + twin flanking domes
        const cornice = new THREE.Mesh(
          track(new THREE.BoxGeometry(width + 0.2, 0.22, depth + 0.2)),
          paperWallMat
        );
        cornice.position.y = roofBaseY + 0.11;
        cornice.castShadow = true;
        stageGroup.add(cornice);

        const mainDome = createOnionDome(goldDomeMat, 1.05);
        mainDome.position.set(0, roofBaseY + 0.22, 0);
        stageGroup.add(mainDome);

        const leftDome = createOnionDome(goldDomeMat, 0.62);
        leftDome.position.set(-width * 0.36, roofBaseY + 0.18, 0.05);
        stageGroup.add(leftDome);

        const rightDome = createOnionDome(goldDomeMat, 0.62);
        rightDome.position.set(width * 0.36, roofBaseY + 0.18, 0.05);
        stageGroup.add(rightDome);
      } else if (roofStyle === "cloister") {
        const cornice = new THREE.Mesh(
          track(new THREE.BoxGeometry(width + 0.24, 0.18, depth + 0.2)),
          paperWallMat
        );
        cornice.position.y = roofBaseY + 0.09;
        stageGroup.add(cornice);

        const dome = createOnionDome(goldDomeMat, 0.78);
        dome.position.set(0, roofBaseY + 0.18, 0);
        stageGroup.add(dome);
      } else if (roofStyle === "carriage") {
        // Curved lacquered carriage roof + luggage rail + wheels
        const coachRoof = new THREE.Mesh(
          track(
            new THREE.CylinderGeometry(
              depth * 0.52,
              depth * 0.56,
              width + 0.16,
              12,
              1,
              false,
              0,
              Math.PI
            )
          ),
          roofMat
        );
        coachRoof.rotation.z = Math.PI / 2;
        coachRoof.rotation.y = Math.PI / 2;
        coachRoof.scale.set(1, 0.42, 1);
        coachRoof.position.set(0, roofBaseY + 0.02, 0);
        coachRoof.castShadow = true;
        stageGroup.add(coachRoof);

        attachCarriageDetails(stageGroup, width);
      } else if (roofStyle === "gable" || roofStyle === "gableSnow") {
        // Steep Russian pitched gable roof (4-sided pyramid stretched) + chimney
        const roofCone = new THREE.Mesh(
          track(new THREE.ConeGeometry(Math.max(width, depth) * 0.78, 1.05, 4)),
          roofMat
        );
        roofCone.rotation.y = Math.PI / 4;
        roofCone.scale.set(width / Math.max(width, depth), 1, depth / Math.max(width, depth));
        roofCone.position.set(0, roofBaseY + 0.5, 0);
        roofCone.castShadow = true;
        stageGroup.add(roofCone);

        if (roofStyle === "gableSnow") {
          const snowCap = new THREE.Mesh(
            track(new THREE.ConeGeometry(Math.max(width, depth) * 0.8, 0.62, 4)),
            track(new THREE.MeshStandardMaterial({ color: "#eaf2fa", roughness: 0.9 }))
          );
          snowCap.rotation.y = Math.PI / 4;
          snowCap.scale.set(
            width / Math.max(width, depth),
            1,
            depth / Math.max(width, depth)
          );
          snowCap.position.set(0, roofBaseY + 0.74, 0);
          stageGroup.add(snowCap);
        }

        // Brick chimney
        const chimney = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.24, 0.65, 0.24)),
          track(new THREE.MeshStandardMaterial({ color: "#6e3425", roughness: 0.9 }))
        );
        chimney.position.set(width * 0.28, roofBaseY + 0.68, -depth * 0.15);
        chimney.castShadow = true;
        stageGroup.add(chimney);
      } else if (roofStyle === "mansard") {
        // Aristocratic snow-dusted mansard roof
        const mansard = new THREE.Mesh(
          track(new THREE.CylinderGeometry(width * 0.44, width * 0.64, 0.72, 4)),
          roofMat
        );
        mansard.rotation.y = Math.PI / 4;
        mansard.scale.set(1.06, 1, (depth / width) * 1.06);
        mansard.position.set(0, roofBaseY + 0.36, 0);
        mansard.castShadow = true;
        stageGroup.add(mansard);

        const snowTop = new THREE.Mesh(
          track(new THREE.BoxGeometry(width * 0.64, 0.1, depth * 0.64)),
          track(new THREE.MeshStandardMaterial({ color: "#eef5fc", roughness: 0.9 }))
        );
        snowTop.position.set(0, roofBaseY + 0.74, 0);
        stageGroup.add(snowTop);
      } else if (roofStyle === "courthouseCenter" || roofStyle === "courthouseWing") {
        // Neoclassical pediment or parapet
        const frieze = new THREE.Mesh(
          track(new THREE.BoxGeometry(width + 0.18, 0.22, depth + 0.18)),
          paperWallMat
        );
        frieze.position.set(0, roofBaseY + 0.1, 0);
        frieze.castShadow = true;
        stageGroup.add(frieze);

        if (roofStyle === "courthouseCenter") {
          // Classical triangular pediment with gilded crest
          const shape = new THREE.Shape();
          shape.moveTo(-width * 0.56, 0);
          shape.lineTo(0, 0.78);
          shape.lineTo(width * 0.56, 0);
          shape.closePath();
          const pedGeo = track(
            new THREE.ExtrudeGeometry(shape, { depth: depth + 0.1, bevelEnabled: false })
          );
          pedGeo.translate(0, 0, -(depth + 0.1) / 2);
          const pediment = new THREE.Mesh(pedGeo, paperWallMat);
          pediment.position.set(0, roofBaseY + 0.2, 0);
          pediment.castShadow = true;
          stageGroup.add(pediment);

          const crest = new THREE.Mesh(
            track(new THREE.OctahedronGeometry(0.16, 0)),
            brassMat
          );
          crest.position.set(0, roofBaseY + 0.52, depth / 2 + 0.08);
          stageGroup.add(crest);
        }
      }

      // --- FLOATING BRASS MEDALLION NAMEPLATE ---
      const medallionTex = track(
        createMedallionTexture(encounter.order, encounter.shortLabel, encounter.accentHex)
      );
      const medallionMat = track(
        new THREE.SpriteMaterial({
          map: medallionTex,
          transparent: true,
          depthTest: false,
        })
      );
      const medallionSprite = new THREE.Sprite(medallionMat);
      const medallionBaseY =
        roofBaseY +
        (roofStyle === "monastery"
          ? 2.25
          : roofStyle === "cloister"
            ? 1.75
            : roofStyle === "courthouseCenter"
              ? 1.48
              : 1.32);
      medallionSprite.position.set(0, medallionBaseY, 0.15);
      medallionSprite.scale.set(1.75, 0.66, 1);
      medallionSprite.renderOrder = 20;
      stageGroup.add(medallionSprite);
      tagHit(medallionSprite);

      // Register mechanical pop-up hinge
      hinges.push({
        pivot: foldPivot,
        delay: hingeDelay,
        currentFold: 0,
        velocity: 0,
      });

      // Register cutaway stage controller
      stages.push({
        encounter,
        rootGroup: placeGroup,
        worldCenter: new THREE.Vector3(position[0], position[1] + height * 0.55, position[2]),
        leftDoorPivot,
        rightDoorPivot,
        doorOpenAmount: 0,
        standeeMesh,
        interiorLight,
        flameMesh,
        medallionSprite,
        medallionBaseY,
        hitMeshes,
      });

      return placeGroup;
    }

    // Helper: add a hinged paper-cut tree flat
    function addHingedTree(
      parent: THREE.Group,
      hinges: HingePiece[],
      tex: THREE.CanvasTexture,
      x: number,
      z: number,
      scale: number,
      delay: number
    ) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.18, z);

      const mat = track(
        new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          alphaTest: 0.25,
          roughness: 0.85,
          side: THREE.DoubleSide,
        })
      );
      const card = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.15 * scale, 1.75 * scale)),
        mat
      );
      card.position.y = (1.75 * scale) / 2;
      card.castShadow = true;
      pivot.add(card);

      // Crossed second flat at subtle angle for rich 3D depth
      const card2 = card.clone();
      card2.rotation.y = Math.PI * 0.38;
      pivot.add(card2);

      parent.add(pivot);
      hinges.push({ pivot, delay, currentFold: 0, velocity: 0 });
    }

    // Helper: add a hinged decorative prop (fence, lamp, backdrop arch)
    function addHingedProp(
      parent: THREE.Group,
      hinges: HingePiece[],
      obj: THREE.Object3D,
      x: number,
      y: number,
      z: number,
      delay: number,
      rotY = 0
    ) {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      pivot.rotation.y = rotY;
      pivot.add(obj);
      parent.add(pivot);
      hinges.push({ pivot, delay, currentFold: 0, velocity: 0 });
    }

    // Shared foliage & troika cutout textures
    const birchGoldTex = track(createTreeCutoutTexture("birchGold"));
    const birchNightTex = track(createTreeCutoutTexture("birchNight"));
    const spruceSnowTex = track(createTreeCutoutTexture("spruceSnow"));
    const birchWinterTex = track(createTreeCutoutTexture("birchWinter"));
    const troikaDuskTex = track(createTroikaCutoutTexture("dusk"));
    const troikaNightTex = track(createTroikaCutoutTexture("night"));

    // --- BUILD ALL 4 ACT DIORAMAS ---
    const dioramas = new Map<SceneId, ActDiorama>();

    for (const act of ACTS) {
      const actGroup = new THREE.Group();
      const hinges: HingePiece[] = [];
      const stages: CutawayStageController[] = [];

      const leftPageTex = track(createBookPageTexture("left", act));
      const rightPageTex = track(createBookPageTexture("right", act));

      // Proscenium sky arch rising behind the upper margin of the book
      const archTex = track(createSkyArchTexture(act));
      const archMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(13.2, 5.4)),
        track(
          new THREE.MeshBasicMaterial({
            map: archTex,
            transparent: true,
            alphaTest: 0.1,
            side: THREE.DoubleSide,
          })
        )
      );
      archMesh.position.set(0, 2.7, 0);
      addHingedProp(actGroup, hinges, archMesh, 0, 0.12, -4.15, 0.04);

      if (act.id === "scene1") {
        // ACT I: Father Zossima (Monastery), Fyodor (Carriage Road), Ivan & Alyosha (Metropolis Tavern)
        const [zossima, fyodor, ivanRp, alyoshaRp] = act.encounters;

        actGroup.add(
          createCutawayStage({
            encounter: zossima,
            facadeStyle: "monastery",
            position: [-4.15, 0.24, -1.55],
            rotationY: 0.16,
            width: 2.35,
            height: 2.15,
            depth: 1.45,
            roofStyle: "monastery",
            hingeDelay: 0.12,
            hinges,
            stages,
          })
        );

        actGroup.add(
          createCutawayStage({
            encounter: fyodor,
            facadeStyle: "carriage",
            position: [-2.15, 0.25, 1.55],
            rotationY: 0.14,
            width: 2.05,
            height: 1.55,
            depth: 1.25,
            roofStyle: "carriage",
            roofColor: "#2e1312",
            hingeDelay: 0.22,
            hinges,
            stages,
          })
        );

        // Twin-bay Metropolis Tavern on the right page (Ivan left bay, Alyosha right bay)
        actGroup.add(
          createCutawayStage({
            encounter: ivanRp,
            facadeStyle: "tavern",
            signText: "СТОЛИЧНЫЙ",
            position: [1.95, 0.25, 0.35],
            rotationY: -0.1,
            width: 2.0,
            height: 1.95,
            depth: 1.35,
            roofStyle: "gable",
            roofColor: "#4f2616",
            hingeDelay: 0.3,
            hinges,
            stages,
          })
        );

        actGroup.add(
          createCutawayStage({
            encounter: alyoshaRp,
            facadeStyle: "tavern",
            signText: "ТРАКТИРЪ",
            position: [4.25, 0.25, 0.55],
            rotationY: -0.18,
            width: 2.0,
            height: 1.95,
            depth: 1.35,
            roofStyle: "gable",
            roofColor: "#4f2616",
            hingeDelay: 0.38,
            hinges,
            stages,
          })
        );

        // Golden autumn birch grove, picket fences & warm streetlamps
        addHingedTree(actGroup, hinges, birchGoldTex, -5.8, -2.1, 1.15, 0.16);
        addHingedTree(actGroup, hinges, birchGoldTex, -2.3, -2.55, 0.95, 0.2);
        addHingedTree(actGroup, hinges, birchGoldTex, -5.5, 1.4, 0.9, 0.26);
        addHingedTree(actGroup, hinges, birchGoldTex, 0.65, -2.3, 1.05, 0.24);
        addHingedTree(actGroup, hinges, birchGoldTex, 5.75, -1.5, 1.1, 0.32);
        addHingedTree(actGroup, hinges, birchGoldTex, 5.65, 2.2, 0.85, 0.42);

        // Orthodox bell tower flanking the Monastery on the Hill
        addHingedProp(actGroup, hinges, createBellTower(paperWallMat, goldDomeMat), -5.65, 0.24, -0.95, 0.16, 0.2);

        // Paper-cut carriage horse team drawing Fyodor's coach along the road
        const duskTroika = new THREE.Mesh(
          track(new THREE.PlaneGeometry(1.75, 1.05)),
          track(
            new THREE.MeshStandardMaterial({
              map: troikaDuskTex,
              transparent: true,
              alphaTest: 0.2,
              side: THREE.DoubleSide,
              roughness: 0.78,
            })
          )
        );
        duskTroika.position.y = 0.52;
        duskTroika.castShadow = true;
        addHingedProp(actGroup, hinges, duskTroika, -0.55, 0.22, 2.0, 0.26, -0.18);

        addHingedProp(actGroup, hinges, createPicketFence(2.1, "#bfa57c"), -4.6, 0.2, 0.2, 0.28, 0.18);
        addHingedProp(actGroup, hinges, createPicketFence(1.9, "#bfa57c"), 3.1, 0.2, 2.35, 0.42, -0.12);
        addHingedProp(actGroup, hinges, createStreetLamp("#ffe094"), 0.45, 0.18, 1.65, 0.34);
      } else if (act.id === "scene2") {
        // ACT II: Alyosha (Monastery Courtyard), Grushenka & Dmitry (Inn at Mokroe)
        const [alyosha, grushenka, dmitry] = act.encounters;

        actGroup.add(
          createCutawayStage({
            encounter: alyosha,
            facadeStyle: "cloister",
            position: [-3.75, 0.25, -0.25],
            rotationY: 0.16,
            width: 2.4,
            height: 2.15,
            depth: 1.45,
            roofStyle: "cloister",
            hingeDelay: 0.14,
            hinges,
            stages,
          })
        );

        actGroup.add(
          createCutawayStage({
            encounter: grushenka,
            facadeStyle: "mokroe",
            signText: "МОКРОЕ · ЗАЛЪ",
            position: [1.9, 0.25, -0.55],
            rotationY: -0.08,
            width: 2.2,
            height: 2.15,
            depth: 1.4,
            roofStyle: "gable",
            roofColor: "#4a1f16",
            hingeDelay: 0.24,
            hinges,
            stages,
          })
        );

        actGroup.add(
          createCutawayStage({
            encounter: dmitry,
            facadeStyle: "mokroe",
            signText: "КОМНАТА",
            position: [4.4, 0.25, 0.75],
            rotationY: -0.22,
            width: 2.15,
            height: 1.95,
            depth: 1.38,
            roofStyle: "gable",
            roofColor: "#3d1b15",
            hingeDelay: 0.34,
            hinges,
            stages,
          })
        );

        // Starlit silver birches & glowing Mokroe lantern posts
        addHingedTree(actGroup, hinges, birchNightTex, -5.7, -1.7, 1.15, 0.18);
        addHingedTree(actGroup, hinges, birchNightTex, -1.6, -2.4, 1.0, 0.22);
        addHingedTree(actGroup, hinges, birchNightTex, -5.2, 2.0, 0.9, 0.28);
        addHingedTree(actGroup, hinges, birchNightTex, 4.9, -2.2, 1.1, 0.3);
        addHingedTree(actGroup, hinges, birchNightTex, 5.9, 2.0, 0.85, 0.4);

        // Festive Mokroe lantern garland & nocturnal troika silhouette waiting outside the inn
        addHingedProp(actGroup, hinges, createLanternGarland(2.85), 3.15, 0.22, 0.15, 0.32, -0.35);

        const nightTroika = new THREE.Mesh(
          track(new THREE.PlaneGeometry(1.75, 1.05)),
          track(
            new THREE.MeshStandardMaterial({
              map: troikaNightTex,
              transparent: true,
              alphaTest: 0.2,
              side: THREE.DoubleSide,
              roughness: 0.78,
            })
          )
        );
        nightTroika.position.y = 0.52;
        nightTroika.castShadow = true;
        addHingedProp(actGroup, hinges, nightTroika, 1.35, 0.2, 2.15, 0.36, 0.12);

        addHingedProp(actGroup, hinges, createPicketFence(2.2, "#73829e"), -3.6, 0.2, 1.95, 0.26, 0.1);
        addHingedProp(actGroup, hinges, createStreetLamp("#ffbe66"), 0.55, 0.18, 1.25, 0.32);
        addHingedProp(actGroup, hinges, createStreetLamp("#ffbe66"), 3.15, 0.18, 2.3, 0.38);
      } else if (act.id === "scene3") {
        // ACT III: Smerdyakov (Cottage), Ivan (Snowy Lane), Ivan's Devil (Ivan's Parlor)
        const [smerdyakov, ivan, devil] = act.encounters;

        actGroup.add(
          createCutawayStage({
            encounter: smerdyakov,
            facadeStyle: "cottage",
            position: [-4.45, 0.25, -0.75],
            rotationY: 0.2,
            width: 2.15,
            height: 1.85,
            depth: 1.35,
            roofStyle: "gableSnow",
            roofColor: "#262d38",
            hingeDelay: 0.14,
            hinges,
            stages,
          })
        );

        actGroup.add(
          createCutawayStage({
            encounter: ivan,
            facadeStyle: "snowyAlcove",
            position: [-1.15, 0.23, 1.35],
            rotationY: 0.08,
            width: 2.05,
            height: 1.85,
            depth: 1.3,
            roofStyle: "gableSnow",
            roofColor: "#202c3d",
            hingeDelay: 0.24,
            hinges,
            stages,
          })
        );

        actGroup.add(
          createCutawayStage({
            encounter: devil,
            facadeStyle: "townhouse",
            position: [3.45, 0.25, -0.25],
            rotationY: -0.18,
            width: 2.45,
            height: 2.2,
            depth: 1.48,
            roofStyle: "mansard",
            roofColor: "#2f394a",
            hingeDelay: 0.34,
            hinges,
            stages,
          })
        );

        // Snow-laden Russian spruces, frost birches, and lonely glowing gas lamps
        addHingedTree(actGroup, hinges, spruceSnowTex, -5.85, -2.0, 1.15, 0.18);
        addHingedTree(actGroup, hinges, spruceSnowTex, -2.55, -2.35, 1.05, 0.2);
        addHingedTree(actGroup, hinges, birchWinterTex, -5.4, 1.9, 0.92, 0.26);
        addHingedTree(actGroup, hinges, spruceSnowTex, 1.25, -2.2, 1.1, 0.28);
        addHingedTree(actGroup, hinges, birchWinterTex, 5.65, -1.6, 1.05, 0.34);
        addHingedTree(actGroup, hinges, spruceSnowTex, 5.55, 1.95, 0.92, 0.4);

        addHingedProp(actGroup, hinges, createPicketFence(2.0, "#c8d6e6"), -3.4, 0.2, 2.2, 0.3, 0.12);
        addHingedProp(actGroup, hinges, createStreetLamp("#d6e8ff"), 0.5, 0.18, 1.9, 0.32);
        addHingedProp(actGroup, hinges, createStreetLamp("#ffd494"), 1.65, 0.18, 0.9, 0.38);
      } else {
        // ACT IV: Grand 3-chamber Skotoprigonyevsk Courthouse (Katerina, Fetyukovich, Dmitry)
        const [katerina, fetyukovich, dmitry] = act.encounters;

        actGroup.add(
          createCutawayStage({
            encounter: katerina,
            facadeStyle: "courthouse",
            signText: "СВИДѢТЕЛИ",
            position: [-3.95, 0.25, 0.15],
            rotationY: 0.18,
            width: 2.25,
            height: 2.05,
            depth: 1.42,
            roofStyle: "courthouseWing",
            hingeDelay: 0.14,
            hinges,
            stages,
          })
        );

        actGroup.add(
          createCutawayStage({
            encounter: fetyukovich,
            facadeStyle: "courthouse",
            signText: "ОКРУЖНОЙ СУДЪ",
            position: [0.0, 0.2, -0.85],
            rotationY: 0,
            width: 2.55,
            height: 2.3,
            depth: 1.5,
            roofStyle: "courthouseCenter",
            hingeDelay: 0.24,
            hinges,
            stages,
          })
        );

        actGroup.add(
          createCutawayStage({
            encounter: dmitry,
            facadeStyle: "courthouse",
            signText: "ПОДСУДИМЫЙ",
            position: [3.95, 0.25, 0.15],
            rotationY: -0.18,
            width: 2.25,
            height: 2.05,
            depth: 1.42,
            roofStyle: "courthouseWing",
            hingeDelay: 0.34,
            hinges,
            stages,
          })
        );

        // Crisp winter birches & formal courthouse entrance lanterns
        addHingedTree(actGroup, hinges, birchWinterTex, -5.8, -1.65, 1.05, 0.18);
        addHingedTree(actGroup, hinges, birchWinterTex, -2.2, -2.5, 0.95, 0.22);
        addHingedTree(actGroup, hinges, birchWinterTex, 2.2, -2.5, 0.95, 0.26);
        addHingedTree(actGroup, hinges, birchWinterTex, 5.8, -1.65, 1.05, 0.32);

        addHingedProp(actGroup, hinges, createStreetLamp("#fff1cc"), -1.85, 0.18, 1.45, 0.32);
        addHingedProp(actGroup, hinges, createStreetLamp("#fff1cc"), 1.85, 0.18, 1.45, 0.36);
        addHingedProp(actGroup, hinges, createPicketFence(2.0, "#d4c3a3"), 0, 0.18, 2.35, 0.4, 0);
      }

      // Initialize inactive acts folded flat & hidden
      const isInitial = act.id === initialAct.id;
      actGroup.visible = isInitial;
      for (const h of hinges) {
        h.currentFold = isInitial ? 1 : 0; // Start slightly unfolded, then pop up on first load!
        if (isInitial) {
          h.currentFold = 0; // Trigger gratifying opening unfold right on page load!
          h.pivot.rotation.x = -Math.PI / 2;
        } else {
          h.pivot.rotation.x = -Math.PI / 2;
        }
      }

      bookGroup.add(actGroup);
      dioramas.set(act.id, {
        act,
        group: actGroup,
        hinges,
        stages,
        leftPageTex,
        rightPageTex,
      });
    }

    // Apply initial page textures
    const initialDiorama = dioramas.get(initialAct.id)!;
    leftPageMat.map = initialDiorama.leftPageTex;
    rightPageMat.map = initialDiorama.rightPageTex;
    leftPageMat.needsUpdate = true;
    rightPageMat.needsUpdate = true;

    // --- ATMOSPHERIC PARTICLE SYSTEM (Gold dust / Fireflies / Falling Snow / Sunlit Motes) ---
    const PARTICLE_COUNT = 260;
    const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
    const particlePhases = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 16;
      particlePositions[i * 3 + 1] = 0.4 + Math.random() * 6.8;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 12;
      particlePhases[i] = Math.random() * Math.PI * 2;
    }
    const particleGeo = track(new THREE.BufferGeometry());
    particleGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3)
    );
    const particleSprite = track(createParticleSprite());
    const particleMat = track(
      new THREE.PointsMaterial({
        map: particleSprite,
        color: new THREE.Color(initialAct.atmosphere.particleHex),
        size: 0.22,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // --- PAGE-TURN & UNFOLD TRANSITION STATE MACHINE ---
    let displayedScene: SceneId = initialAct.id;
    let transitionState: "idle" | "folding" | "turning" | "unfolding" = "unfolding";
    let transitionTimer = 0;
    let turnDirection: 1 | -1 = 1;
    let pendingScene: SceneId | null = null;

    // --- CAMERA RIG & INTERACTION STATE ---
    let yaw = 0;
    let targetYaw = 0;
    let pitch = 0.58;
    let targetPitch = 0.58;
    let distance = 13.6;
    let targetDistance = 13.6;
    let panX = 0;
    let targetPanX = 0;
    let panZ = 0.2;
    let targetPanZ = 0.2;

    const currentCamPos = new THREE.Vector3(0, 8.8, 12.6);
    const currentLookAt = new THREE.Vector3(0, 0.85, 0);

    let isDragging = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let dragMoved = 0;
    let mouseNdcX = 0;
    let mouseNdcY = 0;
    let hoveredEncounterId: string | null = null;

    const keysHeld = new Set<string>();
    const raycaster = new THREE.Raycaster();
    const pointerVec = new THREE.Vector2();
    const tempVec = new THREE.Vector3();

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouseNdcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouseNdcY = -((clientY - rect.top) / rect.height) * 2 + 1;
      pointerVec.set(mouseNdcX, mouseNdcY);
    };

    const raycastActiveStages = (): CutawayStageController | null => {
      const activeDiorama = dioramas.get(displayedScene);
      if (!activeDiorama || !activeDiorama.group.visible) return null;
      const targets: THREE.Object3D[] = [];
      for (const st of activeDiorama.stages) {
        targets.push(...st.hitMeshes);
      }
      raycaster.setFromCamera(pointerVec, camera);
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length === 0) return null;
      const encId = hits[0].object.userData.encounterId as string | undefined;
      if (!encId) return null;
      return activeDiorama.stages.find((s) => s.encounter.id === encId) ?? null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      isDragging = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      dragMoved = 0;
      updatePointerNdc(e.clientX, e.clientY);
    };

    const handlePointerMove = (e: PointerEvent) => {
      updatePointerNdc(e.clientX, e.clientY);
      if (isDragging) {
        const dx = e.clientX - pointerDownX;
        const dy = e.clientY - pointerDownY;
        dragMoved += Math.hypot(dx, dy);
        pointerDownX = e.clientX;
        pointerDownY = e.clientY;

        if (!selectedIdRef.current) {
          targetYaw = THREE.MathUtils.clamp(targetYaw - dx * 0.0042, -0.68, 0.68);
          targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.0036, 0.26, 1.05);
        }
      } else {
        const hitStage = raycastActiveStages();
        if (hitStage) {
          hoveredEncounterId = hitStage.encounter.id;
          renderer.domElement.style.cursor = "pointer";
          if (onHoverRef.current) {
            tempVec.copy(hitStage.worldCenter);
            tempVec.y += 1.45;
            tempVec.project(camera);
            const rect = renderer.domElement.getBoundingClientRect();
            const sx = (tempVec.x * 0.5 + 0.5) * rect.width;
            const sy = (-tempVec.y * 0.5 + 0.5) * rect.height;
            onHoverRef.current({ encounter: hitStage.encounter, x: sx, y: sy });
          }
        } else {
          if (hoveredEncounterId !== null) {
            hoveredEncounterId = null;
            renderer.domElement.style.cursor = "grab";
            onHoverRef.current?.(null);
          }
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      updatePointerNdc(e.clientX, e.clientY);
      if (dragMoved < 7) {
        const hitStage = raycastActiveStages();
        if (hitStage) {
          onSelectRef.current(hitStage.encounter.id);
        }
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (selectedIdRef.current) return;
      e.preventDefault();
      targetDistance = THREE.MathUtils.clamp(
        targetDistance + e.deltaY * 0.0065,
        7.4,
        16.8
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      keysHeld.add(e.key.toLowerCase());
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysHeld.delete(e.key.toLowerCase());
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    renderer.domElement.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("resize", handleResize);

    // --- MAIN 60FPS ANIMATION LOOP ---
    let animId = 0;
    const clock = new THREE.Clock();
    const targetBgColor = new THREE.Color();
    const targetFogColor = new THREE.Color();
    const targetKeyColor = new THREE.Color();
    const targetFillColor = new THREE.Color();
    const targetRimColor = new THREE.Color();
    const targetParticleColor = new THREE.Color();

    const animate = () => {
      animId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // 1. Detect requested Act change -> kick off fold -> page-turn -> unfold sequence
      if (activeSceneRef.current !== displayedScene && pendingScene !== activeSceneRef.current) {
        const fromIdx = ACTS.findIndex((a) => a.id === displayedScene);
        const toIdx = ACTS.findIndex((a) => a.id === activeSceneRef.current);
        turnDirection = toIdx >= fromIdx ? 1 : -1;
        pendingScene = activeSceneRef.current;
        transitionState = "folding";
        transitionTimer = 0;
        hoveredEncounterId = null;
        onHoverRef.current?.(null);
      }

      // 2. Drive mechanical pop-up hinges & physical parchment page turn
      const currentDiorama = dioramas.get(displayedScene)!;
      if (transitionState === "folding") {
        transitionTimer += dt;
        let allFolded = true;
        for (const h of currentDiorama.hinges) {
          h.currentFold = Math.max(0, h.currentFold - dt * 2.9);
          h.pivot.rotation.x = THREE.MathUtils.lerp(-Math.PI / 2, 0, h.currentFold);
          if (h.currentFold > 0.02) allFolded = false;
        }
        if (allFolded || transitionTimer > 0.44) {
          currentDiorama.group.visible = false;
          transitionState = "turning";
          transitionTimer = 0;
          turnLeafPivot.visible = true;
          turnLeafPivot.rotation.z = turnDirection === 1 ? 0 : Math.PI;
          turnLeafMat.color.set(currentDiorama.act.atmosphere.pageTintHex);
        }
      } else if (transitionState === "turning") {
        transitionTimer += dt;
        const dur = 0.56;
        const p = Math.min(1, transitionTimer / dur);
        // Smooth cubic ease-in-out
        const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        turnLeafPivot.rotation.z =
          turnDirection === 1 ? ease * Math.PI : (1 - ease) * Math.PI;

        // Swap spread parchment textures right as the turning leaf passes vertical
        if (p >= 0.5 && pendingScene && displayedScene !== pendingScene) {
          displayedScene = pendingScene;
          const nextDiorama = dioramas.get(displayedScene)!;
          leftPageMat.map = nextDiorama.leftPageTex;
          rightPageMat.map = nextDiorama.rightPageTex;
          leftPageMat.needsUpdate = true;
          rightPageMat.needsUpdate = true;
          for (const h of nextDiorama.hinges) {
            h.currentFold = 0;
            h.velocity = 0;
            h.pivot.rotation.x = -Math.PI / 2;
          }
          nextDiorama.group.visible = true;
        }

        if (p >= 1) {
          turnLeafPivot.visible = false;
          pendingScene = null;
          transitionState = "unfolding";
          transitionTimer = 0;
        }
      } else if (transitionState === "unfolding") {
        transitionTimer += dt;
        let allSettled = true;
        for (const h of currentDiorama.hinges) {
          if (transitionTimer < h.delay) {
            allSettled = false;
            continue;
          }
          // Damped spring physics toward upright (1.0) for crisp mechanical pop-up bounce
          const force = (1.0 - h.currentFold) * 58;
          h.velocity = (h.velocity + force * dt) * Math.exp(-8.5 * dt);
          h.currentFold += h.velocity * dt;
          const angle = THREE.MathUtils.lerp(-Math.PI / 2, 0, h.currentFold);
          h.pivot.rotation.x = THREE.MathUtils.clamp(angle, -Math.PI / 2, 0.14);
          if (Math.abs(1.0 - h.currentFold) > 0.008 || Math.abs(h.velocity) > 0.02) {
            allSettled = false;
          }
        }
        if (allSettled) {
          for (const h of currentDiorama.hinges) {
            h.currentFold = 1;
            h.pivot.rotation.x = 0;
          }
          transitionState = "idle";
        }
      }

      // 3. Smoothly interpolate atmosphere lighting & fog per Act
      const targetAct = dioramas.get(displayedScene)!.act;
      const atmo = targetAct.atmosphere;
      const lerpAmt = 1 - Math.exp(-3.2 * dt);
      currentBg.lerp(targetBgColor.set(atmo.bgHex), lerpAmt);
      currentFog.lerp(targetFogColor.set(atmo.fogHex), lerpAmt);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(currentFog);
      }
      keyLight.color.lerp(targetKeyColor.set(atmo.keyLightHex), lerpAmt);
      keyLight.intensity = THREE.MathUtils.lerp(
        keyLight.intensity,
        atmo.keyLightIntensity,
        lerpAmt
      );
      fillLight.color.lerp(targetFillColor.set(atmo.fillLightHex), lerpAmt);
      fillLight.intensity = THREE.MathUtils.lerp(
        fillLight.intensity,
        atmo.fillLightIntensity,
        lerpAmt
      );
      rimLight.color.lerp(targetRimColor.set(atmo.rimLightHex), lerpAmt);
      particleMat.color.lerp(targetParticleColor.set(atmo.particleHex), lerpAmt);

      // 4. Animate cutaway stage hinged doors, interior candlelight flicker, standees & medallions
      const activeDiorama = dioramas.get(displayedScene)!;
      const stageReady =
        transitionState === "idle" ||
        (transitionState === "unfolding" && transitionTimer > 0.48);
      let focusedStage: CutawayStageController | null = null;

      for (const st of activeDiorama.stages) {
        const isSelected = selectedIdRef.current === st.encounter.id;
        const isHovered = hoveredEncounterId === st.encounter.id;
        if (isSelected && stageReady) focusedStage = st;

        // Physically swing brass-hinged front paper doors open (~118 deg) once upright, slight ajar peek on hover
        const targetOpen = isSelected && stageReady ? 1.0 : isHovered && stageReady ? 0.16 : 0.0;
        st.doorOpenAmount = THREE.MathUtils.lerp(
          st.doorOpenAmount,
          targetOpen,
          1 - Math.exp(-7.5 * dt)
        );
        const swingAngle = st.doorOpenAmount * 2.08;
        st.leftDoorPivot.rotation.y = -swingAngle;
        st.rightDoorPivot.rotation.y = swingAngle;

        // Warm interior candle light flicker when open
        const flicker =
          Math.sin(elapsed * 9.3 + st.encounter.order * 1.7) * 0.14 +
          Math.sin(elapsed * 17.1 + st.encounter.order) * 0.07;
        const targetLight = isSelected ? 2.65 + flicker : isHovered ? 0.95 : 0.22;
        st.interiorLight.intensity = THREE.MathUtils.lerp(
          st.interiorLight.intensity,
          targetLight,
          1 - Math.exp(-6 * dt)
        );
        st.flameMesh.scale.setScalar(isSelected ? 1.15 + flicker * 0.5 : 0.85);

        // Standee subtly steps forward slightly when stage opens
        const targetStandeeZ = isSelected ? 0.08 : -0.14;
        st.standeeMesh.position.z = THREE.MathUtils.lerp(
          st.standeeMesh.position.z,
          targetStandeeZ,
          1 - Math.exp(-6 * dt)
        );

        // Medallion gentle float + hide when actively inside focused conversation so view stays uncluttered
        const bob = Math.sin(elapsed * 2.1 + st.encounter.order) * 0.07;
        st.medallionSprite.position.y = st.medallionBaseY + bob + (isHovered ? 0.16 : 0);
        const medScale = isSelected ? 0.001 : isHovered ? 1.16 : 1.0;
        st.medallionSprite.scale.set(1.75 * medScale, 0.66 * medScale, 1);
      }

      // 5. Keyboard navigation in overview explore mode (W/S glide depth, A/D pan pages)
      if (!selectedIdRef.current) {
        const panSpeed = 5.4 * dt;
        const zoomSpeed = 6.2 * dt;
        if (keysHeld.has("w") || keysHeld.has("arrowup")) {
          targetDistance = Math.max(7.4, targetDistance - zoomSpeed);
        }
        if (keysHeld.has("s") || keysHeld.has("arrowdown")) {
          targetDistance = Math.min(16.8, targetDistance + zoomSpeed);
        }
        if (keysHeld.has("a") || keysHeld.has("arrowleft")) {
          targetPanX = Math.max(-4.4, targetPanX - panSpeed);
        }
        if (keysHeld.has("d") || keysHeld.has("arrowright")) {
          targetPanX = Math.min(4.4, targetPanX + panSpeed);
        }
      }

      // 6. Camera glide: Overview orbit/parallax vs Focused Cutaway Swoop
      const desiredCamPos = new THREE.Vector3();
      const desiredLookAt = new THREE.Vector3();

      if (focusedStage) {
        // Compute world forward normal of this stage so camera swoops directly in front of the open doors
        const stagePos = focusedStage.rootGroup.position;
        const rotY = focusedStage.rootGroup.rotation.y;
        const forward = new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY));
        const right = new THREE.Vector3(Math.cos(rotY), 0, -Math.sin(rotY));

        // Offset look-at slightly to the right so the illuminated cutaway theater sits beautifully on the left half beside the right-hand chat drawer!
        const isWideViewport = container.clientWidth >= 900;
        const sideShift = isWideViewport ? 1.12 : 0;

        desiredLookAt
          .copy(stagePos)
          .add(new THREE.Vector3(0, 1.12, 0))
          .addScaledVector(right, sideShift);

        desiredCamPos
          .copy(stagePos)
          .add(new THREE.Vector3(0, 1.52, 0))
          .addScaledVector(forward, 4.15)
          .addScaledVector(right, sideShift * 0.92);
      } else {
        // Smooth orbit + subtle tilt-shift mouse parallax in book overview
        yaw = THREE.MathUtils.lerp(yaw, targetYaw, 1 - Math.exp(-6.5 * dt));
        pitch = THREE.MathUtils.lerp(pitch, targetPitch, 1 - Math.exp(-6.5 * dt));
        distance = THREE.MathUtils.lerp(distance, targetDistance, 1 - Math.exp(-6.5 * dt));
        panX = THREE.MathUtils.lerp(panX, targetPanX, 1 - Math.exp(-6.5 * dt));
        panZ = THREE.MathUtils.lerp(panZ, targetPanZ, 1 - Math.exp(-6.5 * dt));

        const parallaxYaw = isDragging ? 0 : mouseNdcX * 0.055;
        const parallaxPitch = isDragging ? 0 : -mouseNdcY * 0.035;
        const finalYaw = yaw + parallaxYaw;
        const finalPitch = THREE.MathUtils.clamp(pitch + parallaxPitch, 0.24, 1.12);

        desiredLookAt.set(panX, 0.75, panZ);
        desiredCamPos.set(
          panX + Math.sin(finalYaw) * Math.cos(finalPitch) * distance,
          0.75 + Math.sin(finalPitch) * distance,
          panZ + Math.cos(finalYaw) * Math.cos(finalPitch) * distance
        );
      }

      const camSmooth = 1 - Math.exp(-4.8 * dt);
      currentCamPos.lerp(desiredCamPos, camSmooth);
      currentLookAt.lerp(desiredLookAt, camSmooth);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentLookAt);

      // 7. Animate per-act atmospheric particles
      const pAttr = particleGeo.attributes.position as THREE.BufferAttribute;
      const pStyle = atmo.particleStyle;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        let px = pAttr.getX(i);
        let py = pAttr.getY(i);
        let pz = pAttr.getZ(i);
        const phase = particlePhases[i];

        if (pStyle === "snow") {
          py -= dt * (1.25 + (i % 5) * 0.14);
          px += Math.sin(elapsed * 1.3 + phase) * dt * 0.85 + dt * 0.35;
          pz += Math.cos(elapsed * 0.9 + phase) * dt * 0.35;
          if (py < 0.2) {
            py = 6.8;
            px = (Math.random() - 0.5) * 16;
            pz = (Math.random() - 0.5) * 12;
          }
        } else if (pStyle === "fireflies") {
          px += Math.sin(elapsed * 0.9 + phase) * dt * 0.35;
          py += Math.cos(elapsed * 1.2 + phase) * dt * 0.22;
          pz += Math.sin(elapsed * 0.7 + phase * 1.4) * dt * 0.28;
          if (py < 0.45) py = 0.45;
          if (py > 5.8) py = 5.8;
        } else {
          // Drifting gold dust / crisp morning sunlit motes
          py += dt * 0.14 + Math.sin(elapsed * 0.7 + phase) * dt * 0.08;
          px += Math.cos(elapsed * 0.5 + phase) * dt * 0.14;
          if (py > 6.6) {
            py = 0.4;
            px = (Math.random() - 0.5) * 15;
          }
        }
        pAttr.setXYZ(i, px, py, pz);
      }
      pAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(animId);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      renderer.domElement.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("resize", handleResize);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            for (const m of obj.material) m.dispose();
          } else {
            obj.material.dispose();
          }
        }
      });
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        className="fixed inset-0 h-full w-full select-none overflow-hidden"
        aria-label="Interactive 3D pop-up book of Skotoprigonyevsk"
      />
      <div
        ref={fallbackRef}
        className="hidden fixed inset-0 flex items-center justify-center bg-[#120b08] text-[#f2e6cf] p-8 text-center"
      >
        <div className="max-w-md border border-[#d4af68]/40 bg-[#1a100c] p-8 rounded-lg">
          <h2 className="font-display text-2xl text-[#ebd094] mb-3">
            The Pop-Up Stage Awaits WebGL
          </h2>
          <p className="font-serif text-[#d7c6a9] leading-relaxed">
            Your browser could not initialize a 3D WebGL context for the unfolding book
            stage. You may still select any Act and character below to converse with the
            residents of Skotoprigonyevsk.
          </p>
        </div>
      </div>
    </>
  );
}

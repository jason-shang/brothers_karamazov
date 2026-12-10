"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { getActById, type CharacterEncounter, type SceneId } from "@/lib/storyData";
import {
  createBullionFringeTexture,
  createMahoganyTexture,
  createParticleTexture,
  createPedimentCrestTexture,
  createStagePlankTexture,
  createTarnishedGiltTexture,
  createVelvetTexture,
} from "@/lib/theatreTextures";
import {
  buildActStageSet,
  createMarionettePuppet,
  syncMarionetteStrings,
  type ActStageHandle,
  type MarionetteRig,
} from "@/lib/puppetBuilder";

interface PuppetTheatreCanvasProps {
  sceneId: SceneId;
  selectedCharacter: string | null;
  isSpeaking: boolean;
  onSelectCharacter: (characterKey: string) => void;
}

type CurtainPhase = "opening" | "open" | "closing" | "closed";

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function createPleatedCurtainGeometry(
  width: number,
  height: number,
  pleats: number
): THREE.PlaneGeometry {
  const geom = new THREE.PlaneGeometry(width, height, 40, 16);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = (x + width * 0.5) / width;
    const v = (y + height * 0.5) / height;
    const pleatZ = Math.sin(u * Math.PI * 2 * pleats) * 0.14 * (0.65 + 0.35 * (1 - v));
    pos.setZ(i, pleatZ);
  }
  geom.computeVertexNormals();
  return geom;
}

function createScallopedValanceGeometry(width: number, height: number): THREE.PlaneGeometry {
  const geom = new THREE.PlaneGeometry(width, height, 64, 8);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = (x + width * 0.5) / width;
    const v = (y + height * 0.5) / height;
    // Scalloped bottom edge (v === 0)
    if (v < 0.45) {
      const scallop = Math.abs(Math.sin(u * Math.PI * 6)) * 0.22 * (1 - v / 0.45);
      pos.setY(i, y - scallop);
    }
    const waveZ = Math.sin(u * Math.PI * 24) * 0.055;
    pos.setZ(i, waveZ);
  }
  geom.computeVertexNormals();
  return geom;
}

export default function PuppetTheatreCanvas({
  sceneId,
  selectedCharacter,
  isSpeaking,
  onSelectCharacter,
}: PuppetTheatreCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const [renderedSceneId, setRenderedSceneId] = useState<SceneId>(sceneId);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [intermissionAct, setIntermissionAct] = useState<{
    numeral: string;
    title: string;
    timeLabel: string;
  } | null>(null);
  const [curtainsHiddenForLabels, setCurtainsHiddenForLabels] = useState<boolean>(false);

  // Refs synced to props so the single 60fps Three.js loop reads fresh state without rebuilding the WebGL context
  const desiredSceneRef = useRef<SceneId>(sceneId);
  const renderedSceneRef = useRef<SceneId>(sceneId);
  const selectedCharRef = useRef<string | null>(selectedCharacter);
  const isSpeakingRef = useRef<boolean>(isSpeaking);
  const hoveredKeyRef = useRef<string | null>(null);
  const hoveredFromDomRef = useRef<string | null>(null);
  const onSelectRef = useRef(onSelectCharacter);

  useEffect(() => {
    desiredSceneRef.current = sceneId;
  }, [sceneId]);

  useEffect(() => {
    selectedCharRef.current = selectedCharacter;
  }, [selectedCharacter]);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    onSelectRef.current = onSelectCharacter;
  }, [onSelectCharacter]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0605);
    scene.fog = new THREE.FogExp2(0x110807, 0.022);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.set(0, 2.62, 11.4);
    camera.lookAt(0, 2.42, 0);

    // Warm theatrical base illumination
    const ambientLight = new THREE.AmbientLight(0xffebd2, 0.34);
    const hemiLight = new THREE.HemisphereLight(0xffe6c2, 0x26130d, 0.28);
    scene.add(ambientLight, hemiLight);

    // Main front-overhead warm theatrical wash
    const keyLight = new THREE.DirectionalLight(0xffdfb5, 1.42);
    keyLight.position.set(1.2, 6.2, 6.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -2;
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    // Subtle cool theatrical rim light from fly loft for depth separation
    const rimLight = new THREE.DirectionalLight(0x9ab8e8, 0.22);
    rimLight.position.set(-2.5, 5.5, -2.5);
    scene.add(rimLight);

    // Dedicated Theatrical Follow-Spot for hovered or selected puppet
    const followSpotTarget = new THREE.Object3D();
    followSpotTarget.position.set(0, 1.5, 0);
    scene.add(followSpotTarget);

    const followSpot = new THREE.SpotLight(0xffdfb0, 0, 15, Math.PI / 6.5, 0.58, 1.15);
    followSpot.position.set(0, 5.3, 4.4);
    followSpot.castShadow = true;
    followSpot.shadow.mapSize.set(512, 512);
    followSpot.shadow.bias = -0.0005;
    followSpot.target = followSpotTarget;
    scene.add(followSpot);

    // Shared architectural materials & textures
    const plankTex = createStagePlankTexture();
    const mahoganyTex = createMahoganyTexture();
    const velvetTex = createVelvetTexture();
    const crestTex = createPedimentCrestTexture();
    const giltTex = createTarnishedGiltTexture();
    const fringeTex = createBullionFringeTexture();
    const particleTex = createParticleTexture();

    const mahoganyMat = new THREE.MeshStandardMaterial({
      map: mahoganyTex,
      roughness: 0.44,
      metalness: 0.12,
    });

    const goldLeafMat = new THREE.MeshStandardMaterial({
      map: giltTex,
      color: 0xe2c17c,
      roughness: 0.62,
      metalness: 0.55,
    });

    const velvetMat = new THREE.MeshStandardMaterial({
      map: velvetTex,
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0,
      side: THREE.DoubleSide,
    });

    // === 1. WOODEN STAGE FLOOR & CURVED APRON ===
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const stageFloor = new THREE.Mesh(
      new THREE.BoxGeometry(15.2, 0.6, 7.6),
      new THREE.MeshStandardMaterial({
        map: plankTex,
        roughness: 0.68,
        metalness: 0.08,
      })
    );
    stageFloor.position.set(0, -0.3, -0.8);
    stageFloor.receiveShadow = true;
    stageGroup.add(stageFloor);

    // Front dark mahogany apron fascia + brass lip
    const apronLip = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.12, 0.18), goldLeafMat);
    apronLip.position.set(0, -0.02, 2.95);
    stageGroup.add(apronLip);

    // Row of 7 Glowing Brass Shell Footlights along the stage apron
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0 });
    for (let i = -3; i <= 3; i++) {
      const fx = i * 1.48;
      const shellGroup = new THREE.Group();
      shellGroup.position.set(fx, 0.01, 2.34);

      const hood = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 14, 10, 0, Math.PI, 0, Math.PI * 0.6),
        goldLeafMat
      );
      hood.rotation.y = Math.PI;
      hood.position.y = 0.02;

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), bulbMat);
      bulb.position.set(0, 0.07, -0.04);

      shellGroup.add(hood, bulb);
      stageGroup.add(shellGroup);
    }

    // Warm upward footlight glow pools across the puppet line
    const footLightXs = [-3.2, 0, 3.2];
    const footLights: THREE.PointLight[] = footLightXs.map((fx) => {
      const fl = new THREE.PointLight(0xffb45c, 3.0, 7.6, 1.45);
      fl.position.set(fx, 0.52, 1.95);
      stageGroup.add(fl);
      return fl;
    });

    footLights[1].castShadow = true;
    footLights[1].shadow.mapSize.set(512, 512);
    footLights[1].shadow.bias = -0.001;

    // === 2. GILDED MAHOGANY PROSCENIUM ARCH & PEDIMENT CREST ===
    const prosceniumGroup = new THREE.Group();
    prosceniumGroup.position.set(0, 0, 1.92);
    scene.add(prosceniumGroup);

    // Left & right mahogany columns + gilded inner bead + capitals
    for (const side of [-1, 1]) {
      const colX = side * 6.08;
      const column = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.2, 0.65), mahoganyMat);
      column.position.set(colX, 2.85, 0);
      prosceniumGroup.add(column);

      // Outer theatre wing mask so edges stay deep mahogany-black on ultra-wide monitors
      const outerMask = new THREE.Mesh(new THREE.BoxGeometry(6.5, 9.0, 0.4), mahoganyMat);
      outerMask.position.set(side * 9.75, 2.85, 0.05);
      prosceniumGroup.add(outerMask);

      // Fluted gilded pilaster trim
      const innerBead = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 5.5, 10), goldLeafMat);
      innerBead.position.set(side * 5.6, 2.7, 0.3);
      const outerBead = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 5.6, 10), goldLeafMat);
      outerBead.position.set(side * 6.42, 2.75, 0.3);
      const capital = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.24, 0.78), goldLeafMat);
      capital.position.set(colX, 5.38, 0.04);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.38, 0.78), goldLeafMat);
      plinth.position.set(colX, 0.16, 0.04);
      prosceniumGroup.add(innerBead, outerBead, capital, plinth);
    }

    // Upper cornice beam & dark overhead fly-loft mask
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.75, 0.72), mahoganyMat);
    archBeam.position.set(0, 5.55, 0);
    const upperMask = new THREE.Mesh(new THREE.BoxGeometry(24.0, 4.5, 0.4), mahoganyMat);
    upperMask.position.set(0, 7.9, 0.05);
    const lowerGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.1, 0.78), goldLeafMat);
    lowerGoldTrim.position.set(0, 5.18, 0.04);
    const upperGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.12, 0.78), goldLeafMat);
    upperGoldTrim.position.set(0, 5.9, 0.04);
    prosceniumGroup.add(archBeam, upperMask, lowerGoldTrim, upperGoldTrim);

    // Sculpted gilded pediment crest plaque reading SKOTOPRIGONYEVSK / I-IV
    const crestBacking = new THREE.Mesh(new THREE.BoxGeometry(4.55, 1.02, 0.22), goldLeafMat);
    crestBacking.position.set(0, 5.62, 0.34);
    const crestPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 0.9),
      new THREE.MeshStandardMaterial({
        map: crestTex,
        roughness: 0.35,
        metalness: 0.42,
      })
    );
    crestPlaque.position.set(0, 5.62, 0.46);
    prosceniumGroup.add(crestBacking, crestPlaque);

    // === 3. ANIMATED PARTING CRIMSON VELVET CURTAINS & SCALLOPED VALANCE ===
    const curtainZ = 1.56;
    const curtainWidth = 6.0;
    const curtainHeight = 5.45;
    const curtainGeom = createPleatedCurtainGeometry(curtainWidth, curtainHeight, 6);

    // Left curtain pivot anchored at outer left edge so scaling X sweeps smoothly toward center
    const leftCurtainPivot = new THREE.Group();
    leftCurtainPivot.position.set(-5.65, 2.66, curtainZ);
    const leftCurtainMesh = new THREE.Mesh(curtainGeom, velvetMat);
    leftCurtainMesh.position.x = curtainWidth * 0.5;
    const leftFringe = new THREE.Mesh(new THREE.BoxGeometry(0.08, curtainHeight, 0.08), goldLeafMat);
    leftFringe.position.set(curtainWidth - 0.04, 0, 0.09);
    const leftTassel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.38, 10), goldLeafMat);
    leftTassel.position.set(curtainWidth * 0.76, -0.65, 0.22);
    leftCurtainPivot.add(leftCurtainMesh, leftFringe, leftTassel);
    scene.add(leftCurtainPivot);

    // Right curtain pivot anchored at outer right edge
    const rightCurtainPivot = new THREE.Group();
    rightCurtainPivot.position.set(5.65, 2.66, curtainZ);
    const rightCurtainMesh = new THREE.Mesh(curtainGeom, velvetMat);
    rightCurtainMesh.position.x = -curtainWidth * 0.5;
    const rightFringe = new THREE.Mesh(new THREE.BoxGeometry(0.08, curtainHeight, 0.08), goldLeafMat);
    rightFringe.position.set(-curtainWidth + 0.04, 0, 0.09);
    const rightTassel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.38, 10), goldLeafMat);
    rightTassel.position.set(-curtainWidth * 0.76, -0.65, 0.22);
    rightCurtainPivot.add(rightCurtainMesh, rightFringe, rightTassel);
    scene.add(rightCurtainPivot);

    // Scalloped crimson velvet valance across top of proscenium
    const valanceGeom = createScallopedValanceGeometry(11.6, 0.92);
    const valance = new THREE.Mesh(valanceGeom, velvetMat);
    valance.position.set(0, 4.94, curtainZ + 0.14);
    scene.add(valance);

    const bullionFringe = new THREE.Mesh(
      new THREE.PlaneGeometry(11.55, 0.24),
      new THREE.MeshStandardMaterial({
        map: fringeTex,
        transparent: true,
        alphaTest: 0.04,
        roughness: 0.67,
        metalness: 0.5,
        side: THREE.DoubleSide,
      })
    );
    bullionFringe.position.set(0, 4.39, curtainZ + 0.17);
    scene.add(bullionFringe);

    stageGroup.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    prosceniumGroup.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    for (const curtain of [leftCurtainMesh, rightCurtainMesh, valance]) {
      curtain.castShadow = true;
      curtain.receiveShadow = true;
    }

    // === 4. DYNAMIC ACT STAGE SET & MARIONETTE PUPPETS ===
    const actContainer = new THREE.Group();
    scene.add(actContainer);

    let activeStage: ActStageHandle | null = null;
    let activeRigs: MarionetteRig[] = [];

    const loadActIntoStage = (targetSceneId: SceneId) => {
      if (activeStage) {
        actContainer.remove(activeStage.group);
        activeStage.disposables.forEach((d) => d.dispose());
        activeStage = null;
      }
      activeRigs.forEach((rig) => {
        actContainer.remove(rig.root);
        rig.stringsLine.geometry.dispose();
        (rig.stringsLine.material as THREE.Material).dispose();
      });
      activeRigs = [];

      const act = getActById(targetSceneId);
      activeStage = buildActStageSet(targetSceneId);
      activeStage.group.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
      actContainer.add(activeStage.group);

      activeRigs = act.encounters.map((enc, idx) => {
        const rig = createMarionettePuppet(enc, idx);
        actContainer.add(rig.root);
        syncMarionetteStrings(rig);
        return rig;
      });

      renderedSceneRef.current = targetSceneId;
      setRenderedSceneId(targetSceneId);
    };

    loadActIntoStage(desiredSceneRef.current);

    const dustPositions = new Float32Array(150 * 3);
    for (let i = 0; i < 150; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 9.5;
      dustPositions[i * 3 + 1] = 0.3 + Math.random() * 4.5;
      dustPositions[i * 3 + 2] = -1.7 + Math.random() * 4.1;
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    const dustMaterial = new THREE.PointsMaterial({
      map: particleTex,
      color: 0xffdfad,
      size: 0.055,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustMotes = new THREE.Points(dustGeometry, dustMaterial);
    dustMotes.frustumCulled = false;
    scene.add(dustMotes);

    let curtainPhase: CurtainPhase = "opening";
    let curtainClosedAmt = 0.35;
    let phaseStartedAt = performance.now();
    let phaseStartClosedAmt = 0.35;
    let phaseTargetClosedAmt = 0;
    let invitationStartedAt = 0;
    const CLOSE_DURATION = 460;
    const HOLD_DURATION = 340;
    const OPEN_DURATION = 720;
    const beginCurtainPhase = (phase: CurtainPhase, now: number, target: number) => {
      curtainPhase = phase;
      phaseStartedAt = now;
      phaseStartClosedAmt = curtainClosedAmt;
      phaseTargetClosedAmt = target;
    };

    const applyCurtainScale = (closedAmt: number) => {
      // At closedAmt = 0 (open), curtains rest gracefully tucked on left/right wings (scaleX = 0.14)
      // At closedAmt = 1 (closed), curtains meet tightly at stage center (scaleX = 0.97)
      const sx = 0.14 + closedAmt * 0.83;
      leftCurtainPivot.scale.x = sx;
      rightCurtainPivot.scale.x = sx;
    };
    applyCurtainScale(curtainClosedAmt);

    // Pointer tracking for subtle parallax, "tug the strings", and crisp raycast hover/click
    const pointerNdc = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();
    let pointerMovedSinceDown = false;
    let downX = 0;
    let downY = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickCharacterAtPointer = (): string | null => {
      if (curtainClosedAmt > 0.25) return null;
      raycaster.setFromCamera(pointerNdc, camera);
      const targets = activeRigs.map((r) => r.root);
      const hits = raycaster.intersectObjects(targets, true);
      for (const hit of hits) {
        const key = hit.object.userData?.characterKey;
        if (typeof key === "string") return key;
      }
      return null;
    };

    const handlePointerMove = (ev: PointerEvent) => {
      updatePointer(ev);
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) {
        pointerMovedSinceDown = true;
      }
      if (selectedCharRef.current) {
        renderer.domElement.style.cursor = "default";
        return;
      }
      const picked = pickCharacterAtPointer();
      const effectiveHover = picked ?? hoveredFromDomRef.current;
      renderer.domElement.style.cursor = picked ? "pointer" : "default";
      if (hoveredKeyRef.current !== effectiveHover) {
        hoveredKeyRef.current = effectiveHover;
        setHoveredKey(effectiveHover);
      }
    };

    const handlePointerDown = (ev: PointerEvent) => {
      updatePointer(ev);
      downX = ev.clientX;
      downY = ev.clientY;
      pointerMovedSinceDown = false;
    };

    const handlePointerUp = (ev: PointerEvent) => {
      updatePointer(ev);
      if (pointerMovedSinceDown) return;
      const picked = pickCharacterAtPointer();
      if (picked) {
        onSelectRef.current(picked);
      }
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);

    // Resize handling
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // Camera interpolation vectors
    const camPos = camera.position.clone();
    const camTarget = new THREE.Vector3(0, 2.42, 0);
    const desiredCamPos = new THREE.Vector3();
    const desiredCamTarget = new THREE.Vector3();
    const spotTargetGoal = new THREE.Vector3(0, 1.5, 0);
    const projVec = new THREE.Vector3();

    let animFrame = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      animFrame = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const t = now * 0.001;

      // Smooth pointer for parallax & "Tug the Strings"
      smoothPointer.x += (pointerNdc.x - smoothPointer.x) * Math.min(1, dt * 6);
      smoothPointer.y += (pointerNdc.y - smoothPointer.y) * Math.min(1, dt * 6);

      // Wall-clock phase timestamps keep the choreography identical at any frame rate.
      if (desiredSceneRef.current !== renderedSceneRef.current && curtainPhase === "open") {
        beginCurtainPhase("closing", now, 1);
        setCurtainsHiddenForLabels(true);
      }

      if (curtainPhase === "closing") {
        const p = Math.min(1, (now - phaseStartedAt) / CLOSE_DURATION);
        curtainClosedAmt = THREE.MathUtils.lerp(
          phaseStartClosedAmt,
          phaseTargetClosedAmt,
          easeInOutCubic(p)
        );
        applyCurtainScale(curtainClosedAmt);
        if (p >= 1) {
          const nextAct = getActById(desiredSceneRef.current);
          setIntermissionAct({
            numeral: nextAct.numeral,
            title: nextAct.title,
            timeLabel: nextAct.timeLabel,
          });
          loadActIntoStage(desiredSceneRef.current);
          beginCurtainPhase("closed", now, 1);
        }
      } else if (curtainPhase === "closed") {
        if (now - phaseStartedAt >= HOLD_DURATION) {
          beginCurtainPhase("opening", now, 0);
          setIntermissionAct(null);
        }
      } else if (curtainPhase === "opening") {
        const p = Math.min(1, (now - phaseStartedAt) / OPEN_DURATION);
        curtainClosedAmt = THREE.MathUtils.lerp(
          phaseStartClosedAmt,
          phaseTargetClosedAmt,
          easeInOutCubic(p)
        );
        applyCurtainScale(curtainClosedAmt);
        if (p >= 1) {
          curtainPhase = "open";
          curtainClosedAmt = 0;
          applyCurtainScale(0);
          setCurtainsHiddenForLabels(false);
          if (invitationStartedAt === 0) invitationStartedAt = now;
        }
      }

      // === Camera Framing (Overview vs Selected Character) ===
      const activeCharKey = selectedCharRef.current;
      const selectedRig = activeCharKey
        ? activeRigs.find((r) => r.encounter.characterKey === activeCharKey) ?? null
        : null;

      const aspect = camera.aspect;
      if (selectedRig) {
        const px = selectedRig.encounter.stagePos[0];
        const pz = selectedRig.encounter.stagePos[2];
        const isNarrow = aspect < 1.15;
        const dist = isNarrow ? 9.0 : 8.05;
        const vHalf = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
        const hHalf = vHalf * aspect;
        // Shift target right so puppet sits cleanly centered in the left 55% of viewport
        const rightShift = isNarrow ? 0 : hHalf * 0.34;

        desiredCamTarget.set(px + rightShift, 2.12, pz);
        // Keep camera X softly centered through the proscenium opening so columns/curtains NEVER clip the puppet
        const safeCamX = THREE.MathUtils.clamp((px + rightShift) * 0.72, -2.5, 3.35);
        desiredCamPos.set(
          safeCamX + smoothPointer.x * 0.14,
          2.35 + smoothPointer.y * 0.08,
          pz + dist
        );
      } else {
        const distForHeight = aspect < 1.35 ? 12.8 : aspect < 1.6 ? 12.1 : 12.3;
        const halfStageWidth = aspect < 0.8 ? 4.35 : aspect < 1.35 ? 5.1 : 6.2;
        const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
        const distForWidth = halfStageWidth / (tanHalfFov * aspect);
        const overviewZ = Math.max(distForHeight, distForWidth);
        desiredCamPos.set(
          smoothPointer.x * 0.32,
          2.58 + smoothPointer.y * 0.12,
          overviewZ
        );
        desiredCamTarget.set(smoothPointer.x * 0.12, 2.55, 0);
      }

      const camLerp = 1 - Math.exp(-dt * 5.2);
      camPos.lerp(desiredCamPos, camLerp);
      camTarget.lerp(desiredCamTarget, camLerp);
      camera.position.copy(camPos);
      camera.lookAt(camTarget);

      // === Theatrical Follow-Spot ===
      const focusKey = activeCharKey ?? hoveredFromDomRef.current ?? hoveredKeyRef.current;
      const focusRig = focusKey
        ? activeRigs.find((r) => r.encounter.characterKey === focusKey) ?? null
        : null;

      const invitationElapsed = invitationStartedAt > 0 ? now - invitationStartedAt : Infinity;
      const isInviting =
        !activeCharKey && !focusRig && curtainPhase === "open" && invitationElapsed < 2600;
      if (focusRig && curtainClosedAmt < 0.35) {
        spotTargetGoal.set(
          focusRig.encounter.stagePos[0],
          1.62,
          focusRig.encounter.stagePos[2]
        );
        followSpotTarget.position.lerp(spotTargetGoal, 1 - Math.exp(-dt * 9));
        followSpot.intensity += (4.8 - followSpot.intensity) * (1 - Math.exp(-dt * 7));
      } else if (isInviting) {
        const sweep = easeInOutCubic(Math.min(1, invitationElapsed / 2400));
        spotTargetGoal.set(THREE.MathUtils.lerp(-3.8, 3.8, sweep), 1.55, 0.1);
        followSpotTarget.position.lerp(spotTargetGoal, 1 - Math.exp(-dt * 5));
        followSpot.intensity += (2.25 - followSpot.intensity) * (1 - Math.exp(-dt * 5));
      } else {
        followSpot.intensity += (0 - followSpot.intensity) * (1 - Math.exp(-dt * 6));
      }
      dustMotes.rotation.y = Math.sin(t * 0.09) * 0.055;
      dustMotes.position.y = Math.sin(t * 0.23) * 0.035;
      dustMaterial.opacity = 0.09 + Math.min(0.16, followSpot.intensity * 0.025);

      footLights.forEach((fl, i) => {
        fl.intensity = 2.9 + Math.sin(t * 4.2 + i * 2.1) * 0.14;
      });

      // === Animate Stage Props (flickering lamps, hanging lanterns, scales, snow) ===
      if (activeStage) {
        for (const fl of activeStage.flickerLights) {
          fl.light.intensity =
            fl.baseIntensity +
            Math.sin(t * fl.speed + fl.phase) * 0.22 +
            Math.sin(t * fl.speed * 2.3 + fl.phase) * 0.08;
        }
        for (const sp of activeStage.swayingProps) {
          sp.object.rotation[sp.axis] = Math.sin(t * sp.speed + sp.phase) * sp.amp;
        }
        if (activeStage.snowPoints) {
          const attr = activeStage.snowPoints.points.geometry.getAttribute(
            "position"
          ) as THREE.BufferAttribute;
          const vel = activeStage.snowPoints.velocities;
          for (let i = 0; i < attr.count; i++) {
            const gust = Math.sin(t * 0.72) * 0.2 + Math.sin(t * 1.83 + 0.7) * 0.09;
            let x = attr.getX(i) + (vel[i * 3] + gust) * dt + Math.sin(t + i) * 0.06 * dt;
            let y = attr.getY(i) + vel[i * 3 + 1] * dt;
            const z = attr.getZ(i) + vel[i * 3 + 2] * dt;
            if (y < 0.05) {
              y = 5.1;
              x = (Math.random() - 0.5) * 10.8;
            }
            if (x < -5.5) x = 5.4;
            attr.setXYZ(i, x, y, z);
          }
          attr.needsUpdate = true;
        }
      }

      // === Animate Articulated Marionette Puppets & Live Golden Strings ===
      const viewportW = renderer.domElement.clientWidth;
      const viewportH = renderer.domElement.clientHeight;

      for (const [rigIndex, rig] of activeRigs.entries()) {
        const key = rig.encounter.characterKey;
        const isSelected = activeCharKey === key;
        const isHovered =
          !activeCharKey && (hoveredKeyRef.current === key || hoveredFromDomRef.current === key);
        const speakingNow = isSelected && isSpeakingRef.current;

        const targetHover = isHovered ? 1 : 0;
        rig.hoverAmount += (targetHover - rig.hoverAmount) * (1 - Math.exp(-dt * 9));

        const p = rig.phaseOffset;

        // Interactive "Tug the Strings" when selected
        const tugX = isSelected ? smoothPointer.x * 0.18 : 0;
        const tugY = isSelected ? smoothPointer.y * 0.1 : 0;

        // Overhead control cross (vaga) motion drives the marionette organically
        const speakEnergy = speakingNow ? 1 : 0;
        const vagaRockZ =
          Math.sin(t * 1.45 + p) * 0.045 +
          Math.sin(t * 5.2 + p) * 0.14 * speakEnergy +
          tugX;
        const vagaRockX =
          Math.cos(t * 1.1 + p) * 0.03 +
          Math.sin(t * 4.1 + p) * 0.09 * speakEnergy -
          tugY;
        const vagaBobY =
          4.02 +
          Math.sin(t * 1.9 + p) * 0.035 +
          Math.sin(t * 6.4 + p) * 0.05 * speakEnergy +
          rig.hoverAmount * 0.04;

        rig.vagaGroup.position.y = vagaBobY;
        rig.vagaGroup.rotation.z = vagaRockZ;
        rig.vagaGroup.rotation.x = vagaRockX;

        // Turn politely toward camera on hover or when speaking
        const desiredFacing = isSelected ? 0.12 : isHovered ? 0 : rig.baseFacingY;
        rig.bodyPivot.rotation.y +=
          (desiredFacing - rig.bodyPivot.rotation.y) * (1 - Math.exp(-dt * 7));

        // Subtle breathing sway & polite marionette bow on hover
        rig.bodyPivot.position.y = Math.sin(t * 1.9 + p) * 0.018;
        rig.torsoGroup.rotation.z = vagaRockZ * 0.35;
        rig.torsoGroup.rotation.x =
          rig.hoverAmount * 0.13 + Math.sin(t * 3.8 + p) * 0.055 * speakEnergy;

        // Expressive head tilt & nod
        rig.headGroup.rotation.z = -vagaRockZ * 0.55 + Math.sin(t * 1.6 + p) * 0.04;
        rig.headGroup.rotation.x =
          -rig.hoverAmount * 0.06 +
          Math.sin(t * 4.7 + p) * 0.11 * speakEnergy +
          tugY * 0.45;
        rig.headGroup.rotation.y =
          Math.sin(t * 1.2 + p) * 0.07 +
          Math.cos(t * 3.3 + p) * 0.12 * speakEnergy +
          tugX * 0.65;

        // Articulated arms & forearms: welcoming lift on hover, theatrical gesturing while speaking
        const idleLeftArm = Math.sin(t * 1.5 + p) * 0.06;
        const idleRightArm = Math.cos(t * 1.35 + p) * 0.06;

        rig.leftShoulderPivot.rotation.x =
          -0.12 +
          idleLeftArm -
          rig.hoverAmount * 0.28 -
          (0.32 + Math.sin(t * 5.6 + p) * 0.34) * speakEnergy -
          tugY * 0.55;
        rig.leftShoulderPivot.rotation.z =
          -0.18 - rig.hoverAmount * 0.12 - Math.abs(Math.sin(t * 4.4 + p)) * 0.22 * speakEnergy;
        rig.leftElbowPivot.rotation.x =
          -0.46 - rig.hoverAmount * 0.28 - (0.35 + Math.cos(t * 6.1 + p) * 0.26) * speakEnergy;

        rig.rightShoulderPivot.rotation.x =
          -0.14 +
          idleRightArm -
          rig.hoverAmount * 0.42 -
          (0.38 + Math.cos(t * 5.2 + p) * 0.36) * speakEnergy +
          tugX * 0.45;
        rig.rightShoulderPivot.rotation.z =
          0.18 + rig.hoverAmount * 0.16 + Math.abs(Math.cos(t * 4.1 + p)) * 0.24 * speakEnergy;
        rig.rightElbowPivot.rotation.x =
          -0.48 - rig.hoverAmount * 0.32 - (0.32 + Math.sin(t * 5.9 + p) * 0.28) * speakEnergy;

        // Subtle marionette leg pendulum float
        rig.leftLegPivot.rotation.x = Math.sin(t * 1.5 + p) * 0.04;
        rig.rightLegPivot.rotation.x = -Math.sin(t * 1.5 + p) * 0.04;

        // Update golden strings taut between moving vaga eyelets & puppet joints
        syncMarionetteStrings(rig);

        // Project foot anchor into 2D screen space for razor-sharp HTML nameplate
        const btn = labelRefs.current.get(key);
        if (btn) {
          rig.footMarker.getWorldPosition(projVec);
          projVec.project(camera);
          const screenX = (projVec.x * 0.5 + 0.5) * viewportW;
          const screenY = (-projVec.y * 0.5 + 0.5) * viewportH;
          const halfPlate = Math.max(42, btn.offsetWidth * 0.5);
          const clampedX = viewportW <= halfPlate * 2
            ? viewportW * 0.5
            : THREE.MathUtils.clamp(screenX, halfPlate + 6, viewportW - halfPlate - 6);
          const invitationBob = invitationElapsed < 2600
            ? Math.sin(invitationElapsed * 0.009 + rigIndex * 0.8) * 6 * (1 - invitationElapsed / 2600)
            : 0;
          const clampedY = THREE.MathUtils.clamp(
            screenY - 14 + invitationBob,
            82,
            Math.max(92, viewportH - 108)
          );
          const cardTilt = [-0.45, 0.35, -0.25, 0.5][rigIndex % 4];
          btn.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%) rotate(${cardTilt}deg)`;
        }
      }

      renderer.render(scene, camera);
    };

    animFrame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrame);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      if (activeStage) {
        activeStage.disposables.forEach((d) => d.dispose());
      }
      plankTex.dispose();
      mahoganyTex.dispose();
      velvetTex.dispose();
      crestTex.dispose();
      dustGeometry.dispose();
      dustMaterial.dispose();
      giltTex.dispose();
      fringeTex.dispose();
      particleTex.dispose();
      curtainGeom.dispose();
      valanceGeom.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const currentAct = getActById(renderedSceneId);
  const showNameplates = !selectedCharacter && !curtainsHiddenForLabels;

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[#0c0605]">
      {/* Live 3D Three.js Marionette Puppet Theatre Canvas */}
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />

      {/* Crisp Floating Brass-and-Parchment HTML Nameplates Projected Below Each Puppet */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-300 ${
          showNameplates ? "opacity-100" : "opacity-0"
        }`}
      >
        {currentAct.encounters.map((enc: CharacterEncounter) => {
          const isHovered = hoveredKey === enc.characterKey;
          return (
            <button
              key={enc.id}
              ref={(el) => {
                if (el) {
                  labelRefs.current.set(enc.characterKey, el);
                } else {
                  labelRefs.current.delete(enc.characterKey);
                }
              }}
              type="button"
              disabled={!showNameplates}
              onClick={() => onSelectCharacter(enc.characterKey)}
              onMouseEnter={() => {
                hoveredFromDomRef.current = enc.characterKey;
                hoveredKeyRef.current = enc.characterKey;
                setHoveredKey(enc.characterKey);
              }}
              onMouseLeave={() => {
                if (hoveredFromDomRef.current === enc.characterKey) {
                  hoveredFromDomRef.current = null;
                }
                if (hoveredKeyRef.current === enc.characterKey) {
                  hoveredKeyRef.current = null;
                }
                setHoveredKey((prev) => (prev === enc.characterKey ? null : prev));
              }}
              className={`calling-card pointer-events-auto ${isHovered ? "calling-card--hovered" : ""}`}
              style={{ willChange: "transform" }}
            >
              <span className="calling-card__name">{enc.displayName}</span>
              <span className="calling-card__place">{enc.placeCue}</span>
              <span className="calling-card__speak">Speak →</span>
            </button>
          );
        })}
      </div>

      {/* Brief Gilded Intermission Crest While Velvet Curtains Swap Acts */}
      {intermissionAct && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <div className="intermission-card">
            <div className="font-display text-3xl italic text-[#8b2d29] sm:text-4xl">
              {intermissionAct.numeral}
            </div>
            <div className="intermission-card__rule" aria-hidden="true">❧</div>
            <div className="font-display text-2xl font-semibold tracking-[0.055em] text-[#3c2819] sm:text-3xl">
              {intermissionAct.title}
            </div>
            <div className="mt-2 font-serif-book text-sm italic text-[#765638]">
              {intermissionAct.timeLabel}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

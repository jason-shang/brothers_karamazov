import * as THREE from "three";
import type { CharacterEncounter, SceneId } from "./storyData";
import {
  createBackdropTexture,
  createCameoFaceTexture,
  createCarvedWoodTexture,
  createCheckeredClothTexture,
  createFabricTexture,
  createStageFlatTexture,
  createStageWingTexture,
  createTarnishedGiltTexture,
} from "./theatreTextures";

export interface MarionetteRig {
  encounter: CharacterEncounter;
  root: THREE.Group;
  vagaGroup: THREE.Group;
  bodyPivot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftShoulderPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightShoulderPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  stringsLine: THREE.LineSegments;
  // Local attachment markers for live string updates
  vagaPoints: THREE.Object3D[];
  bodyPoints: THREE.Object3D[];
  footMarker: THREE.Object3D;
  phaseOffset: number;
  baseFacingY: number;
  hoverAmount: number;
}

export interface ActStageHandle {
  group: THREE.Group;
  flickerLights: Array<{ light: THREE.PointLight; baseIntensity: number; speed: number; phase: number }>;
  swayingProps: Array<{ object: THREE.Object3D; axis: "x" | "z"; amp: number; speed: number; phase: number }>;
  snowPoints?: {
    points: THREE.Points;
    velocities: Float32Array;
  };
  disposables: Array<{ dispose: () => void }>;
}

const woodDarkMat = new THREE.MeshStandardMaterial({
  color: 0x5a3824,
  roughness: 0.82,
  metalness: 0,
});

const woodWarmMat = new THREE.MeshStandardMaterial({
  color: 0x8b5c35,
  roughness: 0.78,
  metalness: 0,
});

const porcelainSkinMat = new THREE.MeshStandardMaterial({
  color: 0xe6cdb2,
  roughness: 0.76,
  metalness: 0,
});

const brassMat = new THREE.MeshStandardMaterial({
  color: 0xd9aa4c,
  roughness: 0.52,
  metalness: 0.58,
});

const bootMat = new THREE.MeshStandardMaterial({
  color: 0x1a110e,
  roughness: 0.79,
  metalness: 0,
});

let carvedWoodTexture: THREE.CanvasTexture | null = null;
let tarnishedGiltTexture: THREE.CanvasTexture | null = null;
const fabricTextureCache = new Map<string, THREE.CanvasTexture>();

function ensureHandcraftedMaterials() {
  if (!carvedWoodTexture) {
    carvedWoodTexture = createCarvedWoodTexture();
    for (const material of [woodDarkMat, woodWarmMat]) {
      material.map = carvedWoodTexture;
      material.needsUpdate = true;
    }
  }
  if (!tarnishedGiltTexture) {
    tarnishedGiltTexture = createTarnishedGiltTexture();
    brassMat.map = tarnishedGiltTexture;
    brassMat.color.set(0xe8cc8b);
    brassMat.needsUpdate = true;
  }
}

function getFabricTexture(silhouette: string, baseColor: string, accentColor: string) {
  const key = `${silhouette}:${baseColor}:${accentColor}`;
  let texture = fabricTextureCache.get(key);
  if (!texture) {
    texture = createFabricTexture(silhouette, baseColor, accentColor);
    fabricTextureCache.set(key, texture);
  }
  return texture;
}

function handCarveGeometry(geometry: THREE.BufferGeometry, seed: number) {
  if (geometry.type !== "SphereGeometry" && geometry.type !== "CylinderGeometry") return;
  const positions = geometry.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const noise =
      Math.sin(x * 37.1 + y * 19.7 + seed) *
      Math.cos(z * 29.3 - y * 13.9 + seed * 0.37) *
      0.0038;
    positions.setXYZ(i, x * (1 + noise), y + noise * 0.45, z * (1 + noise));
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
}

function createMarker(parent: THREE.Object3D, x: number, y: number, z: number): THREE.Object3D {
  const m = new THREE.Object3D();
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

export function createMarionettePuppet(
  encounter: CharacterEncounter,
  index: number
): MarionetteRig {
  const { costume, stagePos, facingY, avatar, characterKey } = encounter;
  ensureHandcraftedMaterials();
  const scale = costume.heightScale ?? 1.0;

  const root = new THREE.Group();
  root.position.set(stagePos[0], stagePos[1], stagePos[2]);
  root.userData = { characterKey };

  // Overhead wooden marionette control cross (vaga) hovering visibly near top fly loft
  const vagaGroup = new THREE.Group();
  vagaGroup.position.set(0, 4.02, 0.02);
  root.add(vagaGroup);

  const mainBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.075, 0.86), woodWarmMat);
  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.095), woodWarmMat);
  crossBar.position.set(0, 0.01, 0.1);
  const handBar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.08), woodWarmMat);
  handBar.position.set(0, -0.02, -0.18);
  const centerPeg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.24, 10), brassMat);
  centerPeg.position.set(0, 0.14, 0);
  vagaGroup.add(mainBar, crossBar, handBar, centerPeg);

  // 5 brass eyelet rings on the vaga
  const vagaAttachCoords: Array<[number, number, number]> = [
    [0, -0.04, 0.34],       // Head string
    [-0.4, -0.04, 0.1],     // Left shoulder
    [0.4, -0.04, 0.1],      // Right shoulder
    [-0.33, -0.05, -0.18],  // Left hand
    [0.33, -0.05, -0.18],   // Right hand
  ];
  const vagaPoints = vagaAttachCoords.map(([vx, vy, vz]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 12), brassMat);
    ring.position.set(vx, vy, vz);
    vagaGroup.add(ring);
    return createMarker(vagaGroup, vx, vy - 0.02, vz);
  });

  // Articulated puppet body
  const bodyPivot = new THREE.Group();
  bodyPivot.scale.setScalar(scale);
  bodyPivot.rotation.y = facingY;
  root.add(bodyPivot);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: characterKey === "Ivan's Devil"
      ? createCheckeredClothTexture()
      : getFabricTexture(costume.silhouette, costume.primaryColor, costume.trimColor),
    roughness: 0.91,
    metalness: 0,
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getFabricTexture(costume.silhouette, costume.secondaryColor, costume.trimColor),
    roughness: 0.92,
    metalness: 0,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(costume.trimColor),
    roughness: 0.84,
    metalness: 0,
  });

  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getFabricTexture("collar", costume.collarColor, costume.trimColor),
    roughness: 0.9,
    metalness: 0,
  });

  // Articulated legs + wooden marionette boots
  const buildLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.14, 0.78, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.64, 10), secondaryMat);
    thigh.position.y = -0.32;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), woodWarmMat);
    knee.position.y = -0.34;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.21), bootMat);
    boot.position.set(0, -0.68, 0.04);
    legPivot.add(thigh, knee, boot);
    return legPivot;
  };

  const leftLegPivot = buildLeg(-1);
  const rightLegPivot = buildLeg(1);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // Upper body & silhouette garment
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.92, 0);
  bodyPivot.add(torsoGroup);

  // Lower skirt / coat tail / cassock skirt depending on silhouette
  if (costume.silhouette === "cassock" || costume.silhouette === "robe") {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 1.02, 16), primaryMat);
    skirt.position.y = -0.32;
    torsoGroup.add(skirt);
    // Hem gold border
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.016, 8, 24), trimMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = -0.8;
    torsoGroup.add(hem);
  } else if (costume.silhouette === "gown") {
    const gown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.52, 1.06, 18), primaryMat);
    gown.position.y = -0.34;
    torsoGroup.add(gown);
    const overskirt = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.44, 0.62, 16), secondaryMat);
    overskirt.position.y = -0.16;
    torsoGroup.add(overskirt);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.018, 8, 28), trimMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = -0.84;
    torsoGroup.add(hem);
  } else if (costume.silhouette === "vest") {
    const coatTail = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.44, 14), primaryMat);
    coatTail.position.y = -0.08;
    torsoGroup.add(coatTail);
  } else {
    // Coat or Officer Tunic
    const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.72, 16), primaryMat);
    coatSkirt.position.y = -0.22;
    torsoGroup.add(coatSkirt);
  }

  // Tapered wooden-carved upper torso
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.21, 0.66, 16), primaryMat);
  chest.position.y = 0.42;
  torsoGroup.add(chest);

  // Waist sash / belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.232, 0.09, 16), trimMat);
  belt.position.y = 0.12;
  torsoGroup.add(belt);

  // Shirtfront / collar
  const shirtV = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 4), collarMat);
  shirtV.rotation.x = Math.PI;
  shirtV.rotation.y = Math.PI / 4;
  shirtV.position.set(0, 0.58, 0.2);
  torsoGroup.add(shirtV);

  // Brass buttons down front
  for (let b = 0; b < 3; b++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), brassMat);
    btn.position.set(0, 0.44 - b * 0.11, 0.245);
    torsoGroup.add(btn);
  }

  if (["coat", "tunic", "vest", "robe"].includes(costume.silhouette)) {
    for (const side of [-1, 1]) {
      const lapelShape = new THREE.Shape();
      lapelShape.moveTo(side * 0.025, 0.68);
      lapelShape.lineTo(side * 0.19, 0.61);
      lapelShape.lineTo(side * 0.075, 0.27);
      lapelShape.closePath();
      const lapel = new THREE.Mesh(
        new THREE.ShapeGeometry(lapelShape),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(costume.trimColor),
          roughness: 0.9,
          metalness: 0,
          transparent: true,
          opacity: costume.silhouette === "tunic" ? 0.62 : 0.3,
          side: THREE.DoubleSide,
        })
      );
      lapel.position.z = 0.265;
      torsoGroup.add(lapel);
    }
  }

  // Signature costume details
  if (costume.hasStole) {
    // Father Zossima's Orthodox gold epitrachelion stole
    const stole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.04), trimMat);
    stole.position.set(0, 0.05, 0.27);
    torsoGroup.add(stole);
  }
  if (costume.hasShawl) {
    // Grushenka's draped crimson-gold shoulder shawl
    const shawl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.28, 16), trimMat);
    shawl.position.set(0, 0.57, 0);
    torsoGroup.add(shawl);
  }
  if (costume.hasJabot) {
    // Fetyukovich's pleated barrister jabot
    const jabot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.07), collarMat);
    jabot.position.set(0, 0.62, 0.25);
    torsoGroup.add(jabot);
  }
  if (costume.silhouette === "tunic") {
    // Dmitry's golden officer epaulets
    for (const side of [-1, 1]) {
      const epaulet = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.11), trimMat);
      epaulet.position.set(side * 0.27, 0.74, 0);
      torsoGroup.add(epaulet);
    }
  }

  // Articulated Left & Right Arms (shoulder -> elbow -> hand)
  const buildArm = (side: -1 | 1, withCane: boolean) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.34, 0.68, 0.02);

    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), primaryMat);
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.38, 10), primaryMat);
    upperArm.position.y = -0.19;

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.39, 0);
    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), woodWarmMat);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.34, 10), primaryMat);
    forearm.position.y = -0.17;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.06, 10), collarMat);
    cuff.position.y = -0.32;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), porcelainSkinMat);
    hand.scale.set(0.85, 1.15, 0.72);
    hand.position.set(0, -0.38, 0.02);

    if (withCane) {
      const caneShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 1.05, 8), woodDarkMat);
      caneShaft.position.set(0.02, -0.78, 0.12);
      caneShaft.rotation.x = 0.12;
      const caneKnob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), brassMat);
      caneKnob.position.set(0.02, -0.26, 0.06);
      elbowPivot.add(caneShaft, caneKnob);
    }

    elbowPivot.add(elbowJoint, forearm, cuff, hand);
    shoulderPivot.add(shoulderBall, upperArm, elbowPivot);

    // Slight natural theatrical arm bend
    shoulderPivot.rotation.z = side * 0.18;
    elbowPivot.rotation.x = -0.45;

    const shoulderAttach = createMarker(shoulderPivot, 0, 0.05, 0);
    const handAttach = createMarker(elbowPivot, 0, -0.38, 0.04);

    return { shoulderPivot, elbowPivot, shoulderAttach, handAttach };
  };

  const leftArm = buildArm(-1, false);
  const rightArm = buildArm(1, Boolean(costume.hasCane));
  torsoGroup.add(leftArm.shoulderPivot, rightArm.shoulderPivot);

  // Sculpted Porcelain Cameo Head + Character Headgear/Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.96, 0.02);
  torsoGroup.add(headGroup);

  // Wooden marionette neck peg
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.18, 10), porcelainSkinMat);
  neck.position.y = -0.18;
  headGroup.add(neck);

  // Sculpted oval cranium (flattened slightly in Z so cameo portrait sits cleanly proud in front)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.27, 22, 18), porcelainSkinMat);
  cranium.scale.set(0.92, 1.06, 0.68);
  cranium.position.set(0, 0, -0.02);
  headGroup.add(cranium);

  // Warm theatrical cameo portrait medallion mounted cleanly on the front of the head
  const cameoTex = createCameoFaceTexture(avatar);
  const cameoMat = new THREE.MeshStandardMaterial({
    map: cameoTex,
    transparent: true,
    alphaTest: 0.025,
    roughness: 0.82,
    metalness: 0,
    emissive: new THREE.Color(0x2a1c12),
    emissiveIntensity: 0.09,
  });
  const facePlate = new THREE.Mesh(new THREE.CircleGeometry(0.258, 28), cameoMat);
  facePlate.scale.set(0.92, 1.05, 1);
  facePlate.position.set(0, 0.0, 0.245);
  headGroup.add(facePlate);

  // Gilded porcelain bezel rim around cameo face
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.252, 0.017, 10, 28), brassMat);
  bezel.scale.set(0.92, 1.05, 1);
  bezel.position.set(0, 0.0, 0.242);
  headGroup.add(bezel);

  // Tailored Hair & Hat silhouettes
  const hairDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e1613, roughness: 0.85 });
  const hairChestnutMat = new THREE.MeshStandardMaterial({ color: 0x4b2a19, roughness: 0.82 });
  const hairSilverMat = new THREE.MeshStandardMaterial({ color: 0x8f8c87, roughness: 0.78 });

  if (costume.headgear === "kamilavka") {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.26, 0.3, 16), primaryMat);
    cap.position.set(0, 0.28, -0.02);
    const veil = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.44, 16, 1, true, Math.PI * 0.2, Math.PI * 1.6), primaryMat);
    veil.position.set(0, 0.02, -0.04);
    headGroup.add(cap, veil);
  } else if (costume.headgear === "bowlerHat") {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.03, 20), secondaryMat);
    brim.position.set(0.03, 0.24, -0.01);
    brim.rotation.z = -0.14;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), secondaryMat);
    dome.position.set(0.04, 0.25, -0.01);
    dome.rotation.z = -0.14;
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.234, 0.234, 0.045, 18), trimMat);
    hatBand.position.set(0.035, 0.27, -0.01);
    hatBand.rotation.z = -0.14;
    headGroup.add(brim, dome, hatBand);
  } else if (costume.headgear === "aristocratChignon") {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairChestnutMat);
    crown.position.set(0, 0.05, -0.04);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), hairChestnutMat);
    bun.position.set(0, 0.32, -0.09);
    const comb = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 14, Math.PI), brassMat);
    comb.position.set(0, 0.31, -0.03);
    headGroup.add(crown, bun, comb);
  } else if (costume.headgear === "shawlBraid") {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), hairChestnutMat);
    crown.position.set(0, 0.05, -0.03);
    const braidHalo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 20), hairChestnutMat);
    braidHalo.rotation.x = Math.PI / 2.4;
    braidHalo.position.set(0, 0.24, -0.03);
    headGroup.add(crown, braidHalo);
  } else if (costume.headgear === "baldCrown") {
    // Fyodor's ruffled collar & side hair tufts
    const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 18), collarMat);
    ruff.rotation.x = Math.PI / 2;
    ruff.position.set(0, -0.22, 0.02);
    headGroup.add(ruff);
    for (const s of [-1, 1]) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), hairSilverMat);
      tuft.position.set(s * 0.23, 0.05, -0.02);
      headGroup.add(tuft);
    }
  } else {
    const mat =
      costume.headgear === "barristerSilver"
        ? hairSilverMat
        : costume.headgear === "officerSwept"
          ? hairChestnutMat
          : hairDarkMat;
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mat);
    hairCap.scale.set(0.98, 1.02, 0.68);
    hairCap.position.set(0, 0.06, -0.06);
    headGroup.add(hairCap);
  }

  const headAttach = createMarker(headGroup, 0, 0.33, 0);

  // Body string attachment points in matching order with vagaPoints
  const bodyPoints = [
    headAttach,
    leftArm.shoulderAttach,
    rightArm.shoulderAttach,
    leftArm.handAttach,
    rightArm.handAttach,
  ];

  // Dynamic 5 golden silk strings (10 vertices = 5 segments)
  const stringGeom = new THREE.BufferGeometry();
  const positions = new Float32Array(10 * 3);
  stringGeom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const stringMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(costume.stringColor),
    transparent: true,
    opacity: costume.stringGlow ? 0.92 : 0.72,
  });
  const stringsLine = new THREE.LineSegments(stringGeom, stringMat);
  stringsLine.frustumCulled = false;
  root.add(stringsLine);

  // Generous invisible clickable hit cylinder covering entire puppet for effortless clicking
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 2.55, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.set(0, 1.28, 0.05);
  hitMesh.userData = { characterKey, isPuppetHit: true };
  root.add(hitMesh);

  // Foot anchor for crisp 2D HTML nameplate projection
  const footMarker = createMarker(root, 0, -0.06, 0.38);

  root.traverse((obj) => {
    obj.userData.characterKey = characterKey;
    if (obj instanceof THREE.Mesh && obj !== hitMesh) {
      handCarveGeometry(obj.geometry, index * 11 + characterKey.length);
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return {
    encounter,
    root,
    vagaGroup,
    bodyPivot,
    torsoGroup,
    headGroup,
    leftShoulderPivot: leftArm.shoulderPivot,
    leftElbowPivot: leftArm.elbowPivot,
    rightShoulderPivot: rightArm.shoulderPivot,
    rightElbowPivot: rightArm.elbowPivot,
    leftLegPivot,
    rightLegPivot,
    stringsLine,
    vagaPoints,
    bodyPoints,
    footMarker,
    phaseOffset: index * 1.37 + 0.4,
    baseFacingY: facingY,
    hoverAmount: 0,
  };
}

const tmpVaga = new THREE.Vector3();
const tmpBody = new THREE.Vector3();

export function syncMarionetteStrings(rig: MarionetteRig) {
  const posAttr = rig.stringsLine.geometry.getAttribute("position") as THREE.BufferAttribute;
  rig.root.updateWorldMatrix(true, true);

  for (let i = 0; i < rig.vagaPoints.length; i++) {
    rig.vagaPoints[i].getWorldPosition(tmpVaga);
    rig.bodyPoints[i].getWorldPosition(tmpBody);
    rig.root.worldToLocal(tmpVaga);
    rig.root.worldToLocal(tmpBody);

    posAttr.setXYZ(i * 2, tmpVaga.x, tmpVaga.y, tmpVaga.z);
    posAttr.setXYZ(i * 2 + 1, tmpBody.x, tmpBody.y, tmpBody.z);
  }
  posAttr.needsUpdate = true;
}

function makePaintedFlat(
  texture: THREE.Texture,
  width: number,
  height: number,
  transparent = true
): THREE.Mesh {
  const geom = new THREE.PlaneGeometry(width, height);
  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    transparent,
    alphaTest: transparent ? 0.08 : 0,
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geom, mat);
}

export function buildActStageSet(sceneId: SceneId): ActStageHandle {
  ensureHandcraftedMaterials();
  const group = new THREE.Group();
  const flickerLights: ActStageHandle["flickerLights"] = [];
  const swayingProps: ActStageHandle["swayingProps"] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  // Painted full-width theatrical backdrop
  const backdropTex = track(createBackdropTexture(sceneId));
  const backdrop = makePaintedFlat(backdropTex, 14.2, 7.6, false);
  backdrop.position.set(0, 3.25, -3.55);
  group.add(backdrop);
  track(backdrop.geometry);
  track(backdrop.material as THREE.Material);

  // Sliding painted side wings (left & right depth planes)
  const leftWingTex = track(createStageWingTexture(sceneId, "left"));
  const rightWingTex = track(createStageWingTexture(sceneId, "right"));

  const wingDepths = [-2.25, -1.15];
  wingDepths.forEach((wz, idx) => {
    const scale = idx === 0 ? 1.0 : 0.92;
    const lw = makePaintedFlat(leftWingTex, 2.75 * scale, 5.8 * scale, true);
    lw.position.set(-4.95 - idx * 0.25, 2.85 * scale, wz);
    lw.rotation.y = 0.14;
    group.add(lw);
    track(lw.geometry);
    track(lw.material as THREE.Material);

    const rw = makePaintedFlat(rightWingTex, 2.75 * scale, 5.8 * scale, true);
    rw.position.set(4.95 + idx * 0.25, 2.85 * scale, wz);
    rw.rotation.y = -0.14;
    group.add(rw);
    track(rw.geometry);
    track(rw.material as THREE.Material);
  });

  if (sceneId === "scene1") {
    // Left: Monastery Cell stone archway & icon-lamp flat
    const monTex = track(createStageFlatTexture("monastery-arch"));
    const monFlat = makePaintedFlat(monTex, 3.2, 3.3, true);
    monFlat.position.set(-3.6, 1.65, -1.35);
    group.add(monFlat);
    track(monFlat.geometry);
    track(monFlat.material as THREE.Material);

    const iconLamp = new THREE.PointLight(0xffb95c, 2.4, 5.2, 1.6);
    iconLamp.position.set(-3.6, 2.25, -0.8);
    group.add(iconLamp);
    flickerLights.push({ light: iconLamp, baseIntensity: 2.4, speed: 5.5, phase: 0.4 });

    // Center-left: Painted wooden horse-drawn carriage flat on monastery road
    const carTex = track(createStageFlatTexture("carriage"));
    const carFlat = makePaintedFlat(carTex, 3.0, 2.6, true);
    carFlat.position.set(-1.15, 1.28, -1.55);
    group.add(carFlat);
    track(carFlat.geometry);
    track(carFlat.material as THREE.Material);

    // Right: ONE shared 3D Metropolis Tavern wooden table between Ivan & Alyosha
    const tableGroup = new THREE.Group();
    tableGroup.position.set(2.48, 0, 0.08);
    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.54, 0.07, 18), woodDarkMat);
    tableTop.position.y = 0.88;
    const tablePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.86, 12), woodDarkMat);
    tablePedestal.position.y = 0.44;
    const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.07, 14), woodDarkMat);
    tableBase.position.y = 0.035;
    tableGroup.add(tableTop, tablePedestal, tableBase);

    // Miniature glowing brass oil lamp at center of tavern table
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.1, 12), brassMat);
    lampBase.position.y = 0.96;
    const lampGlassMat = new THREE.MeshStandardMaterial({
      color: 0xffe49c,
      emissive: 0xffae3b,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    track(lampGlassMat);
    const lampChimney = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.22, 12), lampGlassMat);
    lampChimney.position.y = 1.12;
    tableGroup.add(lampBase, lampChimney);

    // Two Russian podstakannik tea glasses facing Ivan & Alyosha
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xd9a86c,
      transparent: true,
      opacity: 0.78,
      roughness: 0.18,
    });
    track(glassMat);
    for (const gx of [-0.28, 0.28]) {
      const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.09, 12), brassMat);
      holder.position.set(gx, 0.96, 0.08);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.04, 0.13, 12), glassMat);
      glass.position.set(gx, 1.0, 0.08);
      tableGroup.add(holder, glass);
    }

    const tavernLight = new THREE.PointLight(0xffb44c, 3.2, 5.5, 1.5);
    tavernLight.position.set(2.48, 1.38, 0.18);
    group.add(tableGroup, tavernLight);
    flickerLights.push({ light: tavernLight, baseIntensity: 3.2, speed: 7.2, phase: 1.9 });
  } else if (sceneId === "scene2") {
    // Left: Monastery Courtyard stone arch & sacred lantern
    const courtTex = track(createStageFlatTexture("courtyard-arch"));
    const courtFlat = makePaintedFlat(courtTex, 3.3, 3.4, true);
    courtFlat.position.set(-3.35, 1.7, -1.4);
    group.add(courtFlat);
    track(courtFlat.geometry);
    track(courtFlat.material as THREE.Material);

    const sacredLight = new THREE.PointLight(0xffe1a4, 2.3, 5.2, 1.6);
    sacredLight.position.set(-3.35, 2.25, -0.7);
    group.add(sacredLight);
    flickerLights.push({ light: sacredLight, baseIntensity: 2.3, speed: 3.6, phase: 0.8 });

    // Right: Festive red-and-gold Mokroe Feast Hall archway & banquet table
    const mokroeTex = track(createStageFlatTexture("mokroe-arch"));
    const mokroeFlat = makePaintedFlat(mokroeTex, 4.4, 3.8, true);
    mokroeFlat.position.set(1.85, 1.9, -1.6);
    group.add(mokroeFlat);
    track(mokroeFlat.geometry);
    track(mokroeFlat.material as THREE.Material);

    const banquet = new THREE.Group();
    banquet.position.set(1.85, 0, -0.58);
    const clothMat = new THREE.MeshStandardMaterial({ color: 0x7a141d, roughness: 0.78 });
    track(clothMat);
    const bTable = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.78, 0.72), clothMat);
    bTable.position.y = 0.39;
    const bTrim = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.06, 0.75), brassMat);
    bTrim.position.y = 0.78;
    const samovar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.38, 14), brassMat);
    samovar.position.set(0, 1.0, 0);
    banquet.add(bTable, bTrim, samovar);
    group.add(banquet);

    // 6 hanging Mokroe paper lanterns descending from fly loft
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffd27a,
      emissive: 0xe66a2e,
      emissiveIntensity: 1.85,
      roughness: 0.45,
    });
    track(lanternMat);
    const lanternCoords: Array<[number, number, number]> = [
      [-1.1, 3.85, -0.6],
      [0.2, 4.05, -0.75],
      [1.35, 3.72, -0.55],
      [2.45, 3.98, -0.7],
      [3.6, 3.68, -0.5],
    ];
    lanternCoords.forEach(([lx, ly, lz], idx) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 5.1, lz);
      const cordLen = 5.1 - ly;
      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, cordLen, 6),
        brassMat
      );
      cord.position.y = -cordLen * 0.5;
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), lanternMat);
      globe.scale.set(1, 1.25, 1);
      globe.position.y = -cordLen - 0.16;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10), brassMat);
      cap.position.y = -cordLen + 0.02;
      pivot.add(cord, globe, cap);
      group.add(pivot);
      swayingProps.push({
        object: pivot,
        axis: "z",
        amp: 0.045,
        speed: 1.15 + idx * 0.17,
        phase: idx * 1.1,
      });
    });

    const feastLight = new THREE.PointLight(0xff9248, 3.2, 6.8, 1.4);
    feastLight.position.set(1.85, 3.2, 0.25);
    group.add(feastLight);
    flickerLights.push({ light: feastLight, baseIntensity: 3.2, speed: 4.5, phase: 2.2 });
  } else if (sceneId === "scene3") {
    // Left: Marya Kondratyevna's Dim Lodging shuttered window flat + wooden stool & tallow candle
    const lodgTex = track(createStageFlatTexture("lodging-window"));
    const lodgFlat = makePaintedFlat(lodgTex, 3.0, 3.3, true);
    lodgFlat.position.set(-3.5, 1.65, -1.35);
    lodgFlat.rotation.y = 0.12;
    group.add(lodgFlat);
    track(lodgFlat.geometry);
    track(lodgFlat.material as THREE.Material);

    const stool = new THREE.Group();
    stool.position.set(-2.45, 0, -0.1);
    const stoolTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12), woodDarkMat);
    stoolTop.position.y = 0.56;
    for (const [lx, lz] of [
      [-0.14, -0.12],
      [0.14, -0.12],
      [0, 0.15],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.56, 8), woodDarkMat);
      leg.position.set(lx, 0.28, lz);
      stool.add(leg);
    }
    const waxMat = new THREE.MeshStandardMaterial({ color: 0xede0c4, roughness: 0.65 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
    track(waxMat);
    track(flameMat);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.22, 10), waxMat);
    candle.position.y = 0.7;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.08, 8), flameMat);
    flame.position.y = 0.85;
    stool.add(stoolTop, candle, flame);
    group.add(stool);

    const candleLight = new THREE.PointLight(0xffa748, 2.2, 4.4, 1.7);
    candleLight.position.set(-2.45, 1.0, 0.05);
    group.add(candleLight);
    flickerLights.push({ light: candleLight, baseIntensity: 2.2, speed: 9.2, phase: 0.3 });

    // Center: Tall wrought-iron Snowy Streetlamp casting amber pool beside Ivan
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1a1e24,
      roughness: 0.45,
      metalness: 0.78,
    });
    const lampGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      emissive: 0xffae42,
      emissiveIntensity: 2.4,
      roughness: 0.2,
    });
    track(ironMat);
    track(lampGlowMat);

    const lampPost = new THREE.Group();
    lampPost.position.set(-0.92, 0, -0.45);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.42, 10), ironMat);
    base.position.y = 0.21;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.068, 3.15, 10), ironMat);
    pole.position.y = 1.92;
    const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.12, 0.36, 6), lampGlowMat);
    lanternGlass.position.y = 3.55;
    const lanternRoof = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 6), ironMat);
    lanternRoof.position.y = 3.84;
    lampPost.add(base, pole, lanternGlass, lanternRoof);
    group.add(lampPost);

    const streetLight = new THREE.PointLight(0xffb554, 3.8, 6.8, 1.4);
    streetLight.position.set(-0.92, 3.45, -0.2);
    group.add(streetLight);
    flickerLights.push({ light: streetLight, baseIntensity: 3.8, speed: 4.8, phase: 1.4 });

    // Right: Ivan's Parlor Velvet Divan & Ornate Gilded Mirror Frame
    const mirrorTex = track(createStageFlatTexture("mirror-frame"));
    const mirrorFlat = makePaintedFlat(mirrorTex, 2.05, 2.35, true);
    mirrorFlat.position.set(3.45, 2.35, -1.35);
    group.add(mirrorFlat);
    track(mirrorFlat.geometry);
    track(mirrorFlat.material as THREE.Material);

    const divanMat = new THREE.MeshStandardMaterial({ color: 0x62131c, roughness: 0.85 });
    track(divanMat);
    const divan = new THREE.Group();
    divan.position.set(3.4, 0, -0.68);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.38, 0.72), divanMat);
    seat.position.y = 0.42;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.65, 0.16), divanMat);
    back.position.set(0, 0.82, -0.28);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.08, 0.76), woodDarkMat);
    trim.position.y = 0.22;
    divan.add(seat, back, trim);
    group.add(divan);

    const parlorGlow = new THREE.PointLight(0xd96144, 2.2, 4.6, 1.5);
    parlorGlow.position.set(3.35, 2.1, -0.2);
    group.add(parlorGlow);
    flickerLights.push({ light: parlorGlow, baseIntensity: 2.2, speed: 3.1, phase: 2.5 });

    // Falling theatrical snow particles from the fly loft
    const count = 240;
    const snowPositions = new Float32Array(count * 3);
    const snowVel = new Float32Array(count * 3);
    const flakeSizes = new Float32Array(count);
    const flakeOpacities = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 10.8;
      snowPositions[i * 3 + 1] = Math.random() * 5.2;
      snowPositions[i * 3 + 2] = -2.4 + Math.random() * 3.4;
      snowVel[i * 3] = -0.18 - Math.random() * 0.22;
      snowVel[i * 3 + 1] = -0.42 - Math.random() * 0.72;
      snowVel[i * 3 + 2] = (Math.random() - 0.5) * 0.08;
      flakeSizes[i] = 0.045 + Math.pow(Math.random(), 1.7) * 0.12;
      flakeOpacities[i] = 0.28 + Math.random() * 0.64;
    }
    const snowGeom = track(new THREE.BufferGeometry());
    snowGeom.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
    snowGeom.setAttribute("flakeSize", new THREE.BufferAttribute(flakeSizes, 1));
    snowGeom.setAttribute("flakeOpacity", new THREE.BufferAttribute(flakeOpacities, 1));
    const snowMat = track(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `
          attribute float flakeSize;
          attribute float flakeOpacity;
          varying float vOpacity;
          void main() {
            vOpacity = flakeOpacity;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = flakeSize * (620.0 / max(1.0, -mvPosition.z));
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          varying float vOpacity;
          void main() {
            float distanceFromCenter = distance(gl_PointCoord, vec2(0.5));
            float softEdge = 1.0 - smoothstep(0.12, 0.5, distanceFromCenter);
            gl_FragColor = vec4(0.86, 0.93, 1.0, softEdge * vOpacity);
          }
        `,
      })
    );
    const snowPoints = new THREE.Points(snowGeom, snowMat);
    group.add(snowPoints);

    return {
      group,
      flickerLights,
      swayingProps,
      snowPoints: { points: snowPoints, velocities: snowVel },
      disposables,
    };
  } else {
    // Act IV: Courtroom — Suspended Gilded Scales of Justice, Witness Stand, Defense Lectern, Prisoner's Dock
    const scalesRoot = new THREE.Group();
    scalesRoot.position.set(0, 4.85, -1.25);

    const centralChain = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 8), brassMat);
    centralChain.position.y = -0.55;
    scalesRoot.add(centralChain);

    const beamPivot = new THREE.Group();
    beamPivot.position.set(0, -1.1, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.075, 0.075), brassMat);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), brassMat);
    beamPivot.add(beam, finial);

    for (const sx of [-1.08, 1.08]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.78, 6), brassMat);
      cord.position.set(sx, -0.4, 0);
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.22, 0.1, 16), brassMat);
      pan.position.set(sx, -0.82, 0);
      beamPivot.add(cord, pan);
    }
    scalesRoot.add(beamPivot);
    group.add(scalesRoot);
    swayingProps.push({
      object: beamPivot,
      axis: "z",
      amp: 0.08,
      speed: 0.75,
      phase: 0.2,
    });

    // Helper for waist-high carved oak courtroom boxes (kept low so puppets stay unobstructed)
    const buildRailBox = (x: number, z: number, width: number, hasBars: boolean) => {
      const box = new THREE.Group();
      box.position.set(x, 0, z);
      const front = new THREE.Mesh(new THREE.BoxGeometry(width, 0.72, 0.08), woodDarkMat);
      front.position.set(0, 0.36, 0.34);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.07, 0.14), woodWarmMat);
      rail.position.set(0, 0.74, 0.34);
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.72), woodDarkMat);
      sideL.position.set(-width * 0.5, 0.36, 0);
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.72), woodDarkMat);
      sideR.position.set(width * 0.5, 0.36, 0);
      box.add(front, rail, sideL, sideR);

      if (hasBars) {
        // Prisoner's Dock upper wooden spindles
        for (let bx = -width * 0.38; bx <= width * 0.38; bx += 0.2) {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 8), brassMat);
          bar.position.set(bx, 0.9, 0.34);
          box.add(bar);
        }
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.05, 0.1), woodWarmMat);
        topBar.position.set(0, 1.06, 0.34);
        box.add(topBar);
      }
      return box;
    };

    // Left: Witness Stand (Katerina)
    group.add(buildRailBox(-3.35, 0.04, 1.24, false));

    // Center: Defense Lectern (slightly to Fetyukovich's right so he stands clearly visible)
    const lectern = new THREE.Group();
    lectern.position.set(0.62, 0, 0.36);
    const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.92, 10), woodDarkMat);
    lPost.position.y = 0.46;
    const lTop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.38), woodWarmMat);
    lTop.position.set(0, 0.95, 0);
    lTop.rotation.x = 0.32;
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xf1e5cb, roughness: 0.85 });
    track(paperMat);
    const brief = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.26), paperMat);
    brief.position.set(0, 0.99, 0.01);
    brief.rotation.x = 0.32;
    lectern.add(lPost, lTop, brief);
    group.add(lectern);

    // Right: Prisoner's Dock (Dmitry)
    group.add(buildRailBox(3.35, 0.04, 1.32, true));

    const courtWarm = new THREE.PointLight(0xffcc88, 2.4, 8.5, 1.3);
    courtWarm.position.set(0, 3.6, -0.35);
    group.add(courtWarm);
  }

  return { group, flickerLights, swayingProps, disposables };
}

// Walkable 3D Skotoprigonyevsk, rendered with three.js.
// Everything (houses, monastery, trees, snow) is generated in code at load time,
// so the scene ships as JavaScript only. createTown() mounts it on a canvas and
// reports what the player is near through callbacks; React owns the UI.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PEOPLE, ZONES } from "./people";

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{
 *   quality: "high" | "low",
 *   touch: boolean,
 *   serif: string,
 *   joystick: HTMLElement | null,
 *   onNear: (id: string | null) => void,
 *   onZone: (zone: { name: string, sub: string }) => void,
 *   onTalk: (id: string) => void,
 *   onLock: (locked: boolean) => void,
 * }} opts
 */
export function createTown(canvas, opts) {
const TOUCH = opts.touch;
let quality = opts.quality;
let seed = 1234;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const R = (a, b) => a + (b - a) * rnd();
const cleanups = [];
const on = (target, type, fn, o) => { target.addEventListener(type, fn, o); cleanups.push(() => target.removeEventListener(type, fn, o)); };

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, quality === "high" ? 1.5 : 0.85));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = quality === "high";
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const FOG = new THREE.Color("#16203a");
scene.fog = new THREE.FogExp2(FOG, 0.026);
scene.background = FOG;
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.12;

const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 600);
camera.rotation.order = "YXZ";

// ---------- procedural textures
function noise2() { // value noise with fbm
  const P = new Float32Array(256 * 256); for (let i = 0; i < P.length; i++) P[i] = rnd();
  const v = (x, y) => P[((y & 255) << 8) | (x & 255)];
  const sm = t => t * t * (3 - 2 * t);
  const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
    const a = v(xi, yi), b = v(xi + 1, yi), c = v(xi, yi + 1), d = v(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; };
  return (x, y, o = 4) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * n(x * f, y * f); a *= .5; f *= 2; } return s; };
}
const fbm = noise2();
function makeCanvas(size, fn) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); const img = g.createImageData(size, size); const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const [r, gg, b, hh] = fn(x / size, y / size); const i = (y * size + x) * 4; img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255; h[y * size + x] = hh; }
  g.putImageData(img, 0, 0); return { c, h, size }; }
function normalFrom({ h, size }, k) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); const img = g.createImageData(size, size);
  const H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k; const l = Math.hypot(dx, dy, 1); const i = (y * size + x) * 4;
    img.data[i] = (-dx / l * .5 + .5) * 255; img.data[i + 1] = (dy / l * .5 + .5) * 255; img.data[i + 2] = (1 / l * .5 + .5) * 255; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0); return c; }
function tex(c, rx = 1, ry = 1, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }

const snowSrc = makeCanvas(256, (u, v) => { const n = fbm(u * 16, v * 16, 5); const s = 205 + n * 50; return [s - 8, s - 2, s + 6, n]; });
const snowN = normalFrom(snowSrc, 3.5);
const roadSrc = makeCanvas(256, (u, v) => { const n = fbm(u * 12, v * 40, 5); const rut = Math.exp(-((u - .3) ** 2) / .002) + Math.exp(-((u - .7) ** 2) / .002); const d = Math.min(1, rut * (.4 + n)) * .55; const s = 205 + n * 35 - d * 70;
  return [s - d * 10, s - 4 - d * 25, s + 4 - d * 45, n - d * .6]; });
const roadN = normalFrom(roadSrc, 4);
const logSrc = makeCanvas(256, (u, v) => { const lv = (v * 8) % 1; const bulge = Math.sin(lv * Math.PI); const grain = fbm(u * 3, v * 60, 3); const gap = lv < .06 || lv > .94 ? 1 : 0;
  const s = 70 + bulge * 50 + grain * 30 - gap * 50; return [s * 1.05, s * .74, s * .5, bulge * .8 + grain * .2 - gap * .6]; });
const logN = normalFrom(logSrc, 6);
const plasterSrc = makeCanvas(256, (u, v) => { const n = fbm(u * 8, v * 8, 5); const stain = Math.max(0, fbm(u * 3 + 9, v * 2, 3) - .55) * 2; const s = 225 + n * 25 - stain * 60; return [s, s - 4, s - 12, n]; });
const plasterN = normalFrom(plasterSrc, 2);

const M = {
  snow: new THREE.MeshStandardMaterial({ map: tex(snowSrc.c, 40, 40), normalMap: tex(snowN, 40, 40, false), roughness: .82, color: '#dfe6f2' }),
  road: new THREE.MeshStandardMaterial({ map: tex(roadSrc.c, 1, 32), normalMap: tex(roadN, 1, 32, false), roughness: .9, polygonOffset: true, polygonOffsetFactor: -1 }),
  log: new THREE.MeshStandardMaterial({ map: tex(logSrc.c), normalMap: tex(logN, 1, 1, false), roughness: .85 }),
  logDark: new THREE.MeshStandardMaterial({ map: tex(logSrc.c), normalMap: tex(logN, 1, 1, false), roughness: .9, color: '#8a7a6a' }),
  plaster: new THREE.MeshStandardMaterial({ map: tex(plasterSrc.c), normalMap: tex(plasterN, 1, 1, false), roughness: .95 }),
  roofSnow: new THREE.MeshStandardMaterial({ map: tex(snowSrc.c, 3, 3), normalMap: tex(snowN, 3, 3, false), roughness: .75, color: '#e8eef8' }),
  trim: new THREE.MeshStandardMaterial({ color: '#e7e0cf', roughness: .6 }),
  shutter: new THREE.MeshStandardMaterial({ color: '#2d5683', roughness: .6 }),
  shutterG: new THREE.MeshStandardMaterial({ color: '#2e5a46', roughness: .6 }),
  door: new THREE.MeshStandardMaterial({ color: '#3a2618', roughness: .7 }),
  glassLit: new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffad55', emissiveIntensity: 3.2 }),
  glassDim: new THREE.MeshStandardMaterial({ color: '#16213a', roughness: .1, metalness: .3, emissive: '#2a3c66', emissiveIntensity: .35 }),
  gold: new THREE.MeshStandardMaterial({ color: '#d9ac4f', metalness: 1, roughness: .28, envMapIntensity: 3 }),
  blue: new THREE.MeshStandardMaterial({ color: '#284a8f', metalness: .4, roughness: .35, envMapIntensity: 2 }),
  iron: new THREE.MeshStandardMaterial({ color: '#1c1d22', roughness: .5, metalness: .7 }),
  lampGlass: new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffc070', emissiveIntensity: 5 }),
  pine: new THREE.MeshStandardMaterial({ color: '#1a2c22', roughness: .95 }),
  trunk: new THREE.MeshStandardMaterial({ color: '#2b2017', roughness: 1 }),
  coat: new THREE.MeshStandardMaterial({ color: '#1b1a1f', roughness: .95 }),
  coatW: new THREE.MeshStandardMaterial({ color: '#3a2a2e', roughness: .9 }),
  skin: new THREE.MeshStandardMaterial({ color: '#c89f86', roughness: .8 }),
};
function boxUV(geo, w, h, d, s) { const uv = geo.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / s, uv.getY(i) * dims[f][1] / s); } return geo; }
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = scene, cast = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }

// glow decal for light pools on snow
const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,170,90,.55)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
function pool(x, z, s, parent = scene, y = .04) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), poolMat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); parent.add(m); return m; }

// ---------- sky, stars, moon
const MOON = new THREE.Vector3(-.35, .38, -.86).normalize();
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uMoon: { value: MOON }, uFog: { value: FOG } },
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 vD; uniform vec3 uMoon; uniform vec3 uFog;
  void main(){ float h = clamp(vD.y,0.,1.); vec3 col = mix(uFog*1.1, vec3(.012,.02,.05), pow(h,.55));
   float m = max(dot(vD,uMoon),0.); col += vec3(.55,.65,.9)*pow(m,60.)*.5 + vec3(.3,.4,.6)*pow(m,8.)*.12;
   col += vec3(1.,.98,.9)*smoothstep(.9994,.9997,m)*2.5; gl_FragColor = vec4(col,1.); }` }));
scene.add(sky);
{ const n = 1600, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const t = R(0, 6.283), y = R(.12, 1), r = Math.sqrt(1 - y * y); p.set([Math.cos(t) * r * 450, y * 450, Math.sin(t) * r * 450], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#cfd8ff', size: 1.3, sizeAttenuation: false, fog: false, transparent: true, opacity: .7 }))); }

// ---------- light
scene.add(new THREE.HemisphereLight('#41558a', '#0b0e18', .55));
const moon = new THREE.DirectionalLight('#9fb4ff', .75);
moon.position.copy(MOON).multiplyScalar(80); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 220 }); moon.shadow.bias = -.0008; moon.shadow.normalBias = .04;
scene.add(moon, moon.target);
const lightsList = [];

// ---------- ground & road
mesh(new THREE.PlaneGeometry(400, 400), M.snow, 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;
const road = mesh(new THREE.PlaneGeometry(11, 120), M.road, 0, .01, 15, scene, false); road.rotation.x = -Math.PI / 2;
const sq = mesh(new THREE.PlaneGeometry(34, 26), M.road, 0, .012, -30, scene, false); sq.rotation.x = -Math.PI / 2;
for (const s of [-1, 1]) for (let z = 72; z > -14; z -= 6) { const b = mesh(new THREE.SphereGeometry(1, 12, 8), M.roofSnow, s * R(6, 6.6), 0, z + R(-1, 1)); b.scale.set(R(.7, 1), R(.22, .38), R(3.2, 4.2)); }

// ---------- collision boxes
const solids = [];
const solid = (x0, x1, z0, z1) => solids.push({ x0, x1, z0, z1 });

// ---------- buildings
function windowAt(g, x, y, z, lit, sh) {
  mesh(new THREE.BoxGeometry(1.06, 1.46, .1), M.trim, x, y, z, g);
  mesh(new THREE.BoxGeometry(.9, .14, .16), M.trim, x, y + .82, z + .02, g);
  const gl = mesh(new THREE.PlaneGeometry(.82, 1.2), lit ? M.glassLit : M.glassDim, x, y, z + .056, g, false);
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.42, 1.28, .05), sh, x + s * .76, y, z + .02, g);
  if (lit) pool(x, z + 1.6, 3.4, g);
  return gl;
}
function house(x, z, rot, o = {}) {
  const w = o.w || R(7, 9), d = o.d || R(6.5, 8), h = o.h || R(3.6, 4.2), two = o.two;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
  const sh = rnd() > .5 ? M.shutter : M.shutterG;
  let top = h;
  if (two) { mesh(boxUV(new THREE.BoxGeometry(w, 3.2, d), w, 3.2, d, 6), o.plasterMat || M.plaster, 0, 1.6, 0, g); mesh(boxUV(new THREE.BoxGeometry(w, h, d), w, h, d, 2.4), M.log, 0, 3.2 + h / 2, 0, g); top = 3.2 + h; }
  else mesh(boxUV(new THREE.BoxGeometry(w, h, d), w, h, d, 2.4), M.log, 0, h / 2, 0, g);
  const rh = R(2.4, 3.2), sh2 = new THREE.Shape(); sh2.moveTo(-w / 2 - .5, 0); sh2.lineTo(w / 2 + .5, 0); sh2.lineTo(0, rh); sh2.closePath();
  const rg = new THREE.ExtrudeGeometry(sh2, { depth: d + .8, bevelEnabled: false }); rg.translate(0, 0, -(d + .8) / 2);
  const roof = mesh(rg, [M.logDark, M.roofSnow], 0, top, 0, g); roof.rotation.y = Math.PI / 2 * (o.ridgeAlong ? 0 : 0);
  mesh(new THREE.BoxGeometry(.7, 1.6, .7), M.plaster, w * .22, top + rh * .7, -d * .15, g);
  const n = Math.max(2, Math.floor(w / 2.6)), lits = [];
  for (let i = 0; i < n; i++) { const wx = -w / 2 + (i + .5) * w / n; if (o.door && i === Math.floor(n / 2)) continue; const lit = rnd() < (o.lit ?? .65); windowAt(g, wx, two ? 4.9 : 1.9, d / 2 + .02, lit, sh); if (two) windowAt(g, wx, 1.7, d / 2 + .02, rnd() < .4, sh); if (lit) lits.push(wx); }
  if (o.door !== false) { const dx = o.door ? -w / 2 + (Math.floor(n / 2) + .5) * w / n : w / 2 - 1; mesh(new THREE.BoxGeometry(1.1, 2.1, .14), M.door, dx, 1.05, d / 2 + .05, g); mesh(new THREE.BoxGeometry(1.3, .14, .3), M.trim, dx, 2.2, d / 2 + .12, g); }
  if (o.sign) { const s = sign(o.sign); s.position.set(0, (two ? 3.2 : h) + .1, d / 2 + .18); g.add(s); }
  g.updateMatrixWorld();
  const b = new THREE.Box3().setFromObject(g); solid(b.min.x + .3, b.max.x - .3, b.min.z + .3, b.max.z - .3);
  return g;
}
function sign(text) { const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#1d2a22'; g.fillRect(0, 0, 1024, 160); g.strokeStyle = '#c9a85a'; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 140);
  g.fillStyle = '#e8d29a'; g.font = `600 76px ${opts.serif}, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, 84);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(5.6, .88), new THREE.MeshStandardMaterial({ map: t, roughness: .7, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .25 })); return m; }

function lamp(x, z, withLight = true) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  mesh(new THREE.CylinderGeometry(.07, .1, 3.4, 8), M.iron, 0, 1.7, 0, g);
  mesh(new THREE.CylinderGeometry(.22, .14, .5, 6), M.lampGlass, 0, 3.6, 0, g, false);
  mesh(new THREE.ConeGeometry(.32, .3, 6), M.iron, 0, 4, 0, g);
  pool(0, 0, 7, g);
  if (withLight) { const l = new THREE.PointLight('#ffb466', 14, 14, 2); l.position.set(0, 3.5, 0); g.add(l); lightsList.push(l); }
  solid(x - .2, x + .2, z - .2, z + .2);
}
function pines(list) {
  const n = list.length, mats = [];
  const parts = [[new THREE.CylinderGeometry(.18, .25, 2, 6), M.trunk, 1], [new THREE.ConeGeometry(2.2, 3.4, 9), M.pine, 2.8], [new THREE.ConeGeometry(1.7, 2.8, 9), M.pine, 4.4], [new THREE.ConeGeometry(1.1, 2.2, 9), M.pine, 5.8],
    [new THREE.ConeGeometry(1.9, 1.4, 9), M.roofSnow, 3.9], [new THREE.ConeGeometry(1.45, 1.2, 9), M.roofSnow, 5.3], [new THREE.ConeGeometry(.9, 1, 9), M.roofSnow, 6.6]];
  const dummy = new THREE.Object3D();
  for (const [geo, mat, y] of parts) { const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = true; im.receiveShadow = true;
    list.forEach(([x, z, s], i) => { dummy.position.set(x, y * s, z); dummy.scale.setScalar(s); dummy.rotation.y = i; dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }); scene.add(im); }
  list.forEach(([x, z, s]) => solid(x - .4 * s, x + .4 * s, z - .4 * s, z + .4 * s));
}
function onion(r) { const p = [[.95, 0], [1.15, .3], [1.22, .65], [1.05, 1.1], [.7, 1.5], [.32, 1.85], [.1, 2.2], [0, 2.4]].map(([a, b]) => new THREE.Vector2(a * r, b * r)); return new THREE.LatheGeometry(p, 36); }
function cross(g, x, y, z, s = 1) { mesh(new THREE.BoxGeometry(.08 * s, 1.4 * s, .08 * s), M.gold, x, y + .7 * s, z, g); mesh(new THREE.BoxGeometry(.6 * s, .08 * s, .08 * s), M.gold, x, y + 1 * s, z, g); mesh(new THREE.BoxGeometry(.4 * s, .07 * s, .07 * s), M.gold, x, y + .55 * s, z, g).rotation.z = .35; }

// ---------- the town layout
// main street, both sides, facing the road
const streetZ = [62, 49, 36, 23, 10, -4];
streetZ.forEach((z, i) => {
  house(-11, z, Math.PI / 2, { two: i === 2, door: true, lit: .6, plasterMat: M.plaster });
  if (i !== 3) house(11, z + 3, -Math.PI / 2, { two: i === 1 || i === 4, door: true, lit: .5 });
});
// Fyodor's house: larger, set back on the east side with a fence
const fy = house(13, 21, -Math.PI / 2, { w: 12, d: 9, two: true, door: true, lit: .8 });
// tavern on the square
house(-15, -24, Math.PI / 2, { w: 13, d: 9, two: true, door: true, lit: .95, sign: 'Трактиръ «Столичный городъ»' });
house(15, -20, -Math.PI / 2, { w: 10, two: true, door: true, lit: .7 });
house(15, -33, -Math.PI / 2, { w: 9, door: true, lit: .4 });
for (const [x, z] of [[-6.4, 56], [6.4, 44], [-6.4, 31], [6.4, 18], [-6.4, 5], [6.4, -8], [-5.5, -15], [10, -40], [-4, -44.5], [4, -44.5]]) lamp(x, z, lightsList.length < (quality === 'high' ? 12 : 6));

// monastery
{
  const g = new THREE.Group(); scene.add(g);
  const wallH = 4.2;
  for (const [x0, x1] of [[-34, -3.2], [3.2, 34]]) { const w = x1 - x0; mesh(boxUV(new THREE.BoxGeometry(w, wallH, 1.2), w, wallH, 1.2, 6), M.plaster, (x0 + x1) / 2, wallH / 2, -47, g); mesh(new THREE.BoxGeometry(w, .35, 1.6), M.roofSnow, (x0 + x1) / 2, wallH + .15, -47, g); solid(x0, x1, -47.7, -46.3); }
  // gate tower
  for (const s of [-1, 1]) { mesh(boxUV(new THREE.BoxGeometry(2, 7, 2), 2, 7, 2, 6), M.plaster, s * 4.2, 3.5, -47, g); solid(s * 4.2 - 1, s * 4.2 + 1, -48, -46); }
  mesh(boxUV(new THREE.BoxGeometry(10.4, 2.4, 2.2), 10.4, 2.4, 2.2, 6), M.plaster, 0, 6.2, -47, g);
  mesh(new THREE.BoxGeometry(10.8, .3, 2.6), M.roofSnow, 0, 7.5, -47, g);
  const gd = mesh(onion(.7), M.blue, 0, 7.6, -47, g); cross(g, 0, 9.3, -47, .8);
  // icon over the gate
  mesh(new THREE.PlaneGeometry(1.4, 1.8), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#c99a45', emissiveIntensity: .45 }), 0, 6.1, -45.85, g, false);
  // cathedral
  const cx = 0, cz = -64;
  mesh(boxUV(new THREE.BoxGeometry(16, 10, 18), 16, 10, 18, 8), M.plaster, cx, 5, cz, g); solid(cx - 8, cx + 8, cz - 9, cz + 9);
  mesh(new THREE.BoxGeometry(16.6, .5, 18.6), M.roofSnow, cx, 10.2, cz, g);
  mesh(boxUV(new THREE.BoxGeometry(8, 4, 8), 8, 4, 8, 8), M.plaster, cx, 12.4, cz, g);
  mesh(new THREE.CylinderGeometry(2.6, 2.6, 4.5, 24), M.plaster, cx, 16.6, cz, g);
  mesh(onion(2.7), M.gold, cx, 18.8, cz, g); cross(g, cx, 25.2, cz, 1.6);
  for (const [dx, dz] of [[-5.5, -6], [5.5, -6], [-5.5, 6], [5.5, 6]]) { mesh(new THREE.CylinderGeometry(1.2, 1.2, 3.4, 16), M.plaster, cx + dx, 12, cz + dz, g); mesh(onion(1.25), M.blue, cx + dx, 13.6, cz + dz, g); cross(g, cx + dx, 16.5, cz + dz, .9); }
  // arched lit windows
  for (let i = -2; i <= 2; i++) { mesh(new THREE.PlaneGeometry(1.1, 2.6), M.glassLit, cx + i * 3, 4.5, cz + 9.02, g, false); mesh(new THREE.CircleGeometry(.55, 16, 0, Math.PI), M.glassLit, cx + i * 3, 5.8, cz + 9.02, g, false); }
  mesh(new THREE.BoxGeometry(3.4, 4.4, .3), M.door, cx, 2.2, cz + 9.1, g);
  pool(cx, cz + 13, 16, g);
  const cl = new THREE.PointLight('#ffb466', 16, 20, 2); cl.position.set(cx, 4, cz + 12); g.add(cl); lightsList.push(cl);
  // bell tower
  const bx = 14, bz = -56;
  mesh(boxUV(new THREE.BoxGeometry(5, 9, 5), 5, 9, 5, 6), M.plaster, bx, 4.5, bz, g); mesh(boxUV(new THREE.BoxGeometry(4, 6, 4), 4, 6, 4, 6), M.plaster, bx, 12, bz, g);
  mesh(new THREE.ConeGeometry(2.6, 6, 8), M.blue, bx, 18, bz, g); mesh(onion(.6), M.gold, bx, 20.6, bz, g); cross(g, bx, 22, bz, .9); solid(bx - 2.5, bx + 2.5, bz - 2.5, bz + 2.5);
}
// trees: behind houses and around the monastery
const T = [];
for (let i = 0; i < 70; i++) { const s = rnd() < .5 ? -1 : 1; T.push([s * R(19, 34), R(-14, 74), R(.8, 1.4)]); }
for (let i = 0; i < 40; i++) T.push([R(-38, 38), R(-90, -72), R(1, 1.6)]);
for (let i = 0; i < 12; i++) { const s = rnd() < .5 ? -1 : 1; T.push([s * R(22, 32), R(-60, -50), R(.9, 1.3)]); }
pines(T);
// boundary
solid(-60, -26, -100, 100); solid(26, 60, -100, 100); solid(-60, 60, 78, 100); solid(-60, 60, -100, -78);

// ---------- characters
function medallion(img, name) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 640; const g = c.getContext("2d");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const draw = () => { g.clearRect(0, 0, 512, 640); g.save(); g.beginPath(); g.arc(256, 230, 200, 0, 6.283); g.closePath(); g.shadowColor = "rgba(255,190,110,.9)"; g.shadowBlur = 40; g.fillStyle = "#1b1a1f"; g.fill(); g.restore();
    g.save(); g.beginPath(); g.arc(256, 230, 186, 0, 6.283); g.clip(); if (img.complete && img.naturalWidth) g.drawImage(img, 70, 44, 372, 372); g.restore();
    g.lineWidth = 12; g.strokeStyle = "#ffcf86"; g.beginPath(); g.arc(256, 230, 192, 0, 6.283); g.stroke();
    g.fillStyle = "rgba(10,15,30,.78)"; g.beginPath(); g.roundRect(56, 470, 400, 96, 26); g.fill(); g.fillStyle = "#f1ece0"; g.font = `600 58px ${opts.serif}, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, 256, 520); t.needsUpdate = true; };
  draw(); img.onload = draw; return { t, draw };
}
const people = [];
const medallions = [];
for (const p of PEOPLE) {
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.ry; scene.add(g);
  const coat = p.white ? M.trim : p.id === "grushenka" || p.id === "katerina" ? M.coatW : M.coat;
  const body = mesh(new THREE.LatheGeometry([[0, 0], [.42, 0], [.36, .6], [.27, 1.2], [.24, 1.38], [.12, 1.48], [0, 1.5]].map(([a, b]) => new THREE.Vector2(a, b)), 16), coat, 0, 0, 0, g);
  const head = mesh(new THREE.SphereGeometry(.14, 16, 12), M.skin, 0, 1.62, 0, g);
  let hat = null;
  if (p.white) hat = mesh(new THREE.SphereGeometry(.17, 16, 12, 0, 6.283, 0, 1.6), M.trim, 0, 1.66, 0, g);
  else if (p.id === "grushenka" || p.id === "katerina") hat = mesh(new THREE.SphereGeometry(.17, 16, 12, 0, 6.283, 0, 1.7), new THREE.MeshStandardMaterial({ color: p.id === "katerina" ? "#1f2a44" : "#5b2730", roughness: .9 }), 0, 1.65, 0, g);
  else hat = mesh(new THREE.CylinderGeometry(.13, .15, .16, 14), M.coat, 0, 1.76, 0, g);
  if (!p.dark) { mesh(new THREE.BoxGeometry(.16, .22, .16), M.lampGlass, .34, .95, .18, g, false); pool(0, .4, 4, g, .05);
    if (quality === "high") { const l = new THREE.PointLight("#ffb466", 6, 8, 2); l.position.set(.34, 1, .25); g.add(l); lightsList.push(l); } }
  if (p.bench) { mesh(new THREE.BoxGeometry(1.8, .12, .5), M.door, 0, .5, 0, g); body.position.y = -.35; body.scale.y = .85; head.position.y = 1.27; hat.position.y = 1.41; }
  const img = new Image(); img.src = `/static/avatars-small/${p.avatar}.webp`;
  const md = medallion(img, p.label); medallions.push(md);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: md.t, transparent: true, fog: false, depthWrite: false }));
  sp.scale.set(.8, 1, 1); sp.position.set(p.x, 2.75, p.z); scene.add(sp);
  solid(p.x - .35, p.x + .35, p.z - .35, p.z + .35);
  people.push({ ...p, g, sp, base: 2.75 + R(0, .2), ph: R(0, 6) });
}

// ---------- snowfall
const SN = quality === 'high' ? 9000 : 4000;
const snowGeo = new THREE.BufferGeometry(); { const p = new Float32Array(SN * 3), s = new Float32Array(SN); for (let i = 0; i < SN; i++) { p.set([R(-40, 40), R(0, 24), R(-40, 40)], i * 3); s[i] = rnd(); } snowGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); snowGeo.setAttribute('seed', new THREE.BufferAttribute(s, 1)); }
const snowMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uWind: { value: 0 } },
  vertexShader: `attribute float seed; uniform float uT; uniform vec3 uCam; uniform float uWind; varying float vA;
  void main(){ vec3 p = position; float sp = .9 + seed*1.1; p.y = mod(p.y - uT*sp, 24.) + uCam.y - 8.;
   p.x += sin(uT*.7 + seed*40.)*.5 + uT*uWind*sp; p.z += cos(uT*.5 + seed*30.)*.4;
   p.xz = mod(p.xz - uCam.xz + 40., 80.) - 40. + uCam.xz;
   vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; float d = -mv.z;
   gl_PointSize = min((.5 + seed*1.3) * 45. / d, 7.); vA = smoothstep(60.,5.,d)*smoothstep(.2,2.,d); }`,
  fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(.92,.95,1.), smoothstep(.5,.1,r)*vA*.85); }` });
const snowPts = new THREE.Points(snowGeo, snowMat); snowPts.frustumCulled = false; scene.add(snowPts);

// ---------- post-processing
const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: quality === 'high' ? 4 : 0 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .75, .55, .85); composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uT; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float v = smoothstep(1.05,.35,length(vUv-.5)*1.25); c *= mix(.55,1.,v);
   c = mix(c, c*vec3(.92,.98,1.08), .5); c += (h(vUv*vec2(1920.,1080.)+uT)-.5)*.035; gl_FragColor = vec4(c,1.); }` });
composer.addPass(grade);

// ---------- controls
const keys = {};
let yaw = 0, pitch = -.02, locked = false, talking = false, started = false, dragging = false, lx = 0, ly = 0;
const pos = new THREE.Vector3(0, 1.7, 72), vel = new THREE.Vector3(); let bob = 0;
let near = null;
on(window, "keydown", e => { keys[e.code] = true; if (e.code === "KeyE" && near && started && !talking) opts.onTalk(near.id); });
on(window, "keyup", e => { keys[e.code] = false; });
on(window, "blur", () => { for (const k in keys) keys[k] = false; });
function lock() { if (talking || TOUCH) return; try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch { /* pointer lock refused: drag to look instead */ } }
on(document, "pointerlockchange", () => { locked = document.pointerLockElement === canvas; opts.onLock(locked); });
on(canvas, "mousedown", e => { if (!started || talking) return; if (!locked) { lock(); dragging = true; lx = e.clientX; ly = e.clientY; } else if (near) opts.onTalk(near.id); });
on(window, "mouseup", () => { dragging = false; });
on(window, "mousemove", e => { if (talking) return; if (locked) { yaw -= e.movementX * .0022; pitch -= e.movementY * .0022; } else if (dragging) { yaw -= (e.clientX - lx) * .004; pitch -= (e.clientY - ly) * .004; lx = e.clientX; ly = e.clientY; } pitch = Math.max(-1.3, Math.min(1.3, pitch)); });
// touch: joystick on the left, look anywhere else, tap a medallion to talk
let jx = 0, jy = 0, joyId = null, lookId = null, tlx = 0, tly = 0, tapT = 0;
const joy = opts.joystick, knob = joy && joy.firstElementChild;
function moveJoy(e) { const b = joy.getBoundingClientRect(); let x = (e.clientX - b.left - b.width / 2) / (b.width * .42), y = (e.clientY - b.top - b.height / 2) / (b.height * .42); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } jx = x; jy = y; if (knob) knob.style.transform = `translate(${x * 36}px,${y * 36}px)`; }
if (joy) {
  on(joy, "pointerdown", e => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); moveJoy(e); });
  on(joy, "pointermove", e => { if (e.pointerId === joyId) moveJoy(e); });
  on(joy, "pointerup", () => { joyId = null; jx = jy = 0; if (knob) knob.style.transform = ""; });
}
const ray = new THREE.Raycaster();
function pick(x, y) { ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera); const hits = ray.intersectObjects(people.map(p => p.sp)); if (!hits.length) return null; const p = people.find(q => q.sp === hits[0].object); return p && p.sp.position.distanceTo(camera.position) < 12 ? p : null; }
on(canvas, "pointerdown", e => { if (e.pointerType !== "touch" || !started || talking) return; lookId = e.pointerId; tlx = e.clientX; tly = e.clientY; tapT = performance.now(); });
on(canvas, "pointermove", e => { if (e.pointerId !== lookId) return; yaw -= (e.clientX - tlx) * .005; pitch -= (e.clientY - tly) * .005; pitch = Math.max(-1.2, Math.min(1.2, pitch)); tlx = e.clientX; tly = e.clientY; });
on(canvas, "pointerup", e => { if (e.pointerId !== lookId) return; lookId = null; if (performance.now() - tapT < 250) { const hit = pick(e.clientX, e.clientY); if (hit) opts.onTalk(hit.id); } });

function collide(p) { for (const s of solids) { if (p.x > s.x0 - .4 && p.x < s.x1 + .4 && p.z > s.z0 - .4 && p.z < s.z1 + .4) {
  const dl = p.x - (s.x0 - .4), dr = s.x1 + .4 - p.x, db = p.z - (s.z0 - .4), df = s.z1 + .4 - p.z; const m = Math.min(dl, dr, db, df);
  if (m === dl) p.x = s.x0 - .4; else if (m === dr) p.x = s.x1 + .4; else if (m === db) p.z = s.z0 - .4; else p.z = s.z1 + .4; } } }

function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); }
on(window, "resize", resize);

// ---------- loop
const clock = new THREE.Clock(); const fwd = new THREE.Vector3(), right = new THREE.Vector3();
let zoneNow = null, nearId = null, raf = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  if (!started) { yaw = Math.sin(t * .08) * .12; pitch = .03; }
  let mx = 0, mz = 0;
  if (started && !talking) { if (keys.KeyW || keys.ArrowUp) mz += 1; if (keys.KeyS || keys.ArrowDown) mz -= 1; if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1; if (joyId !== null) { mx += jx; mz -= jy; } }
  const sp = (keys.ShiftLeft || keys.ShiftRight ? 6.5 : 3.4);
  fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw)); right.set(Math.cos(yaw), 0, -Math.sin(yaw));
  const want = fwd.clone().multiplyScalar(mz).add(right.clone().multiplyScalar(mx)); if (want.lengthSq() > 1) want.normalize(); want.multiplyScalar(sp);
  vel.lerp(want, 1 - Math.exp(-dt * 8)); pos.addScaledVector(vel, dt); collide(pos);
  const moving = vel.length(); bob += moving * dt * 2.1;
  camera.position.set(pos.x, 1.7 + Math.sin(bob * 2) * .035 * Math.min(1, moving / 3), pos.z);
  camera.rotation.set(pitch, yaw, Math.sin(bob) * .006 * Math.min(1, moving / 3));
  moon.position.set(pos.x + MOON.x * 80, MOON.y * 80, pos.z + MOON.z * 80); moon.target.position.set(pos.x, 0, pos.z);
  near = null; let best = 4.2;
  for (const p of people) { p.sp.position.y = p.base + Math.sin(t * 1.3 + p.ph) * .06; const d = Math.hypot(p.x - pos.x, p.z - pos.z); const fac = (p.x - pos.x) * fwd.x + (p.z - pos.z) * fwd.z;
    p.sp.material.opacity = p.dark ? Math.min(1, Math.max(0, (9 - d) / 4)) : Math.min(1, Math.max(.25, (40 - d) / 20));
    if (d < best && fac > d * .45) { best = d; near = p; } }
  const nid = started && !talking && near ? near.id : null; if (nid !== nearId) { nearId = nid; opts.onNear(nid); }
  if (started) { const z = ZONES.find(z => Math.hypot(z.x - pos.x, z.z - pos.z) < z.r) || null; if (z && z !== zoneNow) opts.onZone(z); zoneNow = z; }
  lightsList.forEach((l, i) => { l.intensity = (l.userData.base ??= l.intensity) * (.92 + .08 * Math.sin(t * 9 + i * 3.1) * Math.sin(t * 5.3 + i)); });
  snowMat.uniforms.uT.value = t; snowMat.uniforms.uCam.value.copy(camera.position); snowMat.uniforms.uWind.value = .35; grade.uniforms.uT.value = t % 100;
  composer.render(dt);
  raf = requestAnimationFrame(frame);
}
raf = requestAnimationFrame(frame);

return {
  start() { started = true; lock(); },
  lock,
  setTalking(v) { talking = v; if (v && document.pointerLockElement) document.exitPointerLock(); },
  setQuality(q) { quality = q; renderer.setPixelRatio(Math.min(devicePixelRatio, q === "high" ? 1.5 : .85)); renderer.shadowMap.enabled = q === "high"; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); bloom.strength = q === "high" ? .75 : .6; resize(); },
  redrawLabels() { medallions.forEach(m => m.draw()); },
  dispose() { cancelAnimationFrame(raf); cleanups.forEach(f => f()); if (document.pointerLockElement === canvas) document.exitPointerLock();
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); });
    composer.dispose(); rt.dispose(); pmrem.dispose(); renderer.dispose(); },
};
}

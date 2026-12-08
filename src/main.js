import * as THREE from 'three';
import './style.css';
import { CFG } from './config.js';
import { map, damp } from './utils.js';
import * as GLSL from './shaders.js';

const $ = (id) => document.getElementById(id);

/* ───────── Paleta compartida: se lee del CSS (:root) ───────── */
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const PAL = Object.fromEntries(
  ['bg', 'fg', 'lime', 'pink', 'cyan', 'blue', 'yellow', 'orange', 'sky', 'mist', 'ink', 'ink2'].map((k) => [k, cssVar('--' + k)])
);
const color = (hex) => new THREE.Color(hex);

/* ───────── Entrada: los eventos SOLO leen; el loop anima ───────── */
const input = { x: 0, y: 0, px: 0.5, py: 0.5, overUI: false, down: false, advance: 0, modeRequest: null };
addEventListener('pointermove', (e) => {
  input.x = map(e.clientX, 0, innerWidth, -1, 1);
  input.y = map(e.clientY, 0, innerHeight, 1, -1);
  input.px = map(e.clientX, 0, innerWidth, 0, 1);
  input.py = map(e.clientY, 0, innerHeight, 1, 0);
  input.overUI = !!e.target.closest('#ui');
});
addEventListener('pointerdown', (e) => { input.down = !e.target.closest('#ui'); });
addEventListener('pointerup', () => { input.down = false; });
addEventListener('wheel', (e) => { input.advance += e.deltaY * CFG.WHEEL_SPEED; }, { passive: true });
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp') input.advance += CFG.KEY_STEP;
  if (e.key === 'ArrowDown') input.advance -= CFG.KEY_STEP;
  if ('123'.includes(e.key) && e.key) input.modeRequest = +e.key - 1;
});

/* ───────── Renderer, cámara y lupa (render a textura + pantalla completa) ───────── */
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
scene.background = color(PAL.bg);
const cam = new THREE.PerspectiveCamera(CFG.FOV, 1, 0.1, 100);
const rt = new THREE.WebGLRenderTarget(10, 10);
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadMat = new THREE.ShaderMaterial({
  uniforms: { t: { value: rt.texture }, m: { value: new THREE.Vector2(0.5, 0.5) }, r: { value: 0.15 }, z: { value: CFG.LOUPE_ZOOM }, on: { value: 1 }, asp: { value: 1 } },
  vertexShader: GLSL.quadVert,
  fragmentShader: GLSL.quadFrag,
});
const quadScene = new THREE.Scene();
quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat));

function resize() {
  const W = innerWidth, H = innerHeight;
  const dpr = Math.min(devicePixelRatio, CFG.PIXEL_RATIO_MAX);
  R.setPixelRatio(dpr);
  R.setSize(W, H);
  rt.setSize(W * dpr, H * dpr);
  cam.aspect = W / H;
  // Composición: el objeto se desplaza a la derecha a propósito para dejar el texto a la izquierda
  const shift = W < CFG.NARROW_SCREEN ? 0 : -W * CFG.COMPOSITION_X;
  cam.setViewOffset(W, H, shift, 0, W, H);
  quadMat.uniforms.asp.value = W / H;
}
addEventListener('resize', resize);
resize();

/* ───────── Portales ───────── */
const PORTAL_DEFS = [
  { ty: 0, a: PAL.cyan, b: PAL.blue, c: PAL.lime, th: 0.22, fq: 2.4, sp: 0.6, al: 0.92 },
  { ty: 1, a: PAL.ink, b: PAL.ink2, c: PAL.fg, th: 0.2, fq: 2.6, sp: 0, al: 0.95 },
  { ty: 2, a: PAL.pink, b: PAL.yellow, c: PAL.orange, th: 0.3, fq: 1.5, sp: 0.3, al: 0.95 },
  { ty: 0, a: PAL.blue, b: PAL.sky, c: PAL.lime, th: 0.35, fq: 3, sp: 0.8, al: 0.92 },
  { ty: 3, a: PAL.blue, b: PAL.mist, c: PAL.fg, th: 0.3, fq: 2, sp: 0.4, al: 0.9 },
  { ty: 2, a: PAL.pink, b: PAL.mist, c: PAL.fg, th: 0.3, fq: 1.2, sp: 0.2, al: 0.95 },
];
const PORTAL_GEO = new THREE.PlaneGeometry(CFG.PORTAL_W, CFG.PORTAL_H);
const END_Z = CFG.PORTAL_START - (PORTAL_DEFS.length - 1) * CFG.PORTAL_GAP - CFG.END_MARGIN;

const portals = PORTAL_DEFS.map((d, i) => {
  const u = {
    uA: { value: color(d.a) }, uB: { value: color(d.b) }, uC: { value: color(d.c) },
    uTh: { value: d.th }, uFq: { value: d.fq }, uT: { value: i * 3 },
    uType: { value: d.ty }, uAl: { value: d.al }, uPulse: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: GLSL.panelVert, fragmentShader: GLSL.panelFrag, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.Mesh(PORTAL_GEO, mat);
  const side = i % 2 ? 1 : -1;
  mesh.position.set(side * CFG.PORTAL_STAGGER, 0, CFG.PORTAL_START - i * CFG.PORTAL_GAP);
  mesh.rotation.y = side * CFG.PORTAL_TILT;
  scene.add(mesh);
  return { mesh, u, x: mesh.position.x, z: mesh.position.z, speed: d.sp };
});

/* ───────── Héroe: una mano (palma + 5 dedos articulados), 2 geometrías compartidas ───────── */
const MARK = {
  uMA: { value: color(PAL.fg) }, uMB: { value: color(PAL.fg) }, uMC: { value: color(PAL.fg) },
  uMTh: { value: 0.25 }, uMFq: { value: 2.4 }, uAmt: { value: 0 }, uT: { value: 0 },
  uInv: { value: new THREE.Matrix4() },
  uShade: { value: color(PAL.bg).lerp(color(PAL.mist), 0.55) },
  uLit: { value: color(PAL.fg) },
  uRim: { value: color(PAL.lime) },
  uLight: { value: new THREE.Vector3(0.4, 0.6, 0.8) },
};
const skin = new THREE.ShaderMaterial({ uniforms: MARK, vertexShader: GLSL.skinVert, fragmentShader: GLSL.skinFrag });
const CYLINDER = new THREE.CylinderGeometry(0.86, 1, 1, 14); // radio unitario, alto 1; se escala por pieza
const BALL = new THREE.SphereGeometry(1, 18, 12);

const hero = new THREE.Group();
const hand = new THREE.Group();
hand.position.y = CFG.HAND_LIFT;
hero.add(hand);

function phalanx(len, r) {
  const g = new THREE.Group();
  const bone = new THREE.Mesh(CYLINDER, skin);
  bone.scale.set(r, len, r);
  bone.position.y = len / 2;
  const joint = new THREE.Mesh(BALL, skin);
  joint.scale.setScalar(r * 0.88);
  joint.position.y = len;
  g.add(bone, joint);
  return g;
}
function finger([x, y, len, r, tilt]) {
  const root = new THREE.Group();
  root.position.set(x, y, 0);
  root.rotation.z = tilt;
  const joints = [];
  let parent = root, offset = 0;
  CFG.PHALANX_SPLIT.forEach((share, i) => {
    const p = phalanx(len * share, r * (1 - i * CFG.PHALANX_TAPER));
    p.position.y = offset;
    parent.add(p);
    joints.push(p);
    parent = p;
    offset = len * share;
  });
  hand.add(root);
  return { root, joints };
}

const palm = new THREE.Mesh(BALL, skin);
palm.scale.set(0.37, 0.4, 0.15);
const wrist = new THREE.Mesh(CYLINDER, skin);
wrist.scale.set(0.17, 0.4, 0.17);
wrist.position.y = -0.5;
hand.add(palm, wrist);
const fingers = CFG.FINGERS.map(finger);
const thumb = finger(CFG.THUMB);
thumb.root.rotation.x = CFG.THUMB_FORWARD;
scene.add(hero);

/* ───────── Estado ───────── */
const ptr = { x: 0, y: 0 };      // mouse suavizado (-1..1)
const loupe = { x: 0.5, y: 0.5 }; // lupa suavizada (0..1)
let mode = 0, z = 0, prevZ = 0, target = 0, fist = 0, markTarget = 0, marks = 0;

function setMode(m) {
  mode = m;
  document.querySelectorAll('.modes button').forEach((b) => b.classList.toggle('on', +b.dataset.m === m));
}

function markHero(i) {
  const p = portals[i];
  MARK.uMA.value.lerp(p.u.uA.value, CFG.MARK_BLEND);
  MARK.uMB.value.lerp(p.u.uB.value, CFG.MARK_BLEND);
  MARK.uMC.value.lerp(p.u.uC.value, CFG.MARK_BLEND);
  MARK.uMTh.value += (p.u.uTh.value - MARK.uMTh.value) * CFG.MARK_BLEND;
  MARK.uMFq.value += (p.u.uFq.value - MARK.uMFq.value) * CFG.MARK_BLEND;
  markTarget = Math.min(1, markTarget + CFG.MARK_STEP);
  p.u.uPulse.value = 1;
  marks++;
  $('hud').textContent = `Marcado por el portal ${i + 1} · marcas: ${marks}`;
}

/* ───────── Panel de ajustes (UI) ───────── */
const sel = $('sel');
sel.innerHTML = PORTAL_DEFS.map((_, i) => `<option value="${i}">Portal ${i + 1}</option>`).join('') + '<option value="-1">Todos</option>';
const hex = (c) => '#' + c.getHexString();
function syncPanel() {
  const i = +sel.value;
  if (i < 0) return;
  const { u, speed } = portals[i];
  $('ty').value = u.uType.value; $('ca').value = hex(u.uA.value); $('cb').value = hex(u.uB.value); $('cc').value = hex(u.uC.value);
  $('th').value = u.uTh.value; $('fq').value = u.uFq.value; $('sp').value = speed; $('al').value = u.uAl.value;
}
const applyToSelected = (fn) => { const i = +sel.value; (i < 0 ? portals : [portals[i]]).forEach(fn); };
const bind = (id, fn) => { $(id).oninput = (e) => applyToSelected((p) => fn(p, e.target.value)); };
sel.onchange = syncPanel;
syncPanel();
bind('ty', (p, v) => (p.u.uType.value = +v));
bind('ca', (p, v) => p.u.uA.value.set(v));
bind('cb', (p, v) => p.u.uB.value.set(v));
bind('cc', (p, v) => p.u.uC.value.set(v));
bind('th', (p, v) => (p.u.uTh.value = +v));
bind('fq', (p, v) => (p.u.uFq.value = +v));
bind('sp', (p, v) => (p.speed = +v));
bind('al', (p, v) => (p.u.uAl.value = +v));
document.querySelectorAll('.modes button').forEach((b) => { b.onclick = () => setMode(+b.dataset.m); });
$('tg').onclick = () => $('ui').classList.toggle('min');
$('rs').onclick = () => {
  markTarget = 0; marks = 0; MARK.uAmt.value = 0;
  ['uMA', 'uMB', 'uMC'].forEach((k) => MARK[k].value.set(PAL.fg));
  $('hud').textContent = 'Sin marcas todavía';
};

/* ───────── Actualizaciones (cada una hace una sola cosa) ───────── */
function updatePointer(dt) {
  ptr.x = damp(ptr.x, input.x, CFG.SMOOTH_POINTER, dt);
  ptr.y = damp(ptr.y, input.y, CFG.SMOOTH_POINTER, dt);
  loupe.x = damp(loupe.x, input.px, CFG.SMOOTH_LOUPE, dt);
  loupe.y = damp(loupe.y, input.py, CFG.SMOOTH_LOUPE, dt);
  if (input.modeRequest !== null) { setMode(input.modeRequest); input.modeRequest = null; }
}

function updateProgress(dt) {
  target -= input.advance;
  input.advance = 0;
  if ($('au').checked) target -= CFG.AUTO_SPEED * dt;
  prevZ = z;
  z = damp(z, target, CFG.SMOOTH_PROGRESS, dt);
  if (z < END_Z) { z = target = prevZ = CFG.RESPAWN_Z; }
  if (z > CFG.Z_MAX) { z = target = CFG.Z_MAX; }
}

function updateHero(dt, t) {
  // map(): mouse (-1..1) -> posición y rotación, dentro de rangos contenidos
  const dragging = mode === 2;
  const goalX = dragging ? map(ptr.x, -1, 1, -CFG.DRAG_X, CFG.DRAG_X) : 0;
  const goalY = dragging ? map(ptr.y, -1, 1, -CFG.DRAG_Y, CFG.DRAG_Y) : 0;
  hero.position.x = damp(hero.position.x, goalX, CFG.SMOOTH_HERO, dt);
  hero.position.y = damp(hero.position.y, goalY, CFG.SMOOTH_HERO, dt);
  hero.position.z = z;
  hero.rotation.y = map(ptr.x, -1, 1, -CFG.HEAD_YAW, CFG.HEAD_YAW);
  hero.rotation.x = map(ptr.y, -1, 1, CFG.HEAD_PITCH, -CFG.HEAD_PITCH);

  fist = damp(fist, input.down ? 1 : 0, CFG.SMOOTH_FIST, dt);
  const open = 1 - fist;
  hand.rotation.z = Math.sin(t * CFG.WAVE_SPEED) * CFG.WAVE_AMP * open;
  fingers.forEach((f, i) => {
    const idle = CFG.IDLE_CURL + CFG.IDLE_WIGGLE * Math.sin(t * CFG.WIGGLE_SPEED + i * CFG.WIGGLE_PHASE);
    const curl = idle * open + fist * CFG.FIST_CURL;
    f.joints.forEach((j, k) => { j.rotation.x = curl * CFG.JOINT_CURL[k]; });
  });
  const thumbCurl = CFG.THUMB_IDLE_CURL * open + fist * CFG.THUMB_FIST_CURL;
  thumb.joints.forEach((j, k) => { j.rotation.x = thumbCurl * CFG.THUMB_JOINT_CURL[k]; });

  // La luz del material sigue al mouse
  MARK.uLight.value.set(
    map(ptr.x, -1, 1, -CFG.LIGHT_X, CFG.LIGHT_X),
    CFG.LIGHT_LIFT + map(ptr.y, -1, 1, -CFG.LIGHT_Y, CFG.LIGHT_Y),
    CFG.LIGHT_Z
  ).normalize();
  MARK.uAmt.value = damp(MARK.uAmt.value, markTarget, CFG.SMOOTH_MARK, dt);
  MARK.uT.value = t * 0.3;
}

function updatePortals(dt) {
  portals.forEach((p, i) => {
    const crossed = prevZ > p.z && z <= p.z;
    const inside = Math.abs(hero.position.x - p.x) < CFG.CROSS_HALF_W && Math.abs(hero.position.y) < CFG.CROSS_HALF_H;
    if (crossed && inside) markHero(i);
    p.u.uT.value += dt * p.speed;
    p.u.uPulse.value = damp(p.u.uPulse.value, 0, CFG.PULSE_DECAY, dt);
  });
}

function updateCamera() {
  if (mode === 0) { // la cámara orbita y mira al objeto
    const yaw = map(ptr.x, -1, 1, CFG.ORBIT_YAW, -CFG.ORBIT_YAW);
    const pitch = map(ptr.y, -1, 1, -CFG.ORBIT_PITCH, CFG.ORBIT_PITCH);
    cam.position.set(
      hero.position.x + Math.sin(yaw) * CFG.ORBIT_RADIUS,
      hero.position.y + CFG.CAM_HEIGHT + Math.sin(pitch) * CFG.ORBIT_LIFT,
      z + Math.cos(yaw) * CFG.ORBIT_RADIUS
    );
    cam.lookAt(hero.position);
  } else if (mode === 1) { // la escena se asoma: la cámara se desplaza y mira al frente
    cam.position.set(map(ptr.x, -1, 1, -CFG.PEEK_X, CFG.PEEK_X), CFG.CAM_HEIGHT + map(ptr.y, -1, 1, -CFG.PEEK_Y, CFG.PEEK_Y), z + CFG.CAM_DISTANCE);
    cam.lookAt(0, 0, z - CFG.LOOK_AHEAD_PEEK);
  } else { // el objeto se desplaza (ver updateHero); la cámara queda fija
    cam.position.set(0, CFG.CAM_HEIGHT, z + CFG.CAM_DISTANCE);
    cam.lookAt(0, 0, z - CFG.LOOK_AHEAD_DRAG);
  }
}

function updateDom() {
  // Integración 2D/3D: el texto HTML se mueve en sentido contrario al mouse
  const dx = map(ptr.x, -1, 1, CFG.TITLE_SHIFT_PX, -CFG.TITLE_SHIFT_PX);
  const dy = map(ptr.y, -1, 1, -CFG.TITLE_SHIFT_PX, CFG.TITLE_SHIFT_PX);
  $('hero').style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;

  const loupeOn = $('lo').checked && !input.overUI;
  quadMat.uniforms.on.value = loupeOn ? 1 : 0;
  quadMat.uniforms.m.value.set(loupe.x, loupe.y);
  quadMat.uniforms.r.value = $('ls').value / innerHeight;
  quadMat.uniforms.z.value = +$('lz').value;
  document.body.style.cursor = loupeOn ? 'none' : '';
}

function render() {
  hero.updateMatrixWorld(true);
  MARK.uInv.value.copy(hero.matrixWorld).invert();
  R.setRenderTarget(rt);
  R.render(scene, cam);
  R.setRenderTarget(null);
  R.render(quadScene, quadCam);
}

const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), CFG.DT_MAX);
  const t = clock.elapsedTime;
  updatePointer(dt);
  updateProgress(dt);
  updateHero(dt, t);
  updatePortals(dt);
  updateCamera();
  updateDom();
  render();
}
loop();

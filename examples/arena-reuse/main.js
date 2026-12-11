// main.js — reuse example: a game-side consumer of lib/ only.
// Loads a character from an appearance code (?code=...) or a preset name
// (?preset=militia|watcher), spawns it in a training-ground scene that shares
// no code with the editor, and cycles its motion clips.
import * as THREE from 'three';
import { arenaEffectCatalog, makeArenaVfx } from './effekseer-vfx.js';
import { buildCharacter, CLIPS, LOOPING_CLIPS, poseIdle, hitKnock, thrustLunge, chargeDash } from '../../lib/voxchar.js';
import { PRESETS, CLIP_DEFS, normalizeSpec, cloneSpec, encodeSpec, decodeSpec } from '../../lib/spec.js';

const params = new URLSearchParams(location.search);
const captureMode = params.get('capture') === '1';
if (captureMode) document.body.classList.add('capture');

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
const app = document.getElementById('app');
app.appendChild(renderer.domElement);
const arenaVfx = makeArenaVfx(renderer);
let effectsOn = false;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#22301e');
scene.fog = new THREE.Fog('#22301e', 10, 26);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 100);
const camState = { az: 0.35, el: 0.3, dist: 5.2, ty: 0.9 };
function resize() {
  const { clientWidth: w, clientHeight: h } = app;
  if (!w || !h) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
resize();
function applyCamera() {
  const { az, el, dist, ty } = camState;
  camera.position.set(Math.sin(az) * Math.cos(el) * dist, ty + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
  camera.lookAt(0, ty, 0);
}
applyCamera();

// --- training-ground scene (deliberately different from the editor's tower)
function buildGround() {
  const g = new THREE.Group();
  scene.add(g);
  const mat = (hex) => new THREE.MeshLambertMaterial({ color: hex });
  // grass tiles
  const greens = ['#4a6b34', '#527638', '#436131', '#567a3c'];
  let k = 0;
  for (let ix = -8; ix <= 8; ix++) for (let iz = -8; iz <= 8; iz++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.08, 0.97), mat(greens[Math.abs(ix * 13 + iz * 7) % greens.length]));
    m.position.set(ix, -0.04, iz);
    m.receiveShadow = true;
    g.add(m);
    k++;
  }
  // practice dummies
  const wood = mat('#8a6b42'), straw = mat('#c9b26a'), rope = mat('#6d5433');
  for (const [x, z] of [[-2.4, -1.8], [2.4, -1.8], [0, -3.2]]) {
    const d = new THREE.Group();
    d.position.set(x, 0, z);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.14), wood); post.position.y = 0.75; d.add(post);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.34), straw); body.position.y = 1.25; d.add(body);
    const arms = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.12), wood); arms.position.y = 1.32; d.add(arms);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.38), rope); band.position.y = 1.25; d.add(band);
    d.traverse((o) => { o.castShadow = true; });
    g.add(d);
  }
  // fence ring
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), wood);
    f.position.set(Math.cos(a) * 6.4, 0.4, Math.sin(a) * 6.4);
    f.castShadow = true;
    g.add(f);
  }
}
buildGround();

const sun = new THREE.DirectionalLight('#fff2d9', 1.5);
sun.position.set(4, 8, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -8; sun.shadow.camera.right = 8;
sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -8;
sun.shadow.bias = -.00055;
sun.shadow.normalBias = .014;
scene.add(sun);
scene.add(new THREE.HemisphereLight('#bcd6a8', '#2a3620', 0.8));

// ---------------------------------------------------------------------------
// Character from code / preset
let rig = null;
let currentSpec = null;

function spawn(spec) {
  if (rig) scene.remove(rig.root);
  currentSpec = normalizeSpec(spec);
  rig = buildCharacter(currentSpec);
  scene.add(rig.root);
  return rig;
}

let invalidUrlCode = false;
function specFromUrl() {
  const code = params.get('code');
  if (code) {
    try { return normalizeSpec(decodeSpec(code)); } catch { invalidUrlCode = true; }
  }
  const preset = params.get('preset');
  if (preset && PRESETS[preset]) return normalizeSpec(cloneSpec(PRESETS[preset]));
  return normalizeSpec(cloneSpec(PRESETS.militia));
}
spawn(specFromUrl());

// ---------------------------------------------------------------------------
// Motion cycling
let motion = params.get('motion') || 'walk';
if (!CLIP_DEFS.some(([m]) => m === motion)) motion = 'walk';
const MOTION_DUR = { idle: 2.4, walk: 1.6, thrust: 1.15, smash: 1.2, charge: 1.15, hit: 0.9, jump: 1.3, bow: 1.8, cast: 1.4, block: 1.6, greet: 1.6, die: 2.6, slash: 1.1, uppercut: 1.15, throw: 1.3, whirlwind: 1.4, shieldbash: 1.1, kick: 1.15 };

function applyMotion(t) {
  rig.root.position.set(0, 0, 0);
  rig.root.rotation.y = 0.35;
  rig.root.rotation.x = 0;
  rig.root.rotation.z = 0;
  const m = motion;
  if (LOOPING_CLIPS.includes(m)) CLIPS[m](rig, t);
  else {
    const u = (t % MOTION_DUR[m]) / MOTION_DUR[m];
    CLIPS[m](rig, u);
    if (m === 'thrust') rig.root.position.z += thrustLunge(u);
    else if (m === 'charge') rig.root.position.z += chargeDash(u) * 0.6;
    else if (m === 'hit') rig.root.position.z -= hitKnock(u);
  }
}

// ---------------------------------------------------------------------------
// Capture protocol
function renderAt(t) {
  applyMotion(t);
  renderer.render(scene, camera);
  if (effectsOn) arenaVfx.draw(camera, rig, motion, t, MOTION_DUR[motion]);
}
window.__setTime = (t) => { renderAt(t); return true; };
if (captureMode) {
  window.__vfxStatus = () => ({ load: arenaVfx.status(), active: arenaVfx.active() });
  // Known opaque cutout for the depth regression in capture/verify-effects.js.
  const testWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), new THREE.MeshBasicMaterial({ color: '#17271d' }));
  window.__setFxTestWall = (on) => {
    camera.getWorldDirection(testWall.position).multiplyScalar(1.2).add(camera.position);
    testWall.quaternion.copy(camera.quaternion);
    if (on) scene.add(testWall); else scene.remove(testWall);
  };
}
window.__setMotion = (m) => { motion = m; return true; };
window.__setCam = (az, el, dist, ty) => { camState.az = az; camState.el = el; camState.dist = dist; camState.ty = ty ?? camState.ty; applyCamera(); return true; };
window.__loadCode = (code) => { spawn(normalizeSpec(decodeSpec(code))); return currentSpec.name; };
window.__getCode = () => encodeSpec(currentSpec);
window.__spec = () => JSON.parse(JSON.stringify(currentSpec));

if (captureMode) {
  document.getElementById('panel').style.display = 'none';
  if (params.get('cam')) {
    const [az, el, dist, ty] = params.get('cam').split(',').map(Number);
    window.__setCam(az, el, dist, ty);
  }
  effectsOn = params.get('fx') === '1';
  renderAt(Number(params.get('t') || 0));
  Promise.all([document.fonts.ready, effectsOn && arenaVfx.load()]).then(() => { renderAt(Number(params.get('t') || 0)); window.__ready = true; });
} else {
  const $ = (s) => document.querySelector(s);
  const status = (m) => { $('#status').textContent = m; };
  $('#code-box').value = params.get('code') || '';

  const presetRow = $('#preset-row');
  for (const key of Object.keys(PRESETS)) {
    const b = document.createElement('button');
    b.className = 'mo';
    b.textContent = PRESETS[key].name;
    b.onclick = () => { spawn(cloneSpec(PRESETS[key])); $('#code-box').value = encodeSpec(currentSpec); status(`프리셋 불러옴: ${currentSpec.name}`); markMotion(); };
    presetRow.appendChild(b);
  }

  const motionRow = $('#motion-row');
  function markMotion() {
    for (const b of motionRow.children) b.classList.toggle('on', b.dataset.m === motion);
  }
  for (const [m, label] of CLIP_DEFS) {
    const b = document.createElement('button');
    b.className = 'mo';
    b.dataset.m = m;
    b.textContent = label;
    b.onclick = () => { motion = m; markMotion(); };
    motionRow.appendChild(b);
  }
  markMotion();

  $('#btn-load').onclick = () => {
    try {
      spawn(normalizeSpec(decodeSpec($('#code-box').value)));
      status(`코드 적용 완료: ${currentSpec.name} (공격 모션: ${currentSpec.attackClip})`);
    } catch (e) {
      status(`불러오기 실패 — ${e.message}`);
    }
  };

  if (invalidUrlCode) status('URL 외형 코드를 읽을 수 없어 기본 캐릭터를 표시합니다.');
  else status(`lib/ 만으로 캐릭터 생성됨: ${currentSpec.name}\n스튜디오에서 발급한 코드를 붙여넣어 보세요.`);

  let last = performance.now();
  const clock = { t: 0 };
  let motionStart = 0, priorMotion = motion, priorRig = rig;
  const vfxButton = $('#btn-vfx'), fxPick = $('#arena-fx-pick'), fxPreview = $('#arena-fx-preview');
  let played = 0, previewPending = false, turn = 0;
  for (const group of new Set(arenaEffectCatalog.map(e => e.group))) {
    const options = document.createElement('optgroup'); options.label = group;
    for (const effect of arenaEffectCatalog.filter(e => e.group === group)) options.append(new Option(effect.label, effect.id));
    fxPick.append(options);
  }
  function updatePreviewButton() { fxPreview.disabled = !effectsOn || !fxPick.value || previewPending; }
  fxPick.onchange = () => { turn++; previewPending = false; updatePreviewButton(); };
  fxPreview.onclick = async () => {
    if (!effectsOn || !fxPick.value || previewPending) return;
    const id = fxPick.value, token = ++turn;
    const label = fxPick.selectedOptions[0].textContent;
    previewPending = true; updatePreviewButton(); status(`${label} 불러오는 중…`);
    try {
      if (!await arenaVfx.prepare(id)) throw Error('효과 런타임을 시작하지 못했습니다.');
      if (turn !== token || !effectsOn) return;
      if (arenaVfx.playPreview(id, rig)) { fxPreview.dataset.played = String(++played); status(`효과 재생: ${label}`); }
    } catch (error) { if (turn === token) status(`${label} 재생 실패: ${error.message}`); }
    finally { if (turn === token) { previewPending = false; updatePreviewButton(); } }
  };
  vfxButton.onclick = async () => {
    if (effectsOn) {
      effectsOn = false;
      turn++; previewPending = false; updatePreviewButton();
      arenaVfx.clear();
      vfxButton.textContent = '3D 효과: 끔';
      vfxButton.setAttribute('aria-pressed', 'false');
      return;
    }
    vfxButton.disabled = true;
    vfxButton.textContent = '3D 효과 불러오는 중…';
    effectsOn = await arenaVfx.load();
    vfxButton.textContent = effectsOn ? '3D 효과: 켬' : '3D 효과를 불러올 수 없음';
    vfxButton.setAttribute('aria-pressed', effectsOn);
    vfxButton.disabled = !effectsOn;
    updatePreviewButton();
    if (effectsOn) { motion = 'slash'; motionStart = clock.t; markMotion(); }
  };
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock.t += dt;
    if (priorMotion !== motion || priorRig !== rig) {
      priorMotion = motion; priorRig = rig; motionStart = clock.t; arenaVfx.clear();
    }
    renderAt(clock.t - motionStart);
    requestAnimationFrame(frame);
  }
  window.__ready = false;
  document.fonts.ready.then(() => { window.__ready = true; });
  requestAnimationFrame(frame);

  let drag = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, az: camState.az, el: camState.el }; });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    camState.az = drag.az - (e.clientX - drag.x) * 0.006;
    camState.el = Math.max(0.06, Math.min(1.2, drag.el + (e.clientY - drag.y) * 0.005));
    applyCamera();
  });
  addEventListener('pointerup', () => { drag = null; });
}

addEventListener('resize', resize);

// editor.js — voxel character maker UI. All character generation lives in
// ../lib/voxchar.js + ../lib/spec.js; this file only binds UI to that library.
import * as THREE from 'three';
import { buildCharacter, CLIPS, LOOPING_CLIPS, poseIdle, poseWalk, poseHit, hitKnock, thrustLunge, chargeDash } from '../lib/voxchar.js';
import {
  PRESETS, PART_DEFS, EXTRA_DEFS, CLIP_DEFS, ATTACK_CLIPS, PALETTE_KEYS, PALETTE_SWATCHES,
  normalizeSpec, cloneSpec, validateSpec, encodeSpec, decodeSpec, VOXEL_MODULES, withExtra, randomSpec,
} from '../lib/spec.js';
import { thumb, emptyThumb } from './thumbs.js';
import { buildBellTower, addLights } from './scene.js';
import { makePixelVfx } from './pixel-vfx.js';
import { motionCues } from '../effects/cues.js';

const PART_LABEL = { head: '머리', torso: '옷 (몸통)', legs: '다리', arms: '팔', weapon: '무기', shield: '방패' };
const STORE_KEY = 'voxchar-studio:v1';
const params = new URLSearchParams(location.search);
const captureMode = params.get('capture') === '1';
if (captureMode) document.body.classList.add('capture');

// ---------------------------------------------------------------------------
// State: an ordered list of character slots.
let slots = loadSlots();
let sel = 0;

function loadSlots() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length && arr.every(validateSpec)) return arr.map(normalizeSpec);
    }
  } catch { /* fall through to presets */ }
  return [normalizeSpec(cloneSpec(PRESETS.militia)), normalizeSpec(cloneSpec(PRESETS.watcher))];
}
function saveSlots() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(slots)); } catch { /* private mode etc. */ }
}

// ---------------------------------------------------------------------------
// Renderer / scene
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const app = document.getElementById('app');
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
function resizeStage() {
  const {clientWidth:w, clientHeight:h} = app;
  if (!w || !h) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
resizeStage();
const camState = { az: 0.12, el: 0.32, dist: 6.4, ty: 0.95 };
function applyCamera() {
  const { az, el, dist, ty } = camState;
  camera.position.set(Math.sin(az) * Math.cos(el) * dist, ty + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
  camera.lookAt(0, ty, 0);
}
applyCamera();

buildBellTower(scene);
const lights = addLights(scene);
const pixels = makePixelVfx(scene, camera);
let pixelsOn = params.get('fx') !== '0';

// ---------------------------------------------------------------------------
// Characters: one rig per slot, parked in a line. Slots 0/1 also act as the
// two fighters of the combat-check sequence.
const rigs = [];
function spawn(i) {
  if (rigs[i]) scene.remove(rigs[i].root);
  const rig = buildCharacter(slots[i]);
  rigs[i] = rig;
  scene.add(rig.root);
  return rig;
}
function homeFor(i) {
  // slot 0 left, slot 1 right (facing each other), extras fan out behind
  if (i === 0) return { x: -1.15, z: 0.55, face: Math.PI / 2 };
  if (i === 1) return { x: 1.25, z: -0.55, face: -Math.PI / 2 };
  const k = i - 2;
  return { x: -1.6 + k * 1.1, z: 2.6, face: Math.PI };
}
function placeAt(rig, x, z, faceY) {
  rig.root.position.set(x, 0, z);
  rig.root.rotation.y = faceY;
  rig.root.rotation.x = 0;
  rig.root.rotation.z = 0;
}
function homes() {
  for (let i = 0; i < slots.length; i++) {
    const h = homeFor(i);
    placeAt(rigs[i], h.x, h.z, h.face);
  }
}
for (let i = 0; i < slots.length; i++) spawn(i);
homes();

// ---------------------------------------------------------------------------
// Combat-check sequence — deterministic, pure function of t (seconds).
const SEQ = { walkIn: [0.0, 2.2], atk1: [2.2, 3.35], hit1: [2.75, 3.65], brace: [3.9, 5.05], hit2: [4.42, 5.32], end: 6.4 };
const START = { a: { x: -2.6, z: 1.15 }, b: { x: 2.75, z: -1.25 } };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => t * t * (3 - 2 * t);

function attackPose(rig, u) { CLIPS[slots[rigs.indexOf(rig)].attackClip](rig, u); }
function attackDash(rig, u) {
  return slots[rigs.indexOf(rig)].attackClip === 'charge' ? chargeDash(u) : thrustLunge(u);
}

function applySequence(t) {
  if (slots.length < 2) return;
  const A = rigs[0], B = rigs[1];
  const HA = homeFor(0), HB = homeFor(1);
  for (let i = 2; i < slots.length; i++) poseIdle(rigs[i], t + i);
  poseIdle(A, t); poseIdle(B, t + 1.7);
  placeAt(A, HA.x, HA.z, HA.face); placeAt(B, HB.x, HB.z, HB.face);

  const [w0, w1] = SEQ.walkIn;
  if (t < w1) {
    const k = smooth(clamp01((t - w0) / (w1 - w0)));
    const ax = lerp(START.a.x, HA.x, k), az = lerp(START.a.z, HA.z, k);
    const bx = lerp(START.b.x, HB.x, k), bz = lerp(START.b.z, HB.z, k);
    poseWalk(A, t); poseWalk(B, t + 0.4);
    placeAt(A, ax, az, Math.atan2(bx - ax, bz - az));
    placeAt(B, bx, bz, Math.atan2(ax - bx, az - bz));
    return;
  }
  const [a0, a1] = SEQ.atk1, [h0, h1] = SEQ.hit1;
  if (t < a1) {
    const u = clamp01((t - a0) / (a1 - a0));
    attackPose(A, u);
    const lunge = attackDash(A, u) * 0.32;
    const fx = Math.atan2(HB.x - HA.x, HB.z - HA.z);
    placeAt(A, HA.x + Math.sin(fx) * lunge, HA.z + Math.cos(fx) * lunge, fx);
  }
  if (t >= h0 && t < h1) {
    const u = clamp01((t - h0) / (h1 - h0));
    poseHit(B, u);
    const kn = hitKnock(u);
    const away = Math.atan2(HB.x - HA.x, HB.z - HA.z);
    placeAt(B, HB.x + Math.sin(away) * kn, HB.z + Math.cos(away) * kn, away + Math.PI);
  }
  const [c0, c1] = SEQ.brace, [m0, m1] = SEQ.hit2;
  if (t >= c0 && t < c1) {
    const u = clamp01((t - c0) / (c1 - c0));
    attackPose(B, u);
    const dash = attackDash(B, u);
    const dir = Math.atan2(HA.x - HB.x, HA.z - HB.z);
    const gap = Math.hypot(HA.x - HB.x, HA.z - HB.z) - 0.5;
    placeAt(B, HB.x + Math.sin(dir) * dash * (gap / 1.5), HB.z + Math.cos(dir) * dash * (gap / 1.5), dir);
  }
  if (t >= m0 && t < m1) {
    const u = clamp01((t - m0) / (m1 - m0));
    poseHit(A, u);
    const kn = hitKnock(u);
    const away = Math.atan2(HA.x - HB.x, HA.z - HB.z);
    placeAt(A, HA.x + Math.sin(away) * kn, HA.z + Math.cos(away) * kn, away + Math.PI);
  }
}

// ---------------------------------------------------------------------------
// Preview mode: selected slot loops a chosen motion; the rest idle.
let preview = { slot: 0, motion: 'idle' };
const MOTION_DUR = { idle: 2.4, walk: 1.6, thrust: 1.15, smash: 1.2, charge: 1.15, hit: 0.9, jump: 1.3, bow: 1.8, cast: 1.4, block: 1.6, greet: 1.6, die: 2.6, slash: 1.1, uppercut: 1.15, throw: 1.3, whirlwind: 1.4, shieldbash: 1.1, kick: 1.15 };

function applyPreview(t) {
  homes();
  for (let i = 0; i < slots.length; i++) {
    const rig = rigs[i];
    if (i !== preview.slot) { poseIdle(rig, t + i * 1.7); continue; }
    const m = preview.motion;
    if (LOOPING_CLIPS.includes(m)) CLIPS[m](rig, t);
    else {
      const u = (t % MOTION_DUR[m]) / MOTION_DUR[m];
      CLIPS[m](rig, u);
      if (m === 'thrust') {
        const lunge = thrustLunge(u);
        rig.root.position.x += Math.sin(rig.root.rotation.y) * lunge;
        rig.root.position.z += Math.cos(rig.root.rotation.y) * lunge;
      } else if (m === 'charge') {
        const d = chargeDash(u) * 0.6;
        rig.root.position.x += Math.sin(rig.root.rotation.y) * d;
        rig.root.position.z += Math.cos(rig.root.rotation.y) * d;
      } else if (m === 'hit') {
        const kn = hitKnock(u);
        rig.root.position.x -= Math.sin(rig.root.rotation.y) * kn;
        rig.root.position.z -= Math.cos(rig.root.rotation.y) * kn;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Sounds (Kenney UI Audio, CC0 — game asset library)
let soundOn = true;
const sfx = {};
function loadSfx() {
  for (const [k, f] of [['click', 'ui-click'], ['switch', 'ui-switch'], ['confirm', 'ui-confirm']]) {
    const a = new Audio(`../assets/audio/${f}.ogg`);
    a.preload = 'auto';
    sfx[k] = a;
  }
}
function play(k) {
  if (!soundOn || !sfx[k]) return;
  try { sfx[k].currentTime = 0; sfx[k].play().catch(() => {}); } catch { /* ignore */ }
}
loadSfx();

// ---------------------------------------------------------------------------
// Modes & capture protocol
let mode = captureMode ? (params.get('mode') || 'seq') : 'ui';
let seqTime = 0;
let pixelCatalog, catalogPreview;
let catalogAge = 0;
function getPixelCatalog() {
  return pixelCatalog ??= import('./pixel-catalog.js');
}

function drawPixels(t, isSequence) {
  pixels.begin();
  if (!pixelsOn || catalogPreview?.active()) return;
  const cue = (key, rig, clip, age) => {
    const spec = motionCues[clip];
    if (spec) pixels.show(key, spec[1], rig, spec[2], age);
  };
  if (isSequence && rigs.length >= 2) {
    const attacks = [[0, 1, SEQ.atk1, SEQ.hit1], [1, 0, SEQ.brace, SEQ.hit2]];
    for (const [a, b, strike, hit] of attacks) {
      const clip = slots[a].attackClip;
      const phase = motionCues[clip]?.[0] ?? 0.46;
      cue(`strike${a}`, rigs[a], clip, t - (strike[0] + phase * (strike[1] - strike[0])));
      pixels.show(`impact${b}`, 'hit-spark', rigs[b], 'torso', t - hit[0]);
    }
  } else if (!isSequence) {
    const m = preview.motion, phase = motionCues[m]?.[0], dur = MOTION_DUR[m];
    if (phase !== undefined && dur) cue('preview', rigs[preview.slot], m, (t % dur) - phase * dur);
  }
}

function renderAt(t) {
  seqTime = t;
  if (mode === 'seq') applySequence(t);
  else applyPreview(t);
  drawPixels(t, mode === 'seq');
  renderer.render(scene, camera);
}

if (captureMode) window.__activePixels = () => pixels.active();

window.__setTime = (t) => { renderAt(t); return true; };
window.__setMode = (m) => { mode = m; return true; };
window.__setPreview = (i, motion) => { preview = { slot: i, motion }; mode = 'preview'; return true; };
window.__setCam = (az, el, dist, ty) => { camState.az = az; camState.el = el; camState.dist = dist; camState.ty = ty ?? camState.ty; applyCamera(); return true; };
window.__slots = () => JSON.parse(JSON.stringify(slots));
window.__select = (i) => { sel = i; preview.slot = i; rebuildUI(); return true; };
window.__setPart = (i, part, value) => { slots[i].parts[part] = value; respawn(i); saveSlots(); rebuildUI(); return true; };
window.__toggleExtra = (i, ex) => { toggleExtra(i, ex); return true; };
window.__setPalette = (i, key, hex) => { slots[i].palette[key] = hex; respawn(i); saveSlots(); rebuildUI(); return true; };
window.__getCode = (i) => encodeSpec(slots[i]);
window.__loadCode = (i, code) => { loadCodeInto(i, code); return true; };
window.__addSlot = (name) => { addSlot(name); return slots.length - 1; };
window.__delSlot = (i) => { delSlot(i); return slots.length; };
window.__rename = (i, name) => { slots[i].name = name; saveSlots(); rebuildUI(); return true; };
window.__randomize = (mode) => { applyRandom(mode); return encodeSpec(slots[sel]); };

function respawn(i) {
  const keep = rigs[i] ? { p: rigs[i].root.position.clone(), r: rigs[i].root.rotation.y } : null;
  spawn(i);
  if (keep) { rigs[i].root.position.copy(keep.p); rigs[i].root.rotation.y = keep.r; }
}

function addSlot(name) {
  const spec = normalizeSpec({ name: name || `캐릭터 ${slots.length + 1}` });
  slots.push(spec);
  spawn(slots.length - 1);
  homes();
  sel = slots.length - 1;
  preview.slot = sel;
  saveSlots();
  rebuildUI();
}

function delSlot(i) {
  if (slots.length <= 1) { setStatus('마지막 슬롯은 삭제할 수 없습니다'); return; }
  scene.remove(rigs[i].root);
  slots.splice(i, 1);
  rigs.splice(i, 1);
  if (sel >= slots.length) sel = slots.length - 1;
  preview.slot = Math.min(preview.slot, slots.length - 1);
  homes();
  saveSlots();
  rebuildUI();
}

function toggleExtra(i, ex) {
  const arr = slots[i].parts.extras || [];
  slots[i].parts.extras = arr.includes(ex) ? arr.filter(x => x !== ex) : withExtra(arr, ex);
  respawn(i); saveSlots(); rebuildUI();
}

function applyRandom(mode) {
  const spec = randomSpec(mode === 'theme' ? 'theme' : 'full');
  slots[sel] = normalizeSpec({ ...spec, id: slots[sel].id });
  respawn(sel);
  saveSlots();
  play('confirm');
  rebuildUI();
  setStatus(mode === 'theme'
    ? `연관 랜덤: 「${slots[sel].name}」 테마로 생성 — 외형 코드로 저장·공유 가능`
    : '완전 랜덤으로 생성 — 외형 코드로 저장·공유 가능');
}

function loadCodeInto(i, code) {
  const decoded = decodeSpec(code); // throws on bad format
  const merged = normalizeSpec({ ...slots[i], ...decoded, parts: { ...decoded.parts }, palette: { ...decoded.palette } });
  if (!validateSpec(merged)) throw new Error('알 수 없는 파츠가 포함된 코드입니다');
  slots[i] = merged;
  respawn(i);
  saveSlots();
  rebuildUI();
}

// ---------------------------------------------------------------------------
// UI helpers (declared before boot so module evaluation order is safe)
const $ = (s) => document.querySelector(s);
function setStatus(msg) { $('#status').textContent = msg; }

// ---------------------------------------------------------------------------
// Capture boot (no UI, deterministic single frame)
if (captureMode) {
  document.getElementById('panel').style.display = 'none';
  document.getElementById('hint').style.display = 'none';
  if (params.get('cam')) {
    const [az, el, dist, ty] = params.get('cam').split(',').map(Number);
    window.__setCam(az, el, dist, ty);
  }
  if (params.get('mode') === 'preview') {
    preview.slot = Number(params.get('slot') || 0);
    preview.motion = params.get('motion') || 'idle';
    mode = 'preview';
    if (params.get('solo') === '1') {
      const keep = preview.slot;
      const face = Number(params.get('face') || 0.35);
      homeForSolo(keep, face);
    }
  }
  renderAt(Number(params.get('t') || 0));
  Promise.all([document.fonts.ready, pixels.ready]).then(() => { renderAt(Number(params.get('t') || 0)); window.__ready = true; });
} else {
  bootLive();
}

function homeForSolo(keep, face) {
  for (let i = 0; i < slots.length; i++) {
    if (i === keep) placeAt(rigs[i], 0, 0, face);
    else placeAt(rigs[i], 60 + i, 60, 0);
  }
  // pin the homes so preview re-placement keeps solo layout
  const orig = homeFor;
  homeFor = (i) => (i === keep ? { x: 0, z: 0, face } : { x: 60 + i, z: 60, face: 0 });
  void orig;
}

function bootLive() {
  let last = performance.now();
  const clock = { t: 0 };
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock.t += dt;
    for (const tc of lights.torches) {
      const f = 0.9 + Math.sin(clock.t * 11 + tc.flame.position.x) * 0.08 + Math.sin(clock.t * 23) * 0.05;
      tc.light.intensity = tc.base * f;
      tc.flame.scale.setScalar(0.92 + f * 0.1);
    }
    if (mode === 'seq') {
      seqTime += dt;
      if (seqTime > SEQ.end) { seqTime = 0; mode = 'preview'; setStatus('시퀀스 완료 — 모션 버튼으로 개별 확인 가능'); }
      else { applySequence(seqTime); drawPixels(seqTime, true); }
      if (mode !== 'seq') { applyPreview(clock.t); drawPixels(clock.t, false); }
    } else {
      const t = catalogPreview?.active() ? catalogAge : clock.t;
      applyPreview(t);
      drawPixels(t, false);
    }
    if (catalogPreview?.active()) {
      catalogAge += dt;
      catalogPreview.draw(rigs[sel], catalogAge);
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  window.__ready = false;
  document.fonts.ready.then(() => { window.__ready = true; });
  requestAnimationFrame(frame);

  // orbit controls
  let drag = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, az: camState.az, el: camState.el }; });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    camState.az = drag.az - (e.clientX - drag.x) * 0.006;
    camState.el = Math.max(0.06, Math.min(1.2, drag.el + (e.clientY - drag.y) * 0.005));
    applyCamera();
  });
  addEventListener('pointerup', () => { drag = null; });
  renderer.domElement.addEventListener('wheel', (e) => {
    camState.dist = Math.max(3, Math.min(12, camState.dist + e.deltaY * 0.005));
    applyCamera();
  });
}

// ---------------------------------------------------------------------------
// UI
function libraryMenu(label, entries, selected, onPick, emptyRemoves = false) {
  const select = document.createElement('select');
  select.className = 'library-select';
  select.setAttribute('aria-label', label);
  const blank = new Option(emptyRemoves ? `${label} · 없음` : `보유 복셀 파츠 · ${entries.length}종`, '');
  blank.disabled = !emptyRemoves;
  select.add(blank);
  const groups = new Map();
  for (const [id, title] of entries) {
    const source = VOXEL_MODULES[id].source;
    if (!groups.has(source)) {
      const group = document.createElement('optgroup');
      group.label = source.split(' · ')[0];
      groups.set(source, group); select.appendChild(group);
    }
    groups.get(source).appendChild(new Option(title, id));
  }
  select.value = selected;
  select.onchange = () => { if (select.value || emptyRemoves) onPick(select.value); };
  return select;
}

// Thumbnail preview picker: shows the current part next to a thumbnail,
// expands to a grid where every option is visible before picking. The native
// select stays (keyboard/screen-reader access and the test harness); grid
// picks drive the same onPick.
const thumbOf = (slot, id) => (captureMode ? '' : (id ? thumb(slot, id) : emptyThumb()));
function pickerWrap(slot, entries, selected, select, onPick, emptyLabel = null) {
  const wrap = document.createElement('div');
  wrap.className = 'picker';
  const cur = document.createElement('button');
  cur.type = 'button';
  cur.className = 'picker-current';
  const curImg = document.createElement('img');
  curImg.alt = '';
  curImg.src = thumbOf(slot, selected);
  const name = document.createElement('span');
  name.className = 'picker-name';
  const entry = entries.find(([id]) => id === selected);
  name.textContent = entry ? entry[1] : (emptyLabel || '없음');
  const caret = document.createElement('span');
  caret.className = 'picker-caret';
  caret.textContent = '▾';
  cur.append(curImg, name, caret);
  const grid = document.createElement('div');
  grid.className = 'picker-grid';
  grid.hidden = true;
  const opts = emptyLabel ? [['', emptyLabel], ...entries] : entries;
  for (const [id, title] of opts) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'picker-opt' + (id === selected ? ' on' : '');
    const img = document.createElement('img');
    img.alt = '';
    img.src = thumbOf(slot, id);
    const span = document.createElement('span');
    span.textContent = title;
    b.append(img, span);
    b.onclick = () => onPick(id);
    grid.appendChild(b);
  }
  cur.onclick = () => {
    grid.hidden = !grid.hidden;
    caret.textContent = grid.hidden ? '▾' : '▴';
    play('click');
  };
  wrap.append(cur, grid, select);
  return wrap;
}

// Unified parts list: basic box parts and owned voxel modules in one
// dropdown per category, grouped as 기본 파츠 + per-source groups.
function partMenu(label, basicEntries, libEntries, selected, onPick) {
  const select = document.createElement('select');
  select.className = 'library-select';
  select.setAttribute('aria-label', label);
  const basicGroup = document.createElement('optgroup');
  basicGroup.label = '기본 파츠';
  for (const [id, title] of basicEntries) basicGroup.appendChild(new Option(title, id));
  select.appendChild(basicGroup);
  const groups = new Map();
  for (const [id, title] of libEntries) {
    const source = VOXEL_MODULES[id].source;
    if (!groups.has(source)) {
      const group = document.createElement('optgroup');
      group.label = source.split(' · ')[0];
      groups.set(source, group); select.appendChild(group);
    }
    groups.get(source).appendChild(new Option(title, id));
  }
  select.value = selected;
  select.onchange = () => onPick(select.value);
  return select;
}

// Multi-toggle chips for the basic decorations: tap/click toggles each
// thumbnail, so several can stay equipped at once (socket pickers stay separate).
function extrasChips(basicExtras, onChange) {
  const box = document.createElement('div');
  box.className = 'extras-chips';
  box.setAttribute('aria-label', '기본 장식 (복수 선택)');
  for (const [val, label] of basicExtras) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'picker-opt' + ((slots[sel].parts.extras || []).includes(val) ? ' on' : '');
    const img = document.createElement('img');
    img.alt = '';
    img.src = thumbOf('extra', val);
    const span = document.createElement('span');
    span.textContent = label;
    b.append(img, span);
    b.onclick = () => {
      const cur = slots[sel].parts.extras || [];
      onChange(cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val]);
    };
    box.appendChild(b);
  }
  return box;
}

function rebuildUI() {
  // slots
  const slotsEl = $('#slots');
  slotsEl.innerHTML = '';
  slots.forEach((s, i) => {
    const b = document.createElement('button');
    b.textContent = s.name;
    b.className = i === sel ? 'on' : '';
    b.onclick = () => { sel = i; preview.slot = i; play('switch'); rebuildUI(); };
    slotsEl.appendChild(b);
  });
  const add = document.createElement('button');
  add.textContent = '+ 추가';
  add.className = 'add';
  add.onclick = () => { play('confirm'); addSlot(); setStatus(`슬롯 추가: ${slots[sel].name}`); };
  slotsEl.appendChild(add);
  $('#char-name').value = slots[sel].name;

  // parts: one list per category, basic + owned voxel parts together
  const partsEl = $('#part-rows');
  partsEl.innerHTML = '';
  for (const [part, opts] of Object.entries(PART_DEFS)) {
    const row = document.createElement('div');
    row.className = 'row';
    row.id = `part-${part}`;
    row.innerHTML = `<div class="lbl">${PART_LABEL[part]}</div>`;
    const onPick = id => { slots[sel].parts[part] = id; respawn(sel); saveSlots(); play('click'); rebuildUI(); };
    const select = partMenu(
      `${PART_LABEL[part]} 파츠 선택`,
      opts.filter(([id]) => !VOXEL_MODULES[id]),
      opts.filter(([id]) => VOXEL_MODULES[id]),
      slots[sel].parts[part],
      onPick,
    );
    row.appendChild(pickerWrap(part, opts, slots[sel].parts[part], select, onPick));
    partsEl.appendChild(row);
  }

  // extras: basic decorations as a multi-toggle list, socket modules as lists
  const exEl = $('#part-extras');
  exEl.innerHTML = '';
  const basicExtras = EXTRA_DEFS.filter(([id]) => !VOXEL_MODULES[id]);
  exEl.appendChild(extrasChips(basicExtras, (next) => {
    slots[sel].parts.extras = next;
    respawn(sel); saveSlots(); play('click'); rebuildUI();
  }));

  const socketLabels = { head: '머리', back: '등', belt: '허리', chest: '가슴' };
  const current = slots[sel].parts.extras;
  for (const [socket, label] of Object.entries(socketLabels)) {
    const options = EXTRA_DEFS.filter(([id]) => VOXEL_MODULES[id]?.socket === socket);
    const active = current.find(id => VOXEL_MODULES[id]?.socket === socket) || '';
    const onPick = id => {
      slots[sel].parts.extras = id ? withExtra(current, id) : current.filter(x => VOXEL_MODULES[x]?.socket !== socket);
      respawn(sel); saveSlots(); play('click'); rebuildUI();
    };
    const select = libraryMenu(`장식: ${label}`, options, active, onPick, true);
    const row = document.createElement('div');
    row.innerHTML = `<div class="lbl">장식: ${label}</div>`;
    row.appendChild(pickerWrap('extra', options, active, select, onPick, '없음'));
    exEl.appendChild(row);
  }

  // scale sliders
  $('#scale').value = slots[sel].scale;
  $('#scale-val').textContent = `×${Number(slots[sel].scale).toFixed(2)}`;
  $('#wide').value = slots[sel].build?.wide ?? 1;
  $('#wide-val').textContent = `×${Number(slots[sel].build?.wide ?? 1).toFixed(2)}`;

  // palette
  const palEl = $('#pal-rows');
  palEl.innerHTML = '';
  for (const [key, label] of PALETTE_KEYS) {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<div class="lbl">${label} 색</div>`;
    const box = document.createElement('div');
    const choices = new Set([slots[sel].palette[key], ...(PALETTE_SWATCHES[key] || []), '#d9a066', '#93a68d', '#7a5230', '#4f3a24', '#8a6b42', '#5c452b']);
    for (const c of choices) {
      const b = document.createElement('button');
      b.className = 'sw' + (slots[sel].palette[key] === c ? ' on' : '');
      b.style.background = c;
      b.title = c;
      b.onclick = () => { slots[sel].palette[key] = c; respawn(sel); saveSlots(); play('click'); rebuildUI(); };
      box.appendChild(b);
    }
    row.appendChild(box);
    palEl.appendChild(row);
  }

  // attack clip
  const atkEl = $('#attack-row');
  atkEl.innerHTML = '';
  for (const c of ATTACK_CLIPS) {
    const label = CLIP_DEFS.find(([v]) => v === c)[1];
    const b = document.createElement('button');
    b.textContent = label;
    b.className = 'mo' + (slots[sel].attackClip === c ? ' on' : '');
    b.onclick = () => { slots[sel].attackClip = c; saveSlots(); play('click'); rebuildUI(); };
    atkEl.appendChild(b);
  }

  // motion preview
  const moEl = $('#motion-row');
  moEl.innerHTML = '';
  for (const [m, label] of CLIP_DEFS) {
    const b = document.createElement('button');
    b.textContent = label;
    b.className = 'mo' + (mode === 'preview' && preview.motion === m && preview.slot === sel ? ' on' : '');
    b.onclick = () => {
      catalogPreview?.clear();
      mode = 'preview';
      preview = { slot: sel, motion: m };
      play('click');
      setStatus(`${slots[sel].name} — ${label} 미리보기`);
      rebuildUI();
    };
    moEl.appendChild(b);
  }

  // current code box reflects selection when empty of user edits
  $('#code-box').value = encodeSpec(slots[sel]);
}

function bootUI() {
  $('#btn-random-full').onclick = () => applyRandom('full');
  $('#btn-random-theme').onclick = () => applyRandom('theme');
  $('#btn-rename').onclick = () => {
    const v = $('#char-name').value.trim();
    if (!v) return;
    slots[sel].name = v;
    saveSlots(); play('confirm'); rebuildUI();
    setStatus(`이름 변경: ${v}`);
  };
  $('#btn-delete').onclick = () => { play('switch'); delSlot(sel); };
  $('#scale').oninput = () => { slots[sel].scale = Number($('#scale').value); respawn(sel); saveSlots(); $('#scale-val').textContent = `×${slots[sel].scale.toFixed(2)}`; };
  $('#wide').oninput = () => {
    const w = Number($('#wide').value);
    if (w === 1) delete slots[sel].build; else slots[sel].build = { wide: w };
    respawn(sel); saveSlots(); $('#wide-val').textContent = `×${w.toFixed(2)}`;
  };
  $('#play-seq').onclick = () => {
    if (slots.length < 2) { setStatus('전투 검증에는 슬롯 2개가 필요합니다'); return; }
    catalogPreview?.clear(); mode = 'seq'; seqTime = 0; play('confirm');
    setStatus('전투 검증 시퀀스 재생 중 (슬롯 1 vs 2)');
  };
  $('#btn-code-issue').onclick = () => {
    $('#code-box').value = encodeSpec(slots[sel]);
    play('confirm');
    setStatus(`${slots[sel].name} 외형 코드 발급 — 복사해서 보관하거나 게임에 붙여넣기`);
  };
  $('#btn-code-copy').onclick = async () => {
    $('#code-box').value = encodeSpec(slots[sel]);
    try { await navigator.clipboard.writeText($('#code-box').value); setStatus('코드를 클립보드에 복사했습니다'); }
    catch { $('#code-box').select(); setStatus('코드를 선택했습니다 — 직접 복사해 주세요'); }
    play('confirm');
  };
  $('#btn-code-load').onclick = () => {
    try {
      loadCodeInto(sel, $('#code-box').value);
      play('confirm');
      setStatus(`코드 적용 완료: ${slots[sel].name}`);
    } catch (e) {
      setStatus(`불러오기 실패 — ${e.message}`);
    }
  };
  $('#btn-png').onclick = () => {
    renderer.render(scene, camera);
    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = `${slots[sel].name || 'voxchar'}.png`;
    a.click();
    play('confirm');
    setStatus('현재 화면을 PNG로 저장했습니다');
  };
  const pixelsButton = $('#btn-pixels');
  const pixelPick = $('#pixel-pick'), pixelPreview = $('#pixel-preview'), pixelDesc = $('#pixel-desc');
  let loadedCatalog, pendingCatalog, played = 0;
  function refreshPixelPicker() { pixelPreview.disabled = !pixelsOn || !loadedCatalog || !pixelPick.value; }
  const labelPixels = () => { pixelsButton.textContent = `픽셀 효과: ${pixelsOn ? '켬' : '끔'}`; pixelsButton.setAttribute('aria-pressed', pixelsOn); refreshPixelPicker(); };
  const loadCatalog = () => pendingCatalog ??= getPixelCatalog().then(mod => {
    loadedCatalog = mod;
    catalogPreview = mod.makeCatalogPreview(scene);
    pixelPick.firstElementChild.textContent = '효과 선택';
    pixelPick.disabled = false;
    for (const [key, group] of Object.entries(mod.groups)) {
      const opt = document.createElement('optgroup');
      opt.label = group.name;
      for (const item of mod.catalog.filter(item => item.group === key)) opt.append(new Option(item.name, item.id));
      pixelPick.append(opt);
    }
    refreshPixelPicker();
  }).catch(() => { pixelDesc.textContent = '효과 목록을 불러오지 못했습니다.'; });
  $('#pixel-catalog').addEventListener('toggle', e => { if (e.target.open) loadCatalog(); });
  pixelPick.onchange = () => {
    refreshPixelPicker();
    pixelDesc.textContent = loadedCatalog?.catalog.find(entry => entry.id === pixelPick.value)?.desc || '';
  };
  pixelPreview.onclick = () => {
    if (!pixelsOn || !loadedCatalog || !pixelPick.value) return;
    mode = 'preview'; preview = { slot: sel, motion: loadedCatalog.motionFor(pixelPick.value) };
    catalogAge = 0;
    if (catalogPreview.start(pixelPick.value)) {
      pixelPreview.dataset.played = String(++played);
      rebuildUI();
    }
  };
  labelPixels();
  pixelsButton.onclick = () => { pixelsOn = !pixelsOn; labelPixels(); if (!pixelsOn) { pixels.begin(); catalogPreview?.clear(); } };
  pixels.ready.then(ok => { if (!ok) { pixelsButton.disabled = true; pixelsButton.textContent = '픽셀 효과: 로드 실패'; } });
  $('#btn-sound').onclick = () => {
    soundOn = !soundOn;
    $('#btn-sound').textContent = `효과음: ${soundOn ? '켜짐' : '꺼짐'}`;
    if (soundOn) play('click');
  };
  $('#btn-reset').onclick = () => {
    if (!confirm('모든 슬롯을 프리셋(민병대원·종탑 파수꾼)으로 되돌릴까요?')) return;
    localStorage.removeItem(STORE_KEY);
    location.reload();
  };
  rebuildUI();
  setStatus('왼쪽에서 캐릭터·파츠·팔레트를 고르고, 모션을 눌러 보세요. 드래그로 회전.');
}

addEventListener('resize', resizeStage);

if (!captureMode) bootUI();

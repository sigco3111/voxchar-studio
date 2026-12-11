import * as THREE from 'three';
import { bindArenaCamera, orbitFromOffset, orbitPosition } from '../shared/arena-camera.js';
import { buildCharacter, CLIPS } from '../../lib/voxchar.js';
import { PRESETS, cloneSpec, normalizeSpec, validateSpec, decodeSpec, encodeSpec } from '../../lib/spec.js';
import { cuePoint, motionCues } from '../../effects/cues.js';
import { GROUP_KO, SPELL_KO } from './vendor/elements/names-ko.js';

const spellLabelOverrides = { Thunderstrike: '낙뢰', 'Glacial Spike': '빙결창' };

const $ = id => document.getElementById(id);
const canvas = $('view'), status = msg => { $('status').textContent = msg; };
const params = new URLSearchParams(location.search), capture = params.get('capture') === '1';
if (capture) document.body.classList.add('capture');
const target = new THREE.Vector3(2.2, 0.95, -0.35);
const point = new THREE.Vector3();
const positions = new THREE.Vector3(-1.9, 0, 1.0);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let rig, current, pending, elapsed = 0, selected = 'Fireball', elements, renderer, camera;
let castCount = 0, warming = false, cancelToken = 0, pixelFx, pixelLoading, graphicsLost = false;

function loadCharacter(code) {
  const spec = code ? normalizeSpec(decodeSpec(code.trim())) : normalizeSpec(cloneSpec(PRESETS.militia));
  if (!validateSpec(spec)) throw Error('알 수 없는 파츠가 포함된 코드입니다.');
  const next = buildCharacter(spec);
  if (rig) elements.arena.group.remove(rig.root);
  rig = next;
  rig.root.position.copy(positions);
  elements.arena.group.add(rig.root);
  elements.updateShadow();
  $('character').textContent = spec.name;
  return spec;
}

async function castAt(to) {
  if (!rig || !elements || pending || current || warming) return false;
  pixelFx?.clear();
  const next = { spell: selected, target: to.clone() };
  const entry = elements.entryOf(next.spell);
  if (!entry?.spell.warm) {
    const token = cancelToken;
    warming = true;
    $('cast').disabled = true;
    status('선택한 주문을 준비하는 중…');
    try { await elements.warmSpell(entry.spell); }
    catch (error) { status(`주문을 준비할 수 없습니다: ${error.message}`); return false; }
    finally { warming = false; $('cast').disabled = graphicsLost; }
    if (graphicsLost || cancelToken !== token || pending || current) return false;
    status('준비 완료 · 주문을 고른 뒤 지면을 누르거나 표적에 시전하세요.');
  }
  pending = next;
  return true;
}

function frame(dt) {
  elapsed += dt;
  if (pending) {
    current = { ...pending, start: elapsed, didCast: false };
    pending = null;
  }
  if (current) {
    const u = Math.min(1, (elapsed - current.start) / 1.0);
    rig.root.rotation.y = Math.atan2(current.target.x - positions.x, current.target.z - positions.z);
    CLIPS.cast(rig, u);
    if (!current.didCast && u >= motionCues.cast[0]) {
      const from = cuePoint(rig, 'hand', point).clone();
      elements.cast(current.spell, current.target, { from, seed: 71 + castCount++ });
      elements.updateShadow();
      current.didCast = true;
    }
    if (u >= 1) current = null;
  } else if (!pixelFx?.frame(dt, rig, elapsed, reduced)) CLIPS.idle(rig, elapsed);
  elements.render(dt);
}

async function start() {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw Error('이 기기는 원소 마법에 필요한 WebGL2/부동소수점 렌더링을 지원하지 않습니다. 기본 연습장을 이용해 주세요.');
  const { createElements, Q } = await import('./vendor/elements/elements.js');
  renderer = new THREE.WebGLRenderer({ canvas, context: gl });
  // Keep HDR targets single-sampled for WebGL2 compatibility.
  Q.msaa = 0;
  camera = new THREE.PerspectiveCamera(39, 1, 0.1, 120);
  const aim = new THREE.Vector3(0.1, 0.65, 0.1);
  const defaultOrbit = () => {
    const compact = canvas.clientWidth / canvas.clientHeight < 1.15;
    return orbitFromOffset((compact ? 0.5 : 0.3) - aim.x, (compact ? 4.7 : 3.2) - aim.y, (compact ? 12.2 : 7.75) - aim.z);
  };
  const refreshCamera = bindArenaCamera(canvas, $('camera-reset'), {
    defaults: defaultOrbit,
    elevation: [0.10, 1.12],
    apply({ az, el, dist }) {
      const [x, y, z] = orbitPosition(az, el, dist);
      camera.position.set(aim.x + x, aim.y + y, aim.z + z);
      camera.lookAt(aim);
      camera.updateMatrixWorld(); // Picking can run before the next render.
    },
    onTap({ x, y }, rect) {
      if (!elements || graphicsLost) return;
      const hit = elements.pick((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2);
      if (hit) castAt(hit.point);
    },
  });
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    refreshCamera();
    elements.setSize(width, height, Math.min(devicePixelRatio, 1.25) * Q.resolution);
  }
  elements = await createElements({ renderer, camera, sky: 'dusk', onProgress: p => status(`연습장 준비 중… ${Math.round(p * 100)}%`) });
  Object.assign(elements.post.params, { tonemap: "neutral", autoExposure: false, motionBlur: 0, bloomStrength: 0.075 });
  if (reduced) { elements.rig.reduced = true; elements.fx.reduced = true; }
  elements.hideArena();
  elements.scenes.opaque.remove(elements.sky.background);
  elements.scenes.opaque.environment = null;
  elements.scenes.opaque.background = new THREE.Color('#222637');
  elements.scenes.opaque.fog = new THREE.Fog('#222637', 14, 30);
  elements.scenes.opaque.add(new THREE.HemisphereLight('#eee4ff', '#777284', 1.65));
  const floorMat = new THREE.MeshStandardMaterial({color: '#41465c', roughness: 0.94});
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(65, 65).rotateX(-Math.PI / 2), floorMat);
  floor.receiveShadow = true;
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.12, 0.18, 12), new THREE.MeshStandardMaterial({color: '#514457', roughness: 0.8}));
  dais.position.set(target.x, 0.05, target.z);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.0, 0.16, 10), new THREE.MeshStandardMaterial({color: '#4e4568', roughness: 0.77}));
  plinth.position.set(positions.x, -0.007, positions.z);
  plinth.receiveShadow = true;
  positions.y = 0.08;
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.43), new THREE.MeshStandardMaterial({color: '#a98bc3', emissive: '#392557', emissiveIntensity: 0.5, roughness: 0.43}));
  crystal.position.copy(target);
  crystal.scale.y = 1.5;
  crystal.rotation.y = 0.32;
  crystal.castShadow = true;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.79, 0.83, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#b389df'}));
  ring.position.set(target.x, 0.145, target.z);
  const lane = new THREE.Group();
  const lineMat = new THREE.MeshBasicMaterial({color: '#575573'});
  const lineGeo = new THREE.BoxGeometry(0.78, 0.009, 0.02);
  for (const z of [-1.5, 3.15]) {
    for (let x = -7; x <= 7; x++) {
      const dash = new THREE.Mesh(lineGeo, lineMat);
      dash.position.set(x * 0.9, 0.008, z);
      lane.add(dash);
    }
  }
  for (const x of [-6, 6]) for (const z of [-4, 0]) {
    const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.27, 1.05, 6), floorMat);
    marker.position.set(x, 0.52, z);
    lane.add(marker);
  }
  elements.arena.group.add(floor, dais, ring, crystal, plinth, lane);
  let badUrl = false;
  const code = params.get('code') || '';
  try { loadCharacter(code); $('code').value = code; } catch { loadCharacter(''); badUrl = true; }
  rig.root.rotation.y = 0.35;
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault(); renderer.setAnimationLoop(null);
    graphicsLost = true;
    pixelFx?.clear();
    $('cast').disabled = $('clear').disabled = $('load').disabled = $('pixel-pick').disabled = $('pixel-play').disabled = true;
    status('그래픽 연결이 끊겼습니다. 페이지를 새로고침하거나 기본 연습장을 이용해 주세요.');
  });
  $('cast').disabled = $('clear').disabled = $('load').disabled = false;
  status(badUrl ? '주소의 외형 코드를 읽지 못해 기본 캐릭터를 표시합니다.' : '준비 완료 · 주문을 고른 뒤 지면을 누르거나 표적에 시전하세요.');
  const picker = $('spell-picker');
  for (const group of elements.ELEMENTS) {
    const options = document.createElement('optgroup');
    options.label = GROUP_KO[group.id];
    for (const entry of elements.ENTRIES.filter(e => e.element === group.id)) {
      options.append(new Option(spellLabelOverrides[entry.name] ?? SPELL_KO[entry.name] ?? entry.name, entry.name));
    }
    if (options.children.length) picker.append(options);
  }
  picker.value = selected;
  picker.disabled = false;
  picker.onchange = () => { selected = picker.value; };
  $('cast').onclick = () => castAt(target);
  function clearEffects() {
    elements.clear();
    pixelFx?.clear();
    pending = current = null;
    cancelToken++;
  }
  $('clear').onclick = clearEffects;
  const details = $('pixel-effects');
  const pixelPicker = $('pixel-pick'), pixelPlay = $('pixel-play'), pixelNote = $('pixel-note');
  function openPixelEffects() {
    if (!details.open || pixelFx || pixelLoading || graphicsLost) return;
    pixelPicker.firstElementChild.textContent = '목록 불러오는 중…';
    pixelNote.textContent = '';
    pixelLoading = import('./pixel-fx.js').then(({ setupPixelFx }) => {
      if (graphicsLost) return;
      pixelFx = setupPixelFx({ details, picker: pixelPicker, play: pixelPlay, note: pixelNote,
        scene: elements.scenes.opaque, camera, target,
        onStart() {
          if (warming || graphicsLost) return false;
          clearEffects();
          return true;
        },
      });
    }).catch(error => {
      pixelPicker.firstElementChild.textContent = '목록을 불러오지 못했습니다';
      pixelNote.textContent = '페이지를 새로고침해 주세요.';
      console.warn('[Elements PixelFX]', error);
    }).finally(() => { pixelLoading = null; });
  }
  details.addEventListener('toggle', openPixelEffects);
  openPixelEffects();
  $('load').onclick = () => {
    try { const spec = loadCharacter($('code').value); clearEffects(); status(`외형 적용 완료: ${spec.name}`); }
    catch (error) { status(`외형 코드 확인: ${error.message}`); }
  };
  frame(0.016);
  if (capture) {
    window.__step = (frames = 1) => { for (let i = 0; i < frames; i++) frame(1 / 60); return castCount; };
    window.__code = () => encodeSpec(rig.spec);
    window.__queueCast = () => castAt(target);
    window.__pixelFx = () => pixelFx?.active() ?? null;
    window.__fx = () => ({ revision: THREE.REVISION, casts: castCount, sceneCasts: elements.casts.count() });
  } else {
    let last = performance.now();
    renderer.setAnimationLoop(now => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (!warming) { elements.autoQuality(dt * 1000); frame(dt); }
    });
  }
  window.__ready = true;
}

start().catch(error => { status(error.message); console.warn('[Elements arena]', error); window.__ready = false; });

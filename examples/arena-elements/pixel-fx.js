import * as THREE from 'three';
import { effects } from '../../assets/vfx/pixelfx/runtime/src/fx/index.js';
import { catalog, groups, makeCatalogPreview, motionFor } from '../../editor/pixel-catalog.js';
import { CLIPS } from '../../lib/voxchar.js';
import { cuePoint } from '../../effects/cues.js';

// Routing is a preview rule, independent of the selected 3D spell.
const localGround = new Set([
  'arcane/magic-circle-cast', 'arcane/mana-burst', 'arcane/rune-circle', 'fire/fire-ring',
  'holy/heal-aoe', 'impacts/ground-slam', 'impacts/heavy-landing', 'lightning/thunderclap',
  'nature/healing-bloom',
]);
const localHand = new Set([
  'arcane/spell-charge', 'fire/fire-breath', 'fire/flamethrower', 'ice/frost-breath',
  'projectiles/muzzle-pistol', 'projectiles/muzzle-shotgun', 'projectiles/muzzle-smg',
]);
const targetAir = new Set([
  'arcane/arcane-beam', 'fire/fire-tornado', 'ice/freeze', 'lightning/chain-lightning',
  'shadow/life-steal', 'shadow/soul-drain',
]);
const localMoves = new Set(['dash-strike', 'ground-pound', 'sword-combo']);

export function placementFor(id) {
  const mod = effects[id];
  const [group, name] = id.split('/');
  const tags = mod.meta.tags;
  if (group === 'moves') return localMoves.has(name) ? 'feet' : 'target-sequence';
  if (group === 'melee' || tags.includes('melee')) return 'weapon';
  if (localHand.has(id)) return 'hand';
  if (localGround.has(id) || tags.includes('buff') || tags.includes('actor') || tags.includes('character') || mod.act?.onBody) {
    return 'feet';
  }
  if (group === 'status' || group === 'ui') return 'torso';
  if (group === 'projectiles' || tags.includes('projectile')) return 'projectile';
  if (targetAir.has(id)) return 'target';
  return 'target-floor';
}

export function setupPixelFx({ details, picker, play, note, scene, camera, target, onStart }) {
  const preview = makeCatalogPreview(scene);
  const floor = target.clone().setY(0.15);
  const position = new THREE.Vector3(), from = new THREE.Vector3(), targetNdc = new THREE.Vector3();
  let active = null;
  const subtitle = id => {
    const placement = placementFor(id);
    return placement.startsWith('target') || placement === 'projectile' ? '재생 위치: 수정 표적' : '재생 위치: 시전자';
  };
  const refresh = () => {
    play.disabled = !picker.value;
    note.textContent = picker.value ? subtitle(picker.value) : '효과를 고르면 재생 위치를 표시합니다.';
  };
  const initial = picker.firstElementChild;
  initial.textContent = '효과 선택';
  for (const [key, group] of Object.entries(groups)) {
    const opt = document.createElement('optgroup');
    opt.label = group.name;
    for (const item of catalog.filter(item => item.group === key)) opt.append(new Option(item.name, item.id));
    if (opt.childElementCount) picker.append(opt);
  }
  picker.disabled = false;
  picker.onchange = refresh;
  refresh();

  const clear = () => { active = null; preview.clear(); };
  play.onclick = () => {
    if (!picker.value || !onStart()) return;
    const id = picker.value, placement = placementFor(id);
    const { duration, loop, size } = effects[id].meta;
    const end = placement === 'projectile' ? Math.min(0.68, duration) : loop ? Math.max(duration, 4) : duration;
    const clip = motionFor(id);
    const offsetX = placement === 'target-sequence' ? effects[id].act.target.x : 0;
    if (preview.start(id, placement, { duration: end })) active = { id, placement, clip, end, size, offsetX, age: 0 };
  };
  details.addEventListener('toggle', () => { if (!details.open) clear(); });

  function frame(dt, rig, elapsed, reduced) {
    if (!active) return false;
    const { clip, age, end, placement, offsetX, size } = active;
    if (!reduced && clip !== 'idle' && age < 1) CLIPS[clip](rig, age);
    else CLIPS.idle(rig, elapsed);
    let fixed, scale;
    if (placement === 'projectile') {
      if (age === 0) cuePoint(rig, 'hand', from);
      fixed = position.lerpVectors(from, target, Math.min(1, age / (end * 0.84)));
    } else if (placement === 'target') fixed = target;
    else if (placement === 'target-floor' || placement === 'target-sequence') fixed = floor;
    if (offsetX) {
      // Choreographies encode their own source-to-impact path in pixels. Pin the encoded hit to
      // the crystal and size its horizontal travel to reach it from the projected caster.
      const sourceNdc = cuePoint(rig, 'feet', position).project(camera);
      targetNdc.copy(floor).project(camera);
      const depth = position.copy(floor).applyMatrix4(camera.matrixWorldInverse).z;
      const halfWidth = -depth * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
      scale = [Math.max(0.005, (targetNdc.x - sourceNdc.x) * halfWidth / offsetX), Math.min(4 / size[1], 0.025)];
    }
    preview.draw(rig, age, { position: fixed, scale, offsetX });
    if (!preview.active()) { active = null; return false; }
    active.age += dt;
    return true;
  }
  return { frame, clear, active: () => active && { id: active.id, placement: active.placement, position: preview.position() } };
}

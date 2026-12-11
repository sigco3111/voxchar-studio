import * as THREE from 'three';
import { effects } from '../assets/vfx/pixelfx/runtime/src/fx/index.js';
import { KOREAN } from '../assets/vfx/pixelfx/runtime/ko.js';
import { clearFrame, composite, createFrame, createFx } from '../assets/vfx/pixelfx/runtime/src/core/fx.js';
import { cuePoint } from '../effects/cues.js';

export const groups = KOREAN.cats;
export const catalog = Object.entries(effects).map(([id, mod]) => ({
  id, group: id.split('/')[0], ...KOREAN.fx[id],
}));

const anchorByGroup = {
  moves: 'feet', impacts: 'reach', melee: 'weapon', projectiles: 'hand', fire: 'hand',
  lightning: 'ground', ice: 'ground', explosions: 'ground', water: 'ground',
  status: 'torso', pickups: 'ground', critters: 'ground', nature: 'ground',
};
export function motionFor(id) {
  const moves = { 'arrow-shot':'bow', 'dash-strike':'charge', 'earth-stomp':'kick', 'ground-pound':'smash',
    'sword-combo':'slash', 'fireball-throw':'throw', 'ice-lance-throw':'throw' };
  const [group, name] = id.split('/');
  if (group === 'moves') return moves[name] || 'cast';
  if (name.includes('shield') || name.includes('block')) return 'block';
  if (name.includes('sleep')) return 'sleep';
  if (name.includes('land')) return 'jump';
  if (group === 'melee') return 'slash';
  if (group === 'impacts') return 'hit';
  if (group === 'projectiles') return name === 'arrow' ? 'bow' : 'cast';
  if (['fire','water','ice','lightning','arcane','holy','shadow','nature'].includes(group)) return 'cast';
  if (group === 'ui' || group === 'pickups') return 'cheer';
  return 'idle';
}
export function makeCatalogPreview(scene) {
  let active = null;
  const point = new THREE.Vector3();
  function clear() {
    if (!active) return;
    scene.remove(active.sprite);
    active.sprite.material.map.dispose();
    active.sprite.material.dispose();
    active = null;
  }
  function start(id, anchor, { duration } = {}) {
    clear();
    const mod = effects[id];
    if (!mod) return false;
    const { meta } = mod;
    const [w, h] = meta.size;
    const [x, y] = meta.origin;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, alphaTest: 0.013, toneMapped: false }));
    sprite.name = `PixelFX / ${id}`;
    sprite.center.set(x / w, 1 - y / h);
    scene.add(sprite);
    active = {
      id, sprite, ctx, image: ctx.createImageData(w, h), frame: createFrame(w, h),
      fx: createFx(mod, { x, y, seed: 71 }), fps: Math.min(30, meta.fps || 24), anchor: anchor || anchorByGroup[id.split('/')[0]] || 'torso',
      duration: duration ?? (meta.loop ? Math.max(meta.duration, 4) : meta.duration),
      centerX: x / w,
    };
    return true;
  }
  function draw(rig, age, { position, scale, offsetX = 0 } = {}) {
    if (!active || !rig) return;
    const { duration, fps, fx, sprite, anchor, frame, ctx, image } = active;
    if (age >= duration) { clear(); return; }
    const next = Math.floor(age * fps);
    if (active.tick !== next) {
      fx.update(Math.max(0, next / fps - fx.t));
      fx.draw(clearFrame(frame));
      composite(frame, image.data);
      ctx.putImageData(image, 0, 0);
      sprite.material.map.needsUpdate = true;
      active.tick = next;
    }
    sprite.position.copy(position || cuePoint(rig, anchor, point));
    sprite.center.x = active.centerX + offsetX / frame.w;
    const naturalScale = Math.min(3.8 / frame.w, 2.65 / frame.h, 0.029) * (rig.spec.scale || 1);
    sprite.scale.set(frame.w * (scale?.[0] ?? naturalScale), frame.h * (scale?.[1] ?? naturalScale), 1);
  }
  return { start, draw, clear, active: () => active?.id ?? null, position: () => active?.sprite.position.toArray() ?? null };
}

import * as THREE from 'three';
import { cuePoint } from '../effects/cues.js';

const sheets = new URL('../assets/vfx/pixelfx/', import.meta.url);
const styles = {
  'sword-slash': { height: 1.65, speed: 1.45, origin: [0.41, 0.57] },
  'hit-spark': { height: 1.05, speed: 1.25, origin: [0.34, 0.43] },
  'ground-slam': { height: 1.38, speed: 4, origin: null },
};

export function makePixelVfx(scene, camera) {
  const textureLoader = new THREE.TextureLoader();
  const bank = new Map();
  const live = new Map();
  const point = new THREE.Vector3(), right = new THREE.Vector3(), forward = new THREE.Vector3();
  const ready = Promise.all(Object.keys(styles).map(async id => {
    const [meta, texture] = await Promise.all([
      fetch(new URL(`${id}.json`, sheets)).then(r => { if (!r.ok) throw Error(`${id}: ${r.status}`); return r.json(); }),
      textureLoader.loadAsync(new URL(`${id}.png`, sheets).href),
    ]);
    texture.magFilter = texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    let total = 0;
    const frames = meta.frames.map(({ frame, duration }) => ({ ...frame, until: total += duration / 1000 }));
    bank.set(id, { texture, frames, total, size: meta.meta.size, pivot: meta.meta.pixelfx.pivot });
  })).then(() => true).catch(err => { console.warn('Pixel effects could not load:', err); return false; });

  function show(key, id, rig, anchor, age) {
    if (!rig || age < 0) return;
    const sheet = bank.get(id), style = styles[id];
    const t = age * style.speed;
    if (!sheet || t >= sheet.total) return;
    const frame = sheet.frames.find(f => t < f.until);
    const previous = live.get(key);
    let obj = previous?.obj;
    if (previous && previous.id !== id) { remove(previous); obj = null; }
    if (!obj) {
      const map = sheet.texture.clone();
      const mat = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, alphaTest: 0.013, toneMapped: false });
      obj = new THREE.Sprite(mat);
      obj.name = `PixelFX / ${id}`;
      scene.add(obj);
      live.set(key, { id, obj });
    }
    const map = obj.material.map;
    const size = sheet.size;
    // Mirror directional sheets when this rig faces left across the camera's view.
    right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    forward.set(Math.sin(rig.root.rotation.y), 0, Math.cos(rig.root.rotation.y));
    const flip = id !== 'ground-slam' && right.dot(forward) < -0.12;
    map.repeat.set((flip ? -1 : 1) * frame.w / size.w, frame.h / size.h);
    map.offset.set((frame.x + (flip ? frame.w : 0)) / size.w, 1 - (frame.y + frame.h) / size.h);
    const [cx, cy] = style.origin || [sheet.pivot[0] / frame.w, 1 - sheet.pivot[1] / frame.h];
    obj.center.set(flip ? 1 - cx : cx, cy);
    cuePoint(rig, anchor, point);
    obj.position.copy(point);
    const h = style.height * (rig.spec.scale || 1);
    obj.scale.set(h * frame.w / frame.h, h, 1);
    obj.visible = true;
  }

  function remove({ obj }) {
    scene.remove(obj);
    obj.material.map.dispose();
    obj.material.dispose();
  }
  return {
    ready, show,
    begin() { for (const { obj } of live.values()) obj.visible = false; },
    active() { return [...live.values()].filter(({ obj }) => obj.visible).map(({ id }) => id); },
  };
}

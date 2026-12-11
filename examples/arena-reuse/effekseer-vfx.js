import * as THREE from 'three';
import { createEffectPlayer } from '../../assets/vfx/effekseer/player.js';
import { cuePoint, motionCues } from '../../effects/cues.js';

const base = new URL('../../assets/vfx/effekseer/', import.meta.url);
const effects = [
  ['spark-hit', 'effects/tktk/ToonHit.efk', 0.14],
  ['hex-shield', 'effects/effekseer-1.6/Barrior01.efk', 0.29],
];
let script;
function loadRuntime() {
  return script ??= new Promise((resolve, reject) => {
    const js = document.createElement('script');
    js.src = new URL('effekseer.min.js', base).href;
    js.onload = resolve;
    js.onerror = () => reject(Error('Effekseer JS failed to load'));
    document.head.appendChild(js);
  });
}

export function makeArenaVfx(renderer) {
  let player, current, state = 'idle', pending;
  const point = new THREE.Vector3();
  const combat = new Set(['thrust', 'slash', 'smash', 'charge', 'cast', 'hit', 'uppercut', 'whirlwind', 'shieldbash', 'kick']);

  function load() {
    return pending ??= (async () => {
      state = 'loading';
      const gl = renderer.getContext();
      if (!(gl instanceof WebGL2RenderingContext)) throw Error('WebGL2 required');
      await loadRuntime();
      const fx = await createEffectPlayer(renderer, { wasm: new URL('effekseer.wasm', base).href, instances: 2048, squares: 8192 });
      await Promise.all(effects.map(([id, file, scale]) => fx.load(id, new URL(file, base).href, scale)));
      player = fx;
      state = 'ready';
      return true;
    })().catch(error => { state = 'error'; console.warn('Effekseer unavailable:', error); return false; });
  }

  function clear() { if (current) player?.stopAll(); current = null; }

  function draw(camera, rig, motion, time, duration) {
    if (!player) return;
    const shield = motion === 'block';
    if ((!shield && !combat.has(motion)) || !duration) { clear(); return; }
    const phase = shield ? 0.27 : (motionCues[motion]?.[0] ?? 0.47);
    const cycle = Math.floor(time / duration), age = time - (cycle + phase) * duration;
    const id = shield ? 'hex-shield' : 'spark-hit';
    if (age < 0) { clear(); return; }
    const speed = shield ? 3.6 : 1.45;
    const key = `${motion}:${cycle}`;
    cuePoint(rig, shield ? 'feet' : motion === 'hit' ? 'torso' : motion === 'cast' ? 'hand' : 'reach', point);
    if (!shield && motion === 'smash') point.y = 0.55;
    if (shield) point.y = 0.04;
    if (current?.key !== key || age < current.age) {
      clear();
      const handle = player.play(id, point.x, point.y, point.z, { seed: 14, speed });
      current = { key, age: 0, handle, id };
    }
    if (shield && current.handle.exists) current.handle.setLocation(point.x, point.y, point.z);
    const delta = age - current.age;
    if (delta > 0) {
      const steps = Math.ceil(delta * 60);
      for (let i = 0; i < steps; i++) player.update(delta / steps);
    }
    current.age = age;
    if (current.handle.exists) player.draw(camera);
  }

  return { load, draw, clear, status: () => state, active: () => current?.handle.exists ? current.id : null };
}

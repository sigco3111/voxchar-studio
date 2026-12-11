import * as THREE from 'three';
import { createEffectPlayer } from '../../assets/vfx/effekseer/player.js';
import { cuePoint, motionCues } from '../../effects/cues.js';
import { EFFECTS } from '../../assets/vfx/effekseer/catalog.js';
import { measurements } from '../../assets/vfx/effekseer/measurements.js';

const base = new URL('../../assets/vfx/effekseer/', import.meta.url);
const effects = EFFECTS.map(effect => {
  const { id, size = 7.5, pace = 1, life, lift } = effect;
  const [w, h, y0, active] = measurements[id];
  const scale = id === 'spark-hit' ? 0.14 : id === 'hex-shield' ? 0.29 :
    (size * 0.43) / Math.max(w, h * 0.9, 0.01);
  return { ...effect, scale, pace, life: life ?? Math.min(9, active / 60 + 0.2),
    lift: lift !== undefined ? lift * 0.35 : Math.max(0, -y0 * scale) };
});
const byId = new Map(effects.map(effect => [effect.id, effect]));
export { effects as arenaEffectCatalog };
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
  let player, current, preview, state = 'idle', pending;
  const loading = new Map();
  const point = new THREE.Vector3();
  const combat = new Set(['thrust', 'slash', 'smash', 'charge', 'cast', 'hit', 'uppercut', 'whirlwind', 'shieldbash', 'kick']);

  function load() {
    return pending ??= (async () => {
      state = 'loading';
      const gl = renderer.getContext();
      if (!(gl instanceof WebGL2RenderingContext)) throw Error('WebGL2 required');
      await loadRuntime();
      const fx = await createEffectPlayer(renderer, { wasm: new URL('effekseer.wasm', base).href, instances: 2048, squares: 8192 });
      player = fx;
      await Promise.all(['spark-hit', 'hex-shield'].map(loadEffect));
      state = 'ready';
      return true;
    })().catch(error => { state = 'error'; console.warn('Effekseer unavailable:', error); return false; });
  }

  function loadEffect(id) {
    const effect = byId.get(id);
    if (!effect) return Promise.reject(Error('알 수 없는 효과'));
    if (!loading.has(id)) {
      const job = player.load(id, new URL(`effects/${effect.file}`, base).href, effect.scale);
      loading.set(id, job);
      job.catch(() => loading.delete(id));
    }
    return loading.get(id);
  }

  function clear() { if (current || preview) player?.stopAll(); current = preview = null; }
  async function prepare(id) {
    if (!await load()) return false;
    await loadEffect(id);
    return true;
  }
  function playPreview(id, rig) {
    const effect = byId.get(id);
    if (!effect || !player?.effects.has(id)) return false;
    clear();
    const attached = ['보호막', '회복·신성', '타격', '검'].includes(effect.group);
    cuePoint(rig, attached ? 'feet' : 'ground', point);
    const handle = player.play(id, point.x, point.y + effect.lift, point.z, { seed: 20, speed: effect.pace });
    preview = { handle, effect, last: null, age: 0 };
    return true;
  }

  function draw(camera, rig, motion, time, duration) {
    if (!player) return;
    if (preview) {
      const dt = Math.max(0, Math.min(0.05, time - (preview.last ?? time)));
      preview.last = time;
      preview.age += dt * preview.effect.pace;
      if (!preview.handle.exists || preview.age > preview.effect.life) { clear(); return; }
      const gl = renderer.getContext();
      // Some samples distort Three's already-drawn scene; keep the shared depth buffer.
      player.context.captureBackground(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      player.update(dt);
      player.draw(camera);
      return;
    }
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

  return { load, prepare, playPreview, draw, clear, status: () => state, active: () => current?.handle.exists ? current.id : null };
}

// thumbs.js — offscreen per-part preview thumbnails for the editor pickers.
// Renders each part (basic box parts and CC0 voxel modules alike) with the
// real three.js builders, so the preview matches what the character gets.
// Thumbnails use the default palette and are cached by part id; the renderer
// is created lazily so capture mode never spins up a second WebGL context.
import * as THREE from 'three';
import { HEADS, TORSOS, LEGS, ARMS, WEAPONS, SHIELDS, EXTRAS, mat } from '../lib/voxchar.js';
import { DEFAULT_PALETTE, VOXEL_MODULES } from '../lib/spec.js';
import { mountVoxelModule } from '../lib/voxel-modules.js';
import DATA from '../lib/voxel-module-data.js';

const SIZE = 96;
const cache = new Map();
let ctx = null; // { renderer, scene, camera }

function ensureCtx() {
  if (ctx) return ctx;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE);
  renderer.setPixelRatio(1);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1b2231');
  scene.add(new THREE.HemisphereLight('#aab6cc', '#2a3140', 1.15));
  const key = new THREE.DirectionalLight('#ffffff', 1.5);
  key.position.set(1.6, 2.2, 2.6);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 50);
  ctx = { renderer, scene, camera };
  return ctx;
}

function libraryHeadThumb(g, id) {
  if (id === 'cwSkeletonArmor') {
    const P = DEFAULT_PALETTE;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), mat(P.skin));
    box.position.y = 0.17;
    g.add(box);
    mountVoxelModule(g, id, 0, mat(P.metal));
  } else mountVoxelModule(g, id);
}

// Build a group holding just this part, in the same local frame the
// character rig uses (character faces +Z).
function buildPart(slot, id) {
  const g = new THREE.Group();
  const P = DEFAULT_PALETTE;
  const def = VOXEL_MODULES[id];
  if (def) {
    switch (def.slot) {
      case 'head': libraryHeadThumb(g, id); break;
      case 'torso': mountVoxelModule(g, id); break;
      case 'legs':
      case 'arms': {
        const subs = DATA.meshes[id].length;
        const l = new THREE.Group(); l.position.x = -0.115;
        const r = new THREE.Group(); r.position.x = 0.115;
        g.add(l, r);
        // Paired modules carry two submeshes (L/R); single ones (e.g. greaves)
        // mount the same submesh on both sides, like the rig does.
        mountVoxelModule(l, id, 0); mountVoxelModule(r, id, subs > 1 ? 1 : 0);
        break;
      }
      case 'weapon': case 'shield': mountVoxelModule(g, id); break;
      case 'extra': mountVoxelModule(g, id); break;
    }
    return g;
  }
  switch (slot) {
    case 'head': (HEADS[id] || HEADS.hair)(g, P); break;
    case 'torso': (TORSOS[id] || TORSOS.tunic)(g, P); break;
    case 'legs': (LEGS[id] || LEGS.trousers)(g, P); break;
    case 'arms': (ARMS[id] || ARMS.cloth)(g, P); break;
    case 'weapon': (WEAPONS[id] || WEAPONS.none)(g, P); break;
    case 'shield': (SHIELDS[id] || SHIELDS.none)(g, P); break;
    case 'extra': {
      const spine = new THREE.Group();
      const headPivot = new THREE.Group();
      headPivot.position.y = 0.54;
      spine.add(headPivot);
      g.add(spine);
      EXTRAS[id]?.({ spine, headPivot }, P);
      break;
    }
  }
  return g;
}

export function emptyThumb() {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d');
  g.fillStyle = '#1b2231';
  g.fillRect(0, 0, SIZE, SIZE);
  g.strokeStyle = '#37415a';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(SIZE / 2, SIZE / 2, SIZE * 0.26, 0, Math.PI * 2);
  g.moveTo(SIZE * 0.32, SIZE * 0.68);
  g.lineTo(SIZE * 0.68, SIZE * 0.32);
  g.stroke();
  g.fillStyle = '#8a94a8';
  g.font = '11px Galmuri9, monospace';
  g.textAlign = 'center';
  g.fillText('없음', SIZE / 2, SIZE * 0.87);
  return c.toDataURL('image/png');
}

// slot: one of head/torso/legs/arms/weapon/shield/extra. Returns a data URL.
export function thumb(slot, id) {
  if (id === 'none') return emptyThumb();
  const key = `${slot}:${id}`;
  if (cache.has(key)) return cache.get(key);
  const { renderer, scene, camera } = ensureCtx();
  const part = buildPart(slot, id);
  scene.add(part);
  const box = new THREE.Box3().setFromObject(part);
  const center = box.getCenter(new THREE.Vector3());
  const radius = Math.max(box.getSize(new THREE.Vector3()).length() / 2, 0.05);
  const dist = (radius / Math.tan((camera.fov * Math.PI) / 360)) * 1.12;
  const az = 0.62, el = 0.34;
  camera.position.set(
    center.x + Math.sin(az) * Math.cos(el) * dist,
    center.y + Math.sin(el) * dist,
    center.z + Math.cos(az) * Math.cos(el) * dist,
  );
  camera.lookAt(center);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  scene.remove(part);
  cache.set(key, url);
  return url;
}

// Synchronous, UI-free loader for the compiled voxel parts. No fetches or promises.
import * as THREE from 'three';
import DATA from './voxel-module-data.js';

const geometryCache = new Map();
const materialCache = new Map();

function bytes(b64) {
  return Uint8Array.from(atob(b64), c => c.charCodeAt(0));
}
function little16(b64, signed) {
  const data = bytes(b64), view = new DataView(data.buffer);
  const result = signed ? new Int16Array(data.length / 2) : new Uint16Array(data.length / 2);
  for (let i = 0; i < result.length; i++) result[i] = signed ? view.getInt16(i * 2, true) : view.getUint16(i * 2, true);
  return result;
}
function makeMaterial(kind) {
  if (kind === 'rgb') return new THREE.MeshLambertMaterial({ vertexColors: true });
  const [w, h, b64] = DATA.textures[kind];
  const map = new THREE.DataTexture(bytes(b64), w, h, THREE.RGBAFormat);
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.NearestFilter;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return new THREE.MeshLambertMaterial({ map });
}
function geometry(id, sub) {
  const key = `${id}:${sub}`;
  if (geometryCache.has(key)) return geometryCache.get(key);
  const [kind, pos, channels, index] = DATA.meshes[id][sub];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(little16(pos, true), x => x / 10000), 3));
  g.setIndex(new THREE.BufferAttribute(little16(index, false), 1));
  if (kind === 'rgb') {
    const values = bytes(channels);
    const linear = new Float32Array(values.length);
    const srgb = new THREE.Color();
    for (let i = 0; i < values.length; i += 3) {
      srgb.setRGB(values[i] / 255, values[i + 1] / 255, values[i + 2] / 255, THREE.SRGBColorSpace);
      linear.set([srgb.r, srgb.g, srgb.b], i);
    }
    g.setAttribute('color', new THREE.BufferAttribute(linear, 3));
  } else {
    g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(little16(channels, false), x => x / 65535), 2));
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  if (kind && !materialCache.has(kind)) materialCache.set(kind, makeMaterial(kind));
  const value = [g, materialCache.get(kind)];
  geometryCache.set(key, value);
  return value;
}

export function mountVoxelModule(parent, id, side = 0, customMaterial = null) {
  const [g, material] = geometry(id, side);
  const m = new THREE.Mesh(g, customMaterial || material);
  m.name = `voxel-module:${id}:${side}`;
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

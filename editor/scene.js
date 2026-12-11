// scene.js — flooded bell tower diorama for the character sample
import * as THREE from 'three';
import { mat } from '../lib/voxchar.js';

function sbox(parent, w, h, d, hex, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(hex));
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function buildBellTower(scene) {
  const g = new THREE.Group();
  scene.add(g);

  // --- stone floor: chunky tiles with slight height variance, radius ~6.5
  const R = 6.5, T = 0.55;
  const stone = ['#49505b', '#424953', '#505763', '#3d434d', '#545b68'];
  let si = 0;
  for (let ix = -12; ix <= 12; ix++) {
    for (let iz = -12; iz <= 12; iz++) {
      const x = ix * T, z = iz * T;
      const r = Math.hypot(x, z);
      if (r > R) continue;
      const h = 0.08 + ((ix * 7 + iz * 13) % 5) * 0.008;
      const c = stone[(Math.abs(ix * 31 + iz * 17)) % stone.length];
      sbox(g, T * 0.97, h, T * 0.97, c, x, -h / 2, z);
      si++;
    }
  }

  // --- shallow flood water
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(R + 0.4, 40),
    new THREE.MeshPhongMaterial({ color: '#33586e', transparent: true, opacity: 0.68, shininess: 140, specular: '#9fc8dd' })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.085;
  water.receiveShadow = true;
  g.add(water);

  // --- ring wall with an arched breach at the back (-Z)
  const wallC = ['#4a4f5c', '#424755', '#515664'];
  const wallR = R + 0.35;
  const segs = 26;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    // leave a breach around angle pointing -Z (a ≈ π*1.5)
    const da = Math.atan2(Math.sin(a - Math.PI * 1.5), Math.cos(a - Math.PI * 1.5));
    const inBreach = Math.abs(da) < 0.36;
    const x = Math.cos(a) * wallR, z = Math.sin(a) * wallR;
    const ry = -a + Math.PI / 2;
    if (inBreach) {
      // rubble at the breach base
      if (Math.abs(da) > 0.22) sbox(g, 1.2, 0.5, 0.6, wallC[i % 3], x, 0.25, z, ry);
      continue;
    }
    const hBase = 2.2 + ((i * 37) % 4) * 0.5;
    sbox(g, 1.62, hBase, 0.55, wallC[i % 3], x, hBase / 2, z, ry);
    if (i % 3 === 0) sbox(g, 1.62, 0.4, 0.62, wallC[(i + 1) % 3], x, hBase + 0.2, z, ry); // broken crown
  }

  // --- pillars (some broken, one tilted)
  const pilC = '#5a5f6d', pilC2 = '#50555f';
  const pillar = (x, z, h, tilt = 0) => {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    p.rotation.z = tilt;
    g.add(p);
    sbox(p, 0.9, 0.3, 0.9, pilC2, 0, 0.15, 0);
    const n = Math.floor(h / 0.5);
    for (let i = 0; i < n; i++) sbox(p, 0.62, 0.5, 0.62, i % 2 ? pilC : pilC2, 0, 0.3 + 0.25 + i * 0.5, 0, (i % 2) * 0.06);
    if (h > 3) sbox(p, 0.85, 0.28, 0.85, pilC2, 0, 0.3 + n * 0.5 + 0.14, 0);
    return p;
  };
  pillar(-3.6, -3.4, 3.4);
  pillar(3.6, -3.4, 2.2, 0.06);
  pillar(-3.8, 3.2, 1.4);
  pillar(3.8, 3.2, 3.0, -0.04);
  pillar(0, -4.6, 3.8);

  // --- the bell, hanging center-back
  const bell = new THREE.Group();
  bell.position.set(0, 4.35, -2.6);
  g.add(bell);
  const bronze = '#7d6a3f', bronze2 = '#8f7a4a';
  sbox(bell, 0.24, 0.5, 0.24, '#3a3f4c', 0, 0.35, 0);          // yoke
  sbox(bell, 0.85, 0.55, 0.85, bronze, 0, -0.15, 0);
  sbox(bell, 1.0, 0.28, 1.0, bronze2, 0, -0.56, 0);
  sbox(bell, 1.08, 0.1, 1.08, bronze, 0, -0.72, 0);
  sbox(bell, 0.16, 0.3, 0.16, '#2f2a1d', 0, -0.85, 0);          // clapper
  // rope
  sbox(g, 0.06, 3.1, 0.06, '#6d5b40', 0.35, 2.2, -2.6);
  // beam the bell hangs from
  sbox(g, 4.6, 0.34, 0.4, '#4c4132', 0, 4.75, -2.6);

  // --- debris: planks & rubble
  sbox(g, 1.4, 0.08, 0.3, '#54452f', -1.8, 0.1, 2.6, 0.5);
  sbox(g, 1.1, 0.08, 0.28, '#5d4c34', 2.2, 0.1, 1.4, -0.9);
  sbox(g, 0.9, 0.08, 0.26, '#4c3e2a', 0.8, 0.1, -1.8, 2.2);
  const rub = [[-2.6, -1.2, 0.22], [2.9, -0.6, 0.3], [1.6, 3.1, 0.26], [-3.1, 1.8, 0.18], [0.2, 2.2, 0.14]];
  for (const [x, z, s] of rub) sbox(g, s, s * 0.8, s, '#4a505b', x, s * 0.3, z, x * 2);

  // --- seaweed patches at the waterline
  for (const [x, z] of [[-2.2, 3.4], [3.0, 2.2], [-4.2, 0.4], [1.2, -3.4]]) {
    sbox(g, 0.07, 0.34, 0.07, '#3d5c3a', x, 0.2, z, x);
    sbox(g, 0.06, 0.26, 0.06, '#486b42', x + 0.12, 0.17, z + 0.06, z);
  }

  return { group: g, water, bell };
}

export function addLights(scene) {
  scene.fog = new THREE.Fog('#141a26', 9, 22);
  scene.background = new THREE.Color('#141a26');

  const amb = new THREE.HemisphereLight('#7d8ba6', '#232a36', 0.95);
  scene.add(amb);

  // soft fill from the camera side so dark palettes stay readable
  const fill = new THREE.DirectionalLight('#8fa3c4', 0.5);
  fill.position.set(3.5, 4.0, 6.0);
  scene.add(fill);

  // cold moonlight through the breach
  const moon = new THREE.DirectionalLight('#b9d2ef', 1.35);
  moon.position.set(-2.5, 7.5, -6.5);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.left = -8; moon.shadow.camera.right = 8;
  moon.shadow.camera.top = 8; moon.shadow.camera.bottom = -8;
  moon.shadow.camera.far = 30;
  moon.shadow.bias = -0.0008;
  scene.add(moon);

  // warm torches flanking the scene
  const torches = [];
  for (const [x, z] of [[-4.1, -1.6], [4.1, -1.6]]) {
    const t = new THREE.PointLight('#ff9a3c', 14, 9, 1.8);
    t.position.set(x, 1.7, z);
    scene.add(t);
    const holder = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.5, 0.09), mat('#4c3e2a'));
    holder.position.set(x, 1.45, z);
    scene.add(holder);
    const flame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.14), new THREE.MeshBasicMaterial({ color: '#ffb14e' }));
    flame.position.set(x, 1.78, z);
    scene.add(flame);
    torches.push({ light: t, flame, base: 14 });
  }
  return { moon, torches };
}

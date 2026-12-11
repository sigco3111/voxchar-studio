// voxchar.js — voxel character runtime (generation code, UI-free).
// Builds angular voxel characters from a JSON spec (parts + palette) and poses
// them with procedural animation clips (idle / walk / thrust / smash / charge / hit).
// Built-in parts use boxes; optional licensed modules use compiled voxel meshes.
// Spec format lives in ./spec.js — normalizeSpec() before buildCharacter().
// A game imports the complete lib/ directory plus three.js.
import * as THREE from 'three';
import LIBRARY from './voxel-module-index.js';
import { mountVoxelModule } from './voxel-modules.js';

const matCache = new Map();
export function mat(hex) {
  if (!matCache.has(hex)) {
    matCache.set(hex, new THREE.MeshLambertMaterial({ color: hex }));
  }
  return matCache.get(hex);
}
function emat(hex) { // emissive (glow)
  if (!matCache.has('e' + hex)) {
    matCache.set('e' + hex, new THREE.MeshBasicMaterial({ color: hex }));
  }
  return matCache.get('e' + hex);
}

const geoCache = new Map();
function boxGeo(w, h, d) {
  const k = `${w}|${h}|${d}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.BoxGeometry(w, h, d));
  return geoCache.get(k);
}

// add a box to parent; pivot stays at parent origin, box centered at (x,y,z)
function box(parent, w, h, d, hex, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(boxGeo(w, h, d), opts.emissive ? emat(hex) : mat(hex));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------------------
// Dimensions (meters-ish). Character faces local +Z.
const D = {
  legH: 0.52, legW: 0.17, legD: 0.2,
  torsoH: 0.52, torsoW: 0.46, torsoD: 0.27,
  headS: 0.34,
  armH: 0.46, armW: 0.13, armD: 0.15,
  hipY: 0.62,          // height of leg pivots
};
D.shoulderY = D.hipY + D.torsoH - 0.06;   // ~1.08
D.neckY = D.hipY + D.torsoH;              // ~1.14

// ---------------------------------------------------------------------------
// Part builders. Each receives (group, P) where P = palette.

export const HEADS = {
  hair(g, P) {
    box(g, D.headS, D.headS, D.headS, P.skin, 0, D.headS / 2, 0);
    // hair cap + back
    box(g, D.headS + 0.04, 0.1, D.headS + 0.04, P.hair, 0, D.headS - 0.02, -0.01);
    box(g, D.headS + 0.04, 0.2, 0.08, P.hair, 0, D.headS - 0.12, -(D.headS / 2));
    eyes(g, '#241d18', 0);
  },
  hood(g, P) {
    box(g, D.headS, D.headS, D.headS, P.skin, 0, D.headS / 2, 0.02);
    box(g, D.headS + 0.08, D.headS + 0.06, D.headS + 0.08, P.cloth, 0, D.headS / 2 + 0.01, -0.03);
    box(g, D.headS + 0.02, D.headS - 0.06, 0.06, P.skin, 0, D.headS / 2 - 0.01, D.headS / 2 + 0.02); // face opening
    eyes(g, '#241d18', 0.02);
  },
  helmKettle(g, P) {
    box(g, D.headS, D.headS, D.headS, P.skin, 0, D.headS / 2, 0);
    // dome
    box(g, D.headS * 0.86, 0.16, D.headS * 0.86, P.metal, 0, D.headS + 0.04, 0);
    box(g, D.headS * 0.5, 0.08, D.headS * 0.5, P.metal, 0, D.headS + 0.14, 0);
    // brim
    box(g, D.headS + 0.14, 0.045, D.headS + 0.14, P.metal, 0, D.headS - 0.03, 0);
    eyes(g, '#241d18', 0);
  },
  helmCorroded(g, P) {
    box(g, D.headS, D.headS, D.headS, P.metal, 0, D.headS / 2, 0);
    box(g, D.headS * 0.8, 0.12, D.headS * 0.8, P.metal2, 0, D.headS + 0.05, 0);
    // face slit with glow
    box(g, D.headS * 0.62, 0.05, 0.02, '#0b0f0c', 0, D.headS * 0.55, D.headS / 2 + 0.005);
    box(g, 0.05, 0.035, 0.02, P.accent, -0.07, D.headS * 0.55, D.headS / 2 + 0.012, { emissive: true });
    box(g, 0.05, 0.035, 0.02, P.accent, 0.07, D.headS * 0.55, D.headS / 2 + 0.012, { emissive: true });
    // corroded crest
    box(g, 0.06, 0.12, D.headS * 0.7, P.metal2, 0, D.headS + 0.14, -0.02);
  },
  drowned(g, P) { // bare drowned head
    box(g, D.headS, D.headS, D.headS, P.skin, 0, D.headS / 2, 0);
    box(g, D.headS + 0.03, 0.09, D.headS + 0.03, P.hair, 0, D.headS - 0.02, -0.02);
    eyes(g, P.accent, 0, true);
  },
};
function eyes(g, hex, zBias = 0, glow = false) {
  const z = D.headS / 2 + 0.005 + zBias;
  box(g, 0.045, 0.05, 0.02, hex, -0.07, D.headS * 0.52, z, { emissive: glow });
  box(g, 0.045, 0.05, 0.02, hex, 0.07, D.headS * 0.52, z, { emissive: glow });
}

export const TORSOS = {
  tunic(g, P) {
    box(g, D.torsoW, D.torsoH, D.torsoD, P.cloth, 0, D.torsoH / 2, 0);
    // leather vest
    box(g, D.torsoW + 0.03, D.torsoH * 0.55, D.torsoD + 0.03, P.leather, 0, D.torsoH * 0.62, 0);
    // belt
    box(g, D.torsoW + 0.04, 0.07, D.torsoD + 0.04, P.leather2, 0, 0.1, 0);
    box(g, 0.09, 0.09, 0.03, P.metal, 0, 0.1, D.torsoD / 2 + 0.02);
    // tunic skirt
    box(g, D.torsoW * 0.94, 0.14, D.torsoD * 0.94, P.cloth, 0, -0.04, 0);
  },
  leatherArmor(g, P) {
    box(g, D.torsoW, D.torsoH, D.torsoD, P.leather, 0, D.torsoH / 2, 0);
    box(g, D.torsoW + 0.03, D.torsoH * 0.4, D.torsoD + 0.03, P.leather2, 0, D.torsoH * 0.68, 0);
    box(g, D.torsoW * 0.5, 0.1, 0.03, P.metal, 0, D.torsoH * 0.68, D.torsoD / 2 + 0.02);
    box(g, D.torsoW + 0.04, 0.07, D.torsoD + 0.04, P.cloth, 0, 0.1, 0);
  },
  plateCorroded(g, P) {
    box(g, D.torsoW, D.torsoH, D.torsoD, P.metal, 0, D.torsoH / 2, 0);
    // chest plate ridges
    box(g, D.torsoW + 0.04, 0.12, D.torsoD + 0.04, P.metal2, 0, D.torsoH * 0.8, 0);
    box(g, D.torsoW + 0.04, 0.12, D.torsoD + 0.04, P.metal2, 0, D.torsoH * 0.55, 0);
    box(g, D.torsoW + 0.02, 0.1, D.torsoD + 0.02, P.metal, 0, D.torsoH * 0.3, 0);
    // tattered skirt
    box(g, D.torsoW * 0.9, 0.18, D.torsoD * 0.9, P.cloth, 0, -0.06, 0);
    box(g, D.torsoW * 0.3, 0.24, D.torsoD * 0.5, P.cloth, -0.1, -0.09, 0.02);
  },
  rags(g, P) {
    box(g, D.torsoW, D.torsoH, D.torsoD, P.cloth, 0, D.torsoH / 2, 0);
    box(g, D.torsoW * 0.6, D.torsoH * 0.5, D.torsoD + 0.02, P.cloth2, 0.04, D.torsoH * 0.5, 0);
    box(g, D.torsoW * 0.9, 0.16, D.torsoD * 0.9, P.cloth2, 0, -0.05, 0);
  },
};

export const LEGS = {
  trousers(g, P) {
    box(g, D.legW, D.legH, D.legD, P.cloth2, 0, -D.legH / 2, 0);
    box(g, D.legW + 0.02, 0.14, D.legD + 0.03, P.leather2, 0, -D.legH + 0.07, 0.01); // boot
  },
  armored(g, P) {
    box(g, D.legW + 0.02, D.legH, D.legD + 0.02, P.metal, 0, -D.legH / 2, 0);
    box(g, D.legW + 0.05, 0.12, D.legD + 0.05, P.metal2, 0, -0.12, 0); // knee
    box(g, D.legW + 0.03, 0.14, D.legD + 0.04, P.metal2, 0, -D.legH + 0.07, 0.01);
  },
};

export const ARMS = {
  cloth(g, P) {
    box(g, D.armW, D.armH, D.armD, P.cloth, 0, -D.armH / 2, 0);
    box(g, D.armW + 0.01, 0.12, D.armD + 0.01, P.skin, 0, -D.armH + 0.05, 0); // hand
  },
  leather(g, P) {
    box(g, D.armW, D.armH, D.armD, P.leather, 0, -D.armH / 2, 0);
    box(g, D.armW + 0.02, 0.14, D.armD + 0.02, P.leather2, 0, -0.09, 0); // bracer
    box(g, D.armW + 0.01, 0.12, D.armD + 0.01, P.skin, 0, -D.armH + 0.05, 0);
  },
  plate(g, P) {
    box(g, D.armW + 0.02, D.armH, D.armD + 0.02, P.metal, 0, -D.armH / 2, 0);
    box(g, D.armW + 0.05, 0.12, D.armD + 0.05, P.metal2, 0, -0.05, 0); // pauldron
    box(g, D.armW + 0.02, 0.13, D.armD + 0.02, P.metal2, 0, -D.armH + 0.06, 0); // gauntlet
  },
};

// Weapons attach to right hand (end of arm, pointing along -Y = arm direction)
export const WEAPONS = {
  none() {},
  spear(g, P) {
    const w = new THREE.Group();
    w.position.set(0, -D.armH - 0.02, 0);
    g.add(w);
    box(w, 0.045, 1.5, 0.045, P.wood, 0, 0.28, 0);       // shaft: extends above & below grip
    box(w, 0.07, 0.22, 0.02, P.metal, 0, 1.06, 0);       // tip blade
    box(w, 0.05, 0.06, 0.05, P.metal, 0, 0.94, 0);       // socket
    return w;
  },
  sword(g, P) {
    const w = new THREE.Group();
    w.position.set(0, -D.armH - 0.02, 0);
    g.add(w);
    box(w, 0.05, 0.12, 0.05, P.leather2, 0, 0.02, 0);    // grip
    box(w, 0.16, 0.04, 0.06, P.metal2, 0, -0.06, 0);     // guard
    box(w, 0.075, 0.62, 0.025, P.metal, 0, -0.39, 0);    // blade
    return w;
  },
  mace(g, P) {
    const w = new THREE.Group();
    w.position.set(0, -D.armH - 0.02, 0);
    g.add(w);
    box(w, 0.05, 0.5, 0.05, P.wood, 0, -0.2, 0);
    box(w, 0.16, 0.16, 0.16, P.metal2, 0, -0.5, 0);
    box(w, 0.06, 0.06, 0.22, P.metal, 0, -0.5, 0);
    box(w, 0.22, 0.06, 0.06, P.metal, 0, -0.5, 0);
    return w;
  },
};

// Shields attach to left forearm
export const SHIELDS = {
  none() {},
  roundWood(g, P) {
    const s = new THREE.Group();
    s.position.set(-(D.armW / 2 + 0.035), -D.armH * 0.55, 0);
    s.rotation.z = Math.PI / 2;
    g.add(s);
    box(s, 0.4, 0.05, 0.4, P.wood, 0, 0, 0);
    box(s, 0.44, 0.03, 0.12, P.wood2, 0, -0.01, 0);
    box(s, 0.12, 0.03, 0.44, P.wood2, 0, -0.01, 0);
    box(s, 0.1, 0.07, 0.1, P.metal, 0, -0.045, 0); // boss
    return s;
  },
  squareWood(g, P) {
    const s = new THREE.Group();
    s.position.set(-(D.armW / 2 + 0.035), -D.armH * 0.55, 0);
    g.add(s);
    box(s, 0.05, 0.46, 0.34, P.wood, 0, 0, 0);
    box(s, 0.06, 0.5, 0.06, P.wood2, 0, 0, 0.12);
    box(s, 0.06, 0.5, 0.06, P.wood2, 0, 0, -0.12);
    box(s, 0.06, 0.08, 0.3, P.metal, -0.01, 0.16, 0);
    return s;
  },
  towerCorroded(g, P) {
    const s = new THREE.Group();
    s.position.set(-(D.armW / 2 + 0.045), -D.armH * 0.5, 0);
    g.add(s);
    box(s, 0.06, 0.78, 0.44, P.metal2, 0, 0, 0);
    box(s, 0.07, 0.82, 0.09, P.metal, 0, 0, 0.18);
    box(s, 0.07, 0.82, 0.09, P.metal, 0, 0, -0.18);
    box(s, 0.07, 0.1, 0.4, P.metal, 0, 0.34, 0);
    box(s, 0.07, 0.1, 0.4, P.metal, 0, -0.34, 0);
    // barnacles on shield
    box(s, 0.05, 0.06, 0.06, '#c8c2b2', -0.045, 0.2, 0.1);
    box(s, 0.04, 0.05, 0.05, '#b4ad9d', -0.045, -0.12, -0.08);
    return s;
  },
};

export const EXTRAS = {
  satchel(rig, P) {
    box(rig.spine, 0.16, 0.2, 0.08, P.leather2, -D.torsoW / 2 - 0.02, 0.18, 0);
    box(rig.spine, 0.05, 0.05, D.torsoD + 0.2, P.leather2, 0.05, 0.42, 0);
  },
  barnacles(rig, P) {
    const spots = [
      [0.14, 0.42, D.torsoD / 2 + 0.01, 0.06], [-0.12, 0.3, D.torsoD / 2 + 0.01, 0.05],
      [D.torsoW / 2 + 0.01, 0.36, 0.05, 0.05], [0.02, 0.12, D.torsoD / 2 + 0.01, 0.045],
    ];
    for (const [x, y, z, s] of spots) box(rig.spine, s, s, s, '#c8c2b2', x, y, z);
    box(rig.headPivot, 0.05, 0.05, 0.05, '#c8c2b2', 0.12, 0.3, 0.1);
  },
  seaweed(rig, P) {
    box(rig.spine, 0.05, 0.3, 0.03, '#3d5c3a', -D.torsoW / 2 - 0.02, 0.32, 0.06);
    box(rig.spine, 0.04, 0.22, 0.03, '#486b42', D.torsoW / 2 + 0.02, 0.4, -0.04);
    box(rig.headPivot, 0.04, 0.2, 0.03, '#3d5c3a', -0.16, 0.12, -0.06);
  },
  scarf(rig, P) {
    box(rig.spine, D.torsoW + 0.06, 0.1, D.torsoD + 0.06, P.accent, 0, D.torsoH - 0.03, 0);
    box(rig.spine, 0.1, 0.24, 0.04, P.accent, 0.1, D.torsoH - 0.16, -(D.torsoD / 2 + 0.03));
  },
};

// ---------------------------------------------------------------------------
const isLibrary = (slot, id) => LIBRARY[id]?.slot === slot;

function libraryHead(g, P, id) {
  if (id === 'cwSkeletonArmor') {
    box(g, D.headS, D.headS, D.headS, P.skin, 0, D.headS / 2, 0);
    eyes(g, '#241d18');
    mountVoxelModule(g, id, 0, mat(P.metal));
  } else mountVoxelModule(g, id);
}
function libraryWeapon(g, id) {
  const grip = new THREE.Group();
  // Keep the middle of the handle against the visible mitten. The short stock
  // extensions leave the weapon below the face on the baseline arm swing.
  grip.position.set(.010, -.398, .018);
  g.add(grip);
  mountVoxelModule(grip, id);
  return grip;
}
function libraryShield(g, id) {
  const s = new THREE.Group();
  s.position.set(-.111, -.237, 0);
  g.add(s);
  mountVoxelModule(s, id);
  return s;
}
const ACCESSORY_ANCHORS = { back: [0, .29, -.257], belt: [.10, .11, .23], chest: [-.09, .359, .202], head: [0, 0, 0] };
function libraryExtra(rig, id) {
  const socket = LIBRARY[id].socket;
  const anchor = ACCESSORY_ANCHORS[socket];
  if (!anchor) return;
  const node = socket === 'head' ? rig.headPivot : rig.spine;
  mountVoxelModule(node, id).position.set(...anchor);
}

export function buildCharacter(spec) {
  const P = spec.palette;
  const root = new THREE.Group();
  root.name = spec.id;

  const hips = new THREE.Group();
  hips.position.y = D.hipY;
  root.add(hips);

  const legL = new THREE.Group(); legL.position.set(-D.legW / 2 - 0.03, 0, 0);
  const legR = new THREE.Group(); legR.position.set(D.legW / 2 + 0.03, 0, 0);
  hips.add(legL, legR);
  const legs = spec.parts.legs;
  if (isLibrary('legs', legs) && legs !== 'fmGreaves') {
    mountVoxelModule(legL, legs, 0); mountVoxelModule(legR, legs, 1);
  } else {
    const fn = LEGS[legs] || LEGS.trousers;
    for (const leg of [legL, legR]) {
      fn(leg, P);
      if (legs === 'fmGreaves') mountVoxelModule(leg, legs);
    }
  }

  const spine = new THREE.Group();
  spine.position.y = 0.02;
  hips.add(spine);
  const torso = spec.parts.torso;
  if (isLibrary('torso', torso)) {
    if (torso === 'fmBreastplate') {
      box(spine, D.torsoW, D.torsoH, D.torsoD, P.leather, 0, D.torsoH / 2, 0);
      box(spine, D.torsoW + .025, .06, D.torsoD + .022, P.leather2, 0, .092, 0);
    }
    mountVoxelModule(spine, torso);
  } else (TORSOS[torso] || TORSOS.tunic)(spine, P);

  const armL = new THREE.Group(); armL.position.set(-(D.torsoW / 2 + D.armW / 2 + 0.02), D.torsoH - 0.08, 0);
  const armR = new THREE.Group(); armR.position.set(D.torsoW / 2 + D.armW / 2 + 0.02, D.torsoH - 0.08, 0);
  spine.add(armL, armR);
  const armBuilder = spec.parts.arms || 'cloth';
  if (isLibrary('arms', armBuilder)) {
    armL.position.x += .047; armR.position.x -= .047;
    mountVoxelModule(armL, armBuilder, 0); mountVoxelModule(armR, armBuilder, 1);
  } else {
    (ARMS[armBuilder] || ARMS.cloth)(armL, P);
    (ARMS[armBuilder] || ARMS.cloth)(armR, P);
  }

  const w = spec.parts.weapon, sId = spec.parts.shield;
  const weapon = isLibrary('weapon', w) ? libraryWeapon(armR, w) : (WEAPONS[w] || WEAPONS.none)(armR, P);
  const shield = isLibrary('shield', sId) ? libraryShield(armL, sId) : (SHIELDS[sId] || SHIELDS.none)(armL, P);

  const headPivot = new THREE.Group();
  headPivot.position.y = D.torsoH + 0.02;
  spine.add(headPivot);
  const head = spec.parts.head;
  if (isLibrary('head', head)) libraryHead(headPivot, P, head);
  else (HEADS[head] || HEADS.hair)(headPivot, P);

  const rig = { root, hips, legL, legR, spine, armL, armR, headPivot, weapon, shield, spec };
  for (const ex of spec.parts.extras || []) {
    if (isLibrary('extra', ex)) libraryExtra(rig, ex);
    else EXTRAS[ex]?.(rig, P);
  }

  const s = spec.scale || 1;
  root.scale.set(s, s, s);
  if (spec.build?.wide) root.scale.x = s * spec.build.wide;
  return rig;
}

// ---------------------------------------------------------------------------
// Pose clips. All pure functions of u (0..1 within clip) or t (seconds, looping).
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const easeIn = (t) => t * t;

function zeroPose(rig) {
  rig.legL.rotation.set(0, 0, 0);
  rig.legR.rotation.set(0, 0, 0);
  rig.armL.rotation.set(0, 0, 0.06);
  rig.armR.rotation.set(0, 0, -0.06);
  rig.spine.rotation.set(0, 0, 0);
  rig.headPivot.rotation.set(0, 0, 0);
  rig.hips.position.y = D.hipY;
  rig.hips.rotation.set(0, 0, 0);
}

export function poseIdle(rig, t) {
  zeroPose(rig);
  const b = Math.sin(t * 2.1);
  rig.spine.rotation.x = 0.02 + b * 0.015;
  rig.armL.rotation.x = b * 0.03;
  rig.armR.rotation.x = -b * 0.03;
  rig.headPivot.rotation.y = Math.sin(t * 0.6) * 0.06;
  rig.hips.position.y = D.hipY + b * 0.008;
}

export function poseWalk(rig, t, speed = 1) {
  zeroPose(rig);
  const ph = t * 6.4 * speed;
  const sw = Math.sin(ph);
  const A = 0.55;
  rig.legL.rotation.x = A * sw;
  rig.legR.rotation.x = -A * sw;
  rig.armL.rotation.x = -A * 0.65 * sw;
  rig.armR.rotation.x = A * 0.65 * sw;
  rig.hips.position.y = D.hipY + Math.abs(Math.cos(ph)) * 0.035 - 0.01;
  rig.spine.rotation.x = 0.06;
  rig.spine.rotation.y = sw * 0.05;
  rig.headPivot.rotation.x = -0.03;
}

// Spear thrust (militia attack). dur ~1.15s
export function poseThrust(rig, u) {
  zeroPose(rig);
  if (u < 0.32) { // windup: pull right arm back, twist, crouch
    const k = smooth(u / 0.32);
    rig.armR.rotation.x = lerp(0, 1.15, k);
    rig.armR.rotation.z = lerp(-0.06, -0.35, k);
    rig.spine.rotation.y = lerp(0, 0.5, k);
    rig.spine.rotation.x = lerp(0, 0.1, k);
    rig.hips.position.y = D.hipY - 0.07 * k;
    rig.legL.rotation.x = lerp(0, 0.3, k);
    rig.legR.rotation.x = lerp(0, -0.25, k);
    rig.headPivot.rotation.y = lerp(0, -0.2, k);
  } else if (u < 0.5) { // strike: extend fast
    const k = easeOut((u - 0.32) / 0.18);
    rig.armR.rotation.x = lerp(1.15, -1.62, k);
    rig.armR.rotation.z = lerp(-0.35, 0, k);
    rig.spine.rotation.y = lerp(0.5, -0.35, k);
    rig.spine.rotation.x = lerp(0.1, 0.22, k);
    rig.hips.position.y = lerp(D.hipY - 0.07, D.hipY - 0.12, k);
    rig.legL.rotation.x = lerp(0.3, 0.65, k);
    rig.legR.rotation.x = lerp(-0.25, -0.5, k);
    rig.headPivot.rotation.y = lerp(-0.2, 0, k);
  } else if (u < 0.68) { // hold extended
    const k = (u - 0.5) / 0.18;
    rig.armR.rotation.x = -1.62;
    rig.spine.rotation.y = -0.35;
    rig.spine.rotation.x = 0.22 - k * 0.04;
    rig.hips.position.y = D.hipY - 0.12;
    rig.legL.rotation.x = 0.65;
    rig.legR.rotation.x = -0.5;
  } else { // recover
    const k = smooth((u - 0.68) / 0.32);
    rig.armR.rotation.x = lerp(-1.62, 0, k);
    rig.spine.rotation.y = lerp(-0.35, 0, k);
    rig.spine.rotation.x = lerp(0.18, 0, k);
    rig.hips.position.y = lerp(D.hipY - 0.12, D.hipY, k);
    rig.legL.rotation.x = lerp(0.65, 0, k);
    rig.legR.rotation.x = lerp(-0.5, 0, k);
  }
}

// Overhead mace smash (watcher heavy attack) — kept for preview variety
export function poseSmash(rig, u) {
  zeroPose(rig);
  if (u < 0.4) {
    const k = smooth(u / 0.4);
    rig.armR.rotation.x = lerp(0, -2.6, k); // raise overhead
    rig.spine.rotation.x = lerp(0, -0.18, k);
    rig.hips.position.y = D.hipY + 0.02 * k;
    rig.headPivot.rotation.x = lerp(0, -0.15, k);
  } else if (u < 0.56) {
    const k = easeIn((u - 0.4) / 0.16);
    rig.armR.rotation.x = lerp(-2.6, -0.5, k);
    rig.spine.rotation.x = lerp(-0.18, 0.34, k);
    rig.hips.position.y = lerp(D.hipY + 0.02, D.hipY - 0.14, k);
    rig.legL.rotation.x = lerp(0, 0.4, k);
    rig.legR.rotation.x = lerp(0, -0.35, k);
  } else {
    const k = smooth((u - 0.56) / 0.44);
    rig.armR.rotation.x = lerp(-0.5, 0, k);
    rig.spine.rotation.x = lerp(0.34, 0, k);
    rig.hips.position.y = lerp(D.hipY - 0.14, D.hipY, k);
    rig.legL.rotation.x = lerp(0.4, 0, k);
    rig.legR.rotation.x = lerp(-0.35, 0, k);
  }
}

// Shield charge (watcher). Body leans behind shield, legs sprint.
export function poseCharge(rig, u) {
  zeroPose(rig);
  if (u < 0.25) { // brace: crouch, shield up
    const k = smooth(u / 0.25);
    rig.hips.position.y = D.hipY - 0.1 * k;
    rig.armL.rotation.x = lerp(0, -1.35, k);
    rig.armR.rotation.x = lerp(0, 0.5, k);
    rig.spine.rotation.x = lerp(0, 0.14, k);
  } else if (u < 0.72) { // dash: sprint cycle behind shield
    const k = (u - 0.25) / 0.47;
    const ph = k * Math.PI * 6;
    const sw = Math.sin(ph);
    rig.hips.position.y = D.hipY - 0.1 + Math.abs(Math.cos(ph)) * 0.04;
    rig.armL.rotation.x = -1.35;
    rig.armR.rotation.x = 0.5;
    rig.spine.rotation.x = 0.24;
    rig.legL.rotation.x = 0.8 * sw;
    rig.legR.rotation.x = -0.8 * sw;
    rig.headPivot.rotation.x = -0.12;
  } else { // recover
    const k = smooth((u - 0.72) / 0.28);
    rig.hips.position.y = lerp(D.hipY - 0.1, D.hipY, k);
    rig.armL.rotation.x = lerp(-1.35, 0, k);
    rig.armR.rotation.x = lerp(0.5, 0, k);
    rig.spine.rotation.x = lerp(0.24, 0, k);
    rig.legL.rotation.x = 0;
    rig.legR.rotation.x = 0;
  }
}

// Hit reaction. Knockback direction handled by the caller via root offset.
export function poseHit(rig, u) {
  zeroPose(rig);
  if (u < 0.22) { // impact: arch back, flail
    const k = easeOut(u / 0.22);
    rig.spine.rotation.x = lerp(0, -0.42, k);
    rig.headPivot.rotation.x = lerp(0, -0.4, k);
    rig.armL.rotation.x = lerp(0, -1.0, k);
    rig.armR.rotation.x = lerp(0, -1.0, k);
    rig.armL.rotation.z = lerp(0.06, 0.5, k);
    rig.armR.rotation.z = lerp(-0.06, -0.5, k);
    rig.hips.position.y = D.hipY - 0.04 * k;
  } else if (u < 0.45) { // hold stagger with shiver
    const k = (u - 0.22) / 0.23;
    const sh = Math.sin(u * 40) * 0.05 * (1 - k);
    rig.spine.rotation.x = -0.42 + sh;
    rig.headPivot.rotation.x = -0.4;
    rig.armL.rotation.x = -1.0;
    rig.armR.rotation.x = -1.0;
    rig.armL.rotation.z = 0.5;
    rig.armR.rotation.z = -0.5;
    rig.hips.position.y = D.hipY - 0.04;
  } else { // recover
    const k = smooth((u - 0.45) / 0.55);
    rig.spine.rotation.x = lerp(-0.42, 0, k);
    rig.headPivot.rotation.x = lerp(-0.4, 0, k);
    rig.armL.rotation.x = lerp(-1.0, 0, k);
    rig.armR.rotation.x = lerp(-1.0, 0, k);
    rig.armL.rotation.z = lerp(0.5, 0.06, k);
    rig.armR.rotation.z = lerp(-0.5, -0.06, k);
    rig.hips.position.y = lerp(D.hipY - 0.04, D.hipY, k);
  }
}

// Run: walk cycle with bigger amplitude, forward lean and pumping arms.
export function poseRun(rig, t) {
  zeroPose(rig);
  const ph = t * 9.2;
  const sw = Math.sin(ph);
  const A = 0.9;
  rig.legL.rotation.x = A * sw;
  rig.legR.rotation.x = -A * sw;
  rig.armL.rotation.x = -A * 0.8 * sw;
  rig.armR.rotation.x = A * 0.8 * sw;
  rig.hips.position.y = D.hipY + Math.abs(Math.cos(ph)) * 0.06 - 0.015;
  rig.spine.rotation.x = 0.16;
  rig.spine.rotation.y = sw * 0.08;
  rig.headPivot.rotation.x = -0.1;
}

// Wave hello: right arm up, hand waves side to side.
export function poseWave(rig, t) {
  zeroPose(rig);
  const w = Math.sin(t * 7);
  rig.armR.rotation.x = -2.55;
  rig.armR.rotation.z = -0.25 + w * 0.28;
  rig.armL.rotation.x = 0.05;
  rig.headPivot.rotation.z = 0.08;
  rig.headPivot.rotation.y = Math.sin(t * 0.9) * 0.08;
  rig.spine.rotation.z = -0.04;
  rig.hips.position.y = D.hipY + Math.abs(Math.sin(t * 3.5)) * 0.01;
}

// Cheer: both arms up, small hops.
export function poseCheer(rig, t) {
  zeroPose(rig);
  const ph = t * 5.2;
  const hop = Math.max(0, Math.sin(ph));
  rig.hips.position.y = D.hipY + hop * 0.12;
  const up = -2.7 + Math.sin(ph * 2) * 0.12;
  rig.armL.rotation.x = up;
  rig.armR.rotation.x = up;
  rig.armL.rotation.z = 0.3;
  rig.armR.rotation.z = -0.3;
  rig.legL.rotation.x = hop * 0.25;
  rig.legR.rotation.x = hop * 0.25;
  rig.headPivot.rotation.x = -0.18;
  rig.spine.rotation.x = -0.08;
}

// Dance: bounce on the beat, arms pump alternately, hips sway.
export function poseDance(rig, t) {
  zeroPose(rig);
  const ph = t * 6.0;
  const beat = Math.sin(ph);
  const sway = Math.sin(ph * 0.5);
  const k = smooth((beat + 1) / 2);
  rig.hips.position.y = D.hipY + Math.abs(beat) * 0.05 - 0.02;
  rig.hips.rotation.z = sway * 0.05;
  rig.spine.rotation.y = sway * 0.18;
  rig.spine.rotation.z = beat * 0.06;
  rig.armL.rotation.x = lerp(-0.6, -2.3, k);
  rig.armR.rotation.x = lerp(-2.3, -0.6, k);
  rig.armL.rotation.z = 0.35;
  rig.armR.rotation.z = -0.35;
  rig.legL.rotation.x = 0.15 * beat;
  rig.legR.rotation.x = -0.15 * beat;
  rig.headPivot.rotation.z = sway * 0.1;
}

// Stagger: drunk walk with heavy sideways wobble.
export function poseStagger(rig, t) {
  zeroPose(rig);
  const ph = t * 3.6;
  const sw = Math.sin(ph);
  const wob = Math.sin(t * 1.7);
  rig.legL.rotation.x = 0.5 * sw;
  rig.legR.rotation.x = -0.5 * sw;
  rig.spine.rotation.z = wob * 0.16;
  rig.spine.rotation.x = 0.1 + Math.sin(t * 2.3) * 0.06;
  rig.headPivot.rotation.z = wob * 0.12;
  rig.armL.rotation.z = 0.06 + Math.abs(wob) * 0.3;
  rig.armR.rotation.z = -0.06 - Math.abs(wob) * 0.3;
  rig.armL.rotation.x = -0.4 * sw;
  rig.armR.rotation.x = 0.4 * sw;
  rig.hips.position.y = D.hipY + Math.abs(Math.cos(ph)) * 0.03 - 0.03;
  rig.hips.rotation.z = wob * 0.06;
}

// Sleep: lying on the back (root pitched flat), slow breathing, rare stir.
export function poseSleep(rig, t) {
  zeroPose(rig);
  rig.root.rotation.x = -Math.PI / 2;
  rig.root.position.y = 0.12;
  const b = Math.sin(t * 1.4);
  rig.spine.rotation.x = 0.03 + b * 0.02;
  rig.armL.rotation.z = 0.12;
  rig.armR.rotation.z = -0.12;
  rig.legL.rotation.x = 0.05;
  rig.legR.rotation.x = -0.03;
  const stir = Math.max(0, Math.sin(t * 0.45));
  rig.armR.rotation.x = -stir * 0.25;
  rig.headPivot.rotation.z = 0.15;
}

// Jump: crouch, launch, tuck, land, recover. Lift is on the hips so no
// caller-side root motion is needed.
export function poseJump(rig, u) {
  zeroPose(rig);
  if (u < 0.22) { // crouch
    const k = smooth(u / 0.22);
    rig.hips.position.y = D.hipY - 0.13 * k;
    rig.spine.rotation.x = 0.2 * k;
    rig.armL.rotation.x = 0.5 * k;
    rig.armR.rotation.x = 0.5 * k;
    rig.legL.rotation.x = 0.35 * k;
    rig.legR.rotation.x = -0.3 * k;
  } else if (u < 0.62) { // airborne arc
    const k = (u - 0.22) / 0.4;
    const h = Math.sin(k * Math.PI);
    rig.hips.position.y = D.hipY - 0.13 + h * 0.58;
    rig.legL.rotation.x = lerp(0.35, 0.7, h);
    rig.legR.rotation.x = lerp(-0.3, -0.6, h);
    rig.armL.rotation.x = lerp(0.5, -1.45, h);
    rig.armR.rotation.x = lerp(0.5, -1.45, h);
    rig.armL.rotation.z = 0.06 + 0.35 * h;
    rig.armR.rotation.z = -0.06 - 0.35 * h;
    rig.spine.rotation.x = lerp(0.2, -0.08, h);
    rig.headPivot.rotation.x = -0.1 * h;
  } else if (u < 0.78) { // landing dip
    const k = easeOut((u - 0.62) / 0.16);
    rig.hips.position.y = lerp(D.hipY - 0.13, D.hipY - 0.11, k);
    rig.spine.rotation.x = lerp(-0.08, 0.18, k);
    rig.legL.rotation.x = lerp(0.7, 0.3, k);
    rig.legR.rotation.x = lerp(-0.6, -0.25, k);
    rig.armL.rotation.x = lerp(-1.45, 0.3, k);
    rig.armR.rotation.x = lerp(-1.45, 0.3, k);
    rig.armL.rotation.z = 0.41 - 0.35 * k;
    rig.armR.rotation.z = -0.41 + 0.35 * k;
  } else { // recover
    const k = smooth((u - 0.78) / 0.22);
    rig.hips.position.y = lerp(D.hipY - 0.11, D.hipY, k);
    rig.spine.rotation.x = lerp(0.18, 0, k);
    rig.legL.rotation.x = lerp(0.3, 0, k);
    rig.legR.rotation.x = lerp(-0.25, 0, k);
    rig.armL.rotation.x = lerp(0.3, 0, k);
    rig.armR.rotation.x = lerp(0.3, 0, k);
  }
}

// Bow shot: bow arm (right, weapon side) extends, string hand draws, loose,
// follow through. Motion only - no arrow projectile.
export function poseBow(rig, u) {
  zeroPose(rig);
  if (u < 0.2) { // raise bow, side stance
    const k = smooth(u / 0.2);
    rig.armR.rotation.x = lerp(0, -1.5, k);
    rig.armR.rotation.z = lerp(-0.06, 0, k);
    rig.armL.rotation.x = lerp(0, -1.1, k);
    rig.spine.rotation.y = lerp(0, -0.28, k);
    rig.headPivot.rotation.y = lerp(0, 0.28, k);
  } else if (u < 0.5) { // draw
    const k = smooth((u - 0.2) / 0.3);
    rig.armR.rotation.x = -1.5;
    rig.armL.rotation.x = lerp(-1.1, -1.45, k);
    rig.armL.rotation.z = lerp(0.06, 0.5, k);
    rig.spine.rotation.y = lerp(-0.28, -0.4, k);
    rig.spine.rotation.x = 0.04;
    rig.headPivot.rotation.y = lerp(0.28, 0.4, k);
    rig.hips.position.y = D.hipY - 0.05 * k;
    rig.legL.rotation.x = 0.22 * k;
    rig.legR.rotation.x = -0.2 * k;
  } else if (u < 0.62) { // loose, bow arm trembles
    const k = easeOut((u - 0.5) / 0.12);
    rig.armR.rotation.x = -1.5 + Math.sin(u * 90) * 0.04 * (1 - k);
    rig.armL.rotation.x = lerp(-1.45, -0.9, k);
    rig.armL.rotation.z = lerp(0.5, 0.15, k);
    rig.spine.rotation.y = lerp(-0.4, -0.3, k);
    rig.headPivot.rotation.y = 0.4;
    rig.hips.position.y = D.hipY - 0.05;
    rig.legL.rotation.x = 0.22;
    rig.legR.rotation.x = -0.2;
  } else { // follow through, lower
    const k = smooth((u - 0.62) / 0.38);
    rig.armR.rotation.x = lerp(-1.5, 0, k);
    rig.armR.rotation.z = lerp(0, -0.06, k);
    rig.armL.rotation.x = lerp(-0.9, 0, k);
    rig.armL.rotation.z = lerp(0.15, 0.06, k);
    rig.spine.rotation.y = lerp(-0.3, 0, k);
    rig.spine.rotation.x = lerp(0.04, 0, k);
    rig.headPivot.rotation.y = lerp(0.4, 0, k);
    rig.hips.position.y = lerp(D.hipY - 0.05, D.hipY, k);
    rig.legL.rotation.x = lerp(0.22, 0, k);
    rig.legR.rotation.x = lerp(-0.2, 0, k);
  }
}

// Spell cast: gather with both arms raised, push the spell forward.
export function poseCast(rig, u) {
  zeroPose(rig);
  if (u < 0.45) { // gather
    const k = smooth(u / 0.45);
    rig.armL.rotation.x = lerp(0, -2.3, k);
    rig.armR.rotation.x = lerp(0, -2.3, k);
    rig.armL.rotation.z = lerp(0.06, 0.45, k);
    rig.armR.rotation.z = lerp(-0.06, -0.45, k);
    rig.spine.rotation.x = lerp(0, -0.16, k);
    rig.headPivot.rotation.x = lerp(0, -0.2, k);
    rig.hips.position.y = D.hipY + 0.02 * k;
  } else if (u < 0.6) { // release forward
    const k = easeOut((u - 0.45) / 0.15);
    rig.armL.rotation.x = lerp(-2.3, -1.5, k);
    rig.armR.rotation.x = lerp(-2.3, -1.5, k);
    rig.armL.rotation.z = lerp(0.45, 0.12, k);
    rig.armR.rotation.z = lerp(-0.45, -0.12, k);
    rig.spine.rotation.x = lerp(-0.16, 0.22, k);
    rig.headPivot.rotation.x = lerp(-0.2, 0.05, k);
    rig.hips.position.y = lerp(D.hipY + 0.02, D.hipY - 0.08, k);
    rig.legL.rotation.x = 0.3 * k;
    rig.legR.rotation.x = -0.25 * k;
  } else if (u < 0.75) { // hold push
    rig.armL.rotation.x = -1.5;
    rig.armR.rotation.x = -1.5;
    rig.armL.rotation.z = 0.12;
    rig.armR.rotation.z = -0.12;
    rig.spine.rotation.x = 0.22;
    rig.headPivot.rotation.x = 0.05;
    rig.hips.position.y = D.hipY - 0.08;
    rig.legL.rotation.x = 0.3;
    rig.legR.rotation.x = -0.25;
  } else { // recover
    const k = smooth((u - 0.75) / 0.25);
    rig.armL.rotation.x = lerp(-1.5, 0, k);
    rig.armR.rotation.x = lerp(-1.5, 0, k);
    rig.armL.rotation.z = lerp(0.12, 0.06, k);
    rig.armR.rotation.z = lerp(-0.12, -0.06, k);
    rig.spine.rotation.x = lerp(0.22, 0, k);
    rig.headPivot.rotation.x = lerp(0.05, 0, k);
    rig.hips.position.y = lerp(D.hipY - 0.08, D.hipY, k);
    rig.legL.rotation.x = lerp(0.3, 0, k);
    rig.legR.rotation.x = lerp(-0.25, 0, k);
  }
}

// Block: shield arm up, crouch behind it, hold with a slight tremble.
export function poseBlock(rig, u) {
  zeroPose(rig);
  if (u < 0.25) { // raise
    const k = smooth(u / 0.25);
    rig.armL.rotation.x = -1.35 * k;
    rig.armL.rotation.z = 0.06 + 0.25 * k;
    rig.armR.rotation.x = 0.4 * k;
    rig.hips.position.y = D.hipY - 0.1 * k;
    rig.spine.rotation.x = 0.14 * k;
    rig.legL.rotation.x = 0.28 * k;
    rig.legR.rotation.x = -0.24 * k;
    rig.headPivot.rotation.x = -0.08 * k;
  } else if (u < 0.75) { // hold
    const s = Math.sin(u * 60) * 0.015;
    rig.armL.rotation.x = -1.35 + s;
    rig.armL.rotation.z = 0.31;
    rig.armR.rotation.x = 0.4;
    rig.hips.position.y = D.hipY - 0.1;
    rig.spine.rotation.x = 0.14;
    rig.legL.rotation.x = 0.28;
    rig.legR.rotation.x = -0.24;
    rig.headPivot.rotation.x = -0.08;
  } else { // lower
    const k = smooth((u - 0.75) / 0.25);
    rig.armL.rotation.x = lerp(-1.35, 0, k);
    rig.armL.rotation.z = lerp(0.31, 0.06, k);
    rig.armR.rotation.x = lerp(0.4, 0, k);
    rig.hips.position.y = lerp(D.hipY - 0.1, D.hipY, k);
    rig.spine.rotation.x = lerp(0.14, 0, k);
    rig.legL.rotation.x = lerp(0.28, 0, k);
    rig.legR.rotation.x = lerp(-0.24, 0, k);
    rig.headPivot.rotation.x = lerp(-0.08, 0, k);
  }
}

// Greet: polite bow, hold, rise.
export function poseGreet(rig, u) {
  zeroPose(rig);
  if (u < 0.3) {
    const k = smooth(u / 0.3);
    rig.spine.rotation.x = 0.62 * k;
    rig.headPivot.rotation.x = 0.25 * k;
    rig.armL.rotation.x = 0.35 * k;
    rig.armR.rotation.x = 0.35 * k;
    rig.hips.position.y = D.hipY - 0.04 * k;
  } else if (u < 0.6) {
    rig.spine.rotation.x = 0.62;
    rig.headPivot.rotation.x = 0.25;
    rig.armL.rotation.x = 0.35;
    rig.armR.rotation.x = 0.35;
    rig.hips.position.y = D.hipY - 0.04;
  } else {
    const k = smooth((u - 0.6) / 0.4);
    rig.spine.rotation.x = lerp(0.62, 0, k);
    rig.headPivot.rotation.x = lerp(0.25, 0, k);
    rig.armL.rotation.x = lerp(0.35, 0, k);
    rig.armR.rotation.x = lerp(0.35, 0, k);
    rig.hips.position.y = lerp(D.hipY - 0.04, D.hipY, k);
  }
}

// Die: stagger back, keel over, lie still. Root pitches flat like poseSleep.
export function poseDie(rig, u) {
  zeroPose(rig);
  if (u < 0.3) { // stagger
    const k = easeOut(u / 0.3);
    rig.spine.rotation.x = -0.3 * k;
    rig.armL.rotation.z = 0.06 + 0.5 * k;
    rig.armR.rotation.z = -0.06 - 0.5 * k;
    rig.headPivot.rotation.x = -0.3 * k;
    rig.root.rotation.x = -0.22 * k;
  } else if (u < 0.5) { // fall
    const k = easeIn((u - 0.3) / 0.2);
    rig.root.rotation.x = lerp(-0.22, -Math.PI / 2, k);
    rig.root.position.y = 0.12 * k;
    rig.armL.rotation.z = 0.56;
    rig.armR.rotation.z = -0.56;
    rig.spine.rotation.x = -0.3;
  } else { // lie still
    rig.root.rotation.x = -Math.PI / 2;
    rig.root.position.y = 0.12;
    rig.armL.rotation.z = 0.56;
    rig.armR.rotation.z = -0.56;
    const settle = clamp01((u - 0.5) / 0.15);
    rig.spine.rotation.x = -0.3 * (1 - settle);
  }
}

// Horizontal slash: pull the weapon across the chest, sweep it through.
export function poseSlash(rig, u) {
  zeroPose(rig);
  if (u < 0.35) { // windup: blade across the body, twist away
    const k = smooth(u / 0.35);
    rig.armR.rotation.x = lerp(0, -1.1, k);
    rig.armR.rotation.z = lerp(-0.06, 0.85, k);
    rig.spine.rotation.y = lerp(0, 0.45, k);
    rig.hips.position.y = D.hipY - 0.05 * k;
    rig.headPivot.rotation.y = lerp(0, -0.15, k);
  } else if (u < 0.55) { // sweep
    const k = easeOut((u - 0.35) / 0.2);
    rig.armR.rotation.x = lerp(-1.1, -1.35, k);
    rig.armR.rotation.z = lerp(0.85, -0.95, k);
    rig.spine.rotation.y = lerp(0.45, -0.5, k);
    rig.spine.rotation.x = lerp(0, 0.14, k);
    rig.hips.position.y = lerp(D.hipY - 0.05, D.hipY - 0.1, k);
    rig.legL.rotation.x = lerp(0, 0.3, k);
    rig.legR.rotation.x = lerp(0, -0.25, k);
    rig.headPivot.rotation.y = lerp(-0.15, 0.1, k);
  } else if (u < 0.7) { // hold through
    rig.armR.rotation.x = -1.35;
    rig.armR.rotation.z = -0.95;
    rig.spine.rotation.y = -0.5;
    rig.spine.rotation.x = 0.14;
    rig.hips.position.y = D.hipY - 0.1;
    rig.legL.rotation.x = 0.3;
    rig.legR.rotation.x = -0.25;
    rig.headPivot.rotation.y = 0.1;
  } else { // recover
    const k = smooth((u - 0.7) / 0.3);
    rig.armR.rotation.x = lerp(-1.35, 0, k);
    rig.armR.rotation.z = lerp(-0.95, -0.06, k);
    rig.spine.rotation.y = lerp(-0.5, 0, k);
    rig.spine.rotation.x = lerp(0.14, 0, k);
    rig.hips.position.y = lerp(D.hipY - 0.1, D.hipY, k);
    rig.legL.rotation.x = lerp(0.3, 0, k);
    rig.legR.rotation.x = lerp(-0.25, 0, k);
    rig.headPivot.rotation.y = lerp(0.1, 0, k);
  }
}

// Uppercut: drop low, rip the weapon upward.
export function poseUppercut(rig, u) {
  zeroPose(rig);
  if (u < 0.35) { // drop and coil
    const k = smooth(u / 0.35);
    rig.hips.position.y = D.hipY - 0.15 * k;
    rig.armR.rotation.x = lerp(0, 0.9, k);
    rig.spine.rotation.x = lerp(0, 0.24, k);
    rig.spine.rotation.y = lerp(0, 0.3, k);
    rig.legL.rotation.x = 0.4 * k;
    rig.legR.rotation.x = -0.35 * k;
    rig.headPivot.rotation.x = 0.12 * k;
  } else if (u < 0.55) { // rip upward
    const k = easeOut((u - 0.35) / 0.2);
    rig.hips.position.y = lerp(D.hipY - 0.15, D.hipY + 0.06, k);
    rig.armR.rotation.x = lerp(0.9, -2.5, k);
    rig.armR.rotation.z = lerp(-0.06, -0.3, k);
    rig.spine.rotation.x = lerp(0.24, -0.18, k);
    rig.spine.rotation.y = lerp(0.3, -0.2, k);
    rig.legL.rotation.x = lerp(0.4, -0.15, k);
    rig.legR.rotation.x = lerp(-0.35, 0.2, k);
    rig.headPivot.rotation.x = lerp(0.12, -0.22, k);
  } else if (u < 0.7) { // apex
    rig.hips.position.y = D.hipY + 0.06;
    rig.armR.rotation.x = -2.5;
    rig.armR.rotation.z = -0.3;
    rig.spine.rotation.x = -0.18;
    rig.spine.rotation.y = -0.2;
    rig.legL.rotation.x = -0.15;
    rig.legR.rotation.x = 0.2;
    rig.headPivot.rotation.x = -0.22;
  } else { // recover
    const k = smooth((u - 0.7) / 0.3);
    rig.hips.position.y = lerp(D.hipY + 0.06, D.hipY, k);
    rig.armR.rotation.x = lerp(-2.5, 0, k);
    rig.armR.rotation.z = lerp(-0.3, -0.06, k);
    rig.spine.rotation.x = lerp(-0.18, 0, k);
    rig.spine.rotation.y = lerp(-0.2, 0, k);
    rig.legL.rotation.x = lerp(-0.15, 0, k);
    rig.legR.rotation.x = lerp(0.2, 0, k);
    rig.headPivot.rotation.x = lerp(-0.22, 0, k);
  }
}

// Kick: shift weight, snap the right leg straight out.
export function poseKick(rig, u) {
  zeroPose(rig);
  if (u < 0.3) { // chamber (negative x swings a leg forward on this rig)
    const k = smooth(u / 0.3);
    rig.legR.rotation.x = 0.5 * k;
    rig.spine.rotation.x = -0.12 * k;
    rig.spine.rotation.y = 0.15 * k;
    rig.armL.rotation.x = -0.5 * k;
    rig.armR.rotation.x = 0.4 * k;
    rig.hips.position.y = D.hipY - 0.04 * k;
  } else if (u < 0.5) { // snap
    const k = easeOut((u - 0.3) / 0.2);
    rig.legR.rotation.x = lerp(0.5, -1.75, k);
    rig.spine.rotation.x = lerp(-0.12, -0.3, k);
    rig.spine.rotation.y = lerp(0.15, -0.2, k);
    rig.armL.rotation.x = lerp(-0.5, -1.0, k);
    rig.armR.rotation.x = lerp(0.4, 0.8, k);
    rig.hips.position.y = lerp(D.hipY - 0.04, D.hipY - 0.08, k);
    rig.headPivot.rotation.x = -0.1 * k;
  } else if (u < 0.65) { // full extension
    rig.legR.rotation.x = -1.75;
    rig.spine.rotation.x = -0.3;
    rig.spine.rotation.y = -0.2;
    rig.armL.rotation.x = -1.0;
    rig.armR.rotation.x = 0.8;
    rig.hips.position.y = D.hipY - 0.08;
    rig.headPivot.rotation.x = -0.1;
  } else { // recover
    const k = smooth((u - 0.65) / 0.35);
    rig.legR.rotation.x = lerp(-1.75, 0, k);
    rig.spine.rotation.x = lerp(-0.3, 0, k);
    rig.spine.rotation.y = lerp(-0.2, 0, k);
    rig.armL.rotation.x = lerp(-1.0, 0, k);
    rig.armR.rotation.x = lerp(0.8, 0, k);
    rig.hips.position.y = lerp(D.hipY - 0.08, D.hipY, k);
    rig.headPivot.rotation.x = lerp(-0.1, 0, k);
  }
}

// Throw: hurl the weapon overhead like a javelin.
export function poseThrow(rig, u) {
  zeroPose(rig);
  if (u < 0.4) { // draw back, arch
    const k = smooth(u / 0.4);
    rig.armR.rotation.x = lerp(0, 1.25, k);
    rig.armR.rotation.z = lerp(-0.06, -0.2, k);
    rig.spine.rotation.x = lerp(0, -0.22, k);
    rig.spine.rotation.y = lerp(0, 0.3, k);
    rig.armL.rotation.x = lerp(0, -0.9, k);
    rig.legL.rotation.x = 0.35 * k;
    rig.legR.rotation.x = -0.3 * k;
    rig.hips.position.y = D.hipY - 0.06 * k;
    rig.headPivot.rotation.x = -0.15 * k;
  } else if (u < 0.55) { // hurl
    const k = easeOut((u - 0.4) / 0.15);
    rig.armR.rotation.x = lerp(1.25, -1.7, k);
    rig.armR.rotation.z = lerp(-0.2, 0, k);
    rig.spine.rotation.x = lerp(-0.22, 0.3, k);
    rig.spine.rotation.y = lerp(0.3, -0.25, k);
    rig.armL.rotation.x = lerp(-0.9, 0.5, k);
    rig.legL.rotation.x = lerp(0.35, 0.6, k);
    rig.legR.rotation.x = lerp(-0.3, -0.45, k);
    rig.hips.position.y = lerp(D.hipY - 0.06, D.hipY - 0.12, k);
    rig.headPivot.rotation.x = lerp(-0.15, 0.08, k);
  } else if (u < 0.7) { // follow through
    rig.armR.rotation.x = -1.7;
    rig.spine.rotation.x = 0.3;
    rig.spine.rotation.y = -0.25;
    rig.armL.rotation.x = 0.5;
    rig.legL.rotation.x = 0.6;
    rig.legR.rotation.x = -0.45;
    rig.hips.position.y = D.hipY - 0.12;
    rig.headPivot.rotation.x = 0.08;
  } else { // recover
    const k = smooth((u - 0.7) / 0.3);
    rig.armR.rotation.x = lerp(-1.7, 0, k);
    rig.spine.rotation.x = lerp(0.3, 0, k);
    rig.spine.rotation.y = lerp(-0.25, 0, k);
    rig.armL.rotation.x = lerp(0.5, 0, k);
    rig.legL.rotation.x = lerp(0.6, 0, k);
    rig.legR.rotation.x = lerp(-0.45, 0, k);
    rig.hips.position.y = lerp(D.hipY - 0.12, D.hipY, k);
    rig.headPivot.rotation.x = lerp(0.08, 0, k);
  }
}

// Whirlwind: spin a full circle with both arms out. The caller resets the
// root yaw every frame, so the spin rides on top of it.
export function poseWhirlwind(rig, u) {
  zeroPose(rig);
  if (u < 0.2) { // crouch windup
    const k = smooth(u / 0.2);
    rig.hips.position.y = D.hipY - 0.12 * k;
    rig.spine.rotation.x = 0.16 * k;
    rig.armL.rotation.z = lerp(0.06, 0.5, k);
    rig.armR.rotation.z = lerp(-0.06, -0.5, k);
  } else if (u < 0.7) { // spin
    const k = (u - 0.2) / 0.5;
    rig.root.rotation.y += k * Math.PI * 2;
    rig.hips.position.y = D.hipY - 0.08 + Math.sin(k * Math.PI) * 0.04;
    rig.armL.rotation.x = -1.3;
    rig.armR.rotation.x = -1.3;
    rig.armL.rotation.z = 1.15;
    rig.armR.rotation.z = -1.15;
    rig.spine.rotation.x = 0.1;
    rig.headPivot.rotation.x = -0.08;
  } else { // plant and recover
    const k = smooth((u - 0.7) / 0.3);
    rig.hips.position.y = lerp(D.hipY - 0.08, D.hipY, k);
    rig.armL.rotation.x = lerp(-1.3, 0, k);
    rig.armR.rotation.x = lerp(-1.3, 0, k);
    rig.armL.rotation.z = lerp(1.15, 0.06, k);
    rig.armR.rotation.z = lerp(-1.15, -0.06, k);
    rig.spine.rotation.x = lerp(0.1, 0, k);
  }
}

// Shield bash: tuck behind the shield, shove it forward.
export function poseShieldbash(rig, u) {
  zeroPose(rig);
  if (u < 0.3) { // tuck
    const k = smooth(u / 0.3);
    rig.armL.rotation.x = lerp(0, -0.7, k);
    rig.armL.rotation.z = lerp(0.06, 0.3, k);
    rig.hips.position.y = D.hipY - 0.1 * k;
    rig.spine.rotation.x = 0.16 * k;
    rig.spine.rotation.y = 0.2 * k;
    rig.armR.rotation.x = 0.4 * k;
  } else if (u < 0.5) { // shove
    const k = easeOut((u - 0.3) / 0.2);
    rig.armL.rotation.x = lerp(-0.7, -1.5, k);
    rig.armL.rotation.z = lerp(0.3, 0.05, k);
    rig.hips.position.y = lerp(D.hipY - 0.1, D.hipY - 0.13, k);
    rig.spine.rotation.x = lerp(0.16, 0.3, k);
    rig.spine.rotation.y = lerp(0.2, -0.15, k);
    rig.legL.rotation.x = lerp(0, 0.5, k);
    rig.legR.rotation.x = lerp(0, -0.4, k);
    rig.armR.rotation.x = lerp(0.4, 0.7, k);
  } else if (u < 0.65) { // hold
    rig.armL.rotation.x = -1.5;
    rig.armL.rotation.z = 0.05;
    rig.hips.position.y = D.hipY - 0.13;
    rig.spine.rotation.x = 0.3;
    rig.spine.rotation.y = -0.15;
    rig.legL.rotation.x = 0.5;
    rig.legR.rotation.x = -0.4;
    rig.armR.rotation.x = 0.7;
  } else { // recover
    const k = smooth((u - 0.65) / 0.35);
    rig.armL.rotation.x = lerp(-1.5, 0, k);
    rig.armL.rotation.z = lerp(0.05, 0.06, k);
    rig.hips.position.y = lerp(D.hipY - 0.13, D.hipY, k);
    rig.spine.rotation.x = lerp(0.3, 0, k);
    rig.spine.rotation.y = lerp(-0.15, 0, k);
    rig.legL.rotation.x = lerp(0.5, 0, k);
    rig.legR.rotation.x = lerp(-0.4, 0, k);
    rig.armR.rotation.x = lerp(0.7, 0, k);
  }
}

export const CLIPS = { idle: poseIdle, walk: poseWalk, thrust: poseThrust, smash: poseSmash, charge: poseCharge, hit: poseHit, run: poseRun, wave: poseWave, cheer: poseCheer, dance: poseDance, stagger: poseStagger, sleep: poseSleep, jump: poseJump, bow: poseBow, cast: poseCast, block: poseBlock, greet: poseGreet, die: poseDie, slash: poseSlash, uppercut: poseUppercut, kick: poseKick, throw: poseThrow, whirlwind: poseWhirlwind, shieldbash: poseShieldbash };

// Clips driven by absolute time t (looping). The rest are one-shot clips
// driven by u = progress within the clip.
export const LOOPING_CLIPS = ['idle', 'walk', 'run', 'wave', 'cheer', 'dance', 'stagger', 'sleep'];

// knockback distance profile for a hit (meters), paired with poseHit
export function hitKnock(u) {
  if (u < 0.22) return easeOut(u / 0.22) * 0.34;
  if (u < 0.45) return 0.34;
  return lerp(0.34, 0, smooth((u - 0.45) / 0.55));
}
// forward lunge distance for thrust / charge
export function thrustLunge(u) {
  if (u < 0.32) return -0.12 * smooth(u / 0.32);
  if (u < 0.5) return lerp(-0.12, 0.48, easeOut((u - 0.32) / 0.18));
  if (u < 0.68) return 0.48;
  return lerp(0.48, 0, smooth((u - 0.68) / 0.32));
}
export function chargeDash(u) {
  if (u < 0.25) return -0.15 * smooth(u / 0.25);
  if (u < 0.72) return lerp(-0.15, 1.5, easeOut((u - 0.25) / 0.47));
  return lerp(1.5, 0, smooth((u - 0.72) / 0.28));
}

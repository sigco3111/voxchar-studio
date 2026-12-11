// spec.js — voxel character spec schema, presets, and appearance save/load codes.
// No three.js dependency: safe to use in Node (tests) and any runtime.
//
// A spec is plain JSON:
//   {
//     id: string, name: string,
//     scale: number,            // overall height multiplier (default 1)
//     build: { wide: number },  // width multiplier (default 1)
//     palette: { skin, hair, cloth, cloth2, leather, leather2, metal, metal2, wood, wood2, accent },
//     parts: { head, torso, legs, arms, weapon, shield, extras: [] },
//     attackClip: 'thrust' | 'smash' | 'charge'
//   }

import VOXEL_MODULES from './voxel-module-index.js';
export { VOXEL_MODULES };

export const PART_DEFS = {
  head: [
    ['helmKettle', '주전자 투구'],
    ['hood', '후드'],
    ['hair', '머리카락'],
    ['helmCorroded', '녹슨 투구'],
    ['drowned', '물에 잠긴 얼굴'],
  ],
  torso: [
    ['tunic', '튜닉 + 가죽 조끼'],
    ['leatherArmor', '가죽 갑옷'],
    ['plateCorroded', '녹슨 판금 갑옷'],
    ['rags', '누더기'],
  ],
  legs: [
    ['trousers', '바지 + 장화'],
    ['armored', '판금 다리'],
  ],
  arms: [
    ['cloth', '천 소매'],
    ['leather', '가죽 팔보호대'],
    ['plate', '판금 팔'],
  ],
  weapon: [
    ['spear', '창'],
    ['sword', '검'],
    ['mace', '메이스'],
    ['none', '없음'],
  ],
  shield: [
    ['roundWood', '둥근 나무 방패'],
    ['squareWood', '각진 나무 방패'],
    ['towerCorroded', '녹슨 탑 방패'],
    ['none', '없음'],
  ],
};
export const EXTRA_DEFS = [
  ['satchel', '소지품 가방'],
  ['barnacles', '따개비'],
  ['seaweed', '해초'],
  ['scarf', '스카프'],
];
for (const [id, def] of Object.entries(VOXEL_MODULES)) {
  const target = def.slot === 'extra' ? EXTRA_DEFS : PART_DEFS[def.slot];
  target.push([id, def.label]);
}

// Imported accessories in the same position replace each other, not stack.
// The same rule is used by the editor, decoder and any standalone consumer.
export function withExtra(extras, id) {
  const socket = VOXEL_MODULES[id]?.socket;
  return [...extras.filter(x => x !== id && (!socket || VOXEL_MODULES[x]?.socket !== socket)), id];
}

export const CLIP_DEFS = [
  ['idle', '대기'],
  ['walk', '걷기'],
  ['thrust', '찌르기'],
  ['smash', '내려치기'],
  ['charge', '돌진'],
  ['hit', '피격'],
];
export const ATTACK_CLIPS = ['thrust', 'smash', 'charge'];

export const PALETTE_KEYS = [
  ['skin', '피부'],
  ['hair', '머리카락'],
  ['cloth', '옷'],
  ['cloth2', '하의'],
  ['leather', '가죽'],
  ['leather2', '가죽(어두운)'],
  ['metal', '금속'],
  ['metal2', '금속(어두운)'],
  ['wood', '나무'],
  ['wood2', '나무(어두운)'],
  ['accent', '장식'],
];
// Swatches offered as one-click picks in the editor (any #rrggbb also works).
export const PALETTE_SWATCHES = {
  cloth: ['#4a7d5c', '#3d4f6e', '#7a3b3b', '#6b5a2e', '#503a5e', '#4a5f56'],
  cloth2: ['#3d4f6e', '#4a7d5c', '#5e5036', '#40352e', '#3a4a44', '#5a3030'],
  metal: ['#9aa3ad', '#b8a06a', '#7d9a86', '#7a6a8a'],
  accent: ['#c9a44a', '#59f2c9', '#d06a4a', '#7ab8d9'],
};

export const DEFAULT_PALETTE = {
  skin: '#d9a066', hair: '#5c452b',
  cloth: '#4a7d5c', cloth2: '#3d4f6e',
  leather: '#7a5230', leather2: '#5f4730',
  metal: '#9aa3ad', metal2: '#6e7780',
  wood: '#8a6b42', wood2: '#6d5433',
  accent: '#c9a44a',
};

// Preset characters from "스물여덟 번째 밤" (28th night).
export const PRESETS = {
  militia: {
    id: 'militia', name: '민병대원', scale: 1.0,
    palette: { ...DEFAULT_PALETTE },
    parts: { head: 'helmKettle', torso: 'tunic', legs: 'trousers', arms: 'leather', weapon: 'spear', shield: 'roundWood', extras: ['satchel'] },
    attackClip: 'thrust',
  },
  watcher: {
    id: 'watcher', name: '종탑 파수꾼', scale: 1.22, build: { wide: 1.22 },
    palette: {
      skin: '#93a68d', hair: '#41523f', cloth: '#4a5f56', cloth2: '#3a4a44',
      leather: '#5d5644', leather2: '#4a4438', metal: '#7d9a86', metal2: '#5e7a66',
      wood: '#6e5c44', wood2: '#59492f', accent: '#59f2c9',
    },
    parts: { head: 'helmCorroded', torso: 'plateCorroded', legs: 'armored', arms: 'plate', weapon: 'mace', shield: 'towerCorroded', extras: ['barnacles', 'seaweed'] },
    attackClip: 'charge',
  },
};

const PART_KEYS = Object.keys(PART_DEFS);
const PAL_KEY_NAMES = PALETTE_KEYS.map(([k]) => k);
const HEX = /^#[0-9a-fA-F]{6}$/;

export function cloneSpec(spec) {
  return JSON.parse(JSON.stringify(spec));
}

// Fill missing fields of a partial spec with defaults; returns a new object.
export function normalizeSpec(partial = {}) {
  const base = cloneSpec(PRESETS.militia);
  const out = { ...base, ...partial };
  out.palette = { ...DEFAULT_PALETTE, ...(partial.palette || {}) };
  out.parts = { ...base.parts, ...(partial.parts || {}) };
  out.parts.extras = Array.isArray(partial.parts?.extras) ? partial.parts.extras.reduce(withExtra, []) : [];
  if (!out.build) delete out.build;
  if (typeof out.scale !== 'number' || !(out.scale > 0.2 && out.scale <= 3)) out.scale = 1;
  if (typeof out.name !== 'string' || !out.name) out.name = '캐릭터';
  if (typeof out.id !== 'string' || !out.id) out.id = 'char-' + Math.random().toString(36).slice(2, 8);
  if (!ATTACK_CLIPS.includes(out.attackClip)) out.attackClip = 'thrust';
  return out;
}

// Structural validation against the part registry (unknown part keys rejected).
export function validateSpec(spec) {
  if (!spec || typeof spec !== 'object') return false;
  const p = spec.parts, c = spec.palette;
  if (!p || !c) return false;
  for (const k of PART_KEYS) {
    if (!PART_DEFS[k].some(([v]) => v === p[k])) return false;
  }
  if (p.extras && (!Array.isArray(p.extras) || !p.extras.every((x) => EXTRA_DEFS.some(([v]) => v === x)))) return false;
  for (const k of PAL_KEY_NAMES) {
    if (typeof c[k] !== 'string' || !HEX.test(c[k])) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Appearance codes: base64url(JSON), compact keys, version 1.
// Carries name/scale/build/attackClip as well as parts+palette so a saved
// character comes back whole in any tool or game that imports lib/spec.js.
function b64encode(str) {
  if (typeof btoa === 'function') return btoa(unescape(encodeURIComponent(str)));
  return Buffer.from(str, 'utf8').toString('base64');
}
function b64decode(b64) {
  if (typeof atob === 'function') return decodeURIComponent(escape(atob(b64)));
  return Buffer.from(b64, 'base64').toString('utf8');
}

export function encodeSpec(spec) {
  const data = { v: 1, p: {}, c: {} };
  for (const k of PART_KEYS) data.p[k] = spec.parts[k];
  if (Array.isArray(spec.parts.extras) && spec.parts.extras.length) data.p.extras = spec.parts.extras;
  for (const k of PAL_KEY_NAMES) data.c[k] = spec.palette[k];
  if (typeof spec.name === 'string' && spec.name) data.n = spec.name;
  if (typeof spec.scale === 'number' && spec.scale !== 1) data.s = spec.scale;
  if (spec.build && typeof spec.build.wide === 'number' && spec.build.wide !== 1) data.w = spec.build.wide;
  if (ATTACK_CLIPS.includes(spec.attackClip)) data.a = spec.attackClip;
  return b64encode(JSON.stringify(data)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeSpec(code) {
  const b64 = String(code).trim().replace(/-/g, '+').replace(/_/g, '/');
  let data;
  try { data = JSON.parse(b64decode(b64)); } catch { throw new Error('코드 형식이 올바르지 않습니다'); }
  if (!data || typeof data !== 'object' || data.v !== 1 || !data.p || !data.c || typeof data.p !== 'object' || typeof data.c !== 'object') {
    throw new Error('코드 형식이 올바르지 않습니다');
  }
  const out = { parts: {}, palette: {} };
  for (const k of PART_KEYS) {
    const v = data.p[k];
    if (typeof v !== 'string') throw new Error('코드 형식이 올바르지 않습니다');
    out.parts[k] = v;
  }
  out.parts.extras = Array.isArray(data.p.extras) ? data.p.extras.filter((v) => typeof v === 'string') : [];
  for (const k of PAL_KEY_NAMES) {
    const v = data.c[k];
    if (typeof v !== 'string' || !HEX.test(v)) throw new Error('코드 형식이 올바르지 않습니다');
    out.palette[k] = v.toLowerCase();
  }
  if (typeof data.n === 'string') out.name = data.n;
  if (typeof data.s === 'number') out.scale = data.s;
  if (typeof data.w === 'number') out.build = { wide: data.w };
  if (ATTACK_CLIPS.includes(data.a)) out.attackClip = data.a;
  if (!validateSpec(out)) throw new Error('이 버전에서 사용할 수 없는 파츠가 포함된 코드입니다');
  return out; // partial spec; pass through normalizeSpec() before buildCharacter
}

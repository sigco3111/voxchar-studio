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
  ['run', '달리기'],
  ['jump', '점프'],
  ['thrust', '찌르기'],
  ['smash', '내려치기'],
  ['charge', '돌진'],
  ['bow', '활 쏘기'],
  ['cast', '마법 시전'],
  ['slash', '베기'],
  ['uppercut', '올려치기'],
  ['throw', '투척'],
  ['whirlwind', '회전 베기'],
  ['shieldbash', '방패 강타'],
  ['kick', '발차기'],
  ['block', '방어'],
  ['hit', '피격'],
  ['die', '쓰러지기'],
  ['greet', '절하기'],
  ['wave', '인사'],
  ['cheer', '응원'],
  ['dance', '춤'],
  ['stagger', '비틀거리기'],
  ['sleep', '잠들기'],
];
export const ATTACK_CLIPS = ['thrust', 'smash', 'charge', 'bow', 'cast', 'slash', 'uppercut', 'throw', 'whirlwind', 'shieldbash', 'kick'];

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

// Preset characters shipped with the editor.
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

// ---------------------------------------------------------------------------
// Random character generation. Two modes:
//   full  — every slot picks independently from all registered parts/palette.
//   theme — one coherent set is picked first (monster sets, knight, villager,
//           mage, pirate, ...); each slot then picks inside that theme.
// Both return plain partial specs: pass through normalizeSpec() and they
// validate and encode like hand-made ones.
const SKIN_TONES = ['#d9a066', '#c98d5f', '#8a5a3a', '#e8b88a', '#93a68d', '#b5bfc9', '#7a8a6a'];
const HAIR_TONES = ['#5c452b', '#2f2620', '#8a6b42', '#41523f', '#7a3b3b', '#b8b0a0', '#3d4f6e'];
const CLOTH_TONES = ['#4a7d5c', '#3d4f6e', '#7a3b3b', '#6b5a2e', '#503a5e', '#4a5f56', '#5e5036', '#3a4a44', '#5a3030'];
const METAL_TONES = ['#9aa3ad', '#b8a06a', '#7d9a86', '#7a6a8a', '#6e7780'];
const WOOD_TONES = ['#8a6b42', '#6d5433', '#7a5230', '#5c452b'];

export function randomPalette(rng = Math.random) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const hex = () => '#' + Math.floor(rng() * 0xffffff).toString(16).padStart(6, '0');
  const wild = () => (rng() < 0.18 ? hex() : null);
  const cloth = pick(CLOTH_TONES);
  return {
    skin: wild() || pick(SKIN_TONES),
    hair: wild() || pick(HAIR_TONES),
    cloth,
    cloth2: wild() || pick(CLOTH_TONES.filter((c) => c !== cloth)),
    leather: pick(WOOD_TONES), leather2: pick(WOOD_TONES),
    metal: pick(METAL_TONES), metal2: pick(METAL_TONES),
    wood: pick(WOOD_TONES), wood2: pick(WOOD_TONES),
    accent: pick(['#c9a44a', '#59f2c9', '#d06a4a', '#7ab8d9', '#e8e0c8']),
  };
}

// Every slot lists its in-theme options; one is picked per slot. `extras`
// lists whole decoration sets (socket-consistent). `palette` lists options.
export const RANDOM_THEMES = [
  { label: '고블린', head: ['cwGoblinHead'], torso: ['cwGoblinBody'], legs: ['cwGoblinLeg'], arms: ['cwGoblinArm'],
    weapon: ['fmKnife', 'cwSwordWood', 'cwAxeWood'], shield: ['none', 'fmMeleeShield'],
    extras: [[], ['fmPouch'], ['fmPouch', 'zdPotionGreen']] },
  { label: '좀비', head: ['cwZombieHead'], torso: ['cwZombieBody'], legs: ['cwZombieLeg'], arms: ['cwZombieArm'],
    weapon: ['fmShovel', 'cwShovelWood', 'fmAxe'], shield: ['none'],
    extras: [[], ['fmBook']] },
  { label: '악마', head: ['cwDemonHead'], torso: ['cwDemonBody'], legs: ['cwDemonLeg'], arms: ['cwDemonArm'],
    weapon: ['fmAxe', 'zaTrident', 'cwAxeGold'], shield: ['none'],
    extras: [[], ['zdPotionRed']] },
  { label: '설인', head: ['cwYetiHead'], torso: ['cwYetiBody'], legs: ['cwYetiLeg'], arms: ['cwYetiArm'],
    weapon: ['cwPickaxeStone', 'cwPickaxeDiamond', 'zaWarHammer'], shield: ['none'],
    extras: [[], ['fmBook', 'zdPotionBlue']] },
  { label: '해골', head: ['cwSkeletonHead'], torso: ['cwSkeletonBody'], legs: ['cwSkeletonLeg'], arms: ['cwSkeletonArm'],
    weapon: ['cwSwordStone', 'fmBow', 'cwAxeStone'], shield: ['fmTargetShield', 'none'],
    extras: [[], ['zdScroll', 'zdPotionGreen']] },
  { label: '마법사', head: ['cwWizardHead'], torso: ['cwWizardBody'], legs: ['cwWizardLeg'], arms: ['cwWizardArm'],
    weapon: ['fmTorch', 'zaOrbStaff', 'zaSkullStaff', 'zaStarWand', 'zaDruidStaff'], shield: ['none'],
    extras: [['fmLedger'], ['fmBook', 'zdPotionPurple'], ['zaSpellBook'], ['zdPotionBlue', 'zaSpellBook']] },
  { label: '거인', head: ['cwGiantHead'], torso: ['cwGiantBody'], legs: ['cwGiantLeg'], arms: ['cwGiantArm'],
    weapon: ['cwAxeStone', 'zaGreatsword', 'zaBattleAxe', 'cwSwordStone'], shield: ['none', 'zaShieldTower'],
    extras: [[], ['fmFlourSack']] },
  { label: '기사', head: ['helmKettle', 'cwSkeletonArmor'], torso: ['plateCorroded', 'leatherArmor'], legs: ['armored'], arms: ['plate'],
    weapon: ['cwSwordGold', 'cwSwordDiamond', 'zaGreatsword', 'sword'], shield: ['squareWood', 'towerCorroded', 'zaShieldTower', 'zaShieldKite'],
    extras: [[], ['zaHatGreatHelm'], ['zaCape'], ['zaHatWinged', 'zaCape']],
    palette: [{ cloth: '#3d4f6e', metal: '#9aa3ad' }, { cloth: '#7a3b3b', metal: '#b8a06a' }] },
  { label: '마을 사람', head: ['hair', 'hood'], torso: ['tunic', 'rags'], legs: ['trousers'], arms: ['cloth', 'leather'],
    weapon: ['fmHoe', 'fmBroom', 'fmShovel', 'spear', 'fmFishingPole', 'fmPickaxe2'], shield: ['none', 'roundWood'],
    extras: [[], ['satchel'], ['fmBucket'], ['fmFlourSack'], ['fmPouch'], ['zaHatStraw'], ['zaHatCowboy']] },
  { label: '광부', head: ['helmKettle', 'hair'], torso: ['tunic', 'leatherArmor'], legs: ['trousers'], arms: ['leather'],
    weapon: ['cwPickaxeWood', 'cwPickaxeStone', 'cwPickaxeGold', 'cwPickaxeDiamond', 'fmPickaxe2', 'zaWarHammer'], shield: ['none'],
    extras: [['zdLantern'], ['zaHatMiner', 'zdLantern'], ['fmPouch', 'zdLantern']] },
  { label: '해적', head: ['hair', 'hood'], torso: ['tunic', 'leatherArmor'], legs: ['trousers'], arms: ['cloth', 'leather'],
    weapon: ['zaCutlass', 'fmKnife', 'sword'], shield: ['zaShieldBuckler', 'none'],
    extras: [['zaHatTricorn'], ['fmPouch', 'zaHatTricorn'], ['zdSackCoins']] },
  { label: '수행자', head: ['hair', 'hood', 'drowned'], torso: ['rags', 'tunic'], legs: ['trousers'], arms: ['cloth'],
    weapon: ['zaBoStaff', 'zaSickle', 'zaKatana', 'zaSpear2'], shield: ['none'],
    extras: [[], ['zaScrollCase'], ['zaHatStraw'], ['fmScroll']] },
  { label: '물에 잠긴 파수꾼', head: ['helmCorroded', 'drowned'], torso: ['plateCorroded', 'rags'], legs: ['armored'], arms: ['plate'],
    weapon: ['mace', 'fmTorch'], shield: ['towerCorroded'],
    extras: [['barnacles', 'seaweed'], ['barnacles'], ['seaweed', 'zdLantern']],
    palette: [{ cloth: '#4a5f56', cloth2: '#3a4a44', metal: '#7d9a86', accent: '#59f2c9' }] },
  { label: '궁수', head: ['hood', 'hair'], torso: ['tunic', 'leatherArmor'], legs: ['trousers'], arms: ['cloth', 'leather'],
    weapon: ['fmBow', 'zaLongbow', 'zaCrossbow'], shield: ['none'],
    extras: [['zaQuiver'], ['zaQuiver', 'fmPouch'], ['zaHatHood', 'zaQuiver']] },
  { label: '치비 기사', head: ['zaKnightHead'], torso: ['zaKnightTorso'], legs: ['zaKnightLeg'], arms: ['zaKnightArm'],
    weapon: ['zaSword2', 'zaFlangedMace', 'cwSwordGold'], shield: ['zaShieldKite', 'zaShieldTower'],
    extras: [[], ['zaCape'], ['zdCrown']] },
  { label: '치비 마법사', head: ['zaWizardHead'], torso: ['zaWizardTorso'], legs: ['zaWizardLeg'], arms: ['zaWizardArm'],
    weapon: ['zaStarWand', 'zaOrbStaff', 'zaTorch'], shield: ['none'],
    extras: [[], ['zaSpellBook'], ['zdPotionPurple', 'zaSpellBook']] },
  { label: '치비 성직자', head: ['zaClericHead'], torso: ['zaClericTorso'], legs: ['zaClericLeg'], arms: ['zaClericArm'],
    weapon: ['zaBoStaff', 'zaTotemStaff', 'fmTorch'], shield: ['zaShieldSun', 'none'],
    extras: [[], ['fmScroll'], ['zaHatCrown']] },
  { label: '치비 궁수', head: ['zaRangerHead'], torso: ['zaRangerTorso'], legs: ['zaRangerLeg'], arms: ['zaRangerArm'],
    weapon: ['zaLongbow', 'fmBow', 'zaKunai'], shield: ['none'],
    extras: [['zaQuiver'], ['zaQuiver', 'zaHatHood'], ['fmPouch']] },
  { label: '치비 성기사', head: ['zaPaladinHead'], torso: ['zaPaladinTorso'], legs: ['zaPaladinLeg'], arms: ['zaPaladinArm'],
    weapon: ['zaSword2', 'zaWarHammer', 'cwSwordGold'], shield: ['zaShieldSun', 'zaShieldKite'],
    extras: [[], ['zaCape'], ['zdCrown']] },
  { label: '치비 닌자', head: ['zaNinjaHead'], torso: ['zaNinjaTorso'], legs: ['zaNinjaLeg'], arms: ['zaNinjaArm'],
    weapon: ['zaKunai', 'zaTwinDaggers', 'zaShuriken'], shield: ['none'],
    extras: [[], ['zaHatHood']] },
  { label: '치비 사무라이', head: ['zaSamuraiHead'], torso: ['zaSamuraiTorso'], legs: ['zaSamuraiLeg'], arms: ['zaSamuraiArm'],
    weapon: ['zaKatana', 'zaSword2'], shield: ['none'],
    extras: [[], ['zaCape']] },
  { label: '치비 바이킹', head: ['zaVikingHead'], torso: ['zaVikingTorso'], legs: ['zaVikingLeg'], arms: ['zaVikingArm'],
    weapon: ['zaBeardedAxe', 'zaBattleAxe', 'cwAxeWood'], shield: ['fmMeleeShield', 'none'],
    extras: [[], ['zdIdol']] },
  { label: '치비 도적', head: ['zaRogueHead'], torso: ['zaRogueTorso'], legs: ['zaRogueLeg'], arms: ['zaRogueArm'],
    weapon: ['zaKunai', 'fmKnife', 'zaTwinDaggers'], shield: ['none'],
    extras: [[], ['fmPouch'], ['zaHatHood']] },
  { label: '치비 수도승', head: ['zaMonkHead'], torso: ['zaMonkTorso'], legs: ['zaMonkLeg'], arms: ['zaMonkArm'],
    weapon: ['zaBoStaff', 'zaSpear2'], shield: ['none'],
    extras: [[], ['fmScroll']] },
  { label: '치비 강령술사', head: ['zaNecromancerHead'], torso: ['zaNecromancerTorso'], legs: ['zaNecromancerLeg'], arms: ['zaNecromancerArm'],
    weapon: ['zaSkullStaff', 'zaScythe', 'zaOrbStaff'], shield: ['none'],
    extras: [[], ['zaSpellBook'], ['zdPotionPurple']] },
  { label: '치비 주술사', head: ['zaShamanHead'], torso: ['zaShamanTorso'], legs: ['zaShamanLeg'], arms: ['zaShamanArm'],
    weapon: ['zaTotemStaff', 'zaDruidStaff', 'zaTorch'], shield: ['none'],
    extras: [[], ['zdIdol'], ['fmMug']] },
  { label: '치비 연금술사', head: ['zaAlchemistHead'], torso: ['zaAlchemistTorso'], legs: ['zaAlchemistLeg'], arms: ['zaAlchemistArm'],
    weapon: ['zaSpyglass', 'fmTorch'], shield: ['none'],
    extras: [['zdPotionGreen'], ['zdPotionPurple', 'fmBook'], ['fmBook']] },
  { label: '치비 기술자', head: ['zaEngineerHead'], torso: ['zaEngineerTorso'], legs: ['zaEngineerLeg'], arms: ['zaEngineerArm'],
    weapon: ['fmHammer', 'zaSpyglass', 'fmShovel'], shield: ['none'],
    extras: [[], ['fmPouch'], ['zaLantern']] },
];

// Build a random partial spec. mode: 'full' | 'theme'.
export function randomSpec(mode, rng = Math.random) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const parts = {};
  let palette = randomPalette(rng);
  let name = '랜덤 조합';
  if (mode === 'theme') {
    const t = pick(RANDOM_THEMES);
    for (const k of ['head', 'torso', 'legs', 'arms', 'weapon', 'shield']) parts[k] = pick(t[k]);
    parts.extras = [...pick(t.extras || [[]])];
    if (t.palette) palette = { ...palette, ...pick(t.palette) };
    name = t.label;
  } else {
    for (const k of PART_KEYS) parts[k] = pick(PART_DEFS[k])[0];
    // 0-3 decorations, never two on the same imported socket.
    const want = rng() < 0.3 ? 0 : 1 + Math.floor(rng() * 3);
    const shuffled = [...EXTRA_DEFS].sort(() => rng() - 0.5);
    const extras = [];
    for (const [id] of shuffled) {
      if (extras.length >= want) break;
      if (extras.includes(id)) continue;
      const socket = VOXEL_MODULES[id]?.socket;
      if (socket && extras.some((x) => VOXEL_MODULES[x]?.socket === socket)) continue;
      extras.push(id);
    }
    parts.extras = extras;
  }
  const scale = Math.round((0.85 + rng() * 0.4) * 100) / 100;
  const wide = Math.round((0.85 + rng() * 0.45) * 100) / 100;
  return {
    name, scale, parts, palette,
    build: wide === 1 ? undefined : { wide },
    attackClip: pick(ATTACK_CLIPS),
  };
}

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

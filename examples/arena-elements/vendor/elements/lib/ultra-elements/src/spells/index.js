// The spell registry. Every module under src/spells (and its subfolders) whose default export
// has a create() is a spell; nothing to edit here when adding one (CONTRIBUTING.md).
// A module belongs to `element` (defaults to its own id, for the ten founding elements) and
// sorts by `order`, then name. Each of its `forms` is one entry in the spell browser.
export const ELEMENTS = [
  { id: 'lightning', name: 'Lightning', hue: '#7fb4ff', key: '1' },
  { id: 'fire', name: 'Fire', hue: '#ff7a1a', key: '2' },
  { id: 'water', name: 'Water', hue: '#2fa8ff', key: '3' },
  { id: 'ice', name: 'Ice', hue: '#9ff0ff', key: '4' },
  { id: 'earth', name: 'Earth', hue: '#c08a4a', key: '5' },
  { id: 'wind', name: 'Wind', hue: '#c8f5e4', key: '6' },
  { id: 'void', name: 'Void', hue: '#8a3dff', key: '7' },
  { id: 'light', name: 'Light', hue: '#ffe08a', key: '8' },
  { id: 'acid', name: 'Acid', hue: '#8aff3c', key: '9' },
  { id: 'arcane', name: 'Arcane', hue: '#ff4fd8', key: '0' },
  { id: 'hybrid', name: 'Hybrid', hue: '#ffffff', key: 'h' },
];

// Static ESM registry of every shipped Elements-KO spell module (no Vite required).
import s0 from './lightning.js';
import s1 from './lightning/ball-lightning.js';
import s2 from './lightning/thunderstorm.js';
import s3 from './fire.js';
import s4 from './fire/phoenix.js';
import s5 from './fire/ember-swarm.js';
import s6 from './water.js';
import s7 from './water/tsunami.js';
import s8 from './ice.js';
import s9 from './ice/absolute-zero.js';
import s10 from './ice/blizzard.js';
import s11 from './earth.js';
import s12 from './earth/fissure.js';
import s13 from './earth/lava-geyser.js';
import s14 from './wind.js';
import s15 from './wind/dust-devils.js';
import s16 from './void.js';
import s17 from './void/portal.js';
import s18 from './light.js';
import s19 from './light/solar-flare.js';
import s20 from './light/aurora-veil.js';
import s21 from './light/supernova.js';
import s22 from './acid.js';
import s23 from './acid/plague-swarm.js';
import s24 from './arcane.js';
import s25 from './arcane/starfall.js';
import s26 from './hybrid/frozen-lightning.js';
import s27 from './hybrid/fire-tornado.js';
import s28 from './hybrid/black-flame.js';
const modules = [s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20, s21, s22, s23, s24, s25, s26, s27, s28].map(spell => ({default: spell}));
const rank = Object.fromEntries(ELEMENTS.map((e, i) => [e.id, i]));

export const SPELLS = Object.values(modules)
  .map((m) => m.default)
  .filter((s) => s && typeof s.create === 'function')
  .map((s) => { s.element ??= s.id; return s; })
  .filter((s) => s.element in rank)
  .sort((a, b) => rank[a.element] - rank[b.element] || (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name));

// one browser entry per (module, form)
export const ENTRIES = SPELLS.flatMap((s) => (s.forms?.length ? s.forms : [s.name]).map((form) => ({
  spell: s, form: s.forms?.length ? form : '', name: s.forms?.length ? form : s.name, element: s.element, key: `${s.id}:${form}`,
})));

// Static subpath smoke and pixel regressions. Uses a local Chrome and does not change the repo.
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import { effects as pixelEffects } from '../assets/vfx/pixelfx/runtime/src/fx/index.js';
import { clearFrame, composite, createFrame, createFx } from '../assets/vfx/pixelfx/runtime/src/core/fx.js';
import { EFFECTS as arenaEffects } from '../assets/vfx/effekseer/catalog.js';
import { SPELL_KO } from '../examples/arena-elements/vendor/elements/names-ko.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const prefix = '/voxchar-studio/';
const shots = process.env.SHOTS || path.join(root, 'capture', 'shots', 'effects');
await mkdir(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.ogg': 'audio/ogg' };
const server = http.createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    if (!url.startsWith(prefix)) throw Error();
    const file = path.resolve(root, url.slice(prefix.length).replace(/\/$/, '/index.html') || 'index.html');
    if (!file.startsWith(root)) throw Error();
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}${prefix}`;
const chrome = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
let browser;
const completed = [];
const pass = name => { completed.push(name); console.log('PASS', name); };
const errors = [];
async function open(route, mobile = false) {
  const page = await browser.newPage();
  await page.setViewport(mobile ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { width: 1000, height: 620 });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(base + route, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 30000 });
  return page;
}
const png = page => page.evaluate(() => document.querySelector('#app canvas').toDataURL('image/png'));
const shot = (page, name) => page.screenshot({ path: path.join(shots, `${name}.png`) });
try {
  assert.equal(Object.keys(pixelEffects).length, 244);
  for (const [id, mod] of Object.entries(pixelEffects)) {
    const { size: [w, h], origin: [x, y], duration } = mod.meta;
    const instance = createFx(mod, { x, y, seed: 71 });
    const scene = createFrame(w, h), rgba = new Uint8Array(w * h * 4);
    let visible = false;
    for (let step = 0; step < 20 && !visible; step++) {
      instance.update(duration / 20);
      instance.draw(clearFrame(scene));
      composite(scene, rgba);
      for (let p = 3; p < rgba.length; p += 4) if (rgba[p] > 0) { visible = true; break; }
    }
    assert.ok(visible, `PixelFX effect did not paint: ${id}`);
  }
  assert.equal(arenaEffects.length, 33);
  for (const effect of arenaEffects) assert.ok(existsSync(path.join(root, 'assets/vfx/effekseer/effects', effect.file)), effect.file);
  pass('PixelFX: 244 effects painted visible pixels; Effekseer: 33 registered samples present');
  browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
  const editor = await open('editor/?capture=1&mode=preview&solo=1&motion=slash&t=.54');
  assert.deepEqual(await editor.evaluate(() => window.__activePixels()), ['sword-slash']);
  const code = await editor.evaluate(() => window.__getCode(1));
  await shot(editor, 'pixel-slash');
  await editor.evaluate(() => { window.__setPreview(0, 'jump'); window.__setTime(0.87); });
  assert.deepEqual(await editor.evaluate(() => window.__activePixels()), ['ground-slam']);
  await shot(editor, 'pixel-landing');
  await editor.close();
  pass('PixelFX preview: slash and landing');
  const on = await open('editor/?capture=1&mode=seq&t=2.84');
  assert.deepEqual(await on.evaluate(() => window.__activePixels()), ['hit-spark', 'hit-spark']);
  await shot(on, 'pixel-combat');
  const withFx = await png(on);
  await on.close();
  const off = await open('editor/?capture=1&mode=seq&t=2.84&fx=0');
  assert.deepEqual(await off.evaluate(() => window.__activePixels()), []);
  assert.notEqual(await png(off), withFx);
  await off.close();
  const view = await open('editor/');
  const exportResult = await view.evaluate(() => {
    const click = HTMLAnchorElement.prototype.click;
    let result;
    HTMLAnchorElement.prototype.click = function () { if (this.download) result = [this.download, this.href.startsWith('data:image/png;base64,')]; };
    try { document.querySelector('#btn-png').click(); return result; }
    finally { HTMLAnchorElement.prototype.click = click; }
  });
  assert.deepEqual(exportResult, ['민병대원.png', true]);
  await view.click('#pixel-catalog summary');
  await view.waitForFunction(() => document.querySelector('#pixel-pick').options.length === 245);
  await view.select('#pixel-pick', 'moves/fireball-throw');
  await view.click('#pixel-preview');
  await view.waitForFunction(() => document.querySelector('#pixel-preview').dataset.played === '1');
  await view.click('#btn-pixels');
  assert.equal(await view.$eval('#pixel-preview', b => b.disabled), true);
  await view.close();
  pass('PixelFX combat, PNG export and full catalog preview/toggle');

  const arena = await open('examples/arena-reuse/?capture=1&fx=1&motion=slash&t=.72');
  assert.deepEqual(await arena.evaluate(() => window.__vfxStatus()), { load: 'ready', active: 'spark-hit' });
  assert.equal(await arena.evaluate(c => { window.__loadCode(c); return window.__getCode(); }, code), code);
  const data = await png(arena);
  await shot(arena, 'effekseer-impact');
  await arena.evaluate(() => { window.__setMotion('block'); window.__setTime(.91); });
  assert.equal(await arena.evaluate(() => window.__vfxStatus().active), 'hex-shield');
  assert.notEqual(data, await png(arena));
  await shot(arena, 'effekseer-shield');
  await arena.evaluate(() => { window.__setFxTestWall(true); window.__setTime(.91); });
  const wallWithFx = await png(arena);
  await arena.evaluate(() => { window.__setMotion('walk'); window.__setTime(.91); });
  assert.equal(wallWithFx, await png(arena));
  await arena.close();
  pass('Effekseer: both effects, shared depth-buffer occlusion and unchanged appearance code');
  const mobileArena = await open('examples/arena-reuse/', true);
  await mobileArena.tap('#btn-vfx');
  await mobileArena.waitForFunction("document.querySelector('#btn-vfx').getAttribute('aria-pressed') === 'true'", { timeout: 30000 });
  assert.ok(await mobileArena.$eval('#panel', p => p.getBoundingClientRect().height <= innerHeight * 0.41));
  assert.deepEqual(await mobileArena.$$eval('#arena-fx-pick option[value]:not([value=""])', options => options.map(o => o.value)), arenaEffects.map(e => e.id));
  await mobileArena.select('#arena-fx-pick', 'lightning-strike');
  await mobileArena.tap('#arena-fx-preview');
  await mobileArena.waitForFunction(() => document.querySelector('#arena-fx-preview').dataset.played === '1');
  await shot(mobileArena, 'effekseer-mobile');
  await mobileArena.close();
  pass('Effekseer: touch-width controls and lazy loading (emulated)');

  const magic = await open(`examples/arena-elements/?capture=1&q=low&code=${encodeURIComponent(code)}`, true);
  assert.equal(await magic.evaluate(() => window.__code()), code);
  assert.equal(await magic.evaluate(() => window.__fx().revision), '186');
  const activeSpells = await magic.$$eval('#spell-picker option', options => options.map(o => o.value));
  assert.equal(activeSpells.length, 39);
  assert.equal(await magic.$('#spells, [data-spell]'), null);
  assert.deepEqual(await magic.$$eval('#spell-picker option', options =>
    Object.fromEntries(options.filter(o => ['Fireball', 'Thunderstrike', 'Glacial Spike'].includes(o.value))
      .map(o => [o.value, o.textContent]))), { Fireball: '화염구', Thunderstrike: '낙뢰', 'Glacial Spike': '빙결창' });
  assert.ok(await magic.evaluate(() => document.querySelector('#view').getBoundingClientRect().bottom <=
    document.querySelector('.panel').getBoundingClientRect().top));
  await shot(magic, 'elements-list-mobile');
  assert.deepEqual(activeSpells.toSorted(), Object.keys(SPELL_KO).toSorted());
  let casts = 0;
  for (const [spell, slug, n] of [['Thunderstrike', 'thunder', 78], ['Glacial Spike', 'ice', 68], ['Fireball', 'fire', 71], ['Phoenix', 'phoenix', 83]]) {
    await magic.tap('#clear');
    assert.equal(await magic.evaluate(() => window.__fx().sceneCasts), 0);
    await magic.select('#spell-picker', spell);
    await magic.tap('#cast');
    await magic.waitForFunction(() => !document.getElementById('cast').disabled);
    await magic.evaluate(async count => {
      for (let i = 0; i < count; i += 15) { window.__step(Math.min(15, count - i)); await new Promise(r => setTimeout(r, 0)); }
    }, n);
    assert.deepEqual(await magic.evaluate(() => window.__fx()), { revision: '186', casts: ++casts, sceneCasts: 1 });
    await shot(magic, `elements-${slug}`);
  }
  assert.equal(await magic.$eval('#pixel-effects', el => el.open), false);
  assert.equal(await magic.$eval('#pixel-pick', el => el.disabled), true);
  assert.equal(await magic.evaluate(() => performance.getEntriesByType('resource')
    .some(r => r.name.includes('/pixelfx/runtime/'))), false);
  await magic.tap('#clear');
  await magic.tap('#pixel-summary');
  await magic.waitForFunction(() => document.querySelector('#pixel-pick').options.length === 245);
  assert.deepEqual(await magic.$$eval('#pixel-pick option:not([value=""])', options => options.map(o => o.value).sort()),
    Object.keys(pixelEffects).sort());
  assert.ok(await magic.$eval('#pixel-summary', el => el.getBoundingClientRect().height >= 44));
  assert.ok(await magic.$eval('#pixel-play', el => el.getBoundingClientRect().height >= 44));
  const selectPixel = async (id, placement, note) => {
    await magic.select('#pixel-pick', id);
    assert.equal(await magic.$eval('#pixel-note', el => el.textContent), `재생 위치: ${note}`);
    await magic.tap('#pixel-play');
    assert.deepEqual(await magic.evaluate(() => window.__pixelFx()?.id), id);
    assert.equal(await magic.evaluate(() => window.__pixelFx()?.placement), placement);
    assert.equal(await magic.evaluate(() => window.__fx().sceneCasts), 0);
  };
  const stepMagic = async (frames) => magic.evaluate(n => window.__step(n), frames);
  await selectPixel('fire/fireball', 'projectile', '수정 표적');
  await stepMagic(8);
  const early = await magic.evaluate(() => window.__pixelFx().position);
  assert.ok(early[0] < 0, 'fireball leaves the caster hand');
  await stepMagic(25);
  const near = await magic.evaluate(() => window.__pixelFx().position);
  assert.ok(near[0] > 1.9, 'fireball reaches the crystal');
  await shot(magic, 'elements-pixel-fire');
  await selectPixel('lightning/lightning-strike', 'target-floor', '수정 표적');
  await stepMagic(52);
  assert.deepEqual(await magic.evaluate(() => window.__pixelFx().position), [2.2, 0.15, -0.35]);
  await shot(magic, 'elements-pixel-lightning');
  await selectPixel('holy/blessing', 'feet', '시전자');
  await stepMagic(22);
  assert.deepEqual(await magic.evaluate(() => window.__pixelFx().position), [-1.9, 0.035, 1]);
  await shot(magic, 'elements-pixel-buff');
  await selectPixel('melee/sword-slash', 'weapon', '시전자');
  await stepMagic(8);
  assert.ok((await magic.evaluate(() => window.__pixelFx().position))[0] < 0, 'slash stays at the weapon');
  await shot(magic, 'elements-pixel-melee');
  await magic.tap('#clear');
  assert.equal(await magic.evaluate(() => window.__pixelFx()), null);
  await selectPixel('moves/fireball-throw', 'target-sequence', '수정 표적');
  await stepMagic(97);
  await shot(magic, 'elements-pixel-throw');
  await magic.tap('#pixel-summary');
  await magic.waitForFunction(() => window.__pixelFx() === null);
  await magic.close();
  pass('Elements PixelFX: lazy catalog, all 244 entries, target/character positions, replay and clear');
  pass('Elements: editor code round trip, Three r186, all 39 listed, 4 casts from the list and touch controls, clear, no duplicate buttons');

  const liveMagic = await open('examples/arena-elements/', true);
  assert.equal(await liveMagic.$eval('#pixel-effects', el => el.open), false);
  await shot(liveMagic, 'elements-current-mobile');
  await liveMagic.tap('#pixel-summary');
  await liveMagic.waitForFunction(() => document.querySelector('#pixel-pick').options.length === 245);
  await liveMagic.select('#pixel-pick', 'holy/blessing');
  const viewShot = () => liveMagic.$('#view').then(el => el.screenshot());
  const withoutFx = await viewShot();
  await liveMagic.tap('#pixel-play');
  assert.notDeepEqual(await viewShot(), withoutFx);
  await liveMagic.close();
  pass('Elements PixelFX: first visit on the normal route, realtime animation, no capture hooks');
  assert.deepEqual(errors, []);
  console.log(`${completed.length}/${completed.length} effect groups passed`);
} finally {
  try { await browser?.close(); } finally { server.close(); }
}

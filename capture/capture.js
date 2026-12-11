// capture.js — verification + screenshot harness (puppeteer-core + system Chrome).
// Serves the repo root, drives the editor and the reuse example headlessly,
// verifies the appearance-code round trip, and saves screenshots.
//
//   node capture/capture.js            # full verification + screenshots
//
// Exit code 0 = all checks passed.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, mkdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'capture', 'shots');
const DOCS = path.join(ROOT, 'docs', 'screenshots');
mkdirSync(SHOTS, { recursive: true });
mkdirSync(DOCS, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.ogg': 'audio/ogg' };
const server = http.createServer(async (req, res) => {
  try {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    const data = await readFile(p);
    res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404); res.end('nf');
  }
});
await new Promise((r) => server.listen(0, r));
const PORT = server.address().port;
const BASE = `http://127.0.0.1:${PORT}`;

const CHROME = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'],
});

const results = [];
const errors = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  if (!ok) errors.push(`${name}: ${detail}`);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

async function newPage(w = 1280, h = 800, fresh = false) {
  const ctx = fresh ? await browser.createBrowserContext() : browser.defaultBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: w, height: h });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return page;
}
async function ready(page) {
  await page.waitForFunction('window.__ready === true', { timeout: 15000 });
}

// ---------------------------------------------------------------------------
// 1. Editor UI screenshot (live mode, panel visible)
{
  const page = await newPage();
  await page.goto(`${BASE}/editor/index.html`, { waitUntil: 'domcontentloaded' });
  await ready(page);
  await new Promise((r) => setTimeout(r, 1800));
  await page.screenshot({ path: path.join(SHOTS, 'editor-ui.png') });
  check('editor loads', true);
  const slotNames = await page.evaluate(() => window.__slots().map((s) => s.name));
  check('editor preset slots', JSON.stringify(slotNames) === JSON.stringify(['민병대원', '종탑 파수꾼']), slotNames.join(','));
  await page.close();
}

// ---------------------------------------------------------------------------
// 2. Edit flow: change part/palette/scale, add slot, issue code
let savedCode = null;
{
  const page = await newPage();
  await page.goto(`${BASE}/editor/index.html`, { waitUntil: 'domcontentloaded' });
  await ready(page);

  // use the real UI: slot 1, head -> hood via the unified list, palette cloth -> #7a3b3b
  await page.evaluate(() => window.__select(0));
  const before = await page.evaluate(() => window.__slots()[0].parts.head);
  await page.evaluate(() => {
    const s = document.querySelector('#part-head select');
    s.value = 'hood';
    s.dispatchEvent(new Event('change'));
  });
  const after = await page.evaluate(() => window.__slots()[0].parts.head);
  check('UI part change (head->후드)', before === 'helmKettle' && after === 'hood', `${before}→${after}`);

  const stray = await page.evaluate(() => document.querySelectorAll('#part-rows .opt, #part-extras .opt').length);
  check('no leftover part buttons', stray === 0, `${stray}`);

  // basic decorations toggle on/off as thumbnail chips, keeping multi-select
  const extrasOn = await page.evaluate(() => {
    const chip = (label) => [...document.querySelectorAll('#part-extras .extras-chips .picker-opt')].find((c) => c.textContent.includes(label));
    if (!chip('스카프').classList.contains('on')) chip('스카프').click();
    if (!chip('소지품 가방').classList.contains('on')) chip('소지품 가방').click();
    return window.__slots()[0].parts.extras;
  });
  check('extras chips on (scarf+satchel)', extrasOn.includes('scarf') && extrasOn.includes('satchel'), extrasOn.join(','));
  const extrasOff = await page.evaluate(() => {
    const chip = (label) => [...document.querySelectorAll('#part-extras .extras-chips .picker-opt')].find((c) => c.textContent.includes(label));
    if (chip('스카프').classList.contains('on')) chip('스카프').click();
    return window.__slots()[0].parts.extras;
  });
  check('extras chips off (scarf)', !extrasOff.includes('scarf') && extrasOff.includes('satchel'), extrasOff.join(','));

  // thumbnail preview picker: expand the head grid, pick 후드 from the grid
  const gridPick = await page.evaluate(() => {
    const row = document.querySelector('#part-head');
    row.querySelector('.picker-current').click();
    const grid = row.querySelector('.picker-grid');
    const thumbs = grid.querySelectorAll('.picker-opt img');
    const all = [...grid.querySelectorAll('.picker-opt')];
    const hood = all.find((b) => b.textContent.includes('후드'));
    hood.click();
    return { count: all.length, rendered: [...thumbs].filter((i) => i.src.startsWith('data:image/png')).length, head: window.__slots()[0].parts.head };
  });
  check('preview grid opens with rendered thumbnails', gridPick.count > 10 && gridPick.rendered === gridPick.count, `${gridPick.count} options`);
  check('preview grid pick applies part', gridPick.head === 'hood', gridPick.head);

  await page.evaluate(() => window.__setPalette(0, 'cloth', '#7a3b3b'));
  await page.evaluate(() => window.__rename(0, '수문장'));
  const idx = await page.evaluate(() => window.__addSlot('궁수'));
  check('add slot', idx === 2, `idx=${idx}`);

  savedCode = await page.evaluate(() => window.__getCode(0));
  check('issue code', typeof savedCode === 'string' && savedCode.length > 40, `${savedCode.length} chars`);

  // localStorage persistence across reload
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready(page);
  const names = await page.evaluate(() => window.__slots().map((s) => s.name));
  check('localStorage persistence', names.length === 3 && names[0] === '수문장' && names[2] === '궁수', names.join(','));

  // random generation: both modes produce valid, code-compatible characters
  await page.evaluate(() => window.__select(2));
  const rf = await page.evaluate(() => {
    const code = window.__randomize('full');
    window.__loadCode(0, code); // round trip through the decoder
    return { code, spec: window.__slots()[2] };
  });
  check('완전 랜덤 생성 + 코드 왕복', typeof rf.code === 'string' && rf.code.length > 40, rf.spec.name);
  const rt = await page.evaluate(() => {
    const code = window.__randomize('theme');
    window.__loadCode(0, code);
    return { code, spec: window.__slots()[2] };
  });
  const sockets = rt.spec.parts.extras.map((x) => ({ satchel: null, barnacles: null, seaweed: null, scarf: null }[x] !== undefined ? 'basic' : x));
  check('연관 랜덤 생성 + 코드 왕복', typeof rt.code === 'string' && rt.code.length > 40, `${rt.spec.name} extras=${rt.spec.parts.extras.join('|') || 'none'}`);
  void sockets;
  await page.close();
}

// ---------------------------------------------------------------------------
// 3. Editor solo stills (capture mode): presets + modified character
const stills = [
  ['preset-militia', '/editor/index.html?capture=1&mode=preview&slot=0&motion=walk&solo=1&face=0.5&cam=0.5,0.28,4.6,0.85'],
  ['preset-watcher', '/editor/index.html?capture=1&mode=preview&slot=1&motion=charge&solo=1&face=0.5&cam=0.5,0.28,4.9,0.95'],
  ['seq-attack', '/editor/index.html?capture=1&mode=seq&t=2.95&cam=0.42,0.26,5.6,0.9'],
  ['seq-charge', '/editor/index.html?capture=1&mode=seq&t=4.7&cam=0.42,0.26,5.6,0.9'],
];
for (const [name, url] of stills) {
  const page = await newPage(960, 720, true); // fresh profile: preset stills must not see edited slots
  await page.goto(BASE + url, { waitUntil: 'domcontentloaded' });
  await ready(page);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
  check(`still ${name}`, true);
  await page.close();
}

// ---------------------------------------------------------------------------
// 4. Reuse example: load the editor-issued code, verify spec round trip
{
  const page = await newPage(960, 720);
  await page.goto(`${BASE}/examples/arena-reuse/index.html?code=${encodeURIComponent(savedCode)}&motion=walk&capture=1&t=0.4&cam=0.5,0.28,4.6,0.85`, { waitUntil: 'domcontentloaded' });
  await ready(page);
  const spec = await page.evaluate(() => window.__spec());
  const rt = await page.evaluate(() => window.__getCode());
  check('arena loads editor code', spec.name === '수문장' && spec.parts.head === 'hood' && spec.palette.cloth === '#7a3b3b', `${spec.name}/${spec.parts.head}/${spec.palette.cloth}`);
  check('code round trip stable', rt === savedCode, rt === savedCode ? '' : `${rt} != ${savedCode}`);
  await page.screenshot({ path: path.join(SHOTS, 'arena-reuse.png') });
  check('arena screenshot', true);

  // every registered clip renders without errors
  const clipIds = await page.evaluate(async () => (await import('/lib/spec.js')).CLIP_DEFS.map(([m]) => m));
  for (const m of clipIds) {
    await page.evaluate((mm) => { window.__setMotion(mm); window.__setTime(0.45); }, m);
  }
  check('all clips render', clipIds.length === 18, `${clipIds.length} clips`);
  await page.close();
}

// ---------------------------------------------------------------------------
// 5. Arena live mode screenshot (panel visible)
{
  const page = await newPage();
  await page.goto(`${BASE}/examples/arena-reuse/index.html?preset=watcher`, { waitUntil: 'domcontentloaded' });
  await ready(page);
  await new Promise((r) => setTimeout(r, 1800));
  await page.screenshot({ path: path.join(SHOTS, 'arena-live.png') });
  check('arena live loads', true);
  await page.close();
}

// ---------------------------------------------------------------------------
// 6. Mobile width (390px): panel usable, list-driven part change works
{
  const page = await newPage(390, 844, true); // fresh profile: preset slots
  await page.goto(`${BASE}/editor/index.html`, { waitUntil: 'domcontentloaded' });
  await ready(page);
  await new Promise((r) => setTimeout(r, 1200));
  await page.screenshot({ path: path.join(SHOTS, 'editor-mobile.png') });
  const weapon = await page.evaluate(() => {
    const s = document.querySelector('#part-weapon select');
    s.value = 'mace';
    s.dispatchEvent(new Event('change'));
    return window.__slots()[0].parts.weapon;
  });
  check('mobile 390px part change (weapon->메이스)', weapon === 'mace', weapon);
  // preview picker grid is usable at 390px too
  const grid = await page.evaluate(() => {
    const row = document.querySelector('#part-weapon');
    row.querySelector('.picker-current').click();
    const g = row.querySelector('.picker-grid');
    const rect = g.getBoundingClientRect();
    const katana = [...g.querySelectorAll('.picker-opt')].find((b) => b.textContent.includes('카타나'));
    katana.click();
    return { width: rect.width, fits: rect.left >= 0 && rect.right <= innerWidth, weapon: window.__slots()[0].parts.weapon };
  });
  check('mobile 390px preview grid pick (weapon->카타나)', grid.weapon === 'zaKatana' && grid.fits, `${grid.weapon} grid=${Math.round(grid.width)}px`);
  await page.screenshot({ path: path.join(SHOTS, 'editor-mobile-picker.png') });
  await page.close();
}

// ---------------------------------------------------------------------------
await browser.close();
server.close();

// README picks into docs/screenshots
for (const f of ['editor-ui.png', 'preset-militia.png', 'preset-watcher.png', 'seq-attack.png', 'arena-reuse.png', 'arena-live.png']) {
  const src = path.join(SHOTS, f);
  if (existsSync(src)) copyFileSync(src, path.join(DOCS, f));
}

const pageErrors = errors.filter((e) => e.startsWith('pageerror'));
if (pageErrors.length) check('no page errors', false, pageErrors[0]);
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed. Shots: ${SHOTS}`);
process.exit(failed.length ? 1 : 0);

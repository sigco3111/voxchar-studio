import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
const ROOT = '/home/sandbox/voxchar-studio';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.ogg': 'audio/ogg' };
const server = http.createServer(async (req, res) => {
  try {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    const data = await readFile(p);
    res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const CHROME = ['/usr/bin/google-chrome'].find(existsSync);
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
// [name, motion, time at a telling moment]
const SHOTS = [
  ['run', 'run', 0.4], ['wave', 'wave', 0.4], ['cheer', 'cheer', 0.31],
  ['dance', 'dance', 0.4], ['stagger', 'stagger', 0.6], ['sleep', 'sleep', 1.0],
  ['jump', 'jump', 0.585], ['bow', 'bow', 0.86], ['cast', 'cast', 0.77],
  ['block', 'block', 0.8], ['greet', 'greet', 0.72], ['die', 'die', 1.82],
  ['slash', 'slash', 0.55], ['uppercut', 'uppercut', 0.71], ['kick', 'kick', 0.63],
  ['throw', 'throw', 0.78], ['whirlwind', 'whirlwind', 0.63], ['shieldbash', 'shieldbash', 0.61],
];
for (const [name, motion, t] of SHOTS) {
  const page = await browser.newPage();
  await page.setViewport({ width: 880, height: 730 });
  await page.goto(`${BASE}/editor/index.html?capture=1&mode=preview&slot=0&motion=${motion}&solo=1&face=0.5&cam=0.52,0.14,3.07,0.94`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 15000 });
  await page.evaluate((m2, t2) => { window.__setPreview(0, m2); window.__setTime(t2); }, motion, t);
  await new Promise((r) => setTimeout(r, 250));
  await page.screenshot({ path: `${ROOT}/capture/motionshots/${name}.png` });
  await page.close();
  console.log('shot', name);
}
await browser.close(); server.close();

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
import { readFileSync } from 'node:fs';
const lines = readFileSync('/tmp/combo-codes2.txt', 'utf8').trim().split('\n');
for (const line of lines) {
  const sp = line.indexOf(' ');
  const name = line.slice(0, sp), code = line.slice(sp + 1);
  const page = await browser.newPage();
  await page.setViewport({ width: 880, height: 730 });
  await page.goto(`${BASE}/editor/index.html?capture=1&mode=preview&slot=0&motion=idle&solo=1&face=0.5&cam=0.52,0.14,3.07,0.94`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 15000 });
  await page.evaluate((c) => { window.__loadCode(0, c); window.__setPreview(0, 'idle'); window.__setTime(0.24); }, code);
  await new Promise((r) => setTimeout(r, 300));
  await page.screenshot({ path: `${ROOT}/capture/newshots4/${name}-front.png` });
  // walk pose, rear view
  await page.evaluate(() => { window.__setCam(Math.PI + 0.5, 0.14, 3.07, 0.94); window.__setPreview(0, 'walk'); window.__setTime(0.29); });
  await new Promise((r) => setTimeout(r, 200));
  await page.screenshot({ path: `${ROOT}/capture/newshots4/${name}-walk-rear.png` });
  await page.close();
  console.log('shot', name);
}
await browser.close(); server.close();

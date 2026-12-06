/**
 * Export a static PDF backup of the /slides deck (one 1920×1080 page per slide).
 *
 *   npm run build && npm run export:pdf
 *
 * Starts `vite preview`, opens every slide in ?export mode with a locally
 * installed Chrome/Edge, waits for its animations to finish, screenshots it,
 * then prints all screenshots into ../slides/image_squeezer_slides.pdf.
 * Set CHROME_PATH if your browser lives somewhere unusual.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, '../../slides/image_squeezer_slides.pdf');
const PORT = 4321;
const BASE = `http://localhost:${PORT}`;
const TOTAL = 14;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const executablePath = candidates.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('No Chrome/Edge found. Set CHROME_PATH.');

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: path.resolve(here, '..'), shell: true, stdio: 'ignore' });
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(BASE)).ok) break; } catch { /* not up yet */ }
    await sleep(200);
  }

  const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--force-color-profile=srgb'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  const shots = [];
  for (let i = 1; i <= TOTAL; i++) {
    await page.goto('about:blank');
    await page.goto(`${BASE}/slides?export#${i}`, { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => !document.body.innerText.includes('Computing SVD'), { timeout: 60000 });
    await sleep(6000); // every staggered animation finishes within ~4.5 s
    shots.push((await page.screenshot({ type: 'jpeg', quality: 92 })).toString('base64'));
    process.stdout.write(`slide ${i}/${TOTAL} captured\n`);
  }

  const html = `<!doctype html><html><head><style>
    @page { size: 1920px 1080px; margin: 0 }
    html, body { margin: 0; background: #0b0b14 }
    img { display: block; width: 1920px; height: 1080px; page-break-after: always }
  </style></head><body>${shots.map((b) => `<img src="data:image/jpeg;base64,${b}">`).join('')}</body></html>`;
  await page.setContent(html, { waitUntil: 'load' });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await page.pdf({ path: OUT, width: '1920px', height: '1080px', printBackground: true, pageRanges: `1-${TOTAL}` });
  await browser.close();
  console.log('PDF written to', OUT);
} finally {
  server.kill();
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
}

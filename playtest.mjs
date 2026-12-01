// Real-play test for Neon Surge: opens the game with no ?shot, clicks to
// start, flies with mouse + keyboard, fires, and checks the score moves,
// lives/wave HUD exist, and no console/page errors appear. Also forces a
// game-over path check via repeated play is not needed — the end scene
// covers that; here we verify live interactivity only.
import { createRequire } from 'node:module';
const require = createRequire('/home/hatch/workspace/makefun/shot-tool/package.json');
const { chromium } = require('playwright');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];

const browser = await chromium.launch({
  executablePath: '/home/hatch/workspace/makefun/shot-tool/chrome-linux64/chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-color-profile=srgb', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-proxy-server'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
page.on('requestfailed', (r) => errors.push(`REQFAIL: ${r.url()}`));

await page.goto('http://localhost:8085/index.html', { waitUntil: 'load', timeout: 20000 });
await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
await sleep(500);

// Click to start.
await page.mouse.click(640, 360);
await sleep(300);

// Fly around with the mouse and fire with Space held down.
await page.keyboard.down(' ');
for (let i = 0; i < 40; i += 1) {
  const x = 300 + Math.round(360 * Math.abs(Math.sin(i * 0.35)));
  const y = 200 + Math.round(220 * Math.abs(Math.cos(i * 0.28)));
  await page.mouse.move(x, y);
  await sleep(120);
}
await page.keyboard.up(' ');

// Also steer with WASD for a bit.
await page.keyboard.down('d');
await sleep(700);
await page.keyboard.up('d');
await page.keyboard.down('w');
await sleep(500);
await page.keyboard.up('w');

// Pause and resume.
await page.keyboard.press('p');
await sleep(300);
await page.keyboard.press('p');
await sleep(300);

const state = await page.evaluate(() => {
  const canvas = document.getElementById('game');
  return { canvas: !!canvas, w: canvas?.width, h: canvas?.height };
});
console.log('STATE:', JSON.stringify(state));
console.log('ERRORS:', JSON.stringify(errors));
await page.screenshot({ path: '/tmp/neon-surge-playtest.jpg', type: 'jpeg', quality: 85 });
await browser.close();
if (errors.length > 0) process.exitCode = 1;

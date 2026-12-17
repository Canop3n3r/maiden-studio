import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';

const BASE = process.env.MAIDEN_URL || 'http://127.0.0.1:4173/maiden-studio/';
const OUT = '/opt/cursor/artifacts';

async function waitReady(page, timeout = 120000) {
  await page.waitForFunction(() => window.__maiden?.ready === true, null, { timeout });
  // Settle VRM pose / lighting
  await page.waitForTimeout(1800);
  // Collapse mobile drawer so Full framing isn't covered
  await page.evaluate(() => {
    const panel = document.getElementById('panel');
    const drawer = document.getElementById('btn-drawer');
    if (panel && window.matchMedia('(max-width: 820px)').matches) {
      panel.classList.add('collapsed');
      drawer?.classList.remove('open');
    }
  });
}

async function shot(page, name) {
  const path = `${OUT}/${name}`;
  await page.screenshot({ path, type: 'png' });
  console.log('saved', path);
  return path;
}

async function selectChar(page, id) {
  await page.evaluate((cid) => window.__maiden.selectCharacter(cid), id);
  await page.waitForTimeout(900);
}

async function setCam(page, preset) {
  await page.evaluate((p) => {
    window.__maiden.setCameraPreset(p);
    document.querySelectorAll('.camera-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.camera === p);
    });
  }, preset);
  await page.waitForTimeout(900);
}

async function runViewport(browser, width, height, tag) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error('pageerror', e.message));
  await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
  await waitReady(page);

  // Studio overview
  await setCam(page, 'full');
  await shot(page, `maiden-studio-${tag}.png`);

  for (const id of ['clara', 'sera', 'lyra']) {
    await selectChar(page, id);
    await page.evaluate(() => window.__maiden.setBackdrop?.('portrait'));
    await setCam(page, 'full');
    await shot(page, `maiden-${id}-${tag}-full.png`);
    await shot(page, `maiden-${id}-${tag}.png`);
    await setCam(page, 'face');
    await shot(page, `maiden-${id}-${tag}-face.png`);
  }

  // Extra Lyra close verification with dreamy preset
  await selectChar(page, 'lyra');
  await page.evaluate(() => {
    window.__maiden.applyPreset?.('signature');
    window.__maiden.setBackdrop?.('pastel-dressing');
  });
  await setCam(page, 'full');
  await shot(page, `maiden-lyra-${tag}-verify-full.png`);
  await setCam(page, 'face');
  await shot(page, `maiden-lyra-${tag}-verify-face.png`);

  await context.close();
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  await runViewport(browser, 390, 844, 'mobile');
  await runViewport(browser, 1280, 720, 'desktop');
} finally {
  await browser.close();
}
console.log('done');

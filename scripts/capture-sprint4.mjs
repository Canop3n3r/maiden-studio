import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';

const BASE = process.env.MAIDEN_URL || 'http://127.0.0.1:4173/maiden-studio/';
const OUT = '/opt/cursor/artifacts';

async function waitReady(page) {
  await page.waitForFunction(() => window.__maiden?.ready === true, null, { timeout: 120000 });
  await page.waitForTimeout(1600);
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
}

async function setCam(page, preset) {
  await page.evaluate((p) => {
    window.__maiden.setCameraPreset(p);
    document.querySelectorAll('.camera-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.camera === p);
    });
  }, preset);
  await page.waitForTimeout(800);
}

async function openTab(page, tab) {
  await page.evaluate((t) => {
    document.querySelector(`.tab[data-tab="${t}"]`)?.click();
  }, tab);
  await page.waitForTimeout(300);
}

async function runViewport(browser, width, height, tag) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error('pageerror', e.message));
  await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
  await waitReady(page);

  // Clara clean face (no giant bow)
  await page.evaluate(() => {
    window.__maiden.selectCharacter('clara');
    window.__maiden.setAccessory('acc-none');
    window.__maiden.setBackdrop('portrait');
  });
  await setCam(page, 'face');
  await shot(page, `maiden-clara-${tag}-face.png`);

  await setCam(page, 'full');
  await shot(page, `maiden-clara-${tag}-full.png`);

  // Look tab
  if (width >= 820) {
    await openTab(page, 'wardrobe');
    await shot(page, `maiden-clara-${tag}-look.png`);
  } else {
    await page.evaluate(() => {
      document.getElementById('panel')?.classList.remove('collapsed');
      document.getElementById('btn-drawer')?.classList.add('open');
    });
    await openTab(page, 'wardrobe');
    await shot(page, `maiden-clara-${tag}-look.png`);
    await page.evaluate(() => {
      document.getElementById('panel')?.classList.add('collapsed');
      document.getElementById('btn-drawer')?.classList.remove('open');
    });
  }

  // Move mode with grab handles
  await page.evaluate(() => {
    window.__maiden.selectCharacter('clara');
    window.__maiden.setBackdrop('portrait');
    window.__maiden.setMode('move');
    document.querySelectorAll('.mode-btn[data-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === 'move');
    });
    document.querySelector('.tab[data-tab="characters"]')?.click();
  });
  await setCam(page, 'full');
  await page.waitForTimeout(700);
  await shot(page, `maiden-clara-${tag}-move-gizmos.png`);
  await page.evaluate(() => {
    window.__maiden.setMode('interact');
    document.querySelectorAll('.mode-btn[data-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === 'interact');
    });
  });

  // Sunset loft
  await page.evaluate(() => {
    window.__maiden.selectCharacter('sera');
    window.__maiden.setBackdrop('warm-sunset');
  });
  await setCam(page, 'full');
  await shot(page, `maiden-sera-${tag}-sunset.png`);

  // Starlight terrace
  await page.evaluate(() => {
    window.__maiden.selectCharacter('lyra');
    window.__maiden.setBackdrop('starlight');
  });
  await setCam(page, 'full');
  await shot(page, `maiden-lyra-${tag}-starlight.png`);
  await setCam(page, 'face');
  await shot(page, `maiden-lyra-${tag}-face.png`);

  // Sera face
  await page.evaluate(() => {
    window.__maiden.selectCharacter('sera');
    window.__maiden.setBackdrop('pastel-dressing');
  });
  await setCam(page, 'face');
  await shot(page, `maiden-sera-${tag}-face.png`);

  await context.close();
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  // Ensure preview is up
  await runViewport(browser, 390, 844, 'mobile');
  await runViewport(browser, 1280, 720, 'desktop');
} finally {
  await browser.close();
}
console.log('done');

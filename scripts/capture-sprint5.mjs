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

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  // Desktop shots
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('pageerror', e.message));
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
    await waitReady(page);

    // 1–2 Starlight: rail behind Lyra
    await page.evaluate(() => {
      window.__maiden.selectCharacter('lyra');
      window.__maiden.setBackdrop('starlight');
      window.__maiden.setAccessory('acc-circlet');
      window.__maiden.setMode('interact');
    });
    await setCam(page, 'full');
    await shot(page, 'maiden-lyra-desktop-starlight.png');

    // 3 Clara full — seamless backdrop
    await page.evaluate(() => {
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('portrait');
      window.__maiden.setAccessory('acc-none');
    });
    await setCam(page, 'full');
    await shot(page, 'maiden-clara-desktop-full.png');

    // 4 Stacked accessories
    await page.evaluate(() => {
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('pastel-dressing');
      window.__maiden.setAccessories({
        head: 'acc-circlet',
        face: 'acc-choker',
        back: 'acc-wings',
        hand: 'acc-wand',
      });
      window.__maiden.applyPreset?.('fantasy');
      // re-apply stack after preset
      window.__maiden.setAccessories({
        head: 'acc-circlet',
        face: 'acc-choker',
        back: 'acc-wings',
        hand: 'acc-wand',
      });
    });
    await setCam(page, 'full');
    await page.waitForTimeout(600);
    await shot(page, 'maiden-clara-desktop-stacked-look.png');

    // 5–6 Sera sunset + face
    await page.evaluate(() => {
      window.__maiden.selectCharacter('sera');
      window.__maiden.setBackdrop('warm-sunset');
      window.__maiden.setAccessory('acc-earrings');
      window.__maiden.setKeyLightAngle?.(120);
      window.__maiden.setRimGlow?.(0.85);
    });
    await setCam(page, 'full');
    await shot(page, 'maiden-sera-desktop-sunset.png');
    await setCam(page, 'face');
    await shot(page, 'maiden-sera-desktop-face.png');

    // 7 Move gizmos (sleek rings)
    await page.evaluate(() => {
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('portrait');
      window.__maiden.setAccessories({
        head: 'acc-none',
        face: 'acc-none',
        back: 'acc-none',
        hand: 'acc-none',
      });
      window.__maiden.setMode('move');
      document.querySelectorAll('.mode-btn[data-mode]').forEach((b) => {
        b.classList.toggle('active', b.dataset.mode === 'move');
      });
    });
    await setCam(page, 'full');
    await page.waitForTimeout(700);
    await shot(page, 'maiden-clara-desktop-move-gizmos.png');

    await context.close();
  }

  // Mobile shots (390×844)
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('pageerror', e.message));
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
    await waitReady(page);

    await page.evaluate(() => {
      window.__maiden.selectCharacter('lyra');
      window.__maiden.setBackdrop('starlight');
      window.__maiden.setAccessory('acc-circlet');
    });
    await setCam(page, 'full');
    await shot(page, 'maiden-lyra-mobile-starlight.png');

    await page.evaluate(() => {
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('portrait');
      window.__maiden.setAccessory('acc-none');
      // ensure top bar visible with panel collapsed
      document.getElementById('panel')?.classList.add('collapsed');
      document.getElementById('btn-drawer')?.classList.remove('open');
    });
    await setCam(page, 'full');
    await shot(page, 'maiden-clara-mobile-full.png');

    await context.close();
  }

  await browser.close();
  console.log('Sprint 5 capture complete (9 screenshots)');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

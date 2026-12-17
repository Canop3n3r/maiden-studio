import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';

const BASE = process.env.MAIDEN_URL || 'http://127.0.0.1:4173/maiden-studio/';
const OUT = '/opt/cursor/artifacts';

async function waitReady(page) {
  await page.waitForFunction(() => window.__maiden?.ready === true, null, { timeout: 120000 });
  await page.waitForTimeout(1400);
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
    window.__maiden.setCameraPreset(p, true);
    document.querySelectorAll('.camera-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.camera === p);
    });
    document.getElementById('btn-back-view')?.classList.remove('active');
  }, preset);
  await page.waitForTimeout(500);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  // Desktop
  {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('pageerror', e.message));
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
    await waitReady(page);

    // 1 Trio Stage — all three girls
    await page.evaluate(() => {
      window.__maiden.setStageMode('trio');
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('portrait');
      window.__maiden.setFirefly(false);
      window.__maiden.setLowG(false);
      // Distinct looks so trio reads clearly
      const looks = {
        clara: { head: 'acc-circlet', back: 'acc-wings', hand: 'acc-wand' },
        sera: { head: 'acc-cat-ears', face: 'acc-choker', hips: 'acc-sash' },
        lyra: { head: 'acc-halo', shoulders: 'acc-shawl', back: 'acc-capelet' },
      };
      for (const [id, slots] of Object.entries(looks)) {
        window.__maiden.selectCharacter(id);
        window.__maiden.setAccessories({
          head: 'acc-none',
          face: 'acc-none',
          back: 'acc-none',
          shoulders: 'acc-none',
          hips: 'acc-none',
          hand: 'acc-none',
          ...slots,
        });
      }
      window.__maiden.selectCharacter('clara');
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await setCam(page, 'full');
    await page.waitForTimeout(900);
    await shot(page, 'maiden-trio-desktop.png');

    // 4 Pastel vanity + fairy wings & wand
    await page.evaluate(() => {
      window.__maiden.setStageMode('solo');
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('pastel-dressing');
      window.__maiden.setAccessories({
        head: 'acc-circlet',
        face: 'acc-choker',
        back: 'acc-wings',
        shoulders: 'acc-shawl',
        hips: 'acc-sash',
        hand: 'acc-wand',
      });
      window.__maiden.setHairSheen?.(0.8);
      window.__maiden.setFabricShimmer?.(true);
    });
    await setCam(page, 'full');
    await page.waitForTimeout(700);
    await shot(page, 'maiden-clara-desktop-pastel-fantasy.png');

    // 5 Lyra 180° back view
    await page.evaluate(() => {
      window.__maiden.selectCharacter('lyra');
      window.__maiden.setBackdrop('starlight');
      window.__maiden.setLowG(false);
      window.__maiden.setAccessories({
        head: 'acc-halo',
        face: 'acc-none',
        back: 'acc-wings',
        shoulders: 'acc-none',
        hips: 'acc-sash',
        hand: 'acc-none',
      });
      // Force back view from a known front state
      window.__maiden.setCameraPreset('full', true);
      const on = window.__maiden.spinToBackView(true);
      document.getElementById('btn-back-view')?.classList.toggle('active', Boolean(on));
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await page.waitForTimeout(1000);
    await shot(page, 'maiden-lyra-desktop-backview.png');

    // 6 Sera firefly orbiting off-face (front upper framing)
    await page.evaluate(() => {
      window.__maiden.spinToBackView?.(false);
      document.getElementById('btn-back-view')?.classList.remove('active');
      window.__maiden.selectCharacter('sera');
      window.__maiden.setBackdrop('warm-sunset');
      window.__maiden.setAccessories({
        head: 'acc-none',
        face: 'acc-none',
        back: 'acc-none',
        shoulders: 'acc-none',
        hips: 'acc-none',
        hand: 'acc-none',
      });
      window.__maiden.setFirefly(true);
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await setCam(page, 'upper');
    await page.waitForTimeout(1800);
    await shot(page, 'maiden-sera-desktop-firefly.png');

    await context.close();
  }

  // Mobile
  {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('pageerror', e.message));
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
    await waitReady(page);

    // 2 Trio mobile
    await page.evaluate(() => {
      window.__maiden.setStageMode('trio');
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('portrait');
      document.getElementById('panel')?.classList.add('collapsed');
      document.getElementById('btn-drawer')?.classList.remove('open');
      window.__maiden.setDrawerLift?.(0, true);
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await setCam(page, 'full');
    await page.waitForTimeout(700);
    await shot(page, 'maiden-trio-mobile.png');

    // 3 Sera mobile full — closed drawer vertical centering
    await page.evaluate(() => {
      window.__maiden.setStageMode('solo');
      window.__maiden.selectCharacter('sera');
      window.__maiden.setBackdrop('warm-sunset');
      window.__maiden.setFirefly(false);
      document.getElementById('panel')?.classList.add('collapsed');
      document.getElementById('btn-drawer')?.classList.remove('open');
      window.__maiden.setDrawerLift?.(0, true);
    });
    await setCam(page, 'full');
    await page.waitForTimeout(700);
    await shot(page, 'maiden-sera-mobile-full-fixed.png');

    await context.close();
  }

  await browser.close();
  console.log('Sprint 7 capture complete (6 screenshots)');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

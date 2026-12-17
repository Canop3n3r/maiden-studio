import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';

const BASE = process.env.MAIDEN_URL || 'http://127.0.0.1:4173/maiden-studio/';
const OUT = '/opt/cursor/artifacts';

async function waitReady(page) {
  await page.waitForFunction(() => window.__maiden?.ready === true, null, { timeout: 120000 });
  await page.waitForTimeout(1400);
  await page.evaluate(() => {
    document.getElementById('onboarding-hint')?.classList.add('hidden');
    document.getElementById('reaction-toast')?.classList.add('hidden');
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
  await page.waitForTimeout(550);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('pageerror', e.message));
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
    await waitReady(page);

    // 1 Trio V-Stage — zero wing overlap on faces
    await page.evaluate(() => {
      window.__maiden.setStageMode('trio');
      window.__maiden.setTrioFormation('v-stage');
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('starlight');
      window.__maiden.setFirefly(false);
      window.__maiden.setLowG(false);
      window.__maiden.setStudioVignette(false);
      const looks = {
        clara: {
          head: 'acc-circlet',
          face: 'acc-pearl-necklace',
          back: 'acc-wings',
          shoulders: 'acc-orbit-stars',
          hips: 'acc-none',
          hand: 'acc-none',
        },
        sera: {
          head: 'acc-cat-ears',
          face: 'acc-choker',
          back: 'acc-none',
          shoulders: 'acc-none',
          hips: 'acc-back-bow',
          hand: 'acc-none',
        },
        lyra: {
          head: 'acc-halo',
          face: 'acc-none',
          back: 'acc-wings',
          shoulders: 'acc-none',
          hips: 'acc-back-bow',
          hand: 'acc-none',
        },
      };
      for (const [id, slots] of Object.entries(looks)) {
        window.__maiden.selectCharacter(id);
        window.__maiden.setAccessories(slots);
      }
      window.__maiden.selectCharacter('clara');
      window.__maiden.setStageMode('trio');
      window.__maiden.setTrioFormation('v-stage');
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await setCam(page, 'full');
    await page.waitForTimeout(1400);
    await shot(page, 'maiden-s9-trio-desktop.png');

    // 2 Clara Solo front — wings strictly behind, face crisp
    await page.evaluate(() => {
      window.__maiden.setStageMode('solo');
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('portrait');
      window.__maiden.setAccessories({
        head: 'acc-none',
        face: 'acc-pearl-necklace',
        back: 'acc-wings',
        shoulders: 'acc-orbit-stars',
        hips: 'acc-none',
        hand: 'acc-none',
      });
      window.__maiden.setPose?.('relaxed');
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await setCam(page, 'full');
    await page.waitForTimeout(1200);
    await shot(page, 'maiden-s9-clara-wings-front.png');

    // 3 Lyra back — silk bow + wings visible
    await page.evaluate(() => {
      window.__maiden.setStageMode('solo');
      window.__maiden.selectCharacter('lyra');
      window.__maiden.setBackdrop('starlight');
      window.__maiden.setAccessories({
        head: 'acc-cat-ears',
        face: 'acc-none',
        back: 'acc-wings',
        shoulders: 'acc-none',
        hips: 'acc-back-bow',
        hand: 'acc-none',
      });
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await page.evaluate(() => {
      window.__maiden.spinToBackView?.(true);
      document.getElementById('btn-back-view')?.classList.add('active');
      document.querySelectorAll('.camera-btn').forEach((b) => b.classList.remove('active'));
    });
    await page.waitForTimeout(1400);
    await shot(page, 'maiden-s9-lyra-back-bow-wings.png');

    // 4 Sera Upper + pearl necklace + bold theme
    await page.evaluate(() => {
      window.__maiden.spinToBackView?.(false);
      document.getElementById('btn-back-view')?.classList.remove('active');
      window.__maiden.setStageMode('solo');
      window.__maiden.selectCharacter('sera');
      window.__maiden.setBackdrop('warm-sunset');
      window.__maiden.applyStyleTheme('cyber-neon');
      window.__maiden.setAccessories({
        head: 'acc-none',
        face: 'acc-pearl-necklace',
        back: 'acc-none',
        shoulders: 'acc-none',
        hips: 'acc-none',
        hand: 'acc-none',
      });
      document.querySelector('.tab[data-tab="wardrobe"]')?.click();
    });
    await setCam(page, 'upper');
    await page.waitForTimeout(1100);
    await shot(page, 'maiden-s9-sera-necklace-closeup.png');

    await context.close();
  }

  {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
    await waitReady(page);
    await page.evaluate(() => {
      window.__maiden.setStageMode('trio');
      window.__maiden.setTrioFormation('v-stage');
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('starlight');
      window.__maiden.setFirefly(false);
      const looks = {
        clara: {
          head: 'acc-circlet',
          face: 'acc-pearl-necklace',
          back: 'acc-wings',
          shoulders: 'acc-orbit-stars',
          hips: 'acc-none',
          hand: 'acc-none',
        },
        sera: {
          head: 'acc-cat-ears',
          face: 'acc-choker',
          back: 'acc-none',
          shoulders: 'acc-none',
          hips: 'acc-none',
          hand: 'acc-none',
        },
        lyra: {
          head: 'acc-halo',
          face: 'acc-none',
          back: 'acc-wings',
          shoulders: 'acc-none',
          hips: 'acc-back-bow',
          hand: 'acc-none',
        },
      };
      for (const [id, slots] of Object.entries(looks)) {
        window.__maiden.selectCharacter(id);
        window.__maiden.setAccessories(slots);
      }
      window.__maiden.selectCharacter('clara');
      window.__maiden.setStageMode('trio');
      window.__maiden.setTrioFormation('v-stage');
      const panel = document.getElementById('panel');
      const drawer = document.getElementById('btn-drawer');
      panel?.classList.add('collapsed');
      drawer?.classList.remove('open');
      window.__maiden.setDrawerLift?.(0, true);
    });
    await setCam(page, 'full');
    await page.waitForTimeout(1400);
    await shot(page, 'maiden-s9-mobile-trio.png');
    await context.close();
  }

  await browser.close();
  console.log('Sprint 9 capture complete (5 screenshots)');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

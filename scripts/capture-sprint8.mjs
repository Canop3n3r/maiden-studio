import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';

const BASE = process.env.MAIDEN_URL || 'http://127.0.0.1:4173/maiden-studio/';
const OUT = '/opt/cursor/artifacts';

async function waitReady(page) {
  await page.waitForFunction(() => window.__maiden?.ready === true, null, { timeout: 120000 });
  await page.waitForTimeout(1400);
  await page.evaluate(() => {
    document.getElementById('onboarding-hint')?.classList.add('hidden');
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

  {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('pageerror', e.message));
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
    await waitReady(page);

    // 1 Trio clean — no UFO rings, natural spring drape
    await page.evaluate(() => {
      window.__maiden.setStageMode('trio');
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('portrait');
      window.__maiden.setFirefly(false);
      window.__maiden.setLowG(false);
      const looks = {
        clara: {
          head: 'acc-circlet',
          face: 'acc-pearl-necklace',
          back: 'acc-wings',
          shoulders: 'acc-orbit-stars',
          hips: 'acc-none',
          hand: 'acc-wand',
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
          face: 'acc-pearl-necklace',
          back: 'acc-wings',
          shoulders: 'acc-orbit-stars',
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
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await setCam(page, 'full');
    await page.waitForTimeout(1200);
    await shot(page, 'maiden-trio-desktop-clean.png');

    // 3 Clara iridescent wings + pearl + orbit stars
    await page.evaluate(() => {
      window.__maiden.setStageMode('solo');
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('pastel-dressing');
      window.__maiden.setAccessories({
        head: 'acc-circlet',
        face: 'acc-pearl-necklace',
        back: 'acc-wings',
        shoulders: 'acc-orbit-stars',
        hips: 'acc-none',
        hand: 'acc-wand',
      });
      window.__maiden.setHairSheen?.(0.75);
      window.__maiden.setFabricShimmer?.(true);
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await setCam(page, 'full');
    await page.waitForTimeout(900);
    await shot(page, 'maiden-clara-desktop-iridescent-wings.png');

    // 4 Lyra back view — clean skirt + back bow + wings
    await page.evaluate(() => {
      window.__maiden.selectCharacter('lyra');
      window.__maiden.setBackdrop('starlight');
      window.__maiden.setLowG(false);
      window.__maiden.setAccessories({
        head: 'acc-halo',
        face: 'acc-none',
        back: 'acc-wings',
        shoulders: 'acc-none',
        hips: 'acc-back-bow',
        hand: 'acc-none',
      });
      window.__maiden.setCameraPreset('full', true);
      const on = window.__maiden.spinToBackView(true);
      document.getElementById('btn-back-view')?.classList.toggle('active', Boolean(on));
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await page.waitForTimeout(1100);
    await shot(page, 'maiden-lyra-desktop-backbow.png');

    // 5 Sera theme look with Look tab visible
    await page.evaluate(() => {
      window.__maiden.spinToBackView?.(false);
      document.getElementById('btn-back-view')?.classList.remove('active');
      window.__maiden.selectCharacter('sera');
      window.__maiden.setBackdrop('warm-sunset');
      window.__maiden.applyStyleTheme?.('cyber-neon');
      window.__maiden.setAccessories({
        head: 'acc-cat-ears',
        face: 'acc-choker',
        back: 'acc-none',
        shoulders: 'acc-orbit-stars',
        hips: 'acc-back-bow',
        hand: 'acc-none',
      });
      document.querySelector('.tab[data-tab="wardrobe"]')?.click();
    });
    await setCam(page, 'upper');
    await page.waitForTimeout(700);
    await shot(page, 'maiden-sera-desktop-theme-look.png');

    await context.close();
  }

  {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('pageerror', e.message));
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
    await waitReady(page);

    // 2 Trio mobile clean
    await page.evaluate(() => {
      window.__maiden.setStageMode('trio');
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('portrait');
      window.__maiden.setAccessories({
        head: 'acc-none',
        face: 'acc-pearl-necklace',
        back: 'acc-wings',
        shoulders: 'acc-orbit-stars',
        hips: 'acc-back-bow',
        hand: 'acc-none',
      });
      document.getElementById('panel')?.classList.add('collapsed');
      document.getElementById('btn-drawer')?.classList.remove('open');
      window.__maiden.setDrawerLift?.(0, true);
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await setCam(page, 'full');
    await page.waitForTimeout(1200);
    await shot(page, 'maiden-trio-mobile-clean.png');

    await context.close();
  }

  await browser.close();
  console.log('Sprint 8 capture complete (5 screenshots)');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

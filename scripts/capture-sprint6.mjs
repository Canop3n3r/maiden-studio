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
    window.__maiden.setCameraPreset(p);
    document.querySelectorAll('.camera-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.camera === p);
    });
  }, preset);
  await page.waitForTimeout(700);
}

async function openTab(page, tab) {
  await page.evaluate((t) => document.querySelector(`.tab[data-tab="${t}"]`)?.click(), tab);
  await page.waitForTimeout(350);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  // Desktop
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('pageerror', e.message));
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
    await waitReady(page);

    // 1 polished cast panel
    await page.evaluate(() => {
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('portrait');
      window.__maiden.setFirefly(true);
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await setCam(page, 'full');
    await shot(page, 'maiden-clara-desktop-polished.png');

    // 2 pose emotes mid-stretch
    await page.evaluate(() => {
      window.__maiden.selectCharacter('sera');
      window.__maiden.setBackdrop('warm-sunset');
      document.querySelector('.tab[data-tab="poses"]')?.click();
      window.__maiden.playEmote('big-stretch');
    });
    await setCam(page, 'upper');
    await page.waitForTimeout(1200);
    await shot(page, 'maiden-sera-desktop-pose-emotes.png');

    // 3 Lyra low-g + petals starlight
    await page.evaluate(() => {
      window.__maiden.selectCharacter('lyra');
      window.__maiden.setBackdrop('starlight');
      window.__maiden.setLowG(true);
      window.__maiden.setAccessory('acc-circlet');
      window.__maiden.petalShower();
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await setCam(page, 'full');
    await page.waitForTimeout(800);
    await shot(page, 'maiden-lyra-desktop-lowg-petals.png');

    // 4 stacked fantasy
    await page.evaluate(() => {
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('pastel-dressing');
      window.__maiden.setLowG(false);
      window.__maiden.setFirefly(false);
      window.__maiden.setAccessories({
        head: 'acc-circlet',
        face: 'acc-choker',
        back: 'acc-wings',
        hand: 'acc-wand',
      });
      document.querySelector('.tab[data-tab="characters"]')?.click();
    });
    await setCam(page, 'full');
    await page.waitForTimeout(600);
    await shot(page, 'maiden-clara-desktop-stacked-fantasy.png');

    await context.close();
  }

  // Mobile
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('pageerror', e.message));
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
    await waitReady(page);

    // 5 drawer open framing
    await page.evaluate(() => {
      window.__maiden.selectCharacter('clara');
      window.__maiden.setBackdrop('portrait');
      window.__maiden.setAccessory('acc-none');
      document.querySelector('.tab[data-tab="characters"]')?.click();
      const panel = document.getElementById('panel');
      const drawer = document.getElementById('btn-drawer');
      panel?.classList.remove('collapsed');
      drawer?.classList.add('open');
      window.__maiden.setDrawerLift?.(1);
    });
    await setCam(page, 'full');
    await page.waitForTimeout(1000);
    await shot(page, 'maiden-clara-mobile-drawer.png');

    // 6 sera mobile full
    await page.evaluate(() => {
      window.__maiden.selectCharacter('sera');
      window.__maiden.setBackdrop('warm-sunset');
      document.getElementById('panel')?.classList.add('collapsed');
      document.getElementById('btn-drawer')?.classList.remove('open');
    });
    await setCam(page, 'full');
    await shot(page, 'maiden-sera-mobile-full.png');

    await context.close();
  }

  await browser.close();
  console.log('Sprint 6 capture complete (6 screenshots)');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

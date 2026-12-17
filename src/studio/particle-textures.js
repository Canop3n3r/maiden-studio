import * as THREE from 'three';

/**
 * Soft procedural CanvasTexture sprites for Points (no raw square pixels).
 */

/**
 * @param {number} size
 * @param {(ctx: CanvasRenderingContext2D, size: number) => void} draw
 */
function canvasTexture(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft radial bokeh glow for stage dust / starlight motes. */
export function makeBokehTexture(size = 64) {
  return canvasTexture(size, (ctx, s) => {
    const c = s / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

/** Delicate sakura petal silhouette. */
export function makePetalTexture(size = 64) {
  return canvasTexture(size, (ctx, s) => {
    const c = s / 2;
    ctx.clearRect(0, 0, s, s);
    ctx.translate(c, c);
    ctx.rotate(-0.35);
    ctx.beginPath();
    // Soft heart-ish petal lobe
    ctx.moveTo(0, s * 0.28);
    ctx.bezierCurveTo(s * 0.28, s * 0.08, s * 0.32, -s * 0.18, 0, -s * 0.32);
    ctx.bezierCurveTo(-s * 0.32, -s * 0.18, -s * 0.28, s * 0.08, 0, s * 0.28);
    ctx.closePath();
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 0.38);
    g.addColorStop(0, 'rgba(255,240,248,1)');
    g.addColorStop(0.45, 'rgba(255,192,212,0.95)');
    g.addColorStop(1, 'rgba(255,160,190,0)');
    ctx.fillStyle = g;
    ctx.fill();
    // Soft notch tip
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.08, s * 0.06, s * 0.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();
  });
}

/** 4-point sparkle for magic / poke FX. */
export function makeSparkleTexture(size = 64) {
  return canvasTexture(size, (ctx, s) => {
    const c = s / 2;
    ctx.clearRect(0, 0, s, s);
    // Soft glow underlay
    const glow = ctx.createRadialGradient(c, c, 0, c, c, c * 0.55);
    glow.addColorStop(0, 'rgba(255,255,255,0.9)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, s, s);
    // 4-point star
    ctx.translate(c, c);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? s * 0.42 : s * 0.08;
      const a = -Math.PI / 2 + (i * Math.PI) / 4;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 0.42);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,248,220,0.95)');
    g.addColorStop(1, 'rgba(255,220,180,0)');
    ctx.fillStyle = g;
    ctx.fill();
  });
}

/** Soft heart sprite for headpat float FX. */
export function makeHeartTexture(size = 64) {
  return canvasTexture(size, (ctx, s) => {
    const c = s / 2;
    ctx.clearRect(0, 0, s, s);
    ctx.translate(c, c * 1.05);
    const sc = s * 0.018;
    ctx.beginPath();
    ctx.moveTo(0, 6 * sc);
    ctx.bezierCurveTo(14 * sc, -2 * sc, 12 * sc, -14 * sc, 0, -8 * sc);
    ctx.bezierCurveTo(-12 * sc, -14 * sc, -14 * sc, -2 * sc, 0, 6 * sc);
    ctx.closePath();
    const g = ctx.createRadialGradient(0, -2 * sc, 0, 0, 0, 16 * sc);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,176,200,0.95)');
    g.addColorStop(1, 'rgba(255,140,180,0)');
    ctx.fillStyle = g;
    ctx.fill();
  });
}

/**
 * Shared PointsMaterial defaults for soft sprites.
 * @param {THREE.Texture} map
 * @param {object} [opts]
 */
export function softPointsMaterial(map, opts = {}) {
  return new THREE.PointsMaterial({
    map,
    color: opts.color ?? '#ffffff',
    size: opts.size ?? 0.06,
    transparent: true,
    opacity: opts.opacity ?? 0.85,
    depthWrite: false,
    depthTest: opts.depthTest !== false,
    sizeAttenuation: true,
    blending: opts.blending ?? THREE.NormalBlending,
    alphaTest: 0.02,
  });
}

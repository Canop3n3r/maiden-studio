/**
 * Photo Mode export crop frames.
 */

/** @typedef {'full'|'portrait'|'square'} PhotoFrameId */

export const PHOTO_FRAMES = Object.freeze([
  { id: 'full', name: 'Full', aspect: null },
  { id: 'portrait', name: 'Portrait 4:5', aspect: 4 / 5 },
  { id: 'square', name: 'Square 1:1', aspect: 1 },
]);

/**
 * @param {string} id
 * @returns {PhotoFrameId}
 */
export function normalizePhotoFrame(id) {
  if (id === 'portrait' || id === 'square' || id === 'full') return id;
  return 'full';
}

/**
 * Crop a source canvas into a PNG data URL for the chosen frame.
 * @param {HTMLCanvasElement} source
 * @param {PhotoFrameId} frameId
 * @returns {string}
 */
export function cropCanvasToDataUrl(source, frameId) {
  const frame = PHOTO_FRAMES.find((f) => f.id === normalizePhotoFrame(frameId)) ?? PHOTO_FRAMES[0];
  if (!frame.aspect) {
    return source.toDataURL('image/png');
  }

  const sw = source.width;
  const sh = source.height;
  const srcAspect = sw / sh;
  let cw;
  let ch;
  if (srcAspect > frame.aspect) {
    ch = sh;
    cw = Math.round(sh * frame.aspect);
  } else {
    cw = sw;
    ch = Math.round(sw / frame.aspect);
  }
  const sx = Math.floor((sw - cw) / 2);
  const sy = Math.floor((sh - ch) / 2);

  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const ctx = out.getContext('2d');
  if (!ctx) return source.toDataURL('image/png');
  ctx.drawImage(source, sx, sy, cw, ch, 0, 0, cw, ch);
  return out.toDataURL('image/png');
}

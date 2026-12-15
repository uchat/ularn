import { OBJ, ARMOR_IDS, WEAPON_IDS, GEM_IDS } from '../engine/constants.js';
import { drawPropOrBuilding } from '../render/tiles/drawTile.js';

export const ITEM_ICON_SIZE = 30;

const GOLD_IDS = new Set([OBJ.OGOLDPILE, OBJ.ODGOLD, OBJ.OMAXGOLD, OBJ.OKGOLD]);
const STANDARD_HEIGHT_IDS = new Set([
  OBJ.OPOTION,
  OBJ.OORB,
  OBJ.OORBOFDRAGON,
  OBJ.OSPEED,
  OBJ.OACID,
  OBJ.OHASH,
  OBJ.OCOKE,
  OBJ.OSHIELD,
]);

/**
 * Compute canvas translation and scale so any item sprite fits cleanly inside a square icon.
 * @param {number} obj
 * @param {number} [size]
 * @returns {{ cx: number, cy: number, scale: number }}
 */
export function getItemIconFraming(obj, size = ITEM_ICON_SIZE) {
  const k = size / ITEM_ICON_SIZE;

  if (obj === OBJ.OLANCE || obj === OBJ.OSLAYER) return { cx: size * 0.54, cy: size * 0.80, scale: 0.86 * k };
  if (obj === OBJ.OLARNEYE) return { cx: size * 0.50, cy: size * 0.84, scale: 1.00 * k };
  if (obj === OBJ.OSCROLL) return { cx: size * 0.50, cy: size * 0.72, scale: 1.20 * k };
  if (obj === OBJ.OBOOK) return { cx: size * 0.50, cy: size * 0.58, scale: 1.15 * k };
  if (obj === OBJ.OCOOKIE) return { cx: size * 0.48, cy: size * 0.60, scale: 1.10 * k };
  if (GOLD_IDS.has(obj)) return { cx: size * 0.50, cy: size * 0.56, scale: 1.05 * k };

  const isRing = obj >= OBJ.ORINGOFEXTRA && obj <= OBJ.ODAMRING;
  if (STANDARD_HEIGHT_IDS.has(obj) || GEM_IDS.has(obj) || ARMOR_IDS.has(obj) || isRing) {
    return { cx: size * 0.50, cy: size * 0.74, scale: 1.06 * k };
  }

  // Tall items (OSHROOMS, WEAPON_IDS, and fallback relic medallions)
  return { cx: size * 0.50, cy: size * 0.78, scale: 0.96 * k };
}

/**
 * Render a static, sign-free DPR-scaled item icon into a canvas element.
 * @param {HTMLCanvasElement|null} canvas
 * @param {number} obj
 * @param {number} [arg]
 * @param {number} [size]
 */
export function drawItemIcon(canvas, obj, arg = 0, size = ITEM_ICON_SIZE) {
  if (!canvas || typeof canvas.getContext !== 'function') return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  if (canvas.style) {
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
  }

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const { cx, cy, scale } = getItemIconFraming(obj, size);
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  drawPropOrBuilding(ctx, 0, 0, obj, arg, 0, 'dungeon', { hideSign: true, staticPose: true });
  ctx.restore();
}

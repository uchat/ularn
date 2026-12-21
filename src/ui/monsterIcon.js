import { drawMonster, isHugeMonster } from '../render/monsters/drawMonster.js';

export const MONSTER_ICON_W = 38;
export const MONSTER_ICON_H = 34;

/**
 * Render a static, DPR-scaled monster thumbnail into a canvas element.
 * @param {HTMLCanvasElement|null} canvas
 * @param {object|null} mon
 * @param {{ width?: number, height?: number }} [opts]
 */
export function drawMonsterIcon(canvas, mon, { width = MONSTER_ICON_W, height = MONSTER_ICON_H } = {}) {
  if (!canvas || typeof canvas.getContext !== 'function' || !mon) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  if (canvas.style) {
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }

  const huge = isHugeMonster(mon);
  const k = Math.min(width / 48, height / 44);
  const scale = (huge ? 0.56 : 0.76) * k;
  const anchorY = height * (huge ? 39 / 44 : 37 / 44);

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.translate(width / 2, anchorY);
  ctx.scale(scale, scale);
  drawMonster(ctx, 0, 0, {
    mon,
    hp: mon.hp,
    maxHp: mon.hp,
    walkPhase: 0,
    walkAmt: 0,
    flipX: false,
    time: 0.4,
    hurtFlash: 0,
  });
  ctx.restore();
}

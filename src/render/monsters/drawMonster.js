import { drawRodent, drawBeast, drawInsect, drawCentipede, drawSerpent, drawIceLizard, drawRustMonster, drawCentaur, drawPurpleWorm } from './creatures.js';
import { drawHumanoid, drawGnomeKing, drawUmberHulk, drawXvart, drawVampire, drawLeprechaun, drawNymph, drawElf, drawYeti, drawTroll } from './humanoids.js';
import { drawOrbOrVortex, drawOoze, drawGelatinousCube, drawGhost, drawWaterLord, drawDisenchantress, drawMimic, drawXorn, drawGreenUrchin, drawSpiritNaga, drawShamblingMound } from './mystics.js';
import { drawDragon, drawDemon, drawDemonPrince, drawLucifer } from './bosses.js';

const KIND_RENDERERS = {
  dragon: drawDragon,
  demon: drawDemon,
  demon_prince: drawDemonPrince,
  lucifer: drawLucifer,
  serpent: drawSerpent,
  ice_lizard: drawIceLizard,
  purple_worm: drawPurpleWorm,
  eye: drawOrbOrVortex,
  vortex: drawOrbOrVortex,
  water_lord: drawWaterLord,
  gnome_king: drawGnomeKing,
  umber_hulk: drawUmberHulk,
  xvart: drawXvart,
  vampire: drawVampire,
  leprechaun: drawLeprechaun,
  nymph: drawNymph,
  elf: drawElf,
  yeti: drawYeti,
  troll: drawTroll,
  ooze: drawOoze,
  cube: drawGelatinousCube,
  ghost: drawGhost,
  rodent: drawRodent,
  beast: drawBeast,
  insect: drawInsect,
  centipede: drawCentipede,
  rust_monster: drawRustMonster,
  centaur: drawCentaur,
  disenchantress: drawDisenchantress,
  mimic: drawMimic,
  xorn: drawXorn,
  green_urchin: drawGreenUrchin,
  spirit_naga: drawSpiritNaga,
  shambling_mound: drawShamblingMound,
};

const HUGE_MONSTER_KINDS = new Set([
  'dragon', 'demon', 'demon_prince', 'lucifer', 'brute', 'yeti', 'troll',
  'water_lord', 'gnome_king', 'umber_hulk', 'xorn', 'purple_worm', 'spirit_naga', 'shambling_mound',
]);

export const INVIS_SILHOUETTE_COLOR = '#e2e8f0';
export const INVIS_SILHOUETTE_PEAK_ALPHA = 0.5;
export const INVIS_FLASH_DURATION = 0.5;

const SIL_W = 72;
const SIL_H = 76;
const SIL_ORIGIN_X = 36;
const SIL_ORIGIN_Y = 60;
const SIL_SCALE = 2;

let silhouetteScratch = null;

function getSilhouetteScratch() {
  if (silhouetteScratch) return silhouetteScratch;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = SIL_W * SIL_SCALE;
  canvas.height = SIL_H * SIL_SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  silhouetteScratch = { canvas, ctx };
  return silhouetteScratch;
}

/**
 * Compute alpha envelope for a brief spectral flash on an invisible monster's attack.
 * Ramps 0 -> 0.5 over 0..0.12, holds 0.5 for 0.12..0.30, and eases smoothly back to 0.
 */
export function computeInvisFlashAlpha(t) {
  if (!Number.isFinite(t) || t <= 0 || t >= 1) return 0;
  if (t <= 0.12) return INVIS_SILHOUETTE_PEAK_ALPHA * (t / 0.12);
  if (t <= 0.30) return INVIS_SILHOUETTE_PEAK_ALPHA;
  const u = (t - 0.30) / 0.70;
  return INVIS_SILHOUETTE_PEAK_ALPHA * (1 - u) * (1 - u);
}

export function isHugeMonster(mon) {
  return Boolean(mon && HUGE_MONSTER_KINDS.has(mon.kind));
}

export function drawMonster(ctx, sx, sy, opts) {
  const {
    mon, hp, maxHp, walkPhase = 0, walkAmt = 0, flipX = false,
    time = 0, hurtFlash = 0, silhouette = false,
  } = opts;
  ctx.save();
  ctx.translate(sx, sy);

  const bob = Math.abs(Math.sin(walkPhase)) * 3.5 * walkAmt + Math.sin(time * 3.5 + mon.id) * 1.1;
  const stride = Math.sin(walkPhase) * 5 * walkAmt;
  const renderKind = KIND_RENDERERS[mon.kind] || drawHumanoid;

  if (silhouette) {
    const silColor = typeof silhouette === 'object' ? (silhouette.color || INVIS_SILHOUETTE_COLOR) : INVIS_SILHOUETTE_COLOR;
    const silAlpha = typeof silhouette === 'object' ? (silhouette.alpha ?? INVIS_SILHOUETTE_PEAK_ALPHA) : INVIS_SILHOUETTE_PEAK_ALPHA;
    if (silAlpha <= 0) {
      ctx.restore();
      return;
    }

    const scratch = getSilhouetteScratch();
    if (scratch) {
      const { canvas, ctx: sctx } = scratch;
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.clearRect(0, 0, SIL_W * SIL_SCALE, SIL_H * SIL_SCALE);

      sctx.save();
      sctx.setTransform(SIL_SCALE, 0, 0, SIL_SCALE, SIL_ORIGIN_X * SIL_SCALE, SIL_ORIGIN_Y * SIL_SCALE);
      if (flipX) sctx.scale(-1, 1);
      renderKind(sctx, { mon, col: mon.color, bob, stride, walkPhase, walkAmt, time });
      sctx.restore();

      sctx.save();
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.globalCompositeOperation = 'source-in';
      sctx.fillStyle = silColor;
      sctx.fillRect(0, 0, SIL_W * SIL_SCALE, SIL_H * SIL_SCALE);
      sctx.restore();

      ctx.globalAlpha *= silAlpha;
      ctx.drawImage(canvas, -SIL_ORIGIN_X, -SIL_ORIGIN_Y, SIL_W, SIL_H);
    } else {
      ctx.save();
      ctx.globalAlpha *= silAlpha;
      if (flipX) ctx.scale(-1, 1);
      renderKind(ctx, { mon, col: silColor, bob, stride, walkPhase, walkAmt, time });
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  const isHuge = isHugeMonster(mon);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2, isHuge ? 17 : 12, isHuge ? 8 : 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (flipX) ctx.scale(-1, 1);

  const col = hurtFlash > 0 ? '#ffffff' : mon.color;
  renderKind(ctx, { mon, col, bob, stride, walkPhase, walkAmt, time });

  ctx.restore();

  if (hp < maxHp && maxHp > 0) {
    const bw = 26;
    const pct = Math.max(0, Math.min(1, hp / maxHp));
    const barY = isHuge ? -54 : -42;
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(-bw / 2 - 1, barY - 1, bw + 2, 6);
    ctx.fillStyle = pct > 0.5 ? '#22c55e' : pct > 0.25 ? '#f59e0b' : '#ef4444';
    ctx.fillRect(-bw / 2, barY, bw * pct, 4);
  }

  ctx.restore();
}

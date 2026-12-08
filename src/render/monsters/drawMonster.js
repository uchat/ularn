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

export function isHugeMonster(mon) {
  return Boolean(mon && HUGE_MONSTER_KINDS.has(mon.kind));
}

export function drawMonster(ctx, sx, sy, opts) {
  const { mon, hp, maxHp, walkPhase = 0, walkAmt = 0, flipX = false, time = 0, hurtFlash = 0 } = opts;
  ctx.save();
  ctx.translate(sx, sy);

  const bob = Math.abs(Math.sin(walkPhase)) * 3.5 * walkAmt + Math.sin(time * 3.5 + mon.id) * 1.1;
  const stride = Math.sin(walkPhase) * 5 * walkAmt;

  const isHuge = isHugeMonster(mon);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2, isHuge ? 17 : 12, isHuge ? 8 : 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (flipX) ctx.scale(-1, 1);

  const col = hurtFlash > 0 ? '#ffffff' : mon.color;
  const renderKind = KIND_RENDERERS[mon.kind] || drawHumanoid;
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

import { HALF_W, HALF_H, WALL_H } from '../isoMath.js';
import { drawIsoDiamond, drawIsoBox } from '../primitives.js';

function tileHash(x, y) {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

export function drawFloorTile(ctx, cx, cy, gx, gy, biome, groundType, time) {
  const r = tileHash(gx, gy);
  if (biome === 'town') {
    if (groundType === 1) {
      const shade = 120 + Math.floor(r * 16);
      drawIsoDiamond(ctx, cx, cy, HALF_W, HALF_H, `rgb(${shade + 8}, ${shade}, ${shade - 10})`, 'rgba(65,55,45,0.45)', 1);
      ctx.fillStyle = 'rgba(255,245,230,0.09)';
      ctx.fillRect(cx - 8, cy - 3, 7, 3);
      ctx.fillRect(cx + 3, cy + 2, 6, 3);
    } else {
      const g = 104 + Math.floor(r * 22);
      const red = 56 + Math.floor(r * 14);
      const b = 46 + Math.floor(r * 10);
      drawIsoDiamond(ctx, cx, cy, HALF_W, HALF_H, `rgb(${red}, ${g}, ${b})`, 'rgba(30,55,25,0.22)', 0.7);
      if (r > 0.72) {
        ctx.strokeStyle = 'rgba(134, 215, 110, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy + 2); ctx.lineTo(cx - 6, cy - 3);
        ctx.moveTo(cx + 1, cy + 3); ctx.lineTo(cx + 3, cy - 2);
        ctx.stroke();
      } else if (r < 0.08) {
        ctx.fillStyle = r < 0.04 ? '#fef08a' : '#f9a8d4';
        ctx.fillRect(cx + 4, cy - 1, 2.5, 2.5);
      }
    }
  } else if (biome === 'volcano') {
    const v = 30 + Math.floor(r * 14);
    drawIsoDiamond(ctx, cx, cy, HALF_W, HALF_H, `rgb(${v + 12}, ${v}, ${v + 4})`, 'rgba(120,35,20,0.4)', 0.9);
    if (r > 0.78) {
      const pulse = 0.45 + 0.35 * Math.sin(time * 2.5 + gx + gy);
      ctx.strokeStyle = `rgba(251, 146, 60, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 2);
      ctx.lineTo(cx - 1, cy + 2);
      ctx.lineTo(cx + 9, cy - 1);
      ctx.stroke();
    }
  } else {
    const base = 52 + Math.floor(r * 14);
    drawIsoDiamond(ctx, cx, cy, HALF_W, HALF_H, `rgb(${base}, ${base + 3}, ${base + 11})`, 'rgba(22,26,38,0.6)', 0.9);
    if (r > 0.65) {
      ctx.strokeStyle = 'rgba(148,163,184,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 11, cy); ctx.lineTo(cx + 5, cy + 4);
      ctx.stroke();
    }
  }
}

export function drawWallTile(ctx, cx, cy, gx, gy, biome, time, wallOpts = {}) {
  const {
    cutAmt = 0,
    alpha = 1,
    dimmed = false,
  } = wallOpts;

  const r = tileHash(gx, gy);
  const fullH = WALL_H + (r > 0.8 ? 2 : 0);
  const stubH = 8;
  const h = fullH + (stubH - fullH) * cutAmt;

  ctx.save();
  if (alpha < 0.99) ctx.globalAlpha = alpha;

  if (biome === 'volcano') {
    const top = cutAmt > 0.45 ? '#5c2424' : '#451a1a';
    const left = '#311214';
    const right = '#210c0e';
    drawIsoBox(ctx, cx, cy, HALF_W, HALF_H, h, top, left, right, 'rgba(15,6,6,0.7)');
    const glow = 0.35 + 0.25 * Math.sin(time * 2.2 + gx * 0.7);
    ctx.strokeStyle = `rgba(249, 115, 22, ${glow.toFixed(2)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - HALF_W + 4, cy - 2);
    ctx.lineTo(cx, cy + HALF_H - 3);
    ctx.lineTo(cx + HALF_W - 4, cy - 2);
    ctx.stroke();
  } else {
    const v = Math.floor(r * 10);
    const top = cutAmt > 0.45
      ? `rgb(${72 + v}, ${80 + v}, ${98 + v})`
      : `rgb(${84 + v}, ${90 + v}, ${106 + v})`;
    const left = `rgb(${62 + v}, ${67 + v}, ${82 + v})`;
    const right = `rgb(${44 + v}, ${48 + v}, ${60 + v})`;
    drawIsoBox(ctx, cx, cy, HALF_W, HALF_H, h, top, left, right, 'rgba(18,22,32,0.75)');

    if (h > 16) {
      ctx.strokeStyle = 'rgba(15, 20, 30, 0.38)';
      ctx.lineWidth = 1;
      const mid = h * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx - HALF_W, cy - mid);
      ctx.lineTo(cx, cy + HALF_H - mid);
      ctx.lineTo(cx + HALF_W, cy - mid);
      ctx.stroke();
    }

    ctx.strokeStyle = cutAmt > 0.45 ? 'rgba(148, 163, 184, 0.36)' : 'rgba(203, 213, 225, 0.18)';
    ctx.lineWidth = cutAmt > 0.45 ? 1.2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx - HALF_W + 2, cy - h);
    ctx.lineTo(cx, cy - HALF_H - h + 1);
    ctx.lineTo(cx + HALF_W - 2, cy - h);
    ctx.stroke();
  }

  if (dimmed) {
    ctx.globalAlpha = Math.min(1, alpha) * 0.44;
    drawIsoDiamond(ctx, cx, cy - h, HALF_W, HALF_H, '#050814');
  }
  ctx.restore();
}

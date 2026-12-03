import { drawIsoDiamond, drawIsoBox, drawBuildingSign } from '../primitives.js';
import { OBJ } from '../../engine/constants.js';

export function drawStairsDown(ctx, cx, cy) {
  drawIsoDiamond(ctx, cx, cy, 22, 11, '#0f172a', '#94a3b8', 1.2);
  for (let i = 0; i < 4; i++) {
    const off = i * 4;
    ctx.fillStyle = `rgb(${115 - i * 22}, ${125 - i * 22}, ${142 - i * 22})`;
    ctx.fillRect(cx - 12 + off, cy - 5 + i * 2.5, 24 - off * 1.4, 3);
  }
  drawBuildingSign(ctx, cx, cy - 20, 'DOWN ▼', 'rgba(15,23,42,0.75)', '#93c5fd');
}

export function drawStairsUp(ctx, cx, cy) {
  for (let i = 0; i < 4; i++) {
    drawIsoBox(ctx, cx, cy - i * 4, 18 - i * 3, 9 - i * 1.5, 5, '#cbd5e1', '#94a3b8', '#64748b');
  }
  drawBuildingSign(ctx, cx, cy - 28, 'UP ▲', 'rgba(15,23,42,0.75)', '#86efac');
}

export function drawElevator(ctx, cx, cy, obj) {
  const isUp = obj === OBJ.OELEVATORUP;
  drawIsoBox(ctx, cx, cy, 18, 9, 8, '#eab308', '#ca8a04', '#a16207', '#422006');
  drawBuildingSign(ctx, cx, cy - 22, isUp ? 'ELEV ▲' : 'ELEV ▼', 'rgba(66,32,6,0.9)', '#fde047');
}

export function drawAltar(ctx, cx, cy, time) {
  drawIsoBox(ctx, cx, cy, 18, 9, 14, '#f8fafc', '#cbd5e1', '#94a3b8', '#475569');
  drawIsoDiamond(ctx, cx, cy - 14, 9, 4.5, '#f59e0b');
  const flk = Math.sin(time * 9) * 1;
  for (const ox of [-9, 9]) {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(cx + ox - 1.5, cy - 21, 3, 7);
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(cx + ox, cy - 23 + flk * 0.4, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawFountain(ctx, cx, cy, obj, time) {
  const alive = obj === OBJ.OFOUNTAIN;
  drawIsoBox(ctx, cx, cy, 18, 9, 8, '#cbd5e1', '#94a3b8', '#64748b', '#334155');
  drawIsoDiamond(ctx, cx, cy - 8, 13, 6.5, alive ? '#0ea5e9' : '#475569');
  if (alive) {
    const h = 10 + Math.sin(time * 7) * 3;
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx, cy - 8 - h);
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 10 - (time * 16) % 9, 1.8, 0, Math.PI * 2);
    ctx.arc(cx + 4, cy - 11 - (time * 16 + 4) % 9, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawThrone(ctx, cx, cy, obj) {
  const jeweled = obj !== OBJ.ODEADTHRONE;
  const top = jeweled ? '#facc15' : '#94a3b8';
  const left = jeweled ? '#ca8a04' : '#64748b';
  const right = jeweled ? '#a16207' : '#475569';
  drawIsoBox(ctx, cx, cy, 14, 7, 10, top, left, right, '#422006');
  drawIsoBox(ctx, cx - 5, cy - 10, 10, 4, 18, top, left, right, '#422006');
  if (jeweled) {
    ctx.fillStyle = '#ef4444'; ctx.fillRect(cx - 7, cy - 23, 3, 3);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(cx - 2, cy - 25, 3, 3);
  }
}

export function drawStatue(ctx, cx, cy) {
  drawIsoBox(ctx, cx, cy, 13, 6.5, 8, '#cbd5e1', '#94a3b8', '#64748b');
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(cx - 5, cy - 27, 10, 18, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy - 31, 5.5, 0, Math.PI * 2);
  ctx.fill();
}

export function drawMirror(ctx, cx, cy) {
  drawIsoBox(ctx, cx, cy, 12, 4, 24, '#cbd5e1', '#38bdf8', '#7dd3fc', '#f8fafc');
}

export function drawChest(ctx, cx, cy) {
  drawIsoBox(ctx, cx, cy, 13, 7, 11, '#b45309', '#92400e', '#78350f', '#29170a');
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx + 2, cy - 8, 4, 4);
}

export function drawPit(ctx, cx, cy) {
  drawIsoDiamond(ctx, cx, cy, 18, 9, '#09090b', '#71717a', 1.5);
  drawIsoDiamond(ctx, cx, cy + 2, 12, 6, '#000000');
}

export function drawArrowTrap(ctx, cx, cy) {
  drawIsoDiamond(ctx, cx, cy, 14, 7, 'rgba(239,68,68,0.28)', '#ef4444', 1.3);
  ctx.fillStyle = '#fca5a5';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('^', cx, cy + 3);
}

export function drawTeleporter(ctx, cx, cy, time) {
  const r = 13 + Math.sin(time * 5) * 2;
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(168,85,247,0.35)';
  ctx.fill();
}

export function drawAnnihilation(ctx, cx, cy, time) {
  const r = 13 + Math.sin(time * 8) * 2;
  ctx.save();
  ctx.shadowColor = '#a855f7';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#030712';
  ctx.beginPath();
  ctx.arc(cx, cy - 14, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

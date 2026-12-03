import { drawIsoDiamond, drawIsoBox, drawBuildingSign } from '../primitives.js';
import { OBJ } from '../../engine/constants.js';

function drawPitchedRoof(ctx, cx, cy, hw, hh, baseH, peakH, colLeft, colRight) {
  const apexX = cx;
  const apexY = cy - baseH - peakH;
  ctx.beginPath();
  ctx.moveTo(cx - hw - 3, cy - baseH);
  ctx.lineTo(cx, cy + hh - baseH + 2);
  ctx.lineTo(apexX, apexY);
  ctx.closePath();
  ctx.fillStyle = colLeft;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + hw + 3, cy - baseH);
  ctx.lineTo(cx, cy + hh - baseH + 2);
  ctx.lineTo(apexX, apexY);
  ctx.closePath();
  ctx.fillStyle = colRight;
  ctx.fill();
  ctx.stroke();
}

export function drawHome(ctx, cx, cy, time) {
  drawIsoBox(ctx, cx, cy, 26, 13, 28, '#e7d5b8', '#d6c19e', '#b59d78', 'rgba(40,25,15,0.6)');
  drawPitchedRoof(ctx, cx, cy, 28, 14, 28, 22, '#b91c1c', '#991b1b');
  ctx.fillStyle = '#fde047';
  ctx.fillRect(cx - 16, cy - 16, 7, 7);
  ctx.fillStyle = '#5c3317';
  ctx.fillRect(cx + 6, cy - 14, 7, 13);
  drawIsoBox(ctx, cx + 10, cy - 35, 5, 2.5, 12, '#78716c', '#57534e', '#44403c');
  const puffY = ((time * 14) % 18);
  ctx.fillStyle = `rgba(226,232,240,${(0.45 * (1 - puffY / 18)).toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(cx + 10 + Math.sin(time * 2) * 3, cy - 50 - puffY, 4 + puffY * 0.2, 0, Math.PI * 2);
  ctx.fill();
  drawBuildingSign(ctx, cx, cy - 60, 'HOME');
}

export function drawVolcanoDown(ctx, cx, cy, time) {
  drawIsoDiamond(ctx, cx, cy, 26, 13, '#1c1917', '#7c2d12', 2);
  drawIsoDiamond(ctx, cx, cy + 1, 17, 8.5, '#0c0a09');
  const glow = 0.55 + 0.35 * Math.sin(time * 4);
  ctx.fillStyle = `rgba(234, 88, 12, ${glow.toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const p = (time * 18 + i * 9) % 26;
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(cx - 5 + i * 5 + Math.sin(time * 3 + i) * 3, cy - p, 2.2, 2.2);
  }
  drawBuildingSign(ctx, cx, cy - 32, 'VOLCANO', 'rgba(69,10,10,0.9)', '#fca5a5');
}

export function drawVolcanoUp(ctx, cx, cy) {
  drawIsoDiamond(ctx, cx, cy, 22, 11, '#292524', '#fb923c', 1.5);
  const grad = ctx.createLinearGradient(cx, cy - 55, cx, cy);
  grad.addColorStop(0, 'rgba(254,249,195,0.45)');
  grad.addColorStop(1, 'rgba(254,249,195,0.03)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy - 55); ctx.lineTo(cx + 10, cy - 55);
  ctx.lineTo(cx + 14, cy); ctx.lineTo(cx - 14, cy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d6a461';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy); ctx.lineTo(cx - 4, cy - 46);
  ctx.moveTo(cx + 4, cy); ctx.lineTo(cx + 4, cy - 46);
  ctx.stroke();
  drawBuildingSign(ctx, cx, cy - 54, 'TO TOWN');
}

export function drawDndStore(ctx, cx, cy) {
  drawIsoBox(ctx, cx, cy, 27, 13.5, 29, '#c28b54', '#9a6536', '#784c26', '#29170a');
  drawPitchedRoof(ctx, cx, cy, 29, 14.5, 29, 20, '#1d4ed8', '#1e3a8a');
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(cx - 18, cy - 16, 15, 5);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(cx - 13, cy - 16, 5, 5);
  drawBuildingSign(ctx, cx, cy - 58, 'DND STORE');
}

export function drawBank(ctx, cx, cy, obj) {
  drawIsoBox(ctx, cx, cy, 28, 14, 32, '#f1f5f9', '#cbd5e1', '#94a3b8', '#475569');
  drawPitchedRoof(ctx, cx, cy, 29, 14.5, 32, 16, '#eab308', '#ca8a04');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx + 3, cy - 22, 3, 20);
  ctx.fillRect(cx + 11, cy - 25, 3, 20);
  ctx.fillRect(cx + 19, cy - 28, 3, 20);
  drawBuildingSign(ctx, cx, cy - 56, obj === OBJ.OBANK ? 'BANK' : 'BANK BR.');
}

export function drawSchool(ctx, cx, cy) {
  drawIsoBox(ctx, cx, cy, 27, 13.5, 34, '#a8a29e', '#78716c', '#57534e', '#1c1917');
  drawPitchedRoof(ctx, cx, cy, 28, 14, 34, 28, '#6d28d9', '#4c1d95');
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(cx - 14, cy - 22, 6, 9);
  ctx.fillRect(cx + 8, cy - 22, 6, 9);
  drawBuildingSign(ctx, cx, cy - 68, 'COLLEGE');
}

export function drawTradePost(ctx, cx, cy) {
  drawIsoBox(ctx, cx, cy, 25, 12.5, 24, '#d4a373', '#a98467', '#7f5539', '#2b1d12');
  drawPitchedRoof(ctx, cx, cy, 27, 13.5, 24, 16, '#15803d', '#166534');
  drawBuildingSign(ctx, cx, cy - 48, 'TRADING');
}

export function drawLrs(ctx, cx, cy) {
  drawIsoBox(ctx, cx, cy, 25, 12.5, 28, '#94a3b8', '#64748b', '#475569', '#0f172a');
  drawPitchedRoof(ctx, cx, cy, 26, 13, 28, 14, '#334155', '#1e293b');
  drawBuildingSign(ctx, cx, cy - 49, 'LRS TAX');
}

export function drawPad(ctx, cx, cy) {
  drawIsoBox(ctx, cx, cy, 24, 12, 24, '#a21caf', '#701a75', '#4a044e', '#1e1b4b');
  drawPitchedRoof(ctx, cx, cy, 26, 13, 24, 16, '#ec4899', '#be185d');
  drawBuildingSign(ctx, cx, cy - 48, "MCDOPE'S");
}

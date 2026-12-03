import { drawIsoDiamond, drawIsoBox, drawBuildingSign } from '../primitives.js';
import { OBJ, ARMOR_IDS, GEM_IDS } from '../../engine/constants.js';

export function drawGold(ctx, cx, cy, time) {
  const bob = Math.sin(time * 4 + cx) * 1.2;
  ctx.fillStyle = '#ca8a04';
  ctx.beginPath(); ctx.ellipse(cx, cy + 1, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath(); ctx.arc(cx - 4, cy - 2 + bob * 0.3, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 3, cy - 1, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy - 5 + bob * 0.5, 3.8, 0, Math.PI * 2); ctx.fill();
}

export function drawPotion(ctx, cx, cy, arg, time) {
  const bob = Math.sin(time * 3.5 + arg) * 2;
  const colors = ['#ec4899', '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#8b5cf6'];
  const col = arg === 21 ? '#fde047' : colors[arg % colors.length];
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 2, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(cx, cy - 6 + bob, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(cx - 2, cy - 15 + bob, 4, 4);
  if (arg === 21) {
    drawBuildingSign(ctx, cx, cy - 24, 'CURE!', 'rgba(133,77,14,0.9)', '#fef08a');
  }
}

export function drawScroll(ctx, cx, cy, time) {
  const bob = Math.sin(time * 3 + cx) * 1.5;
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(cx - 7, cy - 10 + bob, 14, 9, 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(cx - 1.5, cy - 10 + bob, 3, 9);
}

export function drawBook(ctx, cx, cy, time) {
  const bob = Math.sin(time * 3 + cx) * 1.5;
  drawIsoBox(ctx, cx, cy + bob * 0.5, 9, 5, 4, '#7c3aed', '#5b21b6', '#f8fafc', '#1e1b4b');
}

export function drawCookie(ctx, cx, cy) {
  ctx.fillStyle = '#d97706';
  ctx.beginPath(); ctx.arc(cx, cy - 3, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#78350f';
  ctx.fillRect(cx - 2, cy - 5, 2, 2); ctx.fillRect(cx + 2, cy - 2, 2, 2);
}

export function drawLarnEye(ctx, cx, cy, time) {
  const bob = Math.sin(time * 4) * 3;
  ctx.save();
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath(); ctx.ellipse(cx, cy - 10 + bob, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath(); ctx.arc(cx, cy - 10 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawBuildingSign(ctx, cx, cy - 24, 'EYE OF LARN', 'rgba(12,74,110,0.9)', '#bae6fd');
}

export function drawFallbackItem(ctx, cx, cy, obj, time) {
  const bob = Math.sin(time * 3.5 + obj) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 2, 8, 4, 0, 0, Math.PI * 2); ctx.fill();

  if (GEM_IDS.has(obj)) {
    const gemCol = obj === OBJ.ODIAMOND ? '#e0f2fe' : obj === OBJ.ORUBY ? '#f43f5e' : obj === OBJ.OEMERALD ? '#10b981' : '#3b82f6';
    drawIsoDiamond(ctx, cx, cy - 8 + bob, 7, 7, gemCol, '#ffffff', 1);
  } else if (ARMOR_IDS.has(obj) || obj === OBJ.OSHIELD) {
    ctx.fillStyle = obj === OBJ.OELVENCHAIN ? '#67e8f9' : obj === OBJ.OSSPLATE ? '#e2e8f0' : '#94a3b8';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(cx - 7, cy - 15 + bob, 14, 13, 3);
    ctx.fill(); ctx.stroke();
  } else if (obj >= OBJ.ORINGOFEXTRA && obj <= OBJ.ODAMRING) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy - 7 + bob, 5.5, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.save();
    ctx.translate(cx, cy - 9 + bob);
    ctx.rotate(-0.6);
    ctx.fillStyle = obj === OBJ.OSWORD || obj === OBJ.OLANCE || obj === OBJ.OSLAYER ? '#fde047' : '#cbd5e1';
    ctx.fillRect(-2, -11, 4, 15);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-5, 2, 10, 3);
    ctx.restore();
  }
}

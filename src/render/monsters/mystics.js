// Mystic & amorphous monsters: floating eye, vortex, ooze, ghost

export function drawOrbOrVortex(ctx, { mon, col, time }) {
  const floatY = -18 + Math.sin(time * 4.5 + mon.id) * 4;
  ctx.fillStyle = col;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, floatY, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (mon.kind === 'eye') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(2, floatY, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(3.5, floatY, 2.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, floatY, 6, time * 4, time * 4 + 4.2); ctx.stroke();
  }
}

export function drawOoze(ctx, { col, walkPhase, time }) {
  const squish = Math.sin(time * 5 + walkPhase) * 2;
  ctx.fillStyle = col;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(0, -8 + squish * 0.3, 13 + squish, 10 - squish * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath(); ctx.arc(-4, -11, 2.5, 0, Math.PI * 2); ctx.fill();
}

export function drawGhost(ctx, { mon, col, time }) {
  const floatY = -16 + Math.sin(time * 4 + mon.id) * 3.5;
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(0, floatY - 6, 8, Math.PI, 0);
  ctx.lineTo(9, floatY + 10);
  ctx.lineTo(3, floatY + 6);
  ctx.lineTo(0, floatY + 11);
  ctx.lineTo(-4, floatY + 6);
  ctx.lineTo(-9, floatY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(-3.5, floatY - 7, 2.2, 2.2);
  ctx.fillRect(2, floatY - 7, 2.2, 2.2);
}

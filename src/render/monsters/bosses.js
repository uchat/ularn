// Boss & high-tier monsters: dragons, demon lords, demon princes, God of Hellfire (Lucifer)

export function drawDragon(ctx, { col, bob, stride, walkPhase, time }) {
  const flap = Math.sin(time * 7 + walkPhase) * 8;
  ctx.fillStyle = col;
  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  ctx.moveTo(-4, -22 - bob);
  ctx.lineTo(-24, -34 - bob + flap);
  ctx.lineTo(-16, -12 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -22 - bob);
  ctx.lineTo(22, -32 - bob + flap);
  ctx.lineTo(14, -12 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = col;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, -16 - bob, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(10, -28 - bob, 8, 5.5, -0.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(12, -30 - bob, 2.5, 2.5);

  ctx.strokeStyle = col;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-5, -9 - bob); ctx.lineTo(-6 - stride, 0);
  ctx.moveTo(5, -9 - bob); ctx.lineTo(6 + stride, 0);
  ctx.stroke();
}

export function drawDemon(ctx, { mon, col, bob, stride, time }) {
  const hScale = mon.kind === 'lucifer' ? 1.25 : mon.kind === 'demon_prince' ? 1.15 : 1.05;
  ctx.scale(hScale, hScale);

  ctx.fillStyle = mon.kind === 'lucifer' ? 'rgba(250,204,21,0.28)' : 'rgba(220,38,38,0.25)';
  ctx.beginPath(); ctx.arc(0, -22 - bob, 20, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.moveTo(-6, -24 - bob); ctx.lineTo(-22, -38 - bob + Math.sin(time * 6) * 4); ctx.lineTo(-14, -14 - bob);
  ctx.moveTo(6, -24 - bob); ctx.lineTo(22, -38 - bob + Math.sin(time * 6) * 4); ctx.lineTo(14, -14 - bob);
  ctx.fill();

  ctx.strokeStyle = col;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-4, -12 - bob); ctx.lineTo(-6 - stride, 0);
  ctx.moveTo(4, -12 - bob); ctx.lineTo(6 + stride, 0);
  ctx.stroke();

  ctx.fillStyle = col;
  ctx.beginPath(); ctx.roundRect(-10, -30 - bob, 20, 20, 5); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -36 - bob, 8, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-6, -40 - bob); ctx.lineTo(-12, -49 - bob);
  ctx.moveTo(6, -40 - bob); ctx.lineTo(12, -49 - bob);
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-3.5, -38 - bob, 2.5, 2.5);
  ctx.fillRect(2, -38 - bob, 2.5, 2.5);
}

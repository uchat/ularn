// Humanoid monsters: goblin, orc, brute, undead, fey, imp

export function drawHumanoid(ctx, { mon, col, bob, stride }) {
  const s = mon.kind === 'brute' ? 1.22 : (mon.kind === 'goblin' || mon.kind === 'imp') ? 0.92 : 1.0;
  ctx.scale(s, s);

  // Legs
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, -10 - bob); ctx.lineTo(-4 - stride, 0);
  ctx.moveTo(3, -10 - bob); ctx.lineTo(4 + stride, 0);
  ctx.stroke();

  // Torso with crisp rim highlight for dark-floor visibility
  ctx.fillStyle = col;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.roundRect(-7.5, -24 - bob, 15, 15, 4);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Swinging arms + small club/weapon for goblins & orcs
  ctx.strokeStyle = col;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-7, -21 - bob); ctx.lineTo(-10 + stride * 0.6, -13 - bob);
  ctx.moveTo(7, -21 - bob); ctx.lineTo(10 - stride * 0.6, -13 - bob);
  ctx.stroke();

  if (mon.kind === 'goblin' || mon.kind === 'orc') {
    ctx.strokeStyle = '#d6a461';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(10 - stride * 0.6, -13 - bob);
    ctx.lineTo(14 - stride * 0.6, -21 - bob);
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = col;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, -29 - bob, 6.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Pointed ears & tiny horns for kobolds/goblins/imps
  if (mon.kind === 'goblin' || mon.kind === 'imp') {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(-5, -31 - bob); ctx.lineTo(-11, -35 - bob); ctx.lineTo(-5, -28 - bob);
    ctx.moveTo(5, -31 - bob); ctx.lineTo(11, -35 - bob); ctx.lineTo(5, -28 - bob);
    ctx.fill(); ctx.stroke();
  }

  // Bright glowing eyes
  ctx.fillStyle = mon.kind === 'undead' ? '#ef4444' : '#fef08a';
  ctx.fillRect(1, -30.5 - bob, 2.2, 2.2);
  ctx.fillRect(4, -30.5 - bob, 2.2, 2.2);
}

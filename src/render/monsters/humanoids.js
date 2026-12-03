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

export function drawGnomeKing(ctx, { col, bob, stride }) {
  // // Royal crimson cape behind torso
  // ctx.fillStyle = '#991b1b';
  // ctx.strokeStyle = '#0f172a';
  // ctx.lineWidth = 1.2;
  // ctx.beginPath();
  // ctx.moveTo(-8, -27 - bob);
  // ctx.lineTo(8, -27 - bob);
  // ctx.lineTo(14, -4 - bob * 0.4);
  // ctx.lineTo(-14, -4 - bob * 0.4);
  // ctx.closePath();
  // ctx.fill();
  // ctx.stroke();

  // Sturdy legs
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -10 - bob);
  ctx.lineTo(-5 - stride, 0);
  ctx.moveTo(4, -10 - bob);
  ctx.lineTo(5 + stride, 0);
  ctx.stroke();

  // Stout torso
  ctx.fillStyle = col;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(-9.5, -27 - bob, 19, 18, 4.5);
  ctx.fill();
  ctx.stroke();

  // Dark belt & flat gold buckle
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-9.5, -15 - bob, 19, 3);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(-2.5, -15.5 - bob, 5, 4);

  // Thick swinging arms
  ctx.strokeStyle = col;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-9, -23 - bob);
  ctx.lineTo(-11.5 + stride * 0.6, -15 - bob);
  ctx.moveTo(9, -23 - bob);
  ctx.lineTo(11.5 - stride * 0.6, -15 - bob);
  ctx.stroke();

  // Heavy golden war-scepter in right hand
  const handX = 11.5 - stride * 0.6;
  const topX = 16 - stride * 0.6;
  const handY = -15 - bob;
  const topY = -34 - bob;
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.lineTo(topX, topY);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(topX, topY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(topX, topY, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Head + pointed gnome ears
  ctx.fillStyle = col;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-6, -34 - bob);
  ctx.lineTo(-12.5, -38 - bob);
  ctx.lineTo(-6, -30 - bob);
  ctx.moveTo(6, -34 - bob);
  ctx.lineTo(12.5, -38 - bob);
  ctx.lineTo(6, -30 - bob);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -33 - bob, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // // White royal beard
  // ctx.fillStyle = '#f1f5f9';
  // ctx.strokeStyle = '#0f172a';
  // ctx.lineWidth = 1;
  // ctx.beginPath();
  // ctx.moveTo(-5.5, -30 - bob);
  // ctx.lineTo(0, -21 - bob);
  // ctx.lineTo(5.5, -30 - bob);
  // ctx.closePath();
  // ctx.fill();
  // ctx.stroke();

  // 3-point gold crown with ruby dot
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-6.5, -39 - bob);
  ctx.lineTo(-6.5, -45 - bob);
  ctx.lineTo(-2.5, -41.5 - bob);
  ctx.lineTo(0, -46 - bob);
  ctx.lineTo(2.5, -41.5 - bob);
  ctx.lineTo(6.5, -45 - bob);
  ctx.lineTo(6.5, -39 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(0, -40.5 - bob, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Crisp glowing eyes
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(1, -34.5 - bob, 2.2, 2.2);
  ctx.fillRect(4, -34.5 - bob, 2.2, 2.2);
}

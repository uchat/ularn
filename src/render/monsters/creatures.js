// Creature monsters: rodent (lemming), beast (jackal, hell hound, centaur, rothe), insect, serpent

export function drawRodent(ctx, { col, walkPhase, walkAmt, time }) {
  const stride = Math.sin(walkPhase) * 5 * walkAmt;
  const hop = Math.abs(Math.sin(time * 6 + walkPhase)) * (1.8 + walkAmt * 2.5);

  ctx.strokeStyle = '#785a3c';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, -5 - hop);
  ctx.lineTo(-11, -7 - hop + Math.sin(time * 9) * 1.5);
  ctx.stroke();

  ctx.fillStyle = '#f4a29e';
  ctx.beginPath();
  ctx.ellipse(-4 - stride * 0.4, -1 - hop * 0.3, 2.5, 1.5, 0, 0, Math.PI * 2);
  ctx.ellipse(4 + stride * 0.4, -1 - hop * 0.3, 2.5, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = col;
  ctx.strokeStyle = '#422006';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(0, -6.5 - hop, 8.5, 6.2, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.ellipse(1, -4.5 - hop, 5.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.ellipse(-1.5, -10.5 - hop, 5, 1.8, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(3, -12.5 - hop, 2.6, 0, Math.PI * 2);
  ctx.arc(6.5, -12 - hop, 2.3, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fda4af';
  ctx.beginPath();
  ctx.arc(3.3, -12.5 - hop, 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(5.5, -8.5 - hop, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.arc(9, -6.8 - hop, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBeast(ctx, { mon, col, bob, stride, time }) {
  const yOff = -bob * 0.6;

  ctx.strokeStyle = col;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -13 + yOff);
  ctx.quadraticCurveTo(-17, -18 + yOff + Math.sin(time * 7) * 2, -14, -22 + yOff);
  ctx.stroke();

  ctx.strokeStyle = '#29170a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-6, -10 + yOff); ctx.lineTo(-9 + stride, 0);
  ctx.moveTo(5, -10 + yOff); ctx.lineTo(7 - stride, 0);
  ctx.stroke();

  ctx.fillStyle = col;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(-1, -13 + yOff, 11, 5.5, -0.12, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.strokeStyle = col;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-8, -11 + yOff); ctx.lineTo(-10 - stride, 1);
  ctx.moveTo(6, -11 + yOff); ctx.lineTo(8 + stride, 1);
  ctx.stroke();

  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(5, -15 + yOff);
  ctx.lineTo(10, -23 + yOff);
  ctx.lineTo(18, -19 + yOff);
  ctx.lineTo(14, -15 + yOff);
  ctx.lineTo(7, -11 + yOff);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(8, -22 + yOff); ctx.lineTo(6.5, -30 + yOff); ctx.lineTo(11, -23 + yOff);
  ctx.moveTo(11, -22 + yOff); ctx.lineTo(12, -29.5 + yOff); ctx.lineTo(14, -21.5 + yOff);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = mon.id === 20 ? '#fef08a' : '#facc15';
  ctx.fillRect(11.5, -21 + yOff, 2.2, 2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(15.5, -17.5 + yOff); ctx.lineTo(16.5, -15 + yOff); ctx.lineTo(17.5, -17.5 + yOff);
  ctx.fill();
}

export function drawInsect(ctx, { col, bob, walkPhase, time }) {
  const scurry = Math.sin(time * 12 + walkPhase * 1.4) * 3;
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const [lx, phase] of [[-7, 1], [-1, -1], [5, 1]]) {
    ctx.beginPath();
    ctx.moveTo(lx, -7 - bob * 0.3);
    ctx.lineTo(lx - 2, -11 - bob * 0.3);
    ctx.lineTo(lx - 4 + scurry * phase * 0.5, 1);
    ctx.moveTo(lx, -7 - bob * 0.3);
    ctx.lineTo(lx + 2, -3);
    ctx.lineTo(lx + 4 - scurry * phase * 0.5, 2);
    ctx.stroke();
  }
  ctx.fillStyle = col;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.ellipse(-8, -9 - bob * 0.3, 6.5, 5, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -8 - bob * 0.3, 5, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(8, -10 - bob * 0.3, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.strokeStyle = col;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(10, -13 - bob * 0.3); ctx.quadraticCurveTo(14, -20, 17, -18 + Math.sin(time * 8) * 1.5);
  ctx.moveTo(11, -12 - bob * 0.3); ctx.quadraticCurveTo(15, -17, 18, -14);
  ctx.stroke();
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(11, -8 - bob * 0.3); ctx.lineTo(15, -6 - bob * 0.3);
  ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.fillRect(9.5, -11.5 - bob * 0.3, 2, 2);
}

export function drawSerpent(ctx, { col, bob, walkPhase, time }) {
  const wave = Math.sin(time * 6 + walkPhase * 1.5) * 4;
  ctx.strokeStyle = col;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, -2);
  ctx.quadraticCurveTo(-4, -10 + wave, 3, -6 - wave * 0.5);
  ctx.quadraticCurveTo(9, -14, 11, -20 - bob * 0.5);
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(11, -22 - bob * 0.5, 2.5, 2.5);
}

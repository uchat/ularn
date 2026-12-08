// Humanoid monsters: goblin, orc, brute, undead, leprechaun, nymph, elf, imp, gnome_king, umber_hulk, xvart, vampire, yeti, troll

export function drawHumanoid(ctx, { mon, col, bob, stride }) {
  const s = mon.kind === 'brute' ? 1.22 : mon.kind === 'goblin' ? 0.85 : mon.kind === 'imp' ? 0.92 : 1.0;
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

  // Waist belt for Ziller (#30) & Lama Nobe (#34)
  if (mon.id === 30 || mon.id === 34) {
    const flash = col === '#ffffff';
    ctx.fillStyle = flash ? '#ffffff' : '#1e293b';
    ctx.fillRect(-7.5, -14 - bob, 15, 2.6);
    ctx.fillStyle = flash ? '#ffffff' : (mon.id === 30 ? '#e2e8f0' : '#fde047');
    ctx.fillRect(-2.0, -14.4 - bob, 4.0, 3.4);
  }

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

export function drawUmberHulk(ctx, { col, bob, stride, time }) {
  const floatY = bob * 0.5;
  const pinch = Math.sin(time * 5.2) * 1.4;

  ctx.lineCap = 'round';

  const drawClawHand = (hx, hy, dir) => {
    ctx.fillStyle = '#d6d3d1';
    for (const dy of [-1.2, 1.5]) {
      ctx.beginPath();
      ctx.moveTo(hx, hy + dy - 1.1);
      ctx.lineTo(hx + dir * 4.2, hy + dy + 1.2);
      ctx.lineTo(hx, hy + dy + 1.3);
      ctx.closePath();
      ctx.fill();
    }
  };

  // 1. Thick pillar legs
  ctx.lineWidth = 5.4;
  ctx.strokeStyle = '#44403c';
  ctx.beginPath();
  ctx.moveTo(-5, -13 - floatY);
  ctx.lineTo(-7 - stride, 0);
  ctx.stroke();

  ctx.strokeStyle = col;
  ctx.beginPath();
  ctx.moveTo(5, -13 - floatY);
  ctx.lineTo(7 + stride, 0);
  ctx.stroke();

  // 2. Back clawed arm
  // const backHandX = 11 - stride * 0.6;
  // const backHandY = -12 - floatY;
  // ctx.strokeStyle = '#44403c';
  // ctx.lineWidth = 4.6;
  // ctx.beginPath();
  // ctx.moveTo(6, -24 - floatY);
  // ctx.lineTo(backHandX, backHandY);
  // ctx.stroke();
  // drawClawHand(backHandX, backHandY, 1);

  // 3. Heavy hunched chitinous torso & dorsal plates
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(-1, -24 - floatY, 14.5, 13.5, 0.14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#78716c';
  // ctx.beginPath();
  // ctx.ellipse(-4, -33 - floatY, 10.5, 6.5, -0.18, 0, Math.PI * 2);
  // ctx.fill();

  ctx.strokeStyle = '#44403c';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-11, -30 - floatY);
  ctx.quadraticCurveTo(-4, -27 - floatY, 2, -29 - floatY);
  ctx.moveTo(-12, -23 - floatY);
  ctx.quadraticCurveTo(-5, -20 - floatY, 1, -22 - floatY);
  ctx.stroke();

  // 4. Front clawed arm
  // const frontHandX = -12 + stride * 0.6;
  // const frontHandY = -11 - floatY;
  // ctx.strokeStyle = col;
  // ctx.lineWidth = 5.0;
  // ctx.beginPath();
  // ctx.moveTo(-8, -24 - floatY);
  // ctx.lineTo(frontHandX, frontHandY);
  // ctx.stroke();
  // drawClawHand(frontHandX, frontHandY, -1);

  // 5. Low-set hunched head, 4 yellow compound eyes & oversized mandibles
  // ctx.fillStyle = col;
  // ctx.beginPath();
  // ctx.ellipse(8.5, -27 - floatY, 7.2, 6.4, 0.1, 0, Math.PI * 2);
  // ctx.fill();

  // ctx.fillStyle = '#44403c';
  // ctx.beginPath();
  // ctx.ellipse(9.2, -28 - floatY, 5.0, 3.6, 0, 0, Math.PI * 2);
  // ctx.fill();

  // Four glowing yellow compound eyes
  ctx.fillStyle = '#fde047';
  for (const [ex, ey] of [[6.2, -29.5], [11.8, -29.8]]) {
    ctx.beginPath();
    ctx.arc(ex, ey - floatY, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fef08a';
  for (const [ex, ey] of [[7.8, -26.5], [11.5, -26.8]]) {
    ctx.beginPath();
    ctx.arc(ex, ey - floatY, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Oversized pinching mandibles
  ctx.fillStyle = '#e7e5e4';
  ctx.beginPath();
  ctx.moveTo(11, -25.5 - floatY);
  ctx.quadraticCurveTo(18, -26.5 - floatY, 22, -22.5 - floatY - pinch * 0.5);
  ctx.quadraticCurveTo(17, -23.5 - floatY, 11, -23 - floatY);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(10, -22.5 - floatY);
  ctx.quadraticCurveTo(17, -20 - floatY, 21.5, -21 - floatY + pinch * 0.5);
  ctx.quadraticCurveTo(16, -18.5 - floatY, 10, -20.5 - floatY);
  ctx.closePath();
  ctx.fill();
}

export function drawXvart(ctx, { col, bob, stride }) {
  const floatY = bob * 0.5;
  ctx.lineCap = 'round';

  // 1. Sturdy legs
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-3.5, -10 - floatY); ctx.lineTo(-4.5 - stride, 0);
  ctx.moveTo(3.5, -10 - floatY); ctx.lineTo(4.5 + stride, 0);
  ctx.stroke();

  // 2. Monolithic cobalt torso (full 1.0x scale)
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(-7.5, -23.5 - floatY, 15, 14.5, 4);
  ctx.fill();

  // 3. Arms
  const shieldX = -10.5 + stride * 0.5;
  const shieldY = -15 - floatY;
  const handX = 10.5 - stride * 0.5;
  const handY = -16 - floatY;

  ctx.strokeStyle = col;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-7, -20.5 - floatY); ctx.lineTo(shieldX, shieldY);
  ctx.moveTo(7, -20.5 - floatY); ctx.lineTo(handX, handY);
  ctx.stroke();

  // 4. Round steel-bossed buckler
  const bx = shieldX - 0.5;
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath(); ctx.arc(bx, shieldY, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#60a5fa';
  ctx.beginPath(); ctx.arc(bx, shieldY, 3.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath(); ctx.arc(bx, shieldY, 1.7, 0, Math.PI * 2); ctx.fill();

  // 5. Jagged curved steel blade in right hand
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(handX - 1.5, handY + 2);
  ctx.lineTo(handX + 1.5, handY - 1);
  ctx.moveTo(handX - 1, handY - 2.2);
  ctx.lineTo(handX + 3.2, handY + 0.8);
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(handX + 0.5, handY - 1);
  ctx.lineTo(handX + 3.0, -22 - floatY);
  ctx.lineTo(handX + 1.4, -23.2 - floatY);
  ctx.lineTo(handX + 5.2, -27 - floatY);
  ctx.lineTo(handX + 3.6, -28.2 - floatY);
  ctx.lineTo(handX + 8.5, -31.5 - floatY);
  ctx.quadraticCurveTo(handX + 7.5, -22.5 - floatY, handX + 2.6, handY + 0.2);
  ctx.closePath();
  ctx.fill();

  // 6. Pointed ears, head, crested dark-blue war-helm & glowing eyes
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-5, -29 - floatY); ctx.lineTo(-11, -32 - floatY); ctx.lineTo(-5, -26 - floatY);
  ctx.moveTo(5, -29 - floatY); ctx.lineTo(11, -32 - floatY); ctx.lineTo(5, -26 - floatY);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, -27.5 - floatY, 5.8, 0, Math.PI * 2);
  ctx.fill();

  // Dark-blue war-helm/hood + steel crest peaking at -33.5 - floatY
  // ctx.fillStyle = '#cbd5e1';
  // ctx.beginPath();
  // ctx.moveTo(-2.5, -31.5 - floatY);
  // ctx.lineTo(-4.5, -33.5 - floatY);
  // ctx.lineTo(1.5, -33.5 - floatY);
  // ctx.lineTo(3.5, -31 - floatY);
  // ctx.closePath();
  // ctx.fill();

  // ctx.fillStyle = '#1e3a8a';
  // ctx.beginPath();
  // ctx.arc(0, -28.2 - floatY, 6.1, Math.PI * 0.96, Math.PI * 2.04);
  // ctx.lineTo(4.2, -24.5 - floatY);
  // ctx.lineTo(1.5, -29.2 - floatY);
  // ctx.lineTo(-4.5, -24.5 - floatY);
  // ctx.closePath();
  // ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0.8, -28.2 - floatY, 2.1, 2.0);
  ctx.fillRect(3.8, -28.2 - floatY, 2.1, 2.0);
}

export function drawVampire(ctx, { col, bob, stride, time }) {
  const floatY = bob * 0.45;
  const sway = Math.sin(time * 4.0) * 1.4;

  ctx.lineCap = 'round';

  // 1. Sweeping dark outer cape, crimson lining & high flaring collar
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.moveTo(-7, -23.5 - floatY);
  ctx.lineTo(-9.5, -33.5 - floatY);
  ctx.lineTo(-2.5, -26 - floatY);
  ctx.lineTo(2.5, -26 - floatY);
  ctx.lineTo(9.5, -33.5 - floatY);
  ctx.lineTo(7, -23.5 - floatY);
  ctx.lineTo(11 + sway * 0.4, -1);
  ctx.lineTo(-12 + sway * 0.4, -1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-5.5, -23.5 - floatY);
  ctx.lineTo(-7.8, -31.5 - floatY);
  ctx.lineTo(-2.2, -25.5 - floatY);
  ctx.lineTo(2.2, -25.5 - floatY);
  ctx.lineTo(7.8, -31.5 - floatY);
  ctx.lineTo(5.5, -23.5 - floatY);
  ctx.lineTo(8.5 + sway * 0.35, -2);
  ctx.lineTo(-9.5 + sway * 0.35, -2);
  ctx.closePath();
  ctx.fill();

  // 2. Slender dark legs & monolithic crimson torso
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-3, -10 - floatY); ctx.lineTo(-4 - stride * 0.8, 0);
  ctx.moveTo(3, -10 - floatY); ctx.lineTo(4 + stride * 0.8, 0);
  ctx.stroke();

  // ctx.fillStyle = col;
  ctx.fillStyle = '#5f1212';
  ctx.beginPath();
  ctx.roundRect(-6.5, -23.5 - floatY, 13, 14, 3.5);
  ctx.fill();

  // 3. Dark sleeved arms & pale hands
  const leftHx = -9.5 + stride * 0.4;
  const leftHy = -14 - floatY;
  const rightHx = 9.5 - stride * 0.4;
  const rightHy = -15 - floatY;

  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-6, -21 - floatY); ctx.lineTo(leftHx, leftHy);
  ctx.moveTo(6, -21 - floatY); ctx.lineTo(rightHx, rightHy);
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(leftHx, leftHy, 1.7, 0, Math.PI * 2);
  ctx.arc(rightHx, rightHy, 1.7, 0, Math.PI * 2);
  ctx.fill();

  // 4. Pale head, widow's-peak hair, glowing red eyes & tiny white fangs
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(0, -28 - floatY, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // ctx.fillStyle = '#18181b';
  // ctx.beginPath();
  // ctx.arc(0, -28.4 - floatY, 5.6, Math.PI * 0.98, Math.PI * 2.02);
  // ctx.lineTo(2.4, -30.5 - floatY);
  // ctx.lineTo(2.0, -29.3 - floatY);
  // ctx.lineTo(0.2, -31.0 - floatY);
  // ctx.closePath();
  // ctx.fill();

  ctx.fillStyle = '#ef4444';
  ctx.fillRect(0.6, -28.8 - floatY, 2.0, 1.8);
  ctx.fillRect(3.4, -28.8 - floatY, 2.0, 1.8);

  // ctx.fillStyle = '#450a0a';
  // ctx.fillRect(1.1, -25.4 - floatY, 3.6, 1.2);

  // ctx.fillStyle = '#ffffff';
  // for (const fx of [1.7, 4.1]) {
  //   ctx.beginPath();
  //   ctx.moveTo(fx - 0.6, -25.2 - floatY);
  //   ctx.lineTo(fx, -23.8 - floatY);
  //   ctx.lineTo(fx + 0.6, -25.2 - floatY);
  //   ctx.closePath();
  //   ctx.fill();
  // }
}

export function drawLeprechaun(ctx, { col, bob, stride }) {
  const floatY = bob * 0.4;
  const flash = col === '#ffffff';

  ctx.save();
  ctx.lineCap = 'round';

  // 1. Legs
  ctx.strokeStyle = flash ? '#ffffff' : '#1f2937';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-3, -8.5 - floatY);
  ctx.lineTo(-4 - stride * 0.85, 0);
  ctx.moveTo(3, -8.5 - floatY);
  ctx.lineTo(4 + stride * 0.85, 0);
  ctx.stroke();

  // 2. Compact green coat
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(-6.5, -20.5 - floatY, 13, 12.5, 3.5);
  ctx.fill();

  // 3. Arms & gold coin
  const coinX = 12.5 - stride * 0.4;
  const coinY = -16 - floatY;

  ctx.strokeStyle = col;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-6, -18 - floatY);
  ctx.lineTo(-9 + stride * 0.45, -12 - floatY);
  ctx.moveTo(6, -18 - floatY);
  ctx.lineTo(10.5 - stride * 0.4, -14.5 - floatY);
  ctx.stroke();

  ctx.fillStyle = flash ? '#ffffff' : '#ca8a04';
  ctx.beginPath();
  ctx.arc(coinX, coinY, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = flash ? '#ffffff' : '#facc15';
  ctx.beginPath();
  ctx.arc(coinX, coinY, 3.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = flash ? '#ffffff' : '#fef08a';
  ctx.beginPath();
  ctx.arc(coinX - 0.9, coinY - 0.9, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // 4. Head, ginger beard & eyes
  ctx.fillStyle = flash ? '#ffffff' : '#fde2c8';
  ctx.beginPath();
  ctx.arc(0, -24.5 - floatY, 5.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = flash ? '#ffffff' : '#ea580c';
  ctx.beginPath();
  ctx.arc(0.4, -22.8 - floatY, 4.3, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0.6, -25.4 - floatY, 1.8, 1.8);
  ctx.fillRect(3.1, -25.4 - floatY, 1.8, 1.8);

  // 5. Tall buckled green hat
  ctx.fillStyle = flash ? '#ffffff' : '#15803d';
  ctx.beginPath();
  ctx.roundRect(-8.5, -28.8 - floatY, 17, 2.5, 1.2);
  ctx.fill();

  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-5.0, -28.4 - floatY);
  ctx.lineTo(-5.8, -34.0 - floatY);
  ctx.lineTo(5.8, -34.0 - floatY);
  ctx.lineTo(5.0, -28.4 - floatY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = flash ? '#ffffff' : '#14532d';
  ctx.fillRect(-5.2, -30.4 - floatY, 10.4, 2.0);

  ctx.fillStyle = flash ? '#ffffff' : '#facc15';
  ctx.fillRect(-1.4, -30.7 - floatY, 3.4, 2.5);
  ctx.fillStyle = flash ? '#ffffff' : '#14532d';
  ctx.fillRect(-0.4, -30.0 - floatY, 1.4, 1.1);

  ctx.restore();
}

export function drawNymph(ctx, { col, bob, stride, time }) {
  const floatY = bob * 0.45;
  const sway = Math.sin(time * 4.2) * 1.8;
  const flash = col === '#ffffff';

  ctx.save();
  ctx.lineCap = 'round';

  // 1. Flowing translucent veil trailing behind head & gown
  ctx.save();
  ctx.globalAlpha = flash ? 1 : 0.72;
  ctx.fillStyle = flash ? '#ffffff' : '#fce7f3';
  ctx.beginPath();
  ctx.moveTo(-1, -32.2 - floatY);
  ctx.quadraticCurveTo(-11, -30 - floatY, -13.5 + sway, -15 - floatY * 0.5);
  ctx.quadraticCurveTo(-15 + sway * 1.2, -6, -9.5 + sway * 0.9, -2);
  ctx.quadraticCurveTo(-4 + sway * 0.4, -9, 3, -18 - floatY);
  ctx.quadraticCurveTo(4, -29 - floatY, -1, -32.2 - floatY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. Flowing rose-pink dress
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-4.8, -22 - floatY);
  ctx.lineTo(4.8, -22 - floatY);
  ctx.quadraticCurveTo(6.5, -13 - floatY * 0.5, 9.5 + sway * 0.45, -0.5);
  ctx.quadraticCurveTo(sway * 0.35, 2.2, -10.0 + sway * 0.45, -0.5);
  ctx.quadraticCurveTo(-6.5, -13 - floatY * 0.5, -4.8, -22 - floatY);
  ctx.closePath();
  ctx.fill();

  // 3. Slender arms
  ctx.strokeStyle = flash ? '#ffffff' : '#fde2c8';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-4.8, -20.5 - floatY);
  ctx.lineTo(-8.5 + stride * 0.35, -13.5 - floatY);
  ctx.moveTo(4.8, -20.5 - floatY);
  ctx.lineTo(10.5 - stride * 0.35, -16 - floatY);
  ctx.stroke();

  // 4. Head, soft veil crown & eyes
  ctx.fillStyle = flash ? '#ffffff' : '#fde2c8';
  ctx.beginPath();
  ctx.arc(0, -27 - floatY, 5.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = flash ? '#ffffff' : '#fbcfe8';
  ctx.beginPath();
  ctx.arc(-0.4, -27.6 - floatY, 5.5, Math.PI * 0.95, Math.PI * 1.92);
  ctx.quadraticCurveTo(-2.5, -26 - floatY, -5.8, -26.8 - floatY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0.8, -27.5 - floatY, 1.8, 1.8);
  ctx.fillRect(3.4, -27.5 - floatY, 1.8, 1.8);

  ctx.restore();
}

export function drawElf(ctx, { col, bob, stride }) {
  const floatY = bob * 0.4;
  const flash = col === '#ffffff';

  ctx.save();
  ctx.lineCap = 'round';

  // 1. Slender forest leggings
  ctx.strokeStyle = flash ? '#ffffff' : '#065f46';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-3, -10 - floatY);
  ctx.lineTo(-4 - stride * 0.9, 0);
  ctx.moveTo(3, -10 - floatY);
  ctx.lineTo(4 + stride * 0.9, 0);
  ctx.stroke();

  // 2. Sleek mint-emerald tunic
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(-6, -23.5 - floatY, 12, 14, 3.5);
  ctx.fill();

  // 3. Arms & bow with nocked arrow
  const bowX = 10.5 - stride * 0.35;
  const bowY = -17.5 - floatY;

  ctx.strokeStyle = col;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(-5.5, -20.5 - floatY);
  ctx.lineTo(-8.5 + stride * 0.4, -14 - floatY);
  ctx.moveTo(5.5, -20.5 - floatY);
  ctx.lineTo(bowX, bowY);
  ctx.stroke();

  ctx.strokeStyle = flash ? '#ffffff' : '#e2e8f0';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(bowX - 1.5, bowY - 12.0);
  ctx.lineTo(bowX - 1.5, bowY + 11.0);
  ctx.stroke();

  ctx.strokeStyle = flash ? '#ffffff' : '#b45309';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(bowX - 1.5, bowY - 12.0);
  ctx.quadraticCurveTo(bowX + 8.5, bowY, bowX - 1.5, bowY + 11.0);
  ctx.stroke();

  ctx.strokeStyle = flash ? '#ffffff' : '#d6a461';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(bowX - 1.5, bowY);
  ctx.lineTo(bowX + 7.5, bowY);
  ctx.stroke();

  ctx.fillStyle = flash ? '#ffffff' : '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(bowX + 10.0, bowY);
  ctx.lineTo(bowX + 6.5, bowY - 1.8);
  ctx.lineTo(bowX + 6.5, bowY + 1.8);
  ctx.closePath();
  ctx.fill();

  // 4. Pointed elf ears, head, swept silver hair & eyes
  ctx.fillStyle = flash ? '#ffffff' : '#fde2c8';
  ctx.beginPath();
  ctx.moveTo(-4.5, -28.5 - floatY);
  ctx.lineTo(-11.5, -31.5 - floatY);
  ctx.lineTo(-4.5, -26.0 - floatY);
  ctx.moveTo(4.5, -28.5 - floatY);
  ctx.lineTo(11.5, -31.5 - floatY);
  ctx.lineTo(4.5, -26.0 - floatY);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, -28 - floatY, 5.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = flash ? '#ffffff' : '#e2e8f0';
  ctx.beginPath();
  ctx.arc(0, -28.4 - floatY, 5.6, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(-2, -30 - floatY, -6.2, -24.5 - floatY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0.8, -28.5 - floatY, 1.8, 1.8);
  ctx.fillRect(3.4, -28.5 - floatY, 1.8, 1.8);

  ctx.restore();
}

export function drawYeti(ctx, { col, bob, stride, time }) {
  const floatY = bob * 0.45;
  const wave = Math.sin(time * 5.5) * 2.2;
  const flash = col === '#ffffff';
  const fur = col;
  const furShade = flash ? '#ffffff' : '#cbd5e1';
  const skin = flash ? '#ffffff' : '#a5b4fc';
  const cheek = flash ? '#ffffff' : '#f9a8d4';
  const ink = '#0f172a';

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Far/right foot & shaggy leg
  // ctx.fillStyle = skin;
  // ctx.beginPath();
  // ctx.ellipse(8.5 + stride * 0.7, 0.5, 4.6, 2.4, 0, 0, Math.PI * 2);
  // ctx.fill();

  ctx.strokeStyle = furShade;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(5, -13 - floatY);
  ctx.lineTo(6 + stride * 0.7, -1);
  ctx.stroke();

  // Near/left foot & shaggy leg
  // ctx.fillStyle = skin;
  // ctx.beginPath();
  // ctx.ellipse(-3.5 - stride * 0.7, 1.2, 4.8, 2.5, 0, 0, Math.PI * 2);
  // ctx.fill();

  ctx.strokeStyle = fur;
  ctx.lineWidth = 6.6;
  ctx.beginPath();
  ctx.moveTo(-5.5, -13 - floatY);
  ctx.lineTo(-6.5 - stride * 0.7, 0);
  ctx.stroke();

  // 2. Left balance arm & periwinkle hand
  const lx = -17.5 + stride * 0.4;
  const ly = -16.5 - floatY + wave * 0.25;
  // ctx.fillStyle = skin;
  // ctx.beginPath();
  // ctx.arc(lx, ly, 3.1, 0, Math.PI * 2);
  // ctx.fill();

  // ctx.strokeStyle = skin;
  // ctx.lineWidth = 1.7;
  // for (const [dx, dy] of [[-4.2, -1.6], [-4.8, 0.4], [-3.8, 2.3]]) {
  //   ctx.beginPath();
  //   ctx.moveTo(lx, ly);
  //   ctx.lineTo(lx + dx, ly + dy);
  //   ctx.stroke();
  // }

  ctx.strokeStyle = fur;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(-8.5, -27 - floatY);
  ctx.quadraticCurveTo(-13, -21 - floatY, lx + 2.2, ly - 0.4);
  ctx.stroke();

  // Right waving arm & periwinkle hand
  const rx = 16.5 - stride * 0.35 + wave * 0.6;
  const ry = -30.5 - floatY - wave * 0.25;
  // ctx.fillStyle = skin;
  // ctx.beginPath();
  // ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
  // ctx.fill();

  // ctx.strokeStyle = skin;
  // ctx.lineWidth = 1.7;
  // for (const [dx, dy] of [[-1.6, -4.4], [0.4, -4.8], [2.5, -4.1], [4.1, -2.4]]) {
  //   ctx.beginPath();
  //   ctx.moveTo(rx, ry);
  //   ctx.lineTo(rx + dx, ry + dy);
  //   ctx.stroke();
  // }

  ctx.strokeStyle = fur;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(8.5, -25 - floatY);
  ctx.quadraticCurveTo(14.5, -23 - floatY, rx - 1.2, ry + 2.2);
  ctx.stroke();

  // 3. Peeking periwinkle ears
  // ctx.fillStyle = skin;
  // ctx.beginPath();
  // ctx.arc(-8.8, -32.5 - floatY, 2.2, 0, Math.PI * 2);
  // ctx.arc(9.6, -32.5 - floatY, 2.2, 0, Math.PI * 2);
  // ctx.fill();

  // 4. Monolithic shaggy white body, head, top cowlick & soft fur puffs
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, -17.5 - floatY, 12.2, 10.8, 0, 0, Math.PI * 2);
  ctx.ellipse(0, -29.5 - floatY, 9.6, 11.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Signature fluffy top cowlick tuft (peaking cleanly >= -48 to clear HP bar)
  ctx.beginPath();
  ctx.moveTo(-4.0, -39.0 - floatY);
  ctx.quadraticCurveTo(-1.0, -45.5 - floatY, 4.8, -42.5 - floatY);
  ctx.quadraticCurveTo(1.5, -39.5 - floatY, 3.5, -38.5 - floatY);
  ctx.closePath();
  ctx.fill();

  // Soft shaggy hem & cheek/shoulder fur puffs
  // ctx.beginPath();
  // ctx.ellipse(-6.5, -9 - floatY, 4.0, 2.6, 0, 0, Math.PI * 2);
  // ctx.ellipse(0, -7.8 - floatY, 4.0, 2.6, 0, 0, Math.PI * 2);
  // ctx.ellipse(6.5, -9 - floatY, 4.0, 2.6, 0, 0, Math.PI * 2);
  // ctx.ellipse(-8.6, -25.5 - floatY, 3.0, 2.6, 0, 0, Math.PI * 2);
  // ctx.ellipse(8.8, -25.5 - floatY, 3.0, 2.6, 0, 0, Math.PI * 2);
  // ctx.fill();

  // Subtle low-contrast fur dash ticks on belly
  if (!flash) {
    ctx.strokeStyle = furShade;
    ctx.lineWidth = 1.2;
    for (const [tx, ty] of [[-4.2, -19.5], [3.5, -16.5], [-1.5, -13.0]]) {
      ctx.beginPath();
      ctx.moveTo(tx, ty - floatY);
      ctx.lineTo(tx + 0.6, ty + 2.0 - floatY);
      ctx.stroke();
    }
  }

  // 5. Periwinkle face, shaggy bangs & friendly expression
  const fx = 1.0;
  const fy = -31.8 - floatY;

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(fx, fy, 5.4, 4.9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shaggy white bangs overlapping forehead
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.arc(fx - 2.7, fy - 4.4, 2.0, 0, Math.PI * 2);
  ctx.arc(fx, fy - 4.7, 2.2, 0, Math.PI * 2);
  ctx.arc(fx + 2.7, fy - 4.3, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.ellipse(fx - 2.1, fy - 0.5, 0.85, 1.25, 0, 0, Math.PI * 2);
  ctx.ellipse(fx + 2.3, fy - 0.5, 0.85, 1.25, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny friendly smile
  // ctx.strokeStyle = ink;
  // ctx.lineWidth = 1.2;
  // ctx.beginPath();
  // ctx.arc(fx + 0.1, fy + 0.5, 1.3, 0.15 * Math.PI, 0.85 * Math.PI);
  // ctx.stroke();

  // Rosy cheeks
  // ctx.fillStyle = cheek;
  // ctx.beginPath();
  // ctx.ellipse(fx - 3.1, fy + 1.1, 1.25, 0.75, 0, 0, Math.PI * 2);
  // ctx.ellipse(fx + 3.3, fy + 1.1, 1.25, 0.75, 0, 0, Math.PI * 2);
  // ctx.fill();

  ctx.restore();
}

export function drawTroll(ctx, { col, bob, stride, time }) {
  const floatY = bob * 0.45;
  const heft = Math.sin(time * 4.2) * 1.4;
  const flash = col === '#ffffff';
  const skin = col;
  const skinShade = flash ? '#ffffff' : '#365314';
  const clubCol = flash ? '#ffffff' : '#92400e';
  // const tuskCol = flash ? '#ffffff' : '#fef9c3';
  const eyeCol = '#fef08a';
  const mouthCol = '#1c1917';

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Sturdy round-capped stroke legs
  ctx.strokeStyle = skinShade;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(5, -13 - floatY);
  ctx.lineTo(6 + stride * 0.7, -1);
  ctx.stroke();

  ctx.strokeStyle = skin;
  ctx.lineWidth = 6.6;
  ctx.beginPath();
  ctx.moveTo(-5.5, -13 - floatY);
  ctx.lineTo(-6.5 - stride * 0.7, 0);
  ctx.stroke();

  // 2. Arms & chunky wooden club
  const lx = -17.5 + stride * 0.4;
  const ly = -15.5 - floatY + heft * 0.25;
  ctx.strokeStyle = skin;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(-8.5, -26 - floatY);
  ctx.quadraticCurveTo(-13.5, -20.5 - floatY, lx + 2.2, ly);
  ctx.stroke();

  const rx = 15.5 - stride * 0.35 + heft * 0.35;
  const ry = -27.5 - floatY - heft * 0.35;

  // Chunky wooden club gripped in raised right hand (clears HP bar at y = -49)
  ctx.fillStyle = clubCol;
  ctx.beginPath();
  ctx.moveTo(rx - 1.8, ry + 3.0);
  ctx.lineTo(rx + 1.0, ry + 3.5);
  ctx.lineTo(rx + 6.8, ry - 12.2);
  ctx.quadraticCurveTo(rx + 6.8, ry - 16.2, rx + 3.2, ry - 15.4);
  ctx.lineTo(rx + 0.5, ry - 11.2);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = skin;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(8.5, -25 - floatY);
  ctx.quadraticCurveTo(14, -22.5 - floatY, rx, ry);
  ctx.stroke();

  // 3. Monolithic Yeti-shaped body, head & pointed troll ears
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, -17.5 - floatY, 12.2, 10.8, 0, 0, Math.PI * 2);
  ctx.ellipse(0, -29.5 - floatY, 9.6, 11.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pointed troll ears
  ctx.beginPath();
  ctx.moveTo(-8.2, -33.5 - floatY);
  ctx.lineTo(-15.5, -36.0 - floatY);
  ctx.lineTo(-8.2, -29.5 - floatY);
  ctx.moveTo(8.2, -33.5 - floatY);
  ctx.lineTo(15.5, -36.0 - floatY);
  ctx.lineTo(8.2, -29.5 - floatY);
  ctx.closePath();
  ctx.fill();

  // Subtle low-contrast skin spots/warts on belly
  if (!flash) {
    ctx.fillStyle = skinShade;
    for (const [wx, wy, wr] of [[-4.5, -19.5, 1.2], [3.8, -16.5, 1.0], [-1.2, -12.5, 1.1]]) {
      ctx.beginPath();
      ctx.arc(wx, wy - floatY, wr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Simplified troll face: glowing eyes, furrowed brow, grim mouth & upturned tusks
  const fx = 1.0;
  const fy = -31.8 - floatY;

  ctx.fillStyle = eyeCol;
  ctx.fillRect(fx - 3.6, fy - 2.0, 2.4, 2.0);
  ctx.fillRect(fx + 1.4, fy - 2.0, 2.4, 2.0);

  if (!flash) {
    ctx.strokeStyle = skinShade;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(fx - 4.4, fy - 3.3);
    ctx.lineTo(fx + 0.1, fy - 2.1);
    ctx.lineTo(fx + 4.6, fy - 3.3);
    ctx.stroke();
  }

  ctx.strokeStyle = mouthCol;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(fx - 3.6, fy + 3.4);
  ctx.lineTo(fx + 4.4, fy + 3.2);
  ctx.stroke();

  // ctx.fillStyle = tuskCol;
  // ctx.beginPath();
  // ctx.moveTo(fx - 3.2, fy + 3.5);
  // ctx.lineTo(fx - 2.3, fy + 0.7);
  // ctx.lineTo(fx - 1.3, fy + 3.5);
  // ctx.moveTo(fx + 2.0, fy + 3.4);
  // ctx.lineTo(fx + 3.0, fy + 0.6);
  // ctx.lineTo(fx + 3.9, fy + 3.3);
  // ctx.closePath();
  // ctx.fill();

  ctx.restore();
}

// Boss & high-tier monsters: dragons, demon lords, demon princes, God of Hellfire (Lucifer)

const DRAGON_FAR_COLOR = {
  25: '#cbd5e1', // white dragon
  48: '#b45309', // bronze dragon
  49: '#15803d', // green dragon
  53: '#94a3b8', // silver dragon
  54: '#facc15', // platinum dragon
  56: '#dc2626', // red dragon
};

export function drawDragon(ctx, { mon, col, bob, stride, walkPhase, time }) {
  const floatY = bob * 0.45;
  const flap = Math.sin(time * 6.2 + walkPhase) * 4.5;
  const tailWag = Math.sin(time * 4.2 + walkPhase * 0.5) * 2.2;
  const farCol = col === '#ffffff' ? '#ffffff' : (DRAGON_FAR_COLOR[mon?.id] || col);
  const eyeCol = mon?.id === 56 ? '#fef08a' : '#ef4444';

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Far scalloped wing (solid darker shade)
  ctx.fillStyle = farCol;
  ctx.beginPath();
  ctx.moveTo(2, -20 - floatY);
  ctx.lineTo(-6, -34 - floatY + flap * 0.65);
  ctx.lineTo(-17, -40 - floatY + flap);
  ctx.quadraticCurveTo(-13, -30 - floatY + flap * 0.5, -15, -24 - floatY + flap * 0.35);
  ctx.quadraticCurveTo(-9, -22 - floatY, -6, -18 - floatY);
  ctx.closePath();
  ctx.fill();

  // 2. Long sweeping rounded tail
  ctx.strokeStyle = col;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-9, -11 - floatY);
  ctx.quadraticCurveTo(-17, -9 - floatY + tailWag * 0.4, -24, -14 - floatY + tailWag);
  ctx.stroke();

  // 3. Far crouched legs (solid darker shade)
  ctx.strokeStyle = farCol;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-7, -10 - floatY); ctx.lineTo(-10 + stride * 0.85, 0);
  ctx.moveTo(5, -10 - floatY); ctx.lineTo(7 - stride * 0.85, 0);
  ctx.stroke();

  // 4. Lean angled torso & arched S-neck
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(-1, -13 - floatY, 12.5, 6.8, -0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = col;
  ctx.lineWidth = 7.4;
  ctx.beginPath();
  ctx.moveTo(7, -16 - floatY);
  ctx.quadraticCurveTo(7.5, -24 - floatY, 13.5, -29 - floatY);
  ctx.stroke();

  // 5. Near crouched legs
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-9, -11 - floatY); ctx.lineTo(-12 - stride * 0.85, 1);
  ctx.moveTo(7, -11 - floatY); ctx.lineTo(9.5 + stride * 0.85, 1);
  ctx.stroke();

  // 6. Near scalloped wing (solid)
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(0, -18 - floatY);
  ctx.lineTo(-10, -32 - floatY + flap * 0.65);
  ctx.lineTo(-23, -38 - floatY + flap);
  ctx.quadraticCurveTo(-17, -27 - floatY + flap * 0.55, -18, -22 - floatY + flap * 0.4);
  ctx.quadraticCurveTo(-12, -22 - floatY + flap * 0.25, -11, -17 - floatY);
  ctx.quadraticCurveTo(-6, -17 - floatY, -2, -14 - floatY);
  ctx.closePath();
  ctx.fill();

  // 7. Rounded dragon snout & fierce slanted eye
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(14.5, -29.2 - floatY, 6.2, 4.8, -0.08, 0, Math.PI * 2);
  ctx.ellipse(20.2, -27.6 - floatY, 4.6, 3.0, 0.12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = eyeCol;
  ctx.fillRect(15.5, -30.8 - floatY, 2.5, 2.5);
}

const DEMON_BUCKLES = [
  { color: '#94a3b8', w: 3.6, h: 3.2 }, // Type I: iron
  { color: '#d97706', w: 4.1, h: 3.4 }, // Type II: bronze
  { color: '#e2e8f0', w: 4.6, h: 3.6 }, // Type III: silver
  { color: '#facc15', w: 5.2, h: 3.8 }, // Type IV: gold
  { color: '#4ade80', w: 5.7, h: 4.0 }, // Type V: emerald
  { color: '#38bdf8', w: 6.2, h: 4.2 }, // Type VI: sapphire
  { color: '#fef08a', w: 6.8, h: 4.4 }, // Type VII: radiant gold
];

export function drawDemon(ctx, { mon, col, bob, stride, time }) {
  const tier = Math.max(0, Math.min(6, (mon?.id ?? 57) - 57));
  const buckle = DEMON_BUCKLES[tier];
  const floatY = bob * 0.5;
  const wingFlap = Math.sin(time * 5.8) * 3.5;

  ctx.lineCap = 'round';

  // Dark bat wings
  ctx.fillStyle = '#202024';
  ctx.beginPath();
  ctx.moveTo(-6, -24 - floatY);
  ctx.lineTo(-22, -37 - floatY + wingFlap);
  ctx.lineTo(-14, -14 - floatY);
  ctx.moveTo(6, -24 - floatY);
  ctx.lineTo(22, -37 - floatY + wingFlap);
  ctx.lineTo(14, -14 - floatY);
  ctx.fill();

  // Legs, torso, ranked belt/buckle, arms & head matching Demon Prince / Lucifer proportions
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(-4.5, -12 - floatY); ctx.lineTo(-6 - stride, 0);
  ctx.moveTo(4.5, -12 - floatY); ctx.lineTo(6 + stride, 0);
  ctx.stroke();

  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(-10, -30 - floatY, 20, 19, 4.5);
  ctx.fill();

  // Ranked belt & tier-scaled buckle
  ctx.fillStyle = '#18181b';
  ctx.fillRect(-10, -16 - floatY, 20, 3.0);
  ctx.fillStyle = buckle.color;
  ctx.fillRect(-buckle.w / 2, -14.5 - floatY - buckle.h / 2, buckle.w, buckle.h);
  if (tier === 6) {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-1.1, -14.5 - floatY - 1.0, 2.2, 2.0);
  }

  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-9, -26 - floatY); ctx.lineTo(-13 + stride * 0.5, -17 - floatY);
  ctx.moveTo(9, -26 - floatY); ctx.lineTo(13 - stride * 0.5, -18 - floatY);
  ctx.stroke();

  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(0, -35.5 - floatY, 6.8, 0, Math.PI * 2);
  ctx.fill();

  // Tier-scaled horns & glowing eyes
  const hornX = 6.5 + tier * 1.15;
  const hornY = -41.5 - tier * 0.65;
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.9 + tier * 0.2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 4.6, -39 - floatY);
    ctx.quadraticCurveTo(
      side * (4.6 + (hornX - 4.6) * 0.72),
      -39.2 - floatY,
      side * hornX,
      hornY - floatY
    );
    ctx.stroke();
  }

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-3.5, -36.8 - floatY, 2.5, 2.2);
  ctx.fillRect(1, -36.8 - floatY, 2.5, 2.2);
}

export function drawDemonPrince(ctx, { col, bob, stride, time }) {
  const floatY = bob * 0.5;
  const sway = Math.sin(time * 4.2) * 1.5;
  const wingFlap = Math.sin(time * 5.8) * 3.5;

  ctx.lineCap = 'round';

  // 1. Dark bat wings & royal dark cape/mantle
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.moveTo(-6, -24 - floatY);
  ctx.lineTo(-22, -37 - floatY + wingFlap);
  ctx.lineTo(-14, -14 - floatY);
  ctx.moveTo(6, -24 - floatY);
  ctx.lineTo(22, -37 - floatY + wingFlap);
  ctx.lineTo(14, -14 - floatY);
  ctx.fill();

  ctx.fillStyle = '#27272a';
  ctx.beginPath();
  ctx.moveTo(-10, -29 - floatY);
  ctx.lineTo(10, -29 - floatY);
  ctx.lineTo(12.5 + sway * 0.4, -1);
  ctx.lineTo(-13.5 + sway * 0.4, -1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.moveTo(-8.2, -28 - floatY);
  ctx.lineTo(8.2, -28 - floatY);
  ctx.lineTo(10 + sway * 0.35, -2.5);
  ctx.lineTo(-11 + sway * 0.35, -2.5);
  ctx.closePath();
  ctx.fill();

  // 2. Legs, monolithic fiery-orange torso & broader shoulder spikes (Lucifer body proportions)
  ctx.strokeStyle = '#220606';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(-4.5, -12 - floatY); ctx.lineTo(-6 - stride, 0);
  ctx.moveTo(4.5, -12 - floatY); ctx.lineTo(6 + stride, 0);
  ctx.stroke();

  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(-10, -30 - floatY, 20, 19, 4.5);
  ctx.fill();

  ctx.fillStyle = '#5e1111';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 9.5, -28.5 - floatY);
    ctx.lineTo(side * 15.5, -33.5 - floatY);
    ctx.lineTo(side * 11, -23 - floatY);
    ctx.closePath();
    ctx.fill();
  }

  // 3. Arms & crimson blade
  const leftHx = -13 + stride * 0.5;
  const leftHy = -17 - floatY;
  const handX = 13 - stride * 0.5;
  const handY = -18 - floatY;

  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-9, -26 - floatY); ctx.lineTo(leftHx, leftHy);
  ctx.moveTo(9, -26 - floatY); ctx.lineTo(handX, handY);
  ctx.stroke();

  // Hilt & crossguard
  ctx.strokeStyle = '#5f5f66';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(handX - 1.5, handY + 2);
  ctx.lineTo(handX + 1.5, handY - 1);
  ctx.moveTo(handX - 1, handY - 2.2);
  ctx.lineTo(handX + 3.2, handY + 0.8);
  ctx.stroke();

  // Jagged curved crimson blade (Xvart silhouette)
  ctx.fillStyle = '#fcf6f6';
  ctx.beginPath();
  ctx.moveTo(handX + 0.5, handY - 1);
  ctx.lineTo(handX + 3.0, handY - 6);
  ctx.lineTo(handX + 1.4, handY - 7.2);
  ctx.lineTo(handX + 5.2, handY - 11);
  ctx.lineTo(handX + 3.6, handY - 12.2);
  ctx.lineTo(handX + 8.5, handY - 15.5);
  ctx.quadraticCurveTo(handX + 7.5, handY - 6.5, handX + 2.6, handY + 0.2);
  ctx.closePath();
  ctx.fill();

  // 4. Head, curved rams' horns & glowing eyes
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(0, -35.5 - floatY, 6.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2.6;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 4.8, -38.5 - floatY);
    ctx.quadraticCurveTo(side * 12.8, -44.5 - floatY, side * 12.5, -38 - floatY);
    ctx.quadraticCurveTo(side * 12, -33.5 - floatY, side * 9.5, -34.5 - floatY);
    ctx.stroke();
  }

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-3.5, -36.8 - floatY, 2.5, 2.2);
  ctx.fillRect(1, -36.8 - floatY, 2.5, 2.2);
}

function drawFlameTongues(ctx, tongues, time, ringY, rx, ry) {
  for (let i = 0; i < tongues.length; i++) {
    const { angle, height, width, speed, phase } = tongues[i];
    const fx = Math.cos(angle) * rx;
    const fy = ringY + Math.sin(angle) * ry;
    const flicker = 0.78 + 0.22 * Math.sin(time * speed + phase);
    const h = height * flicker;
    const lean = Math.sin(time * (speed * 0.8) + phase) * 1.4;

    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(fx - width, fy);
    ctx.lineTo(fx + lean, fy - h);
    ctx.lineTo(fx + width, fy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(fx - width * 0.48, fy);
    ctx.lineTo(fx + lean * 0.65, fy - h * 0.58);
    ctx.lineTo(fx + width * 0.48, fy);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawLucifer(ctx, { col, bob, stride, time }) {
  const floatY = bob * 0.5;
  const pulse = 0.72 + 0.28 * Math.sin(time * 5.2);
  const wingWave = Math.sin(time * 5.5) * 2.5;
  const ringY = 1;
  const rx = 19;
  const ry = 9.5;

  // 1. Back half of 2:1 isometric glowing flame circle (behind legs)
  ctx.fillStyle = `rgba(249, 115, 22, ${(0.22 * pulse).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(0, ringY, 21, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineCap = 'round';
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, ringY, rx, ry, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, ringY, rx, ry, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  drawFlameTongues(
    ctx,
    [
      { angle: Math.PI * 1.12, height: 7.5, width: 2.3, speed: 9.2, phase: 0.4 },
      { angle: Math.PI * 1.31, height: 9.2, width: 2.5, speed: 8.5, phase: 1.7 },
      // { angle: Math.PI * 1.5,  height: 10,  width: 2.6, speed: 9.8, phase: 3.1 },
      { angle: Math.PI * 1.69, height: 9.0, width: 2.5, speed: 8.8, phase: 4.5 },
      { angle: Math.PI * 1.88, height: 7.5, width: 2.3, speed: 9.4, phase: 5.6 },
    ],
    time,
    ringY,
    rx,
    ry
  );

  // 2. Living flame-feather wings (3 layered flat pinion tiers per side)
  for (const side of [-1, 1]) {
    const sx = side * 5;
    const sy = -24 - floatY;
    const flutter = Math.sin(time * 7.2 + side) * 1.2;

    // Outer crimson tier
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(side * 15, -39 - floatY + wingWave * 0.5);
    ctx.lineTo(side * 27, -42 - floatY + wingWave);
    ctx.lineTo(side * 21, -31 - floatY + wingWave * 0.7);
    ctx.lineTo(side * 26, -27 - floatY + wingWave * 0.6 + flutter);
    ctx.lineTo(side * 19, -20 - floatY + wingWave * 0.4);
    ctx.lineTo(side * 22, -16 - floatY + wingWave * 0.3 + flutter);
    ctx.lineTo(side * 9, -15 - floatY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mid blazing orange tier
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(sx, sy + 1);
    ctx.lineTo(side * 13, -34 - floatY + wingWave * 0.45);
    ctx.lineTo(side * 22, -36 - floatY + wingWave * 0.85 - flutter * 0.5);
    ctx.lineTo(side * 17, -27 - floatY + wingWave * 0.55);
    ctx.lineTo(side * 21, -24 - floatY + wingWave * 0.45 + flutter * 0.6);
    ctx.lineTo(side * 15, -18 - floatY + wingWave * 0.3);
    ctx.lineTo(side * 8, -16 - floatY);
    ctx.closePath();
    ctx.fill();

    // Inner hot-gold core tier
    ctx.fillStyle = '#f3f2e7';
    ctx.beginPath();
    ctx.moveTo(sx, sy + 1.5);
    ctx.lineTo(side * 10, -29 - floatY + wingWave * 0.35);
    ctx.lineTo(side * 15, -29 - floatY + wingWave * 0.6);
    ctx.lineTo(side * 12, -23 - floatY + wingWave * 0.35);
    ctx.lineTo(side * 14, -20 - floatY + wingWave * 0.3);
    ctx.lineTo(side * 7, -17 - floatY);
    ctx.closePath();
    ctx.fill();
  }

  // 3. Golden-armored body, limbs, head, horns & crown
  // Dark obsidian greaves with gold shin trim
  // ctx.strokeStyle = '#1c1917';
  ctx.strokeStyle = col;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(-4.5, -12 - floatY); ctx.lineTo(-6 - stride, 0);
  ctx.moveTo(4.5, -12 - floatY); ctx.lineTo(6 + stride, 0);
  ctx.stroke();

  ctx.strokeStyle = col;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-4.5, -11 - floatY); ctx.lineTo(-5.5 - stride * 0.8, -2);
  ctx.moveTo(4.5, -11 - floatY); ctx.lineTo(5.5 + stride * 0.8, -2);
  ctx.stroke();

  // Golden breastplate
  ctx.fillStyle = col;
  // ctx.strokeStyle = '#0f172a';
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(-10, -30 - floatY, 20, 19, 4.5);
  ctx.fill();
  ctx.stroke();

  // Dark obsidian shoulder guards + golden pauldrons
  // for (const side of [-1, 1]) {
  //   ctx.fillStyle = '#1c1917';
  //   ctx.beginPath();
  //   ctx.ellipse(side * 9.5, -28.5 - floatY, 4.2, 2.8, side * 0.25, 0, Math.PI * 2);
  //   ctx.fill();
  //   ctx.fillStyle = col;
  //   ctx.strokeStyle = '#0f172a';
  //   ctx.lineWidth = 1;
  //   ctx.beginPath();
  //   ctx.ellipse(side * 9, -29.5 - floatY, 3.4, 2.2, side * 0.2, 0, Math.PI * 2);
  //   ctx.fill();
  //   ctx.stroke();
  // }

  // Dark chest harness V-plate + iron belt with crimson gem
  // ctx.strokeStyle = '#1c1917';
  // ctx.lineWidth = 2;
  // ctx.beginPath();
  // ctx.moveTo(-6, -28 - floatY); ctx.lineTo(0, -21 - floatY); ctx.lineTo(6, -28 - floatY);
  // ctx.stroke();

  // ctx.fillStyle = '#1c1917';
  // ctx.fillRect(-10, -15 - floatY, 20, 3.2);
  // ctx.fillStyle = '#ef4444';
  // ctx.fillRect(-2, -15.2 - floatY, 4, 3.4);

  // Golden-armored arms & dark obsidian bracers
  const leftHandX = -13 + stride * 0.5;
  const leftHandY = -17 - floatY;
  const rightHandX = 13 - stride * 0.5;
  const rightHandY = -18 - floatY;

  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-9, -26 - floatY); ctx.lineTo(leftHandX, leftHandY);
  ctx.moveTo(9, -26 - floatY); ctx.lineTo(rightHandX, rightHandY);
  ctx.stroke();

  // ctx.strokeStyle = '#1c1917';
  // ctx.lineWidth = 4.4;
  // ctx.beginPath();
  // ctx.moveTo(-11.5 + stride * 0.3, -20.5 - floatY); ctx.lineTo(leftHandX, leftHandY);
  // ctx.moveTo(11.5 - stride * 0.3, -21 - floatY); ctx.lineTo(rightHandX, rightHandY);
  // ctx.stroke();

  // Helmed head, obsidian visor & glowing eyes
  ctx.fillStyle = col;
  // ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, -35.5 - floatY, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ctx.fillStyle = '#1c1917';
  // ctx.fillRect(-5.2, -37.5 - floatY, 10.4, 3.6);
  // ctx.fillStyle = '#ef4444';
  ctx.fillStyle = '#efefef';
  ctx.fillRect(-3.5, -36.8 - floatY, 2.5, 2.2);
  ctx.fillRect(1, -36.8 - floatY, 2.5, 2.2);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-2.7, -36.3 - floatY, 1, 1.1);
  ctx.fillRect(1.8, -36.3 - floatY, 1, 1.1);

  // Curved dark-obsidian horns (strictly <= -45.5 - floatY to clear HP bar at -55..-49)
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-4.8, -39.5 - floatY);
  ctx.quadraticCurveTo(-9.5, -42 - floatY, -9, -45.5 - floatY);
  ctx.moveTo(4.8, -39.5 - floatY);
  ctx.quadraticCurveTo(9.5, -42 - floatY, 9, -45.5 - floatY);
  ctx.stroke();

  // 3-point crimson & gold flame crown between the horns
  ctx.fillStyle = '#dc2626';
  // ctx.strokeStyle = '#0f172a';
  ctx.strokeStyle = col;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-4.8, -40.5 - floatY);
  ctx.lineTo(-4.5, -44.5 - floatY);
  ctx.lineTo(-1.8, -42.5 - floatY);
  ctx.lineTo(0, -45.5 - floatY);
  ctx.lineTo(1.8, -42.5 - floatY);
  ctx.lineTo(4.5, -44.5 - floatY);
  ctx.lineTo(4.8, -40.5 - floatY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(0, -41.8 - floatY, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // 4. Dark obsidian pitchfork in right hand
  // const forkTopX = rightHandX + 2;
  // const forkTopY = -37 - floatY;
  // ctx.strokeStyle = '#18181b';
  // ctx.lineWidth = 2.6;
  // ctx.beginPath();
  // ctx.moveTo(rightHandX - 1, -2 - floatY * 0.3);
  // ctx.lineTo(forkTopX, forkTopY);
  // ctx.stroke();

  // ctx.strokeStyle = '#475569';
  // ctx.lineWidth = 0.9;
  // ctx.beginPath();
  // ctx.moveTo(rightHandX - 0.5, -4 - floatY * 0.3);
  // ctx.lineTo(forkTopX + 0.4, forkTopY);
  // ctx.stroke();

  // // Crossbar + 3 sharp tines (peaking at -45.5 - floatY to clear HP bar)
  // ctx.strokeStyle = '#18181b';
  // ctx.lineWidth = 2.2;
  // ctx.beginPath();
  // ctx.moveTo(forkTopX - 4.5, forkTopY);
  // ctx.lineTo(forkTopX + 4.5, forkTopY);
  // ctx.moveTo(forkTopX - 4.5, forkTopY);
  // ctx.quadraticCurveTo(forkTopX - 5.2, forkTopY - 4, forkTopX - 4, forkTopY - 7);
  // ctx.moveTo(forkTopX + 4.5, forkTopY);
  // ctx.quadraticCurveTo(forkTopX + 5.2, forkTopY - 4, forkTopX + 4, forkTopY - 7);
  // ctx.moveTo(forkTopX, forkTopY);
  // ctx.lineTo(forkTopX, forkTopY - 8.5);
  // ctx.stroke();

  // ctx.strokeStyle = '#64748b';
  // ctx.lineWidth = 0.8;
  // ctx.beginPath();
  // ctx.moveTo(forkTopX, forkTopY - 1);
  // ctx.lineTo(forkTopX, forkTopY - 8.2);
  // ctx.stroke();

  // 5. Front half of glowing isometric flame circle (in front of feet)
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, ringY, rx, ry, 0, 0, Math.PI);
  ctx.stroke();

  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, ringY, rx, ry, 0, 0, Math.PI);
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = 0.7 * pulse;
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.ellipse(0, ringY, rx, ry, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();

  drawFlameTongues(
    ctx,
    [
      { angle: Math.PI * 0.14, height: 5.5, width: 2.0, speed: 9.0, phase: 0.9 },
      { angle: Math.PI * 0.37, height: 6.2, width: 2.1, speed: 10.1, phase: 2.3 },
      { angle: Math.PI * 0.63, height: 6.0, width: 2.1, speed: 8.7, phase: 3.8 },
      { angle: Math.PI * 0.86, height: 5.2, width: 2.0, speed: 9.6, phase: 5.1 },
    ],
    time,
    ringY,
    rx,
    ry
  );
}

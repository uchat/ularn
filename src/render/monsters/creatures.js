// Creature monsters: rodent (lemming), beast (jackal, hell hound, rothe), centaur, insect, centipede, rust_monster, serpent, ice_lizard, purple_worm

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

const BEAST_DORSAL = {
  33: { color: '#cbd5e1', plates: [[-7, -17.5, 2.3, 3.0], [-2.2, -18.7, 2.6, 3.6], [2.6, -18.8, 2.4, 3.2]] }, // forvalaka
  35: { color: '#d97706', plates: [[-8.2, -17.0, 2.0, 2.8], [-4.2, -18.4, 2.4, 3.6], [0.0, -18.9, 2.5, 3.8], [4.0, -18.6, 2.1, 3.0]] }, // osequip
  36: { color: '#d6d3d1', plates: [[-8.2, -17.0, 2.1, 3.0], [-4.2, -18.6, 2.5, 4.0], [0.0, -19.2, 2.6, 4.2], [4.0, -18.8, 2.2, 3.2]] }, // rothe
};

export function drawBeast(ctx, { mon, col, bob, stride, time }) {
  const dorsal = BEAST_DORSAL[mon?.id];
  if (dorsal) ctx.scale(1.1, 1.1);
  const yOff = -bob * (dorsal ? 0.5 : 0.6);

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

  if (dorsal) {
    ctx.fillStyle = col === '#ffffff' ? '#ffffff' : dorsal.color;
    for (const [px, py, rx, ry] of dorsal.plates) {
      ctx.beginPath();
      ctx.ellipse(px, py + yOff, rx, ry, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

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

export function drawCentipede(ctx, { col, bob, walkPhase, time }) {
  const wave = Math.sin(time * 4.5 + walkPhase) * 2.6;
  const flash = col === '#ffffff';

  const p0 = [-12, -2 + wave * 0.3];
  const p1 = [-4, -13 + wave * 0.9];
  const p2 = [6, -2 - wave * 0.9];
  const p3 = [11, -18 - bob * 0.5];

  ctx.save();
  ctx.lineCap = 'round';

  // 1. Five pairs of simple wiggling legs along the serpent curve
  ctx.strokeStyle = flash ? '#ffffff' : '#d6a461';
  ctx.lineWidth = 1.6;
  const legT = [0.14, 0.31, 0.48, 0.65, 0.82];
  for (let i = 0; i < legT.length; i++) {
    const t = legT[i];
    const mt = 1 - t;
    const bx = mt ** 3 * p0[0] + 3 * mt ** 2 * t * p1[0] + 3 * mt * t ** 2 * p2[0] + t ** 3 * p3[0];
    const by = mt ** 3 * p0[1] + 3 * mt ** 2 * t * p1[1] + 3 * mt * t ** 2 * p2[1] + t ** 3 * p3[1];

    const dx = 3 * mt ** 2 * (p1[0] - p0[0]) + 6 * mt * t * (p2[0] - p1[0]) + 3 * t ** 2 * (p3[0] - p2[0]);
    const dy = 3 * mt ** 2 * (p1[1] - p0[1]) + 6 * mt * t * (p2[1] - p1[1]) + 3 * t ** 2 * (p3[1] - p2[1]);
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    const nx = -ty;
    const ny = tx;
    const wiggle = Math.sin(time * 10 + walkPhase - i * 1.1) * 1.1;

    ctx.beginPath();
    ctx.moveTo(bx + nx * 6.2 + tx * wiggle, by + ny * 6.2 + ty * wiggle);
    ctx.lineTo(bx - nx * 6.2 - tx * wiggle, by - ny * 6.2 - ty * wiggle);
    ctx.stroke();
  }

  // 2. Simple curved pincer jaw
  const [hx, hy] = p3;
  ctx.strokeStyle = flash ? '#ffffff' : '#fef3c7';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(hx + 2.0, hy - 1.2);
  ctx.quadraticCurveTo(hx + 5.6, hy - 3.6, hx + 6.4, hy - 0.8);
  ctx.moveTo(hx + 2.0, hy + 1.4);
  ctx.quadraticCurveTo(hx + 5.6, hy + 3.4, hx + 6.4, hy + 0.8);
  ctx.stroke();

  // 3. Serpent-style undulating body & eye
  ctx.strokeStyle = col;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(hx - 0.2, hy - 2.0, 2.5, 2.5);

  ctx.restore();
}

export function drawSerpent(ctx, { col, bob, walkPhase, time }) {
  const wave = Math.sin(time * 4.5 + walkPhase) * 2.6;
  ctx.strokeStyle = col;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, -2 + wave * 0.3);
  ctx.bezierCurveTo(-4, -13 + wave * 0.9, 6, -2 - wave * 0.9, 11, -20 - bob * 0.5);
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(11, -22 - bob * 0.5, 2.5, 2.5);
}

export function drawIceLizard(ctx, { col, bob, stride, walkPhase, time }) {
  const yOff = -bob * 0.35;
  const wag = Math.sin(time * 5.0 + walkPhase * 0.6) * 2.2;
  const flash = col === '#ffffff';
  const farCol = flash ? '#ffffff' : '#38bdf8';
  const crestCol = flash ? '#ffffff' : '#e0f2fe';

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Tapering lizard tail
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-7, -8.8 + yOff);
  ctx.quadraticCurveTo(-15, -8.5 + yOff + wag * 0.4, -23.5, -4.5 + yOff + wag);
  ctx.quadraticCurveTo(-15, -4.5 + yOff + wag * 0.4, -7, -4.8 + yOff);
  ctx.closePath();
  ctx.fill();

  // 2. Far splayed lizard legs
  ctx.strokeStyle = farCol;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-6, -6 + yOff);
  ctx.lineTo(-9 + stride * 0.4, -4 + yOff);
  ctx.lineTo(-10.5 + stride * 0.85, 0.5);
  ctx.moveTo(5.5, -6 + yOff);
  ctx.lineTo(8.5 - stride * 0.4, -4 + yOff);
  ctx.lineTo(10.5 - stride * 0.85, 0.5);
  ctx.stroke();

  // 3. Three crisp icy dorsal spine crystals
  ctx.fillStyle = crestCol;
  const crests = [
    [[-6.5, -10.8], [-7.5, -14.8], [-3.2, -11.4]],
    [[-2.8, -11.4], [-3.4, -16.4], [0.8, -11.6]],
    [[1.2, -11.5], [1.0, -15.6], [4.5, -11.1]],
  ];
  for (const [[x1, y1], [x2, y2], [x3, y3]] of crests) {
    ctx.beginPath();
    ctx.moveTo(x1, y1 + yOff);
    ctx.lineTo(x2, y2 + yOff);
    ctx.lineTo(x3, y3 + yOff);
    ctx.closePath();
    ctx.fill();
  }

  // 4. Low-slung elongated lizard torso
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(-0.5, -7.8 + yOff, 10.8, 4.2, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // 5. Near splayed lizard legs
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-7.5, -6.5 + yOff);
  ctx.lineTo(-11 - stride * 0.4, -3.8 + yOff);
  ctx.lineTo(-12 - stride * 0.85, 1.8);
  ctx.moveTo(6.5, -6.5 + yOff);
  ctx.lineTo(9.5 + stride * 0.4, -3.8 + yOff);
  ctx.lineTo(11.5 + stride * 0.85, 1.8);
  ctx.stroke();

  // 6. Sleek tapered lizard head & crisp dark eye
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(6.5, -10.2 + yOff);
  ctx.quadraticCurveTo(11.5, -14.2 + yOff, 15.5, -13.2 + yOff);
  ctx.quadraticCurveTo(20.5, -12.0 + yOff, 19.5, -9.6 + yOff);
  ctx.quadraticCurveTo(15.5, -7.8 + yOff, 7.5, -6.0 + yOff);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(13.2, -12.2 + yOff, 2.2, 2.0);

  ctx.restore();
}

export function drawRustMonster(ctx, { col, bob, stride, time }) {
  const yOff = -bob * 0.45;
  const wag = Math.sin(time * 5.2) * 1.8;
  const wave = Math.sin(time * 6.5) * 2.2;

  ctx.lineCap = 'round';

  // 1. Flat paddle tail
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-9, -9 + yOff);
  ctx.quadraticCurveTo(-13, -10 + yOff + wag * 0.3, -16, -11 + yOff + wag * 0.5);
  ctx.stroke();

  // ctx.fillStyle = col;
  // ctx.beginPath();
  // ctx.ellipse(-19.5, -12 + yOff + wag, 5.5, 3.2, -0.25, 0, Math.PI * 2);
  // ctx.fill();

  // ctx.strokeStyle = '#f59e0b';
  // ctx.lineWidth = 1.4;
  // ctx.beginPath();
  // ctx.moveTo(-16.5, -11.3 + yOff + wag);
  // ctx.lineTo(-22.5, -12.7 + yOff + wag);
  // ctx.stroke();

  // 2. Back legs
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-5, -6 + yOff); ctx.lineTo(-7 + stride * 0.85, 0);
  ctx.moveTo(4, -6 + yOff); ctx.lineTo(6 - stride * 0.85, 0);
  ctx.stroke();

  // 3. Bulky rust-orange carapace & snout
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(-1, -11.5 + yOff, 11.5, 7.8, -0.06, 0, Math.PI * 2);
  ctx.fill();

  // Warm top-ridge highlight + curved carapace segment ribs
  // ctx.fillStyle = '#f59e0b';
  // ctx.beginPath();
  // ctx.ellipse(-1.5, -15.5 + yOff, 7.5, 2.4, -0.06, 0, Math.PI * 2);
  // ctx.fill();

  // ctx.strokeStyle = '#92400e';
  // ctx.lineWidth = 1.6;
  // ctx.beginPath();
  // ctx.moveTo(-5.5, -17.5 + yOff);
  // ctx.quadraticCurveTo(-3, -11 + yOff, -5, -5.5 + yOff);
  // ctx.moveTo(1.5, -18 + yOff);
  // ctx.quadraticCurveTo(4, -11.5 + yOff, 2, -5.5 + yOff);
  // ctx.stroke();

  // Compact snouted head & bright eye
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(10, -10.5 + yOff, 5.2, 4.2, 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(11.5, -12.5 + yOff, 2.2, 2.2);

  // 4. Front legs
  ctx.strokeStyle = col;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(-7, -6 + yOff); ctx.lineTo(-8.5 - stride * 0.85, 1);
  ctx.moveTo(5, -6 + yOff); ctx.lineTo(7 + stride * 0.85, 1);
  ctx.stroke();

  // 5. Long feathery antennae
  const startX = 12.5;
  const startY = -12 + yOff;
  const stalks = [
    { ctrlX: 18, ctrlY: -20 + yOff + wave * 0.5, endX: 25, endY: -24 + yOff + wave, barbAngle: -0.65 },
    { ctrlX: 19, ctrlY: -13 + yOff - wave * 0.3, endX: 26, endY: -15 + yOff - wave * 0.7, barbAngle: -0.2 },
  ];

  for (const s of stalks) {
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(s.ctrlX, s.ctrlY, s.endX, s.endY);
    ctx.stroke();

    // 4 pairs of feathery fronds along the outer half of each stalk
    const nx = -Math.sin(s.barbAngle);
    const ny = Math.cos(s.barbAngle);
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) {
      const t = 0.48 + i * 0.16;
      const omt = 1 - t;
      const bx = omt * omt * startX + 2 * omt * t * s.ctrlX + t * t * s.endX;
      const by = omt * omt * startY + 2 * omt * t * s.ctrlY + t * t * s.endY;
      const len = 3.4 - i * 0.35;
      ctx.strokeStyle = i % 2 === 0 ? '#fbbf24' : '#fde047';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + nx * len + 0.8, by + ny * len);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - nx * len + 0.8, by - ny * len);
      ctx.stroke();
    }
  }
}

export function drawCentaur(ctx, { col, bob, stride, time }) {
  const yOff = -bob * 0.45;
  const wag = Math.sin(time * 5.5) * 1.8;
  const torsoX = 5;
  const flash = col === '#ffffff';
  const darkCol = flash ? '#ffffff' : '#78350f';

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Swishing horse tail
  ctx.strokeStyle = darkCol;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-13, -11.5 + yOff);
  ctx.quadraticCurveTo(-16.5, -9.5 + yOff + wag * 0.4, -18.5, -5.5 + yOff + wag);
  ctx.stroke();

  // 2. Back horse legs
  ctx.strokeStyle = darkCol;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-8, -9 + yOff); ctx.lineTo(-10.5 + stride, 0);
  ctx.moveTo(4, -9 + yOff); ctx.lineTo(5.5 - stride, 0);
  ctx.stroke();

  // 3. Quadruped horse barrel
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(-3, -11 + yOff, 11.5, 5.0, -0.04, 0, Math.PI * 2);
  ctx.fill();

  // 4. Front horse legs
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-10, -9.5 + yOff); ctx.lineTo(-12 - stride, 1);
  ctx.moveTo(5.5, -9.5 + yOff); ctx.lineTo(7.5 + stride, 1);
  ctx.stroke();

  // 5. Upright humanoid torso, head, swept hair/mane & eyes
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(torsoX - 5.5, -24 + yOff, 11, 12.5, 3.5);
  ctx.fill();

  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(torsoX, -28 + yOff, 5.0, 0, Math.PI * 2);
  ctx.fill();

  // Swept hair crown & flowing nape mane (peaking cleanly >= -34 + yOff)
  ctx.fillStyle = darkCol;
  ctx.beginPath();
  ctx.arc(torsoX - 0.3, -28.6 + yOff, 5.4, Math.PI * 1.05, Math.PI * 1.94);
  ctx.quadraticCurveTo(torsoX - 1.5, -29.5 + yOff, torsoX - 4.2, -24.8 + yOff);
  ctx.lineTo(torsoX - 8.2 + wag * 0.25, -21.5 + yOff);
  ctx.quadraticCurveTo(torsoX - 7.5, -25.8 + yOff, torsoX - 5.6, -29.5 + yOff);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(torsoX + 0.8, -29 + yOff, 2.0, 2.0);
  ctx.fillRect(torsoX + 3.2, -29 + yOff, 2.0, 2.0);

  // 6. Far arm, forward-angled spear & outlined near hand gripping shaft
  const handX = torsoX + 7.5 - stride * 0.4;
  const handY = -16.5 + yOff;
  const ux = 0.78;
  const uy = -0.625;
  const px = -uy;
  const py = ux;

  const buttX = handX - ux * 10.5;
  const buttY = handY - uy * 10.5;
  const tipX = handX + ux * 13.5;
  const tipY = handY + uy * 13.5;
  const hand2X = handX - ux * 6.5;
  const hand2Y = handY - uy * 6.5;

  // Far/right arm behind spear
  ctx.strokeStyle = col;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(torsoX + 4.5, -21 + yOff);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  // Wooden spear shaft & steel spearhead
  ctx.strokeStyle = flash ? '#ffffff' : '#d6a461';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();

  ctx.fillStyle = flash ? '#ffffff' : '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(tipX + ux * 5.5, tipY + uy * 5.5);
  ctx.lineTo(tipX + px * 2.3, tipY + py * 2.3);
  ctx.lineTo(tipX - px * 2.3, tipY - py * 2.3);
  ctx.closePath();
  ctx.fill();

  // Gripped far fist cap over the shaft
  ctx.fillStyle = col;
  ctx.strokeStyle = darkCol;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(handX, handY, 2.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Outlined near/left arm & hand reaching across torso to grip lower shaft
  ctx.beginPath();
  ctx.moveTo(torsoX - 4.2, -21 + yOff);
  ctx.quadraticCurveTo(torsoX - 3.2, -14.2 + yOff, hand2X, hand2Y);
  ctx.strokeStyle = darkCol;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  ctx.restore();
}

export function drawPurpleWorm(ctx, { col, bob, walkPhase, time }) {
  ctx.scale(0.55, 0.55);
  const floatY = bob * 0.45;

  // 1. Burrowed floor breach at emerging base
  ctx.fillStyle = '#3b0764';
  ctx.beginPath();
  ctx.ellipse(-12, 1, 11, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Thick segmented arching body
  const segments = [
    [-12, -3, 9.2],
    [-11.5, -12, 9.0],
    [-8.5, -21.5, 9.0],
    [-3, -29, 9.2],
    [4, -32, 9.4],
    [10.5, -29, 9.6],
  ];

  let headRipple = 0;
  for (let i = 0; i < segments.length; i++) {
    const [bx, by, r] = segments[i];
    const ripple = i === 0 ? 0 : Math.sin(time * 4.5 + walkPhase - i * 0.75) * 1.6;
    if (i === segments.length - 1) headRipple = ripple;
    const sx = bx + ripple * 0.4;
    const sy = by - floatY + ripple * 0.6;

    // Soft segment ring crease
    ctx.fillStyle = '#581c87';
    ctx.beginPath();
    ctx.arc(sx - 1.2, sy + 1.0, r, 0, Math.PI * 2);
    ctx.fill();

    // Main monolithic purple segment
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle lavender ridge highlight
    ctx.fillStyle = '#9333ea';
    ctx.beginPath();
    ctx.ellipse(sx - 1.2, sy - r * 0.48, r * 0.44, r * 0.22, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. White eyes on the front of the head segment
  const headX = 10.5 + headRipple * 0.4;
  const headY = -24 - floatY + headRipple * 0.6;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(headX + 2.5, headY - 2.5, 2.0, 0, Math.PI * 2);
  ctx.arc(headX + 6.8, headY - 2.2, 2.0, 0, Math.PI * 2);
  ctx.fill();
}

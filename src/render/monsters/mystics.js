// Mystic & amorphous monsters: floating eye, vortex, ooze, ghost, water lord, disenchantress, mimic, xorn, green_urchin, spirit_naga, shambling_mound

export function drawOrbOrVortex(ctx, { mon, col, time }) {
  if (mon.kind === 'eye') {
    const floatY = -18 + Math.sin(time * 4.5 + mon.id) * 4;
    ctx.fillStyle = col;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, floatY, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(2, floatY, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(3.5, floatY, 2.5, 0, Math.PI * 2); ctx.fill();
    return;
  }

  const floatY = Math.sin(time * 4.5 + mon.id) * 2.2;
  const flash = col === '#ffffff';
  const rings = [
    // { y: -4 + floatY * 0.3,   r: 3.2,  fill: '#1d4ed8', sway: Math.sin(time * 6.5) * 2.2 },
    { y: -10 + floatY * 0.55, r: 5.4,  fill: '#2563eb', sway: Math.sin(time * 6.5 - 0.9) * 1.8 },
    { y: -16.5 + floatY * 0.8, r: 7.7, fill: '#3b82f6', sway: Math.sin(time * 6.5 - 1.8) * 1.4 },
    { y: -23.5 + floatY,      r: 10.0, fill: col,       sway: Math.sin(time * 6.5 - 2.7) * 0.8 },
  ];

  for (const ring of rings) {
    ctx.fillStyle = flash ? '#ffffff' : ring.fill;
    ctx.beginPath();
    ctx.arc(ring.sway, ring.y, ring.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.lineCap = 'round';
  ctx.strokeStyle = '#e0f2fe';
  // ctx.lineWidth = 1.4;
  // ctx.beginPath();
  // ctx.arc(rings[2].sway, rings[2].y, 4.6, -time * 4.5, -time * 4.5 + 3.4);
  // ctx.stroke();

  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(rings[2].sway, rings[2].y, 6.2, time * 4, time * 4 + 4.2);
  ctx.stroke();
}

export function drawOoze(ctx, { mon, col, walkPhase, time }) {
  const squish = Math.sin(time * 5 + walkPhase) * 2;
  ctx.fillStyle = col;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(0, -8 + squish * 0.3, 13 + squish, 10 - squish * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath(); ctx.arc(-4, -11, 2.5, 0, Math.PI * 2); ctx.fill();

  // Curly violet hair strands for Violet Fungus (id 31)
  if (mon?.id === 31) {
    const topY = -17 + squish * 0.6;
    const strands = [
      { bx: -5.5, h: 10.5, curl: -4.2 },
      { bx: -1.8, h: 13.5, curl: 3.8 },
      { bx: 2.0,  h: 12.5, curl: -3.5 },
      { bx: 5.5,  h: 9.8,  curl: 4.0 },
    ];
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.9;
    for (let i = 0; i < strands.length; i++) {
      const { bx, h, curl } = strands[i];
      const sway = Math.sin(time * 4.5 + i * 1.4) * 1.4;
      ctx.strokeStyle = col === '#ffffff' ? '#ffffff' : (i % 2 === 0 ? '#c084fc' : '#d8b4fe');
      ctx.beginPath();
      ctx.moveTo(bx, topY);
      ctx.bezierCurveTo(
        bx + curl + sway * 0.5, topY - h * 0.38,
        bx - curl + sway,       topY - h * 0.72,
        bx + curl * 0.45 + sway, topY - h
      );
      ctx.stroke();
    }
  }
}

function traceRoundedPoly(ctx, pts, t = 0.26) {
  const n = pts.length;
  const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const inPt = lerp(curr, prev, t);
    const outPt = lerp(curr, next, t);
    if (i === 0) ctx.moveTo(inPt[0], inPt[1]);
    else ctx.lineTo(inPt[0], inPt[1]);
    ctx.quadraticCurveTo(curr[0], curr[1], outPt[0], outPt[1]);
  }
  ctx.closePath();
}

export function drawGelatinousCube(ctx, { col, walkPhase, time }) {
  const squish = Math.sin(time * 5 + walkPhase) * 1.4;
  const hw = 12 + squish * 0.5;
  const hh = 6 + squish * 0.25;
  const h = 16 - squish * 0.7;
  const baseY = 1;

  ctx.save();

  traceRoundedPoly(ctx, [
    [0, baseY - hh - h],
    [hw, baseY - h],
    [hw, baseY],
    [0, baseY + hh],
    [-hw, baseY],
    [-hw, baseY - h],
  ], 0.22);
  ctx.fillStyle = col;
  ctx.globalAlpha = 0.82;
  ctx.fill();

  traceRoundedPoly(ctx, [
    [0, baseY - hh - h],
    [hw, baseY - h],
    [0, baseY + hh - h],
    [-hw, baseY - h],
  ], 0.22);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(-4, baseY - h + 3, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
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

  // Reaper scythe for Wraith (id 32)
  if (mon?.id === 32) {
    ctx.save();
    const flash = col === '#ffffff';

    ctx.strokeStyle = flash ? '#ffffff' : '#b45309';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(9.5, floatY + 10.5);
    ctx.lineTo(12.5, floatY - 12.2);
    ctx.stroke();

    ctx.fillStyle = flash ? '#ffffff' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(11.4, floatY - 12.8);
    ctx.quadraticCurveTo(20.5, floatY - 15.2, 23.5, floatY - 4.8);
    ctx.quadraticCurveTo(19.0, floatY - 10.2, 12.2, floatY - 9.2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

export function drawWaterLord(ctx, { mon, col, walkPhase = 0, time }) {
  const squish = Math.sin(time * 4.2 + walkPhase) * 1.4;
  const floatY = Math.sin(time * 3.8 + mon.id) * 1.5;

  ctx.save();

  // Oval blob of water
  ctx.fillStyle = col;
  ctx.globalAlpha = 0.86;
  ctx.beginPath();
  ctx.ellipse(0, -17.5 + squish * 0.25, 13.5 + squish * 0.6, 17 - squish * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Soft water highlight bubbles
  ctx.fillStyle = 'rgba(224,242,254,0.45)';
  ctx.beginPath();
  ctx.arc(-5, -23 + squish * 0.25, 2.8, 0, Math.PI * 2);
  ctx.arc(-2.5, -27.5 + squish * 0.25, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // 3-point gold crown
  const crownY = floatY * 0.35;
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(-6.5, -34 + crownY);
  ctx.lineTo(-6.5, -40 + crownY);
  ctx.lineTo(-2.5, -37 + crownY);
  ctx.lineTo(0, -41 + crownY);
  ctx.lineTo(2.5, -37 + crownY);
  ctx.lineTo(6.5, -40 + crownY);
  ctx.lineTo(6.5, -34 + crownY);
  ctx.closePath();
  ctx.fill();

  // Bright ice-white eyes
  // ctx.fillStyle = '#e0f2fe';
  // ctx.beginPath();
  // ctx.arc(-2.8, -23 + crownY, 1.7, 0, Math.PI * 2);
  // ctx.arc(2.8, -23 + crownY, 1.7, 0, Math.PI * 2);
  // ctx.fill();

  // Minimal flat trident
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, -4 + crownY);
  ctx.lineTo(16, -41 + crownY);
  ctx.moveTo(12, -33 + crownY);
  ctx.lineTo(20, -33 + crownY);
  ctx.moveTo(12, -33 + crownY);
  ctx.lineTo(12, -39 + crownY);
  ctx.moveTo(20, -33 + crownY);
  ctx.lineTo(20, -39 + crownY);
  ctx.stroke();

  ctx.restore();
}

export function drawDisenchantress(ctx, { col, bob, stride, time }) {
  const floatY = bob * 0.5;
  const sway = Math.sin(time * 4.2) * 1.4;
  const pulse = 0.78 + 0.22 * Math.sin(time * 6.4);

  ctx.lineCap = 'round';

  // 1. Flowing monolithic magenta robe
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-6.5, -23 - floatY);
  ctx.lineTo(6.5, -23 - floatY);
  ctx.lineTo(9.5 + sway * 0.4, -1);
  ctx.quadraticCurveTo(sway * 0.4, 2, -10.5 + sway * 0.4, -1);
  ctx.closePath();
  ctx.fill();

  // Subtle vertical drape fold
  // ctx.save();
  // ctx.globalAlpha = 0.35;
  // ctx.fillStyle = '#c026d3';
  // ctx.beginPath();
  // ctx.moveTo(-1.5, -22 - floatY);
  // ctx.lineTo(2, -22 - floatY);
  // ctx.lineTo(3 + sway * 0.4, 0.5);
  // ctx.lineTo(-2.5 + sway * 0.4, 0.5);
  // ctx.closePath();
  // ctx.fill();
  // ctx.restore();

  // 2. Draped left sleeve & outstretched right sleeve
  const handX = 11.5 - stride * 0.35;
  const handY = -18 - floatY;

  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-6, -21 - floatY);
  ctx.lineTo(-8.5 + stride * 0.25, -13 - floatY);
  ctx.moveTo(6, -21 - floatY);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  // 3. Sweeping pointed hood & shadowed face (peaking at -33 - floatY, clearing HP bar)
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-3.5, -33 - floatY);
  ctx.quadraticCurveTo(6.5, -31 - floatY, 7, -23 - floatY);
  ctx.lineTo(-7, -23 - floatY);
  ctx.quadraticCurveTo(-8.5, -28 - floatY, -3.5, -33 - floatY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.ellipse(1.5, -26 - floatY, 5.2, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#777777';
  ctx.fillRect(0.2, -26.8 - floatY, 2.0, 1.8);
  ctx.fillRect(3.2, -26.8 - floatY, 2.0, 1.8);

  // 4. Arcane wand, glowing orb & crackling violet sparks
  const orbX = handX + 4;
  const orbY = -26 - floatY;

  ctx.strokeStyle = '#7e22ce';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(handX - 1, handY + 2);
  ctx.lineTo(orbX, orbY);
  ctx.stroke();

  ctx.fillStyle = `rgba(192, 132, 252, ${(0.35 * pulse).toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 6.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#c084fc';
  ctx.beginPath();
  ctx.arc(orbX, orbY, 3.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fdf4ff';
  ctx.beginPath();
  ctx.arc(orbX, orbY, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // 3 crackling violet sparks around the orb
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 3; i++) {
    const a = time * 4.5 + i * ((Math.PI * 2) / 3);
    const r = 4.6 + Math.sin(time * 11 + i * 2.1) * 1.2;
    const sx = orbX + Math.cos(a) * r;
    const sy = orbY + Math.sin(a) * r;
    ctx.strokeStyle = i % 2 === 0 ? '#e879f9' : '#fdf4ff';
    ctx.beginPath();
    ctx.moveTo(sx - 1.5, sy - 0.8);
    ctx.lineTo(sx, sy);
    ctx.lineTo(sx + 1.3, sy - 1.4);
    ctx.stroke();
  }
}

export function drawMimic(ctx, { col, walkPhase, walkAmt, time }) {
  const hop = Math.abs(Math.sin(walkPhase)) * 3.5 * walkAmt;
  const chomp = 0.5 + 0.5 * Math.sin(time * 4.4);
  const openAngle = -(0.26 + chomp * 0.22);
  const hingeX = -11;
  const hingeY = -11 - hop;
  const w = 22;

  // 1. Dark gaping maw wedge behind rim & lid
  // const lidTipX = hingeX + Math.cos(openAngle) * w;
  // const lidTipY = hingeY + Math.sin(openAngle) * w;
  // ctx.fillStyle = '#2a0a10';
  // ctx.beginPath();
  // ctx.moveTo(hingeX, hingeY);
  // ctx.lineTo(hingeX + w, hingeY);
  // ctx.lineTo(lidTipX, lidTipY);
  // ctx.closePath();
  // ctx.fill();

  // 2. Glowing eyes inside the dark maw
  // const eyeY = hingeY - 2.6 - chomp * 2.1;
  // ctx.fillStyle = '#fef08a';
  // ctx.fillRect(-0.5, eyeY, 2.4, 2.0);
  // ctx.fillRect(4.2, eyeY - 0.5, 2.4, 2.0);

  // 3. Flat wooden chest base + two simple vertical gold bands
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(hingeX, hingeY, w, 11, 2);
  ctx.fill();

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-6.5, hingeY, 2.2, 11);
  ctx.fillRect(4.5, hingeY, 2.2, 11);

  // 4. Lower jagged white teeth rising along the rim
  // ctx.fillStyle = '#f8fafc';
  // for (const tx of [-2.5, 2.2, 6.8]) {
  //   ctx.beginPath();
  //   ctx.moveTo(tx - 1.8, hingeY + 0.2);
  //   ctx.lineTo(tx, hingeY - 3.2);
  //   ctx.lineTo(tx + 1.8, hingeY + 0.2);
  //   ctx.closePath();
  //   ctx.fill();
  // }

  // 5. Hinged arched wooden lid + upper jagged white teeth
  ctx.save();
  ctx.translate(hingeX, hingeY);
  ctx.rotate(openAngle);

  // Upper fangs hanging down from lid lip
  ctx.fillStyle = '#f8fafc';
  for (const tx of [11.2, 15.8, 19.6]) {
    ctx.beginPath();
    ctx.moveTo(tx - 1.7, -0.2);
    ctx.lineTo(tx, 3.5);
    ctx.lineTo(tx + 1.7, -0.2);
    ctx.closePath();
    ctx.fill();
  }

  // Flat arched lid polygon
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -5.5);
  ctx.quadraticCurveTo(w * 0.5, -10.5, w, -5.5);
  ctx.lineTo(w, 0);
  ctx.closePath();
  ctx.fill();

  // Matching gold bands + tiny front clasp
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(4.5, -6.8, 2.2, 6.8);
  ctx.fillRect(15.5, -6.8, 2.2, 6.8);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(w - 2.2, -3.2, 2.6, 2.6);

  ctx.restore();
}

export function drawXorn(ctx, { col, bob, stride, time }) {
  const floatY = bob * 0.45;
  const chomp = 0.5 + 0.5 * Math.sin(time * 4.2);

  ctx.lineCap = 'round';

  const drawClaws = (hx, hy, dirX, dirY, color = '#d6d3d1') => {
    ctx.fillStyle = color;
    for (const offset of [-1.4, 1.4]) {
      ctx.beginPath();
      ctx.moveTo(hx - dirY * offset, hy + dirX * offset);
      ctx.lineTo(hx + dirX * 3.8 - dirY * offset * 0.5, hy + dirY * 3.8 + dirX * offset * 0.5);
      ctx.lineTo(hx + dirY * 1.1, hy - dirX * 1.1);
      ctx.closePath();
      ctx.fill();
    }
  };

  // 1. Three squat tripod stone legs
  ctx.lineWidth = 5.0;
  ctx.strokeStyle = '#57534e';
  ctx.beginPath();
  ctx.moveTo(-9, -9 - floatY); ctx.lineTo(-12 - stride * 0.7, 1);
  ctx.moveTo(9, -9 - floatY); ctx.lineTo(12 + stride * 0.7, 1);
  ctx.stroke();

  ctx.strokeStyle = col;
  ctx.beginPath();
  ctx.moveTo(0, -8 - floatY);
  ctx.lineTo(stride * 0.4, 3.5);
  ctx.stroke();

  // 2. Left & right radial stone arms
  // const sideArms = [
  //   { sx: -11, sy: -19 - floatY, hx: -21, hy: -16 - floatY + stride * 0.4, dir: -1 },
  //   { sx: 11,  sy: -19 - floatY, hx: 21,  hy: -16 - floatY - stride * 0.4, dir: 1 },
  // ];
  // ctx.strokeStyle = col;
  // ctx.lineWidth = 4.6;
  // for (const a of sideArms) {
  //   ctx.beginPath();
  //   ctx.moveTo(a.sx, a.sy);
  //   ctx.lineTo(a.hx, a.hy);
  //   ctx.stroke();
  //   drawClaws(a.hx, a.hy, a.dir, 0.2);
  // }

  // 3. Squat radial faceted stone body
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(0, -18 - floatY, 14, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // ctx.fillStyle = '#a8a29e';
  // ctx.beginPath();
  // ctx.ellipse(-6.5, -23.5 - floatY, 4.2, 2.2, -0.35, 0, Math.PI * 2);
  // ctx.ellipse(6.5, -23.5 - floatY, 4.2, 2.2, 0.35, 0, Math.PI * 2);
  // ctx.fill();

  // 4. Jagged toothed mouth on top
  // const mawY = -28 - floatY;
  const mawY = -20 - floatY;
  const mawRy = 3.0 + chomp * 1.3;
  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.ellipse(0, mawY, 9.5, mawRy, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e7e5e4';
  for (const tx of [-6.0, -2.0, 2.0, 6.0]) {
    ctx.beginPath();
    ctx.moveTo(tx - 1.5, mawY - mawRy + 0.5);
    ctx.lineTo(tx, mawY - mawRy + 3.2);
    ctx.lineTo(tx + 1.5, mawY - mawRy + 0.5);
    ctx.closePath();
    ctx.fill();
  }
  for (const tx of [-4.2, 0, 4.2]) {
    ctx.beginPath();
    ctx.moveTo(tx - 1.5, mawY + mawRy - 0.5);
    ctx.lineTo(tx, mawY + mawRy - 3.2);
    ctx.lineTo(tx + 1.5, mawY + mawRy - 0.5);
    ctx.closePath();
    ctx.fill();
  }

  // 5. Three glowing yellow eyes around the waist
  // for (const [ex, ey] of [[-8, -19.5], [0, -18.2], [8, -19.5]]) {
  //   ctx.fillStyle = '#44403c';
  //   ctx.beginPath();
  //   ctx.ellipse(ex, ey - floatY, 3.0, 2.2, 0, 0, Math.PI * 2);
  //   ctx.fill();
  //   ctx.fillStyle = '#fde047';
  //   ctx.beginPath();
  //   ctx.arc(ex, ey - floatY, 1.9, 0, Math.PI * 2);
  //   ctx.fill();
  // }

  // 6. Third (center-front) stone arm
  // const midHx = 4.5 + stride * 0.35;
  // const midHy = -10.5 - floatY;
  // ctx.strokeStyle = '#a8a29e';
  // ctx.lineWidth = 4.4;
  // ctx.beginPath();
  // ctx.moveTo(0, -14.5 - floatY);
  // ctx.lineTo(midHx, midHy);
  // ctx.stroke();
  // drawClaws(midHx, midHy, 0.75, 0.65, '#e7e5e4');
}

export function drawGreenUrchin(ctx, { mon, col, time }) {
  const floatY = -17 + Math.sin(time * 3.2 + mon.id) * 1.8;

  // 1. Static radiating soft round-capped stubs (12 alternating long & medium)
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const isLong = i % 2 === 0;
    const len = isLong ? 13.0 : 10.8;
    const angle = (i * Math.PI) / 6;
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);

    ctx.strokeStyle = isLong ? '#16a34a' : '#86efac';
    ctx.lineWidth = isLong ? 3.4 : 2.6;
    ctx.beginPath();
    ctx.moveTo(ux * 6.0, floatY + uy * 6.0);
    ctx.lineTo(ux * len, floatY + uy * len);
    ctx.stroke();
  }

  // 2. Floating green sphere body & Floating Eye sclera/pupil
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(0, floatY, 8.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(2, floatY, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(3.5, floatY, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSpiritNaga(ctx, { col, bob, walkPhase, time }) {
  const floatY = bob * 0.45;
  const sway = Math.sin(time * 3.8 + walkPhase * 0.6) * 1.8;
  const hx = sway * 0.6;

  ctx.lineCap = 'round';

  // 1. Coiled magenta serpent base
  ctx.strokeStyle = col;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-10, -2.5);
  ctx.quadraticCurveTo(-14.5, -1, -17, -2 + sway * 0.35);
  ctx.stroke();

  ctx.fillStyle = '#86198f';
  ctx.beginPath();
  ctx.ellipse(-1, -2.5, 14.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(-1, -4, 14, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#86198f';
  ctx.beginPath();
  ctx.ellipse(0, -8.5, 10.5, 4.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(0, -10, 10, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Flaring cobra hood behind upright torso & head
  // ctx.fillStyle = '#e879f9';
  // ctx.beginPath();
  // ctx.moveTo(-5, -12);
  // ctx.quadraticCurveTo(hx - 14, -22 - floatY, hx - 12.5, -26 - floatY);
  // ctx.quadraticCurveTo(hx - 10, -35 - floatY, hx, -35.5 - floatY);
  // ctx.quadraticCurveTo(hx + 10, -35 - floatY, hx + 12.5, -26 - floatY);
  // ctx.quadraticCurveTo(hx + 14, -22 - floatY, 5, -12);
  // ctx.closePath();
  // ctx.fill();

  // ctx.fillStyle = '#a21caf';
  // ctx.beginPath();
  // ctx.moveTo(-3.5, -13);
  // ctx.quadraticCurveTo(hx - 10.5, -22 - floatY, hx - 9.2, -26 - floatY);
  // ctx.quadraticCurveTo(hx - 7.5, -32.5 - floatY, hx, -33 - floatY);
  // ctx.quadraticCurveTo(hx + 7.5, -32.5 - floatY, hx + 9.2, -26 - floatY);
  // ctx.quadraticCurveTo(hx + 10.5, -22 - floatY, 3.5, -13);
  // ctx.closePath();
  // ctx.fill();

  // 3. Upright serpent torso, orchid belly strip & rounded head
  ctx.strokeStyle = col;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.quadraticCurveTo(hx * 0.4 - 1.5, -20 - floatY * 0.5, hx, -30 - floatY);
  ctx.stroke();

  // ctx.strokeStyle = '#f0abfc';
  // ctx.lineWidth = 3.2;
  // ctx.beginPath();
  // ctx.moveTo(1.2, -11);
  // ctx.quadraticCurveTo(hx * 0.4 + 0.5, -20 - floatY * 0.5, hx + 1.5, -27 - floatY);
  // ctx.stroke();

  // ctx.fillStyle = col;
  // ctx.beginPath();
  // ctx.arc(hx, -32 - floatY, 6.0, 0, Math.PI * 2);
  // ctx.fill();

  // 4. 3-point gold arcane crown & glowing arcane eyes
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(hx - 5.2, -37 - floatY);
  ctx.lineTo(hx - 5.2, -42.5 - floatY);
  ctx.lineTo(hx - 2.0, -39.5 - floatY);
  ctx.lineTo(hx, -43.5 - floatY);
  ctx.lineTo(hx + 2.0, -39.5 - floatY);
  ctx.lineTo(hx + 5.2, -42.5 - floatY);
  ctx.lineTo(hx + 5.2, -37 - floatY);
  ctx.closePath();
  ctx.fill();

  // ctx.fillStyle = '#38bdf8';
  // ctx.beginPath();
  // ctx.arc(hx, -38.5 - floatY, 1.2, 0, Math.PI * 2);
  // ctx.fill();

  for (const ex of [hx + 0.8, hx + 4.0]) {
    // ctx.fillStyle = '#38bdf8';
    // ctx.beginPath();
    // ctx.arc(ex, -32.2 - floatY, 1.9, 0, Math.PI * 2);
    // ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex, -32.2 - floatY, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawShamblingMound(ctx, { col, bob, stride, walkPhase, time }) {
  const yOff = -bob * 0.35;
  const shamble = Math.sin(time * 3.6 + walkPhase * 0.7) * 1.4;
  const flash = col === '#ffffff';
  const midLeaf = flash ? '#ffffff' : '#4d7c0f';
  const lightLeaf = flash ? '#ffffff' : '#65a30d';

  const drawLeaf = (x, y, angle, len, wid, fill) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
    ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  ctx.save();

  // 1. Lumbering mossy root feet
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(-8.5 - stride * 0.55, 0.5, 5.2, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(8.5 + stride * 0.55, 0.5, 5.2, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Pointed outer leaves fanning from sides and crown
  drawLeaf(-12, -7 + yOff, Math.PI + 0.12, 9.5, 3.6, midLeaf);
  drawLeaf(-10 + shamble * 0.35, -17 + yOff, Math.PI + 0.62, 10.0, 3.8, midLeaf);
  drawLeaf(-4.5 + shamble * 0.55, -25 + yOff, -Math.PI * 0.68, 10.5, 3.8, lightLeaf);
  drawLeaf(4.5 + shamble * 0.55, -25 + yOff, -Math.PI * 0.32, 10.5, 3.8, lightLeaf);
  drawLeaf(10 + shamble * 0.35, -17 + yOff, -0.58, 10.0, 3.8, midLeaf);
  drawLeaf(12, -7 + yOff, -0.1, 9.5, 3.6, midLeaf);

  // 3. Heavy headless mound core
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-15.5, 0);
  ctx.quadraticCurveTo(-16.5, -17 + yOff, -9.5 + shamble * 0.4, -24 + yOff);
  ctx.quadraticCurveTo(shamble * 0.7, -32.5 + yOff, 9.5 + shamble * 0.4, -24 + yOff);
  ctx.quadraticCurveTo(16.5, -17 + yOff, 15.5, 0);
  ctx.quadraticCurveTo(0, 3.2, -15.5, 0);
  ctx.closePath();
  ctx.fill();

  // 4. Layered front leaf tufts along skirt and sides
  drawLeaf(-7.5, -9 + yOff, 2.05, 8.5, 3.6, midLeaf);
  drawLeaf(0.5, -8.5 + yOff, 1.55, 8.8, 3.8, midLeaf);
  drawLeaf(8.0, -9 + yOff, 1.1, 8.5, 3.6, midLeaf);
  drawLeaf(-11.5 + shamble * 0.25, -15 + yOff, 2.35, 7.5, 3.2, lightLeaf);
  drawLeaf(11.5 + shamble * 0.25, -15 + yOff, 0.78, 7.5, 3.2, lightLeaf);

  // 5. Two big eyes peering out of the leafy heap
  const eyeY = -17.2 + yOff;
  for (const ex of [-4.2 + shamble * 0.45, 5.4 + shamble * 0.45]) {
    // ctx.fillStyle = '#fef08a';
    // ctx.beginPath();
    // ctx.arc(ex, eyeY, 3.6, 0, Math.PI * 2);
    // ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(ex + 0.8, eyeY, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6. Small overhanging brow leaves nestled above the eyes
  drawLeaf(-2 + shamble * 0.55, -24.5 + yOff, 0.55, 7.2, 2.8, lightLeaf);
  drawLeaf(3.5 + shamble * 0.55, -24.5 + yOff, 2.55, 7.0, 2.8, midLeaf);

  ctx.restore();
}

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
  const jiggle = Math.sin(time * 5 + walkPhase) * 1.2;
  const hw = 13.5 + jiggle * 0.5;
  const hh = 6.8 + jiggle * 0.24;
  const h = 20.5 - jiggle * 0.7;
  const baseY = 2;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft sagging jelly base skirt where the ooze rests on the floor
  ctx.globalAlpha = 0.26;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(0, baseY + 1.2, hw + 2.5, hh + 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Submerged debris inside the cloudy jelly (tiny bone, gold coins, air bubbles)
  ctx.globalAlpha = 0.78;
  const floatOff = Math.sin(time * 3 + walkPhase) * 1.2;

  // Tiny bone
  ctx.save();
  ctx.translate(-3.2, baseY - 10.5 + floatOff);
  ctx.rotate(-0.45);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-3.8, -1, 7.6, 2);
  ctx.beginPath();
  ctx.arc(-3.8, -0.8, 1.25, 0, Math.PI * 2);
  ctx.arc(-3.8, 0.8, 1.25, 0, Math.PI * 2);
  ctx.arc(3.8, -0.8, 1.25, 0, Math.PI * 2);
  ctx.arc(3.8, 0.8, 1.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Two trapped gold coins
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 0.6;
  for (const [gx, gy] of [[4.2, baseY - 7.2 - floatOff * 0.7], [1.5, baseY - 14.8 + floatOff * 0.5]]) {
    ctx.beginPath();
    ctx.ellipse(gx, gy, 2.1, 1.4, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Small suspended air bubbles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  for (const [bx, by, br] of [
    [-4.8, baseY - 16.5 - floatOff * 0.5, 1.2],
    [5.2, baseY - 12.5 + floatOff * 0.6, 1.0],
    [-1, baseY - 6 - floatOff * 0.4, 1.35],
    [2.8, baseY - 18.2 + floatOff * 0.4, 0.9],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer rounded jelly-cube body
  const outerPts = [
    [0, baseY - hh - h - 1.2],
    [hw + 0.8, baseY - h],
    [hw + 1.2, baseY - 0.5],
    [0, baseY + hh + 0.8],
    [-hw - 1.2, baseY - 0.5],
    [-hw - 0.8, baseY - h],
  ];
  traceRoundedPoly(ctx, outerPts, 0.30);
  ctx.globalAlpha = 0.38;
  ctx.fillStyle = col;
  ctx.fill();

  // Soft pillowy translucent face highlights (left, right, top)
  const drawSoftFace = (pts, alpha) => {
    traceRoundedPoly(ctx, pts, 0.28);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = col;
    ctx.fill();
  };

  drawSoftFace([[-hw, baseY], [0, baseY + hh], [0, baseY + hh - h], [-hw, baseY - h]], 0.34);
  drawSoftFace([[hw, baseY], [0, baseY + hh], [0, baseY + hh - h], [hw, baseY - h]], 0.24);
  drawSoftFace([[0, baseY - hh - h], [hw, baseY - h], [0, baseY + hh - h], [-hw, baseY - h]], 0.40);

  // Subtle low-contrast rounded jelly rim (no sharp wireframe)
  traceRoundedPoly(ctx, outerPts, 0.30);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(204, 251, 241, 0.32)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Two soft curved glossy Jell-O highlights
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-hw + 3.8, baseY - h + 4.2);
  ctx.quadraticCurveTo(-hw + 2.6, baseY - h * 0.5, -hw + 4.2, baseY - 4.2);
  ctx.stroke();

  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4.5, baseY - hh - h + 3.2);
  ctx.quadraticCurveTo(0, baseY - hh - h + 1.8, 4.5, baseY - hh - h + 3.2);
  ctx.stroke();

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
}

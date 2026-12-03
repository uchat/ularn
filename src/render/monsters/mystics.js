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
}

export function drawWaterLord(ctx, { mon, col, time }) {
  const floatY = Math.sin(time * 3.8 + mon.id) * 2;

  // Base foam ring + spinning swirl arc
  ctx.save();
  // ctx.strokeStyle = '#bae6fd';
  // ctx.globalAlpha = 0.65;
  // ctx.lineWidth = 2;
  // ctx.beginPath();
  // ctx.ellipse(0, -1, 14, 5.5, 0, 0, Math.PI * 2);
  // ctx.stroke();

  // ctx.globalAlpha = 1;
  // ctx.strokeStyle = '#e0f2fe';
  // ctx.lineWidth = 1.8;
  // ctx.beginPath();
  // ctx.ellipse(0, -1, 10, 4, 0, time * 4.5, time * 4.5 + 2.4);
  // ctx.stroke();

  // Tapered waterspout torso & rounded head
  ctx.fillStyle = col;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.lineTo(-13, -24 + floatY);
  ctx.lineTo(-7.5, -31 + floatY);
  ctx.arc(0, -31 + floatY, 7.5, Math.PI, 0);
  ctx.lineTo(13, -24 + floatY);
  ctx.lineTo(6, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Simple flat inner wave highlight
  ctx.fillStyle = 'rgba(224,242,254,0.28)';
  ctx.beginPath();
  ctx.moveTo(-3, -4);
  ctx.lineTo(-9, -24 + floatY);
  ctx.lineTo(-3, -29 + floatY);
  ctx.lineTo(-1, -4);
  ctx.closePath();
  ctx.fill();

  // 3-point gold crown
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-6.5, -37 + floatY);
  ctx.lineTo(-6.5, -43 + floatY);
  ctx.lineTo(-2.5, -40 + floatY);
  ctx.lineTo(0, -44 + floatY);
  ctx.lineTo(2.5, -40 + floatY);
  ctx.lineTo(6.5, -43 + floatY);
  ctx.lineTo(6.5, -37 + floatY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bright ice-white eyes
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(-2.6, -31 + floatY, 1.6, 0, Math.PI * 2);
  ctx.arc(2.6, -31 + floatY, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Minimal flat trident
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(14, -6 + floatY);
  ctx.lineTo(14, -44 + floatY);
  ctx.moveTo(10, -36 + floatY);
  ctx.lineTo(18, -36 + floatY);
  ctx.moveTo(10, -36 + floatY);
  ctx.lineTo(10, -42 + floatY);
  ctx.moveTo(18, -36 + floatY);
  ctx.lineTo(18, -42 + floatY);
  ctx.stroke();

  ctx.restore();
}

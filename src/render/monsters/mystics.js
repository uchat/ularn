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

export function drawGelatinousCube(ctx, { col, walkPhase, time }) {
  const jiggle = Math.sin(time * 5 + walkPhase) * 1.1;
  const hw = 13 + jiggle * 0.45;
  const hh = 6.5 + jiggle * 0.22;
  const h = 21 - jiggle * 0.65;
  const baseY = 2;

  ctx.save();

  // Back translucent floor diamond & inner back-corner edges for 3D transparency
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(0, baseY - hh);
  ctx.lineTo(hw, baseY);
  ctx.lineTo(0, baseY + hh);
  ctx.lineTo(-hw, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(204, 251, 241, 0.22)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, baseY - hh);
  ctx.lineTo(0, baseY - hh - h);
  ctx.moveTo(0, baseY - hh);
  ctx.lineTo(-hw, baseY);
  ctx.moveTo(0, baseY - hh);
  ctx.lineTo(hw, baseY);
  ctx.stroke();

  // Suspended debris inside the cube (tiny bone, trapped gold coins, air bubbles)
  const floatOff = Math.sin(time * 3 + walkPhase) * 1.2;

  // Tiny bone
  ctx.save();
  ctx.translate(-3.5, baseY - 11 + floatOff);
  ctx.rotate(-0.45);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-4, -1, 8, 2);
  ctx.beginPath();
  ctx.arc(-4, -0.8, 1.3, 0, Math.PI * 2);
  ctx.arc(-4, 0.8, 1.3, 0, Math.PI * 2);
  ctx.arc(4, -0.8, 1.3, 0, Math.PI * 2);
  ctx.arc(4, 0.8, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Two trapped gold coins
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 0.6;
  for (const [gx, gy] of [[4.5, baseY - 7.5 - floatOff * 0.7], [1.5, baseY - 15.5 + floatOff * 0.5]]) {
    ctx.beginPath();
    ctx.ellipse(gx, gy, 2.2, 1.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Small suspended air bubbles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  for (const [bx, by, br] of [
    [-5, baseY - 17 - floatOff * 0.5, 1.2],
    [5.5, baseY - 13 + floatOff * 0.6, 1.0],
    [-1, baseY - 6 - floatOff * 0.4, 1.4],
    [3, baseY - 19 + floatOff * 0.4, 0.9],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer translucent isometric faces (left, right, top)
  const drawFace = (pts, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
  };

  // Left front face
  drawFace([[-hw, baseY], [0, baseY + hh], [0, baseY + hh - h], [-hw, baseY - h]], 0.52);
  // Right front face
  drawFace([[hw, baseY], [0, baseY + hh], [0, baseY + hh - h], [hw, baseY - h]], 0.42);
  // Top face
  drawFace([[0, baseY - hh - h], [hw, baseY - h], [0, baseY + hh - h], [-hw, baseY - h]], 0.60);

  // Crisp glossy cube edges
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(240, 253, 250, 0.75)';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  // Outer silhouette + visible front ridges
  ctx.moveTo(0, baseY - hh - h);
  ctx.lineTo(hw, baseY - h);
  ctx.lineTo(hw, baseY);
  ctx.lineTo(0, baseY + hh);
  ctx.lineTo(-hw, baseY);
  ctx.lineTo(-hw, baseY - h);
  ctx.closePath();
  ctx.moveTo(-hw, baseY - h);
  ctx.lineTo(0, baseY + hh - h);
  ctx.lineTo(hw, baseY - h);
  ctx.moveTo(0, baseY + hh - h);
  ctx.lineTo(0, baseY + hh);
  ctx.stroke();

  // Wet specular highlight streak on front-left face
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-hw + 3.2, baseY - h + 3.5);
  ctx.lineTo(-hw + 3.2, baseY - 3.5);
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

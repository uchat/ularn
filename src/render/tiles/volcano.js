import { drawIsoDiamond, drawBuildingSign, drawPolygon } from '../primitives.js';

export function drawVolcanoDown(ctx, cx, cy, time) {
  const pulse = 0.6 + 0.4 * Math.sin(time * 4.2);

  ctx.save();

  // 1. Scorched base shadow & pulsing radial heat bloom
  ctx.fillStyle = 'rgba(12, 10, 9, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 31, 15.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const bloom = ctx.createRadialGradient(cx, cy - 3, 4, cx, cy - 2, 34);
  bloom.addColorStop(0, `rgba(249, 115, 22, ${(0.34 * pulse).toFixed(2)})`);
  bloom.addColorStop(0.6, `rgba(220, 38, 38, ${(0.18 * pulse).toFixed(2)})`);
  bloom.addColorStop(1, 'rgba(220, 38, 38, 0)');
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 34, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Back outer & inner crater rim (tall jagged basalt peaks on NW/N/NE)
  // Back-left peak slope
  drawPolygon(
    ctx,
    [
      [cx - 28, cy + 1],
      [cx - 21, cy - 11],
      [cx - 12, cy - 22],
      [cx - 4, cy - 20],
      [cx, cy - 12],
      [cx - 16, cy - 4],
    ],
    '#292524',
    '#0c0a09',
    0.9
  );
  // Back center & back-right jagged peak slope
  drawPolygon(
    ctx,
    [
      [cx - 4, cy - 20],
      [cx + 3, cy - 26],
      [cx + 12, cy - 23],
      [cx + 22, cy - 12],
      [cx + 28, cy + 1],
      [cx + 14, cy - 4],
      [cx, cy - 12],
    ],
    '#1c1917',
    '#0c0a09',
    0.9
  );
  // Heat-lit inner crater back wall facing the viewer
  drawPolygon(
    ctx,
    [
      [cx - 18, cy - 3],
      [cx - 12, cy - 18],
      [cx - 4, cy - 16],
      [cx + 3, cy - 22],
      [cx + 11, cy - 19],
      [cx + 18, cy - 4],
      [cx + 10, cy - 1],
      [cx - 10, cy - 1],
    ],
    '#450a0a'
  );
  drawPolygon(
    ctx,
    [
      [cx - 13, cy - 3],
      [cx - 9, cy - 13],
      [cx + 2, cy - 16],
      [cx + 10, cy - 14],
      [cx + 14, cy - 3],
    ],
    `rgba(154, 52, 18, ${(0.55 + 0.25 * pulse).toFixed(2)})`
  );

  // Subtle rim highlight along back jagged peaks
  ctx.strokeStyle = 'rgba(120, 113, 108, 0.5)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(cx - 21, cy - 11);
  ctx.lineTo(cx - 12, cy - 22);
  ctx.lineTo(cx - 4, cy - 20);
  ctx.lineTo(cx + 3, cy - 26);
  ctx.lineTo(cx + 12, cy - 23);
  ctx.lineTo(cx + 22, cy - 12);
  ctx.stroke();

  // 3. Molten caldera pool inside the crater
  const lavaGrad = ctx.createRadialGradient(cx, cy - 4, 1.5, cx, cy - 4, 16);
  lavaGrad.addColorStop(0, '#fef08a');
  lavaGrad.addColorStop(0.4, '#f97316');
  lavaGrad.addColorStop(0.8, '#dc2626');
  lavaGrad.addColorStop(1, '#450a0a');
  ctx.fillStyle = lavaGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 4, 16, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated lava ripples / bubbles
  for (let i = 0; i < 3; i++) {
    const phase = (time * 1.9 + i * 0.33) % 1;
    const bx = cx - 7 + i * 7 + Math.sin(time * 2 + i) * 1.5;
    const by = cy - 4 + (i % 2 === 0 ? -1.2 : 1.2);
    const br = 1.2 + phase * 3.2;
    ctx.strokeStyle = `rgba(254, 240, 138, ${((1 - phase) * 0.75).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(bx, by, br, br * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cooled dark basalt crust flecks floating on the magma
  ctx.fillStyle = '#1c1917';
  for (const [fx, fy, rx, ry] of [
    [-8, -5, 2.5, 1.1],
    [6, -6, 2.2, 1.0],
    [1, -2, 3.0, 1.2],
  ]) {
    ctx.beginPath();
    ctx.ellipse(cx + fx + Math.sin(time * 1.2 + fx) * 0.8, cy + fy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Front notched basalt rim & outer slopes (lower so caldera stays visible)
  // Front-left slope (W -> SW -> S notch left wall)
  drawPolygon(
    ctx,
    [
      [cx - 28, cy + 1],
      [cx - 19, cy - 4],
      [cx - 10, cy - 3],
      [cx - 2, cy - 2],
      [cx + 1, cy + 14],
      [cx - 14, cy + 8],
    ],
    '#292524',
    '#0c0a09',
    0.9
  );
  // Darker lower facet on front-left slope
  drawPolygon(
    ctx,
    [
      [cx - 26, cy + 2],
      [cx - 14, cy + 2],
      [cx, cy + 13],
      [cx - 14, cy + 8],
    ],
    '#1c1917'
  );

  // Front-right slope (E -> SE -> S notch right wall)
  drawPolygon(
    ctx,
    [
      [cx + 28, cy + 1],
      [cx + 20, cy - 4],
      [cx + 11, cy - 2],
      [cx + 5, cy - 3],
      [cx + 1, cy + 14],
      [cx + 15, cy + 8],
    ],
    '#1c1917',
    '#0c0a09',
    0.9
  );
  // Deep shadow facet on front-right slope
  drawPolygon(
    ctx,
    [
      [cx + 26, cy + 2],
      [cx + 15, cy + 3],
      [cx + 2, cy + 13],
      [cx + 15, cy + 8],
    ],
    '#0c0a09'
  );

  // Glowing rim edge along the front notch
  ctx.strokeStyle = `rgba(249, 115, 22, ${(0.55 + 0.35 * pulse).toFixed(2)})`;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy - 3);
  ctx.lineTo(cx - 2, cy - 2);
  ctx.moveTo(cx + 5, cy - 3);
  ctx.lineTo(cx + 11, cy - 2);
  ctx.stroke();

  // 5. Glowing magma fissures snaking down the outer slopes + front notch trickle
  const fissures = [
    [[cx - 14, cy - 3], [cx - 17, cy + 2], [cx - 13, cy + 6]],
    [[cx + 14, cy - 2], [cx + 18, cy + 2], [cx + 16, cy + 6]],
  ];
  for (const pts of fissures) {
    ctx.strokeStyle = `rgba(234, 88, 12, ${(0.75 * pulse).toFixed(2)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(...pts[0]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(...pts[i]);
    ctx.stroke();

    ctx.strokeStyle = `rgba(254, 240, 138, ${(0.75 * pulse).toFixed(2)})`;
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }

  // Molten trickle spilling through the front V-notch
  drawPolygon(
    ctx,
    [
      [cx - 2, cy - 2],
      [cx + 5, cy - 3],
      [cx + 4, cy + 5],
      [cx + 1, cy + 11],
      [cx - 1, cy + 5],
    ],
    '#ea580c'
  );
  drawPolygon(
    ctx,
    [
      [cx, cy - 2],
      [cx + 3, cy - 2.5],
      [cx + 2, cy + 5],
      [cx + 1, cy + 9],
    ],
    `rgba(254, 240, 138, ${(0.7 + 0.3 * pulse).toFixed(2)})`
  );

  // Small charred basalt boulders around the base
  drawPolygon(
    ctx,
    [[cx - 29, cy + 3], [cx - 23, cy + 5], [cx - 22, cy], [cx - 27, cy - 1]],
    '#292524',
    '#0c0a09',
    0.7
  );
  drawPolygon(
    ctx,
    [[cx + 22, cy + 4], [cx + 29, cy + 2], [cx + 28, cy - 2], [cx + 23, cy - 1]],
    '#1c1917',
    '#0c0a09',
    0.7
  );

  // 6. Rising dark ash/smoke puffs
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.45 + i * 0.33) % 1;
    const sx = cx + Math.sin(time * 1.6 + i * 2.1) * (3 + t * 5);
    const sy = cy - 10 - t * 30;
    const r = 4.5 + t * 7;
    const alpha = (1 - t) * 0.42;
    ctx.fillStyle = `rgba(28, 25, 23, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Rising glowing embers / sparks
  const emberColors = ['#fef08a', '#fb923c', '#ef4444'];
  for (let i = 0; i < 6; i++) {
    const t = (time * 0.85 + i * 0.17) % 1;
    const ex = cx - 9 + ((i * 3.7) % 18) + Math.sin(time * 3.5 + i * 1.9) * 3.5;
    const ey = cy - 6 - t * 34;
    const size = 2.2 * (1 - t * 0.45);
    ctx.globalAlpha = 1 - t * 0.8;
    ctx.fillStyle = emberColors[i % emberColors.length];
    ctx.fillRect(ex - size / 2, ey - size / 2, size, size);
  }
  ctx.globalAlpha = 1;

  // 8. Sign
  drawBuildingSign(ctx, cx, cy - 44, 'VOLCANO', 'rgba(69,10,10,0.92)', '#fca5a5');
  ctx.restore();
}

export function drawVolcanoUp(ctx, cx, cy) {
  drawIsoDiamond(ctx, cx, cy, 22, 11, '#292524', '#fb923c', 1.5);
  const grad = ctx.createLinearGradient(cx, cy - 55, cx, cy);
  grad.addColorStop(0, 'rgba(254,249,195,0.45)');
  grad.addColorStop(1, 'rgba(254,249,195,0.03)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy - 55); ctx.lineTo(cx + 10, cy - 55);
  ctx.lineTo(cx + 14, cy); ctx.lineTo(cx - 14, cy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d6a461';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy); ctx.lineTo(cx - 4, cy - 46);
  ctx.moveTo(cx + 4, cy); ctx.lineTo(cx + 4, cy - 46);
  for (let ry = 6; ry <= 42; ry += 8) {
    ctx.moveTo(cx - 4, cy - ry);
    ctx.lineTo(cx + 4, cy - ry);
  }
  ctx.stroke();
  drawBuildingSign(ctx, cx, cy - 54, 'TO TOWN');
}

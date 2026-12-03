import { HALF_W, HALF_H } from '../isoMath.js';
import { drawIsoDiamond, drawIsoBox, drawBuildingSign, drawPolygon } from '../primitives.js';

export function drawDungeonExit(ctx, cx, cy, time) {
  ctx.save();
  drawIsoDiamond(ctx, cx, cy, HALF_W - 2, HALF_H - 1, 'rgba(254, 240, 138, 0.22)', 'rgba(250, 204, 21, 0.7)', 1.4);

  for (let i = 0; i < 4; i++) {
    drawIsoBox(
      ctx,
      cx,
      cy - i * 3.5,
      19 - i * 3.2,
      9.5 - i * 1.6,
      4.5,
      '#e2e8f0',
      '#cbd5e1',
      '#94a3b8',
      'rgba(15, 23, 42, 0.55)'
    );
  }

  const pulse = 0.34 + 0.08 * Math.sin(time * 2.4);
  const grad = ctx.createLinearGradient(cx, cy - 58, cx, cy + 4);
  grad.addColorStop(0, `rgba(254, 249, 195, ${(pulse * 1.2).toFixed(2)})`);
  grad.addColorStop(0.65, `rgba(253, 224, 71, ${(pulse * 0.45).toFixed(2)})`);
  grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy - 58);
  ctx.lineTo(cx + 11, cy - 58);
  ctx.lineTo(cx + 18, cy + 2);
  ctx.lineTo(cx - 18, cy + 2);
  ctx.closePath();
  ctx.fill();

  drawBuildingSign(ctx, cx, cy - 36, 'EXIT ▲ TOWN', 'rgba(20, 83, 45, 0.92)', '#bbf7d0');
  ctx.restore();
}

function buildFaceArchPath(ctx, facePt, uMin, uMax, jambH, archH, segments = 14) {
  const uMid = (uMin + uMax) / 2;
  const r = (uMax - uMin) / 2;
  ctx.beginPath();
  const [sx, sy] = facePt(uMin, 0);
  ctx.moveTo(sx, sy);
  const [jx, jy] = facePt(uMin, jambH);
  ctx.lineTo(jx, jy);
  for (let i = 1; i <= segments; i++) {
    const theta = Math.PI * (1 - i / segments);
    const u = uMid + r * Math.cos(theta);
    const z = jambH + archH * Math.sin(theta);
    const [ax, ay] = facePt(u, z);
    ctx.lineTo(ax, ay);
  }
  const [ex, ey] = facePt(uMax, 0);
  ctx.lineTo(ex, ey);
  ctx.closePath();
}

export function drawDungeonEntrance(ctx, cx, cy, time) {
  const hw = 28;
  const hh = 14;
  const facePt = (u, z) => [cx + u * hw, cy + (1 - u) * hh - z];
  const leftPt = (v, z) => [cx - v * hw, cy + (1 - v) * hh - z];

  ctx.save();

  // 1. Ambient ground shadow under the crag footprint
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 31, 15.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Organic layered rocky crag / cave mound (SW face, SE cliff face, crown facets)
  // SW (left) rocky face with stepped shoulder silhouette
  drawPolygon(
    ctx,
    [
      leftPt(0, 0),
      leftPt(0.95, 0),
      leftPt(1.02, 12),
      leftPt(0.86, 22),
      leftPt(0.55, 29),
      leftPt(0.18, 33),
      leftPt(0, 29),
    ],
    '#475569',
    '#0f172a',
    0.9
  );
  // Darker lower rock strata on SW face
  drawPolygon(
    ctx,
    [
      leftPt(0.08, 0),
      leftPt(0.92, 0),
      leftPt(0.96, 10),
      leftPt(0.58, 15),
      leftPt(0.16, 13),
    ],
    '#3b4759'
  );
  // Subtle stone fissure lines on SW face
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(...leftPt(0.75, 8));
  ctx.lineTo(...leftPt(0.50, 17));
  ctx.lineTo(...leftPt(0.32, 23));
  ctx.stroke();

  // SE (front-right) cliff face sitting cleanly on the isometric ground edge
  drawPolygon(
    ctx,
    [
      facePt(0, 0),
      facePt(1, 0),
      facePt(1.03, 14),
      facePt(0.90, 26),
      facePt(0.58, 32),
      facePt(0.22, 31),
      facePt(0, 29),
    ],
    '#334155',
    '#0f172a',
    0.9
  );
  // Lower SE rock shading
  drawPolygon(
    ctx,
    [
      facePt(0.02, 0),
      facePt(0.98, 0),
      facePt(1.00, 11),
      facePt(0.78, 15),
      facePt(0.14, 13),
    ],
    '#283548'
  );

  // Top / crown rocky ridge & highlight facets
  drawPolygon(
    ctx,
    [
      leftPt(0, 29),
      leftPt(0.18, 33),
      leftPt(0.55, 29),
      [cx - 6, cy - 11 - 36],
      [cx + 3, cy - 14 - 38],
      [cx + 15, cy - 9 - 33],
      facePt(0.90, 26),
      facePt(0.58, 32),
      facePt(0.22, 31),
    ],
    '#64748b',
    '#0f172a',
    0.85
  );
  // Upper crown highlight facet
  drawPolygon(
    ctx,
    [
      leftPt(0.18, 33),
      [cx - 6, cy - 11 - 36],
      [cx + 3, cy - 14 - 38],
      [cx + 11, cy - 9 - 34],
      facePt(0.45, 31),
      facePt(0.15, 30),
    ],
    '#738296'
  );

  // Organic mossy patches on upper ledges
  drawPolygon(
    ctx,
    [
      leftPt(0.42, 29),
      leftPt(0.24, 31),
      [cx - 5, cy - 8 - 34],
      [cx - 10, cy - 5 - 30],
    ],
    '#4d7c0f'
  );
  drawPolygon(
    ctx,
    [
      facePt(0.62, 31),
      facePt(0.84, 27),
      [cx + 14, cy - 7 - 31],
      [cx + 8, cy - 6 - 33],
    ],
    '#3f6212'
  );

  // 3. Isometric carved stone arch surround on the SE face
  const outerMin = 0.18;
  const outerMax = 0.82;
  const outerJamb = 12;
  const outerArch = 11.5;
  const innerMin = 0.24;
  const innerMax = 0.76;
  const innerJamb = 11.5;
  const innerArch = 9.5;

  buildFaceArchPath(ctx, facePt, outerMin, outerMax, outerJamb, outerArch, 16);
  ctx.fillStyle = '#64748b';
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Radial voussoir mortar lines between inner and outer arch curves
  const uMid = (innerMin + innerMax) / 2;
  const rIn = (innerMax - innerMin) / 2;
  const rOut = (outerMax - outerMin) / 2;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 0.8;
  for (let i = 1; i <= 5; i++) {
    const theta = (Math.PI * i) / 6;
    const pIn = facePt(uMid + rIn * Math.cos(theta), innerJamb + innerArch * Math.sin(theta));
    const pOut = facePt(uMid + rOut * Math.cos(theta), outerJamb + outerArch * Math.sin(theta));
    ctx.beginPath();
    ctx.moveTo(pIn[0], pIn[1]);
    ctx.lineTo(pOut[0], pOut[1]);
    ctx.stroke();
  }

  // 4. Recessed dark cavern opening & descending stone steps
  const [gTopX, gTopY] = facePt(0.5, innerJamb + innerArch);
  const [gBotX, gBotY] = facePt(0.5, 0);
  const cavGrad = ctx.createLinearGradient(gTopX, gTopY, gBotX, gBotY);
  cavGrad.addColorStop(0, '#020617');
  cavGrad.addColorStop(1, '#0f172a');

  buildFaceArchPath(ctx, facePt, innerMin, innerMax, innerJamb, innerArch, 16);
  ctx.fillStyle = cavGrad;
  ctx.fill();

  ctx.save();
  buildFaceArchPath(ctx, facePt, innerMin, innerMax, innerJamb, innerArch, 16);
  ctx.clip();

  // 3D wall-thickness reveal along the far-right & upper interior rim (recessed along NW -3, -1.5)
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  const [rBaseX, rBaseY] = facePt(innerMax, 0);
  ctx.moveTo(rBaseX, rBaseY);
  ctx.lineTo(...facePt(innerMax, innerJamb));
  for (let i = 1; i <= 10; i++) {
    const theta = (Math.PI * 0.55 * i) / 10;
    const [ax, ay] = facePt(uMid + rIn * Math.cos(theta), innerJamb + innerArch * Math.sin(theta));
    ctx.lineTo(ax, ay);
  }
  for (let i = 10; i >= 0; i--) {
    const theta = (Math.PI * 0.55 * i) / 10;
    const [ax, ay] = facePt(uMid + rIn * Math.cos(theta), innerJamb + innerArch * Math.sin(theta));
    ctx.lineTo(ax - 3.2, ay - 1.6);
  }
  ctx.lineTo(rBaseX - 3.2, rBaseY - 1.6);
  ctx.closePath();
  ctx.fill();

  // 3 descending stone steps following the isometric SE edge slope
  const stepColors = ['#334155', '#1e293b', '#0f172a'];
  for (let s = 0; s < 3; s++) {
    const u0 = innerMin + s * 0.03;
    const u1 = innerMax - s * 0.03;
    const zTop = 3.6 - s * 1.4;
    const zBot = zTop - 2.2;
    const depthX = -s * 2.4;
    const depthY = -s * 1.2;
    const p0 = facePt(u0, zTop);
    const p1 = facePt(u1, zTop);
    const p2 = facePt(u1, zBot);
    const p3 = facePt(u0, zBot);
    drawPolygon(
      ctx,
      [
        [p0[0] + depthX, p0[1] + depthY],
        [p1[0] + depthX, p1[1] + depthY],
        [p2[0] + depthX, p2[1] + depthY],
        [p3[0] + depthX, p3[1] + depthY],
      ],
      stepColors[s],
      'rgba(2, 6, 23, 0.7)',
      0.6
    );
  }
  ctx.restore();

  // Crisp arch inner rim stroke
  buildFaceArchPath(ctx, facePt, innerMin, innerMax, innerJamb, innerArch, 16);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // 5. Small base boulders at SW and East ground corners
  drawPolygon(
    ctx,
    [
      [cx - 29, cy + 1],
      [cx - 22, cy + 4],
      [cx - 20, cy - 2],
      [cx - 26, cy - 5],
      [cx - 31, cy - 2],
    ],
    '#475569',
    '#0f172a',
    0.75
  );
  drawPolygon(
    ctx,
    [
      [cx - 26, cy - 5],
      [cx - 20, cy - 2],
      [cx - 24, cy + 1],
      [cx - 29, cy - 2],
    ],
    '#64748b'
  );
  drawPolygon(
    ctx,
    [
      [cx + 23, cy + 3],
      [cx + 30, cy + 1],
      [cx + 31, cy - 4],
      [cx + 26, cy - 6],
      [cx + 21, cy - 1],
    ],
    '#334155',
    '#0f172a',
    0.75
  );

  // 6. Isometrically mounted iron wall lanterns at equal real-world height z = 16
  const lanternSpecs = [
    { u: 0.10, phase: 0 },
    { u: 0.90, phase: 1.7 },
  ];
  for (const { u, phase } of lanternSpecs) {
    const [mx, my] = facePt(u, 16);
    const lx = mx + 2.5;
    const ly = my + 1.25;
    const flk = Math.sin(time * 10 + phase) * 0.35;

    // Soft radial glow halo illuminating nearby stone
    const glow = ctx.createRadialGradient(lx, ly + 1.5, 1, lx, ly + 1.5, 11 + flk * 2);
    glow.addColorStop(0, 'rgba(251, 146, 60, 0.32)');
    glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly + 1.5, 11 + flk * 2, 0, Math.PI * 2);
    ctx.fill();

    // Iron bracket arm from wall mount
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    // Lantern iron cap & base
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(lx - 2.6, ly + 0.5);
    ctx.lineTo(lx, ly - 1.6);
    ctx.lineTo(lx + 2.6, ly + 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(lx - 2, ly + 4.4, 4, 1.2);

    // Warm glowing glass core
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.roundRect(lx - 2, ly + 0.5, 4, 4, 0.8);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(lx, ly + 2.4 + flk * 0.3, 1.25 + flk * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Sign
  drawBuildingSign(ctx, cx, cy - 52, 'DUNGEON', 'rgba(30,27,75,0.9)', '#93c5fd');
  ctx.restore();
}

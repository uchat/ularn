import { HALF_W, HALF_H, WALL_H } from './isoMath.js';
import { drawIsoDiamond, drawIsoBox, drawBuildingSign } from './primitives.js';
import { OBJ, ARMOR_IDS, GEM_IDS } from '../engine/constants.js';

function tileHash(x, y) {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

export function drawFloorTile(ctx, cx, cy, gx, gy, biome, groundType, time) {
  const r = tileHash(gx, gy);
  if (biome === 'town') {
    if (groundType === 1) {
      const shade = 120 + Math.floor(r * 16);
      drawIsoDiamond(ctx, cx, cy, HALF_W, HALF_H, `rgb(${shade + 8}, ${shade}, ${shade - 10})`, 'rgba(65,55,45,0.45)', 1);
      ctx.fillStyle = 'rgba(255,245,230,0.09)';
      ctx.fillRect(cx - 8, cy - 3, 7, 3);
      ctx.fillRect(cx + 3, cy + 2, 6, 3);
    } else {
      const g = 104 + Math.floor(r * 22);
      const red = 56 + Math.floor(r * 14);
      const b = 46 + Math.floor(r * 10);
      drawIsoDiamond(ctx, cx, cy, HALF_W, HALF_H, `rgb(${red}, ${g}, ${b})`, 'rgba(30,55,25,0.22)', 0.7);
      if (r > 0.72) {
        ctx.strokeStyle = 'rgba(134, 215, 110, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy + 2); ctx.lineTo(cx - 6, cy - 3);
        ctx.moveTo(cx + 1, cy + 3); ctx.lineTo(cx + 3, cy - 2);
        ctx.stroke();
      } else if (r < 0.08) {
        ctx.fillStyle = r < 0.04 ? '#fef08a' : '#f9a8d4';
        ctx.fillRect(cx + 4, cy - 1, 2.5, 2.5);
      }
    }
  } else if (biome === 'volcano') {
    const v = 30 + Math.floor(r * 14);
    drawIsoDiamond(ctx, cx, cy, HALF_W, HALF_H, `rgb(${v + 12}, ${v}, ${v + 4})`, 'rgba(120,35,20,0.4)', 0.9);
    if (r > 0.78) {
      const pulse = 0.45 + 0.35 * Math.sin(time * 2.5 + gx + gy);
      ctx.strokeStyle = `rgba(251, 146, 60, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 2);
      ctx.lineTo(cx - 1, cy + 2);
      ctx.lineTo(cx + 9, cy - 1);
      ctx.stroke();
    }
  } else {
    const base = 52 + Math.floor(r * 14);
    drawIsoDiamond(ctx, cx, cy, HALF_W, HALF_H, `rgb(${base}, ${base + 3}, ${base + 11})`, 'rgba(22,26,38,0.6)', 0.9);
    if (r > 0.65) {
      ctx.strokeStyle = 'rgba(148,163,184,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 11, cy); ctx.lineTo(cx + 5, cy + 4);
      ctx.stroke();
    }
  }
}

export function drawWallTile(ctx, cx, cy, gx, gy, biome, time, wallOpts = {}) {
  const {
    cutAmt = 0,
    alpha = 1,
    dimmed = false,
  } = wallOpts;

  const r = tileHash(gx, gy);
  const fullH = WALL_H + (r > 0.8 ? 2 : 0);
  const stubH = 8;
  const h = fullH + (stubH - fullH) * cutAmt;

  ctx.save();
  if (alpha < 0.99) ctx.globalAlpha = alpha;

  if (biome === 'volcano') {
    const top = cutAmt > 0.45 ? '#5c2424' : '#451a1a';
    const left = '#311214';
    const right = '#210c0e';
    drawIsoBox(ctx, cx, cy, HALF_W, HALF_H, h, top, left, right, 'rgba(15,6,6,0.7)');
    const glow = 0.35 + 0.25 * Math.sin(time * 2.2 + gx * 0.7);
    ctx.strokeStyle = `rgba(249, 115, 22, ${glow.toFixed(2)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - HALF_W + 4, cy - 2);
    ctx.lineTo(cx, cy + HALF_H - 3);
    ctx.lineTo(cx + HALF_W - 4, cy - 2);
    ctx.stroke();
  } else {
    const v = Math.floor(r * 10);
    const top = cutAmt > 0.45
      ? `rgb(${72 + v}, ${80 + v}, ${98 + v})`
      : `rgb(${84 + v}, ${90 + v}, ${106 + v})`;
    const left = `rgb(${62 + v}, ${67 + v}, ${82 + v})`;
    const right = `rgb(${44 + v}, ${48 + v}, ${60 + v})`;
    drawIsoBox(ctx, cx, cy, HALF_W, HALF_H, h, top, left, right, 'rgba(18,22,32,0.75)');

    if (h > 16) {
      ctx.strokeStyle = 'rgba(15, 20, 30, 0.38)';
      ctx.lineWidth = 1;
      const mid = h * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx - HALF_W, cy - mid);
      ctx.lineTo(cx, cy + HALF_H - mid);
      ctx.lineTo(cx + HALF_W, cy - mid);
      ctx.stroke();
    }

    ctx.strokeStyle = cutAmt > 0.45 ? 'rgba(148, 163, 184, 0.36)' : 'rgba(203, 213, 225, 0.18)';
    ctx.lineWidth = cutAmt > 0.45 ? 1.2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx - HALF_W + 2, cy - h);
    ctx.lineTo(cx, cy - HALF_H - h + 1);
    ctx.lineTo(cx + HALF_W - 2, cy - h);
    ctx.stroke();
  }

  if (dimmed) {
    ctx.globalAlpha = Math.min(1, alpha) * 0.44;
    drawIsoDiamond(ctx, cx, cy - h, HALF_W, HALF_H, '#050814');
  }
  ctx.restore();
}

function drawPitchedRoof(ctx, cx, cy, hw, hh, baseH, peakH, colLeft, colRight) {
  const apexX = cx;
  const apexY = cy - baseH - peakH;
  ctx.beginPath();
  ctx.moveTo(cx - hw - 3, cy - baseH);
  ctx.lineTo(cx, cy + hh - baseH + 2);
  ctx.lineTo(apexX, apexY);
  ctx.closePath();
  ctx.fillStyle = colLeft;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + hw + 3, cy - baseH);
  ctx.lineTo(cx, cy + hh - baseH + 2);
  ctx.lineTo(apexX, apexY);
  ctx.closePath();
  ctx.fillStyle = colRight;
  ctx.fill();
  ctx.stroke();
}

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

function drawPolygon(ctx, pts, fill, stroke = null, lineWidth = 0.8) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawDungeonEntrance(ctx, cx, cy, time) {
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

export function drawPropOrBuilding(ctx, cx, cy, obj, arg, time, biome) {
  switch (obj) {
    case OBJ.OHOME: {
      drawIsoBox(ctx, cx, cy, 26, 13, 28, '#e7d5b8', '#d6c19e', '#b59d78', 'rgba(40,25,15,0.6)');
      drawPitchedRoof(ctx, cx, cy, 28, 14, 28, 22, '#b91c1c', '#991b1b');
      ctx.fillStyle = '#fde047';
      ctx.fillRect(cx - 16, cy - 16, 7, 7);
      ctx.fillStyle = '#5c3317';
      ctx.fillRect(cx + 6, cy - 14, 7, 13);
      drawIsoBox(ctx, cx + 10, cy - 35, 5, 2.5, 12, '#78716c', '#57534e', '#44403c');
      const puffY = ((time * 14) % 18);
      ctx.fillStyle = `rgba(226,232,240,${(0.45 * (1 - puffY / 18)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx + 10 + Math.sin(time * 2) * 3, cy - 50 - puffY, 4 + puffY * 0.2, 0, Math.PI * 2);
      ctx.fill();
      drawBuildingSign(ctx, cx, cy - 60, 'HOME');
      return;
    }

    case OBJ.OENTRANCE: {
      drawDungeonEntrance(ctx, cx, cy, time);
      return;
    }

    case OBJ.OVOLDOWN: {
      drawIsoDiamond(ctx, cx, cy, 26, 13, '#1c1917', '#7c2d12', 2);
      drawIsoDiamond(ctx, cx, cy + 1, 17, 8.5, '#0c0a09');
      const glow = 0.55 + 0.35 * Math.sin(time * 4);
      ctx.fillStyle = `rgba(234, 88, 12, ${glow.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 1, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const p = (time * 18 + i * 9) % 26;
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(cx - 5 + i * 5 + Math.sin(time * 3 + i) * 3, cy - p, 2.2, 2.2);
      }
      drawBuildingSign(ctx, cx, cy - 32, 'VOLCANO', 'rgba(69,10,10,0.9)', '#fca5a5');
      return;
    }

    case OBJ.OVOLUP: {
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
      ctx.stroke();
      drawBuildingSign(ctx, cx, cy - 54, 'TO TOWN');
      return;
    }

    case OBJ.ODNDSTORE: {
      drawIsoBox(ctx, cx, cy, 27, 13.5, 29, '#c28b54', '#9a6536', '#784c26', '#29170a');
      drawPitchedRoof(ctx, cx, cy, 29, 14.5, 29, 20, '#1d4ed8', '#1e3a8a');
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(cx - 18, cy - 16, 15, 5);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(cx - 13, cy - 16, 5, 5);
      drawBuildingSign(ctx, cx, cy - 58, 'DND STORE');
      return;
    }

    case OBJ.OBANK:
    case OBJ.OBANK2: {
      drawIsoBox(ctx, cx, cy, 28, 14, 32, '#f1f5f9', '#cbd5e1', '#94a3b8', '#475569');
      drawPitchedRoof(ctx, cx, cy, 29, 14.5, 32, 16, '#eab308', '#ca8a04');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + 3, cy - 22, 3, 20);
      ctx.fillRect(cx + 11, cy - 25, 3, 20);
      ctx.fillRect(cx + 19, cy - 28, 3, 20);
      drawBuildingSign(ctx, cx, cy - 56, obj === OBJ.OBANK ? 'BANK' : 'BANK BR.');
      return;
    }

    case OBJ.OSCHOOL: {
      drawIsoBox(ctx, cx, cy, 27, 13.5, 34, '#a8a29e', '#78716c', '#57534e', '#1c1917');
      drawPitchedRoof(ctx, cx, cy, 28, 14, 34, 28, '#6d28d9', '#4c1d95');
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cx - 14, cy - 22, 6, 9);
      ctx.fillRect(cx + 8, cy - 22, 6, 9);
      drawBuildingSign(ctx, cx, cy - 68, 'COLLEGE');
      return;
    }

    case OBJ.OTRADEPOST: {
      drawIsoBox(ctx, cx, cy, 25, 12.5, 24, '#d4a373', '#a98467', '#7f5539', '#2b1d12');
      drawPitchedRoof(ctx, cx, cy, 27, 13.5, 24, 16, '#15803d', '#166534');
      drawBuildingSign(ctx, cx, cy - 48, 'TRADING');
      return;
    }

    case OBJ.OLRS: {
      drawIsoBox(ctx, cx, cy, 25, 12.5, 28, '#94a3b8', '#64748b', '#475569', '#0f172a');
      drawPitchedRoof(ctx, cx, cy, 26, 13, 28, 14, '#334155', '#1e293b');
      drawBuildingSign(ctx, cx, cy - 49, 'LRS TAX');
      return;
    }

    case OBJ.OPAD: {
      drawIsoBox(ctx, cx, cy, 24, 12, 24, '#a21caf', '#701a75', '#4a044e', '#1e1b4b');
      drawPitchedRoof(ctx, cx, cy, 26, 13, 24, 16, '#ec4899', '#be185d');
      drawBuildingSign(ctx, cx, cy - 48, "MCDOPE'S");
      return;
    }

    case OBJ.OCLOSEDDOOR: {
      drawIsoBox(ctx, cx, cy, 18, 9, WALL_H - 4, '#92400e', '#78350f', '#451a03', '#1c1917');
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(cx + 6, cy - 14, 2.4, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    case OBJ.OOPENDOOR: {
      drawIsoBox(ctx, cx - 12, cy - 4, 4, 2, WALL_H - 6, '#78350f', '#5c280b', '#451a03');
      drawIsoBox(ctx, cx + 12, cy + 4, 4, 2, WALL_H - 6, '#78350f', '#5c280b', '#451a03');
      return;
    }

    case OBJ.OSTAIRSDOWN: {
      drawIsoDiamond(ctx, cx, cy, 22, 11, '#0f172a', '#94a3b8', 1.2);
      for (let i = 0; i < 4; i++) {
        const off = i * 4;
        ctx.fillStyle = `rgb(${115 - i * 22}, ${125 - i * 22}, ${142 - i * 22})`;
        ctx.fillRect(cx - 12 + off, cy - 5 + i * 2.5, 24 - off * 1.4, 3);
      }
      drawBuildingSign(ctx, cx, cy - 20, 'DOWN ▼', 'rgba(15,23,42,0.75)', '#93c5fd');
      return;
    }

    case OBJ.OSTAIRSUP: {
      for (let i = 0; i < 4; i++) {
        drawIsoBox(ctx, cx, cy - i * 4, 18 - i * 3, 9 - i * 1.5, 5, '#cbd5e1', '#94a3b8', '#64748b');
      }
      drawBuildingSign(ctx, cx, cy - 28, 'UP ▲', 'rgba(15,23,42,0.75)', '#86efac');
      return;
    }

    case OBJ.OELEVATORUP:
    case OBJ.OELEVATORDOWN: {
      const isUp = obj === OBJ.OELEVATORUP;
      drawIsoBox(ctx, cx, cy, 18, 9, 8, '#eab308', '#ca8a04', '#a16207', '#422006');
      drawBuildingSign(ctx, cx, cy - 22, isUp ? 'ELEV ▲' : 'ELEV ▼', 'rgba(66,32,6,0.9)', '#fde047');
      return;
    }

    case OBJ.OALTAR: {
      drawIsoBox(ctx, cx, cy, 18, 9, 14, '#f8fafc', '#cbd5e1', '#94a3b8', '#475569');
      drawIsoDiamond(ctx, cx, cy - 14, 9, 4.5, '#f59e0b');
      const flk = Math.sin(time * 9) * 1;
      for (const ox of [-9, 9]) {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(cx + ox - 1.5, cy - 21, 3, 7);
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(cx + ox, cy - 23 + flk * 0.4, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    case OBJ.OFOUNTAIN:
    case OBJ.ODEADFOUNTAIN: {
      const alive = obj === OBJ.OFOUNTAIN;
      drawIsoBox(ctx, cx, cy, 18, 9, 8, '#cbd5e1', '#94a3b8', '#64748b', '#334155');
      drawIsoDiamond(ctx, cx, cy - 8, 13, 6.5, alive ? '#0ea5e9' : '#475569');
      if (alive) {
        const h = 10 + Math.sin(time * 7) * 3;
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx, cy - 8 - h);
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(cx - 4, cy - 10 - (time * 16) % 9, 1.8, 0, Math.PI * 2);
        ctx.arc(cx + 4, cy - 11 - (time * 16 + 4) % 9, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    case OBJ.OTHRONE:
    case OBJ.OTHRONE2:
    case OBJ.ODEADTHRONE: {
      const jeweled = obj !== OBJ.ODEADTHRONE;
      const top = jeweled ? '#facc15' : '#94a3b8';
      const left = jeweled ? '#ca8a04' : '#64748b';
      const right = jeweled ? '#a16207' : '#475569';
      drawIsoBox(ctx, cx, cy, 14, 7, 10, top, left, right, '#422006');
      drawIsoBox(ctx, cx - 5, cy - 10, 10, 4, 18, top, left, right, '#422006');
      if (jeweled) {
        ctx.fillStyle = '#ef4444'; ctx.fillRect(cx - 7, cy - 23, 3, 3);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(cx - 2, cy - 25, 3, 3);
      }
      return;
    }

    case OBJ.OSTATUE: {
      drawIsoBox(ctx, cx, cy, 13, 6.5, 8, '#cbd5e1', '#94a3b8', '#64748b');
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.roundRect(cx - 5, cy - 27, 10, 18, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy - 31, 5.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    case OBJ.OMIRROR: {
      drawIsoBox(ctx, cx, cy, 12, 4, 24, '#cbd5e1', '#38bdf8', '#7dd3fc', '#f8fafc');
      return;
    }

    case OBJ.OCHEST: {
      drawIsoBox(ctx, cx, cy, 13, 7, 11, '#b45309', '#92400e', '#78350f', '#29170a');
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx + 2, cy - 8, 4, 4);
      return;
    }

    case OBJ.OPIT:
    case OBJ.OTRAPDOOR: {
      drawIsoDiamond(ctx, cx, cy, 18, 9, '#09090b', '#71717a', 1.5);
      drawIsoDiamond(ctx, cx, cy + 2, 12, 6, '#000000');
      return;
    }

    case OBJ.OTRAPARROW:
    case OBJ.ODARTRAP: {
      drawIsoDiamond(ctx, cx, cy, 14, 7, 'rgba(239,68,68,0.28)', '#ef4444', 1.3);
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('^', cx, cy + 3);
      return;
    }

    case OBJ.OTELEPORTER: {
      const r = 13 + Math.sin(time * 5) * 2;
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(168,85,247,0.35)';
      ctx.fill();
      return;
    }

    case OBJ.OANNIHILATION: {
      const r = 13 + Math.sin(time * 8) * 2;
      ctx.save();
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#030712';
      ctx.beginPath();
      ctx.arc(cx, cy - 14, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      return;
    }

    case OBJ.OGOLDPILE:
    case OBJ.ODGOLD:
    case OBJ.OMAXGOLD:
    case OBJ.OKGOLD: {
      const bob = Math.sin(time * 4 + cx) * 1.2;
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath(); ctx.ellipse(cx, cy + 1, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(cx - 4, cy - 2 + bob * 0.3, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 3, cy - 1, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy - 5 + bob * 0.5, 3.8, 0, Math.PI * 2); ctx.fill();
      return;
    }

    case OBJ.OPOTION: {
      const bob = Math.sin(time * 3.5 + arg) * 2;
      const colors = ['#ec4899', '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#8b5cf6'];
      const col = arg === 21 ? '#fde047' : colors[arg % colors.length];
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 2, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(cx, cy - 6 + bob, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(cx - 2, cy - 15 + bob, 4, 4);
      if (arg === 21) {
        drawBuildingSign(ctx, cx, cy - 24, 'CURE!', 'rgba(133,77,14,0.9)', '#fef08a');
      }
      return;
    }

    case OBJ.OSCROLL: {
      const bob = Math.sin(time * 3 + cx) * 1.5;
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(cx - 7, cy - 10 + bob, 14, 9, 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(cx - 1.5, cy - 10 + bob, 3, 9);
      return;
    }

    case OBJ.OBOOK: {
      const bob = Math.sin(time * 3 + cx) * 1.5;
      drawIsoBox(ctx, cx, cy + bob * 0.5, 9, 5, 4, '#7c3aed', '#5b21b6', '#f8fafc', '#1e1b4b');
      return;
    }

    case OBJ.OCOOKIE: {
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.arc(cx, cy - 3, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 2, cy - 5, 2, 2); ctx.fillRect(cx + 2, cy - 2, 2, 2);
      return;
    }

    case OBJ.OLARNEYE: {
      const bob = Math.sin(time * 4) * 3;
      ctx.save();
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath(); ctx.ellipse(cx, cy - 10 + bob, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(cx, cy - 10 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawBuildingSign(ctx, cx, cy - 24, 'EYE OF LARN', 'rgba(12,74,110,0.9)', '#bae6fd');
      return;
    }

    default: {
      const bob = Math.sin(time * 3.5 + obj) * 2;
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 2, 8, 4, 0, 0, Math.PI * 2); ctx.fill();

      if (GEM_IDS.has(obj)) {
        const gemCol = obj === OBJ.ODIAMOND ? '#e0f2fe' : obj === OBJ.ORUBY ? '#f43f5e' : obj === OBJ.OEMERALD ? '#10b981' : '#3b82f6';
        drawIsoDiamond(ctx, cx, cy - 8 + bob, 7, 7, gemCol, '#ffffff', 1);
      } else if (ARMOR_IDS.has(obj) || obj === OBJ.OSHIELD) {
        ctx.fillStyle = obj === OBJ.OELVENCHAIN ? '#67e8f9' : obj === OBJ.OSSPLATE ? '#e2e8f0' : '#94a3b8';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(cx - 7, cy - 15 + bob, 14, 13, 3);
        ctx.fill(); ctx.stroke();
      } else if (obj >= OBJ.ORINGOFEXTRA && obj <= OBJ.ODAMRING) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(cx, cy - 7 + bob, 5.5, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.save();
        ctx.translate(cx, cy - 9 + bob);
        ctx.rotate(-0.6);
        ctx.fillStyle = obj === OBJ.OSWORD || obj === OBJ.OLANCE || obj === OBJ.OSLAYER ? '#fde047' : '#cbd5e1';
        ctx.fillRect(-2, -11, 4, 15);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(-5, 2, 10, 3);
        ctx.restore();
      }
    }
  }
}

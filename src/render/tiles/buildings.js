import { drawIsoBox, drawBuildingSign, drawPolygon } from '../primitives.js';
import { OBJ } from '../../engine/constants.js';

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

export function drawHome(ctx, cx, cy, time) {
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
}

export function drawDndStore(ctx, cx, cy) {
  const hw1 = 25;
  const hh1 = 12.5;
  const gLeft = (v, z) => [cx - v * hw1, cy + (1 - v) * hh1 - z];
  const gRight = (u, z) => [cx + u * hw1, cy + (1 - u) * hh1 - z];

  const hw2 = 27;
  const hh2 = 13.5;
  const uLeft = (v, z) => [cx - v * hw2, cy + (1 - v) * hh2 - z];
  const uRight = (u, z) => [cx + u * hw2, cy + (1 - u) * hh2 - z];

  ctx.save();

  // 1. Ground shadow & ground-floor timber storefront (z = 0..17)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 31, 15.5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawIsoBox(ctx, cx, cy, hw1, hh1, 17, '#d6b489', '#c29b6c', '#9a754b', '#3b2310');

  // Dark timber base sill
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(...gLeft(1, 0.8));
  ctx.lineTo(...gLeft(0, 0.8));
  ctx.lineTo(...gRight(1, 0.8));
  ctx.stroke();

  // 2. SW glowing storefront display window & striped isometric awning
  drawPolygon(
    ctx,
    [gLeft(0.16, 4.5), gLeft(0.84, 4.5), gLeft(0.84, 13.5), gLeft(0.16, 13.5)],
    '#451a03',
    '#29170a',
    0.75
  );
  drawPolygon(
    ctx,
    [gLeft(0.19, 5.2), gLeft(0.81, 5.2), gLeft(0.81, 12.8), gLeft(0.19, 12.8)],
    '#fef3c7'
  );

  // Tiny glowing potion bottles & upright sword silhouette inside the display window
  for (const [pv, col] of [[0.28, '#ec4899'], [0.40, '#06b6d4'], [0.52, '#10b981']]) {
    const [px, py] = gLeft(pv, 6.6);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(px, py, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(px - 0.6, py - 2.3, 1.2, 1.1);
  }
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(...gLeft(0.68, 5.6));
  ctx.lineTo(...gLeft(0.68, 11.4));
  ctx.moveTo(...gLeft(0.64, 7.2));
  ctx.lineTo(...gLeft(0.72, 7.2));
  ctx.stroke();

  // Window cross muntins
  ctx.strokeStyle = 'rgba(69, 26, 3, 0.65)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(...gLeft(0.49, 5.2));
  ctx.lineTo(...gLeft(0.49, 12.8));
  ctx.stroke();

  // Projecting striped isometric market awning (6 alternating royal-blue & gold panels)
  const awnOutX = -4.5;
  const awnOutY = 2.25;
  const vStart = 0.12;
  const vEnd = 0.88;
  const panels = 6;
  for (let i = 0; i < panels; i++) {
    const va = vStart + ((vEnd - vStart) * i) / panels;
    const vb = vStart + ((vEnd - vStart) * (i + 1)) / panels;
    const topA = gLeft(va, 15);
    const topB = gLeft(vb, 15);
    const botA = gLeft(va, 11.5);
    const botB = gLeft(vb, 11.5);
    const frontA = [botA[0] + awnOutX, botA[1] + awnOutY];
    const frontB = [botB[0] + awnOutX, botB[1] + awnOutY];
    const panelCol = i % 2 === 0 ? '#1d4ed8' : '#f59e0b';
    drawPolygon(ctx, [topA, topB, frontB, frontA], panelCol, '#1e293b', 0.55);
    // Scalloped bottom valence tab
    drawPolygon(
      ctx,
      [frontA, frontB, [frontB[0], frontB[1] + 1.8], [(frontA[0] + frontB[0]) / 2, (frontA[1] + frontB[1]) / 2 + 2.3], [frontA[0], frontA[1] + 1.8]],
      i % 2 === 0 ? '#1e3a8a' : '#d97706',
      '#1e293b',
      0.45
    );
  }

  // 3. SE shop entrance, wooden barrel & leaning sword
  drawSchoolArch(ctx, gRight, 0.20, 0.58, 0, 11, 4.2, '#3b2310', '#1c1917', 0.7);
  drawSchoolArch(ctx, gRight, 0.23, 0.55, 0.4, 10.6, 3.6, '#5c2d12', '#29170a', 0.65);

  // Dark iron hinge straps & brass ring handle on shop door
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 0.9;
  for (const hz of [4, 9.2]) {
    ctx.beginPath();
    ctx.moveTo(...gRight(0.24, hz));
    ctx.lineTo(...gRight(0.42, hz));
    ctx.stroke();
  }
  const [kx, ky] = gRight(0.49, 6.4);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(kx, ky, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // Small wooden barrel beside the doorway
  const [bx, by] = gRight(0.72, 1.2);
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#29170a';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.ellipse(bx, by - 2.5, 2.7, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.ellipse(bx, by - 5.6, 2.1, 1.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(bx - 2.4, by - 3.8);
  ctx.lineTo(bx + 2.4, by - 3.8);
  ctx.moveTo(bx - 2.4, by - 1.3);
  ctx.lineTo(bx + 2.4, by - 1.3);
  ctx.stroke();

  // Leaning sword prop beside barrel
  const [swX, swY] = gRight(0.83, 0.8);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(swX, swY);
  ctx.lineTo(swX - 2.2, swY - 8.5);
  ctx.stroke();
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(swX - 3.4, swY - 6.6);
  ctx.lineTo(swX - 0.8, swY - 7.3);
  ctx.stroke();

  // 4. Overhanging Tudor upper story (z = 17..31)
  drawIsoBox(ctx, cx, cy - 17, hw2, hh2, 14, '#fef3c7', '#f5e6c8', '#dfd0ae', '#3b2310');

  // Dark oak Tudor half-timber beams & diagonal braces
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.4;
  for (const ptFn of [uLeft, uRight]) {
    // Horizontal sill & top beams
    ctx.beginPath();
    ctx.moveTo(...ptFn(0, 17.6));
    ctx.lineTo(...ptFn(1, 17.6));
    ctx.moveTo(...ptFn(0, 30.2));
    ctx.lineTo(...ptFn(1, 30.2));
    // Vertical corner & frame posts
    for (const t of [0.04, 0.34, 0.66, 0.96]) {
      ctx.moveTo(...ptFn(t, 17.5));
      ctx.lineTo(...ptFn(t, 30.4));
    }
    // Diagonal corner braces
    ctx.moveTo(...ptFn(0.04, 17.8));
    ctx.lineTo(...ptFn(0.34, 30.0));
    ctx.moveTo(...ptFn(0.96, 17.8));
    ctx.lineTo(...ptFn(0.66, 30.0));
    ctx.stroke();
  }

  // Upper-story leaded-glass casement windows
  for (const ptFn of [uLeft, uRight]) {
    drawPolygon(
      ctx,
      [ptFn(0.40, 20), ptFn(0.60, 20), ptFn(0.60, 27.5), ptFn(0.40, 27.5)],
      '#451a03',
      '#29170a',
      0.6
    );
    drawPolygon(
      ctx,
      [ptFn(0.42, 20.6), ptFn(0.58, 20.6), ptFn(0.58, 26.9), ptFn(0.42, 26.9)],
      '#fde68a'
    );
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(...ptFn(0.50, 20.6));
    ctx.lineTo(...ptFn(0.50, 26.9));
    ctx.moveTo(...ptFn(0.42, 23.7));
    ctx.lineTo(...ptFn(0.58, 23.7));
    ctx.stroke();
  }

  // 5. Hanging wrought-iron shield & sword signboard from front corner
  const cornerX = cx;
  const cornerY = cy + hh1 - 17;
  const tipX = cornerX + 5.5;
  const tipY = cornerY + 2.75;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cornerX, cornerY);
  ctx.lineTo(tipX, tipY);
  ctx.moveTo(tipX - 1.5, tipY - 0.75);
  ctx.lineTo(tipX - 1.5, tipY + 1.5);
  ctx.stroke();

  // Miniature blue-and-gold shield hanging below bracket
  const sx = tipX - 1.5;
  const sy = tipY + 2.5;
  drawPolygon(
    ctx,
    [[sx - 2.6, sy - 1.5], [sx + 2.6, sy - 1.5], [sx + 2.4, sy + 1.5], [sx, sy + 3.6], [sx - 2.4, sy + 1.5]],
    '#1d4ed8',
    '#facc15',
    0.85
  );
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 0.8);
  ctx.lineTo(sx, sy + 2.2);
  ctx.moveTo(sx - 1.2, sy + 0.3);
  ctx.lineTo(sx + 1.2, sy + 0.3);
  ctx.stroke();

  // 6. Steep royal-blue shingled pitched roof & sign
  drawPitchedRoof(ctx, cx, cy, 29, 14.5, 31, 20, '#1d4ed8', '#1e3a8a');

  // Subtle horizontal shingle-course lines across both roof slopes
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
  ctx.lineWidth = 0.75;
  const apexY = cy - 51;
  for (const t of [0.30, 0.54, 0.78]) {
    const lx = cx + (-32) * t;
    const ly = apexY + (cy - 31 - apexY) * t;
    const mx = cx;
    const my = apexY + (cy - 14.5 - apexY) * t;
    const rx = cx + 32 * t;
    const ry = apexY + (cy - 31 - apexY) * t;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(mx, my);
    ctx.lineTo(rx, ry);
    ctx.stroke();
  }
  // Subtle roof ridge highlight
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(cx, apexY);
  ctx.lineTo(cx, cy - 14.5);
  ctx.stroke();

  drawBuildingSign(ctx, cx, cy - 60, 'DND STORE', 'rgba(30,58,138,0.9)', '#fef08a');
  ctx.restore();
}

export function drawBank(ctx, cx, cy, obj) {
  const hw = 27;
  const hh = 13.5;
  const leftPt = (v, z) => [cx - v * hw, cy + (1 - v) * hh - z];
  const rightPt = (u, z) => [cx + u * hw, cy + (1 - u) * hh - z];

  ctx.save();

  // 1. Ground shadow & two-tier stepped granite stylobate
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 32, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  drawIsoBox(ctx, cx, cy, 29, 14.5, 2.5, '#94a3b8', '#64748b', '#475569', '#1e293b');
  drawIsoBox(ctx, cx, cy - 2.5, 28, 14, 2.5, '#cbd5e1', '#94a3b8', '#64748b', '#334155');
  // Entrance step risers on SE front
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(...rightPt(0.18, 1.3));
  ctx.lineTo(...rightPt(0.82, 1.3));
  ctx.moveTo(...rightPt(0.18, 3.8));
  ctx.lineTo(...rightPt(0.82, 3.8));
  ctx.stroke();

  // 2. Limestone main hall (z = 5..33)
  drawIsoBox(ctx, cx, cy - 5, hw, hh, 28, '#f1f5f9', '#e2e8f0', '#cbd5e1', '#475569');

  // Subtle horizontal ashlar stone course lines on SW face
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.25)';
  ctx.lineWidth = 0.65;
  for (const z of [10, 16, 22, 28]) {
    ctx.beginPath();
    ctx.moveTo(...leftPt(0, z));
    ctx.lineTo(...leftPt(1, z));
    ctx.stroke();
  }

  // Shaded recessed portico backdrop on SE face
  drawPolygon(
    ctx,
    [rightPt(0.10, 5), rightPt(0.90, 5), rightPt(0.90, 28), rightPt(0.10, 28)],
    '#94a3b8',
    '#475569',
    0.75
  );

  // 3. SW side banking-hall windows with iron security bars
  for (const [v0, v1] of [[0.20, 0.44], [0.58, 0.82]]) {
    drawPolygon(
      ctx,
      [leftPt(v0 - 0.025, 9.5), leftPt(v1 + 0.025, 9.5), leftPt(v1 + 0.025, 26.5), leftPt(v0 - 0.025, 26.5)],
      '#f8fafc',
      '#475569',
      0.65
    );
    drawPolygon(
      ctx,
      [leftPt(v0, 10), leftPt(v1, 10), leftPt(v1, 26), leftPt(v0, 26)],
      '#1e3a5f',
      '#0f172a',
      0.6
    );
    // Subtle diagonal glass highlight
    drawPolygon(
      ctx,
      [leftPt(v0 + 0.03, 21), leftPt(v0 + 0.12, 25), leftPt(v0 + 0.16, 25), leftPt(v0 + 0.03, 18)],
      'rgba(186, 230, 253, 0.22)'
    );
    // Wrought-iron security bars
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.85;
    for (let k = 1; k <= 2; k++) {
      const vb = v0 + ((v1 - v0) * k) / 3;
      ctx.beginPath();
      ctx.moveTo(...leftPt(vb, 10));
      ctx.lineTo(...leftPt(vb, 26));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(...leftPt(v0, 18));
    ctx.lineTo(...leftPt(v1, 18));
    ctx.stroke();
  }

  // 4. SE monumental temple portico: recessed bronze doors + 4 fluted columns
  drawPolygon(
    ctx,
    [rightPt(0.36, 5), rightPt(0.64, 5), rightPt(0.64, 21), rightPt(0.36, 21)],
    '#292524',
    '#0c0a09',
    0.75
  );
  // Gilded bronze door trim & center seam
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(...rightPt(0.38, 5.5));
  ctx.lineTo(...rightPt(0.38, 20.5));
  ctx.lineTo(...rightPt(0.62, 20.5));
  ctx.lineTo(...rightPt(0.62, 5.5));
  ctx.moveTo(...rightPt(0.50, 5.2));
  ctx.lineTo(...rightPt(0.50, 20.5));
  ctx.stroke();
  // Arched transom above bronze doors
  drawSchoolArch(ctx, rightPt, 0.36, 0.64, 21, 21.5, 4.2, '#1e3a5f', '#ca8a04', 0.7);

  // 4 fluted limestone columns standing slightly proud of the recessed wall
  for (const cu of [0.14, 0.35, 0.65, 0.86]) {
    const [bx, by] = rightPt(cu, 5);
    const colX = bx + 1.5;
    const colY = by + 0.75;
    const colTopY = colY - 23;

    // Column plinth base
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.65;
    ctx.fillRect(colX - 2.4, colY - 2, 4.8, 2);
    ctx.strokeRect(colX - 2.4, colY - 2, 4.8, 2);

    // Shaded cylindrical shaft
    const colGrad = ctx.createLinearGradient(colX - 1.8, colTopY, colX + 1.8, colTopY);
    colGrad.addColorStop(0, '#f8fafc');
    colGrad.addColorStop(0.55, '#e2e8f0');
    colGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = colGrad;
    ctx.fillRect(colX - 1.75, colTopY + 2.5, 3.5, 18.5);
    ctx.strokeRect(colX - 1.75, colTopY + 2.5, 3.5, 18.5);

    // Subtle vertical flute line
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(colX, colTopY + 3.2);
    ctx.lineTo(colX, colY - 2.6);
    ctx.stroke();

    // Flared capital
    drawPolygon(
      ctx,
      [
        [colX - 2.6, colTopY],
        [colX + 2.6, colTopY],
        [colX + 1.9, colTopY + 2.6],
        [colX - 1.9, colTopY + 2.6],
      ],
      '#f8fafc',
      '#475569',
      0.65
    );
  }

  // 5. Projecting entablature cornice & stepped roof attic
  drawIsoBox(ctx, cx, cy - 32, 29, 14.5, 4, '#f8fafc', '#e2e8f0', '#cbd5e1', '#475569');
  // Dentil shadow ticks under cornice
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.5)';
  ctx.lineWidth = 0.8;
  for (let i = 1; i <= 7; i++) {
    const t = i / 8;
    const [dx, dy] = rightPt(t, 31.8);
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.lineTo(dx, dy + 1.2);
    ctx.stroke();
  }
  drawIsoBox(ctx, cx, cy - 36, 22, 11, 3.5, '#e2e8f0', '#cbd5e1', '#94a3b8', '#475569');

  // 6. Classical triangular pediment on the SE front with 3D raking depth & gilded medallion
  const pLeft = rightPt(0.02, 36);
  const pApex = rightPt(0.50, 46);
  const pRight = rightPt(0.98, 36);

  // 3D raking roof depth behind the pediment (offset NW -7, -3.5)
  drawPolygon(
    ctx,
    [pLeft, pApex, [pApex[0] - 7, pApex[1] - 3.5], [pLeft[0] - 7, pLeft[1] - 3.5]],
    '#94a3b8',
    '#475569',
    0.75
  );
  // Crisp outer pediment triangle
  drawPolygon(ctx, [pLeft, pApex, pRight], '#f8fafc', '#475569', 0.85);
  // Recessed shaded tympanum
  drawPolygon(
    ctx,
    [rightPt(0.11, 37.1), rightPt(0.50, 44.3), rightPt(0.89, 37.1)],
    '#cbd5e1',
    '#64748b',
    0.65
  );
  // Gilded medallion emblem centered inside tympanum
  const [mx, my] = rightPt(0.50, 39.6);
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#854d0e';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.ellipse(mx, my, 2.5, 2.2, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(mx - 0.5, my - 0.5, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // 7. Sign
  drawBuildingSign(ctx, cx, cy - 58, obj === OBJ.OBANK ? 'BANK' : 'BANK BR.', 'rgba(15,23,42,0.88)', '#fef08a');
  ctx.restore();
}

function drawSchoolArch(ctx, ptFn, tMin, tMax, z0, zJamb, zArch, fill, stroke = null, lineWidth = 0.7) {
  const tMid = (tMin + tMax) / 2;
  const r = (tMax - tMin) / 2;
  ctx.beginPath();
  ctx.moveTo(...ptFn(tMin, z0));
  ctx.lineTo(...ptFn(tMin, zJamb));
  for (let i = 1; i <= 8; i++) {
    const theta = Math.PI * (1 - i / 8);
    ctx.lineTo(...ptFn(tMid + r * Math.cos(theta), zJamb + zArch * Math.sin(theta)));
  }
  ctx.lineTo(...ptFn(tMax, z0));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function drawSchool(ctx, cx, cy) {
  const hw = 27;
  const hh = 13.5;
  const leftPt = (v, z) => [cx - v * hw, cy + (1 - v) * hh - z];
  const rightPt = (u, z) => [cx + u * hw, cy + (1 - u) * hh - z];

  ctx.save();

  // 1. Ground shadow & limestone foundation plinth
  ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 31, 15.5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawIsoBox(ctx, cx, cy, 28, 14, 4, '#cbd5e1', '#94a3b8', '#64748b', '#334155');

  // 2. Red-brick main building (z = 4..32)
  drawIsoBox(ctx, cx, cy - 4, hw, hh, 28, '#7f1d1d', '#b4533c', '#8f3b2a', '#3b1610');

  // Isometric brick course mortar lines & staggered vertical joints
  ctx.strokeStyle = 'rgba(59, 22, 16, 0.35)';
  ctx.lineWidth = 0.75;
  for (let row = 0, z = 8; z <= 28; row++, z += 4) {
    ctx.beginPath();
    ctx.moveTo(...leftPt(0, z));
    ctx.lineTo(...leftPt(1, z));
    ctx.moveTo(...rightPt(0, z));
    ctx.lineTo(...rightPt(1, z));
    ctx.stroke();

    const off = (row % 2) * 0.11;
    for (let t = 0.12 + off; t < 0.94; t += 0.22) {
      ctx.beginPath();
      ctx.moveTo(...leftPt(t, z));
      ctx.lineTo(...leftPt(t, z + 4));
      ctx.moveTo(...rightPt(t, z));
      ctx.lineTo(...rightPt(t, z + 4));
      ctx.stroke();
    }
  }

  // 3. Limestone cornice / roof parapet
  drawIsoBox(ctx, cx, cy - 30, 28.5, 14.25, 3, '#e2e8f0', '#cbd5e1', '#94a3b8', '#475569');

  // 4. Isometric arched windows (SW face) & stone-framed entrance + windows (SE face)
  for (const [v0, v1] of [[0.22, 0.42], [0.60, 0.80]]) {
    drawSchoolArch(ctx, leftPt, v0 - 0.025, v1 + 0.025, 9, 18.5, 5, '#e2e8f0', '#475569', 0.65);
    drawSchoolArch(ctx, leftPt, v0, v1, 9.5, 18, 4.2, '#fcd34d', '#78350f', 0.65);
    const vMid = (v0 + v1) / 2;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(...leftPt(vMid, 9.5));
    ctx.lineTo(...leftPt(vMid, 22));
    ctx.moveTo(...leftPt(v0, 15));
    ctx.lineTo(...leftPt(v1, 15));
    ctx.stroke();
    drawPolygon(
      ctx,
      [leftPt(v0 - 0.03, 8.2), leftPt(v1 + 0.03, 8.2), leftPt(v1 + 0.03, 9.8), leftPt(v0 - 0.03, 9.8)],
      '#f1f5f9',
      '#475569',
      0.55
    );
  }

  // SE flanking arched windows
  for (const [u0, u1] of [[0.14, 0.28], [0.72, 0.86]]) {
    drawSchoolArch(ctx, rightPt, u0 - 0.02, u1 + 0.02, 12, 18.5, 3.8, '#cbd5e1', '#475569', 0.65);
    drawSchoolArch(ctx, rightPt, u0, u1, 12.4, 18, 3.2, '#fbbf24', '#78350f', 0.6);
    const uMid = (u0 + u1) / 2;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(...rightPt(uMid, 12.4));
    ctx.lineTo(...rightPt(uMid, 21));
    ctx.stroke();
    drawPolygon(
      ctx,
      [rightPt(u0 - 0.025, 11.4), rightPt(u1 + 0.025, 11.4), rightPt(u1 + 0.025, 12.8), rightPt(u0 - 0.025, 12.8)],
      '#e2e8f0',
      '#475569',
      0.55
    );
  }

  // SE stone-framed arched double entrance door
  drawSchoolArch(ctx, rightPt, 0.31, 0.69, 4, 14.5, 6.2, '#cbd5e1', '#334155', 0.75);
  drawSchoolArch(ctx, rightPt, 0.35, 0.65, 4.2, 14, 5, '#451a03', '#1c1917', 0.7);
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(...rightPt(0.5, 4.2));
  ctx.lineTo(...rightPt(0.5, 18.8));
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  for (const hu of [0.46, 0.54]) {
    const [hx, hy] = rightPt(hu, 10.5);
    ctx.beginPath();
    ctx.arc(hx, hy, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Round domed rotunda on top of the roof
  const drumBotY = cy - 33;
  const drumTopY = cy - 39;
  const rx = 16;
  const ry = 8;

  // Cylindrical limestone drum
  const drumGrad = ctx.createLinearGradient(cx - rx, drumTopY, cx + rx, drumTopY);
  drumGrad.addColorStop(0, '#e2e8f0');
  drumGrad.addColorStop(0.5, '#cbd5e1');
  drumGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = drumGrad;
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(cx - rx, drumTopY);
  ctx.lineTo(cx - rx, drumBotY);
  ctx.ellipse(cx, drumBotY, rx, ry, 0, Math.PI, 0, true);
  ctx.lineTo(cx + rx, drumTopY);
  ctx.ellipse(cx, drumTopY, rx, ry, 0, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Drum clerestory window slits
  ctx.fillStyle = '#1e293b';
  for (const frac of [0.22, 0.4, 0.6, 0.78]) {
    const theta = Math.PI * frac;
    const wx = cx - rx * Math.cos(theta);
    const wy = drumTopY + ry * Math.sin(theta) * 0.7 + 1.5;
    ctx.fillRect(wx - 0.9, wy, 1.8, 3.4);
  }

  // Drum upper cornice ring
  ctx.fillStyle = '#f1f5f9';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.ellipse(cx, drumTopY, rx + 1, ry + 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hemispherical oxidized-copper dome
  const domeH = 18;
  const domeGrad = ctx.createRadialGradient(cx - 5, drumTopY - 11, 2, cx, drumTopY - 7, 19);
  domeGrad.addColorStop(0, '#5eead4');
  domeGrad.addColorStop(0.35, '#0d9488');
  domeGrad.addColorStop(0.75, '#115e59');
  domeGrad.addColorStop(1, '#042f2e');

  ctx.fillStyle = domeGrad;
  ctx.strokeStyle = '#042f2e';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(cx, drumTopY, rx, domeH, 0, Math.PI, 0, false);
  ctx.ellipse(cx, drumTopY, rx, ry * 0.85, 0, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle curved meridian ribs across the dome
  ctx.strokeStyle = 'rgba(4, 47, 46, 0.45)';
  ctx.lineWidth = 0.75;
  for (const [endX, ctrlX] of [[-9, -7], [-3, -2], [4, 3], [10, 7]]) {
    ctx.beginPath();
    ctx.moveTo(cx, drumTopY - domeH);
    ctx.quadraticCurveTo(cx + ctrlX, drumTopY - domeH * 0.65, cx + endX, drumTopY + ry * 0.45);
    ctx.stroke();
  }

  // Stone cupola cap & golden finial spire at apex
  const apexY = drumTopY - domeH;
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.ellipse(cx, apexY, 3.5, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, apexY);
  ctx.lineTo(cx, apexY - 7);
  ctx.stroke();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(cx, apexY - 4.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(cx - 0.5, apexY - 5, 0.7, 0, Math.PI * 2);
  ctx.fill();

  // 6. Sign
  drawBuildingSign(ctx, cx, cy - 72, 'COLLEGE');
  ctx.restore();
}

export function drawTradePost(ctx, cx, cy) {
  drawIsoBox(ctx, cx, cy, 25, 12.5, 24, '#d4a373', '#a98467', '#7f5539', '#2b1d12');
  drawPitchedRoof(ctx, cx, cy, 27, 13.5, 24, 16, '#15803d', '#166534');
  drawBuildingSign(ctx, cx, cy - 48, 'TRADING');
}

export function drawLrs(ctx, cx, cy, time = 0) {
  const hw = 26;
  const hh = 13;
  const leftPt = (v, z) => [cx - v * hw, cy + (1 - v) * hh - z];
  const rightPt = (u, z) => [cx + u * hw, cy + (1 - u) * hh - z];

  ctx.save();

  // 1. Ground shadow & dark granite plinth
  ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 31, 15.5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawIsoBox(ctx, cx, cy, 28, 14, 4, '#475569', '#334155', '#1e293b', '#0f172a');

  // 2. Main granite block (z = 4..34)
  drawIsoBox(ctx, cx, cy - 4, hw, hh, 30, '#64748b', '#475569', '#334155', '#0f172a');

  // Rigid Art Deco vertical stone pilasters / fins on SW and SE faces
  for (const pv of [0.08, 0.36, 0.64, 0.92]) {
    drawPolygon(
      ctx,
      [leftPt(pv - 0.025, 4), leftPt(pv + 0.025, 4), leftPt(pv + 0.025, 33), leftPt(pv - 0.025, 33)],
      '#64748b',
      '#1e293b',
      0.6
    );
  }
  for (const pu of [0.08, 0.30, 0.70, 0.92]) {
    drawPolygon(
      ctx,
      [rightPt(pu - 0.025, 4), rightPt(pu + 0.025, 4), rightPt(pu + 0.025, 33), rightPt(pu - 0.025, 33)],
      '#475569',
      '#0f172a',
      0.6
    );
  }

  // 3. Repetitive bureaucratic office windows
  const drawOfficeWin = (ptFn, t0, t1, z0, z1, litPane) => {
    drawPolygon(ctx, [ptFn(t0, z0), ptFn(t1, z0), ptFn(t1, z1), ptFn(t0, z1)], '#0f172a');
    drawPolygon(
      ctx,
      [ptFn(t0 + 0.015, z0 + 0.6), ptFn(t1 - 0.015, z0 + 0.6), ptFn(t1 - 0.015, z1 - 0.6), ptFn(t0 + 0.015, z1 - 0.6)],
      litPane ? '#fef3c7' : '#64748b'
    );
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(...ptFn((t0 + t1) / 2, z0 + 0.5));
    ctx.lineTo(...ptFn((t0 + t1) / 2, z1 - 0.5));
    ctx.stroke();
  };

  // SW 3x3 office window grid
  const swCols = [[0.14, 0.30], [0.42, 0.58], [0.70, 0.86]];
  const swRows = [[7, 12], [15, 20], [23, 28]];
  for (let r = 0; r < swRows.length; r++) {
    for (let c = 0; c < swCols.length; c++) {
      const lit = (r === 1 && c === 0) || (r === 2 && c === 1) || (r === 0 && c === 2);
      drawOfficeWin(leftPt, swCols[c][0], swCols[c][1], swRows[r][0], swRows[r][1], lit);
    }
  }

  // SE upper flanking windows & upper-center ledger-room window
  for (const [u0, u1] of [[0.13, 0.25], [0.75, 0.87]]) {
    drawOfficeWin(rightPt, u0, u1, 16, 21, u0 > 0.5);
    drawOfficeWin(rightPt, u0, u1, 24, 29, u0 < 0.5);
  }
  drawOfficeWin(rightPt, 0.38, 0.62, 25, 29.5, true);

  // 4. Stern recessed iron entrance & official tax seal
  drawPolygon(
    ctx,
    [rightPt(0.34, 4), rightPt(0.66, 4), rightPt(0.66, 20), rightPt(0.34, 20)],
    '#0f172a',
    '#1e293b',
    0.75
  );
  drawPolygon(
    ctx,
    [rightPt(0.37, 4.3), rightPt(0.63, 4.3), rightPt(0.63, 19), rightPt(0.37, 19)],
    '#1e293b',
    '#020617',
    0.6
  );
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(...rightPt(0.50, 4.3));
  ctx.lineTo(...rightPt(0.50, 19));
  ctx.stroke();
  // Iron studs / handles
  ctx.fillStyle = '#94a3b8';
  for (const su of [0.46, 0.54]) {
    const [sx, sy] = rightPt(su, 11);
    ctx.beginPath();
    ctx.arc(sx, sy, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Heavy granite lintel & crimson-bronze official tax seal
  drawPolygon(
    ctx,
    [rightPt(0.31, 19.5), rightPt(0.69, 19.5), rightPt(0.69, 22.5), rightPt(0.31, 22.5)],
    '#475569',
    '#0f172a',
    0.7
  );
  const [ex, ey] = rightPt(0.50, 21.8);
  ctx.fillStyle = '#991b1b';
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.ellipse(ex, ey, 2.8, 2.3, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Tiny bronze scales beam on seal
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(ex - 1.5, ey + 0.5);
  ctx.lineTo(ex + 1.5, ey - 0.5);
  ctx.moveTo(ex, ey - 1.1);
  ctx.lineTo(ex, ey + 1.1);
  ctx.stroke();

  // 5. Art Deco stepped setback crown
  drawIsoBox(ctx, cx, cy - 33, 27.5, 13.75, 2.5, '#64748b', '#475569', '#334155', '#0f172a');
  drawIsoBox(ctx, cx, cy - 35.5, 18, 9, 7, '#64748b', '#475569', '#334155', '#0f172a');
  // Vertical fluting lines on setback penthouse
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 0.7;
  for (const f of [-12, -6, 6, 12]) {
    const fy = cy - 35.5 + (18 - Math.abs(f)) * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx + f, fy);
    ctx.lineTo(cx + f, fy - 7);
    ctx.stroke();
  }
  drawIsoBox(ctx, cx, cy - 42.5, 13, 6.5, 2.5, '#94a3b8', '#475569', '#334155', '#0f172a');

  // 6. Rooftop flagpole & gently waving bureaucratic pennant
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 45);
  ctx.lineTo(cx, cy - 63);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(cx, cy - 63.5, 1.3, 0, Math.PI * 2);
  ctx.fill();

  const wave = Math.sin(time * 4) * 1.4;
  drawPolygon(
    ctx,
    [
      [cx, cy - 62],
      [cx + 10, cy - 60.5 + wave],
      [cx + 12, cy - 58 + wave * 0.7],
      [cx + 10, cy - 55.5 + wave],
      [cx, cy - 56],
    ],
    '#991b1b',
    '#450a0a',
    0.6
  );
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx + 3, cy - 59.5 + wave * 0.35, 3, 1.4);

  // 7. Sign
  drawBuildingSign(ctx, cx, cy - 70, 'LRS TAX', 'rgba(30,41,59,0.92)', '#fca5a5');
  ctx.restore();
}

export function drawPad(ctx, cx, cy) {
  drawIsoBox(ctx, cx, cy, 24, 12, 24, '#a21caf', '#701a75', '#4a044e', '#1e1b4b');
  drawPitchedRoof(ctx, cx, cy, 26, 13, 24, 16, '#ec4899', '#be185d');
  drawBuildingSign(ctx, cx, cy - 48, "MCDOPE'S");
}

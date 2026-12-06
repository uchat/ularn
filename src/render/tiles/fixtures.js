import { drawIsoDiamond, drawIsoBox, drawBuildingSign, drawPolygon } from '../primitives.js';
import { OBJ } from '../../engine/constants.js';

export function drawStairsDown(ctx, cx, cy) {
  const isoPt = (u, v, z) => [cx + (u - v) * 21, cy + (u + v) * 10.5 - z];

  ctx.save();

  // Outer stone coping border framing the floor opening
  drawIsoDiamond(ctx, cx, cy, 24, 12, '#475569', '#1e293b', 1.1);

  // Inner stairwell opening path (used for background fill and clipping)
  const traceOpening = () => {
    ctx.beginPath();
    ctx.moveTo(...isoPt(-0.5, -0.5, 0));
    ctx.lineTo(...isoPt(0.5, -0.5, 0));
    ctx.lineTo(...isoPt(0.5, 0.5, 0));
    ctx.lineTo(...isoPt(-0.5, 0.5, 0));
    ctx.closePath();
  };

  traceOpening();
  ctx.fillStyle = '#020617';
  ctx.fill();

  ctx.save();
  traceOpening();
  ctx.clip();

  // Recessed NE side wall (v = -0.5) visible beside the descending steps
  drawPolygon(
    ctx,
    [isoPt(-0.5, -0.5, 0), isoPt(0.5, -0.5, 0), isoPt(0.5, -0.5, -16), isoPt(-0.5, -0.5, -16)],
    '#3b4759',
    '#0f172a',
    0.6
  );
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 0.65;
  for (const cz of [-4, -8, -12]) {
    ctx.beginPath();
    ctx.moveTo(...isoPt(-0.5, -0.5, cz));
    ctx.lineTo(...isoPt(0.5, -0.5, cz));
    ctx.stroke();
  }

  // 5 descending isometric stone steps (treads + front risers)
  const treadColors = ['#94a3b8', '#78869a', '#5f6c80', '#455166', '#2c3647'];
  const riserColors = ['#475569', '#384457', '#293445', '#1b2433', '#0f172a'];
  for (let i = 0; i < 5; i++) {
    const u0 = -0.5 + i * 0.2;
    const u1 = u0 + 0.2;
    const zTop = -i * 2.6;
    const zBot = -(i + 1) * 2.6;

    // Step tread
    drawPolygon(
      ctx,
      [isoPt(u0, -0.5, zTop), isoPt(u1, -0.5, zTop), isoPt(u1, 0.5, zTop), isoPt(u0, 0.5, zTop)],
      treadColors[i],
      'rgba(15, 23, 42, 0.6)',
      0.6
    );
    // Front riser
    drawPolygon(
      ctx,
      [isoPt(u1, -0.5, zTop), isoPt(u1, 0.5, zTop), isoPt(u1, 0.5, zBot), isoPt(u1, -0.5, zBot)],
      riserColors[i],
      'rgba(2, 6, 23, 0.7)',
      0.55
    );
  }

  ctx.restore();

  // Crisp inner stairwell rim & highlighted front floor lip
  traceOpening();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(...isoPt(0.5, -0.5, 0));
  ctx.lineTo(...isoPt(0.5, 0.5, 0));
  ctx.lineTo(...isoPt(-0.5, 0.5, 0));
  ctx.stroke();

  drawBuildingSign(ctx, cx, cy - 22, 'DOWN ▼', 'rgba(15,23,42,0.75)', '#93c5fd');
  ctx.restore();
}

export function drawStairsUp(ctx, cx, cy) {
  const isoPt = (u, v, z) => [cx + (u - v) * 21, cy + (u + v) * 10.5 - z];

  ctx.save();

  // Soft ground shadow & matching 24x12 stone base curb
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 25, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawIsoDiamond(ctx, cx, cy, 24, 12, '#3b4759', '#1e293b', 1.1);

  // Subtle low stone side curb along back-right (NE) edge
  drawPolygon(
    ctx,
    [isoPt(-0.5, -0.55, 0), isoPt(0.5, -0.55, 0), isoPt(0.5, -0.5, 2.2), isoPt(-0.5, -0.5, 2.2)],
    '#475569',
    '#1e293b',
    0.6
  );

  // 5 ascending isometric stone steps drawn back-to-front (i = 4 highest -> i = 0 lowest)
  const treadColors = ['#5f6c80', '#78869a', '#94a3b8', '#b0bccb', '#cbd5e1'];
  const riserColors = ['#293445', '#384457', '#475569', '#5a687c', '#6e7c91'];
  const sideColors = ['#3b4759', '#435064', '#4b586e', '#536178', '#5c6a82'];

  for (let i = 4; i >= 0; i--) {
    const u0 = 0.3 - i * 0.2;
    const u1 = u0 + 0.2;
    const zTop = (i + 1) * 3.2;

    // SW stepped side cheek (v = 0.5)
    drawPolygon(
      ctx,
      [isoPt(u0, 0.5, 0), isoPt(u1, 0.5, 0), isoPt(u1, 0.5, zTop), isoPt(u0, 0.5, zTop)],
      sideColors[i],
      '#1e293b',
      0.65
    );
    // Front riser (u = u1)
    drawPolygon(
      ctx,
      [isoPt(u1, -0.5, 0), isoPt(u1, 0.5, 0), isoPt(u1, 0.5, zTop), isoPt(u1, -0.5, zTop)],
      riserColors[i],
      '#1e293b',
      0.65
    );
    // Top tread (z = zTop), brightening toward the upper floor
    drawPolygon(
      ctx,
      [isoPt(u0, -0.5, zTop), isoPt(u1, -0.5, zTop), isoPt(u1, 0.5, zTop), isoPt(u0, 0.5, zTop)],
      treadColors[i],
      '#1e293b',
      0.65
    );
  }

  // Faint highlight along top landing edge connecting to upper floor
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(...isoPt(-0.5, -0.5, 16));
  ctx.lineTo(...isoPt(-0.5, 0.5, 16));
  ctx.stroke();

  drawBuildingSign(ctx, cx, cy - 28, 'UP ▲', 'rgba(15,23,42,0.75)', '#86efac');
  ctx.restore();
}

export function drawElevator(ctx, cx, cy, obj) {
  const isUp = obj === OBJ.OELEVATORUP;
  const platY = isUp ? cy - 2 : cy + 1;
  const topY = platY - 3.5;
  const yokeY = isUp ? cy - 26 : cy - 22;

  ctx.save();

  // Dark stone-rimmed shaft opening
  drawIsoDiamond(ctx, cx, cy, 22, 11, '#090d16', '#475569', 1.4);

  // Back hoist ropes rising from north corner before platform
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(cx, topY - 7);
  ctx.lineTo(cx, yokeY);
  ctx.stroke();

  // Thin planked wooden platform
  drawIsoBox(ctx, cx, platY, 16, 8, 3.5, '#a16207', '#78350f', '#451a03', '#1c1917');

  // Isometric plank seams & iron corner brackets on deck
  ctx.strokeStyle = 'rgba(28, 25, 23, 0.55)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  for (const t of [-0.5, 0, 0.5]) {
    ctx.moveTo(cx - 8 + t * 8, topY - 4 - t * 4);
    ctx.lineTo(cx + 8 + t * 8, topY + 4 - t * 4);
  }
  ctx.stroke();

  ctx.fillStyle = '#334155';
  for (const [bx, by] of [[cx - 14, topY], [cx + 14, topY], [cx, topY - 6.8], [cx, topY + 6.8]]) {
    ctx.fillRect(bx - 1.2, by - 1.2, 2.4, 2.4);
  }

  // Front/side hoist ropes up to iron pulley yoke
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(cx - 14, topY);
  ctx.lineTo(cx - 6, yokeY);
  ctx.moveTo(cx + 14, topY);
  ctx.lineTo(cx + 6, yokeY);
  ctx.moveTo(cx, topY + 6.8);
  ctx.lineTo(cx, yokeY);
  ctx.stroke();

  // Iron pulley yoke crossbar & central pulley ring
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 7, yokeY);
  ctx.lineTo(cx + 7, yokeY);
  ctx.moveTo(cx, yokeY);
  ctx.lineTo(cx, yokeY - 4);
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(cx, yokeY, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawBuildingSign(
    ctx,
    cx,
    cy - 30,
    isUp ? 'ELEV ▲' : 'ELEV ▼',
    isUp ? 'rgba(20,83,45,0.88)' : 'rgba(66,32,6,0.9)',
    isUp ? '#86efac' : '#fde047'
  );
  ctx.restore();
}

export function drawAltar(ctx, cx, cy, time) {
  ctx.save();

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 23, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stepped weathered limestone/marble altar table
  drawIsoBox(ctx, cx, cy, 21, 10.5, 2.5, '#a6aeb8', '#7e8794', '#58606d', '#334155');
  drawIsoBox(ctx, cx, cy - 2.5, 15, 7.5, 9, '#9ba4b0', '#7e8794', '#58606d', '#334155');
  drawIsoBox(ctx, cx, cy - 11.5, 19, 9.5, 3, '#b0b8c2', '#8b95a3', '#64748b', '#334155');

  // Draped crimson-and-gold altar cloth across tabletop & down the front-right edge
  const topPt = (u, v) => [cx + (u - v) * 19, cy - 14.5 + (u + v) * 9.5];
  const clothA = topPt(-0.5, -0.24);
  const clothB = topPt(0.5, -0.24);
  const clothC = topPt(0.5, 0.24);
  const clothD = topPt(-0.5, 0.24);
  drawPolygon(ctx, [clothA, clothB, clothC, clothD], '#991b1b', '#eab308', 0.75);
  drawPolygon(
    ctx,
    [clothB, clothC, [clothC[0], clothC[1] + 6.5], [clothB[0], clothB[1] + 6.5]],
    '#7f1d1d',
    '#450a0a',
    0.6
  );
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(clothB[0], clothB[1] + 5.7);
  ctx.lineTo(clothC[0], clothC[1] + 5.7);
  ctx.stroke();

  // Gilded offering chalice centered on the tabletop
  const chY = cy - 14.5;
  ctx.fillStyle = '#ca8a04';
  ctx.beginPath();
  ctx.ellipse(cx, chY, 2.4, 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#854d0e';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(cx, chY);
  ctx.lineTo(cx, chY - 2.6);
  ctx.stroke();
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#854d0e';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(cx - 2.5, chY - 5.2);
  ctx.lineTo(cx + 2.5, chY - 5.2);
  ctx.lineTo(cx + 1.2, chY - 2.4);
  ctx.lineTo(cx - 1.2, chY - 2.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.ellipse(cx, chY - 5.2, 2.3, 0.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Two slim ivory taper candles with brass holders, teardrop flames & warm halos
  for (const [ox, phase] of [[-9, 0], [9, 1.9]]) {
    const cX = cx + ox;
    const cY = cy - 14.5;
    const flk = Math.sin(time * 9 + phase) * 0.45;

    const halo = ctx.createRadialGradient(cX, cY - 9, 0.8, cX, cY - 9, 9 + flk);
    halo.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
    halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cX, cY - 9, 9 + flk, 0, Math.PI * 2);
    ctx.fill();

    // Brass holder
    ctx.fillStyle = '#ca8a04';
    ctx.beginPath();
    ctx.ellipse(cX, cY, 2.1, 1.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Slim ivory candle stick
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 0.55;
    ctx.fillRect(cX - 1, cY - 6.8, 2, 6.5);
    ctx.strokeRect(cX - 1, cY - 6.8, 2, 6.5);

    // Teardrop flame
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(cX, cY - 10.6 - flk * 0.5);
    ctx.quadraticCurveTo(cX + 1.8, cY - 8.2, cX, cY - 7.1);
    ctx.quadraticCurveTo(cX - 1.8, cY - 8.2, cX, cY - 10.6 - flk * 0.5);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cX, cY - 8.2, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawFountain(ctx, cx, cy, obj, time) {
  const alive = obj === OBJ.OFOUNTAIN;
  const rx = 20;
  const ry = 10;
  const basinBotY = cy;
  const basinTopY = cy - 7;

  ctx.save();

  // 1. Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Circular carved-stone lower basin
  const stoneGrad = ctx.createLinearGradient(cx - rx, basinTopY, cx + rx, basinTopY);
  stoneGrad.addColorStop(0, '#a6aeb8');
  stoneGrad.addColorStop(0.55, '#7e8794');
  stoneGrad.addColorStop(1, '#525a66');
  ctx.fillStyle = stoneGrad;
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(cx - rx, basinTopY);
  ctx.lineTo(cx - rx, basinBotY);
  ctx.ellipse(cx, basinBotY, rx, ry, 0, Math.PI, 0, true);
  ctx.lineTo(cx + rx, basinTopY);
  ctx.ellipse(cx, basinTopY, rx, ry, 0, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top stone coping rim
  ctx.fillStyle = '#b0b8c2';
  ctx.beginPath();
  ctx.ellipse(cx, basinTopY, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 3. Recessed water pool (or dry cracked basin when ODEADFOUNTAIN)
  if (alive) {
    const waterGrad = ctx.createRadialGradient(cx, basinTopY, 2, cx, basinTopY, 16);
    waterGrad.addColorStop(0, '#38bdf8');
    waterGrad.addColorStop(0.55, '#0284c7');
    waterGrad.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = waterGrad;
  } else {
    const dryGrad = ctx.createRadialGradient(cx, basinTopY, 2, cx, basinTopY, 16);
    dryGrad.addColorStop(0, '#334155');
    dryGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = dryGrad;
  }
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.ellipse(cx, basinTopY, 16, 7.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (alive) {
    // Expanding concentric water ripple rings
    for (let i = 0; i < 2; i++) {
      const p = (time * 0.7 + i * 0.5) % 1;
      const rr = 4 + p * 10.5;
      ctx.strokeStyle = `rgba(186, 230, 253, ${((1 - p) * 0.55).toFixed(2)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.ellipse(cx, basinTopY, rr, rr * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Dry hairline cracks in dead fountain basin
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(cx - 10, basinTopY - 2);
    ctx.lineTo(cx - 3, basinTopY + 1);
    ctx.lineTo(cx + 6, basinTopY + 4);
    ctx.moveTo(cx + 9, basinTopY - 3);
    ctx.lineTo(cx + 2, basinTopY);
    ctx.stroke();
  }

  // 4. Central tapered stone pedestal & upper saucer bowl
  const bowlY = cy - 17;
  ctx.fillStyle = stoneGrad;
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(cx - 3.6, basinTopY + 1);
  ctx.lineTo(cx - 2.3, bowlY + 2);
  ctx.lineTo(cx + 2.3, bowlY + 2);
  ctx.lineTo(cx + 3.6, basinTopY + 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Upper saucer bowl outer rim & water surface
  ctx.fillStyle = '#9ba4b0';
  ctx.beginPath();
  ctx.ellipse(cx, bowlY + 1.5, 8.2, 4.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#b0b8c2';
  ctx.beginPath();
  ctx.ellipse(cx, bowlY, 8.2, 4.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = alive ? '#0284c7' : '#334155';
  ctx.beginPath();
  ctx.ellipse(cx, bowlY, 6.2, 3.0, 0, 0, Math.PI * 2);
  ctx.fill();

  // Small sculpted central spout finial
  ctx.fillStyle = '#7e8794';
  ctx.beginPath();
  ctx.moveTo(cx - 1.8, bowlY);
  ctx.lineTo(cx, bowlY - 3.6);
  ctx.lineTo(cx + 1.8, bowlY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 5. Animated bubbling plume, cascading arcs & splash droplets
  if (alive) {
    const plumeH = 5.5 + Math.sin(time * 7) * 1.5;
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx, bowlY - 3.2);
    ctx.lineTo(cx, bowlY - 3.2 - plumeH);
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(cx, bowlY - 3.5 - plumeH, 2.2, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4 curved water arcs spilling from upper bowl into lower pool
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
    ctx.lineWidth = 1.05;
    for (const [sx, sy, ctrlX, ctrlY, ex, ey] of [
      [-6.5, bowlY + 0.5, -10.5, bowlY + 1.5, -11.5, basinTopY + 1.2],
      [6.5, bowlY + 0.5, 10.5, bowlY + 1.5, 11.5, basinTopY + 1.2],
      [-2.5, bowlY + 2.8, -5.0, bowlY + 5.0, -5.5, basinTopY + 4.5],
      [2.5, bowlY + 2.8, 5.0, bowlY + 5.0, 5.5, basinTopY + 4.5],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx, sy);
      ctx.quadraticCurveTo(cx + ctrlX, ctrlY, cx + ex, ey);
      ctx.stroke();
    }

    // 4 staggered droplets / bubbles
    ctx.fillStyle = '#e0f2fe';
    for (let i = 0; i < 4; i++) {
      const p = (time * 1.6 + i * 0.25) % 1;
      const dx = (i % 2 === 0 ? -1 : 1) * (2.5 + (i >> 1) * 3.5);
      const dy = bowlY - 4 - Math.sin(p * Math.PI) * 5.5;
      const r = 1.1 * (1 - p * 0.35);
      ctx.beginPath();
      ctx.arc(cx + dx * (0.6 + p * 0.7), dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawThrone(ctx, cx, cy, obj) {
  const jeweled = obj !== OBJ.ODEADTHRONE;
  const top = jeweled ? '#eab308' : '#94a3b8';
  const left = jeweled ? '#ca8a04' : '#64748b';
  const right = jeweled ? '#854d0e' : '#475569';
  const stroke = jeweled ? '#422006' : '#1e293b';
  const velvetTop = jeweled ? '#7e22ce' : '#475569';
  const velvetFront = jeweled ? '#6b21a8' : '#334155';
  const velvetSide = jeweled ? '#581c87' : '#1e293b';

  const isoPt = (u, v, z) => [cx + (u - v) * 20, cy + (u + v) * 10 - z];
  const drawThroneBox = (u0, u1, v0, v1, z0, z1, tCol, lCol, rCol, sCol = stroke) => {
    // SW (+v) face
    drawPolygon(ctx, [isoPt(u0, v1, z0), isoPt(u1, v1, z0), isoPt(u1, v1, z1), isoPt(u0, v1, z1)], lCol, sCol, 0.75);
    // SE (+u) face
    drawPolygon(ctx, [isoPt(u1, v0, z0), isoPt(u1, v1, z0), isoPt(u1, v1, z1), isoPt(u1, v0, z1)], rCol, sCol, 0.75);
    // Top (+z) face
    drawPolygon(ctx, [isoPt(u0, v0, z1), isoPt(u1, v0, z1), isoPt(u1, v1, z1), isoPt(u0, v1, z1)], tCol, sCol, 0.75);
  };

  ctx.save();

  // 1. Soft ground shadow & stepped dais
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 21, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawIsoBox(ctx, cx, cy, 19, 9.5, 2.5, jeweled ? '#b0b8c2' : '#94a3b8', jeweled ? '#7e8794' : '#64748b', jeweled ? '#58606d' : '#475569', stroke);

  // 2. High crowned backrest (u = -0.54..-0.32, v = -0.50..0.50, z = 2.5..30)
  drawThroneBox(-0.54, -0.32, -0.50, 0.50, 2.5, 30, top, left, right);

  // Pointed royal crown pediment above backrest with 3D thickness
  drawPolygon(
    ctx,
    [isoPt(-0.54, -0.32, 30), isoPt(-0.54, 0, 36), isoPt(-0.32, 0, 36), isoPt(-0.32, -0.32, 30)],
    top,
    stroke,
    0.75
  );
  drawPolygon(
    ctx,
    [isoPt(-0.32, -0.32, 30), isoPt(-0.32, 0, 36), isoPt(-0.32, 0.32, 30)],
    right,
    stroke,
    0.75
  );
  // Corner spire finials
  for (const fv of [-0.46, 0.46]) {
    const [fx, fy] = isoPt(-0.43, fv, 30);
    ctx.fillStyle = top;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(fx - 1.6, fy);
    ctx.lineTo(fx, fy - 4.2);
    ctx.lineTo(fx + 1.6, fy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Inset royal-purple velvet backrest panel on front face (u = -0.32)
  drawPolygon(
    ctx,
    [isoPt(-0.315, -0.34, 12), isoPt(-0.315, 0.34, 12), isoPt(-0.315, 0.34, 27), isoPt(-0.315, -0.34, 27)],
    velvetFront,
    stroke,
    0.65
  );

  // 3. Far armrest (v = -0.50..-0.34)
  drawThroneBox(-0.32, 0.42, -0.50, -0.34, 2.5, 15.5, top, left, right);

  // 4. Seat base & plush velvet cushion (v = -0.34..0.34)
  drawThroneBox(-0.32, 0.44, -0.34, 0.34, 2.5, 10, top, left, right);
  drawThroneBox(-0.30, 0.42, -0.34, 0.34, 10, 12.2, velvetTop, velvetSide, velvetFront);

  // 5. Near armrest (v = 0.34..0.50)
  drawThroneBox(-0.32, 0.42, 0.34, 0.50, 2.5, 15.5, top, left, right);

  // 6. Inlaid jewels (or empty sockets when ODEADTHRONE)
  const drawGem = (u, v, z, col, r = 1.8) => {
    const [gx, gy] = isoPt(u, v, z);
    ctx.fillStyle = jeweled ? col : '#1e293b';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (jeweled) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(gx - r * 0.32, gy - r * 0.32, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawGem(-0.31, 0, 31.2, '#ef4444', 2.1); // Crown Ruby
  drawGem(-0.31, -0.26, 27.2, '#38bdf8', 1.6); // Left Sapphire
  drawGem(-0.31, 0.26, 27.2, '#10b981', 1.6); // Right Emerald
  drawGem(0.43, -0.42, 13.0, '#ef4444', 1.3); // Far armrest stud
  drawGem(0.43, 0.42, 13.0, '#38bdf8', 1.3); // Near armrest stud

  ctx.restore();
}

export function drawStatue(ctx, cx, cy) {
  ctx.save();
  const stroke = '#334155';

  // 1. Soft ground shadow & 2-tier stepped marble pedestal
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  drawIsoBox(ctx, cx, cy, 14.5, 7.25, 3, '#a6aeb8', '#7e8794', '#58606d', stroke);
  drawIsoBox(ctx, cx, cy - 3, 10.5, 5.25, 7.5, '#b8c1cc', '#8893a2', '#5e6877', stroke);

  // Subtle carved front plaque line on the plinth
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(cx - 7.5, cy - 4.2);
  ctx.lineTo(cx - 2.2, cy - 1.6);
  ctx.stroke();

  // 2. Flowing Hero's Cape sweeping out to the left behind the figure
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(cx - 3.5, cy - 28);
  ctx.quadraticCurveTo(cx - 10.5, cy - 22, cx - 12.5, cy - 12.5);
  ctx.quadraticCurveTo(cx - 7.5, cy - 11, cx - 2, cy - 12);
  ctx.lineTo(cx - 1.5, cy - 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle lit outer cape fold
  ctx.strokeStyle = '#8b96a5';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(cx - 4.8, cy - 25.5);
  ctx.quadraticCurveTo(cx - 9.2, cy - 20, cx - 10.6, cy - 13.5);
  ctx.stroke();

  // 3. Standing heroic legs & boots resting on plinth top (y = cy - 10.5)
  drawPolygon(
    ctx,
    [[cx - 3.6, cy - 18], [cx - 0.8, cy - 18], [cx - 1.4, cy - 10.5], [cx - 4.2, cy - 10.5]],
    '#94a3b8',
    stroke,
    0.8,
  );
  drawPolygon(
    ctx,
    [[cx + 0.6, cy - 18], [cx + 3.4, cy - 18], [cx + 4.1, cy - 10.5], [cx + 1.3, cy - 10.5]],
    '#7e8a9a',
    stroke,
    0.8,
  );

  // 4. Left arm bent cleanly to hip
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 3.6, cy - 27.5);
  ctx.lineTo(cx - 6.8, cy - 23.2);
  ctx.lineTo(cx - 4.0, cy - 19.6);
  ctx.stroke();

  ctx.strokeStyle = '#a6aeb8';
  ctx.lineWidth = 1.65;
  ctx.stroke();

  // 5. Hero's Tunic / Torso & coat-tail flare
  drawPolygon(
    ctx,
    [
      [cx - 4.2, cy - 28.5],
      [cx + 4.2, cy - 28.5],
      [cx + 3.2, cy - 21],
      [cx + 4.4, cy - 16.5],
      [cx - 4.4, cy - 16.5],
      [cx - 3.2, cy - 21],
    ],
    '#b8c1cc',
    stroke,
    0.85,
  );

  // Waist belt & diagonal chest strap
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(cx - 3.2, cy - 20.8);
  ctx.lineTo(cx + 3.2, cy - 20.8);
  ctx.moveTo(cx - 3.3, cy - 27.5);
  ctx.lineTo(cx + 2.8, cy - 21.2);
  ctx.stroke();

  // Rounded cape collar / shoulder mantle
  drawPolygon(
    ctx,
    [[cx - 5.2, cy - 28.5], [cx, cy - 29.8], [cx + 5.2, cy - 28.5], [cx + 3.6, cy - 26], [cx - 3.6, cy - 26]],
    '#cbd5e1',
    stroke,
    0.8,
  );

  // 6. Right arm raising the Hero's Sword aloft
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.9;
  ctx.beginPath();
  ctx.moveTo(cx + 3.8, cy - 27.5);
  ctx.lineTo(cx + 7.2, cy - 29.5);
  ctx.lineTo(cx + 8.5, cy - 33);
  ctx.stroke();

  ctx.strokeStyle = '#b8c1cc';
  ctx.lineWidth = 1.65;
  ctx.stroke();

  // Hero's Sword: hilt, winged crossguard & tapered marble broadsword blade
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx + 7.9, cy - 31.3);
  ctx.lineTo(cx + 9.0, cy - 34.4);
  ctx.stroke();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.0;
  ctx.stroke();

  // Winged crossguard perpendicular to shaft
  drawPolygon(
    ctx,
    [[cx + 6.4, cy - 34.6], [cx + 9.0, cy - 33.8], [cx + 11.7, cy - 33.7], [cx + 9.2, cy - 34.9]],
    '#cbd5e1',
    stroke,
    0.75,
  );

  // Straight tapered blade extending up-right to (cx + 12.5, cy - 45.5)
  drawPolygon(
    ctx,
    [[cx + 8.0, cy - 34.6], [cx + 9.0, cy - 34.3], [cx + 12.5, cy - 45.5]],
    '#cbd5e1',
    stroke,
    0.75,
  );
  drawPolygon(
    ctx,
    [[cx + 9.0, cy - 34.3], [cx + 10.0, cy - 34.0], [cx + 12.5, cy - 45.5]],
    '#94a3b8',
    stroke,
    0.75,
  );

  // 7. Sculpted marble head & Himmel's swept hair
  ctx.fillStyle = '#b8c1cc';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.arc(cx, cy - 33.5, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Swept hero hair cap with parted bangs & crown tuft
  drawPolygon(
    ctx,
    [
      [cx - 4.4, cy - 32.8],
      [cx - 4.7, cy - 35.6],
      [cx - 2.6, cy - 38.0],
      [cx - 0.5, cy - 38.5],
      [cx + 2.4, cy - 38.0],
      [cx + 4.7, cy - 35.6],
      [cx + 4.3, cy - 32.8],
      [cx + 2.8, cy - 34.8],
      [cx + 0.8, cy - 33.6],
      [cx - 0.3, cy - 35.0],
      [cx - 2.2, cy - 33.6],
    ],
    '#94a3b8',
    stroke,
    0.8,
  );

  ctx.restore();
}

export function drawMirror(ctx, cx, cy) {
  ctx.save();

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark-wood splayed stand feet & twin upright posts
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy + 2);
  ctx.lineTo(cx - 7, cy - 1);
  ctx.lineTo(cx - 7, cy - 17);
  ctx.moveTo(cx + 8, cy + 2);
  ctx.lineTo(cx + 7, cy - 1);
  ctx.lineTo(cx + 7, cy - 17);
  ctx.moveTo(cx - 7, cy - 2);
  ctx.lineTo(cx + 7, cy - 2);
  ctx.stroke();

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Slim tarnished-brass oval frame & top finial dot
  const my = cy - 17;
  ctx.fillStyle = '#ca8a04';
  ctx.strokeStyle = '#422006';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(cx, my, 8.5, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(cx, my - 13.8, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Silvered glass oval with diagonal reflection streaks
  const glassGrad = ctx.createLinearGradient(cx - 6, my - 10, cx + 6, my + 10);
  glassGrad.addColorStop(0, '#e2e8f0');
  glassGrad.addColorStop(0.5, '#94a3b8');
  glassGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.ellipse(cx, my, 6.2, 10.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 6, my - 2);
  ctx.lineTo(cx + 3, my - 11);
  ctx.moveTo(cx - 4, my + 5);
  ctx.lineTo(cx + 6, my - 5);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function drawChest(ctx, cx, cy) {
  const isoPt = (u, v, z) => [cx + (u - v) * 18, cy + (u + v) * 9 - z];
  const uHalf = 0.36;
  const vHalf = 0.58;
  const baseH = 8;
  const archR = 5.5;
  const lidPt = (theta, v) => isoPt(-uHalf * Math.cos(theta), v, baseH + archR * Math.sin(theta));

  ctx.save();

  // 1. Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 19, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Rectangular oak base (SW side face + SE front face)
  drawPolygon(
    ctx,
    [isoPt(-uHalf, vHalf, 0), isoPt(uHalf, vHalf, 0), isoPt(uHalf, vHalf, baseH), isoPt(-uHalf, vHalf, baseH)],
    '#92400e',
    '#29170a',
    0.8
  );
  drawPolygon(
    ctx,
    [isoPt(uHalf, -vHalf, 0), isoPt(uHalf, vHalf, 0), isoPt(uHalf, vHalf, baseH), isoPt(uHalf, -vHalf, baseH)],
    '#78350f',
    '#29170a',
    0.8
  );

  // Subtle horizontal wood plank seam on base
  ctx.strokeStyle = 'rgba(41, 23, 10, 0.45)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(...isoPt(-uHalf, vHalf, 4));
  ctx.lineTo(...isoPt(uHalf, vHalf, 4));
  ctx.lineTo(...isoPt(uHalf, -vHalf, 4));
  ctx.stroke();

  // 3. Curved barrel-vaulted oak lid (back-to-front plank strips + SW arched end cap)
  const lidSteps = 8;
  const stripColors = ['#78350f', '#92400e', '#b45309', '#c25e0c', '#b45309', '#9a4810', '#853c0c', '#78350f'];
  for (let i = 0; i < lidSteps; i++) {
    const t0 = (Math.PI * i) / lidSteps;
    const t1 = (Math.PI * (i + 1)) / lidSteps;
    drawPolygon(
      ctx,
      [lidPt(t0, -vHalf), lidPt(t1, -vHalf), lidPt(t1, vHalf), lidPt(t0, vHalf)],
      stripColors[i],
      'rgba(41, 23, 10, 0.32)',
      0.55
    );
  }

  // SW arched end cap of lid
  ctx.beginPath();
  ctx.moveTo(...lidPt(0, vHalf));
  for (let i = 1; i <= lidSteps; i++) {
    ctx.lineTo(...lidPt((Math.PI * i) / lidSteps, vHalf));
  }
  ctx.closePath();
  ctx.fillStyle = '#92400e';
  ctx.fill();
  ctx.strokeStyle = '#29170a';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Crisp dark lid-seam line at z = baseH
  ctx.strokeStyle = '#1c0f06';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(...isoPt(-uHalf, vHalf, baseH));
  ctx.lineTo(...isoPt(uHalf, vHalf, baseH));
  ctx.lineTo(...isoPt(uHalf, -vHalf, baseH));
  ctx.stroke();

  // 4. Dark-iron reinforcement bands curving over the lid & down the front face
  for (const [bv0, bv1] of [[-0.40, -0.29], [0.29, 0.40]]) {
    // Band over curved barrel lid
    ctx.beginPath();
    ctx.moveTo(...lidPt(0, bv0));
    for (let i = 1; i <= lidSteps; i++) {
      ctx.lineTo(...lidPt((Math.PI * i) / lidSteps, bv0));
    }
    for (let i = lidSteps; i >= 0; i--) {
      ctx.lineTo(...lidPt((Math.PI * i) / lidSteps, bv1));
    }
    ctx.closePath();
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.65;
    ctx.stroke();

    // Band down the SE front face
    drawPolygon(
      ctx,
      [isoPt(uHalf, bv0, 0), isoPt(uHalf, bv1, 0), isoPt(uHalf, bv1, baseH), isoPt(uHalf, bv0, baseH)],
      '#1e293b',
      '#0f172a',
      0.65
    );
  }

  // Iron rim along SW arched edge & corner trim
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(...lidPt(0, vHalf));
  for (let i = 1; i <= lidSteps; i++) {
    ctx.lineTo(...lidPt((Math.PI * i) / lidSteps, vHalf));
  }
  ctx.stroke();
  drawPolygon(
    ctx,
    [isoPt(uHalf, vHalf - 0.08, 0), isoPt(uHalf, vHalf, 0), isoPt(uHalf, vHalf, baseH), isoPt(uHalf, vHalf - 0.08, baseH)],
    '#1e293b',
    '#0f172a',
    0.55
  );

  // 5. Centered brass lock plate & keyhole spanning the lid seam
  drawPolygon(
    ctx,
    [isoPt(uHalf + 0.01, -0.09, 5.2), isoPt(uHalf + 0.01, 0.09, 5.2), isoPt(uHalf + 0.01, 0.09, 9.4), isoPt(uHalf + 0.01, -0.09, 9.4)],
    '#eab308',
    '#854d0e',
    0.75
  );
  const [khX, khY] = isoPt(uHalf + 0.015, 0, 7.1);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(khX, khY, 0.85, 0, Math.PI * 2);
  ctx.fill();
  const [spX, spY] = isoPt(uHalf + 0.015, -0.04, 8.6);
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(spX, spY, 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawPit(ctx, cx, cy) {
  drawIsoDiamond(ctx, cx, cy, 18, 9, '#09090b', '#71717a', 1.5);
  drawIsoDiamond(ctx, cx, cy + 2, 12, 6, '#000000');
}

export function drawArrowTrap(ctx, cx, cy) {
  drawIsoDiamond(ctx, cx, cy, 14, 7, 'rgba(239,68,68,0.28)', '#ef4444', 1.3);
  ctx.fillStyle = '#fca5a5';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('^', cx, cy + 3);
}

const TELEPORTER_SPARKLES = [
  { ox: -9, oy: 1, height: 32, speed: 0.95, phase: 0.05, color: '#fef08a' },
  { ox: -5, oy: -2, height: 36, speed: 0.8, phase: 0.32, color: '#f5d0fe' },
  { ox: -1, oy: 2, height: 38, speed: 1.15, phase: 0.61, color: '#bae6fd' },
  { ox: 3, oy: -3, height: 30, speed: 0.88, phase: 0.19, color: '#ffffff' },
  { ox: 6, oy: 1, height: 35, speed: 1.05, phase: 0.78, color: '#e9d5ff' },
  { ox: 9, oy: -1, height: 28, speed: 0.75, phase: 0.46, color: '#fde047' },
];

export function drawTeleporter(ctx, cx, cy, time) {
  const t = time || 0;
  const r = 13 + Math.sin(t * 5) * 2;
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(168,85,247,0.35)';
  ctx.fill();

  // Rising Star Trek transporter sparkles shooting upward and fading out
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < TELEPORTER_SPARKLES.length; i++) {
    const s = TELEPORTER_SPARKLES[i];
    const p = ((t * s.speed + s.phase) % 1 + 1) % 1;
    const x = cx + s.ox;
    const y = cy + s.oy - p * s.height;
    const fade = p < 0.15 ? p / 0.15 : (1 - p) / 0.85;
    const twinkle = 0.7 + 0.3 * Math.sin(t * 18 + i * 2.3);
    const alpha = Math.max(0, Math.min(1, fade * twinkle));
    const arm = (3.1 - p * 0.8) * (0.85 + 0.15 * twinkle);

    ctx.strokeStyle = s.color;
    ctx.globalAlpha = alpha * 0.45;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y + 4);
    ctx.lineTo(x, y);
    ctx.stroke();

    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - arm, y);
    ctx.lineTo(x + arm, y);
    ctx.moveTo(x, y - arm);
    ctx.lineTo(x, y + arm);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawAnnihilation(ctx, cx, cy, time) {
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
}

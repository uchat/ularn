import { drawIsoDiamond, drawIsoBox, drawBuildingSign, drawPolygon } from '../primitives.js';

/**
 * Raised 2:1 isometric stone pedestal/dais for the title screen hero showcase.
 */
export function drawStageTile(ctx, cx, cy, { hasHero = false, hovered = false, time = 0 } = {}) {
  ctx.save();

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 36, 17.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lower step & upper stone dais slab
  drawIsoBox(ctx, cx, cy + 2, 34, 17, 4, '#64748b', '#475569', '#334155', '#1e293b');
  drawIsoBox(ctx, cx, cy - 2, 28, 14, 4, '#7c8ba1', '#5a6a80', '#415066', '#1e293b');

  // Inlaid center stone diamond on the top surface (y = cy - 6)
  drawIsoDiamond(ctx, cx, cy - 6, 20, 10, '#64748b', 'rgba(30, 41, 59, 0.45)', 0.9);

  if (!hasHero) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.0);
    const fillAlpha = (0.08 + pulse * 0.08).toFixed(2);
    const strokeAlpha = (0.45 + pulse * 0.35).toFixed(2);
    drawIsoDiamond(
      ctx,
      cx,
      cy - 6,
      22,
      11,
      `rgba(250, 204, 21, ${fillAlpha})`,
      `rgba(250, 204, 21, ${strokeAlpha})`,
      1.6,
    );

    // Subtle floating pill prompt over empty stage
    const bob = Math.sin(time * 2.4) * 2;
    const label = 'Select a Hero';
    ctx.font = 'bold 10.5px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(label).width + 14;
    const py = cy - 26 + bob;
    ctx.fillStyle = 'rgba(11, 17, 30, 0.84)';
    ctx.strokeStyle = `rgba(250, 204, 21, ${(0.5 + pulse * 0.35).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, py - 9, w, 17, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, py - 0.5);
  } else {
    drawIsoDiamond(
      ctx,
      cx,
      cy - 6,
      22,
      11,
      null,
      hovered ? 'rgba(250, 204, 21, 0.85)' : 'rgba(250, 204, 21, 0.48)',
      hovered ? 1.8 : 1.2,
    );
  }

  ctx.restore();
}

/**
 * Simple 2:1 isometric stone Town Archway serving as the expedition departure gate.
 * Pillars align along the +gx axis so departing heroes jog NE (-gy) cleanly through the opening.
 */
export function drawTownArchway(ctx, cx, cy, time = 0, hovered = false, mode = 'idle') {
  ctx.save();

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 30, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stepping stones leading NE through the arch toward Town
  for (const [ox, oy, rx, ry] of [[8, -4, 4.5, 2.2], [19, -9.5, 3.8, 1.9]]) {
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy + oy, rx, ry, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Back-left stone pillar + base plinth + capital
  const lx = cx - 14;
  const ly = cy - 7;
  drawIsoBox(ctx, lx, ly, 8.5, 4.25, 4, '#94a3b8', '#64748b', '#475569', '#1e293b');
  drawIsoBox(ctx, lx, ly - 4, 7, 3.5, 30, '#cbd5e1', '#94a3b8', '#64748b', '#334155');
  drawIsoBox(ctx, lx, ly - 32, 8.2, 4.1, 3, '#e2e8f0', '#cbd5e1', '#94a3b8', '#334155');

  // Front-right stone pillar + base plinth + capital
  const rx = cx + 14;
  const ry = cy + 7;
  drawIsoBox(ctx, rx, ry, 8.5, 4.25, 4, '#94a3b8', '#64748b', '#475569', '#1e293b');
  drawIsoBox(ctx, rx, ry - 4, 7, 3.5, 30, '#cbd5e1', '#94a3b8', '#64748b', '#334155');
  drawIsoBox(ctx, rx, ry - 32, 8.2, 4.1, 3, '#e2e8f0', '#cbd5e1', '#94a3b8', '#334155');

  // Warm wall lantern mounted on the front pillar
  const lanX = rx - 5;
  const lanY = ry - 22;
  const flicker = 0.72 + 0.28 * Math.sin(time * 6.5);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(lanX - 1.5, lanY - 2, 3, 4);
  ctx.fillStyle = `rgba(254, 240, 138, ${flicker.toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(lanX, lanY, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Overhead 2:1 isometric stone lintel & arch spanning z = 35..43
  const zBot = 35;
  const zTop = 43;
  // SW front face of lintel
  drawPolygon(
    ctx,
    [
      [cx - 21, cy - 7 - zBot],
      [cx + 14, cy + 10.5 - zBot],
      [cx + 14, cy + 10.5 - zTop],
      [cx - 21, cy - 7 - zTop],
    ],
    '#94a3b8',
    '#334155',
    0.85,
  );
  // SE end cap of lintel
  drawPolygon(
    ctx,
    [
      [cx + 14, cy + 10.5 - zBot],
      [cx + 21, cy + 7 - zBot],
      [cx + 21, cy + 7 - zTop],
      [cx + 14, cy + 10.5 - zTop],
    ],
    '#64748b',
    '#334155',
    0.85,
  );
  // Top cap of lintel
  drawPolygon(
    ctx,
    [
      [cx - 21, cy - 7 - zTop],
      [cx + 14, cy + 10.5 - zTop],
      [cx + 21, cy + 7 - zTop],
      [cx - 14, cy - 10.5 - zTop],
    ],
    '#cbd5e1',
    '#334155',
    0.85,
  );

  // Subtle recessed underside arch curve + central keystone on SW lintel face
  drawPolygon(
    ctx,
    [
      [cx - 10.5, cy - 1.75 - zBot],
      [cx + 3.5, cy + 5.25 - zBot],
      [cx - 3.5, cy + 1.75 - (zBot + 4.2)],
    ],
    '#334155',
    '#1e293b',
    0.6,
  );
  const keystoneFill = !hovered
    ? '#e2e8f0'
    : mode === 'continue'
      ? '#38bdf8'
      : '#facc15';
  const keystoneStroke = !hovered
    ? '#334155'
    : mode === 'continue'
      ? '#0284c7'
      : '#ca8a04';
  drawPolygon(
    ctx,
    [
      [cx - 6.5, cy + 0.25 - (zBot + 3.5)],
      [cx - 0.5, cy + 3.25 - (zBot + 3.5)],
      [cx + 0.5, cy + 3.75 - zTop],
      [cx - 7.5, cy - 0.25 - zTop],
    ],
    keystoneFill,
    keystoneStroke,
    hovered ? 0.9 : 0.7,
  );

  if (mode === 'new_game' || mode === 'continue') {
    const isContinue = mode === 'continue';
    const signText = isContinue ? 'CONTINUE' : 'NEW GAME';
    const signBg = isContinue
      ? (hovered ? 'rgba(2, 132, 199, 0.95)' : 'rgba(14, 116, 144, 0.9)')
      : (hovered ? 'rgba(217, 119, 6, 0.96)' : 'rgba(180, 83, 9, 0.88)');
    const signTextColor = isContinue ? '#e0f2fe' : '#fef08a';
    drawBuildingSign(ctx, cx, cy - 53, signText, signBg, signTextColor);
  }
  ctx.restore();
}

/**
 * Bare 2:1 isometric graveyard dirt pad.
 */
export function drawDirtPad(ctx, cx, cy, hovered = false) {
  ctx.save();

  ctx.fillStyle = '#5c4033';
  ctx.strokeStyle = hovered ? 'rgba(250, 204, 21, 0.85)' : '#3b2314';
  ctx.lineWidth = hovered ? 1.8 : 1;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, 21, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#4a3226';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny flat pebbles
  ctx.fillStyle = '#78716c';
  ctx.beginPath();
  ctx.ellipse(cx - 10, cy + 2, 2.1, 1.1, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 9, cy + 3, 1.8, 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a8a29e';
  ctx.beginPath();
  ctx.ellipse(cx + 5, cy - 3, 1.4, 0.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Weathered flat stone tombstone rising from a dirt pad (for fallen runs).
 */
export function drawTombstone(ctx, cx, cy, scoreEntry, hovered = false, index = 0) {
  drawDirtPad(ctx, cx, cy, hovered);

  ctx.save();
  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy + 1, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const lean = ((index % 3) - 1) * 0.045;
  ctx.translate(cx, cy);
  ctx.rotate(lean);

  // Side depth strip
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = hovered ? '#facc15' : '#334155';
  ctx.lineWidth = hovered ? 1.4 : 0.9;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(10, -2);
  ctx.lineTo(10, -16);
  ctx.quadraticCurveTo(9.5, -24, 2, -26);
  ctx.lineTo(-2, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rounded-top weathered stone slab front
  ctx.fillStyle = hovered ? '#cbd5e1' : '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(-8, -15);
  ctx.quadraticCurveTo(-8, -24, 0, -24);
  ctx.quadraticCurveTo(7, -24, 7, -15);
  ctx.lineTo(7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tiny engraved cross & inscription lines
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-0.5, -19.5);
  ctx.lineTo(-0.5, -13);
  ctx.moveTo(-3.2, -17.2);
  ctx.lineTo(2.2, -17.2);
  ctx.stroke();

  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-4.5, -9.5);
  ctx.lineTo(3.5, -9.5);
  ctx.moveTo(-3.5, -6.5);
  ctx.lineTo(2.5, -6.5);
  ctx.stroke();

  // Small moss tuft at base
  ctx.fillStyle = '#4d7c0f';
  ctx.beginPath();
  ctx.ellipse(-5.5, 0.5, 2.8, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

const VICTORY_SPARKLES = [
  { ox: -11, oy: -4, height: 38, speed: 0.72, phase: 0.08, color: '#fef08a' },
  { ox: -6, oy: -8, height: 40, speed: 0.62, phase: 0.36, color: '#ffffff' },
  { ox: -1, oy: -12, height: 38, speed: 0.85, phase: 0.64, color: '#fde047' },
  { ox: 4, oy: -9, height: 39, speed: 0.68, phase: 0.21, color: '#fef9c3' },
  { ox: 8, oy: -5, height: 36, speed: 0.78, phase: 0.82, color: '#fbbf24' },
  { ox: 12, oy: -2, height: 34, speed: 0.58, phase: 0.49, color: '#fef08a' },
];

/**
 * Gold-trimmed victory monument & wildflower cluster on a dirt pad (for winning runs).
 */
export function drawVictoryMonument(ctx, cx, cy, scoreEntry, hovered = false, index = 0, time = 0) {
  drawDirtPad(ctx, cx, cy, hovered);

  ctx.save();
  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, 17.5, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const strokeCol = hovered ? '#facc15' : '#334155';
  const strokeW = hovered ? 1.3 : 0.9;

  // Grand 2-tier stepped stone pedestal
  drawIsoBox(ctx, cx, cy, 16, 8, 4.5, '#cbd5e1', '#94a3b8', '#64748b', strokeCol);
  drawIsoBox(ctx, cx, cy - 4.5, 11.5, 5.75, 4.5, '#e2e8f0', '#cbd5e1', '#94a3b8', strokeCol);
  drawIsoDiamond(ctx, cx, cy - 9, 10.2, 5.1, null, hovered ? '#fef08a' : '#eab308', 1.1);

  // Taller tapered marble obelisk shaft (y = cy - 9 .. cy - 35)
  drawPolygon(
    ctx,
    [[cx - 6.5, cy - 9], [cx + 0.5, cy - 7.5], [cx + 0.5, cy - 34], [cx - 4.5, cy - 35]],
    hovered ? '#ffffff' : '#f1f5f9',
    strokeCol,
    strokeW,
  );
  drawPolygon(
    ctx,
    [[cx + 0.5, cy - 7.5], [cx + 6.5, cy - 10], [cx + 4.5, cy - 35.5], [cx + 0.5, cy - 34]],
    '#94a3b8',
    strokeCol,
    strokeW,
  );

  // Gleaming golden pyramidion cap peaking at (cx, cy - 42)
  const capStroke = hovered ? '#fef08a' : '#854d0e';
  drawPolygon(
    ctx,
    [[cx - 4.5, cy - 35], [cx + 0.5, cy - 34], [cx, cy - 42]],
    '#facc15',
    capStroke,
    strokeW,
  );
  drawPolygon(
    ctx,
    [[cx + 0.5, cy - 34], [cx + 4.5, cy - 35.5], [cx, cy - 42]],
    '#ca8a04',
    capStroke,
    strokeW,
  );

  // Gilded lower collar trim line across the shaft
  ctx.strokeStyle = hovered ? '#fef08a' : '#eab308';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 5.9, cy - 13);
  ctx.lineTo(cx + 0.5, cy - 11.8);
  ctx.lineTo(cx + 5.9, cy - 13.8);
  ctx.stroke();

  // Golden victory plaque & center crest diamond on the lit front face
  drawPolygon(
    ctx,
    [[cx - 4.2, cy - 18], [cx - 0.6, cy - 17.2], [cx - 0.6, cy - 26.5], [cx - 4.2, cy - 27.3]],
    '#facc15',
    '#a16207',
    0.85,
  );
  drawPolygon(
    ctx,
    [[cx - 2.4, cy - 24.4], [cx - 1.3, cy - 22.3], [cx - 2.4, cy - 20.1], [cx - 3.5, cy - 22.2]],
    '#fef9c3',
    null,
    0,
  );

  // Wildflower cluster beside the wider plinth edges
  const flowerOffsets = index % 2 === 0
    ? [[-15, 2, '#f472b6'], [-11, 5, '#facc15'], [14, 2, '#38bdf8'], [11, 5, '#4ade80']]
    : [[-14, 3, '#facc15'], [-10, 5, '#38bdf8'], [13, 4, '#f472b6'], [15, 1, '#4ade80']];
  for (const [fx, fy, petal] of flowerOffsets) {
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + fx, cy + fy + 1);
    ctx.lineTo(cx + fx, cy + fy - 4.5);
    ctx.stroke();

    ctx.fillStyle = petal;
    ctx.beginPath();
    ctx.arc(cx + fx, cy + fy - 5, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rising celebratory golden glitter / sparkles (matching teleporter FX)
  const t = time || 0;
  ctx.lineCap = 'round';
  for (let i = 0; i < VICTORY_SPARKLES.length; i++) {
    const s = VICTORY_SPARKLES[i];
    const p = ((t * s.speed + s.phase + index * 0.27) % 1 + 1) % 1;
    const x = cx + s.ox;
    const y = cy + s.oy - p * s.height;
    const fade = p < 0.15 ? p / 0.15 : (1 - p) / 0.85;
    const twinkle = 0.7 + 0.3 * Math.sin(t * 16 + i * 2.3 + index);
    const alpha = Math.max(0, Math.min(1, fade * twinkle));
    const arm = (2.8 - p * 0.7) * (0.85 + 0.15 * twinkle);

    ctx.strokeStyle = s.color;
    ctx.globalAlpha = alpha * 0.45;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y + 4);
    ctx.lineTo(x, y);
    ctx.stroke();

    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - arm, y);
    ctx.lineTo(x + arm, y);
    ctx.moveTo(x, y - arm);
    ctx.lineTo(x, y + arm);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Clickable wooden graveyard signpost indicating the Hall of Fame.
 */
export function drawGraveyardSignpost(ctx, cx, cy, hovered = false) {
  ctx.save();

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(cx + 1, cy + 2, 12, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden post
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 0.9;
  ctx.fillRect(cx - 2, cy - 24, 4, 24);
  ctx.strokeRect(cx - 2, cy - 24, 4, 24);

  // Angled weathered wooden plaque
  ctx.save();
  ctx.translate(cx, cy - 19);
  ctx.rotate(-0.06);
  ctx.fillStyle = hovered ? '#d97706' : '#b45309';
  ctx.strokeStyle = hovered ? '#facc15' : '#451a03';
  ctx.lineWidth = hovered ? 1.5 : 1;
  ctx.beginPath();
  ctx.roundRect(-13, -7, 26, 13, 3);
  ctx.fill();
  ctx.stroke();

  // Tiny gold trophy cup icon + etched lines
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-9.5, -3.5, 4.5, 3.5);
  ctx.fillRect(-8, 0, 1.5, 2.2);
  ctx.fillRect(-9.5, 2, 4.5, 1.2);

  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-2.5, -2);
  ctx.lineTo(9.5, -2);
  ctx.moveTo(-2.5, 1.5);
  ctx.lineTo(7.5, 1.5);
  ctx.stroke();
  ctx.restore();

  // Subtle sign pill above signpost so players recognize Hall of Fame without overlapping plots
  const label = 'Hall of Fame';
  ctx.font = 'bold 9.5px "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(label).width + 10;
  ctx.fillStyle = hovered ? 'rgba(180, 83, 9, 0.9)' : 'rgba(11, 17, 30, 0.82)';
  ctx.strokeStyle = hovered ? 'rgba(250, 204, 21, 0.85)' : 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - 42, w, 14, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hovered ? '#fef08a' : '#fef3c7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy - 35);

  ctx.restore();
}

/**
 * Draw a flat Canvas 2D 3.5" floppy diskette save badge at (x, y) with side length `size`.
 */
export function drawFloppyIcon(ctx, x, y, size = 8.5) {
  const s = size;
  const notch = s * 0.22;
  ctx.save();
  ctx.translate(x, y);

  // Chamfered 3.5" diskette body
  ctx.fillStyle = '#38bdf8';
  ctx.strokeStyle = '#0c4a6e';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(s - notch, 0);
  ctx.lineTo(s, notch);
  ctx.lineTo(s, s);
  ctx.lineTo(0, s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top metal sliding shutter + dark write-window slot
  const shX = s * 0.2;
  const shW = s * 0.56;
  const shH = s * 0.34;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(shX, 0.4, shW, shH);
  ctx.fillStyle = '#0c4a6e';
  ctx.fillRect(shX + shW * 0.58, 0.8, shW * 0.22, shH * 0.72);

  // Bottom paper label + subtle ruled line
  const lbX = s * 0.16;
  const lbY = s * 0.52;
  const lbW = s * 0.68;
  const lbH = s * 0.42;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(lbX, lbY, lbW, lbH);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(lbX + lbW * 0.14, lbY + lbH * 0.48, lbW * 0.72, Math.max(0.65, s * 0.08));

  ctx.restore();
}

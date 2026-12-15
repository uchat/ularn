import { drawIsoDiamond, drawIsoBox, drawBuildingSign, drawPolygon } from '../primitives.js';
import { OBJ, ARMOR_IDS, WEAPON_IDS, POWERFUL_WEAPON_IDS, GEM_IDS } from '../../engine/constants.js';

export function drawGold(ctx, cx, cy, time, opts = {}) {
  const bob = opts.staticPose ? 0 : Math.sin(time * 4 + cx) * 1.2;
  ctx.fillStyle = '#ca8a04';
  ctx.beginPath(); ctx.ellipse(cx, cy + 1, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath(); ctx.arc(cx - 4, cy - 2 + bob * 0.3, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 3, cy - 1, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy - 5 + bob * 0.5, 3.8, 0, Math.PI * 2); ctx.fill();
}

export function drawPotion(ctx, cx, cy, arg, time, opts = {}) {
  const bob = opts.staticPose ? 0 : Math.sin(time * 3.5 + arg) * 2;
  const py = cy - 6 + bob;
  const colors = ['#ec4899', '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#8b5cf6'];
  const col = arg === 21 ? '#fde047' : colors[arg % colors.length];

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 2, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();

  // Potion bulb
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(cx, py, 6, 0, Math.PI * 2); ctx.fill();

  // Crisp flat glass highlight on upper-left of bulb
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, py, 3.8, Math.PI * 1.08, Math.PI * 1.42);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(cx - 2.3, py + 1.8, 0.75, 0, Math.PI * 2);
  ctx.fill();

  // Rounded bottle neck, flared lip, and cork
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(cx - 2.0, py - 8.6, 4.0, 3.8, 1.2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(cx, py - 8.6, 2.8, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.ellipse(cx, py - 9.5, 1.6, 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (arg === 21 && !opts.hideSign) {
    drawBuildingSign(ctx, cx, cy - 24, 'CURE!', 'rgba(133,77,14,0.9)', '#fef08a');
  }
}

export function drawScroll(ctx, cx, cy, time, opts = {}) {
  const bob = opts.staticPose ? 0 : Math.sin(time * 3 + cx) * 1.5;
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(cx - 7, cy - 10 + bob, 14, 9, 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(cx - 1.5, cy - 10 + bob, 3, 9);
}

export function drawBook(ctx, cx, cy, time, opts = {}) {
  const bob = opts.staticPose ? 0 : Math.sin(time * 3 + cx) * 1.5;
  drawIsoBox(ctx, cx, cy + bob * 0.5, 9, 5, 4, '#7c3aed', '#5b21b6', '#f8fafc', '#1e1b4b');
}

export function drawCookie(ctx, cx, cy) {
  const ky = cy - 4.5;
  ctx.save();

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 7.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Peeking white fortune paper slip to the lower-right
  ctx.save();
  ctx.translate(cx + 5.5, ky + 2.2);
  ctx.rotate(0.28);
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 0.8;
  ctx.fillRect(-3.2, -1.4, 7.2, 2.8);
  ctx.strokeRect(-3.2, -1.4, 7.2, 2.8);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-0.5, -0.3, 3.4, 0.7);
  ctx.restore();

  // Folded crescent fortune cookie dome + tucked lobes
  ctx.beginPath();
  ctx.moveTo(cx - 6.8, ky + 2.0);
  ctx.quadraticCurveTo(cx - 6.6, ky - 5.2, cx, ky - 6.0);
  ctx.quadraticCurveTo(cx + 6.6, ky - 5.2, cx + 6.8, ky + 2.0);
  ctx.quadraticCurveTo(cx + 4.4, ky + 4.2, cx, ky - 0.4);
  ctx.quadraticCurveTo(cx - 4.4, ky + 4.2, cx - 6.8, ky + 2.0);
  ctx.closePath();

  ctx.fillStyle = '#f59e0b';
  ctx.fill();
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.0;
  ctx.stroke();

  // Warm upper dome highlight & toasted center fold crease
  // ctx.strokeStyle = '#fbbf24';
  // ctx.lineWidth = 1.6;
  // ctx.lineCap = 'round';
  // ctx.beginPath();
  // ctx.moveTo(cx - 4.2, ky - 1.8);
  // ctx.quadraticCurveTo(cx, ky - 4.8, cx + 4.2, ky - 1.8);
  // ctx.stroke();

  // ctx.strokeStyle = '#92400e';
  // ctx.lineWidth = 1.3;
  // ctx.beginPath();
  // ctx.moveTo(cx - 2.2, ky + 0.6);
  // ctx.quadraticCurveTo(cx, ky - 1.0, cx + 2.2, ky + 0.6);
  // ctx.stroke();

  ctx.restore();
}

export function drawLarnEye(ctx, cx, cy, time, opts = {}) {
  const bob = opts.staticPose ? 0 : Math.sin(time * 4) * 3;
  ctx.save();
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath(); ctx.ellipse(cx, cy - 10 + bob, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath(); ctx.arc(cx, cy - 10 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (!opts.hideSign) {
    drawBuildingSign(ctx, cx, cy - 24, 'EYE OF LARN', 'rgba(12,74,110,0.9)', '#bae6fd');
  }
}

export function drawDrug(ctx, cx, cy, obj, time, opts = {}) {
  const bob = opts.staticPose ? 0 : Math.sin(time * 3.5 + obj) * 1.6;
  const by = cy - 8 + bob;
  const isPouch = obj === OBJ.OHASH || obj === OBJ.OSHROOMS;

  ctx.save();

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 7.5, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  const traceBag = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 5.5, by + 4.5);
    ctx.quadraticCurveTo(cx - 7, by + 1, cx - 4.2, by - 4.5);
    ctx.lineTo(cx - 5.5, by - 8.2);
    ctx.lineTo(cx + 5.5, by - 8.2);
    ctx.lineTo(cx + 4.2, by - 4.5);
    ctx.quadraticCurveTo(cx + 7, by + 1, cx + 5.5, by + 4.5);
    ctx.quadraticCurveTo(cx, by + 6.5, cx - 5.5, by + 4.5);
    ctx.closePath();
  };

  if (isPouch) {
    // Tied cloth pouch for Monster Hash & Trippy Shrooms
    traceBag();
    ctx.fillStyle = obj === OBJ.OHASH ? '#a98467' : '#c29b6c';
    ctx.fill();
    ctx.strokeStyle = '#5c3317';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    if (obj === OBJ.OHASH) {
      // Dark green/brown herb chunks peeking at pouch mouth
      for (const [hx, hy, col] of [[-2, -6.5, '#15803d'], [1.8, -6.8, '#166534'], [0, -7.8, '#4d7c0f']]) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(cx + hx, by + hy, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Tiny spotted red-and-white toadstool cap poking out the top
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(cx - 1.2, by - 9.2, 2.4, 3.2);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(cx, by - 9.5, 4.4, 2.7, 0, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 2.1, by - 11.2, 1.2, 1.2);
      ctx.fillRect(cx + 0.9, by - 10.7, 1.1, 1.1);
    }

    // Twine tie at neck
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 4.2, by - 4.5);
    ctx.lineTo(cx + 4.2, by - 4.5);
    ctx.stroke();
  } else {
    // Translucent baggie for Speed, Acid & Coke
    traceBag();
    ctx.fillStyle = 'rgba(226, 232, 240, 0.28)';
    ctx.fill();

    if (obj === OBJ.OSPEED) {
      // Tiny red & yellow capsules inside
      for (const [px, py, c1, c2] of [
        [-2.4, 1.2, '#ef4444', '#facc15'],
        [2.2, 1.8, '#facc15', '#ef4444'],
        [0, -1.6, '#ef4444', '#fef08a'],
      ]) {
        ctx.fillStyle = c1;
        ctx.fillRect(cx + px - 1.8, by + py - 0.9, 1.8, 1.8);
        ctx.fillStyle = c2;
        ctx.fillRect(cx + px, by + py - 0.9, 1.8, 1.8);
      }
    } else if (obj === OBJ.OACID) {
      // 2x2 psychedelic blotter grid inside
      const blotter = [
        [-2.8, -2.4, '#ec4899'],
        [0.3, -2.4, '#22d3ee'],
        [-2.8, 0.7, '#facc15'],
        [0.3, 0.7, '#4ade80'],
      ];
      for (const [bx, byOff, col] of blotter) {
        ctx.fillStyle = col;
        ctx.fillRect(cx + bx, by + byOff, 2.6, 2.6);
      }
    } else {
      // Cool Coke: bright white powder mound + tiny sparkle glint
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(cx - 4.8, by + 4.0);
      ctx.quadraticCurveTo(cx, by - 2.5, cx + 4.8, by + 4.0);
      ctx.quadraticCurveTo(cx, by + 5.5, cx - 4.8, by + 4.0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(cx - 1.5, by + 1.2, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glossy baggie outline & pinched top seal
    traceBag();
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.75)';
    ctx.lineWidth = 1.05;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.8)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx - 4.0, by - 4.5);
    ctx.lineTo(cx + 4.0, by - 4.5);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawLanceOfDeath(ctx, cx, cy, time, opts = {}) {
  const bob = opts.staticPose ? 0 : Math.sin(time * 3.8) * 2;
  const glow = opts.staticPose ? 6 : 8 + Math.sin(time * 4) * 3;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 9, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, cy - 11 + bob);
  ctx.rotate(-0.68);
  ctx.shadowColor = '#dc2626';
  ctx.shadowBlur = glow;

  // Short dark grip & gold pommel
  ctx.fillStyle = '#451a03';
  ctx.fillRect(-1.3, 4, 2.6, 6.5);
  ctx.fillStyle = '#ca8a04';
  ctx.beginPath();
  ctx.arc(0, 11, 2, 0, Math.PI * 2);
  ctx.fill();

  // Long sharply tapered blackened-steel conical lance (left lit, right shaded)
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(-4.2, 1.5);
  ctx.lineTo(0, 1.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(4.2, 1.5);
  ctx.lineTo(0, 1.5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-4.2, 1.5);
  ctx.lineTo(0, -17);
  ctx.lineTo(4.2, 1.5);
  ctx.stroke();

  // Thin glowing crimson centerline & tip
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, 1);
  ctx.lineTo(0, -15.5);
  ctx.stroke();

  ctx.fillStyle = '#f87171';
  ctx.beginPath();
  ctx.arc(0, -16.5, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Flared crimson-and-gold vamplate handguard
  ctx.fillStyle = '#991b1b';
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-5.5, 1.5);
  ctx.lineTo(5.5, 1.5);
  ctx.lineTo(2.6, 4.6);
  ctx.lineTo(-2.6, 4.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawSlayer(ctx, cx, cy, time, opts = {}) {
  const bob = opts.staticPose ? 0 : Math.sin(time * 3.8 + 1.1) * 2;
  const glow = opts.staticPose ? 6 : 8 + Math.sin(time * 4) * 2.5;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 9, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, cy - 11 + bob);
  ctx.rotate(-0.64);
  ctx.shadowColor = '#a855f7';
  ctx.shadowBlur = glow;

  // Deep royal-violet wrapped grip & faceted gold diamond pommel
  ctx.fillStyle = '#4c1d95';
  ctx.fillRect(-1.35, 4.0, 2.7, 5.2);
  ctx.fillStyle = '#7e22ce';
  ctx.fillRect(-1.35, 6.0, 2.7, 1.1);

  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#854d0e';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, 8.6);
  ctx.lineTo(2.1, 10.6);
  ctx.lineTo(0, 12.6);
  ctx.lineTo(-2.1, 10.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Broad, double-faceted silver-white greatsword blade with flared ricasso barbs
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(-2.7, -12.8);
  ctx.lineTo(-2.3, -4.5);
  ctx.lineTo(-3.6, -1.8);
  ctx.lineTo(-2.4, 2.0);
  ctx.lineTo(0, 2.0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(2.7, -12.8);
  ctx.lineTo(2.3, -4.5);
  ctx.lineTo(3.6, -1.8);
  ctx.lineTo(2.4, 2.0);
  ctx.lineTo(0, 2.0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(-2.7, -12.8);
  ctx.lineTo(-2.3, -4.5);
  ctx.lineTo(-3.6, -1.8);
  ctx.lineTo(-2.4, 2.0);
  ctx.lineTo(2.4, 2.0);
  ctx.lineTo(3.6, -1.8);
  ctx.lineTo(2.3, -4.5);
  ctx.lineTo(2.7, -12.8);
  ctx.closePath();
  ctx.stroke();

  // Luminous arcane-violet fuller & tip spark
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(0, 1.2);
  ctx.lineTo(0, -14.2);
  ctx.stroke();

  ctx.strokeStyle = '#f3e8ff';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(0, 0.5);
  ctx.lineTo(0, -13.5);
  ctx.stroke();

  ctx.fillStyle = '#e9d5ff';
  ctx.beginPath();
  ctx.arc(0, -15.6, 1.05, 0, Math.PI * 2);
  ctx.fill();

  // Swept upturned winged gold crossguard
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#854d0e';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-6.8, -0.4);
  ctx.lineTo(-3.2, 1.4);
  ctx.lineTo(3.2, 1.4);
  ctx.lineTo(6.8, -0.4);
  ctx.lineTo(5.6, 2.8);
  ctx.lineTo(2.2, 4.2);
  ctx.lineTo(-2.2, 4.2);
  ctx.lineTo(-5.6, 2.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp central amethyst diamond gem
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#a855f7';
  ctx.strokeStyle = '#f3e8ff';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(0, 0.4);
  ctx.lineTo(1.9, 2.5);
  ctx.lineTo(0, 4.6);
  ctx.lineTo(-1.9, 2.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-0.4, 1.9, 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawOrb(ctx, cx, cy, obj, time, opts = {}) {
  const isDragon = obj === OBJ.OORBOFDRAGON;
  const bob = opts.staticPose ? 0 : Math.sin(time * 3.5 + obj) * 2;
  const oy = cy - 9 + bob;
  const r = 6.5;

  ctx.save();

  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 7.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isDragon ? '#ef4444' : '#38bdf8';
  ctx.beginPath();
  ctx.arc(cx, oy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isDragon ? '#fbbf24' : '#facc15';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(cx, oy, r + 1.8, 2.3, -0.35, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawRelicMedallion(ctx, cx, cy, bob) {
  const py = cy - 6 + bob;
  ctx.save();

  // Thin gold chain loop
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 1.2, py - 5.2);
  ctx.bezierCurveTo(cx - 5.0, py - 10.2, cx - 3.4, py - 14.2, cx, py - 14.2);
  ctx.bezierCurveTo(cx + 3.4, py - 14.2, cx + 5.0, py - 10.2, cx + 1.2, py - 5.2);
  ctx.stroke();

  // Connector bail at top of pendant
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(cx, py - 5.8, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Octagonal antique-gold medallion body
  const pts = [
    [cx - 2.2, py - 5.6],
    [cx + 2.2, py - 5.6],
    [cx + 5.4, py - 2.4],
    [cx + 5.4, py + 2.4],
    [cx + 2.2, py + 5.6],
    [cx - 2.2, py + 5.6],
    [cx - 5.4, py + 2.4],
    [cx - 5.4, py - 2.4],
  ];
  drawPolygon(ctx, pts, '#eab308', '#78350f', 1.1);

  // Muted teal flat diamond inset
  // drawIsoDiamond(ctx, cx, py, 2.8, 3.4, '#0d9488', '#78350f', 0.8);

  ctx.restore();
}

function drawRegularWeapon(ctx, cx, cy, bob) {
  ctx.save();
  ctx.translate(cx, cy - 9 + bob);
  ctx.rotate(-0.6);

  // Flat tapered steel blade
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(0, -12.5);
  ctx.lineTo(-1.9, -9.5);
  ctx.lineTo(-1.9, 2);
  ctx.lineTo(1.9, 2);
  ctx.lineTo(1.9, -9.5);
  ctx.closePath();
  ctx.fill();

  // Muted brown crossguard and short grip
  ctx.fillStyle = '#b45309';
  ctx.fillRect(-4.8, 1.5, 9.6, 2.6);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-1.2, 4.1, 2.4, 3.6);

  ctx.restore();
}

function drawPowerfulWeapon(ctx, cx, cy, bob) {
  ctx.save();
  ctx.translate(cx, cy - 9 + bob);
  ctx.rotate(-0.6);

  // Flat tapered light-golden blade (same size & shape as regular sword, no glow)
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.moveTo(0, -12.5);
  ctx.lineTo(-1.9, -9.5);
  ctx.lineTo(-1.9, 2);
  ctx.lineTo(1.9, 2);
  ctx.lineTo(1.9, -9.5);
  ctx.closePath();
  ctx.fill();

  // Compact flat upturned winged crossguard
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.moveTo(-6.0, 0.2);
  ctx.lineTo(-2.4, 1.8);
  ctx.lineTo(2.4, 1.8);
  ctx.lineTo(6.0, 0.2);
  ctx.lineTo(5.2, 3.0);
  ctx.lineTo(2.0, 4.1);
  ctx.lineTo(-2.0, 4.1);
  ctx.lineTo(-5.2, 3.0);
  ctx.closePath();
  ctx.fill();

  // Short grip and gold pommel
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-1.2, 4.1, 2.4, 3.4);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, 9.2, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawGem(ctx, cx, cy, obj, bob, time, opts = {}) {
  const gy = cy - 8 + bob;
  const pal = obj === OBJ.ODIAMOND
    ? { base: '#e0f2fe', light: '#ffffff', dark: '#93c5fd', stroke: '#ffffff' }
    : obj === OBJ.ORUBY
      ? { base: '#f43f5e', light: '#fda4af', dark: '#be123c', stroke: '#ffe4e6' }
      : obj === OBJ.OEMERALD
        ? { base: '#10b981', light: '#6ee7b7', dark: '#047857', stroke: '#d1fae5' }
        : { base: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8', stroke: '#dbeafe' };

  drawIsoDiamond(ctx, cx, gy, 7, 7, pal.base);

  // Upper-left lit facet
  ctx.fillStyle = pal.light;
  ctx.beginPath();
  ctx.moveTo(cx, gy - 7);
  ctx.lineTo(cx - 7, gy);
  ctx.lineTo(cx, gy);
  ctx.closePath();
  ctx.fill();

  // Lower-right shaded facet
  ctx.fillStyle = pal.dark;
  ctx.beginPath();
  ctx.moveTo(cx + 7, gy);
  ctx.lineTo(cx, gy + 7);
  ctx.lineTo(cx, gy);
  ctx.closePath();
  ctx.fill();

  // Crisp flat table highlight facet & outer rim
  drawIsoDiamond(ctx, cx - 1.4, gy - 1.6, 2.0, 2.0, 'rgba(255,255,255,0.72)');
  drawIsoDiamond(ctx, cx, gy, 7, 7, null, pal.stroke, 1);

  // Subtle periodic 4-point glint
  const twinkle = opts.staticPose ? 0 : Math.sin(time * 3.2 + obj * 1.9);
  if (twinkle > 0.55) {
    const s = (twinkle - 0.55) / 0.45;
    const r = 3.6 * s;
    const sx = cx + 2.8;
    const sy = gy - 3.6;
    ctx.save();
    ctx.globalAlpha = 0.9 * s;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(sx - r, sy);
    ctx.lineTo(sx + r, sy);
    ctx.moveTo(sx, sy - r);
    ctx.lineTo(sx, sy + r);
    ctx.stroke();
    ctx.restore();
  }
}

function drawShield(ctx, cx, cy, bob) {
  const sy = cy - 9 + bob;
  ctx.save();

  // Pointed medieval heater shield silhouette
  ctx.beginPath();
  ctx.moveTo(cx - 6.2, sy - 6.5);
  ctx.lineTo(cx + 6.2, sy - 6.5);
  ctx.quadraticCurveTo(cx + 6.2, sy + 2.0, cx, sy + 7.2);
  ctx.quadraticCurveTo(cx - 6.2, sy + 2.0, cx - 6.2, sy - 6.5);
  ctx.closePath();

  ctx.fillStyle = '#94a3b8';
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Flat vertical highlight rib & gold center boss
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(cx, sy - 5.2);
  ctx.lineTo(cx, sy + 5.6);
  ctx.stroke();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(cx, sy - 0.8, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawArmor(ctx, cx, cy, obj, bob) {
  const ay = cy - 9 + bob;
  const pal = (obj === OBJ.OLEATHER || obj === OBJ.OSTUDLEATHER)
    ? { body: '#92400e', trim: '#b45309', belt: '#451a03', buckle: '#d97706', stroke: '#451a03' }
    : obj === OBJ.OSSPLATE
      ? { body: '#e2e8f0', trim: '#38bdf8', belt: '#facc15', buckle: '#fef08a', stroke: '#334155' }
      : obj === OBJ.OELVENCHAIN
        ? { body: '#67e8f9', trim: '#f0fdfa', belt: '#facc15', buckle: '#fef08a', stroke: '#0f766e' }
        : { body: '#94a3b8', trim: '#cbd5e1', belt: '#475569', buckle: '#e2e8f0', stroke: '#1e293b' };

  ctx.save();

  // Flat cuirass / breastplate torso silhouette with U-shaped neckline
  ctx.beginPath();
  ctx.moveTo(cx - 2.6, ay - 6.8);
  ctx.quadraticCurveTo(cx, ay - 3.8, cx + 2.6, ay - 6.8);
  ctx.lineTo(cx + 7.2, ay - 5.6);
  ctx.lineTo(cx + 7.4, ay - 1.2);
  ctx.lineTo(cx + 4.8, ay - 0.5);
  ctx.lineTo(cx + 5.2, ay + 6.5);
  ctx.lineTo(cx, ay + 7.4);
  ctx.lineTo(cx - 5.2, ay + 6.5);
  ctx.lineTo(cx - 4.8, ay - 0.5);
  ctx.lineTo(cx - 7.4, ay - 1.2);
  ctx.lineTo(cx - 7.2, ay - 5.6);
  ctx.closePath();

  ctx.fillStyle = pal.body;
  ctx.fill();
  ctx.strokeStyle = pal.stroke;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Flat shoulder trim & waist belt
  ctx.fillStyle = pal.trim;
  ctx.fillRect(cx - 6.4, ay - 4.4, 3.2, 1.8);
  ctx.fillRect(cx + 3.2, ay - 4.4, 3.2, 1.8);

  ctx.fillStyle = pal.belt;
  ctx.fillRect(cx - 4.8, ay + 2.4, 9.6, 2.0);
  ctx.fillStyle = pal.buckle;
  ctx.fillRect(cx - 1.1, ay + 2.2, 2.2, 2.4);

  ctx.restore();
}

export function drawFallbackItem(ctx, cx, cy, obj, time, opts = {}) {
  const bob = opts.staticPose ? 0 : Math.sin(time * 3.5 + obj) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 2, 8, 4, 0, 0, Math.PI * 2); ctx.fill();

  if (GEM_IDS.has(obj)) {
    drawGem(ctx, cx, cy, obj, bob, time, opts);
  } else if (obj === OBJ.OSHIELD) {
    drawShield(ctx, cx, cy, bob);
  } else if (ARMOR_IDS.has(obj)) {
    drawArmor(ctx, cx, cy, obj, bob);
  } else if (obj >= OBJ.ORINGOFEXTRA && obj <= OBJ.ODAMRING) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy - 7 + bob, 5.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (POWERFUL_WEAPON_IDS.has(obj)) {
    drawPowerfulWeapon(ctx, cx, cy, bob);
  } else if (WEAPON_IDS.has(obj)) {
    drawRegularWeapon(ctx, cx, cy, bob);
  } else {
    drawRelicMedallion(ctx, cx, cy, bob);
  }
}

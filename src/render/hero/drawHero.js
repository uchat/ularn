import { OBJ } from '../../engine/constants.js';

function armorColors(wearObj, cls) {
  if (!wearObj) return { body: cls.tunic, trim: cls.cape };
  switch (wearObj) {
    case OBJ.OLEATHER: return { body: '#92400e', trim: '#78350f' };
    case OBJ.OSTUDLEATHER: return { body: '#78350f', trim: '#cbd5e1' };
    case OBJ.ORING: case OBJ.OCHAIN: return { body: '#64748b', trim: '#94a3b8' };
    case OBJ.OSPLINT: case OBJ.OPLATE: case OBJ.OPLATEARMOR: return { body: '#94a3b8', trim: '#e2e8f0' };
    case OBJ.OSSPLATE: return { body: '#e2e8f0', trim: '#38bdf8' };
    case OBJ.OELVENCHAIN: return { body: '#2dd4bf', trim: '#f0fdfa' };
    default: return { body: cls.tunic, trim: cls.cape };
  }
}

function drawHeadgear(ctx, helmet, headY, isBack, classDef) {
  switch (helmet) {
    case 'wizhat':
      ctx.fillStyle = '#312e81';
      ctx.beginPath();
      ctx.ellipse(0, headY - 5, 11, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-7, headY - 5);
      ctx.lineTo(1, headY - 21);
      ctx.lineTo(7, headY - 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-1, headY - 13, 2.5, 2.5);
      break;
    case 'horns':
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(-5, headY - 5); ctx.lineTo(-10, headY - 11); ctx.lineTo(-2, headY - 6);
      ctx.moveTo(5, headY - 5); ctx.lineTo(10, headY - 11); ctx.lineTo(2, headY - 6);
      ctx.fill();
      break;
    case 'dwarfhelm':
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(0, headY - 2, 7.5, Math.PI, 0);
      ctx.fill();
      if (!isBack) {
        ctx.fillStyle = classDef.hair;
        ctx.beginPath();
        ctx.moveTo(-4, headY + 3); ctx.lineTo(5, headY + 3); ctx.lineTo(1, headY + 11);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case 'hood':
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, headY - 1, 8, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();
      break;
    case 'bandana':
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-7, headY - 5, 14, 3);
      ctx.beginPath();
      ctx.moveTo(-7, headY - 4); ctx.lineTo(-13, headY - 1); ctx.lineTo(-11, headY - 6);
      ctx.fill();
      break;
    case 'circlet':
      ctx.fillStyle = classDef.hair;
      ctx.beginPath();
      ctx.arc(0, headY - 2, 7.2, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-6, headY - 5, 12, 2);
      break;
    case 'glasses':
      ctx.fillStyle = classDef.hair;
      ctx.beginPath();
      ctx.arc(0, headY - 3, 7, Math.PI, 0);
      ctx.fill();
      if (!isBack) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1;
        ctx.strokeRect(0.5, headY - 2.5, 3, 2.5);
        ctx.strokeRect(4, headY - 2.5, 3, 2.5);
      }
      break;
    default:
      ctx.fillStyle = classDef.hair;
      ctx.beginPath();
      ctx.arc(0, headY - 2.5, 7, Math.PI, 0);
      ctx.fill();
  }
}

export function drawHero(ctx, sx, sy, opts) {
  const {
    classDef,
    walkPhase = 0,
    walkAmt = 0,
    flipX = false,
    isBack = false,
    attackAmt = 0,
    deathAmt = 0,
    wieldObj = 0,
    wearObj = 0,
    hasShield = false,
    timers = {},
    time = 0,
    scale = 1,
  } = opts;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(scale, scale);

  if (deathAmt <= 0 && (timers.protection > 0 || timers.altPro > 0 || timers.globe > 0)) {
    const auraCol = timers.globe > 0 ? 'rgba(250,204,21,0.5)' : 'rgba(56,189,248,0.45)';
    ctx.strokeStyle = auraCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 1, 18 + Math.sin(time * 5) * 1.5, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (timers.invis > 0 && deathAmt <= 0) ctx.globalAlpha = 0.42;

  const aliveWalk = deathAmt > 0 ? 0 : walkAmt;
  const stride = Math.sin(walkPhase) * 6.5 * aliveWalk;
  const leftLift = Math.max(0, Math.cos(walkPhase)) * 4.5 * aliveWalk;
  const rightLift = Math.max(0, -Math.cos(walkPhase)) * 4.5 * aliveWalk;
  const bounce = Math.abs(Math.sin(walkPhase)) * 3.8 * aliveWalk;
  const idleBreathe = deathAmt > 0 ? 0 : Math.sin(time * 3.2) * 1.0 * (1 - aliveWalk);
  const bodyY = -bounce + idleBreathe;

  let fallProg = 0;
  if (deathAmt > 0) {
    if (deathAmt < 0.72) {
      const u = deathAmt / 0.72;
      fallProg = u * u * u;
    } else {
      const u = (deathAmt - 0.72) / 0.28;
      fallProg = 1 - Math.sin(u * Math.PI) * 0.08 * (1 - u);
    }
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  if (deathAmt > 0) {
    ctx.ellipse(-fallProg * 14, 3, 13 + fallProg * 10, 6.2 + fallProg * 1.5, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(0, 2, 13 - bounce * 0.4, 6.2 - bounce * 0.15, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  if (deathAmt > 0.65) {
    const pool = Math.min(1, (deathAmt - 0.65) / 0.35);
    ctx.fillStyle = `rgba(153, 27, 27, ${(0.45 * pool).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(-14, 3, 14 * pool, 6.5 * pool, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const dirSign = flipX ? -1 : 1;
  ctx.scale(dirSign, 1);

  if (deathAmt > 0) {
    ctx.translate(0, fallProg * 5);
    ctx.rotate(-fallProg * Math.PI * 0.48);
  } else {
    const lean = aliveWalk * 0.08 + Math.sin(attackAmt * Math.PI) * 0.22;
    ctx.rotate(lean);
  }

  const armCol = armorColors(wearObj, classDef);

  const drawCape = () => {
    const sway = Math.sin(walkPhase) * 3.5 * walkAmt + Math.sin(time * 2.5) * 1.2;
    ctx.fillStyle = classDef.cape;
    ctx.beginPath();
    ctx.moveTo(-6, -24 + bodyY);
    ctx.lineTo(6, -24 + bodyY);
    ctx.lineTo(9 - sway * 0.5, -5 + bodyY);
    ctx.lineTo(-10 - sway, -4 + bodyY);
    ctx.closePath();
    ctx.fill();
  };

  if (!isBack) drawCape();

  const drawLeg = (hipX, swingX, liftY, shade) => {
    ctx.strokeStyle = shade;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, -11 + bodyY);
    ctx.lineTo(hipX + swingX * 0.6, -5 + bodyY - liftY * 0.4);
    ctx.lineTo(hipX + swingX, 0 - liftY);
    ctx.stroke();
    ctx.fillStyle = '#291c12';
    ctx.beginPath();
    ctx.ellipse(hipX + swingX + 1.5, 0.5 - liftY, 3.6, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  drawLeg(-3.2, -stride, rightLift, '#1e293b');
  drawLeg(3.2, stride, leftLift, '#334155');

  ctx.fillStyle = armCol.body;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-8, -26 + bodyY, 16, 16, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#451a03';
  ctx.fillRect(-8, -14 + bodyY, 16, 3);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-1.5, -14 + bodyY, 3, 3);
  ctx.fillStyle = armCol.trim;
  ctx.fillRect(-6, -25 + bodyY, 12, 2.5);

  const offSwing = stride * 0.85;
  ctx.strokeStyle = armCol.body;
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, -23 + bodyY);
  ctx.lineTo(-10 - offSwing * 0.4, -14 + bodyY);
  ctx.stroke();
  if (hasShield) {
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-15 - offSwing * 0.3, -20 + bodyY, 8, 11, 3);
    ctx.fill();
    ctx.stroke();
  }

  const headY = -32 + bodyY;
  ctx.fillStyle = classDef.skin;
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, headY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (deathAmt > 0.2) {
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0.8, headY - 2); ctx.lineTo(3.2, headY + 0.4);
    ctx.moveTo(3.2, headY - 2); ctx.lineTo(0.8, headY + 0.4);
    ctx.moveTo(4.0, headY - 2); ctx.lineTo(6.4, headY + 0.4);
    ctx.moveTo(6.4, headY - 2); ctx.lineTo(4.0, headY + 0.4);
    ctx.stroke();
  } else if (!isBack) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(1.5, headY - 1.5, 1.8, 2);
    ctx.fillRect(4.5, headY - 1.5, 1.8, 2);
  }

  drawHeadgear(ctx, classDef.helmet, headY, isBack, classDef);
  if (isBack) drawCape();

  const attackSwing = Math.sin(attackAmt * Math.PI) * 1.4;
  const armAngle = -0.35 + (-stride * 0.08) + attackSwing;
  ctx.save();
  ctx.translate(7, -22 + bodyY);
  ctx.rotate(armAngle);
  ctx.strokeStyle = armCol.body;
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(4, 8);
  ctx.stroke();

  if (wieldObj) {
    ctx.translate(4, 8);
    if (wieldObj === OBJ.OLANCE) {
      ctx.save();
      ctx.rotate(0.76);
      ctx.shadowColor = '#dc2626';
      ctx.shadowBlur = 5;

      // Short dark grip & gold pommel behind hand
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-1.2, -1, 2.4, 5.5);
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.arc(0, 5.2, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Tapered blackened-steel conical lance (left lit, right shaded)
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(0, -23);
      ctx.lineTo(-3.5, -4);
      ctx.lineTo(0, -4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(0, -23);
      ctx.lineTo(3.5, -4);
      ctx.lineTo(0, -4);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-3.5, -4);
      ctx.lineTo(0, -23);
      ctx.lineTo(3.5, -4);
      ctx.stroke();

      // Thin glowing crimson centerline & tip
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(0, -4.5);
      ctx.lineTo(0, -21.5);
      ctx.stroke();

      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(0, -22.5, 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Flared crimson-and-gold vamplate handguard
      ctx.fillStyle = '#991b1b';
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-4.6, -4);
      ctx.lineTo(4.6, -4);
      ctx.lineTo(2.2, -1);
      ctx.lineTo(-2.2, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    } else if (wieldObj === OBJ.OSPEAR || wieldObj === OBJ.OPSTAFF) {
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(14, -14); ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.arc(15, -15, 3.2, 0, Math.PI * 2); ctx.fill();
    } else if (wieldObj === OBJ.OBATTLEAXE || wieldObj === OBJ.OHAMMER) {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(10, -10); ctx.stroke();
      ctx.fillStyle = wieldObj === OBJ.OHAMMER ? '#f59e0b' : '#cbd5e1';
      ctx.fillRect(7, -14, 7, 7);
    } else {
      const bladeCol = wieldObj === OBJ.OSWORD ? '#fde047'
        : wieldObj === OBJ.OVORPAL ? '#38bdf8'
        : wieldObj === OBJ.OSLAYER ? '#f43f5e'
        : '#e2e8f0';
      const len = wieldObj === OBJ.ODAGGER ? 10 : wieldObj === OBJ.O2SWORD ? 20 : 15;
      ctx.strokeStyle = bladeCol;
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.7, -len * 0.7); ctx.stroke();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-2, -3); ctx.lineTo(4, 3); ctx.stroke();
    }
  }
  ctx.restore();

  if (attackAmt > 0.05 && attackAmt < 0.95) {
    ctx.strokeStyle = `rgba(254, 240, 138, ${(Math.sin(attackAmt * Math.PI) * 0.85).toFixed(2)})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(10, -18, 17, -1.3, 0.9);
    ctx.stroke();
  }

  ctx.restore();
}

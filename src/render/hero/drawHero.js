import { OBJ } from '../../engine/constants.js';

let hurtFlashCanvas = null;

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
      // Silver-white wizard hair (full flowing hair in Back view; side lock + slender wispy beard in Front view)
      ctx.fillStyle = classDef.hair;
      if (isBack) {
        // Long flowing silver hair cascading down the back over the robe
        ctx.beginPath();
        ctx.moveTo(-7.2, headY - 4.2);
        ctx.lineTo(7.2, headY - 4.2);
        ctx.quadraticCurveTo(8.4, headY + 3.5, 6.2, headY + 14.8);
        ctx.quadraticCurveTo(3.8, headY + 18.2, 1.4, headY + 16.0);
        ctx.quadraticCurveTo(0, headY + 19.2, -1.6, headY + 16.2);
        ctx.quadraticCurveTo(-4.0, headY + 18.2, -6.2, headY + 14.8);
        ctx.quadraticCurveTo(-8.4, headY + 3.5, -7.2, headY - 4.2);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(-7.2, headY - 4.2);
        ctx.lineTo(-3.2, headY - 4.2);
        ctx.quadraticCurveTo(-4.0, headY + 2.0, -5.6, headY + 6.2);
        ctx.quadraticCurveTo(-8.0, headY + 3.8, -7.2, headY - 4.2);
        ctx.closePath();
        ctx.fill();

        // Slender, tapering silver wizard beard
        ctx.beginPath();
        ctx.moveTo(-1.4, headY + 2.6);
        ctx.quadraticCurveTo(2.6, headY + 1.8, 6.2, headY + 2.6);
        ctx.quadraticCurveTo(6.0, headY + 9.5, 2.2, headY + 17.2);
        ctx.quadraticCurveTo(-1.0, headY + 10.5, -1.4, headY + 2.6);
        ctx.closePath();
        ctx.fill();
      }

      // Wide brim & curved drooping wizard hat cone
      ctx.fillStyle = '#312e81';
      ctx.beginPath();
      ctx.ellipse(0, headY - 5, 11.4, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-6.8, headY - 5.2);
      ctx.quadraticCurveTo(-3.6, headY - 15.0, -4.8, headY - 20.5);
      ctx.quadraticCurveTo(4.6, headY - 18.5, 6.8, headY - 5.2);
      ctx.closePath();
      ctx.fill();

      // Curved gold hatband above the brim
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-6.7, headY - 5.5);
      ctx.quadraticCurveTo(0, headY - 4.2, 6.7, headY - 5.5);
      ctx.lineTo(6.3, headY - 7.3);
      ctx.quadraticCurveTo(0, headY - 6.0, -6.3, headY - 7.3);
      ctx.closePath();
      ctx.fill();

      // 4-point gold star on the front of the hat
      if (!isBack) {
        const sx = 1.0;
        const sy = headY - 12.2;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 2.8);
        ctx.lineTo(sx + 0.9, sy - 0.9);
        ctx.lineTo(sx + 2.8, sy);
        ctx.lineTo(sx + 0.9, sy + 0.9);
        ctx.lineTo(sx, sy + 2.8);
        ctx.lineTo(sx - 0.9, sy + 0.9);
        ctx.lineTo(sx - 2.8, sy);
        ctx.lineTo(sx - 0.9, sy - 0.9);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case 'horns':
      // Pointed ogre ears (both sides in Back view, left side in 3/4 Front view)
      ctx.fillStyle = classDef.skin;
      ctx.beginPath();
      ctx.moveTo(-6.4, headY - 1.4);
      ctx.lineTo(-10.2, headY - 2.4);
      ctx.lineTo(-7.2, headY + 1.6);
      ctx.closePath();
      if (isBack) {
        ctx.moveTo(6.4, headY - 1.4);
        ctx.lineTo(10.2, headY - 2.4);
        ctx.lineTo(7.2, headY + 1.6);
        ctx.closePath();
      }
      ctx.fill();

      // Shaggy dark hair (full coarse mane in Back view, rough back-crown tuft in Front view)
      ctx.fillStyle = classDef.hair;
      if (isBack) {
        ctx.beginPath();
        ctx.arc(0, headY - 0.8, 7.2, Math.PI * 0.88, Math.PI * 2.12);
        ctx.lineTo(6.6, headY + 4.4);
        ctx.lineTo(3.5, headY + 5.8);
        ctx.lineTo(0.8, headY + 4.5);
        ctx.lineTo(-1.8, headY + 6.0);
        ctx.lineTo(-4.8, headY + 4.6);
        ctx.lineTo(-6.8, headY + 3.4);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, headY - 1.0, 7.2, Math.PI * 0.96, Math.PI * 1.65);
        ctx.lineTo(-1.2, headY - 4.8);
        ctx.lineTo(-5.8, headY - 3.6);
        ctx.closePath();
        ctx.fill();
      }

      // Compact curved ivory horns (Front & Back)
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(-5.2, headY - 4.6);
      ctx.quadraticCurveTo(-8.0, headY - 6.2, -7.2, headY - 10.0);
      ctx.quadraticCurveTo(-5.4, headY - 8.2, -2.6, headY - 6.4);
      ctx.closePath();
      ctx.moveTo(5.2, headY - 4.6);
      ctx.quadraticCurveTo(8.0, headY - 6.2, 7.2, headY - 10.0);
      ctx.quadraticCurveTo(5.4, headY - 8.2, 2.6, headY - 6.4);
      ctx.closePath();
      ctx.fill();

      if (!isBack) {
        // Heavy scowling brow ridge over the eyes
        ctx.fillStyle = '#4d6b35';
        ctx.beginPath();
        ctx.moveTo(0.4, headY - 3.3);
        ctx.lineTo(3.9, headY - 2.3);
        ctx.lineTo(6.9, headY - 3.1);
        ctx.lineTo(6.8, headY - 1.5);
        ctx.lineTo(3.9, headY - 1.0);
        ctx.lineTo(0.6, headY - 1.7);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case 'dwarfhelm':
      if (isBack) {
        // Thick copper hair spilling out beneath the back of the helm
        ctx.fillStyle = classDef.hair;
        ctx.beginPath();
        ctx.moveTo(-7.2, headY - 1.5);
        ctx.lineTo(7.2, headY - 1.5);
        ctx.lineTo(7.6, headY + 4.8);
        ctx.quadraticCurveTo(3.8, headY + 7.2, 0, headY + 6.2);
        ctx.quadraticCurveTo(-3.8, headY + 7.2, -7.6, headY + 4.8);
        ctx.closePath();
        ctx.fill();
      } else {
        // Full bushy beard wrapping cheeks and chin down toward the belt
        ctx.fillStyle = classDef.hair;
        ctx.beginPath();
        ctx.moveTo(-6.6, headY - 1.8);
        ctx.quadraticCurveTo(-7.2, headY + 5.5, -4.6, headY + 10.5);
        ctx.quadraticCurveTo(-2.4, headY + 14.8, 1.2, headY + 15.0);
        ctx.quadraticCurveTo(5.0, headY + 14.5, 6.4, headY + 9.5);
        ctx.quadraticCurveTo(7.4, headY + 5.2, 6.8, headY + 1.6);
        ctx.lineTo(4.6, headY + 2.2);
        ctx.lineTo(-0.5, headY + 1.8);
        ctx.lineTo(-3.6, headY - 1.8);
        ctx.closePath();
        ctx.fill();

        // Sweeping darker-copper mustache
        ctx.fillStyle = '#c2410c';
        ctx.beginPath();
        ctx.moveTo(3.4, headY + 1.4);
        ctx.quadraticCurveTo(0.2, headY + 1.4, -1.6, headY + 4.4);
        ctx.quadraticCurveTo(1.0, headY + 4.2, 3.4, headY + 3.0);
        ctx.quadraticCurveTo(5.6, headY + 4.2, 7.6, headY + 4.0);
        ctx.quadraticCurveTo(6.6, headY + 1.4, 3.4, headY + 1.4);
        ctx.closePath();
        ctx.fill();
      }

      // Forged steel dome
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(0, headY - 2.2, 7.6, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      // Raised steel center crown ridge (follows 3/4 dome meridian to noseguard in Front view)
      if (isBack) {
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.roundRect(-1.2, headY - 10.4, 2.4, 7.2, 1.2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-0.2, headY - 9.5);
        ctx.quadraticCurveTo(3.9, headY - 8.6, 3.9, headY - 3.2);
        ctx.stroke();
        ctx.restore();
      }

      // Cheek-guard (Front) or flared neck-guard flange (Back)
      ctx.fillStyle = '#64748b';
      if (isBack) {
        ctx.beginPath();
        ctx.moveTo(-7.8, headY - 2.2);
        ctx.lineTo(7.8, headY - 2.2);
        ctx.lineTo(8.4, headY + 0.4);
        ctx.lineTo(-8.4, headY + 0.4);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-7.7, headY - 2.0, 2.4, 3.4);
      }

      // Bronze brow band
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-8.0, headY - 3.4, 16.0, 2.0);

      // Steel noseguard between the eyes (Front view)
      if (!isBack) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(3.35, headY - 2.0, 1.1, 3.2);
      }
      break;
    case 'hood':
      if (isBack) {
        // Full draped assassin hood covering the head down into the cowl shoulders
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(-7.8, headY + 6.8);
        ctx.quadraticCurveTo(-8.8, headY - 1.5, -7.2, headY - 5.8);
        ctx.quadraticCurveTo(-4.8, headY - 10.6, -1.6, headY - 12.2);
        ctx.quadraticCurveTo(3.8, headY - 10.4, 7.2, headY - 5.6);
        ctx.quadraticCurveTo(8.8, headY - 1.5, 7.8, headY + 6.8);
        ctx.quadraticCurveTo(0, headY + 9.2, -7.8, headY + 6.8);
        ctx.closePath();
        ctx.fill();

        // Subtle darker center hood fold seam
        ctx.save();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-1.4, headY - 11.4);
        ctx.quadraticCurveTo(0, headY - 2.0, 0, headY + 7.6);
        ctx.stroke();
        ctx.restore();
      } else {
        // Lower-face dark stealth cloth mask (leaves only eyes peeking out)
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(-5.0, headY + 1.6);
        ctx.quadraticCurveTo(3.4, headY + 0.8, 7.1, headY + 1.5);
        ctx.arc(0, headY, 7.2, 0.21, Math.PI * 0.78);
        ctx.closePath();
        ctx.fill();

        // Subtle cloth fold rim along top of mask
        ctx.save();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-4.4, headY + 1.7);
        ctx.quadraticCurveTo(3.4, headY + 1.0, 6.8, headY + 1.6);
        ctx.stroke();
        ctx.restore();

        // Pointed thief/assassin cowl hood framing the eyes
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(-7.6, headY + 5.8);
        ctx.quadraticCurveTo(-9.0, headY - 2.4, -7.8, headY - 7.0);
        ctx.quadraticCurveTo(-7.2, headY - 10.6, -5.6, headY - 11.8);
        ctx.quadraticCurveTo(2.6, headY - 10.4, 7.6, headY - 3.4);
        ctx.lineTo(7.4, headY - 2.1);
        ctx.quadraticCurveTo(3.4, headY - 3.0, -1.6, headY - 2.2);
        ctx.quadraticCurveTo(-4.0, headY - 1.2, -4.4, headY + 6.4);
        ctx.closePath();
        ctx.fill();

        // Deep hood inner shadow just above the eyes
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(-3.4, headY - 2.0);
        ctx.quadraticCurveTo(3.2, headY - 3.0, 7.2, headY - 2.2);
        ctx.lineTo(6.9, headY - 1.3);
        ctx.quadraticCurveTo(3.2, headY - 2.1, -2.6, headY - 1.1);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case 'bandana':
      // Shaggy 80s dark hair (back mullet in Back view, crown + left side hair in Front view)
      ctx.fillStyle = classDef.hair;
      if (isBack) {
        ctx.beginPath();
        ctx.arc(0, headY - 1.0, 7.4, Math.PI * 0.9, Math.PI * 2.1);
        ctx.lineTo(7.4, headY + 5.2);
        ctx.lineTo(4.4, headY + 6.8);
        ctx.lineTo(2.0, headY + 5.4);
        ctx.lineTo(-0.4, headY + 7.2);
        ctx.lineTo(-3.2, headY + 5.5);
        ctx.lineTo(-6.2, headY + 6.6);
        ctx.lineTo(-7.6, headY + 4.4);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, headY - 1.2, 7.4, Math.PI * 0.92, Math.PI * 1.96);
        ctx.lineTo(6.8, headY - 4.0);
        ctx.lineTo(-3.6, headY - 3.8);
        ctx.lineTo(-4.2, headY + 2.4);
        ctx.lineTo(-5.8, headY + 6.2);
        ctx.lineTo(-7.8, headY + 4.2);
        ctx.closePath();
        ctx.fill();
      }
      // Tousled crown tufts (visible from both Front and Back)
      ctx.beginPath();
      ctx.moveTo(-4.5, headY - 7.0);
      ctx.lineTo(-2.5, headY - 9.8);
      ctx.lineTo(-0.4, headY - 8.2);
      ctx.lineTo(1.8, headY - 10.0);
      ctx.lineTo(3.6, headY - 7.8);
      ctx.lineTo(5.6, headY - 8.6);
      ctx.lineTo(5.4, headY - 6.0);
      ctx.closePath();
      ctx.fill();

      // Red headband wrap
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-7.4, headY - 5.2, 14.8, 2.8);

      if (isBack) {
        // Centered back knot + twin hanging bandana tails
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.moveTo(-0.4, headY - 3.4);
        ctx.lineTo(-4.4, headY + 1.6);
        ctx.lineTo(-2.2, headY + 2.0);
        ctx.lineTo(0.4, headY - 2.8);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(0.4, headY - 3.4);
        ctx.lineTo(4.4, headY + 1.4);
        ctx.lineTo(2.2, headY + 1.9);
        ctx.lineTo(-0.4, headY - 2.8);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, headY - 3.8, 1.7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Back-left knot + twin fluttering bandana tails
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.moveTo(-7.2, headY - 3.6);
        ctx.lineTo(-13.8, headY - 0.6);
        ctx.lineTo(-12.2, headY - 3.2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(-7.2, headY - 4.2);
        ctx.lineTo(-14.6, headY - 4.6);
        ctx.lineTo(-12.8, headY - 6.6);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.arc(-7.4, headY - 3.8, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'circlet':
      // Sleek long golden-blonde hair (flowing straight over cloak in Back view; swept bangs + shoulder lock in Front view)
      ctx.fillStyle = classDef.hair;
      if (isBack) {
        ctx.beginPath();
        ctx.arc(0, headY - 0.8, 7.3, Math.PI * 0.92, Math.PI * 2.08);
        ctx.lineTo(6.4, headY + 13.8);
        ctx.quadraticCurveTo(0, headY + 17.0, -6.4, headY + 13.8);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, headY - 1.0, 7.3, Math.PI * 0.92, Math.PI * 1.94);
        ctx.quadraticCurveTo(3.4, headY - 4.4, -0.8, headY - 3.2);
        ctx.quadraticCurveTo(-3.2, headY - 2.2, -4.0, headY + 2.6);
        ctx.lineTo(-4.8, headY + 11.4);
        ctx.quadraticCurveTo(-7.6, headY + 9.4, -7.8, headY + 2.4);
        ctx.closePath();
        ctx.fill();
      }

      // Sleek pointed elf ears peeking through the hair
      ctx.fillStyle = classDef.skin;
      ctx.beginPath();
      ctx.moveTo(-6.2, headY - 1.2);
      ctx.lineTo(-11.8, headY - 3.6);
      ctx.lineTo(-6.8, headY + 1.0);
      ctx.closePath();
      if (isBack) {
        ctx.moveTo(6.2, headY - 1.2);
        ctx.lineTo(11.8, headY - 3.6);
        ctx.lineTo(6.8, headY + 1.0);
        ctx.closePath();
      }
      ctx.fill();

      // High-contrast silver circlet band
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-6.8, headY - 4.8);
      ctx.quadraticCurveTo(0, headY - 3.6, 6.8, headY - 4.8);
      ctx.stroke();

      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-6.6, headY - 5.0);
      ctx.quadraticCurveTo(0, headY - 3.8, 6.6, headY - 5.0);
      ctx.stroke();
      ctx.restore();

      // Emerald diamond gem on the forehead (Front view, aligned above the eyes)
      if (!isBack) {
        const gx = 3.6;
        const gy = headY - 4.2;
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.moveTo(gx, gy - 1.9);
        ctx.lineTo(gx + 1.5, gy);
        ctx.lineTo(gx, gy + 1.9);
        ctx.lineTo(gx - 1.5, gy);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case 'glasses':
      ctx.fillStyle = classDef.hair;
      if (isBack) {
        // Full back-of-head hair down to the nape
        ctx.beginPath();
        ctx.arc(0, headY - 0.5, 7.2, Math.PI * 0.82, Math.PI * 2.18);
        ctx.quadraticCurveTo(0, headY + 5.2, -6.08, headY + 3.36);
        ctx.closePath();
        ctx.fill();
      } else {
        // Swept side-parted hair with left temple/sideburn
        ctx.beginPath();
        ctx.arc(0, headY - 0.8, 7.3, Math.PI * 0.88, Math.PI * 1.92);
        ctx.quadraticCurveTo(3.2, headY - 4.4, -0.5, headY - 3.4);
        ctx.quadraticCurveTo(-3.4, headY - 2.6, -4.4, headY + 1.6);
        ctx.closePath();
        ctx.fill();
      }
      // Signature messy cowlick tuft (visible from both Front and Back)
      ctx.beginPath();
      ctx.moveTo(-2.4, headY - 7.4);
      ctx.quadraticCurveTo(-1.8, headY - 11.2, 0.8, headY - 10.6);
      ctx.quadraticCurveTo(-0.2, headY - 9.0, 0.4, headY - 7.6);
      ctx.quadraticCurveTo(1.8, headY - 10.0, 3.6, headY - 9.0);
      ctx.quadraticCurveTo(2.0, headY - 8.0, 2.2, headY - 7.2);
      ctx.closePath();
      ctx.fill();

      if (!isBack) {
        // Subtle pale lens tint
        ctx.fillStyle = 'rgba(224, 242, 254, 0.32)';
        ctx.beginPath();
        ctx.roundRect(0.6, headY - 2.5, 3.2, 3.4, 0.7);
        ctx.roundRect(4.2, headY - 2.5, 2.7, 3.4, 0.7);
        ctx.fill();

        // Dark horn-rimmed frames + temple arm
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(-4.8, headY - 1.1);
        ctx.lineTo(0.6, headY - 1.1);
        ctx.roundRect(0.6, headY - 2.5, 3.2, 3.4, 0.7);
        ctx.roundRect(4.2, headY - 2.5, 2.7, 3.4, 0.7);
        ctx.stroke();

        // Classic white tape bridge
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(3.55, headY - 1.6, 0.9, 1.3);

        // Flat red bow tie at the neckline (stays visible over armor)
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(-2.2, headY + 6.2);
        ctx.lineTo(0.8, headY + 7.8);
        ctx.lineTo(-2.2, headY + 9.4);
        ctx.closePath();
        ctx.moveTo(4.2, headY + 6.2);
        ctx.lineTo(1.2, headY + 7.8);
        ctx.lineTo(4.2, headY + 9.4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(0.2, headY + 7.0, 1.6, 1.6);
      }
      break;
    case 'ridge':
      // Wild, voluminous dark Klingon mane
      ctx.fillStyle = classDef.hair;
      if (isBack) {
        ctx.beginPath();
        ctx.arc(0, headY - 1.2, 7.6, Math.PI * 0.88, Math.PI * 2.12);
        ctx.lineTo(8.8, headY + 3.4);
        ctx.lineTo(7.4, headY + 7.6);
        ctx.lineTo(4.6, headY + 6.2);
        ctx.lineTo(2.4, headY + 8.6);
        ctx.lineTo(0, headY + 6.6);
        ctx.lineTo(-2.6, headY + 8.6);
        ctx.lineTo(-4.8, headY + 6.2);
        ctx.lineTo(-7.6, headY + 7.6);
        ctx.lineTo(-8.8, headY + 3.4);
        ctx.closePath();
        ctx.fill();
      } else {
        // Swept-back dark hair leaving the ridged forehead exposed
        ctx.beginPath();
        ctx.arc(0, headY - 1.2, 7.5, Math.PI * 0.90, Math.PI * 1.62);
        ctx.quadraticCurveTo(1.2, headY - 7.8, -1.2, headY - 5.6);
        ctx.quadraticCurveTo(-3.6, headY - 3.6, -4.4, headY + 2.0);
        ctx.lineTo(-5.4, headY + 8.2);
        ctx.lineTo(-7.6, headY + 6.4);
        ctx.lineTo(-8.8, headY + 7.4);
        ctx.lineTo(-8.6, headY + 2.2);
        ctx.closePath();
        ctx.fill();

        // Sculpted Klingon forehead cranial ridges + stern brow
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#5c361e';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0.8, headY - 5.2);
        ctx.lineTo(3.2, headY - 4.5);
        ctx.lineTo(4.8, headY - 5.1);
        ctx.moveTo(0.6, headY - 3.5);
        ctx.lineTo(3.6, headY - 2.8);
        ctx.lineTo(5.8, headY - 3.4);
        ctx.stroke();

        ctx.strokeStyle = '#c28c66';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(1.0, headY - 5.8);
        ctx.lineTo(3.2, headY - 5.1);
        ctx.lineTo(4.6, headY - 5.7);
        ctx.moveTo(0.8, headY - 4.1);
        ctx.lineTo(3.6, headY - 3.4);
        ctx.lineTo(5.6, headY - 4.0);
        ctx.stroke();

        ctx.strokeStyle = classDef.hair;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(1.2, headY - 2.1);
        ctx.lineTo(3.9, headY - 1.5);
        ctx.lineTo(6.4, headY - 2.0);
        ctx.stroke();
        ctx.restore();

        // Sharp trim Klingon goatee hugging the chin
        ctx.fillStyle = classDef.hair;
        ctx.beginPath();
        ctx.moveTo(0.4, headY + 3.4);
        ctx.quadraticCurveTo(3.6, headY + 2.8, 6.2, headY + 3.4);
        ctx.quadraticCurveTo(5.8, headY + 6.4, 3.6, headY + 8.0);
        ctx.quadraticCurveTo(1.2, headY + 6.6, 0.4, headY + 3.4);
        ctx.closePath();
        ctx.fill();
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
    hurtFlash = 0,
    hurtFlashColor = '#ffffff',
    skipGround = false,
  } = opts;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(scale, scale);

  if (!skipGround && deathAmt <= 0 && (timers.protection > 0 || timers.altPro > 0 || timers.globe > 0)) {
    const auraCol = timers.globe > 0 ? 'rgba(250,204,21,0.5)' : 'rgba(56,189,248,0.45)';
    ctx.strokeStyle = auraCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 1, 18 + Math.sin(time * 5) * 1.5, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (!skipGround && deathAmt <= 0 && timers.invis > 0) {
    const hasSolidAura = timers.protection > 0 || timers.altPro > 0 || timers.globe > 0;
    const rx = hasSolidAura ? 22 : 18.5;
    const ry = rx * 0.5;
    const fadingSoon = timers.invis <= 5;
    const ringAlpha = fadingSoon
      ? (0.42 + 0.48 * (0.5 + 0.5 * Math.sin(time * 14)))
      : (0.72 + 0.14 * Math.sin(time * 3.5));
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = -time * (fadingSoon ? 22 : 11);
    ctx.strokeStyle = fadingSoon
      ? `rgba(186, 230, 253, ${ringAlpha.toFixed(2)})`
      : `rgba(226, 232, 240, ${ringAlpha.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 1, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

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

  if (!skipGround) {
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

  const isOgre = classDef.helmet === 'horns';
  const isKlingon = classDef.helmet === 'ridge';
  const isElf = classDef.helmet === 'circlet';
  const isRogue = classDef.helmet === 'hood';
  if (classDef.helmet === 'dwarfhelm') {
    ctx.scale(1.1, 0.86);
  } else if (isOgre) {
    ctx.scale(1.18, 1.12);
  } else if (isKlingon) {
    ctx.scale(1.06, 1.04);
  } else if (isElf) {
    ctx.scale(0.92, 1.05);
  } else if (isRogue) {
    ctx.scale(0.95, 0.98);
  }

  const isRambo = Boolean(classDef.rambo || classDef.helmet === 'bandana');
  const isShirtless = isRambo && !wearObj;
  const isBareOgre = isOgre && !wearObj;
  const isWizard = classDef.helmet === 'wizhat';
  const isWizardRobe = isWizard && !wearObj;
  const hasCape = !isRambo && !isWizard;
  const armCol = isShirtless
    ? { body: classDef.skin, trim: null }
    : armorColors(wearObj, classDef);
  const armStroke = isBareOgre ? classDef.skin : armCol.body;
  const armWidth = isBareOgre ? 4.4 : 3.8;

  const drawCape = () => {
    const sway = Math.sin(walkPhase) * 3.5 * walkAmt + Math.sin(time * 2.5) * 1.2;
    ctx.fillStyle = classDef.cape;
    ctx.beginPath();
    ctx.moveTo(-6, -24 + bodyY);
    ctx.lineTo(6, -24 + bodyY);
    if (isOgre) {
      ctx.lineTo(9.5 - sway * 0.5, -7 + bodyY);
      ctx.lineTo(6.2 - sway * 0.6, -9.5 + bodyY);
      ctx.lineTo(3.5 - sway * 0.7, -5.5 + bodyY);
      ctx.lineTo(0 - sway * 0.75, -8.5 + bodyY);
      ctx.lineTo(-3.8 - sway * 0.85, -4.8 + bodyY);
      ctx.lineTo(-6.8 - sway * 0.9, -8.0 + bodyY);
      ctx.lineTo(-10.5 - sway, -5.5 + bodyY);
    } else if (isElf) {
      ctx.lineTo(8.2 - sway * 0.5, -6.5 + bodyY);
      ctx.lineTo(0 - sway * 0.75, -2.4 + bodyY);
      ctx.lineTo(-9.0 - sway, -6.0 + bodyY);
    } else if (isRogue) {
      ctx.lineTo(8.4 - sway * 0.5, -7.2 + bodyY);
      ctx.lineTo(1.2 - sway * 0.68, -6.4 + bodyY);
      ctx.lineTo(-0.2 - sway * 0.72, -10.2 + bodyY);
      ctx.lineTo(-1.8 - sway * 0.78, -6.2 + bodyY);
      ctx.lineTo(-9.2 - sway, -6.8 + bodyY);
    } else {
      ctx.lineTo(9 - sway * 0.5, -5 + bodyY);
      ctx.lineTo(-10 - sway, -4 + bodyY);
    }
    ctx.closePath();
    ctx.fill();
    if (isElf) {
      ctx.save();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(7.8 - sway * 0.5, -6.8 + bodyY);
      ctx.lineTo(0 - sway * 0.75, -2.9 + bodyY);
      ctx.lineTo(-8.6 - sway, -6.3 + bodyY);
      ctx.stroke();
      ctx.restore();
    } else if (isRogue) {
      ctx.save();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(8.0 - sway * 0.5, -7.5 + bodyY);
      ctx.lineTo(1.2 - sway * 0.68, -6.8 + bodyY);
      ctx.moveTo(-1.8 - sway * 0.78, -6.6 + bodyY);
      ctx.lineTo(-8.8 - sway, -7.1 + bodyY);
      ctx.stroke();
      ctx.restore();
    }
    if (isBack && isOgre) {
      ctx.fillStyle = '#b08968';
      ctx.fillRect(-6.4, -24.5 + bodyY, 12.8, 2.6);
    }
  };

  if (!isBack && hasCape) drawCape();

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

  drawLeg(-3.2, -stride, rightLift, isRambo ? '#36452b' : isElf ? '#065f46' : isRogue ? '#0f172a' : '#1e293b');
  drawLeg(3.2, stride, leftLift, isRambo ? '#4a5d3b' : isElf ? '#047857' : isRogue ? '#1e293b' : '#334155');

  ctx.fillStyle = armCol.body;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  if (isWizardRobe) {
    const hemSway = Math.sin(walkPhase) * 1.4 * aliveWalk;
    ctx.beginPath();
    ctx.moveTo(-5.0, -26 + bodyY);
    ctx.lineTo(5.0, -26 + bodyY);
    ctx.quadraticCurveTo(8.0, -26 + bodyY, 8.0, -22 + bodyY);
    ctx.lineTo(10.2 + hemSway * 0.4, -2.5 + bodyY);
    ctx.quadraticCurveTo(hemSway * 0.45, -1.2 + bodyY, -10.2 + hemSway * 0.5, -2.5 + bodyY);
    ctx.lineTo(-8.0, -22 + bodyY);
    ctx.quadraticCurveTo(-8.0, -26 + bodyY, -5.0, -26 + bodyY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.fillRect(-9.2 + hemSway * 0.45, -4.4 + bodyY, 18.4, 1.5);
    if (!isBack) {
      ctx.fillRect(-1.1, -24.5 + bodyY, 2.2, 21.5);
    }
  } else {
    ctx.beginPath();
    ctx.roundRect(-8, -26 + bodyY, 16, 16, 4);
    ctx.fill();
    ctx.stroke();
  }

  if (isShirtless) {
    // Olive fatigues waistband beneath the belt
    ctx.fillStyle = '#36452b';
    ctx.beginPath();
    ctx.roundRect(-7.4, -12 + bodyY, 14.8, 2.2, 1.5);
    ctx.fill();

    // Diagonal ammo bandolier across bare chest / back
    const sx0 = isBack ? 6.4 : -6.4;
    const sy0 = -25.0 + bodyY;
    const sx1 = isBack ? -6.8 : 6.8;
    const sy1 = -14.0 + bodyY;
    ctx.save();
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(sx0, sy0);
    ctx.lineTo(sx1, sy1);
    ctx.stroke();

    const nx = isBack ? 0.64 : -0.64;
    const ny = 0.77;
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const t of [0.2, 0.42, 0.64, 0.85]) {
      const bx = sx0 + (sx1 - sx0) * t;
      const by = sy0 + (sy1 - sy0) * t;
      ctx.moveTo(bx - nx * 1.2, by - ny * 1.2);
      ctx.lineTo(bx + nx * 1.2, by + ny * 1.2);
    }
    ctx.stroke();
    ctx.restore();
  }

  if (isBareOgre && !isBack) {
    // Bare green upper-right shoulder matching the diagonal pelt cut
    ctx.fillStyle = classDef.skin;
    ctx.beginPath();
    ctx.moveTo(-2.8, -25.4 + bodyY);
    ctx.lineTo(4.2, -25.4 + bodyY);
    ctx.quadraticCurveTo(7.4, -25.4 + bodyY, 7.4, -22.2 + bodyY);
    ctx.lineTo(7.4, -18.8 + bodyY);
    ctx.closePath();
    ctx.fill();

    // Shaggy tan fur trim overlapping the diagonal pelt neckline and wrapping under the right arm
    ctx.fillStyle = '#b08968';
    ctx.beginPath();
    ctx.moveTo(-7.4, -22.6 + bodyY);
    ctx.quadraticCurveTo(-7.4, -25.4 + bodyY, -4.2, -25.4 + bodyY);
    ctx.lineTo(-2.4, -25.4 + bodyY);
    ctx.lineTo(7.4, -18.8 + bodyY);
    ctx.lineTo(7.4, -16.4 + bodyY);
    ctx.lineTo(4.6, -18.0 + bodyY);
    ctx.lineTo(2.4, -17.6 + bodyY);
    ctx.lineTo(-0.4, -20.2 + bodyY);
    ctx.lineTo(-3.2, -20.0 + bodyY);
    ctx.lineTo(-5.4, -22.0 + bodyY);
    ctx.lineTo(-7.4, -21.2 + bodyY);
    ctx.closePath();
    ctx.fill();
  }

  if (isKlingon && !isBack) {
    // Wide ribbed metallic silver Klingon baldric sash (stays visible over armor)
    const kx0 = -5.6;
    const ky0 = -25.2 + bodyY;
    const kx1 = 6.6;
    const ky1 = -13.8 + bodyY;
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(kx0, ky0);
    ctx.lineTo(kx1, ky1);
    ctx.stroke();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(kx0, ky0);
    ctx.lineTo(kx1, ky1);
    ctx.stroke();

    // Articulated metallic rib notches
    const knx = -0.68;
    const kny = 0.73;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (const t of [0.22, 0.44, 0.66, 0.84]) {
      const rx = kx0 + (kx1 - kx0) * t;
      const ry = ky0 + (ky1 - ky0) * t;
      ctx.moveTo(rx - knx * 1.6, ry - kny * 1.6);
      ctx.lineTo(rx + knx * 1.6, ry + kny * 1.6);
    }
    ctx.stroke();

    // Gold warrior crest diamond at mid-chest
    const cx = kx0 + (kx1 - kx0) * 0.44;
    const cy = ky0 + (ky1 - ky0) * 0.44;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 1.9);
    ctx.lineTo(cx + 1.9, cy);
    ctx.lineTo(cx, cy + 1.9);
    ctx.lineTo(cx - 1.9, cy);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (isWizardRobe) {
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(-8.6, -14.5 + bodyY, 17.2, 2.8);
    if (!isBack) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-1.6, -14.5 + bodyY, 3.2, 2.8);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(1.4, -11.7 + bodyY, 1.6, 4.8);
    }
  } else {
    ctx.fillStyle = isRogue ? '#1e293b' : '#451a03';
    ctx.fillRect(-8, -14 + bodyY, 16, 3);
    if (!isBack) {
      ctx.fillStyle = isBareOgre ? '#d6d3d1' : isRogue ? '#64748b' : '#facc15';
      ctx.fillRect(-1.5, -14 + bodyY, 3, 3);
    }
  }
  if (isElf && !isBack) {
    // Emerald cloak shoulder collar & silver leaf brooch (stays visible over Leather Armor)
    ctx.fillStyle = classDef.cape;
    ctx.beginPath();
    ctx.moveTo(-7.2, -25.4 + bodyY);
    ctx.lineTo(7.2, -25.4 + bodyY);
    ctx.lineTo(6.2, -22.2 + bodyY);
    ctx.lineTo(1.0, -20.6 + bodyY);
    ctx.lineTo(-6.2, -22.4 + bodyY);
    ctx.closePath();
    ctx.fill();

    const bx = 1.0;
    const by = -22.4 + bodyY;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(bx, by - 2.0);
    ctx.lineTo(bx + 1.8, by);
    ctx.lineTo(bx, by + 2.0);
    ctx.lineTo(bx - 1.8, by);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#10b981';
    ctx.fillRect(bx - 0.6, by - 0.6, 1.2, 1.2);
  } else if (isRogue && !isBack) {
    // Draped shadow-slate cowl mantle connecting hood into shoulders (visible over Leather Armor)
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-7.4, -25.4 + bodyY);
    ctx.lineTo(7.4, -25.4 + bodyY);
    ctx.lineTo(6.4, -21.2 + bodyY);
    ctx.quadraticCurveTo(1.4, -19.0 + bodyY, -6.4, -21.0 + bodyY);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-6.4, -21.0 + bodyY);
    ctx.quadraticCurveTo(1.4, -19.0 + bodyY, 6.4, -21.2 + bodyY);
    ctx.stroke();
    ctx.restore();
  } else if (armCol.trim && !isBareOgre && !isKlingon) {
    ctx.fillStyle = armCol.trim;
    ctx.fillRect(-6, -25 + bodyY, 12, 2.5);
  }

  const offSwing = stride * 0.85;
  ctx.strokeStyle = armStroke;
  ctx.lineWidth = armWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, -23 + bodyY);
  ctx.lineTo(-10 - offSwing * 0.4, -14 + bodyY);
  ctx.stroke();
  if (hasShield) {
    const shx = -11 - offSwing * 0.3;
    const shy = -14.5 + bodyY;
    ctx.save();
    // Pointed medieval heater shield matching OBJ.OSHIELD in items.js
    ctx.beginPath();
    ctx.moveTo(shx - 5.2, shy - 5.6);
    ctx.lineTo(shx + 5.2, shy - 5.6);
    ctx.quadraticCurveTo(shx + 5.2, shy + 1.7, shx, shy + 6.2);
    ctx.quadraticCurveTo(shx - 5.2, shy + 1.7, shx - 5.2, shy - 5.6);
    ctx.closePath();

    ctx.fillStyle = '#94a3b8';
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.3;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Vertical highlight rib & gold center boss
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(shx, shy - 4.4);
    ctx.lineTo(shx, shy + 4.8);
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(shx, shy - 0.7, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const attackSwing = Math.sin(attackAmt * Math.PI) * 1.4;
  const armAngle = -0.35 + (-stride * 0.08) + attackSwing;
  ctx.save();
  ctx.translate(7, -22 + bodyY);
  ctx.rotate(armAngle);
  ctx.strokeStyle = armStroke;
  ctx.lineWidth = armWidth;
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
    } else if (wieldObj === OBJ.OSLAYER) {
      ctx.save();
      ctx.rotate(0.76);
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 5;

      // Deep royal-violet wrapped grip & faceted gold diamond pommel behind hand
      ctx.fillStyle = '#4c1d95';
      ctx.fillRect(-1.25, -1.0, 2.5, 5.0);
      ctx.fillStyle = '#7e22ce';
      ctx.fillRect(-1.25, 1.0, 2.5, 1.0);

      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, 3.6);
      ctx.lineTo(1.9, 5.2);
      ctx.lineTo(0, 6.8);
      ctx.lineTo(-1.9, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Broad, double-faceted silver-white greatsword blade with flared ricasso barbs
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(0, -22.5);
      ctx.lineTo(-2.8, -18.0);
      ctx.lineTo(-2.3, -9.2);
      ctx.lineTo(-3.6, -6.2);
      ctx.lineTo(-2.3, -2.6);
      ctx.lineTo(0, -2.6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(0, -22.5);
      ctx.lineTo(2.8, -18.0);
      ctx.lineTo(2.3, -9.2);
      ctx.lineTo(3.6, -6.2);
      ctx.lineTo(2.3, -2.6);
      ctx.lineTo(0, -2.6);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(0, -22.5);
      ctx.lineTo(-2.8, -18.0);
      ctx.lineTo(-2.3, -9.2);
      ctx.lineTo(-3.6, -6.2);
      ctx.lineTo(-2.3, -2.6);
      ctx.lineTo(2.3, -2.6);
      ctx.lineTo(3.6, -6.2);
      ctx.lineTo(2.3, -9.2);
      ctx.lineTo(2.8, -18.0);
      ctx.closePath();
      ctx.stroke();

      // Luminous arcane-violet fuller & tip spark
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, -3.2);
      ctx.lineTo(0, -19.5);
      ctx.stroke();

      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(0, -3.8);
      ctx.lineTo(0, -18.8);
      ctx.stroke();

      ctx.fillStyle = '#e9d5ff';
      ctx.beginPath();
      ctx.arc(0, -21.0, 1.0, 0, Math.PI * 2);
      ctx.fill();

      // Swept upturned winged gold crossguard
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-6.5, -4.8);
      ctx.lineTo(-3.0, -3.1);
      ctx.lineTo(3.0, -3.1);
      ctx.lineTo(6.5, -4.8);
      ctx.lineTo(5.4, -1.8);
      ctx.lineTo(2.1, -0.6);
      ctx.lineTo(-2.1, -0.6);
      ctx.lineTo(-5.4, -1.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crisp central amethyst diamond gem
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#a855f7';
      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(0, -3.9);
      ctx.lineTo(1.7, -2.1);
      ctx.lineTo(0, -0.3);
      ctx.lineTo(-1.7, -2.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-0.35, -2.6, 0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    } else {
      ctx.save();
      ctx.rotate(0.76);
      const POWER_SWORDS = {
        [OBJ.OSWORD]: { blade: '#fde047', ridge: '#ffffff', glow: '#f59e0b', len: 19 },
        [OBJ.OSWORDofSLASHING]: { blade: '#6ee7b7', ridge: '#ecfdf5', glow: '#10b981', len: 19 },
        [OBJ.OVORPAL]: { blade: '#38bdf8', ridge: '#e0f2fe', glow: '#0ea5e9', len: 18 },
      };

      if (wieldObj === OBJ.OSPEAR) {
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-1.2, -16, 2.4, 23);
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(0, -23);
        ctx.lineTo(-3.2, -15);
        ctx.lineTo(3.2, -15);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, -23);
        ctx.lineTo(-3.2, -15);
        ctx.stroke();
      } else if (wieldObj === OBJ.OPSTAFF) {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-1.3, -15, 2.6, 22);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-2.4, -15.5, 4.8, 2.2);
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 5;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, -19, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(0, -19, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (wieldObj === OBJ.OFLAIL) {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-1.2, -9, 2.4, 12);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(3.5, -14);
        ctx.stroke();
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(5, -16.5, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(5, -19.9); ctx.lineTo(5, -21.9);
        ctx.moveTo(5, -13.1); ctx.lineTo(5, -11.1);
        ctx.moveTo(1.6, -16.5); ctx.lineTo(-0.4, -16.5);
        ctx.moveTo(8.4, -16.5); ctx.lineTo(10.4, -16.5);
        ctx.stroke();
      } else if (wieldObj === OBJ.OBATTLEAXE) {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-1.2, -15, 2.4, 18);
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(-6, -16.5);
        ctx.lineTo(-1.2, -14);
        ctx.lineTo(1.2, -14);
        ctx.lineTo(6, -16.5);
        ctx.lineTo(6, -9.5);
        ctx.lineTo(1.2, -11.5);
        ctx.lineTo(-1.2, -11.5);
        ctx.lineTo(-6, -9.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-6, -16.5); ctx.lineTo(-6, -9.5);
        ctx.moveTo(6, -16.5); ctx.lineTo(6, -9.5);
        ctx.stroke();
      } else if (wieldObj === OBJ.OHAMMER) {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-1.3, -15, 2.6, 18.5);
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 4;
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.roundRect(-6.5, -18, 13, 6.5, 1.5);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-6.5, -17.3, 2, 5.1);
        ctx.fillRect(4.5, -17.3, 2, 5.1);
      } else if (POWER_SWORDS[wieldObj]) {
        const spec = POWER_SWORDS[wieldObj];
        ctx.fillStyle = '#7c2d12';
        ctx.fillRect(-1.2, 0, 2.4, 4.5);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, 5.2, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowColor = spec.glow;
        ctx.shadowBlur = 5;
        ctx.fillStyle = spec.blade;
        ctx.beginPath();
        ctx.moveTo(0, -spec.len);
        ctx.lineTo(-2.5, -spec.len + 4.5);
        ctx.lineTo(-2.1, -2);
        ctx.lineTo(2.1, -2);
        ctx.lineTo(2.5, -spec.len + 4.5);
        ctx.closePath();
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = spec.ridge;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(0, -2.5);
        ctx.lineTo(0, -spec.len + 2);
        ctx.stroke();

        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(-5.6, -3.2);
        ctx.lineTo(-2.4, -2);
        ctx.lineTo(2.4, -2);
        ctx.lineTo(5.6, -3.2);
        ctx.lineTo(4.8, -0.8);
        ctx.lineTo(-4.8, -0.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        const len = wieldObj === OBJ.ODAGGER ? 11 : wieldObj === OBJ.O2SWORD ? 21 : 16;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-1.1, 0, 2.2, 3.8);
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(-1.8, -len + 3.2);
        ctx.lineTo(-1.8, -2);
        ctx.lineTo(1.8, -2);
        ctx.lineTo(1.8, -len + 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#b45309';
        ctx.fillRect(-4.5, -2.2, 9, 2.2);
      }
      ctx.restore();
    }
  }
  ctx.restore();

  if (isBack && hasCape) drawCape();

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

  if (attackAmt > 0.05 && attackAmt < 0.95) {
    ctx.strokeStyle = `rgba(254, 240, 138, ${(Math.sin(attackAmt * Math.PI) * 0.85).toFixed(2)})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(10, -18, 17, -1.3, 0.9);
    ctx.stroke();
  }

  ctx.restore();

  const showHurt = hurtFlash > 0;
  const showInvisSheen = !showHurt && timers.invis > 0 && deathAmt <= 0;
  if ((showHurt || showInvisSheen) && !skipGround && typeof document !== 'undefined') {
    if (!hurtFlashCanvas) {
      hurtFlashCanvas = document.createElement('canvas');
      hurtFlashCanvas.width = 256;
      hurtFlashCanvas.height = 256;
    }
    const sctx = hurtFlashCanvas.getContext('2d');
    sctx.save();
    sctx.setTransform(2, 0, 0, 2, 0, 0);
    sctx.clearRect(0, 0, 128, 128);
    drawHero(sctx, 64, 96, { ...opts, hurtFlash: 0, skipGround: true, scale: 1 });
    sctx.globalCompositeOperation = 'source-atop';
    sctx.fillStyle = showHurt ? hurtFlashColor : '#e0f2fe';
    sctx.fillRect(0, 0, 128, 128);
    sctx.restore();

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(scale, scale);
    ctx.globalAlpha = showHurt
      ? Math.min(0.92, hurtFlash / 0.16)
      : (0.24 + 0.04 * Math.sin(time * 3.6));
    ctx.drawImage(hurtFlashCanvas, -64, -96, 128, 128);
    ctx.restore();
  }
}

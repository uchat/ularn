import {
  MAXX, MAXY, DBOTTOM, OBJ, MONSTERS, MON_ID, DIR_OFF,
} from '../engine/constants.js';
import {
  HALF_W, HALF_H, gridToIso, screenToTile, deltaToFacing,
} from './isoMath.js';
import { drawIsoDiamond } from './primitives.js';
import { drawFloorTile, drawWallTile, drawPropOrBuilding, drawDungeonExit } from './tiles/drawTile.js';
import { drawHero } from './hero/drawHero.js';
import {
  drawMonster, isHugeMonster,
  INVIS_FLASH_DURATION, INVIS_SILHOUETTE_COLOR, computeInvisFlashAlpha,
} from './monsters/drawMonster.js';
import { FEATURES } from '../features.js';
import { clampPanOffset } from '../touchGestures.js';

export const HERO_BUFF_SPELL_FX = {
  pro: { palette: ['#38bdf8', '#7dd3fc', '#bae6fd', '#e0f2fe', '#ffffff', '#0ea5e9'], ringStroke: '#7dd3fc', ringFill: 'rgba(56, 189, 248, 0.22)' },
  dex: { palette: ['#2dd4bf', '#5eead4', '#99f6e4', '#ccfbf1', '#ffffff', '#14b8a6'], ringStroke: '#5eead4', ringFill: 'rgba(45, 212, 191, 0.22)' },
  chm: { palette: ['#f472b6', '#f9a8d4', '#fbcfe8', '#fdf2f8', '#ffffff', '#ec4899'], ringStroke: '#f9a8d4', ringFill: 'rgba(244, 114, 182, 0.22)' },
  str: { palette: ['#f97316', '#fb923c', '#fdba74', '#fde047', '#ffffff', '#ea580c'], ringStroke: '#fb923c', ringFill: 'rgba(249, 115, 22, 0.22)' },
  enl: { palette: ['#fde047', '#fef08a', '#fef9c3', '#ffffff', '#facc15', '#fbbf24'], ringStroke: '#fef08a', ringFill: 'rgba(253, 224, 71, 0.22)' },
  cbl: { palette: ['#fef08a', '#fef9c3', '#e0f2fe', '#ffffff', '#fde68a', '#bae6fd'], ringStroke: '#fef9c3', ringFill: 'rgba(254, 249, 195, 0.22)' },
  can: { palette: ['#a855f7', '#c084fc', '#d8b4fe', '#e9d5ff', '#ffffff', '#9333ea'], ringStroke: '#c084fc', ringFill: 'rgba(168, 85, 247, 0.22)' },
  has: { palette: ['#facc15', '#fde047', '#fef08a', '#fbbf24', '#ffffff', '#f59e0b'], ringStroke: '#fde047', ringFill: 'rgba(250, 204, 21, 0.22)' },
  glo: { palette: ['#facc15', '#fde047', '#fef08a', '#ffffff', '#fbbf24', '#fef9c3'], ringStroke: '#fde047', ringFill: 'rgba(250, 204, 21, 0.26)' },
  wtw: { palette: ['#67e8f9', '#a5f3fc', '#c4b5fd', '#e0f2fe', '#ffffff', '#38bdf8'], ringStroke: '#a5f3fc', ringFill: 'rgba(103, 232, 249, 0.22)' },
  per: { palette: ['#fbbf24', '#fde68a', '#fef3c7', '#ffffff', '#facc15', '#f59e0b'], ringStroke: '#fde68a', ringFill: 'rgba(251, 191, 36, 0.26)' },
};

export const HERO_DRAIN_FX = {
  drain: {
    palette: ['#a855f7', '#c084fc', '#e879f9', '#f43f5e', '#9333ea', '#fda4af'],
    ringStroke: '#c084fc',
    ringFill: 'rgba(168, 85, 247, 0.24)',
    flashColor: '#c084fc',
  },
  sickness: {
    palette: ['#84cc16', '#a3e635', '#65a30d', '#bef264', '#4d7c0f', '#d9f99d'],
    ringStroke: '#a3e635',
    ringFill: 'rgba(132, 204, 22, 0.24)',
    flashColor: '#a3e635',
  },
};

export class IsoRenderer {
  constructor(canvas, minimapCanvas, features = FEATURES) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.minimapCanvas = minimapCanvas;
    this.minimapCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
    this.features = features;

    // Camera state in iso world space
    this.cam = { x: 0, y: 0, zoom: 1.18, targetZoom: 1.18, panOffsetX: 0, panOffsetY: 0 };

    // Smooth walking animation state for the player
    this.playerAnim = {
      gx: 20, gy: 7,
      fromX: 20, fromY: 7,
      toX: 20, toY: 7,
      t: 1, // 0..1 interpolation
      duration: 0.16,
      walkPhase: 0,
      walkAmt: 0,
      flipX: false,
      isBack: false,
      attackAmt: 0,
      dying: false,
      deathAmt: 0,
      thudDone: false,
      hurtFlash: 0,
      hurtFlashColor: '#ffffff',
    };

    // Smooth walking animation state for monsters keyed by current tile `${x},${y}`
    this.monAnims = new Map();
    this.particles = [];
    this.explosions = [];
    this.breathCones = [];
    this.psionicWaves = [];
    this.dartHits = [];
    this.electricShocks = [];
    this.lightningBolts = [];
    this.projectiles = [];
    this.aoeRings = [];
    this.cloudKills = [];
    this.floods = [];
    this.magicFires = [];
    this.vaporizeRocks = [];
    this.wallRises = [];
    this.teleportVanishes = [];
    this.invisVeils = [];
    this.scarePulses = [];
    this.holdPulses = [];
    this.timeStops = [];
    this.webSnares = [];
    this.sleepEffects = [];
    this.deathRays = [];
    this.dehydrations = [];
    this.phantasms = [];
    this.demonSlashes = [];
    this.glitterBursts = [];
    this.floatingTexts = [];
    this.hoveredTile = null;
    this.hoverChangedAt = 0;
    this._lastHoverKey = null;
    this.topLeftHudEl = typeof document !== 'undefined' ? document.querySelector('.hud-panel.top-left') : null;
    this.topRightHudEl = typeof document !== 'undefined' ? document.querySelector('.hud-panel.top-right') : null;
    this.previewPath = [];
    this.holdIndicator = null;
    this.shakeAmt = 0;
    this.time = 0;
    this.lastStepDustPhase = 0;

    // Wall visibility mode: 'cutaway' | 'xray' | 'low'
    this.wallMode = 'cutaway';
    // Smooth per-wall occlusion animation factor (0 = full, 1 = cut/faded)
    this.wallAnim = new Float32Array(MAXX * MAXY);
  }

  setHoveredTile(tile, forceRefresh = false) {
    if (!tile) {
      this.hoveredTile = null;
      this._lastHoverKey = null;
      return;
    }
    const key = `${tile.x},${tile.y}`;
    this.hoveredTile = tile;
    if (forceRefresh || key !== this._lastHoverKey) {
      this._lastHoverKey = key;
      this.hoverChangedAt = this.time;
    }
  }

  cycleWallMode() {
    const order = ['cutaway', 'xray', 'low'];
    const next = order[(order.indexOf(this.wallMode) + 1) % order.length];
    this.wallMode = next;
    return next;
  }

  getWallModeLabel() {
    if (this.wallMode === 'cutaway') return 'Cutaway';
    if (this.wallMode === 'xray') return 'X-Ray';
    return 'Low';
  }

  /**
   * Determines how strongly a wall at (gx, gy) blocks view of corridors,
   * the hero, monsters, or floor items behind it in isometric projection.
   * Returns 0 (no occlusion), 0.7 (blocks explored floor), or 1.0 (blocks hero/monster/item).
   */
  computeWallOcclusionTarget(lv, gx, gy, game) {
    if (this.wallMode === 'low') return 1.0;

    // Directly in front of the player (south / east / southeast cone)
    const dx = gx - game.px;
    const dy = gy - game.py;
    if (dx >= 0 && dy >= 0 && (dx > 0 || dy > 0) && dx <= 2 && dy <= 2 && dx + dy <= 3) {
      return 1.0;
    }

    // Check the 3 tiles directly behind this wall in isometric space:
    // (gx-1, gy), (gx, gy-1), and (gx-1, gy-1)
    let target = 0;
    const behind = [
      [gx - 1, gy],
      [gx, gy - 1],
      [gx - 1, gy - 1],
    ];
    for (const [bx, by] of behind) {
      if (bx < 0 || by < 0 || bx >= MAXX || by >= MAXY) continue;
      if (!lv.know[bx][by] && !game.wizard) continue;
      const bit = lv.item[bx][by];
      if (bit === OBJ.OWALL) continue;

      // Blocking a monster or visible item -> full cutaway/fade
      if (lv.mon[bx][by] > 0) return 1.0;
      if (bit !== 0 && bit !== OBJ.OIVTRAPDOOR && bit !== OBJ.OIVDARTRAP && bit !== OBJ.OTRAPARROWIV && bit !== OBJ.OIVTELETRAP) {
        target = Math.max(target, 0.95);
        continue;
      }

      // Blocking an explored corridor floor tile:
      // In 'cutaway' mode, drop foreground corridor walls so 1-tile corridors stay crystal clear.
      if (this.wallMode === 'cutaway') {
        // Especially strong when close to the player or directly behind on (gx-1,gy) / (gx,gy-1)
        const distToPlayer = Math.hypot(bx - game.px, by - game.py);
        if (distToPlayer <= 6.5) {
          target = Math.max(target, 0.9);
        } else {
          target = Math.max(target, 0.72);
        }
      }
    }
    return target;
  }

  snapCameraToPlayer(game) {
    this.playerAnim.gx = game.px;
    this.playerAnim.gy = game.py;
    this.playerAnim.fromX = game.px;
    this.playerAnim.fromY = game.py;
    this.playerAnim.toX = game.px;
    this.playerAnim.toY = game.py;
    this.playerAnim.t = 1;
    this.playerAnim.walkAmt = 0;
    this.playerAnim.dying = false;
    this.playerAnim.deathAmt = 0;
    this.playerAnim.thudDone = false;
    this.playerAnim.hurtFlash = 0;
    this.playerAnim.hurtFlashColor = '#ffffff';
    this.monAnims.clear();
    const iso = gridToIso(game.px, game.py);
    this.cam.x = iso.x;
    this.cam.y = iso.y;
    this.cam.panOffsetX = 0;
    this.cam.panOffsetY = 0;
  }

  setZoomDelta(delta) {
    this.cam.targetZoom = Math.max(0.65, Math.min(2.1, this.cam.targetZoom + delta));
  }

  setPanOffset(panX, panY, immediate = false) {
    const anchor = gridToIso(this.playerAnim.gx, this.playerAnim.gy);
    const clamped = clampPanOffset(anchor.x, anchor.y, panX, panY);
    this.cam.panOffsetX = clamped.panOffsetX;
    this.cam.panOffsetY = clamped.panOffsetY;
    if (immediate) {
      this.cam.x = anchor.x + clamped.panOffsetX;
      this.cam.y = anchor.y + clamped.panOffsetY;
    }
  }

  applyTouchPan(dx, dy) {
    this.setPanOffset(
      this.cam.panOffsetX - dx / this.cam.zoom,
      this.cam.panOffsetY - dy / this.cam.zoom,
      true,
    );
  }

  applyPinchZoom(zoomScale, prevMidClientX, prevMidClientY, midClientX, midClientY) {
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width || this.canvas.clientWidth;
    const h = rect.height || this.canvas.clientHeight;
    if (!w || !h) return;

    const prevSx = prevMidClientX - rect.left;
    const prevSy = prevMidClientY - rect.top;
    const sx = midClientX - rect.left;
    const sy = midClientY - rect.top;

    const oldZoom = this.cam.zoom;
    const newZoom = Math.max(0.65, Math.min(2.1, oldZoom * zoomScale));

    const worldX = (prevSx - w / 2) / oldZoom + this.cam.x;
    const worldY = (prevSy - h / 2) / oldZoom + this.cam.y;
    const nextCamX = worldX - (sx - w / 2) / newZoom;
    const nextCamY = worldY - (sy - h / 2) / newZoom;

    const anchor = gridToIso(this.playerAnim.gx, this.playerAnim.gy);
    const clamped = clampPanOffset(anchor.x, anchor.y, nextCamX - anchor.x, nextCamY - anchor.y);
    this.cam.panOffsetX = clamped.panOffsetX;
    this.cam.panOffsetY = clamped.panOffsetY;
    this.cam.x = anchor.x + clamped.panOffsetX;
    this.cam.y = anchor.y + clamped.panOffsetY;
    this.cam.zoom = newZoom;
    this.cam.targetZoom = newZoom;
  }

  recenterCamera() {
    this.cam.panOffsetX = 0;
    this.cam.panOffsetY = 0;
  }

  isPanned(threshold = 24) {
    return Math.hypot(this.cam.panOffsetX, this.cam.panOffsetY) > threshold;
  }

  processGameEvents(events, game) {
    for (const ev of events) {
      if (ev.type === 'levelChange') {
        this.snapCameraToPlayer(game);
        this.particles = [];
        this.explosions = [];
        this.breathCones = [];
        this.psionicWaves = [];
        this.dartHits = [];
        this.electricShocks = [];
        this.lightningBolts = [];
        this.projectiles = [];
        this.aoeRings = [];
        this.cloudKills = [];
        this.floods = [];
        this.magicFires = [];
        this.vaporizeRocks = [];
        this.wallRises = [];
        this.teleportVanishes = [];
        this.invisVeils = [];
        this.scarePulses = [];
        this.holdPulses = [];
        this.timeStops = [];
        this.webSnares = [];
        this.sleepEffects = [];
        this.deathRays = [];
        this.dehydrations = [];
        this.phantasms = [];
        this.demonSlashes = [];
        this.glitterBursts = [];
        this.wallAnim.fill(0);
      } else if (ev.type === 'playerMove') {
        const pa = this.playerAnim;
        pa.fromX = pa.gx;
        pa.fromY = pa.gy;
        pa.toX = ev.toX;
        pa.toY = ev.toY;
        pa.t = 0;
        const f = deltaToFacing(ev.toX - ev.fromX, ev.toY - ev.fromY);
        pa.flipX = f.flipX;
        pa.isBack = f.isBack;
        this.spawnDust(ev.fromX, ev.fromY, game.level === 0 ? '#d6d3d1' : '#94a3b8', 3);
      } else if (ev.type === 'monsterMove') {
        const oldKey = `${ev.fromX},${ev.fromY}`;
        const newKey = `${ev.toX},${ev.toY}`;
        const prev = this.monAnims.get(oldKey);
        this.monAnims.delete(oldKey);
        const f = deltaToFacing(ev.toX - ev.fromX, ev.toY - ev.fromY);
        this.monAnims.set(newKey, {
          fromX: prev ? prev.gx : ev.fromX,
          fromY: prev ? prev.gy : ev.fromY,
          gx: prev ? prev.gx : ev.fromX,
          gy: prev ? prev.gy : ev.fromY,
          toX: ev.toX,
          toY: ev.toY,
          t: 0,
          walkPhase: prev ? prev.walkPhase : Math.random() * 6,
          flipX: f.flipX,
          hurtFlash: prev ? prev.hurtFlash : 0,
          lungeT: prev ? prev.lungeT : 0,
          lungeDx: prev ? prev.lungeDx : 0,
          lungeDy: prev ? prev.lungeDy : 0,
          lungeStrength: prev ? prev.lungeStrength : 1,
        });
      } else if (ev.type === 'playerAttack') {
        const f = deltaToFacing(ev.targetX - ev.x, ev.targetY - ev.y);
        this.playerAnim.flipX = f.flipX;
        this.playerAnim.isBack = f.isBack;
        this.playerAnim.attackAmt = 0.01;
        if (ev.hit) {
          const mk = `${ev.targetX},${ev.targetY}`;
          const ma = this.monAnims.get(mk) || {
            fromX: ev.targetX, fromY: ev.targetY, gx: ev.targetX, gy: ev.targetY,
            toX: ev.targetX, toY: ev.targetY, t: 1, walkPhase: 0, flipX: !f.flipX, hurtFlash: 0,
            lungeT: 0, lungeDx: 0, lungeDy: 0, lungeStrength: 1,
          };
          ma.hurtFlash = 0.22;
          this.monAnims.set(mk, ma);
          this.spawnSparks(ev.targetX, ev.targetY, ev.killed ? '#fb923c' : '#fde047', ev.killed ? 14 : 7);
          if (ev.killed) this.shakeAmt = Math.max(this.shakeAmt, 4);
        }
      } else if (ev.type === 'monsterHit') {
        if (ev.fromX !== undefined && (ev.x !== ev.fromX || ev.y !== ev.fromY)) {
          const f = deltaToFacing(ev.x - ev.fromX, ev.y - ev.fromY);
          this.playerAnim.flipX = f.flipX;
          this.playerAnim.isBack = f.isBack;
        }
        if (!ev.killed) {
          const mk = `${ev.x},${ev.y}`;
          const ma = this.monAnims.get(mk) || {
            fromX: ev.x, fromY: ev.y, gx: ev.x, gy: ev.y,
            toX: ev.x, toY: ev.y, t: 1, walkPhase: 0, flipX: ev.x > game.px, hurtFlash: 0,
            lungeT: 0, lungeDx: 0, lungeDy: 0, lungeStrength: 1,
          };
          ma.hurtFlash = 0.22;
          this.monAnims.set(mk, ma);
        }
        this.spawnSparks(ev.x, ev.y, ev.killed ? '#fb923c' : (ev.color || '#fde047'), ev.killed ? 14 : 7);
        if (ev.killed) this.shakeAmt = Math.max(this.shakeAmt, 4);
      } else if (ev.type === 'monsterAttack') {
        const toX = ev.toX ?? game.px;
        const toY = ev.toY ?? game.py;
        if (ev.style === 'arrow') {
          this.triggerMonsterLunge(ev.fromX, ev.fromY, toX, toY, 0.14);
          this.triggerInvisibleAttackFlash(game, ev.fromX, ev.fromY, toX, toY, ev.monId);
          this.spawnMonsterArrow(ev.fromX, ev.fromY, toX, toY, ev.hit, ev.dmg);
          if (ev.hit && ev.dmg > 0) {
            this.playerAnim.hurtFlash = 0.22;
            this.playerAnim.hurtFlashColor = '#ffffff';
            this.shakeAmt = Math.max(this.shakeAmt, 4);
            this.spawnSparks(toX, toY, '#ef4444', 7);
          } else if (ev.hit && ev.dmg === 0) {
            this.spawnSparks(toX, toY, '#cbd5e1', 5);
          }
        } else {
          const strength = ev.hit ? (ev.dmg > 0 ? 1 : 0.72) : 0.62;
          this.triggerMonsterLunge(ev.fromX, ev.fromY, toX, toY, strength);
          this.triggerInvisibleAttackFlash(game, ev.fromX, ev.fromY, toX, toY, ev.monId);
          if (ev.hit && ev.dmg > 0) {
            this.playerAnim.hurtFlash = 0.22;
            this.playerAnim.hurtFlashColor = '#ffffff';
            this.shakeAmt = Math.max(this.shakeAmt, 5);
            this.spawnSparks(game.px, game.py, '#ef4444', 8);
          } else if (ev.hit && ev.dmg === 0) {
            this.spawnSparks(game.px, game.py, '#cbd5e1', 4);
          }
        }
      } else if (ev.type === 'monsterLunge') {
        const toX = ev.toX ?? game.px;
        const toY = ev.toY ?? game.py;
        this.triggerMonsterLunge(ev.fromX, ev.fromY, toX, toY, ev.strength ?? 1);
        this.triggerInvisibleAttackFlash(game, ev.fromX, ev.fromY, toX, toY, ev.monId);
      } else if (ev.type === 'monsterBreath') {
        const toX = ev.toX ?? game.px;
        const toY = ev.toY ?? game.py;
        if (!ev.noLunge) {
          this.triggerMonsterLunge(ev.fromX, ev.fromY, toX, toY, 0.25);
          this.triggerInvisibleAttackFlash(game, ev.fromX, ev.fromY, toX, toY, ev.monId);
        }
        if (!ev.resisted && ev.dmg > 0) {
          this.playerAnim.hurtFlash = ev.element === 'fire' ? 0.28 : 0.24;
          this.playerAnim.hurtFlashColor = ev.element === 'water'
            ? '#e0f2fe'
            : ev.element === 'frost'
              ? '#ffffff'
              : '#09090b';
          this.shakeAmt = Math.max(this.shakeAmt, ev.heavy ? 6.5 : 5);
        }
        this.spawnMonsterBreath(ev.fromX, ev.fromY, toX, toY, ev);
      } else if (ev.type === 'monsterPsionics') {
        const toX = ev.toX ?? game.px;
        const toY = ev.toY ?? game.py;
        const variant = ev.variant || 'psionic';
        this.triggerMonsterLunge(ev.fromX, ev.fromY, toX, toY, 0.15);
        this.triggerInvisibleAttackFlash(game, ev.fromX, ev.fromY, toX, toY, ev.monId);
        if (variant === 'confuse') {
          this.playerAnim.hurtFlash = 0.2;
          this.playerAnim.hurtFlashColor = '#fef08a';
          this.shakeAmt = Math.max(this.shakeAmt, 3);
        } else if (variant === 'disenchant') {
          this.playerAnim.hurtFlash = 0.22;
          this.playerAnim.hurtFlashColor = '#cbd5e1';
          this.shakeAmt = Math.max(this.shakeAmt, 3);
        } else if (ev.dmg > 0) {
          this.playerAnim.hurtFlash = 0.24;
          this.playerAnim.hurtFlashColor = '#f5d0fe';
          this.shakeAmt = Math.max(this.shakeAmt, 5.5);
        }
        this.spawnPsionicBlast(ev.fromX, ev.fromY, toX, toY, ev);
      } else if (ev.type === 'monsterTheft') {
        this.shakeAmt = Math.max(this.shakeAmt, 2.5);
        this.spawnMonsterTheft(ev.fromX, ev.fromY, ev.x, ev.y, ev.label || '');
      } else if (ev.type === 'playerHurt') {
        this.playerAnim.hurtFlash = 0.22;
        this.playerAnim.hurtFlashColor = '#ffffff';
        this.shakeAmt = Math.max(this.shakeAmt, 5);
        this.spawnSparks(ev.x, ev.y, '#ef4444', 8);
        const iso = gridToIso(ev.x, ev.y);
        this.pushFloatingText(iso.x + (Math.random() - 0.5) * 14, iso.y - 38, `-${ev.dmg}`, '#ef4444', 1.05);
      } else if (ev.type === 'playerDebuff') {
        this.playerAnim.hurtFlash = 0.22;
        this.playerAnim.hurtFlashColor = '#ffffff';
        this.shakeAmt = Math.max(this.shakeAmt, 4);
        const col = ev.color || '#a855f7';
        if (ev.style === 'rust') {
          this.spawnRustFlakes(ev.x, ev.y);
        } else {
          this.spawnSparks(ev.x, ev.y, col, 7);
        }
        if (ev.label) {
          const iso = gridToIso(ev.x, ev.y);
          this.pushFloatingText(iso.x + (Math.random() - 0.5) * 14, iso.y - 38, ev.label, col, 1.15);
        }
      } else if (ev.type === 'playerFall') {
        this.shakeAmt = Math.max(this.shakeAmt, ev.dmg > 0 ? 6 : 3.5);
        if (ev.dmg > 0) {
          this.playerAnim.hurtFlash = 0.22;
          this.playerAnim.hurtFlashColor = '#ffffff';
        }
        this.spawnPlayerFall(ev.x, ev.y, ev.dmg || 0);
      } else if (ev.type === 'playerDied') {
        this.playerAnim.dying = true;
        this.playerAnim.deathAmt = 0.01;
        this.playerAnim.thudDone = false;
        this.playerAnim.walkAmt = 0;
        this.shakeAmt = Math.max(this.shakeAmt, 9);
        this.spawnSparks(game.px, game.py, '#ef4444', 18);
        const iso = gridToIso(game.px, game.py);
        this.floatingTexts.push({
          wx: iso.x,
          wy: iso.y - 44,
          text: 'SLAIN!',
          color: '#f87171',
          life: 1.5,
          maxLife: 1.5,
        });
      } else if (ev.type === 'projectile') {
        if (ev.style === 'lightning') {
          this.spawnLightningBolt(ev.path, ev.color || '#fde047');
        } else {
          this.spawnProjectile(ev.path, ev.color || '#60a5fa', ev.style || null);
        }
      } else if (ev.type === 'spellFizzle') {
        this.spawnSpellFizzle(ev);
      } else if (ev.type === 'polymorph') {
        this.spawnPolymorph(ev);
      } else if (ev.type === 'spellCast') {
        if (ev.code === 'inv') {
          this.spawnInvisVeil(ev.fromX ?? game.px, ev.fromY ?? game.py);
        } else if (ev.code === 'sca') {
          this.spawnScarePulse(ev.fromX ?? game.px, ev.fromY ?? game.py);
        } else if (ev.code === 'hld') {
          this.spawnHoldPulse(ev.fromX ?? game.px, ev.fromY ?? game.py);
        } else if (ev.code === 'stp') {
          this.spawnTimeStop(ev.fromX ?? game.px, ev.fromY ?? game.py);
        } else if (ev.code === 'lifeProt') {
          this.spawnGlitterBurst({
            target: 'hero',
            gx: ev.fromX ?? game.px,
            gy: ev.fromY ?? game.py,
            isHuge: false,
            subtle: false,
            palette: ['#facc15', '#fde047', '#fef08a', '#fef9c3', '#ffffff', '#eab308'],
            ringStroke: '#fde047',
            ringFill: 'rgba(250, 204, 21, 0.28)',
          });
        } else if (HERO_BUFF_SPELL_FX[ev.code]) {
          this.spawnHeroBuffGlitter(ev, game);
        }
      } else if (ev.type === 'directSpellFx') {
        if (ev.style === 'web') this.spawnWebSnare(ev, game);
        else if (ev.style === 'sleep') this.spawnSleepEffect(ev, game);
        else if (ev.style === 'death') this.spawnDeathRay(ev, game);
        else if (ev.style === 'dehydrate') this.spawnDehydration(ev, game);
        else if (ev.style === 'phantasm') this.spawnPhantasm(ev, game);
        else if (ev.style === 'demon') this.spawnDemonSlash(ev, game);
        else if (ev.style === 'makeWall') this.spawnMakeWall(ev, game);
        else if (ev.style === 'teleportAway') this.spawnTeleportAway(ev, game);
        else if (ev.style === 'teleportArrive') this.spawnTeleportAway(ev, game, { arrive: true });
      } else if (ev.type === 'aoe') {
        if (ev.style === 'cloudkill') {
          this.spawnCloudKill(ev.x, ev.y, game);
        } else if (ev.style === 'flood') {
          this.spawnFlood(ev.x, ev.y, game);
        } else if (ev.style === 'magicfire') {
          this.spawnMagicFire(ev.x, ev.y, game);
        } else if (ev.style === 'vaporize') {
          this.spawnVaporizeRock(ev, game);
        } else {
          this.aoeRings.push({ x: ev.x, y: ev.y, color: ev.color, progress: 0 });
        }
      } else if (ev.type === 'heal') {
        this.spawnHealGlitter(ev, game);
      } else if (ev.type === 'playerDrain') {
        this.spawnDrainBurst(ev, game);
      } else if (ev.type === 'monsterAppear') {
        this.spawnMonsterAppear(ev, game);
      } else if (ev.type === 'chestExplosion') {
        this.playerAnim.hurtFlash = 0.22;
        this.playerAnim.hurtFlashColor = '#ffffff';
        this.shakeAmt = Math.max(this.shakeAmt, 7);
        this.aoeRings.push({ x: ev.x, y: ev.y, color: ev.noxious ? '#84cc16' : '#f97316', progress: 0 });
        this.spawnChestExplosion(ev.x, ev.y, Boolean(ev.noxious), ev.dmg);
      } else if (ev.type === 'dartTrap') {
        this.playerAnim.hurtFlash = 0.22;
        this.playerAnim.hurtFlashColor = '#ffffff';
        this.shakeAmt = Math.max(this.shakeAmt, 4);
        this.aoeRings.push({ x: ev.x, y: ev.y, color: '#84cc16', progress: 0 });
        this.spawnDartTrap(ev.x, ev.y, ev.dmg, ev.strLost, true);
      } else if (ev.type === 'arrowTrap') {
        this.playerAnim.hurtFlash = 0.22;
        this.playerAnim.hurtFlashColor = '#ffffff';
        this.shakeAmt = Math.max(this.shakeAmt, 4);
        this.aoeRings.push({ x: ev.x, y: ev.y, color: '#ef4444', progress: 0 });
        this.spawnDartTrap(ev.x, ev.y, ev.dmg, 0, false);
      } else if (ev.type === 'electricShock') {
        this.playerAnim.hurtFlash = 0.22;
        this.playerAnim.hurtFlashColor = '#ffffff';
        this.shakeAmt = Math.max(this.shakeAmt, 5);
        this.spawnElectricShock(ev.fromX, ev.fromY, ev.x, ev.y, ev.dmg);
      } else if (ev.type === 'floatingText') {
        const iso = gridToIso(ev.x, ev.y);
        this.pushFloatingText(
          iso.x + (Math.random() - 0.5) * 14,
          iso.y - 38,
          ev.text,
          ev.color || '#ffffff',
          1.05,
        );
      }
    }
  }

  triggerMonsterLunge(fromX, fromY, toX, toY, strength = 1) {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const len = Math.hypot(dx, dy) || 1;
    const mk = `${fromX},${fromY}`;
    const ma = this.monAnims.get(mk) || {
      fromX, fromY, gx: fromX, gy: fromY, toX: fromX, toY: fromY,
      t: 1, walkPhase: 0, flipX: false, hurtFlash: 0, invisFlashT: 0,
      lungeT: 0, lungeDx: 0, lungeDy: 0, lungeStrength: 1,
    };
    ma.flipX = deltaToFacing(dx, dy).flipX;
    const prevStrength = ma.lungeT > 0 && ma.lungeT < 0.05 ? (ma.lungeStrength || 0) : 0;
    ma.lungeStrength = Math.max(prevStrength, strength);
    ma.lungeDx = dx / len;
    ma.lungeDy = dy / len;
    ma.lungeT = 0.001;
    this.monAnims.set(mk, ma);
  }

  /** Briefly reveal an invisible attacking monster as a fading spectral silhouette. */
  triggerInvisibleAttackFlash(game, fromX, fromY, toX, toY, monId = 0) {
    const m = monId || game?.currentLevel?.mon[fromX]?.[fromY] || 0;
    if (!game || !m || !game.isMonsterInvisToPlayer(m)) return;

    const dx = toX - fromX;
    const dy = toY - fromY;
    const mk = `${fromX},${fromY}`;
    const ma = this.monAnims.get(mk) || {
      fromX, fromY, gx: fromX, gy: fromY, toX: fromX, toY: fromY,
      t: 1, walkPhase: 0, flipX: false, hurtFlash: 0, invisFlashT: 0,
      lungeT: 0, lungeDx: 0, lungeDy: 0, lungeStrength: 1,
    };
    ma.flipX = deltaToFacing(dx, dy).flipX;
    ma.invisFlashT = 0.001;
    this.monAnims.set(mk, ma);
  }

  spawnMonsterTheft(fromGx, fromGy, gx, gy, label = '') {
    const fromIso = gridToIso(fromGx, fromGy);
    const toIso = gridToIso(gx, gy);

    const cloudRgb = ['226, 232, 240', '250, 204, 21', '192, 132, 252'];
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.random() * 6;
      const spd = 8 + Math.random() * 18;
      const life = 0.55 + Math.random() * 0.3;
      this.particles.push({
        wx: fromIso.x + Math.cos(a) * dist,
        wy: fromIso.y - 14 + Math.sin(a) * dist * 0.5,
        vx: Math.cos(a) * spd,
        vy: -10 - Math.random() * 12 + Math.sin(a) * spd * 0.35,
        gravity: -8,
        drag: 2.4,
        size: 6 + Math.random() * 5,
        grow: 8 + Math.random() * 5,
        soft: true,
        alpha: 0.6,
        rgb: cloudRgb[i % cloudRgb.length],
        color: '#e2e8f0',
        life,
        maxLife: life,
      });
    }

    const sparkCols = ['#fde047', '#facc15', '#f8fafc', '#e879f9'];
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 20 + Math.random() * 44;
      const life = 0.35 + Math.random() * 0.25;
      this.particles.push({
        wx: fromIso.x,
        wy: fromIso.y - 16,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.55 - 24 - Math.random() * 18,
        gravity: -18,
        size: 1.8 + Math.random() * 1.8,
        color: sparkCols[i % sparkCols.length],
        life,
        maxLife: life,
      });
    }

    if (label) {
      this.pushFloatingText(toIso.x, toIso.y - 38, label, '#facc15', 1.25);
    }
  }

  /** Spawn a soft smoke puff and faint arcane sparks when a spell fizzles or duds. */
  spawnSpellFizzle(ev) {
    const fdx = ev.fromX !== undefined && (ev.x !== ev.fromX || ev.y !== ev.fromY)
      ? ev.x - ev.fromX
      : (ev.dx || 0);
    const fdy = ev.fromY !== undefined && (ev.x !== ev.fromX || ev.y !== ev.fromY)
      ? ev.y - ev.fromY
      : (ev.dy || 0);
    if (fdx || fdy) {
      const f = deltaToFacing(fdx, fdy);
      this.playerAnim.flipX = f.flipX;
      this.playerAnim.isBack = f.isBack;
    }

    const iso = gridToIso(ev.x, ev.y);
    const heroCentered = ev.fromX === undefined || (ev.x === ev.fromX && ev.y === ev.fromY);
    let wx = iso.x;
    let wy = iso.y - (heroCentered ? 18 : 14);
    if (heroCentered && (ev.dx || ev.dy)) {
      const targetIso = gridToIso(ev.x + (ev.dx || 0), ev.y + (ev.dy || 0));
      wx = iso.x + (targetIso.x - iso.x) * 0.32;
      wy = iso.y + (targetIso.y - iso.y) * 0.32 - 16;
    }

    const smokeRgb = ['203, 213, 225', '148, 163, 184', '120, 113, 108', '100, 116, 139'];
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.random() * 6;
      const spd = 6 + Math.random() * 14;
      const life = 0.55 + Math.random() * 0.35;
      this.particles.push({
        wx: wx + Math.cos(a) * dist,
        wy: wy + Math.sin(a) * dist * 0.5,
        vx: Math.cos(a) * spd,
        vy: -16 - Math.random() * 14 + Math.sin(a) * spd * 0.3,
        gravity: -8,
        drag: 2.6,
        size: 4.5 + Math.random() * 3.5,
        grow: 8 + Math.random() * 5,
        soft: true,
        alpha: 0.72,
        rgb: smokeRgb[i % smokeRgb.length],
        color: '#cbd5e1',
        life,
        maxLife: life,
      });
    }

    const sparkCol = ev.color || '#a855f7';
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 14 + Math.random() * 20;
      const life = 0.25 + Math.random() * 0.18;
      this.particles.push({
        wx,
        wy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.5 - 12 - Math.random() * 14,
        gravity: 95,
        size: 1.5 + Math.random() * 1.1,
        color: sparkCol,
        life,
        maxLife: life,
      });
    }
  }

  /** Spawn a purple arcane transform puff and sparkles when a monster is polymorphed. */
  spawnPolymorph(ev) {
    if (ev.fromX !== undefined && (ev.x !== ev.fromX || ev.y !== ev.fromY)) {
      const f = deltaToFacing(ev.x - ev.fromX, ev.y - ev.fromY);
      this.playerAnim.flipX = f.flipX;
      this.playerAnim.isBack = f.isBack;
    }

    const iso = gridToIso(ev.x, ev.y);
    const wx = iso.x;
    const wy = iso.y - 14;
    const puffRgb = ev.invisible
      ? ['226, 232, 240', '192, 132, 252', '232, 121, 249', '226, 232, 240']
      : ['192, 132, 252', '232, 121, 249', '226, 232, 240'];
    const puffCount = ev.invisible ? 10 : 8;

    for (let i = 0; i < puffCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.random() * 6;
      const spd = 8 + Math.random() * 18;
      const life = 0.55 + Math.random() * 0.3;
      this.particles.push({
        wx: wx + Math.cos(a) * dist,
        wy: wy + Math.sin(a) * dist * 0.5,
        vx: Math.cos(a) * spd,
        vy: -12 - Math.random() * 14 + Math.sin(a) * spd * 0.35,
        gravity: -8,
        drag: 2.4,
        size: 5.5 + Math.random() * 4.5,
        grow: 8 + Math.random() * 5,
        soft: true,
        alpha: 0.68,
        rgb: puffRgb[i % puffRgb.length],
        color: '#e879f9',
        life,
        maxLife: life,
      });
    }

    const sparkCols = ['#e879f9', '#c084fc', '#fde047', '#f8fafc'];
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 18 + Math.random() * 40;
      const life = 0.32 + Math.random() * 0.24;
      this.particles.push({
        wx,
        wy: wy - 2,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.5 - 20 - Math.random() * 18,
        gravity: 40,
        size: 1.6 + Math.random() * 1.6,
        color: sparkCols[i % sparkCols.length],
        life,
        maxLife: life,
      });
    }
  }

  spawnPlayerFall(gx, gy, dmg = 0) {
    const iso = gridToIso(gx, gy);
    const dustRgb = ['203, 213, 225', '148, 163, 184', '168, 162, 158'];
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 18 + Math.random() * 30;
      const life = 0.45 + Math.random() * 0.25;
      this.particles.push({
        wx: iso.x + Math.cos(a) * 6,
        wy: iso.y - 2 + Math.sin(a) * 3,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.45 - 6 - Math.random() * 6,
        gravity: -4,
        drag: 2.8,
        size: 5 + Math.random() * 4,
        grow: 7 + Math.random() * 4,
        soft: true,
        alpha: 0.55,
        rgb: dustRgb[i % dustRgb.length],
        color: '#cbd5e1',
        life,
        maxLife: life,
      });
    }

    const pebbleCols = dmg > 0 ? ['#cbd5e1', '#94a3b8', '#ef4444'] : ['#cbd5e1', '#94a3b8'];
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 22 + Math.random() * 42;
      const life = 0.3 + Math.random() * 0.2;
      this.particles.push({
        wx: iso.x,
        wy: iso.y - 4,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.5 - 20 - Math.random() * 14,
        gravity: 110,
        size: 1.6 + Math.random() * 1.8,
        color: pebbleCols[i % pebbleCols.length],
        life,
        maxLife: life,
      });
    }

    if (dmg > 0) {
      this.pushFloatingText(iso.x, iso.y - 38, `-${dmg}`, '#ef4444', 1.05);
    }
  }

  isMonsterTileVisible(game, gx, gy, monId = 0) {
    const lv = game.currentLevel;
    if (!lv) return false;
    if (game.wizard) return true;
    if (!lv.know[gx]?.[gy]) return false;

    const m = monId || lv.mon[gx]?.[gy] || 0;
    if (m === MON_ID.INVISIBLESTALKER && game.timers.seeInvis <= 0) return false;
    if (m >= MON_ID.DEMONLORD && !game.passives.eyeOfLarn) return false;

    const biome = game.level === 0 ? 'town' : game.level > DBOTTOM ? 'volcano' : 'dungeon';
    if (biome === 'town' || game.timers.awareness > 0 || game.passives.orb) return true;

    const sightRadius = game.timers.blind > 0 ? 0 : 4;
    return Math.hypot(gx - game.px, gy - game.py) <= sightRadius + 0.8;
  }

  /** Spawn rising teleporter-style sparkles (or inverted sinking drain motes) and floor shimmer ring. */
  spawnGlitterBurst({ target, gx, gy, isHuge = false, subtle = false, palette, ringStroke, ringFill, direction = 'up' }) {
    const count = subtle ? 6 : (isHuge ? 12 : 9);
    const spreadX = isHuge ? 15 : 10;
    const baseHeight = isHuge ? 44 : 32;
    const extraHeight = isHuge ? 14 : 10;

    const sparkles = [];
    let maxEnd = 0;
    for (let i = 0; i < count; i++) {
      const slot = count > 1 ? (i / (count - 1)) * 2 - 1 : 0;
      const delay = Math.random() * (subtle ? 0.16 : 0.28);
      const duration = (subtle ? 0.48 : 0.56) + Math.random() * (subtle ? 0.14 : 0.20);
      maxEnd = Math.max(maxEnd, delay + duration);
      sparkles.push({
        ox: slot * spreadX + (Math.random() - 0.5) * 2.5,
        oy: (Math.random() - 0.5) * 6,
        height: baseHeight + Math.random() * extraHeight,
        delay,
        duration,
        arm: subtle ? 2.5 : 3.2,
        phase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length],
      });
    }

    this.glitterBursts.push({
      target,
      gx,
      gy,
      elapsed: 0,
      duration: maxEnd,
      ringDuration: subtle ? 0.34 : 0.48,
      ringRadius: isHuge ? 17 : 13,
      ringStroke,
      ringFill,
      subtle,
      direction,
      sparkles,
    });
  }

  /** Spawn rising teleporter-style sparkles and optional +HP text when hero or monster heals. */
  spawnHealGlitter(ev, game) {
    const isMonster = ev.target === 'monster';
    if (isMonster && !this.isMonsterTileVisible(game, ev.x, ev.y, ev.monId)) return;

    const monId = ev.monId || game.currentLevel?.mon[ev.x]?.[ev.y] || 0;
    const isHuge = isMonster && monId > 0 && isHugeMonster(MONSTERS[monId]);
    const subtle = Boolean(ev.subtle);

    this.spawnGlitterBurst({
      target: isMonster ? 'monster' : 'hero',
      gx: ev.x,
      gy: ev.y,
      isHuge,
      subtle,
      palette: ['#4ade80', '#86efac', '#bbf7d0', '#fef08a', '#ffffff', '#34d399'],
      ringStroke: '#86efac',
      ringFill: 'rgba(74, 222, 128, 0.22)',
    });

    const allowHeroText = Boolean((this.features || FEATURES).heroHealFloatingText);
    if (ev.amount > 0 && ev.showText !== false && (isMonster || allowHeroText)) {
      const iso = gridToIso(ev.x, ev.y);
      this.pushFloatingText(
        iso.x,
        iso.y - (isHuge ? 52 : 38),
        `+${ev.amount}`,
        '#4ade80',
        subtle ? 0.85 : 1.05,
      );
    }
  }

  /** Spawn an inverted sinking drain burst, tinted flash, and light shake on hero stat/XP/sickness drain. */
  spawnDrainBurst(ev, game) {
    const cfg = HERO_DRAIN_FX[ev.style] || HERO_DRAIN_FX.drain;
    this.playerAnim.hurtFlash = 0.20;
    this.playerAnim.hurtFlashColor = cfg.flashColor;
    this.shakeAmt = Math.max(this.shakeAmt, 2.5);
    this.spawnGlitterBurst({
      target: 'hero',
      gx: ev.x ?? game.px,
      gy: ev.y ?? game.py,
      isHuge: false,
      subtle: false,
      palette: cfg.palette,
      ringStroke: cfg.ringStroke,
      ringFill: cfg.ringFill,
      direction: 'down',
    });
  }

  /** Spawn rising sparkles and ground ring when casting a direct hero buff spell. */
  spawnHeroBuffGlitter(ev, game) {
    const cfg = HERO_BUFF_SPELL_FX[ev.code];
    if (!cfg) return;
    this.spawnGlitterBurst({
      target: 'hero',
      gx: ev.fromX ?? game.px,
      gy: ev.fromY ?? game.py,
      isHuge: false,
      subtle: false,
      palette: cfg.palette,
      ringStroke: cfg.ringStroke,
      ringFill: cfg.ringFill,
    });
  }

  /** Spawn crimson/ember teleporter-style sparkles when a monster materializes or teleports in. */
  spawnMonsterAppear(ev, game) {
    if (!this.isMonsterTileVisible(game, ev.x, ev.y, ev.monId)) return;

    const monId = ev.monId || game.currentLevel?.mon[ev.x]?.[ev.y] || 0;
    const isHuge = monId > 0 && isHugeMonster(MONSTERS[monId]);

    this.spawnGlitterBurst({
      target: 'monster',
      gx: ev.x,
      gy: ev.y,
      isHuge,
      subtle: Boolean(ev.subtle),
      palette: ['#f87171', '#fb923c', '#f472b6', '#fde047', '#fecaca', '#ef4444'],
      ringStroke: '#f87171',
      ringFill: 'rgba(239, 68, 68, 0.24)',
    });
  }

  pushFloatingText(wx, wy, text, color, life = 1.05) {
    let y = wy;
    for (let i = 0; i < 4; i++) {
      const overlap = this.floatingTexts.some(
        (ft) => Math.abs(ft.wx - wx) < 24 && Math.abs(ft.wy - y) < 16,
      );
      if (!overlap) break;
      y -= 16;
    }
    this.floatingTexts.push({
      wx,
      wy: y,
      text,
      color: color || '#ffffff',
      life,
      maxLife: life,
    });
  }

  spawnDust(gx, gy, color, count) {
    const iso = gridToIso(gx, gy);
    for (let i = 0; i < count; i++) {
      this.particles.push({
        wx: iso.x + (Math.random() - 0.5) * 12,
        wy: iso.y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 22,
        vy: -8 - Math.random() * 14,
        size: 2.5 + Math.random() * 2.5,
        color,
        life: 0.32 + Math.random() * 0.2,
        maxLife: 0.52,
      });
    }
  }

  spawnSparks(gx, gy, color, count) {
    const iso = gridToIso(gx, gy);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 65;
      this.particles.push({
        wx: iso.x,
        wy: iso.y - 16,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        size: 2 + Math.random() * 2.5,
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  spawnRustFlakes(gx, gy) {
    const iso = gridToIso(gx, gy);
    const cols = ['#b45309', '#c2410c', '#92400e', '#d97706'];
    for (let i = 0; i < 9; i++) {
      const life = 0.42 + Math.random() * 0.24;
      this.particles.push({
        wx: iso.x + (Math.random() - 0.5) * 16,
        wy: iso.y - 16 - Math.random() * 12,
        vx: (Math.random() - 0.5) * 34,
        vy: -14 - Math.random() * 18,
        gravity: 165,
        drag: 0.8,
        size: 2.3 + Math.random() * 1.4,
        color: cols[i % cols.length],
        life,
        maxLife: life,
      });
    }
  }

  spawnChestExplosion(gx, gy, noxious = false, dmg = 0) {
    const iso = gridToIso(gx, gy);
    this.explosions.push({
      wx: iso.x,
      wy: iso.y - 12,
      progress: 0,
      duration: 0.42,
      noxious,
    });

    // Billowing smoke / toxic cloud puffs that expand and fade out smoothly
    const cloudRgb = noxious
      ? ['132, 204, 22', '101, 163, 13', '71, 85, 105', '51, 65, 85']
      : ['120, 113, 108', '87, 83, 78', '234, 88, 12', '68, 64, 60'];
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.random() * 10;
      const spd = 8 + Math.random() * 22;
      const life = 1.1 + Math.random() * 0.65;
      this.particles.push({
        wx: iso.x + Math.cos(a) * dist,
        wy: iso.y - 10 + Math.sin(a) * dist * 0.5,
        vx: Math.cos(a) * spd,
        vy: -14 - Math.random() * 14 + Math.sin(a) * spd * 0.35,
        gravity: -6,
        drag: 2.2,
        size: 7 + Math.random() * 6,
        grow: 10 + Math.random() * 6,
        soft: true,
        alpha: 0.65,
        rgb: cloudRgb[i % cloudRgb.length],
        color: '#78716c',
        life,
        maxLife: life,
      });
    }

    // Fast sparks & wooden splinters bursting outward
    const sparkCols = noxious
      ? ['#bef264', '#84cc16', '#b45309']
      : ['#fef08a', '#fb923c', '#b45309'];
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 75;
      const life = 0.35 + Math.random() * 0.3;
      this.particles.push({
        wx: iso.x,
        wy: iso.y - 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.6 - 28 - Math.random() * 22,
        gravity: 110,
        size: 1.8 + Math.random() * 2.0,
        color: sparkCols[i % sparkCols.length],
        life,
        maxLife: life,
      });
    }

    if (dmg > 0) {
      this.pushFloatingText(iso.x, iso.y - 38, `-${dmg}`, '#ef4444', 1.05);
    }
  }

  spawnMonsterBreath(fromGx, fromGy, toGx, toGy, ev) {
    const fromIso = gridToIso(fromGx, fromGy);
    const toIso = gridToIso(toGx, toGy);
    const isHuge = ev.monId ? isHugeMonster(MONSTERS[ev.monId]) : Boolean(ev.heavy);
    const rawStartX = fromIso.x;
    const rawStartY = fromIso.y - (isHuge ? 26 : 18);
    const rawEndX = toIso.x;
    const rawEndY = toIso.y - 18;
    const dx = rawEndX - rawStartX;
    const dy = rawEndY - rawStartY;
    const startX = rawStartX + dx * 0.12;
    const startY = rawStartY + dy * 0.12;
    const endX = rawStartX + dx * 1.15;
    const endY = rawStartY + dy * 1.15;

    const elem = ev.element || 'fire';
    const isWater = elem === 'water';
    const isFrost = elem === 'frost';

    this.breathCones.push({
      startX,
      startY,
      endX,
      endY,
      element: elem,
      heavy: Boolean(ev.heavy),
      progress: 0,
      duration: isWater ? 0.36 : 0.42,
      seed: Math.random() * 100,
    });

    if (isWater) {
      const dropCols = ['#0284c7', '#0ea5e9', '#38bdf8', '#e0f2fe'];
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 26 + Math.random() * 54;
        const life = 0.32 + Math.random() * 0.22;
        this.particles.push({
          wx: toIso.x,
          wy: toIso.y - 18,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd * 0.65 - 26 - Math.random() * 20,
          gravity: 130,
          size: 1.8 + Math.random() * 2.0,
          color: dropCols[i % dropCols.length],
          life,
          maxLife: life,
        });
      }
    } else {
      const puffCount = ev.heavy ? 10 : 7;
      const puffRgb = isFrost
        ? ['224, 242, 254', '186, 230, 253', '241, 245, 249', '125, 211, 252']
        : ['68, 64, 60', '41, 37, 36', '87, 83, 78', '28, 25, 23'];
      for (let i = 0; i < puffCount; i++) {
        const t = 0.55 + Math.random() * 0.5;
        const sx = startX + (endX - startX) * t + (Math.random() - 0.5) * 14;
        const sy = startY + (endY - startY) * t + (Math.random() - 0.5) * 10;
        const life = 0.75 + Math.random() * 0.45;
        this.particles.push({
          wx: sx,
          wy: sy,
          vx: (Math.random() - 0.5) * 18,
          vy: isFrost ? (-4 + Math.random() * 8) : (-12 - Math.random() * 14),
          gravity: isFrost ? 14 : -10,
          drag: 2.2,
          size: 6 + Math.random() * 5,
          grow: 9 + Math.random() * 5,
          soft: true,
          alpha: isFrost ? 0.52 : 0.62,
          rgb: puffRgb[i % puffRgb.length],
          color: isFrost ? '#e0f2fe' : '#44403c',
          life,
          maxLife: life,
        });
      }
    }

    if (!ev.resisted && ev.dmg > 0) {
      this.pushFloatingText(toIso.x, toIso.y - 38, `-${ev.dmg}`, '#ef4444', 1.05);
    }
  }

  spawnPsionicBlast(fromGx, fromGy, toGx, toGy, ev) {
    const fromIso = gridToIso(fromGx, fromGy);
    const toIso = gridToIso(toGx, toGy);
    const isHuge = ev.monId ? isHugeMonster(MONSTERS[ev.monId]) : true;
    const variant = ev.variant || 'psionic';
    const isDisenchant = variant === 'disenchant';
    const isConfuse = variant === 'confuse';

    const startX = isDisenchant ? toIso.x : fromIso.x;
    const startY = isDisenchant ? toIso.y - 20 : fromIso.y - (isHuge ? 30 : 22);
    const endX = isDisenchant ? fromIso.x : toIso.x;
    const endY = isDisenchant ? fromIso.y - (isHuge ? 26 : 20) : toIso.y - 30;

    this.psionicWaves.push({
      startX,
      startY,
      endX,
      endY,
      ringX: toIso.x,
      ringY: isDisenchant ? toIso.y - 22 : toIso.y - 30,
      variant,
      progress: 0,
      duration: isConfuse ? 0.36 : isDisenchant ? 0.38 : 0.42,
    });

    if (isConfuse) {
      this.pushFloatingText(toIso.x, toIso.y - 38, 'CONFUSED!', '#facc15', 1.05);
    } else if (isDisenchant) {
      this.pushFloatingText(toIso.x, toIso.y - 38, 'DISENCHANT!', '#38bdf8', 1.05);
    } else if (ev.dmg > 0) {
      this.pushFloatingText(toIso.x, toIso.y - 38, `-${ev.dmg}`, '#ef4444', 1.05);
    }
  }

  spawnDartTrap(gx, gy, dmg, strLost = 0, poison = true) {
    const iso = gridToIso(gx, gy);
    const dir = Math.random() < 0.5 ? 1 : -1;
    this.dartHits.push({
      startX: iso.x - dir * 56,
      startY: iso.y - 34,
      endX: iso.x,
      endY: iso.y - 18,
      progress: 0,
      duration: 0.34,
      poison,
    });

    const particleCols = poison
      ? ['#84cc16', '#4ade80', '#bef264']
      : ['#f87171', '#fca5a5', '#fde047'];
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 22 + Math.random() * 42;
      const life = 0.28 + Math.random() * 0.18;
      this.particles.push({
        wx: iso.x,
        wy: iso.y - 18,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.65 - 16,
        gravity: 65,
        size: 2 + Math.random() * 2,
        color: particleCols[i % particleCols.length],
        life,
        maxLife: life,
      });
    }

    this.floatingTexts.push({
      wx: iso.x,
      wy: iso.y - 38,
      text: `-${dmg}`,
      color: '#ef4444',
      life: 1.05,
      maxLife: 1.05,
    });
    if (strLost > 0) {
      this.floatingTexts.push({
        wx: iso.x,
        wy: iso.y - 54,
        text: `-${strLost} STR`,
        color: '#84cc16',
        life: 1.25,
        maxLife: 1.25,
      });
    }
  }

  spawnMonsterArrow(fromGx, fromGy, toGx, toGy, hit = true, dmg = 0) {
    const fromIso = gridToIso(fromGx, fromGy);
    const toIso = gridToIso(toGx, toGy);
    const dx = toIso.x - fromIso.x;
    const dy = (toIso.y - 18) - (fromIso.y - 18);
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;

    const startX = fromIso.x + ux * 8;
    const startY = fromIso.y - 18 + uy * 8;
    let endX = toIso.x;
    let endY = toIso.y - 18;
    if (!hit) {
      const side = Math.random() < 0.5 ? 1 : -1;
      endX = toIso.x + ux * 16 - uy * 10 * side;
      endY = toIso.y - 18 + uy * 16 + ux * 10 * side;
    }

    this.dartHits.push({
      startX,
      startY,
      endX,
      endY,
      progress: 0,
      duration: hit ? 0.30 : 0.34,
      poison: false,
      showImpact: hit,
      impactColor: dmg > 0 ? '#fde047' : '#cbd5e1',
    });
  }

  spawnElectricShock(fromGx, fromGy, gx, gy, dmg) {
    const fromIso = gridToIso(fromGx, fromGy);
    const toIso = gridToIso(gx, gy);
    this.electricShocks.push({
      startX: fromIso.x,
      startY: fromIso.y - 18,
      endX: toIso.x,
      endY: toIso.y - 20,
      progress: 0,
      duration: 0.42,
      seed: Math.random() * 100,
    });

    // const sparkCols = ['#38bdf8', '#e0f2fe', '#fde047', '#ffffff'];
    // for (let i = 0; i < 10; i++) {
    //   const a = Math.random() * Math.PI * 2;
    //   const spd = 30 + Math.random() * 48;
    //   const life = 0.22 + Math.random() * 0.2;
    //   this.particles.push({
    //     wx: toIso.x,
    //     wy: toIso.y - 20,
    //     vx: Math.cos(a) * spd,
    //     vy: Math.sin(a) * spd * 0.65 - 18,
    //     gravity: 85,
    //     size: 1.6 + Math.random() * 1.6,
    //     color: sparkCols[i % sparkCols.length],
    //     life,
    //     maxLife: life,
    //   });
    // }

    this.floatingTexts.push({
      wx: toIso.x,
      wy: toIso.y - 40,
      text: `-${dmg}`,
      color: '#ef4444',
      life: 1.05,
      maxLife: 1.05,
    });
  }

  /** Sample position and direction angle along an iso polyline at pixel distance `dist`. */
  sampleIsoPath(isoPts, segLens, totalLen, dist) {
    if (isoPts.length === 0) return { x: 0, y: 0, angle: 0 };
    if (isoPts.length === 1 || totalLen <= 0.001) return { x: isoPts[0].x, y: isoPts[0].y, angle: 0 };
    const d = Math.max(0, Math.min(totalLen, dist));
    let acc = 0;
    for (let i = 0; i < segLens.length; i++) {
      const sl = segLens[i];
      if (d <= acc + sl || i === segLens.length - 1) {
        const a = isoPts[i];
        const b = isoPts[i + 1];
        const frac = sl > 0.001 ? Math.max(0, Math.min(1, (d - acc) / sl)) : 1;
        return {
          x: a.x + (b.x - a.x) * frac,
          y: a.y + (b.y - a.y) * frac,
          angle: Math.atan2(b.y - a.y, b.x - a.x),
        };
      }
      acc += sl;
    }
    const last = isoPts[isoPts.length - 1];
    const prev = isoPts[isoPts.length - 2];
    return { x: last.x, y: last.y, angle: Math.atan2(last.y - prev.y, last.x - prev.x) };
  }

  /** Spawn a styled or classic arcane projectile along a missile ray path. */
  spawnProjectile(path, color = '#60a5fa', style = null) {
    if (!Array.isArray(path) || path.length < 2) return;
    const pts = [];
    for (const p of path) {
      const last = pts[pts.length - 1];
      if (!last || last.x !== p.x || last.y !== p.y) pts.push({ x: p.x, y: p.y });
    }
    if (pts.length < 2) return;

    const f = deltaToFacing(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    this.playerAnim.flipX = f.flipX;
    this.playerAnim.isBack = f.isBack;

    const isoPts = pts.map((p) => {
      const iso = gridToIso(p.x, p.y);
      return { x: iso.x, y: iso.y - 16 };
    });
    const segLens = [];
    let totalLen = 0;
    for (let i = 0; i < isoPts.length - 1; i++) {
      const len = Math.hypot(isoPts[i + 1].x - isoPts[i].x, isoPts[i + 1].y - isoPts[i].y);
      segLens.push(len);
      totalLen += len;
    }

    let duration = 0.24;
    let flyFrac = 1;
    if (style === 'fireball') {
      duration = Math.max(0.22, Math.min(0.40, totalLen / 520));
      flyFrac = 1;
    } else if (style === 'frost') {
      duration = Math.max(0.36, Math.min(0.54, totalLen / 460 + 0.16));
      flyFrac = 0.65;
    } else if (style === 'sonic') {
      duration = Math.max(0.30, Math.min(0.46, totalLen / 560 + 0.12));
      flyFrac = 0.68;
    }

    this.projectiles.push({
      path: pts,
      isoPts,
      segLens,
      totalLen,
      color,
      style,
      elapsed: 0,
      duration,
      flyFrac,
      trailAcc: 0,
      impacted: false,
      seed: Math.random() * 100,
    });
  }

  /** Spawn a jagged gold-yellow + white-core lightning bolt along a missile path. */
  spawnLightningBolt(path, color = '#fde047') {
    if (!Array.isArray(path) || path.length < 2) return;

    const pts = [];
    for (const p of path) {
      const last = pts[pts.length - 1];
      if (!last || last.x !== p.x || last.y !== p.y) pts.push({ x: p.x, y: p.y });
    }
    if (pts.length < 2) return;

    const f = deltaToFacing(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    this.playerAnim.flipX = f.flipX;
    this.playerAnim.isBack = f.isBack;

    // Collapse collinear tiles into straight legs while keeping bounce/turn vertices.
    const vertices = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = vertices[vertices.length - 1];
      const cur = pts[i];
      const next = pts[i + 1];
      const dx1 = cur.x - prev.x;
      const dy1 = cur.y - prev.y;
      const dx2 = next.x - cur.x;
      const dy2 = next.y - cur.y;
      const collinearSameDir = dx1 * dy2 === dy1 * dx2 && dx1 * dx2 + dy1 * dy2 > 0;
      if (!collinearSameDir) vertices.push(cur);
    }
    vertices.push(pts[pts.length - 1]);

    const isoVerts = vertices.map((v) => {
      const iso = gridToIso(v.x, v.y);
      return { x: iso.x, y: iso.y - 18 };
    });

    const legs = [];
    const bounces = [];
    let totalLen = 0;
    for (let i = 0; i < isoVerts.length - 1; i++) {
      const a = isoVerts[i];
      const b = isoVerts[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 0.5) continue;
      if (i > 0) bounces.push({ x: a.x, y: a.y, dist: totalLen });
      legs.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, len, startDist: totalLen, legIdx: legs.length });
      totalLen += len;
    }
    if (legs.length === 0) return;

    const forks = [];
    const eligibleLegs = legs.filter((l) => l.len >= 28);
    if (eligibleLegs.length > 0) {
      const targetForks = eligibleLegs.length === 1 && eligibleLegs[0].len < 56 ? 1 : 2;
      for (let i = 0; i < targetForks; i++) {
        const leg = eligibleLegs[i % eligibleLegs.length];
        const t = targetForks === 2 && eligibleLegs.length === 1
          ? (i === 0 ? 0.34 : 0.64) + (Math.random() - 0.5) * 0.08
          : 0.30 + Math.random() * 0.42;
        const startX = leg.x0 + (leg.x1 - leg.x0) * t;
        const startY = leg.y0 + (leg.y1 - leg.y0) * t;
        const baseAngle = Math.atan2(leg.y1 - leg.y0, leg.x1 - leg.x0);
        const side = i % 2 === 0 ? 1 : -1;
        const forkAngle = baseAngle + side * (0.6 + Math.random() * 0.35);
        const forkLen = 14 + Math.random() * 10;
        forks.push({
          anchorDist: leg.startDist + leg.len * t,
          startX,
          startY,
          endX: startX + Math.cos(forkAngle) * forkLen,
          endY: startY + Math.sin(forkAngle) * forkLen,
          seed: Math.random() * 100,
        });
      }
    }

    const endPt = isoVerts[isoVerts.length - 1];
    this.lightningBolts.push({
      legs,
      bounces,
      forks,
      endX: endPt.x,
      endY: endPt.y,
      totalLen,
      progress: 0,
      duration: 0.36,
      seed: Math.random() * 100,
      color,
    });

    this.shakeAmt = Math.max(this.shakeAmt, 3);

    const sparkCols = ['#fde047', '#fef08a', '#ffffff'];
    const spawnImpactSparks = (wx, wy, count) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 28 + Math.random() * 52;
        const life = 0.22 + Math.random() * 0.16;
        this.particles.push({
          wx,
          wy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd * 0.65 - 16 - Math.random() * 12,
          gravity: 95,
          size: 1.5 + Math.random() * 1.3,
          color: sparkCols[i % sparkCols.length],
          life,
          maxLife: life,
        });
      }
    };
    spawnImpactSparks(endPt.x, endPt.y, 10);
    for (const b of bounces) spawnImpactSparks(b.x, b.y, 6);
  }

  /** Collect the 8 surrounding in-bounds non-wall tiles for 3x3 hero-eye AoE spells. */
  getOpenNeighborTiles(gx, gy, game) {
    const lv = game?.currentLevel;
    const openTiles = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        if (dx === 0 && dy === 0) continue;
        const tx = gx + dx;
        const ty = gy + dy;
        if (tx < 0 || tx >= MAXX || ty < 0 || ty >= MAXY) continue;
        if (lv && lv.item[tx]?.[ty] === OBJ.OWALL) continue;
        const iso = gridToIso(tx, ty);
        openTiles.push({
          gx: tx,
          gy: ty,
          x: iso.x,
          y: iso.y,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
    return openTiles;
  }

  /** Spawn a wall-aware 3x3 acid-green Cloud Kill miasma with a clear eye over the hero. */
  spawnCloudKill(gx, gy, game) {
    const center = gridToIso(gx, gy);
    const openTiles = this.getOpenNeighborTiles(gx, gy, game);

    const bubbles = [];
    if (openTiles.length > 0) {
      for (const t of openTiles) {
        const count = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
          bubbles.push({
            x: t.x + (Math.random() - 0.5) * 26,
            y: t.y + (Math.random() - 0.5) * 12,
            rise: 18 + Math.random() * 14,
            r: 2.0 + Math.random() * 2.0,
            delay: Math.random() * 0.42,
            life: 0.55 + Math.random() * 0.35,
            wobble: (Math.random() - 0.5) * 8,
            phase: Math.random() * Math.PI * 2,
            color: i % 2 === 0 ? '#bef264' : '#d9f99d',
          });
        }
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.random() * 0.4;
        bubbles.push({
          x: center.x + Math.cos(a) * 18,
          y: center.y + Math.sin(a) * 9,
          rise: 18 + Math.random() * 14,
          r: 2.0 + Math.random() * 2.0,
          delay: Math.random() * 0.42,
          life: 0.55 + Math.random() * 0.35,
          wobble: (Math.random() - 0.5) * 8,
          phase: Math.random() * Math.PI * 2,
          color: i % 2 === 0 ? '#bef264' : '#d9f99d',
        });
      }
    }

    this.cloudKills.push({
      cx: center.x,
      cy: center.y,
      tiles: openTiles,
      bubbles,
      elapsed: 0,
      duration: 1.35,
    });

    const cloudRgb = ['132, 204, 22', '101, 163, 13', '163, 230, 53', '77, 124, 15', '63, 98, 18'];
    let colorIdx = 0;
    const pushPuff = (wx, wy, vx, vy) => {
      const life = 1.0 + Math.random() * 0.48;
      this.particles.push({
        wx,
        wy,
        vx,
        vy,
        gravity: -5,
        drag: 2.6,
        size: 8 + Math.random() * 5,
        grow: 8 + Math.random() * 4,
        soft: true,
        alpha: 0.54,
        rgb: cloudRgb[colorIdx++ % cloudRgb.length],
        color: '#84cc16',
        life,
        maxLife: life,
      });
    };

    if (openTiles.length > 0) {
      for (const t of openTiles) {
        const dx = t.x - center.x;
        const dy = t.y - center.y;
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        const puffs = 3 + Math.floor(Math.random() * 2);
        for (let i = 0; i < puffs; i++) {
          const drift = 6 + Math.random() * 9;
          pushPuff(
            t.x + nx * (4 + Math.random() * 6) + (Math.random() - 0.5) * 18,
            t.y - 6 + ny * (2 + Math.random() * 4) + (Math.random() - 0.5) * 8,
            nx * drift + (Math.random() - 0.5) * 6,
            -4 - Math.random() * 7 + ny * drift * 0.4,
          );
        }
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.random() * 0.3;
        const drift = 6 + Math.random() * 6;
        pushPuff(
          center.x + Math.cos(a) * 18,
          center.y - 6 + Math.sin(a) * 9,
          Math.cos(a) * drift,
          -4 - Math.random() * 7 + Math.sin(a) * drift * 0.4,
        );
      }
    }
  }

  /** Spawn a wall-aware 3x3 surging Flood around the hero with splash droplets. */
  spawnFlood(gx, gy, game) {
    const center = gridToIso(gx, gy);
    const openTiles = this.getOpenNeighborTiles(gx, gy, game);
    this.floods.push({
      cx: center.x,
      cy: center.y,
      tiles: openTiles,
      elapsed: 0,
      duration: 0.95,
    });
    this.shakeAmt = Math.max(this.shakeAmt, 2.5);

    const dropCols = ['#e0f2fe', '#7dd3fc', '#38bdf8', '#0284c7'];
    let colorIdx = 0;
    const pushDrop = (wx, wy, vx, vy) => {
      const life = 0.34 + Math.random() * 0.22;
      this.particles.push({
        wx,
        wy,
        vx,
        vy,
        gravity: 160,
        size: 1.8 + Math.random() * 1.2,
        color: dropCols[colorIdx++ % dropCols.length],
        life,
        maxLife: life,
      });
    };

    if (openTiles.length > 0) {
      for (const t of openTiles) {
        const dx = t.x - center.x;
        const dy = t.y - center.y;
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        const count = 3 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
          const outSpd = 12 + Math.random() * 20;
          pushDrop(
            t.x + (Math.random() - 0.5) * 18,
            t.y - 2 + (Math.random() - 0.5) * 8,
            nx * outSpd + (Math.random() - 0.5) * 16,
            -32 - Math.random() * 32 + ny * outSpd * 0.3,
          );
        }
      }
    } else {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.random() * 0.25;
        const outSpd = 14 + Math.random() * 16;
        pushDrop(
          center.x + Math.cos(a) * 16,
          center.y - 2 + Math.sin(a) * 8,
          Math.cos(a) * outSpd,
          -32 - Math.random() * 32 + Math.sin(a) * outSpd * 0.3,
        );
      }
    }
  }

  /** Spawn a wall-aware 3x3 ring of Magic Fire flame tongues & rising embers around the hero. */
  spawnMagicFire(gx, gy, game) {
    const center = gridToIso(gx, gy);
    const openTiles = this.getOpenNeighborTiles(gx, gy, game);
    const flames = [];

    if (openTiles.length > 0) {
      for (const t of openTiles) {
        for (let i = 0; i < 3; i++) {
          flames.push({
            x: t.x + (Math.random() - 0.5) * 22,
            y: t.y + (Math.random() - 0.5) * 10,
            h: 16 + Math.random() * 10,
            w: 6 + Math.random() * 3.5,
            phase: Math.random() * Math.PI * 2,
            delay: Math.random() * 0.08,
          });
        }
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        flames.push({
          x: center.x + Math.cos(a) * 20,
          y: center.y + Math.sin(a) * 10,
          h: 16 + Math.random() * 10,
          w: 6 + Math.random() * 3.5,
          phase: Math.random() * Math.PI * 2,
          delay: Math.random() * 0.08,
        });
      }
    }

    this.magicFires.push({
      cx: center.x,
      cy: center.y,
      tiles: openTiles,
      flames,
      elapsed: 0,
      duration: 1.05,
    });
    this.shakeAmt = Math.max(this.shakeAmt, 3);

    const emberCols = ['#fef08a', '#fb923c', '#ef4444', '#fde047'];
    let colorIdx = 0;
    const pushEmber = (wx, wy) => {
      const life = 0.45 + Math.random() * 0.40;
      this.particles.push({
        wx,
        wy,
        vx: (Math.random() - 0.5) * 18,
        vy: -22 - Math.random() * 24,
        gravity: -10,
        size: 1.5 + Math.random() * 1.0,
        color: emberCols[colorIdx++ % emberCols.length],
        life,
        maxLife: life,
      });
    };

    if (openTiles.length > 0) {
      for (const t of openTiles) {
        for (let i = 0; i < 3; i++) {
          pushEmber(t.x + (Math.random() - 0.5) * 20, t.y - 4 + (Math.random() - 0.5) * 8);
        }
        const puffLife = 0.7 + Math.random() * 0.25;
        this.particles.push({
          wx: t.x + (Math.random() - 0.5) * 10,
          wy: t.y - 8,
          vx: (Math.random() - 0.5) * 8,
          vy: -14,
          gravity: -8,
          drag: 2.0,
          size: 7,
          grow: 9,
          soft: true,
          alpha: 0.34,
          rgb: '234, 88, 12',
          color: '#ea580c',
          life: puffLife,
          maxLife: puffLife,
        });
      }
    } else {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        pushEmber(center.x + Math.cos(a) * 18, center.y - 4 + Math.sin(a) * 9);
      }
    }
  }

  /** Spawn a quick silver/ice-blue shimmer veil and dashed rings when casting Invisibility. */
  spawnInvisVeil(gx, gy) {
    this.invisVeils.push({ gx, gy, elapsed: 0, duration: 0.58 });
    const iso = gridToIso(gx, gy);
    const cols = ['#ffffff', '#e2e8f0', '#bae6fd'];
    for (let i = 0; i < 10; i++) {
      const life = 0.42 + Math.random() * 0.26;
      this.particles.push({
        wx: iso.x + (Math.random() - 0.5) * 24,
        wy: iso.y - 6 - Math.random() * 26,
        vx: (Math.random() - 0.5) * 14,
        vy: -14 - Math.random() * 14,
        gravity: -6,
        size: 1.4 + Math.random() * 0.9,
        color: cols[i % cols.length],
        life,
        maxLife: life,
      });
    }
  }

  /** Spawn a fanning silk shot and scalloped cobweb snare around a Web spell target. */
  spawnWebSnare(ev, game) {
    if (!ev.reflected && ev.fromX !== undefined && (ev.x !== ev.fromX || ev.y !== ev.fromY)) {
      const f = deltaToFacing(ev.x - ev.fromX, ev.y - ev.fromY);
      this.playerAnim.flipX = f.flipX;
      this.playerAnim.isBack = f.isBack;
    }

    const fromIso = gridToIso(ev.fromX ?? game.px, ev.fromY ?? game.py);
    const toIso = gridToIso(ev.x, ev.y);
    const monId = game?.currentLevel?.mon[ev.x]?.[ev.y] || 0;
    const isHuge = !ev.reflected && monId > 0 && isHugeMonster(MONSTERS[monId]);

    const startX = fromIso.x;
    const startY = fromIso.y - 16;
    const endX = toIso.x;
    const endY = toIso.y - (isHuge ? 20 : 14);

    this.webSnares.push({
      startX,
      startY,
      endX,
      endY,
      radius: isHuge ? 24 : 18,
      elapsed: 0,
      duration: 0.95,
      seed: Math.random() * 100,
    });

    const silkCols = ['#ffffff', '#e2e8f0', '#cbd5e1'];
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 14 + Math.random() * 18;
      const life = 0.35 + Math.random() * 0.25;
      this.particles.push({
        wx: endX + (Math.random() - 0.5) * 10,
        wy: endY + (Math.random() - 0.5) * 8,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.65 - 6,
        gravity: 18,
        size: 1.4 + Math.random() * 0.9,
        color: silkCols[i % silkCols.length],
        life,
        maxLife: life,
      });
    }
  }

  /** Spawn dreamy rising Z glyphs and a soft indigo lullaby halo for Sleep. */
  spawnSleepEffect(ev, game) {
    if (!ev.reflected && ev.fromX !== undefined && (ev.x !== ev.fromX || ev.y !== ev.fromY)) {
      const f = deltaToFacing(ev.x - ev.fromX, ev.y - ev.fromY);
      this.playerAnim.flipX = f.flipX;
      this.playerAnim.isBack = f.isBack;
    }

    const toIso = gridToIso(ev.x, ev.y);
    const monId = game?.currentLevel?.mon[ev.x]?.[ev.y] || 0;
    const isHuge = !ev.reflected && monId > 0 && isHugeMonster(MONSTERS[monId]);

    this.sleepEffects.push({
      x: toIso.x,
      y: toIso.y,
      headOffset: isHuge ? 42 : 30,
      isHuge,
      elapsed: 0,
      duration: 1.25,
      glyphs: [
        { text: 'z', delay: 0.0, life: 0.78, size: 10, rise: 26, ox: -4, phase: 0.2, color: '#e0e7ff' },
        { text: 'Z', delay: 0.20, life: 0.80, size: 13, rise: 32, ox: 2, phase: 1.9, color: '#c7d2fe' },
        { text: 'Z', delay: 0.40, life: 0.82, size: 15, rise: 36, ox: 7, phase: 3.6, color: '#a5b4fc' },
      ],
    });

    const moteCols = ['#e0e7ff', '#c7d2fe', '#a5b4fc'];
    for (let i = 0; i < 6; i++) {
      const life = 0.45 + Math.random() * 0.30;
      this.particles.push({
        wx: toIso.x + (Math.random() - 0.5) * 20,
        wy: toIso.y - 14 + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 12,
        vy: -12 - Math.random() * 10,
        gravity: -4,
        size: 1.4 + Math.random() * 0.8,
        color: moteCols[i % moteCols.length],
        life,
        maxLife: life,
      });
    }
  }

  /** Spawn a crimson/obsidian Finger of Death beam, shock ring, and rising flat skull emblem. */
  spawnDeathRay(ev, game) {
    if (!ev.reflected && ev.fromX !== undefined && (ev.x !== ev.fromX || ev.y !== ev.fromY)) {
      const f = deltaToFacing(ev.x - ev.fromX, ev.y - ev.fromY);
      this.playerAnim.flipX = f.flipX;
      this.playerAnim.isBack = f.isBack;
    }

    const fromIso = gridToIso(ev.fromX ?? game.px, ev.fromY ?? game.py);
    const toIso = gridToIso(ev.x, ev.y);
    const monId = game?.currentLevel?.mon[ev.x]?.[ev.y] || 0;
    const isHuge = !ev.reflected && monId > 0 && isHugeMonster(MONSTERS[monId]);

    const startX = fromIso.x;
    const startY = fromIso.y - 16;
    const endX = toIso.x;
    const endY = toIso.y - (isHuge ? 22 : 16);

    this.deathRays.push({
      startX,
      startY,
      endX,
      endY,
      skullBaseY: toIso.y - (isHuge ? 38 : 28),
      elapsed: 0,
      duration: 0.78,
      seed: Math.random() * 100,
    });

    this.shakeAmt = Math.max(this.shakeAmt, 5.5);

    const sparkCols = ['#dc2626', '#ef4444', '#09090b', '#f8fafc'];
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 28 + Math.random() * 36;
      const life = 0.28 + Math.random() * 0.22;
      this.particles.push({
        wx: endX,
        wy: endY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.65 - 12,
        gravity: 65,
        size: 1.6 + Math.random() * 1.2,
        color: sparkCols[i % sparkCols.length],
        life,
        maxLife: life,
      });
    }
    for (let k = 0; k < 4; k++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 10 + Math.random() * 14;
      const life = 0.45 + Math.random() * 0.25;
      this.particles.push({
        wx: endX + Math.cos(a) * 4,
        wy: endY + Math.sin(a) * 2,
        vx: Math.cos(a) * spd,
        vy: -14 - Math.random() * 10,
        gravity: -6,
        drag: 2.0,
        size: 6 + Math.random() * 3,
        grow: 8,
        soft: true,
        alpha: 0.55,
        rgb: k % 2 === 0 ? '127, 29, 29' : '15, 23, 42',
        color: '#7f1d1d',
        life,
        maxLife: life,
      });
    }
  }

  /** Spawn a contracting parched-earth ring and siphoning moisture droplets for Dehydration. */
  spawnDehydration(ev, game) {
    if (!ev.reflected && ev.fromX !== undefined && (ev.x !== ev.fromX || ev.y !== ev.fromY)) {
      const f = deltaToFacing(ev.x - ev.fromX, ev.y - ev.fromY);
      this.playerAnim.flipX = f.flipX;
      this.playerAnim.isBack = f.isBack;
    }

    const toIso = gridToIso(ev.x, ev.y);
    const monId = game?.currentLevel?.mon[ev.x]?.[ev.y] || 0;
    const isHuge = !ev.reflected && monId > 0 && isHugeMonster(MONSTERS[monId]);
    const bodyH = isHuge ? 22 : 14;
    const spread = isHuge ? 15 : 11;

    const drops = [];
    for (let i = 0; i < 9; i++) {
      const ox = (Math.random() - 0.5) * spread * 2;
      const oy = (Math.random() - 0.5) * 12;
      drops.push({
        sx: toIso.x + ox,
        sy: toIso.y - bodyH + oy,
        dx: ox * 1.4 + (Math.random() - 0.5) * 10,
        rise: 26 + Math.random() * 16,
        r: 2.0 + Math.random() * 1.0,
        delay: Math.random() * 0.18,
        life: 0.52 + Math.random() * 0.20,
      });
    }

    this.dehydrations.push({
      x: toIso.x,
      y: toIso.y,
      isHuge,
      drops,
      elapsed: 0,
      duration: 0.92,
      seed: Math.random() * 100,
    });

    this.shakeAmt = Math.max(this.shakeAmt, 2.5);

    const sandCols = ['#f59e0b', '#fbbf24', '#d97706', '#fef3c7'];
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 18 + Math.random() * 26;
      const life = 0.34 + Math.random() * 0.20;
      this.particles.push({
        wx: toIso.x + (Math.random() - 0.5) * 12,
        wy: toIso.y - 12,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.5 - 10,
        gravity: 70,
        size: 1.5 + Math.random() * 0.9,
        color: sandCols[i % sandCols.length],
        life,
        maxLife: life,
      });
    }
    for (let k = 0; k < 4; k++) {
      const life = 0.42 + Math.random() * 0.24;
      this.particles.push({
        wx: toIso.x + (Math.random() - 0.5) * 14,
        wy: toIso.y - 14 + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 14,
        vy: -24 - Math.random() * 12,
        gravity: -8,
        drag: 1.8,
        size: 5.5 + Math.random() * 2.5,
        grow: 7,
        soft: true,
        alpha: 0.36,
        rgb: '186, 230, 253',
        color: '#bae6fd',
        life,
        maxLife: life,
      });
    }
  }

  /** Spawn shimmering violet illusion ripples and twin closing mirage silhouettes for Phantasmal Forces. */
  spawnPhantasm(ev, game) {
    if (!ev.reflected && ev.fromX !== undefined && (ev.x !== ev.fromX || ev.y !== ev.fromY)) {
      const f = deltaToFacing(ev.x - ev.fromX, ev.y - ev.fromY);
      this.playerAnim.flipX = f.flipX;
      this.playerAnim.isBack = f.isBack;
    }

    const toIso = gridToIso(ev.x, ev.y);
    const monId = game?.currentLevel?.mon[ev.x]?.[ev.y] || 0;
    const isHuge = !ev.reflected && monId > 0 && isHugeMonster(MONSTERS[monId]);
    const cy = toIso.y - (isHuge ? 22 : 16);

    this.phantasms.push({
      x: toIso.x,
      y: cy,
      isHuge,
      elapsed: 0,
      duration: 0.88,
      seed: Math.random() * 100,
    });

    this.shakeAmt = Math.max(this.shakeAmt, 2.2);

    const sparkCols = ['#f5d0fe', '#e879f9', '#c084fc', '#ffffff'];
    for (let i = 0; i < 8; i++) {
      const life = 0.36 + Math.random() * 0.24;
      this.particles.push({
        wx: toIso.x + (Math.random() - 0.5) * 18,
        wy: cy + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 38,
        vy: -14 - Math.random() * 18,
        gravity: -12,
        size: 1.5 + Math.random() * 0.9,
        color: sparkCols[i % sparkCols.length],
        life,
        maxLife: life,
      });
    }
  }

  /** Spawn a hellfire summoning ring, 3 staggered fiery claw slashes, and brimstone embers for Summon Demon. */
  spawnDemonSlash(ev, game) {
    if (!ev.reflected && ev.fromX !== undefined && (ev.x !== ev.fromX || ev.y !== ev.fromY)) {
      const f = deltaToFacing(ev.x - ev.fromX, ev.y - ev.fromY);
      this.playerAnim.flipX = f.flipX;
      this.playerAnim.isBack = f.isBack;
    }

    const toIso = gridToIso(ev.x, ev.y);
    const monId = game?.currentLevel?.mon[ev.x]?.[ev.y] || 0;
    const isHuge = !ev.reflected && monId > 0 && isHugeMonster(MONSTERS[monId]);
    const cy = toIso.y - (isHuge ? 24 : 16);
    const footY = toIso.y + 4;
    const flipX = (ev.fromX !== undefined && (ev.x - ev.fromX - (ev.y - ev.fromY)) < 0) ? -1 : 1;

    this.demonSlashes.push({
      x: toIso.x,
      y: cy,
      footY,
      isHuge,
      flipX,
      elapsed: 0,
      duration: 0.68,
    });

    this.shakeAmt = Math.max(this.shakeAmt, 4.5);

    const sparkCols = ['#fef08a', '#fb923c', '#ef4444', '#f97316'];
    for (let i = 0; i < 10; i++) {
      const life = 0.28 + Math.random() * 0.24;
      const spread = (Math.random() - 0.5) * 32;
      this.particles.push({
        wx: toIso.x + (Math.random() - 0.5) * 14,
        wy: cy + (Math.random() - 0.5) * 10,
        vx: flipX * (22 + Math.random() * 44) + spread,
        vy: 12 + Math.random() * 34 - 18,
        gravity: 48,
        size: 1.5 + Math.random() * 1.1,
        color: sparkCols[i % sparkCols.length],
        life,
        maxLife: life,
      });
    }

    for (let i = 0; i < 4; i++) {
      const a = Math.random() * Math.PI * 2;
      const life = 0.42 + Math.random() * 0.2;
      this.particles.push({
        wx: toIso.x + Math.cos(a) * 6,
        wy: cy + Math.sin(a) * 4,
        vx: Math.cos(a) * (10 + Math.random() * 12),
        vy: -14 - Math.random() * 14,
        gravity: -8,
        drag: 2.4,
        size: 5 + Math.random() * 3.5,
        grow: 8 + Math.random() * 4,
        soft: true,
        alpha: 0.55,
        rgb: i % 2 === 0 ? '234, 88, 12' : '127, 29, 29',
        color: '#ea580c',
        life,
        maxLife: life,
      });
    }
  }

  /** Spawn crumbling stone dust puffs & rubble chips bursting from Vaporize Rock tiles. */
  spawnVaporizeRock(ev, game) {
    const center = gridToIso(ev.x, ev.y);
    const baseStoneCols = ['#94a3b8', '#64748b', '#cbd5e1', '#475569'];
    const smokeRgb = ['148, 163, 184', '100, 116, 139', '203, 213, 225'];
    const tiles = [];

    for (const src of ev.tiles || []) {
      const iso = gridToIso(src.x, src.y);
      const chipCols = src.kind === 'door'
        ? ['#92400e', '#b45309', '#78350f', '#d97706']
        : src.kind === 'throne'
          ? [...baseStoneCols, '#eab308']
          : src.kind === 'statue'
            ? [...baseStoneCols, '#e2e8f0']
            : baseStoneCols;
      const chips = [];
      for (let i = 0; i < 5; i++) {
        chips.push({
          dx: (Math.random() - 0.5) * 18,
          dy: -6 - Math.random() * 14,
          vx: (Math.random() - 0.5) * 56,
          vy: -34 - Math.random() * 36,
          w: 3 + Math.random() * 3.5,
          h: 2.5 + Math.random() * 2.5,
          rot: Math.random() * Math.PI * 2,
          rotSpd: (Math.random() - 0.5) * 14,
          color: chipCols[i % chipCols.length],
        });
      }
      tiles.push({ x: iso.x, y: iso.y, chips });

      for (let i = 0; i < 5; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 8 + Math.random() * 14;
        const life = 0.45 + Math.random() * 0.25;
        this.particles.push({
          wx: iso.x + Math.cos(a) * 6,
          wy: iso.y - 10 + Math.sin(a) * 3,
          vx: Math.cos(a) * spd,
          vy: -14 - Math.random() * 14,
          gravity: -8,
          drag: 2.4,
          size: 6 + Math.random() * 4,
          grow: 10 + Math.random() * 5,
          soft: true,
          alpha: 0.68,
          rgb: smokeRgb[i % smokeRgb.length],
          color: '#cbd5e1',
          life,
          maxLife: life,
        });
      }

      for (let i = 0; i < 4; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 22 + Math.random() * 34;
        const life = 0.34 + Math.random() * 0.22;
        this.particles.push({
          wx: iso.x + (Math.random() - 0.5) * 12,
          wy: iso.y - 10 + (Math.random() - 0.5) * 6,
          vx: Math.cos(a) * spd,
          vy: -20 - Math.random() * 26,
          gravity: 120,
          size: 1.4 + Math.random() * 1.0,
          color: i % 2 === 0 ? '#cbd5e1' : '#94a3b8',
          life,
          maxLife: life,
        });
      }
    }

    this.vaporizeRocks.push({
      cx: center.x,
      cy: center.y,
      showCenterRing: !ev.noHeroRing,
      tiles,
      elapsed: 0,
      duration: 0.78,
    });

    this.shakeAmt = Math.max(this.shakeAmt, tiles.length > 0 ? 5.0 : 2.2);
  }

  /** Spawn wall-rise emergence, stone-dust puffs, seismic ring, and rubble chips for Make a Wall. */
  spawnMakeWall(ev, game) {
    if (ev.fromX !== undefined && (ev.x !== ev.fromX || ev.y !== ev.fromY)) {
      const f = deltaToFacing(ev.x - ev.fromX, ev.y - ev.fromY);
      this.playerAnim.flipX = f.flipX;
      this.playerAnim.isBack = f.isBack;
    }

    const iso = gridToIso(ev.x, ev.y);
    const chipCols = ['#94a3b8', '#64748b', '#cbd5e1', '#475569'];
    const smokeRgb = ['148, 163, 184', '100, 116, 139', '203, 213, 225'];
    const chips = [];

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const spd = 20 + Math.random() * 32;
      chips.push({
        dx: Math.cos(a) * (8 + Math.random() * 8),
        dy: Math.sin(a) * 4,
        vx: Math.cos(a) * spd,
        vy: -26 - Math.random() * 28,
        w: 2.5 + Math.random() * 2.5,
        h: 2 + Math.random() * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpd: (Math.random() - 0.5) * 14,
        color: chipCols[i % chipCols.length],
      });
    }

    this.wallRises.push({
      gx: ev.x,
      gy: ev.y,
      x: iso.x,
      y: iso.y,
      chips,
      elapsed: 0,
      duration: 0.68,
    });

    this.shakeAmt = Math.max(this.shakeAmt, 3.8);

    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 10 + Math.random() * 14;
      const life = 0.44 + Math.random() * 0.24;
      this.particles.push({
        wx: iso.x + Math.cos(a) * (8 + Math.random() * 8),
        wy: iso.y + 2 + Math.sin(a) * 4,
        vx: Math.cos(a) * spd,
        vy: -16 - Math.random() * 16,
        gravity: -6,
        drag: 2.3,
        size: 5 + Math.random() * 3.5,
        grow: 9 + Math.random() * 5,
        soft: true,
        alpha: 0.66,
        rgb: smokeRgb[i % smokeRgb.length],
        color: '#cbd5e1',
        life,
        maxLife: life,
      });
    }
  }

  /** Spawn expanding crimson dread shockwaves and terror streaks around the hero for Scare Monster. */
  spawnScarePulse(gx, gy) {
    const iso = gridToIso(gx, gy);
    this.scarePulses.push({
      cx: iso.x,
      cy: iso.y,
      elapsed: 0,
      duration: 0.78,
    });
    this.shakeAmt = Math.max(this.shakeAmt, 2.8);

    const sparkCols = ['#ef4444', '#dc2626', '#fca5a5', '#991b1b'];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
      const spd = 28 + Math.random() * 44;
      const life = 0.38 + Math.random() * 0.24;
      this.particles.push({
        wx: iso.x + Math.cos(a) * 10,
        wy: iso.y - 6 + Math.sin(a) * 5,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.5 - 10,
        gravity: -6,
        size: 1.6 + Math.random() * 1.0,
        color: sparkCols[i % sparkCols.length],
        life,
        maxLife: life,
      });
    }

    for (let i = 0; i < 4; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 12 + Math.random() * 16;
      const life = 0.46 + Math.random() * 0.22;
      this.particles.push({
        wx: iso.x + Math.cos(a) * 8,
        wy: iso.y - 8 + Math.sin(a) * 4,
        vx: Math.cos(a) * spd,
        vy: -10 - Math.random() * 12,
        gravity: -5,
        drag: 2.2,
        size: 6 + Math.random() * 3.5,
        grow: 11 + Math.random() * 5,
        soft: true,
        alpha: 0.44,
        rgb: i % 2 === 0 ? '185, 28, 28' : '127, 29, 29',
        color: '#b91c1c',
        life,
        maxLife: life,
      });
    }
  }

  /** Spawn an expanding hexagonal frost-lock ring and ice crystal motes for Hold Monster. */
  spawnHoldPulse(gx, gy) {
    const iso = gridToIso(gx, gy);
    this.holdPulses.push({
      cx: iso.x,
      cy: iso.y,
      elapsed: 0,
      duration: 0.78,
    });
    this.shakeAmt = Math.max(this.shakeAmt, 2.0);

    const frostCols = ['#e0f2fe', '#7dd3fc', '#38bdf8', '#ffffff'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 22 + Math.random() * 32;
      const life = 0.42 + Math.random() * 0.24;
      this.particles.push({
        wx: iso.x + Math.cos(a) * 10,
        wy: iso.y - 4 + Math.sin(a) * 5,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.5 - 8,
        gravity: -8,
        drag: 2.8,
        size: 1.5 + Math.random() * 1.0,
        color: frostCols[i % frostCols.length],
        life,
        maxLife: life,
      });
    }
  }

  /** Spawn staggered indigo temporal ripples, freezing clock dial, and braking motes for Time Stop. */
  spawnTimeStop(gx, gy) {
    const iso = gridToIso(gx, gy);
    this.timeStops.push({
      cx: iso.x,
      cy: iso.y,
      elapsed: 0,
      duration: 0.92,
    });

    const timeCols = ['#e0e7ff', '#a5b4fc', '#818cf8', '#6366f1'];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 24 + Math.random() * 28;
      const life = 0.56 + Math.random() * 0.26;
      this.particles.push({
        wx: iso.x + Math.cos(a) * 10,
        wy: iso.y - 4 + Math.sin(a) * 5,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.5 - 6,
        gravity: -3,
        drag: 3.5,
        size: 1.5 + Math.random() * 1.0,
        color: timeCols[i % timeCols.length],
        life,
        maxLife: life,
      });
    }
  }

  /** Spawn a transporter-style cyan beam, scan rings, and star glints (vanish or flipped arrival). */
  spawnTeleportAway(ev, game, { arrive = false } = {}) {
    if (arrive) {
      const pa = this.playerAnim;
      pa.gx = pa.fromX = pa.toX = ev.x;
      pa.gy = pa.fromY = pa.toY = ev.y;
      pa.t = 1;
    } else if (ev.fromX !== undefined && (ev.x !== ev.fromX || ev.y !== ev.fromY)) {
      const f = deltaToFacing(ev.x - ev.fromX, ev.y - ev.fromY);
      this.playerAnim.flipX = f.flipX;
      this.playerAnim.isBack = f.isBack;
    }

    const iso = gridToIso(ev.x, ev.y);
    const monId = arrive ? 0 : (ev.monId || 0);
    const isHuge = !arrive && monId > 0 && isHugeMonster(MONSTERS[monId]);
    const colH = arrive ? 40 : (isHuge ? 50 : 38);
    const colW = arrive ? 13 : (isHuge ? 16 : 12);
    const starCols = ['#ffffff', '#e0f2fe', '#7dd3fc', '#fde047'];
    const stars = [];

    for (let i = 0; i < 6; i++) {
      stars.push({
        dx: (Math.random() - 0.5) * colW * 1.4,
        y0: arrive ? (-colH + Math.random() * (colH * 0.72)) : (-4 - Math.random() * (colH * 0.78)),
        vy: arrive ? (12 + Math.random() * 14) : (-16 - Math.random() * 18),
        size: 2.6 + Math.random() * 1.8,
        delay: Math.random() * 0.14,
        color: starCols[i % starCols.length],
      });
    }

    this.teleportVanishes.push({
      x: iso.x,
      y: iso.y,
      isHuge,
      arrive,
      colH,
      colW,
      stars,
      elapsed: 0,
      duration: 0.72,
    });

    const moteCols = ['#ffffff', '#e0f2fe', '#7dd3fc', '#38bdf8', '#fde047'];
    for (let i = 0; i < 14; i++) {
      const life = 0.36 + Math.random() * 0.30;
      this.particles.push({
        wx: iso.x + (Math.random() - 0.5) * colW * 1.5,
        wy: iso.y - Math.random() * colH,
        vx: (Math.random() - 0.5) * 18,
        vy: arrive ? (-6 + Math.random() * 18) : (-20 - Math.random() * 24),
        gravity: arrive ? 12 : -10,
        drag: arrive ? 2.2 : 1.8,
        size: 1.4 + Math.random() * 1.1,
        color: moteCols[i % moteCols.length],
        life,
        maxLife: life,
      });
    }
  }

  update(dt, game) {
    this.time += dt;
    const pa = this.playerAnim;

    // Sync if teleported or external position change
    if (Math.hypot(pa.toX - game.px, pa.toY - game.py) > 2.2) {
      pa.gx = pa.fromX = pa.toX = game.px;
      pa.gy = pa.fromY = pa.toY = game.py;
      pa.t = 1;
    }

    if (pa.t < 1) {
      pa.t = Math.min(1, pa.t + dt / pa.duration);
      // Smooth ease-out-in stride interpolation
      const ease = pa.t < 0.5 ? 2 * pa.t * pa.t : 1 - Math.pow(-2 * pa.t + 2, 2) / 2;
      pa.gx = pa.fromX + (pa.toX - pa.fromX) * ease;
      pa.gy = pa.fromY + (pa.toY - pa.fromY) * ease;
      pa.walkPhase += dt * 18;
      pa.walkAmt = Math.min(1, pa.walkAmt + dt * 14);
    } else {
      pa.gx = game.px;
      pa.gy = game.py;
      pa.walkAmt = Math.max(0, pa.walkAmt - dt * 9);
      if (pa.walkAmt > 0.05) pa.walkPhase += dt * 10;
    }

    if (pa.attackAmt > 0) {
      pa.attackAmt += dt * 4.8;
      if (pa.attackAmt >= 1) pa.attackAmt = 0;
    }
    if (pa.hurtFlash > 0) pa.hurtFlash = Math.max(0, pa.hurtFlash - dt);

    if (pa.dying && pa.deathAmt < 1) {
      pa.deathAmt = Math.min(1, pa.deathAmt + dt / 0.65);
      if (!pa.thudDone && pa.deathAmt >= 0.72) {
        pa.thudDone = true;
        this.shakeAmt = Math.max(this.shakeAmt, 4);
        this.spawnDust(pa.gx, pa.gy, '#cbd5e1', 8);
      }
    }

    // Update monster walking animations
    for (const [key, ma] of this.monAnims) {
      if (ma.t < 1) {
        ma.t = Math.min(1, ma.t + dt / 0.18);
        ma.gx = ma.fromX + (ma.toX - ma.fromX) * ma.t;
        ma.gy = ma.fromY + (ma.toY - ma.fromY) * ma.t;
        ma.walkPhase += dt * 15;
      } else {
        ma.gx = ma.toX;
        ma.gy = ma.toY;
      }
      if (ma.hurtFlash > 0) ma.hurtFlash = Math.max(0, ma.hurtFlash - dt);
      if (ma.invisFlashT > 0) {
        ma.invisFlashT = Math.min(1, ma.invisFlashT + dt / INVIS_FLASH_DURATION);
        if (ma.invisFlashT >= 1) ma.invisFlashT = 0;
      }
      if (ma.lungeT > 0) {
        ma.lungeT = Math.min(1, ma.lungeT + dt / 0.19);
        if (ma.lungeT >= 1) ma.lungeT = 0;
      }
      if (ma.t >= 1 && ma.hurtFlash <= 0 && (ma.lungeT || 0) <= 0 && (ma.invisFlashT || 0) <= 0) {
        // Keep entry only while monster still exists on that tile
        const lv = game.currentLevel;
        if (!lv || !lv.mon[ma.toX]?.[ma.toY]) this.monAnims.delete(key);
      }
    }

    // Camera smooth follow
    const targetIso = gridToIso(pa.gx, pa.gy);
    const follow = 1 - Math.exp(-dt * 9);
    this.cam.x += (targetIso.x + this.cam.panOffsetX - this.cam.x) * follow;
    this.cam.y += (targetIso.y + this.cam.panOffsetY - this.cam.y) * follow;
    this.cam.zoom += (this.cam.targetZoom - this.cam.zoom) * (1 - Math.exp(-dt * 12));

    if (this.shakeAmt > 0) this.shakeAmt = Math.max(0, this.shakeAmt - dt * 22);

    // Smoothly interpolate foreground wall cutaway / transparency
    const lv = game.currentLevel;
    if (lv && game.level > 0) {
      const rate = 1 - Math.exp(-dt * 12);
      for (let gy = 0; gy < MAXY; gy++) {
        for (let gx = 0; gx < MAXX; gx++) {
          const idx = gy * MAXX + gx;
          if (lv.item[gx][gy] !== OBJ.OWALL) {
            this.wallAnim[idx] = 0;
            continue;
          }
          const target = this.computeWallOcclusionTarget(lv, gx, gy, game);
          this.wallAnim[idx] += (target - this.wallAnim[idx]) * rate;
        }
      }
    }

    // Update particles, explosions, projectiles, AoE, floating text
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.wx += p.vx * dt;
      p.wy += p.vy * dt;
      p.vy += (p.gravity ?? 45) * dt;
      if (p.drag) {
        const d = Math.max(0, 1 - p.drag * dt);
        p.vx *= d;
        p.vy *= d;
      }
      if (p.grow) p.size += p.grow * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.progress += dt / ex.duration;
      if (ex.progress >= 1) this.explosions.splice(i, 1);
    }
    for (let i = this.breathCones.length - 1; i >= 0; i--) {
      const bc = this.breathCones[i];
      bc.progress += dt / bc.duration;
      if (bc.progress >= 1) this.breathCones.splice(i, 1);
    }
    for (let i = this.psionicWaves.length - 1; i >= 0; i--) {
      const pw = this.psionicWaves[i];
      pw.progress += dt / pw.duration;
      if (pw.progress >= 1) this.psionicWaves.splice(i, 1);
    }
    for (let i = this.dartHits.length - 1; i >= 0; i--) {
      const dh = this.dartHits[i];
      dh.progress += dt / dh.duration;
      if (dh.progress >= 1) this.dartHits.splice(i, 1);
    }
    for (let i = this.electricShocks.length - 1; i >= 0; i--) {
      const sh = this.electricShocks[i];
      sh.progress += dt / sh.duration;
      if (sh.progress >= 1) this.electricShocks.splice(i, 1);
    }
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      const lb = this.lightningBolts[i];
      lb.progress += dt / lb.duration;
      if (lb.progress >= 1) this.lightningBolts.splice(i, 1);
    }
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.elapsed += dt;
      const flyDur = Math.max(0.001, proj.duration * proj.flyFrac);
      const flyT = Math.min(1, proj.elapsed / flyDur);

      if (flyT < 1 && proj.style) {
        proj.trailAcc += dt;
        while (proj.trailAcc >= 0.028) {
          proj.trailAcc -= 0.028;
          const cur = this.sampleIsoPath(proj.isoPts, proj.segLens, proj.totalLen, proj.totalLen * flyT);
          if (proj.style === 'fireball') {
            const cols = ['#fef08a', '#fb923c', '#ef4444'];
            const count = 1 + Math.floor(Math.random() * 2);
            for (let k = 0; k < count; k++) {
              const life = 0.22 + Math.random() * 0.18;
              this.particles.push({
                wx: cur.x + (Math.random() - 0.5) * 8,
                wy: cur.y + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 22,
                vy: -14 - Math.random() * 16,
                gravity: -8,
                size: 1.5 + Math.random() * 1.1,
                color: cols[(k + Math.floor(Math.random() * 3)) % cols.length],
                life,
                maxLife: life,
              });
            }
            if (Math.random() < 0.45) {
              const life = 0.34 + Math.random() * 0.18;
              this.particles.push({
                wx: cur.x + (Math.random() - 0.5) * 6,
                wy: cur.y + (Math.random() - 0.5) * 4,
                vx: (Math.random() - 0.5) * 12,
                vy: -10 - Math.random() * 10,
                gravity: -6,
                drag: 2.2,
                size: 5 + Math.random() * 3,
                grow: 6,
                soft: true,
                alpha: 0.30,
                rgb: '234, 88, 12',
                color: '#ea580c',
                life,
                maxLife: life,
              });
            }
          } else if (proj.style === 'frost') {
            const cols = ['#e0f2fe', '#7dd3fc', '#ffffff'];
            const count = 1 + Math.floor(Math.random() * 2);
            for (let k = 0; k < count; k++) {
              const life = 0.28 + Math.random() * 0.22;
              this.particles.push({
                wx: cur.x + (Math.random() - 0.5) * 14,
                wy: cur.y + (Math.random() - 0.5) * 10,
                vx: (Math.random() - 0.5) * 16,
                vy: 6 + Math.random() * 12,
                gravity: 16,
                size: 1.4 + Math.random() * 1.0,
                color: cols[(k + Math.floor(Math.random() * 3)) % cols.length],
                life,
                maxLife: life,
              });
            }
            if (Math.random() < 0.55) {
              const life = 0.36 + Math.random() * 0.20;
              this.particles.push({
                wx: cur.x + (Math.random() - 0.5) * 10,
                wy: cur.y + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 10,
                vy: 4 + Math.random() * 8,
                gravity: 4,
                drag: 2.4,
                size: 6 + Math.random() * 4,
                grow: 7,
                soft: true,
                alpha: 0.28,
                rgb: '186, 230, 253',
                color: '#bae6fd',
                life,
                maxLife: life,
              });
            }
          } else if (proj.style === 'sonic') {
            const life = 0.16 + Math.random() * 0.12;
            const a = Math.random() * Math.PI * 2;
            const spd = 28 + Math.random() * 36;
            this.particles.push({
              wx: cur.x,
              wy: cur.y,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd * 0.65,
              gravity: 0,
              size: 1.5 + Math.random() * 0.9,
              color: Math.random() < 0.5 ? '#f0abfc' : '#ffffff',
              life,
              maxLife: life,
            });
          }
        }
      }

      if (flyT >= 1 && !proj.impacted) {
        proj.impacted = true;
        const endPt = proj.isoPts[proj.isoPts.length - 1];
        if (proj.style === 'fireball') {
          this.explosions.push({
            wx: endPt.x,
            wy: endPt.y,
            progress: 0,
            duration: 0.30,
            noxious: false,
          });
          this.shakeAmt = Math.max(this.shakeAmt, 3.5);
          const sparkCols = ['#fef08a', '#fb923c', '#ef4444', '#ffffff'];
          for (let k = 0; k < 10; k++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 30 + Math.random() * 55;
            const life = 0.24 + Math.random() * 0.18;
            this.particles.push({
              wx: endPt.x,
              wy: endPt.y,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd * 0.6 - 16,
              gravity: 95,
              size: 1.7 + Math.random() * 1.4,
              color: sparkCols[k % sparkCols.length],
              life,
              maxLife: life,
            });
          }
          for (let k = 0; k < 4; k++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 12 + Math.random() * 18;
            const life = 0.42 + Math.random() * 0.22;
            this.particles.push({
              wx: endPt.x + Math.cos(a) * 4,
              wy: endPt.y + Math.sin(a) * 2,
              vx: Math.cos(a) * spd,
              vy: -12 - Math.random() * 10,
              gravity: -6,
              drag: 2.2,
              size: 6 + Math.random() * 3,
              grow: 7,
              soft: true,
              alpha: 0.42,
              rgb: k % 2 === 0 ? '234, 88, 12' : '120, 113, 108',
              color: '#ea580c',
              life,
              maxLife: life,
            });
          }
        } else if (proj.style === 'frost') {
          this.shakeAmt = Math.max(this.shakeAmt, 2.5);
          const sparkCols = ['#ffffff', '#e0f2fe', '#7dd3fc', '#38bdf8'];
          for (let k = 0; k < 10; k++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 24 + Math.random() * 44;
            const life = 0.26 + Math.random() * 0.20;
            this.particles.push({
              wx: endPt.x,
              wy: endPt.y,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd * 0.65 - 10,
              gravity: 65,
              size: 1.6 + Math.random() * 1.2,
              color: sparkCols[k % sparkCols.length],
              life,
              maxLife: life,
            });
          }
          for (let k = 0; k < 4; k++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 10 + Math.random() * 16;
            const life = 0.44 + Math.random() * 0.20;
            this.particles.push({
              wx: endPt.x + Math.cos(a) * 5,
              wy: endPt.y + Math.sin(a) * 3,
              vx: Math.cos(a) * spd,
              vy: 4 + Math.random() * 8,
              gravity: 4,
              drag: 2.4,
              size: 7 + Math.random() * 3,
              grow: 7,
              soft: true,
              alpha: 0.36,
              rgb: '186, 230, 253',
              color: '#bae6fd',
              life,
              maxLife: life,
            });
          }
        } else if (proj.style === 'sonic') {
          this.shakeAmt = Math.max(this.shakeAmt, 2.5);
          const sparkCols = ['#ffffff', '#f5d0fe', '#e879f9'];
          for (let k = 0; k < 8; k++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 30 + Math.random() * 48;
            const life = 0.20 + Math.random() * 0.14;
            this.particles.push({
              wx: endPt.x,
              wy: endPt.y,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd * 0.65,
              gravity: 0,
              size: 1.6 + Math.random() * 1.1,
              color: sparkCols[k % sparkCols.length],
              life,
              maxLife: life,
            });
          }
        }
      }

      if (proj.elapsed >= proj.duration) this.projectiles.splice(i, 1);
    }
    for (let i = this.aoeRings.length - 1; i >= 0; i--) {
      this.aoeRings[i].progress += dt * 2.5;
      if (this.aoeRings[i].progress >= 1) this.aoeRings.splice(i, 1);
    }
    for (let i = this.cloudKills.length - 1; i >= 0; i--) {
      this.cloudKills[i].elapsed += dt;
      if (this.cloudKills[i].elapsed >= this.cloudKills[i].duration) this.cloudKills.splice(i, 1);
    }
    for (let i = this.floods.length - 1; i >= 0; i--) {
      this.floods[i].elapsed += dt;
      if (this.floods[i].elapsed >= this.floods[i].duration) this.floods.splice(i, 1);
    }
    for (let i = this.magicFires.length - 1; i >= 0; i--) {
      this.magicFires[i].elapsed += dt;
      if (this.magicFires[i].elapsed >= this.magicFires[i].duration) this.magicFires.splice(i, 1);
    }
    for (let i = this.vaporizeRocks.length - 1; i >= 0; i--) {
      this.vaporizeRocks[i].elapsed += dt;
      if (this.vaporizeRocks[i].elapsed >= this.vaporizeRocks[i].duration) this.vaporizeRocks.splice(i, 1);
    }
    for (let i = this.wallRises.length - 1; i >= 0; i--) {
      this.wallRises[i].elapsed += dt;
      if (this.wallRises[i].elapsed >= this.wallRises[i].duration) this.wallRises.splice(i, 1);
    }
    for (let i = this.teleportVanishes.length - 1; i >= 0; i--) {
      this.teleportVanishes[i].elapsed += dt;
      if (this.teleportVanishes[i].elapsed >= this.teleportVanishes[i].duration) this.teleportVanishes.splice(i, 1);
    }
    for (let i = this.invisVeils.length - 1; i >= 0; i--) {
      this.invisVeils[i].elapsed += dt;
      if (this.invisVeils[i].elapsed >= this.invisVeils[i].duration) this.invisVeils.splice(i, 1);
    }
    for (let i = this.scarePulses.length - 1; i >= 0; i--) {
      this.scarePulses[i].elapsed += dt;
      if (this.scarePulses[i].elapsed >= this.scarePulses[i].duration) this.scarePulses.splice(i, 1);
    }
    for (let i = this.holdPulses.length - 1; i >= 0; i--) {
      this.holdPulses[i].elapsed += dt;
      if (this.holdPulses[i].elapsed >= this.holdPulses[i].duration) this.holdPulses.splice(i, 1);
    }
    for (let i = this.timeStops.length - 1; i >= 0; i--) {
      this.timeStops[i].elapsed += dt;
      if (this.timeStops[i].elapsed >= this.timeStops[i].duration) this.timeStops.splice(i, 1);
    }
    for (let i = this.webSnares.length - 1; i >= 0; i--) {
      this.webSnares[i].elapsed += dt;
      if (this.webSnares[i].elapsed >= this.webSnares[i].duration) this.webSnares.splice(i, 1);
    }
    for (let i = this.sleepEffects.length - 1; i >= 0; i--) {
      this.sleepEffects[i].elapsed += dt;
      if (this.sleepEffects[i].elapsed >= this.sleepEffects[i].duration) this.sleepEffects.splice(i, 1);
    }
    for (let i = this.deathRays.length - 1; i >= 0; i--) {
      this.deathRays[i].elapsed += dt;
      if (this.deathRays[i].elapsed >= this.deathRays[i].duration) this.deathRays.splice(i, 1);
    }
    for (let i = this.dehydrations.length - 1; i >= 0; i--) {
      this.dehydrations[i].elapsed += dt;
      if (this.dehydrations[i].elapsed >= this.dehydrations[i].duration) this.dehydrations.splice(i, 1);
    }
    for (let i = this.phantasms.length - 1; i >= 0; i--) {
      this.phantasms[i].elapsed += dt;
      if (this.phantasms[i].elapsed >= this.phantasms[i].duration) this.phantasms.splice(i, 1);
    }
    for (let i = this.demonSlashes.length - 1; i >= 0; i--) {
      this.demonSlashes[i].elapsed += dt;
      if (this.demonSlashes[i].elapsed >= this.demonSlashes[i].duration) this.demonSlashes.splice(i, 1);
    }
    for (let i = this.glitterBursts.length - 1; i >= 0; i--) {
      const gb = this.glitterBursts[i];
      gb.elapsed += dt;
      if (gb.elapsed >= gb.duration) this.glitterBursts.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.wy -= 26 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  pickTile(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return screenToTile(sx, sy, this.cam, rect.width, rect.height);
  }

  render(game) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    const biome = game.level === 0 ? 'town' : game.level > DBOTTOM ? 'volcano' : 'dungeon';

    // Atmospheric backdrop gradient
    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, Math.max(w, h) * 0.75);
    if (biome === 'town') {
      bgGrad.addColorStop(0, '#1e3a2f');
      bgGrad.addColorStop(1, '#0c1821');
    } else if (biome === 'volcano') {
      bgGrad.addColorStop(0, '#2a0d0d');
      bgGrad.addColorStop(1, '#090304');
    } else {
      bgGrad.addColorStop(0, '#151c2e');
      bgGrad.addColorStop(1, '#06080f');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const lv = game.currentLevel;
    if (!lv) { ctx.restore(); return; }

    // Apply camera transform
    const shakeX = this.shakeAmt > 0 ? (Math.random() - 0.5) * this.shakeAmt * 2 : 0;
    const shakeY = this.shakeAmt > 0 ? (Math.random() - 0.5) * this.shakeAmt * 2 : 0;
    ctx.save();
    ctx.translate(w / 2 + shakeX, h / 2 + shakeY);
    ctx.scale(this.cam.zoom, this.cam.zoom);
    ctx.translate(-this.cam.x, -this.cam.y);

    // Compute visible grid bounds roughly from screen corners
    const halfViewW = (w / 2) / this.cam.zoom + 120;
    const halfViewH = (h / 2) / this.cam.zoom + 120;
    const sightRadius = biome === 'town' ? 99 : (game.timers.blind > 0 ? 0 : (game.timers.awareness > 0 || game.passives.orb ? 6 : 4));

    // Pass 1: Floor tiles
    for (let sum = 0; sum <= MAXX + MAXY - 2; sum++) {
      const xStart = Math.max(0, sum - (MAXY - 1));
      const xEnd = Math.min(MAXX - 1, sum);
      for (let gx = xStart; gx <= xEnd; gx++) {
        const gy = sum - gx;
        if (!lv.know[gx][gy] && !game.wizard) continue;
        const iso = gridToIso(gx, gy);
        if (Math.abs(iso.x - this.cam.x) > halfViewW || Math.abs(iso.y - this.cam.y) > halfViewH) continue;

        drawFloorTile(ctx, iso.x, iso.y, gx, gy, biome, lv.ground[gx][gy], this.time);

        // Dim explored tiles outside current torchlight
        const dist = Math.hypot(gx - this.playerAnim.gx, gy - this.playerAnim.gy);
        if (biome !== 'town' && dist > sightRadius && !game.wizard) {
          drawIsoDiamond(ctx, iso.x, iso.y, HALF_W, HALF_H, 'rgba(6, 10, 22, 0.48)');
        }
      }
    }

    // Hover tile & click-path preview highlights
    if (this.previewPath.length > 0) {
      for (let i = 0; i < this.previewPath.length; i++) {
        const step = this.previewPath[i];
        const iso = gridToIso(step.x, step.y);
        const isLast = i === this.previewPath.length - 1;
        drawIsoDiamond(
          ctx, iso.x, iso.y,
          isLast ? HALF_W * 0.72 : HALF_W * 0.35,
          isLast ? HALF_H * 0.72 : HALF_H * 0.35,
          isLast ? 'rgba(56, 189, 248, 0.25)' : 'rgba(56, 189, 248, 0.18)',
          'rgba(125, 211, 252, 0.6)', 1.2
        );
      }
    }
    if (this.hoveredTile && this.hoveredTile.x >= 0 && this.hoveredTile.x < MAXX && this.hoveredTile.y >= 0 && this.hoveredTile.y < MAXY) {
      const { x: hx, y: hy } = this.hoveredTile;
      if (lv.know[hx][hy] || game.wizard) {
        const iso = gridToIso(hx, hy);
        const hoverMon = lv.mon[hx][hy];
        const isMon = hoverMon > 0 && this.isMonsterTileVisible(game, hx, hy, hoverMon);
        drawIsoDiamond(
          ctx, iso.x, iso.y, HALF_W - 2, HALF_H - 1,
          isMon ? 'rgba(239,68,68,0.22)' : 'rgba(250,204,21,0.16)',
          isMon ? '#f87171' : '#fde047', 1.6
        );
      }
    }
    if (this.holdIndicator && this.holdIndicator.x >= 0 && this.holdIndicator.x < MAXX && this.holdIndicator.y >= 0 && this.holdIndicator.y < MAXY) {
      const { x: hx, y: hy, mode, progress, repeating } = this.holdIndicator;
      if (lv.know[hx][hy] || game.wizard) {
        const iso = gridToIso(hx, hy);
        const isAttack = mode === 'attack';
        const fill = isAttack ? 'rgba(239, 68, 68, 0.22)' : 'rgba(56, 189, 248, 0.18)';
        const stroke = isAttack ? '#ef4444' : '#38bdf8';
        const accent = isAttack ? '#fca5a5' : '#bae6fd';
        if (!repeating) {
          const scale = 1.28 - 0.30 * Math.max(0, Math.min(1, progress));
          drawIsoDiamond(ctx, iso.x, iso.y, HALF_W * scale, HALF_H * scale, null, stroke, 1.5);
        } else {
          const pulse = 0.94 + 0.12 * Math.sin(this.time * 10);
          drawIsoDiamond(ctx, iso.x, iso.y, HALF_W * pulse, HALF_H * pulse, fill, stroke, 2);
          drawIsoDiamond(ctx, iso.x, iso.y, HALF_W * 0.72, HALF_H * 0.72, null, accent, 1.2);
        }
      }
    }

    // Pass 2: Depth-sorted 3D objects, walls, monsters, and player!
    // Build renderables list sorted by isometric depth (gx + gy)
    const drawables = [];

    for (let gx = 0; gx < MAXX; gx++) {
      for (let gy = 0; gy < MAXY; gy++) {
        if (!lv.know[gx][gy] && !game.wizard) continue;
        const iso = gridToIso(gx, gy);
        if (Math.abs(iso.x - this.cam.x) > halfViewW || Math.abs(iso.y - this.cam.y) > halfViewH) continue;

        const it = lv.item[gx][gy];
        const dist = Math.hypot(gx - this.playerAnim.gx, gy - this.playerAnim.gy);
        const lit = biome === 'town' || dist <= sightRadius + 0.8 || game.wizard;

        if (it === OBJ.OWALL) {
          const occ = this.wallAnim[gy * MAXX + gx];
          const rise = this.wallRises.find((w) => w.gx === gx && w.gy === gy && w.elapsed < 0.24);
          const riseCut = rise ? (1 - rise.elapsed / 0.24) ** 2 : 0;
          const baseCut = this.wallMode === 'xray' ? 0 : (this.wallMode === 'low' ? 0.88 : occ);
          const cutAmt = Math.max(baseCut, riseCut);
          const alpha = this.wallMode === 'xray'
            ? (1 - occ * 0.72)
            : (this.wallMode === 'cutaway' ? (1 - occ * 0.22) : 1);
          drawables.push({
            depth: gx + gy,
            order: 0,
            draw: () => {
              drawWallTile(ctx, iso.x, iso.y, gx, gy, biome, this.time, {
                cutAmt,
                alpha,
                dimmed: !lit,
              });
            },
          });
        } else if (game.level === 1 && gx === 33 && gy === MAXY - 1) {
          drawables.push({
            depth: gx + gy,
            order: 1,
            draw: () => {
              ctx.save();
              if (!lit) ctx.globalAlpha = 0.65;
              drawDungeonExit(ctx, iso.x, iso.y, this.time);
              ctx.restore();
            },
          });
        } else if (it !== 0 && it !== OBJ.OIVTRAPDOOR && it !== OBJ.OIVDARTRAP && it !== OBJ.OTRAPARROWIV && it !== OBJ.OIVTELETRAP) {
          // Slightly fade doors directly in front of the player so they don't hide the hero
          const isDoor = it === OBJ.OCLOSEDDOOR || it === OBJ.OOPENDOOR;
          const isFrontDoor = isDoor &&
            gx >= game.px && gy >= game.py && (gx - game.px + gy - game.py) <= 2 && (gx > game.px || gy > game.py);
          let opts;
          if (isDoor) {
            const isWall = (x, y) => x >= 0 && x < MAXX && y >= 0 && y < MAXY && lv.item[x][y] === OBJ.OWALL;
            const xWalls = (isWall(gx - 1, gy) ? 1 : 0) + (isWall(gx + 1, gy) ? 1 : 0);
            const yWalls = (isWall(gx, gy - 1) ? 1 : 0) + (isWall(gx, gy + 1) ? 1 : 0);
            let doorAxis;
            if (xWalls > yWalls) {
              doorAxis = 'x';
            } else if (yWalls > xWalls) {
              doorAxis = 'y';
            } else {
              const xWalls2 = (isWall(gx - 2, gy) ? 1 : 0) + (isWall(gx + 2, gy) ? 1 : 0);
              const yWalls2 = (isWall(gx, gy - 2) ? 1 : 0) + (isWall(gx, gy + 2) ? 1 : 0);
              doorAxis = yWalls2 > xWalls2 ? 'y' : 'x';
            }
            opts = { doorAxis };
          }
          drawables.push({
            depth: gx + gy,
            order: 1,
            draw: () => {
              ctx.save();
              if (!lit) ctx.globalAlpha = 0.55;
              if (isFrontDoor) ctx.globalAlpha *= 0.45;
              drawPropOrBuilding(ctx, iso.x, iso.y, it, lv.iarg[gx][gy], this.time, biome, opts);
              ctx.restore();
            },
          });
        }

        // Monster on this tile
        const m = lv.mon[gx][gy];
        if (m && (lit || game.timers.awareness > 0 || game.passives.orb)) {
          // Check invisibility rules (Invisible Stalker, Demons without Eye of Larn)
          const visible = !game.isMonsterInvisToPlayer(m);
          const ma = this.monAnims.get(`${gx},${gy}`);
          const flashAlpha = !visible && ma && ma.invisFlashT > 0
            ? computeInvisFlashAlpha(ma.invisFlashT)
            : 0;
          if (visible || flashAlpha > 0) {
            const monDef = MONSTERS[m];
            const isHuge = isHugeMonster(monDef);
            let mgx = ma ? ma.gx : gx;
            let mgy = ma ? ma.gy : gy;
            if (ma && ma.lungeT > 0) {
              const t = ma.lungeT;
              const curve = t < 0.35
                ? 1 - (1 - t / 0.35) ** 2
                : 1 - (((t - 0.35) / 0.65) ** 2 * (3 - 2 * ((t - 0.35) / 0.65)));
              const maxDist = isHuge ? 0.32 : 0.44;
              const dist = maxDist * (ma.lungeStrength ?? 1) * curve;
              mgx += ma.lungeDx * dist;
              mgy += ma.lungeDy * dist;
            }
            const miso = gridToIso(mgx, mgy);
            drawables.push({
              depth: mgx + mgy + 0.05,
              order: 2,
              draw: () => {
                drawMonster(ctx, miso.x, miso.y, {
                  mon: monDef,
                  hp: lv.hitp[gx][gy],
                  maxHp: monDef.hp,
                  walkPhase: ma ? ma.walkPhase : this.time * 2 + gx,
                  walkAmt: ma && ma.t < 1 ? 1 : 0.2,
                  flipX: ma ? ma.flipX : gx > game.px,
                  time: this.time,
                  hurtFlash: visible && ma ? ma.hurtFlash : 0,
                  ...(visible ? {} : {
                    silhouette: { color: INVIS_SILHOUETTE_COLOR, alpha: flashAlpha },
                  }),
                });
              },
            });
          }
        }
      }
    }

    // Add player drawable (always keep the hero visible so the player never loses sight of themselves)
    {
      const pa = this.playerAnim;
      const piso = gridToIso(pa.gx, pa.gy);
      drawables.push({
        depth: pa.gx + pa.gy + 0.08,
        order: 3,
        draw: () => {
          drawHero(ctx, piso.x, piso.y, {
            classDef: game.classDef,
            walkPhase: pa.walkPhase,
            walkAmt: pa.walkAmt,
            flipX: pa.flipX,
            isBack: pa.isBack,
            attackAmt: pa.attackAmt,
            deathAmt: pa.deathAmt,
            wieldObj: game.wield >= 0 ? (game.iven[game.wield]?.obj || 0) : 0,
            wearObj: game.wear >= 0 ? (game.iven[game.wear]?.obj || 0) : 0,
            hasShield: game.shield >= 0 && Boolean(game.iven[game.shield]),
            timers: game.timers,
            time: this.time,
            hurtFlash: pa.hurtFlash,
            hurtFlashColor: pa.hurtFlashColor,
          });
        },
      });
    }

    drawables.sort((a, b) => (a.depth - b.depth) || (a.order - b.order));
    for (const d of drawables) d.draw();

    // Pass 2.5: Subtle X-Ray Hero Beacon in X-Ray mode when standing behind foreground walls
    if (this.wallMode === 'xray' && biome !== 'town') {
      const hasFrontWall =
        (game.px + 1 < MAXX && lv.item[game.px + 1][game.py] === OBJ.OWALL) ||
        (game.py + 1 < MAXY && lv.item[game.px][game.py + 1] === OBJ.OWALL) ||
        (game.px + 1 < MAXX && game.py + 1 < MAXY && lv.item[game.px + 1][game.py + 1] === OBJ.OWALL);
      if (hasFrontWall) {
        const pa = this.playerAnim;
        const piso = gridToIso(pa.gx, pa.gy);
        ctx.save();
        ctx.globalAlpha = 0.42;
        drawHero(ctx, piso.x, piso.y, {
          classDef: game.classDef,
          walkPhase: pa.walkPhase,
          walkAmt: pa.walkAmt,
          flipX: pa.flipX,
          isBack: pa.isBack,
          attackAmt: pa.attackAmt,
          wieldObj: game.wield >= 0 ? (game.iven[game.wield]?.obj || 0) : 0,
          wearObj: game.wear >= 0 ? (game.iven[game.wear]?.obj || 0) : 0,
          hasShield: game.shield >= 0 && Boolean(game.iven[game.shield]),
          timers: game.timers,
          time: this.time,
        });
        ctx.restore();
      }
    }

    // Pass 3: Spell targeting indicator when awaiting direction
    if (game.pendingDirection) {
      for (let k = 1; k <= 8; k++) {
        const tx = game.px + DIR_OFF[k][0];
        const ty = game.py + DIR_OFF[k][1];
        if (tx < 0 || tx >= MAXX || ty < 0 || ty >= MAXY) continue;
        const iso = gridToIso(tx, ty);
        const pulse = 0.35 + 0.25 * Math.sin(this.time * 8);
        drawIsoDiamond(ctx, iso.x, iso.y, HALF_W * 0.65, HALF_H * 0.65, `rgba(168,85,247,${pulse.toFixed(2)})`, '#e879f9', 1.6);
      }
    }

    // Pass 4: VFX (AoE rings, explosion flashes, projectiles, particles, floating damage numbers)
    for (const ring of this.aoeRings) {
      const iso = gridToIso(ring.x, ring.y);
      const r = 18 + ring.progress * 78;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - ring.progress);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(iso.x, iso.y, r, r * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const ck of this.cloudKills) {
      const p = ck.elapsed / ck.duration;
      const expand = p < 0.22
        ? 0.35 + 0.65 * (1 - (1 - p / 0.22) ** 2)
        : 1 + (p - 0.22) * 0.08;
      const alpha = p < 0.14
        ? p / 0.14
        : (p < 0.68 ? 1 : Math.max(0, 1 - (p - 0.68) / 0.32));

      ctx.save();
      for (const t of ck.tiles) {
        const wob = Math.sin(ck.elapsed * 4.5 + t.phase) * 1.6;
        const outerRx = Math.max(4, 29 * expand + wob);
        const innerRx = Math.max(3, 20 * expand - wob * 0.5);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(77, 124, 15, 0.28)';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, outerRx, outerRx * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(132, 204, 22, 0.32)';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, innerRx, innerRx * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (ck.elapsed < 0.55) {
        const rp = ck.elapsed / 0.55;
        const eyeRx = 16 + rp * 9;
        ctx.globalAlpha = (1 - rp) * 0.65;
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(ck.cx, ck.cy, eyeRx, eyeRx * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const b of ck.bubbles) {
        const bt = (ck.elapsed - b.delay) / b.life;
        if (bt <= 0 || bt >= 1) continue;
        const bx = b.x + Math.sin(bt * Math.PI * 2 + b.phase) * b.wobble * 0.35;
        const by = b.y - 6 - bt * b.rise;

        if (bt < 0.85) {
          const br = b.r * (0.7 + bt * 0.45);
          ctx.globalAlpha = alpha * Math.min(1, bt * 4);
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#ecfccb';
          ctx.beginPath();
          ctx.arc(bx - br * 0.3, by - br * 0.3, Math.max(0.7, br * 0.28), 0, Math.PI * 2);
          ctx.fill();
        } else {
          const popFrac = Math.max(0, 1 - (bt - 0.85) / 0.15);
          ctx.globalAlpha = alpha * popFrac;
          ctx.strokeStyle = '#d9f99d';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(bx - 3.5, by);
          ctx.lineTo(bx + 3.5, by);
          ctx.moveTo(bx, by - 3.5);
          ctx.lineTo(bx, by + 3.5);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    for (const fl of this.floods) {
      const p = fl.elapsed / fl.duration;
      const surge = p < 0.18
        ? 0.3 + 0.7 * (1 - (1 - p / 0.18) ** 2)
        : 1 + (p - 0.18) * 0.12;
      const alpha = p < 0.12
        ? p / 0.12
        : (p < 0.65 ? 1 : Math.max(0, 1 - (p - 0.65) / 0.35));

      ctx.save();
      for (const t of fl.tiles) {
        const wob = Math.sin(fl.elapsed * 7 + t.phase) * 1.4;
        const outerRx = Math.max(4, 30 * surge + wob);
        const innerRx = Math.max(3, 21 * surge - wob * 0.5);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(2, 132, 199, 0.34)';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, outerRx, outerRx * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, innerRx, innerRx * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();

        for (let rIdx = 0; rIdx < 2; rIdx++) {
          const rp = (p * 1.45 + rIdx * 0.32 + (t.phase / (Math.PI * 2)) * 0.25) % 1;
          const ripRx = 8 + rp * 18;
          ctx.globalAlpha = alpha * (1 - rp) * 0.72;
          ctx.strokeStyle = rIdx === 0 ? '#bae6fd' : '#e0f2fe';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(t.x, t.y, ripRx, ripRx * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (fl.elapsed < 0.45) {
        const rp = fl.elapsed / 0.45;
        const eyeRx = 15 + rp * 13;
        ctx.globalAlpha = (1 - rp) * 0.78;
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(fl.cx, fl.cy, eyeRx, eyeRx * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const mf of this.magicFires) {
      const p = mf.elapsed / mf.duration;
      const flare = p < 0.15
        ? 0.35 + 0.65 * (1 - (1 - p / 0.15) ** 2)
        : (p < 0.68 ? 1 : Math.max(0, 1 - (p - 0.68) / 0.32));

      ctx.save();
      for (const t of mf.tiles) {
        const bedRx = Math.max(4, 27 * Math.max(0.4, flare));
        ctx.globalAlpha = flare;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.30)';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, bedRx, bedRx * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(249, 115, 22, 0.36)';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, bedRx * 0.68, bedRx * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (mf.elapsed < 0.48) {
        const rp = mf.elapsed / 0.48;
        const eyeRx = 15 + rp * 11;
        ctx.globalAlpha = (1 - rp) * 0.72;
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(mf.cx, mf.cy, eyeRx, eyeRx * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const drawFlameShape = (fx, fy, w, h, sway, col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo(fx - w, fy - h * 0.38, fx + sway, fy - h);
        ctx.quadraticCurveTo(fx + w, fy - h * 0.38, fx, fy);
        ctx.closePath();
        ctx.fill();
      };

      for (const f of mf.flames) {
        if (mf.elapsed <= f.delay) continue;
        const flick = Math.sin(this.time * 18 + f.phase);
        const fh = f.h * flare * (0.85 + 0.18 * flick);
        const fw = f.w * (0.75 + 0.25 * flare);
        const sway = Math.sin(this.time * 14 + f.phase * 1.7) * 2.8;

        ctx.globalAlpha = Math.min(1, flare * 1.1);
        drawFlameShape(f.x, f.y, fw, fh, sway, '#ef4444');
        drawFlameShape(f.x, f.y - 0.8, fw * 0.68, fh * 0.72, sway * 0.75, '#f97316');
        drawFlameShape(f.x, f.y - 1.5, fw * 0.38, fh * 0.45, sway * 0.5, '#fef08a');
      }
      ctx.restore();
    }

    for (const vr of this.vaporizeRocks) {
      const t = vr.elapsed;
      ctx.save();

      if (vr.showCenterRing !== false && t < 0.42) {
        const rp = t / 0.42;
        const rx = 14 + rp * 26;
        ctx.globalAlpha = (1 - rp) * 0.72;
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(vr.cx, vr.cy, rx, rx * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const fadeAlpha = t > vr.duration - 0.22
        ? Math.max(0, (vr.duration - t) / 0.22)
        : 1;

      for (const tile of vr.tiles) {
        if (t < 0.40) {
          const tp = t / 0.40;
          const rx = 12 + tp * 14;
          ctx.globalAlpha = (1 - tp) * 0.78;
          ctx.fillStyle = 'rgba(148, 163, 184, 0.34)';
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(tile.x, tile.y, rx, rx * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        ctx.globalAlpha = fadeAlpha;
        for (const c of tile.chips) {
          const px = tile.x + c.dx + c.vx * t;
          const rawY = tile.y + c.dy + c.vy * t + 0.5 * 190 * t * t;
          const py = Math.min(tile.y + 4, rawY);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(c.rot + c.rotSpd * t);
          ctx.fillStyle = c.color;
          ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
          ctx.restore();
        }
      }

      ctx.restore();
    }

    for (const wr of this.wallRises) {
      const t = wr.elapsed;
      ctx.save();

      if (t < 0.46) {
        const rp = t / 0.46;
        const rx = 14 + rp * 18;
        ctx.globalAlpha = (1 - rp) * 0.80;
        ctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(wr.x, wr.y + 2, rx, rx * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      const fadeAlpha = t > wr.duration - 0.20
        ? Math.max(0, (wr.duration - t) / 0.20)
        : 1;
      ctx.globalAlpha = fadeAlpha;
      for (const c of wr.chips) {
        const px = wr.x + c.dx + c.vx * t;
        const rawY = wr.y + c.dy + c.vy * t + 0.5 * 185 * t * t;
        const py = Math.min(wr.y + 6, rawY);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(c.rot + c.rotSpd * t);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
        ctx.restore();
      }

      ctx.restore();
    }

    for (const tv of this.teleportVanishes) {
      const t = tv.elapsed;
      const p = t / tv.duration;
      const baseY = tv.y + 2;
      ctx.save();

      // Base flash ring expanding around the tile
      if (p < 0.75) {
        const rp = p / 0.75;
        const rx = tv.arrive ? (8 + rp * 16) : ((tv.isHuge ? 16 : 12) + rp * 12);
        ctx.globalAlpha = (1 - rp) * 0.85;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.ellipse(tv.x, baseY, rx, rx * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Vertical transporter column (flaring open on arrival, pinching shut on vanish)
      if (p < 0.65) {
        const bp = p / 0.65;
        const beamAlpha = Math.sin(bp * Math.PI) * 0.85;
        const w = tv.arrive ? (tv.colW * (0.28 + bp * 0.72)) : (tv.colW * (1 - bp * 0.72));
        ctx.globalAlpha = beamAlpha;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.fillRect(tv.x - w, baseY - tv.colH, w * 2, tv.colH);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(tv.x - w * 0.35, baseY - tv.colH, w * 0.7, tv.colH);
      }

      // 2 horizontal transporter scan rings sweeping across the silhouette
      const ringDelays = [0, 0.14];
      const ringCols = ['#ffffff', '#7dd3fc'];
      for (let i = 0; i < ringDelays.length; i++) {
        const u = (t - ringDelays[i]) / 0.48;
        if (u <= 0 || u >= 1) continue;
        const ryPos = tv.arrive ? (baseY - (1 - u) * tv.colH) : (baseY - u * tv.colH);
        const rx = tv.arrive ? (tv.colW * (0.65 + u * 0.35)) : (tv.colW * (1 - u * 0.35));
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.92;
        ctx.strokeStyle = ringCols[i];
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(tv.x, ryPos, rx, rx * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crisp 4-point star sparkles drifting through the beam
      ctx.lineCap = 'round';
      for (const s of tv.stars) {
        const st = t - s.delay;
        if (st <= 0) continue;
        const su = st / (tv.duration - s.delay);
        if (su >= 1) continue;
        const sx = tv.x + s.dx * (tv.arrive ? (0.6 + su * 0.4) : (1 - su * 0.4));
        const rawSy = baseY + s.y0 + s.vy * st;
        const sy = tv.arrive ? Math.min(baseY - 2, rawSy) : rawSy;
        const r = s.size * (0.65 + 0.35 * Math.sin(su * Math.PI));
        ctx.globalAlpha = (1 - su) * 0.95;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sx - r, sy);
        ctx.lineTo(sx + r, sy);
        ctx.moveTo(sx, sy - r);
        ctx.lineTo(sx, sy + r);
        ctx.stroke();
      }

      ctx.restore();
    }

    for (const iv of this.invisVeils) {
      const iso = gridToIso(this.playerAnim.gx, this.playerAnim.gy);
      const p = iv.elapsed / iv.duration;
      ctx.save();

      const outerRx = 12 + p * 24;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.globalAlpha = Math.max(0, (1 - p) * 0.85);
      ctx.beginPath();
      ctx.ellipse(iso.x, iso.y + 1, outerRx, outerRx * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      const innerRx = 28 - p * 9.5;
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.85;
      ctx.beginPath();
      ctx.ellipse(iso.x, iso.y + 1, innerRx, innerRx * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (p < 0.75) {
        const sp = p / 0.75;
        const bandY = iso.y - 40 + sp * 40;
        ctx.setLineDash([]);
        ctx.globalAlpha = Math.sin(sp * Math.PI) * 0.65;
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(iso.x - 14, bandY - 2.5, 28, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(iso.x - 12, bandY - 0.8, 24, 1.6);
      }

      ctx.restore();
    }

    for (const sp of this.scarePulses) {
      ctx.save();

      // Wave 1: Expanding smooth crimson dread shockwave along the ground
      if (sp.elapsed < 0.56) {
        const u = sp.elapsed / 0.56;
        const rx = 14 + u * 64;
        const ry = rx * 0.5;
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.85;
        ctx.fillStyle = 'rgba(220, 38, 38, 0.16)';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(sp.cx, sp.cy + 1, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Wave 2: Jagged crimson/rose terror burst ring
      const u2 = (sp.elapsed - 0.14) / 0.58;
      if (u2 > 0 && u2 < 1) {
        const rx = 12 + u2 * 58;
        const pts = 24;
        ctx.globalAlpha = Math.sin(u2 * Math.PI) * 0.82;
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        for (let i = 0; i < pts; i++) {
          const a = (i / pts) * Math.PI * 2;
          const mult = i % 2 === 0 ? 1 : 1.15;
          const x = sp.cx + Math.cos(a) * rx * mult;
          const y = sp.cy + 1 + Math.sin(a) * rx * 0.5 * mult;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }

      // 8 outward radial terror streaks along the isometric ground plane
      if (sp.elapsed < 0.48) {
        const rp = sp.elapsed / 0.48;
        const r0 = 16 + rp * 28;
        const r1 = r0 + 12;
        ctx.globalAlpha = (1 - rp) * 0.82;
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const ca = Math.cos(a);
          const sa = Math.sin(a) * 0.5;
          ctx.moveTo(sp.cx + ca * r0, sp.cy + 1 + sa * r0);
          ctx.lineTo(sp.cx + ca * r1, sp.cy + 1 + sa * r1);
        }
        ctx.stroke();
      }

      ctx.restore();
    }

    for (const hp of this.holdPulses) {
      const p = hp.elapsed / hp.duration;
      const ease = 1 - (1 - Math.min(1, p / 0.65)) ** 3;
      const fade = p < 0.12 ? p / 0.12 : (p < 0.65 ? 1 : Math.max(0, 1 - (p - 0.65) / 0.35));
      ctx.save();

      // Outer hexagonal frost-lock ring expanding outward
      const rx = 14 + ease * 52;
      const ry = rx * 0.5;
      ctx.globalAlpha = fade * 0.88;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const vx = hp.cx + Math.cos(a) * rx;
        const vy = hp.cy + 1 + Math.sin(a) * ry;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 6 crisp frost crystal diamonds at the hexagon vertices
      if (p >= 0.08 && p < 0.85) {
        ctx.fillStyle = '#e0f2fe';
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1.1;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const vx = hp.cx + Math.cos(a) * rx;
          const vy = hp.cy + 1 + Math.sin(a) * ry;
          const r = 3.6;
          ctx.beginPath();
          ctx.moveTo(vx, vy - r);
          ctx.lineTo(vx + r, vy);
          ctx.lineTo(vx, vy + r);
          ctx.lineTo(vx - r, vy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // Inner contracting pale-cyan lock ring clamping shut
      const lockRx = 32 - ease * 12;
      ctx.globalAlpha = fade * 0.9;
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(hp.cx, hp.cy + 1, lockRx, lockRx * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    for (const ts of this.timeStops) {
      ctx.save();

      // 2 staggered expanding indigo temporal ripple rings
      const delays = [0, 0.16];
      for (let i = 0; i < delays.length; i++) {
        const u = (ts.elapsed - delays[i]) / 0.68;
        if (u <= 0 || u >= 1) continue;
        const ease = 1 - (1 - u) ** 2;
        const rx = 12 + ease * 72;
        const ry = rx * 0.5;
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.86;
        if (i === 0) {
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(99, 102, 241, 0.15)';
          ctx.strokeStyle = '#818cf8';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(ts.cx, ts.cy + 1, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.setLineDash([6, 5]);
          ctx.strokeStyle = '#c7d2fe';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(ts.cx, ts.cy + 1, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Isometric clock dial & hands sweeping briefly then freezing dead still
      if (ts.elapsed < 0.82) {
        const dialAlpha = ts.elapsed < 0.10
          ? ts.elapsed / 0.10
          : (ts.elapsed < 0.58 ? 1 : Math.max(0, 1 - (ts.elapsed - 0.58) / 0.24));
        const rx = 26;
        const ry = 13;
        ctx.setLineDash([]);
        ctx.globalAlpha = dialAlpha * 0.92;
        ctx.strokeStyle = '#a5b4fc';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(ts.cx, ts.cy + 1, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        // 12 radial hour tick marks around the dial
        ctx.strokeStyle = '#c7d2fe';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          ctx.moveTo(ts.cx + ca * rx * 0.84, ts.cy + 1 + sa * ry * 0.84);
          ctx.lineTo(ts.cx + ca * rx, ts.cy + 1 + sa * ry);
        }
        ctx.stroke();

        // Hands snap to a stop after 0.26s
        const sweep = Math.min(1, ts.elapsed / 0.26);
        const s = 1 - (1 - sweep) ** 3;
        const minA = -Math.PI * 0.5 + s * Math.PI * 1.45;
        const hrA = -Math.PI * 0.5 + s * Math.PI * 0.35;

        ctx.lineCap = 'round';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(ts.cx, ts.cy + 1);
        ctx.lineTo(ts.cx + Math.cos(minA) * rx * 0.78, ts.cy + 1 + Math.sin(minA) * ry * 0.78);
        ctx.stroke();

        ctx.strokeStyle = '#e0e7ff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ts.cx, ts.cy + 1);
        ctx.lineTo(ts.cx + Math.cos(hrA) * rx * 0.48, ts.cy + 1 + Math.sin(hrA) * ry * 0.48);
        ctx.stroke();
      }

      ctx.restore();
    }

    for (const ws of this.webSnares) {
      const p = ws.elapsed / ws.duration;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (p < 0.42) {
        const shotT = Math.min(1, p / 0.20);
        const shotAlpha = p < 0.22 ? 1 : Math.max(0, 1 - (p - 0.22) / 0.20);
        const dx = ws.endX - ws.startX;
        const dy = ws.endY - ws.startY;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const spreads = [-5, 0, 5];
        const cols = ['#e2e8f0', '#ffffff', '#cbd5e1'];

        ctx.globalAlpha = shotAlpha;
        for (let i = 0; i < spreads.length; i++) {
          const sp = spreads[i];
          const tx = ws.startX + (dx + nx * sp) * shotT;
          const ty = ws.startY + (dy + ny * sp) * shotT;
          const whip = Math.sin(shotT * Math.PI + i * 1.4) * 4.5;
          const mx = (ws.startX + tx) * 0.5 + nx * (sp * 0.4 + whip);
          const my = (ws.startY + ty) * 0.5 + ny * (sp * 0.4 + whip);

          ctx.strokeStyle = cols[i];
          ctx.lineWidth = i === 1 ? 1.8 : 1.3;
          ctx.beginPath();
          ctx.moveTo(ws.startX, ws.startY);
          ctx.quadraticCurveTo(mx, my, tx, ty);
          ctx.stroke();
        }
      }

      if (p >= 0.12) {
        const openT = Math.min(1, (p - 0.12) / 0.20);
        const scale = 0.25 + 0.75 * (1 - (1 - openT) ** 2);
        const webAlpha = p < 0.72
          ? Math.min(1, openT * 1.4)
          : Math.max(0, 1 - (p - 0.72) / 0.28);
        const tremor = p > 0.30 && p < 0.75;
        const jx = tremor ? Math.sin(ws.elapsed * 26 + ws.seed) * 0.9 : 0;
        const jy = tremor ? Math.cos(ws.elapsed * 21 + ws.seed) * 0.6 : 0;
        const cx = ws.endX + jx;
        const cy = ws.endY + jy;
        const rx = ws.radius * scale;
        const ry = ws.radius * 0.85 * scale;

        const spokeCount = 6;
        const spokes = [];
        for (let i = 0; i < spokeCount; i++) {
          const a = (i / spokeCount) * Math.PI * 2 + 0.22;
          spokes.push({
            x: cx + Math.cos(a) * rx,
            y: cy + Math.sin(a) * ry,
          });
        }

        ctx.globalAlpha = webAlpha;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (const s of spokes) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(s.x, s.y);
        }
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        for (const ringFrac of [0.50, 0.92]) {
          ctx.strokeStyle = ringFrac > 0.7 ? '#e2e8f0' : '#ffffff';
          ctx.lineWidth = ringFrac > 0.7 ? 1.2 : 1.05;
          ctx.beginPath();
          for (let i = 0; i < spokeCount; i++) {
            const s0 = spokes[i];
            const s1 = spokes[(i + 1) % spokeCount];
            const p0x = cx + (s0.x - cx) * ringFrac;
            const p0y = cy + (s0.y - cy) * ringFrac;
            const p1x = cx + (s1.x - cx) * ringFrac;
            const p1y = cy + (s1.y - cy) * ringFrac;
            const midX = (p0x + p1x) * 0.5;
            const midY = (p0y + p1y) * 0.5;
            const ctrlX = midX + (cx - midX) * 0.18;
            const ctrlY = midY + (cy - midY) * 0.18;
            if (i === 0) ctx.moveTo(p0x, p0y);
            ctx.quadraticCurveTo(ctrlX, ctrlY, p1x, p1y);
          }
          ctx.stroke();
        }

        const bindR = rx * 0.62;
        const bindRy = ry * 0.62;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - bindR, cy - bindRy * 0.7);
        ctx.lineTo(cx + bindR, cy + bindRy * 0.7);
        ctx.moveTo(cx - bindR, cy + bindRy * 0.7);
        ctx.lineTo(cx + bindR, cy - bindRy * 0.7);
        ctx.stroke();
      }

      ctx.restore();
    }

    for (const sl of this.sleepEffects) {
      ctx.save();
      if (sl.elapsed < 0.65) {
        const rp = sl.elapsed / 0.65;
        const rx = (sl.isHuge ? 18 : 13) + rp * 12;
        const ry = rx * 0.5;
        ctx.globalAlpha = Math.max(0, (1 - rp) * 0.8);
        ctx.fillStyle = 'rgba(165, 180, 252, 0.22)';
        ctx.strokeStyle = '#a5b4fc';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(sl.x, sl.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const g of sl.glyphs) {
        const u = (sl.elapsed - g.delay) / g.life;
        if (u <= 0 || u >= 1) continue;
        const gx = sl.x + g.ox + Math.sin(u * Math.PI * 2 + g.phase) * 5.5;
        const gy = sl.y - sl.headOffset - u * g.rise;
        const alpha = u < 0.18
          ? u / 0.18
          : (u < 0.72 ? 1 : Math.max(0, 1 - (u - 0.72) / 0.28));
        ctx.globalAlpha = alpha;
        ctx.font = `bold ${Math.round(g.size * (0.85 + u * 0.25))}px "Segoe UI", system-ui, sans-serif`;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.lineWidth = 2.6;
        ctx.strokeText(g.text, gx, gy);
        ctx.fillStyle = g.color;
        ctx.fillText(g.text, gx, gy);
      }
      ctx.restore();
    }

    for (const dr of this.deathRays) {
      const p = dr.elapsed / dr.duration;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (p < 0.62) {
        const ext = Math.min(1, p / 0.12);
        const beamAlpha = p < 0.28 ? 1 : Math.max(0, 1 - (p - 0.28) / 0.34);
        const wScale = p < 0.28 ? 1 : 0.35 + 0.65 * beamAlpha;
        const tx = dr.startX + (dr.endX - dr.startX) * ext;
        const ty = dr.startY + (dr.endY - dr.startY) * ext;
        const flicker = Math.floor(p * 14);
        const jitter = (k) => Math.sin(dr.seed + flicker * 13.7 + k * 7.3);
        const dx = tx - dr.startX;
        const dy = ty - dr.startY;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const segments = 5;
        const boltPts = [];
        for (let i = 0; i <= segments; i++) {
          const t = i / segments;
          const off = i === 0 || i === segments ? 0 : jitter(i) * 8;
          boltPts.push({
            x: dr.startX + dx * t + nx * off,
            y: dr.startY + dy * t + ny * off,
          });
        }

        ctx.globalAlpha = beamAlpha;
        ctx.beginPath();
        ctx.moveTo(boltPts[0].x, boltPts[0].y);
        for (let i = 1; i < boltPts.length; i++) ctx.lineTo(boltPts[i].x, boltPts[i].y);
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 7 * wScale;
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 12;
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 3.4 * wScale;
        ctx.stroke();

        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 2.0 * wScale;
        ctx.stroke();
      }

      if (p >= 0.08 && p < 0.68) {
        const rp = (p - 0.08) / 0.60;
        const r = 6 + rp * 20;
        ctx.shadowBlur = 0;
        ctx.globalAlpha = Math.max(0, 1 - rp);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(dr.endX, dr.endY, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (p >= 0.10) {
        const sp = (p - 0.10) / 0.90;
        const sAlpha = sp < 0.18
          ? sp / 0.18
          : (sp < 0.68 ? 1 : Math.max(0, 1 - (sp - 0.68) / 0.32));
        const sx = dr.endX;
        const sy = dr.skullBaseY - sp * 16;

        ctx.shadowBlur = 0;
        ctx.globalAlpha = sAlpha;
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(sx, sy - 2, 7.5, Math.PI * 0.85, Math.PI * 0.15, false);
        ctx.lineTo(sx + 4.2, sy + 6.5);
        ctx.lineTo(sx - 4.2, sy + 6.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.arc(sx - 2.7, sy - 1.8, 1.8, 0, Math.PI * 2);
        ctx.arc(sx + 2.7, sy - 1.8, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillRect(sx - 0.7, sy + 0.5, 1.4, 2.0);
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(sx - 1.6, sy + 4.0);
        ctx.lineTo(sx - 1.6, sy + 6.4);
        ctx.moveTo(sx + 1.6, sy + 4.0);
        ctx.lineTo(sx + 1.6, sy + 6.4);
        ctx.stroke();
      }

      ctx.restore();
    }

    for (const dh of this.dehydrations) {
      const p = dh.elapsed / dh.duration;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (p < 0.85) {
        const gp = p / 0.85;
        const shrink = 1.12 - gp * 0.38;
        const gAlpha = gp < 0.15
          ? gp / 0.15
          : Math.max(0, 1 - (gp - 0.15) / 0.85);
        const rx = (dh.isHuge ? 22 : 16) * shrink;
        const ry = rx * 0.5;

        ctx.globalAlpha = gAlpha;
        ctx.fillStyle = 'rgba(217, 119, 6, 0.24)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(dh.x, dh.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1.3;
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.45 + Math.sin(dh.seed + i) * 0.2;
          const midA = a + (i % 2 === 0 ? 0.22 : -0.22);
          ctx.beginPath();
          ctx.moveTo(dh.x + Math.cos(a) * rx * 0.18, dh.y + Math.sin(a) * ry * 0.18);
          ctx.lineTo(dh.x + Math.cos(midA) * rx * 0.56, dh.y + Math.sin(midA) * ry * 0.56);
          ctx.lineTo(dh.x + Math.cos(a) * rx * 0.92, dh.y + Math.sin(a) * ry * 0.92);
          ctx.stroke();
        }
      }

      for (const d of dh.drops) {
        const u = (dh.elapsed - d.delay) / d.life;
        if (u <= 0 || u >= 1) continue;
        const ease = 1 - (1 - u) * (1 - u);
        const dx = d.sx + d.dx * ease;
        const dy = d.sy - d.rise * ease;
        const dAlpha = u < 0.15
          ? u / 0.15
          : Math.max(0, 1 - (u - 0.45) / 0.55);

        ctx.globalAlpha = dAlpha * 0.55;
        ctx.strokeStyle = u < 0.55 ? '#7dd3fc' : '#fef3c7';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(dx - d.dx * 0.14, dy + d.rise * 0.14);
        ctx.lineTo(dx, dy);
        ctx.stroke();

        ctx.globalAlpha = dAlpha;
        ctx.fillStyle = u < 0.55 ? '#bae6fd' : '#fef3c7';
        ctx.beginPath();
        ctx.arc(dx, dy, d.r * (1 - u * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    for (const ph of this.phantasms) {
      const p = ph.elapsed / ph.duration;
      ctx.save();

      const delays = [0, 0.14, 0.28];
      const rippleCols = ['#e879f9', '#c084fc', '#a855f7'];
      for (let i = 0; i < delays.length; i++) {
        const u = (ph.elapsed - delays[i]) / 0.56;
        if (u <= 0 || u >= 1) continue;
        const shimmerX = Math.sin(ph.elapsed * 22 + ph.seed + i * 2.1) * 3.5;
        const rx = (ph.isHuge ? 10 : 7) + u * (ph.isHuge ? 22 : 17);
        const ry = rx * 0.72;
        ctx.setLineDash(i === 1 ? [4, 4] : []);
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.88;
        ctx.strokeStyle = rippleCols[i];
        ctx.lineWidth = 2.0 - i * 0.25;
        ctx.beginPath();
        ctx.ellipse(ph.x + shimmerX, ph.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (p >= 0.06 && p < 0.78) {
        const mp = (p - 0.06) / 0.72;
        const mAlpha = Math.sin(mp * Math.PI) * 0.75;
        const spread = ph.isHuge ? 24 : 18;
        const off = spread * (1 - mp * 0.78);
        const waveY = Math.sin(mp * Math.PI * 2 + ph.seed) * 3;

        ctx.setLineDash([]);
        ctx.globalAlpha = mAlpha;
        for (const side of [-1, 1]) {
          const mx = ph.x + side * off;
          const my = ph.y + side * waveY;
          ctx.fillStyle = 'rgba(192, 132, 252, 0.38)';
          ctx.strokeStyle = '#f5d0fe';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(mx, my - 11);
          ctx.lineTo(mx + 6, my);
          ctx.lineTo(mx, my + 11);
          ctx.lineTo(mx - 6, my);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(mx, my - 1.5, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    for (const ds of this.demonSlashes) {
      const p = ds.elapsed / ds.duration;
      ctx.save();

      // Brief hellfire summoning ring at the target's feet
      if (p < 0.68) {
        const rp = p / 0.68;
        const rx = (ds.isHuge ? 16 : 12) + rp * 12;
        const ry = rx * 0.5;
        ctx.globalAlpha = Math.sin(rp * Math.PI) * 0.85;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.26)';
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(ds.x, ds.footY, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 3 staggered diagonal fiery claw slashes ripping across the target
      const delays = [0, 0.045, 0.09];
      const offsets = [-8, 0, 8];
      const scale = ds.isHuge ? 1.25 : 1;
      const len = ds.isHuge ? 32 : 24;
      ctx.lineCap = 'round';

      for (let i = 0; i < delays.length; i++) {
        const u = (ds.elapsed - delays[i]) / 0.48;
        if (u <= 0 || u >= 1) continue;
        const drawT = Math.min(1, u / 0.28);
        const alpha = u < 0.28 ? 0.95 : Math.max(0, 1 - (u - 0.28) / 0.72);
        const off = offsets[i] * scale;

        const sx = ds.x - ds.flipX * (len * 0.5) + off * 0.55;
        const sy = ds.y - len * 0.44 + off * 0.55;
        const exFull = ds.x + ds.flipX * (len * 0.5) + off * 0.55;
        const eyFull = ds.y + len * 0.44 + off * 0.55;
        const ex = sx + (exFull - sx) * drawT;
        const ey = sy + (eyFull - sy) * drawT;
        const cpx = (sx + ex) * 0.5 + ds.flipX * 4 * scale;
        const cpy = (sy + ey) * 0.5 - 4 * scale;

        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cpx, cpy, ex, ey);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cpx, cpy, ex, ey);
        ctx.stroke();

        if (u < 0.55) {
          ctx.globalAlpha = alpha * (1 - u / 0.55);
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(cpx, cpy, ex, ey);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    for (const ex of this.explosions) {
      const r = 10 + ex.progress * 38;
      const alpha = Math.max(0, 1 - ex.progress);
      const grad = ctx.createRadialGradient(ex.wx, ex.wy, 1, ex.wx, ex.wy, r);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(2)})`);
      grad.addColorStop(0.35, `rgba(254, 240, 138, ${(alpha * 0.9).toFixed(2)})`);
      grad.addColorStop(0.7, ex.noxious ? `rgba(132, 204, 22, ${(alpha * 0.55).toFixed(2)})` : `rgba(249, 115, 22, ${(alpha * 0.6).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.save();
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ex.wx, ex.wy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const bc of this.breathCones) {
      const dx = bc.endX - bc.startX;
      const dy = bc.endY - bc.startY;
      const fullLen = Math.hypot(dx, dy) || 1;
      const angle = Math.atan2(dy, dx);
      const extend = bc.progress < 0.30 ? 1 - (1 - bc.progress / 0.30) ** 2 : 1;
      const shrink = bc.progress < 0.68 ? 1 : Math.max(0, 1 - (bc.progress - 0.68) / 0.32);
      const alpha = Math.min(1, shrink * 1.25);
      const wScale = bc.heavy ? 1 : 0.74;
      const isWater = bc.element === 'water';
      const isFrost = bc.element === 'frost';

      const puffs = isWater
        ? [
            { t: 0.22, y: 0,    r: 5.5, phase: 0.0, core: true,  cap: false },
            { t: 0.42, y: 0,    r: 6.2, phase: 1.4, core: true,  cap: false },
            { t: 0.63, y: 0,    r: 6.8, phase: 2.8, core: true,  cap: false },
            { t: 0.84, y: 0,    r: 7.4, phase: 4.2, core: true,  cap: false },
            { t: 0.88, y: 0,    r: 9.5, phase: 1.0, core: true,  cap: true  },
          ]
        : [
            // { t: 0.08, y: 0,    r: 4.5,  phase: 0.0, core: true },
            { t: 0.28, y: -1.5, r: 7.0,  phase: 1.3, core: true },
            { t: 0.48, y: 1.5,  r: 9.5,  phase: 2.6, core: true },
            { t: 0.68, y: -2.0, r: 11.5, phase: 3.9, core: true },
            { t: 0.80, y: -6.0, r: 9.0,  phase: 5.1, core: false },
            // { t: 0.82, y: 6.0,  r: 9.0,  phase: 0.8, core: false },
            // { t: 0.92, y: 0,    r: 13.0, phase: 2.0, core: true },
          ];

      const computed = [];
      for (const p of puffs) {
        const pop = Math.max(0, Math.min(1, (extend - p.t * 0.72) / 0.28)) * (0.45 + 0.55 * shrink);
        if (pop <= 0.02) continue;
        const px = fullLen * p.t * (0.35 + 0.65 * extend);
        const py = p.y * wScale + Math.sin(bc.seed + bc.progress * 18 + p.phase) * (isWater ? 0.8 : 2.0);
        const pr = p.r * wScale * pop * (0.93 + 0.12 * Math.sin(bc.seed + bc.progress * 22 + p.phase));
        const rx = isWater && !p.cap ? pr * 1.45 : pr;
        const ry = isWater && !p.cap ? pr * 0.68 : pr;
        computed.push({ px, py, rx, ry, core: p.core });
      }

      const outerCol = isWater ? '#0284c7' : isFrost ? '#38bdf8' : '#ea580c';
      const midCol = isWater ? '#0ea5e9' : isFrost ? '#bae6fd' : '#f97316';
      const coreCol = isWater ? '#e0f2fe' : isFrost ? '#f8fafc' : '#fef08a';

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(bc.startX, bc.startY);
      ctx.rotate(angle);

      ctx.fillStyle = outerCol;
      for (const c of computed) {
        ctx.beginPath();
        ctx.ellipse(c.px, c.py, c.rx, c.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = midCol;
      for (const c of computed) {
        ctx.beginPath();
        ctx.ellipse(c.px - 1.2, c.py, c.rx * 0.76, c.ry * 0.76, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = coreCol;
      for (const c of computed) {
        if (!c.core) continue;
        ctx.beginPath();
        ctx.ellipse(c.px - 2.0, c.py, c.rx * 0.44, c.ry * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    for (const pw of this.psionicWaves) {
      const dx = pw.endX - pw.startX;
      const dy = pw.endY - pw.startY;
      const fullLen = Math.hypot(dx, dy) || 1;
      const angle = Math.atan2(dy, dx);
      const isDisenchant = pw.variant === 'disenchant';
      const isConfuse = pw.variant === 'confuse';
      const twoWave = isConfuse || isDisenchant;
      const offsets = twoWave ? [0, 0.2] : [0, 0.14, 0.28];
      const colors = isDisenchant
        ? ['#38bdf8', '#94a3b8']
        : isConfuse
          ? ['#facc15', '#c084fc']
          : ['#e879f9', '#a855f7', '#f5d0fe'];
      const widths = twoWave ? [2.6, 2.2] : [3.0, 2.5, 2.0];
      const span = twoWave ? 0.68 : 0.62;

      ctx.save();
      ctx.translate(pw.startX, pw.startY);
      ctx.rotate(angle);
      ctx.lineCap = 'round';

      for (let i = 0; i < offsets.length; i++) {
        const u = (pw.progress - offsets[i]) / span;
        if (u <= 0 || u >= 1) continue;
        const r = isDisenchant ? 10 - u * 4.5 : 5 + u * (isConfuse ? 6.5 : 8);
        ctx.globalAlpha = Math.sin(u * Math.PI);
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = widths[i];
        ctx.beginPath();
        ctx.arc(fullLen * u - r * 0.45, 0, r, -0.78, 0.78);
        ctx.stroke();
      }
      ctx.restore();

      const ringX = pw.ringX ?? pw.endX;
      const ringY = pw.ringY ?? pw.endY;
      if (isDisenchant && pw.progress < 0.7) {
        const hp = pw.progress / 0.7;
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - hp) * 0.85);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(ringX, ringY, 15 - hp * 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (!isDisenchant && pw.progress > 0.35) {
        const hp = (pw.progress - 0.35) / 0.65;
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - hp) * (isConfuse ? 0.85 : 0.9));
        ctx.strokeStyle = isConfuse ? '#facc15' : '#e879f9';
        ctx.lineWidth = isConfuse ? 2.0 : 2.2;
        ctx.beginPath();
        ctx.arc(ringX, ringY, 6 + hp * (isConfuse ? 9 : 11), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const proj of this.projectiles) {
      if (proj.isoPts.length < 2) continue;
      const p = proj.elapsed / proj.duration;
      const flyT = Math.min(1, p / proj.flyFrac);
      const fadeAlpha = p <= proj.flyFrac
        ? 1
        : Math.max(0, 1 - (p - proj.flyFrac) / Math.max(0.001, 1 - proj.flyFrac));
      const reach = proj.totalLen * flyT;
      const endPt = proj.isoPts[proj.isoPts.length - 1];

      ctx.save();
      ctx.globalAlpha = fadeAlpha;

      if (proj.style === 'fireball') {
        const tailSteps = [
          { back: 32, r: 2.8, col: '#b91c1c', a: 0.45 },
          { back: 20, r: 4.2, col: '#ef4444', a: 0.68 },
          { back: 10, r: 5.5, col: '#f97316', a: 0.85 },
        ];
        for (const ts of tailSteps) {
          if (reach < ts.back * 0.5) continue;
          const pt = this.sampleIsoPath(proj.isoPts, proj.segLens, proj.totalLen, Math.max(0, reach - ts.back));
          ctx.globalAlpha = fadeAlpha * ts.a;
          ctx.fillStyle = ts.col;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ts.r, 0, Math.PI * 2);
          ctx.fill();
        }
        const head = this.sampleIsoPath(proj.isoPts, proj.segLens, proj.totalLen, reach);
        ctx.globalAlpha = fadeAlpha;
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(head.x, head.y, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(head.x, head.y, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(head.x, head.y, 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(head.x, head.y, 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (proj.style === 'frost') {
        const samples = 7;
        for (let i = 0; i <= samples; i++) {
          const frac = i / samples;
          const pt = this.sampleIsoPath(proj.isoPts, proj.segLens, proj.totalLen, reach * frac);
          const coneR = 5 + frac * 10;
          ctx.globalAlpha = fadeAlpha * (0.75 + 0.25 * frac);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, coneR, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(224, 242, 254, 0.28)';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, coneR * 0.62, 0, Math.PI * 2);
          ctx.fill();
        }

        const shardCount = 5;
        const shardCols = ['#ffffff', '#bae6fd', '#38bdf8'];
        for (let i = 0; i < shardCount; i++) {
          const frac = (i + 1) / (shardCount + 0.5);
          const pt = this.sampleIsoPath(proj.isoPts, proj.segLens, proj.totalLen, reach * frac);
          const perp = ((i % 2 === 0 ? 1 : -1) * (2.5 + frac * 4.5));
          const sx = pt.x - Math.sin(pt.angle) * perp;
          const sy = pt.y + Math.cos(pt.angle) * perp;

          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(pt.angle);
          ctx.globalAlpha = fadeAlpha * 0.92;
          ctx.fillStyle = shardCols[i % shardCols.length];
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(0, 2.5);
          ctx.lineTo(-5, 0);
          ctx.lineTo(0, -2.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        if (proj.impacted) {
          ctx.globalAlpha = fadeAlpha;
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.8;
          for (let k = 0; k < 3; k++) {
            const a = (k / 3) * Math.PI;
            const r = 9;
            ctx.beginPath();
            ctx.moveTo(endPt.x - Math.cos(a) * r, endPt.y - Math.sin(a) * r);
            ctx.lineTo(endPt.x + Math.cos(a) * r, endPt.y + Math.sin(a) * r);
            ctx.stroke();
          }
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(endPt.x, endPt.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (proj.style === 'sonic') {
        const tailStart = Math.max(0, reach - 56);
        const tailSamples = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i <= tailSamples; i++) {
          const d = tailStart + (reach - tailStart) * (i / tailSamples);
          const pt = this.sampleIsoPath(proj.isoPts, proj.segLens, proj.totalLen, d);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 3.2;
        ctx.shadowColor = '#e879f9';
        ctx.shadowBlur = 8;
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        const chevrons = [
          { back: 6, r: 7, col: '#f5d0fe', w: 2.2 },
          { back: 22, r: 11, col: '#e879f9', w: 2.0 },
          { back: 38, r: 15, col: '#c084fc', w: 1.7 },
        ];
        for (const ch of chevrons) {
          if (reach < ch.back * 0.5) continue;
          const pt = this.sampleIsoPath(proj.isoPts, proj.segLens, proj.totalLen, Math.max(0, reach - ch.back));
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.angle);
          ctx.strokeStyle = ch.col;
          ctx.lineWidth = ch.w;
          ctx.beginPath();
          ctx.arc(-ch.r * 0.35, 0, ch.r, -0.82, 0.82);
          ctx.stroke();
          ctx.restore();
        }

        const head = this.sampleIsoPath(proj.isoPts, proj.segLens, proj.totalLen, reach);
        ctx.save();
        ctx.translate(head.x, head.y);
        ctx.rotate(head.angle);
        ctx.fillStyle = '#f5d0fe';
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(0, 4.2);
        ctx.lineTo(-6, 0);
        ctx.lineTo(0, -4.2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(0, 2);
        ctx.lineTo(-3, 0);
        ctx.lineTo(0, -2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        if (proj.impacted) {
          const ringR = 6 + (1 - fadeAlpha) * 16;
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(endPt.x, endPt.y, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        const head = this.sampleIsoPath(proj.isoPts, proj.segLens, proj.totalLen, reach);
        ctx.shadowColor = proj.color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(head.x, head.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const dh of this.dartHits) {
      const flyT = Math.min(1, dh.progress / 0.52);
      const ease = 1 - (1 - flyT) * (1 - flyT);
      const dx = dh.endX - dh.startX;
      const dy = dh.endY - dh.startY;
      const x = dh.startX + dx * ease;
      const y = dh.startY + dy * ease;
      const alpha = dh.progress <= 0.52 ? 1 : Math.max(0, 1 - (dh.progress - 0.52) / 0.48);
      const angle = Math.atan2(dy, dx);

      ctx.save();
      ctx.globalAlpha = alpha;

      // Thin flight streak behind the projectile
      if (dh.progress < 0.55) {
        const tailFrac = Math.max(0, ease - 0.35);
        ctx.strokeStyle = dh.poison ? 'rgba(190, 242, 100, 0.55)' : 'rgba(226, 232, 240, 0.6)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(dh.startX + dx * tailFrac, dh.startY + dy * tailFrac);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      // Brief flat impact spark cross
      if (dh.showImpact !== false && dh.progress >= 0.48 && dh.progress < 0.72) {
        ctx.strokeStyle = dh.impactColor || (dh.poison ? '#bef264' : '#fde047');
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(dh.endX - 6, dh.endY - 6);
        ctx.lineTo(dh.endX + 6, dh.endY + 6);
        ctx.moveTo(dh.endX - 6, dh.endY + 6);
        ctx.lineTo(dh.endX + 6, dh.endY - 6);
        ctx.stroke();
      }

      // Flat projectile body: shaft, fletching, tip
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = dh.poison ? '#334155' : '#92400e';
      ctx.fillRect(-10, -1.2, 12, 2.4);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(-14, -3.5);
      ctx.lineTo(-7, 0);
      ctx.lineTo(-14, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = dh.poison ? '#84cc16' : '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(1, -3);
      ctx.lineTo(1, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    for (const sh of this.electricShocks) {
      const alpha = sh.progress < 0.7 ? 1 : Math.max(0, 1 - (sh.progress - 0.7) / 0.3);
      const flicker = Math.floor(sh.progress * 14);
      const jitter = (k) => Math.sin(sh.seed + flicker * 13.7 + k * 7.3);

      ctx.save();
      ctx.globalAlpha = alpha;

      if (sh.progress < 0.55) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.26)';
        ctx.beginPath();
        ctx.arc(sh.endX, sh.endY, flicker % 2 === 0 ? 17 : 13, 0, Math.PI * 2);
        ctx.fill();
      }

      const dx = sh.endX - sh.startX;
      const dy = sh.endY - sh.startY;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const segments = 5;
      const boltPts = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const off = i === 0 || i === segments ? 0 : jitter(i) * 8;
        boltPts.push({
          x: sh.startX + dx * t + nx * off,
          y: sh.startY + dy * t + ny * off,
        });
      }

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(boltPts[0].x, boltPts[0].y);
      for (let i = 1; i < boltPts.length; i++) ctx.lineTo(boltPts[i].x, boltPts[i].y);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.2;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 8;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // const crackles = [
      //   { col: '#7dd3fc', ox1: -14, oy1: -10, ox2: 12, oy2: 9, k: 11 },
      //   { col: '#fde047', ox1: 13, oy1: -12, ox2: -11, oy2: 11, k: 23 },
      // ];
      // for (const cr of crackles) {
      //   ctx.beginPath();
      //   ctx.moveTo(sh.endX + cr.ox1 + jitter(cr.k) * 3, sh.endY + cr.oy1 + jitter(cr.k + 1) * 3);
      //   ctx.lineTo(sh.endX + jitter(cr.k + 2) * 5, sh.endY + jitter(cr.k + 3) * 5);
      //   ctx.lineTo(sh.endX + cr.ox2 + jitter(cr.k + 4) * 3, sh.endY + cr.oy2 + jitter(cr.k + 5) * 3);
      //   ctx.strokeStyle = cr.col;
      //   ctx.lineWidth = 1.6;
      //   ctx.stroke();
      // }

      ctx.restore();
    }

    for (const bolt of this.lightningBolts) {
      const extendT = Math.min(1, bolt.progress / 0.18);
      const reach = bolt.totalLen * extendT;
      const alpha = bolt.progress < 0.62 ? 1 : Math.max(0, 1 - (bolt.progress - 0.62) / 0.38);
      const flicker = Math.floor(bolt.progress * 9);
      const widthScale = bolt.progress < 0.62 ? 1 : 0.45 + 0.55 * alpha;
      const jitter = (k) => Math.sin(bolt.seed + flicker * 15.1 + k * 7.7);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const drawBoltStroke = (pts, outerWidth, innerWidth, blur) => {
        if (pts.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.strokeStyle = bolt.color;
        ctx.lineWidth = outerWidth;
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = blur;
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = innerWidth;
        ctx.stroke();
      };

      for (const leg of bolt.legs) {
        if (reach <= leg.startDist) break;
        const visLen = Math.min(leg.len, reach - leg.startDist);
        const visFrac = visLen / leg.len;
        const dx = (leg.x1 - leg.x0) * visFrac;
        const dy = (leg.y1 - leg.y0) * visFrac;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const segments = Math.max(3, Math.min(14, Math.round(visLen / 20)));
        const bias = leg.legIdx > 0 ? 4 : 0;
        const boltPts = [];
        for (let i = 0; i <= segments; i++) {
          const t = i / segments;
          const isEndpoint = i === 0 || (i === segments && visFrac >= 0.999);
          const off = isEndpoint ? 0 : jitter(leg.legIdx * 31 + i) * 7.5 + bias;
          boltPts.push({
            x: leg.x0 + dx * t + nx * off,
            y: leg.y0 + dy * t + ny * off,
          });
        }
        drawBoltStroke(boltPts, 4.2 * widthScale, 1.7 * widthScale, 10);
      }

      if (bolt.progress < 0.72) {
        for (let fi = 0; fi < bolt.forks.length; fi++) {
          const fk = bolt.forks[fi];
          if (reach < fk.anchorDist) continue;
          const fdx = fk.endX - fk.startX;
          const fdy = fk.endY - fk.startY;
          const flen = Math.hypot(fdx, fdy) || 1;
          const fnx = -fdy / flen;
          const fny = fdx / flen;
          const midOff = Math.sin(fk.seed + flicker * 11.3) * 4.5;
          const forkPts = [
            { x: fk.startX, y: fk.startY },
            { x: fk.startX + fdx * 0.5 + fnx * midOff, y: fk.startY + fdy * 0.5 + fny * midOff },
            { x: fk.endX, y: fk.endY },
          ];
          drawBoltStroke(forkPts, 2.2 * widthScale, 0.9 * widthScale, 6);
        }
      }

      const drawImpactFlash = (ix, iy) => {
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(253, 224, 71, 0.32)';
        ctx.beginPath();
        ctx.arc(ix, iy, flicker % 2 === 0 ? 13 : 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ix - 7, iy);
        ctx.lineTo(ix + 7, iy);
        ctx.moveTo(ix, iy - 7);
        ctx.lineTo(ix, iy + 7);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ix, iy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      };

      if (bolt.progress < 0.55) {
        for (const b of bolt.bounces) {
          if (reach >= b.dist) drawImpactFlash(b.x, b.y);
        }
      }
      if (extendT >= 1 && bolt.progress < 0.60) {
        drawImpactFlash(bolt.endX, bolt.endY);
      }

      ctx.restore();
    }

    for (const p of this.particles) {
      ctx.save();
      const frac = Math.max(0, p.life / p.maxLife);
      if (p.soft && p.rgb) {
        ctx.globalAlpha = Math.pow(frac, 1.2) * (p.alpha ?? 0.65);
        const grad = ctx.createRadialGradient(p.wx, p.wy, 0, p.wx, p.wy, p.size);
        grad.addColorStop(0, `rgba(${p.rgb}, 1)`);
        grad.addColorStop(1, `rgba(${p.rgb}, 0)`);
        ctx.fillStyle = grad;
      } else {
        ctx.globalAlpha = frac;
        ctx.fillStyle = p.color;
      }
      ctx.beginPath();
      ctx.arc(p.wx, p.wy, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const gb of this.glitterBursts) {
      let iso;
      if (gb.target === 'hero') {
        iso = gridToIso(this.playerAnim.gx, this.playerAnim.gy);
      } else {
        const ma = this.monAnims.get(`${gb.gx},${gb.gy}`);
        iso = gridToIso(ma ? ma.gx : gb.gx, ma ? ma.gy : gb.gy);
      }

      const isDown = gb.direction === 'down';
      if (gb.elapsed < gb.ringDuration) {
        const rp = gb.elapsed / gb.ringDuration;
        const rx = isDown
          ? gb.ringRadius * (1.28 - rp * 0.88)
          : gb.ringRadius * (0.75 + rp * 0.45);
        const ry = rx * 0.5;
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - rp) * (gb.subtle ? 0.42 : 0.72));
        ctx.fillStyle = gb.ringFill;
        ctx.strokeStyle = gb.ringStroke;
        ctx.lineWidth = gb.subtle ? 1.3 : 1.8;
        ctx.beginPath();
        ctx.ellipse(iso.x, iso.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.lineCap = 'round';
      for (const s of gb.sparkles) {
        const u = (gb.elapsed - s.delay) / s.duration;
        if (u <= 0 || u >= 1) continue;
        const x = iso.x + s.ox;
        const y = isDown
          ? iso.y + s.oy - (1 - u) * s.height
          : iso.y + s.oy - u * s.height;
        const fade = u < 0.15 ? u / 0.15 : (1 - u) / 0.85;
        const twinkle = 0.7 + 0.3 * Math.sin(this.time * 18 + s.phase);
        const alpha = Math.max(0, Math.min(1, fade * twinkle));
        const arm = (s.arm - u * 0.8) * (0.85 + 0.15 * twinkle);

        ctx.strokeStyle = s.color;
        ctx.globalAlpha = alpha * 0.45;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        if (isDown) {
          ctx.moveTo(x, y - 5.5);
          ctx.lineTo(x, y);
        } else {
          ctx.moveTo(x, y + 4.5);
          ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (isDown) {
          ctx.moveTo(x - arm * 0.85, y - arm * 0.55);
          ctx.lineTo(x, y + arm * 0.65);
          ctx.lineTo(x + arm * 0.85, y - arm * 0.55);
          ctx.moveTo(x, y - arm * 0.6);
          ctx.lineTo(x, y + arm * 0.55);
        } else {
          ctx.moveTo(x - arm, y);
          ctx.lineTo(x + arm, y);
          ctx.moveTo(x, y - arm);
          ctx.lineTo(x, y + arm);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.4));
      ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.wx, ft.wy);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.wx, ft.wy);
      ctx.restore();
    }

    ctx.restore(); // end camera transform

    // Warm flickering torchlight vignette in dungeon & volcano
    if (biome !== 'town') {
      const flicker = Math.sin(this.time * 9) * 8 + Math.cos(this.time * 14) * 5;
      const vig = ctx.createRadialGradient(w / 2, h / 2, 95 + flicker, w / 2, h / 2, Math.max(w, h) * 0.62);
      vig.addColorStop(0, biome === 'volcano' ? 'rgba(251,146,60,0.06)' : 'rgba(253,224,71,0.05)');
      vig.addColorStop(0.55, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(3,5,12,0.72)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    // Dramatic crimson vignette as the hero collapses
    if (this.playerAnim.deathAmt > 0) {
      const d = this.playerAnim.deathAmt;
      const dv = ctx.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, Math.max(w, h) * 0.68);
      dv.addColorStop(0, 'rgba(0,0,0,0)');
      dv.addColorStop(1, `rgba(127, 29, 29, ${(0.55 * d).toFixed(2)})`);
      ctx.fillStyle = dv;
      ctx.fillRect(0, 0, w, h);
    }

    // Hover tooltip in screen space
    if (this.hoveredTile) {
      const { x: hx, y: hy } = this.hoveredTile;
      const hoverKey = `${hx},${hy}`;
      if (hoverKey !== this._lastHoverKey) {
        this._lastHoverKey = hoverKey;
        this.hoverChangedAt = this.time;
      }
      if (hx >= 0 && hx < MAXX && hy >= 0 && hy < MAXY && (lv.know[hx][hy] || game.wizard)) {
        const label = this.describeTile(game, hx, hy);
        if (label) {
          const isCompact = w <= 768 || h <= 540;
          const age = this.time - this.hoverChangedAt;
          const tooltipAlpha = !isCompact ? 1 : age < 3.0 ? 1 : Math.max(0, 1 - (age - 3.0) / 0.45);
          if (tooltipAlpha > 0) {
            ctx.save();
            ctx.globalAlpha = tooltipAlpha;
            ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
            const tw = Math.min(w - 24, ctx.measureText(label).width + 18);
            const bx = Math.min(w - tw - 12, Math.max(12, w / 2 - tw / 2));
            let by = 14;
            if (isCompact) {
              const topLeftRect = this.topLeftHudEl?.getBoundingClientRect();
              const topRightRect = this.topRightHudEl?.getBoundingClientRect();
              const hitsTopLeft = topLeftRect && topLeftRect.height > 0 && bx < topLeftRect.right + 8 && (bx + tw) > topLeftRect.left - 8;
              const hitsTopRight = topRightRect && topRightRect.height > 0 && bx < topRightRect.right + 8 && (bx + tw) > topRightRect.left - 8;
              if (hitsTopLeft || hitsTopRight) {
                by = Math.round(Math.max(hitsTopLeft ? topLeftRect.bottom : 0, hitsTopRight ? topRightRect.bottom : 0) + 8);
              }
            }
            ctx.fillStyle = 'rgba(10, 15, 28, 0.86)';
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(bx, by, tw, 24, 6);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#f8fafc';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, bx + tw / 2, by + 12, tw - 14);
            ctx.restore();
          }
        }
      }
    }

    ctx.restore();

    // Render minimap
    this.renderMinimap(game);
  }

  describeTile(game, x, y) {
    const lv = game.currentLevel;
    const m = lv.mon[x][y];
    if (m && this.isMonsterTileVisible(game, x, y, m)) {
      const mon = MONSTERS[m];
      return `${mon.name} (HP ${lv.hitp[x][y]}/${mon.hp} · LV ${mon.lv})`;
    }
    if (game.level === 1 && x === 33 && y === MAXY - 1) {
      return 'Dungeon Exit — Ascend to Town';
    }
    const it = lv.item[x][y];
    if (!it || it === OBJ.OIVTRAPDOOR || it === OBJ.OIVDARTRAP || it === OBJ.OTRAPARROWIV || it === OBJ.OIVTELETRAP) {
      return '';
    }
    if (it === OBJ.OWALL) return 'Stone Wall';
    return game.itemLabel(it, lv.iarg[x][y]);
  }

  renderMinimap(game) {
    const ctx = this.minimapCtx;
    const lv = game.currentLevel;
    if (!ctx || !lv) return;

    const cw = this.minimapCanvas.width;
    const ch = this.minimapCanvas.height;
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, cw, ch);

    const sx = cw / MAXX;
    const sy = ch / MAXY;

    for (let y = 0; y < MAXY; y++) {
      for (let x = 0; x < MAXX; x++) {
        if (!lv.know[x][y] && !game.wizard) continue;
        const it = lv.item[x][y];
        const m = lv.mon[x][y];

        if (it === OBJ.OWALL) {
          ctx.fillStyle = game.level > DBOTTOM ? '#5c2424' : '#475569';
        } else {
          ctx.fillStyle = game.level === 0 ? (lv.ground[x][y] === 1 ? '#57534e' : '#1e3a2f') : '#1e293b';
        }
        ctx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));

        if (game.level === 1 && x === 33 && y === MAXY - 1) {
          ctx.fillStyle = '#86efac';
          ctx.fillRect(x * sx - 0.5, y * sy - 0.5, Math.ceil(sx) + 2, Math.ceil(sy) + 2);
        } else if (it === OBJ.OSTAIRSDOWN || it === OBJ.OSTAIRSUP || it === OBJ.OENTRANCE || it === OBJ.OVOLDOWN || it === OBJ.OVOLUP) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(x * sx, y * sy, Math.ceil(sx) + 1, Math.ceil(sy) + 1);
        } else if (it === OBJ.OHOME || it === OBJ.ODNDSTORE || it === OBJ.OBANK || it === OBJ.OBANK2 || it === OBJ.OSCHOOL || it === OBJ.OTRADEPOST || it === OBJ.OLRS) {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(x * sx, y * sy, Math.ceil(sx) + 1, Math.ceil(sy) + 1);
        } else if (it === OBJ.OALTAR || it === OBJ.OFOUNTAIN || it === OBJ.OTHRONE || it === OBJ.OCHEST) {
          ctx.fillStyle = '#c084fc';
          ctx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
        } else if (it !== 0 && it !== OBJ.OWALL && it !== OBJ.OOPENDOOR && it !== OBJ.OCLOSEDDOOR) {
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
        }

        if (m) {
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(x * sx, y * sy, Math.ceil(sx) + 0.5, Math.ceil(sy) + 0.5);
        }
      }
    }

    // Player pulsing green beacon
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(game.px * sx - 1, game.py * sy - 1, sx + 2, sy + 2);
  }
}

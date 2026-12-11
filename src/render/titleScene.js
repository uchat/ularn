import { CHARACTER_CLASSES } from '../engine/constants.js';
import { UlarnGame } from '../engine/game.js';
import { gridToIso, isoToGrid } from './isoMath.js';
import { drawFloorTile, drawWallTile } from './tiles/terrain.js';
import { drawHero } from './hero/drawHero.js';
import {
  drawStageTile,
  drawTownArchway,
  drawTombstone,
  drawVictoryMonument,
  drawGraveyardSignpost,
  drawFloppyIcon,
} from './tiles/titleProps.js';

const GRID_W = 11;
const GRID_H = 9;

const ARCHWAY_POS = { gx: 4.0, gy: 0.0 };
const ARCHWAY_EXIT = { gx: 4.0, gy: -0.9 };
const STAGE_POS = { gx: 5.3, gy: 5.9 };
const SIGNPOST_POS = { gx: 6.6, gy: 1.3 };

const HERO_SLOTS = [
  { gx: 1.5, gy: 6.1 }, // Ogre
  { gx: 3.1, gy: 6.3 }, // Wizard
  { gx: 1.4, gy: 3.8 }, // Klingon
  { gx: 2.5, gy: 3.2 }, // Elf
  { gx: 3.4, gy: 2.3 }, // Rogue
  { gx: 4.3, gy: 1.8 }, // Geek
  { gx: 6.1, gy: 2.8 }, // Dwarf
  { gx: 5.7, gy: 4.1 }, // Rambo
];

const GRAVEYARD_PLOTS = [
  { gx: 7.5, gy: 1.6 },
  { gx: 8.6, gy: 1.5 },
  { gx: 7.3, gy: 3.0 },
  { gx: 8.4, gy: 2.9 },
  { gx: 7.6, gy: 4.4 },
  { gx: 8.6, gy: 4.3 },
];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export const TITLE_PAN_BOUNDS = {
  minX: -180,
  maxX: 250,
  minY: 55,
  maxY: 220,
};

export function clampTitlePanOffset(targetX, targetCenterY, panOffsetX, panOffsetY) {
  const clampedX = clamp(targetX + panOffsetX, TITLE_PAN_BOUNDS.minX, TITLE_PAN_BOUNDS.maxX);
  const clampedY = clamp(targetCenterY + panOffsetY, TITLE_PAN_BOUNDS.minY, TITLE_PAN_BOUNDS.maxY);
  return {
    panOffsetX: clampedX - targetX,
    panOffsetY: clampedY - targetCenterY,
  };
}

function easeGentleWalk(t) {
  const smooth = t * t * (3 - 2 * t);
  return t * 0.55 + smooth * 0.45;
}

function isPerimeterWall(gx, gy) {
  if (gx === 4 && gy === 0) return false; // Town Archway opening
  return gx === 0 || gx === GRID_W - 1 || gy === 0 || gy === GRID_H - 1;
}

function getWallCutAmt(gx, gy) {
  const isSideCorner =
    (gx === 0 && gy === GRID_H - 1) ||
    (gx === GRID_W - 1 && gy === 0);
  if (isSideCorner) return 0.55;
  if (gy === GRID_H - 1 || gx === GRID_W - 1) return 1.0; // Front cutaway stub walls
  return 0; // Full-height back walls
}

function isGrassTile(gx, gy) {
  if (gx >= 7 && gx <= GRID_W - 2 && gy >= 1 && gy <= GRID_H - 2) return true;
  return false;
}

/**
 * Interactive isometric Town Courtyard diorama rendered directly on #game-canvas
 * while game.state === 'title'.
 */
export class TitleScene {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks;

    this.time = 0;
    this.selectedClassId = null;
    this.hovered = null;
    this.isLaunching = false;
    this.launchTimer = 0;
    this.launchDuration = 0.76;
    this.fadeAlpha = 0;
    this.onLaunchComplete = null;
    this.lastStepSfxTime = -10;
    this.particles = [];

    this.cam = { x: 32, y: 132, zoom: 1.0, panOffsetX: 0, panOffsetY: 0 };
    this.camInitialized = false;

    this.plotEntries = [];
    this.saveSummaries = {};
    this.heroes = CHARACTER_CLASSES.map((cls, idx) => {
      const slot = HERO_SLOTS[idx] || { gx: 3 + idx * 0.6, gy: 4 };
      const startItems = cls.startItems();
      const gear = {
        wieldObj: cls.wield >= 0 && startItems[cls.wield] ? startItems[cls.wield].id : 0,
        wearObj: cls.wear >= 0 && startItems[cls.wear] ? startItems[cls.wear].id : 0,
        hasShield: false,
      };
      const iso = gridToIso(slot.gx, slot.gy);
      return {
        cls,
        gear,
        slotGx: slot.gx,
        slotGy: slot.gy,
        gx: slot.gx,
        gy: slot.gy,
        state: 'idle_lineup',
        walkPhase: idx * 0.9,
        walkAmt: 0,
        isBack: false,
        flipX: false,
        attackAmt: 0,
        fromWx: iso.x,
        fromWy: iso.y,
        ctrlWx: iso.x,
        ctrlWy: iso.y,
        toWx: iso.x,
        toWy: iso.y,
        pathProgress: 1,
        pathDuration: 0.45,
        stageLift: 0,
        stepSfxTimer: 0,
        dustTimer: 0,
      };
    });

    this.refreshGraveyard();
    this.refreshSaves();
  }

  refreshSaves() {
    this.saveSummaries = UlarnGame.getAllSaveSummaries();
  }

  getSaveSummaryFor(classId) {
    return classId ? (this.saveSummaries[classId] || null) : null;
  }

  getLatestSavedClassId() {
    let latestId = null;
    let latestSavedAt = -Infinity;
    for (const h of this.heroes) {
      const summary = this.saveSummaries[h.cls.id];
      if (!summary) continue;
      if (!latestId || summary.savedAt > latestSavedAt) {
        latestId = h.cls.id;
        latestSavedAt = summary.savedAt;
      }
    }
    return latestId;
  }

  getStagedHero() {
    return this.heroes.find((h) => h.state === 'on_stage') || null;
  }

  stageHeroImmediately(classId) {
    const hero = this.heroes.find((h) => h.cls.id === classId);
    if (!hero) return false;
    const stageIso = gridToIso(STAGE_POS.gx, STAGE_POS.gy);
    hero.gx = STAGE_POS.gx;
    hero.gy = STAGE_POS.gy;
    hero.fromWx = hero.ctrlWx = hero.toWx = stageIso.x;
    hero.fromWy = hero.ctrlWy = hero.toWy = stageIso.y;
    hero.state = 'on_stage';
    hero.stageLift = 6;
    hero.pathProgress = 1;
    hero.walkAmt = 0;
    hero.isBack = false;
    hero.flipX = false;
    hero.attackAmt = 0;
    this.selectedClassId = hero.cls.id;
    this.cb.onSelectHero?.(hero.cls);
    return true;
  }

  /**
   * Populate the 6 graveyard plots from localStorage scores, reserving up to 2 spots
   * for victories so winning runs are not pushed off-screen by later deaths.
   */
  refreshGraveyard() {
    const scores = UlarnGame.loadScores().slice().sort((a, b) => (b.score || 0) - (a.score || 0));
    const wins = scores.filter((s) => s.won);
    const deaths = scores.filter((s) => !s.won);

    const reservedWins = wins.slice(0, 2);
    const chosenDeaths = deaths.slice(0, GRAVEYARD_PLOTS.length - reservedWins.length);
    const extraWins = wins.slice(reservedWins.length, GRAVEYARD_PLOTS.length - chosenDeaths.length);
    this.plotEntries = [...reservedWins, ...extraWins, ...chosenDeaths].slice(0, GRAVEYARD_PLOTS.length);
  }

  /**
   * Reset stage selection and hero positions when entering/returning to the title screen.
   */
  resetForTitle({ autoStageLatest = true } = {}) {
    this.selectedClassId = null;
    this.hovered = null;
    this.isLaunching = false;
    this.launchTimer = 0;
    this.fadeAlpha = 0;
    this.onLaunchComplete = null;
    this.cam.panOffsetX = 0;
    this.cam.panOffsetY = 0;
    this.camInitialized = false;
    this.particles = [];

    for (const h of this.heroes) {
      const iso = gridToIso(h.slotGx, h.slotGy);
      h.gx = h.slotGx;
      h.gy = h.slotGy;
      h.state = 'idle_lineup';
      h.walkAmt = 0;
      h.isBack = false;
      h.flipX = false;
      h.attackAmt = 0;
      h.fromWx = h.ctrlWx = h.toWx = iso.x;
      h.fromWy = h.ctrlWy = h.toWy = iso.y;
      h.pathProgress = 1;
      h.stageLift = 0;
      h.stepSfxTimer = 0;
      h.dustTimer = 0;
    }

    this.refreshGraveyard();
    this.refreshSaves();
    if (autoStageLatest) {
      const latestId = this.getLatestSavedClassId();
      if (latestId) this.stageHeroImmediately(latestId);
    }
  }

  spawnDust(gx, gy, lift = 0, color = '#d6d3d1', count = 3) {
    const iso = gridToIso(gx, gy);
    for (let i = 0; i < count; i++) {
      this.particles.push({
        wx: iso.x + (Math.random() - 0.5) * 12,
        wy: iso.y - lift + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 22,
        vy: -8 - Math.random() * 14,
        size: 2.5 + Math.random() * 2.5,
        color,
        life: 0.32 + Math.random() * 0.2,
        maxLife: 0.52,
      });
    }
  }

  beginPath(actor, toGx, toGy, nextState, { speed = 215, duration = null, curveAmp = 24, isBack = false } = {}) {
    const fromIso = gridToIso(actor.gx, actor.gy);
    const toIso = gridToIso(toGx, toGy);
    const dx = toIso.x - fromIso.x;
    const dy = toIso.y - fromIso.y;
    const dist = Math.hypot(dx, dy);

    let ctrlWx = (fromIso.x + toIso.x) / 2;
    let ctrlWy = (fromIso.y + toIso.y) / 2;
    if (dist > 4 && curveAmp !== 0) {
      // Keep-right lateral offset in iso world space so crossing walkers pass cleanly
      const scale = Math.min(1, dist / 90);
      const nx = -dy / dist;
      const ny = dx / dist;
      ctrlWx += nx * curveAmp * scale;
      ctrlWy += ny * curveAmp * scale;
    }

    actor.fromWx = fromIso.x;
    actor.fromWy = fromIso.y;
    actor.ctrlWx = ctrlWx;
    actor.ctrlWy = ctrlWy;
    actor.toWx = toIso.x;
    actor.toWy = toIso.y;
    actor.pathProgress = 0;
    actor.pathDuration = duration ?? clamp(dist / speed, 0.32, 0.92);
    actor.state = nextState;
    actor.isBack = isBack;
    actor.stepSfxTimer = 0.08;
    actor.dustTimer = 0.13;
    this.spawnDust(actor.gx, actor.gy, actor.stageLift, '#d6d3d1', 3);
    if (Math.abs(dx) > 2) actor.flipX = dx < 0;
  }

  selectHero(classId) {
    if (this.isLaunching) return;
    const nextHero = this.heroes.find((h) => h.cls.id === classId);
    if (!nextHero) return;

    if (this.selectedClassId === classId) {
      if (nextHero.state === 'on_stage') {
        nextHero.attackAmt = 0.01;
        this.cb.onSfx?.('miss');
      }
      return;
    }

    // Return any currently staged or incoming hero simultaneously to its lineup slot
    for (const h of this.heroes) {
      if (h.cls.id !== classId && (h.state === 'on_stage' || h.state === 'walking_to_stage')) {
        h.attackAmt = 0;
        this.beginPath(h, h.slotGx, h.slotGy, 'walking_to_lineup', {
          speed: 215,
          curveAmp: 24,
          isBack: true,
        });
      }
    }

    nextHero.attackAmt = 0;
    this.beginPath(nextHero, STAGE_POS.gx, STAGE_POS.gy, 'walking_to_stage', {
      speed: 215,
      curveAmp: 24,
      isBack: false,
    });

    this.selectedClassId = classId;
    this.recenterCamera();
  }

  cycleHero(delta = 1) {
    if (this.isLaunching) return;
    this.recenterCamera();
    const count = this.heroes.length;
    if (!this.selectedClassId) {
      const firstIdx = delta >= 0 ? 0 : count - 1;
      this.selectHero(this.heroes[firstIdx].cls.id);
      return;
    }
    const currIdx = this.heroes.findIndex((h) => h.cls.id === this.selectedClassId);
    const nextIdx = (currIdx + delta + count) % count;
    this.selectHero(this.heroes[nextIdx].cls.id);
  }

  startLaunch(onComplete, classId = null) {
    const targetId = classId || this.selectedClassId;
    if (this.isLaunching || !targetId) return false;
    const hero = this.heroes.find((h) => h.cls.id === targetId);
    if (!hero) return false;

    this.isLaunching = true;
    this.launchTimer = 0;
    this.launchDuration = 0.76;
    this.fadeAlpha = 0;
    this.hovered = null;
    this.onLaunchComplete = onComplete;
    this.recenterCamera();

    hero.attackAmt = 0;
    this.beginPath(hero, ARCHWAY_EXIT.gx, ARCHWAY_EXIT.gy, 'departing', {
      duration: 0.70,
      curveAmp: 10,
      isBack: true,
    });
    return true;
  }

  clearHover() {
    this.hovered = null;
  }

  computeTargetCamera(w, h) {
    const isCompact = w <= 768 || h <= 540;
    const padX = isCompact ? 8 : 16;
    let safeTop = 14;
    let safeBottom = h - 14;

    if (typeof document !== 'undefined') {
      const topEl = document.getElementById('title-hud-top');
      if (topEl) {
        const r = topEl.getBoundingClientRect();
        if (r.height > 0) safeTop = Math.min(h * 0.44, r.bottom + 8);
      }

      const bottomIds = ['title-hud-stats', 'title-hud-setup'];
      for (const id of bottomIds) {
        const el = document.getElementById(id);
        if (el && !el.classList.contains('hidden')) {
          const r = el.getBoundingClientRect();
          if (r.height > 0) safeBottom = Math.min(safeBottom, r.top - 8);
        }
      }
    }

    const safeH = Math.max(150, safeBottom - safeTop);
    const safeW = Math.max(240, w - padX * 2);

    // On phone/compact screens, frame tightly around the 8 heroes, stage, and archway
    // (allowing outer courtyard walls and far graveyard edge to clip) so heroes are ~2x larger.
    const boundsW = isCompact ? 344 : 660;
    const boundsH = isCompact ? 216 : 368;
    const centerX = isCompact ? -8 : 32;
    const centerY = isCompact ? 114 : 132;

    const zoom = clamp(Math.min(safeW / boundsW, safeH / boundsH), 0.44, 1.45);
    const bandMidY = (safeTop + safeBottom) / 2;
    const camY = centerY + (h / 2 - bandMidY) / zoom;

    return { x: centerX, y: camY, zoom, centerY };
  }

  setPanOffset(panX, panY, immediate = false) {
    const w = this.canvas.clientWidth || window.innerWidth || 1280;
    const h = this.canvas.clientHeight || window.innerHeight || 800;
    const target = this.computeTargetCamera(w, h);
    const clamped = clampTitlePanOffset(target.x, target.centerY, panX, panY);
    this.cam.panOffsetX = clamped.panOffsetX;
    this.cam.panOffsetY = clamped.panOffsetY;
    if (immediate) {
      this.cam.x = target.x + clamped.panOffsetX;
      this.cam.y = target.y + clamped.panOffsetY;
    }
  }

  applyTouchPan(dx, dy) {
    this.setPanOffset(
      this.cam.panOffsetX - dx / this.cam.zoom,
      this.cam.panOffsetY - dy / this.cam.zoom,
      true,
    );
  }

  recenterCamera() {
    this.cam.panOffsetX = 0;
    this.cam.panOffsetY = 0;
  }

  updateCamera(dt) {
    const w = this.canvas.clientWidth || window.innerWidth || 1280;
    const h = this.canvas.clientHeight || window.innerHeight || 800;
    const target = this.computeTargetCamera(w, h);
    const clamped = clampTitlePanOffset(
      target.x,
      target.centerY,
      this.cam.panOffsetX,
      this.cam.panOffsetY,
    );
    this.cam.panOffsetX = clamped.panOffsetX;
    this.cam.panOffsetY = clamped.panOffsetY;
    const tx = target.x + clamped.panOffsetX;
    const ty = target.y + clamped.panOffsetY;
    if (!this.camInitialized) {
      this.cam.x = tx;
      this.cam.y = ty;
      this.cam.zoom = target.zoom;
      this.camInitialized = true;
      return;
    }
    const rate = 1 - Math.exp(-dt * 10);
    this.cam.x += (tx - this.cam.x) * rate;
    this.cam.y += (ty - this.cam.y) * rate;
    this.cam.zoom += (target.zoom - this.cam.zoom) * rate;
  }

  update(dt) {
    this.time += dt;
    this.updateCamera(dt);

    for (const h of this.heroes) {
      const walking = h.state === 'walking_to_stage' || h.state === 'walking_to_lineup' || h.state === 'departing';
      if (walking) {
        h.pathProgress = Math.min(1, h.pathProgress + dt / h.pathDuration);
        const e = easeGentleWalk(h.pathProgress);
        const omt = 1 - e;
        const wx = omt * omt * h.fromWx + 2 * omt * e * h.ctrlWx + e * e * h.toWx;
        const wy = omt * omt * h.fromWy + 2 * omt * e * h.ctrlWy + e * e * h.toWy;
        const g = isoToGrid(wx, wy);
        h.gx = g.x;
        h.gy = g.y;

        // Instantaneous screen-X velocity for facing direction
        const vx = 2 * omt * (h.ctrlWx - h.fromWx) + 2 * e * (h.toWx - h.ctrlWx);
        if (Math.abs(vx) > 2) h.flipX = vx < 0;

        h.walkPhase += dt * (h.state === 'departing' ? 18 : 15);
        h.walkAmt = Math.min(1, h.walkAmt + dt * 12);

        h.stepSfxTimer -= dt;
        if (h.stepSfxTimer <= 0) {
          h.stepSfxTimer = 0.23;
          if (this.time - this.lastStepSfxTime >= 0.15) {
            this.lastStepSfxTime = this.time;
            this.cb.onSfx?.('step');
          }
        }

        h.dustTimer -= dt;
        if (h.dustTimer <= 0) {
          h.dustTimer = 0.13;
          this.spawnDust(h.gx, h.gy, h.stageLift, '#d6d3d1', 3);
        }

        if (h.pathProgress >= 1) {
          if (h.state === 'walking_to_stage') {
            h.state = 'on_stage';
            h.gx = STAGE_POS.gx;
            h.gy = STAGE_POS.gy;
            h.walkAmt = 0;
            h.isBack = false;
            h.flipX = false;
            if (h.cls.id === this.selectedClassId && !this.isLaunching) {
              this.cb.onSelectHero?.(h.cls);
            }
          } else if (h.state === 'walking_to_lineup') {
            h.state = 'idle_lineup';
            h.gx = h.slotGx;
            h.gy = h.slotGy;
            h.walkAmt = 0;
            h.isBack = false;
            h.flipX = false;
          }
        }
      } else {
        h.walkAmt = Math.max(0, h.walkAmt - dt * 10);
        if (h.walkAmt > 0.04) h.walkPhase += dt * 10;
      }

      if (h.attackAmt > 0) {
        h.attackAmt += dt * 4.5;
        if (h.attackAmt >= 1) h.attackAmt = 0;
      }

      const targetLift =
        h.state === 'on_stage' ||
        (h.state === 'walking_to_stage' && h.pathProgress > 0.72) ||
        (h.state === 'departing' && h.pathProgress < 0.22)
          ? 6
          : 0;
      h.stageLift += (targetLift - h.stageLift) * (1 - Math.exp(-dt * 14));
    }

    if (this.isLaunching) {
      this.launchTimer += dt;
      const fadeStart = this.launchDuration - 0.20;
      if (this.launchTimer > fadeStart) {
        this.fadeAlpha = clamp((this.launchTimer - fadeStart) / 0.20, 0, 1);
      }
      if (this.launchTimer >= this.launchDuration) {
        const done = this.onLaunchComplete;
        this.isLaunching = false;
        this.onLaunchComplete = null;
        this.fadeAlpha = 0;
        done?.();
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.wx += p.vx * dt;
      p.wy += p.vy * dt;
      p.vy += 45 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  worldToScreen(wx, wy, w, h) {
    return {
      x: (wx - this.cam.x) * this.cam.zoom + w / 2,
      y: (wy - this.cam.y) * this.cam.zoom + h / 2,
    };
  }

  hasStagedHero() {
    return this.heroes.some((h) => h.state === 'on_stage');
  }

  hitTest(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const w = rect.width;
    const h = rect.height;
    const z = this.cam.zoom;

    // 1. Check heroes front-to-back
    const sortedHeroes = this.heroes
      .slice()
      .sort((a, b) => (b.gx + b.gy) - (a.gx + a.gy));
    const heroRx = Math.max(24, 22 * z);
    const heroRy = Math.max(30, 28 * z);
    for (const hero of sortedHeroes) {
      const iso = gridToIso(hero.gx, hero.gy);
      const sp = this.worldToScreen(iso.x, iso.y - hero.stageLift, w, h);
      const dx = (sx - sp.x) / heroRx;
      const dy = (sy - (sp.y - 14 * z)) / heroRy;
      if (dx * dx + dy * dy <= 1) {
        return {
          type: 'hero',
          classId: hero.cls.id,
          hero,
          saveSummary: this.getSaveSummaryFor(hero.cls.id),
        };
      }
    }

    // 1b. Check Town Archway departure gate
    {
      const iso = gridToIso(ARCHWAY_POS.gx, ARCHWAY_POS.gy);
      const sp = this.worldToScreen(iso.x, iso.y, w, h);
      const rx = Math.max(28, 28 * z);
      const ry = Math.max(32, 32 * z);
      const dx = (sx - sp.x) / rx;
      const dy = (sy - (sp.y - 24 * z)) / ry;
      if (dx * dx + dy * dy <= 1) {
        const staged = this.getStagedHero();
        return {
          type: 'archway',
          canEnter: Boolean(staged),
          classId: staged?.cls.id || null,
          className: staged?.cls.name || null,
          saveSummary: staged ? this.getSaveSummaryFor(staged.cls.id) : null,
        };
      }
    }

    // 2. Check graveyard signpost
    {
      const iso = gridToIso(SIGNPOST_POS.gx, SIGNPOST_POS.gy);
      const sp = this.worldToScreen(iso.x, iso.y, w, h);
      const rx = Math.max(24, 24 * z);
      const ry = Math.max(22, 20 * z);
      const dx = (sx - sp.x) / rx;
      const dy = (sy - (sp.y - 8 * z)) / ry;
      if (dx * dx + dy * dy <= 1) {
        return { type: 'graveyard', isSignpost: true, plotIndex: -1, entry: null };
      }
    }

    // 3. Check 6 graveyard plots front-to-back
    const plotOrder = GRAVEYARD_PLOTS
      .map((p, idx) => ({ p, idx }))
      .sort((a, b) => (b.p.gx + b.p.gy) - (a.p.gx + a.p.gy));
    const plotRx = Math.max(24, 24 * z);
    const plotRy = Math.max(18, 16 * z);
    for (const { p, idx } of plotOrder) {
      const entry = this.plotEntries[idx] || null;
      if (!entry) continue;
      const iso = gridToIso(p.gx, p.gy);
      const sp = this.worldToScreen(iso.x, iso.y, w, h);
      const cyOff = entry.won ? 16 * z : 8 * z;
      const ry = entry.won ? Math.max(24, 24 * z) : plotRy;
      const dx = (sx - sp.x) / plotRx;
      const dy = (sy - (sp.y - cyOff)) / ry;
      if (dx * dx + dy * dy <= 1) {
        return { type: 'graveyard', isSignpost: false, plotIndex: idx, entry };
      }
    }

    // 4. Check stage tile
    {
      const iso = gridToIso(STAGE_POS.gx, STAGE_POS.gy);
      const sp = this.worldToScreen(iso.x, iso.y, w, h);
      const rx = Math.max(30, 32 * z);
      const ry = Math.max(18, 18 * z);
      const dx = (sx - sp.x) / rx;
      const dy = (sy - (sp.y - 6 * z)) / ry;
      if (dx * dx + dy * dy <= 1) {
        return { type: 'stage' };
      }
    }

    return null;
  }

  handlePointerMove(clientX, clientY) {
    if (this.isLaunching) {
      this.hovered = null;
      return null;
    }
    this.hovered = this.hitTest(clientX, clientY);
    return this.hovered;
  }

  handleClick(clientX, clientY) {
    if (this.isLaunching) return null;
    return this.hitTest(clientX, clientY);
  }

  drawHeroLabel(ctx, x, y, name, selected, hovered, hasSave = false) {
    ctx.save();
    ctx.font = selected || hovered
      ? 'bold 9.5px "Segoe UI", system-ui, sans-serif'
      : '600 9px "Segoe UI", system-ui, sans-serif';
    const iconSize = 8.5;
    const gap = 3.5;
    const textW = ctx.measureText(name).width;
    const contentW = hasSave ? iconSize + gap + textW : textW;
    const w = contentW + 10;
    ctx.fillStyle = selected
      ? 'rgba(180, 83, 9, 0.88)'
      : hovered
        ? 'rgba(30, 41, 59, 0.92)'
        : 'rgba(11, 17, 30, 0.72)';
    ctx.strokeStyle = selected
      ? 'rgba(250, 204, 21, 0.9)'
      : hovered
        ? 'rgba(250, 204, 21, 0.65)'
        : hasSave
          ? 'rgba(56, 189, 248, 0.6)'
          : 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y, w, 13, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = selected ? '#fef08a' : hovered ? '#fef3c7' : '#cbd5e1';
    ctx.textBaseline = 'middle';
    if (hasSave) {
      const startX = x - contentW / 2;
      drawFloppyIcon(ctx, startX, y + (13 - iconSize) / 2, iconSize);
      ctx.textAlign = 'left';
      ctx.fillText(name, startX + iconSize + gap, y + 6.5);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText(name, x, y + 6.5);
    }
    ctx.restore();
  }

  render() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;

    if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Town atmospheric backdrop
    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, Math.max(w, h) * 0.75);
    bgGrad.addColorStop(0, '#1e3a2f');
    bgGrad.addColorStop(1, '#0c1821');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(this.cam.zoom, this.cam.zoom);
    ctx.translate(-this.cam.x, -this.cam.y);

    // Pass 1: Isometric Town grass & cobblestone plaza floor
    for (let sum = 0; sum <= GRID_W + GRID_H - 2; sum++) {
      const xStart = Math.max(0, sum - (GRID_H - 1));
      const xEnd = Math.min(GRID_W - 1, sum);
      for (let gx = xStart; gx <= xEnd; gx++) {
        const gy = sum - gx;
        const iso = gridToIso(gx, gy);
        const groundType = isGrassTile(gx, gy) ? 0 : 1;
        drawFloorTile(ctx, iso.x, iso.y, gx, gy, 'town', groundType, this.time);
      }
    }

    // Stage dais sits on the floor layer so walking heroes always render cleanly above it
    const hasStagedHero = Boolean(this.selectedClassId);
    const stageHovered = this.hovered?.type === 'stage';
    {
      const iso = gridToIso(STAGE_POS.gx, STAGE_POS.gy);
      drawStageTile(ctx, iso.x, iso.y, {
        hasHero: hasStagedHero,
        hovered: stageHovered,
        time: this.time,
      });
    }

    // Pass 2: Depth-sorted dungeon perimeter walls, archway, graveyard, and heroes
    const drawables = [];

    for (let gx = 0; gx < GRID_W; gx++) {
      for (let gy = 0; gy < GRID_H; gy++) {
        if (!isPerimeterWall(gx, gy)) continue;
        const iso = gridToIso(gx, gy);
        const cutAmt = getWallCutAmt(gx, gy);
        drawables.push({
          depth: gx + gy,
          order: 0,
          draw: () => drawWallTile(ctx, iso.x, iso.y, gx, gy, 'dungeon', this.time, {
            cutAmt,
            alpha: 1,
            dimmed: false,
          }),
        });
      }
    }

    {
      const iso = gridToIso(ARCHWAY_POS.gx, ARCHWAY_POS.gy);
      const archwayHovered = this.hovered?.type === 'archway' && this.hovered.canEnter;
      const archwayMode = !this.selectedClassId
        ? 'idle'
        : (this.getSaveSummaryFor(this.selectedClassId) ? 'continue' : 'new_game');
      drawables.push({
        depth: ARCHWAY_POS.gx + ARCHWAY_POS.gy,
        order: 2,
        draw: () => drawTownArchway(ctx, iso.x, iso.y, this.time, archwayHovered, archwayMode),
      });
    }

    {
      const iso = gridToIso(SIGNPOST_POS.gx, SIGNPOST_POS.gy);
      const hovered = this.hovered?.type === 'graveyard' && this.hovered.isSignpost;
      drawables.push({
        depth: SIGNPOST_POS.gx + SIGNPOST_POS.gy,
        order: 1,
        draw: () => drawGraveyardSignpost(ctx, iso.x, iso.y, hovered),
      });
    }

    for (let i = 0; i < GRAVEYARD_PLOTS.length; i++) {
      const entry = this.plotEntries[i] || null;
      if (!entry) continue;
      const p = GRAVEYARD_PLOTS[i];
      const iso = gridToIso(p.gx, p.gy);
      const hovered = this.hovered?.type === 'graveyard' && !this.hovered.isSignpost && this.hovered.plotIndex === i;
      drawables.push({
        depth: p.gx + p.gy,
        order: 1,
        draw: () => {
          if (entry.won) drawVictoryMonument(ctx, iso.x, iso.y, entry, hovered, i, this.time);
          else drawTombstone(ctx, iso.x, iso.y, entry, hovered, i);
        },
      });
    }

    for (const hero of this.heroes) {
      const iso = gridToIso(hero.gx, hero.gy);
      const selected = hero.cls.id === this.selectedClassId;
      const hovered = this.hovered?.type === 'hero' && this.hovered.classId === hero.cls.id;
      const isDeparting = hero.state === 'departing';
      drawables.push({
        depth: hero.gx + hero.gy,
        order: 2,
        draw: () => {
          const hy = iso.y - hero.stageLift;

          // Subtle hover/lineup selection ring on the ground
          if ((hovered || selected) && hero.state === 'idle_lineup') {
            ctx.save();
            ctx.strokeStyle = hovered ? 'rgba(250, 204, 21, 0.8)' : 'rgba(250, 204, 21, 0.45)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(iso.x, hy + 2, 16, 7.5, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          drawHero(ctx, iso.x, hy, {
            classDef: hero.cls,
            walkPhase: hero.walkPhase,
            walkAmt: hero.walkAmt,
            flipX: hero.flipX,
            isBack: hero.isBack,
            attackAmt: hero.attackAmt,
            wieldObj: hero.gear.wieldObj,
            wearObj: hero.gear.wearObj,
            hasShield: hero.gear.hasShield,
            timers: {},
            time: this.time,
            scale: selected && hero.state === 'on_stage' ? 1.06 : 1,
          });

          if (!isDeparting) {
            this.drawHeroLabel(ctx, iso.x, hy + 6, hero.cls.name, selected, hovered, Boolean(this.saveSummaries[hero.cls.id]));
          }
        },
      });
    }

    drawables.sort((a, b) => (a.depth !== b.depth ? a.depth - b.depth : a.order - b.order));
    for (const d of drawables) d.draw();

    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.wx, p.wy, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    if (this.fadeAlpha > 0) {
      ctx.fillStyle = `rgba(7, 11, 20, ${this.fadeAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }
}

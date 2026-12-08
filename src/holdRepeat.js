import { FEATURES } from './features.js';

export const HOLD_INITIAL_DELAY = 0.32;
export const HOLD_REPEAT_INTERVAL = 0.16;
export const HOLD_DRAG_CANCEL_PX = 20;
export const HOLD_TOUCH_SLOP_PX = 10;
export const HOLD_INDICATOR_MIN_TIME = 0.08;
export const HOLD_LOW_HP_RATIO = 0.30;
export const HOLD_HEAVY_HIT_RATIO = 0.25;

export const ATTACK_STOP_EVENT_TYPES = new Set([
  'playerDied',
  'levelChange',
  'playerDebuff',
  'monsterTheft',
  'monsterPsionics',
  'monsterBreath',
  'electricShock',
  'arrowTrap',
  'dartTrap',
  'chestExplosion',
]);

export const WAIT_STOP_EVENT_TYPES = new Set([
  ...ATTACK_STOP_EVENT_TYPES,
  'monsterAttack',
  'playerHurt',
]);

export function captureHoldPreState(game) {
  const wielded = game.wield >= 0 && game.iven ? game.iven[game.wield] : null;
  return {
    level: game.level,
    px: game.px,
    py: game.py,
    hp: game.stats.hp,
    hpMax: game.stats.hpMax,
    playerLevel: game.stats.level,
    wield: game.wield,
    wieldArg: wielded ? wielded.arg : null,
  };
}

export class HoldRepeatController {
  constructor(features = FEATURES) {
    this.features = features;
    this.active = null;
  }

  get isActive() {
    return this.active !== null;
  }

  cancel(pointerId = null) {
    if (pointerId === null || (this.active && this.active.pointerId === pointerId)) {
      this.active = null;
    }
  }

  shouldStopAfterTurn(mode, target, preState, events, game) {
    if (
      game.state !== 'playing' ||
      game.pendingModal ||
      game.pendingPrompt ||
      game.pendingDirection ||
      game.timers?.timeStop > 0
    ) {
      return true;
    }

    if (
      !preState ||
      game.level !== preState.level ||
      game.px !== preState.px ||
      game.py !== preState.py
    ) {
      return true;
    }

    const turnEvents = Array.isArray(events) ? events : [];

    if (mode === 'attack') {
      if (game.currentLevel?.mon?.[target.tileX]?.[target.tileY] !== target.monId) {
        return true;
      }
      if (game.stats.level < preState.playerLevel) {
        return true;
      }
      if (game.wield !== preState.wield) {
        return true;
      }
      if (preState.wieldArg !== null) {
        const currentArg = game.iven?.[preState.wield]?.arg ?? -Infinity;
        if (currentArg < preState.wieldArg) {
          return true;
        }
      }

      const lost = preState.hp - game.stats.hp;
      if (lost > 0) {
        const lowHpThreshold = Math.ceil(game.stats.hpMax * HOLD_LOW_HP_RATIO);
        const heavyHitThreshold = Math.max(1, Math.ceil(game.stats.hpMax * HOLD_HEAVY_HIT_RATIO));
        if (game.stats.hp <= lowHpThreshold || lost >= heavyHitThreshold) {
          return true;
        }
      }

      if (turnEvents.some((ev) => ATTACK_STOP_EVENT_TYPES.has(ev.type))) {
        return true;
      }
      return false;
    }

    if (mode === 'wait') {
      if (game.stats.hp < preState.hp) {
        return true;
      }
      if (turnEvents.some((ev) => WAIT_STOP_EVENT_TYPES.has(ev.type))) {
        return true;
      }
      return false;
    }

    return true;
  }

  startAttack({
    pointerId,
    pointerType = 'mouse',
    clientX = 0,
    clientY = 0,
    tileX,
    tileY,
    dir,
    monId,
    preState,
    events = [],
    game,
    initialDelay = HOLD_INITIAL_DELAY,
    startRepeating = false,
  }) {
    this.cancel();
    if (!this.features.holdRepeatAttack || !monId || dir <= 0) return false;
    if (this.shouldStopAfterTurn('attack', { tileX, tileY, monId }, preState, events, game)) {
      return false;
    }
    this.active = {
      mode: 'attack',
      pointerId,
      pointerType,
      startClientX: clientX,
      startClientY: clientY,
      tileX,
      tileY,
      dir,
      monId,
      level: game.level,
      playerX: game.px,
      playerY: game.py,
      timer: initialDelay,
      elapsed: startRepeating ? HOLD_INITIAL_DELAY : 0,
      repeating: startRepeating,
    };
    return true;
  }

  startWait({
    pointerId,
    pointerType = 'mouse',
    clientX = 0,
    clientY = 0,
    tileX,
    tileY,
    preState,
    events = [],
    game,
    initialDelay = HOLD_INITIAL_DELAY,
    startRepeating = false,
  }) {
    this.cancel();
    if (!this.features.holdRepeatSelfWait) return false;
    if (this.shouldStopAfterTurn('wait', { tileX, tileY }, preState, events, game)) {
      return false;
    }
    this.active = {
      mode: 'wait',
      pointerId,
      pointerType,
      startClientX: clientX,
      startClientY: clientY,
      tileX,
      tileY,
      dir: 0,
      monId: 0,
      level: game.level,
      playerX: game.px,
      playerY: game.py,
      timer: initialDelay,
      elapsed: startRepeating ? HOLD_INITIAL_DELAY : 0,
      repeating: startRepeating,
    };
    return true;
  }

  onPointerMove(pointerId, clientX, clientY, pickedTile) {
    if (!this.active || this.active.pointerId !== pointerId) return;
    const dist = Math.hypot(clientX - this.active.startClientX, clientY - this.active.startClientY);
    if (dist > HOLD_DRAG_CANCEL_PX) {
      this.cancel();
      return;
    }
    if (pickedTile && (pickedTile.x !== this.active.tileX || pickedTile.y !== this.active.tileY)) {
      if (this.active.pointerType !== 'touch' || dist > HOLD_TOUCH_SLOP_PX) {
        this.cancel();
      }
    }
  }

  update(dt, { game, canStep = true, executeTurn }) {
    const active = this.active;
    if (!active) return false;

    if (
      game.state !== 'playing' ||
      game.pendingModal ||
      game.pendingPrompt ||
      game.pendingDirection ||
      game.timers?.timeStop > 0
    ) {
      this.cancel();
      return false;
    }

    if (
      (active.mode === 'attack' && !this.features.holdRepeatAttack) ||
      (active.mode === 'wait' && !this.features.holdRepeatSelfWait)
    ) {
      this.cancel();
      return false;
    }

    if (
      game.level !== active.level ||
      game.px !== active.playerX ||
      game.py !== active.playerY ||
      (active.mode === 'attack' && game.currentLevel?.mon?.[active.tileX]?.[active.tileY] !== active.monId)
    ) {
      this.cancel();
      return false;
    }

    active.elapsed += dt;
    if (!canStep) return false;

    active.timer -= dt;
    if (active.timer > 0) return false;

    const preState = captureHoldPreState(game);
    const events = executeTurn ? (executeTurn(active) || []) : [];
    active.repeating = true;
    active.timer = HOLD_REPEAT_INTERVAL;

    if (this.shouldStopAfterTurn(active.mode, active, preState, events, game)) {
      this.cancel();
    }
    return true;
  }

  getIndicator() {
    if (!this.features.holdRepeatVisualFeedback || !this.active || this.active.elapsed < HOLD_INDICATOR_MIN_TIME) {
      return null;
    }
    const progress = this.active.repeating ? 1 : Math.min(1, this.active.elapsed / HOLD_INITIAL_DELAY);
    return {
      x: this.active.tileX,
      y: this.active.tileY,
      mode: this.active.mode,
      progress,
      repeating: this.active.repeating,
    };
  }
}

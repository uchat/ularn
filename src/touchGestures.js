import { FEATURES } from './features.js';
import { HOLD_INDICATOR_MIN_TIME } from './holdRepeat.js';
import { MAXX, MAXY } from './engine/constants.js';
import { gridToIso, isoToGrid } from './render/isoMath.js';

export const TOUCH_PAN_THRESHOLD_PX = 14;
export const TOUCH_HOLD_DELAY = 0.30;
export const PINCH_MIN_DIST_PX = 10;

/**
 * Clamp camera pan offset in isometric grid space so panning stays within
 * a small margin around the 67×17 Ularn floor.
 */
export function clampPanOffset(anchorX, anchorY, panOffsetX, panOffsetY) {
  const g = isoToGrid(anchorX + panOffsetX, anchorY + panOffsetY);
  const clampedGx = Math.max(-2, Math.min(MAXX + 1, g.x));
  const clampedGy = Math.max(-2, Math.min(MAXY + 1, g.y));
  if (clampedGx === g.x && clampedGy === g.y) {
    return { panOffsetX, panOffsetY };
  }
  const iso = gridToIso(clampedGx, clampedGy);
  return {
    panOffsetX: iso.x - anchorX,
    panOffsetY: iso.y - anchorY,
  };
}

function computePinchPair(pointers, idA, idB) {
  const a = pointers.get(idA);
  const b = pointers.get(idB);
  if (!a || !b) return null;
  return {
    ids: [idA, idB],
    midX: (a.x + b.x) / 2,
    midY: (a.y + b.y) / 2,
    dist: Math.hypot(b.x - a.x, b.y - a.y),
  };
}

/**
 * Separates touch gestures cleanly into tap-on-release, 1-finger map pan,
 * 2-finger pinch-zoom + pan, and press-and-hold repeat without mode conflicts.
 */
export class TouchGestureController {
  constructor(features = FEATURES) {
    this.features = features;
    this.pointers = new Map();
    this.mode = 'idle'; // 'idle' | 'pending' | 'pan' | 'pinch' | 'hold'
    this.pending = null;
    this.panPointerId = null;
    this.pinch = null;
  }

  reset() {
    this.pointers.clear();
    this.mode = 'idle';
    this.pending = null;
    this.panPointerId = null;
    this.pinch = null;
  }

  onPointerDown({ pointerId, clientX, clientY, tile = null, holdCandidate = null }) {
    this.pointers.set(pointerId, { x: clientX, y: clientY });

    if (this.pointers.size === 1) {
      this.mode = 'pending';
      this.panPointerId = null;
      this.pinch = null;
      this.pending = {
        pointerId,
        startX: clientX,
        startY: clientY,
        lastX: clientX,
        lastY: clientY,
        tile,
        holdCandidate,
        elapsed: 0,
      };
      return { type: 'pending' };
    }

    if (this.pointers.size === 2) {
      this.pending = null;
      this.panPointerId = null;
      this.mode = 'pinch';
      const [idA, idB] = this.pointers.keys();
      this.pinch = computePinchPair(this.pointers, idA, idB);
      return { type: 'pinchStart', cancelHold: true };
    }

    return { type: 'ignore', cancelHold: true };
  }

  onPointerMove({ pointerId, clientX, clientY }) {
    if (!this.pointers.has(pointerId)) return null;
    const prev = this.pointers.get(pointerId);
    this.pointers.set(pointerId, { x: clientX, y: clientY });

    if (this.mode === 'pinch' && this.pinch) {
      const [idA, idB] = this.pinch.ids;
      const a = this.pointers.get(idA);
      const b = this.pointers.get(idB);
      if (!a || !b) return null;

      const newMidX = (a.x + b.x) / 2;
      const newMidY = (a.y + b.y) / 2;
      const newDist = Math.hypot(b.x - a.x, b.y - a.y);
      const zoomScale =
        this.pinch.dist >= PINCH_MIN_DIST_PX && newDist >= PINCH_MIN_DIST_PX
          ? newDist / this.pinch.dist
          : 1;

      const prevMidX = this.pinch.midX;
      const prevMidY = this.pinch.midY;
      this.pinch.midX = newMidX;
      this.pinch.midY = newMidY;
      this.pinch.dist = newDist;

      return {
        type: 'pinchMove',
        prevMidX,
        prevMidY,
        midX: newMidX,
        midY: newMidY,
        zoomScale,
      };
    }

    if (this.mode === 'pending' && this.pending && this.pending.pointerId === pointerId) {
      const dist = Math.hypot(clientX - this.pending.startX, clientY - this.pending.startY);
      if (dist >= TOUCH_PAN_THRESHOLD_PX) {
        const dx = clientX - this.pending.startX;
        const dy = clientY - this.pending.startY;
        this.mode = 'pan';
        this.panPointerId = pointerId;
        this.pending = null;
        return { type: 'panMove', dx, dy, startedPan: true };
      }
      this.pending.lastX = clientX;
      this.pending.lastY = clientY;
      return null;
    }

    if (this.mode === 'pan' && this.panPointerId === pointerId) {
      return {
        type: 'panMove',
        dx: clientX - prev.x,
        dy: clientY - prev.y,
        startedPan: false,
      };
    }

    if (this.mode === 'hold') {
      return { type: 'holdMove', pointerId, clientX, clientY };
    }

    return null;
  }

  onPointerUp(pointerId, { cancelled = false } = {}) {
    if (!this.pointers.has(pointerId)) return null;
    this.pointers.delete(pointerId);

    if (this.mode === 'pinch') {
      if (this.pointers.size >= 2) {
        const [idA, idB] = this.pointers.keys();
        this.pinch = computePinchPair(this.pointers, idA, idB);
        return { type: 'pinchReanchor' };
      }
      if (this.pointers.size === 1) {
        this.mode = 'pan';
        this.panPointerId = this.pointers.keys().next().value;
        this.pinch = null;
        return { type: 'panResume' };
      }
      this.reset();
      return { type: 'end' };
    }

    if (this.mode === 'pending' && this.pending && this.pending.pointerId === pointerId) {
      const p = this.pending;
      this.reset();
      if (cancelled) return { type: 'cancel' };
      return {
        type: 'tap',
        pointerId,
        clientX: p.lastX,
        clientY: p.lastY,
        tile: p.tile,
      };
    }

    if (this.mode === 'hold') {
      if (this.pointers.size === 0) this.reset();
      return { type: 'holdEnd', pointerId };
    }

    if (this.mode === 'pan') {
      if (this.pointers.size === 0) {
        this.reset();
      } else if (this.panPointerId === pointerId) {
        this.panPointerId = this.pointers.keys().next().value;
      }
      return { type: 'end' };
    }

    if (this.pointers.size === 0) this.reset();
    return null;
  }

  update(dt, { canTriggerHold = true, isHoldStillValid = null } = {}) {
    if (this.mode !== 'pending' || !this.pending || !this.pending.holdCandidate) {
      return null;
    }
    if (!canTriggerHold) return null;

    if (isHoldStillValid && !isHoldStillValid(this.pending.holdCandidate)) {
      this.pending.holdCandidate = null;
      return null;
    }

    this.pending.elapsed += dt;
    if (this.pending.elapsed >= TOUCH_HOLD_DELAY) {
      const p = this.pending;
      this.mode = 'hold';
      this.pending = null;
      return {
        type: 'holdTrigger',
        pointerId: p.pointerId,
        clientX: p.lastX,
        clientY: p.lastY,
        tile: p.tile,
        holdCandidate: p.holdCandidate,
      };
    }

    return null;
  }

  getPendingIndicator() {
    if (
      !this.features.holdRepeatVisualFeedback ||
      this.mode !== 'pending' ||
      !this.pending ||
      !this.pending.holdCandidate ||
      this.pending.elapsed < HOLD_INDICATOR_MIN_TIME
    ) {
      return null;
    }
    return {
      x: this.pending.holdCandidate.tileX,
      y: this.pending.holdCandidate.tileY,
      mode: this.pending.holdCandidate.mode,
      progress: Math.min(1, this.pending.elapsed / TOUCH_HOLD_DELAY),
      repeating: false,
    };
  }
}

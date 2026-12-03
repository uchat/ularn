// 2:1 Isometric projection & picking helpers

export const TILE_W = 64;
export const TILE_H = 32;
export const HALF_W = TILE_W / 2;
export const HALF_H = TILE_H / 2;
export const WALL_H = 28;

/**
 * Convert grid coordinates (gx, gy) to isometric world space (wx, wy).
 * Returns the CENTER of the diamond tile top face.
 */
export function gridToIso(gx, gy) {
  return {
    x: (gx - gy) * HALF_W,
    y: (gx + gy) * HALF_H,
  };
}

/**
 * Convert isometric world coordinates (wx, wy) back to fractional grid coords.
 */
export function isoToGrid(wx, wy) {
  const gx = (wx / HALF_W + wy / HALF_H) / 2;
  const gy = (wy / HALF_H - wx / HALF_W) / 2;
  return { x: gx, y: gy };
}

/**
 * Convert screen pixel coordinates to integer tile (gx, gy) given camera & canvas size.
 */
export function screenToTile(sx, sy, cam, canvasW, canvasH) {
  const wx = (sx - canvasW / 2) / cam.zoom + cam.x;
  const wy = (sy - canvasH / 2) / cam.zoom + cam.y;
  const g = isoToGrid(wx, wy);
  return {
    x: Math.round(g.x),
    y: Math.round(g.y),
  };
}

/**
 * Compute screen orientation flags from a grid delta (dx, dy) in isometric view.
 * In iso: +x goes down-right, +y goes down-left.
 * So screenDX = dx - dy, screenDY = dx + dy.
 */
export function deltaToFacing(dx, dy) {
  const sdx = dx - dy;
  const sdy = dx + dy;
  return {
    flipX: sdx < 0,
    isBack: sdy < 0,
    angle: Math.atan2(sdy * 0.5, sdx),
  };
}

/**
 * Convert a screen-space direction (e.g. from WASD or arrows) or direct delta
 * into Ularn's DIR_OFF index (1..8).
 */
export function deltaToDirIndex(dx, dy) {
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  if (sx === 0 && sy === 1) return 1;  // S
  if (sx === 1 && sy === 0) return 2;  // E
  if (sx === 0 && sy === -1) return 3; // N
  if (sx === -1 && sy === 0) return 4; // W
  if (sx === 1 && sy === -1) return 5; // NE
  if (sx === -1 && sy === -1) return 6;// NW
  if (sx === 1 && sy === 1) return 7;  // SE
  if (sx === -1 && sy === 1) return 8; // SW
  return 0;
}

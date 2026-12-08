import { MAXX, MAXY, OBJ } from './constants.js';

// 8-way A* pathfinder for click-to-walk on the isometric grid.
export function findPath(levelData, sx, sy, gx, gy, allowWalkThroughWalls = false, allowGoalOccupied = true, isMonsterBlocking = null) {
  if (sx === gx && sy === gy) return [];
  if (gx < 0 || gx >= MAXX || gy < 0 || gy >= MAXY) return null;

  const isPassable = (x, y) => {
    if (x < 0 || x >= MAXX || y < 0 || y >= MAXY) return false;
    if (x === gx && y === gy && allowGoalOccupied) {
      const it = levelData.item[x][y];
      if (it === OBJ.OWALL && !allowWalkThroughWalls) return false;
      return true;
    }
    const it = levelData.item[x][y];
    if (it === OBJ.OWALL && !allowWalkThroughWalls) return false;
    if (it === OBJ.OCLOSEDDOOR && !(x === gx && y === gy)) return false;
    const monId = levelData.mon[x][y];
    if (monId && !(x === gx && y === gy)) {
      if (!isMonsterBlocking || isMonsterBlocking(x, y, monId)) return false;
    }
    // Don't auto-path through unseen tiles in dungeon except adjacent to known
    if (!levelData.know[x][y] && !(x === gx && y === gy)) return false;
    return true;
  };

  if (!isPassable(gx, gy)) return null;

  const key = (x, y) => y * MAXX + x;
  const open = new Map();
  const closed = new Set();
  const cameFrom = new Map();
  const gScore = new Map();

  const startK = key(sx, sy);
  const goalK = key(gx, gy);
  const h = (x, y) => Math.max(Math.abs(x - gx), Math.abs(y - gy));

  gScore.set(startK, 0);
  open.set(startK, { x: sx, y: sy, f: h(sx, sy) });

  const dirs = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1],
  ];

  let iterations = 0;
  while (open.size > 0 && iterations++ < 2500) {
    let bestK = null;
    let bestNode = null;
    for (const [k, node] of open) {
      if (!bestNode || node.f < bestNode.f) {
        bestK = k;
        bestNode = node;
      }
    }
    if (bestK === goalK) {
      const path = [];
      let cur = goalK;
      while (cur !== startK) {
        const cx = cur % MAXX;
        const cy = (cur - cx) / MAXX;
        path.push({ x: cx, y: cy });
        cur = cameFrom.get(cur);
      }
      path.reverse();
      return path;
    }

    open.delete(bestK);
    closed.add(bestK);
    const curG = gScore.get(bestK);

    for (const [dx, dy] of dirs) {
      const nx = bestNode.x + dx;
      const ny = bestNode.y + dy;
      if (!isPassable(nx, ny)) continue;
      const nk = key(nx, ny);
      if (closed.has(nk)) continue;

      const stepCost = (dx !== 0 && dy !== 0) ? 1.05 : 1.0;
      const tentG = curG + stepCost;
      if (!gScore.has(nk) || tentG < gScore.get(nk)) {
        cameFrom.set(nk, bestK);
        gScore.set(nk, tentG);
        open.set(nk, { x: nx, y: ny, f: tentG + h(nx, ny) });
      }
    }
  }
  return null;
}

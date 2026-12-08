import {
  MAXX, MAXY, DBOTTOM, VBOTTOM, OBJ, MONSTERS, MON_ID, MONST_LEVEL,
  SCROLL_PROB, POTION_PROB, NLPTS, NCH, NPLT, NDGG, NSW, DIR_OFF,
  TOWN_FOUNTAIN_MAX_USES,
} from './constants.js';
import { CANNED_MAPS } from './ularnData.js';

export function rnd(n) {
  if (n <= 1) return 1;
  return Math.floor(Math.random() * n) + 1;
}

export function rund(n) {
  if (n <= 0) return 0;
  return Math.floor(Math.random() * n);
}

export function createGrid(fill = 0) {
  const g = new Array(MAXX);
  for (let x = 0; x < MAXX; x++) {
    g[x] = new Array(MAXY).fill(fill);
  }
  return g;
}

export function createEmptyLevel(lev) {
  const stolen = new Array(MAXX);
  for (let x = 0; x < MAXX; x++) {
    stolen[x] = new Array(MAXY);
    for (let y = 0; y < MAXY; y++) stolen[x][y] = [];
  }
  return {
    level: lev,
    item: createGrid(0),
    iarg: createGrid(0),
    know: createGrid(0),
    mon: createGrid(0),
    hitp: createGrid(0),
    stealth: createGrid(0),
    moved: createGrid(0),
    stolen,
    spheres: [],
    // Town decorative paths / ground variant
    ground: createGrid(0),
  };
}

export function newScroll() {
  return SCROLL_PROB[rund(SCROLL_PROB.length)];
}

export function newPotion() {
  return POTION_PROB[rund(POTION_PROB.length)];
}

export function newLeather(hard) {
  return NLPTS[rund(hard ? 10 : 13)];
}

export function newChain() {
  return NCH[rund(11)];
}

export function newPlate(hard) {
  return NPLT[rund(hard ? 3 : 11)];
}

export function newDagger() {
  return NDGG[rund(13)];
}

export function newSword(hard) {
  return NSW[rund(hard ? 6 : 14)];
}

export function makeMonst(lev, genocidedSet) {
  const clamped = Math.max(1, Math.min(12, lev));
  let tmp = MON_ID.WATERLORD;
  let guard = 0;
  if (clamped < 5) {
    while (tmp === MON_ID.WATERLORD && guard++ < 50) {
      tmp = rnd(MONST_LEVEL[clamped - 1] || 1);
    }
  } else {
    while (tmp === MON_ID.WATERLORD && guard++ < 50) {
      const span = Math.max(1, MONST_LEVEL[clamped - 1] - MONST_LEVEL[clamped - 4]);
      tmp = rnd(span) + MONST_LEVEL[clamped - 4];
    }
  }
  while (genocidedSet.has(tmp) && tmp < 57) tmp++;
  if (lev <= DBOTTOM && rnd(100) < 10 && !genocidedSet.has(MON_ID.LEMMING)) {
    tmp = MON_ID.LEMMING;
  }
  return tmp;
}

const NOBJ_TAB = [
  0, OBJ.OSCROLL, OBJ.OSCROLL, OBJ.OSCROLL, OBJ.OSCROLL,
  OBJ.OPOTION, OBJ.OPOTION, OBJ.OPOTION, OBJ.OPOTION,
  OBJ.OGOLDPILE, OBJ.OGOLDPILE, OBJ.OGOLDPILE, OBJ.OGOLDPILE,
  OBJ.OBOOK, OBJ.OBOOK, OBJ.OBOOK, OBJ.OBOOK,
  OBJ.ODAGGER, OBJ.ODAGGER, OBJ.ODAGGER,
  OBJ.OLEATHER, OBJ.OLEATHER, OBJ.OLEATHER,
  OBJ.OREGENRING, OBJ.OPROTRING, OBJ.OENERGYRING, OBJ.ODEXRING, OBJ.OSTRRING,
  OBJ.OSPEAR, OBJ.OBELT, OBJ.ORING, OBJ.OSTUDLEATHER, OBJ.OSHIELD, OBJ.OFLAIL, OBJ.OCHAIN,
  OBJ.O2SWORD, OBJ.OPLATE, OBJ.OLONGSWORD,
];

export function newObject(lev, hard) {
  if (lev < 0 || lev > VBOTTOM + 1) return { obj: 0, arg: 0 };
  let maxIdx = 32;
  if (lev > 6) maxIdx = 37;
  else if (lev > 4) maxIdx = 35;

  const idx = rnd(maxIdx);
  const obj = NOBJ_TAB[idx];
  let arg = 0;
  switch (idx) {
    case 1: case 2: case 3: case 4: arg = newScroll(); break;
    case 5: case 6: case 7: case 8: arg = newPotion(); break;
    case 9: case 10: case 11: case 12: arg = rnd((lev + 1) * 10) + lev * 10 + 10; break;
    case 13: case 14: case 15: case 16: arg = lev; break;
    case 17: case 18: case 19: arg = newDagger(); if (arg === 0) return { obj: 0, arg: 0 }; break;
    case 20: case 21: case 22: arg = newLeather(hard); if (arg === 0) return { obj: 0, arg: 0 }; break;
    case 23: case 32: case 35: arg = rund(Math.floor(lev / 3) + 1); break;
    case 24: arg = rnd(Math.floor(lev / 4) + 1); break;
    case 25: arg = rund(Math.floor(lev / 4) + 1); break;
    case 26: arg = rnd(Math.floor(lev / 4) + 1); break;
    case 27: arg = rnd(Math.floor(lev / 2) + 1); break;
    case 28: arg = rund(Math.floor(lev / 3) + 1); if (arg === 0) return { obj: 0, arg: 0 }; break;
    case 29: case 31: arg = rund(Math.floor(lev / 2) + 1); if (arg === 0) return { obj: 0, arg: 0 }; break;
    case 30: case 33: arg = rund(Math.floor(lev / 2) + 1); break;
    case 34: arg = newChain(); break;
    case 36: arg = newPlate(hard); break;
    case 37: arg = newSword(hard); break;
  }
  return { obj, arg };
}

function eat(data, sx, sy) {
  // Iterative stack version of Ularn's recursive eat() to avoid stack depth issues
  const stack = [{ x: sx, y: sy, dir: rnd(4), tries: 2 }];
  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    if (top.tries <= 0) {
      stack.pop();
      continue;
    }
    const dir = top.dir;
    top.dir++;
    if (top.dir > 4) {
      top.dir = 1;
      top.tries--;
    }
    const { x, y } = top;
    if (dir === 1 && x > 2 && data.item[x - 1][y] === OBJ.OWALL && data.item[x - 2][y] === OBJ.OWALL) {
      data.item[x - 1][y] = 0;
      data.item[x - 2][y] = 0;
      stack.push({ x: x - 2, y, dir: rnd(4), tries: 2 });
    } else if (dir === 2 && x < MAXX - 3 && data.item[x + 1][y] === OBJ.OWALL && data.item[x + 2][y] === OBJ.OWALL) {
      data.item[x + 1][y] = 0;
      data.item[x + 2][y] = 0;
      stack.push({ x: x + 2, y, dir: rnd(4), tries: 2 });
    } else if (dir === 3 && y > 2 && data.item[x][y - 1] === OBJ.OWALL && data.item[x][y - 2] === OBJ.OWALL) {
      data.item[x][y - 1] = 0;
      data.item[x][y - 2] = 0;
      stack.push({ x, y: y - 2, dir: rnd(4), tries: 2 });
    } else if (dir === 4 && y < MAXY - 3 && data.item[x][y + 1] === OBJ.OWALL && data.item[x][y + 2] === OBJ.OWALL) {
      data.item[x][y + 1] = 0;
      data.item[x][y + 2] = 0;
      stack.push({ x, y: y + 2, dir: rnd(4), tries: 2 });
    }
  }
}

export function fillRoom(data, what, arg = 0) {
  let x = rnd(MAXX - 2);
  let y = rnd(MAXY - 2);
  let tries = 0;
  while (data.item[x][y] !== 0 && tries++ < 4000) {
    x += rnd(3) - 2;
    y += rnd(3) - 2;
    if (x > MAXX - 2) x = 1;
    if (x < 1) x = MAXX - 2;
    if (y > MAXY - 2) y = 1;
    if (y < 1) y = MAXY - 2;
  }
  if (data.item[x][y] === 0) {
    data.item[x][y] = what;
    data.iarg[x][y] = arg;
  }
  return { x, y };
}

function fillMRoom(data, n, what, arg = 0) {
  for (let i = 0; i < n; i++) fillRoom(data, what, arg);
}

function fRoom(data, n, what, arg = 0) {
  if (rnd(151) < n) fillRoom(data, what, arg);
}

export function fillMonst(data, what, px = -1, py = -1) {
  for (let tries = 20; tries > 0; tries--) {
    const x = rnd(MAXX - 2);
    const y = rnd(MAXY - 2);
    if (data.item[x][y] === 0 && data.mon[x][y] === 0 && (x !== px || y !== py)) {
      data.mon[x][y] = what;
      data.know[x][y] = 0;
      data.hitp[x][y] = MONSTERS[what].hp;
      return { x, y };
    }
  }
  return null;
}

function placeNear(data, cx, cy, obj, arg) {
  for (let i = 0, k = rnd(8); i < 8; i++, k = (k % 8) + 1) {
    const nx = cx + DIR_OFF[k][0];
    const ny = cy + DIR_OFF[k][1];
    if (nx > 0 && nx < MAXX - 1 && ny > 0 && ny < MAXY - 1 && data.item[nx][ny] === 0) {
      data.item[nx][ny] = obj;
      data.iarg[nx][ny] = arg;
      return;
    }
  }
}

function placeMonNear(data, cx, cy, monId) {
  for (let i = 0, k = rnd(8); i < 8; i++, k = (k % 8) + 1) {
    const nx = cx + DIR_OFF[k][0];
    const ny = cy + DIR_OFF[k][1];
    if (
      nx > 0 && nx < MAXX - 1 && ny > 0 && ny < MAXY - 1 &&
      data.item[nx][ny] !== OBJ.OWALL && data.item[nx][ny] !== OBJ.OCLOSEDDOOR &&
      data.mon[nx][ny] === 0
    ) {
      data.mon[nx][ny] = monId;
      data.hitp[nx][ny] = MONSTERS[monId].hp;
      return;
    }
  }
}

function troom(data, lv, xsize, ysize, tx, ty, glyph, hard, genocided) {
  const x0 = Math.max(2, Math.min(MAXX - xsize - 2, tx));
  const y0 = Math.max(2, Math.min(MAXY - ysize - 2, ty));
  for (let y = y0 - 1; y <= y0 + ysize; y++) {
    for (let x = x0 - 1; x <= x0 + xsize; x++) {
      data.item[x][y] = 0;
    }
  }
  for (let y = y0; y < y0 + ysize; y++) {
    for (let x = x0; x < x0 + xsize; x++) {
      data.item[x][y] = OBJ.OWALL;
      data.mon[x][y] = 0;
    }
  }
  for (let y = y0 + 1; y < y0 + ysize - 1; y++) {
    for (let x = x0 + 1; x < x0 + xsize - 1; x++) {
      data.item[x][y] = 0;
    }
  }
  if (rnd(2) === 1) {
    const dx = x0 + 1 + rund(Math.max(1, xsize - 2));
    const dy = y0 + (ysize - 1) * rund(2);
    data.item[dx][dy] = OBJ.OCLOSEDDOOR;
    data.iarg[dx][dy] = glyph;
  } else {
    const dx = x0 + (xsize - 1) * rund(2);
    const dy = y0 + 1 + rund(Math.max(1, ysize - 2));
    data.item[dx][dy] = OBJ.OCLOSEDDOOR;
    data.iarg[dx][dy] = glyph;
  }

  const cy = y0 + (ysize >> 1);
  for (let cx = x0 + 1; cx <= x0 + xsize - 2; cx += 2) {
    const count = rnd(hard < 3 ? 6 : 4);
    for (let i = 0; i <= count; i++) {
      const { obj, arg } = newObject(lv + 2, hard);
      if (obj) placeNear(data, cx, cy, obj, arg);
      placeMonNear(data, cx, cy, makeMonst(lv + (hard < 3 ? 2 : 4), genocided));
    }
  }
}

function buildTownLevel(data, flags) {
  // Scenic village plaza with cobblestone roads and all 8 iconic Ularn Town buildings
  for (let y = 0; y < MAXY; y++) {
    for (let x = 0; x < MAXX; x++) {
      data.item[x][y] = 0;
      data.know[x][y] = 1;
      // 0 = meadow grass, 1 = cobblestone road/plaza, 2 = stone border
      data.ground[x][y] = 0;
    }
  }

  // Main cobblestone avenue & central town square
  for (let x = 8; x <= 58; x++) {
    data.ground[x][8] = 1;
    data.ground[x][9] = 1;
  }
  for (let y = 3; y <= 14; y++) {
    data.ground[20][y] = 1;
    data.ground[33][y] = 1;
    data.ground[46][y] = 1;
  }
  for (let x = 28; x <= 38; x++) {
    for (let y = 6; y <= 11; y++) {
      data.ground[x][y] = 1;
    }
  }

  // Place all 8 authentic Town landmarks with clear spacing for isometric readability
  const landmarks = [
    { obj: OBJ.OHOME,      x: 20, y: 5 },
    { obj: OBJ.ODNDSTORE,  x: 27, y: 5 },
    { obj: OBJ.OBANK,      x: 39, y: 5 },
    { obj: OBJ.OSCHOOL,    x: 46, y: 5 },
    { obj: OBJ.OENTRANCE,  x: 33, y: 12 },
    { obj: OBJ.OTRADEPOST, x: 20, y: 12 },
    { obj: OBJ.OLRS,       x: 46, y: 12 },
    { obj: OBJ.OVOLDOWN,   x: 54, y: 8 },
  ];

  for (const lm of landmarks) {
    data.item[lm.x][lm.y] = lm.obj;
    data.iarg[lm.x][lm.y] = 0;
    // Paving pad around each building
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = lm.x + dx;
        const ny = lm.y + dy;
        if (nx >= 0 && nx < MAXX && ny >= 0 && ny < MAXY) {
          data.ground[nx][ny] = 1;
        }
      }
    }
  }

  // Decorative village fountain in the town square center
  data.item[33][8] = (flags?.townFountainUses || 0) >= TOWN_FOUNTAIN_MAX_USES
    ? OBJ.ODEADFOUNTAIN
    : OBJ.OFOUNTAIN;
}

function loadCannedLevel(data, lev, hard, genocided) {
  if (CANNED_MAPS.length === 0) return false;
  if (lev !== DBOTTOM && lev !== VBOTTOM && rnd(100) < 50) {
    return false;
  }
  const map = CANNED_MAPS[rund(CANNED_MAPS.length)];
  for (let y = 0; y < MAXY; y++) {
    const row = map[y];
    for (let x = 0; x < MAXX; x++) {
      const ch = row[x];
      let it = 0, arg = 0, mit = 0, mhp = 0;
      switch (ch) {
        case '#':
          it = OBJ.OWALL;
          break;
        case 'D':
          it = OBJ.OCLOSEDDOOR;
          arg = rnd(30);
          break;
        case '~':
          if (lev === DBOTTOM) {
            it = OBJ.OLARNEYE;
            mit = MON_ID.DEMONPRINCE;
            mhp = MONSTERS[mit].hp;
          }
          break;
        case '!':
          if (lev === VBOTTOM) {
            it = OBJ.OPOTION;
            arg = 21; // Cure Dianthroritis!
            mit = MON_ID.LUCIFER;
            mhp = MONSTERS[mit].hp;
          }
          break;
        case '.':
          if (lev > DBOTTOM - 5) {
            mit = makeMonst(lev + 1, genocided);
            mhp = MONSTERS[mit].hp;
          }
          break;
        case '-': {
          const res = newObject(lev + 1, hard);
          it = res.obj;
          arg = res.arg;
          break;
        }
      }
      data.item[x][y] = it;
      data.iarg[x][y] = arg;
      data.mon[x][y] = mit;
      data.hitp[x][y] = mhp;
    }
  }
  // Ensure level 1 exit is clear if canned map was chosen
  if (lev === 1) {
    data.item[33][MAXY - 1] = 0;
    data.item[33][MAXY - 2] = 0;
  }
  return true;
}

export function generateLevel(lev, flags, hard, genocided, wizard = false) {
  const data = createEmptyLevel(lev);

  if (lev === 0) {
    buildTownLevel(data, flags);
    return data;
  }

  // Build maze (canned or carved)
  const usedCanned = loadCannedLevel(data, lev, hard, genocided);
  if (!usedCanned) {
    for (let y = 0; y < MAXY; y++) {
      for (let x = 0; x < MAXX; x++) data.item[x][y] = OBJ.OWALL;
    }
    eat(data, 1, 1);

    if (lev === 1) {
      data.item[33][MAXY - 1] = 0;
      data.item[33][MAXY - 2] = 0;
    }

    if (lev !== DBOTTOM && lev !== VBOTTOM) {
      const roomCount = rnd(3) + 3;
      for (let r = 0; r < roomCount; r++) {
        const my = rnd(11) + 2;
        const myl = Math.max(1, my - rnd(2));
        const myh = Math.min(MAXY - 1, my + rnd(2));
        let mxl, mxh, z = 0;
        if (lev <= DBOTTOM) {
          const mx = rnd(44) + 5;
          mxl = Math.max(1, mx - rnd(4));
          mxh = Math.min(MAXX - 1, mx + rnd(12) + 3);
        } else {
          const mx = rnd(60) + 3;
          mxl = Math.max(1, mx - rnd(2));
          mxh = Math.min(MAXX - 1, mx + rnd(2));
          z = makeMonst(lev, genocided);
        }
        for (let x = mxl; x < mxh; x++) {
          for (let y = myl; y < myh; y++) {
            data.item[x][y] = 0;
            if (z) {
              data.mon[x][y] = z;
              data.hitp[x][y] = MONSTERS[z].hp;
            }
          }
        }
      }
      // Horizontal corridor across the level
      const my = rnd(MAXY - 2);
      for (let x = 1; x < MAXX - 1; x++) data.item[x][my] = 0;
    }

    if (lev > 4) {
      for (let tx = 1 + rnd(10); tx < MAXX - 10; tx += 10) {
        if (lev === DBOTTOM || lev === VBOTTOM || rnd(10) <= 2) {
          const xsize = rnd(6) + 3;
          const ysize = rnd(3) + 3;
          const ty = rnd(MAXY - 9) + 1;
          troom(data, lev, xsize, ysize, tx, ty, rnd(9), hard, genocided);
        }
      }
    }
  }

  // Place fixed & random objects (makeobject)
  if (lev === DBOTTOM + 1) fillRoom(data, OBJ.OVOLUP, 0);
  if (lev > 0 && lev !== DBOTTOM && lev < VBOTTOM - 2) fillRoom(data, OBJ.OSTAIRSDOWN, 0);
  if (lev > 1 && lev !== DBOTTOM) fillRoom(data, OBJ.OSTAIRSUP, 0);

  if (lev > 3 && lev !== DBOTTOM + 1 && lev !== VBOTTOM && lev !== DBOTTOM && !flags.ELVUP && rnd(100) > 85) {
    fillRoom(data, OBJ.OELEVATORUP, 0);
    flags.ELVUP = 1;
  }
  if (lev > 0 && (lev <= DBOTTOM - 5 || lev === DBOTTOM || lev === VBOTTOM) && !flags.ELVDOWN && rnd(100) > 85) {
    fillRoom(data, OBJ.OELEVATORDOWN, 0);
    flags.ELVDOWN = 1;
  }

  fillMRoom(data, rund(3), OBJ.OBOOK, lev);
  fillMRoom(data, rund(3), OBJ.OCOOKIE, 0);
  fillMRoom(data, rund(3), OBJ.OALTAR, 0);
  fillMRoom(data, rund(3), OBJ.OSTATUE, 0);
  fillMRoom(data, rund(3), OBJ.OFOUNTAIN, 0);
  fillMRoom(data, rund(2), OBJ.OTHRONE, 0);
  fillMRoom(data, rund(2), OBJ.OMIRROR, 0);

  if (lev >= VBOTTOM - 2) fillRoom(data, OBJ.OPIT, 0);
  fillMRoom(data, rund(3), OBJ.OPIT, 0);
  if (lev >= VBOTTOM - 2) fillRoom(data, OBJ.OIVTRAPDOOR, 0);
  fillMRoom(data, rund(2), OBJ.OIVTRAPDOOR, 0);
  fillMRoom(data, rund(2), OBJ.OTRAPARROWIV, 0);
  fillMRoom(data, Math.max(0, rnd(3) - 2), OBJ.OIVTELETRAP, 0);
  fillMRoom(data, Math.max(0, rnd(3) - 2), OBJ.OIVDARTRAP, 0);

  fillMRoom(data, lev === 1 ? 1 : rund(2), OBJ.OCHEST, lev);

  if (lev <= DBOTTOM) {
    fillMRoom(data, rund(2), OBJ.ODIAMOND, rnd(10 * lev + 1) + 10);
    fillMRoom(data, rund(2), OBJ.ORUBY, rnd(6 * lev + 1) + 6);
    fillMRoom(data, rund(2), OBJ.OEMERALD, rnd(4 * lev + 1) + 4);
    fillMRoom(data, rund(2), OBJ.OSAPPHIRE, rnd(3 * lev + 1) + 2);
  }

  for (let i = 0; i < rnd(4) + 3; i++) fillRoom(data, OBJ.OPOTION, newPotion());
  for (let i = 0; i < rnd(5) + 3; i++) fillRoom(data, OBJ.OSCROLL, newScroll());
  for (let i = 0; i < rnd(12) + 11; i++) fillRoom(data, OBJ.OGOLDPILE, 12 * rnd(lev + 1) + (lev << 3) + 10);

  if (lev === 8) fillRoom(data, OBJ.OBANK2, 0);
  if (!flags.PAD && lev >= 4 && rnd(100) > 75) {
    fillRoom(data, OBJ.OPAD, 0);
    flags.PAD = 1;
  }

  fRoom(data, 2, OBJ.ORING, 0);
  fRoom(data, 1, OBJ.OSTUDLEATHER, 0);
  fRoom(data, 3, OBJ.OSPLINT, 0);
  fRoom(data, 5, OBJ.OSHIELD, rund(3));
  fRoom(data, 2, OBJ.OBATTLEAXE, rund(3));
  fRoom(data, 5, OBJ.OLONGSWORD, rund(3));
  fRoom(data, 5, OBJ.OFLAIL, rund(3));
  fRoom(data, 7, OBJ.OSPEAR, rnd(5));
  fRoom(data, 4, OBJ.OREGENRING, rund(3));
  fRoom(data, 1, OBJ.OPROTRING, rund(3));
  fRoom(data, 2, OBJ.OSTRRING, rund(5));
  fRoom(data, 2, OBJ.ORINGOFEXTRA, 0);

  // Unique magic artifacts
  const uniqueFirst = [
    ['LAMP', OBJ.OBRASSLAMP], ['WAND', OBJ.OWWAND], ['DRAGSLAY', OBJ.OORBOFDRAGON],
    ['NEGATE', OBJ.OSPIRITSCARAB], ['CUBEUNDEAD', OBJ.OCUBEofUNDEAD], ['DEVICE', OBJ.ONOTHEFT],
    ['TALISMAN', OBJ.OSPHTALISMAN], ['HAND', OBJ.OHANDofFEAR], ['ORB', OBJ.OORB],
    ['ELVEN', OBJ.OELVENCHAIN],
  ];
  for (const [k, obj] of uniqueFirst) {
    if (!flags[k] && rnd(120) < 8) {
      fillRoom(data, obj, 0);
      flags[k] = 1;
      break;
    }
  }
  if (!flags.SLASH && rnd(120) < 8) { fillRoom(data, OBJ.OSWORDofSLASHING, 0); flags.SLASH = 1; }
  if (!flags.BESSMANN && rnd(120) < 8) { fillRoom(data, OBJ.OHAMMER, 0); flags.BESSMANN = 1; }
  if (lev >= 10 && lev <= VBOTTOM && !flags.SLAY && rnd(100) > 85 - (lev - 10)) { fillRoom(data, OBJ.OSLAYER, 0); flags.SLAY = 1; }
  if (!flags.VORPAL && rnd(120) < 8) { fillRoom(data, OBJ.OVORPAL, 0); flags.VORPAL = 1; }
  if (!flags.STAFF && lev >= 8 && lev <= 20 && rnd(100) > 85 - (lev - 10)) { fillRoom(data, OBJ.OPSTAFF, 0); flags.STAFF = 1; }

  if (hard < 3 || rnd(4) === 3) {
    if (lev > 3) {
      fRoom(data, 3, OBJ.OSWORD, rund(6));
      fRoom(data, 5, OBJ.O2SWORD, rnd(6));
      fRoom(data, 3, OBJ.OBELT, rund(7));
      fRoom(data, 3, OBJ.OENERGYRING, rund(6));
      fRoom(data, 4, OBJ.OPLATE, rund(8));
    }
  }

  // Populate monsters
  const monCount = rnd(12) + 2 + (lev >> 1);
  for (let i = 0; i < monCount; i++) {
    fillMonst(data, makeMonst(lev, genocided));
  }
  if (lev >= DBOTTOM - 4 && lev <= DBOTTOM) {
    const count = lev - 10;
    for (let i = 0; i < count; i++) fillMonst(data, MON_ID.DEMONLORD + rund(7));
  }
  if (lev > DBOTTOM) {
    const count = lev - DBOTTOM;
    for (let i = 0; i < count; i++) fillMonst(data, MON_ID.DEMONPRINCE);
  }

  if (wizard) {
    for (let y = 0; y < MAXY; y++) {
      for (let x = 0; x < MAXX; x++) data.know[x][y] = 1;
    }
  }

  return data;
}

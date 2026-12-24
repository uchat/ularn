import test from 'node:test';
import assert from 'node:assert/strict';
import { UlarnGame } from '../src/engine/game.js';
import { fillMonst } from '../src/engine/levelgen.js';
import { findPath } from '../src/engine/pathfinding.js';
import {
  CHARACTER_CLASSES, OBJ, MON_ID, MONSTERS, SPELLS, DBOTTOM, VBOTTOM, MAXX, MAXY,
  WEAPON_IDS, POWERFUL_WEAPON_IDS, TOWN_FOUNTAIN_MAX_USES,
} from '../src/engine/constants.js';
import { HERO_BUFF_SPELL_FX, HERO_DRAIN_FX, IsoRenderer } from '../src/render/renderer.js';
import { gridToIso, isoToGrid } from '../src/render/isoMath.js';
import { getMonsterDiaryInfo, getMonsterDiaryEntries } from '../src/engine/monsterDiary.js';
import { splitTurnEvents, PLAYER_TO_MONSTER_DELAY, MONSTER_STAGGER_DELAY } from '../src/render/turnSequencer.js';
import { is_debug } from '../src/debug.js';
import { DEBUG_TOOLBAR_ITEMS, initDebugToolbar } from '../src/ui/debugToolbar.js';
import { FEATURES } from '../src/features.js';
import {
  HoldRepeatController, captureHoldPreState,
  HOLD_INITIAL_DELAY, HOLD_REPEAT_INTERVAL, HOLD_INDICATOR_MIN_TIME,
} from '../src/holdRepeat.js';
import {
  TouchGestureController, clampPanOffset,
  TOUCH_PAN_THRESHOLD_PX, TOUCH_HOLD_DELAY,
} from '../src/touchGestures.js';
import { TitleScene, clampTitlePanOffset, TITLE_PAN_BOUNDS } from '../src/render/titleScene.js';
import { drawItemIcon, getItemIconFraming, ITEM_ICON_SIZE } from '../src/ui/itemIcon.js';
import { drawMonsterIcon, MONSTER_ICON_W, MONSTER_ICON_H } from '../src/ui/monsterIcon.js';
import { drawPropOrBuilding } from '../src/render/tiles/drawTile.js';
import { drawHero } from '../src/render/hero/drawHero.js';
import {
  computeInvisFlashAlpha, INVIS_FLASH_DURATION, INVIS_SILHOUETTE_PEAK_ALPHA,
} from '../src/render/monsters/drawMonster.js';

test('isometric projection round-trip accuracy', () => {
  for (const [gx, gy] of [[0, 0], [10, 5], [33, 12], [66, 16]]) {
    const iso = gridToIso(gx, gy);
    const back = isoToGrid(iso.x, iso.y);
    assert.ok(Math.abs(back.x - gx) < 1e-6);
    assert.ok(Math.abs(back.y - gy) < 1e-6);
  }
});

test('all 8 Ularn character classes initialize authentically', () => {
  for (const cls of CHARACTER_CLASSES) {
    const g = new UlarnGame();
    g.startNewGame(cls.id, 'Tester', 0);
    assert.equal(g.state, 'playing');
    assert.equal(g.classDef.name, cls.name);
    assert.equal(g.stats.hpMax, cls.hp);
    assert.equal(g.stats.str, cls.stats.str);
    assert.equal(g.level, 0);
  }
});

test('town level contains all 8 iconic landmarks and pathfinding reaches Dungeon Entrance', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'Explorer', 0);
  const lv = g.currentLevel;
  const found = new Set();
  let entrance = null;
  for (let y = 0; y < MAXY; y++) {
    for (let x = 0; x < MAXX; x++) {
      if (lv.item[x][y]) found.add(lv.item[x][y]);
      if (lv.item[x][y] === OBJ.OENTRANCE) entrance = { x, y };
    }
  }
  for (const obj of [OBJ.OHOME, OBJ.OENTRANCE, OBJ.OVOLDOWN, OBJ.ODNDSTORE, OBJ.OBANK, OBJ.OSCHOOL, OBJ.OTRADEPOST, OBJ.OLRS]) {
    assert.ok(found.has(obj), `Town missing landmark ${obj}`);
  }
  assert.ok(entrance, 'Entrance found');
  const path = findPath(lv, g.px, g.py, entrance.x, entrance.y);
  assert.ok(path && path.length > 0, 'A* found path to Dungeon Entrance');
});

test('dungeon L15 has Eye of Larn and Volcano V5 has Cure Dianthroritis & Lucifer', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'Archmage', 0);

  g.enterLevel(DBOTTOM);
  let hasEye = false;
  for (let y = 0; y < MAXY; y++) {
    for (let x = 0; x < MAXX; x++) {
      if (g.currentLevel.item[x][y] === OBJ.OLARNEYE) hasEye = true;
    }
  }
  assert.ok(hasEye, 'Level 15 should contain The Eye of Larn');

  g.enterLevel(VBOTTOM);
  let hasCure = false;
  let hasLucifer = false;
  for (let y = 0; y < MAXY; y++) {
    for (let x = 0; x < MAXX; x++) {
      if (g.currentLevel.item[x][y] === OBJ.OPOTION && g.currentLevel.iarg[x][y] === 21) hasCure = true;
      if (g.currentLevel.mon[x][y] === MON_ID.LUCIFER) hasLucifer = true;
    }
  }
  assert.ok(hasCure, 'Volcano V5 should contain Potion of Cure Dianthroritis');
  assert.ok(hasLucifer, 'Volcano V5 should contain God of Hellfire (Lucifer)');
});

test('movement emits playerMove event, combat deals damage, and Cure Dianthroritis wins at Home', () => {
  const g = new UlarnGame();
  g.startNewGame('h', 'Rambo', 0); // Starts with Lance of Death!
  g.consumeEvents();

  const startX = g.px;
  const moved = g.moveDir(2); // East
  assert.ok(moved);
  assert.equal(g.px, startX + 1);
  const evs = g.consumeEvents();
  assert.ok(evs.some((e) => e.type === 'playerMove'));

  // Place an orc adjacent and slay it with Lance of Death
  g.stats.dex = 30;
  const ox = g.px + 1, oy = g.py;
  g.currentLevel.item[ox][oy] = 0;
  g.currentLevel.mon[ox][oy] = MON_ID.ORC;
  g.currentLevel.hitp[ox][oy] = 5;
  g.moveDir(2); // bump east into orc
  assert.equal(g.currentLevel.mon[ox][oy], 0, 'Orc should be slain by Lance of Death');

  // Test Town services (DND Store, College, Bank)
  g.stats.gold = 5000;
  const buyMsg = g.buyDndItem(0);
  assert.match(buyMsg, /Purchased/);
  const courseMsg = g.takeCollegeCourse(0);
  assert.match(courseMsg, /Completed/);
  g.bankDeposit(500);
  assert.equal(g.stats.bank, 500);

  // Victory condition: carrying Cure Dianthroritis (potion 21) into Home
  g.takeItem(OBJ.OPOTION, 21);
  g.enterHome();
  assert.equal(g.state, 'won');
});

test('timers initialize blind and confuse to 0 so hero is visible in dungeon', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'Explorer', 0);
  assert.equal(g.timers.blind, 0);
  assert.equal(g.timers.confuse, 0);
  assert.equal(g.timers.timeStop, 0);
  g.enterLevel(1, 33, 15, true);
  assert.equal(g.timers.blind <= 0, true);
});

test('Casual balance improves hit floor, tames lemmings, speeds regen, avoids instant pit death, and saves/loads', () => {
  // 1. Default Classic vs explicit Casual
  const classic = new UlarnGame();
  classic.startNewGame('d', 'DwarfClassic', 0);
  assert.equal(classic.balanceMode, 'classic');

  const casual = new UlarnGame();
  casual.startNewGame('d', 'DwarfCasual', 0, 'casual');
  assert.equal(casual.balanceMode, 'casual');

  // 2. Hit rate comparison on Level 1 Dwarf (DEX 4, WC 10) vs Orc (AC 16 -> hard in classic? Let's use Lemming AC 0 where classic toHit = -5)
  const countHits = (g, trials) => {
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    const tx = g.px + 1;
    const ty = g.py;
    lv.item[tx][ty] = 0;
    let hits = 0;
    for (let i = 0; i < trials; i++) {
      lv.mon[tx][ty] = MON_ID.LEMMING;
      lv.hitp[tx][ty] = 100;
      g.stats.hp = g.stats.hpMax;
      g.hitMonster(tx, ty);
      if (lv.hitp[tx][ty] < 100 || lv.mon[tx][ty] === 0) hits++;
      // Clear any spawned lemmings around hero
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (lv.mon[g.px + dx]?.[g.py + dy]) lv.mon[g.px + dx][g.py + dy] = 0;
        }
      }
    }
    return hits;
  };
  const classicHits = countHits(classic, 300);
  const casualHits = countHits(casual, 300);
  assert.ok(classicHits < 45, `Classic Dwarf vs Lemming should stay low (~5.6%), got ${classicHits}/300`);
  assert.ok(casualHits >= 75, `Casual Dwarf vs Lemming should reflect >=35% floor, got ${casualHits}/300`);

  // 3. Faster HP and Spell regeneration in Casual
  classic.stats.hp = 1;
  classic.stats.hpMax = 20;
  classic.stats.regenCounter = 1;
  classic.stats.spells = 0;
  classic.stats.spellMax = 5;
  classic.stats.eCounter = 1;
  classic.regen();

  casual.stats.hp = 1;
  casual.stats.hpMax = 20;
  casual.stats.regenCounter = 1;
  casual.stats.spells = 0;
  casual.stats.spellMax = 5;
  casual.stats.eCounter = 1;
  casual.regen();

  assert.ok(casual.stats.regenCounter < classic.stats.regenCounter, 'Casual HP regen counter should be shorter');
  assert.ok(casual.stats.eCounter < classic.stats.eCounter, 'Casual SP regen counter should be shorter');

  // 4. Bottomless trapdoor on DBOTTOM is lethal in Classic, heavy non-lethal damage in Casual
  classic.enterLevel(DBOTTOM, 20, 8, true);
  classic.currentLevel.item[classic.px][classic.py] = OBJ.OTRAPDOOR;
  classic.lookForObject();
  assert.equal(classic.state, 'dead');

  casual.enterLevel(DBOTTOM, 20, 8, true);
  casual.stats.hp = casual.stats.hpMax;
  const hpBeforePit = casual.stats.hp;
  casual.currentLevel.item[casual.px][casual.py] = OBJ.OTRAPDOOR;
  casual.lookForObject();
  assert.equal(casual.state, 'playing');
  assert.ok(casual.stats.hp >= 1 && casual.stats.hp < hpBeforePit, 'Casual should survive bottomless hazard with heavy damage');

  // 5. Casual revealAround uses radius 2 (5x5) vs Classic radius 1 (3x3)
  classic.enterLevel(1, 30, 8, true);
  classic.currentLevel.know.forEach((col) => col.fill(0));
  classic.revealAround(30, 8);
  assert.equal(classic.currentLevel.know[31][8], 1, 'Classic reveals radius 1');
  assert.equal(classic.currentLevel.know[32][8], 0, 'Classic does not reveal radius 2');

  casual.enterLevel(1, 30, 8, true);
  casual.currentLevel.know.forEach((col) => col.fill(0));
  casual.revealAround(30, 8);
  assert.equal(casual.currentLevel.know[32][10], 1, 'Casual reveals radius 2 (5x5)');
  assert.equal(casual.currentLevel.know[33][8], 0, 'Casual does not reveal radius 3 without awareness/orb');

  // 6. saveGame / loadGame preserves balanceMode and diagnosticStats
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    casual.clearDiagnosticStats();
    assert.equal(casual.getDiagnosticStats().walkingSteps, 0);
    casual.enterLevel(0, 33, 8, true);
    casual.moveDir(2); // step east on open cobblestone
    assert.equal(casual.getDiagnosticStats().walkingSteps, 1);

    assert.equal(casual.saveGame(), true);
    const reloaded = new UlarnGame();
    assert.equal(reloaded.loadGame(), true);
    assert.equal(reloaded.balanceMode, 'casual');
    assert.equal(reloaded.getDiagnosticStats().walkingSteps, 1);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('teleFlag hides floor names in enterLevel/loadGame logs and clears in Town or Dungeon 8 bank branch', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'Teleported', 0);

  // 1. Entering a dungeon floor with teleFlag active hides floor number in log
  g.stats.teleFlag = true;
  g.log = [];
  g.enterLevel(5, 20, 8, true);
  assert.equal(g.stats.teleFlag, true);
  assert.ok(g.log.some((entry) => entry.text === 'Entered an unknown floor.'));
  assert.ok(!g.log.some((entry) => entry.text.includes('Dungeon 5')));

  // 2. Saving and restoring with teleFlag active does not leak the floor name
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    assert.equal(g.saveGame(), true);
    const reloaded = new UlarnGame();
    assert.equal(reloaded.loadGame(), true);
    assert.equal(reloaded.stats.teleFlag, true);
    assert.ok(reloaded.log.some((entry) => entry.text.includes('on an unknown floor.')));
    assert.ok(!reloaded.log.some((entry) => entry.text.includes('Dungeon 5')));
  } finally {
    globalThis.localStorage = prevStorage;
  }

  // 3. Visiting 8th-Level Bank Branch clears teleFlag
  g.enterLevel(8, 20, 8, true);
  assert.equal(g.stats.teleFlag, true);
  const lv8 = g.currentLevel;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      lv8.mon[g.px + dx][g.py + dy] = 0;
    }
  }
  lv8.item[g.px][g.py] = OBJ.OBANK2;
  g.lookForObject();
  const goInside = g.pendingPrompt?.options?.find((opt) => opt.key === 'g');
  assert.ok(goInside, 'Bank branch prompt should offer Go Inside');
  goInside.action();
  assert.equal(g.stats.teleFlag, false);

  // 4. Returning to Town clears teleFlag and logs Town (H)
  g.stats.teleFlag = true;
  g.log = [];
  g.enterLevel(0, 20, 7, true);
  assert.equal(g.stats.teleFlag, false);
  assert.ok(g.log.some((entry) => entry.text === 'Entered Town (H).'));
});

test('closed doors cannot be picked up when standing on them or walking through with wtw', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'DoorTester', 0);
  g.enterLevel(1, 20, 8, true);
  const lv = g.currentLevel;

  // 1. Closing an open door while standing on its tile leaves a closed door with no Take prompt
  lv.item[g.px][g.py] = OBJ.OOPENDOOR;
  g.pendingPrompt = null;
  const invBefore = g.iven.filter(Boolean).length;
  g.closeDoor();
  assert.equal(lv.item[g.px][g.py], OBJ.OCLOSEDDOOR);
  assert.equal(g.pendingPrompt, null);
  assert.equal(g.iven.filter(Boolean).length, invBefore);

  // 2. Stepping onto a closed door with Walk Through Walls (wtw > 0) does not offer a Take prompt
  const nx = g.px + 1;
  const ny = g.py;
  lv.item[nx][ny] = OBJ.OCLOSEDDOOR;
  lv.mon[nx][ny] = 0;
  g.timers.wtw = 10;
  g.moveDir(2); // East onto closed door
  assert.equal(g.px, nx);
  assert.equal(g.py, ny);
  assert.equal(g.pendingPrompt, null);
  assert.ok(!g.iven.some((it) => it && it.obj === OBJ.OCLOSEDDOOR));

  // 3. Direct lookForObject() on a closed door produces no Take prompt
  g.lookForObject();
  assert.equal(g.pendingPrompt, null);
});

test('exploding chest emits chestExplosion and explosion sfx events', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'ChestTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.hp = 100;
  g.stats.hpMax = 100;

  let exploded = false;
  for (let attempt = 0; attempt < 40 && !exploded; attempt++) {
    g.currentLevel.item[g.px][g.py] = OBJ.OCHEST;
    g.currentLevel.iarg[g.px][g.py] = 2;
    g.consumeEvents();
    g.openChestOnFloor();
    const events = g.consumeEvents();
    const expEv = events.find((e) => e.type === 'chestExplosion');
    if (expEv) {
      exploded = true;
      assert.equal(expEv.x, g.px);
      assert.equal(expEv.y, g.py);
      assert.equal(typeof expEv.dmg, 'number');
      assert.equal(typeof expEv.noxious, 'boolean');
      assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'explosion'));
    }
  }
  assert.ok(exploded, 'Chest should explode within 40 attempts (40% chance each)');
});

test('blocked monsters stay put instead of pacing sideways or splitting', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'LemmingTester', 0);
  g.enterLevel(1, 20, 8, true);
  const lv = g.currentLevel;

  // Clear full moveMonsters window around player (x ± 5, y ± 3) so outside monsters cannot wander in
  for (let x = 14; x <= 26; x++) {
    for (let y = 4; y <= 12; y++) {
      lv.item[x][y] = 0;
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
    }
  }

  // Place player at (20, 8), a wall ring blocking the column x=21 toward the player,
  // and a lemming directly behind the wall at (22, 8) with open tiles behind/beside it.
  lv.item[21][7] = OBJ.OWALL;
  lv.item[21][8] = OBJ.OWALL;
  lv.item[21][9] = OBJ.OWALL;
  lv.mon[22][8] = MON_ID.LEMMING;
  lv.hitp[22][8] = 1;

  for (let i = 0; i < 200; i++) {
    g.moveMonsters();
  }

  // Lemming must remain at (22, 8) and never split onto neighboring open tiles
  assert.equal(lv.mon[22][8], MON_ID.LEMMING);
  let totalLemmings = 0;
  for (let x = 14; x <= 26; x++) {
    for (let y = 4; y <= 12; y++) {
      if (lv.mon[x][y] === MON_ID.LEMMING) totalLemmings++;
    }
  }
  assert.equal(totalLemmings, 1);
});

test('dart trap emits dartTrap and dart sfx events and drains 1 STR above minimum', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'DartTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.hp = 50;
  g.stats.hpMax = 50;
  g.stats.str = 10;

  g.currentLevel.item[g.px][g.py] = OBJ.ODARTRAP;
  g.consumeEvents();
  g.lookForObject();
  const events = g.consumeEvents();

  const dartEv = events.find((e) => e.type === 'dartTrap');
  assert.ok(dartEv, 'Expected dartTrap event to be emitted');
  assert.equal(dartEv.x, g.px);
  assert.equal(dartEv.y, g.py);
  assert.ok(dartEv.dmg >= 1 && dartEv.dmg <= 5);
  assert.equal(dartEv.strLost, 1);
  assert.equal(g.stats.str, 9);
  assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'dart'));
});

test('arrow trap emits arrowTrap and dart sfx events without draining STR', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'ArrowTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.hp = 50;
  g.stats.hpMax = 50;
  g.stats.str = 10;

  g.currentLevel.item[g.px][g.py] = OBJ.OTRAPARROW;
  g.consumeEvents();
  g.lookForObject();
  const events = g.consumeEvents();

  const arrowEv = events.find((e) => e.type === 'arrowTrap');
  assert.ok(arrowEv, 'Expected arrowTrap event to be emitted');
  assert.equal(arrowEv.x, g.px);
  assert.equal(arrowEv.y, g.py);
  assert.ok(arrowEv.dmg >= 1 + g.level && arrowEv.dmg <= 10 + g.level);
  assert.equal(g.stats.hp, 50 - arrowEv.dmg);
  assert.equal(g.stats.str, 10);
  assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'dart'));
});

test('door alarm trap emits alarm sfx, logs shriek, and aggravates monsters', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'AlarmTester', 0);
  g.enterLevel(1, 20, 8, true);

  const dx = g.px + 1;
  const dy = g.py;
  let alarmed = false;
  for (let attempt = 0; attempt < 40 && !alarmed; attempt++) {
    g.currentLevel.item[dx][dy] = OBJ.OCLOSEDDOOR;
    g.currentLevel.iarg[dx][dy] = 6;
    g.timers.aggravate = 0;
    g.consumeEvents();
    g.tryOpenDoor(dx, dy);
    const events = g.consumeEvents();
    if (g.currentLevel.item[dx][dy] === OBJ.OCLOSEDDOOR) {
      alarmed = true;
      assert.ok(g.timers.aggravate > 0);
      assert.ok(g.log.some((m) => m.text === 'An alarm shrieks from the door!'));
      assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'alarm'));
      assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'bump'));
    }
  }
  assert.ok(alarmed, 'Door alarm trap should trigger within 40 attempts (6/11 chance each)');
});

test('door electric shock emits electricShock and shock sfx events and deals damage', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'ShockTester', 0);
  g.enterLevel(1, 20, 8, true);

  const dx = g.px + 1;
  const dy = g.py;
  let shocked = false;
  for (let attempt = 0; attempt < 40 && !shocked; attempt++) {
    g.currentLevel.item[dx][dy] = OBJ.OCLOSEDDOOR;
    g.currentLevel.iarg[dx][dy] = 7;
    g.stats.hp = 50;
    g.stats.hpMax = 50;
    g.consumeEvents();
    g.tryOpenDoor(dx, dy);
    const events = g.consumeEvents();
    if (g.currentLevel.item[dx][dy] === OBJ.OCLOSEDDOOR) {
      shocked = true;
      const shockEv = events.find((e) => e.type === 'electricShock');
      assert.ok(shockEv, 'Expected electricShock event to be emitted');
      assert.equal(shockEv.fromX, dx);
      assert.equal(shockEv.fromY, dy);
      assert.equal(shockEv.x, g.px);
      assert.equal(shockEv.y, g.py);
      assert.ok(shockEv.dmg >= 1 && shockEv.dmg <= 20);
      assert.equal(g.stats.hp, 50 - shockEv.dmg);
      assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'shock'));
      assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'bump'));
      assert.ok(g.log.some((m) => m.text.includes('electric shock')));
    }
  }
  assert.ok(shocked, 'Door electric shock should trigger within 40 attempts (6/11 chance each)');
});

test('POWERFUL_WEAPON_IDS partitions the 5 powerful weapons cleanly from regular weapons, OLANCE, and OSLAYER', () => {
  const expectedPowerful = [
    OBJ.OSWORD,
    OBJ.OSWORDofSLASHING,
    OBJ.OHAMMER,
    OBJ.OVORPAL,
    OBJ.OPSTAFF,
  ];
  const expectedRegular = [
    OBJ.ODAGGER,
    OBJ.OSPEAR,
    OBJ.OFLAIL,
    OBJ.OBATTLEAXE,
    OBJ.OLONGSWORD,
    OBJ.O2SWORD,
  ];

  assert.equal(POWERFUL_WEAPON_IDS.size, expectedPowerful.length);
  for (const id of expectedPowerful) {
    assert.ok(WEAPON_IDS.has(id));
    assert.ok(POWERFUL_WEAPON_IDS.has(id));
  }
  assert.ok(WEAPON_IDS.has(OBJ.OLANCE));
  assert.ok(!POWERFUL_WEAPON_IDS.has(OBJ.OLANCE));
  assert.ok(WEAPON_IDS.has(OBJ.OSLAYER));
  assert.ok(!POWERFUL_WEAPON_IDS.has(OBJ.OSLAYER));
  for (const id of expectedRegular) {
    assert.ok(WEAPON_IDS.has(id));
    assert.ok(!POWERFUL_WEAPON_IDS.has(id));
  }
});

test('loseHp safety net emits playerHurt and hurt sfx on monster special attacks', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'SafetyTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.hp = 100;
  g.stats.hpMax = 100;
  g.stats.ac = 0;

  const mx = g.px + 1;
  const my = g.py;
  g.currentLevel.mon[mx][my] = MON_ID.OSEQUIP;
  g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.OSEQUIP].hp;

  g.consumeEvents();
  g.specialAttack(16, mx, my, MONSTERS[MON_ID.OSEQUIP]);
  const events = g.consumeEvents();

  const expectedDmg = 100 - g.stats.hp;
  assert.ok(expectedDmg > 0, 'Osequip bite should deal damage at 0 AC');
  const hurtEv = events.find((e) => e.type === 'playerHurt');
  assert.ok(hurtEv, 'Expected playerHurt safety-net event');
  assert.equal(hurtEv.x, g.px);
  assert.equal(hurtEv.y, g.py);
  assert.equal(hurtEv.dmg, expectedDmg);
  assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
});

test('bespoke damage callers do not double-emit playerHurt or extra hurt sfx', () => {
  // 1. Poison dart trap
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'BespokeDart', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hp = 50;
    g.stats.hpMax = 50;
    g.currentLevel.item[g.px][g.py] = OBJ.ODARTRAP;
    g.consumeEvents();
    g.lookForObject();
    const events = g.consumeEvents();
    assert.ok(events.some((e) => e.type === 'dartTrap'));
    assert.ok(!events.some((e) => e.type === 'playerHurt'));
    assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
  }

  // 2. Arrow trap
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'BespokeArrow', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hp = 50;
    g.stats.hpMax = 50;
    g.currentLevel.item[g.px][g.py] = OBJ.OTRAPARROW;
    g.consumeEvents();
    g.lookForObject();
    const events = g.consumeEvents();
    assert.ok(events.some((e) => e.type === 'arrowTrap'));
    assert.ok(!events.some((e) => e.type === 'playerHurt'));
    assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
  }

  // 3. Exploding chest
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'BespokeChest', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hp = 100;
    g.stats.hpMax = 100;
    let exploded = false;
    for (let attempt = 0; attempt < 40 && !exploded; attempt++) {
      g.currentLevel.item[g.px][g.py] = OBJ.OCHEST;
      g.currentLevel.iarg[g.px][g.py] = 2;
      g.consumeEvents();
      g.openChestOnFloor();
      const events = g.consumeEvents();
      if (events.some((e) => e.type === 'chestExplosion')) {
        exploded = true;
        assert.ok(!events.some((e) => e.type === 'playerHurt'));
        assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
      }
    }
    assert.ok(exploded);
  }

  // 4. Monster melee hit (non-special orc)
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'BespokeMelee', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hp = 100;
    g.stats.hpMax = 100;
    g.stats.ac = 0;
    const mx = g.px + 1;
    const my = g.py;
    g.currentLevel.mon[mx][my] = MON_ID.ORC;
    g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.ORC].hp;
    g.consumeEvents();
    g.hitPlayer(mx, my);
    const events = g.consumeEvents();
    const atkEv = events.find((e) => e.type === 'monsterAttack' && e.hit && e.dmg > 0);
    assert.ok(atkEv, 'Orc melee should hit player at 0 AC');
    assert.ok(!events.some((e) => e.type === 'playerHurt'));
    assert.equal(events.filter((e) => e.type === 'sfx' && e.name === 'hurt').length, 1);
  }
});

test('trapdoor fall emits playerFall and fall sfx after levelChange without stairs or double hurt', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'TrapdoorTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.hp = 100;
  g.stats.hpMax = 100;
  g.iven = g.iven.map((it) => (it && it.obj === OBJ.OWWAND ? null : it));

  g.currentLevel.item[g.px][g.py] = OBJ.OTRAPDOOR;
  g.consumeEvents();
  g.lookForObject();
  const events = g.consumeEvents();

  assert.equal(g.level, 2);
  const lvlIdx = events.findIndex((e) => e.type === 'levelChange');
  const fallIdx = events.findIndex((e) => e.type === 'playerFall');
  assert.ok(lvlIdx >= 0, 'Expected levelChange event');
  assert.ok(fallIdx > lvlIdx, 'Expected playerFall after levelChange so renderer does not clear it');
  const fallEv = events[fallIdx];
  assert.equal(fallEv.x, g.px);
  assert.equal(fallEv.y, g.py);
  assert.equal(fallEv.dmg, 100 - g.stats.hp);
  assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'fall'));
  assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'stairs'));
  assert.ok(!events.some((e) => e.type === 'playerHurt'));
  assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
});

test('Drain Life spell routes self-cost through loseHp and Life Protection emits rescue FX', () => {
  // 1. Drain Life (spellIdx 23) emits purple projectile + playerDebuff + hurt sfx without duplicate playerHurt
  {
    const g = new UlarnGame();
    g.startNewGame('b', 'DrlTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    for (let x = 14; x <= 26; x++) {
      for (let y = 4; y <= 12; y++) {
        lv.item[x][y] = 0;
        lv.mon[x][y] = 0;
        lv.hitp[x][y] = 0;
      }
    }
    g.stats.level = 10;
    g.stats.int = 25;
    g.stats.hpMax = 40;
    g.stats.hp = 40;
    g.stats.spells = 10;
    g.stats.spellMax = 10;
    g.spellKnown[23] = true;

    let cast = false;
    for (let attempt = 0; attempt < 20 && !cast; attempt++) {
      lv.mon[g.px + 1][g.py] = MON_ID.ZOMBIE;
      lv.hitp[g.px + 1][g.py] = 200;
      g.stats.hp = 40;
      g.stats.spells = 10;
      g.consumeEvents();
      g.executeSpell(23, 2); // East
      const events = g.consumeEvents();
      const debuffEv = events.find((e) => e.type === 'playerDebuff');
      if (debuffEv) {
        cast = true;
        assert.equal(debuffEv.color, '#a855f7');
        assert.equal(debuffEv.label, '-20 HP');
        assert.equal(g.stats.hp, 20);
        const projEv = events.find((e) => e.type === 'projectile');
        assert.ok(projEv, 'Expected purple projectile event for Drain Life');
        assert.equal(projEv.color, '#a855f7');
        assert.deepEqual(projEv.path, [
          { x: g.px, y: g.py },
          { x: g.px + 1, y: g.py },
        ]);
        assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
        assert.ok(!events.some((e) => e.type === 'playerHurt'));
      }
    }
    assert.ok(cast, 'Drain Life should succeed without fizzling within 20 attempts');
  }

  // 2. Life Protection emits aoe, floatingText, and magic sfx on lethal damage
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'LifeProtTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hpMax = 50;
    g.stats.hp = 10;
    g.stats.lifeProt = 1;
    g.consumeEvents();
    g.loseHp(25);
    const events = g.consumeEvents();

    assert.equal(g.state, 'playing');
    assert.equal(g.stats.hp, 50);
    assert.equal(g.stats.lifeProt, 0);
    assert.ok(events.some((e) => e.type === 'aoe' && e.x === g.px && e.y === g.py && e.color === '#facc15'));
    assert.ok(events.some((e) => e.type === 'floatingText' && e.text === 'LIFE SAVED!' && e.color === '#facc15'));
    assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'magic'));
  }
});

test('monster melee misses, invisible whiffs, and special attacks emit lunge target coordinates', () => {
  // 1. Monster melee miss emits monsterAttack with toX/toY
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'MissLunge', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hp = 100;
    g.stats.hpMax = 100;
    g.stats.ac = 200;
    const mx = g.px + 1;
    const my = g.py;
    g.currentLevel.mon[mx][my] = MON_ID.KOBOLD;
    g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.KOBOLD].hp;

    let missed = false;
    for (let attempt = 0; attempt < 10 && !missed; attempt++) {
      g.consumeEvents();
      g.hitPlayer(mx, my);
      const events = g.consumeEvents();
      const missEv = events.find((e) => e.type === 'monsterAttack' && e.hit === false);
      if (missEv) {
        missed = true;
        assert.equal(missEv.fromX, mx);
        assert.equal(missEv.fromY, my);
        assert.equal(missEv.toX, g.px);
        assert.equal(missEv.toY, g.py);
        assert.equal(missEv.dmg, 0);
      }
    }
    assert.ok(missed, 'Kobold should miss player at 200 AC');
  }

  // 2. Invisible whiff emits monsterAttack with hit: false and toX/toY
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'InvisWhiff', 0);
    g.enterLevel(1, 20, 8, true);
    g.timers.invis = 10;
    const mx = g.px + 1;
    const my = g.py;
    g.currentLevel.mon[mx][my] = MON_ID.KOBOLD;
    g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.KOBOLD].hp;

    let whiffed = false;
    for (let attempt = 0; attempt < 30 && !whiffed; attempt++) {
      g.consumeEvents();
      g.hitPlayer(mx, my);
      const events = g.consumeEvents();
      const whiffEv = events.find((e) => e.type === 'monsterAttack' && e.hit === false);
      if (whiffEv && g.log.some((m) => m.text.includes('swings wildly at empty air'))) {
        whiffed = true;
        assert.equal(whiffEv.fromX, mx);
        assert.equal(whiffEv.fromY, my);
        assert.equal(whiffEv.toX, g.px);
        assert.equal(whiffEv.toY, g.py);
      }
    }
    assert.ok(whiffed, 'Invisible whiff should trigger within 30 attempts');
  }

  // 3. Monster special attacks (damaging and non-HP) emit monsterLunge
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'SpecialLunge', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hp = 100;
    g.stats.hpMax = 100;
    g.stats.ac = 0;
    g.stats.str = 12;

    const mx = g.px + 1;
    const my = g.py;
    g.currentLevel.mon[mx][my] = MON_ID.GREENDRAGON;
    g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.GREENDRAGON].hp;
    g.consumeEvents();
    g.specialAttack(10, mx, my, MONSTERS[MON_ID.GREENDRAGON]);
    const tailEvents = g.consumeEvents();
    const tailLunge = tailEvents.find((e) => e.type === 'monsterLunge');
    assert.ok(tailLunge, 'Expected monsterLunge for damaging barbed tail');
    assert.equal(tailLunge.fromX, mx);
    assert.equal(tailLunge.fromY, my);
    assert.equal(tailLunge.toX, g.px);
    assert.equal(tailLunge.toY, g.py);
    assert.equal(tailLunge.att, 10);

    g.currentLevel.mon[mx][my] = MON_ID.ANT;
    g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.ANT].hp;
    g.consumeEvents();
    g.specialAttack(4, mx, my, MONSTERS[MON_ID.ANT]);
    const stingEvents = g.consumeEvents();
    const stingLunge = stingEvents.find((e) => e.type === 'monsterLunge');
    assert.ok(stingLunge, 'Expected monsterLunge for non-HP STR sting');
    assert.equal(stingLunge.fromX, mx);
    assert.equal(stingLunge.fromY, my);
    assert.equal(stingLunge.toX, g.px);
    assert.equal(stingLunge.toY, g.py);
    assert.equal(stingLunge.att, 4);
    assert.equal(g.stats.str, 11);
    const stingDebuff = stingEvents.find((e) => e.type === 'playerDebuff');
    assert.ok(stingDebuff, 'Expected playerDebuff for STR sting');
    assert.equal(stingDebuff.x, g.px);
    assert.equal(stingDebuff.y, g.py);
    assert.equal(stingDebuff.color, '#84cc16');
    assert.equal(stingDebuff.label, '-1 STR');
    assert.ok(stingEvents.some((e) => e.type === 'sfx' && e.name === 'hurt'));
  }
});

test('Leprechaun and Nymph emit monsterTheft and teleport sfx without lunging', () => {
  // 1. Leprechaun (att: 8) steals gold, vanishes, and emits monsterTheft
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'LepTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.gold = 200;
    g.passives.noTheft = 0;

    const mx = g.px + 1;
    const my = g.py;
    g.currentLevel.mon[mx][my] = MON_ID.LEPRECHAUN;
    g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.LEPRECHAUN].hp;

    g.consumeEvents();
    const done = g.specialAttack(8, mx, my, MONSTERS[MON_ID.LEPRECHAUN]);
    const events = g.consumeEvents();

    const stolen = 200 - g.stats.gold;
    assert.equal(done, true);
    assert.equal(g.currentLevel.mon[mx][my], 0);
    assert.ok(stolen > 0);
    const theftEv = events.find((e) => e.type === 'monsterTheft');
    assert.ok(theftEv, 'Expected monsterTheft event from Leprechaun');
    assert.equal(theftEv.fromX, mx);
    assert.equal(theftEv.fromY, my);
    assert.equal(theftEv.x, g.px);
    assert.equal(theftEv.y, g.py);
    assert.equal(theftEv.label, `-${stolen} gp`);
    assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'teleport'));
    assert.ok(!events.some((e) => e.type === 'monsterLunge' || e.type === 'monsterAttack'));
  }

  // 2. Nymph (att: 14) steals unequipped item, teleports, and emits monsterTheft
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'NymphTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.passives.noTheft = 0;
    g.iven = new Array(26).fill(null);
    g.iven[0] = { obj: OBJ.ODAGGER, arg: 0 };
    g.wear = -1;
    g.wield = -1;
    g.shield = -1;

    const mx = g.px + 1;
    const my = g.py;
    g.currentLevel.mon[mx][my] = MON_ID.NYMPH;
    g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.NYMPH].hp;

    g.consumeEvents();
    const done = g.specialAttack(14, mx, my, MONSTERS[MON_ID.NYMPH]);
    const events = g.consumeEvents();

    assert.equal(done, true);
    assert.equal(g.iven[0], null);
    const theftEv = events.find((e) => e.type === 'monsterTheft');
    assert.ok(theftEv, 'Expected monsterTheft event from Nymph');
    assert.equal(theftEv.fromX, mx);
    assert.equal(theftEv.fromY, my);
    assert.equal(theftEv.x, g.px);
    assert.equal(theftEv.y, g.py);
    assert.equal(theftEv.label, 'STOLEN!');
    assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'teleport'));
    assert.ok(!events.some((e) => e.type === 'monsterLunge' || e.type === 'monsterAttack'));
  }
});

test('Wraith level drain emits monsterLunge, playerDebuff, and hurt sfx', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'WraithTester', 0);
  g.enterLevel(1, 20, 8, true);
  for (let i = 0; i < 4; i++) g.raiseLevel();
  assert.equal(g.stats.level, 5);

  const mx = g.px + 1;
  const my = g.py;
  g.currentLevel.mon[mx][my] = MON_ID.WRAITH;
  g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.WRAITH].hp;

  g.consumeEvents();
  g.specialAttack(6, mx, my, MONSTERS[MON_ID.WRAITH]);
  const events = g.consumeEvents();

  assert.equal(g.stats.level, 4);
  const lungeEv = events.find((e) => e.type === 'monsterLunge');
  assert.ok(lungeEv, 'Expected monsterLunge for level drain');
  assert.equal(lungeEv.att, 6);
  const debuffEv = events.find((e) => e.type === 'playerDebuff');
  assert.ok(debuffEv, 'Expected playerDebuff for level drain');
  assert.equal(debuffEv.x, g.px);
  assert.equal(debuffEv.y, g.py);
  assert.equal(debuffEv.color, '#a855f7');
  assert.equal(debuffEv.label, '-1 LV');
  assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
});

test('splitTurnEvents sequences Hero actions before monster retaliations and staggers multiple attackers', () => {
  // 1. Empty move or player kill without retaliation stays in 1 beat (delay: 0)
  {
    const moveBeats = splitTurnEvents([
      { type: 'playerMove', fromX: 20, fromY: 8, toX: 21, toY: 8 },
      { type: 'sfx', name: 'step' },
    ]);
    assert.equal(moveBeats.length, 1);
    assert.equal(moveBeats[0].delay, 0);
    assert.equal(moveBeats[0].events.length, 2);

    const killBeats = splitTurnEvents([
      { type: 'playerAttack', x: 20, y: 8, targetX: 21, targetY: 8, hit: true, dmg: 10, killed: true },
      { type: 'sfx', name: 'kill' },
      { type: 'floatingText', x: 21, y: 8, text: '-10', color: '#fb923c' },
    ]);
    assert.equal(killBeats.length, 1);
    assert.equal(killBeats[0].delay, 0);
  }

  // 2. Hero attack + monster retaliation splits into 2 beats
  {
    const beats = splitTurnEvents([
      { type: 'playerAttack', x: 20, y: 8, targetX: 21, targetY: 8, hit: true, dmg: 6, killed: false },
      { type: 'sfx', name: 'hit' },
      { type: 'floatingText', x: 21, y: 8, text: '-6', color: '#f87171' },
      { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
      { type: 'sfx', name: 'hurt' },
      { type: 'floatingText', x: 20, y: 8, text: '-4', color: '#ef4444' },
    ]);
    assert.equal(beats.length, 2);
    assert.equal(beats[0].delay, 0);
    assert.equal(beats[0].events.map((e) => e.type).join(','), 'playerAttack,sfx,floatingText');
    assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
    assert.equal(beats[1].events.map((e) => e.type).join(','), 'monsterAttack,sfx,floatingText');
  }

  // 3. Same monster performing special + melee stays grouped in Beat 2
  {
    const beats = splitTurnEvents([
      { type: 'playerAttack', x: 20, y: 8, targetX: 21, targetY: 8, hit: true, dmg: 8, killed: false },
      { type: 'sfx', name: 'hit' },
      { type: 'monsterLunge', fromX: 21, fromY: 8, toX: 20, toY: 8, att: 5 },
      { type: 'playerHurt', x: 20, y: 8, dmg: 12 },
      { type: 'sfx', name: 'hurt' },
      { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 5 },
      { type: 'sfx', name: 'hurt' },
      { type: 'floatingText', x: 20, y: 8, text: '-5', color: '#ef4444' },
    ]);
    assert.equal(beats.length, 2);
    assert.equal(beats[0].delay, 0);
    assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
    assert.equal(beats[1].events.length, 6);
  }

  // 4. Two distinct monsters retaliating after a hero attack split into 3 staggered beats
  {
    const beats = splitTurnEvents([
      { type: 'playerAttack', x: 20, y: 8, targetX: 21, targetY: 8, hit: true, dmg: 5, killed: false },
      { type: 'sfx', name: 'hit' },
      { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 3 },
      { type: 'sfx', name: 'hurt' },
      { type: 'monsterAttack', fromX: 19, fromY: 8, toX: 20, toY: 8, hit: false, dmg: 0 },
    ]);
    assert.equal(beats.length, 3);
    assert.equal(beats[0].delay, 0);
    assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
    assert.equal(beats[2].delay, MONSTER_STAGGER_DELAY);
    assert.equal(beats[2].events[0].fromX, 19);
  }

  // 5. Monster attack with no preceding player action starts immediately at delay 0
  {
    const beats = splitTurnEvents([
      { type: 'monsterMove', fromX: 22, fromY: 8, toX: 21, toY: 8 },
      { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
      { type: 'sfx', name: 'hurt' },
    ]);
    assert.equal(beats.length, 1);
    assert.equal(beats[0].delay, 0);
    assert.equal(beats[0].events.length, 3);
  }

  // 6. Turn containing levelChange stays in 1 atomic beat (delay: 0)
  {
    const beats = splitTurnEvents([
      { type: 'playerMove', fromX: 20, fromY: 8, toX: 21, toY: 8 },
      { type: 'levelChange', fromLevel: 1, toLevel: 2 },
      { type: 'playerHurt', x: 10, y: 5, dmg: 7 },
    ]);
    assert.equal(beats.length, 1);
    assert.equal(beats[0].delay, 0);
    assert.equal(beats[0].events.length, 3);
  }
});

test('directSpell reflected by a mirror emits a 3-point bounce projectile, playerHurt, and hurt sfx', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'MirrorTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.hp = 50;
  g.stats.hpMax = 50;
  g.currentLevel.item[g.px + 1][g.py] = OBJ.OMIRROR;

  g.consumeEvents();
  g.directSpell(21, 15, 'The creature shrivels!', 2); // East toward mirror
  const events = g.consumeEvents();

  assert.equal(g.stats.hp, 35);
  const projEv = events.find((e) => e.type === 'projectile');
  assert.ok(projEv, 'Expected bounce projectile event on mirror reflection');
  assert.deepEqual(projEv.path, [
    { x: g.px, y: g.py },
    { x: g.px + 1, y: g.py },
    { x: g.px, y: g.py },
  ]);
  const hurtEv = events.find((e) => e.type === 'playerHurt');
  assert.ok(hurtEv, 'Expected playerHurt event on mirror reflection');
  assert.equal(hurtEv.dmg, 15);
  assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
});

test('door STR latch trap drains 1 STR and emits playerDebuff and hurt sfx', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'LatchTester', 0);
  g.enterLevel(1, 20, 8, true);

  const dx = g.px + 1;
  const dy = g.py;
  let latched = false;
  for (let attempt = 0; attempt < 40 && !latched; attempt++) {
    g.currentLevel.item[dx][dy] = OBJ.OCLOSEDDOOR;
    g.currentLevel.iarg[dx][dy] = 9;
    g.stats.str = 10;
    g.consumeEvents();
    g.tryOpenDoor(dx, dy);
    const events = g.consumeEvents();
    if (g.currentLevel.item[dx][dy] === OBJ.OCLOSEDDOOR) {
      latched = true;
      assert.equal(g.stats.str, 9);
      const debuffEv = events.find((e) => e.type === 'playerDebuff');
      assert.ok(debuffEv, 'Expected playerDebuff event from STR door latch');
      assert.equal(debuffEv.x, g.px);
      assert.equal(debuffEv.y, g.py);
      assert.equal(debuffEv.color, '#84cc16');
      assert.equal(debuffEv.label, '-1 STR');
      assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
      assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'bump'));
    }
  }
  assert.ok(latched, 'Door STR latch trap should trigger within 40 attempts (6/11 chance each)');
});

test('fire breath emits monsterBreath and fire sfx for heavy, light, and resisted fire and sequences on Beat 2', () => {
  // 1. Red Dragon (att: 3) heavy fire breath
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'FireTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hp = 100;
    g.stats.hpMax = 100;
    g.stats.ac = 0;

    const mx = g.px + 1;
    const my = g.py;
    g.currentLevel.mon[mx][my] = MON_ID.REDDRAGON;
    g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.REDDRAGON].hp;

    g.consumeEvents();
    g.specialAttack(3, mx, my, MONSTERS[MON_ID.REDDRAGON]);
    const events = g.consumeEvents();

    const expectedDmg = 100 - g.stats.hp;
    assert.ok(expectedDmg > 0);
    const breathEv = events.find((e) => e.type === 'monsterBreath');
    assert.ok(breathEv, 'Expected monsterBreath for Red Dragon');
    assert.equal(breathEv.element, 'fire');
    assert.equal(breathEv.heavy, true);
    assert.equal(breathEv.resisted, false);
    assert.equal(breathEv.dmg, expectedDmg);
    assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'fire'));
    assert.ok(!events.some((e) => e.type === 'monsterLunge'));
    assert.ok(!events.some((e) => e.type === 'playerHurt'));
    assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
  }

  // 2. Hell Hound (att: 2) light fire breath
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'HoundTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hp = 100;
    g.stats.hpMax = 100;
    g.stats.ac = 0;

    const mx = g.px + 1;
    const my = g.py;
    g.currentLevel.mon[mx][my] = MON_ID.HELLHOUND;
    g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.HELLHOUND].hp;

    g.consumeEvents();
    g.specialAttack(2, mx, my, MONSTERS[MON_ID.HELLHOUND]);
    const events = g.consumeEvents();
    const breathEv = events.find((e) => e.type === 'monsterBreath');
    assert.ok(breathEv);
    assert.equal(breathEv.element, 'fire');
    assert.equal(breathEv.heavy, false);
    assert.equal(breathEv.resisted, false);
  }

  // 3. Fire Resistance emits resisted monsterBreath + fire sfx and preserves HP
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'FireResTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hp = 100;
    g.stats.hpMax = 100;
    g.timers.fireResist = 50;

    const mx = g.px + 1;
    const my = g.py;
    g.currentLevel.mon[mx][my] = MON_ID.REDDRAGON;
    g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.REDDRAGON].hp;

    g.consumeEvents();
    g.specialAttack(3, mx, my, MONSTERS[MON_ID.REDDRAGON]);
    const events = g.consumeEvents();
    assert.equal(g.stats.hp, 100);
    const breathEv = events.find((e) => e.type === 'monsterBreath');
    assert.ok(breathEv);
    assert.equal(breathEv.resisted, true);
    assert.equal(breathEv.dmg, 0);
    assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'fire'));
  }

  // 4. splitTurnEvents sequences monsterBreath on Beat 2 after playerAttack
  {
    const beats = splitTurnEvents([
      { type: 'playerAttack', x: 20, y: 8, targetX: 21, targetY: 8, hit: true, dmg: 12, killed: false },
      { type: 'sfx', name: 'hit' },
      { type: 'monsterBreath', fromX: 21, fromY: 8, toX: 20, toY: 8, element: 'fire', heavy: true, dmg: 30, resisted: false },
      { type: 'sfx', name: 'fire' },
    ]);
    assert.equal(beats.length, 2);
    assert.equal(beats[0].delay, 0);
    assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
    assert.equal(beats[1].events[0].type, 'monsterBreath');
  }
});

test('frost breath emits monsterBreath and frost sfx without lunge or duplicate hurt', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'FrostTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.hp = 100;
  g.stats.hpMax = 100;
  g.stats.ac = 0;

  const mx = g.px + 1;
  const my = g.py;
  g.currentLevel.mon[mx][my] = MON_ID.WHITEDRAGON;
  g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.WHITEDRAGON].hp;

  g.consumeEvents();
  g.specialAttack(5, mx, my, MONSTERS[MON_ID.WHITEDRAGON]);
  const events = g.consumeEvents();

  const expectedDmg = 100 - g.stats.hp;
  assert.ok(expectedDmg > 0, 'White dragon frost breath should deal damage at 0 AC');
  const breathEv = events.find((e) => e.type === 'monsterBreath');
  assert.ok(breathEv, 'Expected monsterBreath for White Dragon');
  assert.equal(breathEv.element, 'frost');
  assert.equal(breathEv.heavy, true);
  assert.equal(breathEv.resisted, false);
  assert.equal(breathEv.dmg, expectedDmg);
  assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'frost'));
  assert.ok(!events.some((e) => e.type === 'monsterLunge'));
  assert.ok(!events.some((e) => e.type === 'playerHurt'));
  assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
});

test('water gusher emits monsterBreath and water sfx without lunge or duplicate hurt', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'WaterTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.hp = 100;
  g.stats.hpMax = 100;
  g.stats.ac = 0;

  const mx = g.px + 1;
  const my = g.py;
  g.currentLevel.mon[mx][my] = MON_ID.WATERLORD;
  g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.WATERLORD].hp;

  g.consumeEvents();
  g.specialAttack(7, mx, my, MONSTERS[MON_ID.WATERLORD]);
  const events = g.consumeEvents();

  const expectedDmg = 100 - g.stats.hp;
  assert.ok(expectedDmg > 0, 'Water Lord gusher should deal damage at 0 AC');
  const breathEv = events.find((e) => e.type === 'monsterBreath');
  assert.ok(breathEv, 'Expected monsterBreath for Water Lord');
  assert.equal(breathEv.element, 'water');
  assert.equal(breathEv.heavy, true);
  assert.equal(breathEv.resisted, false);
  assert.equal(breathEv.dmg, expectedDmg);
  assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'water'));
  assert.ok(!events.some((e) => e.type === 'monsterLunge'));
  assert.ok(!events.some((e) => e.type === 'playerHurt'));
  assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
});

test('psionic mind blast emits monsterPsionics and psionic sfx without lunge or duplicate hurt and sequences on Beat 2', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'PsionicsTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.hp = 100;
  g.stats.hpMax = 100;
  g.stats.ac = 0;

  const mx = g.px + 1;
  const my = g.py;
  g.currentLevel.mon[mx][my] = MON_ID.PLATINUMDRAGON;
  g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.PLATINUMDRAGON].hp;

  g.consumeEvents();
  g.specialAttack(13, mx, my, MONSTERS[MON_ID.PLATINUMDRAGON]);
  const events = g.consumeEvents();

  const expectedDmg = 100 - g.stats.hp;
  assert.ok(expectedDmg > 0, 'Platinum dragon psionics should deal damage at 0 AC');
  const psiEv = events.find((e) => e.type === 'monsterPsionics');
  assert.ok(psiEv, 'Expected monsterPsionics event');
  assert.equal(psiEv.fromX, mx);
  assert.equal(psiEv.fromY, my);
  assert.equal(psiEv.toX, g.px);
  assert.equal(psiEv.toY, g.py);
  assert.equal(psiEv.dmg, expectedDmg);
  assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'psionic'));
  assert.ok(!events.some((e) => e.type === 'monsterLunge'));
  assert.ok(!events.some((e) => e.type === 'playerHurt'));
  assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'hurt'));

  const beats = splitTurnEvents([
    { type: 'playerAttack', x: 20, y: 8, targetX: 21, targetY: 8, hit: true, dmg: 10, killed: false },
    { type: 'sfx', name: 'hit' },
    psiEv,
    { type: 'sfx', name: 'psionic' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.equal(beats[1].events[0].type, 'monsterPsionics');
});

test('confusion gaze emits monsterPsionics confuse variant and confuse sfx without lunge or hp loss and sequences on Beat 2', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'ConfuseTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.hp = 100;
  g.stats.hpMax = 100;
  g.timers.confuse = 0;

  const mx = g.px + 1;
  const my = g.py;
  g.currentLevel.mon[mx][my] = MON_ID.UMBERHULK;
  g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.UMBERHULK].hp;

  g.consumeEvents();
  g.specialAttack(11, mx, my, MONSTERS[MON_ID.UMBERHULK]);
  const events = g.consumeEvents();

  assert.ok(g.timers.confuse > 0, 'Umber Hulk confusion gaze should increase timers.confuse');
  assert.equal(g.stats.hp, 100, 'Confusion gaze should not deal HP damage');
  const gazeEv = events.find((e) => e.type === 'monsterPsionics');
  assert.ok(gazeEv, 'Expected monsterPsionics event for confusion gaze');
  assert.equal(gazeEv.fromX, mx);
  assert.equal(gazeEv.fromY, my);
  assert.equal(gazeEv.toX, g.px);
  assert.equal(gazeEv.toY, g.py);
  assert.equal(gazeEv.dmg, 0);
  assert.equal(gazeEv.variant, 'confuse');
  assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'confuse'));
  assert.ok(!events.some((e) => e.type === 'monsterLunge'));
  assert.ok(!events.some((e) => e.type === 'playerHurt'));

  const beats = splitTurnEvents([
    { type: 'playerAttack', x: 20, y: 8, targetX: 21, targetY: 8, hit: true, dmg: 10, killed: false },
    { type: 'sfx', name: 'hit' },
    gazeEv,
    { type: 'sfx', name: 'confuse' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.equal(beats[1].events[0].type, 'monsterPsionics');
  assert.equal(beats[1].events[0].variant, 'confuse');
});

test('disenchant emits monsterPsionics disenchant variant and disenchant sfx without lunge or hp loss and sequences on Beat 2', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'DisenchantTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.hp = 100;
  g.stats.hpMax = 100;
  g.iven = Array.from({ length: 26 }, () => ({ obj: OBJ.OSWORD, arg: 4 }));

  const mx = g.px + 1;
  const my = g.py;
  g.currentLevel.mon[mx][my] = MON_ID.DISENCHANTRESS;
  g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.DISENCHANTRESS].hp;

  g.consumeEvents();
  g.specialAttack(9, mx, my, MONSTERS[MON_ID.DISENCHANTRESS]);
  const events = g.consumeEvents();

  const drained = g.iven.filter((it) => it && it.arg === 1);
  assert.equal(drained.length, 1, 'Expected one inventory item to lose 3 enchantment');
  assert.equal(g.stats.hp, 100, 'Disenchant should not deal HP damage');
  const disEv = events.find((e) => e.type === 'monsterPsionics');
  assert.ok(disEv, 'Expected monsterPsionics event for disenchant');
  assert.equal(disEv.fromX, mx);
  assert.equal(disEv.fromY, my);
  assert.equal(disEv.toX, g.px);
  assert.equal(disEv.toY, g.py);
  assert.equal(disEv.dmg, 0);
  assert.equal(disEv.variant, 'disenchant');
  assert.equal(disEv.lost, 3);
  assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'disenchant'));
  assert.ok(!events.some((e) => e.type === 'monsterLunge'));
  assert.ok(!events.some((e) => e.type === 'playerHurt'));

  const beats = splitTurnEvents([
    { type: 'playerAttack', x: 20, y: 8, targetX: 21, targetY: 8, hit: true, dmg: 10, killed: false },
    { type: 'sfx', name: 'hit' },
    disEv,
    { type: 'sfx', name: 'disenchant' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.equal(beats[1].events[0].type, 'monsterPsionics');
  assert.equal(beats[1].events[0].variant, 'disenchant');
});

test('summoned demon backfire emits heavy fire monsterBreath and fire sfx without lunge or duplicate hurt', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'DemonTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.level = 15;
  g.stats.int = 25;

  const lv = g.currentLevel;
  for (let x = 0; x < MAXX; x++) {
    for (let y = 0; y < MAXY; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
    }
  }

  let triggered = false;
  for (let attempt = 0; attempt < 500 && !triggered; attempt++) {
    g.stats.hp = 200;
    g.stats.hpMax = 200;
    g.stats.spells = 50;
    g.lastNum = '';
    g.consumeEvents();
    g.executeSpell(35, 2); // East
    if (g.lastNum === 'a treacherous summoned demon') {
      triggered = true;
      const events = g.consumeEvents();
      const dmg = 200 - g.stats.hp;
      assert.ok(dmg >= 31 && dmg <= 70, `Expected backfire damage in 31..70, got ${dmg}`);
      const breathEv = events.find((e) => e.type === 'monsterBreath');
      assert.ok(breathEv, 'Expected monsterBreath event on demon backfire');
      assert.equal(breathEv.fromX, g.px + 1);
      assert.equal(breathEv.fromY, g.py);
      assert.equal(breathEv.toX, g.px);
      assert.equal(breathEv.toY, g.py);
      assert.equal(breathEv.element, 'fire');
      assert.equal(breathEv.heavy, true);
      assert.equal(breathEv.resisted, false);
      assert.equal(breathEv.noLunge, true);
      assert.equal(breathEv.dmg, dmg);
      assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'fire'));
      assert.ok(!events.some((e) => e.type === 'playerHurt'));
      assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
    }
  }
  assert.ok(triggered, 'Summoned demon backfire should trigger within 500 attempts');
});

test('rust attack decrements shield arg and emits monsterLunge, rust playerDebuff, and rust sfx without losing HP', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'RustTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.hp = 100;
  g.stats.hpMax = 100;
  g.iven[0] = { obj: OBJ.OSHIELD, arg: 2 };
  g.shield = 0;

  const mx = g.px + 1;
  const my = g.py;
  g.currentLevel.mon[mx][my] = MON_ID.RUSTMONSTER;
  g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.RUSTMONSTER].hp;

  g.consumeEvents();
  g.specialAttack(1, mx, my, MONSTERS[MON_ID.RUSTMONSTER]);
  const events = g.consumeEvents();

  assert.equal(g.iven[0].arg, 1);
  assert.equal(g.stats.hp, 100);
  assert.ok(events.some((e) => e.type === 'monsterLunge' && e.att === 1));
  const debuffEv = events.find((e) => e.type === 'playerDebuff');
  assert.ok(debuffEv, 'Expected playerDebuff event from Rust attack');
  assert.equal(debuffEv.style, 'rust');
  assert.equal(debuffEv.label, 'RUSTED!');
  assert.equal(debuffEv.color, '#d97706');
  assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'rust'));
  assert.ok(!events.some((e) => e.type === 'playerHurt'));
});

test('Elf attack emits arrow monsterAttack and dart sfx with standard combat log and Beat 2 sequencing', () => {
  // 1. Elf hit on 0-AC hero emits style: 'arrow', 'dart' sfx (not 'hurt'), floatingText, and standard hit log
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'ElfHit', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hp = 100;
    g.stats.hpMax = 100;
    g.stats.ac = 0;

    const mx = g.px + 1;
    const my = g.py;
    g.currentLevel.mon[mx][my] = MON_ID.ELF;
    g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.ELF].hp;
    g.consumeEvents();
    const logStart = g.log.length;

    g.hitPlayer(mx, my);
    const events = g.consumeEvents();
    const atkEv = events.find((e) => e.type === 'monsterAttack');
    assert.ok(atkEv, 'Expected monsterAttack event from Elf');
    assert.equal(atkEv.style, 'arrow');
    assert.equal(atkEv.hit, true);
    assert.ok(atkEv.dmg > 0);
    assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'dart'));
    assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'hurt'));
    assert.ok(events.some((e) => e.type === 'floatingText' && e.text === `-${atkEv.dmg}`));
    assert.ok(g.log.slice(logStart).some((m) => m.text.includes('The elf hits you for')));
  }

  // 2. Elf miss on high-AC hero emits style: 'arrow', hit: false, 'dart' sfx, and standard miss log
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'ElfMiss', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hp = 100;
    g.stats.hpMax = 100;
    g.stats.ac = 999;

    const mx = g.px + 1;
    const my = g.py;
    g.currentLevel.mon[mx][my] = MON_ID.ELF;
    g.currentLevel.hitp[mx][my] = MONSTERS[MON_ID.ELF].hp;

    let missed = false;
    for (let attempt = 0; attempt < 20 && !missed; attempt++) {
      g.consumeEvents();
      const logStart = g.log.length;
      g.hitPlayer(mx, my);
      const events = g.consumeEvents();
      const atkEv = events.find((e) => e.type === 'monsterAttack' && e.hit === false);
      if (atkEv) {
        missed = true;
        assert.equal(atkEv.style, 'arrow');
        assert.equal(atkEv.dmg, 0);
        assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'dart'));
        assert.ok(g.log.slice(logStart).some((m) => m.text === 'The elf misses you.'));
      }
    }
    assert.ok(missed, 'Elf miss should trigger within 20 attempts');
  }

  // 3. splitTurnEvents sequences Elf arrow attack + dart sfx on Beat 2 after playerAttack
  {
    const beats = splitTurnEvents([
      { type: 'playerAttack', targetX: 21, targetY: 8, hit: true, killed: false },
      { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 7, monName: 'elf', style: 'arrow' },
      { type: 'sfx', name: 'dart' },
    ]);
    assert.equal(beats.length, 2);
    assert.equal(beats[0].events[0].type, 'playerAttack');
    assert.equal(beats[1].events[0].type, 'monsterAttack');
    assert.equal(beats[1].events[0].style, 'arrow');
    assert.equal(beats[1].events[1].name, 'dart');
  }
});

test('UlarnGame.getSaveSummary returns null without save and summarizes saved character and teleFlag', () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    assert.equal(UlarnGame.getSaveSummary(), null);

    const g = new UlarnGame();
    g.startNewGame('g', 'Sir Gimli', 0, 'casual');
    assert.equal(g.saveGame(), true);

    const summary = UlarnGame.getSaveSummary();
    assert.ok(Number.isFinite(summary?.savedAt) && summary.savedAt > 0);
    assert.deepEqual(
      {
        name: summary.name,
        cls: summary.cls,
        classId: summary.classId,
        level: summary.level,
        floor: summary.floor,
        balanceMode: summary.balanceMode,
      },
      {
        name: 'Sir Gimli',
        cls: 'Dwarf',
        classId: 'g',
        level: 1,
        floor: 'Town (H)',
        balanceMode: 'casual',
      },
    );

    g.enterLevel(4, 20, 8, true);
    g.stats.teleFlag = true;
    assert.equal(g.saveGame(), true);
    const teleSummary = UlarnGame.getSaveSummary();
    assert.equal(teleSummary.floor, 'Floor ??');
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('failed spell casts emit spellFizzle and fizzle sfx without floatingText, and sequence in Beat 1', () => {
  // 1a. Cast-time timeStop failure
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'TimeStopTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.spells = 5;
    g.timers.timeStop = 3;
    g.consumeEvents();

    g.executeSpell(1, 2); // Magic Missile East
    const events = g.consumeEvents();
    const ev = events.find((e) => e.type === 'spellFizzle');
    assert.ok(ev, 'Expected spellFizzle on timeStop');
    assert.equal(ev.x, g.px);
    assert.equal(ev.y, g.py);
    assert.equal(ev.dx, 1);
    assert.equal(ev.dy, 0);
    assert.equal(ev.reason, 'timeStop');
    assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
    assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'spell'));
    assert.ok(!events.some((e) => e.type === 'floatingText'));
  }

  // 1b. Cast-time inexperienced failure (loop to skip 1-in-23 random fizzle)
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'InexpTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.level = 1;
    g.stats.int = 99;
    let sawInexp = false;
    for (let attempt = 0; attempt < 20 && !sawInexp; attempt++) {
      g.stats.spells = 5;
      g.consumeEvents();
      g.executeSpell(14, 2); // Fireball East (requires level >= 4)
      const events = g.consumeEvents();
      const ev = events.find((e) => e.type === 'spellFizzle');
      assert.ok(ev, 'Expected spellFizzle when inexperienced');
      assert.equal(ev.x, g.px);
      assert.equal(ev.y, g.py);
      assert.equal(ev.dx, 1);
      assert.equal(ev.dy, 0);
      assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
      assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'spell'));
      assert.ok(!events.some((e) => e.type === 'floatingText'));
      if (ev.reason === 'inexperienced') sawInexp = true;
    }
    assert.ok(sawInexp, 'Expected inexperienced spellFizzle within 20 attempts');
  }

  // 1c. Cast-time low-INT fizzle
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'LowIntTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.int = 0; // rnd(18) > 0 always fizzles unless rnd(23) === 7 (also fizzles)
    g.stats.spells = 5;
    g.consumeEvents();

    g.executeSpell(0, 0); // Protection (self)
    const events = g.consumeEvents();
    const ev = events.find((e) => e.type === 'spellFizzle');
    assert.ok(ev, 'Expected spellFizzle on low-INT cast');
    assert.equal(ev.x, g.px);
    assert.equal(ev.y, g.py);
    assert.equal(ev.dx, 0);
    assert.equal(ev.dy, 0);
    assert.equal(ev.reason, 'fizzle');
    assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
    assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'spell'));
    assert.ok(!events.some((e) => e.type === 'floatingText'));
  }

  // 2a. Post-cast directSpell empty-tile failure via executeSpell replaces spell sfx
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'NoTargetTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.level = 10;
    g.stats.int = 99;
    const tx = g.px + 1;
    const ty = g.py;
    g.currentLevel.mon[tx][ty] = 0;
    g.currentLevel.item[tx][ty] = 0;

    let sawNoTarget = false;
    for (let attempt = 0; attempt < 20 && !sawNoTarget; attempt++) {
      g.stats.spells = 5;
      g.consumeEvents();
      g.executeSpell(3, 2); // Sleep East
      const events = g.consumeEvents();
      const ev = events.find((e) => e.type === 'spellFizzle');
      assert.ok(ev, 'Expected spellFizzle on empty directSpell target');
      assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
      assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'spell'));
      assert.ok(!events.some((e) => e.type === 'floatingText'));
      if (ev.reason === 'noTarget') {
        sawNoTarget = true;
        assert.equal(ev.x, tx);
        assert.equal(ev.y, ty);
      }
    }
    assert.ok(sawNoTarget, 'Expected noTarget spellFizzle within 20 attempts');
  }

  // 2b. Post-cast fireMissile while confused emits spellFizzle at hero
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'ConfusedMissile', 0);
    g.enterLevel(1, 20, 8, true);
    g.timers.confuse = 5;
    g.consumeEvents();
    g.emit('sfx', { name: 'spell' });
    g.fireMissile(1, 12, 'Your magic missile strikes', 2, '#60a5fa');
    const events = g.consumeEvents();
    const ev = events.find((e) => e.type === 'spellFizzle');
    assert.ok(ev, 'Expected spellFizzle when firing missile while confused');
    assert.equal(ev.x, g.px);
    assert.equal(ev.y, g.py);
    assert.equal(ev.reason, 'confused');
    assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
    assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'spell'));
    assert.ok(!events.some((e) => e.type === 'floatingText'));
  }

  // 3. splitTurnEvents puts spellFizzle + fizzle sfx in Beat 1 before monsterAttack in Beat 2
  {
    const beats = splitTurnEvents([
      { type: 'spellFizzle', x: 20, y: 8, dx: 1, dy: 0, fromX: 20, fromY: 8, color: '#60a5fa', reason: 'fizzle' },
      { type: 'sfx', name: 'fizzle' },
      { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 5, monName: 'kobold' },
      { type: 'sfx', name: 'hurt' },
    ]);
    assert.equal(beats.length, 2);
    assert.equal(beats[0].delay, 0);
    assert.equal(beats[0].events[0].type, 'spellFizzle');
    assert.equal(beats[0].events[1].name, 'fizzle');
    assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
    assert.equal(beats[1].events[0].type, 'monsterAttack');
  }
});

test('polymorphDir logs invisible transformations clearly and emits Beat 1 polymorph event', () => {
  const origRandom = Math.random;
  try {
    const g = new UlarnGame();
    g.startNewGame('b', 'PolyTester', 0);
    g.enterLevel(1, 20, 8, true);
    const tx = g.px + 1;
    const ty = g.py;

    // 1. Type V Demon Lord (id 61) without Eye of Larn -> invisible Demon Lord message
    Math.random = () => 60.5 / 64;
    g.currentLevel.mon[tx][ty] = MON_ID.KOBOLD;
    g.currentLevel.hitp[tx][ty] = 1;
    g.passives.eyeOfLarn = false;
    g.log = [];
    g.consumeEvents();
    g.polymorphDir(2);
    let events = g.consumeEvents();
    assert.equal(g.currentLevel.mon[tx][ty], 61);
    assert.equal(g.log[g.log.length - 1].text, 'The monster transforms into an invisible Type V Demon Lord!');
    let polyEv = events.find((e) => e.type === 'polymorph');
    assert.deepEqual(polyEv, { type: 'polymorph', fromX: g.px, fromY: g.py, x: tx, y: ty, monId: 61, invisible: true });

    // 2. Type V Demon Lord (id 61) with Eye of Larn -> visible Demon Lord message
    g.passives.eyeOfLarn = true;
    g.log = [];
    g.consumeEvents();
    g.polymorphDir(2);
    events = g.consumeEvents();
    assert.equal(g.log[g.log.length - 1].text, 'The monster transforms into a Type V Demon Lord!');
    polyEv = events.find((e) => e.type === 'polymorph');
    assert.equal(polyEv.invisible, false);

    // 3. Invisible Stalker (id 39) without See Invisible -> no double "invisible"
    Math.random = () => 38.5 / 64;
    g.timers.seeInvis = 0;
    g.log = [];
    g.consumeEvents();
    g.polymorphDir(2);
    events = g.consumeEvents();
    assert.equal(g.currentLevel.mon[tx][ty], MON_ID.INVISIBLESTALKER);
    assert.equal(g.log[g.log.length - 1].text, 'The monster transforms into an invisible stalker!');
    polyEv = events.find((e) => e.type === 'polymorph');
    assert.equal(polyEv.invisible, true);

    // 4. Red Dragon (id 56) -> visible dragon
    Math.random = () => 55.5 / 64;
    g.log = [];
    g.consumeEvents();
    g.polymorphDir(2);
    events = g.consumeEvents();
    assert.equal(g.currentLevel.mon[tx][ty], MON_ID.REDDRAGON);
    assert.equal(g.log[g.log.length - 1].text, 'The monster transforms into a red dragon!');
    polyEv = events.find((e) => e.type === 'polymorph');
    assert.equal(polyEv.invisible, false);

    // 5. splitTurnEvents puts polymorph on Beat 1 before monsterAttack on Beat 2
    const beats = splitTurnEvents([
      { type: 'spellCast', code: 'ply', name: 'Polymorph', color: '#a855f7', fromX: 20, fromY: 8 },
      polyEv,
      { type: 'monsterAttack', fromX: tx, fromY: ty, toX: 20, toY: 8, hit: true, dmg: 25, monName: 'red dragon' },
    ]);
    assert.equal(beats.length, 2);
    assert.equal(beats[0].delay, 0);
    assert.ok(beats[0].events.some((e) => e.type === 'polymorph'));
    assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
    assert.equal(beats[1].events[0].type, 'monsterAttack');
  } finally {
    Math.random = origRandom;
  }
});

test('spells and annihilation scrolls emit monsterHit, floatingText, and deduplicated kill sfx', () => {
  // 1. fireMissile killing two monsters emits two monsterHit(killed:true), two #fb923c floatingText, projectile, and 1 kill sfx
  {
    const g = new UlarnGame();
    g.startNewGame('b', 'SpellKillTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    for (let x = g.px + 1; x <= g.px + 5; x++) {
      lv.item[x][g.py] = 0;
      lv.mon[x][g.py] = 0;
    }
    lv.mon[g.px + 1][g.py] = MON_ID.KOBOLD;
    lv.hitp[g.px + 1][g.py] = 1;
    lv.mon[g.px + 2][g.py] = MON_ID.ORC;
    lv.hitp[g.px + 2][g.py] = 5;

    g.consumeEvents();
    g.fireMissile(14, 40, 'Your fireball scorches', 2, '#f97316');
    const events = g.consumeEvents();

    const hits = events.filter((e) => e.type === 'monsterHit');
    assert.equal(hits.length, 2);
    assert.deepEqual(
      hits.map((h) => ({ x: h.x, y: h.y, dmg: h.dmg, killed: h.killed })),
      [
        { x: g.px + 1, y: g.py, dmg: 1, killed: true },
        { x: g.px + 2, y: g.py, dmg: 5, killed: true },
      ],
    );
    const floats = events.filter((e) => e.type === 'floatingText');
    assert.equal(floats.length, 2);
    assert.ok(floats.every((f) => f.color === '#fb923c'));
    assert.ok(events.some((e) => e.type === 'projectile'));
    assert.equal(events.filter((e) => e.type === 'sfx' && e.name === 'kill').length, 1);
  }

  // 2. directSpell non-lethal hit vs lethal hit
  {
    const g = new UlarnGame();
    g.startNewGame('b', 'DirectSpellTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    const tx = g.px + 1;
    const ty = g.py;
    lv.item[tx][ty] = 0;
    lv.mon[tx][ty] = MON_ID.TROLL;
    lv.hitp[tx][ty] = 55;

    g.consumeEvents();
    g.directSpell(21, 15, 'The creature shrivels!', 2);
    let events = g.consumeEvents();
    let hit = events.find((e) => e.type === 'monsterHit');
    assert.ok(hit && hit.killed === false && hit.dmg === 15);
    let ft = events.find((e) => e.type === 'floatingText');
    assert.ok(ft && ft.text === '-15' && ft.color === '#f87171');
    assert.equal(events.filter((e) => e.type === 'sfx' && e.name === 'kill').length, 0);

    g.directSpell(21, 100, 'The creature shrivels!', 2);
    events = g.consumeEvents();
    hit = events.find((e) => e.type === 'monsterHit');
    assert.ok(hit && hit.killed === true && hit.dmg === 40);
    ft = events.find((e) => e.type === 'floatingText' && e.x === tx && e.y === ty);
    assert.ok(ft && ft.text === '-40' && ft.color === '#fb923c');
    assert.equal(events.filter((e) => e.type === 'sfx' && e.name === 'kill').length, 1);
  }

  // 3. omniSpell killing multiple monsters emits aoe, monsterHit per target, and 1 kill sfx
  {
    const g = new UlarnGame();
    g.startNewGame('b', 'OmniSpellTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    for (let x = g.px - 1; x <= g.px + 1; x++) {
      for (let y = g.py - 1; y <= g.py + 1; y++) lv.mon[x][y] = 0;
    }
    lv.mon[g.px + 1][g.py] = MON_ID.KOBOLD;
    lv.hitp[g.px + 1][g.py] = 1;
    lv.mon[g.px - 1][g.py] = MON_ID.GNOME;
    lv.hitp[g.px - 1][g.py] = 2;

    g.consumeEvents();
    g.omniSpell(19, 30, 'gasps in your poison cloud!', '#84cc16');
    const events = g.consumeEvents();
    assert.ok(events.some((e) => e.type === 'aoe' && e.color === '#84cc16'));
    const hits = events.filter((e) => e.type === 'monsterHit');
    assert.equal(hits.length, 2);
    assert.ok(hits.every((h) => h.killed === true));
    assert.equal(events.filter((e) => e.type === 'sfx' && e.name === 'kill').length, 1);
  }

  // 4. annihilateNearby emits aoe, killed monsterHit for normal monsters, non-killed for Demon Lords, and 1 kill sfx
  {
    const g = new UlarnGame();
    g.startNewGame('b', 'AnnihilateTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    for (let x = g.px - 1; x <= g.px + 1; x++) {
      for (let y = g.py - 1; y <= g.py + 1; y++) lv.mon[x][y] = 0;
    }
    lv.mon[g.px + 1][g.py] = MON_ID.ORC;
    lv.hitp[g.px + 1][g.py] = 5;
    lv.mon[g.px - 1][g.py] = MON_ID.DEMONLORD;
    lv.hitp[g.px - 1][g.py] = 150;

    g.consumeEvents();
    g.annihilateNearby();
    const events = g.consumeEvents();
    assert.ok(events.some((e) => e.type === 'aoe' && e.color === '#e879f9'));
    const orcHit = events.find((e) => e.type === 'monsterHit' && e.x === g.px + 1);
    const demonHit = events.find((e) => e.type === 'monsterHit' && e.x === g.px - 1);
    assert.ok(orcHit && orcHit.killed === true && orcHit.dmg === 5);
    assert.ok(demonHit && demonHit.killed === false && demonHit.dmg === 74);
    assert.equal(events.filter((e) => e.type === 'sfx' && e.name === 'kill').length, 1);
  }

  // 5. splitTurnEvents keeps monsterHit + kill sfx on Beat 1 before surviving monsterAttack on Beat 2
  {
    const beats = splitTurnEvents([
      { type: 'spellCast', code: 'mle', name: 'Magic Missile', color: '#60a5fa', fromX: 20, fromY: 8 },
      { type: 'monsterHit', fromX: 20, fromY: 8, x: 21, y: 8, dmg: 5, killed: true, color: '#60a5fa', monName: 'orc' },
      { type: 'floatingText', x: 21, y: 8, text: '-5', color: '#fb923c' },
      { type: 'sfx', name: 'kill' },
      { type: 'monsterAttack', fromX: 19, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 3, monName: 'kobold' },
      { type: 'sfx', name: 'hurt' },
    ]);
    assert.equal(beats.length, 2);
    assert.equal(beats[0].delay, 0);
    assert.ok(beats[0].events.some((e) => e.type === 'monsterHit'));
    assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'kill'));
    assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
    assert.equal(beats[1].events[0].type, 'monsterAttack');
  }
});

test('hero and monster healing emit heal events and sequence appropriately in splitTurnEvents', () => {
  // 1. Healing potion (case 1) emits heal both when wounded and at full HP (+1)
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'HealPotTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hpMax = 60;
    g.stats.hp = 20;
    g.consumeEvents();
    g.quaffPotion(1);
    let events = g.consumeEvents();
    let healEv = events.find((e) => e.type === 'heal');
    assert.ok(healEv, 'Expected heal event from wounded Healing potion');
    assert.equal(healEv.target, 'hero');
    assert.equal(healEv.source, 'potion');
    assert.ok(healEv.amount > 0);

    g.stats.hp = g.stats.hpMax;
    g.consumeEvents();
    g.quaffPotion(1);
    events = g.consumeEvents();
    healEv = events.find((e) => e.type === 'heal');
    assert.ok(healEv, 'Expected +1 heal event from full-HP Healing potion');
    assert.equal(healEv.target, 'hero');
    assert.equal(healEv.source, 'potion');
    assert.equal(healEv.amount, 1);
  }

  // 2. Instant healing potion (case 20) restores full HP and emits heal
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'InstantHealTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hpMax = 80;
    g.stats.hp = 35;
    g.consumeEvents();
    g.quaffPotion(20);
    const events = g.consumeEvents();
    const healEv = events.find((e) => e.type === 'heal');
    assert.ok(healEv, 'Expected heal event from Instant Healing potion');
    assert.equal(healEv.target, 'hero');
    assert.equal(healEv.source, 'potion');
    assert.equal(healEv.amount, 45);
    assert.equal(g.stats.hp, 80);
  }

  // 3. Cure Light Wounds / Heal spell (spellIdx 9) emits heal with source: spell
  {
    const g = new UlarnGame();
    g.startNewGame('b', 'HealSpellTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    for (let x = Math.max(0, g.px - 5); x <= Math.min(66, g.px + 5); x++) {
      for (let y = Math.max(0, g.py - 3); y <= Math.min(16, g.py + 3); y++) {
        lv.mon[x][y] = 0;
        lv.hitp[x][y] = 0;
      }
    }
    g.stats.level = 10;
    g.stats.int = 25;
    g.stats.hpMax = 100;
    g.stats.spells = 20;
    g.stats.spellMax = 20;
    g.spellKnown[9] = true;

    let healed = false;
    for (let attempt = 0; attempt < 20 && !healed; attempt++) {
      g.stats.hp = 40;
      g.stats.spells = 20;
      g.consumeEvents();
      g.executeSpell(9, 0);
      const events = g.consumeEvents();
      const healEv = events.find((e) => e.type === 'heal' && e.source === 'spell');
      if (healEv) {
        healed = true;
        assert.equal(healEv.target, 'hero');
        assert.equal(healEv.x, g.px);
        assert.equal(healEv.y, g.py);
        assert.ok(healEv.amount > 0);
      }
    }
    assert.ok(healed, 'Heal spell should succeed within 20 attempts');
  }

  // 4. Natural / ring regen() emits subtle heal when HP increases
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'RegenTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hpMax = 50;
    g.stats.hp = 40;
    g.stats.regen = 2;
    g.stats.regenCounter = 1;
    g.consumeEvents();
    g.regen();
    const events = g.consumeEvents();
    const healEv = events.find((e) => e.type === 'heal');
    assert.ok(healEv, 'Expected heal event on regen tick');
    assert.equal(healEv.target, 'hero');
    assert.equal(healEv.source, 'regen');
    assert.equal(healEv.subtle, true);
    assert.equal(healEv.amount, 2);
  }

  // 5. Life Protection rescue emits heal with showText: false
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'LifeProtHealTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.stats.hpMax = 50;
    g.stats.hp = 10;
    g.stats.lifeProt = 1;
    g.consumeEvents();
    g.loseHp(25);
    const events = g.consumeEvents();
    const healEv = events.find((e) => e.type === 'heal');
    assert.ok(healEv, 'Expected heal event on Life Protection rescue');
    assert.equal(healEv.target, 'hero');
    assert.equal(healEv.source, 'lifeProt');
    assert.equal(healEv.showText, false);
    assert.equal(healEv.amount, 50);
  }

  // 6. Monster Healing scroll (case 11) emits heal only for wounded monsters
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'MonHealScrollTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    for (let x = 0; x < 67; x++) {
      for (let y = 0; y < 17; y++) {
        lv.mon[x][y] = 0;
        lv.hitp[x][y] = 0;
      }
    }
    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = 2; // wounded (max 5)
    lv.mon[22][8] = MON_ID.KOBOLD;
    lv.hitp[22][8] = MONSTERS[MON_ID.KOBOLD].hp; // full HP
    g.consumeEvents();
    g.readScroll(11);
    const events = g.consumeEvents();
    const monHeals = events.filter((e) => e.type === 'heal');
    assert.equal(monHeals.length, 1);
    assert.equal(monHeals[0].target, 'monster');
    assert.equal(monHeals[0].source, 'scroll');
    assert.equal(monHeals[0].monId, MON_ID.ORC);
    assert.equal(monHeals[0].x, 21);
    assert.equal(monHeals[0].y, 8);
    assert.equal(monHeals[0].amount, MONSTERS[MON_ID.ORC].hp - 2);
  }

  // 7. Troll regeneration in stepSingleMonster emits subtle monster heal on even gtime
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'TrollRegenTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    for (let x = Math.max(0, g.px - 5); x <= Math.min(66, g.px + 5); x++) {
      for (let y = Math.max(0, g.py - 3); y <= Math.min(16, g.py + 3); y++) {
        lv.item[x][y] = 0;
        lv.mon[x][y] = 0;
        lv.hitp[x][y] = 0;
      }
    }
    const tx = g.px + 3;
    const ty = g.py;
    lv.mon[tx][ty] = MON_ID.TROLL;
    lv.hitp[tx][ty] = 10;
    g.gtime = 4; // even
    g.consumeEvents();
    g.stepSingleMonster(tx, ty);
    const events = g.consumeEvents();
    const healEv = events.find((e) => e.type === 'heal');
    assert.ok(healEv, 'Expected subtle heal event for regenerating Troll');
    assert.equal(healEv.target, 'monster');
    assert.equal(healEv.source, 'regen');
    assert.equal(healEv.monId, MON_ID.TROLL);
    assert.equal(healEv.amount, 1);
    assert.equal(healEv.subtle, true);
  }

  // 8. splitTurnEvents sequences active heals in Beat 1 before monsterAttack, but keeps passive regen unsplit
  {
    const potBeats = splitTurnEvents([
      { type: 'sfx', name: 'potion' },
      { type: 'heal', target: 'hero', x: 20, y: 8, amount: 25, source: 'potion' },
      { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 5 },
      { type: 'sfx', name: 'hurt' },
    ]);
    assert.equal(potBeats.length, 2);
    assert.equal(potBeats[0].delay, 0);
    assert.ok(potBeats[0].events.some((e) => e.type === 'heal'));
    assert.equal(potBeats[1].delay, PLAYER_TO_MONSTER_DELAY);
    assert.equal(potBeats[1].events[0].type, 'monsterAttack');

    const scrollBeats = splitTurnEvents([
      { type: 'sfx', name: 'magic' },
      { type: 'heal', target: 'monster', x: 21, y: 8, amount: 10, source: 'scroll', monId: MON_ID.ORC },
      { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 5 },
      { type: 'sfx', name: 'hurt' },
    ]);
    assert.equal(scrollBeats.length, 2);
    assert.equal(scrollBeats[0].delay, 0);
    assert.equal(scrollBeats[1].delay, PLAYER_TO_MONSTER_DELAY);

    const regenBeats = splitTurnEvents([
      { type: 'heal', target: 'monster', x: 21, y: 8, amount: 1, source: 'regen', monId: MON_ID.TROLL, subtle: true },
      { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 5 },
      { type: 'sfx', name: 'hurt' },
    ]);
    assert.equal(regenBeats.length, 1);
    assert.equal(regenBeats[0].delay, 0);
  }
});

test('dynamic monster appearances emit monsterAppear events and sequence properly in splitTurnEvents', () => {
  const clearArea = (g, cx = g.px, cy = g.py, rx = 5, ry = 3) => {
    const lv = g.currentLevel;
    for (let x = Math.max(1, cx - rx); x <= Math.min(MAXX - 2, cx + rx); x++) {
      for (let y = Math.max(1, cy - ry); y <= Math.min(MAXY - 2, cy + ry); y++) {
        lv.item[x][y] = 0;
        lv.mon[x][y] = 0;
        lv.hitp[x][y] = 0;
      }
    }
  };

  // 1. createMonsterNear emits monsterAppear matching placed tile and source
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'SummonTester', 0);
    g.enterLevel(1, 20, 8, true);
    clearArea(g);
    g.consumeEvents();
    g.createMonsterNear(MON_ID.GNOMEKING, 'throne');
    const events = g.consumeEvents();
    const ev = events.find((e) => e.type === 'monsterAppear');
    assert.ok(ev, 'Expected monsterAppear event from createMonsterNear');
    assert.equal(ev.monId, MON_ID.GNOMEKING);
    assert.equal(ev.source, 'throne');
    assert.equal(g.currentLevel.mon[ev.x][ev.y], MON_ID.GNOMEKING);
    assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'summon'));
  }

  // 2. Create Monster scroll (case 4) emits monsterAppear with source: scroll and summon sfx
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'ScrollSummonTester', 0);
    g.enterLevel(1, 20, 8, true);
    clearArea(g);
    g.consumeEvents();
    g.readScroll(4);
    const events = g.consumeEvents();
    const ev = events.find((e) => e.type === 'monsterAppear');
    assert.ok(ev, 'Expected monsterAppear event from Create Monster scroll');
    assert.equal(ev.source, 'scroll');
    assert.equal(g.currentLevel.mon[ev.x][ev.y], ev.monId);
    assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'summon'));
  }

  // 3. vaporizeRock adjacent to throne / altar emits monsterAppear
  {
    const g = new UlarnGame();
    g.startNewGame('b', 'VaporAppearTester', 0);
    g.enterLevel(1, 20, 8, true);
    clearArea(g);
    const lv = g.currentLevel;
    lv.item[g.px + 1][g.py] = OBJ.OTHRONE;
    g.consumeEvents();
    g.vaporizeRock();
    let events = g.consumeEvents();
    const throneEv = events.find((e) => e.type === 'monsterAppear');
    assert.ok(throneEv, 'Expected monsterAppear from vaporizing throne');
    assert.equal(throneEv.monId, MON_ID.GNOMEKING);
    assert.equal(throneEv.source, 'throne');
    assert.equal(throneEv.x, g.px + 1);
    assert.equal(throneEv.y, g.py);

    clearArea(g);
    lv.item[g.px + 1][g.py] = OBJ.OALTAR;
    g.consumeEvents();
    g.vaporizeRock();
    events = g.consumeEvents();
    const altarEvs = events.filter((e) => e.type === 'monsterAppear');
    assert.ok(altarEvs.length >= 2, 'Expected multiple monsterAppear events from vaporizing altar');
    assert.ok(altarEvs.every((e) => e.monId === MON_ID.DEMONPRINCE && e.source === 'altar'));
    assert.equal(events.filter((e) => e.type === 'sfx' && e.name === 'summon').length, 1);
  }

  // 4. teleportMonster emits monsterAppear at destination with source: teleport
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'TeleportMonTester', 0);
    g.enterLevel(1, 20, 8, true);
    clearArea(g);
    const lv = g.currentLevel;
    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = MONSTERS[MON_ID.ORC].hp;
    g.consumeEvents();
    g.teleportMonster(21, 8);
    const events = g.consumeEvents();
    const ev = events.find((e) => e.type === 'monsterAppear');
    assert.ok(ev, 'Expected monsterAppear event from teleportMonster');
    assert.equal(ev.monId, MON_ID.ORC);
    assert.equal(ev.source, 'teleport');
    assert.equal(lv.mon[ev.x][ev.y], MON_ID.ORC);
  }

  // 5. fillMonst returns { x, y } and finishTurn respawn emits monsterAppear with source: spawn
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'RespawnTester', 0);
    g.enterLevel(1, 20, 8, true);
    clearArea(g);
    const pos = fillMonst(g.currentLevel, MON_ID.KOBOLD, g.px, g.py);
    assert.ok(pos && typeof pos.x === 'number' && typeof pos.y === 'number');
    assert.equal(g.currentLevel.mon[pos.x][pos.y], MON_ID.KOBOLD);

    clearArea(g);
    g.timers.timeStop = 0;
    g.rmst = 1;
    g.hitFlag = true; // skip moveMonsters so only respawn is tested
    g.consumeEvents();
    g.finishTurn();
    const events = g.consumeEvents();
    const ev = events.find((e) => e.type === 'monsterAppear');
    assert.ok(ev, 'Expected monsterAppear event from finishTurn periodic respawn');
    assert.equal(ev.source, 'spawn');
    assert.equal(g.currentLevel.mon[ev.x][ev.y], ev.monId);
    assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'summon'));
  }

  // 6. Subtle passive lemming split and unseen teleport arrival suppress summon sfx, while visible teleport plays it
  {
    const g = new UlarnGame();
    g.startNewGame('f', 'SfxGateTester', 0);
    g.enterLevel(1, 20, 8, true);
    g.wizard = false;
    const lv = g.currentLevel;

    g.consumeEvents();
    g.emitMonsterAppear(21, 8, MON_ID.LEMMING, { source: 'split', subtle: true });
    let events = g.consumeEvents();
    assert.ok(events.some((e) => e.type === 'monsterAppear' && e.subtle === true));
    assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'summon'));

    lv.know[40][12] = 0;
    g.consumeEvents();
    g.emitMonsterAppear(40, 12, MON_ID.ORC, { source: 'teleport' });
    events = g.consumeEvents();
    assert.ok(events.some((e) => e.type === 'monsterAppear' && e.source === 'teleport'));
    assert.ok(!events.some((e) => e.type === 'sfx' && e.name === 'summon'));

    lv.know[21][8] = 1;
    g.consumeEvents();
    g.emitMonsterAppear(21, 8, MON_ID.ORC, { source: 'teleport' });
    events = g.consumeEvents();
    assert.ok(events.some((e) => e.type === 'sfx' && e.name === 'summon'));
  }

  // 7. splitTurnEvents puts active summons in Beat 1 ahead of monsterAttack, while passive sources stay unsplit
  {
    for (const source of ['altar', 'scroll']) {
      const beats = splitTurnEvents([
        { type: 'monsterAppear', x: 21, y: 8, monId: MON_ID.ORC, source },
        { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 5 },
        { type: 'sfx', name: 'hurt' },
      ]);
      assert.equal(beats.length, 2);
      assert.equal(beats[0].delay, 0);
      assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
    }

    for (const source of ['split', 'spawn', 'teleport']) {
      const beats = splitTurnEvents([
        { type: 'monsterAppear', x: 21, y: 8, monId: MON_ID.LEMMING, source },
        { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 2 },
        { type: 'sfx', name: 'hurt' },
      ]);
      assert.equal(beats.length, 1);
      assert.equal(beats[0].delay, 0);
    }
  }
});

test('is_debug() returns true only for local-machine hosts', () => {
  // True cases
  for (const host of [
    'localhost',
    'LOCALHOST',
    'localhost.',
    'app.localhost',
    '127.0.0.1',
    '127.0.1.1',
    '127.255.255.254',
    '::1',
    '[::1]',
    '0.0.0.0',
  ]) {
    assert.equal(is_debug({ protocol: 'http:', hostname: host }), true, `Expected true for host ${host}`);
  }
  assert.equal(is_debug({ protocol: 'file:', hostname: '' }), true, 'Expected true for file: protocol');

  // False cases
  for (const host of [
    'uchat.github.io',
    'example.com',
    'localhost.evil.com',
    'notlocalhost',
    '.localhost',
    '127.0.0.1.evil.com',
    '127.999.0.1',
    '192.168.1.10',
  ]) {
    assert.equal(is_debug({ protocol: 'https:', hostname: host }), false, `Expected false for host ${host}`);
  }
  assert.equal(is_debug({ protocol: 'https:', hostname: '' }), false, 'Expected false for empty https hostname');
  assert.equal(is_debug(null), false, 'Expected false for null location');
  assert.equal(is_debug(), false, 'Expected false in Node when globalThis.location is undefined');

  // Reading from globalThis.location
  const hadLocation = Object.prototype.hasOwnProperty.call(globalThis, 'location');
  const prevLocation = globalThis.location;
  try {
    globalThis.location = { protocol: 'http:', hostname: '127.0.0.1' };
    assert.equal(is_debug(), true);

    globalThis.location = { protocol: 'https:', hostname: 'uchat.github.io' };
    assert.equal(is_debug(), false);
  } finally {
    if (hadLocation) {
      globalThis.location = prevLocation;
    } else {
      delete globalThis.location;
    }
  }
});

test('debugToolbar lists only gallery/FX helpers and refuses to mount when is_debug() is false', () => {
  assert.deepEqual(
    DEBUG_TOOLBAR_ITEMS.map((item) => item.fnName),
    ['show_heroes', 'show_building', 'show_monsters', 'show_fixtures', 'show_items', 'show_fx'],
  );
  assert.ok(!DEBUG_TOOLBAR_ITEMS.some((item) => item.fnName === 'showStats' || item.fnName === 'clearStats'));

  assert.equal(initDebugToolbar(), null);

  const hadLocation = Object.prototype.hasOwnProperty.call(globalThis, 'location');
  const prevLocation = globalThis.location;
  try {
    globalThis.location = { protocol: 'https:', hostname: 'uchat.github.io' };
    assert.equal(initDebugToolbar(), null);
  } finally {
    if (hadLocation) {
      globalThis.location = prevLocation;
    } else {
      delete globalThis.location;
    }
  }
});

test('town fountain allows up to 5 combined drink/wash uses then stays dead all run, without affecting dungeon/volcano fountains', () => {
  assert.equal(TOWN_FOUNTAIN_MAX_USES, 5);

  const origRandom = Math.random;
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };

  try {
    // Return 0.5 so rnd(1501) avoids instant sleep death and rnd(12)=7 avoids random dungeon dry-up
    Math.random = () => 0.5;

    const g = new UlarnGame();
    g.startNewGame('f', 'FountainTester', 0);
    g.stats.hpMax = 100;
    g.stats.hp = 100;
    g.enterLevel(0, 33, 8, true);
    assert.equal(g.currentLevel.item[33][8], OBJ.OFOUNTAIN);

    // 1. Prompt hides remaining uses and Ignore does not consume a use
    g.lookForObject();
    assert.equal(g.pendingPrompt?.description, 'Crystal-clear magical water burbles from a carved basin.');
    g.resolvePrompt('i');
    assert.equal(g.worldFlags.townFountainUses || 0, 0);
    assert.equal(g.currentLevel.item[33][8], OBJ.OFOUNTAIN);

    // 2. Mix Drink & Wash for 4 combined uses
    g.lookForObject();
    assert.equal(g.resolvePrompt('d'), true);
    g.lookForObject();
    assert.equal(g.resolvePrompt('w'), true);
    g.lookForObject();
    assert.equal(g.resolvePrompt('d'), true);
    g.lookForObject();
    assert.equal(g.resolvePrompt('w'), true);

    assert.equal(g.worldFlags.townFountainUses, 4);
    assert.equal(g.currentLevel.item[33][8], OBJ.OFOUNTAIN);
    g.lookForObject();
    assert.equal(g.pendingPrompt?.description, 'Crystal-clear magical water burbles from a carved basin.');
    g.resolvePrompt('i');

    // 3. Save & reload mid-run preserves townFountainUses
    assert.equal(g.saveGame(), true);
    const reloaded = new UlarnGame();
    assert.equal(reloaded.loadGame(), true);
    assert.equal(reloaded.worldFlags.townFountainUses, 4);
    assert.equal(reloaded.currentLevel.item[33][8], OBJ.OFOUNTAIN);

    // 4. 5th combined use permanently dries up the Town fountain
    reloaded.lookForObject();
    assert.equal(reloaded.resolvePrompt('w'), true);
    assert.equal(reloaded.worldFlags.townFountainUses, 5);
    assert.equal(reloaded.currentLevel.item[33][8], OBJ.ODEADFOUNTAIN);
    assert.ok(reloaded.log.some((m) => m.text === 'The town fountain dries up and falls silent.'));

    reloaded.pendingPrompt = null;
    reloaded.lookForObject();
    assert.equal(reloaded.pendingPrompt, null);
    assert.ok(reloaded.log.some((m) => m.text === 'There is a dried-up dead fountain here.'));

    // Direct call guard when already exhausted
    reloaded.fountainDrink();
    reloaded.fountainWash();
    assert.equal(reloaded.worldFlags.townFountainUses, 5);
    assert.equal(reloaded.currentLevel.item[33][8], OBJ.ODEADFOUNTAIN);

    // 5. Leaving Town and returning keeps Town fountain dead
    reloaded.enterLevel(1, 20, 8, true);
    reloaded.enterLevel(0, 33, 8, true);
    assert.equal(reloaded.currentLevel.item[33][8], OBJ.ODEADFOUNTAIN);

    // 6. Regenerating Town mid-run (Alter Reality spell 37) keeps Town fountain dead
    reloaded.spellKnown[37] = true;
    reloaded.stats.spells = 10;
    reloaded.stats.spellMax = 10;
    reloaded.executeSpell(37);
    assert.equal(reloaded.currentLevel.item[33][8], OBJ.ODEADFOUNTAIN);

    // 7. Dungeon (level 1) & Volcano (level 16) fountains are NOT capped by the Town rule
    const clearNearbyMonsters = (lv, cx, cy) => {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          if (lv.mon[cx + dx]) lv.mon[cx + dx][cy + dy] = 0;
        }
      }
    };

    reloaded.enterLevel(1, 20, 8, true);
    clearNearbyMonsters(reloaded.currentLevel, 20, 8);
    reloaded.currentLevel.item[20][8] = OBJ.OFOUNTAIN;
    for (let i = 0; i < 6; i++) {
      reloaded.lookForObject();
      assert.ok(!reloaded.pendingPrompt?.description?.includes('uses left'));
      assert.equal(reloaded.resolvePrompt(i % 2 === 0 ? 'd' : 'w'), true);
      assert.equal(reloaded.currentLevel.item[20][8], OBJ.OFOUNTAIN);
    }

    reloaded.enterLevel(16, 20, 8, true);
    clearNearbyMonsters(reloaded.currentLevel, 20, 8);
    reloaded.currentLevel.item[20][8] = OBJ.OFOUNTAIN;
    for (let i = 0; i < 6; i++) {
      reloaded.lookForObject();
      assert.ok(!reloaded.pendingPrompt?.description?.includes('uses left'));
      assert.equal(reloaded.resolvePrompt(i % 2 === 0 ? 'w' : 'd'), true);
      assert.equal(reloaded.currentLevel.item[20][8], OBJ.OFOUNTAIN);
    }
    assert.equal(reloaded.worldFlags.townFountainUses, 5);

    // 8. Starting a brand-new run resets Town fountain uses and spawns a live fountain
    const fresh = new UlarnGame();
    fresh.startNewGame('f', 'FreshHero', 0);
    assert.equal(fresh.worldFlags.townFountainUses || 0, 0);
    assert.equal(fresh.levels[0].item[33][8], OBJ.OFOUNTAIN);
  } finally {
    Math.random = origRandom;
    globalThis.localStorage = prevStorage;
  }
});

test('FEATURES exposes centralized hold-repeat toggle switches as booleans', () => {
  assert.equal(typeof FEATURES.holdRepeatAttack, 'boolean');
  assert.equal(typeof FEATURES.holdRepeatSelfWait, 'boolean');
  assert.equal(typeof FEATURES.holdRepeatVisualFeedback, 'boolean');
  assert.equal(FEATURES.heroHealFloatingText, false);
});

test('spawnHealGlitter gates hero floating +HP text via heroHealFloatingText toggle while keeping glitter and monster +HP text', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'HealFxTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.currentLevel.know[21][8] = 1;
  g.currentLevel.mon[21][8] = MON_ID.TROLL;

  const mockCanvas = { getContext: () => ({}) };

  // 1. Default (heroHealFloatingText: false) -> hero heal emits glitter burst but no floating text
  const rOff = new IsoRenderer(mockCanvas, null, { ...FEATURES, heroHealFloatingText: false });
  rOff.spawnHealGlitter({ target: 'hero', x: g.px, y: g.py, amount: 1, source: 'regen', subtle: true }, g);
  assert.equal(rOff.glitterBursts.length, 1);
  assert.equal(rOff.floatingTexts.length, 0);

  // Monster heal still shows +HP floating text when heroHealFloatingText is false
  rOff.spawnHealGlitter({ target: 'monster', x: 21, y: 8, amount: 1, monId: MON_ID.TROLL, source: 'regen', subtle: true }, g);
  assert.equal(rOff.glitterBursts.length, 2);
  assert.equal(rOff.floatingTexts.length, 1);
  assert.equal(rOff.floatingTexts[0].text, '+1');

  // 2. Enabled (heroHealFloatingText: true) -> hero heal shows +HP floating text unless showText: false
  const rOn = new IsoRenderer(mockCanvas, null, { ...FEATURES, heroHealFloatingText: true });
  rOn.spawnHealGlitter({ target: 'hero', x: g.px, y: g.py, amount: 1, source: 'regen', subtle: true }, g);
  assert.equal(rOn.floatingTexts.length, 1);
  assert.equal(rOn.floatingTexts[0].text, '+1');

  rOn.spawnHealGlitter({ target: 'hero', x: g.px, y: g.py, amount: 50, source: 'lifeProt', showText: false }, g);
  assert.equal(rOn.floatingTexts.length, 1, 'showText: false still suppresses floating text when toggle is true');
});

test('HoldRepeatController repeats attacks on surviving monster and stops on kill without stepping onto tile', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'Tester', 0);
  g.enterLevel(1, 20, 8, true);
  const lv = g.currentLevel;
  for (let dx = -5; dx <= 5; dx++) {
    for (let dy = -3; dy <= 3; dy++) {
      if (lv.mon[20 + dx]) lv.mon[20 + dx][8 + dy] = 0;
    }
  }
  const tx = 21, ty = 8;
  lv.item[tx][ty] = 0;
  lv.mon[tx][ty] = MON_ID.LEMMING;
  lv.hitp[tx][ty] = 1;
  g.consumeEvents();

  const ctrl = new HoldRepeatController({
    holdRepeatAttack: true,
    holdRepeatSelfWait: false,
    holdRepeatVisualFeedback: false,
  });

  const pre = captureHoldPreState(g);
  const armed = ctrl.startAttack({
    pointerId: 1,
    pointerType: 'mouse',
    clientX: 100,
    clientY: 100,
    tileX: tx,
    tileY: ty,
    dir: 2,
    monId: MON_ID.LEMMING,
    preState: pre,
    events: [],
    game: g,
  });
  assert.equal(armed, true);
  assert.equal(ctrl.isActive, true);

  let attacks = 0;
  const executeTurn = (active) => {
    attacks++;
    // Keep hit deterministically missing for 2 swings, then kill on the 3rd
    if (attacks < 3) {
      return [];
    }
    lv.mon[tx][ty] = 0;
    lv.hitp[tx][ty] = 0;
    return [{ type: 'playerAttack', hit: true, killed: true }];
  };

  // Before initial delay elapses, no repeat turn fires
  assert.equal(ctrl.update(HOLD_INITIAL_DELAY * 0.5, { game: g, canStep: true, executeTurn }), false);
  assert.equal(attacks, 0);

  // While combat beats are still playing (canStep=false), countdown pauses without canceling
  assert.equal(ctrl.update(HOLD_INITIAL_DELAY, { game: g, canStep: false, executeTurn }), false);
  assert.equal(attacks, 0);
  assert.equal(ctrl.isActive, true);

  // Initial delay completes -> 1st repeat swing
  assert.equal(ctrl.update(HOLD_INITIAL_DELAY, { game: g, canStep: true, executeTurn }), true);
  assert.equal(attacks, 1);
  assert.equal(ctrl.isActive, true);

  // Subsequent interval -> 2nd repeat swing
  assert.equal(ctrl.update(HOLD_REPEAT_INTERVAL, { game: g, canStep: true, executeTurn }), true);
  assert.equal(attacks, 2);
  assert.equal(ctrl.isActive, true);

  // 3rd repeat swing kills monster -> hold automatically cancels and hero stays at (20, 8)
  assert.equal(ctrl.update(HOLD_REPEAT_INTERVAL, { game: g, canStep: true, executeTurn }), true);
  assert.equal(attacks, 3);
  assert.equal(ctrl.isActive, false);
  assert.equal(g.px, 20);
  assert.equal(g.py, 8);
});

test('HoldRepeatController attack safety stops on metamorph, low/heavy HP loss, dulling, specials, and drag/tile exit', () => {
  const setup = () => {
    const g = new UlarnGame();
    g.startNewGame('f', 'Tester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    lv.item[21][8] = 0;
    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = 10;
    g.stats.hpMax = 20;
    g.stats.hp = 20;
    const ctrl = new HoldRepeatController({
      holdRepeatAttack: true,
      holdRepeatSelfWait: false,
      holdRepeatVisualFeedback: false,
    });
    ctrl.startAttack({
      pointerId: 7,
      pointerType: 'mouse',
      clientX: 200,
      clientY: 200,
      tileX: 21,
      tileY: 8,
      dir: 2,
      monId: MON_ID.ORC,
      preState: captureHoldPreState(g),
      events: [],
      game: g,
    });
    return { g, lv, ctrl };
  };

  // (a) Monster ID changes (e.g., metamorph)
  {
    const { g, lv, ctrl } = setup();
    ctrl.update(HOLD_INITIAL_DELAY, {
      game: g,
      executeTurn: () => {
        lv.mon[21][8] = MON_ID.BRONZEDRAGON;
        return [];
      },
    });
    assert.equal(ctrl.isActive, false);
  }

  // (b1) Heavy single-turn HP loss (>= 25% of hpMax)
  {
    const { g, ctrl } = setup();
    ctrl.update(HOLD_INITIAL_DELAY, {
      game: g,
      executeTurn: () => {
        g.stats.hp = 15; // lost 5 of 20 (25%)
        return [];
      },
    });
    assert.equal(ctrl.isActive, false);
  }

  // (b2) Low HP (<= 30% of hpMax)
  {
    const { g, ctrl } = setup();
    g.stats.hp = 8;
    ctrl.update(HOLD_INITIAL_DELAY, {
      game: g,
      executeTurn: () => {
        g.stats.hp = 6; // lost 2 (< 25%), but now at 30% of 20
        return [];
      },
    });
    assert.equal(ctrl.isActive, false);
  }

  // (c) Weapon dulling (wieldArg decreased)
  {
    const { g, ctrl } = setup();
    ctrl.update(HOLD_INITIAL_DELAY, {
      game: g,
      executeTurn: () => {
        g.iven[g.wield].arg -= 1;
        return [];
      },
    });
    assert.equal(ctrl.isActive, false);
  }

  // (d) Special monster attack events
  for (const evType of ['playerDebuff', 'monsterTheft', 'monsterPsionics', 'monsterBreath']) {
    const { g, ctrl } = setup();
    ctrl.update(HOLD_INITIAL_DELAY, {
      game: g,
      executeTurn: () => [{ type: evType }],
    });
    assert.equal(ctrl.isActive, false, `Should stop on ${evType}`);
  }

  // (e) Pointer drag / tile exit: mouse cancels on tile exit; touch tolerates <= 10px wobble
  {
    const { ctrl } = setup();
    ctrl.onPointerMove(7, 202, 202, { x: 22, y: 8 });
    assert.equal(ctrl.isActive, false, 'Mouse hold cancels when moving onto another tile');
  }
  {
    const { g, ctrl } = setup();
    ctrl.startAttack({
      pointerId: 9,
      pointerType: 'touch',
      clientX: 200,
      clientY: 200,
      tileX: 21,
      tileY: 8,
      dir: 2,
      monId: MON_ID.ORC,
      preState: captureHoldPreState(g),
      events: [],
      game: g,
    });
    ctrl.onPointerMove(9, 206, 204, { x: 22, y: 8 }); // dist ~7.2px <= 10px slop
    assert.equal(ctrl.isActive, true, 'Touch hold tolerates small finger wobble');
    ctrl.onPointerMove(9, 215, 204, { x: 22, y: 8 }); // dist ~15.5px > 10px slop on different tile
    assert.equal(ctrl.isActive, false, 'Touch hold cancels when finger leaves tile past slop');
  }
});

test('HoldRepeatController holdRepeatSelfWait toggle gates self-tile waiting and stops on damage', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'Tester', 0);
  g.enterLevel(1, 20, 8, true);
  g.stats.hpMax = 20;
  g.stats.hp = 15;

  // Disabled when holdRepeatSelfWait is false
  const disabledCtrl = new HoldRepeatController({
    holdRepeatAttack: true,
    holdRepeatSelfWait: false,
    holdRepeatVisualFeedback: false,
  });
  assert.equal(disabledCtrl.startWait({
    pointerId: 1,
    tileX: 20,
    tileY: 8,
    preState: captureHoldPreState(g),
    events: [],
    game: g,
  }), false);
  assert.equal(disabledCtrl.isActive, false);

  // Enabled when holdRepeatSelfWait is true
  const enabledCtrl = new HoldRepeatController({
    holdRepeatAttack: true,
    holdRepeatSelfWait: true,
    holdRepeatVisualFeedback: false,
  });
  assert.equal(enabledCtrl.startWait({
    pointerId: 2,
    tileX: 20,
    tileY: 8,
    preState: captureHoldPreState(g),
    events: [],
    game: g,
  }), true);
  assert.equal(enabledCtrl.isActive, true);

  let waits = 0;
  enabledCtrl.update(HOLD_INITIAL_DELAY, {
    game: g,
    executeTurn: () => {
      waits++;
      return [];
    },
  });
  assert.equal(waits, 1);
  assert.equal(enabledCtrl.isActive, true);

  // Stops immediately if player takes damage while waiting
  enabledCtrl.update(HOLD_REPEAT_INTERVAL, {
    game: g,
    executeTurn: () => {
      waits++;
      g.stats.hp -= 1;
      return [{ type: 'monsterAttack', hit: true, dmg: 1 }];
    },
  });
  assert.equal(waits, 2);
  assert.equal(enabledCtrl.isActive, false);
});

test('HoldRepeatController holdRepeatVisualFeedback toggle gates indicator and tracks charge-up vs repeat', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'Tester', 0);
  g.enterLevel(1, 20, 8, true);
  g.currentLevel.mon[21][8] = MON_ID.LEMMING;

  const features = {
    holdRepeatAttack: true,
    holdRepeatSelfWait: false,
    holdRepeatVisualFeedback: false,
  };
  const ctrl = new HoldRepeatController(features);
  ctrl.startAttack({
    pointerId: 3,
    tileX: 21,
    tileY: 8,
    dir: 2,
    monId: MON_ID.LEMMING,
    preState: captureHoldPreState(g),
    events: [],
    game: g,
  });

  // Hidden when switch is off
  ctrl.update(HOLD_INDICATOR_MIN_TIME + 0.05, { game: g, executeTurn: () => [] });
  assert.equal(ctrl.getIndicator(), null);

  // Visible when switch is on, but suppressed before HOLD_INDICATOR_MIN_TIME
  features.holdRepeatVisualFeedback = true;
  ctrl.startAttack({
    pointerId: 4,
    tileX: 21,
    tileY: 8,
    dir: 2,
    monId: MON_ID.LEMMING,
    preState: captureHoldPreState(g),
    events: [],
    game: g,
  });
  ctrl.update(HOLD_INDICATOR_MIN_TIME * 0.5, { game: g, executeTurn: () => [] });
  assert.equal(ctrl.getIndicator(), null);

  // Charging state after HOLD_INDICATOR_MIN_TIME
  ctrl.update(HOLD_INDICATOR_MIN_TIME, { game: g, executeTurn: () => [] });
  const charging = ctrl.getIndicator();
  assert.ok(charging);
  assert.equal(charging.x, 21);
  assert.equal(charging.y, 8);
  assert.equal(charging.mode, 'attack');
  assert.equal(charging.repeating, false);
  assert.ok(charging.progress > 0 && charging.progress < 1);

  // Repeating state once initial delay completes
  ctrl.update(HOLD_INITIAL_DELAY, { game: g, executeTurn: () => [] });
  const repeating = ctrl.getIndicator();
  assert.ok(repeating);
  assert.equal(repeating.repeating, true);
  assert.equal(repeating.progress, 1);
});

test('getMonsterDiaryInfo covers all 65 monsters factually with no spoiler hints', () => {
  assert.equal(getMonsterDiaryInfo(0), null);
  assert.equal(getMonsterDiaryInfo(-1), null);
  assert.equal(getMonsterDiaryInfo(999), null);

  const forbiddenTerms = [
    'Cube of Undead',
    'Eye of Larn',
    'Fire Resistance',
    'Dragon Slaying',
    'Vorpal',
    'Staff of Power',
    'Undead Protection',
    'Spirit Protection',
    'Thief',
  ];

  for (let id = 1; id < MONSTERS.length; id++) {
    const info = getMonsterDiaryInfo(id);
    assert.ok(info, `Missing diary info for monster #${id}`);
    assert.equal(info.id, id);
    assert.equal(info.hp, MONSTERS[id].hp);
    assert.equal(info.ac, MONSTERS[id].ac);
    assert.equal(info.damage, MONSTERS[id].dam);
    assert.equal(info.exp, MONSTERS[id].exp);
    assert.ok(info.abilities.length > 0, `Monster #${id} should have at least one ability entry`);
    const joined = info.abilities.map((a) => `${a.label}: ${a.detail}`).join(' ');
    for (const term of forbiddenTerms) {
      assert.ok(!joined.includes(term), `Diary info for #${id} should not leak hint "${term}"`);
    }
  }

  assert.ok(getMonsterDiaryInfo(MON_ID.RUSTMONSTER).abilities.some((a) => a.label === 'Rust'));
  assert.ok(getMonsterDiaryInfo(MON_ID.RUSTMONSTER).abilities.some((a) => a.label === 'Weapon Dulling'));
  assert.ok(getMonsterDiaryInfo(MON_ID.TROLL).abilities.some((a) => a.label === 'Regeneration'));
  assert.ok(getMonsterDiaryInfo(MON_ID.WRAITH).abilities.some((a) => a.label === 'Life Drain'));
  assert.ok(getMonsterDiaryInfo(MON_ID.LEMMING).abilities.some((a) => a.label === 'Swarm'));
  assert.ok(getMonsterDiaryInfo(MON_ID.ELF).abilities.some((a) => a.label === 'Archery'));
  assert.ok(getMonsterDiaryInfo(MON_ID.METAMORPH).abilities.some((a) => a.label === 'Shapeshift'));
  assert.ok(getMonsterDiaryInfo(MON_ID.DEMONPRINCE).abilities.some((a) => a.label === 'Wall Phasing'));
  assert.ok(getMonsterDiaryInfo(MON_ID.LUCIFER).abilities.some((a) => a.label === 'Spell Reflect'));
});

test('Monster Diary records only actual combat kills, clears on new game, and persists across save/load', () => {
  const g = new UlarnGame();
  g.startNewGame('h', 'Slayer', 0); // Lance of Death
  g.enterLevel(1, 20, 8, true);
  const lv = g.currentLevel;

  // Clear nearby monsters/items for deterministic checks
  for (let x = 15; x <= 25; x++) {
    for (let y = 3; y <= 13; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }

  assert.deepEqual(g.monsterDiary, {});
  assert.equal(g.monsterDiaryUnread, false);

  // 1. Melee kill via hitMonster -> hitMon records entry and marks unread
  g.stats.dex = 40;
  lv.mon[21][8] = MON_ID.ORC;
  lv.hitp[21][8] = MONSTERS[MON_ID.ORC].hp;
  g.hitMonster(21, 8);
  assert.equal(g.monsterDiary[MON_ID.ORC].kills, 1);
  assert.equal(g.monsterDiaryUnread, true);

  // Reading diary clears unread flag; killing same species again does not re-trigger unread
  g.markMonsterDiaryRead();
  assert.equal(g.monsterDiaryUnread, false);
  lv.mon[21][8] = MON_ID.ORC;
  lv.hitp[21][8] = MONSTERS[MON_ID.ORC].hp;
  g.hitMonster(21, 8);
  assert.equal(g.monsterDiary[MON_ID.ORC].kills, 2);
  assert.equal(g.monsterDiaryUnread, false);

  // 2. Combat spell kill via applySpellHit -> hitMon records new species
  lv.mon[22][8] = MON_ID.KOBOLD;
  lv.hitp[22][8] = MONSTERS[MON_ID.KOBOLD].hp;
  const spellRes = g.applySpellHit(22, 8, 50, { emitKillSfx: false });
  assert.equal(spellRes.killed, true);
  assert.equal(g.monsterDiary[MON_ID.KOBOLD].kills, 1);
  assert.equal(g.monsterDiaryUnread, true);
  g.markMonsterDiaryRead();

  // 3. Annihilation spell kill via annihilateNearby records non-demon kills
  lv.mon[20][9] = MON_ID.GNOME;
  lv.hitp[20][9] = MONSTERS[MON_ID.GNOME].hp;
  g.annihilateNearby();
  assert.equal(g.monsterDiary[MON_ID.GNOME].kills, 1);
  assert.equal(g.monsterDiaryUnread, true);
  g.markMonsterDiaryRead();

  // 4. Non-fight deaths must NOT be recorded in Monster Diary
  // 4a. Sphere of Annihilation (moveSpheres)
  lv.mon[23][8] = MON_ID.YETI;
  lv.hitp[23][8] = MONSTERS[MON_ID.YETI].hp;
  lv.spheres.push({ x: 22, y: 8, dir: 2, life: 5 });
  // Fix random dir wobble? Instead test both moveSpheres and monster stepping into sphere directly:
  lv.mon[24][8] = MON_ID.ZOMBIE;
  lv.hitp[24][8] = MONSTERS[MON_ID.ZOMBIE].hp;
  lv.item[25][8] = OBJ.OANNIHILATION;
  g.performMonsterMove(24, 8, 25, 8);
  assert.equal(lv.mon[25][8], 0);
  assert.equal(g.monsterDiary[MON_ID.ZOMBIE], undefined);

  // Move sphere directly onto Yeti (force deterministic step by putting sphere adjacent with life)
  const origRandom = Math.random;
  Math.random = () => 0.9; // avoid rnd(10) < 3 random dir change
  try {
    lv.spheres = [{ x: 22, y: 8, dir: 2, life: 5 }];
    lv.item[22][8] = OBJ.OANNIHILATION;
    g.moveSpheres();
  } finally {
    Math.random = origRandom;
  }
  assert.equal(lv.mon[23][8], 0);
  assert.equal(g.monsterDiary[MON_ID.YETI], undefined);
  lv.spheres = [];

  // 4b. Pit fall
  lv.mon[18][8] = MON_ID.JACKAL;
  lv.hitp[18][8] = MONSTERS[MON_ID.JACKAL].hp;
  lv.item[19][8] = OBJ.OPIT;
  g.performMonsterMove(18, 8, 19, 8);
  assert.equal(lv.mon[19][8], 0);
  assert.equal(g.monsterDiary[MON_ID.JACKAL], undefined);

  // 4c. Arrow / dart trap kill
  lv.mon[17][8] = MON_ID.SNAKE;
  lv.hitp[17][8] = 1;
  lv.item[18][9] = OBJ.OTRAPARROW;
  g.performMonsterMove(17, 8, 18, 9);
  assert.equal(lv.mon[18][9], 0);
  assert.equal(g.monsterDiary[MON_ID.SNAKE], undefined);

  // 4d. Leprechaun gold theft & vanish
  g.stats.gold = 100;
  lv.mon[21][7] = MON_ID.LEPRECHAUN;
  lv.hitp[21][7] = MONSTERS[MON_ID.LEPRECHAUN].hp;
  const vanished = g.specialAttack(8, 21, 7, MONSTERS[MON_ID.LEPRECHAUN]);
  assert.equal(vanished, true);
  assert.equal(lv.mon[21][7], 0);
  assert.equal(g.monsterDiary[MON_ID.LEPRECHAUN], undefined);

  // 4e. Genocide scroll
  lv.mon[16][8] = MON_ID.HOBGOBLIN;
  lv.hitp[16][8] = MONSTERS[MON_ID.HOBGOBLIN].hp;
  g.genocideMonster(MON_ID.HOBGOBLIN);
  assert.equal(lv.mon[16][8], 0);
  assert.equal(g.monsterDiary[MON_ID.HOBGOBLIN], undefined);
  assert.equal(g.monsterDiaryUnread, false);

  // Sorting check: ORC (kills=2, lv=2, lastOrder=2), KOBOLD (kills=1, lv=1, lastOrder=3), GNOME (kills=1, lv=1, lastOrder=4)
  assert.deepEqual(
    getMonsterDiaryEntries(g.monsterDiary, 'recent').map((e) => e.id),
    [MON_ID.GNOME, MON_ID.KOBOLD, MON_ID.ORC],
  );
  assert.deepEqual(
    getMonsterDiaryEntries(g.monsterDiary, 'kills').map((e) => e.id),
    [MON_ID.ORC, MON_ID.GNOME, MON_ID.KOBOLD],
  );
  assert.deepEqual(
    getMonsterDiaryEntries(g.monsterDiary, 'level').map((e) => e.id),
    [MON_ID.ORC, MON_ID.GNOME, MON_ID.KOBOLD],
  );
  assert.deepEqual(
    getMonsterDiaryEntries(g.monsterDiary, 'name').map((e) => e.id),
    [MON_ID.GNOME, MON_ID.KOBOLD, MON_ID.ORC],
  );

  // 5. Save / Load persistence + legacy save fallback
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    assert.equal(g.saveGame(), true);
    const reloaded = new UlarnGame();
    assert.equal(reloaded.loadGame(), true);
    assert.deepEqual(reloaded.monsterDiary, g.monsterDiary);
    assert.equal(reloaded.monsterDiarySeq, g.monsterDiarySeq);
    assert.equal(reloaded.monsterDiaryUnread, false);

    // Legacy save without monsterDiary field defaults cleanly to {}
    const slotKey = UlarnGame.getSlotKey(g.classId);
    const parsed = JSON.parse(store.get(slotKey));
    delete parsed.monsterDiary;
    delete parsed.monsterDiarySeq;
    store.set(slotKey, JSON.stringify(parsed));
    const legacyLoaded = new UlarnGame();
    assert.equal(legacyLoaded.loadGame(), true);
    assert.deepEqual(legacyLoaded.monsterDiary, {});
    assert.equal(legacyLoaded.monsterDiarySeq, 0);
  } finally {
    globalThis.localStorage = prevStorage;
  }

  // 6. Starting a new game clears the diary completely
  g.startNewGame('f', 'Fresh', 0);
  assert.deepEqual(g.monsterDiary, {});
  assert.equal(g.monsterDiarySeq, 0);
  assert.equal(g.monsterDiaryUnread, false);
  assert.deepEqual(getMonsterDiaryEntries(g.monsterDiary), []);
});

test('Lightning (lit) emits lightning projectile style and sfx while keeping Pulverization separate', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'StormMage', 0);
  g.enterLevel(1, 20, 8, true);
  g.wizard = true;
  g.stats.level = 20;
  g.stats.int = 99;
  g.stats.spells = 20;
  g.stats.spellMax = 20;

  const lv = g.currentLevel;
  for (let x = 15; x <= 26; x++) {
    for (let y = 5; y <= 11; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }
  lv.item[23][8] = OBJ.OWALL;

  // 1. Casting lit (spellIdx 22) emits projectile(style: 'lightning') and sfx('lightning') without sfx('spell')
  let castEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 20;
    g.consumeEvents();
    g.executeSpell(22, 2); // east (+1, 0)
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      castEvents = evs;
      break;
    }
  }
  assert.ok(castEvents, 'Expected lit cast to succeed within 20 attempts');
  const litProj = castEvents.find((e) => e.type === 'projectile');
  assert.ok(litProj, 'Expected projectile event for lit');
  assert.equal(litProj.style, 'lightning');
  assert.equal(litProj.color, '#fde047');
  assert.ok(castEvents.some((e) => e.type === 'sfx' && e.name === 'lightning'), 'Expected lightning sfx');
  assert.ok(!castEvents.some((e) => e.type === 'sfx' && e.name === 'spell'), 'Expected generic spell sfx to be replaced');

  // 2. Casting lit while confused emits spellFizzle + fizzle sfx, and neither lightning sfx nor projectile
  g.timers.confuse = 5;
  g.stats.spells = 20;
  g.consumeEvents();
  g.executeSpell(22, 2);
  const confusedEvents = g.consumeEvents();
  assert.ok(confusedEvents.some((e) => e.type === 'spellFizzle' && e.reason === 'confused'));
  assert.ok(confusedEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.ok(!confusedEvents.some((e) => e.type === 'sfx' && e.name === 'lightning'));
  assert.ok(!confusedEvents.some((e) => e.type === 'projectile'));
  g.timers.confuse = 0;

  // 3. Scroll of Pulverization (isScrollRay with spellIdx 22) does NOT emit style: 'lightning' or lightning sfx
  g.consumeEvents();
  g.pendingDirection = { spellIdx: 22, code: 'pulv', name: 'Pulverization', isScrollRay: true };
  g.castSpellInDirection(2);
  const pulvEvents = g.consumeEvents();
  const pulvProj = pulvEvents.find((e) => e.type === 'projectile');
  assert.ok(pulvProj, 'Expected projectile event for Pulverization');
  assert.equal(pulvProj.style, undefined);
  assert.equal(pulvProj.color, '#f43f5e');
  assert.ok(!pulvEvents.some((e) => e.type === 'sfx' && e.name === 'lightning'));

  // 4. splitTurnEvents sequences lightning projectile & sfx in Beat 1 ahead of monsterAttack in Beat 2
  const beats = splitTurnEvents([
    { type: 'spellCast', code: 'lit', name: 'Lightning', color: '#fde047', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'lightning' },
    { type: 'projectile', path: [{ x: 20, y: 8 }, { x: 22, y: 8 }], color: '#fde047', style: 'lightning' },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'projectile' && e.style === 'lightning'));
  assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'lightning'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('Cloud Kill (ckl) emits cloudkill aoe style and sfx while keeping Flood and Magic Fire separate', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'VenomMage', 0);
  g.enterLevel(1, 20, 8, true);
  g.wizard = true;
  g.stats.level = 20;
  g.stats.int = 99;
  g.stats.spells = 20;
  g.stats.spellMax = 20;

  const lv = g.currentLevel;
  for (let x = 15; x <= 25; x++) {
    for (let y = 5; y <= 11; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }

  // 1. Casting ckl (spellIdx 19) emits aoe(style: 'cloudkill') and sfx('cloudkill') without sfx('spell')
  let castEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 20;
    g.consumeEvents();
    g.executeSpell(19, 0);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      castEvents = evs;
      break;
    }
  }
  assert.ok(castEvents, 'Expected ckl cast to succeed within 20 attempts');
  const cklAoe = castEvents.find((e) => e.type === 'aoe');
  assert.ok(cklAoe, 'Expected aoe event for ckl');
  assert.equal(cklAoe.style, 'cloudkill');
  assert.equal(cklAoe.color, '#84cc16');
  assert.ok(castEvents.some((e) => e.type === 'sfx' && e.name === 'cloudkill'), 'Expected cloudkill sfx');
  assert.ok(!castEvents.some((e) => e.type === 'sfx' && e.name === 'spell'), 'Expected generic spell sfx to be replaced');

  // 2. Casting ckl during timeStop emits spellFizzle + fizzle sfx, and neither cloudkill sfx nor aoe
  g.timers.timeStop = 5;
  g.stats.spells = 20;
  g.consumeEvents();
  g.executeSpell(19, 0);
  const stoppedEvents = g.consumeEvents();
  assert.ok(stoppedEvents.some((e) => e.type === 'spellFizzle' && e.reason === 'timeStop'));
  assert.ok(stoppedEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.ok(!stoppedEvents.some((e) => e.type === 'sfx' && e.name === 'cloudkill'));
  assert.ok(!stoppedEvents.some((e) => e.type === 'aoe'));
  g.timers.timeStop = 0;

  // 3. omniSpell for Flood (25) and Magic Fire (31) emits aoe without style: 'cloudkill' or cloudkill sfx
  for (const [idx, verb, color] of [
    [25, 'struggles for air in your flood!', '#0ea5e9'],
    [31, 'cringes in your curtain of magic fire!', '#ef4444'],
  ]) {
    g.consumeEvents();
    g.omniSpell(idx, 35, verb, color);
    const evs = g.consumeEvents();
    const aoeEv = evs.find((e) => e.type === 'aoe');
    assert.ok(aoeEv, `Expected aoe event for spellIdx ${idx}`);
    assert.equal(aoeEv.style, undefined);
    assert.equal(aoeEv.color, color);
    assert.ok(!evs.some((e) => e.type === 'sfx' && e.name === 'cloudkill'));
  }

  // 4. splitTurnEvents sequences cloudkill aoe & sfx in Beat 1 ahead of monsterAttack in Beat 2
  const beats = splitTurnEvents([
    { type: 'spellCast', code: 'ckl', name: 'Cloud Kill', color: '#84cc16', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'cloudkill' },
    { type: 'aoe', x: 20, y: 8, color: '#84cc16', style: 'cloudkill' },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'aoe' && e.style === 'cloudkill'));
  assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'cloudkill'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('Invisibility (inv) emits spellCast(inv) and invis sfx while setting timers.invis', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'ShadeMage', 0);
  g.enterLevel(1, 20, 8, true);
  g.wizard = true;
  g.stats.level = 20;
  g.stats.int = 99;
  g.stats.spells = 20;
  g.stats.spellMax = 20;

  const lv = g.currentLevel;
  for (let x = 15; x <= 25; x++) {
    for (let y = 5; y <= 11; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }

  // 1. Casting inv (spellIdx 13) sets timers.invis, emits spellCast(inv) and sfx('invis') without sfx('spell')
  let castEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.timers.invis = 0;
    g.stats.spells = 20;
    g.consumeEvents();
    g.executeSpell(13, 0);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      castEvents = evs;
      break;
    }
  }
  assert.ok(castEvents, 'Expected inv cast to succeed within 20 attempts');
  assert.ok(g.timers.invis > 0, 'Expected timers.invis to be set');
  const invCast = castEvents.find((e) => e.type === 'spellCast');
  assert.ok(invCast, 'Expected spellCast event for inv');
  assert.equal(invCast.code, 'inv');
  assert.equal(invCast.color, '#e2e8f0');
  assert.ok(castEvents.some((e) => e.type === 'sfx' && e.name === 'invis'), 'Expected invis sfx');
  assert.ok(!castEvents.some((e) => e.type === 'sfx' && e.name === 'spell'), 'Expected generic spell sfx to be replaced');

  // 2. Casting inv during timeStop emits spellFizzle + fizzle sfx, no invis sfx, and leaves timers.invis === 0
  g.timers.invis = 0;
  g.timers.timeStop = 5;
  g.stats.spells = 20;
  g.consumeEvents();
  g.executeSpell(13, 0);
  const stoppedEvents = g.consumeEvents();
  assert.equal(g.timers.invis, 0);
  assert.ok(stoppedEvents.some((e) => e.type === 'spellFizzle' && e.reason === 'timeStop'));
  assert.ok(stoppedEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.ok(!stoppedEvents.some((e) => e.type === 'sfx' && e.name === 'invis'));
  g.timers.timeStop = 0;

  // 3. splitTurnEvents sequences spellCast(inv) & sfx('invis') in Beat 1 ahead of monsterAttack in Beat 2
  const beats = splitTurnEvents([
    { type: 'spellCast', code: 'inv', name: 'Invisibility', color: '#e2e8f0', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'invis' },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'spellCast' && e.code === 'inv'));
  assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'invis'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('direct hero buff spells define theme colors and map cleanly to HERO_BUFF_SPELL_FX', () => {
  const expectedCodes = ['can', 'cbl', 'chm', 'dex', 'enl', 'glo', 'has', 'per', 'pro', 'str', 'wtw'];
  assert.deepEqual(Object.keys(HERO_BUFF_SPELL_FX).sort(), expectedCodes);

  for (const code of expectedCodes) {
    const sp = SPELLS.find((s) => s.code === code);
    assert.ok(sp, `Expected spell "${code}" in SPELLS`);
    assert.equal(typeof sp.color, 'string');
    assert.ok(sp.color.length > 0);
    const fx = HERO_BUFF_SPELL_FX[code];
    assert.ok(Array.isArray(fx.palette) && fx.palette.length > 0);
    assert.equal(typeof fx.ringStroke, 'string');
    assert.equal(typeof fx.ringFill, 'string');
  }

  const g = new UlarnGame();
  g.startNewGame('b', 'BuffMage', 0);
  g.enterLevel(1, 20, 8, true);
  g.wizard = true;
  g.stats.level = 20;
  g.stats.int = 99;
  g.stats.spells = 20;
  g.stats.spellMax = 20;

  const lv = g.currentLevel;
  for (let x = 15; x <= 25; x++) {
    for (let y = 5; y <= 11; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }

  // Casting str (spellIdx 7) emits spellCast(str, #f97316) with no floatingText and sequences in Beat 1
  let castEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.stats.spells = 20;
    g.consumeEvents();
    g.executeSpell(7, 0);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      castEvents = evs;
      break;
    }
  }
  assert.ok(castEvents, 'Expected str cast to succeed within 20 attempts');
  const strCast = castEvents.find((e) => e.type === 'spellCast');
  assert.ok(strCast);
  assert.equal(strCast.code, 'str');
  assert.equal(strCast.color, '#f97316');
  assert.ok(!castEvents.some((e) => e.type === 'floatingText'));

  const beats = splitTurnEvents([
    ...castEvents,
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'spellCast' && e.code === 'str'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);

  // Fizzle during timeStop carries str's theme color and emits no spellCast
  g.timers.timeStop = 5;
  g.stats.spells = 20;
  g.consumeEvents();
  g.executeSpell(7, 0);
  const stoppedEvents = g.consumeEvents();
  const fizzleEv = stoppedEvents.find((e) => e.type === 'spellFizzle');
  assert.ok(fizzleEv);
  assert.equal(fizzleEv.color, '#f97316');
  assert.ok(!stoppedEvents.some((e) => e.type === 'spellCast'));
});

test('Flood (flo) and Magic Fire (mfi) emit styled aoe events and water/fire sfx', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'ElementMage', 0);
  g.enterLevel(1, 20, 8, true);
  g.wizard = true;
  g.stats.level = 20;
  g.stats.int = 99;
  g.stats.spells = 30;
  g.stats.spellMax = 30;

  const lv = g.currentLevel;
  for (let x = 15; x <= 25; x++) {
    for (let y = 5; y <= 11; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }

  for (const { idx, style, color, sfxName } of [
    { idx: 25, style: 'flood', color: '#0ea5e9', sfxName: 'water' },
    { idx: 31, style: 'magicfire', color: '#ef4444', sfxName: 'fire' },
  ]) {
    let castEvents = null;
    for (let attempt = 0; attempt < 20; attempt++) {
      g.timers.timeStop = 0;
      g.stats.spells = 30;
      g.consumeEvents();
      g.executeSpell(idx, 0);
      const evs = g.consumeEvents();
      if (!evs.some((e) => e.type === 'spellFizzle')) {
        castEvents = evs;
        break;
      }
    }
    assert.ok(castEvents, `Expected spellIdx ${idx} cast to succeed within 20 attempts`);
    const aoeEv = castEvents.find((e) => e.type === 'aoe');
    assert.ok(aoeEv, `Expected aoe event for ${style}`);
    assert.equal(aoeEv.style, style);
    assert.equal(aoeEv.color, color);
    assert.ok(castEvents.some((e) => e.type === 'sfx' && e.name === sfxName), `Expected ${sfxName} sfx`);
    assert.ok(!castEvents.some((e) => e.type === 'sfx' && e.name === 'spell'), 'Expected generic spell sfx to be replaced');

    // Fizzle during timeStop suppresses styled aoe and custom sfx
    g.timers.timeStop = 5;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(idx, 0);
    const stoppedEvents = g.consumeEvents();
    assert.ok(stoppedEvents.some((e) => e.type === 'spellFizzle' && e.reason === 'timeStop'));
    assert.ok(stoppedEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
    assert.ok(!stoppedEvents.some((e) => e.type === 'sfx' && e.name === sfxName));
    assert.ok(!stoppedEvents.some((e) => e.type === 'aoe'));
    g.timers.timeStop = 0;

    // Beat 1 turn sequencing ahead of monsterAttack
    const beats = splitTurnEvents([
      ...castEvents,
      { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
      { type: 'sfx', name: 'hurt' },
    ]);
    assert.equal(beats.length, 2);
    assert.equal(beats[0].delay, 0);
    assert.ok(beats[0].events.some((e) => e.type === 'aoe' && e.style === style));
    assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === sfxName));
    assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
    assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
  }
});

test('Fireball (bal), Cone of Cold (cld), and Sonic Spear (ssp) emit bespoke projectile styles and sfx', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'EvokerMage', 0);
  g.enterLevel(1, 20, 8, true);
  g.wizard = true;
  g.stats.level = 20;
  g.stats.int = 99;
  g.stats.spells = 30;
  g.stats.spellMax = 30;

  const lv = g.currentLevel;
  for (let x = 15; x <= 26; x++) {
    for (let y = 5; y <= 11; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }
  lv.item[24][8] = OBJ.OWALL;

  for (const { idx, style, color, sfxName } of [
    { idx: 14, style: 'fireball', color: '#f97316', sfxName: 'fire' },
    { idx: 15, style: 'frost', color: '#38bdf8', sfxName: 'frost' },
    { idx: 5, style: 'sonic', color: '#e879f9', sfxName: 'sonic' },
  ]) {
    let castEvents = null;
    for (let attempt = 0; attempt < 20; attempt++) {
      g.timers.timeStop = 0;
      g.timers.confuse = 0;
      g.stats.spells = 30;
      g.consumeEvents();
      g.executeSpell(idx, 2); // east (+1, 0)
      const evs = g.consumeEvents();
      if (!evs.some((e) => e.type === 'spellFizzle')) {
        castEvents = evs;
        break;
      }
    }
    assert.ok(castEvents, `Expected spellIdx ${idx} cast to succeed within 20 attempts`);
    const projEv = castEvents.find((e) => e.type === 'projectile');
    assert.ok(projEv, `Expected projectile event for ${style}`);
    assert.equal(projEv.style, style);
    assert.equal(projEv.color, color);
    assert.ok(castEvents.some((e) => e.type === 'sfx' && e.name === sfxName), `Expected ${sfxName} sfx`);
    assert.ok(!castEvents.some((e) => e.type === 'sfx' && e.name === 'spell'), 'Expected generic spell sfx to be replaced');

    // Confused fizzle emits spellFizzle + fizzle sfx and neither projectile nor custom sfx
    g.timers.confuse = 5;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(idx, 2);
    const confusedEvents = g.consumeEvents();
    assert.ok(confusedEvents.some((e) => e.type === 'spellFizzle' && e.reason === 'confused'));
    assert.ok(confusedEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
    assert.ok(!confusedEvents.some((e) => e.type === 'sfx' && e.name === sfxName));
    assert.ok(!confusedEvents.some((e) => e.type === 'projectile'));
    g.timers.confuse = 0;

    // Beat 1 turn sequencing ahead of monsterAttack
    const beats = splitTurnEvents([
      ...castEvents,
      { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
      { type: 'sfx', name: 'hurt' },
    ]);
    assert.equal(beats.length, 2);
    assert.equal(beats[0].delay, 0);
    assert.ok(beats[0].events.some((e) => e.type === 'projectile' && e.style === style));
    assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === sfxName));
    assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
    assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
  }

  // Magic Missile (mle, spellIdx 1) stays unstyled and keeps sfx('spell')
  let mleEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(1, 2);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      mleEvents = evs;
      break;
    }
  }
  assert.ok(mleEvents, 'Expected mle cast to succeed within 20 attempts');
  const mleProj = mleEvents.find((e) => e.type === 'projectile');
  assert.ok(mleProj);
  assert.equal(mleProj.style, undefined);
  assert.ok(mleEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));
});

test('click pathfinding ignores non-visible monsters, preserves default blocking, and bump leaves hero on origin tile', () => {
  const g = new UlarnGame();
  g.startNewGame('h', 'PathTester', 0);
  g.enterLevel(1, 10, 8, true);
  g.timers.blind = 0;
  g.timers.confuse = 0;
  g.timers.awareness = 0;
  g.timers.seeInvis = 0;
  g.passives.orb = false;
  g.passives.eyeOfLarn = false;
  g.wizard = false;

  const lv = g.currentLevel;
  // Carve an isolated 1-tile-wide known horizontal corridor from x=9..21 at y=8
  for (let x = 9; x <= 21; x++) {
    for (let y = 7; y <= 9; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.know[x][y] = 1;
      lv.item[x][y] = y === 8 ? 0 : OBJ.OWALL;
    }
  }
  lv.item[9][8] = OBJ.OWALL;
  lv.item[21][8] = OBJ.OWALL;

  const isMonBlocking = (x, y, monId) => g.isMonsterVisibleAt(x, y, monId);

  // 1. Out-of-sight monster (distance 6 > 4.8) does not block visibility-aware pathfinding
  lv.mon[16][8] = MON_ID.ORC;
  lv.hitp[16][8] = 10;
  const pathThroughHidden = findPath(lv, 10, 8, 20, 8, false, true, isMonBlocking);
  assert.ok(pathThroughHidden && pathThroughHidden.length === 10, 'Should path through out-of-sight monster');
  assert.equal(
    findPath(lv, 10, 8, 20, 8),
    null,
    'Default findPath without predicate should still block on intermediate monsters',
  );

  // Awareness, Orb, and Wizard reveal the distant monster and block the path
  g.timers.awareness = 10;
  assert.equal(findPath(lv, 10, 8, 20, 8, false, true, isMonBlocking), null);
  g.timers.awareness = 0;

  g.passives.orb = true;
  assert.equal(findPath(lv, 10, 8, 20, 8, false, true, isMonBlocking), null);
  g.passives.orb = false;

  g.wizard = true;
  assert.equal(findPath(lv, 10, 8, 20, 8, false, true, isMonBlocking), null);
  g.wizard = false;
  lv.mon[16][8] = 0;
  lv.hitp[16][8] = 0;

  // 2. In-sight Invisible Stalker ignores blocking until seeInvis is active
  lv.mon[13][8] = MON_ID.INVISIBLESTALKER;
  lv.hitp[13][8] = 20;
  assert.ok(findPath(lv, 10, 8, 20, 8, false, true, isMonBlocking), 'Hidden stalker should not block');
  g.timers.seeInvis = 10;
  assert.equal(findPath(lv, 10, 8, 20, 8, false, true, isMonBlocking), null, 'Visible stalker should block');
  g.timers.seeInvis = 0;
  lv.mon[13][8] = 0;
  lv.hitp[13][8] = 0;

  // 3. In-sight Demon Lord+ ignores blocking until Eye of Larn is held
  lv.mon[13][8] = MON_ID.DEMONLORD;
  lv.hitp[13][8] = 100;
  assert.ok(findPath(lv, 10, 8, 20, 8, false, true, isMonBlocking), 'Unseen Demon Lord should not block');
  g.passives.eyeOfLarn = true;
  assert.equal(findPath(lv, 10, 8, 20, 8, false, true, isMonBlocking), null, 'Revealed Demon Lord should block');
  g.passives.eyeOfLarn = false;
  lv.mon[13][8] = 0;
  lv.hitp[13][8] = 0;

  // 4. Blindness hides nearby normal monsters from pathfinding
  lv.mon[13][8] = MON_ID.ORC;
  lv.hitp[13][8] = 10;
  g.timers.blind = 10;
  assert.ok(findPath(lv, 10, 8, 20, 8, false, true, isMonBlocking), 'Monster should not block while blind');
  g.timers.blind = 0;
  assert.equal(findPath(lv, 10, 8, 20, 8, false, true, isMonBlocking), null, 'Visible nearby orc should block');
  lv.mon[13][8] = 0;
  lv.hitp[13][8] = 0;

  // 5. Renderer hover tooltip/highlight visibility helper does not leak out-of-sight or blind monsters
  const rendererMock = { isMonsterTileVisible: IsoRenderer.prototype.isMonsterTileVisible };
  lv.mon[16][8] = MON_ID.ORC;
  lv.hitp[16][8] = 10;
  assert.equal(IsoRenderer.prototype.isMonsterTileVisible(g, 16, 8, MON_ID.ORC), false);
  assert.equal(IsoRenderer.prototype.describeTile.call(rendererMock, g, 16, 8), '');
  lv.mon[12][8] = MON_ID.ORC;
  lv.hitp[12][8] = 10;
  assert.equal(IsoRenderer.prototype.isMonsterTileVisible(g, 12, 8, MON_ID.ORC), true);
  assert.match(IsoRenderer.prototype.describeTile.call(rendererMock, g, 12, 8), /orc/i);
  g.timers.blind = 5;
  assert.equal(IsoRenderer.prototype.isMonsterTileVisible(g, 12, 8, MON_ID.ORC), false);
  assert.equal(IsoRenderer.prototype.describeTile.call(rendererMock, g, 12, 8), '');
  g.timers.blind = 0;
  lv.mon[12][8] = 0;
  lv.mon[16][8] = 0;

  // 6. Bumping an adjacent hidden monster attacks it without advancing px/py (so px !== next.x stops walkQueue)
  lv.mon[11][8] = MON_ID.INVISIBLESTALKER;
  lv.hitp[11][8] = 5;
  g.stats.dex = 30;
  const moved = g.moveDir(2); // East toward (11, 8)
  assert.equal(moved, true);
  assert.equal(g.px, 10, 'Hero stays on (10, 8) when bumping hidden monster');
  assert.equal(g.py, 8);
});

test('diagnostic stats track sickness source and remaining turns across sources, clearDiagnosticStats, save/load, and cure', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'SickTester', 0);

  // 1. Fresh game has no sickness
  assert.deepEqual(g.getDiagnosticStats().sickness, {
    active: false,
    source: null,
    remainingTurns: 0,
  });

  // 2. Poison potion, drugs, and applySickness update source & remainingTurns matching timers.halfDam
  g.quaffPotion(22);
  let snap = g.getDiagnosticStats().sickness;
  assert.equal(snap.active, true);
  assert.equal(snap.source, 'poison potion');
  assert.equal(snap.remainingTurns, g.timers.halfDam);
  assert.ok(snap.remainingTurns >= 201 && snap.remainingTurns <= 400);

  const prevTurns = g.timers.halfDam;
  g.useDrugOnFloor(OBJ.OSPEED);
  snap = g.getDiagnosticStats().sickness;
  assert.equal(snap.active, true);
  assert.equal(snap.source, 'speed');
  assert.equal(snap.remainingTurns, g.timers.halfDam);
  assert.ok(snap.remainingTurns >= prevTurns + 301);

  g.useDrugOnFloor(OBJ.OHASH);
  snap = g.getDiagnosticStats().sickness;
  assert.equal(snap.source, 'hashish');
  assert.equal(snap.remainingTurns, g.timers.halfDam);

  g.applySickness(25, 'foul fountain water');
  snap = g.getDiagnosticStats().sickness;
  assert.equal(snap.source, 'foul fountain water');
  assert.equal(snap.remainingTurns, g.timers.halfDam);

  // 3. clearDiagnosticStats resets walkingSteps without clearing active sickness
  g.enterLevel(0, 33, 8, true);
  g.moveDir(2);
  assert.ok(g.getDiagnosticStats().walkingSteps >= 1);
  g.clearDiagnosticStats();
  const afterClear = g.getDiagnosticStats();
  assert.equal(afterClear.walkingSteps, 0);
  assert.equal(afterClear.sickness.active, true);
  assert.equal(afterClear.sickness.source, 'foul fountain water');
  assert.equal(afterClear.sickness.remainingTurns, g.timers.halfDam);

  // 4. saveGame / loadGame preserves sicknessSource & remainingTurns, and legacy saves default source to 'unknown'
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    assert.equal(g.saveGame(), true);
    const reloaded = new UlarnGame();
    assert.equal(reloaded.loadGame(), true);
    assert.deepEqual(reloaded.getDiagnosticStats().sickness, g.getDiagnosticStats().sickness);

    const slotKey = UlarnGame.getSlotKey(g.classId);
    const legacyPayload = JSON.parse(store.get(slotKey));
    delete legacyPayload.sicknessSource;
    delete legacyPayload.curseSources;
    store.set(slotKey, JSON.stringify(legacyPayload));
    const legacyLoaded = new UlarnGame();
    assert.equal(legacyLoaded.loadGame(), true);
    assert.deepEqual(legacyLoaded.getDiagnosticStats().sickness, {
      active: true,
      source: 'unknown',
      remainingTurns: reloaded.timers.halfDam,
    });
  } finally {
    globalThis.localStorage = prevStorage;
  }

  // 5. removeCurses + turn tick clears sickness back to inactive
  g.removeCurses();
  assert.equal(g.getDiagnosticStats().sickness.remainingTurns, 1);
  g.waitTurn();
  assert.deepEqual(g.getDiagnosticStats().sickness, {
    active: false,
    source: null,
    remainingTurns: 0,
  });
});

test('diagnostic stats track all 7 curses, status, remainingTurns, source, metadata, save/load, and cures', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'CurseTester', 0);

  // 1. Fresh game has all 7 curses inactive with expected metadata
  const expectedKeys = ['blind', 'confuse', 'aggravate', 'hasteMonst', 'itching', 'clumsiness', 'halfDam'];
  let curses = g.getDiagnosticStats().curses;
  assert.deepEqual(Object.keys(curses), expectedKeys);
  for (const key of expectedKeys) {
    assert.equal(curses[key].key, key);
    assert.equal(curses[key].status, 'inactive');
    assert.equal(curses[key].active, false);
    assert.equal(curses[key].remainingTurns, 0);
    assert.equal(curses[key].source, null);
    assert.equal(typeof curses[key].name, 'string');
    assert.ok(curses[key].name.length > 0);
    assert.equal(typeof curses[key].effect, 'string');
    assert.ok(curses[key].effect.length > 0);
    assert.equal(curses[key].affectedByTimeWarp, key !== 'blind' && key !== 'confuse');
  }

  // 2. Applying each curse updates status, active, remainingTurns, and source
  g.quaffPotion(13); // potion of blindness
  g.quaffPotion(14); // potion of confusion
  const tx = g.px + 1;
  const ty = g.py;
  const monId = g.currentLevel.mon[tx][ty] || 1;
  g.currentLevel.mon[tx][ty] = monId;
  g.specialAttack(11, tx, ty, MONSTERS[monId]); // monster gaze overrides confuse source
  g.readScroll(6); // scroll of aggravate monster
  g.readScroll(10); // scroll of haste monster
  g.applyCurse('itching', 42, 'exploding chest itching powder');
  g.useDrugOnFloor(OBJ.OHASH); // hashish -> hasteMonst, halfDam, clumsiness
  g.quaffPotion(22); // poison potion -> halfDam

  curses = g.getDiagnosticStats().curses;
  assert.equal(curses.blind.status, 'active');
  assert.equal(curses.blind.active, true);
  assert.equal(curses.blind.remainingTurns, g.timers.blind);
  assert.equal(curses.blind.source, 'potion of blindness');

  assert.equal(curses.confuse.status, 'active');
  assert.equal(curses.confuse.remainingTurns, g.timers.confuse);
  assert.equal(curses.confuse.source, `${MONSTERS[monId].name} gaze`);

  assert.equal(curses.aggravate.status, 'active');
  assert.equal(curses.aggravate.remainingTurns, g.timers.aggravate);
  assert.equal(curses.aggravate.source, 'scroll of aggravate monster');

  assert.equal(curses.hasteMonst.status, 'active');
  assert.equal(curses.hasteMonst.remainingTurns, g.timers.hasteMonst);
  assert.equal(curses.hasteMonst.source, 'hashish');

  assert.equal(curses.itching.status, 'active');
  assert.equal(curses.itching.remainingTurns, g.timers.itching);
  assert.equal(curses.itching.source, 'exploding chest itching powder');

  assert.equal(curses.clumsiness.status, 'active');
  assert.equal(curses.clumsiness.remainingTurns, g.timers.clumsiness);
  assert.equal(curses.clumsiness.source, 'hashish');

  assert.equal(curses.halfDam.status, 'active');
  assert.equal(curses.halfDam.remainingTurns, g.timers.halfDam);
  assert.equal(curses.halfDam.source, 'poison potion');

  // 3. clearDiagnosticStats resets walkingSteps without clearing active curses
  g.enterLevel(0, 33, 8, true);
  g.moveDir(2);
  assert.ok(g.getDiagnosticStats().walkingSteps >= 1);
  g.clearDiagnosticStats();
  const afterClear = g.getDiagnosticStats();
  assert.equal(afterClear.walkingSteps, 0);
  for (const key of expectedKeys) {
    assert.equal(afterClear.curses[key].status, 'active');
    assert.equal(afterClear.curses[key].remainingTurns, g.timers[key]);
  }

  // 4. saveGame / loadGame preserves curseSources, supports pre-curseSources saves, and defaults legacy saves to 'unknown'
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    assert.equal(g.saveGame(), true);
    const reloaded = new UlarnGame();
    assert.equal(reloaded.loadGame(), true);
    assert.deepEqual(reloaded.getDiagnosticStats().curses, g.getDiagnosticStats().curses);

    const slotKey = UlarnGame.getSlotKey(g.classId);
    const preCurseSourcesPayload = JSON.parse(store.get(slotKey));
    delete preCurseSourcesPayload.curseSources;
    store.set(slotKey, JSON.stringify(preCurseSourcesPayload));
    const preCurseSourcesLoaded = new UlarnGame();
    assert.equal(preCurseSourcesLoaded.loadGame(), true);
    const preCurses = preCurseSourcesLoaded.getDiagnosticStats().curses;
    assert.equal(preCurses.halfDam.source, 'poison potion');
    for (const key of expectedKeys.filter((k) => k !== 'halfDam')) {
      assert.equal(preCurses[key].status, 'active');
      assert.equal(preCurses[key].source, 'unknown');
    }

    delete preCurseSourcesPayload.sicknessSource;
    store.set(slotKey, JSON.stringify(preCurseSourcesPayload));
    const legacyLoaded = new UlarnGame();
    assert.equal(legacyLoaded.loadGame(), true);
    const legacyCurses = legacyLoaded.getDiagnosticStats().curses;
    for (const key of expectedKeys) {
      assert.equal(legacyCurses[key].status, 'active');
      assert.equal(legacyCurses[key].source, 'unknown');
    }
  } finally {
    globalThis.localStorage = prevStorage;
  }

  // 5. executeSpell(10) (cbl) clears blind immediately; removeCurses + waitTurn clears all remaining curses
  g.timers.confuse = 0; // Ensure spell cast doesn't fizzle from confusion
  g.curseSources.confuse = null;
  g.spellKnown[10] = true;
  g.stats.level = 5;
  g.stats.int = 99;
  for (let attempt = 0; attempt < 20 && g.timers.blind > 0; attempt++) {
    g.stats.spells = 10;
    g.executeSpell(10);
  }
  curses = g.getDiagnosticStats().curses;
  assert.equal(curses.blind.status, 'inactive');
  assert.equal(curses.blind.active, false);
  assert.equal(curses.blind.remainingTurns, 0);
  assert.equal(curses.blind.source, null);

  g.removeCurses();
  g.waitTurn();
  curses = g.getDiagnosticStats().curses;
  for (const key of expectedKeys) {
    assert.equal(curses[key].status, 'inactive');
    assert.equal(curses[key].active, false);
    assert.equal(curses[key].remainingTurns, 0);
    assert.equal(curses[key].source, null);
  }

  // 6. Direct timer mutation reports source 'unknown' while active and null after expiring
  g.timers.itching = 1;
  assert.equal(g.getDiagnosticStats().curses.itching.status, 'active');
  assert.equal(g.getDiagnosticStats().curses.itching.source, 'unknown');
  g.waitTurn();
  assert.equal(g.getDiagnosticStats().curses.itching.status, 'inactive');
  assert.equal(g.getDiagnosticStats().curses.itching.source, null);
});

test('adjustTime matches original ULarn time_change[] semantics for time warp, college, and permanence', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'TimeTester', 0);

  // 1. Backward adjustTime(-300) adds 300 turns (then regen() ticks 1) to TIME_CHANGE_KEYS,
  //    without jumping to 99999 and without extending blind/confuse/coked.
  g.applySickness(250, 'poison potion');
  g.timers.protection = 100;
  g.stats.moreDefenses += 2;
  g.timers.blind = 20;
  g.timers.confuse = 15;
  g.timers.coked = 10;
  g.stats.str += 33; g.stats.int += 33; g.stats.wis += 33;
  g.stats.con += 33; g.stats.dex += 33; g.stats.cha += 33;

  g.adjustTime(-300);
  assert.equal(g.timers.halfDam, 549, '250 + 300 - 1 regen tick');
  assert.equal(g.timers.protection, 399, '100 + 300 - 1 regen tick');
  assert.equal(g.timers.blind, 19, 'blind is not in TIME_CHANGE_KEYS (only ticked by regen)');
  assert.equal(g.timers.confuse, 14, 'confuse is not in TIME_CHANGE_KEYS');
  assert.equal(g.timers.coked, 9, 'coked is not in TIME_CHANGE_KEYS');

  // 2. Forward adjustTime(500) reduces >500 timers and immediately expires <=500 timers via regen()
  g.adjustTime(500);
  assert.equal(g.timers.halfDam, 48, '549 - 500 - 1 regen tick');
  assert.equal(g.timers.protection, 0, '399 <= 500 clamps to 1 then expires in regen()');
  assert.equal(g.timers.blind, 18);
  assert.equal(g.timers.confuse, 13);
  assert.equal(g.timers.coked, 8);

  // Forward adjustTime past remaining halfDam expires sickness and clears sicknessSource
  g.adjustTime(100);
  assert.deepEqual(g.getDiagnosticStats().sickness, {
    active: false,
    source: null,
    remainingTurns: 0,
  });

  // 3. takeCollegeCourse clears blind, confuse, and short halfDam via adjustTime + regen()
  g.stats.gold = 1000;
  g.applySickness(50, 'foul fountain water');
  g.timers.blind = 40;
  g.timers.confuse = 40;
  const courseMsg = g.takeCollegeCourse(0); // 10 mobuls = 1000 turns
  assert.match(courseMsg, /Completed/);
  assert.equal(g.timers.blind, 0);
  assert.equal(g.timers.confuse, 0);
  assert.deepEqual(g.getDiagnosticStats().sickness, {
    active: false,
    source: null,
    remainingTurns: 0,
  });

  // 4. Permanence (adjustTime(-99999) / executeSpell(38)) adds 99999 to TIME_CHANGE_KEYS
  //    while leaving blind/confuse/coked un-extended.
  g.applySickness(10, 'poison potion');
  g.timers.protection = 10;
  g.stats.moreDefenses += 2;
  g.timers.blind = 5;
  g.timers.confuse = 5;
  g.timers.coked = 5;
  g.adjustTime(-99999);
  assert.equal(g.timers.halfDam, 100008);
  assert.equal(g.timers.protection, 100008);
  assert.equal(g.timers.blind, 4);
  assert.equal(g.timers.confuse, 4);
  assert.equal(g.timers.coked, 4);

  // Also test executeSpell(38) (Permanence) directly when experienced and not confused
  g.timers.confuse = 0;
  g.timers.blind = 5;
  g.timers.protection = 20;
  g.stats.level = 15;
  g.stats.int = 50;
  g.stats.spells = 30;
  let perCast = false;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.spellKnown[38] = true;
    g.consumeEvents();
    g.executeSpell(38, 0);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      perCast = true;
      break;
    }
  }
  assert.ok(perCast, 'Expected Permanence spell to cast within 20 attempts');
  assert.equal(g.spellKnown[38], false);
  assert.ok(g.timers.protection > 99999);
  assert.ok(g.timers.blind < 5);
});

test('TouchGestureController tap-on-release commits tap without panning when moved < threshold', () => {
  const tg = new TouchGestureController({ holdRepeatVisualFeedback: true });
  const down = tg.onPointerDown({
    pointerId: 1,
    clientX: 100,
    clientY: 200,
    tile: { x: 20, y: 8 },
    holdCandidate: null,
  });
  assert.equal(down.type, 'pending');
  assert.equal(tg.onPointerMove({ pointerId: 1, clientX: 105, clientY: 204 }), null);
  assert.equal(tg.update(0.15), null);

  const up = tg.onPointerUp(1);
  assert.deepEqual(up, {
    type: 'tap',
    pointerId: 1,
    clientX: 105,
    clientY: 204,
    tile: { x: 20, y: 8 },
  });
  assert.equal(tg.mode, 'idle');
});

test('TouchGestureController 1-finger drag switches to pan, drops hold candidate, and suppresses tap', () => {
  const tg = new TouchGestureController({ holdRepeatVisualFeedback: true });
  tg.onPointerDown({
    pointerId: 1,
    clientX: 100,
    clientY: 200,
    tile: { x: 21, y: 8 },
    holdCandidate: { mode: 'attack', tileX: 21, tileY: 8, dir: 2, monId: 3, level: 1, playerX: 20, playerY: 8 },
  });

  // Still below threshold -> stays pending
  assert.equal(tg.onPointerMove({ pointerId: 1, clientX: 100 + TOUCH_PAN_THRESHOLD_PX - 2, clientY: 200 }), null);
  assert.equal(tg.mode, 'pending');

  // Crosses threshold -> switches to pan and emits initial delta from startX/startY
  const firstPan = tg.onPointerMove({ pointerId: 1, clientX: 120, clientY: 206 });
  assert.deepEqual(firstPan, { type: 'panMove', dx: 20, dy: 6, startedPan: true });
  assert.equal(tg.mode, 'pan');
  assert.equal(tg.getPendingIndicator(), null);
  assert.equal(tg.update(0.5), null);

  // Subsequent move emits incremental delta from previous position
  const nextPan = tg.onPointerMove({ pointerId: 1, clientX: 132, clientY: 211 });
  assert.deepEqual(nextPan, { type: 'panMove', dx: 12, dy: 5, startedPan: false });

  // Lifting finger ends pan without firing tap
  const up = tg.onPointerUp(1);
  assert.deepEqual(up, { type: 'end' });
  assert.equal(tg.mode, 'idle');
});

test('TouchGestureController stationary hold shows pending indicator, triggers hold, and never switches to pan', () => {
  const tg = new TouchGestureController({ holdRepeatVisualFeedback: true });
  const holdCandidate = { mode: 'attack', tileX: 21, tileY: 8, dir: 2, monId: 5, level: 1, playerX: 20, playerY: 8 };
  tg.onPointerDown({
    pointerId: 7,
    clientX: 150,
    clientY: 250,
    tile: { x: 21, y: 8 },
    holdCandidate,
  });

  // Below indicator min time -> null
  assert.equal(tg.update(HOLD_INDICATOR_MIN_TIME * 0.5), null);
  assert.equal(tg.getPendingIndicator(), null);

  // Past indicator min time -> charging ring
  assert.equal(tg.update(HOLD_INDICATOR_MIN_TIME), null);
  const ind = tg.getPendingIndicator();
  assert.ok(ind);
  assert.equal(ind.x, 21);
  assert.equal(ind.y, 8);
  assert.equal(ind.mode, 'attack');
  assert.equal(ind.repeating, false);
  assert.ok(ind.progress > 0 && ind.progress < 1);

  // Past TOUCH_HOLD_DELAY -> commits to hold
  const trig = tg.update(TOUCH_HOLD_DELAY);
  assert.ok(trig);
  assert.equal(trig.type, 'holdTrigger');
  assert.equal(trig.pointerId, 7);
  assert.equal(tg.mode, 'hold');

  // Moving finger afterward emits holdMove (never panMove)
  const moveAfterHold = tg.onPointerMove({ pointerId: 7, clientX: 220, clientY: 250 });
  assert.deepEqual(moveAfterHold, { type: 'holdMove', pointerId: 7, clientX: 220, clientY: 250 });
  assert.equal(tg.mode, 'hold');

  // Release emits holdEnd (not tap)
  assert.deepEqual(tg.onPointerUp(7), { type: 'holdEnd', pointerId: 7 });
  assert.equal(tg.mode, 'idle');
});

test('TouchGestureController 2-finger pinch emits zoomScale & midpoint pan and suppresses tap on finger lift', () => {
  const tg = new TouchGestureController({ holdRepeatVisualFeedback: true });
  tg.onPointerDown({
    pointerId: 1,
    clientX: 100,
    clientY: 200,
    tile: { x: 20, y: 8 },
    holdCandidate: { mode: 'wait', tileX: 20, tileY: 8, level: 1, playerX: 20, playerY: 8 },
  });

  const p2 = tg.onPointerDown({ pointerId: 2, clientX: 200, clientY: 200, tile: null, holdCandidate: null });
  assert.deepEqual(p2, { type: 'pinchStart', cancelHold: true });
  assert.equal(tg.mode, 'pinch');
  assert.equal(tg.getPendingIndicator(), null);

  // Spread fingers from distance 100 -> 150 and shift midpoint +10, -5
  const pinch = tg.onPointerMove({ pointerId: 2, clientX: 260, clientY: 190 });
  // pointer 1 at (100,200), pointer 2 at (260,190): mid = (180, 195), prevMid = (150, 200), dist = hypot(160, -10)
  assert.equal(pinch.type, 'pinchMove');
  assert.equal(pinch.prevMidX, 150);
  assert.equal(pinch.prevMidY, 200);
  assert.equal(pinch.midX, 180);
  assert.equal(pinch.midY, 195);
  assert.ok(Math.abs(pinch.zoomScale - Math.hypot(160, -10) / 100) < 1e-6);

  // Lift finger 2 -> transitions to pan for finger 1 (not pending!)
  assert.deepEqual(tg.onPointerUp(2), { type: 'panResume' });
  assert.equal(tg.mode, 'pan');

  // Lift remaining finger 1 -> ends without firing tap
  assert.deepEqual(tg.onPointerUp(1), { type: 'end' });
  assert.equal(tg.mode, 'idle');
});

test('clampPanOffset preserves in-bounds offsets and clamps far-off offsets into floor bounds', () => {
  const anchor = gridToIso(20, 8);
  const inBounds = clampPanOffset(anchor.x, anchor.y, 64, -32);
  assert.deepEqual(inBounds, { panOffsetX: 64, panOffsetY: -32 });

  const far = clampPanOffset(anchor.x, anchor.y, 9000, 9000);
  const clampedGrid = isoToGrid(anchor.x + far.panOffsetX, anchor.y + far.panOffsetY);
  assert.ok(clampedGrid.x >= -2 - 1e-6 && clampedGrid.x <= MAXX + 1 + 1e-6);
  assert.ok(clampedGrid.y >= -2 - 1e-6 && clampedGrid.y <= MAXY + 1 + 1e-6);
});

test('clampTitlePanOffset allows panning to Ogre and rightmost graveyard plot while clamping extremes', () => {
  const targetX = -8;
  const targetCenterY = 114;

  // Centering on rightmost graveyard plot (gx=8.6, gy=1.5 -> wx=227.2) and Ogre (wx=-147.2)
  const rightPlotPan = 227.2 - targetX;
  assert.deepEqual(
    clampTitlePanOffset(targetX, targetCenterY, rightPlotPan, 0),
    { panOffsetX: rightPlotPan, panOffsetY: 0 },
  );
  const ogrePan = -147.2 - targetX;
  assert.deepEqual(
    clampTitlePanOffset(targetX, targetCenterY, ogrePan, 0),
    { panOffsetX: ogrePan, panOffsetY: 0 },
  );

  // Far out-of-bounds offsets clamp cleanly to TITLE_PAN_BOUNDS
  const tooHigh = clampTitlePanOffset(targetX, targetCenterY, 5000, 5000);
  assert.equal(targetX + tooHigh.panOffsetX, TITLE_PAN_BOUNDS.maxX);
  assert.equal(targetCenterY + tooHigh.panOffsetY, TITLE_PAN_BOUNDS.maxY);

  const tooLow = clampTitlePanOffset(targetX, targetCenterY, -5000, -5000);
  assert.equal(targetX + tooLow.panOffsetX, TITLE_PAN_BOUNDS.minX);
  assert.equal(targetCenterY + tooLow.panOffsetY, TITLE_PAN_BOUNDS.minY);
});

test('fountainStatChange emits hero heal + magic SFX on positive results and playerDrain + disenchant SFX on negative results without floatingText', () => {
  const withStubbedRandom = (values, fn) => {
    const orig = Math.random;
    let i = 0;
    Math.random = () => values[Math.min(i++, values.length - 1)];
    try {
      return fn();
    } finally {
      Math.random = orig;
    }
  };

  const g = new UlarnGame();
  g.startNewGame('f', 'FountainFx', 0);
  g.enterLevel(1, 20, 8, true);

  // Positive attribute (roll = 5 -> DEX), max HP (roll = 7), max Spells (roll = 8), XP without level-up (roll = 9)
  for (const [rollVal, amtVal] of [[0.45], [0.67, 0.5], [0.78, 0.5], [0.90, 0.0]]) {
    g.stats.xp = 0;
    g.stats.level = 1;
    g.consumeEvents();
    withStubbedRandom(amtVal !== undefined ? [rollVal, amtVal] : [rollVal], () => g.fountainStatChange(1));
    const evs = g.consumeEvents();
    const healEv = evs.find((e) => e.type === 'heal');
    assert.ok(healEv, `Expected heal event for roll ${rollVal}`);
    assert.equal(healEv.target, 'hero');
    assert.equal(healEv.source, 'fountain');
    assert.equal(healEv.showText, false);
    assert.ok(evs.some((e) => e.type === 'sfx' && e.name === 'magic'), `Expected magic sfx for roll ${rollVal}`);
    assert.equal(evs.some((e) => e.type === 'floatingText'), false);
  }

  // Positive XP crossing a level emits levelup SFX without duplicate magic SFX
  g.stats.level = 1;
  g.stats.xp = 9;
  g.consumeEvents();
  withStubbedRandom([0.90, 0.0], () => g.fountainStatChange(1));
  const lvlEvs = g.consumeEvents();
  assert.ok(lvlEvs.some((e) => e.type === 'heal' && e.target === 'hero' && e.source === 'fountain' && e.showText === false));
  assert.ok(lvlEvs.some((e) => e.type === 'sfx' && e.name === 'levelup'));
  assert.equal(lvlEvs.some((e) => e.type === 'sfx' && e.name === 'magic'), false);
  assert.ok(lvlEvs.some((e) => e.type === 'floatingText' && e.text === 'LEVEL 2!'));

  // Negative attribute (>3), max HP loss, max Spells loss, XP loss
  g.stats.dex = 10;
  g.stats.hpMax = 30;
  g.stats.hp = 30;
  g.stats.spellMax = 10;
  g.stats.spells = 10;
  g.stats.xp = 500;
  for (const [rollVal, amtVal] of [[0.45], [0.67, 0.5], [0.78, 0.5], [0.90, 0.0]]) {
    g.consumeEvents();
    withStubbedRandom(amtVal !== undefined ? [rollVal, amtVal] : [rollVal], () => g.fountainStatChange(-1));
    const evs = g.consumeEvents();
    const drainEv = evs.find((e) => e.type === 'playerDrain');
    assert.ok(drainEv, `Expected playerDrain event for negative roll ${rollVal}`);
    assert.equal(drainEv.style, 'drain');
    assert.equal(drainEv.source, 'fountain');
    assert.ok(evs.some((e) => e.type === 'sfx' && e.name === 'disenchant'), `Expected disenchant sfx for roll ${rollVal}`);
    assert.equal(evs.some((e) => e.type === 'floatingText'), false);
  }

  // Stat already at floor 3 -> unchanged, FX-free and SFX-free
  g.stats.str = 3;
  g.consumeEvents();
  withStubbedRandom([0.0], () => g.fountainStatChange(-1));
  const floorEvs = g.consumeEvents();
  assert.equal(floorEvs.some((e) => e.type === 'playerDrain' || e.type === 'sfx' || e.type === 'floatingText'), false);
});

test('fountainDrink emits sickness playerDrain + fizzle, Giant Strength heal + potion, and leaves refreshing drink FX-free', () => {
  const withStubbedRandom = (values, fn) => {
    const orig = Math.random;
    let i = 0;
    Math.random = () => values[Math.min(i++, values.length - 1)];
    try {
      return fn();
    } finally {
      Math.random = orig;
    }
  };

  const g = new UlarnGame();
  g.startNewGame('f', 'DrinkFx', 0);
  g.enterLevel(1, 20, 8, true);

  // Sickness (rnd(1501) >= 4, x = 12 in [11, 14))
  g.consumeEvents();
  withStubbedRandom([0.01, 0.11, 0.5, 0.9], () => g.fountainDrink());
  const sickEvs = g.consumeEvents();
  const sickDrain = sickEvs.find((e) => e.type === 'playerDrain');
  assert.ok(sickDrain, 'Expected playerDrain for fountain sickness');
  assert.equal(sickDrain.style, 'sickness');
  assert.equal(sickDrain.source, 'fountain');
  assert.ok(sickEvs.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.equal(sickEvs.some((e) => e.type === 'floatingText'), false);

  // Giant Strength (x = 15 in [14, 17))
  g.consumeEvents();
  withStubbedRandom([0.01, 0.14, 0.9], () => g.fountainDrink());
  const strEvs = g.consumeEvents();
  assert.ok(strEvs.some((e) => e.type === 'heal' && e.target === 'hero' && e.source === 'fountain' && e.showText === false));
  assert.ok(strEvs.some((e) => e.type === 'sfx' && e.name === 'potion'));
  assert.equal(strEvs.some((e) => e.type === 'floatingText'), false);

  // Neutral refreshing drink (x = 20 in [17, 45)) -> FX-free & SFX-free
  g.consumeEvents();
  withStubbedRandom([0.01, 0.19, 0.9], () => g.fountainDrink());
  const refreshEvs = g.consumeEvents();
  assert.equal(refreshEvs.some((e) => e.type === 'heal' || e.type === 'playerDrain' || e.type === 'sfx' || e.type === 'floatingText'), false);
});

test('IsoRenderer spawns inverted drain burst without floatingTexts and splitTurnEvents places playerDrain in Beat 1', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'DrainRenderTester', 0);
  g.enterLevel(1, 20, 8, true);

  const mockCanvas = { getContext: () => ({}) };
  const renderer = new IsoRenderer(mockCanvas, null, { ...FEATURES, heroHealFloatingText: true });

  renderer.processGameEvents([
    { type: 'playerDrain', x: g.px, y: g.py, style: 'drain', source: 'fountain' },
  ], g);
  assert.equal(renderer.glitterBursts.length, 1);
  assert.equal(renderer.glitterBursts[0].direction, 'down');
  assert.equal(renderer.playerAnim.hurtFlash, 0.20);
  assert.equal(renderer.playerAnim.hurtFlashColor, HERO_DRAIN_FX.drain.flashColor);
  assert.equal(renderer.shakeAmt, 2.5);
  assert.equal(renderer.floatingTexts.length, 0);

  renderer.processGameEvents([
    { type: 'playerDrain', x: g.px, y: g.py, style: 'sickness', source: 'fountain' },
  ], g);
  assert.equal(renderer.glitterBursts.length, 2);
  assert.equal(renderer.glitterBursts[1].direction, 'down');
  assert.equal(renderer.playerAnim.hurtFlashColor, HERO_DRAIN_FX.sickness.flashColor);
  assert.equal(renderer.floatingTexts.length, 0);

  const beats = splitTurnEvents([
    { type: 'playerDrain', x: 20, y: 8, style: 'drain', source: 'fountain' },
    { type: 'sfx', name: 'disenchant' },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8 },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'playerDrain'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('Web (web) emits directSpellFx(web) and web sfx on hit or mirror reflection, and fizzles on empty tile', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'WebMage', 0);
  g.enterLevel(1, 20, 8, true);
  g.wizard = true;
  g.stats.level = 20;
  g.stats.int = 99;
  g.stats.spells = 30;
  g.stats.spellMax = 30;

  const lv = g.currentLevel;
  for (let x = 15; x <= 25; x++) {
    for (let y = 5; y <= 11; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }

  // 1. Casting web (spellIdx 6) at an adjacent monster emits directSpellFx(web), sfx('web'), and monsterHit
  let hitEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = MONSTERS[MON_ID.ORC].hp;
    lv.item[21][8] = 0;
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(6, 2); // East -> (21, 8)
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      hitEvents = evs;
      break;
    }
  }
  assert.ok(hitEvents, 'Expected web cast to succeed within 20 attempts');
  const webFx = hitEvents.find((e) => e.type === 'directSpellFx');
  assert.ok(webFx, 'Expected directSpellFx event for web');
  assert.equal(webFx.style, 'web');
  assert.equal(webFx.x, 21);
  assert.equal(webFx.y, 8);
  assert.equal(webFx.reflected, false);
  assert.equal(webFx.color, '#e2e8f0');
  assert.ok(hitEvents.some((e) => e.type === 'sfx' && e.name === 'web'), 'Expected web sfx');
  assert.ok(!hitEvents.some((e) => e.type === 'sfx' && e.name === 'spell'), 'Expected generic spell sfx to be replaced');
  assert.ok(hitEvents.some((e) => e.type === 'monsterHit' && e.x === 21 && e.y === 8), 'Expected monsterHit on web target');

  // 2. Mirror reflection emits bounce projectile + reflected directSpellFx(web) + sfx('web')
  lv.mon[21][8] = 0;
  lv.hitp[21][8] = 0;
  lv.item[21][8] = OBJ.OMIRROR;
  let reflectEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(6, 2);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      reflectEvents = evs;
      break;
    }
  }
  assert.ok(reflectEvents, 'Expected reflected web cast to succeed within 20 attempts');
  assert.ok(reflectEvents.some((e) => e.type === 'projectile' && e.path.length === 3), 'Expected 3-point bounce projectile');
  const reflFx = reflectEvents.find((e) => e.type === 'directSpellFx');
  assert.ok(reflFx, 'Expected reflected directSpellFx event');
  assert.equal(reflFx.style, 'web');
  assert.equal(reflFx.x, 20);
  assert.equal(reflFx.y, 8);
  assert.equal(reflFx.reflected, true);
  assert.ok(reflectEvents.some((e) => e.type === 'sfx' && e.name === 'web'));
  assert.ok(!reflectEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));

  // 3. Empty tile emits spellFizzle(noTarget, #e2e8f0) + sfx('fizzle'), no directSpellFx or web sfx
  lv.item[21][8] = 0;
  let emptyEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(6, 2);
    const evs = g.consumeEvents();
    if (evs.some((e) => e.type === 'spellFizzle' && e.reason === 'noTarget')) {
      emptyEvents = evs;
      break;
    }
  }
  assert.ok(emptyEvents, 'Expected noTarget spellFizzle within 20 attempts');
  const noTargetFizzle = emptyEvents.find((e) => e.type === 'spellFizzle' && e.reason === 'noTarget');
  assert.equal(noTargetFizzle.color, '#e2e8f0');
  assert.ok(emptyEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.ok(!emptyEvents.some((e) => e.type === 'directSpellFx'));
  assert.ok(!emptyEvents.some((e) => e.type === 'sfx' && e.name === 'web'));

  // 4. splitTurnEvents sequences directSpellFx(web) + sfx('web') in Beat 1 ahead of monsterAttack in Beat 2
  const beats = splitTurnEvents([
    { type: 'spellCast', code: 'web', name: 'Web', color: '#e2e8f0', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'web' },
    { type: 'directSpellFx', style: 'web', fromX: 20, fromY: 8, x: 21, y: 8, color: '#e2e8f0', reflected: false },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'directSpellFx' && e.style === 'web'));
  assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'web'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('Sleep (sle) emits directSpellFx(sleep) and sleep sfx on hit or mirror reflection, and fizzles on empty tile', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'DreamMage', 0);
  g.enterLevel(1, 20, 8, true);
  g.wizard = true;
  g.stats.level = 20;
  g.stats.int = 99;
  g.stats.spells = 30;
  g.stats.spellMax = 30;

  const lv = g.currentLevel;
  for (let x = 15; x <= 25; x++) {
    for (let y = 5; y <= 11; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }

  // 1. Casting sle (spellIdx 3) at an adjacent monster emits directSpellFx(sleep), sfx('sleep'), and monsterHit
  let hitEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = MONSTERS[MON_ID.ORC].hp;
    lv.item[21][8] = 0;
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(3, 2); // East -> (21, 8)
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      hitEvents = evs;
      break;
    }
  }
  assert.ok(hitEvents, 'Expected sle cast to succeed within 20 attempts');
  const sleepFx = hitEvents.find((e) => e.type === 'directSpellFx');
  assert.ok(sleepFx, 'Expected directSpellFx event for sle');
  assert.equal(sleepFx.style, 'sleep');
  assert.equal(sleepFx.x, 21);
  assert.equal(sleepFx.y, 8);
  assert.equal(sleepFx.reflected, false);
  assert.equal(sleepFx.color, '#a5b4fc');
  assert.ok(hitEvents.some((e) => e.type === 'sfx' && e.name === 'sleep'), 'Expected sleep sfx');
  assert.ok(!hitEvents.some((e) => e.type === 'sfx' && e.name === 'spell'), 'Expected generic spell sfx to be replaced');
  assert.ok(hitEvents.some((e) => e.type === 'monsterHit' && e.x === 21 && e.y === 8), 'Expected monsterHit on sle target');

  // 2. Mirror reflection emits bounce projectile + reflected directSpellFx(sleep) + sfx('sleep')
  lv.mon[21][8] = 0;
  lv.hitp[21][8] = 0;
  lv.item[21][8] = OBJ.OMIRROR;
  let reflectEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(3, 2);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      reflectEvents = evs;
      break;
    }
  }
  assert.ok(reflectEvents, 'Expected reflected sle cast to succeed within 20 attempts');
  assert.ok(reflectEvents.some((e) => e.type === 'projectile' && e.path.length === 3), 'Expected 3-point bounce projectile');
  const reflFx = reflectEvents.find((e) => e.type === 'directSpellFx');
  assert.ok(reflFx, 'Expected reflected directSpellFx event');
  assert.equal(reflFx.style, 'sleep');
  assert.equal(reflFx.x, 20);
  assert.equal(reflFx.y, 8);
  assert.equal(reflFx.reflected, true);
  assert.ok(reflectEvents.some((e) => e.type === 'sfx' && e.name === 'sleep'));
  assert.ok(!reflectEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));

  // 3. Empty tile emits spellFizzle(noTarget, #a5b4fc) + sfx('fizzle'), no directSpellFx or sleep sfx
  lv.item[21][8] = 0;
  let emptyEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(3, 2);
    const evs = g.consumeEvents();
    if (evs.some((e) => e.type === 'spellFizzle' && e.reason === 'noTarget')) {
      emptyEvents = evs;
      break;
    }
  }
  assert.ok(emptyEvents, 'Expected noTarget spellFizzle within 20 attempts');
  const noTargetFizzle = emptyEvents.find((e) => e.type === 'spellFizzle' && e.reason === 'noTarget');
  assert.equal(noTargetFizzle.color, '#a5b4fc');
  assert.ok(emptyEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.ok(!emptyEvents.some((e) => e.type === 'directSpellFx'));
  assert.ok(!emptyEvents.some((e) => e.type === 'sfx' && e.name === 'sleep'));

  // 4. splitTurnEvents sequences directSpellFx(sleep) + sfx('sleep') in Beat 1 ahead of monsterAttack in Beat 2
  const beats = splitTurnEvents([
    { type: 'spellCast', code: 'sle', name: 'Sleep', color: '#a5b4fc', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'sleep' },
    { type: 'directSpellFx', style: 'sleep', fromX: 20, fromY: 8, x: 21, y: 8, color: '#a5b4fc', reflected: false },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'directSpellFx' && e.style === 'sleep'));
  assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'sleep'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('Finger of Death (fgr) emits directSpellFx(death) and deathRay sfx on hit or mirror reflection, and fizzles on dud/empty tile', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'DeathMage', 0);
  g.enterLevel(1, 20, 8, true);
  g.wizard = true;
  g.stats.level = 20;
  g.stats.int = 99;
  g.stats.wis = 99;
  g.stats.spells = 30;
  g.stats.spellMax = 30;

  const lv = g.currentLevel;
  for (let x = 15; x <= 25; x++) {
    for (let y = 5; y <= 11; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }

  // 1. Casting fgr (spellIdx 26) at an adjacent Orc emits directSpellFx(death), sfx('deathRay'), and monsterHit(killed: true)
  let hitEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.state = 'playing';
    g.stats.hp = 100;
    g.stats.hpMax = 100;
    g.stats.wis = 99;
    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = MONSTERS[MON_ID.ORC].hp;
    lv.item[21][8] = 0;
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(26, 2); // East -> (21, 8)
    const evs = g.consumeEvents();
    if (g.state === 'playing' && !evs.some((e) => e.type === 'spellFizzle')) {
      hitEvents = evs;
      break;
    }
  }
  assert.ok(hitEvents, 'Expected fgr cast to succeed within 20 attempts');
  const deathFx = hitEvents.find((e) => e.type === 'directSpellFx');
  assert.ok(deathFx, 'Expected directSpellFx event for fgr');
  assert.equal(deathFx.style, 'death');
  assert.equal(deathFx.x, 21);
  assert.equal(deathFx.y, 8);
  assert.equal(deathFx.reflected, false);
  assert.equal(deathFx.color, '#dc2626');
  assert.ok(hitEvents.some((e) => e.type === 'sfx' && e.name === 'deathRay'), 'Expected deathRay sfx');
  assert.ok(!hitEvents.some((e) => e.type === 'sfx' && e.name === 'spell'), 'Expected generic spell sfx to be replaced');
  assert.ok(hitEvents.some((e) => e.type === 'monsterHit' && e.x === 21 && e.y === 8 && e.killed === true), 'Expected killed monsterHit on fgr target');

  // 2. Mirror reflection emits bounce projectile + reflected directSpellFx(death) + sfx('deathRay')
  lv.mon[21][8] = 0;
  lv.hitp[21][8] = 0;
  lv.item[21][8] = OBJ.OMIRROR;
  g.stats.hp = 2500;
  g.stats.hpMax = 2500;
  g.timers.confuse = 0;
  g.consumeEvents();
  g.emit('sfx', { name: 'spell' });
  g.directSpell(26, 2000, 'Its heart stops instantly!', 2, { style: 'death' });
  const reflectEvents = g.consumeEvents();
  assert.ok(reflectEvents.some((e) => e.type === 'projectile' && e.path.length === 3), 'Expected 3-point bounce projectile');
  const reflFx = reflectEvents.find((e) => e.type === 'directSpellFx');
  assert.ok(reflFx, 'Expected reflected directSpellFx event');
  assert.equal(reflFx.style, 'death');
  assert.equal(reflFx.x, 20);
  assert.equal(reflFx.y, 8);
  assert.equal(reflFx.reflected, true);
  assert.ok(reflectEvents.some((e) => e.type === 'sfx' && e.name === 'deathRay'));
  assert.ok(!reflectEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));

  // 3. WIS dud and empty tile emit spellFizzle(#dc2626) + sfx('fizzle'), no directSpellFx or deathRay sfx
  lv.item[21][8] = 0;
  lv.mon[21][8] = MON_ID.ORC;
  lv.hitp[21][8] = MONSTERS[MON_ID.ORC].hp;
  g.stats.wis = 3;
  let dudEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.state = 'playing';
    g.stats.hp = 100;
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(26, 2);
    const evs = g.consumeEvents();
    if (g.state === 'playing' && evs.some((e) => e.type === 'spellFizzle' && e.reason === 'dud')) {
      dudEvents = evs;
      break;
    }
  }
  assert.ok(dudEvents, 'Expected dud spellFizzle when wis is 3');
  assert.equal(dudEvents.find((e) => e.type === 'spellFizzle').color, '#dc2626');
  assert.ok(dudEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.ok(!dudEvents.some((e) => e.type === 'directSpellFx'));
  assert.ok(!dudEvents.some((e) => e.type === 'sfx' && e.name === 'deathRay'));

  lv.mon[21][8] = 0;
  lv.hitp[21][8] = 0;
  g.stats.wis = 99;
  let emptyEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.state = 'playing';
    g.stats.hp = 100;
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(26, 2);
    const evs = g.consumeEvents();
    if (g.state === 'playing' && evs.some((e) => e.type === 'spellFizzle' && e.reason === 'noTarget')) {
      emptyEvents = evs;
      break;
    }
  }
  assert.ok(emptyEvents, 'Expected noTarget spellFizzle on empty tile');
  assert.equal(emptyEvents.find((e) => e.type === 'spellFizzle').color, '#dc2626');
  assert.ok(emptyEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.ok(!emptyEvents.some((e) => e.type === 'directSpellFx'));
  assert.ok(!emptyEvents.some((e) => e.type === 'sfx' && e.name === 'deathRay'));

  // 4. splitTurnEvents sequences directSpellFx(death) + sfx('deathRay') in Beat 1 ahead of monsterAttack in Beat 2
  const beats = splitTurnEvents([
    { type: 'spellCast', code: 'fgr', name: 'Finger of Death', color: '#dc2626', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'deathRay' },
    { type: 'directSpellFx', style: 'death', fromX: 20, fromY: 8, x: 21, y: 8, color: '#dc2626', reflected: false },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'directSpellFx' && e.style === 'death'));
  assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'deathRay'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('Dehydration (dry) emits directSpellFx(dehydrate) and dehydrate sfx on hit or mirror reflection, and fizzles on empty tile', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'DesertMage', 0);
  g.enterLevel(1, 20, 8, true);
  g.wizard = true;
  g.stats.level = 20;
  g.stats.int = 99;
  g.stats.spells = 30;
  g.stats.spellMax = 30;

  const lv = g.currentLevel;
  for (let x = 15; x <= 25; x++) {
    for (let y = 5; y <= 11; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }

  // 1. Casting dry (spellIdx 21) at an adjacent monster emits directSpellFx(dehydrate), sfx('dehydrate'), and monsterHit
  let hitEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = MONSTERS[MON_ID.ORC].hp;
    lv.item[21][8] = 0;
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(21, 2); // East -> (21, 8)
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      hitEvents = evs;
      break;
    }
  }
  assert.ok(hitEvents, 'Expected dry cast to succeed within 20 attempts');
  const dryFx = hitEvents.find((e) => e.type === 'directSpellFx');
  assert.ok(dryFx, 'Expected directSpellFx event for dry');
  assert.equal(dryFx.style, 'dehydrate');
  assert.equal(dryFx.x, 21);
  assert.equal(dryFx.y, 8);
  assert.equal(dryFx.reflected, false);
  assert.equal(dryFx.color, '#f59e0b');
  assert.ok(hitEvents.some((e) => e.type === 'sfx' && e.name === 'dehydrate'), 'Expected dehydrate sfx');
  assert.ok(!hitEvents.some((e) => e.type === 'sfx' && e.name === 'spell'), 'Expected generic spell sfx to be replaced');
  assert.ok(hitEvents.some((e) => e.type === 'monsterHit' && e.x === 21 && e.y === 8), 'Expected monsterHit on dry target');

  // 2. Mirror reflection emits bounce projectile + reflected directSpellFx(dehydrate) + sfx('dehydrate')
  lv.mon[21][8] = 0;
  lv.hitp[21][8] = 0;
  lv.item[21][8] = OBJ.OMIRROR;
  g.stats.hp = 500;
  g.stats.hpMax = 500;
  let reflectEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(21, 2);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      reflectEvents = evs;
      break;
    }
  }
  assert.ok(reflectEvents, 'Expected reflected dry cast to succeed within 20 attempts');
  assert.ok(reflectEvents.some((e) => e.type === 'projectile' && e.path.length === 3), 'Expected 3-point bounce projectile');
  const reflFx = reflectEvents.find((e) => e.type === 'directSpellFx');
  assert.ok(reflFx, 'Expected reflected directSpellFx event');
  assert.equal(reflFx.style, 'dehydrate');
  assert.equal(reflFx.x, 20);
  assert.equal(reflFx.y, 8);
  assert.equal(reflFx.reflected, true);
  assert.ok(reflectEvents.some((e) => e.type === 'sfx' && e.name === 'dehydrate'));
  assert.ok(!reflectEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));

  // 3. Empty tile emits spellFizzle(noTarget, #f59e0b) + sfx('fizzle'), no directSpellFx or dehydrate sfx
  lv.item[21][8] = 0;
  let emptyEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(21, 2);
    const evs = g.consumeEvents();
    if (evs.some((e) => e.type === 'spellFizzle' && e.reason === 'noTarget')) {
      emptyEvents = evs;
      break;
    }
  }
  assert.ok(emptyEvents, 'Expected noTarget spellFizzle within 20 attempts');
  const noTargetFizzle = emptyEvents.find((e) => e.type === 'spellFizzle' && e.reason === 'noTarget');
  assert.equal(noTargetFizzle.color, '#f59e0b');
  assert.ok(emptyEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.ok(!emptyEvents.some((e) => e.type === 'directSpellFx'));
  assert.ok(!emptyEvents.some((e) => e.type === 'sfx' && e.name === 'dehydrate'));

  // 4. splitTurnEvents sequences directSpellFx(dehydrate) + sfx('dehydrate') in Beat 1 ahead of monsterAttack in Beat 2
  const beats = splitTurnEvents([
    { type: 'spellCast', code: 'dry', name: 'Dehydration', color: '#f59e0b', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'dehydrate' },
    { type: 'directSpellFx', style: 'dehydrate', fromX: 20, fromY: 8, x: 21, y: 8, color: '#f59e0b', reflected: false },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'directSpellFx' && e.style === 'dehydrate'));
  assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'dehydrate'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('Phantasmal Forces (pha) emits directSpellFx(phantasm) and phantasm sfx on hit or mirror reflection, and fizzles on dud/empty tile', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'IllusionMage', 0);
  g.enterLevel(1, 20, 8, true);
  g.wizard = true;
  g.stats.level = 20;
  g.stats.int = 99;
  g.stats.wis = 99;
  g.stats.spells = 30;
  g.stats.spellMax = 30;

  const lv = g.currentLevel;
  for (let x = 15; x <= 25; x++) {
    for (let y = 5; y <= 11; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }

  // 1. Casting pha (spellIdx 12) at an adjacent Orc emits directSpellFx(phantasm), sfx('phantasm'), and monsterHit
  let hitEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.stats.wis = 99;
    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = MONSTERS[MON_ID.ORC].hp;
    lv.item[21][8] = 0;
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(12, 2); // East -> (21, 8)
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      hitEvents = evs;
      break;
    }
  }
  assert.ok(hitEvents, 'Expected pha cast to succeed within 20 attempts');
  const phaFx = hitEvents.find((e) => e.type === 'directSpellFx');
  assert.ok(phaFx, 'Expected directSpellFx event for pha');
  assert.equal(phaFx.style, 'phantasm');
  assert.equal(phaFx.x, 21);
  assert.equal(phaFx.y, 8);
  assert.equal(phaFx.reflected, false);
  assert.equal(phaFx.color, '#c084fc');
  assert.ok(hitEvents.some((e) => e.type === 'sfx' && e.name === 'phantasm'), 'Expected phantasm sfx');
  assert.ok(!hitEvents.some((e) => e.type === 'sfx' && e.name === 'spell'), 'Expected generic spell sfx to be replaced');
  assert.ok(hitEvents.some((e) => e.type === 'monsterHit' && e.x === 21 && e.y === 8), 'Expected monsterHit on pha target');

  // 2. Mirror reflection emits bounce projectile + reflected directSpellFx(phantasm) + sfx('phantasm')
  lv.mon[21][8] = 0;
  lv.hitp[21][8] = 0;
  lv.item[21][8] = OBJ.OMIRROR;
  g.stats.hp = 500;
  g.stats.hpMax = 500;
  let reflectEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(12, 2);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      reflectEvents = evs;
      break;
    }
  }
  assert.ok(reflectEvents, 'Expected reflected pha cast to succeed within 20 attempts');
  assert.ok(reflectEvents.some((e) => e.type === 'projectile' && e.path.length === 3), 'Expected 3-point bounce projectile');
  const reflFx = reflectEvents.find((e) => e.type === 'directSpellFx');
  assert.ok(reflFx, 'Expected reflected directSpellFx event');
  assert.equal(reflFx.style, 'phantasm');
  assert.equal(reflFx.x, 20);
  assert.equal(reflFx.y, 8);
  assert.equal(reflFx.reflected, true);
  assert.ok(reflectEvents.some((e) => e.type === 'sfx' && e.name === 'phantasm'));
  assert.ok(!reflectEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));

  // 3. WIS dud and empty tile emit spellFizzle(#c084fc) + sfx('fizzle'), no directSpellFx or phantasm sfx
  lv.item[21][8] = 0;
  lv.mon[21][8] = MON_ID.ORC;
  lv.hitp[21][8] = MONSTERS[MON_ID.ORC].hp;
  g.stats.wis = 3;
  let dudEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(12, 2);
    const evs = g.consumeEvents();
    if (evs.some((e) => e.type === 'spellFizzle' && e.reason === 'dud')) {
      dudEvents = evs;
      break;
    }
  }
  assert.ok(dudEvents, 'Expected dud spellFizzle when wis is 3');
  assert.equal(dudEvents.find((e) => e.type === 'spellFizzle').color, '#c084fc');
  assert.ok(dudEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.ok(!dudEvents.some((e) => e.type === 'directSpellFx'));
  assert.ok(!dudEvents.some((e) => e.type === 'sfx' && e.name === 'phantasm'));

  lv.mon[21][8] = 0;
  lv.hitp[21][8] = 0;
  g.stats.wis = 99;
  let emptyEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.timers.confuse = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(12, 2);
    const evs = g.consumeEvents();
    if (evs.some((e) => e.type === 'spellFizzle' && e.reason === 'noTarget')) {
      emptyEvents = evs;
      break;
    }
  }
  assert.ok(emptyEvents, 'Expected noTarget spellFizzle on empty tile');
  assert.equal(emptyEvents.find((e) => e.type === 'spellFizzle').color, '#c084fc');
  assert.ok(emptyEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.ok(!emptyEvents.some((e) => e.type === 'directSpellFx'));
  assert.ok(!emptyEvents.some((e) => e.type === 'sfx' && e.name === 'phantasm'));

  // 4. splitTurnEvents sequences directSpellFx(phantasm) + sfx('phantasm') in Beat 1 ahead of monsterAttack in Beat 2
  const beats = splitTurnEvents([
    { type: 'spellCast', code: 'pha', name: 'Phantasmal Forces', color: '#c084fc', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'phantasm' },
    { type: 'directSpellFx', style: 'phantasm', fromX: 20, fromY: 8, x: 21, y: 8, color: '#c084fc', reflected: false },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'directSpellFx' && e.style === 'phantasm'));
  assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'phantasm'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('Summon Demon (sum) emits demon directSpellFx + demonSlash SFX on hit/reflection, fizzle on empty tile, and sequences in Beat 1', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'DemonTest', 0);
  g.enterLevel(1, 20, 8, true);
  g.spellKnown[35] = true;
  g.stats.level = 15;
  g.stats.int = 25;
  g.stats.hpMax = 500;
  g.stats.hp = 500;
  g.stats.spellMax = 30;
  g.stats.spells = 30;
  g.stats.wis = 99;

  const lv = g.currentLevel;
  for (let x = 0; x < MAXX; x++) {
    for (let y = 0; y < MAXY; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }

  // 1. Successful hit emits directSpellFx(style: 'demon', color: '#f97316') + sfx('demonSlash') + monsterHit
  let hitEvents = null;
  for (let attempt = 0; attempt < 30; attempt++) {
    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = 300;
    g.stats.hp = 500;
    g.stats.spells = 30;
    g.timers.confuse = 0;
    g.timers.timeStop = 0;
    g.consumeEvents();
    g.executeSpell(35, 2);
    const evs = g.consumeEvents();
    if (evs.some((e) => e.type === 'directSpellFx')) {
      hitEvents = evs;
      break;
    }
  }
  assert.ok(hitEvents, 'Expected sum hit cast to succeed within 30 attempts');
  const fx = hitEvents.find((e) => e.type === 'directSpellFx');
  assert.equal(fx.style, 'demon');
  assert.equal(fx.x, 21);
  assert.equal(fx.y, 8);
  assert.equal(fx.reflected, false);
  assert.equal(fx.color, '#f97316');
  assert.ok(hitEvents.some((e) => e.type === 'sfx' && e.name === 'demonSlash'));
  assert.ok(!hitEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));
  assert.ok(hitEvents.some((e) => e.type === 'monsterHit'));

  // 2. Mirror reflection emits 3-point bounce projectile + reflected directSpellFx(demon) + sfx('demonSlash')
  lv.mon[21][8] = 0;
  lv.hitp[21][8] = 0;
  lv.item[21][8] = OBJ.OMIRROR;
  let reflectEvents = null;
  for (let attempt = 0; attempt < 30; attempt++) {
    g.stats.hp = 500;
    g.stats.spells = 30;
    g.timers.confuse = 0;
    g.timers.timeStop = 0;
    g.consumeEvents();
    g.executeSpell(35, 2);
    const evs = g.consumeEvents();
    if (evs.some((e) => e.type === 'directSpellFx')) {
      reflectEvents = evs;
      break;
    }
  }
  assert.ok(reflectEvents, 'Expected reflected sum cast to succeed within 30 attempts');
  assert.ok(reflectEvents.some((e) => e.type === 'projectile' && e.path.length === 3), 'Expected 3-point bounce projectile');
  const reflFx = reflectEvents.find((e) => e.type === 'directSpellFx');
  assert.equal(reflFx.style, 'demon');
  assert.equal(reflFx.x, 20);
  assert.equal(reflFx.y, 8);
  assert.equal(reflFx.reflected, true);
  assert.equal(reflFx.color, '#f97316');
  assert.ok(reflectEvents.some((e) => e.type === 'sfx' && e.name === 'demonSlash'));
  assert.ok(!reflectEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));

  // 3. Empty tile emits spellFizzle(#f97316, reason: 'noTarget') + sfx('fizzle'), no directSpellFx or demonSlash sfx
  lv.item[21][8] = 0;
  lv.mon[21][8] = 0;
  lv.hitp[21][8] = 0;
  let emptyEvents = null;
  for (let attempt = 0; attempt < 30; attempt++) {
    g.stats.hp = 500;
    g.stats.spells = 30;
    g.timers.confuse = 0;
    g.timers.timeStop = 0;
    g.consumeEvents();
    g.executeSpell(35, 2);
    const evs = g.consumeEvents();
    if (evs.some((e) => e.type === 'spellFizzle' && e.reason === 'noTarget')) {
      emptyEvents = evs;
      break;
    }
  }
  assert.ok(emptyEvents, 'Expected noTarget spellFizzle on empty tile');
  assert.equal(emptyEvents.find((e) => e.type === 'spellFizzle').color, '#f97316');
  assert.ok(emptyEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.ok(!emptyEvents.some((e) => e.type === 'directSpellFx'));
  assert.ok(!emptyEvents.some((e) => e.type === 'sfx' && e.name === 'demonSlash'));

  // 4. splitTurnEvents sequences directSpellFx(demon) + sfx('demonSlash') in Beat 1 ahead of monsterAttack in Beat 2
  const beats = splitTurnEvents([
    { type: 'spellCast', code: 'sum', name: 'Summon Demon', color: '#f97316', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'demonSlash' },
    { type: 'directSpellFx', style: 'demon', fromX: 20, fromY: 8, x: 21, y: 8, color: '#f97316', reflected: false },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'directSpellFx' && e.style === 'demon'));
  assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'demonSlash'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('Vaporize Rock (vpr) emits vaporize aoe with crumbled tile coords, replaces spell sfx, and sequences in Beat 1', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'VaporTest', 0);
  g.enterLevel(1, 20, 8, true);
  g.spellKnown[20] = true;
  g.stats.level = 10;
  g.stats.int = 25;
  g.difficulty = 0;

  const lv = g.currentLevel;
  const resetBoard = (withTargets) => {
    for (let x = 0; x < MAXX; x++) {
      for (let y = 0; y < MAXY; y++) {
        lv.mon[x][y] = 0;
        lv.hitp[x][y] = 0;
        lv.item[x][y] = 0;
      }
    }
    if (withTargets) {
      lv.item[21][8] = OBJ.OWALL;
      lv.item[19][8] = OBJ.OSTATUE;
      lv.mon[20][9] = MON_ID.XORN;
      lv.hitp[20][9] = 300;
    }
  };

  // 1. Casting vpr adjacent to wall, statue, and Xorn vaporizes tiles and replaces spell SFX
  let castEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    resetBoard(true);
    g.stats.spells = 30;
    g.timers.timeStop = 0;
    g.consumeEvents();
    g.executeSpell(20, 0);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      castEvents = evs;
      break;
    }
  }
  assert.ok(castEvents, 'Expected vpr cast to succeed within 20 attempts');
  assert.equal(lv.item[21][8], 0);
  assert.equal(lv.item[19][8], OBJ.OBOOK);

  const aoeEv = castEvents.find((e) => e.type === 'aoe');
  assert.ok(aoeEv, 'Expected aoe event from vpr');
  assert.equal(aoeEv.style, 'vaporize');
  assert.equal(aoeEv.x, 20);
  assert.equal(aoeEv.y, 8);
  assert.equal(aoeEv.color, '#94a3b8');
  assert.equal(aoeEv.tiles.length, 2);
  assert.ok(aoeEv.tiles.some((t) => t.x === 21 && t.y === 8 && t.kind === 'wall'));
  assert.ok(aoeEv.tiles.some((t) => t.x === 19 && t.y === 8 && t.kind === 'statue'));
  assert.ok(castEvents.some((e) => e.type === 'sfx' && e.name === 'vaporize'));
  assert.ok(!castEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));
  assert.ok(castEvents.some((e) => e.type === 'monsterHit' && e.x === 20 && e.y === 9));

  // 2. Open space emits empty tiles array + vaporize SFX
  resetBoard(false);
  g.consumeEvents();
  g.vaporizeRock();
  const openEvents = g.consumeEvents();
  const openAoe = openEvents.find((e) => e.type === 'aoe');
  assert.ok(openAoe);
  assert.equal(openAoe.style, 'vaporize');
  assert.deepEqual(openAoe.tiles, []);
  assert.ok(openEvents.some((e) => e.type === 'sfx' && e.name === 'vaporize'));

  // 3. splitTurnEvents sequences aoe(vaporize) + sfx('vaporize') in Beat 1 ahead of monsterAttack in Beat 2
  const beats = splitTurnEvents([
    { type: 'spellCast', code: 'vpr', name: 'Vaporize Rock', color: '#94a3b8', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'vaporize' },
    { type: 'aoe', x: 20, y: 8, color: '#94a3b8', style: 'vaporize', tiles: [{ x: 21, y: 8, kind: 'wall' }] },
    { type: 'monsterAttack', fromX: 21, fromY: 9, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'aoe' && e.style === 'vaporize'));
  assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'vaporize'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('Make a Wall (mkw) raises wall with directSpellFx(makeWall) + makeWall SFX, fizzles when blocked, and sequences in Beat 1', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'WallTest', 0);
  g.enterLevel(1, 20, 8, true);
  g.spellKnown[32] = true;
  g.stats.level = 12;
  g.stats.int = 25;

  const lv = g.currentLevel;
  for (let x = 0; x < MAXX; x++) {
    for (let y = 0; y < MAXY; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }

  // 1. Casting mkw into an open adjacent tile raises OWALL, emits directSpellFx(makeWall), and replaces spell SFX
  let castEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    lv.item[21][8] = 0;
    lv.know[21][8] = 0;
    g.stats.spells = 30;
    g.timers.confuse = 0;
    g.timers.timeStop = 0;
    g.consumeEvents();
    g.executeSpell(32, 2);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      castEvents = evs;
      break;
    }
  }
  assert.ok(castEvents, 'Expected mkw cast to succeed within 20 attempts');
  assert.equal(lv.item[21][8], OBJ.OWALL);
  assert.equal(lv.know[21][8], 1);

  const fx = castEvents.find((e) => e.type === 'directSpellFx');
  assert.ok(fx, 'Expected directSpellFx event from mkw');
  assert.equal(fx.style, 'makeWall');
  assert.equal(fx.fromX, 20);
  assert.equal(fx.fromY, 8);
  assert.equal(fx.x, 21);
  assert.equal(fx.y, 8);
  assert.equal(fx.color, '#94a3b8');
  assert.ok(castEvents.some((e) => e.type === 'sfx' && e.name === 'makeWall'));
  assert.ok(!castEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));

  // 2. Blocked tile emits spellFizzle(reason: 'blocked', color: '#94a3b8') + sfx('fizzle'), no directSpellFx or makeWall
  g.consumeEvents();
  g.makeWallDir(2);
  const blockedEvents = g.consumeEvents();
  const fizzle = blockedEvents.find((e) => e.type === 'spellFizzle');
  assert.ok(fizzle);
  assert.equal(fizzle.reason, 'blocked');
  assert.equal(fizzle.color, '#94a3b8');
  assert.ok(blockedEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.ok(!blockedEvents.some((e) => e.type === 'directSpellFx'));
  assert.ok(!blockedEvents.some((e) => e.type === 'sfx' && e.name === 'makeWall'));

  // 3. splitTurnEvents sequences directSpellFx(makeWall) + sfx('makeWall') in Beat 1 ahead of monsterAttack in Beat 2
  const beats = splitTurnEvents([
    { type: 'spellCast', code: 'mkw', name: 'Make a Wall', color: '#94a3b8', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'makeWall' },
    { type: 'directSpellFx', style: 'makeWall', fromX: 20, fromY: 8, x: 21, y: 8, color: '#94a3b8' },
    { type: 'monsterAttack', fromX: 21, fromY: 9, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'directSpellFx' && e.style === 'makeWall'));
  assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'makeWall'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('Scare Monster (sca) sets scareMonst timer, emits crimson spellCast + scare SFX, and sequences in Beat 1', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'ScareTest', 0);
  g.enterLevel(1, 20, 8, true);
  g.spellKnown[27] = true;
  g.stats.level = 10;
  g.stats.int = 25;

  const lv = g.currentLevel;
  for (let x = 0; x < MAXX; x++) {
    for (let y = 0; y < MAXY; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
    }
  }

  // 1. Casting sca sets scareMonst timer, emits spellCast(#ef4444), and replaces spell SFX with scare
  let castEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.scareMonst = 0;
    g.timers.timeStop = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(27, 0);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      castEvents = evs;
      break;
    }
  }
  assert.ok(castEvents, 'Expected sca cast to succeed within 20 attempts');
  assert.ok(g.timers.scareMonst > 0);

  const castEv = castEvents.find((e) => e.type === 'spellCast');
  assert.ok(castEv, 'Expected spellCast event from sca');
  assert.equal(castEv.code, 'sca');
  assert.equal(castEv.color, '#ef4444');
  assert.equal(castEv.fromX, 20);
  assert.equal(castEv.fromY, 8);
  assert.ok(castEvents.some((e) => e.type === 'sfx' && e.name === 'scare'));
  assert.ok(!castEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));

  // 2. splitTurnEvents sequences spellCast(sca) + sfx('scare') in Beat 1 ahead of monsterAttack in Beat 2
  const beats = splitTurnEvents([
    { type: 'spellCast', code: 'sca', name: 'Scare Monster', color: '#ef4444', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'scare' },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'spellCast' && e.code === 'sca'));
  assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'scare'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('Hold Monster (hld) and Time Stop (stp) set timers, emit themed spellCast + custom SFX, and sequence in Beat 1', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'ControlTest', 0);
  g.enterLevel(1, 20, 8, true);
  g.spellKnown[28] = true;
  g.spellKnown[29] = true;
  g.stats.level = 12;
  g.stats.int = 25;

  const lv = g.currentLevel;
  for (let x = 0; x < MAXX; x++) {
    for (let y = 0; y < MAXY; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
    }
  }

  // 1. Casting hld sets holdMonst timer, emits spellCast(#38bdf8), and replaces spell SFX with hold
  let holdEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.holdMonst = 0;
    g.timers.timeStop = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(28, 0);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      holdEvents = evs;
      break;
    }
  }
  assert.ok(holdEvents, 'Expected hld cast to succeed within 20 attempts');
  assert.ok(g.timers.holdMonst > 0);
  const holdCast = holdEvents.find((e) => e.type === 'spellCast');
  assert.ok(holdCast, 'Expected spellCast event from hld');
  assert.equal(holdCast.code, 'hld');
  assert.equal(holdCast.color, '#38bdf8');
  assert.equal(holdCast.fromX, 20);
  assert.equal(holdCast.fromY, 8);
  assert.ok(holdEvents.some((e) => e.type === 'sfx' && e.name === 'hold'));
  assert.ok(!holdEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));

  // 2. Casting stp sets timeStop timer, emits spellCast(#818cf8), and replaces spell SFX with timeStop
  let stopEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    g.timers.timeStop = 0;
    g.stats.spells = 30;
    g.consumeEvents();
    g.executeSpell(29, 0);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      stopEvents = evs;
      break;
    }
  }
  assert.ok(stopEvents, 'Expected stp cast to succeed within 20 attempts');
  assert.ok(g.timers.timeStop > 0);
  const stopCast = stopEvents.find((e) => e.type === 'spellCast');
  assert.ok(stopCast, 'Expected spellCast event from stp');
  assert.equal(stopCast.code, 'stp');
  assert.equal(stopCast.color, '#818cf8');
  assert.equal(stopCast.fromX, 20);
  assert.equal(stopCast.fromY, 8);
  assert.ok(stopEvents.some((e) => e.type === 'sfx' && e.name === 'timeStop'));
  assert.ok(!stopEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));

  // 3. splitTurnEvents sequences hld and stp events in Beat 1 ahead of monsterAttack in Beat 2
  const holdBeats = splitTurnEvents([
    { type: 'spellCast', code: 'hld', name: 'Hold Monster', color: '#38bdf8', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'hold' },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(holdBeats.length, 2);
  assert.equal(holdBeats[0].delay, 0);
  assert.ok(holdBeats[0].events.some((e) => e.type === 'spellCast' && e.code === 'hld'));
  assert.ok(holdBeats[0].events.some((e) => e.type === 'sfx' && e.name === 'hold'));
  assert.equal(holdBeats[1].delay, PLAYER_TO_MONSTER_DELAY);

  const stopBeats = splitTurnEvents([
    { type: 'spellCast', code: 'stp', name: 'Time Stop', color: '#818cf8', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'timeStop' },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(stopBeats.length, 2);
  assert.equal(stopBeats[0].delay, 0);
  assert.ok(stopBeats[0].events.some((e) => e.type === 'spellCast' && e.code === 'stp'));
  assert.ok(stopBeats[0].events.some((e) => e.type === 'sfx' && e.name === 'timeStop'));
  assert.equal(stopBeats[1].delay, PLAYER_TO_MONSTER_DELAY);
});

test('Teleport Away (tel) emits teleportAway directSpellFx + teleport SFX at source tile, fizzles when empty, and sequences in Beat 1', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'TeleportTest', 0);
  g.enterLevel(1, 20, 8, true);
  g.spellKnown[30] = true;
  g.stats.level = 12;
  g.stats.int = 25;

  const lv = g.currentLevel;
  const resetBoard = (withOrc) => {
    for (let x = 0; x < MAXX; x++) {
      for (let y = 0; y < MAXY; y++) {
        lv.mon[x][y] = 0;
        lv.hitp[x][y] = 0;
        lv.item[x][y] = 0;
      }
    }
    if (withOrc) {
      lv.mon[21][8] = MON_ID.ORC;
      lv.hitp[21][8] = MONSTERS[MON_ID.ORC].hp;
    }
  };

  // 1. Casting tel at adjacent Orc emits directSpellFx(teleportAway) + sfx('teleport') + monsterAppear(teleport)
  let castEvents = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    resetBoard(true);
    g.stats.spells = 30;
    g.timers.confuse = 0;
    g.timers.timeStop = 0;
    g.consumeEvents();
    g.executeSpell(30, 2);
    const evs = g.consumeEvents();
    if (!evs.some((e) => e.type === 'spellFizzle')) {
      castEvents = evs;
      break;
    }
  }
  assert.ok(castEvents, 'Expected tel cast to succeed within 20 attempts');
  assert.equal(lv.mon[21][8], 0);
  const appear = castEvents.find((e) => e.type === 'monsterAppear');
  assert.ok(appear, 'Expected monsterAppear event at destination');
  assert.equal(appear.source, 'teleport');
  assert.equal(appear.monId, MON_ID.ORC);

  const fx = castEvents.find((e) => e.type === 'directSpellFx');
  assert.ok(fx, 'Expected directSpellFx event from tel');
  assert.equal(fx.style, 'teleportAway');
  assert.equal(fx.fromX, 20);
  assert.equal(fx.fromY, 8);
  assert.equal(fx.x, 21);
  assert.equal(fx.y, 8);
  assert.equal(fx.monId, MON_ID.ORC);
  assert.equal(fx.color, '#38bdf8');
  assert.ok(castEvents.some((e) => e.type === 'sfx' && e.name === 'teleport'));
  assert.ok(!castEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));

  // 2. Empty tile emits spellFizzle(reason: 'noTarget', color: '#38bdf8') + sfx('fizzle'), no directSpellFx or teleport sfx
  resetBoard(false);
  g.consumeEvents();
  g.teleportMonsterDir(2);
  const emptyEvents = g.consumeEvents();
  const fizzle = emptyEvents.find((e) => e.type === 'spellFizzle');
  assert.ok(fizzle);
  assert.equal(fizzle.reason, 'noTarget');
  assert.equal(fizzle.color, '#38bdf8');
  assert.ok(emptyEvents.some((e) => e.type === 'sfx' && e.name === 'fizzle'));
  assert.ok(!emptyEvents.some((e) => e.type === 'directSpellFx'));
  assert.ok(!emptyEvents.some((e) => e.type === 'sfx' && e.name === 'teleport'));

  // 3. splitTurnEvents sequences directSpellFx(teleportAway) + sfx('teleport') in Beat 1 ahead of monsterAttack in Beat 2
  const beats = splitTurnEvents([
    { type: 'spellCast', code: 'tel', name: 'Teleport Away', color: '#38bdf8', fromX: 20, fromY: 8 },
    { type: 'sfx', name: 'teleport' },
    { type: 'directSpellFx', style: 'teleportAway', fromX: 20, fromY: 8, x: 21, y: 8, monId: MON_ID.ORC, color: '#38bdf8' },
    { type: 'monsterAttack', fromX: 22, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 4 },
    { type: 'sfx', name: 'hurt' },
  ]);
  assert.equal(beats.length, 2);
  assert.equal(beats[0].delay, 0);
  assert.ok(beats[0].events.some((e) => e.type === 'directSpellFx' && e.style === 'teleportAway'));
  assert.ok(beats[0].events.some((e) => e.type === 'sfx' && e.name === 'teleport'));
  assert.equal(beats[1].delay, PLAYER_TO_MONSTER_DELAY);
  assert.ok(beats[1].events.some((e) => e.type === 'monsterAttack'));
});

test('Player teleports (Warp, Scroll of Teleportation, teleport trap) emit teleportArrive FX after levelChange and deduplicated teleport SFX', () => {
  const origRandom = Math.random;
  try {
    const g = new UlarnGame();
    g.startNewGame('f', 'WarpTester', 0);
    g.enterLevel(5, 20, 8, true);
    g.stats.level = 12;
    g.wizard = false;

    // 1. Cross-floor Z Warp via selfTeleportCommand: emits levelChange THEN teleportArrive FX + single teleport SFX, no stairs SFX
    Math.random = () => 0.1; // rnd(151)=16 >= 3 (survives), rnd(5)+5-3 = 3 (cross-floor)
    g.consumeEvents();
    g.selfTeleportCommand();
    const warpEvs = g.consumeEvents();
    const lvlIdx = warpEvs.findIndex((e) => e.type === 'levelChange');
    const arriveIdx = warpEvs.findIndex((e) => e.type === 'directSpellFx' && e.style === 'teleportArrive');
    assert.ok(lvlIdx >= 0, 'Expected levelChange on cross-floor warp');
    assert.ok(arriveIdx > lvlIdx, 'Expected teleportArrive after levelChange so new-floor FX survives clear');
    const arriveFx = warpEvs[arriveIdx];
    assert.equal(arriveFx.x, g.px);
    assert.equal(arriveFx.y, g.py);
    assert.equal(arriveFx.color, '#38bdf8');
    assert.equal(warpEvs.filter((e) => e.type === 'sfx' && e.name === 'teleport').length, 1);
    assert.ok(!warpEvs.some((e) => e.type === 'sfx' && e.name === 'stairs'));

    // 2. Scroll of Teleportation via readScroll(8): replaces generic magic SFX with single teleport SFX and emits teleportArrive
    g.enterLevel(5, 20, 8, true);
    Math.random = () => 0.5; // same-floor teleport
    g.consumeEvents();
    g.readScroll(8);
    const scrollEvs = g.consumeEvents();
    const scrollArrive = scrollEvs.find((e) => e.type === 'directSpellFx' && e.style === 'teleportArrive');
    assert.ok(scrollArrive, 'Expected teleportArrive FX on Scroll of Teleportation');
    assert.equal(scrollArrive.x, g.px);
    assert.equal(scrollArrive.y, g.py);
    assert.equal(scrollEvs.filter((e) => e.type === 'sfx' && e.name === 'teleport').length, 1);
    assert.ok(!scrollEvs.some((e) => e.type === 'sfx' && e.name === 'magic'));

    // 3. Teleport trap (sfx('teleport') emitted before teleportPlayer(false)): does not double-emit teleport SFX
    g.consumeEvents();
    g.emit('sfx', { name: 'teleport' });
    g.teleportPlayer(false);
    const trapEvs = g.consumeEvents();
    assert.ok(trapEvs.some((e) => e.type === 'directSpellFx' && e.style === 'teleportArrive'));
    assert.equal(trapEvs.filter((e) => e.type === 'sfx' && e.name === 'teleport').length, 1);

    // 4. Rock death on selfTeleportCommand emits no teleportArrive FX
    Math.random = () => 0.0; // rnd(151)=1 < 3 -> materialized inside solid rock
    g.consumeEvents();
    g.selfTeleportCommand();
    const deathEvs = g.consumeEvents();
    assert.equal(g.state, 'dead');
    assert.ok(!deathEvs.some((e) => e.type === 'directSpellFx' && e.style === 'teleportArrive'));
  } finally {
    Math.random = origRandom;
  }
});

test('Scroll of Pulverization emits vaporize aoe (noHeroRing) and vaporize SFX when shattering walls, statues, thrones, or doors', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'PulvTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.difficulty = 0;

  const lv = g.currentLevel;
  const resetBoard = () => {
    for (let x = 0; x < MAXX; x++) {
      for (let y = 0; y < MAXY; y++) {
        lv.mon[x][y] = 0;
        lv.hitp[x][y] = 0;
        lv.item[x][y] = 0;
      }
    }
  };

  // 1. Shattering a stone wall via Scroll of Pulverization (isScrollRay + dir 2 East)
  resetBoard();
  lv.item[22][8] = OBJ.OWALL;
  g.consumeEvents();
  g.pendingDirection = { spellIdx: 22, code: 'pulv', name: 'Pulverization', isScrollRay: true };
  g.castSpellInDirection(2);
  const wallEvs = g.consumeEvents();
  assert.equal(lv.item[22][8], 0);
  const wallProj = wallEvs.find((e) => e.type === 'projectile');
  assert.ok(wallProj);
  assert.equal(wallProj.color, '#f43f5e');
  assert.equal(wallProj.style, undefined);
  const wallAoe = wallEvs.find((e) => e.type === 'aoe');
  assert.ok(wallAoe);
  assert.equal(wallAoe.style, 'vaporize');
  assert.equal(wallAoe.x, 22);
  assert.equal(wallAoe.y, 8);
  assert.equal(wallAoe.color, '#94a3b8');
  assert.equal(wallAoe.noHeroRing, true);
  assert.deepEqual(wallAoe.tiles, [{ x: 22, y: 8, kind: 'wall' }]);
  assert.ok(wallEvs.some((e) => e.type === 'sfx' && e.name === 'vaporize'));

  // 2. Shattering a statue, throne, and closed door
  for (const [objId, expectedItem, kind] of [
    [OBJ.OSTATUE, OBJ.OBOOK, 'statue'],
    [OBJ.OTHRONE, OBJ.OTHRONE2, 'throne'],
    [OBJ.OCLOSEDDOOR, 0, 'door'],
  ]) {
    resetBoard();
    lv.item[22][8] = objId;
    g.consumeEvents();
    g.pendingDirection = { spellIdx: 22, code: 'pulv', name: 'Pulverization', isScrollRay: true };
    g.castSpellInDirection(2);
    const evs = g.consumeEvents();
    assert.equal(lv.item[22][8], expectedItem);
    const aoe = evs.find((e) => e.type === 'aoe');
    assert.ok(aoe, `Expected vaporize aoe for ${kind}`);
    assert.equal(aoe.style, 'vaporize');
    assert.equal(aoe.noHeroRing, true);
    assert.deepEqual(aoe.tiles, [{ x: 22, y: 8, kind }]);
    assert.ok(evs.some((e) => e.type === 'sfx' && e.name === 'vaporize'));
  }

  // 3. Low-power missile failing to shatter wall emits no vaporize aoe or vaporize SFX
  resetBoard();
  lv.item[22][8] = OBJ.OWALL;
  g.consumeEvents();
  g.fireMissile(1, 30, 'Magic missile strikes', 2, '#60a5fa');
  const weakEvs = g.consumeEvents();
  assert.equal(lv.item[22][8], OBJ.OWALL);
  assert.ok(!weakEvs.some((e) => e.type === 'aoe' && e.style === 'vaporize'));
  assert.ok(!weakEvs.some((e) => e.type === 'sfx' && e.name === 'vaporize'));
});

test('8-slot per-hero saves isolate slots, silently overwrite same hero, and track latest save', () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    const elf = new UlarnGame();
    elf.startNewGame('d', 'Legolas', 0);
    assert.equal(elf.saveGame(), true);

    const dwarf = new UlarnGame();
    dwarf.startNewGame('g', 'Gimli', 1, 'casual');
    dwarf.enterLevel(2, 15, 8, true);
    assert.equal(dwarf.saveGame(), true);

    const wiz = new UlarnGame();
    wiz.startNewGame('b', 'Gandalf', 0);
    wiz.enterLevel(5, 20, 8, true);
    assert.equal(wiz.saveGame(), true);

    const all = UlarnGame.getAllSaveSummaries();
    assert.deepEqual(Object.keys(all).sort(), ['b', 'd', 'g']);
    assert.equal(UlarnGame.getLatestSaveSummary()?.classId, 'b');
    assert.equal(UlarnGame.hasSave('d'), true);
    assert.equal(UlarnGame.hasSave('a'), false);

    // Overwriting Elf updates Elf slot without disturbing Dwarf/Wizard, and makes Elf the latest save
    elf.startNewGame('d', 'Thranduil', 0);
    elf.enterLevel(3, 18, 8, true);
    assert.equal(elf.saveGame(), true);

    const after = UlarnGame.getAllSaveSummaries();
    assert.equal(after.d.name, 'Thranduil');
    assert.equal(after.d.floor, 'Dungeon 3');
    assert.equal(after.g.name, 'Gimli');
    assert.equal(after.b.name, 'Gandalf');
    assert.equal(UlarnGame.getLatestSaveSummary()?.classId, 'd');

    // loadGame(classId) loads the specific hero, while loadGame() loads the latest save
    const loadedDwarf = new UlarnGame();
    assert.equal(loadedDwarf.loadGame('g'), true);
    assert.equal(loadedDwarf.playerName, 'Gimli');
    assert.equal(loadedDwarf.classId, 'g');
    assert.equal(loadedDwarf.level, 2);

    const loadedLatest = new UlarnGame();
    assert.equal(loadedLatest.loadGame(), true);
    assert.equal(loadedLatest.playerName, 'Thranduil');
    assert.equal(loadedLatest.classId, 'd');
    assert.equal(loadedLatest.level, 3);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('legacy ularn_iso_save_v1 migrates automatically into hero slot and survives saving another hero', () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    // Produce a valid payload, then move it into the legacy v1 key without savedAt
    const legacyHero = new UlarnGame();
    legacyHero.startNewGame('h', 'Stallone', 0);
    assert.equal(legacyHero.saveGame(), true);
    const v2Key = UlarnGame.getSlotKey('h');
    const payload = JSON.parse(store.get(v2Key));
    delete payload.savedAt;
    store.delete(v2Key);
    store.set('ularn_iso_save_v1', JSON.stringify(payload));

    assert.equal(UlarnGame.hasSave(), true);
    assert.equal(UlarnGame.hasSave('h'), true);
    const summary = UlarnGame.getSaveSummary('h');
    assert.equal(summary?.name, 'Stallone');
    assert.equal(summary?.classId, 'h');
    assert.equal(store.has('ularn_iso_save_v1'), false);
    assert.equal(store.has(v2Key), true);

    // Saving a different hero preserves the migrated Rambo slot
    const ogre = new UlarnGame();
    ogre.startNewGame('a', 'Shrek', 0);
    assert.equal(ogre.saveGame(), true);
    assert.equal(UlarnGame.hasSave('h'), true);
    assert.equal(UlarnGame.hasSave('a'), true);

    const reloadedLegacy = new UlarnGame();
    assert.equal(reloadedLegacy.loadGame('h'), true);
    assert.equal(reloadedLegacy.playerName, 'Stallone');
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('TitleScene auto-stages latest saved hero and exposes smart archway metadata', () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const mockCanvas = {
    clientWidth: 1280,
    clientHeight: 800,
    getContext: () => ({}),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 800 }),
  };
  try {
    const selected = [];
    const scene = new TitleScene(mockCanvas, {
      onSelectHero(cls) {
        selected.push(cls.id);
      },
    });

    // With 0 saves, resetForTitle leaves stage empty
    scene.resetForTitle();
    assert.equal(scene.selectedClassId, null);
    assert.equal(scene.getStagedHero(), null);
    assert.equal(selected.length, 0);

    // Save two heroes; resetForTitle auto-stages the latest one onto the stage
    const g1 = new UlarnGame();
    g1.startNewGame('a', 'Grog', 0);
    g1.saveGame();
    const g2 = new UlarnGame();
    g2.startNewGame('e', 'Garrett', 0);
    g2.enterLevel(2, 20, 8, true);
    g2.saveGame();

    scene.resetForTitle();
    assert.equal(scene.selectedClassId, 'e');
    assert.equal(scene.getStagedHero()?.cls.id, 'e');
    assert.equal(selected.at(-1), 'e');
    assert.equal(scene.getSaveSummaryFor('e')?.name, 'Garrett');
    assert.equal(scene.getSaveSummaryFor('e')?.floor, 'Dungeon 2');
    assert.equal(scene.getSaveSummaryFor('b'), null);

    // Selecting an unsaved hero via stageHeroImmediately updates staged save lookup
    scene.stageHeroImmediately('b');
    assert.equal(scene.getStagedHero()?.cls.id, 'b');
    assert.equal(scene.getSaveSummaryFor('b'), null);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('shouldConfirmUnload returns true only during active gameplay', () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    const g = new UlarnGame();
    assert.equal(g.shouldConfirmUnload(), false, 'title screen does not prompt on reload');

    g.startNewGame('f', 'Tester', 0);
    assert.equal(g.shouldConfirmUnload(), true, 'active new game prompts on reload');
    assert.equal(g.saveGame(), true);

    g.die('fell into a pit');
    assert.equal(g.state, 'dead');
    assert.equal(g.shouldConfirmUnload(), false, 'dead game over screen does not prompt');

    const reloaded = new UlarnGame();
    assert.equal(reloaded.shouldConfirmUnload(), false);
    assert.equal(reloaded.loadGame('f'), true);
    assert.equal(reloaded.shouldConfirmUnload(), true, 'loaded active game prompts on reload');

    reloaded.state = 'won';
    assert.equal(reloaded.shouldConfirmUnload(), false, 'victory screen does not prompt');
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('drawItemIcon renders collectible items with DPR scaling and suppresses floating signs', () => {
  const texts = [];
  const mockCtx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: '',
    font: '',
    textAlign: '',
    textBaseline: '',
    shadowColor: '',
    shadowBlur: 0,
    globalAlpha: 1,
    save() {},
    restore() {},
    setTransform() {},
    clearRect() {},
    translate() {},
    scale() {},
    rotate() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    ellipse() {},
    bezierCurveTo() {},
    quadraticCurveTo() {},
    roundRect() {},
    fillRect() {},
    strokeRect() {},
    fill() {},
    stroke() {},
    measureText(text) { return { width: String(text).length * 6 }; },
    fillText(text) { texts.push(String(text)); },
  };
  const makeCanvas = () => ({
    width: 0,
    height: 0,
    style: {},
    getContext: (kind) => (kind === '2d' ? mockCtx : null),
  });

  const hadWindow = Object.prototype.hasOwnProperty.call(globalThis, 'window');
  const prevWindow = globalThis.window;
  try {
    globalThis.window = { devicePixelRatio: 2 };
    const sampleItems = [
      [OBJ.OGOLDPILE, 0],
      [OBJ.ODIAMOND, 0],
      [OBJ.ORUBY, 0],
      [OBJ.OEMERALD, 0],
      [OBJ.OSAPPHIRE, 0],
      [OBJ.OPLATE, 2],
      [OBJ.OELVENCHAIN, 0],
      [OBJ.OSHIELD, 1],
      [OBJ.ODAGGER, 1],
      [OBJ.OHAMMER, 0],
      [OBJ.OLANCE, 0],
      [OBJ.OSLAYER, 0],
      [OBJ.OPOTION, 3],
      [OBJ.OPOTION, 21],
      [OBJ.OSCROLL, 4],
      [OBJ.OBOOK, 1],
      [OBJ.OCOOKIE, 0],
      [OBJ.ORINGOFEXTRA, 1],
      [OBJ.OORB, 0],
      [OBJ.OORBOFDRAGON, 0],
      [OBJ.OSPEED, 0],
      [OBJ.OSHROOMS, 0],
      [OBJ.OLARNEYE, 0],
      [OBJ.OAMULET, 0],
    ];

    for (const [obj, arg] of sampleItems) {
      const canvas = makeCanvas();
      const framing = getItemIconFraming(obj, ITEM_ICON_SIZE);
      assert.ok(framing.scale > 0);
      drawItemIcon(canvas, obj, arg);
      assert.equal(canvas.width, ITEM_ICON_SIZE * 2);
      assert.equal(canvas.height, ITEM_ICON_SIZE * 2);
      assert.equal(canvas.style.width, `${ITEM_ICON_SIZE}px`);
      assert.equal(canvas.style.height, `${ITEM_ICON_SIZE}px`);
    }
    assert.deepEqual(
      getItemIconFraming(OBJ.OSLAYER, ITEM_ICON_SIZE),
      getItemIconFraming(OBJ.OLANCE, ITEM_ICON_SIZE),
    );
    assert.deepEqual(texts, [], 'Pack item icons must suppress floating signs like CURE! and EYE OF LARN');

    // Default dungeon/gallery rendering without hideSign still draws floating signs
    drawPropOrBuilding(mockCtx, 0, 0, OBJ.OPOTION, 21, 0, 'dungeon');
    drawPropOrBuilding(mockCtx, 0, 0, OBJ.OLARNEYE, 0, 0, 'dungeon');
    assert.deepEqual(texts, ['CURE!', 'EYE OF LARN']);
  } finally {
    if (hadWindow) {
      globalThis.window = prevWindow;
    } else {
      delete globalThis.window;
    }
  }
});

test('OBJ.OSLAYER renders with bespoke arcane-violet glow on floor, in static icons, and when wielded by hero', () => {
  function createTrackingCtx() {
    const shadowColors = [];
    const shadowBlurs = [];
    const stateStack = [];
    const ctx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: '',
      lineJoin: '',
      globalAlpha: 1,
      _shadowColor: '',
      _shadowBlur: 0,
      get shadowColor() { return this._shadowColor; },
      set shadowColor(v) { this._shadowColor = v; shadowColors.push(v); },
      get shadowBlur() { return this._shadowBlur; },
      set shadowBlur(v) { this._shadowBlur = v; shadowBlurs.push(v); },
      save() {
        stateStack.push({
          fillStyle: this.fillStyle,
          strokeStyle: this.strokeStyle,
          lineWidth: this.lineWidth,
          _shadowColor: this._shadowColor,
          _shadowBlur: this._shadowBlur,
        });
      },
      restore() {
        const prev = stateStack.pop();
        if (prev) {
          this.fillStyle = prev.fillStyle;
          this.strokeStyle = prev.strokeStyle;
          this.lineWidth = prev.lineWidth;
          this._shadowColor = prev._shadowColor;
          this._shadowBlur = prev._shadowBlur;
        }
      },
      setLineDash() {},
      translate() {},
      scale() {},
      rotate() {},
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() {},
      arc() {},
      ellipse() {},
      bezierCurveTo() {},
      quadraticCurveTo() {},
      roundRect() {},
      fillRect() {},
      strokeRect() {},
      fill() {},
      stroke() {},
    };
    return { ctx, shadowColors, shadowBlurs };
  }

  // Animated floor Slayer uses pulsing arcane-violet glow
  const animFloor = createTrackingCtx();
  drawPropOrBuilding(animFloor.ctx, 0, 0, OBJ.OSLAYER, 0, 0.4, 'dungeon');
  assert.ok(animFloor.shadowColors.includes('#a855f7'));
  assert.ok(animFloor.shadowBlurs.some((b) => b > 6));
  assert.equal(animFloor.ctx.shadowBlur, 0);

  // Static icon pose uses steady glow = 6
  const staticFloor = createTrackingCtx();
  drawPropOrBuilding(staticFloor.ctx, 0, 0, OBJ.OSLAYER, 0, 1.25, 'dungeon', { staticPose: true });
  assert.ok(staticFloor.shadowColors.includes('#a855f7'));
  assert.ok(staticFloor.shadowBlurs.includes(6));

  // Regular/powerful fallback (e.g. Sunsword) leaves shadow glow unset
  const swordFloor = createTrackingCtx();
  drawPropOrBuilding(swordFloor.ctx, 0, 0, OBJ.OSWORD, 0, 1.25, 'dungeon');
  assert.equal(swordFloor.shadowColors.length, 0);
  assert.equal(swordFloor.shadowBlurs.length, 0);

  // Hero wielding Slayer renders cleanly in Front and Back views with #a855f7 glow
  for (const isBack of [false, true]) {
    const heroRun = createTrackingCtx();
    drawHero(heroRun.ctx, 0, 0, {
      classDef: CHARACTER_CLASSES[0],
      isBack,
      wieldObj: OBJ.OSLAYER,
      time: 0.5,
    });
    assert.ok(heroRun.shadowColors.includes('#a855f7'), `Expected Slayer glow in ${isBack ? 'Back' : 'Front'} view`);
    assert.ok(heroRun.shadowBlurs.includes(5));
  }
});

test('isMonsterInvisToPlayer and monster attack events reflect visibility items and monId', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'InvisVisTester', 0);
  g.enterLevel(1, 20, 8, true);

  // Regular monster is always visible
  assert.equal(g.isMonsterInvisToPlayer(MON_ID.ORC), false);

  // Invisible Stalker: invisible unless seeInvis > 0, OAMULET (sets seeInvis > 0), or wizard
  assert.equal(g.isMonsterInvisToPlayer(MON_ID.INVISIBLESTALKER), true);
  g.timers.seeInvis = 10;
  assert.equal(g.isMonsterInvisToPlayer(MON_ID.INVISIBLESTALKER), false);
  g.timers.seeInvis = 0;
  assert.equal(g.isMonsterInvisToPlayer(MON_ID.INVISIBLESTALKER), true);
  g.wizard = true;
  assert.equal(g.isMonsterInvisToPlayer(MON_ID.INVISIBLESTALKER), false);
  g.wizard = false;

  // Demon Lords / Demon Prince / Lucifer: invisible unless eyeOfLarn (OLARNEYE) or wizard
  for (const demonId of [MON_ID.DEMONLORD, MON_ID.DEMONPRINCE, MON_ID.LUCIFER]) {
    assert.equal(g.isMonsterInvisToPlayer(demonId), true);
    g.passives.eyeOfLarn = true;
    assert.equal(g.isMonsterInvisToPlayer(demonId), false);
    g.passives.eyeOfLarn = false;
    g.wizard = true;
    assert.equal(g.isMonsterInvisToPlayer(demonId), false);
    g.wizard = false;
  }

  // hitPlayer and specialAttack include monId in emitted events
  const lv = g.currentLevel;
  lv.mon[21][8] = MON_ID.INVISIBLESTALKER;
  lv.hitp[21][8] = MONSTERS[MON_ID.INVISIBLESTALKER].hp;
  g.stats.hp = 999;
  g.stats.hpMax = 999;
  g.consumeEvents();
  g.hitPlayer(21, 8);
  const atkEv = g.consumeEvents().find((e) => e.type === 'monsterAttack');
  assert.ok(atkEv, 'Expected monsterAttack event from hitPlayer');
  assert.equal(atkEv.monId, MON_ID.INVISIBLESTALKER);

  lv.mon[21][8] = MON_ID.LUCIFER;
  lv.hitp[21][8] = MONSTERS[MON_ID.LUCIFER].hp;
  g.specialAttack(6, 21, 8, MONSTERS[MON_ID.LUCIFER]);
  const lungeEv = g.consumeEvents().find((e) => e.type === 'monsterLunge');
  assert.ok(lungeEv, 'Expected monsterLunge event from specialAttack');
  assert.equal(lungeEv.monId, MON_ID.LUCIFER);
});

test('computeInvisFlashAlpha and IsoRenderer invisible attack flash lifecycle', () => {
  // Alpha curve checks
  assert.equal(computeInvisFlashAlpha(0), 0);
  assert.equal(computeInvisFlashAlpha(-0.2), 0);
  assert.equal(computeInvisFlashAlpha(1), 0);
  assert.equal(computeInvisFlashAlpha(1.5), 0);
  assert.ok(computeInvisFlashAlpha(0.06) > 0 && computeInvisFlashAlpha(0.06) < INVIS_SILHOUETTE_PEAK_ALPHA);
  assert.equal(computeInvisFlashAlpha(0.12), INVIS_SILHOUETTE_PEAK_ALPHA);
  assert.equal(computeInvisFlashAlpha(0.20), INVIS_SILHOUETTE_PEAK_ALPHA);
  assert.equal(computeInvisFlashAlpha(0.30), INVIS_SILHOUETTE_PEAK_ALPHA);
  assert.ok(computeInvisFlashAlpha(0.65) > 0 && computeInvisFlashAlpha(0.65) < INVIS_SILHOUETTE_PEAK_ALPHA);
  assert.ok(computeInvisFlashAlpha(0.95) < computeInvisFlashAlpha(0.65));

  const g = new UlarnGame();
  g.startNewGame('f', 'InvisFxTester', 0);
  g.enterLevel(1, 20, 8, true);
  const lv = g.currentLevel;
  lv.know[21][8] = 1;

  const mockCanvas = { getContext: () => ({}) };
  const renderer = new IsoRenderer(mockCanvas, null, FEATURES);

  // 1. Invisible Stalker attacking without seeInvis triggers invisFlashT, then decays to 0
  lv.mon[21][8] = MON_ID.INVISIBLESTALKER;
  renderer.processGameEvents([
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 5, monId: MON_ID.INVISIBLESTALKER },
  ], g);
  const stalkerAnim = renderer.monAnims.get('21,8');
  assert.ok(stalkerAnim && stalkerAnim.invisFlashT > 0, 'Expected invisible stalker attack to start invisFlashT');
  renderer.update(INVIS_FLASH_DURATION * 0.4, g);
  assert.ok(renderer.monAnims.get('21,8').invisFlashT > 0);
  renderer.update(INVIS_FLASH_DURATION, g);
  assert.equal(renderer.monAnims.get('21,8').invisFlashT, 0);

  // 2. monsterMove must NOT transfer invisFlashT onto the destination tile
  renderer.processGameEvents([
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 5, monId: MON_ID.INVISIBLESTALKER },
    { type: 'monsterMove', fromX: 21, fromY: 8, toX: 22, toY: 8 },
  ], g);
  assert.equal(renderer.monAnims.get('21,8'), undefined);
  assert.equal(renderer.monAnims.get('22,8').invisFlashT, undefined);
  renderer.monAnims.clear();

  // 3. Demon Lord without Eye of Larn flashes on monsterAttack, monsterLunge, monsterBreath, and monsterPsionics
  lv.mon[21][8] = MON_ID.DEMONLORD;
  for (const ev of [
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 10, monId: MON_ID.DEMONLORD },
    { type: 'monsterLunge', fromX: 21, fromY: 8, toX: 20, toY: 8, att: 6, monId: MON_ID.DEMONLORD },
    { type: 'monsterBreath', fromX: 21, fromY: 8, toX: 20, toY: 8, element: 'fire', dmg: 10, monId: MON_ID.DEMONLORD },
    { type: 'monsterPsionics', fromX: 21, fromY: 8, toX: 20, toY: 8, dmg: 10, monId: MON_ID.DEMONLORD },
  ]) {
    renderer.monAnims.clear();
    renderer.processGameEvents([ev], g);
    assert.ok(renderer.monAnims.get('21,8')?.invisFlashT > 0, `Expected ${ev.type} to trigger invisFlashT`);
  }

  // 4. Visibility items / wizard / regular monsters do NOT trigger invisFlashT
  renderer.monAnims.clear();
  g.passives.eyeOfLarn = true;
  renderer.processGameEvents([
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 10, monId: MON_ID.DEMONLORD },
  ], g);
  assert.equal(renderer.monAnims.get('21,8')?.invisFlashT || 0, 0);
  g.passives.eyeOfLarn = false;

  lv.mon[21][8] = MON_ID.INVISIBLESTALKER;
  g.timers.seeInvis = 50;
  renderer.monAnims.clear();
  renderer.processGameEvents([
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 5, monId: MON_ID.INVISIBLESTALKER },
  ], g);
  assert.equal(renderer.monAnims.get('21,8')?.invisFlashT || 0, 0);
  g.timers.seeInvis = 0;

  g.wizard = true;
  renderer.monAnims.clear();
  renderer.processGameEvents([
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 5, monId: MON_ID.INVISIBLESTALKER },
  ], g);
  assert.equal(renderer.monAnims.get('21,8')?.invisFlashT || 0, 0);
  g.wizard = false;

  lv.mon[21][8] = MON_ID.ORC;
  renderer.monAnims.clear();
  renderer.processGameEvents([
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, hit: true, dmg: 2, monId: MON_ID.ORC },
  ], g);
  assert.equal(renderer.monAnims.get('21,8')?.invisFlashT || 0, 0);
});

test('Monster Diary tracks seen=false for unseen invisible kills and upgrades when seen visibly', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'DiaryInvisTester', 0);
  g.enterLevel(1, 20, 8, true);
  const lv = g.currentLevel;
  for (let x = 16; x <= 24; x++) {
    for (let y = 4; y <= 12; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.item[x][y] = 0;
    }
  }
  g.stats.dex = 50;

  // 1. Killing Invisible Stalker without seeInvis records seen: false
  lv.mon[21][8] = MON_ID.INVISIBLESTALKER;
  lv.hitp[21][8] = 1;
  g.hitMonster(21, 8);
  assert.equal(g.monsterDiary[MON_ID.INVISIBLESTALKER].kills, 1);
  assert.equal(g.monsterDiary[MON_ID.INVISIBLESTALKER].seen, false);
  let entries = getMonsterDiaryEntries(g.monsterDiary);
  assert.equal(entries.find((e) => e.id === MON_ID.INVISIBLESTALKER)?.seen, false);

  // 2. Killing Demon Lord without Eye of Larn records seen: false
  lv.mon[22][8] = MON_ID.DEMONLORD;
  lv.hitp[22][8] = 1;
  g.applySpellHit(22, 8, 50, { emitKillSfx: false });
  assert.equal(g.monsterDiary[MON_ID.DEMONLORD].seen, false);

  // 3. Killing normal monster records seen: true
  lv.mon[21][9] = MON_ID.ORC;
  lv.hitp[21][9] = 1;
  g.hitMonster(21, 9);
  assert.equal(g.monsterDiary[MON_ID.ORC].seen, true);

  // 4. Save / Load preserves seen: false and defaults legacy entries without seen to true
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    assert.equal(g.saveGame(), true);
    const reloaded = new UlarnGame();
    assert.equal(reloaded.loadGame(), true);
    assert.equal(reloaded.monsterDiary[MON_ID.INVISIBLESTALKER].seen, false);
    assert.equal(reloaded.monsterDiary[MON_ID.DEMONLORD].seen, false);
    assert.equal(reloaded.monsterDiary[MON_ID.ORC].seen, true);

    const slotKey = UlarnGame.getSlotKey(g.classId);
    const parsed = JSON.parse(store.get(slotKey));
    delete parsed.monsterDiary[MON_ID.INVISIBLESTALKER].seen;
    store.set(slotKey, JSON.stringify(parsed));
    const legacyLoaded = new UlarnGame();
    assert.equal(legacyLoaded.loadGame(), true);
    assert.equal(legacyLoaded.monsterDiary[MON_ID.INVISIBLESTALKER].seen, true);
  } finally {
    globalThis.localStorage = prevStorage;
  }

  // 5. Spotting a live Demon Lord after gaining Eye of Larn upgrades seen -> true via recalc()
  lv.know[22][8] = 1;
  lv.mon[22][8] = MON_ID.DEMONLORD;
  lv.hitp[22][8] = MONSTERS[MON_ID.DEMONLORD].hp;
  g.takeItem(OBJ.OLARNEYE, 0);
  assert.equal(g.passives.eyeOfLarn, true);
  assert.equal(g.monsterDiary[MON_ID.DEMONLORD].seen, true);

  // 6. Killing a second Invisible Stalker while seeInvis > 0 upgrades seen -> true
  g.timers.seeInvis = 20;
  lv.mon[21][8] = MON_ID.INVISIBLESTALKER;
  lv.hitp[21][8] = 1;
  g.hitMonster(21, 8);
  assert.equal(g.monsterDiary[MON_ID.INVISIBLESTALKER].kills, 2);
  assert.equal(g.monsterDiary[MON_ID.INVISIBLESTALKER].seen, true);
  entries = getMonsterDiaryEntries(g.monsterDiary);
  assert.equal(entries.find((e) => e.id === MON_ID.INVISIBLESTALKER)?.seen, true);
});

test('Genocide spell defers costs until confirmed, refunds on cancel, clears metadata, and skips genocided spawns', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'GenocideMage', 0);
  g.enterLevel(1, 20, 8, false);
  const lv = g.currentLevel;
  for (let x = 1; x < MAXX - 1; x++) {
    for (let y = 1; y < MAXY - 1; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.stealth[x][y] = 0;
      lv.stolen[x][y] = [];
      if (x >= 18 && x <= 22 && y >= 6 && y <= 10) lv.item[x][y] = 0;
    }
  }

  // Ensure sufficient level & INT to cast Genocide (spell index 34: clev*3+2 >= 34 => level >= 11)
  g.stats.level = 12;
  g.stats.int = 20;
  g.stats.spells = 3;
  g.stats.spellMax = 3;
  g.spellKnown[34] = true;
  g.gtime = 50;
  g.consumeEvents();

  const origRandom = Math.random;
  try {
    // 1. Casting gen opens modal without forgetting spell, losing INT, advancing gtime, or emitting spellCast/sfx
    Math.random = () => 0.0; // rnd(23)=1 (!=7), rnd(18)=1 (<=20)
    assert.equal(g.beginCastSpell(34), true);
    assert.equal(g.pendingModal, 'genocide');
    assert.equal(g.spellKnown[34], true);
    assert.equal(g.stats.int, 20);
    assert.equal(g.gtime, 50);
    assert.equal(g.stats.spells, 2);
    const openEvents = g.consumeEvents();
    assert.equal(openEvents.some((e) => e.type === 'spellCast' && e.code === 'gen'), false);
    assert.equal(openEvents.some((e) => e.type === 'sfx' && e.name === 'spell'), false);

    // 2. dismissModal cancels cleanly and refunds SP only once
    g.dismissModal();
    assert.equal(g.pendingModal, null);
    assert.equal(g.spellKnown[34], true);
    assert.equal(g.stats.int, 20);
    assert.equal(g.stats.spells, 3);
    assert.equal(g.gtime, 50);
    assert.ok(g.log.some((l) => l.text === 'Genocide spell cancelled.'));
    g.dismissModal();
    assert.equal(g.stats.spells, 3);

    // 3. Confirming Genocide commits costs, emits spellCast/sfx, finishes turn, and wipes Orcs + metadata
    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = MONSTERS[MON_ID.ORC].hp;
    lv.stealth[21][8] = 1;
    lv.stolen[21][8] = [{ obj: OBJ.OGOLDPILE, arg: 100 }];
    g.lastHitX = 21;
    g.lastHitY = 8;

    assert.equal(g.beginCastSpell(34), true);
    assert.equal(g.pendingModal, 'genocide');
    assert.equal(g.genocideMonster(0), false);
    assert.equal(g.genocideMonster(57), false);
    assert.equal(g.pendingModal, 'genocide');

    assert.equal(g.genocideMonster(MON_ID.ORC), true);
    assert.equal(g.pendingModal, null);
    assert.equal(g.genocided.has(MON_ID.ORC), true);
    assert.equal(g.spellKnown[34], false);
    assert.equal(g.stats.int, 19);
    assert.equal(g.stats.spells, 2);
    assert.ok(g.gtime > 50, 'Confirming Genocide spell must finish turn and advance gtime');
    const confirmEvents = g.consumeEvents();
    assert.ok(confirmEvents.some((e) => e.type === 'spellCast' && e.code === 'gen'));
    assert.ok(confirmEvents.some((e) => e.type === 'sfx' && e.name === 'spell'));

    // Already-genocided ID returns false
    assert.equal(g.genocideMonster(MON_ID.ORC), false);

    // 4. Stale tile/tracking metadata cleared by checkGenocide()
    assert.equal(lv.mon[21][8], 0);
    assert.equal(lv.hitp[21][8], 0);
    assert.equal(lv.stealth[21][8], 0);
    assert.deepEqual(lv.stolen[21][8], []);
    assert.equal(g.lastHitX, 0);
    assert.equal(g.lastHitY, 0);

    // 5. vaporizeRock does not spawn genocided Gnome King from throne (still converts to OTHRONE2)
    g.genocided.add(MON_ID.GNOMEKING);
    lv.item[21][8] = OBJ.OTHRONE;
    lv.mon[21][8] = 0;
    lv.hitp[21][8] = 0;
    g.vaporizeRock();
    assert.equal(lv.item[21][8], OBJ.OTHRONE2);
    assert.equal(lv.mon[21][8], 0);

    // 6. hitMonster Metamorph shift skips genocided targets
    for (let id = MON_ID.BRONZEDRAGON; id < MON_ID.BRONZEDRAGON + 8; id++) {
      g.genocided.add(id);
    }
    g.stats.str = 3;
    g.stats.strExtra = 0;
    g.stats.dex = 50;
    g.stats.moreDam = 0;
    g.wield = -1;
    lv.item[21][8] = 0;
    lv.mon[21][8] = MON_ID.METAMORPH;
    lv.hitp[21][8] = 10; // < 25 so Metamorph shifts on non-lethal hit
    Math.random = () => 0.0; // guaranteed hit, minimal damage (1)
    g.hitMonster(21, 8);
    assert.equal(lv.mon[21][8], MON_ID.BRONZEDRAGON + 8); // REDDRAGON (56)

    // When all 9 targets are genocided, Metamorph stays Metamorph
    g.genocided.add(MON_ID.BRONZEDRAGON + 8);
    lv.mon[21][8] = MON_ID.METAMORPH;
    lv.hitp[21][8] = 10;
    g.hitMonster(21, 8);
    assert.equal(lv.mon[21][8], MON_ID.METAMORPH);
  } finally {
    Math.random = origRandom;
  }
});

test('drawMonsterIcon renders normal and huge monsters with DPR scaling', () => {
  const scales = [];
  let drawCalls = 0;
  const mockCtx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: '',
    lineJoin: '',
    font: '',
    textAlign: '',
    textBaseline: '',
    shadowColor: '',
    shadowBlur: 0,
    globalAlpha: 1,
    save() {},
    restore() {},
    setTransform() {},
    clearRect() {},
    translate() {},
    scale(sx) { scales.push(sx); },
    rotate() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    ellipse() {},
    bezierCurveTo() {},
    quadraticCurveTo() {},
    roundRect() {},
    rect() {},
    fillRect() { drawCalls++; },
    strokeRect() { drawCalls++; },
    fill() { drawCalls++; },
    stroke() { drawCalls++; },
    setLineDash() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    measureText(text) { return { width: String(text).length * 6 }; },
    fillText() { drawCalls++; },
  };
  const makeCanvas = () => ({
    width: 0,
    height: 0,
    style: {},
    getContext: (kind) => (kind === '2d' ? mockCtx : null),
  });

  const hadWindow = Object.prototype.hasOwnProperty.call(globalThis, 'window');
  const prevWindow = globalThis.window;
  try {
    globalThis.window = { devicePixelRatio: 3 }; // clamped to 2

    const normalCanvas = makeCanvas();
    scales.length = 0;
    drawCalls = 0;
    drawMonsterIcon(normalCanvas, MONSTERS[MON_ID.ORC]);
    assert.equal(normalCanvas.width, MONSTER_ICON_W * 2);
    assert.equal(normalCanvas.height, MONSTER_ICON_H * 2);
    assert.equal(normalCanvas.style.width, `${MONSTER_ICON_W}px`);
    assert.equal(normalCanvas.style.height, `${MONSTER_ICON_H}px`);
    assert.ok(drawCalls > 0);
    const normalScale = scales[0];

    const hugeCanvas = makeCanvas();
    scales.length = 0;
    drawCalls = 0;
    drawMonsterIcon(hugeCanvas, MONSTERS[MON_ID.REDDRAGON]);
    assert.ok(drawCalls > 0);
    const hugeScale = scales[0];
    assert.ok(hugeScale < normalScale, `huge scale (${hugeScale}) should be smaller than normal scale (${normalScale})`);

    // Every genocidable monster (1..56) renders cleanly without throwing
    for (const mon of MONSTERS.slice(1, 57)) {
      const c = makeCanvas();
      drawCalls = 0;
      drawMonsterIcon(c, mon);
      assert.ok(drawCalls > 0, `expected draw calls for ${mon.name}`);
    }
  } finally {
    if (hadWindow) globalThis.window = prevWindow;
    else delete globalThis.window;
  }
});

test('Scroll of Life Protection stacks charges, emits golden spellCast FX, sequences in Beat 1, and spawns glitter burst', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'LifeProtTester', 0);
  g.enterLevel(1, 20, 8, true);
  g.consumeEvents();

  assert.equal(g.stats.lifeProt, 0);

  // First read
  g.readScroll(23);
  const events1 = g.consumeEvents();
  assert.equal(g.stats.lifeProt, 1);
  const castEv = events1.find((e) => e.type === 'spellCast');
  assert.ok(castEv, 'Expected spellCast event on readScroll(23)');
  assert.equal(castEv.code, 'lifeProt');
  assert.equal(castEv.color, '#facc15');
  assert.equal(castEv.fromX, g.px);
  assert.equal(castEv.fromY, g.py);
  const magicSfx = events1.filter((e) => e.type === 'sfx' && e.name === 'magic');
  assert.equal(magicSfx.length, 1, 'Expected exactly one magic SFX');

  // Second read stacks charges
  g.readScroll(23);
  g.consumeEvents();
  assert.equal(g.stats.lifeProt, 2);

  // Sequences in Beat 1 ahead of Beat 2 monsterAttack
  const beats = splitTurnEvents([
    castEv,
    { type: 'sfx', name: 'magic' },
    { type: 'monsterAttack', fromX: 21, fromY: 8, toX: 20, toY: 8, dmg: 2, monName: 'orc' },
  ]);
  assert.ok(beats.length >= 2);
  assert.ok(beats[0].events.some((e) => e.type === 'spellCast' && e.code === 'lifeProt'));

  // IsoRenderer spawns golden glitter burst + ring on hero
  const mockCanvas = { getContext: () => ({}) };
  const renderer = new IsoRenderer(mockCanvas, null, FEATURES);
  renderer.processGameEvents([castEv], g);
  assert.equal(renderer.glitterBursts.length, 1);
  assert.equal(renderer.glitterBursts[0].target, 'hero');
  assert.equal(renderer.glitterBursts[0].ringStroke, '#fde047');
  assert.ok(renderer.glitterBursts[0].ringFill.includes('250, 204, 21'));
});

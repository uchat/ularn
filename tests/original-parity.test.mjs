import test from 'node:test';
import assert from 'node:assert/strict';
import { UlarnGame } from '../src/engine/game.js';
import { generateLevel, makeMonst } from '../src/engine/levelgen.js';
import {
  OBJ, MON_ID, MONSTERS, DBOTTOM, VBOTTOM, MAXX, MAXY, TIMELIMIT,
  DULLABLE_WEAPONS, POTION_BASE_PRICES, SCROLL_BASE_PRICES, SKILL_XP,
} from '../src/engine/constants.js';

function clearArea(lv, x0 = 1, y0 = 1, x1 = MAXX - 2, y1 = MAXY - 2) {
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      lv.item[x][y] = 0;
      lv.iarg[x][y] = 0;
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.moved[x][y] = 0;
      lv.stealth[x][y] = 0;
      lv.stolen[x][y] = [];
    }
  }
}

function emptySlot(g) {
  return g.iven.findIndex((it) => it === null);
}

// =========================================================================
// 1. TIMERS, REGEN, CLUMSINESS, DROPFLAG & TIMESTOP
// =========================================================================

test('clumsiness weapon drop does not double-tick timers, gtime, or monster moves', () => {
  const origRandom = Math.random;
  try {
    const g = new UlarnGame();
    g.startNewGame('f', 'ClumsyTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    clearArea(lv);

    const slot = emptySlot(g);
    g.iven[slot] = { obj: OBJ.ODAGGER, arg: 0 };
    g.wield = slot;
    g.recalc();

    // Place a monster 3 tiles east so it steps toward player once per turn
    lv.mon[23][8] = MON_ID.ORC;
    lv.hitp[23][8] = 10;

    g.timers.clumsiness = 5;
    g.timers.protection = 100;
    g.stats.moreDefenses += 2;
    const gtimeBefore = g.gtime;

    // Force rnd(100) < 33 to trigger clumsiness drop
    Math.random = () => 0.05;
    g.waitTurn();

    assert.equal(g.wield, -1, 'Weapon should be dropped due to clumsiness');
    assert.equal(lv.item[g.px][g.py], OBJ.ODAGGER, 'Weapon dropped at player tile');
    assert.equal(g.gtime, gtimeBefore + 1, 'gtime advances by exactly 1 turn (no recursive finishTurn)');
    assert.equal(g.timers.clumsiness, 4, 'clumsiness ticks down by 1');
    assert.equal(g.timers.protection, 99, 'protection ticks down by 1');
    assert.equal(lv.mon[22][8], MON_ID.ORC, 'Monster moves 1 step, not 2');
  } finally {
    Math.random = origRandom;
  }
});

test('dropping an item or closing a door does not skip traps/objects on the next move', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'DropFlagTester', 0);
  g.enterLevel(1, 20, 8, true);
  const lv = g.currentLevel;
  clearArea(lv);

  // 1. Drop an item on (20, 8), then step onto an arrow trap at (21, 8)
  const slot = emptySlot(g);
  g.iven[slot] = { obj: OBJ.OCOOKIE, arg: 0 };
  g.stats.hpMax = 100;
  g.stats.hp = 100;
  lv.item[21][8] = OBJ.OTRAPARROW;
  g.dropInventorySlot(slot);

  g.consumeEvents();
  g.moveDir(2); // East onto arrow trap
  const evs1 = g.consumeEvents();
  assert.ok(evs1.some((e) => e.type === 'arrowTrap'), 'Arrow trap must trigger even right after dropping an item');

  // 2. Close an open door at (21, 8), then step onto a dart trap at (22, 8)
  lv.item[21][8] = OBJ.OOPENDOOR;
  lv.item[22][8] = OBJ.ODARTRAP;
  g.closeDoor();
  g.consumeEvents();
  g.moveDir(2); // East onto dart trap
  const evs2 = g.consumeEvents();
  assert.ok(evs2.some((e) => e.type === 'dartTrap'), 'Dart trap must trigger even right after closing a door');
});

test('buff timers add/expire symmetrically and guard against double-stacking', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'BuffTester', 0);
  g.enterLevel(1, 20, 8, true);
  clearArea(g.currentLevel);

  const baseStr = g.stats.str;
  const baseDex = g.stats.dex;
  const baseDef = g.stats.moreDefenses;
  const baseStrExtra = g.stats.strExtra;

  // Heroism (+11 / -10, non-stacking)
  g.quaffPotion(15);
  assert.equal(g.stats.str, baseStr + 11);
  g.quaffPotion(15);
  assert.equal(g.stats.str, baseStr + 11, 'Second heroism potion must not double-add stats');
  g.timers.hero = 1;
  g.regen();
  assert.equal(g.stats.str, baseStr + 1, 'Heroism leaves +1 permanent stat gain after -10 expiry');
  const dexAfterHero = g.stats.dex;

  // Giant Strength (+21 strExtra / -20, non-stacking)
  g.quaffPotion(17);
  assert.equal(g.stats.strExtra, baseStrExtra + 21);
  g.quaffPotion(17);
  assert.equal(g.stats.strExtra, baseStrExtra + 21);
  g.timers.giantStr = 1;
  g.regen();
  assert.equal(g.stats.strExtra, baseStrExtra + 1);

  // Protection, Dexterity, Strength, Globe, Altar Pro
  g.stats.level = 15;
  g.stats.int = 50;
  g.stats.spells = 50;
  const origRandom = Math.random;
  try {
    Math.random = () => 0.1; // avoid 1/23 fizzle (rnd(23) === 3) and rnd(18) <= 50
    g.executeSpell(0, 0); // pro (+2 AC)
    g.executeSpell(0, 0);
    assert.equal(g.stats.moreDefenses, baseDef + 2);
    g.executeSpell(2, 0); // dex (+3 DEX)
    g.executeSpell(2, 0);
    assert.equal(g.stats.dex, dexAfterHero + 3);
    g.executeSpell(24, 0); // glb (+10 AC)
    g.executeSpell(24, 0);
    assert.equal(g.stats.moreDefenses, baseDef + 12);
    g.altarHear(); // altPro (+5 AC)
    assert.equal(g.stats.moreDefenses, baseDef + 17);

    g.timers.protection = 1;
    g.timers.dexCount = 1;
    g.timers.globe = 1;
    g.timers.altPro = 1;
    g.regen();
    assert.equal(g.stats.moreDefenses, baseDef + 2, 'altPro (+5/-3) leaves +2 permanent AC, pro and globe revert fully');
    assert.equal(g.stats.dex, dexAfterHero);
  } finally {
    Math.random = origRandom;
  }
});

test('timeStop blocks quaff, read, eat, drop, and closeDoor, and spell cast ticks timeStop', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'TimeStopTester', 0);
  g.enterLevel(1, 20, 8, true);
  clearArea(g.currentLevel);

  const pSlot = emptySlot(g);
  g.iven[pSlot] = { obj: OBJ.OPOTION, arg: 1 };
  const sSlot = emptySlot(g);
  g.iven[sSlot] = { obj: OBJ.OSCROLL, arg: 15 };
  const cSlot = emptySlot(g);
  g.iven[cSlot] = { obj: OBJ.OCOOKIE, arg: 0 };
  g.currentLevel.item[20][8] = OBJ.OOPENDOOR;

  g.timers.timeStop = 4;

  g.useInventorySlot(pSlot, 'quaff');
  assert.ok(g.iven[pSlot], 'Potion must not be consumed during timeStop');

  g.useInventorySlot(sSlot, 'read');
  assert.ok(g.iven[sSlot], 'Scroll must not be consumed during timeStop');

  g.useInventorySlot(cSlot, 'eat');
  assert.ok(g.iven[cSlot], 'Cookie must not be consumed during timeStop');

  assert.equal(g.dropInventorySlot(cSlot), false, 'Drop blocked during timeStop');
  assert.ok(g.iven[cSlot]);

  g.closeDoor();
  assert.equal(g.currentLevel.item[20][8], OBJ.OOPENDOOR, 'closeDoor blocked during timeStop');
  assert.equal(g.timers.timeStop, 4, 'Blocked inventory actions do not tick timeStop');

  // Casting a spell during timeStop fizzles and still ticks timeStop down by 1 (matching C main.c/regen)
  g.stats.spells = 5;
  g.executeSpell(1, 0);
  assert.equal(g.timers.timeStop, 3);
});

// =========================================================================
// 2. EQUIPMENT, RECALC, STAT RINGS, DULLING & BANK SELL
// =========================================================================

test('wielding non-weapons yields 0 WC and sellGemAtBank clears wield slot', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'WieldTester', 0);
  g.enterLevel(0, 33, 8, true);

  const slot = emptySlot(g);
  g.iven[slot] = { obj: OBJ.ODIAMOND, arg: 2550 };
  g.wield = slot;
  g.recalc();
  assert.equal(g.stats.wc, 0, 'Wielded diamond must grant 0 WC');

  const ringSlot = emptySlot(g);
  g.iven[ringSlot] = { obj: OBJ.ODEXRING, arg: 5 };
  g.wield = ringSlot;
  g.recalc();
  assert.equal(g.stats.wc, 0, 'Wielded ring must grant 0 WC');

  // Selling wielded gem at bank clears wield
  g.wield = slot;
  const msg = g.sellGemAtBank(slot);
  assert.match(msg, /Sold/);
  assert.equal(g.wield, -1);
  assert.equal(g.iven[slot], null);
});

test('enchantWeapon and Disenchantress keep wielded stat rings synced without draining stats', () => {
  const origRandom = Math.random;
  try {
    Math.random = () => 0.1; // ensure no over-enchant shatter and predictable disenchant
    const g = new UlarnGame();
    g.startNewGame('f', 'RingSyncTester', 0);
    g.enterLevel(1, 20, 8, true);
    clearArea(g.currentLevel);

    const baseDex = g.stats.dex;
    const baseStrExtra = g.stats.strExtra;
    const baseInt = g.stats.int;

    for (const [obj, key, baseVal] of [
      [OBJ.ODEXRING, 'dex', baseDex],
      [OBJ.OSTRRING, 'strExtra', baseStrExtra],
      [OBJ.OCLEVERRING, 'int', baseInt],
    ]) {
      const slot = 2;
      const prevSlot2 = g.iven[slot];
      g.iven[slot] = { obj, arg: 1 };
      g.applyPickupEffects(obj, 1); // +2
      g.wield = slot;
      assert.equal(g.stats[key], baseVal + 2);

      // Enchant +1 -> arg becomes 2, stat becomes base + 3
      g.enchantWeapon(true);
      assert.equal(g.iven[slot].arg, 2);
      assert.equal(g.stats[key], baseVal + 3);

      // Disenchant (-3 clamped to arg 0, lost = 2) -> stat becomes base + 1
      // Isolate slot 2 (rund(26) with Math.random=0.1 always picks index 2)
      const savedIven = g.iven.slice();
      for (let i = 0; i < g.iven.length; i++) if (i !== slot) g.iven[i] = null;
      g.currentLevel.mon[21][8] = MON_ID.DISENCHANTRESS;
      g.specialAttack(9, 21, 8, MONSTERS[MON_ID.DISENCHANTRESS]);
      g.currentLevel.mon[21][8] = 0;
      for (let i = 0; i < g.iven.length; i++) if (i !== slot) g.iven[i] = savedIven[i];

      assert.equal(g.iven[slot].arg, 0);
      assert.equal(g.stats[key], baseVal + 1);

      // Drop ring -> exact original stat restored (never negative strExtra!)
      g.dropInventorySlot(slot);
      assert.equal(g.stats[key], baseVal);
      g.currentLevel.item[g.px][g.py] = 0;
      g.iven[slot] = prevSlot2;
    }
  } finally {
    Math.random = origRandom;
  }
});

test('weapon dulling matches C DULLABLE_WEAPONS rules and calls removeItemEffects on disintegration', () => {
  const origRandom = Math.random;
  try {
    Math.random = () => 0.01; // guarantee melee hit (minHit + low rnd)
    const g = new UlarnGame();
    g.startNewGame('f', 'DullTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    clearArea(lv);

    // 1. OHAMMER is dullable and disintegrates at arg <= -10, cleanly removing its +10 DEX/+10 strExtra/INT
    const origInt = g.stats.int;
    const origDex = g.stats.dex;
    const origStrExtra = g.stats.strExtra;
    const hSlot = emptySlot(g);
    g.iven[hSlot] = { obj: OBJ.OHAMMER, arg: -10 };
    g.applyPickupEffects(OBJ.OHAMMER, -10);
    g.wield = hSlot;
    g.recalc();
    assert.equal(g.stats.dex, origDex + 10);
    assert.equal(g.stats.strExtra, origStrExtra + 10);

    lv.mon[21][8] = MON_ID.RUSTMONSTER;
    lv.hitp[21][8] = 500;
    g.hitMonster(21, 8);
    assert.equal(g.wield, -1, 'OHAMMER at -10 must disintegrate');
    assert.equal(g.iven[hSlot], null);
    assert.equal(g.stats.dex, origDex, 'DEX restored after disintegration');
    assert.equal(g.stats.strExtra, origStrExtra, 'strExtra restored after disintegration');
    assert.equal(g.stats.int, origInt, 'Original INT restored after disintegration');

    // 2. OPSTAFF and OSWORD are NOT in DULLABLE_WEAPONS: dull from arg=1 -> 0, then stay at 0
    assert.equal(DULLABLE_WEAPONS.has(OBJ.OPSTAFF), false);
    assert.equal(DULLABLE_WEAPONS.has(OBJ.OSWORD), false);

    const pSlot = emptySlot(g);
    g.iven[pSlot] = { obj: OBJ.OPSTAFF, arg: 1 };
    g.applyPickupEffects(OBJ.OPSTAFF, 1);
    g.wield = pSlot;
    g.recalc();
    g.hitMonster(21, 8);
    assert.equal(g.iven[pSlot].arg, 0, 'OPSTAFF dulls while arg > 0');
    g.hitMonster(21, 8);
    assert.equal(g.iven[pSlot].arg, 0, 'OPSTAFF never dulls below 0 or disintegrates');
    assert.equal(g.wield, pSlot);

    // 3. Dulling a non-dullable wielded ODEXRING from arg=1 -> 0 decrements DEX by 1
    const rSlot = emptySlot(g);
    g.iven[rSlot] = { obj: OBJ.ODEXRING, arg: 1 };
    g.applyPickupEffects(OBJ.ODEXRING, 1);
    g.wield = rSlot;
    g.recalc();
    const dexWithRing = g.stats.dex;
    g.hitMonster(21, 8);
    assert.equal(g.iven[rSlot].arg, 0);
    assert.equal(g.stats.dex, dexWithRing - 1);
  } finally {
    Math.random = origRandom;
  }
});

// =========================================================================
// 3. POTIONS, SCROLLS, DRUGS & FIXTURES
// =========================================================================

test('sleep potion aborts loop on death and supports hasteMonst', () => {
  const origRandom = Math.random;
  try {
    const g = new UlarnGame();
    g.startNewGame('f', 'SleepTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    clearArea(lv);

    g.stats.hpMax = 50;
    g.stats.hp = 1;
    g.stats.con = 4;
    g.timers.hasteMonst = 10;
    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = 10;

    // Roll low on rnd(20) so orc hits & kills player on turn 1, and track die() calls
    let dieCalls = 0;
    const origDie = g.die.bind(g);
    g.die = (...args) => {
      dieCalls++;
      return origDie(...args);
    };
    Math.random = () => 0.99; // rnd(11)=11 sleep turns; then orc hits & kills -> loop breaks
    g.quaffPotion(0);

    assert.equal(g.state, 'dead');
    assert.equal(g.stats.hp, 0, 'regen() must not heal hero after dying mid-sleep');
    assert.equal(dieCalls, 1, 'die() must only be called once');
  } finally {
    Math.random = origRandom;
  }
});

test('exploding chest aborts traps and loot if explosion kills the hero', () => {
  const origRandom = Math.random;
  try {
    Math.random = () => 0.1; // < 40 explodes, high damage vs 1 HP
    const g = new UlarnGame();
    g.startNewGame('f', 'FatalChest', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    clearArea(lv);

    lv.item[20][8] = OBJ.OCHEST;
    lv.iarg[20][8] = 3;
    g.stats.hp = 1;
    g.stats.hpMax = 10;
    g.openChestOnFloor();

    assert.equal(g.state, 'dead');
    assert.equal(g.timers.itching, 0);
    assert.equal(g.timers.clumsiness, 0);
    assert.equal(g.timers.halfDam, 0);
    assert.equal(lv.item[20][8], OBJ.OCHEST, 'Fatal chest should not spawn gold/gems after death');
  } finally {
    Math.random = origRandom;
  }
});

test('Pulverization scroll takes 1 turn total and restores scroll if aim is cancelled', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'PulvScrollTester', 0);
  g.enterLevel(1, 20, 8, true);
  clearArea(g.currentLevel);

  const slot = emptySlot(g);
  g.iven[slot] = { obj: OBJ.OSCROLL, arg: 22 };
  const t0 = g.gtime;

  // Reading scroll enters aim mode without advancing a turn
  g.useInventorySlot(slot, 'read');
  assert.ok(g.pendingDirection?.isScrollRay);
  assert.equal(g.gtime, t0, 'Reading Pulverization scroll must not advance turn before aiming');

  // Cancelling aim restores scroll to slot
  g.cancelAim();
  assert.equal(g.pendingDirection, null);
  assert.deepEqual(g.iven[slot], { obj: OBJ.OSCROLL, arg: 22 });

  // Reading again and firing East advances exactly 1 turn
  g.useInventorySlot(slot, 'read');
  g.castSpellInDirection(2);
  assert.equal(g.iven[slot], null);
  assert.equal(g.gtime, t0 + 1, 'Firing Pulverization scroll advances exactly 1 turn');
});

test('OACID heals monsters, fountainWash rolls independently, useStairs avoids pre-reveal, and Town teleport keeps teleFlag false', () => {
  const origRandom = Math.random;
  try {
    const g = new UlarnGame();
    g.startNewGame('f', 'MiscFixtureTester', 0);
    g.enterLevel(1, 20, 8, true);
    clearArea(g.currentLevel);

    // 1. OACID heals monsters on floor
    g.currentLevel.mon[21][8] = MON_ID.REDDRAGON;
    g.currentLevel.hitp[21][8] = 5;
    g.useDrugOnFloor(OBJ.OACID);
    assert.equal(g.currentLevel.hitp[21][8], MONSTERS[MON_ID.REDDRAGON].hp);

    // 2. fountainWash independent rolls: roll 1 = 0.50 (not < 11), roll 2 = 0.50 (not < 29),
    //    roll 3 = 0.50 (not < 31), roll 4 = 0.20 (< 34) -> summons Water Lord!
    const rolls = [0.50, 0.50, 0.50, 0.20];
    let idx = 0;
    Math.random = () => rolls[idx++ % rolls.length];
    g.currentLevel.mon[21][8] = 0;
    g.fountainWash();
    let hasWaterLord = false;
    for (let x = 19; x <= 21; x++) {
      for (let y = 7; y <= 9; y++) {
        if (g.currentLevel.mon[x][y] === MON_ID.WATERLORD) hasWaterLord = true;
      }
    }
    assert.ok(hasWaterLord, 'fountainWash should summon Water Lord on independent 4th roll < 34');

    // 3. useStairs reveals around destination stairs only (not random tile)
    Math.random = () => 0.1;
    g.timers.awareness = 0;
    g.enterLevel(2, 10, 10, false);
    const l2 = g.levels[2];
    clearArea(l2);
    l2.know.forEach((col) => col.fill(0));
    l2.item[40][12] = OBJ.OSTAIRSUP;
    g.enterLevel(1, 20, 8, false);
    g.useStairs(-1);
    assert.equal(g.px, 40);
    assert.equal(g.py, 12);
    let knownCount = 0;
    for (let x = 0; x < MAXX; x++) {
      for (let y = 0; y < MAXY; y++) {
        if (l2.know[x][y]) knownCount++;
      }
    }
    assert.equal(knownCount, 9, 'Only 3x3 around destination stairs should be revealed on Classic');

    // 4. teleportPlayer in Town keeps teleFlag false
    g.enterLevel(0, 20, 8, false);
    g.stats.teleFlag = false;
    g.teleportPlayer(false);
    assert.equal(g.level, 0);
    assert.equal(g.stats.teleFlag, false);
  } finally {
    Math.random = origRandom;
  }
});

// =========================================================================
// 4. SPELLS, MISSILES, MIRRORS & SPHERES
// =========================================================================

test('mirror reflection of sle and web incapacitates without direct HP damage', () => {
  const g = new UlarnGame();
  g.startNewGame('h', 'MirrorTester', 0); // Lance of Death (fullHit = 10000)
  g.enterLevel(1, 20, 8, true);
  clearArea(g.currentLevel);

  g.currentLevel.item[21][8] = OBJ.OMIRROR;
  g.stats.hpMax = 100;
  g.stats.hp = 100;

  const t0 = g.gtime;
  g.directSpell(3, g.fullHit(2), 'Sleep!', 2); // sle
  assert.equal(g.state, 'playing');
  assert.equal(g.stats.hp, 100, 'Mirror sle must not deal Lance of Death HP damage');
  assert.ok(g.gtime > t0, 'Mirror sle advances incapacitated turns');

  const t1 = g.gtime;
  g.directSpell(6, g.fullHit(2), 'Web!', 2); // web
  assert.equal(g.state, 'playing');
  assert.equal(g.stats.hp, 100, 'Mirror web must not deal Lance of Death HP damage');
  assert.ok(g.gtime > t1, 'Mirror web advances incapacitated turns');
});

test('fireMissile stops on OSTATUE when power <= 44, breaks OTHRONE -> GNOMEKING, and travels >40 tiles', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'MissileTester', 0);
  g.enterLevel(1, 5, 8, true);
  const lv = g.currentLevel;
  clearArea(lv);

  // 1. Low-power missile stops on OSTATUE instead of passing through
  lv.item[7][8] = OBJ.OSTATUE;
  lv.mon[9][8] = MON_ID.KOBOLD;
  lv.hitp[9][8] = 5;
  g.fireMissile(1, 30, 'Missile hits', 2, '#60a5fa');
  assert.equal(lv.item[7][8], OBJ.OSTATUE);
  assert.equal(lv.mon[9][8], MON_ID.KOBOLD, 'Missile <= 44 power must stop at statue');

  // 2. Missile > 33 power shatters OTHRONE -> OTHRONE2, spawns GNOMEKING, and stops
  clearArea(lv);
  lv.item[7][8] = OBJ.OTHRONE;
  lv.mon[9][8] = MON_ID.KOBOLD;
  lv.hitp[9][8] = 5;
  g.fireMissile(22, 100, 'Ray blasts', 2, '#f43f5e');
  assert.equal(lv.item[7][8], OBJ.OTHRONE2);
  assert.equal(lv.mon[9][8], MON_ID.KOBOLD, 'Missile stops at shattered throne');
  let spawnedGnomeKing = false;
  for (let x = 4; x <= 6; x++) {
    for (let y = 7; y <= 9; y++) {
      if (lv.mon[x][y] === MON_ID.GNOMEKING) spawnedGnomeKing = true;
    }
  }
  assert.ok(spawnedGnomeKing, 'Gnome King spawns near player when throne shatters');

  // 3. 150-power Pulverization ray travels > 40 tiles
  clearArea(lv);
  lv.mon[50][8] = MON_ID.KOBOLD; // 45 tiles east of x=5
  lv.hitp[50][8] = 5;
  g.fireMissile(22, 150, 'Ray blasts', 2, '#f43f5e');
  assert.equal(lv.mon[50][8], 0, '150-dmg ray should reach 45 tiles east (beyond old 40-step cap)');
});

test('polymorphDir, teleportMonsterDir, and makeWallDir check confusion; polymorphDir skips genocided & reaches 64', () => {
  const origRandom = Math.random;
  try {
    const g = new UlarnGame();
    g.startNewGame('b', 'DirSpellTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    clearArea(lv);

    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = 10;
    g.timers.confuse = 5;

    g.consumeEvents();
    g.polymorphDir(2);
    assert.equal(lv.mon[21][8], MON_ID.ORC, 'polymorphDir must fizzle while confused');
    assert.ok(g.consumeEvents().some((e) => e.type === 'spellFizzle' && e.reason === 'confused'));

    g.teleportMonsterDir(2);
    assert.equal(lv.mon[21][8], MON_ID.ORC, 'teleportMonsterDir must fizzle while confused');
    assert.ok(g.consumeEvents().some((e) => e.type === 'spellFizzle' && e.reason === 'confused'));

    g.makeWallDir(4);
    assert.equal(lv.item[19][8], 0, 'makeWallDir must fizzle while confused');
    assert.ok(g.consumeEvents().some((e) => e.type === 'spellFizzle' && e.reason === 'confused'));

    // When not confused, polymorphDir skips genocided species and can roll DEMONPRINCE (64)
    g.timers.confuse = 0;
    g.genocided.add(MON_ID.ORC);
    let idx = 0;
    const seq = [(MON_ID.ORC - 0.5) / 64, 63.5 / 64]; // first roll is ORC (genocided), second is 64 (DEMONPRINCE)
    Math.random = () => seq[idx++];
    g.polymorphDir(2);
    assert.equal(lv.mon[21][8], MON_ID.DEMONPRINCE);
  } finally {
    Math.random = origRandom;
  }
});

test('spawnSphere kills adjacent monster immediately and moveSpheres dispels against unprotected Demon Lord+', () => {
  const origRandom = Math.random;
  try {
    Math.random = () => 0.99; // no veer (rnd >= 3)
    const g = new UlarnGame();
    g.startNewGame('b', 'SphereTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    clearArea(lv);

    // 1. spawnSphere onto adjacent orc kills it immediately
    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = 10;
    g.spawnSphere(2, 10);
    assert.equal(lv.mon[21][8], 0, 'Adjacent orc must be killed immediately by spawnSphere');
    assert.equal(lv.item[21][8], OBJ.OANNIHILATION);

    // 2. moveSpheres moving into unprotected Demon Lord dispels the sphere instead of stacking
    lv.mon[22][8] = MON_ID.DEMONLORD;
    lv.hitp[22][8] = 150;
    g.moveSpheres();
    assert.equal(lv.mon[22][8], MON_ID.DEMONLORD, 'Unprotected Demon Lord survives sphere');
    assert.equal(lv.item[22][8], 0, 'Sphere must dispel rather than stack under Demon Lord');
    assert.equal(lv.spheres.length, 0);

    // 3. spawnSphere onto adjacent unprotected Demon Lord dispels immediately
    lv.mon[21][8] = MON_ID.DEMONLORD;
    lv.hitp[21][8] = 150;
    g.spawnSphere(2, 10);
    assert.equal(lv.mon[21][8], MON_ID.DEMONLORD);
    assert.equal(lv.spheres.length, 0);
  } finally {
    Math.random = origRandom;
  }
});

// =========================================================================
// 5. COMBAT, DRAINS, LIFE PROTECTION & MONSTER AI
// =========================================================================

test('lifeProt saves on C-saveable instant deaths in die() but not Angry Genie or Home time-limit', () => {
  const origRandom = Math.random;
  try {
    const g = new UlarnGame();
    g.startNewGame('b', 'LifeProtDieTester', 0);
    g.enterLevel(DBOTTOM, 20, 8, true);
    clearArea(g.currentLevel);

    // 1. Bottomless Express Elevator
    g.stats.lifeProt = 1;
    g.currentLevel.item[20][8] = OBJ.OELEVATORDOWN;
    g.lookForObject();
    assert.equal(g.state, 'playing');
    assert.equal(g.stats.lifeProt, 0);

    // 2. Sphere of Annihilation tile
    g.stats.lifeProt = 1;
    g.currentLevel.item[20][8] = OBJ.OANNIHILATION;
    g.lookForObject();
    assert.equal(g.state, 'playing');
    assert.equal(g.stats.lifeProt, 0);

    // 3. Finger of Death backfire (rnd(151) === 63 -> Math.random = 62.5 / 151)
    g.stats.lifeProt = 1;
    g.stats.spells = 10;
    Math.random = () => 62.5 / 151;
    g.stats.level = 10;
    g.stats.int = 50;
    // Note: executeSpell checks rnd(23)===7 first; 62.5/151 * 23 = 9.5 -> rnd=10 !== 7, rnd(18)=8 <= 50, rnd(151)=63!
    g.executeSpell(26, 2);
    assert.equal(g.state, 'playing');
    assert.equal(g.stats.lifeProt, 0);

    // 4. Self-teleport into solid rock (rnd(151) < 3)
    g.stats.lifeProt = 1;
    Math.random = () => 0.001;
    g.teleportPlayer(true);
    assert.equal(g.state, 'playing');
    assert.equal(g.stats.lifeProt, 0);

    // 5. Angry Genie is NOT saveable by lifeProt
    g.stats.lifeProt = 1;
    g.stats.hp = 1;
    Math.random = () => 0.95; // > 90 triggers angry genie
    g.rubLamp();
    assert.equal(g.state, 'dead');
    assert.equal(g.stats.lifeProt, 1, 'Angry genie must bypass lifeProt');

    // 6. Time-limit death at Home is NOT saveable by lifeProt
    g.startNewGame('b', 'TimeoutTester', 0);
    g.stats.lifeProt = 1;
    g.gtime = TIMELIMIT + 1;
    g.enterHome();
    assert.equal(g.state, 'dead');
    assert.equal(g.stats.lifeProt, 1, 'Time limit failure must bypass lifeProt');
  } finally {
    Math.random = origRandom;
  }
});

test('loseXp drains spells and current HP; Lucifer drains 2 levels, 2 spells, and all 6 attributes', () => {
  const g = new UlarnGame();
  g.startNewGame('b', 'DrainTester', 0);
  g.enterLevel(1, 20, 8, true);

  g.raiseXp(SKILL_XP[4] - g.stats.xp);
  assert.equal(g.stats.level, 5);
  g.stats.hpMax = 80;
  g.stats.hp = 40;
  g.stats.spellMax = 20;
  g.stats.spells = 15;
  g.stats.str = 12; g.stats.int = 14; g.stats.wis = 14;
  g.stats.con = 12; g.stats.dex = 12; g.stats.cha = 12;

  g.currentLevel.mon[21][8] = MON_ID.LUCIFER;
  g.specialAttack(6, 21, 8, MONSTERS[MON_ID.LUCIFER]);
  assert.equal(g.stats.level, 3, 'Lucifer drains 2 levels');
  assert.ok(g.stats.hp < 40, 'loseXp reduces current hp alongside hpMax');
  assert.ok(g.stats.spellMax <= 18, 'Lucifer drains at least 2 spellMax');
  assert.ok(g.stats.spells <= g.stats.spellMax, 'spells stays <= spellMax');
  assert.equal(g.stats.str, 11);
  assert.equal(g.stats.int, 13);
  assert.equal(g.stats.wis, 13);
  assert.equal(g.stats.con, 11);
  assert.equal(g.stats.dex, 11);
  assert.equal(g.stats.cha, 11);
});

test('scared monster attacks player instead of stacking onto player tile, and distant lastHit monster pursues', () => {
  const origRandom = Math.random;
  try {
    const g = new UlarnGame();
    g.startNewGame('f', 'AiTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    clearArea(lv);

    // 1. Scared adjacent monster rolling step onto (px, py) hits player instead of stacking
    lv.mon[21][8] = MON_ID.ORC;
    lv.hitp[21][8] = 10;
    g.timers.scareMonst = 10;
    // rnd(3) - 2: Math.random = 0 -> rnd(3)=1 -> dx = -1 (21 + -1 = 20 = px), dy = 0 (math.random=0.5 -> rnd=2 -> 0)
    let call = 0;
    Math.random = () => (call++ % 2 === 0 ? 0.01 : 0.5);
    g.stepSingleMonster(21, 8, MON_ID.ORC);
    assert.equal(lv.mon[20][8], 0, 'Scared monster must never overwrite player tile');
    assert.equal(lv.mon[21][8], MON_ID.ORC);
    g.timers.scareMonst = 0;

    // 2. Distant lastHit monster outside px+-5 / py+-3 pursues player
    clearArea(lv);
    lv.mon[28][8] = MON_ID.ORC;
    lv.hitp[28][8] = 10;
    g.lastHitX = 28;
    g.lastHitY = 8;
    Math.random = origRandom;
    g.moveMonsters();
    assert.equal(lv.mon[28][8], 0, 'Distant last-hit orc should step closer');
    assert.equal(lv.mon[27][8], MON_ID.ORC);
    assert.equal(g.lastHitX, 27);
    assert.equal(g.lastHitY, 8);

    // 3. teleportMonster restores full monster HP
    lv.hitp[27][8] = 2;
    g.teleportMonster(27, 8);
    let foundHp = 0;
    for (let x = 1; x < MAXX - 1; x++) {
      for (let y = 1; y < MAXY - 1; y++) {
        if (lv.mon[x][y] === MON_ID.ORC) foundHp = lv.hitp[x][y];
      }
    }
    assert.equal(foundHp, MONSTERS[MON_ID.ORC].hp);
  } finally {
    Math.random = origRandom;
  }
});

test('cre spell and altar desecration can summon monster IDs > 56 on deep floors', () => {
  const origRandom = Math.random;
  try {
    Math.random = () => 0.99; // max monster roll +8 -> > 56 on deep level
    const g = new UlarnGame();
    g.startNewGame('b', 'SummonCapTester', 0);
    g.enterLevel(DBOTTOM, 20, 8, true);
    clearArea(g.currentLevel);

    g.stats.level = 15;
    g.stats.int = 50;
    g.stats.spells = 20;
    g.executeSpell(11, 0); // cre

    let maxFound = 0;
    for (let x = 0; x < MAXX; x++) {
      for (let y = 0; y < MAXY; y++) {
        if (g.currentLevel.mon[x][y] > maxFound) maxFound = g.currentLevel.mon[x][y];
      }
    }
    assert.ok(maxFound > 56 && maxFound <= MON_ID.DEMONPRINCE, `Expected summoned ID > 56, got ${maxFound}`);
  } finally {
    Math.random = origRandom;
  }
});

// =========================================================================
// 6. STORES & LEVELGEN
// =========================================================================

test('Trading Post prices match original store.c for all omitted potions and scrolls', () => {
  const g = new UlarnGame();
  g.startNewGame('f', 'TradeTester', 0);
  g.scrollKnown.fill(true);
  g.potionKnown.fill(true);

  for (let i = 0; i < SCROLL_BASE_PRICES.length; i++) {
    g.iven[0] = { obj: OBJ.OSCROLL, arg: i };
    assert.equal(g.getTradeValue(0), SCROLL_BASE_PRICES[i] * 2, `Scroll ${i} trade price`);
  }
  assert.equal((g.iven[0] = { obj: OBJ.OSCROLL, arg: 21 }, g.getTradeValue(0)), 7800, 'Annihilation = 7800 gp');
  assert.equal((g.iven[0] = { obj: OBJ.OSCROLL, arg: 23 }, g.getTradeValue(0)), 6000, 'Life Protection = 6000 gp');
  assert.equal((g.iven[0] = { obj: OBJ.OSCROLL, arg: 7 }, g.getTradeValue(0)), 1000, 'Time Warp = 1000 gp');

  for (let i = 0; i < POTION_BASE_PRICES.length; i++) {
    g.iven[0] = { obj: OBJ.OPOTION, arg: i };
    assert.equal(g.getTradeValue(0), POTION_BASE_PRICES[i] * 2, `Potion ${i} trade price`);
  }
  assert.equal((g.iven[0] = { obj: OBJ.OPOTION, arg: 6 }, g.getTradeValue(0)), 140, 'Raise Charisma = 140 gp');
  assert.equal((g.iven[0] = { obj: OBJ.OPOTION, arg: 21 }, g.getTradeValue(0)), 0, 'Cure Dianthroritis unsellable');
});

test('Volcano V5 canned map spawns objects, Red Dragon genocide stops spawns, and deep revisits spawn demons', () => {
  // 1. V5 canned map populates '-' random objects
  const v5 = generateLevel(VBOTTOM, {}, 0, new Set());
  let nonCureObjects = 0;
  for (let x = 1; x < MAXX - 1; x++) {
    for (let y = 1; y < MAXY - 1; y++) {
      const it = v5.item[x][y];
      if (it && it !== OBJ.OWALL && !(it === OBJ.OPOTION && v5.iarg[x][y] === 21)) {
        nonCureObjects++;
      }
    }
  }
  assert.ok(nonCureObjects > 0, 'Volcano V5 canned map should populate random objects on "-" tiles');

  // 2. Genociding Red Dragon (56) prevents spawning in makeMonst, createMonsterNear, and first-visit enterLevel
  const gen = new Set([MON_ID.REDDRAGON]);
  for (let i = 0; i < 200; i++) {
    assert.notEqual(makeMonst(DBOTTOM, gen), MON_ID.REDDRAGON);
  }
  const g = new UlarnGame();
  g.startNewGame('f', 'GenocideTester', 0);
  g.genocided.add(MON_ID.REDDRAGON);
  g.enterLevel(DBOTTOM, 20, 8, false);
  for (let x = 0; x < MAXX; x++) {
    for (let y = 0; y < MAXY; y++) {
      assert.notEqual(g.currentLevel.mon[x][y], MON_ID.REDDRAGON, 'First-visit enterLevel must purge genocided monsters');
    }
  }
  clearArea(g.currentLevel);
  g.createMonsterNear(MON_ID.REDDRAGON, 'summon');
  for (let x = 19; x <= 21; x++) {
    for (let y = 7; y <= 9; y++) {
      assert.notEqual(g.currentLevel.mon[x][y], MON_ID.REDDRAGON);
    }
  }

  // 3. Revisiting L15 spawns Demon Lords; revisiting V2 spawns Demon Princes
  g.enterLevel(0, 20, 8, false);
  clearArea(g.levels[DBOTTOM]);
  g.enterLevel(DBOTTOM, 20, 8, false);
  let demonLords = 0;
  for (let x = 0; x < MAXX; x++) {
    for (let y = 0; y < MAXY; y++) {
      const m = g.levels[DBOTTOM].mon[x][y];
      if (m >= MON_ID.DEMONLORD && m < MON_ID.DEMONPRINCE) demonLords++;
    }
  }
  assert.ok(demonLords >= 5, `Revisiting L15 should spawn 5 Demon Lords, got ${demonLords}`);

  g.enterLevel(DBOTTOM + 2, 20, 8, false); // V2
  g.enterLevel(0, 20, 8, false);
  clearArea(g.levels[DBOTTOM + 2]);
  g.enterLevel(DBOTTOM + 2, 20, 8, false);
  let demonPrinces = 0;
  for (let x = 0; x < MAXX; x++) {
    for (let y = 0; y < MAXY; y++) {
      if (g.levels[DBOTTOM + 2].mon[x][y] === MON_ID.DEMONPRINCE) demonPrinces++;
    }
  }
  assert.ok(demonPrinces >= 2, `Revisiting V2 should spawn 2 Demon Princes, got ${demonPrinces}`);
});

test('Holy Altar donation matches original moreobj.c thresholds, cheapskate, meager, accepted, and wizard rules', () => {
  const origRandom = Math.random;
  try {
    const countMonstersNear = (g) => {
      const lv = g.currentLevel;
      const mons = [];
      for (let x = g.px - 1; x <= g.px + 1; x++) {
        for (let y = g.py - 1; y <= g.py + 1; y++) {
          if (lv.mon[x]?.[y]) mons.push(lv.mon[x][y]);
        }
      }
      return mons;
    };

    const g = new UlarnGame();
    g.startNewGame('f', 'AltarTester', 0);
    g.enterLevel(1, 20, 8, true);
    const lv = g.currentLevel;
    clearArea(lv);
    lv.item[g.px][g.py] = OBJ.OALTAR;
    g.stats.gold = 1000;

    // 1. Prompt 'm' opens altar modal; dismissModal restores Holy Altar prompt
    g.promptAltar();
    assert.equal(g.pendingPrompt?.title, 'Holy Altar');
    assert.equal(g.resolvePrompt('m'), true);
    assert.equal(g.pendingModal, 'altar');
    g.dismissModal();
    assert.equal(g.pendingModal, null);
    assert.equal(g.pendingPrompt?.title, 'Holy Altar');

    // 2. altarPray(true) with no amount opens modal
    g.altarPray(true);
    assert.equal(g.pendingModal, 'altar');

    // 3. Invalid inputs return { ok: false } without spending gold or closing modal
    assert.equal(g.altarDonate(-1).ok, false);
    assert.equal(g.altarDonate(Number.NaN).ok, false);
    assert.equal(g.altarDonate(1001).ok, false);
    assert.equal(g.stats.gold, 1000);
    assert.equal(g.pendingModal, 'altar');

    // 4. Cheapskate: k < floor(gold/10) && rnd(60) < 30 && !wizard
    // Does not spend gold, clears altar, spawns DEMONPRINCE, adds 1500 aggravate, closes modal
    Math.random = () => 0.1; // rnd(60) = 7 < 30
    const cheapRes = g.altarDonate(50);
    assert.deepEqual(cheapRes, { ok: true, outcome: 'cheapskate' });
    assert.equal(g.stats.gold, 1000, 'cheapskate must not subtract gold');
    assert.equal(lv.item[g.px][g.py], 0, 'cheapskate clears altar');
    assert.ok(countMonstersNear(g).includes(MON_ID.DEMONPRINCE), 'cheapskate spawns Demon Prince');
    assert.equal(g.timers.aggravate, 1500);
    assert.equal(g.pendingModal, null);

    // 5. Meager (< 10% when rnd(60) >= 30): spends gold, keeps altar, spawns monster, adds 500 aggravate
    clearArea(lv);
    lv.item[g.px][g.py] = OBJ.OALTAR;
    g.stats.gold = 1000;
    g.timers.aggravate = 0;
    g.pendingModal = 'altar';
    Math.random = () => 0.8; // rnd(60) = 49 >= 30
    const meagerPctRes = g.altarDonate(50);
    assert.deepEqual(meagerPctRes, { ok: true, outcome: 'meager' });
    assert.equal(g.stats.gold, 950);
    assert.equal(lv.item[g.px][g.py], OBJ.OALTAR);
    assert.equal(countMonstersNear(g).length, 1);
    assert.equal(g.timers.aggravate, 500);
    assert.equal(g.pendingModal, null);

    // 6. Meager (< rnd(50)): carrying 30 gp, donating 30 gp with rnd(50) = 41 > 30
    clearArea(lv);
    lv.item[g.px][g.py] = OBJ.OALTAR;
    g.stats.gold = 30;
    g.timers.aggravate = 0;
    g.pendingModal = 'altar';
    Math.random = () => 0.8; // rnd(50) = 41 > 30
    const meagerRndRes = g.altarDonate(30);
    assert.deepEqual(meagerRndRes, { ok: true, outcome: 'meager' });
    assert.equal(g.stats.gold, 0);
    assert.equal(lv.item[g.px][g.py], OBJ.OALTAR);
    assert.equal(countMonstersNear(g).length, 1);
    assert.equal(g.timers.aggravate, 500);
    assert.equal(g.pendingModal, null);

    // 7. Accepted at exact 10% (gold = 1000, k = 100 >= 50)
    clearArea(lv);
    lv.item[g.px][g.py] = OBJ.OALTAR;
    g.stats.gold = 1000;
    g.timers.aggravate = 0;
    g.timers.altPro = 0;
    g.pendingModal = 'altar';
    Math.random = () => 0.8; // rund(16) = 12 -> altarHear()
    const okRes = g.altarDonate(100);
    assert.deepEqual(okRes, { ok: true, outcome: 'accepted' });
    assert.equal(g.stats.gold, 900);
    assert.equal(lv.item[g.px][g.py], OBJ.OALTAR);
    assert.equal(g.timers.aggravate, 0);
    assert.equal(g.timers.altPro, 800);
    assert.equal(countMonstersNear(g).length, 0);
    assert.equal(g.pendingModal, null);

    // 8. Wizard mode bypasses cheapskate and rnd(50), but still triggers meager on k < floor(gold/10)
    clearArea(lv);
    lv.item[g.px][g.py] = OBJ.OALTAR;
    g.wizard = true;
    g.stats.gold = 30;
    g.timers.aggravate = 0;
    g.timers.altPro = 0;
    Math.random = () => 0.8; // rnd(50) = 41 > 30, rund(16) = 12 -> accepted because wizard
    const wizRndRes = g.altarDonate(30);
    assert.deepEqual(wizRndRes, { ok: true, outcome: 'accepted' });
    assert.equal(g.timers.altPro, 800);
    assert.equal(g.timers.aggravate, 0);

    clearArea(lv);
    lv.item[g.px][g.py] = OBJ.OALTAR;
    g.stats.gold = 1000;
    g.timers.aggravate = 0;
    Math.random = () => 0.1; // rnd(60) = 7 < 30, bypassed by wizard -> falls through to k < tenPct meager
    const wizPctRes = g.altarDonate(50);
    assert.deepEqual(wizPctRes, { ok: true, outcome: 'meager' });
    assert.equal(g.stats.gold, 950);
    assert.equal(lv.item[g.px][g.py], OBJ.OALTAR);
    assert.equal(g.timers.aggravate, 500);
  } finally {
    Math.random = origRandom;
  }
});

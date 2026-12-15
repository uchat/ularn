import test from 'node:test';
import assert from 'node:assert/strict';

import {
  OBJ, SCROLLS, POTIONS, GEM_IDS, SCROLL_BASE_PRICES, POTION_BASE_PRICES,
} from '../src/engine/constants.js';
import { UlarnGame } from '../src/engine/game.js';
import {
  getItemInfo, getItemWeight, computeTradeValue,
} from '../src/engine/itemInfo.js';

function newGame(classId = 'f', balanceMode = 'classic') {
  const g = new UlarnGame();
  g.startNewGame(classId, 'InfoTester', 0, balanceMode);
  return g;
}

test('getItemWeight matches UlarnGame.packWeight() across all item types', () => {
  const g = newGame('f');
  g.stats.gold = 0;
  const sampleItems = [
    [OBJ.OSSPLATE, 0], [OBJ.OPLATEARMOR, 0], [OBJ.OPLATE, 0], [OBJ.OHAMMER, 0],
    [OBJ.OSPLINT, 0], [OBJ.OCHAIN, 0], [OBJ.OBATTLEAXE, 0], [OBJ.O2SWORD, 0],
    [OBJ.OLONGSWORD, 0], [OBJ.OPSTAFF, 0], [OBJ.OSWORD, 0], [OBJ.ORING, 0],
    [OBJ.OFLAIL, 0], [OBJ.OELVENCHAIN, 0], [OBJ.OSWORDofSLASHING, 0],
    [OBJ.OLANCE, 0], [OBJ.OSLAYER, 0], [OBJ.OSTUDLEATHER, 0],
    [OBJ.OLEATHER, 0], [OBJ.OSPEAR, 0], [OBJ.OORBOFDRAGON, 0],
    [OBJ.OORB, 0], [OBJ.OBELT, 0], [OBJ.OSHIELD, 0], [OBJ.OCHEST, 4],
    [OBJ.ODAGGER, 0], [OBJ.OVORPAL, 0], [OBJ.ORINGOFEXTRA, 0],
    [OBJ.OSCROLL, 0], [OBJ.OPOTION, 0], [OBJ.ODIAMOND, 10],
  ];
  for (const [obj, arg] of sampleItems) {
    g.iven.fill(null);
    g.iven[0] = { obj, arg };
    assert.equal(getItemWeight(obj, arg), g.packWeight(), `Weight mismatch for obj=${obj}`);
  }
});

test('computeTradeValue matches UlarnGame.getTradeValue()', () => {
  const g = newGame('f');
  g.scrollKnown.fill(true);
  g.potionKnown.fill(true);

  for (let i = 0; i < SCROLLS.length; i++) {
    g.iven[0] = { obj: OBJ.OSCROLL, arg: i };
    assert.equal(
      computeTradeValue(OBJ.OSCROLL, i, { identified: true }),
      g.getTradeValue(0),
      `Scroll ${i} trade value`,
    );
  }
  for (let i = 0; i < POTIONS.length; i++) {
    g.iven[0] = { obj: OBJ.OPOTION, arg: i };
    assert.equal(
      computeTradeValue(OBJ.OPOTION, i, { identified: true }),
      g.getTradeValue(0),
      `Potion ${i} trade value`,
    );
  }

  g.iven[0] = { obj: OBJ.OSCROLL, arg: 21 };
  g.scrollKnown[21] = false;
  assert.equal(computeTradeValue(OBJ.OSCROLL, 21, { identified: false }), -1);

  const rambo = newGame('h');
  assert.equal(computeTradeValue(OBJ.OLANCE, 0, { rambo: true }), -2);
  assert.equal(computeTradeValue(OBJ.ODIAMOND, 50), 1000);
});

test('All 24 scrolls return unidentified in Pack until known, and identified in DND Store', () => {
  const g = newGame('f');
  for (let i = 0; i < SCROLLS.length; i++) {
    const unknown = getItemInfo(g, { obj: OBJ.OSCROLL, arg: i, source: 'pack' });
    assert.equal(unknown.identified, false);
    assert.equal(unknown.title, 'Unidentified Magic Scroll');

    const store = getItemInfo(g, { obj: OBJ.OSCROLL, arg: i, source: 'dnd', price: 1000 });
    assert.equal(store.identified, true);
    assert.match(store.title, /^Scroll of /i);
    assert.ok(store.summary.length > 10);
    assert.ok(store.stats.some((s) => s.label === 'Store Price' && s.value === '1,000 gp'));

    g.scrollKnown[i] = true;
    const known = getItemInfo(g, { obj: OBJ.OSCROLL, arg: i, source: 'pack' });
    assert.equal(known.identified, true);
    assert.equal(known.title, store.title);
    assert.ok(known.stats.some((s) => s.label === 'Trading Post' && s.value === `${(SCROLL_BASE_PRICES[i] * 2).toLocaleString()} gp`));
  }
});

test('Enchant Armor / Weapon scrolls emit live warnings for missing gear and +9 shatter risk', () => {
  const g = newGame('a'); // Ogre starts with no armor or weapon
  const noArm = getItemInfo(g, { obj: OBJ.OSCROLL, arg: 0, source: 'dnd' });
  assert.ok(noArm.warnings.some((w) => /No armor or shield is currently equipped/i.test(w)));
  const noWep = getItemInfo(g, { obj: OBJ.OSCROLL, arg: 1, source: 'dnd' });
  assert.ok(noWep.warnings.some((w) => /No weapon or item is currently wielded/i.test(w)));

  g.iven[0] = { obj: OBJ.OELVENCHAIN, arg: 9 };
  g.wear = 0;
  g.iven[1] = { obj: OBJ.OSWORD, arg: 9 };
  g.wield = 1;
  const riskArm = getItemInfo(g, { obj: OBJ.OSCROLL, arg: 0, source: 'dnd' });
  assert.ok(riskArm.warnings.some((w) => /\+9\+/.test(w)));
  const riskWep = getItemInfo(g, { obj: OBJ.OSCROLL, arg: 1, source: 'dnd' });
  assert.ok(riskWep.warnings.some((w) => /\+9/.test(w)));
});

test('All 24 potions handle identification, Cure Dianthroritis always known, and live buff warnings', () => {
  const g = newGame('f');
  for (let i = 0; i < POTIONS.length; i++) {
    const packInfo = getItemInfo(g, { obj: OBJ.OPOTION, arg: i, source: 'pack' });
    if (i === 21) {
      assert.equal(packInfo.identified, true, 'Cure Dianthroritis must always be identified');
      assert.ok(packInfo.badges.some((b) => b.label === 'DO NOT DRINK' && b.tone === 'danger'));
      assert.ok(packInfo.warnings.some((w) => /permanently ruins your run/i.test(w)));
    } else {
      assert.equal(packInfo.identified, false);
      assert.equal(packInfo.title, 'Unidentified Magic Potion');
    }

    const storeInfo = getItemInfo(g, { obj: OBJ.OPOTION, arg: i, source: 'dnd', price: 500 });
    assert.equal(storeInfo.identified, true);
    assert.match(storeInfo.title, /^Potion of /i);
    if (i !== 21) {
      assert.ok(storeInfo.stats.some((s) => s.label === 'Trading Post' && s.value === `${(POTION_BASE_PRICES[i] * 2).toLocaleString()} gp`));
    }
  }

  // Live full-HP Healing detail, low-STR Strength detail, active HERO / GIANT-STR warnings
  g.stats.hp = g.stats.hpMax;
  const healFull = getItemInfo(g, { obj: OBJ.OPOTION, arg: 1, source: 'dnd' });
  assert.ok(healFull.details.some((d) => /\+1 Max HP/i.test(d)));

  const wiz = newGame('b'); // STR 8 < 12
  const strPot = getItemInfo(wiz, { obj: OBJ.OPOTION, arg: 5, source: 'dnd' });
  assert.ok(strPot.details.some((d) => /jump base STR straight to 12/i.test(d)));

  g.timers.hero = 100;
  g.timers.giantStr = 100;
  assert.ok(getItemInfo(g, { obj: OBJ.OPOTION, arg: 15, source: 'dnd' }).warnings.some((w) => /HERO is currently active/i.test(w)));
  assert.ok(getItemInfo(g, { obj: OBJ.OPOTION, arg: 17, source: 'dnd' }).warnings.some((w) => /GIANT-STR is currently active/i.test(w)));
});

test('All 8 rings show exact arg + 1 effective bonuses, store exclusives, and Energy Ring cap warning', () => {
  const g = newGame('f');
  const extraRegen0 = getItemInfo(g, { obj: OBJ.ORINGOFEXTRA, arg: 0, source: 'pack' });
  assert.ok(extraRegen0.stats.some((s) => s.label === 'Effective Bonus' && s.value === '+5 HP/tick'));
  assert.ok(extraRegen0.badges.some((b) => b.label === 'Disenchant-Safe (+0)'));

  const prot1 = getItemInfo(g, { obj: OBJ.OPROTRING, arg: 1, source: 'dnd', price: 1500 });
  assert.ok(prot1.stats.some((s) => s.label === 'Effective Bonus' && s.value === '+2 AC'));

  const clev = getItemInfo(g, { obj: OBJ.OCLEVERRING, arg: 1, source: 'dnd', price: 1200 });
  assert.ok(clev.badges.some((b) => b.label === 'Store Exclusive'));
  assert.ok(clev.stats.some((s) => s.label === 'Effective Bonus' && s.value === '+2 INT'));

  const dam = getItemInfo(g, { obj: OBJ.ODAMRING, arg: 0, source: 'dnd', price: 1250 });
  assert.ok(dam.badges.some((b) => b.label === 'Store Exclusive'));
  assert.ok(dam.stats.some((s) => s.label === 'Effective Bonus' && s.value === '+1 WC'));

  // Energy cap reached warning when level + energy - difficulty >= 24 (Classic)
  g.stats.level = 20;
  g.stats.energy = 4;
  const energyAtCap = getItemInfo(g, { obj: OBJ.OENERGYRING, arg: 0, source: 'pack' });
  assert.ok(energyAtCap.warnings.some((w) => /minimum floor \(5 turns\/SP\)/i.test(w)));
});

test('Armors and Shield show rust status, comparison deltas, and 2H conflict warning', () => {
  const g = newGame('f'); // Leather Armor +0 (2 AC, 8 lbs) in slot 0
  const stainless = getItemInfo(g, { obj: OBJ.OSSPLATE, arg: 0, source: 'dnd', price: 26000 });
  assert.ok(stainless.badges.some((b) => b.label === 'Rust-Immune'));
  assert.ok(stainless.badges.some((b) => b.label === 'Store Exclusive'));
  assert.ok(stainless.stats.some((s) => s.label === 'vs. Equipped' && s.value === '+10 AC, +32 lbs'));

  const wornLeather = getItemInfo(g, { obj: OBJ.OLEATHER, arg: 0, slotIdx: 0, source: 'pack' });
  assert.ok(wornLeather.stats.some((s) => s.label === 'Equipped Status' && s.value === 'Currently Worn'));

  g.iven[3] = { obj: OBJ.O2SWORD, arg: 0 };
  g.wield = 3;
  const shieldBlocked = getItemInfo(g, { obj: OBJ.OSHIELD, arg: 0, source: 'dnd', price: 1500 });
  assert.ok(shieldBlocked.warnings.some((w) => /Two-Handed Sword/i.test(w)));
});

test('Weapons and Belt show dulling status, WC comparison deltas, and hybrid passive info', () => {
  const g = newGame('f'); // Dagger +0 (3 WC, 1 lb) in slot 1
  const sun = getItemInfo(g, { obj: OBJ.OSWORD, arg: 0, source: 'dnd', price: 50000 });
  assert.ok(sun.badges.some((b) => b.label === 'Indestructible (Min +0)'));
  assert.ok(sun.stats.some((s) => s.label === 'vs. Wielded' && s.value === '+29 WC (+15 max dmg), +19 lbs'));

  const belt = getItemInfo(g, { obj: OBJ.OBELT, arg: 2, source: 'pack' });
  assert.ok(belt.stats.some((s) => s.label === 'Passive Pack Bonus' && s.value === '+6 WC (just in pack)'));

  const hammer = getItemInfo(g, { obj: OBJ.OHAMMER, arg: 0, source: 'pack' });
  assert.ok(hammer.warnings.some((w) => /-10 INT penalty/i.test(w)));

  const rambo = newGame('h');
  const lance = getItemInfo(rambo, { obj: OBJ.OLANCE, arg: 0, slotIdx: 0, source: 'trading' });
  assert.ok(lance.stats.some((s) => s.label === 'Trading Post' && s.value === 'Soulbound (Rambo)'));
});

test('Relics and gems expose live appraisal and misconception warnings', () => {
  const g = newGame('f');
  g.gtime = 1000; // 10 mobuls -> 250,000 - 7,000 = 243,000
  const eye = getItemInfo(g, { obj: OBJ.OLARNEYE, arg: 0, source: 'bank' });
  assert.ok(eye.stats.some((s) => s.label === 'Bank Appraisal' && s.value === '243,000 gp (now)'));

  const amulet = getItemInfo(g, { obj: OBJ.OAMULET, arg: 5, source: 'dnd', price: 4000 });
  assert.ok(amulet.stats.some((s) => s.label === 'Invisibility Bonus' && s.value === '+768 turns/cast'));
  assert.ok(amulet.warnings.some((w) => /Does NOT make you passively invisible/i.test(w)));

  const diamond = getItemInfo(g, { obj: OBJ.ODIAMOND, arg: 42, source: 'bank' });
  assert.ok(diamond.stats.some((s) => s.label === 'Bank Appraisal' && s.value === '4,200 gp'));
  assert.ok(diamond.stats.some((s) => s.label === 'Trading Post' && s.value === '840 gp'));
});

test('Gallery mode (game=null, source=gallery) returns clean details for all gallery item types', () => {
  const scrollCard = getItemInfo(null, { obj: OBJ.OSCROLL, arg: 0, source: 'gallery' });
  assert.equal(scrollCard.title, 'Magic Scroll (24 Types)');

  const potionCard = getItemInfo(null, { obj: OBJ.OPOTION, arg: 0, source: 'gallery' });
  assert.equal(potionCard.title, 'Magic Potion (24 Types)');

  const cureCard = getItemInfo(null, { obj: OBJ.OPOTION, arg: 21, source: 'gallery' });
  assert.match(cureCard.title, /Cure Dianthroritis/i);

  const gemCard = getItemInfo(null, { obj: OBJ.ODIAMOND, arg: 0, source: 'gallery' });
  assert.ok(gemCard.stats.some((s) => s.label === 'Bank Appraisal' && s.value === '100× carat rating'));

  const goldCard = getItemInfo(null, { obj: OBJ.OGOLDPILE, arg: 0, source: 'gallery' });
  assert.equal(goldCard.category, 'Currency');
  assert.ok(goldCard.details.every((d) => !/packWeight|floor\(/i.test(d)));

  const urnCard = getItemInfo(null, { obj: OBJ.OURN, arg: 0, source: 'gallery' });
  assert.equal(urnCard.title, 'Golden Urn');

  const bookCard = getItemInfo(null, { obj: OBJ.OBOOK, arg: 0, source: 'gallery' });
  assert.equal(bookCard.title, 'Spellbook');
});

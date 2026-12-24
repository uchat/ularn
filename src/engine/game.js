import {
  MAXX, MAXY, DBOTTOM, VBOTTOM, NLEVELS, MAXPLEVEL, IVENSIZE, TIMELIMIT,
  OBJ, OBJECT_NAMES, ARMOR_AC, WEAPON_WC, ARMOR_IDS, WEAPON_IDS, GEM_IDS,
  DULLABLE_WEAPONS, SCROLLS, POTIONS, SPELLS, SPLEV, MONSTERS, MON_ID,
  FL_HEAD, FL_NOBEHEAD, CHARACTER_CLASSES, SKILL_XP, getRankTitle,
  createDndStoreInventory, ITEM_BASE_PRICES, POTION_BASE_PRICES,
  SCROLL_BASE_PRICES, COLLEGE_COURSES, MCDOPE_ITEMS, DIR_OFF, LEVEL_NAMES,
  TOWN_FOUNTAIN_MAX_USES,
} from './constants.js';
import { FORTUNES } from './ularnData.js';
import {
  rnd, rund, generateLevel, fillMonst, makeMonst, newObject,
} from './levelgen.js';

const LEGACY_SAVE_KEY = 'ularn_iso_save_v1';
const SAVE_SLOT_PREFIX = 'ularn_iso_save_v2_';
const SCORES_KEY = 'ularn_iso_scores_v1';

const RUST_ARMOR = {
  [OBJ.OSTUDLEATHER]: -2,
  [OBJ.ORING]: -4,
  [OBJ.OCHAIN]: -5,
  [OBJ.OSPLINT]: -6,
  [OBJ.OPLATE]: -8,
  [OBJ.OPLATEARMOR]: -9,
};

const CURSE_KEYS = [
  'blind', 'confuse', 'aggravate', 'hasteMonst', 'itching', 'clumsiness', 'halfDam',
];

const CURSE_META = {
  blind: {
    name: 'Blindness',
    effect: 'Cannot see surroundings or read scrolls, books, or fortunes',
  },
  confuse: {
    name: 'Confusion',
    effect: '75% chance of random movement; aimed spells fizzle',
  },
  aggravate: {
    name: 'Aggravate Monsters',
    effect: 'Wakes monsters on the floor and makes them pursue you',
  },
  hasteMonst: {
    name: 'Haste Monsters',
    effect: 'Monsters move and act twice per turn',
  },
  itching: {
    name: 'Itching',
    effect: '50% chance per turn to tear off equipped armor and shield',
  },
  clumsiness: {
    name: 'Clumsiness',
    effect: '33% chance per turn to drop wielded weapon',
  },
  halfDam: {
    name: 'Sickness (Half Damage)',
    effect: 'Halves melee attack damage dealt to monsters',
  },
};

const EXTEND_KEYS = [
  'protection', 'dexCount', 'strCount', 'charm', 'invis', 'cancellation',
  'hasteSelf', 'globe', 'scareMonst', 'holdMonst', 'timeStop',
];

const TIMED_KEYS = [
  'blind', 'confuse',
  'hasteSelf', 'hero', 'altPro', 'protection', 'dexCount', 'strCount', 'giantStr',
  'charm', 'invis', 'cancellation', 'aggravate', 'scareMonst', 'stealth', 'awareness',
  'holdMonst', 'hasteMonst', 'fireResist', 'globe', 'spiritPro', 'undeadPro',
  'halfDam', 'seeInvis', 'itching', 'clumsiness', 'wtw', 'coked',
];

// Matches original ULarn object.c time_change[] (excludes blind, confuse, coked, timeStop)
const TIME_CHANGE_KEYS = [
  'hasteSelf', 'hero', 'altPro', 'protection', 'dexCount',
  'strCount', 'giantStr', 'charm', 'invis', 'cancellation',
  'aggravate', 'scareMonst', 'stealth', 'awareness', 'holdMonst', 'hasteMonst',
  'fireResist', 'globe', 'spiritPro', 'undeadPro', 'halfDam', 'seeInvis',
  'itching', 'clumsiness', 'wtw',
];

const TIME_CHANGE_KEY_SET = new Set(TIME_CHANGE_KEYS);

export class UlarnGame {
  constructor() {
    this.events = [];
    this.log = [];
    this.state = 'title'; // 'title' | 'playing' | 'dead' | 'won'
    this.pendingPrompt = null; // Interactive context prompt when standing on object/building
    this.pendingModal = null;  // 'dnd' | 'bank' | 'college' | 'home' | 'trading' | 'lrs' | 'pad' | 'genie' | 'genocide' | 'altar'
    this._pendingGenocideSp = 0;
    this.pendingDirection = null; // { spellIdx, code, name } when awaiting a spell aim direction
    this.resetInternal('f', 'Adventurer', 0);
  }

  resetInternal(classId, playerName = 'Adventurer', difficulty = 0, balanceMode = 'classic') {
    const cls = CHARACTER_CLASSES.find((c) => c.id === classId) || CHARACTER_CLASSES[5];
    this.playerName = (playerName || 'Adventurer').trim().slice(0, 28) || 'Adventurer';
    this.classDef = cls;
    this.classId = cls.id;
    this.rambo = Boolean(cls.rambo);
    this.difficulty = Math.max(0, Math.min(20, difficulty));
    this.balanceMode = balanceMode === 'casual' ? 'casual' : 'classic';
    this.wizard = false;
    this.gtime = 0;
    this.lastBankTime = 0;
    this.rmst = 80;
    this.dropFlag = false;
    this.hitFlag = false;
    this.lastHitX = 0;
    this.lastHitY = 0;
    this.lastNum = '';
    this.deathReason = '';
    this.outstandingTaxes = 0;
    this.diagnosticStats = {
      walkingSteps: 0,
    };
    this.curseSources = Object.fromEntries(CURSE_KEYS.map((k) => [k, null]));

    // Player stats & counters
    this.stats = {
      str: cls.stats.str,
      int: cls.stats.int,
      wis: cls.stats.wis,
      con: cls.stats.con,
      dex: cls.stats.dex,
      cha: cls.stats.cha,
      strExtra: 0,
      hp: cls.hp,
      hpMax: cls.hp,
      spells: cls.spells,
      spellMax: cls.spellMax,
      level: 1,
      xp: 0,
      gold: 0,
      bank: 0,
      ac: 0,
      wc: 0,
      regen: 1,
      energy: 0,
      regenCounter: 16,
      eCounter: 96,
      moreDefenses: 0,
      moreDam: 0,
      lifeProt: 0,
      teleFlag: false,
    };

    // Status effect timers
    this.timers = {};
    for (const k of TIMED_KEYS) this.timers[k] = 0;
    this.timers.timeStop = 0;

    // Artifact/passive flags
    this.passives = {
      eyeOfLarn: false,
      lanceDeath: Boolean(cls.rambo),
      orb: false,
      slaying: 0,
      negateSpirit: 0,
      cubeUndead: 0,
      noTheft: 0,
      hammerOrigInt: null,
    };

    // World unique creation flags
    this.worldFlags = {};
    this.genocided = new Set();
    this.monsterDiary = {};
    this.monsterDiarySeq = 0;
    this.monsterDiaryUnread = false;

    // Inventory (26 slots)
    this.iven = new Array(IVENSIZE).fill(null);
    const startItems = cls.startItems();
    startItems.forEach((it, idx) => {
      this.iven[idx] = { obj: it.id, arg: it.arg };
    });
    this.wear = cls.wear;
    this.wield = cls.wield;
    this.shield = -1;

    // Knowledge
    this.spellKnown = new Array(SPELLS.length).fill(false);
    for (const sp of cls.knownSpells) this.spellKnown[sp] = true;
    this.scrollKnown = new Array(SCROLLS.length).fill(false);
    this.potionKnown = new Array(POTIONS.length).fill(false);
    this.potionKnown[21] = true; // Cure Dianthroritis is always recognized!

    // Town services state
    this.dndStore = createDndStoreInventory();
    this.coursesTaken = new Array(COLLEGE_COURSES.length).fill(false);
    this.drugsBought = new Array(MCDOPE_ITEMS.length).fill(false);

    // Levels storage (0..20)
    this.levels = new Array(NLEVELS).fill(null);
    this.level = 0;
    this.px = 20;
    this.py = 7; // Right outside Your Home in Town!
    this.facing = 1; // 1..8

    this.log = [];
    this.events = [];
    this.pendingPrompt = null;
    this.pendingModal = null;
    this._pendingGenocideSp = 0;
    this.pendingDirection = null;

    this.recalc();
    this.enterLevel(0, 20, 7, false);
  }

  get isCasualBalance() {
    return this.balanceMode === 'casual';
  }

  get sicknessSource() {
    return this.curseSources.halfDam;
  }

  set sicknessSource(val) {
    this.curseSources.halfDam = val;
  }

  /** Apply curse turns for a CURSE_KEYS entry and record its latest source. */
  applyCurse(key, turns, source) {
    if (!CURSE_KEYS.includes(key) || turns <= 0) return;
    this.timers[key] += turns;
    this.curseSources[key] = source;
  }

  /** Apply sickness (half-damage) turns and record its latest source. */
  applySickness(turns, source) {
    this.applyCurse('halfDam', turns, source);
  }

  /** Return a snapshot of diagnostic counters and curse statuses. */
  getDiagnosticStats() {
    const curses = {};
    for (const key of CURSE_KEYS) {
      const meta = CURSE_META[key];
      const remainingTurns = Math.max(0, this.timers?.[key] || 0);
      const active = remainingTurns > 0;
      curses[key] = {
        key,
        name: meta.name,
        status: active ? 'active' : 'inactive',
        active,
        remainingTurns,
        source: active ? (this.curseSources?.[key] || 'unknown') : null,
        effect: meta.effect,
        affectedByTimeWarp: TIME_CHANGE_KEY_SET.has(key),
      };
    }
    const { active, source, remainingTurns } = curses.halfDam;
    return {
      ...this.diagnosticStats,
      sickness: {
        active,
        source,
        remainingTurns,
      },
      curses,
    };
  }

  /** Reset all diagnostic counters to zero. */
  clearDiagnosticStats() {
    this.diagnosticStats = {
      walkingSteps: 0,
    };
  }

  startNewGame(classId, playerName = 'Adventurer', difficulty = 0, balanceMode = 'classic') {
    this.resetInternal(classId, playerName, difficulty, balanceMode);
    this.state = 'playing';
    const modeNote = this.isCasualBalance ? ' [Casual Balance]' : '';
    this.addLog(
      `Welcome to Ularn, ${this.playerName} the ${this.classDef.name}!${modeNote} Your daughter has contracted dianthroritis. Find the Potion of Cure Dianthroritis within 400 mobuls and bring it home!`,
      'important'
    );
    this.addLog('Explore Town or head south-east to the Dungeon Entrance (E). Click any tile or use WASD / Arrows / hjklyubn to walk.', 'info');
  }

  get currentLevel() {
    return this.levels[this.level];
  }

  get mobulsElapsed() {
    return Math.floor(this.gtime / 100);
  }

  get mobulsLeft() {
    return Math.max(0, Math.ceil((TIMELIMIT - this.gtime) / 100));
  }

  get rankTitle() {
    return getRankTitle(this.stats.level);
  }

  get inventoryLimit() {
    return Math.min(IVENSIZE, 15 + (this.stats.level >> 1));
  }

  emit(type, payload = {}) {
    this.events.push({ type, ...payload });
  }

  consumeEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  addLog(text, kind = 'normal') {
    this.log.push({ text, kind, turn: this.gtime });
    if (this.log.length > 140) this.log.shift();
  }

  /** Record a monster slain by the hero in combat (melee, spells, or Annihilation). */
  recordMonsterKill(monId) {
    const id = Number(monId);
    const mon = Number.isInteger(id) && id > 0 ? MONSTERS[id] : null;
    if (!mon || !mon.name) return false;
    const seenNow = !this.isMonsterInvisToPlayer(id);
    this.monsterDiarySeq++;
    const existing = this.monsterDiary[id];
    if (!existing) {
      this.monsterDiary[id] = {
        kills: 1,
        firstOrder: this.monsterDiarySeq,
        lastOrder: this.monsterDiarySeq,
        seen: seenNow,
      };
      this.monsterDiaryUnread = true;
      return true;
    }
    existing.kills = (Number(existing.kills) || 0) + 1;
    existing.lastOrder = this.monsterDiarySeq;
    if (seenNow) existing.seen = true;
    return false;
  }

  /** Clear the unread indicator for newly discovered diary monsters. */
  markMonsterDiaryRead() {
    this.monsterDiaryUnread = false;
  }

  /** Upgrade unseen diary entries to seen if a live specimen is now visibly observed. */
  updateSeenDiaryMonsters() {
    const lv = this.currentLevel;
    if (!lv) return;
    let hasUnseen = false;
    for (const rec of Object.values(this.monsterDiary)) {
      if (rec?.seen === false) {
        hasUnseen = true;
        break;
      }
    }
    if (!hasUnseen) return;

    for (let x = 0; x < MAXX; x++) {
      for (let y = 0; y < MAXY; y++) {
        const m = lv.mon[x][y];
        if (m > 0 && this.monsterDiary[m]?.seen === false && this.isMonsterVisibleAt(x, y, m)) {
          this.monsterDiary[m].seen = true;
        }
      }
    }
  }

  itemLabel(obj, arg = 0) {
    if (!obj) return '';
    if (obj === OBJ.OPOTION) {
      return this.potionKnown[arg] ? `potion of ${POTIONS[arg]}` : 'an unidentified magic potion';
    }
    if (obj === OBJ.OSCROLL) {
      return this.scrollKnown[arg] ? `scroll of ${SCROLLS[arg]}` : 'an unidentified magic scroll';
    }
    const base = OBJECT_NAMES[obj] || 'mysterious object';
    if (GEM_IDS.has(obj) || obj === OBJ.OBOOK || obj === OBJ.OCOOKIE || obj === OBJ.OCHEST || obj === OBJ.OORB || obj === OBJ.OLARNEYE || obj === OBJ.OORBOFDRAGON || obj === OBJ.OSPIRITSCARAB || obj === OBJ.OCUBEofUNDEAD || obj === OBJ.ONOTHEFT || obj === OBJ.OHANDofFEAR || obj === OBJ.OWWAND || obj === OBJ.OSPHTALISMAN || obj === OBJ.OBRASSLAMP) {
      return base;
    }
    if (arg > 0) return `${base} +${arg}`;
    if (arg < 0) return `${base} ${arg}`;
    return base;
  }

  recalc() {
    const s = this.stats;
    s.ac = s.moreDefenses;
    if (this.wear >= 0 && this.iven[this.wear]) {
      const it = this.iven[this.wear];
      s.ac += (ARMOR_AC[it.obj] || 0) + it.arg;
    }
    if (this.shield >= 0 && this.iven[this.shield] && this.iven[this.shield].obj === OBJ.OSHIELD) {
      s.ac += 2 + this.iven[this.shield].arg;
    }

    if (this.wield < 0 || !this.iven[this.wield]) {
      s.wc = 0;
      this.passives.lanceDeath = false;
    } else {
      const it = this.iven[this.wield];
      s.wc = WEAPON_WC[it.obj] !== undefined ? WEAPON_WC[it.obj] + it.arg : 0;
      this.passives.lanceDeath = it.obj === OBJ.OLANCE;
    }
    s.wc += s.moreDam;

    s.regen = 1;
    s.energy = 0;
    for (let i = 0; i < IVENSIZE; i++) {
      const it = this.iven[i];
      if (!it) continue;
      switch (it.obj) {
        case OBJ.OPROTRING: s.ac += it.arg + 1; break;
        case OBJ.ODAMRING: s.wc += it.arg + 1; break;
        case OBJ.OBELT: s.wc += (it.arg << 1) + 2; break;
        case OBJ.OREGENRING: s.regen += it.arg + 1; break;
        case OBJ.ORINGOFEXTRA: s.regen += 5 * (it.arg + 1); break;
        case OBJ.OENERGYRING: s.energy += it.arg + 1; break;
      }
    }
    if (this.currentLevel) this.updateSeenDiaryMonsters();
  }

  packWeight() {
    let k = Math.floor(this.stats.gold / 1000);
    for (const it of this.iven) {
      if (!it) continue;
      switch (it.obj) {
        case OBJ.OSSPLATE: case OBJ.OPLATEARMOR: k += 40; break;
        case OBJ.OPLATE: k += 35; break;
        case OBJ.OHAMMER: k += 30; break;
        case OBJ.OSPLINT: k += 26; break;
        case OBJ.OCHAIN: case OBJ.OBATTLEAXE: case OBJ.O2SWORD: k += 23; break;
        case OBJ.OLONGSWORD: case OBJ.OPSTAFF: case OBJ.OSWORD: case OBJ.ORING: case OBJ.OFLAIL: k += 20; break;
        case OBJ.OELVENCHAIN: case OBJ.OSWORDofSLASHING: case OBJ.OLANCE: case OBJ.OSLAYER: case OBJ.OSTUDLEATHER: k += 15; break;
        case OBJ.OLEATHER: case OBJ.OSPEAR: k += 8; break;
        case OBJ.OORBOFDRAGON: case OBJ.OORB: case OBJ.OBELT: k += 4; break;
        case OBJ.OSHIELD: k += 7; break;
        case OBJ.OCHEST: k += 30 + it.arg; break;
        default: k += 1;
      }
    }
    return k;
  }

  hasItem(objId) {
    return this.iven.some((it) => it && it.obj === objId);
  }

  pocketFull() {
    const lim = this.inventoryLimit;
    for (let i = 0; i < lim; i++) {
      if (!this.iven[i]) return false;
    }
    return true;
  }

  takeItem(obj, arg = 0) {
    const lim = this.inventoryLimit;
    for (let i = 0; i < lim; i++) {
      if (!this.iven[i]) {
        this.iven[i] = { obj, arg };
        this.applyPickupEffects(obj, arg);
        this.recalc();
        this.addLog(`You pick up ${this.itemLabel(obj, arg)}.`, 'loot');
        this.emit('sfx', { name: 'pickup' });
        this.emit('floatingText', { x: this.px, y: this.py, text: `+ ${this.itemLabel(obj, arg)}`, color: '#fbbf24' });
        return true;
      }
    }
    this.addLog("You can't carry anything else.", 'warn');
    return false;
  }

  applyPickupEffects(obj, arg) {
    const s = this.stats;
    switch (obj) {
      case OBJ.ODEXRING: s.dex += arg + 1; break;
      case OBJ.OSTRRING: s.strExtra += arg + 1; break;
      case OBJ.OCLEVERRING: s.int += arg + 1; break;
      case OBJ.OHAMMER:
        s.dex += 10;
        s.strExtra += 10;
        this.passives.hammerOrigInt = s.int;
        s.int = Math.max(1, s.int - 10);
        break;
      case OBJ.OORB: this.passives.orb = true; this.timers.awareness = Math.max(this.timers.awareness, 1); break;
      case OBJ.OORBOFDRAGON: this.passives.slaying++; break;
      case OBJ.OSPIRITSCARAB: this.passives.negateSpirit++; break;
      case OBJ.OCUBEofUNDEAD: this.passives.cubeUndead++; break;
      case OBJ.ONOTHEFT: this.passives.noTheft++; break;
      case OBJ.OSWORDofSLASHING: s.dex += 5; break;
      case OBJ.OSLAYER: s.int += 10; break;
      case OBJ.OPSTAFF: s.wis += 10; break;
      case OBJ.OLARNEYE:
        this.passives.eyeOfLarn = true;
        this.addLog('Your sight clears — everything looks crystal-clear! Demons can no longer hide from you!', 'magic');
        break;
    }
  }

  removeItemEffects(obj, arg) {
    const s = this.stats;
    switch (obj) {
      case OBJ.ODEXRING: s.dex -= arg + 1; break;
      case OBJ.OSTRRING: s.strExtra -= arg + 1; break;
      case OBJ.OCLEVERRING: s.int -= arg + 1; break;
      case OBJ.OHAMMER:
        s.dex -= 10;
        s.strExtra -= 10;
        if (this.passives.hammerOrigInt !== null) s.int = this.passives.hammerOrigInt;
        break;
      case OBJ.OORB: this.passives.orb = false; break;
      case OBJ.OORBOFDRAGON: this.passives.slaying = Math.max(0, this.passives.slaying - 1); break;
      case OBJ.OSPIRITSCARAB: this.passives.negateSpirit = Math.max(0, this.passives.negateSpirit - 1); break;
      case OBJ.OCUBEofUNDEAD: this.passives.cubeUndead = Math.max(0, this.passives.cubeUndead - 1); break;
      case OBJ.ONOTHEFT: this.passives.noTheft = Math.max(0, this.passives.noTheft - 1); break;
      case OBJ.OSWORDofSLASHING: s.dex -= 5; break;
      case OBJ.OSLAYER: s.int -= 10; break;
      case OBJ.OPSTAFF: s.wis -= 10; break;
      case OBJ.OLARNEYE: this.passives.eyeOfLarn = false; break;
    }
    s.str = Math.max(3, s.str);
    s.int = Math.max(3, s.int);
    s.wis = Math.max(3, s.wis);
    s.con = Math.max(3, s.con);
    s.dex = Math.max(3, s.dex);
    s.cha = Math.max(3, s.cha);
  }

  adjustStatRing(obj, delta) {
    if (delta === 0) return;
    const s = this.stats;
    if (obj === OBJ.ODEXRING) s.dex = Math.max(3, s.dex + delta);
    else if (obj === OBJ.OSTRRING) s.strExtra += delta;
    else if (obj === OBJ.OCLEVERRING) s.int = Math.max(3, s.int + delta);
  }

  enterLevel(lev, targetX = null, targetY = null, emitChange = true, sfxName = 'stairs', findTileObj = null) {
    const prevLev = this.level;
    this.level = lev;
    this.lastHitX = 0;
    this.lastHitY = 0;
    if (!this.levels[lev]) {
      this.levels[lev] = generateLevel(lev, this.worldFlags, this.difficulty, this.genocided, this.wizard);
      if (lev > 0) this.checkGenocide();
    } else if (lev > 0) {
      // Returning to a visited level spawns extra monsters (and bosses on deep floors), matching sethp(0)
      const lv = this.levels[lev];
      const extra = (lev >> 1) + 1;
      for (let i = 0; i < extra; i++) {
        fillMonst(lv, makeMonst(lev, this.genocided), this.px, this.py);
      }
      if (lev >= DBOTTOM - 4 && lev <= DBOTTOM) {
        const count = lev - 10;
        for (let i = 0; i < count; i++) {
          let ok = false;
          for (let tries = 0; tries < 20 && !ok; tries++) {
            ok = Boolean(fillMonst(lv, MON_ID.DEMONLORD + rund(7), this.px, this.py));
          }
        }
      }
      if (lev > DBOTTOM) {
        const count = lev - DBOTTOM;
        for (let i = 0; i < count; i++) {
          let ok = false;
          for (let tries = 0; tries < 20 && !ok; tries++) {
            ok = Boolean(fillMonst(lv, MON_ID.DEMONPRINCE, this.px, this.py));
          }
        }
      }
      this.checkGenocide();
    }

    if (lev === 0) this.stats.teleFlag = false;

    if (targetX !== null && targetY !== null) {
      this.px = targetX;
      this.py = targetY;
    } else if (findTileObj !== null) {
      const lv = this.levels[lev];
      let found = false;
      for (let x = 0; x < MAXX && !found; x++) {
        for (let y = 0; y < MAXY; y++) {
          if (lv.item[x][y] === findTileObj) {
            this.px = x;
            this.py = y;
            found = true;
            break;
          }
        }
      }
      if (!found) {
        this.px = rnd(MAXX - 2);
        this.py = rnd(MAXY - 2);
        this.positionPlayer();
      }
    } else {
      this.px = rnd(MAXX - 2);
      this.py = rnd(MAXY - 2);
      this.positionPlayer();
    }

    this.pendingPrompt = null;
    this.pendingDirection = null;
    this.revealAround(this.px, this.py);
    if (emitChange) {
      this.emit('levelChange', { fromLevel: prevLev, toLevel: lev });
      if (sfxName) this.emit('sfx', { name: sfxName });
      this.addLog(`Entered ${this.stats.teleFlag ? 'an unknown floor' : LEVEL_NAMES[lev]}.`, 'info');
    }
  }

  positionPlayer() {
    const lv = this.currentLevel;
    let tries = 2;
    while ((lv.item[this.px][this.py] !== 0 || lv.mon[this.px][this.py] !== 0) && tries > 0) {
      if (++this.px >= MAXX - 1) {
        this.px = 1;
        if (++this.py >= MAXY - 1) {
          this.py = 1;
          tries--;
        }
      }
    }
  }

  checkGenocide() {
    const lv = this.currentLevel;
    for (let y = 0; y < MAXY; y++) {
      for (let x = 0; x < MAXX; x++) {
        if (this.genocided.has(lv.mon[x][y])) {
          lv.mon[x][y] = 0;
          lv.hitp[x][y] = 0;
          if (lv.stealth) lv.stealth[x][y] = 0;
          if (lv.stolen) lv.stolen[x][y] = [];
          if (this.lastHitX === x && this.lastHitY === y) {
            this.lastHitX = 0;
            this.lastHitY = 0;
          }
        }
      }
    }
  }

  revealAround(cx, cy) {
    if (this.timers.blind > 0) return;
    const lv = this.currentLevel;
    const baseRadius = this.isCasualBalance ? 2 : 1;
    const radius = (this.timers.awareness > 0 || this.passives.orb) ? 3 : baseRadius;
    const x0 = Math.max(0, cx - radius);
    const x1 = Math.min(MAXX - 1, cx + radius);
    const y0 = Math.max(0, cy - radius);
    const y1 = Math.min(MAXY - 1, cy + radius);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        lv.know[x][y] = 1;
      }
    }
    this.updateSeenDiaryMonsters();
  }

  nearByMonst() {
    const lv = this.currentLevel;
    for (let x = Math.max(0, this.px - 1); x <= Math.min(MAXX - 1, this.px + 1); x++) {
      for (let y = Math.max(0, this.py - 1); y <= Math.min(MAXY - 1, this.py + 1); y++) {
        if (lv.mon[x][y]) return true;
      }
    }
    return false;
  }

  // ==================== MOVEMENT & TURN FLOW ====================

  moveDir(dir) {
    if (this.state !== 'playing') return false;
    if (this.pendingModal) return false;

    // If awaiting spell target direction, cast in that direction instead of walking!
    if (this.pendingDirection) {
      this.castSpellInDirection(dir);
      return true;
    }

    this.pendingPrompt = null;
    if (this.timers.confuse > 0 && rnd(100) < 75) {
      dir = rnd(8);
    }
    this.facing = dir;

    const [dx, dy] = DIR_OFF[dir];
    const nx = this.px + dx;
    const ny = this.py + dy;

    // Level 1 dungeon exit back to Town!
    if (this.level === 1 && nx === 33 && ny === MAXY - 1) {
      const town = this.levels[0];
      let ex = 33, ey = 11;
      if (town) {
        for (let y = 0; y < MAXY; y++) {
          for (let x = 0; x < MAXX; x++) {
            if (town.item[x][y] === OBJ.OENTRANCE) { ex = x; ey = Math.max(1, y - 1); }
          }
        }
      }
      this.diagnosticStats.walkingSteps++;
      this.enterLevel(0, ex, ey, true);
      return true;
    }

    if (nx < 0 || nx >= MAXX || ny < 0 || ny >= MAXY) return false;
    const lv = this.currentLevel;

    // Attack monster if present
    if (lv.mon[nx][ny]) {
      this.hitMonster(nx, ny);
      this.finishTurn();
      return true;
    }

    const tileObj = lv.item[nx][ny];
    if (tileObj === OBJ.OWALL && this.timers.wtw <= 0) {
      this.addLog('You bump into a stone wall.', 'muted');
      return false;
    }

    // Closed door: bump to attempt opening
    if (tileObj === OBJ.OCLOSEDDOOR && this.timers.wtw <= 0) {
      this.tryOpenDoor(nx, ny);
      this.finishTurn();
      return true;
    }

    const oldX = this.px;
    const oldY = this.py;
    this.px = nx;
    this.py = ny;
    this.diagnosticStats.walkingSteps++;
    this.emit('playerMove', { fromX: oldX, fromY: oldY, toX: nx, toY: ny, dir });
    this.emit('sfx', { name: 'step' });
    this.revealAround(nx, ny);
    this.lookForObject();

    if (this.state === 'playing') {
      this.finishTurn();
    }
    return true;
  }

  waitTurn() {
    if (this.state !== 'playing' || this.pendingModal) return;
    this.pendingPrompt = null;
    this.finishTurn();
  }

  finishTurn() {
    if (this.state !== 'playing') return;
    if (!this.hitFlag) {
      if (this.timers.hasteMonst > 0) this.moveMonsters();
      this.moveMonsters();
    }
    this.hitFlag = false;
    this.revealAround(this.px, this.py);
    this.regen();
    this.updateSeenDiaryMonsters();

    if (this.timers.timeStop <= 0 && this.level > 0) {
      if (--this.rmst <= 0) {
        this.rmst = Math.max(20, 120 - (this.level << 2));
        const spawnedId = makeMonst(this.level, this.genocided);
        const pos = fillMonst(this.currentLevel, spawnedId, this.px, this.py);
        if (pos) {
          this.emitMonsterAppear(pos.x, pos.y, spawnedId, { source: 'spawn' });
        }
      }
    }
  }

  tryOpenDoor(x, y) {
    const lv = this.currentLevel;
    const trap = lv.iarg[x][y];
    if (rnd(11) < 7) {
      if (trap === 6) {
        this.applyCurse('aggravate', rnd(400), 'trapped door alarm');
        this.addLog('An alarm shrieks from the door!', 'danger');
        this.emit('sfx', { name: 'alarm' });
      } else if (trap === 7 || trap === 8) {
        const dmg = rnd(20);
        this.addLog(`You are jolted by an electric shock for ${dmg} damage!`, 'danger');
        this.lastNum = 'an electric shock';
        this.emit('electricShock', { fromX: x, fromY: y, x: this.px, y: this.py, dmg });
        this.emit('sfx', { name: 'shock' });
        this.loseHp(dmg, { customFx: true });
      } else if (trap === 9) {
        const strLost = this.stats.str > 3 ? 1 : 0;
        if (strLost) this.stats.str--;
        this.addLog('A trap door latch drains your strength!', 'danger');
        this.emit('playerDebuff', {
          x: this.px,
          y: this.py,
          color: '#84cc16',
          label: strLost ? '-1 STR' : 'WEAKENED!',
        });
        this.emit('sfx', { name: 'hurt' });
      } else {
        this.addLog('The door resists your push.', 'muted');
        this.emit('sfx', { name: 'bump' });
      }
    } else {
      lv.item[x][y] = OBJ.OOPENDOOR;
      lv.iarg[x][y] = 0;
      this.addLog('The door swings open.', 'info');
      this.emit('sfx', { name: 'door' });
    }
  }

  closeDoor() {
    if (this.state !== 'playing') return;
    if (this.timers.timeStop > 0) {
      this.addLog('Nothing happens while time is stopped.', 'muted');
      return;
    }
    const lv = this.currentLevel;
    // Check standing tile or adjacent tiles
    if (lv.item[this.px][this.py] === OBJ.OOPENDOOR) {
      lv.item[this.px][this.py] = OBJ.OCLOSEDDOOR;
      lv.iarg[this.px][this.py] = 0;
      this.addLog('You close the door.', 'info');
      this.emit('sfx', { name: 'door' });
      this.finishTurn();
      return;
    }
    for (let k = 1; k <= 8; k++) {
      const nx = this.px + DIR_OFF[k][0];
      const ny = this.py + DIR_OFF[k][1];
      if (nx >= 0 && nx < MAXX && ny >= 0 && ny < MAXY && lv.item[nx][ny] === OBJ.OOPENDOOR && !lv.mon[nx][ny]) {
        lv.item[nx][ny] = OBJ.OCLOSEDDOOR;
        lv.iarg[nx][ny] = 0;
        this.addLog('You close the adjacent door.', 'info');
        this.emit('sfx', { name: 'door' });
        this.finishTurn();
        return;
      }
    }
    this.addLog('There is no open door nearby.', 'muted');
  }

  identifyTraps() {
    const lv = this.currentLevel;
    let found = 0;
    for (let y = Math.max(0, this.py - 2); y <= Math.min(MAXY - 1, this.py + 2); y++) {
      for (let x = Math.max(0, this.px - 2); x <= Math.min(MAXX - 1, this.px + 2); x++) {
        const it = lv.item[x][y];
        if (it === OBJ.OIVTRAPDOOR) { lv.item[x][y] = OBJ.OTRAPDOOR; found++; }
        else if (it === OBJ.OIVDARTRAP) { lv.item[x][y] = OBJ.ODARTRAP; found++; }
        else if (it === OBJ.OTRAPARROWIV) { lv.item[x][y] = OBJ.OTRAPARROW; found++; }
        else if (it === OBJ.OIVTELETRAP) { lv.item[x][y] = OBJ.OTELEPORTER; found++; }
        else if (it === OBJ.OTRAPDOOR || it === OBJ.ODARTRAP || it === OBJ.OTRAPARROW || it === OBJ.OTELEPORTER || it === OBJ.OPIT) {
          found++;
        }
      }
    }
    this.addLog(found > 0 ? `You spot ${found} trap(s) nearby!` : 'No traps detected nearby.', found > 0 ? 'warn' : 'muted');
    this.finishTurn();
  }

  // ==================== OBJECT INTERACTIONS ====================

  lookForObject() {
    if (this.timers.timeStop > 0) return;
    const lv = this.currentLevel;
    const it = lv.item[this.px][this.py];
    const arg = lv.iarg[this.px][this.py];
    if (!it) return;

    switch (it) {
      case OBJ.OGOLDPILE:
      case OBJ.ODGOLD:
      case OBJ.OMAXGOLD:
      case OBJ.OKGOLD: {
        let amt = arg;
        if (it === OBJ.ODGOLD) amt *= 10;
        else if (it === OBJ.OMAXGOLD) amt *= 100;
        else if (it === OBJ.OKGOLD) amt *= 1000;
        this.stats.gold += amt;
        lv.item[this.px][this.py] = 0;
        lv.iarg[this.px][this.py] = 0;
        this.addLog(`You find ${amt} gold piece${amt === 1 ? '' : 's'}.`, 'loot');
        this.emit('sfx', { name: 'gold' });
        this.emit('floatingText', { x: this.px, y: this.py, text: `+${amt} gp`, color: '#facc15' });
        return;
      }

      case OBJ.OIVTELETRAP:
        if (rnd(11) < 6) return;
        lv.item[this.px][this.py] = OBJ.OTELEPORTER;
      case OBJ.OTELEPORTER:
        this.addLog('Zaaaappp! You step on a teleport trap!', 'magic');
        this.emit('sfx', { name: 'teleport' });
        this.teleportPlayer(false);
        return;

      case OBJ.OTRAPARROWIV:
        if (rnd(17) < 13) return;
        lv.item[this.px][this.py] = OBJ.OTRAPARROW;
      case OBJ.OTRAPARROW: {
        const dmg = rnd(10) + this.level;
        this.addLog(`You are hit by an arrow trap for ${dmg} damage!`, 'danger');
        this.lastNum = 'an arrow trap';
        this.emit('arrowTrap', { x: this.px, y: this.py, dmg });
        this.emit('sfx', { name: 'dart' });
        this.loseHp(dmg, { customFx: true });
        return;
      }

      case OBJ.OIVDARTRAP:
        if (rnd(17) < 13) return;
        lv.item[this.px][this.py] = OBJ.ODARTRAP;
      case OBJ.ODARTRAP: {
        const dmg = rnd(5);
        const strLost = this.stats.str > 3 ? 1 : 0;
        if (strLost) this.stats.str--;
        this.addLog(`You are hit by a poison dart for ${dmg} damage!`, 'danger');
        this.lastNum = 'a dart trap';
        this.emit('dartTrap', { x: this.px, y: this.py, dmg, strLost });
        this.emit('sfx', { name: 'dart' });
        this.loseHp(dmg, { customFx: true });
        return;
      }

      case OBJ.OIVTRAPDOOR:
        if (rnd(17) < 13) return;
        lv.item[this.px][this.py] = OBJ.OTRAPDOOR;
      case OBJ.OTRAPDOOR:
        if (this.hasItem(OBJ.OWWAND)) {
          this.addLog('Your Wand of Wonder lets you float safely over the trapdoor!', 'magic');
          return;
        }
        if (this.level === DBOTTOM || this.level === VBOTTOM) {
          this.handleBottomlessHazard('trapdoor', 'fell through a bottomless trapdoor straight to Hell');
          return;
        }
        const dmg = rnd(5 + this.level);
        this.addLog('You fall through a trapdoor to the level below!', 'danger');
        this.lastNum = 'a trapdoor';
        this.loseHp(dmg, { customFx: true });
        if (this.state === 'playing') this.enterLevel(this.level + 1, null, null, true, null);
        this.emitPlayerFall(dmg);
        return;

      case OBJ.OPIT:
        this.handlePit();
        return;

      case OBJ.OELEVATORUP:
        if (this.level === 0) {
          this.addLog('The elevator is out of order.', 'muted');
          return;
        }
        this.addLog('An express elevator rockets you upward!', 'magic');
        this.enterLevel(rund(this.level));
        return;

      case OBJ.OELEVATORDOWN:
        if (this.level === DBOTTOM || this.level === VBOTTOM) {
          this.die('rode a bottomless express elevator straight to Hell');
          return;
        }
        this.addLog('An express elevator plunges you deeper into the caverns!', 'magic');
        this.enterLevel(this.level + rnd(Math.max(1, DBOTTOM - this.level)));
        return;

      case OBJ.OANNIHILATION:
        if (this.hasItem(OBJ.OSPHTALISMAN)) {
          this.addLog('The Talisman of the Sphere shields you from annihilation!', 'magic');
          return;
        }
        this.die('annihilated by a Sphere of Annihilation');
        return;

      // Interactive Prompts
      case OBJ.OENTRANCE:
        this.setPrompt('The Dungeon Entrance', 'Descend into the Caverns of Ularn (Level 1)?', [
          { key: 'g', label: 'Enter Dungeon', action: () => this.enterLevel(1, 33, MAXY - 2, true) },
          { key: 'i', label: 'Stay Outside', action: () => {} },
        ]);
        return;

      case OBJ.OVOLDOWN:
        this.setPrompt('Volcanic Shaft', 'A smoking shaft descends into the Volcano (V1). Climb down?', [
          { key: 'c', label: 'Climb Down', action: () => this.climbVolcanoDown() },
          { key: 'i', label: 'Ignore', action: () => {} },
        ]);
        return;

      case OBJ.OVOLUP:
        this.setPrompt('Base of Volcanic Shaft', 'Climb back up to Town?', [
          { key: 'c', label: 'Climb Up', action: () => this.climbVolcanoUp() },
          { key: 'i', label: 'Stay', action: () => {} },
        ]);
        return;

      case OBJ.OSTAIRSDOWN:
        this.setPrompt('Staircase Down', 'A spiral stone staircase descends deeper.', [
          { key: 'd', label: 'Go Down', action: () => this.useStairs(-1) },
          { key: 's', label: 'Stay Here', action: () => {} },
        ]);
        return;

      case OBJ.OSTAIRSUP:
        this.setPrompt('Staircase Up', 'A spiral stone staircase ascends upward.', [
          { key: 'u', label: 'Go Up', action: () => this.useStairs(1) },
          { key: 's', label: 'Stay Here', action: () => {} },
        ]);
        return;

      case OBJ.OHOME:
        if (this.nearByMonst()) return;
        this.setPrompt('Your Home', 'Your family awaits inside.', [
          { key: 'g', label: 'Go Inside', action: () => this.enterHome() },
          { key: 'i', label: 'Stay Outside', action: () => {} },
        ]);
        return;

      case OBJ.ODNDSTORE:
        if (this.nearByMonst()) return;
        this.setPrompt('Ularn Thrift Shoppe (DND Store)', 'Weapons, armor, rings, potions & scrolls for sale.', [
          { key: 'g', label: 'Go Inside', action: () => { this.pendingModal = 'dnd'; } },
          { key: 'i', label: 'Leave', action: () => {} },
        ]);
        return;

      case OBJ.OBANK:
      case OBJ.OBANK2:
        if (this.nearByMonst()) return;
        this.setPrompt(it === OBJ.OBANK ? 'First National Bank of Ularn' : '8th-Level Bank Branch', 'Deposit gold, earn interest, and appraise gemstones.', [
          { key: 'g', label: 'Go Inside', action: () => { if (this.level === 8) this.stats.teleFlag = false; this.accrueBankInterest(); this.pendingModal = 'bank'; } },
          { key: 'i', label: 'Leave', action: () => {} },
        ]);
        return;

      case OBJ.OSCHOOL:
        if (this.nearByMonst()) return;
        this.setPrompt('College of Ularn', 'Take courses to permanently raise your attributes.', [
          { key: 'g', label: 'Go Inside', action: () => { this.pendingModal = 'college'; } },
          { key: 'i', label: 'Leave', action: () => {} },
        ]);
        return;

      case OBJ.OTRADEPOST:
        if (this.nearByMonst()) return;
        this.setPrompt('Ularn Trading Post', 'Sell spare equipment, scrolls, potions & treasures.', [
          { key: 'g', label: 'Go Inside', action: () => { this.pendingModal = 'trading'; } },
          { key: 'i', label: 'Leave', action: () => {} },
        ]);
        return;

      case OBJ.OLRS:
        if (this.nearByMonst()) return;
        this.setPrompt('Ularn Revenue Service (LRS)', 'Pay outstanding tax assessments.', [
          { key: 'g', label: 'Go Inside', action: () => { this.pendingModal = 'lrs'; } },
          { key: 'i', label: 'Leave', action: () => {} },
        ]);
        return;

      case OBJ.OPAD:
        if (this.nearByMonst()) return;
        this.setPrompt("Dealer McDope's Pad", 'Shady subterranean hideout with exotic wares.', [
          { key: 'c', label: 'Check It Out', action: () => { this.pendingModal = 'pad'; } },
          { key: 'i', label: 'Ignore', action: () => {} },
        ]);
        return;

      case OBJ.OALTAR:
        if (this.nearByMonst()) return;
        this.promptAltar();
        return;

      case OBJ.OTHRONE:
      case OBJ.OTHRONE2:
        if (this.nearByMonst()) return;
        this.setPrompt('Jeweled Throne', 'A gleaming throne encrusted with gemstones.', [
          { key: 'p', label: 'Pry Jewels', action: () => this.thronePry(it === OBJ.OTHRONE2) },
          { key: 's', label: 'Sit Down', action: () => this.throneSit(it === OBJ.OTHRONE2) },
          { key: 'i', label: 'Ignore', action: () => {} },
        ]);
        return;

      case OBJ.ODEADTHRONE:
        this.setPrompt('Massive Stone Throne', 'The jewels have been pried from this throne.', [
          { key: 's', label: 'Sit Down', action: () => this.deadThroneSit() },
          { key: 'i', label: 'Ignore', action: () => {} },
        ]);
        return;

      case OBJ.OFOUNTAIN:
        if (this.nearByMonst()) return;
        this.setPrompt('Bubbling Fountain', 'Crystal-clear magical water burbles from a carved basin.', [
          { key: 'd', label: 'Drink', action: () => this.fountainDrink() },
          { key: 'w', label: 'Wash', action: () => this.fountainWash() },
          { key: 'i', label: 'Ignore', action: () => {} },
        ]);
        return;

      case OBJ.ODEADFOUNTAIN:
        this.addLog('There is a dried-up dead fountain here.', 'muted');
        return;

      case OBJ.OCHEST:
        this.setPrompt('Treasure Chest', 'A heavy iron-bound chest sits on the floor.', [
          { key: 'o', label: 'Open Chest', action: () => this.openChestOnFloor() },
          { key: 't', label: 'Take Chest', action: () => { if (this.takeItem(OBJ.OCHEST, arg)) this.clearFloor(); } },
          { key: 'i', label: 'Ignore', action: () => {} },
        ]);
        return;

      case OBJ.OPOTION:
        this.setPrompt(`Found ${this.itemLabel(OBJ.OPOTION, arg)}`, 'Drink it immediately or add it to your pack?', [
          { key: 't', label: 'Take', action: () => { if (this.takeItem(OBJ.OPOTION, arg)) this.clearFloor(); } },
          { key: 'd', label: 'Drink Now', action: () => { this.clearFloor(); this.quaffPotion(arg); } },
          { key: 'i', label: 'Ignore', action: () => {} },
        ]);
        return;

      case OBJ.OSCROLL:
        this.setPrompt(`Found ${this.itemLabel(OBJ.OSCROLL, arg)}`, 'Read it immediately or take it?', [
          { key: 't', label: 'Take', action: () => { if (this.takeItem(OBJ.OSCROLL, arg)) this.clearFloor(); } },
          ...(this.timers.blind <= 0 ? [{ key: 'r', label: 'Read Now', action: () => { this.clearFloor(); this.readScroll(arg); } }] : []),
          { key: 'i', label: 'Ignore', action: () => {} },
        ]);
        return;

      case OBJ.OBOOK:
        this.setPrompt('Found a Spellbook', 'Read it to learn an arcane spell, or take it.', [
          ...(this.timers.blind <= 0 ? [{ key: 'r', label: 'Read Now', action: () => { this.clearFloor(); this.readBook(arg); } }] : []),
          { key: 't', label: 'Take', action: () => { if (this.takeItem(OBJ.OBOOK, arg)) this.clearFloor(); } },
          { key: 'i', label: 'Ignore', action: () => {} },
        ]);
        return;

      case OBJ.OCOOKIE:
        this.setPrompt('Found a Fortune Cookie', 'Eat it for a cryptic dungeon hint, or save it.', [
          { key: 'e', label: 'Eat Now', action: () => { this.clearFloor(); this.eatCookieDirect(); } },
          { key: 't', label: 'Take', action: () => { if (this.takeItem(OBJ.OCOOKIE, 0)) this.clearFloor(); } },
          { key: 'i', label: 'Ignore', action: () => {} },
        ]);
        return;

      case OBJ.OBRASSLAMP:
        this.setPrompt('Found a Brass Lamp', 'A magical genie may reside within!', [
          { key: 'r', label: 'Rub Lamp', action: () => this.rubLamp() },
          { key: 't', label: 'Take', action: () => { if (this.takeItem(OBJ.OBRASSLAMP, 0)) this.clearFloor(); } },
          { key: 'i', label: 'Ignore', action: () => {} },
        ]);
        return;

      case OBJ.OSPEED:
      case OBJ.OSHROOMS:
      case OBJ.OACID:
      case OBJ.OHASH:
      case OBJ.OCOKE:
        this.setPrompt(`Found ${OBJECT_NAMES[it]}`, 'Use it right here or pack it away?', [
          { key: 'u', label: 'Use', action: () => this.useDrugOnFloor(it) },
          { key: 't', label: 'Take', action: () => { if (this.takeItem(it, 0)) this.clearFloor(); } },
          { key: 'i', label: 'Ignore', action: () => {} },
        ]);
        return;

      case OBJ.OSTATUE:
      case OBJ.OMIRROR:
      case OBJ.OOPENDOOR:
      case OBJ.OCLOSEDDOOR:
      case OBJ.OWALL:
        return;

      default:
        // Takeable item (weapons, armor, rings, gems, unique artifacts)
        this.setPrompt(`Found ${this.itemLabel(it, arg)}`, 'Pick up this item?', [
          { key: 't', label: 'Take', action: () => { if (this.takeItem(it, arg)) this.clearFloor(); } },
          { key: 'i', label: 'Ignore', action: () => {} },
        ]);
        return;
    }
  }

  setPrompt(title, description, options) {
    this.pendingPrompt = { title, description, options };
  }

  resolvePrompt(key) {
    if (!this.pendingPrompt) return false;
    const k = key.toLowerCase();
    const opt = this.pendingPrompt.options.find((o) => o.key === k);
    if (!opt) return false;
    this.pendingPrompt = null;
    opt.action();
    return true;
  }

  clearFloor() {
    this.currentLevel.item[this.px][this.py] = 0;
    this.currentLevel.iarg[this.px][this.py] = 0;
  }

  // ==================== SPECIFIC INTERACTION HANDLERS ====================

  handleBottomlessHazard(hazardName, deathReason) {
    if (!this.isCasualBalance || this.stats.hp <= 1) {
      this.die(deathReason);
      return;
    }
    const dmg = Math.min(this.stats.hp - 1, Math.max(5, Math.floor(this.stats.hpMax * 0.4)));
    this.addLog(`You tumble into a bottomless ${hazardName} and barely claw your way back (-${dmg} HP)!`, 'danger');
    this.lastNum = `a bottomless ${hazardName}`;
    this.loseHp(dmg, { customFx: true });
    this.emitPlayerFall(dmg);
  }

  handlePit() {
    if (rnd(101) > 81) return;
    if (rnd(70) > 9 * this.stats.dex - this.packWeight() || rnd(101) < 5) {
      if (this.hasItem(OBJ.OWWAND)) {
        this.addLog('You float effortlessly over the pit with your Wand of Wonder!', 'magic');
        return;
      }
      if (this.level === DBOTTOM || this.level === VBOTTOM) {
        this.handleBottomlessHazard('pit', 'fell into a bottomless pit straight to Hell');
        return;
      }
      let fallDmg = 0;
      if (rnd(101) < 20) {
        this.addLog('You fall into a pit! A poor monster cushions your fall.', 'warn');
      } else {
        fallDmg = Math.min(this.stats.hp, rnd(this.level * 3 + 3));
        this.addLog(`You fall into a pit and take ${fallDmg} damage!`, 'danger');
        this.lastNum = 'a pit';
        this.loseHp(fallDmg, { customFx: true });
      }
      if (this.state === 'playing') this.enterLevel(this.level + 1, null, null, true, null);
      this.emitPlayerFall(fallDmg);
    }
  }

  useStairs(dir) {
    if (dir > 0) {
      if (this.level >= 2 && this.level !== DBOTTOM + 1) {
        this.enterLevel(this.level - 1, null, null, true, 'stairs', OBJ.OSTAIRSDOWN);
      } else {
        this.addLog('The stairs lead to a dead end!', 'muted');
      }
    } else {
      if (this.level !== 0 && this.level !== DBOTTOM && this.level !== VBOTTOM) {
        this.enterLevel(this.level + 1, null, null, true, 'stairs', OBJ.OSTAIRSUP);
      } else {
        this.addLog('The stairs lead to a dead end!', 'muted');
      }
    }
  }

  climbVolcanoDown() {
    if (this.level !== 0) return;
    let fallDmg = 0;
    if (this.packWeight() > 45 + 3 * (this.stats.str + this.stats.strExtra)) {
      fallDmg = 30 + rnd(20);
      this.addLog(`Your heavy pack makes you slip and tumble down the volcanic shaft for ${fallDmg} damage!`, 'danger');
      this.lastNum = 'falling down the volcanic shaft';
      this.loseHp(fallDmg, { customFx: true });
    } else {
      this.addLog('You carefully climb down the smoking volcanic shaft...', 'info');
    }
    if (fallDmg > 0) {
      if (this.state === 'playing') this.enterLevel(DBOTTOM + 1, null, null, true, null);
      this.emitPlayerFall(fallDmg);
    } else if (this.state === 'playing') {
      this.enterLevel(DBOTTOM + 1);
    }
  }

  climbVolcanoUp() {
    if (this.packWeight() > 40 + 5 * (this.stats.dex + this.stats.str + this.stats.strExtra)) {
      const dmg = 15 + rnd(20);
      this.addLog(`You are too weighed down and slip back down the shaft for ${dmg} damage!`, 'danger');
      this.lastNum = 'falling down the volcanic shaft';
      this.loseHp(dmg, { customFx: true });
      this.emitPlayerFall(dmg);
      return;
    }
    this.addLog('You climb back up to the cool surface air of Town!', 'info');
    this.enterLevel(0, 53, 8, true);
  }

  enterHome() {
    // Check if carrying Potion of Cure Dianthroritis (arg 21)
    const cureIdx = this.iven.findIndex((it) => it && it.obj === OBJ.OPOTION && it.arg === 21);
    if (cureIdx >= 0) {
      this.iven[cureIdx] = null;
      if (this.gtime > TIMELIMIT) {
        this.die('failed to bring the potion home in time to save your daughter', { saveable: false });
      } else {
        this.state = 'won';
        this.emit('sfx', { name: 'victory' });
        this.addLog('You administer the Potion of Cure Dianthroritis! Your daughter recovers! YOU WIN!', 'important');
        this.recordScore(true);
      }
      return;
    }
    if (this.gtime > TIMELIMIT) {
      this.die('returned home too late to save your daughter', { saveable: false });
      return;
    }
    this.pendingModal = 'home';
  }

  promptAltar() {
    this.setPrompt('Holy Altar', 'A glowing stone altar hums with divine power.', [
      { key: 'p', label: 'Just Pray', action: () => this.altarPray(false) },
      { key: 'm', label: 'Donate Gold', action: () => { this.pendingModal = 'altar'; } },
      { key: 'd', label: 'Desecrate', action: () => this.altarDesecrate() },
      { key: 'i', label: 'Ignore', action: () => this.altarIgnore() },
    ]);
  }

  altarPray(donate, amount) {
    if (!donate) {
      const p = rund(100);
      if (p < 12) { this.createMonsterNear(makeMonst(this.level + 2, this.genocided), 'altar'); this.addLog('A monster materializes beside the altar!', 'danger'); }
      else if (p < 17) this.enchantWeapon(true);
      else if (p < 22) this.enchantArmor(true);
      else if (p < 27) this.altarHear();
      else this.addLog('You pray silently. Nothing happens.', 'muted');
      return;
    }
    if (amount === undefined) {
      this.pendingModal = 'altar';
      return;
    }
    return this.altarDonate(amount);
  }

  altarDonate(amount) {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
      return { ok: false, message: 'Enter a valid gold amount.' };
    }
    const k = Math.floor(amount);
    if (k > this.stats.gold) {
      return { ok: false, message: "You don't have that much!" };
    }

    const goldBefore = this.stats.gold;
    const tenPct = Math.floor(goldBefore / 10);

    // Original moreobj.c:58-65 — Cheapskate check BEFORE subtracting gold
    if (k < tenPct && rnd(60) < 30 && !this.wizard) {
      this.addLog('Cheapskate! The Gods are insulted by such a tiny offering!', 'danger');
      this.clearFloor();
      this.createMonsterNear(MON_ID.DEMONPRINCE, 'altar');
      this.applyCurse('aggravate', 1500, 'cheapskate altar offering');
      this.pendingModal = null;
      this.recalc();
      return { ok: true, outcome: 'cheapskate' };
    }

    this.stats.gold -= k;
    this.addLog(`You donate ${k} gold pieces at the altar.`, 'info');

    // Original moreobj.c:68-73 — Meager offering check (matches C precedence: || before &&)
    if (k < tenPct || (k < rnd(50) && !this.wizard)) {
      this.createMonsterNear(makeMonst(this.level + 2, this.genocided), 'altar');
      this.applyCurse('aggravate', 500, 'meager altar offering');
      this.addLog('The Gods are displeased with your meager offering!', 'danger');
      this.pendingModal = null;
      this.recalc();
      return { ok: true, outcome: 'meager' };
    }

    const p = rund(16);
    if (p < 4) this.addLog('A voice whispers: "Thank you."', 'magic');
    else if (p < 6) { this.enchantArmor(true); this.enchantArmor(true); }
    else if (p < 8) { this.enchantWeapon(true); this.enchantWeapon(true); }
    else this.altarHear();

    this.pendingModal = null;
    this.recalc();
    return { ok: true, outcome: 'accepted' };
  }

  altarHear() {
    this.addLog('You have been heard! A divine protection aura surrounds you!', 'magic');
    if (this.timers.altPro === 0) this.stats.moreDefenses += 5;
    this.timers.altPro += 800;
    this.recalc();
    this.emit('sfx', { name: 'magic' });
  }

  altarDesecrate() {
    if (rnd(100) < 60) {
      this.createMonsterNear(Math.min(MON_ID.DEMONPRINCE, makeMonst(this.level + 3, this.genocided) + 8), 'altar');
      this.applyCurse('aggravate', 2500, 'altar desecration');
      this.addLog('The gods are furious at your desecration!', 'danger');
    } else if (rnd(100) < 5) {
      this.raiseLevel();
    } else if (rnd(101) < 30) {
      this.addLog('The altar crumbles into dust!', 'warn');
      this.clearFloor();
    } else {
      this.addLog('Nothing happens.', 'muted');
    }
  }

  altarIgnore() {
    if (rnd(100) < 30) {
      this.createMonsterNear(makeMonst(this.level + 2, this.genocided), 'altar');
      this.applyCurse('aggravate', rnd(450), 'ignored altar');
      this.addLog('Your indifference angers the shrine!', 'warn');
    }
  }

  thronePry(isEmpty) {
    const k = rnd(101);
    if (k < 25) {
      const count = rnd(4);
      for (let i = 0; i < count; i++) this.createGemNear();
      this.currentLevel.item[this.px][this.py] = OBJ.ODEADTHRONE;
      this.addLog('Brilliant gems pop loose from the throne!', 'loot');
      this.emit('sfx', { name: 'gold' });
    } else if (k < 40 && !isEmpty) {
      this.createMonsterNear(MON_ID.GNOMEKING, 'throne');
      this.currentLevel.item[this.px][this.py] = OBJ.OTHRONE2;
      this.addLog('The Gnome King leaps out to defend his throne!', 'danger');
    } else {
      this.addLog('Nothing happens.', 'muted');
    }
  }

  throneSit(isEmpty) {
    const k = rnd(101);
    if (k < 30 && !isEmpty) {
      this.createMonsterNear(MON_ID.GNOMEKING, 'throne');
      this.currentLevel.item[this.px][this.py] = OBJ.OTHRONE2;
      this.addLog('The Gnome King appears, enraged that you sat on his throne!', 'danger');
    } else if (k < 35) {
      this.addLog('Zaaaappp! The throne teleports you!', 'magic');
      this.teleportPlayer(false);
    } else {
      this.addLog('A comfortable seat, though nothing happens.', 'muted');
    }
  }

  deadThroneSit() {
    const k = rnd(101);
    if (k < 5) {
      this.addLog('Ancient royal power surges through you!', 'magic');
      this.raiseLevel();
    } else if (k < 25) {
      this.addLog('Zaaaappp! You have been teleported!', 'magic');
      this.teleportPlayer(false);
    } else {
      this.addLog('Nothing happens.', 'muted');
    }
  }

  fountainDrink() {
    if (this.level === 0 && (this.worldFlags.townFountainUses || 0) >= TOWN_FOUNTAIN_MAX_USES) {
      this.currentLevel.item[this.px][this.py] = OBJ.ODEADFOUNTAIN;
      this.addLog('There is a dried-up dead fountain here.', 'muted');
      return;
    }
    if (rnd(1501) < 4) {
      this.die('caught the dreadful sleep from a cursed fountain');
      return;
    }
    const x = rnd(100);
    if (x === 1) {
      const prevLv = this.stats.level;
      this.raiseLevel();
      if (this.stats.level > prevLv) {
        this.emitHeal('hero', this.px, this.py, 0, { source: 'fountain', showText: false });
      }
    } else if (x < 11) {
      const dmg = rnd((this.level << 2) + 2);
      this.addLog(`Bleah! The water tasted foul — you lose ${dmg} HP!`, 'danger');
      this.lastNum = 'foul fountain water';
      this.loseHp(dmg);
    } else if (x < 14) {
      this.applySickness(200 + rnd(200), 'foul fountain water');
      this.addLog('The water makes you violently ill!', 'danger');
      this.emitPlayerDrain({ style: 'sickness', source: 'fountain' });
      this.emit('sfx', { name: 'fizzle' });
    } else if (x < 17) {
      this.quaffPotion(17); // giant strength
      this.emitHeal('hero', this.px, this.py, 0, { source: 'fountain', showText: false });
    } else if (x < 45) {
      this.addLog('Refreshing, though nothing magical happens.', 'muted');
    } else {
      this.fountainStatChange(rnd(3) !== 2 ? 1 : -1);
    }
    if (this.level === 0) {
      this.consumeTownFountainUse();
    } else if (rnd(12) < 3) {
      this.addLog('The fountain dries up and falls silent.', 'muted');
      this.currentLevel.item[this.px][this.py] = OBJ.ODEADFOUNTAIN;
    }
  }

  fountainWash() {
    if (this.level === 0 && (this.worldFlags.townFountainUses || 0) >= TOWN_FOUNTAIN_MAX_USES) {
      this.currentLevel.item[this.px][this.py] = OBJ.ODEADFOUNTAIN;
      this.addLog('There is a dried-up dead fountain here.', 'muted');
      return;
    }
    if (rnd(100) < 11) {
      const dmg = rnd((this.level << 2) + 2);
      this.addLog(`The water burns like acid for ${dmg} HP!`, 'danger');
      this.lastNum = 'acidic fountain water';
      this.loseHp(dmg);
    } else if (rnd(100) < 29) {
      this.addLog('You feel squeaky clean.', 'info');
    } else if (rnd(100) < 31) {
      this.addLog('This water needs soap — the dungeon grime remains.', 'muted');
    } else if (rnd(100) < 34 && this.level > 0) {
      this.createMonsterNear(MON_ID.WATERLORD, 'fountain');
      this.addLog('A furious Water Lord rises from the basin!', 'danger');
    } else {
      this.addLog('Nothing seems to happen.', 'muted');
    }
    this.consumeTownFountainUse();
  }

  consumeTownFountainUse() {
    if (this.level !== 0) return;
    const uses = (this.worldFlags.townFountainUses || 0) + 1;
    this.worldFlags.townFountainUses = uses;
    if (uses >= TOWN_FOUNTAIN_MAX_USES) {
      this.currentLevel.item[this.px][this.py] = OBJ.ODEADFOUNTAIN;
      if (this.state === 'playing') {
        this.addLog('The town fountain dries up and falls silent.', 'muted');
      }
    }
  }

  fountainStatChange(how) {
    const s = this.stats;
    const names = ['str', 'int', 'wis', 'con', 'dex', 'cha'];
    const labels = ['Strength', 'Intelligence', 'Wisdom', 'Constitution', 'Dexterity', 'Charisma'];
    const roll = rnd(9);
    if (roll <= 6) {
      const key = names[roll - 1];
      if (how > 0) {
        s[key]++;
        this.addLog(`Your ${labels[roll - 1]} increased by 1!`, 'magic');
        this.emitHeal('hero', this.px, this.py, 0, { source: 'fountain', showText: false });
        this.emit('sfx', { name: 'magic' });
      } else if (s[key] > 3) {
        s[key]--;
        this.addLog(`Your ${labels[roll - 1]} decreased by 1!`, 'warn');
        this.emitPlayerDrain({ style: 'drain', source: 'fountain' });
        this.emit('sfx', { name: 'disenchant' });
      } else {
        this.addLog(`Your ${labels[roll - 1]} remained unchanged.`, 'muted');
      }
    } else if (roll === 7) {
      const amt = rnd(this.level + 1);
      if (how > 0) {
        s.hpMax += amt;
        s.hp += amt;
        this.addLog(`You gain ${amt} max HP!`, 'magic');
        this.emitHeal('hero', this.px, this.py, amt, { source: 'fountain', showText: false });
        this.emit('sfx', { name: 'magic' });
      } else {
        this.loseMaxHp(amt);
        this.addLog(`You lose ${amt} max HP!`, 'warn');
        this.emitPlayerDrain({ style: 'drain', source: 'fountain' });
        this.emit('sfx', { name: 'disenchant' });
      }
    } else if (roll === 8) {
      const amt = rnd(this.level + 1);
      if (how > 0) {
        s.spellMax += amt;
        s.spells += amt;
        this.addLog(`You gain ${amt} max Spells!`, 'magic');
        this.emitHeal('hero', this.px, this.py, 0, { source: 'fountain', showText: false });
        this.emit('sfx', { name: 'magic' });
      } else {
        this.loseMaxSpells(amt);
        this.addLog(`You lose ${amt} max Spells!`, 'warn');
        this.emitPlayerDrain({ style: 'drain', source: 'fountain' });
        this.emit('sfx', { name: 'disenchant' });
      }
    } else {
      const amt = 5 * rnd((this.level + 1) * (this.level + 1));
      if (how > 0) {
        const prevLv = s.level;
        this.addLog(`You gain ${amt} XP!`, 'magic');
        this.raiseXp(amt);
        this.emitHeal('hero', this.px, this.py, 0, { source: 'fountain', showText: false });
        if (s.level === prevLv) {
          this.emit('sfx', { name: 'magic' });
        }
      } else {
        this.addLog(`You lose ${amt} XP!`, 'warn');
        this.loseXp(amt);
        this.emitPlayerDrain({ style: 'drain', source: 'fountain' });
        this.emit('sfx', { name: 'disenchant' });
      }
    }
    this.recalc();
  }

  openChestOnFloor() {
    const arg = this.currentLevel.iarg[this.px][this.py];
    if (rnd(101) < 40) {
      const dmg = Math.min(this.stats.hp, rnd(10));
      this.addLog(`The chest explodes as you open it for ${dmg} damage!`, 'danger');
      this.lastNum = 'an exploding chest';
      this.loseHp(dmg, { customFx: true });
      if (this.state !== 'playing') {
        this.emit('chestExplosion', { x: this.px, y: this.py, dmg, noxious: false });
        this.emit('sfx', { name: 'explosion' });
        return;
      }
      const trap = rnd(10);
      if (trap === 1) { this.applyCurse('itching', rnd(1000) + 100, 'exploding chest itching powder'); this.addLog('Itching powder covers your armor!', 'warn'); }
      else if (trap === 2) { this.applyCurse('clumsiness', rnd(1600) + 200, 'exploding chest trap'); this.addLog('You lose hand-eye coordination!', 'warn'); }
      else if (trap === 3) { this.applySickness(rnd(1600) + 200, 'exploding chest noxious cloud'); this.addLog('A noxious cloud makes you sick!', 'warn'); }

      this.clearFloor();
      if (rnd(100) < 69) this.createGemNear();
      this.dropGoldNear(rnd(110 * arg + 200));
      const items = rnd(4);
      for (let i = 0; i < items; i++) this.dropSomethingNear(this.px, this.py, arg + 2);
      this.emit('chestExplosion', { x: this.px, y: this.py, dmg, noxious: trap === 3 });
      this.emit('sfx', { name: 'explosion' });
    } else {
      // Friendly twist: Ularn chests often yield loot even when opened cleanly, wait — authentic Ularn only opens on < 40 OR let's make 40-100 open safely with treasure too? Wait: in C moreobj.c line 233, if k>=40 it says "Nothing happens" (stuck lock, can retry!). Let's match C or say "The lock resists — try again."
      this.addLog('The rusty lock resists your prying. Try again or take the chest.', 'muted');
    }
  }

  rubLamp() {
    if (rnd(100) > 90) {
      this.addLog('The genie is furious at being disturbed and blasts you!', 'danger');
      this.lastNum = 'an angry genie';
      this.loseHp(Math.floor(this.stats.hp / 2) + 1, { saveable: false });
      return;
    }
    if (rnd(100) + Math.floor(this.stats.level / 2) > 75) {
      this.addLog('A shimmering magic genie rises from the lamp and offers to teach you ANY spell!', 'magic');
      this.pendingModal = 'genie';
      return;
    }
    this.addLog('Nothing happened when you rubbed the lamp.', 'muted');
    if (rnd(100) < 15) {
      this.addLog('The brass lamp vanishes in a puff of smoke!', 'warn');
      this.clearFloor();
      this.worldFlags.LAMP = 0;
    }
  }

  genieWishSpell(spellIdx) {
    if (spellIdx >= 0 && spellIdx < SPELLS.length) {
      this.spellKnown[spellIdx] = true;
      const sp = SPELLS[spellIdx];
      this.addLog(`The genie grants you the spell "${sp.code}" (${sp.name}): ${sp.desc}.`, 'magic');
      this.clearFloor();
      this.emit('sfx', { name: 'magic' });
    }
    this.pendingModal = null;
  }

  useDrugOnFloor(obj) {
    const s = this.stats;
    if (obj === OBJ.OSPEED) {
      this.addLog('Whoa! Everything around you slows to a crawl!', 'magic');
      this.timers.hasteSelf += 200 + s.level;
      this.applySickness(300 + rnd(200), 'speed');
      s.int = Math.max(3, s.int - 2); s.wis = Math.max(3, s.wis - 2);
      s.con = Math.max(3, s.con - 2); s.dex = Math.max(3, s.dex - 2); s.str = Math.max(3, s.str - 2);
    } else if (obj === OBJ.OSHROOMS) {
      this.addLog('Things start to get real spacey...', 'magic');
      this.applyCurse('hasteMonst', rnd(75) + 25, 'shrooms');
      this.applyCurse('confuse', 30 + rnd(10), 'shrooms');
      s.wis += 2; s.cha += 2;
    } else if (obj === OBJ.OACID) {
      this.addLog('Technicolor visions flood your mind!', 'magic');
      this.applyCurse('confuse', 30 + rnd(10), 'acid');
      s.wis += 2; s.int += 2;
      this.timers.awareness += 1500;
      this.applyCurse('aggravate', 1500, 'acid');
      const lv = this.currentLevel;
      for (let y = 0; y < MAXY; y++) {
        for (let x = 0; x < MAXX; x++) {
          const m = lv.mon[x][y];
          if (m) lv.hitp[x][y] = MONSTERS[m].hp;
        }
      }
    } else if (obj === OBJ.OHASH) {
      this.addLog('You feel deeply mellow...', 'magic');
      this.applyCurse('hasteMonst', rnd(75) + 25, 'hashish');
      s.int += 2; s.wis += 2;
      s.con = Math.max(3, s.con - 2); s.dex = Math.max(3, s.dex - 2);
      this.applySickness(300 + rnd(200), 'hashish');
      this.applyCurse('clumsiness', rnd(1800) + 200, 'hashish');
    } else if (obj === OBJ.OCOKE) {
      this.addLog('Pure adrenaline surges through your veins!', 'magic');
      s.dex = Math.max(3, s.dex - 2); s.con = Math.max(3, s.con - 2); s.cha += 3;
      s.str += 33; s.int += 33; s.wis += 33; s.con += 33; s.dex += 33; s.cha += 33;
      this.timers.coked += 10;
    }
    this.clearFloor();
    this.recalc();
  }

  // ==================== INVENTORY ACTIONS ====================

  useInventorySlot(idx, action) {
    const it = this.iven[idx];
    if (!it) return;

    if (action === 'wield') {
      if (it.obj === OBJ.OPOTION || it.obj === OBJ.OSCROLL) {
        this.addLog("You can't wield that!", 'warn'); return;
      }
      if (this.shield >= 0 && it.obj === OBJ.O2SWORD) {
        this.addLog('One arm is busy holding your shield!', 'warn'); return;
      }
      if (idx === this.wear || idx === this.shield) {
        this.addLog("You can't wield something you're wearing!", 'warn'); return;
      }
      this.wield = this.wield === idx ? -1 : idx;
      this.recalc();
      this.addLog(this.wield >= 0 ? `You wield ${this.itemLabel(it.obj, it.arg)}.` : 'You unwield your weapon.', 'info');
      this.emit('sfx', { name: 'equip' });
      this.finishTurn();
    } else if (action === 'wear') {
      if (it.obj === OBJ.OSHIELD) {
        if (this.shield === idx) { this.shield = -1; this.addLog('You remove your shield.', 'info'); }
        else if (this.wield >= 0 && this.iven[this.wield]?.obj === OBJ.O2SWORD) {
          this.addLog('Your hands are busy with a two-handed sword!', 'warn'); return;
        } else {
          if (this.wield === idx) this.wield = -1;
          this.shield = idx;
          this.addLog(`You equip ${this.itemLabel(it.obj, it.arg)}.`, 'info');
        }
      } else if (ARMOR_IDS.has(it.obj)) {
        if (this.wear === idx) { this.wear = -1; this.addLog('You take off your armor.', 'info'); }
        else {
          if (this.wield === idx) this.wield = -1;
          this.wear = idx;
          this.addLog(`You put on ${this.itemLabel(it.obj, it.arg)}.`, 'info');
        }
      } else {
        this.addLog("You can't wear that!", 'warn'); return;
      }
      this.recalc();
      this.emit('sfx', { name: 'equip' });
      this.finishTurn();
    } else if (action === 'quaff') {
      if (it.obj !== OBJ.OPOTION) return;
      if (this.timers.timeStop > 0) {
        this.addLog('Nothing happens while time is stopped.', 'muted');
        return;
      }
      const arg = it.arg;
      this.iven[idx] = null;
      this.quaffPotion(arg);
      this.finishTurn();
    } else if (action === 'read') {
      if (this.timers.blind > 0) { this.addLog("You can't read while blind!", 'warn'); return; }
      if (this.timers.timeStop > 0) {
        this.addLog('Nothing happens while time is stopped.', 'muted');
        return;
      }
      if (it.obj === OBJ.OSCROLL) {
        const arg = it.arg;
        this.iven[idx] = null;
        this.readScroll(arg, idx);
        if (!this.pendingDirection?.isScrollRay) {
          this.finishTurn();
        }
      } else if (it.obj === OBJ.OBOOK) {
        const arg = it.arg;
        this.iven[idx] = null;
        this.readBook(arg);
        this.finishTurn();
      }
    } else if (action === 'eat') {
      if (it.obj !== OBJ.OCOOKIE) return;
      if (this.timers.timeStop > 0) {
        this.addLog('Nothing happens while time is stopped.', 'muted');
        return;
      }
      this.iven[idx] = null;
      this.eatCookieDirect();
      this.finishTurn();
    } else if (action === 'drop') {
      this.dropInventorySlot(idx);
    }
  }

  dropInventorySlot(idx, { endTurn = true } = {}) {
    const it = this.iven[idx];
    if (!it) return false;
    if (endTurn && this.timers.timeStop > 0) {
      this.addLog('Nothing happens while time is stopped.', 'muted');
      return false;
    }
    const lv = this.currentLevel;
    const isPit = lv.item[this.px][this.py] === OBJ.OPIT;
    if (lv.item[this.px][this.py] !== 0 && !isPit) {
      this.addLog("There's something on the floor here already.", 'warn');
      return false;
    }
    if (this.wield === idx) this.wield = -1;
    if (this.wear === idx) this.wear = -1;
    if (this.shield === idx) this.shield = -1;
    this.removeItemEffects(it.obj, it.arg);
    if (!isPit) {
      lv.item[this.px][this.py] = it.obj;
      lv.iarg[this.px][this.py] = it.arg;
    } else {
      this.addLog('It disappears down the pit.', 'muted');
    }
    this.addLog(`You drop ${this.itemLabel(it.obj, it.arg)}.`, 'info');
    this.iven[idx] = null;
    this.recalc();
    if (endTurn) this.finishTurn();
    return true;
  }

  advanceIncapacitatedTurns(turns) {
    for (let i = 0; i < turns && this.state === 'playing'; i++) {
      if (this.timers.hasteMonst > 0) this.moveMonsters();
      if (this.state !== 'playing') break;
      this.moveMonsters();
      if (this.state !== 'playing') break;
      this.regen();
      if (this.state !== 'playing') break;
      if (this.timers.timeStop <= 0 && this.level > 0 && --this.rmst <= 0) {
        this.rmst = Math.max(20, 120 - (this.level << 2));
        const spawnedId = makeMonst(this.level, this.genocided);
        const pos = fillMonst(this.currentLevel, spawnedId, this.px, this.py);
        if (pos) this.emitMonsterAppear(pos.x, pos.y, spawnedId, { source: 'spawn' });
      }
    }
  }

  // ==================== POTIONS, SCROLLS, BOOKS, COOKIES ====================

  quaffPotion(pot) {
    if (pot < 0 || pot >= POTIONS.length) return;
    this.potionKnown[pot] = true;
    const s = this.stats;
    this.addLog(`You drink a potion of ${POTIONS[pot]}.`, 'magic');
    this.emit('sfx', { name: 'potion' });

    switch (pot) {
      case 0: // sleep
        this.addLog('You fall asleep briefly as monsters close in...', 'danger');
        this.advanceIncapacitatedTurns(Math.max(0, rnd(11) - (s.con >> 2) + 1));
        break;
      case 1: { // healing
        const before = s.hp;
        if (s.hp === s.hpMax) { s.hpMax++; s.hp++; }
        else s.hp = Math.min(s.hpMax, s.hp + rnd(20) + 20 + s.level);
        this.addLog('You feel much better!', 'heal');
        this.emitHeal('hero', this.px, this.py, s.hp - before, { source: 'potion' });
        break;
      }
      case 2: // raise level
        this.addLog('You feel much more skillful!', 'magic');
        this.raiseLevel();
        s.hpMax++; s.hp++;
        break;
      case 3: { // increase ability
        const keys = ['str', 'int', 'wis', 'con', 'dex', 'cha'];
        s[keys[rund(6)]]++;
        this.addLog('A surge of vitality strengthens one of your attributes!', 'magic');
        break;
      }
      case 4: s.wis += rnd(2); this.addLog('You feel wiser!', 'magic'); break;
      case 5: s.str = s.str < 12 ? 12 : s.str + 1; this.addLog('Wow! You feel strong!', 'magic'); break;
      case 6: s.cha++; this.addLog('You feel charismatic!', 'magic'); break;
      case 7: s.str = Math.max(3, s.str - 1); this.addLog('You feel dizzy and weaker!', 'warn'); break;
      case 8: s.int++; this.addLog('You feel clever!', 'magic'); break;
      case 9: this.detectOnMap((it) => it === OBJ.OGOLDPILE || it === OBJ.OMAXGOLD || it === OBJ.ODGOLD || it === OBJ.OKGOLD); this.addLog('Gold glimmers across the level!', 'magic'); break;
      case 10: this.detectOnMap((_it, m) => m > 0); this.addLog('You sense every monster on this floor!', 'magic'); break;
      case 11: // forgetfulness
        for (let y = 0; y < MAXY; y++) for (let x = 0; x < MAXX; x++) this.currentLevel.know[x][y] = 0;
        this.revealAround(this.px, this.py);
        this.addLog('You stagger and forget the layout of this floor!', 'warn');
        break;
      case 12: this.addLog('It tastes like ordinary water.', 'muted'); break;
      case 13: this.applyCurse('blind', 500, 'potion of blindness'); this.addLog('A dark veil blinds your eyes!', 'danger'); break;
      case 14: this.applyCurse('confuse', 20 + rnd(9), 'potion of confusion'); this.addLog('Your head spins in confusion!', 'warn'); break;
      case 15:
        if (this.timers.hero === 0) { s.str += 11; s.int += 11; s.wis += 11; s.con += 11; s.dex += 11; s.cha += 11; }
        this.timers.hero += 250;
        this.addLog('WOW! You feel heroic!', 'magic');
        break;
      case 16: s.con++; this.addLog('You feel sturdier!', 'magic'); break;
      case 17:
        if (this.timers.giantStr === 0) s.strExtra += 21;
        this.timers.giantStr += 700;
        this.addLog('Incredible bulging muscles surge within you!', 'magic');
        break;
      case 18: this.timers.fireResist += 1000; this.addLog('A protective chill shields you from fire!', 'magic'); break;
      case 19:
        this.detectOnMap((it) => GEM_IDS.has(it) || it === OBJ.OGOLDPILE || it === OBJ.OMAXGOLD || it === OBJ.OLARNEYE);
        this.addLog('Treasures shimmer across the map!', 'magic');
        break;
      case 20: {
        const before = s.hp;
        s.hp = s.hpMax;
        this.removeCurses();
        this.addLog('Instant healing restores you completely!', 'heal');
        this.emitHeal('hero', this.px, this.py, s.hp - before, { source: 'potion' });
        break;
      }
      case 21: this.addLog("You don't seem affected... (Save this for your daughter at home!)", 'warn'); break;
      case 22: this.applySickness(200 + rnd(200), 'poison potion'); this.addLog('Poison courses through your veins!', 'danger'); break;
      case 23: this.timers.seeInvis += rnd(1000) + 400; this.addLog('Your vision sharpens to pierce invisibility!', 'magic'); break;
    }
    this.recalc();
  }

  detectOnMap(pred) {
    const lv = this.currentLevel;
    for (let y = 0; y < MAXY; y++) {
      for (let x = 0; x < MAXX; x++) {
        if (pred(lv.item[x][y], lv.mon[x][y])) lv.know[x][y] = 1;
      }
    }
  }

  readScroll(typ, scrollSlotIdx = undefined) {
    if (typ < 0 || typ >= SCROLLS.length) return;
    this.scrollKnown[typ] = true;
    this.addLog(`You read a scroll of ${SCROLLS[typ]}.`, 'magic');
    this.emit('sfx', { name: 'magic' });

    switch (typ) {
      case 0: this.enchantArmor(false); break;
      case 1: this.enchantWeapon(false); break;
      case 2: // enlightenment
        for (let y = Math.max(0, this.py - 7); y < Math.min(MAXY, this.py + 7); y++)
          for (let x = Math.max(0, this.px - 25); x < Math.min(MAXX, this.px + 25); x++)
            this.currentLevel.know[x][y] = 1;
        break;
      case 3: this.addLog('The parchment is blank.', 'muted'); break;
      case 4: this.createMonsterNear(makeMonst(this.level + 1, this.genocided), 'scroll'); break;
      case 5: this.dropSomethingNear(this.px, this.py, this.level); break;
      case 6: this.applyCurse('aggravate', 800, 'scroll of aggravate monster'); this.addLog('Monsters stir angrily across the floor!', 'warn'); break;
      case 7: { // time warp
        let delta = Math.trunc((rnd(1000) - 850) / 100);
        if (delta === 0) delta = 1;
        this.gtime = Math.max(0, this.gtime + delta * 100);
        this.addLog(`You warp ${delta < 0 ? 'backward' : 'forward'} in time by ${Math.abs(delta)} mobul(s)!`, 'magic');
        this.adjustTime(delta * 100);
        break;
      }
      case 8: this.teleportPlayer(false); break;
      case 9: this.timers.awareness += 1800; break;
      case 10: this.applyCurse('hasteMonst', rnd(55) + 12, 'scroll of haste monster'); this.addLog('Monsters accelerate!', 'warn'); break;
      case 11:
        for (let y = 0; y < MAXY; y++) for (let x = 0; x < MAXX; x++) {
          const m = this.currentLevel.mon[x][y];
          if (m) {
            const maxHp = MONSTERS[m].hp;
            const before = this.currentLevel.hitp[x][y];
            this.currentLevel.hitp[x][y] = maxHp;
            if (before < maxHp) {
              this.emitHeal('monster', x, y, maxHp - before, { source: 'scroll', monId: m });
            }
          }
        }
        this.addLog('You feel uneasy as dungeon monsters heal.', 'warn');
        break;
      case 12: this.timers.spiritPro += 300 + rnd(200); break;
      case 13: this.timers.undeadPro += 300 + rnd(200); break;
      case 14: this.timers.stealth += 250 + rnd(250); break;
      case 15:
        for (let y = 0; y < MAXY; y++) for (let x = 0; x < MAXX; x++) this.currentLevel.know[x][y] = 1;
        this.addLog('The entire floor map is revealed!', 'magic');
        break;
      case 16: this.timers.holdMonst += 30; break;
      case 17: // gem perfection
        for (const it of this.iven) {
          if (it && GEM_IDS.has(it.obj)) it.arg = Math.min(2550, it.arg * 2);
        }
        this.addLog('Your carried gemstones shine with double brilliance!', 'loot');
        break;
      case 18:
        for (const k of EXTEND_KEYS) this.timers[k] = Math.min(99999, this.timers[k] * 2);
        this.addLog('Your active spell buffs double in duration!', 'magic');
        break;
      case 19:
        for (const it of this.iven) {
          if (!it) continue;
          if (it.obj === OBJ.OPOTION) this.potionKnown[it.arg] = true;
          if (it.obj === OBJ.OSCROLL) this.scrollKnown[it.arg] = true;
        }
        this.addLog('All scrolls and potions in your pack are identified!', 'magic');
        break;
      case 20: this.removeCurses(); this.addLog('A warm glow purges all curses.', 'heal'); break;
      case 21: this.annihilateNearby(); break;
      case 22: // pulverize -> aim ray
        this.pendingDirection = { spellIdx: 22, code: 'pulv', name: 'Pulverization', isScrollRay: true, scrollSlotIdx };
        this.addLog('Choose a direction for the pulverization ray!', 'magic');
        break;
      case 23:
        this.stats.lifeProt++;
        this.addLog('A golden shield of Life Protection guards your soul!', 'magic');
        this.emit('spellCast', { code: 'lifeProt', name: 'Life Protection', color: '#facc15', fromX: this.px, fromY: this.py });
        break;
    }
    this.recalc();
  }

  readBook(arg) {
    let idx;
    if (arg <= 3) idx = rund(SPLEV[Math.max(0, arg)] || 1);
    else {
      const a = Math.min(20, arg);
      idx = rnd(Math.max(1, SPLEV[a] - 9)) + 9;
    }
    idx = Math.max(0, Math.min(SPELLS.length - 1, idx));
    this.spellKnown[idx] = true;
    const sp = SPELLS[idx];
    this.addLog(`You learn spell "${sp.code}" (${sp.name}): ${sp.desc}.`, 'magic');
    this.emit('sfx', { name: 'magic' });
    if (rnd(10) === 4) {
      this.stats.int++;
      this.addLog('You feel clever! (+1 INT)', 'magic');
    }
  }

  eatCookieDirect() {
    this.addLog('The fortune cookie was delicious!', 'info');
    if (this.timers.blind <= 0 && FORTUNES.length > 0) {
      const f = FORTUNES[rund(FORTUNES.length)];
      this.addLog(`Fortune paper reads: "${f}"`, 'loot');
    }
  }

  removeCurses() {
    for (const k of CURSE_KEYS) {
      if (this.timers[k] > 0) this.timers[k] = 1;
    }
  }

  enchantArmor(fromAltar) {
    if (this.wear < 0 && this.shield < 0) {
      this.addLog('You feel a sense of loss (no armor equipped).', 'muted');
      return;
    }
    let slot = rnd(100) < 50 ? this.shield : this.wear;
    if (slot < 0) slot = this.wear >= 0 ? this.wear : this.shield;
    const it = this.iven[slot];
    it.arg++;
    if (it.arg >= 10) {
      if (fromAltar) { it.arg--; this.addLog(`Your ${OBJECT_NAMES[it.obj]} glows briefly.`, 'magic'); return; }
      if (rnd(10) <= 9) {
        this.addLog(`Your ${OBJECT_NAMES[it.obj]} vibrates violently and crumbles to dust!`, 'danger');
        this.iven[slot] = null;
        if (this.wear === slot) this.wear = -1;
        if (this.shield === slot) this.shield = -1;
        this.recalc();
        return;
      }
    }
    this.addLog(`Your ${OBJECT_NAMES[it.obj]} glows brightly (+${it.arg})!`, 'magic');
    this.recalc();
  }

  enchantWeapon(fromAltar) {
    if (this.wield < 0 || !this.iven[this.wield]) {
      this.addLog('You feel depressed (no weapon wielded).', 'muted');
      return;
    }
    const it = this.iven[this.wield];
    it.arg++;
    if (it.arg >= 10 && rnd(10) <= 9) {
      if (fromAltar) { it.arg--; this.addLog('Your weapon glows faintly.', 'magic'); return; }
      this.addLog(`Your ${OBJECT_NAMES[it.obj]} shatters from over-enchantment!`, 'danger');
      this.removeItemEffects(it.obj, it.arg - 1);
      this.iven[this.wield] = null;
      this.wield = -1;
      this.recalc();
      return;
    }
    this.adjustStatRing(it.obj, 1);
    this.addLog(`Your ${OBJECT_NAMES[it.obj]} glows with power (+${it.arg})!`, 'magic');
    this.recalc();
  }

  // ==================== SPELLS ====================

  beginCastSpell(spellIdx) {
    if (this.state !== 'playing' || this.pendingModal) return false;
    if (spellIdx < 0 || spellIdx >= SPELLS.length) return false;
    if (!this.spellKnown[spellIdx]) {
      this.addLog("You don't know that spell!", 'warn');
      return false;
    }
    if (this.stats.spells <= 0) {
      this.addLog("You don't have any spell points left!", 'warn');
      return false;
    }
    const sp = SPELLS[spellIdx];
    if (sp.target === 'dir' || sp.target === 'missile') {
      this.pendingDirection = { spellIdx, code: sp.code, name: sp.name };
      this.addLog(`Aim ${sp.name}: press a direction key or click an adjacent tile (Esc to cancel).`, 'magic');
      return true;
    }
    this.executeSpell(spellIdx, 0);
    return true;
  }

  castSpellByCode(code) {
    const clean = (code || '').trim().toLowerCase();
    const idx = SPELLS.findIndex((s) => s.code === clean);
    if (idx < 0) {
      this.addLog(`Unknown spell code "${clean}".`, 'warn');
      return false;
    }
    return this.beginCastSpell(idx);
  }

  castSpellInDirection(dir) {
    if (!this.pendingDirection) return;
    const req = this.pendingDirection;
    this.pendingDirection = null;
    if (req.isScrollRay) {
      this.fireMissile(22, 150, 'The pulverization ray blasts', dir, '#f43f5e');
      this.finishTurn();
      return;
    }
    this.executeSpell(req.spellIdx, dir);
  }

  cancelAim() {
    if (this.pendingDirection) {
      const req = this.pendingDirection;
      this.pendingDirection = null;
      if (req.isScrollRay && req.scrollSlotIdx !== undefined && this.iven[req.scrollSlotIdx] === null) {
        this.iven[req.scrollSlotIdx] = { obj: OBJ.OSCROLL, arg: 22 };
      }
      this.addLog('Spell targeting cancelled.', 'muted');
    }
  }

  emitSpellFizzle(x, y, { dx = 0, dy = 0, fromX = this.px, fromY = this.py, color = '#a855f7', reason = 'fizzle', replaceSpellSfx = false } = {}) {
    if (replaceSpellSfx) {
      for (let i = this.events.length - 1; i >= 0; i--) {
        if (this.events[i].type === 'sfx' && this.events[i].name === 'spell') {
          this.events.splice(i, 1);
          break;
        }
      }
    }
    this.emit('spellFizzle', { x, y, dx, dy, fromX, fromY, color, reason });
    this.emit('sfx', { name: 'fizzle' });
  }

  executeSpell(x, dir) {
    const sp = SPELLS[x];
    const hadSp = this.stats.spells > 0;
    this.stats.spells = Math.max(0, this.stats.spells - 1);
    const s = this.stats;
    const [dx, dy] = DIR_OFF[dir] || [0, 0];
    const spColor = sp.color || '#a855f7';
    const tx = Math.max(0, Math.min(MAXX - 1, this.px + dx));
    const ty = Math.max(0, Math.min(MAXY - 1, this.py + dy));

    if (this.timers.timeStop > 0) {
      this.addLog("It didn't seem to work while time is stopped.", 'muted');
      this.emitSpellFizzle(this.px, this.py, { dx, dy, color: spColor, reason: 'timeStop' });
      this.regen();
      return;
    }
    if (rnd(23) === 7 || rnd(18) > s.int) {
      this.addLog(`Your ${sp.name} spell fizzles!`, 'warn');
      this.emitSpellFizzle(this.px, this.py, { dx, dy, color: spColor, reason: 'fizzle' });
      this.finishTurn();
      return;
    }
    const clev = s.level;
    if (clev * 3 + 2 < x) {
      this.addLog(`Nothing happens. You seem too inexperienced for ${sp.name}.`, 'warn');
      this.emitSpellFizzle(this.px, this.py, { dx, dy, color: spColor, reason: 'inexperienced' });
      this.finishTurn();
      return;
    }

    if (x !== 34) {
      this.emit('sfx', { name: 'spell' });
      this.emit('spellCast', { code: sp.code, name: sp.name, color: sp.color || '#a855f7', fromX: this.px, fromY: this.py });
    }

    switch (x) {
      case 0: // pro
        if (this.timers.protection === 0) s.moreDefenses += 2;
        this.timers.protection += 250;
        this.addLog('A shimmering protection field wraps around you (+2 AC).', 'magic');
        break;
      case 1: // mle
        this.fireMissile(x, rnd((clev + 1) << 1) + clev + 3, 'Your magic missile strikes', dir, '#60a5fa');
        break;
      case 2: // dex
        if (this.timers.dexCount === 0) s.dex += 3;
        this.timers.dexCount += 400;
        this.addLog('Your reflexes sharpen (+3 DEX).', 'magic');
        break;
      case 3: { // sle
        const hits = rnd(3) + 1;
        this.directSpell(x, this.fullHit(hits), `While it slept, you smashed it ${hits} times!`, dir, { style: 'sleep' });
        break;
      }
      case 4: // chm
        this.timers.charm += s.cha << 1;
        this.addLog('You radiate an irresistible aura of charm!', 'magic');
        break;
      case 5: // ssp
        this.fireMissile(x, rnd(10) + 15 + clev, 'Your sonic spear blasts', dir, '#e879f9', { style: 'sonic' });
        break;
      case 6: { // web
        const hits = rnd(3) + 2;
        this.directSpell(x, this.fullHit(hits), `Entangled in webs, you struck it ${hits} times!`, dir, { style: 'web' });
        break;
      }
      case 7: // str
        if (this.timers.strCount === 0) s.strExtra += 3;
        this.timers.strCount += 150 + rnd(100);
        this.addLog('Your muscles surge with arcane might (+3 STR).', 'magic');
        break;
      case 8: { // enl
        const lv = this.currentLevel;
        for (let y = Math.max(0, this.py - 5); y <= Math.min(MAXY - 1, this.py + 5); y++)
          for (let x0 = Math.max(0, this.px - 15); x0 <= Math.min(MAXX - 1, this.px + 15); x0++)
            lv.know[x0][y] = 1;
        this.addLog('Enlightenment illuminates the caverns around you!', 'magic');
        break;
      }
      case 9: { // hel
        const before = s.hp;
        s.hp = Math.min(s.hpMax, s.hp + 20 + (clev << 1));
        this.addLog('Warm healing light knits your wounds.', 'heal');
        this.emitHeal('hero', this.px, this.py, s.hp - before, { source: 'spell' });
        break;
      }
      case 10: // cbl
        this.timers.blind = 0;
        this.curseSources.blind = null;
        this.addLog('Your sight is restored!', 'heal');
        break;
      case 11: // cre
        this.createMonsterNear(Math.min(MON_ID.DEMONPRINCE, makeMonst(this.level + 1, this.genocided) + 8), 'spell');
        this.addLog('A monster is conjured beside you!', 'warn');
        break;
      case 12: // pha
        if (rnd(11) + 7 <= s.wis) this.directSpell(x, rnd(20) + 20 + clev, 'The monster believes your deadly illusions!', dir, { style: 'phantasm' });
        else {
          this.addLog("It didn't believe your illusions!", 'muted');
          this.emitSpellFizzle(tx, ty, { color: spColor, reason: 'dud', replaceSpellSfx: true });
        }
        break;
      case 13: { // inv
        let bonus = 0;
        for (const it of this.iven) if (it && it.obj === OBJ.OAMULET) bonus += 1 + it.arg;
        this.timers.invis += (bonus << 7) + 12;
        this.addLog('You fade from sight!', 'magic');
        for (let i = this.events.length - 1; i >= 0; i--) {
          if (this.events[i].type === 'sfx' && this.events[i].name === 'spell') {
            this.events.splice(i, 1);
            break;
          }
        }
        this.emit('sfx', { name: 'invis' });
        break;
      }
      case 14: // bal
        this.fireMissile(x, rnd(25 + clev) + 25 + clev, 'Your fireball scorches', dir, '#f97316', { style: 'fireball' });
        break;
      case 15: // cld
        this.fireMissile(x, rnd(25) + 20 + clev, 'Your cone of cold freezes', dir, '#38bdf8', { style: 'frost' });
        break;
      case 16: // ply
        this.polymorphDir(dir);
        break;
      case 17: // can
        this.timers.cancellation += 5 + clev;
        this.addLog('Anti-magic cancellation shrouds you!', 'magic');
        break;
      case 18: // has
        this.timers.hasteSelf += 7 + clev;
        this.addLog('You accelerate with blinding speed!', 'magic');
        break;
      case 19: // ckl
        this.omniSpell(x, 30 + rnd(10), 'gasps in your poison cloud!', '#84cc16', { style: 'cloudkill' });
        break;
      case 20: // vpr
        this.vaporizeRock();
        break;
      case 21: // dry
        this.directSpell(x, 100 + clev, 'The creature shrivels from intense dehydration!', dir, { style: 'dehydrate' });
        break;
      case 22: // lit
        this.fireMissile(x, rnd(25) + 20 + (clev << 1), 'A crackling lightning bolt strikes', dir, '#fde047', { style: 'lightning' });
        break;
      case 23: { // drl
        const cost = Math.min(s.hp - 1, Math.floor(s.hpMax / 2));
        if (this.timers.confuse <= 0 && DIR_OFF[dir]) {
          const [dx, dy] = DIR_OFF[dir];
          const tx = Math.max(0, Math.min(MAXX - 1, this.px + dx));
          const ty = Math.max(0, Math.min(MAXY - 1, this.py + dy));
          if (tx !== this.px || ty !== this.py) {
            if (this.currentLevel.item[tx][ty] !== OBJ.OMIRROR) {
              this.emit('projectile', {
                path: [{ x: this.px, y: this.py }, { x: tx, y: ty }],
                color: '#a855f7',
              });
            }
          }
        }
        this.directSpell(x, cost * 2, 'Dark energy tears life from your foe!', dir);
        if (this.state === 'playing' && cost > 0) {
          const actualCost = Math.min(s.hp - 1, cost);
          if (actualCost > 0) {
            this.emit('playerDebuff', {
              x: this.px,
              y: this.py,
              color: '#a855f7',
              label: `-${actualCost} HP`,
            });
            this.emit('sfx', { name: 'hurt' });
            this.loseHp(actualCost, { customFx: true });
          }
        }
        break;
      }
      case 24: // glo
        if (this.timers.globe === 0) s.moreDefenses += 10;
        this.timers.globe += 200;
        this.loseInt();
        this.addLog('A Globe of Invulnerability surrounds you (+10 AC)!', 'magic');
        break;
      case 25: // flo
        this.omniSpell(x, 32 + clev, 'struggles for air in your flood!', '#0ea5e9', { style: 'flood' });
        break;
      case 26: // fgr
        if (rnd(151) === 63) { this.die('stopped their own heart with Finger of Death'); return; }
        if (s.wis > rnd(10) + 10) this.directSpell(x, 2000, 'Its heart stops instantly!', dir, { style: 'death' });
        else {
          this.addLog("Finger of Death didn't work.", 'muted');
          this.emitSpellFizzle(tx, ty, { color: spColor, reason: 'dud', replaceSpellSfx: true });
        }
        break;
      case 27: // sca
        this.timers.scareMonst += rnd(10) + clev;
        if (this.hasItem(OBJ.OHANDofFEAR)) this.timers.scareMonst *= 3;
        this.addLog('Dread radiates from you — monsters flee in terror!', 'magic');
        for (let i = this.events.length - 1; i >= 0; i--) {
          if (this.events[i].type === 'sfx' && this.events[i].name === 'spell') {
            this.events.splice(i, 1);
            break;
          }
        }
        this.emit('sfx', { name: 'scare' });
        break;
      case 28: // hld
        this.timers.holdMonst += rnd(10) + clev;
        this.addLog('Monsters freeze in their tracks!', 'magic');
        for (let i = this.events.length - 1; i >= 0; i--) {
          if (this.events[i].type === 'sfx' && this.events[i].name === 'spell') {
            this.events.splice(i, 1);
            break;
          }
        }
        this.emit('sfx', { name: 'hold' });
        break;
      case 29: // stp
        this.timers.timeStop += rnd(20) + (clev << 1);
        this.addLog('Time itself grinds to a halt!', 'magic');
        for (let i = this.events.length - 1; i >= 0; i--) {
          if (this.events[i].type === 'sfx' && this.events[i].name === 'spell') {
            this.events.splice(i, 1);
            break;
          }
        }
        this.emit('sfx', { name: 'timeStop' });
        break;
      case 30: // tel
        this.teleportMonsterDir(dir);
        break;
      case 31: // mfi
        this.omniSpell(x, 35 + rnd(10) + clev, 'cringes in your curtain of magic fire!', '#ef4444', { style: 'magicfire' });
        break;
      case 32: // mkw
        this.makeWallDir(dir);
        break;
      case 33: // sph
        if (rnd(23) === 5 && !this.wizard) { this.die('enveloped by their own Sphere of Annihilation'); return; }
        this.loseInt();
        this.spawnSphere(dir, rnd(20) + 11);
        break;
      case 34: // gen
        this._pendingGenocideSp = hadSp ? 1 : 0;
        this.pendingModal = 'genocide';
        return;
      case 35: // sum
        if (rnd(100) > 30) this.directSpell(x, 150, 'A summoned demon tears into your foe!', dir, { style: 'demon' });
        else if (rnd(100) > 15) {
          this.addLog('Nothing seems to happen.', 'muted');
          this.emitSpellFizzle(tx, ty, { color: sp.color || '#f97316', reason: 'dud', replaceSpellSfx: true });
        }
        else {
          const dmg = rnd(40) + 30;
          const [dx, dy] = DIR_OFF[dir] || DIR_OFF[this.facing] || [1, 0];
          const fx = Math.max(0, Math.min(MAXX - 1, this.px + dx));
          const fy = Math.max(0, Math.min(MAXY - 1, this.py + dy));
          this.addLog(`The summoned demon turns on you for ${dmg} damage and vanishes!`, 'danger');
          this.lastNum = 'a treacherous summoned demon';
          this.emit('monsterBreath', {
            fromX: fx, fromY: fy, toX: this.px, toY: this.py,
            element: 'fire', heavy: true, dmg, resisted: false,
            noLunge: true, monName: 'summoned demon',
          });
          this.emit('sfx', { name: 'fire' });
          this.loseHp(dmg, { customFx: true });
        }
        break;
      case 36: // wtw
        this.timers.wtw += rnd(10) + 5;
        this.addLog('Stone walls turn ethereal — you can walk through walls!', 'magic');
        break;
      case 37: // alt
        this.loseInt();
        if (!this.wizard) this.spellKnown[37] = false;
        this.levels[this.level] = generateLevel(this.level, this.worldFlags, this.difficulty, this.genocided, this.wizard);
        this.positionPlayer();
        this.revealAround(this.px, this.py);
        this.addLog('Reality warps and reshapes the entire dungeon floor!', 'magic');
        break;
      case 38: // per
        this.adjustTime(-99999);
        this.spellKnown[38] = false;
        this.loseInt();
        this.addLog('Your active magical enhancements become permanent!', 'magic');
        break;
    }
    this.recalc();
    this.finishTurn();
  }

  loseInt() {
    if (this.stats.int > 3) this.stats.int--;
  }

  directSpell(spIdx, dmg, msg, dir, { style = null } = {}) {
    const color = SPELLS[spIdx]?.color || '#a855f7';
    if (this.timers.confuse > 0) {
      this.addLog("You can't aim while confused!", 'warn');
      this.emitSpellFizzle(this.px, this.py, { color, reason: 'confused', replaceSpellSfx: true });
      return;
    }
    const [dx, dy] = DIR_OFF[dir];
    const tx = Math.max(0, Math.min(MAXX - 1, this.px + dx));
    const ty = Math.max(0, Math.min(MAXY - 1, this.py + dy));
    const lv = this.currentLevel;

    const emitDirectStyleFx = (fromX, fromY, toX, toY, reflected) => {
      if (!style) return;
      const customSfx = style === 'web'
        ? 'web'
        : style === 'sleep'
          ? 'sleep'
          : style === 'death'
            ? 'deathRay'
            : style === 'dehydrate'
              ? 'dehydrate'
              : style === 'phantasm'
                ? 'phantasm'
                : style === 'demon'
                  ? 'demonSlash'
                  : null;
      if (customSfx) {
        for (let i = this.events.length - 1; i >= 0; i--) {
          if (this.events[i].type === 'sfx' && this.events[i].name === 'spell') {
            this.events.splice(i, 1);
            break;
          }
        }
        this.emit('sfx', { name: customSfx });
      }
      this.emit('directSpellFx', { style, fromX, fromY, x: toX, y: toY, color, reflected });
    };

    if (lv.item[tx][ty] === OBJ.OMIRROR) {
      this.emit('projectile', {
        path: [{ x: this.px, y: this.py }, { x: tx, y: ty }, { x: this.px, y: this.py }],
        color,
      });
      this.addLog('The mirror reflects your spell straight back at you!', 'danger');
      emitDirectStyleFx(tx, ty, this.px, this.py, true);
      if (spIdx === 3 || spIdx === 6) {
        this.advanceIncapacitatedTurns(rnd(3) + 2);
      } else {
        this.lastNum = 'a reflected spell';
        this.loseHp(Math.min(this.stats.hp, dmg));
      }
      return;
    }
    const m = lv.mon[tx][ty];
    if (!m) {
      this.addLog("There wasn't anything there!", 'muted');
      this.emitSpellFizzle(tx, ty, { color, reason: 'noTarget', replaceSpellSfx: true });
      return;
    }
    this.addLog(`${msg} (${MONSTERS[m].name})`, 'magic');
    emitDirectStyleFx(this.px, this.py, tx, ty, false);
    this.applySpellHit(tx, ty, dmg, {
      fromX: this.px,
      fromY: this.py,
      color,
      emitKillSfx: true,
    });
  }

  fireMissile(spIdx, dmg, prefix, dir, color, { style = null } = {}) {
    if (this.timers.confuse > 0) {
      this.addLog("You can't aim while confused!", 'warn');
      this.emitSpellFizzle(this.px, this.py, { color: color || SPELLS[spIdx]?.color || '#a855f7', reason: 'confused', replaceSpellSfx: true });
      return;
    }
    let [dx, dy] = DIR_OFF[dir];
    let x = this.px;
    let y = this.py;
    const lv = this.currentLevel;
    const path = [{ x, y }];

    let power = dmg;
    let steps = 0;
    let anyKilled = false;
    const shatteredTiles = [];
    while (power > 0 && steps++ < 200) {
      x += dx;
      y += dy;
      if (x < 0 || x >= MAXX || y < 0 || y >= MAXY) break;
      path.push({ x, y });
      if (x === this.px && y === this.py) {
        this.addLog('Your own reflected magic hits you!', 'danger');
        this.lastNum = 'your own reflected spell';
        this.loseHp(power);
        break;
      }
      const m = lv.mon[x][y];
      if (m) {
        if (m === MON_ID.LUCIFER || (m >= MON_ID.DEMONLORD && rnd(100) < 10)) {
          dx = -dx; dy = -dy;
          this.addLog(`The ${MONSTERS[m].name} reflects your puny missile!`, 'danger');
          power -= 3 + (this.difficulty >> 1);
          continue;
        }
        this.addLog(`${prefix} the ${MONSTERS[m].name}!`, 'magic');
        const { absorbed, killed } = this.applySpellHit(x, y, power, {
          fromX: this.px,
          fromY: this.py,
          color: color || SPELLS[spIdx]?.color || '#fde047',
          emitKillSfx: false,
        });
        if (killed) anyKilled = true;
        power -= absorbed;
        x -= dx; y -= dy;
      } else {
        const it = lv.item[x][y];
        if (it === OBJ.OWALL) {
          if (power >= 50 + this.difficulty && this.level < VBOTTOM - 2 && x > 0 && x < MAXX - 1 && y > 0 && y < MAXY - 1) {
            lv.item[x][y] = 0;
            shatteredTiles.push({ x, y, kind: 'wall' });
            this.addLog('The blast shatters the stone wall!', 'magic');
          }
          break;
        } else if (it === OBJ.OCLOSEDDOOR) {
          if (power >= 40) {
            lv.item[x][y] = 0;
            shatteredTiles.push({ x, y, kind: 'door' });
            this.addLog('The door is blasted to splinters!', 'magic');
          }
          break;
        } else if (it === OBJ.OTHRONE) {
          if (power > 33) {
            lv.item[x][y] = OBJ.OTHRONE2;
            shatteredTiles.push({ x, y, kind: 'throne' });
            this.createMonsterNear(MON_ID.GNOMEKING, 'throne');
            this.addLog('Your blast shatters the throne, angering the Gnome King!', 'danger');
          }
          break;
        } else if (it === OBJ.OSTATUE) {
          if (power > 44 && !(this.difficulty > 3 && rnd(60) < 30)) {
            lv.item[x][y] = OBJ.OBOOK;
            lv.iarg[x][y] = this.level;
            shatteredTiles.push({ x, y, kind: 'statue' });
            this.addLog('The Himmel statue crumbles, revealing a spellbook!', 'loot');
          }
          break;
        } else if (it === OBJ.OMIRROR) {
          dx = -dx; dy = -dy;
          this.addLog('The beam ricochets off a mirror!', 'warn');
        }
      }
      power -= 3 + (this.difficulty >> 1);
    }
    const customSfx = style === 'lightning'
      ? 'lightning'
      : style === 'fireball'
        ? 'fire'
        : style === 'frost'
          ? 'frost'
          : style === 'sonic'
            ? 'sonic'
            : null;
    if (customSfx) {
      for (let i = this.events.length - 1; i >= 0; i--) {
        if (this.events[i].type === 'sfx' && this.events[i].name === 'spell') {
          this.events.splice(i, 1);
          break;
        }
      }
      this.emit('sfx', { name: customSfx });
    }
    this.emit('projectile', style ? { path, color, style } : { path, color });
    if (shatteredTiles.length > 0) {
      this.emit('sfx', { name: 'vaporize' });
      this.emit('aoe', {
        x: shatteredTiles[0].x,
        y: shatteredTiles[0].y,
        color: '#94a3b8',
        style: 'vaporize',
        tiles: shatteredTiles,
        noHeroRing: true,
      });
    }
    if (anyKilled) this.emit('sfx', { name: 'kill' });
  }

  omniSpell(spIdx, dmg, verb, color, { style = null } = {}) {
    const lv = this.currentLevel;
    const customSfx = style === 'cloudkill'
      ? 'cloudkill'
      : style === 'flood'
        ? 'water'
        : style === 'magicfire'
          ? 'fire'
          : null;
    if (customSfx) {
      for (let i = this.events.length - 1; i >= 0; i--) {
        if (this.events[i].type === 'sfx' && this.events[i].name === 'spell') {
          this.events.splice(i, 1);
          break;
        }
      }
      this.emit('sfx', { name: customSfx });
    }
    this.emit('aoe', style ? { x: this.px, y: this.py, color, style } : { x: this.px, y: this.py, color });
    let anyKilled = false;
    for (let x = Math.max(0, this.px - 1); x <= Math.min(MAXX - 1, this.px + 1); x++) {
      for (let y = Math.max(0, this.py - 1); y <= Math.min(MAXY - 1, this.py + 1); y++) {
        const m = lv.mon[x][y];
        if (m) {
          this.addLog(`The ${MONSTERS[m].name} ${verb}`, 'magic');
          const { killed } = this.applySpellHit(x, y, dmg, { color, emitKillSfx: false });
          if (killed) anyKilled = true;
        }
      }
    }
    if (anyKilled) this.emit('sfx', { name: 'kill' });
  }

  vaporizeRock() {
    const lv = this.currentLevel;
    const tiles = [];
    let anyKilled = false;
    for (let x = Math.max(1, this.px - 1); x <= Math.min(MAXX - 2, this.px + 1); x++) {
      for (let y = Math.max(1, this.py - 1); y <= Math.min(MAXY - 2, this.py + 1); y++) {
        const it = lv.item[x][y];
        if (it === OBJ.OWALL && this.level < VBOTTOM - 2) {
          lv.item[x][y] = 0;
          tiles.push({ x, y, kind: 'wall' });
        } else if (it === OBJ.OSTATUE) {
          if (!(this.difficulty > 3 && rnd(60) < 30)) {
            lv.item[x][y] = OBJ.OBOOK;
            lv.iarg[x][y] = this.level;
            tiles.push({ x, y, kind: 'statue' });
          }
        } else if (it === OBJ.OTHRONE) {
          lv.item[x][y] = OBJ.OTHRONE2;
          if (!this.genocided.has(MON_ID.GNOMEKING)) {
            lv.mon[x][y] = MON_ID.GNOMEKING;
            lv.hitp[x][y] = MONSTERS[MON_ID.GNOMEKING].hp;
            this.emitMonsterAppear(x, y, MON_ID.GNOMEKING, { source: 'throne' });
          }
          tiles.push({ x, y, kind: 'throne' });
        } else if (it === OBJ.OALTAR) {
          this.addLog('FOOL! Vaporizing next to an altar summons Demon Princes!', 'danger');
          lv.mon[x][y] = MON_ID.DEMONPRINCE;
          lv.hitp[x][y] = MONSTERS[MON_ID.DEMONPRINCE].hp;
          this.emitMonsterAppear(x, y, MON_ID.DEMONPRINCE, { source: 'altar' });
          for (let k = 0; k < 4; k++) this.createMonsterNear(MON_ID.DEMONPRINCE, 'altar');
        }
        if (lv.mon[x][y] === MON_ID.XORN || lv.mon[x][y] === MON_ID.TROLL) {
          const { killed } = this.applySpellHit(x, y, 200, { color: '#94a3b8', emitKillSfx: false });
          if (killed) anyKilled = true;
        }
      }
    }
    for (let i = this.events.length - 1; i >= 0; i--) {
      if (this.events[i].type === 'sfx' && this.events[i].name === 'spell') {
        this.events.splice(i, 1);
        break;
      }
    }
    this.emit('sfx', { name: 'vaporize' });
    this.emit('aoe', { x: this.px, y: this.py, color: '#94a3b8', style: 'vaporize', tiles });
    if (anyKilled) this.emit('sfx', { name: 'kill' });
  }

  polymorphDir(dir) {
    if (this.timers.confuse > 0) {
      this.addLog("You can't aim while confused!", 'warn');
      this.emitSpellFizzle(this.px, this.py, { color: '#a855f7', reason: 'confused', replaceSpellSfx: true });
      return;
    }
    const [dx, dy] = DIR_OFF[dir];
    const tx = this.px + dx, ty = this.py + dy;
    const lv = this.currentLevel;
    if (tx < 0 || tx >= MAXX || ty < 0 || ty >= MAXY || !lv.mon[tx][ty]) {
      this.addLog('Nothing there to polymorph.', 'muted');
      const cx = Math.max(0, Math.min(MAXX - 1, tx));
      const cy = Math.max(0, Math.min(MAXY - 1, ty));
      this.emitSpellFizzle(cx, cy, { color: '#a855f7', reason: 'noTarget', replaceSpellSfx: true });
      return;
    }
    let nm = rnd(64);
    for (let tries = 0; tries < 100 && this.genocided.has(nm); tries++) {
      nm = rnd(64);
    }
    while (this.genocided.has(nm) && nm < 57) nm++;
    lv.mon[tx][ty] = nm;
    lv.hitp[tx][ty] = MONSTERS[nm].hp;
    const isInvisibleDemon = nm >= MON_ID.DEMONLORD && !this.passives.eyeOfLarn && !this.wizard;
    const isInvisibleStalker = nm === MON_ID.INVISIBLESTALKER && this.timers.seeInvis <= 0 && !this.wizard;
    const invisible = isInvisibleDemon || isInvisibleStalker;
    const monName = MONSTERS[nm].name;
    const label = isInvisibleDemon
      ? `an invisible ${monName}`
      : `${/^[aeiou]/i.test(monName) ? 'an' : 'a'} ${monName}`;
    this.addLog(`The monster transforms into ${label}!`, 'magic');
    this.emit('polymorph', {
      fromX: this.px,
      fromY: this.py,
      x: tx,
      y: ty,
      monId: nm,
      invisible,
    });
  }

  teleportMonsterDir(dir) {
    if (this.timers.confuse > 0) {
      this.addLog("You can't aim while confused!", 'warn');
      this.emitSpellFizzle(this.px, this.py, { color: '#38bdf8', reason: 'confused', replaceSpellSfx: true });
      return;
    }
    const [dx, dy] = DIR_OFF[dir];
    const tx = this.px + dx, ty = this.py + dy;
    const lv = this.currentLevel;
    if (tx < 0 || tx >= MAXX || ty < 0 || ty >= MAXY || !lv.mon[tx][ty]) {
      this.addLog('Nothing there to teleport.', 'muted');
      const cx = Math.max(0, Math.min(MAXX - 1, tx));
      const cy = Math.max(0, Math.min(MAXY - 1, ty));
      this.emitSpellFizzle(cx, cy, { color: '#38bdf8', reason: 'noTarget', replaceSpellSfx: true });
      return;
    }
    const monId = lv.mon[tx][ty];
    this.teleportMonster(tx, ty);
    this.addLog('The monster vanishes in a flash of light!', 'magic');
    for (let i = this.events.length - 1; i >= 0; i--) {
      if (this.events[i].type === 'sfx' && this.events[i].name === 'spell') {
        this.events.splice(i, 1);
        break;
      }
    }
    this.emit('sfx', { name: 'teleport' });
    this.emit('directSpellFx', {
      style: 'teleportAway',
      fromX: this.px,
      fromY: this.py,
      x: tx,
      y: ty,
      monId,
      color: '#38bdf8',
    });
  }

  makeWallDir(dir) {
    if (this.timers.confuse > 0) {
      this.addLog("You can't aim while confused!", 'warn');
      this.emitSpellFizzle(this.px, this.py, { color: '#94a3b8', reason: 'confused', replaceSpellSfx: true });
      return;
    }
    const [dx, dy] = DIR_OFF[dir];
    const tx = this.px + dx, ty = this.py + dy;
    const lv = this.currentLevel;
    const cx = Math.max(0, Math.min(MAXX - 1, tx));
    const cy = Math.max(0, Math.min(MAXY - 1, ty));
    if (tx <= 0 || tx >= MAXX - 1 || ty <= 0 || ty >= MAXY - 1) {
      this.emitSpellFizzle(cx, cy, { color: '#94a3b8', reason: 'blocked', replaceSpellSfx: true });
      return;
    }
    if (lv.item[tx][ty] === 0 && lv.mon[tx][ty] === 0 && !(this.level === 1 && tx === 33 && ty === MAXY - 1)) {
      lv.item[tx][ty] = OBJ.OWALL;
      lv.know[tx][ty] = 1;
      this.addLog('A solid stone wall rises from the floor!', 'magic');
      for (let i = this.events.length - 1; i >= 0; i--) {
        if (this.events[i].type === 'sfx' && this.events[i].name === 'spell') {
          this.events.splice(i, 1);
          break;
        }
      }
      this.emit('sfx', { name: 'makeWall' });
      this.emit('directSpellFx', { style: 'makeWall', fromX: this.px, fromY: this.py, x: tx, y: ty, color: '#94a3b8' });
    } else {
      this.addLog("You can't make a wall there.", 'warn');
      this.emitSpellFizzle(cx, cy, { color: '#94a3b8', reason: 'blocked', replaceSpellSfx: true });
    }
  }

  spawnSphere(dir, life) {
    const [dx, dy] = DIR_OFF[dir];
    const minX = this.level === 0 ? 0 : 1;
    const maxX = this.level === 0 ? MAXX - 1 : MAXX - 2;
    const minY = this.level === 0 ? 0 : 1;
    const maxY = this.level === 0 ? MAXY - 1 : MAXY - 2;
    const tx = Math.max(minX, Math.min(maxX, this.px + dx));
    const ty = Math.max(minY, Math.min(maxY, this.py + dy));
    const lv = this.currentLevel;

    if (tx === this.px && ty === this.py) {
      if (!this.hasItem(OBJ.OSPHTALISMAN)) {
        this.die('annihilated by a Sphere of Annihilation');
        return;
      }
    }

    const m = lv.mon[tx][ty];
    if (m) {
      if (m >= MON_ID.DEMONLORD && (!this.hasItem(OBJ.OSPHTALISMAN) || (m === MON_ID.LUCIFER && rnd(10) > 7))) {
        this.addLog(`The ${MONSTERS[m].name} dispels the Sphere of Annihilation!`, 'warn');
        return;
      }
      const before = lv.hitp[tx][ty];
      lv.mon[tx][ty] = 0;
      lv.hitp[tx][ty] = 0;
      this.emit('monsterHit', { x: tx, y: ty, dmg: before, killed: true, color: '#c084fc', monName: MONSTERS[m].name });
      if (before > 0) {
        this.emit('floatingText', { x: tx, y: ty, text: `-${before}`, color: '#fb923c' });
      }
      this.emit('sfx', { name: 'kill' });
    }

    lv.spheres.push({ x: tx, y: ty, dir, life });
    lv.item[tx][ty] = OBJ.OANNIHILATION;
    this.addLog('A terrifying Sphere of Annihilation tears open reality!', 'magic');
  }

  dismissModal() {
    if (!this.pendingModal) return;
    if (this.pendingModal === 'genocide') {
      this.stats.spells += this._pendingGenocideSp || 0;
      this._pendingGenocideSp = 0;
      this.addLog('Genocide spell cancelled.', 'muted');
    } else if (this.pendingModal === 'altar') {
      this.pendingModal = null;
      if (this.currentLevel.item[this.px][this.py] === OBJ.OALTAR && !this.nearByMonst()) {
        this.promptAltar();
      }
      return;
    }
    this.pendingModal = null;
  }

  genocideMonster(monId) {
    if (!(monId > 0 && monId < 57) || this.genocided.has(monId)) {
      return false;
    }
    const fromSpell = this.pendingModal === 'genocide';
    this.genocided.add(monId);
    this.checkGenocide();
    this.addLog(`There will be no more ${MONSTERS[monId].name}s in Ularn!`, 'magic');
    this.pendingModal = null;
    this._pendingGenocideSp = 0;
    if (fromSpell) {
      const sp = SPELLS[34];
      this.spellKnown[34] = false;
      this.loseInt();
      this.emit('sfx', { name: 'spell' });
      this.emit('spellCast', { code: sp.code, name: sp.name, color: sp.color || '#a855f7', fromX: this.px, fromY: this.py });
      this.recalc();
      this.finishTurn();
    }
    return true;
  }

  annihilateNearby() {
    const lv = this.currentLevel;
    this.emit('aoe', { x: this.px, y: this.py, color: '#e879f9' });
    let xpGain = 0;
    let anyKilled = false;
    for (let x = Math.max(0, this.px - 1); x <= Math.min(MAXX - 1, this.px + 1); x++) {
      for (let y = Math.max(0, this.py - 1); y <= Math.min(MAXY - 1, this.py + 1); y++) {
        const m = lv.mon[x][y];
        if (!m) continue;
        const mon = MONSTERS[m];
        if (m < MON_ID.DEMONLORD) {
          const before = lv.hitp[x][y];
          xpGain += mon.exp;
          lv.mon[x][y] = 0;
          lv.hitp[x][y] = 0;
          this.recordMonsterKill(m);
          anyKilled = true;
          this.emit('monsterHit', { x, y, dmg: before, killed: true, color: '#e879f9', monName: mon.name });
          if (before > 0) {
            this.emit('floatingText', { x, y, text: `-${before}`, color: '#fb923c' });
          }
        } else {
          this.addLog(`The ${mon.name} barely escapes annihilation!`, 'danger');
          const before = lv.hitp[x][y];
          lv.hitp[x][y] = (lv.hitp[x][y] >> 1) + 1;
          const dealt = Math.max(0, before - lv.hitp[x][y]);
          this.emit('monsterHit', { x, y, dmg: dealt, killed: false, color: '#e879f9', monName: mon.name });
          if (dealt > 0) {
            this.emit('floatingText', { x, y, text: `-${dealt}`, color: '#f87171' });
          }
        }
      }
    }
    if (xpGain > 0) {
      this.addLog('You hear agonizing screams as nearby foes are annihilated!', 'magic');
      this.raiseXp(xpGain);
    }
    if (anyKilled) this.emit('sfx', { name: 'kill' });
  }

  teleportPlayer(allowRockDeath) {
    if (allowRockDeath && rnd(151) < 3) {
      this.die('materialized inside solid rock');
      return;
    }
    let dest = this.level;
    if (this.level === 0) dest = 0;
    else if (this.level <= DBOTTOM) dest = Math.max(0, Math.min(DBOTTOM, rnd(5) + this.level - 3));
    else {
      dest = rnd(4) + this.level - 2;
      if (dest >= VBOTTOM) dest = VBOTTOM;
      if (dest < DBOTTOM + 1) dest = 0;
    }
    if (!this.wizard) this.stats.teleFlag = dest !== 0;
    if (dest !== this.level) {
      this.enterLevel(dest, null, null, true, null);
    } else {
      this.px = rnd(MAXX - 2);
      this.py = rnd(MAXY - 2);
      this.positionPlayer();
      this.revealAround(this.px, this.py);
    }
    if (!this.events.some((e) => e.type === 'sfx' && e.name === 'teleport')) {
      for (let i = this.events.length - 1; i >= 0; i--) {
        if (this.events[i].type === 'sfx' && this.events[i].name === 'magic') {
          this.events.splice(i, 1);
          break;
        }
      }
      this.emit('sfx', { name: 'teleport' });
    }
    this.emit('directSpellFx', {
      style: 'teleportArrive',
      x: this.px,
      y: this.py,
      color: '#38bdf8',
    });
  }

  selfTeleportCommand() {
    if (this.wizard || this.stats.level > 9) {
      this.addLog('You warp through space...', 'magic');
      this.emit('sfx', { name: 'teleport' });
      this.teleportPlayer(true);
      this.finishTurn();
    } else {
      this.addLog('You must reach Level 10 before you can self-teleport.', 'warn');
    }
  }

  // ==================== COMBAT ====================

  fullHit(mult) {
    if (this.passives.lanceDeath) return 10000;
    const s = this.stats;
    const val = mult * ((s.wc >> 1) + s.str + s.strExtra - this.difficulty - 12 + s.moreDam);
    return val >= 1 ? val : mult;
  }

  hitMonster(x, y) {
    if (this.timers.timeStop > 0) return;
    const lv = this.currentLevel;
    const m = lv.mon[x][y];
    if (!m) return;

    const mon = MONSTERS[m];
    const s = this.stats;
    const toHitOffset = this.isCasualBalance ? 8 : 12;
    const toHit = mon.ac + s.level + s.dex + Math.floor(s.wc / 4) - toHitOffset - this.difficulty;
    const minHit = this.isCasualBalance
      ? rnd(100) <= (m >= MON_ID.DEMONLORD ? 25 : 35)
      : rnd(71) < 5;
    let hit = rnd(20) < toHit || minHit;
    let dmg = 0;

    if (hit) {
      dmg = this.fullHit(1);
      if (dmg < 9999) dmg = rnd(dmg) + 1;
    }

    // Weapon dulling vs rust monster / disenchantress / cube
    if (hit && (m === MON_ID.RUSTMONSTER || m === MON_ID.DISENCHANTRESS || m === MON_ID.CUBE) && this.wield >= 0) {
      const wep = this.iven[this.wield];
      if (wep) {
        if (DULLABLE_WEAPONS.has(wep.obj)) {
          if (wep.arg > -10) {
            wep.arg--;
            this.addLog(`Your weapon is dulled by the ${mon.name}!`, 'warn');
            this.recalc();
          } else {
            this.addLog('Your weapon disintegrates!', 'danger');
            this.removeItemEffects(wep.obj, wep.arg);
            this.iven[this.wield] = null;
            this.wield = -1;
            hit = false;
            this.recalc();
          }
        } else if (wep.arg > 0) {
          wep.arg--;
          this.adjustStatRing(wep.obj, -1);
          this.addLog(`Your weapon is dulled by the ${mon.name}!`, 'warn');
          this.recalc();
        }
      }
    }

    if (hit) {
      const before = lv.hitp[x][y];
      this.hitMon(x, y, dmg);
      const killed = lv.mon[x][y] === 0;
      const shownDmg = Math.min(before, dmg);
      this.addLog(killed ? `You slay the ${mon.name} (${shownDmg} dmg)!` : `You hit the ${mon.name} for ${shownDmg} damage.`, killed ? 'kill' : 'combat');
      if (m >= MON_ID.DEMONLORD && this.passives.lanceDeath && !killed) {
        this.addLog(`Your Lance of Death merely tickles the ${mon.name}!`, 'warn');
      }
      this.emit('playerAttack', { x: this.px, y: this.py, targetX: x, targetY: y, hit: true, dmg: shownDmg, killed, monName: mon.name });
      this.emit('sfx', { name: killed ? 'kill' : 'hit' });
      this.emit('floatingText', { x, y, text: `-${shownDmg}`, color: killed ? '#fb923c' : '#f87171' });
    } else {
      this.addLog(`You miss the ${mon.name}.`, 'muted');
      this.emit('playerAttack', { x: this.px, y: this.py, targetX: x, targetY: y, hit: false, dmg: 0, killed: false, monName: mon.name });
      this.emit('sfx', { name: 'miss' });
      this.emit('floatingText', { x, y, text: 'MISS', color: '#94a3b8' });
    }

    if (m === MON_ID.METAMORPH && lv.mon[x][y] === m && lv.hitp[x][y] < 25 && lv.hitp[x][y] > 0) {
      const candidates = [];
      for (let id = MON_ID.BRONZEDRAGON; id <= MON_ID.BRONZEDRAGON + 8; id++) {
        if (!this.genocided.has(id)) candidates.push(id);
      }
      if (candidates.length > 0) {
        const nm = candidates[rund(candidates.length)];
        lv.mon[x][y] = nm;
        this.addLog(`The metamorph shifts into a ${MONSTERS[nm].name}!`, 'danger');
        this.emitMonsterAppear(x, y, nm, { source: 'metamorph' });
      }
    }
    const lemmingSplitChance = this.isCasualBalance ? 15 : 40;
    if (lv.mon[x][y] === MON_ID.LEMMING && rnd(100) <= lemmingSplitChance) {
      this.createMonsterNear(MON_ID.LEMMING, 'split');
    }
  }

  /** Apply spell damage to a monster and emit hit/kill spark, floating damage, and optional kill SFX events. */
  applySpellHit(x, y, dmg, { fromX, fromY, color = '#fde047', emitKillSfx = true } = {}) {
    const lv = this.currentLevel;
    const m = lv.mon[x]?.[y];
    if (!m) return { absorbed: 0, killed: false, dealt: 0 };
    const mon = MONSTERS[m];
    const before = Math.min(lv.hitp[x][y], mon.hp);
    const absorbed = this.hitMon(x, y, dmg);
    const killed = lv.mon[x][y] === 0;
    const dealt = killed ? before : Math.max(0, before - lv.hitp[x][y]);
    this.emit('monsterHit', {
      ...(fromX !== undefined ? { fromX, fromY } : {}),
      x,
      y,
      dmg: dealt,
      killed,
      color,
      monName: mon.name,
    });
    if (dealt > 0) {
      this.emit('floatingText', { x, y, text: `-${dealt}`, color: killed ? '#fb923c' : '#f87171' });
    }
    if (killed && emitKillSfx) this.emit('sfx', { name: 'kill' });
    return { absorbed, killed, dealt };
  }

  hitMon(x, y, amt) {
    const lv = this.currentLevel;
    const m = lv.mon[x][y];
    if (!m) return 0;
    const mon = MONSTERS[m];
    let dmg = amt;
    if (this.timers.halfDam > 0) dmg >>= 1;
    if (dmg <= 0) dmg = 1;

    this.lastHitX = x;
    this.lastHitY = y;
    lv.stealth[x][y] = 1;
    this.timers.holdMonst = 0;

    // Dragon slaying orb
    if (this.passives.slaying > 0 && mon.kind === 'dragon') dmg *= 3;

    // Vorpal blade 1/20 beheading
    const wep = this.wield >= 0 ? this.iven[this.wield] : null;
    if (wep && wep.obj === OBJ.OVORPAL && rnd(20) === 1 && (mon.flags & FL_HEAD) && !(mon.flags & FL_NOBEHEAD)) {
      this.addLog(`Snicker-snack! The Vorpal Blade beheads the ${mon.name}!`, 'important');
      dmg = lv.hitp[x][y];
    }

    if (lv.hitp[x][y] > mon.hp) lv.hitp[x][y] = mon.hp;

    if (m >= MON_ID.DEMONLORD) {
      if (this.passives.lanceDeath) dmg = 300;
      if (wep && wep.obj === OBJ.OSLAYER) dmg = 10000;
    }

    const hp = lv.hitp[x][y];
    if (hp <= dmg) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      if (this.lastHitX === x && this.lastHitY === y) {
        this.lastHitX = 0;
        this.lastHitY = 0;
      }
      this.recordMonsterKill(m);
      this.raiseXp(mon.exp);
      // Drop stolen items
      const stolen = lv.stolen[x][y];
      if (stolen.length > 0) {
        for (const st of stolen) this.createItemNear(x, y, st.obj, st.arg);
        lv.stolen[x][y] = [];
      } else {
        this.dropMonsterLoot(x, y, m);
      }
      if (mon.gold > 0) this.dropGoldNear(rnd(mon.gold) + mon.gold, x, y);
      return hp;
    }
    lv.hitp[x][y] = hp - dmg;
    return amt;
  }

  dropMonsterLoot(x, y, m) {
    const droppers = new Set([
      MON_ID.ORC, MON_ID.NYMPH, MON_ID.ELF, MON_ID.TROGLODYTE, MON_ID.TROLL,
      MON_ID.ROTHE, MON_ID.VIOLETFUNGI, MON_ID.PLATINUMDRAGON, MON_ID.GNOMEKING, MON_ID.REDDRAGON,
    ]);
    if (droppers.has(m)) this.dropSomethingNear(x, y, this.level);
    else if (m === MON_ID.LEPRECHAUN && rnd(101) >= 75) this.createGemNear(x, y);
  }

  dropSomethingNear(x, y, lev) {
    if (lev < 0 || lev > VBOTTOM) return;
    if (rnd(101) < 8) this.dropSomethingNear(x, y, lev);
    const { obj, arg } = newObject(lev, this.difficulty);
    if (obj) this.createItemNear(x, y, obj, arg);
  }

  dropGoldNear(amount, cx = this.px, cy = this.py) {
    if (amount > 250) this.createItemNear(cx, cy, OBJ.OMAXGOLD, Math.max(1, Math.floor(amount / 100)));
    else this.createItemNear(cx, cy, OBJ.OGOLDPILE, amount);
  }

  createGemNear(cx = this.px, cy = this.py) {
    const r = rnd(4);
    const gems = [
      [OBJ.ODIAMOND, 50], [OBJ.ORUBY, 40], [OBJ.OEMERALD, 30], [OBJ.OSAPPHIRE, 20],
    ];
    const [obj, j] = gems[r - 1];
    this.createItemNear(cx, cy, obj, rnd(j) + Math.floor(j / 10));
  }

  createItemNear(cx, cy, obj, arg) {
    const lv = this.currentLevel;
    for (let i = 0, k = rnd(8); i < 8; i++, k = (k % 8) + 1) {
      const nx = cx + DIR_OFF[k][0];
      const ny = cy + DIR_OFF[k][1];
      if (nx > 0 && nx < MAXX - 1 && ny > 0 && ny < MAXY - 1 && lv.item[nx][ny] === 0) {
        lv.item[nx][ny] = obj;
        lv.iarg[nx][ny] = arg;
        return;
      }
    }
  }

  createMonsterNear(monId, source = 'summon') {
    let m = Math.max(1, Math.min(65, monId));
    while (this.genocided.has(m) && m < 57) m++;
    const lv = this.currentLevel;
    for (let i = 0, k = rnd(8); i < 8; i++, k = (k % 8) + 1) {
      const nx = this.px + DIR_OFF[k][0];
      const ny = this.py + DIR_OFF[k][1];
      if (nx > 0 && nx < MAXX - 1 && ny > 0 && ny < MAXY - 1 && lv.item[nx][ny] !== OBJ.OWALL && lv.item[nx][ny] !== OBJ.OCLOSEDDOOR && lv.mon[nx][ny] === 0) {
        lv.mon[nx][ny] = m;
        lv.hitp[nx][ny] = MONSTERS[m].hp;
        lv.stealth[nx][ny] = (m === MON_ID.ROTHE || m === MON_ID.POLTERGEIST || m === MON_ID.VAMPIRE) ? 1 : 0;
        this.emitMonsterAppear(nx, ny, m, { source });
        return;
      }
    }
  }

  // ==================== MONSTER AI & ATTACKS ====================

  moveMonsters() {
    if (this.timers.timeStop > 0) return;
    if (this.timers.hasteSelf > 0 && (this.timers.hasteSelf & 1) === 0) return;

    this.moveSpheres();
    if (this.timers.holdMonst > 0) return;

    const lv = this.currentLevel;
    const agg = this.timers.aggravate > 0;
    const y0 = Math.max(this.level === 0 ? 0 : 1, this.py - (agg ? 5 : 3));
    const y1 = Math.min(this.level === 0 ? MAXY : MAXY - 1, this.py + (agg ? 6 : 4));
    const x0 = Math.max(this.level === 0 ? 0 : 1, this.px - (agg ? 10 : 5));
    const x1 = Math.min(this.level === 0 ? MAXX : MAXX - 1, this.px + (agg ? 11 : 6));

    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) lv.moved[x][y] = 0;

    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        if (this.state !== 'playing') return;
        const m = lv.mon[x][y];
        if (!m || lv.moved[x][y]) continue;
        if (!agg && this.timers.stealth > 0 && !lv.stealth[x][y]) continue;
        this.stepSingleMonster(x, y, m);
      }
    }

    // Pursue player if the last-hit monster is outside the normal activation window
    if (this.state === 'playing' && this.lastHitX > 0 && this.lastHitY > 0) {
      const lx = this.lastHitX;
      const ly = this.lastHitY;
      if (lx < x0 || lx >= x1 || ly < y0 || ly >= y1) {
        const lm = lv.mon[lx]?.[ly];
        if (lm) {
          lv.moved[lx][ly] = 0;
          this.stepSingleMonster(lx, ly, lm);
        } else {
          this.lastHitX = 0;
          this.lastHitY = 0;
        }
      }
    }
  }

  stepSingleMonster(x, y, m) {
    const lv = this.currentLevel;
    // Half-speed monsters
    if (
      (m === MON_ID.TROGLODYTE || m === MON_ID.HOBGOBLIN || m === MON_ID.METAMORPH ||
       m === MON_ID.XVART || m === MON_ID.INVISIBLESTALKER || m === MON_ID.ICELIZARD) &&
      (this.gtime & 1) === 1
    ) {
      return;
    }

    // Scared check
    let scared = this.hasItem(OBJ.OHANDofFEAR) ? 1 : 0;
    if (this.timers.scareMonst > 0) scared = scared === 1 ? 2 : 1;
    else if (scared === 1 && rnd(10) > 4) scared = 0;
    if (m > MON_ID.DEMONLORD || m === MON_ID.PLATINUMDRAGON) {
      scared = scared === 1 ? 0 : (rnd(10) > 5 ? 1 : 0);
    }

    if (scared) {
      const nx = Math.max(1, Math.min(MAXX - 2, x + rnd(3) - 2));
      const ny = Math.max(1, Math.min(MAXY - 2, y + rnd(3) - 2));
      if (nx === this.px && ny === this.py) {
        this.hitPlayer(x, y);
        lv.moved[x][y] = 1;
        return;
      }
      const it = lv.item[nx][ny];
      if (it !== OBJ.OWALL && it !== OBJ.OCLOSEDDOOR && lv.mon[nx][ny] === 0 && !(m === MON_ID.VAMPIRE && it === OBJ.OMIRROR)) {
        this.performMonsterMove(x, y, nx, ny);
      }
      return;
    }

    // Greedy shortest-step toward player (matching movem.c directional clamp so blocked monsters stay put)
    const curDist = (this.px - x) ** 2 + (this.py - y) ** 2;
    let bestX = x, bestY = y, bestDist = curDist;
    const canPhase = m >= MON_ID.DEMONPRINCE;
    const minX = x < this.px ? x : x - 1;
    const maxX = x > this.px ? x : x + 1;
    const minY = y < this.py ? y : y - 1;
    const maxY = y > this.py ? y : y + 1;

    for (let k = 1; k <= 8; k++) {
      const nx = x + DIR_OFF[k][0];
      const ny = y + DIR_OFF[k][1];
      if (nx < 0 || nx >= MAXX || ny < 0 || ny >= MAXY) continue;
      if (this.level === 1 && nx === 33 && ny === MAXY - 1) continue;
      if (nx === this.px && ny === this.py) {
        this.hitPlayer(x, y);
        lv.moved[x][y] = 1;
        return;
      }
      if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
      const it = lv.item[nx][ny];
      if (!canPhase && (it === OBJ.OWALL || it === OBJ.OCLOSEDDOOR)) continue;
      if (lv.mon[nx][ny] !== 0) continue;
      if (m === MON_ID.VAMPIRE && it === OBJ.OMIRROR) continue;
      const d = (this.px - nx) ** 2 + (this.py - ny) ** 2;
      if (d < bestDist) {
        bestDist = d;
        bestX = nx;
        bestY = ny;
      }
    }

    if (bestX !== x || bestY !== y) {
      this.performMonsterMove(x, y, bestX, bestY);
    }
  }

  performMonsterMove(ax, ay, cx, cy) {
    const lv = this.currentLevel;
    if (cx === this.px && cy === this.py) {
      this.hitPlayer(ax, ay);
      lv.moved[ax][ay] = 1;
      return;
    }
    const m = lv.mon[ax][ay];
    const it = lv.item[cx][cy];
    if (this.lastHitX === ax && this.lastHitY === ay) {
      this.lastHitX = cx;
      this.lastHitY = cy;
    }

    // Non-flying monsters fall into pits/trapdoors
    if (it === OBJ.OPIT || it === OBJ.OTRAPDOOR) {
      const flyers = new Set([
        MON_ID.SPIRITNAGA, MON_ID.PLATINUMDRAGON, MON_ID.WRAITH, MON_ID.VAMPIRE,
        MON_ID.SILVERDRAGON, MON_ID.POLTERGEIST,
      ]);
      if (m < MON_ID.DEMONLORD && !flyers.has(m)) {
        lv.mon[ax][ay] = 0;
        lv.hitp[ax][ay] = 0;
        return;
      }
    }

    // Move stolen items
    lv.stolen[cx][cy] = lv.stolen[ax][ay];
    lv.stolen[ax][ay] = [];

    lv.mon[cx][cy] = m;
    lv.hitp[cx][cy] = Math.max(1, lv.hitp[ax][ay]);
    lv.stealth[cx][cy] = 1;
    lv.moved[cx][cy] = 1;

    if (m === MON_ID.LEMMING && rnd(100) <= 2) {
      lv.mon[ax][ay] = MON_ID.LEMMING;
      lv.hitp[ax][ay] = 1;
      this.emitMonsterAppear(ax, ay, MON_ID.LEMMING, { source: 'split', subtle: true });
    } else {
      lv.mon[ax][ay] = 0;
      lv.hitp[ax][ay] = 0;
    }

    this.emit('monsterMove', { monId: m, fromX: ax, fromY: ay, toX: cx, toY: cy });

    // Sphere annihilation
    if (it === OBJ.OANNIHILATION) {
      if (m >= MON_ID.DEMONLORD && (!this.hasItem(OBJ.OSPHTALISMAN) || (m === MON_ID.LUCIFER && rnd(10) > 7))) {
        this.addLog(`The ${MONSTERS[m].name} dispels the Sphere of Annihilation!`, 'warn');
        lv.item[cx][cy] = 0;
        lv.spheres = lv.spheres.filter((sp) => sp.x !== cx || sp.y !== cy);
      } else {
        const before = lv.hitp[cx][cy];
        lv.mon[cx][cy] = 0;
        lv.hitp[cx][cy] = 0;
        this.emit('monsterHit', { x: cx, y: cy, dmg: before, killed: true, color: '#c084fc', monName: MONSTERS[m].name });
        if (before > 0) {
          this.emit('floatingText', { x: cx, y: cy, text: `-${before}`, color: '#fb923c' });
        }
        this.emit('sfx', { name: 'kill' });
        return;
      }
    }

    // Troll regeneration
    if (m === MON_ID.TROLL && (this.gtime & 1) === 0 && lv.hitp[cx][cy] < MONSTERS[m].hp) {
      lv.hitp[cx][cy]++;
      this.emitHeal('monster', cx, cy, 1, { source: 'regen', monId: m, subtle: true });
    }

    // Traps hitting monster
    if (it === OBJ.OTRAPARROW) {
      lv.hitp[cx][cy] -= rnd(10) + this.level;
      if (lv.hitp[cx][cy] <= 0) { lv.mon[cx][cy] = 0; this.addLog(`An arrow trap slays the ${MONSTERS[m].name}!`, 'info'); }
    } else if (it === OBJ.ODARTRAP) {
      lv.hitp[cx][cy] -= rnd(6);
      if (lv.hitp[cx][cy] <= 0) { lv.mon[cx][cy] = 0; this.addLog(`A dart trap slays the ${MONSTERS[m].name}!`, 'info'); }
    } else if (m < MON_ID.DEMONLORD && it === OBJ.OTELEPORTER) {
      this.teleportMonster(cx, cy);
    }
  }

  teleportMonster(xx, yy) {
    const lv = this.currentLevel;
    const m = lv.mon[xx][yy];
    if (!m) return;
    for (let tries = 12; tries > 0; tries--) {
      const nx = rnd(MAXX - 2);
      const ny = rnd(MAXY - 2);
      if (lv.item[nx][ny] === 0 && lv.mon[nx][ny] === 0 && (nx !== this.px || ny !== this.py)) {
        lv.mon[nx][ny] = m;
        lv.hitp[nx][ny] = MONSTERS[m].hp;
        lv.stolen[nx][ny] = lv.stolen[xx][yy];
        if (this.lastHitX === xx && this.lastHitY === yy) {
          this.lastHitX = 0;
          this.lastHitY = 0;
        }
        lv.mon[xx][yy] = 0;
        lv.hitp[xx][yy] = 0;
        lv.stolen[xx][yy] = [];
        this.emitMonsterAppear(nx, ny, m, { source: 'teleport' });
        return;
      }
    }
  }

  moveSpheres() {
    const lv = this.currentLevel;
    if (!lv.spheres.length) return;
    const next = [];
    let anyKilled = false;
    const minX = this.level === 0 ? 0 : 1;
    const maxX = this.level === 0 ? MAXX - 1 : MAXX - 2;
    const minY = this.level === 0 ? 0 : 1;
    const maxY = this.level === 0 ? MAXY - 1 : MAXY - 2;
    for (let idx = 0; idx < lv.spheres.length; idx++) {
      const sp = lv.spheres[idx];
      lv.item[sp.x][sp.y] = 0;
      if (--sp.life < 0) continue;
      if (rnd(Math.max(7, this.stats.int >> 1)) <= 2) sp.dir = rnd(8);
      const nx = Math.max(minX, Math.min(maxX, sp.x + DIR_OFF[sp.dir][0]));
      const ny = Math.max(minY, Math.min(maxY, sp.y + DIR_OFF[sp.dir][1]));
      if (nx === this.px && ny === this.py) {
        if (!this.hasItem(OBJ.OSPHTALISMAN)) {
          this.die('annihilated by a Sphere of Annihilation');
          if (this.state !== 'playing') {
            lv.spheres = [...next, ...lv.spheres.slice(idx + 1)];
            return;
          }
          continue;
        }
      }
      if (lv.mon[nx][ny]) {
        const m = lv.mon[nx][ny];
        if (m >= MON_ID.DEMONLORD && (!this.hasItem(OBJ.OSPHTALISMAN) || (m === MON_ID.LUCIFER && rnd(10) > 7))) {
          this.addLog(`The ${MONSTERS[m].name} dispels the Sphere of Annihilation!`, 'warn');
          continue;
        }
        const before = lv.hitp[nx][ny];
        lv.mon[nx][ny] = 0;
        lv.hitp[nx][ny] = 0;
        anyKilled = true;
        this.emit('monsterHit', { x: nx, y: ny, dmg: before, killed: true, color: '#c084fc', monName: MONSTERS[m].name });
        if (before > 0) {
          this.emit('floatingText', { x: nx, y: ny, text: `-${before}`, color: '#fb923c' });
        }
      }
      sp.x = nx; sp.y = ny;
      lv.item[nx][ny] = OBJ.OANNIHILATION;
      next.push(sp);
    }
    if (anyKilled) this.emit('sfx', { name: 'kill' });
    lv.spheres = next;
  }

  hitPlayer(x, y) {
    const lv = this.currentLevel;
    const m = lv.mon[x][y];
    if (!m || m === MON_ID.LEMMING) return;
    const mon = MONSTERS[m];
    const isArrow = m === MON_ID.ELF;
    const s = this.stats;
    this.hitFlag = true;
    this.lastNum = `a ${mon.name}`;
    lv.know[x][y] = 1;

    if (m < MON_ID.DEMONLORD && this.timers.invis > 0 && rnd(33) < 20) {
      this.addLog(`The ${mon.name} swings wildly at empty air!`, 'info');
      this.emit('monsterAttack', { fromX: x, fromY: y, toX: this.px, toY: this.py, hit: false, dmg: 0, monName: mon.name, monId: m, ...(isArrow ? { style: 'arrow' } : {}) });
      if (isArrow) this.emit('sfx', { name: 'dart' });
      return;
    }
    if (m < MON_ID.DEMONLORD && m !== MON_ID.PLATINUMDRAGON && this.timers.charm > 0) {
      if (rnd(30) + 5 * mon.lv - s.cha < 30) {
        this.addLog(`The ${mon.name} is awestruck by your magnificence!`, 'magic');
        return;
      }
    }

    let dam = mon.dam + rnd(Math.max(1, mon.dam)) + mon.lv;
    if (m >= MON_ID.DEMONLORD && this.wield >= 0 && this.iven[this.wield]?.obj === OBJ.OSLAYER) {
      dam = Math.floor(dam * (1 - 0.1 * rnd(5)));
    }
    if ((this.passives.negateSpirit > 0 || this.timers.spiritPro > 0) && (m === MON_ID.POLTERGEIST || m === MON_ID.SPIRITNAGA)) {
      dam >>= 1;
    }
    if ((this.passives.cubeUndead > 0 || this.timers.undeadPro > 0) && (m === MON_ID.VAMPIRE || m === MON_ID.WRAITH || m === MON_ID.ZOMBIE)) {
      dam >>= 1;
    }

    let bias = this.difficulty + 1;
    let didHit = false;

    if (mon.att > 0 && (dam + bias + 8 > s.ac || rnd(Math.max(1, s.ac)) === 1)) {
      const done = this.specialAttack(mon.att, x, y, mon);
      if (done || this.state !== 'playing') return;
      didHit = true;
      bias -= 2;
    }

    if (dam + bias > s.ac || rnd(Math.max(1, s.ac)) === 1) {
      const realDmg = Math.max(0, dam - s.ac);
      didHit = true;
      this.emit('monsterAttack', { fromX: x, fromY: y, toX: this.px, toY: this.py, hit: true, dmg: realDmg, monName: mon.name, monId: m, ...(isArrow ? { style: 'arrow' } : {}) });
      if (realDmg > 0) {
        this.addLog(`The ${mon.name} hits you for ${realDmg} damage!`, 'danger');
        this.emit('sfx', { name: isArrow ? 'dart' : 'hurt' });
        this.emit('floatingText', { x: this.px, y: this.py, text: `-${realDmg}`, color: '#ef4444' });
        this.loseHp(realDmg, { customFx: true });
      } else {
        this.addLog(`The ${mon.name} strikes your armor harmlessly.`, 'muted');
        if (isArrow) this.emit('sfx', { name: 'dart' });
      }
    } else if (!didHit) {
      this.addLog(`The ${mon.name} misses you.`, 'muted');
      this.emit('monsterAttack', { fromX: x, fromY: y, toX: this.px, toY: this.py, hit: false, dmg: 0, monName: mon.name, monId: m, ...(isArrow ? { style: 'arrow' } : {}) });
      if (isArrow) this.emit('sfx', { name: 'dart' });
    }
  }

  specialAttack(att, x, y, mon) {
    const lv = this.currentLevel;
    const m = lv.mon[x][y];
    const s = this.stats;

    if (this.timers.cancellation > 0) {
      if (m < MON_ID.DEMONPRINCE || rnd(100) >= 95) return false;
    }
    if (m !== MON_ID.LUCIFER && (m >= MON_ID.DEMONLORD || m === MON_ID.WRAITH || m === MON_ID.VAMPIRE)) {
      if (this.hasItem(OBJ.OPSTAFF) && rnd(100) < 75) return false;
    }
    if ((m === MON_ID.WRAITH || m === MON_ID.VAMPIRE) && (this.passives.cubeUndead > 0 || this.timers.undeadPro > 0)) {
      return false;
    }

    const lunge = (strength = 1) => {
      this.emit('monsterLunge', { fromX: x, fromY: y, toX: this.px, toY: this.py, att, monName: mon.name, monId: m, strength });
    };

    switch (att) {
      case 1: { // rust
        if (this.shield >= 0 && this.iven[this.shield] && this.iven[this.shield].arg > -1) {
          this.iven[this.shield].arg--;
          lunge();
          this.addLog(`The ${mon.name} rusts your shield!`, 'warn');
          this.emit('playerDebuff', { x: this.px, y: this.py, color: '#d97706', label: 'RUSTED!', style: 'rust' });
          this.emit('sfx', { name: 'rust' });
          this.recalc();
        } else if (this.wear >= 0 && this.iven[this.wear]) {
          const arm = this.iven[this.wear];
          if (RUST_ARMOR[arm.obj] !== undefined && arm.arg > RUST_ARMOR[arm.obj]) {
            arm.arg--;
            lunge();
            this.addLog(`The ${mon.name} rusts your ${OBJECT_NAMES[arm.obj]}!`, 'warn');
            this.emit('playerDebuff', { x: this.px, y: this.py, color: '#d97706', label: 'RUSTED!', style: 'rust' });
            this.emit('sfx', { name: 'rust' });
            this.recalc();
          }
        }
        return false;
      }
      case 2: // light fire
      case 3: { // dragon fire
        const heavy = att === 3;
        if (this.timers.fireResist > 0) {
          this.addLog(`The ${mon.name}'s flames don't faze you!`, 'info');
          this.emit('monsterBreath', {
            fromX: x, fromY: y, toX: this.px, toY: this.py,
            element: 'fire', heavy, dmg: 0, resisted: true, monName: mon.name, monId: m,
          });
          this.emit('sfx', { name: 'fire' });
          return false;
        }
        const dmg = Math.max(0, (att === 2 ? rnd(15) + 8 : rnd(20) + 25) - s.ac);
        this.addLog(`The ${mon.name} breathes fire for ${dmg} damage!`, 'danger');
        this.emit('monsterBreath', {
          fromX: x, fromY: y, toX: this.px, toY: this.py,
          element: 'fire', heavy, dmg, resisted: false, monName: mon.name, monId: m,
        });
        this.emit('sfx', { name: 'fire' });
        if (dmg > 0) this.loseHp(dmg, { customFx: true });
        return false;
      }
      case 4: // sting strength
        if (s.str > 3) {
          s.str--;
          lunge();
          this.addLog(`The ${mon.name} stings you — you feel weaker!`, 'warn');
          this.emit('playerDebuff', { x: this.px, y: this.py, color: '#84cc16', label: '-1 STR' });
          this.emit('sfx', { name: 'hurt' });
        }
        return false;
      case 5: { // cold breath
        const dmg = Math.max(0, rnd(15) + 18 - s.ac);
        this.addLog(`The ${mon.name} blasts you with frost for ${dmg} damage!`, 'danger');
        this.emit('monsterBreath', {
          fromX: x, fromY: y, toX: this.px, toY: this.py,
          element: 'frost', heavy: true, dmg, resisted: false, monName: mon.name, monId: m,
        });
        this.emit('sfx', { name: 'frost' });
        if (dmg > 0) this.loseHp(dmg, { customFx: true });
        return false;
      }
      case 6: { // level drain
        const prevLv = s.level;
        lunge();
        this.addLog(`The ${mon.name} drains your life energy!`, 'danger');
        this.loseLevel();
        if (m === MON_ID.DEMONPRINCE) this.loseMaxSpells(1);
        if (m === MON_ID.LUCIFER) {
          this.loseLevel();
          this.loseMaxSpells(2);
          for (const k of ['str', 'int', 'wis', 'con', 'dex', 'cha']) {
            s[k] = Math.max(3, s[k] - 1);
          }
          this.recalc();
        }
        const lost = prevLv - s.level;
        this.emit('playerDebuff', {
          x: this.px,
          y: this.py,
          color: '#a855f7',
          label: lost > 0 ? `-${lost} LV` : 'DRAINED!',
        });
        this.emit('sfx', { name: 'hurt' });
        return false;
      }
      case 7: { // water gusher
        const dmg = Math.max(0, rnd(15) + 25 - s.ac);
        this.addLog(`The ${mon.name} hits you with a pressurized water gusher (${dmg} dmg)!`, 'danger');
        this.emit('monsterBreath', {
          fromX: x, fromY: y, toX: this.px, toY: this.py,
          element: 'water', heavy: true, dmg, resisted: false, monName: mon.name, monId: m,
        });
        this.emit('sfx', { name: 'water' });
        if (dmg > 0) this.loseHp(dmg, { customFx: true });
        return false;
      }
      case 8: { // leprechaun steal gold
        if (this.passives.noTheft > 0) return false;
        let stolen = 0;
        if (s.gold > 0) {
          stolen = s.gold > 32767 ? (s.gold >> 1) : rnd(1 + (s.gold >> 1));
          s.gold = Math.max(0, s.gold - stolen);
          this.addLog(`The ${mon.name} snatches ${stolen} gold and vanishes!`, 'warn');
        }
        this.emit('monsterTheft', {
          fromX: x,
          fromY: y,
          x: this.px,
          y: this.py,
          label: stolen > 0 ? `-${stolen} gp` : '',
        });
        this.emit('sfx', { name: 'teleport' });
        lv.mon[x][y] = 0; lv.hitp[x][y] = 0;
        return true;
      }
      case 9: { // disenchant
        for (let tries = 0; tries < 25; tries++) {
          const idx = rund(IVENSIZE);
          const it = this.iven[idx];
          if (it && it.arg > 0 && it.obj !== OBJ.OSCROLL && it.obj !== OBJ.OPOTION) {
            const lost = Math.min(3, it.arg);
            it.arg = Math.max(0, it.arg - 3);
            this.adjustStatRing(it.obj, -lost);
            this.addLog(`The ${mon.name} disenchants your ${OBJECT_NAMES[it.obj]}!`, 'warn');
            this.emit('monsterPsionics', {
              fromX: x, fromY: y, toX: this.px, toY: this.py,
              dmg: 0, variant: 'disenchant', lost, monName: mon.name, monId: m,
            });
            this.emit('sfx', { name: 'disenchant' });
            this.recalc();
            return false;
          }
        }
        return false;
      }
      case 10: { // barbed tail
        lunge();
        const dmg = Math.max(0, rnd(25) - s.ac);
        this.addLog(`The ${mon.name} whips you with its barbed tail (${dmg} dmg)!`, 'danger');
        if (dmg > 0) this.loseHp(dmg);
        return false;
      }
      case 11: // confuse
        this.applyCurse('confuse', 10 + rnd(10), `${mon.name} gaze`);
        this.addLog(`The ${mon.name}'s gaze confuses you!`, 'warn');
        this.emit('monsterPsionics', {
          fromX: x, fromY: y, toX: this.px, toY: this.py,
          dmg: 0, variant: 'confuse', monName: mon.name, monId: m,
        });
        this.emit('sfx', { name: 'confuse' });
        return false;
      case 12: { // spirit naga random special
        const picks = [1, 2, 3, 5, 6, 8, 9, 11, 13, 14];
        return this.specialAttack(picks[rund(picks.length)], x, y, mon);
      }
      case 13: { // psionics
        const dmg = Math.max(0, rnd(15) + 30 - s.ac);
        this.addLog(`The ${mon.name} batters your mind with psionics (${dmg} dmg)!`, 'danger');
        this.emit('monsterPsionics', {
          fromX: x, fromY: y, toX: this.px, toY: this.py,
          dmg, monName: mon.name, monId: m,
        });
        this.emit('sfx', { name: 'psionic' });
        if (dmg > 0) this.loseHp(dmg, { customFx: true });
        return false;
      }
      case 14: { // nymph steal item
        if (this.passives.noTheft > 0) return false;
        const candidates = [];
        for (let i = 0; i < IVENSIZE; i++) {
          if (this.iven[i] && i !== this.wear && i !== this.wield && i !== this.shield) candidates.push(i);
        }
        if (candidates.length > 0 && lv.stolen[x][y].length < 6) {
          const pick = candidates[rund(candidates.length)];
          const it = this.iven[pick];
          this.removeItemEffects(it.obj, it.arg);
          lv.stolen[x][y].push(it);
          this.iven[pick] = null;
          this.recalc();
          this.addLog(`The ${mon.name} steals ${this.itemLabel(it.obj, it.arg)} and teleports away!`, 'warn');
          this.emit('monsterTheft', {
            fromX: x,
            fromY: y,
            x: this.px,
            y: this.py,
            label: 'STOLEN!',
          });
          this.emit('sfx', { name: 'teleport' });
          this.teleportMonster(x, y);
          return true;
        }
        return false;
      }
      case 15:
      case 16: {
        lunge();
        const dmg = Math.max(0, (att === 15 ? rnd(10) + 5 : rnd(15) + 10) - s.ac);
        this.addLog(`The ${mon.name} bites you for ${dmg} damage!`, 'danger');
        if (dmg > 0) this.loseHp(dmg);
        return false;
      }
    }
    return false;
  }

  // ==================== HP / XP / REGEN / DEATH ====================

  raiseXp(amount) {
    const s = this.stats;
    const prev = s.level;
    s.xp += amount;
    while (s.level < MAXPLEVEL && s.xp >= SKILL_XP[s.level]) {
      const tmp = (s.con - this.difficulty) >> 1;
      s.level++;
      const hpGain = rnd(3) + rnd(tmp > 0 ? tmp : 1) + (s.level < 7 - this.difficulty ? (s.con >> 2) : 0);
      s.hpMax += hpGain;
      s.hp += hpGain;
      const spGain = rund(3);
      s.spellMax += spGain;
      s.spells += spGain;
    }
    if (s.level !== prev) {
      this.addLog(`Welcome to Level ${s.level} — ${this.rankTitle}!`, 'important');
      this.emit('sfx', { name: 'levelup' });
      this.emit('floatingText', { x: this.px, y: this.py, text: `LEVEL ${s.level}!`, color: '#34d399' });
    }
  }

  raiseLevel() {
    if (this.stats.level < MAXPLEVEL) {
      this.raiseXp(Math.max(1, SKILL_XP[this.stats.level] - this.stats.xp));
    }
  }

  loseMaxHp(amt) {
    if (amt <= 0) return;
    const s = this.stats;
    s.hpMax = Math.max(1, s.hpMax - amt);
    s.hp = Math.max(1, s.hp - amt);
    if (s.hp > s.hpMax) s.hp = s.hpMax;
  }

  loseMaxSpells(amt) {
    if (amt <= 0) return;
    const s = this.stats;
    s.spellMax = Math.max(0, s.spellMax - amt);
    s.spells = Math.max(0, s.spells - amt);
    if (s.spells > s.spellMax) s.spells = s.spellMax;
  }

  loseXp(amount) {
    const s = this.stats;
    const prev = s.level;
    s.xp = Math.max(0, s.xp - amount);
    while (s.level > 1 && s.xp < SKILL_XP[s.level - 1]) {
      s.level--;
      const tmp = (s.con - this.difficulty) >> 1;
      const hpLoss = rnd(tmp > 0 ? tmp : 1) + (s.level < 7 - this.difficulty ? (s.con >> 2) : 0);
      this.loseMaxHp(hpLoss);
      this.loseMaxSpells(rund(3));
    }
    if (s.level !== prev) {
      this.addLog(`You dropped down to Level ${s.level}!`, 'danger');
    }
  }

  loseLevel() {
    if (this.stats.level > 1) {
      this.loseXp(this.stats.xp - SKILL_XP[this.stats.level - 1] + 1);
    }
  }

  emitPlayerHurt(dmg) {
    if (dmg <= 0) return;
    this.emit('playerHurt', { x: this.px, y: this.py, dmg });
    this.emit('sfx', { name: 'hurt' });
  }

  emitPlayerFall(dmg) {
    this.emit('playerFall', { x: this.px, y: this.py, dmg: Math.max(0, dmg) });
    this.emit('sfx', { name: 'fall' });
  }

  emitHeal(target, x, y, amount, { source = 'heal', monId = 0, subtle = false, showText = true } = {}) {
    this.emit('heal', {
      target,
      x,
      y,
      amount: Math.max(0, amount),
      source,
      ...(monId ? { monId } : {}),
      ...(subtle ? { subtle: true } : {}),
      ...(showText === false ? { showText: false } : {}),
    });
  }

  emitPlayerDrain({ style = 'drain', source = 'fountain' } = {}) {
    this.emit('playerDrain', {
      x: this.px,
      y: this.py,
      style,
      source,
    });
  }

  isMonsterInvisToPlayer(monId) {
    if (this.wizard) return false;
    if (monId === MON_ID.INVISIBLESTALKER && this.timers.seeInvis <= 0) return true;
    if (monId >= MON_ID.DEMONLORD && !this.passives.eyeOfLarn) return true;
    return false;
  }

  isMonsterVisibleAt(x, y, monId = 0) {
    const lv = this.currentLevel;
    if (!lv) return false;
    if (this.wizard) return true;
    if (!lv.know[x]?.[y]) return false;

    const m = monId || lv.mon[x]?.[y] || 0;
    if (this.isMonsterInvisToPlayer(m)) return false;

    if (this.level === 0 || this.timers.awareness > 0 || this.passives.orb) return true;
    const sightRadius = this.timers.blind > 0 ? 0 : 4;
    return Math.hypot(x - this.px, y - this.py) <= sightRadius + 0.8;
  }

  emitMonsterAppear(x, y, monId, { source = 'summon', subtle = false } = {}) {
    this.emit('monsterAppear', {
      x,
      y,
      monId,
      source,
      ...(subtle ? { subtle: true } : {}),
    });

    const shouldPlaySfx = !subtle
      && source !== 'spawn'
      && (source !== 'teleport' || this.isMonsterVisibleAt(x, y, monId))
      && !this.events.some((ev) => ev.type === 'sfx' && ev.name === 'summon');
    if (shouldPlaySfx) {
      this.emit('sfx', { name: 'summon' });
    }
  }

  loseHp(dmg, { customFx = false, saveable = true } = {}) {
    if (dmg <= 0) return;
    this.stats.hp -= dmg;
    if (!customFx) this.emitPlayerHurt(dmg);
    if (this.stats.hp <= 0) {
      this.die(`killed by ${this.lastNum || 'dungeon perils'}`, { saveable });
    }
  }

  die(reason, { saveable = true } = {}) {
    if (saveable && this.stats.lifeProt > 0) {
      this.stats.lifeProt--;
      this.stats.hp = this.stats.hpMax;
      this.addLog('Your Life Protection saves you from certain death!', 'magic');
      this.emit('aoe', { x: this.px, y: this.py, color: '#facc15' });
      this.emitHeal('hero', this.px, this.py, this.stats.hpMax, { source: 'lifeProt', showText: false });
      this.emit('floatingText', { x: this.px, y: this.py, text: 'LIFE SAVED!', color: '#facc15' });
      this.emit('sfx', { name: 'magic' });
      return false;
    }
    this.stats.hp = 0;
    this.state = 'dead';
    this.deathReason = reason;
    this.pendingPrompt = null;
    this.pendingModal = null;
    this._pendingGenocideSp = 0;
    this.addLog(`Alas, you have perished (${reason}).`, 'danger');
    this.emit('playerDied', { x: this.px, y: this.py, reason });
    this.emit('sfx', { name: 'death' });
    this.recordScore(false);
    return true;
  }

  regen() {
    const s = this.stats;
    const t = this.timers;
    if (t.timeStop > 0) { t.timeStop--; return; }

    if (s.str < 3) s.str = 3;
    if (t.hasteSelf <= 0) this.gtime++;

    if (s.hp < s.hpMax && --s.regenCounter <= 0) {
      s.regenCounter = this.isCasualBalance
        ? Math.max(1, 14 + this.difficulty - s.level)
        : Math.max(1, 22 + (this.difficulty << 1) - s.level);
      const before = s.hp;
      s.hp = Math.min(s.hpMax, s.hp + s.regen);
      if (s.hp > before) {
        this.emitHeal('hero', this.px, this.py, s.hp - before, { source: 'regen', subtle: true });
      }
    }
    if (s.spells < s.spellMax && --s.eCounter <= 0) {
      s.eCounter = this.isCasualBalance
        ? Math.max(4, 50 + 2 * (this.difficulty - s.level - s.energy))
        : Math.max(5, 100 + 4 * (this.difficulty - s.level - s.energy));
      s.spells++;
    }

    let needRecalc = false;
    if (t.hero > 0 && --t.hero <= 0) { s.str -= 10; s.int -= 10; s.wis -= 10; s.con -= 10; s.dex -= 10; s.cha -= 10; needRecalc = true; }
    if (t.coked > 0 && --t.coked <= 0) { s.str -= 34; s.int -= 34; s.wis -= 34; s.con -= 34; s.dex -= 34; s.cha -= 34; needRecalc = true; }
    if (t.altPro > 0 && --t.altPro <= 0) { s.moreDefenses -= 3; needRecalc = true; }
    if (t.protection > 0 && --t.protection <= 0) { s.moreDefenses -= 2; needRecalc = true; }
    if (t.dexCount > 0 && --t.dexCount <= 0) { s.dex = Math.max(3, s.dex - 3); needRecalc = true; }
    if (t.strCount > 0 && --t.strCount <= 0) { s.strExtra -= 3; needRecalc = true; }
    if (t.giantStr > 0 && --t.giantStr <= 0) { s.strExtra -= 20; needRecalc = true; }
    if (t.globe > 0 && --t.globe <= 0) { s.moreDefenses -= 10; needRecalc = true; }

    if (t.blind > 0 && --t.blind <= 0) {
      this.curseSources.blind = null;
      this.addLog('Your blindness lifts!', 'info');
    }
    if (t.confuse > 0 && --t.confuse <= 0) {
      this.curseSources.confuse = null;
      this.addLog('You regain your senses.', 'info');
    }
    if (t.halfDam > 0 && --t.halfDam <= 0) {
      this.curseSources.halfDam = null;
      this.addLog('Your nausea fades — full strength restored.', 'info');
    }
    if (t.seeInvis > 0 && !this.hasItem(OBJ.OAMULET) && --t.seeInvis <= 0) this.addLog('Your vision returns to normal.', 'muted');

    for (const k of ['charm', 'invis', 'cancellation', 'wtw', 'hasteSelf', 'aggravate', 'scareMonst', 'stealth', 'holdMonst', 'hasteMonst', 'fireResist', 'spiritPro', 'undeadPro']) {
      if (t[k] > 0 && --t[k] <= 0 && Object.hasOwn(this.curseSources, k)) {
        this.curseSources[k] = null;
      }
    }
    if (t.awareness > 0 && !this.passives.orb) t.awareness--;

    if (t.itching > 0) {
      if (t.itching > 1 && (this.wear >= 0 || this.shield >= 0) && rnd(100) < 50) {
        this.wear = -1; this.shield = -1;
        this.addLog('Maddening itching forces you to tear off your armor!', 'warn');
        needRecalc = true;
      }
      if (--t.itching <= 0) {
        this.curseSources.itching = null;
        this.addLog('The itching subsides.', 'info');
      }
    }
    if (t.clumsiness > 0) {
      if (t.clumsiness > 1 && this.wield >= 0 && this.currentLevel.item[this.px][this.py] === 0 && rnd(100) < 33) {
        this.dropInventorySlot(this.wield, { endTurn: false });
      }
      if (--t.clumsiness <= 0) {
        this.curseSources.clumsiness = null;
        this.addLog('You feel less clumsy.', 'info');
      }
    }

    if (needRecalc) this.recalc();
  }

  adjustTime(delta) {
    for (const k of TIME_CHANGE_KEYS) {
      if (this.timers[k] > 0) {
        if (this.timers[k] < delta + 1) {
          this.timers[k] = 1;
        } else {
          this.timers[k] -= delta;
        }
      }
    }
    this.regen();
  }

  // ==================== TOWN SERVICES (STORE / BANK / COLLEGE / TRADING / LRS / PAD) ====================

  buyDndItem(index) {
    const entry = this.dndStore[index];
    if (!entry || entry.qty <= 0) return 'Out of stock.';
    if (this.outstandingTaxes > 0) return 'The LRS has frozen your store privileges until you pay your taxes.';
    if (this.pocketFull()) return "You can't carry anything more!";
    const cost = entry.price * 10;
    if (this.stats.gold < cost) return `Not enough gold (need ${cost} gp).`;

    this.stats.gold -= cost;
    entry.qty--;
    if (entry.idKnown === 'potion') this.potionKnown[entry.arg] = true;
    if (entry.idKnown === 'scroll') this.scrollKnown[entry.arg] = true;
    this.takeItem(entry.obj, entry.arg);
    return `Purchased ${this.itemLabel(entry.obj, entry.arg)} for ${cost} gp!`;
  }

  accrueBankInterest() {
    if (this.stats.bank <= 0 || this.stats.bank >= 1000000) {
      this.lastBankTime = Math.floor(this.gtime / 100) * 100;
      return;
    }
    let mobuls = Math.floor((this.gtime - this.lastBankTime) / 100);
    while (mobuls-- > 0 && this.stats.bank < 1000000) {
      this.stats.bank += Math.floor(this.stats.bank / 877);
    }
    this.lastBankTime = Math.floor(this.gtime / 100) * 100;
  }

  bankDeposit(amt) {
    const v = Math.min(this.stats.gold, Math.max(0, Math.floor(amt)));
    if (v <= 0) return 'Enter a valid gold amount.';
    this.stats.gold -= v;
    this.stats.bank += v;
    this.emit('sfx', { name: 'gold' });
    return `Deposited ${v} gp into your account.`;
  }

  bankWithdraw(amt) {
    const v = Math.min(this.stats.bank, Math.max(0, Math.floor(amt)));
    if (v <= 0) return 'Enter a valid gold amount.';
    this.stats.bank -= v;
    this.stats.gold += v;
    this.emit('sfx', { name: 'gold' });
    return `Withdrew ${v} gp from your account.`;
  }

  getGemAppraisal(slotIdx) {
    const it = this.iven[slotIdx];
    if (!it) return 0;
    if (it.obj === OBJ.OLARNEYE) {
      return Math.max(50000, 250000 - Math.floor((this.gtime * 7) / 100) * 100);
    }
    if (GEM_IDS.has(it.obj)) return it.arg * 100;
    return 0;
  }

  sellGemAtBank(slotIdx) {
    const val = this.getGemAppraisal(slotIdx);
    if (val <= 0) return 'Not a sellable gemstone.';
    const it = this.iven[slotIdx];
    if (it.obj === OBJ.OLARNEYE) this.passives.eyeOfLarn = false;
    if (this.wield === slotIdx) this.wield = -1;
    this.stats.gold += val;
    this.iven[slotIdx] = null;
    this.recalc();
    this.emit('sfx', { name: 'gold' });
    return `Sold ${OBJECT_NAMES[it.obj]} for ${val} gp!`;
  }

  takeCollegeCourse(courseId) {
    const course = COLLEGE_COURSES[courseId];
    if (!course) return 'Invalid course.';
    if (this.coursesTaken[courseId]) return 'You already completed that course.';
    if (course.prereq !== null && !this.coursesTaken[course.prereq]) {
      return `Requires prerequisite: ${COLLEGE_COURSES[course.prereq].name}.`;
    }
    if (this.stats.gold < course.cost) return `Not enough gold (costs ${course.cost} gp).`;

    this.stats.gold -= course.cost;
    this.coursesTaken[courseId] = true;
    const s = this.stats;
    if (courseId === 0) { s.str += 2; s.con += 1; }
    else if (courseId === 1) { s.str += 2; s.con += 2; }
    else if (courseId === 2) { s.int += 2; }
    else if (courseId === 3) { s.int += 2; }
    else if (courseId === 4) { s.cha += 3; }
    else if (courseId === 5) { s.wis += 2; }
    else if (courseId === 6) { s.dex += 3; }
    else if (courseId === 7) { s.int += 1; }

    const turns = course.mobuls * 100;
    this.gtime += turns;
    const hpBefore = s.hp;
    s.hp = s.hpMax;
    if (s.hp > hpBefore) {
      this.emitHeal('hero', this.px, this.py, s.hp - hpBefore, { source: 'college' });
    }
    s.spells = s.spellMax;
    if (this.timers.blind > 0) this.timers.blind = 1;
    if (this.timers.confuse > 0) this.timers.confuse = 1;
    this.adjustTime(turns);
    this.recalc();
    this.emit('sfx', { name: 'levelup' });
    return `Completed ${course.name} (${course.effect})! HP & Spells restored.`;
  }

  getTradeValue(slotIdx) {
    const it = this.iven[slotIdx];
    if (!it) return 0;
    if (it.obj === OBJ.OSCROLL && !this.scrollKnown[it.arg]) return -1;
    if (it.obj === OBJ.OPOTION && !this.potionKnown[it.arg]) return -1;
    if (it.obj === OBJ.OLANCE && this.rambo) return -2;
    if (GEM_IDS.has(it.obj)) return 20 * it.arg;
    if (it.obj === OBJ.OSCROLL) {
      const price = SCROLL_BASE_PRICES[it.arg] || 0;
      return price * 2;
    }
    if (it.obj === OBJ.OPOTION) {
      const price = POTION_BASE_PRICES[it.arg] || 0;
      return price * 2;
    }
    const base = ITEM_BASE_PRICES[it.obj];
    if (!base) return 0;
    let val = it.arg >= 0 ? base * 2 : base;
    for (let k = it.arg; k > 0 && val < 500000; k--) {
      val = Math.floor((14 * (67 + val)) / 10);
    }
    return val;
  }

  sellAtTradingPost(slotIdx) {
    const val = this.getTradeValue(slotIdx);
    if (val === -1) return 'Cannot sell unidentified scrolls or potions.';
    if (val === -2) return "Rambo wouldn't part with his Lance of Death!";
    if (val <= 0) return 'Not authorized to purchase that item.';
    const it = this.iven[slotIdx];
    if (this.wear === slotIdx) this.wear = -1;
    if (this.wield === slotIdx) this.wield = -1;
    if (this.shield === slotIdx) this.shield = -1;
    this.removeItemEffects(it.obj, it.arg);
    this.iven[slotIdx] = null;
    this.stats.gold += val;
    this.recalc();
    this.emit('sfx', { name: 'gold' });
    return `Sold ${this.itemLabel(it.obj, it.arg)} for ${val} gp!`;
  }

  payTaxes(amt) {
    const v = Math.min(this.stats.gold, this.outstandingTaxes, Math.max(0, Math.floor(amt)));
    if (v <= 0) return 'No taxes paid.';
    this.stats.gold -= v;
    this.outstandingTaxes -= v;
    return `Paid ${v} gp in taxes.`;
  }

  buyMcDope(drugIdx) {
    const item = MCDOPE_ITEMS[drugIdx];
    if (!item) return 'Nothing like that here.';
    if (this.drugsBought[drugIdx]) return "Out of stock, man.";
    if (this.pocketFull()) return "You can't carry any more.";
    if (this.stats.gold < item.cost) return `Need ${item.cost} bucks.`;
    this.stats.gold -= item.cost;
    this.drugsBought[drugIdx] = true;
    this.takeItem(item.obj, 0);
    return `Snagged ${item.name} for ${item.cost} gp! Drop it and step on it to use.`;
  }

  // ==================== SAVE / LOAD / SCOREBOARD ====================

  getScore() {
    let score = this.stats.gold + this.stats.bank + this.stats.xp;
    if (this.state === 'won') score += 100000 + this.mobulsLeft * 250;
    return Math.floor(score);
  }

  recordScore(won) {
    try {
      const raw = globalThis.localStorage?.getItem(SCORES_KEY);
      const list = raw ? JSON.parse(raw) : [];
      list.push({
        name: this.playerName,
        cls: this.classDef.name,
        score: this.getScore(),
        level: this.stats.level,
        floor: LEVEL_NAMES[this.level],
        won,
        reason: won ? `Saved daughter (${this.mobulsElapsed} mobuls)` : this.deathReason,
        date: new Date().toISOString().slice(0, 10),
      });
      list.sort((a, b) => b.score - a.score);
      globalThis.localStorage?.setItem(SCORES_KEY, JSON.stringify(list.slice(0, 20)));
    } catch { /* ignore storage errors */ }
  }

  static loadScores() {
    try {
      const raw = globalThis.localStorage?.getItem(SCORES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  static getSlotKey(classId) {
    const cls = CHARACTER_CLASSES.find((c) => c.id === classId) || CHARACTER_CLASSES[5];
    return `${SAVE_SLOT_PREFIX}${cls.id}`;
  }

  static _summarizePayload(p, fallbackClassId = null) {
    if (!p || typeof p !== 'object') return null;
    const cls = CHARACTER_CLASSES.find((c) => c.id === p.classId)
      || (fallbackClassId ? CHARACTER_CLASSES.find((c) => c.id === fallbackClassId) : null)
      || CHARACTER_CLASSES[5];
    const levelIdx = Number.isInteger(p.level) ? p.level : 0;
    const floor = p.stats?.teleFlag ? 'Floor ??' : (LEVEL_NAMES[levelIdx] || 'Town (H)');
    return {
      name: p.playerName || 'Adventurer',
      cls: cls.name,
      classId: cls.id,
      level: Number(p.stats?.level) || 1,
      floor,
      balanceMode: p.balanceMode === 'casual' ? 'casual' : 'classic',
      savedAt: Number.isFinite(Number(p.savedAt)) ? Number(p.savedAt) : 0,
    };
  }

  static migrateLegacySave() {
    try {
      const storage = globalThis.localStorage;
      if (!storage) return;
      const raw = storage.getItem(LEGACY_SAVE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      const cls = CHARACTER_CLASSES.find((c) => c.id === p?.classId) || CHARACTER_CLASSES[5];
      const slotKey = UlarnGame.getSlotKey(cls.id);
      if (!storage.getItem(slotKey)) {
        const migrated = (p && typeof p === 'object') ? { ...p } : {};
        if (!Number.isFinite(Number(migrated.savedAt))) migrated.savedAt = Date.now();
        storage.setItem(slotKey, JSON.stringify(migrated));
      }
      storage.removeItem(LEGACY_SAVE_KEY);
    } catch {
      // Ignore corrupt legacy data
    }
  }

  static getAllSaveSummaries() {
    const summaries = {};
    try {
      UlarnGame.migrateLegacySave();
      const storage = globalThis.localStorage;
      if (!storage) return summaries;
      for (const cls of CHARACTER_CLASSES) {
        const raw = storage.getItem(UlarnGame.getSlotKey(cls.id));
        if (!raw) continue;
        try {
          const p = JSON.parse(raw);
          const summary = UlarnGame._summarizePayload(p, cls.id);
          if (summary) summaries[cls.id] = summary;
        } catch {
          // Ignore corrupt slot
        }
      }
    } catch {
      // Ignore storage access failure
    }
    return summaries;
  }

  static getLatestSaveSummary() {
    const all = UlarnGame.getAllSaveSummaries();
    let latest = null;
    for (const cls of CHARACTER_CLASSES) {
      const summary = all[cls.id];
      if (!summary) continue;
      if (!latest || summary.savedAt > latest.savedAt) {
        latest = summary;
      }
    }
    return latest;
  }

  saveGame() {
    try {
      UlarnGame.migrateLegacySave();
      let maxSavedAt = 0;
      for (const s of Object.values(UlarnGame.getAllSaveSummaries())) {
        if (s.savedAt > maxSavedAt) maxSavedAt = s.savedAt;
      }
      const savedAt = Math.max(Date.now(), maxSavedAt + 1);
      const payload = {
        savedAt,
        playerName: this.playerName,
        classId: this.classId,
        rambo: this.rambo,
        difficulty: this.difficulty,
        balanceMode: this.balanceMode,
        wizard: this.wizard,
        gtime: this.gtime,
        lastBankTime: this.lastBankTime,
        rmst: this.rmst,
        outstandingTaxes: this.outstandingTaxes,
        stats: this.stats,
        timers: this.timers,
        sicknessSource: this.curseSources.halfDam,
        curseSources: { ...this.curseSources },
        passives: this.passives,
        worldFlags: this.worldFlags,
        genocided: [...this.genocided],
        monsterDiary: this.monsterDiary,
        monsterDiarySeq: this.monsterDiarySeq,
        iven: this.iven,
        wear: this.wear,
        wield: this.wield,
        shield: this.shield,
        spellKnown: this.spellKnown,
        scrollKnown: this.scrollKnown,
        potionKnown: this.potionKnown,
        dndStore: this.dndStore,
        coursesTaken: this.coursesTaken,
        drugsBought: this.drugsBought,
        levels: this.levels,
        level: this.level,
        px: this.px,
        py: this.py,
        facing: this.facing,
        diagnosticStats: this.diagnosticStats,
      };
      const slotKey = UlarnGame.getSlotKey(this.classId);
      globalThis.localStorage?.setItem(slotKey, JSON.stringify(payload));
      this.addLog(`Game saved to ${this.classDef.name} slot!`, 'info');
      return true;
    } catch {
      this.addLog('Failed to save game.', 'danger');
      return false;
    }
  }

  static hasSave(classId = null) {
    try {
      UlarnGame.migrateLegacySave();
      if (classId) {
        return Boolean(globalThis.localStorage?.getItem(UlarnGame.getSlotKey(classId)));
      }
      return Boolean(UlarnGame.getLatestSaveSummary());
    } catch {
      return false;
    }
  }

  static getSaveSummary(classId = null) {
    try {
      UlarnGame.migrateLegacySave();
      if (classId) {
        const raw = globalThis.localStorage?.getItem(UlarnGame.getSlotKey(classId));
        if (!raw) return null;
        return UlarnGame._summarizePayload(JSON.parse(raw), classId);
      }
      return UlarnGame.getLatestSaveSummary();
    } catch {
      return null;
    }
  }

  loadGame(classId = null) {
    try {
      UlarnGame.migrateLegacySave();
      const targetClassId = classId || UlarnGame.getLatestSaveSummary()?.classId;
      if (!targetClassId) return false;
      const raw = globalThis.localStorage?.getItem(UlarnGame.getSlotKey(targetClassId));
      if (!raw) return false;
      const p = JSON.parse(raw);
      const cls = CHARACTER_CLASSES.find((c) => c.id === p.classId) || CHARACTER_CLASSES[5];
      this.playerName = p.playerName;
      this.classId = cls.id;
      this.classDef = cls;
      this.rambo = p.rambo;
      this.difficulty = p.difficulty;
      this.balanceMode = p.balanceMode === 'casual' ? 'casual' : 'classic';
      this.wizard = p.wizard;
      this.gtime = p.gtime;
      this.lastBankTime = p.lastBankTime;
      this.rmst = p.rmst;
      this.outstandingTaxes = p.outstandingTaxes || 0;
      this.stats = p.stats;
      this.timers = { blind: 0, confuse: 0, timeStop: 0, ...p.timers };
      for (const k of TIMED_KEYS) {
        if (typeof this.timers[k] !== 'number' || Number.isNaN(this.timers[k])) this.timers[k] = 0;
      }
      const savedSources = (p.curseSources && typeof p.curseSources === 'object') ? p.curseSources : null;
      this.curseSources = {};
      for (const k of CURSE_KEYS) {
        if (this.timers[k] <= 0) {
          this.curseSources[k] = null;
        } else if (savedSources && typeof savedSources[k] === 'string') {
          this.curseSources[k] = savedSources[k];
        } else if (k === 'halfDam' && typeof p.sicknessSource === 'string') {
          this.curseSources[k] = p.sicknessSource;
        } else {
          this.curseSources[k] = null;
        }
      }
      this.passives = p.passives;
      this.worldFlags = p.worldFlags || {};
      this.genocided = new Set(p.genocided || []);
      const restoredDiary = {};
      let maxDiaryOrder = 0;
      if (p.monsterDiary && typeof p.monsterDiary === 'object') {
        for (const [rawId, rec] of Object.entries(p.monsterDiary)) {
          const id = Number(rawId);
          const mon = Number.isInteger(id) && id > 0 ? MONSTERS[id] : null;
          const kills = Number(rec?.kills);
          if (!mon || !mon.name || !Number.isFinite(kills) || kills <= 0) continue;
          const firstOrder = Number.isFinite(Number(rec?.firstOrder)) ? Number(rec.firstOrder) : 0;
          const lastOrder = Number.isFinite(Number(rec?.lastOrder)) ? Number(rec.lastOrder) : firstOrder;
          restoredDiary[id] = {
            kills: Math.floor(kills),
            firstOrder,
            lastOrder,
            seen: rec?.seen !== false,
          };
          if (lastOrder > maxDiaryOrder) maxDiaryOrder = lastOrder;
        }
      }
      this.monsterDiary = restoredDiary;
      this.monsterDiarySeq = Math.max(
        maxDiaryOrder,
        Number.isFinite(Number(p.monsterDiarySeq)) ? Number(p.monsterDiarySeq) : 0,
      );
      this.monsterDiaryUnread = false;
      this.iven = p.iven;
      this.wear = p.wear;
      this.wield = p.wield;
      this.shield = p.shield;
      this.spellKnown = p.spellKnown;
      this.scrollKnown = p.scrollKnown;
      this.potionKnown = p.potionKnown;
      this.dndStore = p.dndStore;
      this.coursesTaken = p.coursesTaken;
      this.drugsBought = p.drugsBought;
      this.levels = p.levels;
      this.level = p.level;
      this.px = p.px;
      this.py = p.py;
      this.facing = p.facing || 1;
      this.diagnosticStats = {
        walkingSteps: Number(p.diagnosticStats?.walkingSteps) || 0,
      };
      this.state = 'playing';
      this.pendingPrompt = null;
      this.pendingModal = null;
      this._pendingGenocideSp = 0;
      this.pendingDirection = null;
      this.log = [];
      this.addLog(`Restored saved adventure of ${this.playerName} on ${this.stats.teleFlag ? 'an unknown floor' : LEVEL_NAMES[this.level]}.`, 'important');
      return true;
    } catch {
      return false;
    }
  }

  shouldConfirmUnload() {
    return this.state === 'playing';
  }
}

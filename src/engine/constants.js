// Authentic Ularn 1.7.0 constants, items, monsters, spells, classes, stores, and tables.

export const MAXX = 67;
export const MAXY = 17;
export const MAXLEVEL = 16;   // Home (0) + Dungeon 1..15
export const MAXVLEVEL = 5;   // Volcano V1..V5
export const NLEVELS = MAXLEVEL + MAXVLEVEL; // 21
export const DBOTTOM = MAXLEVEL - 1; // 15
export const VBOTTOM = MAXLEVEL + MAXVLEVEL - 1; // 20
export const MAXPLEVEL = 100;
export const IVENSIZE = 26;
export const TIMELIMIT = 40000; // 400 mobuls (100 turns = 1 mobul)
export const MAXMONST = 57;
export const TOWN_FOUNTAIN_MAX_USES = 5;

export const LEVEL_NAMES = [
  'Town (H)', 'Dungeon 1', 'Dungeon 2', 'Dungeon 3', 'Dungeon 4', 'Dungeon 5',
  'Dungeon 6', 'Dungeon 7', 'Dungeon 8', 'Dungeon 9', 'Dungeon 10', 'Dungeon 11',
  'Dungeon 12', 'Dungeon 13', 'Dungeon 14', 'Dungeon 15',
  'Volcano V1', 'Volcano V2', 'Volcano V3', 'Volcano V4', 'Volcano V5',
];

export const LEVEL_SHORT = [
  'H', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15',
  'V1', 'V2', 'V3', 'V4', 'V5',
];

// Direction offsets (index 1..8 match Ularn diroffx / diroffy)
export const DIR_OFF = [
  [0, 0],   // 0: stay
  [0, 1],   // 1: south (j)
  [1, 0],   // 2: east  (l)
  [0, -1],  // 3: north (k)
  [-1, 0],  // 4: west  (h)
  [1, -1],  // 5: northeast (u)
  [-1, -1], // 6: northwest (y)
  [1, 1],   // 7: southeast (n)
  [-1, 1],  // 8: southwest (b)
];

// Object IDs (matching src/itm.h)
export const OBJ = {
  NONE: 0,
  OALTAR: 1,
  OTHRONE: 2,
  OORB: 3,
  OPIT: 4,
  OSTAIRSUP: 5,
  OELEVATORUP: 6,
  OFOUNTAIN: 7,
  OSTATUE: 8,
  OTELEPORTER: 9,
  OSCHOOL: 10,
  OMIRROR: 11,
  ODNDSTORE: 12,
  OSTAIRSDOWN: 13,
  OELEVATORDOWN: 14,
  OBANK2: 15,
  OBANK: 16,
  ODEADFOUNTAIN: 17,
  OGOLDPILE: 18,
  OOPENDOOR: 19,
  OCLOSEDDOOR: 20,
  OWALL: 21,
  OLARNEYE: 22,
  OPLATE: 23,
  OCHAIN: 24,
  OLEATHER: 25,
  OSWORDofSLASHING: 26,
  OHAMMER: 27,
  OSWORD: 28,
  O2SWORD: 29,
  OSPEAR: 30,
  ODAGGER: 31,
  ORINGOFEXTRA: 32,
  OREGENRING: 33,
  OPROTRING: 34,
  OENERGYRING: 35,
  ODEXRING: 36,
  OSTRRING: 37,
  OCLEVERRING: 38,
  ODAMRING: 39,
  OBELT: 40,
  OSCROLL: 41,
  OPOTION: 42,
  OBOOK: 43,
  OCHEST: 44,
  OAMULET: 45,
  OORBOFDRAGON: 46,
  OSPIRITSCARAB: 47,
  OCUBEofUNDEAD: 48,
  ONOTHEFT: 49,
  ODIAMOND: 50,
  ORUBY: 51,
  OEMERALD: 52,
  OSAPPHIRE: 53,
  OENTRANCE: 54,
  OVOLDOWN: 55,
  OVOLUP: 56,
  OBATTLEAXE: 57,
  OLONGSWORD: 58,
  OFLAIL: 59,
  ORING: 60,
  OSTUDLEATHER: 61,
  OSPLINT: 62,
  OPLATEARMOR: 63,
  OSSPLATE: 64,
  OLANCE: 65,
  OTRAPARROW: 66,
  OTRAPARROWIV: 67,
  OSHIELD: 68,
  OHOME: 69,
  OMAXGOLD: 70,
  OKGOLD: 71,
  ODGOLD: 72,
  OIVDARTRAP: 73,
  ODARTRAP: 74,
  OTRAPDOOR: 75,
  OIVTRAPDOOR: 76,
  OTRADEPOST: 77,
  OIVTELETRAP: 78,
  ODEADTHRONE: 79,
  OANNIHILATION: 80,
  OTHRONE2: 81,
  OLRS: 82,
  OCOOKIE: 83,
  OURN: 84,
  OBRASSLAMP: 85,
  OHANDofFEAR: 86,
  OSPHTALISMAN: 87,
  OWWAND: 88,
  OPSTAFF: 89,
  OVORPAL: 90,
  OSLAYER: 91,
  OELVENCHAIN: 92,
  OSPEED: 93,
  OACID: 94,
  OHASH: 95,
  OSHROOMS: 96,
  OCOKE: 97,
  OPAD: 98,
};

export const OBJECT_NAMES = {
  0: '',
  1: 'a holy altar',
  2: 'a jewel-encrusted throne',
  3: 'an Orb of Enlightenment',
  4: 'a pit',
  5: 'a staircase leading upwards',
  6: 'an express elevator going up',
  7: 'a bubbling fountain',
  8: 'a Himmel statue',
  9: 'a teleport trap',
  10: 'the College of Ularn',
  11: 'a mirror',
  12: 'the DND Store',
  13: 'a staircase going down',
  14: 'an express elevator going down',
  15: 'the 8th-level branch of the Bank of Ularn',
  16: 'the First National Bank of Ularn',
  17: 'a dead fountain',
  18: 'gold',
  19: 'an open door',
  20: 'a closed door',
  21: 'a wall',
  22: 'The Eye of Larn',
  23: 'plate mail',
  24: 'chain mail',
  25: 'leather armor',
  26: 'a Sword of Slashing',
  27: "Bessman's Flailing Hammer",
  28: 'a sunsword',
  29: 'a two-handed sword',
  30: 'a spear',
  31: 'a dagger',
  32: 'a ring of extra regeneration',
  33: 'a ring of regeneration',
  34: 'a ring of protection',
  35: 'an energy ring',
  36: 'a ring of dexterity',
  37: 'a ring of strength',
  38: 'a ring of cleverness',
  39: 'a ring of increase damage',
  40: 'a belt of striking',
  41: 'a magic scroll',
  42: 'a magic potion',
  43: 'a spellbook',
  44: 'a chest',
  45: 'an amulet of invisibility',
  46: 'an Orb of Dragon Slaying',
  47: 'a Scarab of Negate Spirit',
  48: 'a Cube of Undead Control',
  49: 'a Device of Theft-Prevention',
  50: 'a brilliant diamond',
  51: 'a ruby',
  52: 'an enchanting emerald',
  53: 'a sparkling sapphire',
  54: 'the Dungeon Entrance',
  55: 'a volcanic shaft leading downward',
  56: 'the base of a volcanic shaft',
  57: 'a battle axe',
  58: 'a longsword',
  59: 'a flail',
  60: 'ring mail',
  61: 'studded leather armor',
  62: 'splint mail',
  63: 'plate armor',
  64: 'stainless plate armor',
  65: 'a Lance of Death',
  66: 'an arrow trap',
  67: 'an arrow trap',
  68: 'a shield',
  69: 'Your Home',
  70: 'gold',
  71: 'gold',
  72: 'gold',
  73: 'a dart trap',
  74: 'a dart trap',
  75: 'a trapdoor',
  76: 'a trapdoor',
  77: 'the Ularn Trading Post',
  78: 'a teleport trap',
  79: 'a massive throne',
  80: 'a Sphere of Annihilation',
  81: 'a jewel-encrusted throne',
  82: 'the Ularn Revenue Service (LRS)',
  83: 'a fortune cookie',
  84: 'a golden urn',
  85: 'a brass lamp',
  86: 'The Hand of Fear',
  87: 'The Talisman of the Sphere',
  88: 'a Wand of Wonder',
  89: 'a Staff of Power',
  90: 'the Vorpal Blade',
  91: 'Slayer',
  92: 'elven chain',
  93: 'some speed',
  94: 'some LSD',
  95: 'some hashish',
  96: 'some magic mushrooms',
  97: 'some cocaine',
  98: "Dealer McDope's Pad",
};

export const ARMOR_AC = {
  [OBJ.OSHIELD]: 2,
  [OBJ.OLEATHER]: 2,
  [OBJ.OSTUDLEATHER]: 3,
  [OBJ.ORING]: 5,
  [OBJ.OCHAIN]: 6,
  [OBJ.OSPLINT]: 7,
  [OBJ.OPLATE]: 9,
  [OBJ.OPLATEARMOR]: 10,
  [OBJ.OSSPLATE]: 12,
  [OBJ.OELVENCHAIN]: 15,
};

export const WEAPON_WC = {
  [OBJ.ODAGGER]: 3,
  [OBJ.OBELT]: 7,
  [OBJ.OSHIELD]: 8,
  [OBJ.OPSTAFF]: 10,
  [OBJ.OSPEAR]: 10,
  [OBJ.OFLAIL]: 14,
  [OBJ.OBATTLEAXE]: 17,
  [OBJ.OLANCE]: 20,
  [OBJ.OLONGSWORD]: 22,
  [OBJ.OVORPAL]: 22,
  [OBJ.O2SWORD]: 26,
  [OBJ.OSWORDofSLASHING]: 30,
  [OBJ.OSLAYER]: 30,
  [OBJ.OSWORD]: 32,
  [OBJ.OHAMMER]: 35,
};

export const ARMOR_IDS = new Set([
  OBJ.OLEATHER, OBJ.OSTUDLEATHER, OBJ.ORING, OBJ.OCHAIN, OBJ.OSPLINT,
  OBJ.OPLATE, OBJ.OPLATEARMOR, OBJ.OSSPLATE, OBJ.OELVENCHAIN,
]);

export const WEAPON_IDS = new Set([
  OBJ.ODAGGER, OBJ.OSPEAR, OBJ.OFLAIL, OBJ.OBATTLEAXE, OBJ.OLONGSWORD,
  OBJ.O2SWORD, OBJ.OSWORD, OBJ.OLANCE, OBJ.OSWORDofSLASHING, OBJ.OHAMMER,
  OBJ.OVORPAL, OBJ.OSLAYER, OBJ.OPSTAFF,
]);

export const POWERFUL_WEAPON_IDS = new Set([
  OBJ.OSWORD,
  OBJ.OSWORDofSLASHING,
  OBJ.OHAMMER,
  OBJ.OVORPAL,
  OBJ.OSLAYER,
  OBJ.OPSTAFF,
]);

export const GEM_IDS = new Set([
  OBJ.ODIAMOND, OBJ.ORUBY, OBJ.OEMERALD, OBJ.OSAPPHIRE,
]);

// Weapons that can dull below 0 and disintegrate at -10 (matches C monster.c:1228-1252)
export const DULLABLE_WEAPONS = new Set([
  OBJ.OSLAYER, OBJ.ODAGGER, OBJ.OSPEAR, OBJ.OFLAIL, OBJ.OBATTLEAXE,
  OBJ.OLONGSWORD, OBJ.O2SWORD, OBJ.OLANCE, OBJ.OHAMMER, OBJ.OVORPAL, OBJ.OBELT,
]);

export const BUILDING_IDS = new Set([
  OBJ.OHOME, OBJ.OENTRANCE, OBJ.OVOLDOWN, OBJ.ODNDSTORE, OBJ.OBANK,
  OBJ.OBANK2, OBJ.OSCHOOL, OBJ.OTRADEPOST, OBJ.OLRS, OBJ.OPAD,
]);

export const SCROLLS = [
  'enchant armor', 'enchant weapon', 'enlightenment', 'blank paper',
  'create monster', 'create artifact', 'aggravate monsters', 'time warp',
  'teleportation', 'expanded awareness', 'haste monsters', 'monster healing',
  'spirit protection', 'undead protection', 'stealth', 'magic mapping',
  'hold monsters', 'gem perfection', 'spell extension', 'identify',
  'remove curse', 'annihilation', 'pulverization', 'life protection',
];

export const POTIONS = [
  'sleep', 'healing', 'raise level', 'increase ability', 'wisdom', 'strength',
  'raise charisma', 'dizziness', 'learning', 'gold detection', 'monster detection',
  'forgetfulness', 'water', 'blindness', 'confusion', 'heroism', 'sturdiness',
  'giant strength', 'fire resistance', 'treasure finding', 'instant healing',
  'cure dianthroritis', 'poison', 'see invisible',
];

export const SCROLL_PROB = [
  0,0,0,0, 1,1,1,1,1, 2,2,2,2,2,2, 3,3,3,3,3, 4,4,4, 5,5,5,5,5,
  6,6,6,6,6, 7,7,7,7, 8,8,8, 9,9,9,9, 10,10,10,10, 11,11,11,
  12,12,12, 13,13,13,13, 14,14, 15,15, 16,16,16, 17,17, 18,18,
  19,19,19, 20,20,20,20, 21, 22,22,22, 23,
];

export const POTION_PROB = [
  0,0, 1,1,1, 2, 3,3, 4,4, 5,5, 6,6, 7,7, 8, 9,9,9, 10,10,10,
  11,11, 12,12, 13, 14, 15, 16, 17, 18, 19,19, 20,20, 22,22, 23,23,
];

export const NLPTS = [0,0,0,0,0,1,1,2,2,3,3,4,5,6,7];
export const NCH = [0,0,0,1,1,1,2,2,3,4,5];
export const NPLT = [0,0,0,0,1,1,2,2,3,4,5];
export const NDGG = [0,0,0,1,1,1,1,2,2,3,3,4,5];
export const NSW = [0,0,0,0,0,0,1,1,1,1,1,2,3,4,5];

export const SPLEV = [1,4,7,11,15,20,24,28,30,32,33,34,35,36,37,38,38,38,38,38,38];

// target: 'self' | 'dir' | 'missile' | 'omni' | 'special'
export const SPELLS = [
  { code: 'pro', name: 'Protection',           desc: 'Generates a +2 protection field',                             target: 'self', color: '#38bdf8' },
  { code: 'mle', name: 'Magic Missile',        desc: 'Hurls a magical bolt of arcane energy',                       target: 'missile', color: '#60a5fa' },
  { code: 'dex', name: 'Dexterity',            desc: 'Adds +3 to dexterity for a time',                             target: 'self', color: '#2dd4bf' },
  { code: 'sle', name: 'Sleep',                desc: 'Puts an adjacent foe to sleep and strikes them',              target: 'dir', color: '#a5b4fc' },
  { code: 'chm', name: 'Charm Monster',        desc: 'Monsters may be awed at your magnificence',                   target: 'self', color: '#f472b6' },
  { code: 'ssp', name: 'Sonic Spear',          desc: 'Emits a piercing beam of screeching sound',                   target: 'missile', color: '#e879f9' },
  { code: 'web', name: 'Web',                  desc: 'Entangles an adjacent enemy in sticky threads',               target: 'dir', color: '#e2e8f0' },
  { code: 'str', name: 'Strength',             desc: 'Adds +3 to strength for a time',                              target: 'self', color: '#f97316' },
  { code: 'enl', name: 'Enlightenment',        desc: 'Reveals a large area of the dungeon around you',              target: 'self', color: '#fde047' },
  { code: 'hel', name: 'Healing',              desc: 'Restores a generous amount of hit points',                    target: 'self' },
  { code: 'cbl', name: 'Cure Blindness',       desc: 'Restores sight to the blinded caster',                        target: 'self', color: '#fef08a' },
  { code: 'cre', name: 'Create Monster',       desc: 'Summons a monster nearby',                                    target: 'self' },
  { code: 'pha', name: 'Phantasmal Forces',    desc: 'Creates deadly illusions before an adjacent monster',         target: 'dir', color: '#c084fc' },
  { code: 'inv', name: 'Invisibility',         desc: 'Renders the caster invisible to most foes',                   target: 'self', color: '#e2e8f0' },
  { code: 'bal', name: 'Fireball',             desc: 'Launches a blazing fireball down a corridor',                 target: 'missile', color: '#f97316' },
  { code: 'cld', name: 'Cone of Cold',         desc: 'Sends forth a freezing blast of ice',                         target: 'missile', color: '#38bdf8' },
  { code: 'ply', name: 'Polymorph',            desc: 'Transforms an adjacent monster into another species',         target: 'dir' },
  { code: 'can', name: 'Cancellation',         desc: 'Stops monsters from using special attacks',                   target: 'self', color: '#a855f7' },
  { code: 'has', name: 'Haste Self',           desc: 'Speeds up your actions relative to monsters',                 target: 'self', color: '#facc15' },
  { code: 'ckl', name: 'Cloud Kill',           desc: 'Engulfs all adjacent foes in poisonous gas',                  target: 'omni', color: '#84cc16' },
  { code: 'vpr', name: 'Vaporize Rock',        desc: 'Turns adjacent walls to air (avoid casting near altars!)',    target: 'self', color: '#94a3b8' },
  { code: 'dry', name: 'Dehydration',          desc: 'Shrivels an adjacent creature with intense dryness',          target: 'dir', color: '#f59e0b' },
  { code: 'lit', name: 'Lightning',            desc: 'Fires a crackling bolt of lightning',                         target: 'missile', color: '#fde047' },
  { code: 'drl', name: 'Drain Life',           desc: 'Sacrifices half your HP to deal double damage to a foe',      target: 'dir' },
  { code: 'glo', name: 'Invulnerability',      desc: 'Surrounds you with a +10 AC globe (costs 1 INT)',             target: 'self', color: '#facc15' },
  { code: 'flo', name: 'Flood',                desc: 'Drowns adjacent enemies in a rushing deluge',                 target: 'omni', color: '#0ea5e9' },
  { code: 'fgr', name: 'Finger of Death',      desc: 'Calls on your deity to stop an enemy\'s heart',               target: 'dir', color: '#dc2626' },
  { code: 'sca', name: 'Scare Monster',        desc: 'Terrifies monsters so they flee in panic',                    target: 'self', color: '#ef4444' },
  { code: 'hld', name: 'Hold Monster',         desc: 'Freezes monsters in their tracks',                            target: 'self', color: '#38bdf8' },
  { code: 'stp', name: 'Time Stop',            desc: 'Halts all dungeon movement for a limited duration',           target: 'self', color: '#818cf8' },
  { code: 'tel', name: 'Teleport Away',        desc: 'Teleports an adjacent monster elsewhere on the level',        target: 'dir', color: '#38bdf8' },
  { code: 'mfi', name: 'Magic Fire',           desc: 'Creates a curtain of flames around the caster',               target: 'omni', color: '#ef4444' },
  { code: 'mkw', name: 'Make a Wall',          desc: 'Raises a solid stone wall in an adjacent tile',               target: 'dir', color: '#94a3b8' },
  { code: 'sph', name: 'Sphere of Annihilation', desc: 'Conjures a drifting void sphere that destroys everything',  target: 'dir' },
  { code: 'gen', name: 'Genocide',             desc: 'Erases a chosen monster species from the dungeon',            target: 'self' },
  { code: 'sum', name: 'Summon Demon',         desc: 'Calls a demon to strike an adjacent foe (risky!)',            target: 'dir', color: '#f97316' },
  { code: 'wtw', name: 'Walk Through Walls',   desc: 'Lets you phase straight through stone walls',                 target: 'self', color: '#67e8f9' },
  { code: 'alt', name: 'Alter Reality',        desc: 'Reshapes the entire current dungeon level',                   target: 'self' },
  { code: 'per', name: 'Permanence',           desc: 'Makes active buff spells permanent (costs 1 INT)',            target: 'self', color: '#fbbf24' },
];

export const MONST_LEVEL = [5, 11, 17, 22, 27, 33, 39, 42, 46, 50, 53, 56];

export const FL_NONE = 0;
export const FL_GENOCIDED = 1;
export const FL_HEAD = 2;
export const FL_NOBEHEAD = 4;

export const MONSTERS = [
  { id: 0,  name: '',                    lv: 0,  ac: 0,    dam: 0,   att: 0,  int: 1,   gold: 0,    hp: 0,     exp: 0,       flags: 0, kind: 'none', color: '#fff' },
  { id: 1,  name: 'lemming',             lv: 1,  ac: 0,    dam: 0,   att: 0,  int: 3,   gold: 0,    hp: 1,     exp: 1,       flags: 2, kind: 'rodent', color: '#e2c090' },
  { id: 2,  name: 'gnome',               lv: 1,  ac: 10,   dam: 1,   att: 0,  int: 8,   gold: 30,   hp: 2,     exp: 2,       flags: 2, kind: 'goblin', color: '#6b9080' },
  { id: 3,  name: 'hobgoblin',           lv: 1,  ac: 13,   dam: 2,   att: 0,  int: 5,   gold: 25,   hp: 3,     exp: 2,       flags: 2, kind: 'goblin', color: '#c97a40' },
  { id: 4,  name: 'jackal',              lv: 1,  ac: 7,    dam: 1,   att: 0,  int: 4,   gold: 0,    hp: 1,     exp: 1,       flags: 2, kind: 'beast', color: '#8a5228' },
  { id: 5,  name: 'kobold',              lv: 1,  ac: 15,   dam: 1,   att: 0,  int: 7,   gold: 10,   hp: 1,     exp: 1,       flags: 2, kind: 'goblin', color: '#b86f42' },
  { id: 6,  name: 'orc',                 lv: 2,  ac: 15,   dam: 3,   att: 0,  int: 9,   gold: 40,   hp: 5,     exp: 2,       flags: 2, kind: 'orc', color: '#588157' },
  { id: 7,  name: 'snake',               lv: 2,  ac: 10,   dam: 1,   att: 0,  int: 3,   gold: 0,    hp: 3,     exp: 1,       flags: 2, kind: 'serpent', color: '#52b788' },
  { id: 8,  name: 'giant centipede',     lv: 2,  ac: 13,   dam: 1,   att: 4,  int: 3,   gold: 0,    hp: 2,     exp: 2,       flags: 2, kind: 'centipede', color: '#bc4749' },
  { id: 9,  name: 'jaculi',              lv: 2,  ac: 9,    dam: 1,   att: 0,  int: 3,   gold: 0,    hp: 2,     exp: 1,       flags: 2, kind: 'serpent', color: '#99d98c' },
  { id: 10, name: 'troglodyte',          lv: 2,  ac: 10,   dam: 2,   att: 0,  int: 5,   gold: 80,   hp: 5,     exp: 3,       flags: 2, kind: 'orc', color: '#7c6a0a' },
  { id: 11, name: 'giant ant',           lv: 2,  ac: 8,    dam: 1,   att: 4,  int: 4,   gold: 0,    hp: 5,     exp: 4,       flags: 2, kind: 'insect', color: '#9b2226' },
  { id: 12, name: 'floating eye',        lv: 3,  ac: 8,    dam: 2,   att: 0,  int: 3,   gold: 0,    hp: 7,     exp: 2,       flags: 0, kind: 'eye', color: '#38bdf8' },
  { id: 13, name: 'leprechaun',          lv: 3,  ac: 3,    dam: 0,   att: 8,  int: 3,   gold: 1500, hp: 15,    exp: 40,      flags: 2, kind: 'leprechaun', color: '#22c55e' },
  { id: 14, name: 'nymph',               lv: 3,  ac: 3,    dam: 0,   att: 14, int: 9,   gold: 0,    hp: 20,    exp: 40,      flags: 2, kind: 'nymph', color: '#f472b6' },
  { id: 15, name: 'quasit',              lv: 3,  ac: 5,    dam: 3,   att: 0,  int: 3,   gold: 0,    hp: 14,    exp: 10,      flags: 2, kind: 'imp', color: '#a855f7' },
  { id: 16, name: 'rust monster',        lv: 3,  ac: 5,    dam: 0,   att: 1,  int: 3,   gold: 0,    hp: 18,    exp: 20,      flags: 2, kind: 'rust_monster', color: '#d97706' },
  { id: 17, name: 'zombie',              lv: 3,  ac: 12,   dam: 3,   att: 0,  int: 3,   gold: 0,    hp: 9,     exp: 7,       flags: 2, kind: 'undead', color: '#6b7280' },
  { id: 18, name: 'assassin bug',        lv: 4,  ac: 4,    dam: 3,   att: 0,  int: 3,   gold: 0,    hp: 23,    exp: 13,      flags: 2, kind: 'insect', color: '#3f6212' },
  { id: 19, name: 'bitbug',              lv: 4,  ac: 5,    dam: 4,   att: 15, int: 5,   gold: 40,   hp: 24,    exp: 33,      flags: 2, kind: 'insect', color: '#92400e' },
  { id: 20, name: 'hell hound',          lv: 4,  ac: 5,    dam: 2,   att: 2,  int: 6,   gold: 0,    hp: 20,    exp: 33,      flags: 2, kind: 'beast', color: '#dc2626' },
  { id: 21, name: 'ice lizard',          lv: 4,  ac: 11,   dam: 3,   att: 10, int: 6,   gold: 50,   hp: 19,    exp: 23,      flags: 2, kind: 'ice_lizard', color: '#7dd3fc' },
  { id: 22, name: 'centaur',             lv: 4,  ac: 6,    dam: 4,   att: 0,  int: 10,  gold: 40,   hp: 25,    exp: 43,      flags: 2, kind: 'centaur', color: '#b45309' },
  { id: 23, name: 'troll',               lv: 5,  ac: 9,    dam: 5,   att: 0,  int: 9,   gold: 80,   hp: 55,    exp: 250,     flags: 2, kind: 'troll', color: '#4d7c0f' },
  { id: 24, name: 'yeti',                lv: 5,  ac: 8,    dam: 4,   att: 0,  int: 5,   gold: 50,   hp: 45,    exp: 90,      flags: 2, kind: 'yeti', color: '#e2e8f0' },
  { id: 25, name: 'white dragon',        lv: 5,  ac: 4,    dam: 5,   att: 5,  int: 16,  gold: 500,  hp: 65,    exp: 1000,    flags: 2, kind: 'dragon', color: '#f1f5f9' },
  { id: 26, name: 'elf',                 lv: 5,  ac: 3,    dam: 3,   att: 0,  int: 15,  gold: 50,   hp: 25,    exp: 33,      flags: 2, kind: 'elf', color: '#34d399' },
  { id: 27, name: 'gelatinous cube',     lv: 5,  ac: 9,    dam: 3,   att: 0,  int: 3,   gold: 0,    hp: 24,    exp: 43,      flags: 0, kind: 'cube', color: '#2dd4bf' },
  { id: 28, name: 'metamorph',           lv: 6,  ac: 9,    dam: 3,   att: 0,  int: 3,   gold: 0,    hp: 32,    exp: 40,      flags: 0, kind: 'ooze', color: '#c084fc' },
  { id: 29, name: 'vortex',              lv: 6,  ac: 5,    dam: 4,   att: 0,  int: 3,   gold: 0,    hp: 33,    exp: 53,      flags: 0, kind: 'vortex', color: '#60a5fa' },
  { id: 30, name: 'ziller',              lv: 6,  ac: 15,   dam: 3,   att: 0,  int: 3,   gold: 0,    hp: 34,    exp: 33,      flags: 2, kind: 'imp', color: '#facc15' },
  { id: 31, name: 'violet fungus',       lv: 6,  ac: 12,   dam: 3,   att: 0,  int: 3,   gold: 0,    hp: 39,    exp: 90,      flags: 0, kind: 'ooze', color: '#9333ea' },
  { id: 32, name: 'wraith',              lv: 6,  ac: 3,    dam: 1,   att: 6,  int: 3,   gold: 0,    hp: 36,    exp: 300,     flags: 2, kind: 'ghost', color: '#94a3b8' },
  { id: 33, name: 'forvalaka',           lv: 6,  ac: 3,    dam: 5,   att: 0,  int: 7,   gold: 0,    hp: 55,    exp: 270,     flags: 2, kind: 'beast', color: '#64748b' },
  { id: 34, name: 'lama nobe',           lv: 7,  ac: 14,   dam: 7,   att: 0,  int: 6,   gold: 0,    hp: 36,    exp: 70,      flags: 2, kind: 'brute', color: '#a16207' },
  { id: 35, name: 'osequip',             lv: 7,  ac: 4,    dam: 7,   att: 16, int: 4,   gold: 0,    hp: 36,    exp: 90,      flags: 2, kind: 'beast', color: '#854d0e' },
  { id: 36, name: 'rothe',               lv: 7,  ac: 15,   dam: 5,   att: 0,  int: 3,   gold: 100,  hp: 53,    exp: 230,     flags: 2, kind: 'beast', color: '#713f12' },
  { id: 37, name: 'xorn',                lv: 7,  ac: 6,    dam: 7,   att: 0,  int: 13,  gold: 0,    hp: 63,    exp: 290,     flags: 0, kind: 'xorn', color: '#78716c' },
  { id: 38, name: 'vampire',             lv: 7,  ac: 5,    dam: 4,   att: 6,  int: 17,  gold: 0,    hp: 55,    exp: 950,     flags: 2, kind: 'vampire', color: '#991b1b' },
  { id: 39, name: 'invisible stalker',   lv: 7,  ac: 5,    dam: 6,   att: 0,  int: 5,   gold: 0,    hp: 55,    exp: 330,     flags: 2, kind: 'ghost', color: '#cbd5e1' },
  { id: 40, name: 'poltergeist',         lv: 8,  ac: 1,    dam: 8,   att: 0,  int: 3,   gold: 0,    hp: 55,    exp: 430,     flags: 0, kind: 'ghost', color: '#a5b4fc' },
  { id: 41, name: 'disenchantress',      lv: 8,  ac: 3,    dam: 1,   att: 9,  int: 3,   gold: 0,    hp: 57,    exp: 500,     flags: 2, kind: 'disenchantress', color: '#e879f9' },
  { id: 42, name: 'shambling mound',     lv: 8,  ac: 13,   dam: 5,   att: 0,  int: 6,   gold: 0,    hp: 47,    exp: 390,     flags: 0, kind: 'shambling_mound', color: '#365314' },
  { id: 43, name: 'yellow mold',         lv: 8,  ac: 12,   dam: 4,   att: 0,  int: 3,   gold: 0,    hp: 37,    exp: 240,     flags: 0, kind: 'ooze', color: '#eab308' },
  { id: 44, name: 'umber hulk',          lv: 8,  ac: 6,    dam: 7,   att: 11, int: 14,  gold: 0,    hp: 67,    exp: 600,     flags: 2, kind: 'umber_hulk', color: '#57534e' },
  { id: 45, name: 'gnome king',          lv: 9,  ac: -1,   dam: 10,  att: 0,  int: 18,  gold: 2000, hp: 120,   exp: 3000,    flags: 2, kind: 'gnome_king', color: '#f59e0b' },
  { id: 46, name: 'mimic',               lv: 9,  ac: 9,    dam: 7,   att: 0,  int: 8,   gold: 0,    hp: 57,    exp: 100,     flags: 0, kind: 'mimic', color: '#b45309' },
  { id: 47, name: 'water lord',          lv: 9,  ac: -10,  dam: 15,  att: 7,  int: 20,  gold: 0,    hp: 155,   exp: 15000,   flags: 6, kind: 'water_lord', color: '#0284c7' },
  { id: 48, name: 'bronze dragon',       lv: 9,  ac: 5,    dam: 9,   att: 3,  int: 16,  gold: 300,  hp: 90,    exp: 4000,    flags: 2, kind: 'dragon', color: '#d97706' },
  { id: 49, name: 'green dragon',        lv: 9,  ac: 4,    dam: 4,   att: 10, int: 15,  gold: 200,  hp: 80,    exp: 2500,    flags: 2, kind: 'dragon', color: '#16a34a' },
  { id: 50, name: 'purple worm',         lv: 9,  ac: -1,   dam: 13,  att: 0,  int: 3,   gold: 100,  hp: 130,   exp: 15000,   flags: 2, kind: 'purple_worm', color: '#7e22ce' },
  { id: 51, name: 'xvart',               lv: 9,  ac: -2,   dam: 14,  att: 0,  int: 13,  gold: 0,    hp: 100,   exp: 1000,    flags: 2, kind: 'xvart', color: '#2563eb' },
  { id: 52, name: 'spirit naga',         lv: 10, ac: -20,  dam: 15,  att: 12, int: 23,  gold: 0,    hp: 100,   exp: 20000,   flags: 6, kind: 'spirit_naga', color: '#c026d3' },
  { id: 53, name: 'silver dragon',       lv: 10, ac: -4,   dam: 10,  att: 3,  int: 20,  gold: 700,  hp: 110,   exp: 10000,   flags: 2, kind: 'dragon', color: '#cbd5e1' },
  { id: 54, name: 'platinum dragon',     lv: 10, ac: -7,   dam: 15,  att: 13, int: 22,  gold: 1000, hp: 150,   exp: 25000,   flags: 2, kind: 'dragon', color: '#fef08a' },
  { id: 55, name: 'green urchin',        lv: 10, ac: -5,   dam: 12,  att: 0,  int: 3,   gold: 0,    hp: 95,    exp: 5000,    flags: 0, kind: 'green_urchin', color: '#4ade80' },
  { id: 56, name: 'red dragon',          lv: 10, ac: -4,   dam: 13,  att: 3,  int: 19,  gold: 800,  hp: 120,   exp: 14000,   flags: 2, kind: 'dragon', color: '#ef4444' },
  { id: 57, name: 'Type I Demon Lord',   lv: 12, ac: -40,  dam: 20,  att: 3,  int: 20,  gold: 0,    hp: 150,   exp: 50000,   flags: 6, kind: 'demon', color: '#dc2626' },
  { id: 58, name: 'Type II Demon Lord',  lv: 13, ac: -45,  dam: 25,  att: 5,  int: 22,  gold: 0,    hp: 200,   exp: 75000,   flags: 6, kind: 'demon', color: '#b91c1c' },
  { id: 59, name: 'Type III Demon Lord', lv: 14, ac: -50,  dam: 30,  att: 9,  int: 24,  gold: 0,    hp: 250,   exp: 100000,  flags: 6, kind: 'demon', color: '#991b1b' },
  { id: 60, name: 'Type IV Demon Lord',  lv: 15, ac: -55,  dam: 35,  att: 11, int: 26,  gold: 0,    hp: 300,   exp: 125000,  flags: 6, kind: 'demon', color: '#7f1d1d' },
  { id: 61, name: 'Type V Demon Lord',   lv: 16, ac: -60,  dam: 40,  att: 13, int: 28,  gold: 0,    hp: 350,   exp: 150000,  flags: 6, kind: 'demon', color: '#9333ea' },
  { id: 62, name: 'Type VI Demon Lord',  lv: 17, ac: -65,  dam: 45,  att: 13, int: 30,  gold: 0,    hp: 400,   exp: 175000,  flags: 6, kind: 'demon', color: '#6b21a8' },
  { id: 63, name: 'Type VII Demon Lord', lv: 18, ac: -70,  dam: 50,  att: 6,  int: 32,  gold: 0,    hp: 450,   exp: 200000,  flags: 6, kind: 'demon', color: '#581c87' },
  { id: 64, name: 'Demon Prince',        lv: 19, ac: -100, dam: 80,  att: 6,  int: 40,  gold: 0,    hp: 1000,  exp: 500000,  flags: 6, kind: 'demon_prince', color: '#f97316' },
  { id: 65, name: 'God of Hellfire',     lv: 20, ac: -127, dam: 127, att: 6,  int: 100, gold: 0,    hp: 32767, exp: 1000000, flags: 6, kind: 'lucifer', color: '#facc15' },
];

export const MON_ID = {
  LEMMING: 1, GNOME: 2, HOBGOBLIN: 3, JACKAL: 4, KOBOLD: 5, ORC: 6, SNAKE: 7,
  CENTIPEDE: 8, JACULI: 9, TROGLODYTE: 10, ANT: 11, EYE: 12, LEPRECHAUN: 13,
  NYMPH: 14, QUASIT: 15, RUSTMONSTER: 16, ZOMBIE: 17, ASSASSINBUG: 18,
  BUGBEAR: 19, HELLHOUND: 20, ICELIZARD: 21, CENTAUR: 22, TROLL: 23, YETI: 24,
  WHITEDRAGON: 25, ELF: 26, CUBE: 27, METAMORPH: 28, VORTEX: 29, ZILLER: 30,
  VIOLETFUNGI: 31, WRAITH: 32, FORVALAKA: 33, LAMANOBE: 34, OSEQUIP: 35,
  ROTHE: 36, XORN: 37, VAMPIRE: 38, INVISIBLESTALKER: 39, POLTERGEIST: 40,
  DISENCHANTRESS: 41, SHAMBLINGMOUND: 42, YELLOWMOLD: 43, UMBERHULK: 44,
  GNOMEKING: 45, MIMIC: 46, WATERLORD: 47, BRONZEDRAGON: 48, GREENDRAGON: 49,
  PURPLEWORM: 50, XVART: 51, SPIRITNAGA: 52, SILVERDRAGON: 53, PLATINUMDRAGON: 54,
  GREENURCHIN: 55, REDDRAGON: 56, DEMONLORD: 57, DEMONPRINCE: 64, LUCIFER: 65,
};

export const CHARACTER_CLASSES = [
  {
    id: 'a', name: 'Ogre', tagline: 'Brutal brawler with huge strength & HP',
    hp: 16, spells: 1, spellMax: 1,
    stats: { str: 18, int: 4, wis: 6, con: 16, dex: 6, cha: 4 },
    knownSpells: [1], // mle
    skin: '#6b8e4e', tunic: '#7c3f1d', cape: '#4a2511', hair: '#2a1a10', helmet: 'horns',
    startItems: () => [
      { id: OBJ.OPOTION, arg: Math.floor(Math.random() * 6) },
      { id: OBJ.OPOTION, arg: Math.floor(Math.random() * 6) },
    ],
    wear: -1, wield: -1,
  },
  {
    id: 'b', name: 'Wizard', tagline: 'Master of arcane arts, spells & scrolls',
    hp: 8, spells: 2, spellMax: 2,
    stats: { str: 8, int: 16, wis: 16, con: 6, dex: 6, cha: 8 },
    knownSpells: [1, 4], // mle, chm
    skin: '#f1c29b', tunic: '#3b4cca', cape: '#1e1b4b', hair: '#e2e8f0', helmet: 'wizhat',
    startItems: () => [
      { id: OBJ.OPOTION, arg: 19 }, // treasure finding
      { id: OBJ.OSCROLL, arg: Math.floor(Math.random() * 6) },
      { id: OBJ.OSCROLL, arg: Math.floor(Math.random() * 6) },
    ],
    wear: -1, wield: -1,
  },
  {
    id: 'c', name: 'Klingon', tagline: 'Fierce warrior armed with Sonic Spear',
    hp: 14, spells: 1, spellMax: 1,
    stats: { str: 14, int: 12, wis: 4, con: 12, dex: 8, cha: 3 },
    knownSpells: [5], // ssp
    skin: '#9c6644', tunic: '#7f1d1d', cape: '#450a0a', hair: '#1c1917', helmet: 'ridge',
    startItems: () => [
      { id: OBJ.OSTUDLEATHER, arg: 0 },
      { id: OBJ.OPOTION, arg: Math.floor(Math.random() * 6) },
    ],
    wear: 0, wield: -1,
  },
  {
    id: 'd', name: 'Elf', tagline: 'Graceful mystic with high intellect & charm',
    hp: 8, spells: 1, spellMax: 2,
    stats: { str: 8, int: 14, wis: 12, con: 8, dex: 8, cha: 14 },
    knownSpells: [0], // pro
    skin: '#fde2c8', tunic: '#15803d', cape: '#064e3b', hair: '#fde047', helmet: 'circlet',
    startItems: () => [
      { id: OBJ.OLEATHER, arg: 0 },
      { id: OBJ.OSCROLL, arg: Math.floor(Math.random() * 6) },
    ],
    wear: 0, wield: -1,
  },
  {
    id: 'e', name: 'Rogue', tagline: 'Agile shadow-walker with dagger & stealth',
    hp: 12, spells: 1, spellMax: 1,
    stats: { str: 8, int: 12, wis: 8, con: 10, dex: 14, cha: 6 },
    knownSpells: [1], // mle
    skin: '#f0c4a0', tunic: '#334155', cape: '#0f172a', hair: '#451a03', helmet: 'hood',
    startItems: () => [
      { id: OBJ.OLEATHER, arg: 0 },
      { id: OBJ.ODAGGER, arg: 0 },
      { id: OBJ.OSCROLL, arg: 14 }, // stealth
    ],
    wear: 0, wield: 1,
  },
  {
    id: 'f', name: 'Geek', tagline: 'Balanced all-rounder (classic Larn stats)',
    hp: 10, spells: 1, spellMax: 1,
    stats: { str: 12, int: 12, wis: 12, con: 12, dex: 12, cha: 12 },
    knownSpells: [0, 1], // pro, mle
    skin: '#f5cba7', tunic: '#0284c7', cape: '#0369a1', hair: '#78350f', helmet: 'glasses',
    startItems: () => [
      { id: OBJ.OLEATHER, arg: 0 },
      { id: OBJ.ODAGGER, arg: 0 },
    ],
    wear: 0, wield: 1,
  },
  {
    id: 'g', name: 'Dwarf', tagline: 'Stout tunnel fighter wielding a sturdy spear',
    hp: 12, spells: 1, spellMax: 1,
    stats: { str: 16, int: 6, wis: 8, con: 16, dex: 4, cha: 4 },
    knownSpells: [0], // pro
    skin: '#e8be9e', tunic: '#57534e', cape: '#78350f', hair: '#ea580c', helmet: 'dwarfhelm',
    startItems: () => [
      { id: OBJ.OSPEAR, arg: 0 },
    ],
    wear: -1, wield: 0,
  },
  {
    id: 'h', name: 'Rambo', tagline: '1 HP daredevil carrying the Lance of Death!',
    hp: 1, spells: 0, spellMax: 0,
    stats: { str: 3, int: 3, wis: 3, con: 3, dex: 3, cha: 3 },
    knownSpells: [],
    skin: '#d49a6a', tunic: '#1e293b', cape: '#991b1b', hair: '#18181b', helmet: 'bandana',
    startItems: () => [
      { id: OBJ.OLANCE, arg: 0 },
    ],
    wear: -1, wield: 0, rambo: true,
  },
];

// Experience thresholds (from data.c skill[])
const M = 1000000;
export const SKILL_XP = [
  0, 10, 20, 40, 80, 160, 320, 640, 1280, 2560, 5120,
  10240, 20480, 40960, 100000, 200000, 400000, 700000, 1*M,
  2*M, 3*M, 4*M, 5*M, 6*M, 8*M, 10*M,
  12*M, 14*M, 16*M, 18*M, 20*M, 22*M, 24*M, 26*M, 28*M,
  30*M, 32*M, 34*M, 36*M, 38*M, 40*M, 42*M, 44*M, 46*M,
  48*M, 50*M, 52*M, 54*M, 56*M, 58*M, 60*M, 62*M, 64*M,
  66*M, 68*M, 70*M, 72*M, 74*M, 76*M, 78*M, 80*M, 82*M,
  84*M, 86*M, 88*M, 90*M, 92*M, 94*M, 96*M, 98*M, 100*M,
  105*M, 110*M, 115*M, 120*M, 125*M, 130*M, 135*M, 140*M,
  145*M, 150*M, 155*M, 160*M, 165*M, 170*M, 175*M, 180*M,
  185*M, 190*M, 195*M, 200*M, 210*M, 220*M, 230*M, 240*M,
  260*M, 280*M, 300*M, 320*M, 340*M, 370*M,
];

export function getRankTitle(level) {
  const titles = [
    'Novice Explorer', 'Apprentice Explorer', 'Practiced Explorer',
    'Expert Explorer', 'Novice Adventurer', 'Adventurer',
    'Apprentice Conjurer', 'Conjurer', 'Master Conjurer',
    'Apprentice Mage', 'Mage', 'Experienced Mage',
    'Master Mage', 'Apprentice Warlord', 'Novice Warlord',
    'Expert Warlord', 'Master Warlord', 'Apprentice Gorgon',
    'Gorgon', 'Practiced Gorgon', 'Master Gorgon',
    'Demi-Gorgon', 'Evil Master', 'Great Evil Master',
  ];
  if (level <= titles.length) return titles[Math.max(0, level - 1)];
  if (level <= 39) return 'Mighty Evil Master';
  if (level <= 48) return 'Apprentice Demi-God';
  if (level <= 57) return 'Minor Demi-God';
  if (level <= 66) return 'Major Demi-God';
  if (level <= 75) return 'Minor Deity';
  if (level <= 84) return 'Major Deity';
  if (level <= 87) return 'Novice Guardian';
  if (level <= 93) return 'Apprentice Guardian';
  const guardians = ['Earth Guardian', 'Air Guardian', 'Fire Guardian', 'Water Guardian', 'Time Guardian', 'Ethereal Guardian'];
  if (level <= 99) return guardians[level - 94];
  return 'The Creator';
}

// DND Store catalog (authentic prices = price * 10 gp, from store.c)
export function createDndStoreInventory() {
  return [
    { price: 2,     obj: OBJ.OLEATHER,         arg: 0, qty: 3 },
    { price: 10,    obj: OBJ.OSTUDLEATHER,     arg: 0, qty: 2 },
    { price: 40,    obj: OBJ.ORING,            arg: 0, qty: 2 },
    { price: 85,    obj: OBJ.OCHAIN,           arg: 0, qty: 2 },
    { price: 220,   obj: OBJ.OSPLINT,          arg: 0, qty: 1 },
    { price: 400,   obj: OBJ.OPLATE,           arg: 0, qty: 1 },
    { price: 900,   obj: OBJ.OPLATEARMOR,      arg: 0, qty: 1 },
    { price: 2600,  obj: OBJ.OSSPLATE,         arg: 0, qty: 1 },
    { price: 150,   obj: OBJ.OSHIELD,          arg: 0, qty: 1 },
    { price: 2,     obj: OBJ.ODAGGER,          arg: 0, qty: 3 },
    { price: 20,    obj: OBJ.OSPEAR,           arg: 0, qty: 3 },
    { price: 80,    obj: OBJ.OFLAIL,           arg: 0, qty: 2 },
    { price: 150,   obj: OBJ.OBATTLEAXE,       arg: 0, qty: 2 },
    { price: 450,   obj: OBJ.OLONGSWORD,       arg: 0, qty: 2 },
    { price: 1000,  obj: OBJ.O2SWORD,          arg: 0, qty: 2 },
    { price: 5000,  obj: OBJ.OSWORD,           arg: 0, qty: 1 },
    { price: 20000, obj: OBJ.OLANCE,           arg: 0, qty: 1 },
    { price: 150,   obj: OBJ.OPROTRING,        arg: 1, qty: 1 },
    { price: 85,    obj: OBJ.OSTRRING,         arg: 1, qty: 1 },
    { price: 120,   obj: OBJ.ODEXRING,         arg: 1, qty: 1 },
    { price: 120,   obj: OBJ.OCLEVERRING,      arg: 1, qty: 1 },
    { price: 180,   obj: OBJ.OENERGYRING,      arg: 0, qty: 1 },
    { price: 125,   obj: OBJ.ODAMRING,         arg: 0, qty: 1 },
    { price: 220,   obj: OBJ.OREGENRING,       arg: 0, qty: 1 },
    { price: 1000,  obj: OBJ.ORINGOFEXTRA,     arg: 0, qty: 1 },
    { price: 280,   obj: OBJ.OBELT,            arg: 0, qty: 1 },
    { price: 400,   obj: OBJ.OAMULET,          arg: 5, qty: 1 },
    { price: 590,   obj: OBJ.OCHEST,           arg: 3, qty: 1 },
    { price: 200,   obj: OBJ.OBOOK,            arg: 2, qty: 1 },
    { price: 10,    obj: OBJ.OCOOKIE,          arg: 0, qty: 3 },
    { price: 90,    obj: OBJ.OPOTION,          arg: 1, qty: 5, idKnown: 'potion' },
    { price: 520,   obj: OBJ.OPOTION,          arg: 2, qty: 1, idKnown: 'potion' },
    { price: 100,   obj: OBJ.OPOTION,          arg: 3, qty: 2, idKnown: 'potion' },
    { price: 50,    obj: OBJ.OPOTION,          arg: 4, qty: 2, idKnown: 'potion' },
    { price: 150,   obj: OBJ.OPOTION,          arg: 5, qty: 2, idKnown: 'potion' },
    { price: 200,   obj: OBJ.OPOTION,          arg: 8, qty: 1, idKnown: 'potion' },
    { price: 50,    obj: OBJ.OPOTION,          arg: 9, qty: 1, idKnown: 'potion' },
    { price: 80,    obj: OBJ.OPOTION,          arg: 10, qty: 1, idKnown: 'potion' },
    { price: 520,   obj: OBJ.OPOTION,          arg: 15, qty: 1, idKnown: 'potion' },
    { price: 90,    obj: OBJ.OPOTION,          arg: 16, qty: 2, idKnown: 'potion' },
    { price: 200,   obj: OBJ.OPOTION,          arg: 17, qty: 2, idKnown: 'potion' },
    { price: 220,   obj: OBJ.OPOTION,          arg: 18, qty: 4, idKnown: 'potion' },
    { price: 80,    obj: OBJ.OPOTION,          arg: 19, qty: 6, idKnown: 'potion' },
    { price: 370,   obj: OBJ.OPOTION,          arg: 20, qty: 3, idKnown: 'potion' },
    { price: 150,   obj: OBJ.OPOTION,          arg: 23, qty: 3, idKnown: 'potion' },
    { price: 100,   obj: OBJ.OSCROLL,          arg: 0, qty: 2, idKnown: 'scroll' },
    { price: 125,   obj: OBJ.OSCROLL,          arg: 1, qty: 2, idKnown: 'scroll' },
    { price: 60,    obj: OBJ.OSCROLL,          arg: 2, qty: 4, idKnown: 'scroll' },
    { price: 200,   obj: OBJ.OSCROLL,          arg: 5, qty: 2, idKnown: 'scroll' },
    { price: 200,   obj: OBJ.OSCROLL,          arg: 8, qty: 2, idKnown: 'scroll' },
    { price: 250,   obj: OBJ.OSCROLL,          arg: 9, qty: 4, idKnown: 'scroll' },
    { price: 340,   obj: OBJ.OSCROLL,          arg: 12, qty: 1, idKnown: 'scroll' },
    { price: 340,   obj: OBJ.OSCROLL,          arg: 13, qty: 1, idKnown: 'scroll' },
    { price: 300,   obj: OBJ.OSCROLL,          arg: 14, qty: 2, idKnown: 'scroll' },
    { price: 400,   obj: OBJ.OSCROLL,          arg: 15, qty: 2, idKnown: 'scroll' },
    { price: 500,   obj: OBJ.OSCROLL,          arg: 16, qty: 2, idKnown: 'scroll' },
    { price: 1000,  obj: OBJ.OSCROLL,          arg: 17, qty: 1, idKnown: 'scroll' },
    { price: 500,   obj: OBJ.OSCROLL,          arg: 18, qty: 1, idKnown: 'scroll' },
    { price: 340,   obj: OBJ.OSCROLL,          arg: 19, qty: 2, idKnown: 'scroll' },
    { price: 220,   obj: OBJ.OSCROLL,          arg: 20, qty: 3, idKnown: 'scroll' },
    { price: 610,   obj: OBJ.OSCROLL,          arg: 22, qty: 1, idKnown: 'scroll' },
  ];
}

// Base sell prices for Trading Post lookup
export const ITEM_BASE_PRICES = {
  [OBJ.OLEATHER]: 2, [OBJ.OSTUDLEATHER]: 10, [OBJ.ORING]: 40, [OBJ.OCHAIN]: 85,
  [OBJ.OSPLINT]: 220, [OBJ.OPLATE]: 400, [OBJ.OPLATEARMOR]: 900, [OBJ.OSSPLATE]: 2600,
  [OBJ.OSHIELD]: 150, [OBJ.OELVENCHAIN]: 5000, [OBJ.OORB]: 1000, [OBJ.OSLAYER]: 10000,
  [OBJ.ODAGGER]: 2, [OBJ.OSPEAR]: 20, [OBJ.OFLAIL]: 80, [OBJ.OBATTLEAXE]: 150,
  [OBJ.OLONGSWORD]: 450, [OBJ.O2SWORD]: 1000, [OBJ.OSWORD]: 5000, [OBJ.OLANCE]: 20000,
  [OBJ.OSWORDofSLASHING]: 2000, [OBJ.OHAMMER]: 7500, [OBJ.OVORPAL]: 8000,
  [OBJ.OPROTRING]: 150, [OBJ.OSTRRING]: 85, [OBJ.ODEXRING]: 120, [OBJ.OCLEVERRING]: 120,
  [OBJ.OENERGYRING]: 180, [OBJ.ODAMRING]: 125, [OBJ.OREGENRING]: 220, [OBJ.ORINGOFEXTRA]: 1000,
  [OBJ.OBELT]: 280, [OBJ.OAMULET]: 400, [OBJ.OCUBEofUNDEAD]: 500, [OBJ.ONOTHEFT]: 600,
  [OBJ.OCHEST]: 590, [OBJ.OBOOK]: 200, [OBJ.OCOOKIE]: 10, [OBJ.OHANDofFEAR]: 666,
  [OBJ.OORBOFDRAGON]: 850, [OBJ.OSPIRITSCARAB]: 750, [OBJ.OSPHTALISMAN]: 300,
  [OBJ.OWWAND]: 150, [OBJ.OBRASSLAMP]: 50, [OBJ.OPSTAFF]: 9500,
};

// Base prices for all 24 potions and 24 scrolls (store.c:67-129; 0 = unsellable)
export const POTION_BASE_PRICES = [
  20, 90, 520, 100, 50, 150, 70, 30, 200, 50, 80,
  30, 20, 40, 35, 520, 90, 200, 220, 80, 370, 0, 50, 150,
];

export const SCROLL_BASE_PRICES = [
  100, 125, 60, 10, 100, 200, 110, 500, 200, 250, 20, 30,
  340, 340, 300, 400, 500, 1000, 500, 340, 220, 3900, 610, 3000,
];

export const COLLEGE_COURSES = [
  { id: 0, name: "Fighter's Training I",      mobuls: 10, cost: 250, effect: '+2 STR, +1 CON', prereq: null },
  { id: 1, name: "Fighter's Training II",     mobuls: 15, cost: 250, effect: '+2 STR, +2 CON', prereq: 0 },
  { id: 2, name: 'Introduction to Wizardry',  mobuls: 10, cost: 250, effect: '+2 INT',         prereq: null },
  { id: 3, name: 'Applied Wizardry',          mobuls: 20, cost: 250, effect: '+2 INT',         prereq: 2 },
  { id: 4, name: 'Behavioral Psychology',     mobuls: 10, cost: 250, effect: '+3 CHA',         prereq: null },
  { id: 5, name: 'Faith for Today',           mobuls: 10, cost: 250, effect: '+2 WIS',         prereq: null },
  { id: 6, name: 'Contemporary Dance',        mobuls: 10, cost: 250, effect: '+3 DEX',         prereq: null },
  { id: 7, name: 'History of Ularn',          mobuls: 5,  cost: 250, effect: '+1 INT',         prereq: null },
];

export const MCDOPE_ITEMS = [
  { id: 0, obj: OBJ.OSPEED,   name: 'Killer Speed',   cost: 100 },
  { id: 1, obj: OBJ.OACID,    name: 'Groovy Acid',    cost: 250 },
  { id: 2, obj: OBJ.OHASH,    name: 'Monster Hash',   cost: 500 },
  { id: 3, obj: OBJ.OSHROOMS, name: 'Trippy Shrooms', cost: 1000 },
  { id: 4, obj: OBJ.OCOKE,    name: 'Cool Coke',      cost: 5000 },
];

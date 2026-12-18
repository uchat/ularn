import { MONSTERS, MON_ID } from './constants.js';

const SPECIAL_ATTACK_INFO = {
  1: { label: 'Rust', detail: 'Rusts worn metal armor and shields', kind: 'special' },
  2: { label: 'Fire Breath', detail: 'Breathes fire', kind: 'special' },
  3: { label: 'Dragon Fire', detail: 'Breathes heavy fire', kind: 'special' },
  4: { label: 'Venom Sting', detail: 'Stings to reduce Strength', kind: 'special' },
  5: { label: 'Frost Breath', detail: 'Blasts freezing cold', kind: 'special' },
  7: { label: 'Water Gusher', detail: 'Blasts a pressurized jet of water', kind: 'special' },
  8: { label: 'Gold Theft', detail: 'Steals gold and vanishes', kind: 'special' },
  9: { label: 'Disenchant', detail: 'Weakens enchantments on carried items', kind: 'special' },
  10: { label: 'Barbed Tail', detail: 'Whips with a barbed tail', kind: 'special' },
  11: { label: 'Confusion Gaze', detail: 'Confuses foes with its gaze', kind: 'special' },
  12: {
    label: 'Arcane Chaos',
    detail: 'Unleashes random special attacks including breath, drain, theft, rust, confusion, and psionics',
    kind: 'special',
  },
  13: { label: 'Psionics', detail: 'Batters foes with psionic blasts', kind: 'special' },
  14: { label: 'Item Theft', detail: 'Steals a carried item and teleports away', kind: 'special' },
  15: { label: 'Fierce Bite', detail: 'Delivers a fierce bite', kind: 'special' },
  16: { label: 'Vicious Bite', detail: 'Delivers a heavy vicious bite', kind: 'special' },
};

const DULLING_MONSTERS = new Set([MON_ID.RUSTMONSTER, MON_ID.DISENCHANTRESS, MON_ID.CUBE]);
const SLOW_MONSTERS = new Set([
  MON_ID.TROGLODYTE, MON_ID.HOBGOBLIN, MON_ID.METAMORPH,
  MON_ID.XVART, MON_ID.INVISIBLESTALKER, MON_ID.ICELIZARD,
]);
const AGGRESSIVE_MONSTERS = new Set([MON_ID.ROTHE, MON_ID.POLTERGEIST, MON_ID.VAMPIRE]);
const FLYING_MONSTERS = new Set([
  MON_ID.SPIRITNAGA, MON_ID.PLATINUMDRAGON, MON_ID.WRAITH,
  MON_ID.VAMPIRE, MON_ID.SILVERDRAGON, MON_ID.POLTERGEIST,
]);
const ITEM_DROP_MONSTERS = new Set([
  MON_ID.ORC, MON_ID.NYMPH, MON_ID.ELF, MON_ID.TROGLODYTE, MON_ID.TROLL,
  MON_ID.ROTHE, MON_ID.VIOLETFUNGI, MON_ID.PLATINUMDRAGON, MON_ID.GNOMEKING, MON_ID.REDDRAGON,
]);

/** Title-case a monster's lowercase engine name for display. */
export function formatMonsterName(name) {
  return String(name || '').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Return factual stats and combat/behavioral abilities for a monster ID.
 * Contains no hints about counter-items, protective spells, or weaknesses.
 */
export function getMonsterDiaryInfo(monId) {
  const id = Number(monId);
  if (!Number.isInteger(id) || id <= 0) return null;
  const mon = MONSTERS[id];
  if (!mon || !mon.name) return null;

  const abilities = [];
  let hasCombatStyle = false;

  if (mon.att === 6) {
    if (id === MON_ID.LUCIFER) {
      abilities.push({
        label: 'Life Drain',
        detail: 'Drains two experience levels and max spell points',
        kind: 'special',
      });
    } else if (id === MON_ID.DEMONPRINCE) {
      abilities.push({
        label: 'Life Drain',
        detail: 'Drains experience levels and max spell points',
        kind: 'special',
      });
    } else {
      abilities.push({
        label: 'Life Drain',
        detail: 'Drains experience levels',
        kind: 'special',
      });
    }
    hasCombatStyle = true;
  } else if (SPECIAL_ATTACK_INFO[mon.att]) {
    abilities.push(SPECIAL_ATTACK_INFO[mon.att]);
    hasCombatStyle = true;
  }

  if (id === MON_ID.LEMMING) {
    abilities.push({
      label: 'Swarm',
      detail: 'Does not attack; multiplies rapidly when struck or moving',
      kind: 'trait',
    });
    hasCombatStyle = true;
  }
  if (DULLING_MONSTERS.has(id)) {
    abilities.push({
      label: 'Weapon Dulling',
      detail: 'Dulls weapons that strike it in melee',
      kind: 'trait',
    });
  }
  if (id === MON_ID.TROLL) {
    abilities.push({
      label: 'Regeneration',
      detail: 'Regenerates hit points over time',
      kind: 'trait',
    });
  }
  if (id === MON_ID.ELF) {
    abilities.push({
      label: 'Archery',
      detail: 'Fires arrows in combat',
      kind: 'trait',
    });
    hasCombatStyle = true;
  }
  if (id === MON_ID.METAMORPH) {
    abilities.push({
      label: 'Shapeshift',
      detail: 'Transforms into a much stronger monster when wounded',
      kind: 'trait',
    });
  }
  if (SLOW_MONSTERS.has(id)) {
    abilities.push({
      label: 'Slow',
      detail: 'Moves at half speed',
      kind: 'trait',
    });
  }
  if (AGGRESSIVE_MONSTERS.has(id)) {
    abilities.push({
      label: 'Aggressive',
      detail: 'Always awake and alert',
      kind: 'trait',
    });
  }
  if (id === MON_ID.INVISIBLESTALKER || id >= MON_ID.DEMONLORD) {
    abilities.push({
      label: 'Invisible',
      detail: 'Naturally invisible',
      kind: 'trait',
    });
  }
  if (FLYING_MONSTERS.has(id) || id >= MON_ID.DEMONLORD) {
    abilities.push({
      label: 'Flying',
      detail: 'Flies over pits and trapdoors',
      kind: 'trait',
    });
  }
  if (id >= MON_ID.DEMONPRINCE) {
    abilities.push({
      label: 'Wall Phasing',
      detail: 'Passes directly through solid walls',
      kind: 'trait',
    });
  }
  if (id === MON_ID.LUCIFER) {
    abilities.push({
      label: 'Spell Reflect',
      detail: 'Reflects missile spells back at the caster',
      kind: 'trait',
    });
  } else if (id >= MON_ID.DEMONLORD) {
    abilities.push({
      label: 'Spell Reflect',
      detail: 'Can reflect missile spells back at the caster',
      kind: 'trait',
    });
  }
  if (id >= MON_ID.DEMONLORD) {
    abilities.push({
      label: 'Demonic Resilience',
      detail: 'Resists Annihilation and teleport traps',
      kind: 'trait',
    });
  }
  if (ITEM_DROP_MONSTERS.has(id)) {
    abilities.push({
      label: 'Item Drop',
      detail: 'Drops dungeon items when slain',
      kind: 'loot',
    });
  } else if (id === MON_ID.LEPRECHAUN) {
    abilities.push({
      label: 'Gem Drop',
      detail: 'Can drop gems when slain',
      kind: 'loot',
    });
  }

  if (!hasCombatStyle) {
    abilities.unshift({
      label: 'Melee',
      detail: 'Standard melee attacker',
      kind: 'basic',
    });
  }

  return {
    id,
    name: formatMonsterName(mon.name),
    level: mon.lv,
    hp: mon.hp,
    ac: mon.ac,
    damage: mon.dam,
    exp: mon.exp,
    gold: mon.gold,
    intelligence: mon.int,
    abilities,
  };
}

/**
 * Build and sort Monster Diary entries strictly from monsters slain in the current session.
 */
export function getMonsterDiaryEntries(monsterDiary, sortBy = 'recent', genocided = null) {
  if (!monsterDiary || typeof monsterDiary !== 'object') return [];
  const entries = [];
  for (const [rawId, rec] of Object.entries(monsterDiary)) {
    const id = Number(rawId);
    const kills = Number(rec?.kills);
    if (!Number.isInteger(kills) || kills <= 0) continue;
    const info = getMonsterDiaryInfo(id);
    if (!info) continue;
    entries.push({
      ...info,
      kills,
      firstOrder: Number(rec?.firstOrder) || 0,
      lastOrder: Number(rec?.lastOrder) || 0,
      seen: rec?.seen !== false,
      genocided: Boolean(genocided && genocided.has(id)),
    });
  }

  entries.sort((a, b) => {
    if (sortBy === 'level') {
      return (b.level - a.level) || (b.hp - a.hp) || (a.id - b.id);
    }
    if (sortBy === 'kills') {
      return (b.kills - a.kills) || (b.level - a.level) || (a.id - b.id);
    }
    if (sortBy === 'name') {
      return a.name.localeCompare(b.name) || (a.id - b.id);
    }
    // Default: 'recent'
    return (b.lastOrder - a.lastOrder) || (b.firstOrder - a.firstOrder) || (a.id - b.id);
  });

  return entries;
}

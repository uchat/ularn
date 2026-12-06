/**
 * Editable pool of random Hero Names for the title screen's Random button.
 * Add, remove, or edit entries freely (keep each name <= 24 characters).
 */
export const HERO_NAMES = [
  'Alaric',
  'Alden',
  'Alistair',
  'Arwen',
  'Astrid',
  'Balthazar',
  'Bram',
  'Brienne',
  'Brog',
  'Caelum',
  'Cedric',
  'Corvus',
  'Dain',
  'Dorian',
  'Draven',
  'Durin',
  'Elowen',
  'Ender',
  'Faelar',
  'Fenrir',
  'Fletcher',
  'Freya',
  'Galen',
  'Garrick',
  'Gideon',
  'Gimli',
  'Grimjaw',
  'Hilda',
  'Isolde',
  'Jareth',
  'Kael',
  'Kahless',
  'Keldor',
  'Korath',
  'Larkin',
  'Lyra',
  'Magnus',
  'Merlin',
  'Mordecai',
  'Nyx',
  'Orin',
  'Pascal',
  'Roland',
  'Rowan',
  'Sable',
  'Seraphina',
  'Stryker',
  'Sylvan',
  'Talia',
  'Thorin',
  'Torin',
  'Uther',
  'Valen',
  'Vesper',
  'Worf',
  'Zephyr',
];

/**
 * Pick a random name from HERO_NAMES, avoiding the current name when possible.
 */
export function pickRandomHeroName(currentName = '') {
  const pool = HERO_NAMES.map((n) => String(n).trim()).filter(Boolean);
  if (pool.length === 0) return 'Adventurer';
  const curr = currentName.trim().toLowerCase();
  const candidates = pool.length > 1
    ? pool.filter((n) => n.toLowerCase() !== curr)
    : pool;
  const list = candidates.length > 0 ? candidates : pool;
  return list[Math.floor(Math.random() * list.length)];
}

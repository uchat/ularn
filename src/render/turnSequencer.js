export const PLAYER_TO_MONSTER_DELAY = 0.16;
export const MONSTER_STAGGER_DELAY = 0.08;
export const MAX_MONSTER_BEATS = 3;

const MONSTER_ATTACK_TYPES = new Set(['monsterAttack', 'monsterLunge', 'monsterTheft', 'monsterBreath', 'monsterPsionics']);
const PLAYER_ACTION_TYPES = new Set(['playerAttack', 'playerMove', 'spellCast', 'spellFizzle', 'polymorph', 'directSpellFx', 'monsterHit', 'projectile', 'aoe', 'playerDrain']);

/**
 * Split a turn's synchronous engine event list into timed playback beats so
 * Hero actions resolve visually and audibly before monster retaliations.
 */
export function splitTurnEvents(events) {
  if (!events || events.length === 0) return [];
  if (events.some((ev) => ev.type === 'levelChange')) {
    return [{ delay: 0, events }];
  }

  const firstMonsterAtkIdx = events.findIndex((ev) => MONSTER_ATTACK_TYPES.has(ev.type));
  if (firstMonsterAtkIdx < 0) {
    return [{ delay: 0, events }];
  }

  const hasPlayerActionBefore = events
    .slice(0, firstMonsterAtkIdx)
    .some((ev) => PLAYER_ACTION_TYPES.has(ev.type)
      || (ev.type === 'heal' && ev.source !== 'regen')
      || (ev.type === 'monsterAppear' && ev.source !== 'spawn' && ev.source !== 'split' && ev.source !== 'teleport'));

  const beats = [];
  if (firstMonsterAtkIdx > 0 && hasPlayerActionBefore) {
    beats.push({ delay: 0, events: events.slice(0, firstMonsterAtkIdx) });
  }

  const monsterTail = events.slice(beats.length > 0 ? firstMonsterAtkIdx : 0);
  const groups = [];
  let currentGroup = null;
  let currentKey = null;

  for (const ev of monsterTail) {
    if (MONSTER_ATTACK_TYPES.has(ev.type)) {
      const key = `${ev.fromX},${ev.fromY}`;
      if (!currentGroup) {
        currentGroup = [ev];
        currentKey = key;
        groups.push(currentGroup);
      } else if (currentKey === null || key === currentKey || groups.length >= MAX_MONSTER_BEATS) {
        currentKey = currentKey ?? key;
        currentGroup.push(ev);
      } else {
        currentGroup = [ev];
        currentKey = key;
        groups.push(currentGroup);
      }
    } else if (!currentGroup) {
      currentGroup = [ev];
      currentKey = null;
      groups.push(currentGroup);
    } else {
      currentGroup.push(ev);
    }
  }

  for (let i = 0; i < groups.length; i++) {
    const delay = beats.length === 0 && i === 0
      ? 0
      : i === 0
        ? PLAYER_TO_MONSTER_DELAY
        : MONSTER_STAGGER_DELAY;
    beats.push({ delay, events: groups[i] });
  }

  return beats;
}

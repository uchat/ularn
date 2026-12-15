import {
  OBJ, OBJECT_NAMES, ARMOR_AC, WEAPON_WC, ARMOR_IDS, WEAPON_IDS, GEM_IDS,
  DULLABLE_WEAPONS, SCROLLS, POTIONS, ITEM_BASE_PRICES, POTION_BASE_PRICES,
  SCROLL_BASE_PRICES, SPLEV, SPELLS,
} from './constants.js';

const RING_IDS = new Set([
  OBJ.ORINGOFEXTRA, OBJ.OREGENRING, OBJ.OPROTRING, OBJ.OENERGYRING,
  OBJ.ODEXRING, OBJ.OSTRRING, OBJ.OCLEVERRING, OBJ.ODAMRING,
]);

const GOLD_IDS = new Set([
  OBJ.OGOLDPILE, OBJ.ODGOLD, OBJ.OMAXGOLD, OBJ.OKGOLD,
]);

const RUST_ARMOR_FLOOR = {
  [OBJ.OSTUDLEATHER]: -2,
  [OBJ.ORING]: -4,
  [OBJ.OCHAIN]: -5,
  [OBJ.OSPLINT]: -6,
  [OBJ.OPLATE]: -8,
  [OBJ.OPLATEARMOR]: -9,
};

const STORE_EXCLUSIVE_ITEMS = new Set([
  OBJ.OCLEVERRING,
  OBJ.ODAMRING,
  OBJ.OPLATEARMOR,
  OBJ.OSSPLATE,
]);

const SCROLL_INFO = [
  {
    summary: 'Permanently grants +1 AC to your equipped armor or shield (chosen at random if both are worn).',
    badges: [{ label: 'Upgrade', tone: 'good' }],
    details: [
      'Targets your equipped body armor or shield (+1 AC and higher resale value).',
      'If both body armor and a shield are equipped, picks the shield 49% of the time and body armor 51% of the time.',
    ],
    warnings: ['Safe up to +9; enchanting to +10 or higher has a 90% chance to crumble the item to dust!'],
    tips: ['Unequip your shield or armor first to guarantee which piece receives the enchantment.'],
  },
  {
    summary: 'Permanently grants +1 enchantment bonus to your currently wielded item.',
    badges: [{ label: 'Upgrade', tone: 'good' }],
    details: [
      'Adds +1 WC to your wielded weapon (or +1 arg if wielding a Belt of Striking or ring via engine command).',
      'Has no effect if nothing is wielded.',
    ],
    warnings: ['Safe up to +9; enchanting to +10 or higher has a 90% chance to shatter the item permanently!'],
    tips: ['Save for endgame weapons like Sunsword, Sword of Slashing, Slayer, or a Belt of Striking.'],
  },
  {
    summary: 'Reveals a large 50×14 area of the dungeon map around you.',
    badges: [{ label: 'Mapping', tone: 'good' }],
    details: [
      'Marks tiles as explored across x ∈ [px-25, px+24] and y ∈ [py-7, py+6].',
      'Exposes rooms, stairs, traps, fixtures, and floor items—but not monsters outside torchlight.',
    ],
    warnings: [],
    tips: ['Read near the middle of an unexplored floor to map most of the level at once.'],
  },
  {
    summary: 'An empty sheet of parchment with no magical effect.',
    badges: [{ label: 'Dud / Junk', tone: 'neutral' }],
    details: ['Reading consumes the scroll and 1 turn with no effect.'],
    warnings: [],
    tips: ['Sell identified copies at the Trading Post for 20 gp or drop to save pack space.'],
  },
  {
    summary: 'Summons a monster rolled for one floor deeper onto an adjacent open tile.',
    badges: [{ label: 'Hazard', tone: 'warn' }],
    details: [
      'Spawns 1 non-genocided monster rolled at (current floor + 1) next to you.',
      'Does nothing if all 8 surrounding tiles are blocked or occupied.',
    ],
    warnings: ['Dangerous if read while wounded or surrounded.'],
    tips: ['Can be used on safe floors to farm XP/loot or sold at the Trading Post for 200 gp.'],
  },
  {
    summary: 'Conjures random dungeon loot on an adjacent empty tile, with a small chance for bonus drops.',
    badges: [{ label: 'Loot', tone: 'good' }],
    details: [
      'Drops an item from the standard dungeon loot table scaled to your current floor depth.',
      'Has a ~6.9% (7/101) chainable chance to spawn additional items.',
      'Despite its name, it rolls standard loot (scrolls, potions, gold, books, gear), not unique artifacts.',
    ],
    warnings: ['Requires at least one empty adjacent floor tile, or the conjured item fails to place.'],
    tips: ['Avoid reading in Town (level 0); save for Dungeon 7+ where higher-tier gear unlocks.'],
  },
  {
    summary: 'Curses you with Aggravate Monsters for 800 turns, alerting enemies from afar.',
    badges: [{ label: 'Curse / Hazard', tone: 'danger' }],
    details: [
      'Adds +800 turns to Aggravate Monsters, expanding enemy wake/pursuit range from 11×7 to 21×11.',
      'Completely overrides Stealth while active.',
    ],
    warnings: ['Extended if you warp backward with a Scroll of Time Warp.'],
    tips: ['Cleanse with Remove Curse or Potion of Instant Healing, or sell identified copies for 220 gp.'],
  },
  {
    summary: 'Warps elapsed game time: 75% chance backward 1–8 mobuls, 25% chance forward 1 mobul.',
    badges: [{ label: 'Mixed / Risk-Reward', tone: 'warn' }],
    details: [
      '75% chance to jump backward 1–8 mobuls (100–800 turns) toward the 400-mobul time limit.',
      '25% chance to jump forward 1 mobul (+100 turns).',
      'Warping backward also extends active timers (excluding Blindness, Confusion, Coked, and Time Stop) by the same turn count.',
    ],
    warnings: ['Warping backward extends active curses (like Sickness or Aggravate) along with buffs!'],
    tips: ['Can rescue an overtime run before returning Home, or massively extend stacked spell buffs when uncursed.'],
  },
  {
    summary: 'Safely teleports you without rock-death risk, jumping across nearby floors.',
    badges: [{ label: 'Utility / Escape', tone: 'good' }],
    details: [
      'In Town: warps to a random Town tile. In Dungeon (1–15): shifts -2 to +2 floors (can reach Town from D1–D2).',
      'In Volcano (V1–V5): shifts -1 to +2 floors; rolling below V1 warps straight to Town.',
      'Never kills you inside solid rock (unlike Level 10+ self-teleport).',
    ],
    warnings: ['Masks your HUD floor badge as "Floor ??" until you return to Town or visit the Level 8 Bank.'],
    tips: ['Keep as an emergency escape from lethal surrounds, or use on Volcano V1 for a ~25% shortcut to Town.'],
  },
  {
    summary: 'Grants Expanded Awareness for 1,800 turns (18 mobuls), widening vision and revealing distant foes.',
    badges: [{ label: 'Vision Buff', tone: 'good' }],
    details: [
      'Adds +1,800 turns to Awareness: expands exploration radius to 7×7 and torchlight radius from 4 to 6.',
      'Reveals monsters on all explored tiles across the current floor.',
    ],
    warnings: ['Does not reveal Invisible Stalkers (needs See Invisible) or Demon Lords/Lucifer (needs The Eye of Larn).'],
    tips: ['Redundant while carrying the Orb of Enlightenment; pairs great with Magic Mapping.'],
  },
  {
    summary: 'Curses the floor for 13–67 turns so monsters move and attack twice per turn.',
    badges: [{ label: 'Curse / Hazard', tone: 'danger' }],
    details: ['Adds 13–67 turns to Haste Monsters, doubling enemy movement and melee attacks each turn.'],
    warnings: ['No HUD pill is shown for Haste Monsters—watch the log message!'],
    tips: ['Cleanse with Remove Curse or Potion of Instant Healing; sell identified copies for 40 gp.'],
  },
  {
    summary: 'Restores every monster on the current floor back to full HP.',
    badges: [{ label: 'Hazard', tone: 'danger' }],
    details: ['Heals all living monsters on the current level to their maximum HP.'],
    warnings: ['Disastrous if read during a wounded boss or Demon Lord fight.'],
    tips: ['Harmless on an empty or uninjured floor; sell identified copies for 60 gp.'],
  },
  {
    summary: 'Grants Spirit Protection for 301–500 turns, halving damage from Poltergeists and Spirit Nagas.',
    badges: [{ label: 'Defense Buff', tone: 'good' }],
    details: [
      'Adds 301–500 turns to Spirit Protection, halving incoming attack damage from Poltergeists and Spirit Nagas.',
      'Same protection as the Scarab of Negate Spirit (does not stack further with it).',
    ],
    warnings: ['Does not block Spirit Naga randomized special attacks, and is not extended by Spell Extension.'],
    tips: ['Useful on Dungeon 10+ if you have not found the Scarab of Negate Spirit.'],
  },
  {
    summary: 'Grants Undead Protection for 301–500 turns, halving undead damage and blocking drain.',
    badges: [{ label: 'Defense Buff', tone: 'good' }],
    details: [
      'Adds 301–500 turns to Undead Protection: halves melee damage from Zombies, Wraiths, and Vampires.',
      'Completely blocks Wraith and Vampire level/HP drain special attacks.',
      'Same protection as the Cube of Undead Control (does not stack further with it).',
    ],
    warnings: ['Not extended by Spell Extension.'],
    tips: ['Read before engaging Wraiths or Vampires if you lack a Cube of Undead Control.'],
  },
  {
    summary: 'Grants Stealth for 251–500 turns, keeping unalerted monsters asleep as you pass.',
    badges: [{ label: 'Utility Buff', tone: 'good' }],
    details: [
      'Adds 251–500 turns to Stealth: unalerted monsters skip their turns and do not attack.',
      'Rothes, Poltergeists, Vampires, and any monster you damage are already alert and still pursue you.',
    ],
    warnings: ['Completely negated while Aggravate Monsters is active; not extended by Spell Extension.'],
    tips: ['Ideal for slipping past lethal rooms in the Volcano or rushing Home with the cure potion.'],
  },
  {
    summary: 'Reveals the entire 67×17 layout of the current floor.',
    badges: [{ label: 'Mapping', tone: 'good' }],
    details: ['Marks every tile on the floor explored, exposing all rooms, vaults, stairs, traps, and floor items.'],
    warnings: ['Monsters beyond torchlight still require Expanded Awareness or the Orb of Enlightenment to see.'],
    tips: ['Save for large late-game Dungeon or Volcano floors to find stairs and treasure vaults immediately.'],
  },
  {
    summary: 'Freezes all monsters on the floor for 30 turns (can be doubled with Spell Extension).',
    badges: [{ label: 'Crowd Control', tone: 'good' }],
    details: [
      'Adds +30 turns to Hold Monsters, stopping all monsters from moving or attacking.',
      'Eligible for doubling via Scroll of Spell Extension.',
    ],
    warnings: [
      'Dealing damage to ANY monster (melee or spell) immediately breaks Hold Monsters for every enemy on the floor!',
      'Spheres of Annihilation still drift while monsters are held.',
    ],
    tips: ['Use to escape lethal surrounds, reposition, or stack buffs before engaging.'],
  },
  {
    summary: 'Doubles the carat value (up to 2,550) of every Diamond, Ruby, Emerald, and Sapphire in your pack.',
    badges: [{ label: 'Economy', tone: 'good' }],
    details: [
      'Doubles arg (capped at 2,550) on every gemstone in GEM_IDS currently in your inventory.',
      'At the Bank, gems appraise at 100× arg (up to 255,000 gp per gem), vs. only 20× arg at the Trading Post.',
    ],
    warnings: ['Does not affect The Eye of Larn.'],
    tips: ['Hoard multiple high-value gems before reading, then always sell gems at the Bank—never the Trading Post!'],
  },
  {
    summary: 'Doubles the remaining duration (up to 99,999 turns) of active spell buffs.',
    badges: [{ label: 'Buff Synergy', tone: 'good' }],
    details: [
      'Doubles active timers for: Protection, Dexterity, Strength, Charm, Invisibility, Cancellation, Haste Self, Invulnerability, Scare Monster, Hold Monster, and Time Stop.',
    ],
    warnings: ['Does NOT extend potion buffs (Heroism, Giant Strength, Fire Resistance, See Invisible), Stealth, Awareness, Spirit/Undead Protection, or curses.'],
    tips: ['Cast and stack your best buff spells first, then read Spell Extension to double all of them together.'],
  },
  {
    summary: 'Permanently identifies every potion and scroll currently in your pack.',
    badges: [{ label: 'Knowledge', tone: 'good' }],
    details: ['Marks all held potions and scrolls as known for the rest of the run, unlocking Trading Post sales for them.'],
    warnings: ['Does not identify items lying on the floor.'],
    tips: ['Wait until you are carrying several unidentified potions and scrolls to maximize value.'],
  },
  {
    summary: 'Clears active curses and sickness immediately.',
    badges: [{ label: 'Cleanse', tone: 'good' }],
    details: [
      'Immediately expires Confusion, Aggravate Monsters, Haste Monsters, Itching, Clumsiness, and Sickness (half-damage).',
    ],
    warnings: ['Because Blindness blocks reading scrolls, you cannot read Remove Curse to cure Blindness directly.'],
    tips: ['Carry a spare as cheap insurance against Itching, Clumsiness, or Aggravate.'],
  },
  {
    summary: 'Ultra-rare nuke: obliterates non-boss monsters in the 3×3 area around you and halves Demon Lord HP.',
    badges: [{ label: 'Ultra-Rare (1.2%)', tone: 'epic' }],
    details: [
      'Instantly kills all non-demon-lord monsters (IDs 1–56, including Dragons & Nagas) in the 3×3 area for full XP.',
      'Halves the current HP ((hp >> 1) + 1) of Demon Lords, the Demon Prince, and Lucifer.',
    ],
    warnings: ['Monsters killed by Annihilation drop NO loot, gold, or stolen items (avoid using on a Leprechaun/Nymph holding your gear).'],
    tips: ['Save for desperate surrounds or Lucifer/Demon Prince fights—or sell for 7,800 gp if you need cash.'],
  },
  {
    summary: 'Fires an aimed 150-power piercing beam that blasts enemies and shatters walls, doors, thrones, and statues.',
    badges: [{ label: 'Attack / Dig Ray', tone: 'good' }],
    details: [
      'Enters 8-way aim mode (Esc cancels and refunds if read from pack; 1 turn when fired).',
      'Pierces monsters, losing 3 + floor(difficulty/2) power per tile and monster HP absorbed.',
      'Shatters stone walls (power ≥ 50+diff, above Volcano V3), closed doors (≥ 40), thrones (> 33, spawns Gnome King), and statues (> 44, drops a spellbook).',
    ],
    warnings: [
      'Mirrors and Lucifer ALWAYS reflect the beam back at you; Demon Lords have a 9% reflection chance!',
      'Cannot break walls on Volcano V3–V5; fizzles and wastes the scroll if fired while Confused.',
    ],
    tips: ['Great for breaking into sealed treasure vaults or cracking statues for free spellbooks—just check for Mirrors first!'],
  },
  {
    summary: 'Ultra-rare life-saver: grants a permanent, stackable charge that revives you at full HP upon fatal harm.',
    badges: [{ label: 'Ultra-Rare (1.2%)', tone: 'epic' }],
    details: [
      'Permanently increments Life Protection charges (+1, stackable, no turn timer).',
      'Automatically restores full HP when killed by combat, traps, bottomless pits, Spheres of Annihilation, or backfired spells.',
    ],
    warnings: [
      'Does NOT save you if you run out of the 400-mobul time limit at Home.',
      'No HUD badge currently shows remaining Life Protection charges.',
    ],
    tips: ['Almost always read immediately once identified—a full-HP extra life is priceless in the Volcano.'],
  },
];

const POTION_INFO = [
  {
    summary: 'Puts you to sleep for up to 12 − (CON ÷ 4) turns, leaving nearby monsters free to act.',
    badges: [{ label: 'Hazard', tone: 'danger' }],
    details: [
      'Incapacitates you for max(0, rnd(11) - floor(CON / 4) + 1) turns (0 turns at CON ≥ 48).',
      'Monsters move/attack and random spawns continue ticking during sleep.',
    ],
    warnings: ['Lethal if drunk unidentified next to strong monsters.'],
    tips: ['Test unknown potions in Town or cleared rooms; sell identified copies for 40 gp.'],
  },
  {
    summary: 'Restores 21–40 + Hero Level HP when wounded—or permanently raises Max HP by +1 at full HP!',
    badges: [{ label: 'Healing / +Max HP', tone: 'good' }],
    details: [
      'If HP < Max HP: heals rnd(20) + 20 + level HP.',
      'If HP === Max HP: permanently increases both Max HP and current HP by +1!',
    ],
    warnings: ['Does not cleanse curses or Sickness (unlike Instant Healing).'],
    tips: ['Wait for natural regen to hit full HP before drinking spare bottles to farm permanent +1 Max HP.'],
  },
  {
    summary: 'Immediately promotes you to the next hero level plus +1 bonus Max HP.',
    badges: [{ label: 'Level Up', tone: 'good' }],
    details: [
      'Advances XP to the next SKILL_XP threshold, triggering full level-up HP/SP gains and rank advancement.',
      'Also grants +1 Max HP and +1 HP on top of the level-up.',
    ],
    warnings: [],
    tips: ['Hoard until high hero levels (15+) when XP gaps reach millions of XP, and raise CON first for larger HP rolls.'],
  },
  {
    summary: 'Permanently increases one random base attribute (STR, INT, WIS, CON, DEX, or CHA) by +1.',
    badges: [{ label: '+1 Random Stat', tone: 'good' }],
    details: ['Randomly picks one of the 6 core attributes (1/6 chance each) and adds +1 permanently.'],
    warnings: [],
    tips: ['Drink immediately once identified; solid 1,000 gp buy in the DND Store once core gear is set.'],
  },
  {
    summary: 'Permanently increases Wisdom by +1 or +2 (50/50 chance).',
    badges: [{ label: '+WIS', tone: 'good' }],
    details: [
      'Adds 1 or 2 to base WIS.',
      'Improves Phantasmal Forces (100% at WIS ≥ 18) and Finger of Death (100% at WIS ≥ 21).',
    ],
    warnings: ['Does not raise Max SP or SP regen speed.'],
    tips: ['At 500 gp in the DND Store, this is one of the cheapest permanent stat boosts in the game.'],
  },
  {
    summary: 'Permanently increases base Strength by +1—or jumps straight to 12 if currently below 12!',
    badges: [{ label: '+STR', tone: 'good' }],
    details: [
      'If base stats.str < 12, sets base STR directly to 12 (up to +9 STR for Rambo or +4 for Wizard/Elf/Rogue!).',
      'Otherwise permanently adds +1 to base STR.',
    ],
    warnings: [],
    tips: ['Essential early DND Store buy (1,500 gp) for low-STR classes like Wizard, Elf, Rogue, or Rambo.'],
  },
  {
    summary: 'Permanently increases Charisma by +1.',
    badges: [{ label: '+CHA', tone: 'good' }],
    details: [
      'Adds +1 to base CHA, extending Charm Monster (chm) duration and improving monster awe checks.',
    ],
    warnings: ['Does not change DND Store buy prices or Trading Post sell values.'],
    tips: ['Drink when found, or sell for 140 gp if not using Charm Monster.'],
  },
  {
    summary: 'Permanently lowers base Strength by 1 (minimum 3).',
    badges: [{ label: 'Hazard (-STR)', tone: 'danger' }],
    details: ['Reduces stats.str by 1 permanently (floored at 3).'],
    warnings: ['Cannot be cured with Remove Curse or Instant Healing!'],
    tips: ['Never drink once identified; sell at the Trading Post for 60 gp.'],
  },
  {
    summary: 'Permanently increases Intelligence by +1.',
    badges: [{ label: '+INT', tone: 'good' }],
    details: [
      'Adds +1 to base INT, cutting spell fizzle chance (stat check eliminated at INT ≥ 18) and steadying Spheres of Annihilation.',
    ],
    warnings: ['Does not raise Max SP or SP regen speed.'],
    tips: ['Worth buying (2,000 gp) for casters pushing to 18 INT or recovering INT spent on Permanence / Invulnerability.'],
  },
  {
    summary: 'Reveals the locations of all gold piles on the current floor.',
    badges: [{ label: 'Detection', tone: 'good' }],
    details: ['Marks all tiles containing gold piles as explored on the current map.'],
    warnings: ['Does not reveal gemstones, chests, or The Eye of Larn (use Treasure Finding for those).'],
    tips: ['Useful for spotting sealed treasure vaults before digging in.'],
  },
  {
    summary: 'Reveals the floor tiles currently occupied by monsters on this level.',
    badges: [{ label: 'Detection', tone: 'good' }],
    details: ['Marks every tile currently holding a monster as explored on the map.'],
    warnings: ['Without Expanded Awareness or the Orb of Enlightenment, distant monster sprites remain hidden outside your 4-tile torchlight!'],
    tips: ['Helps spot populated rooms/vaults across unexplored sections of the floor.'],
  },
  {
    summary: 'Wipes your explored map memory of the current floor.',
    badges: [{ label: 'Hazard', tone: 'warn' }],
    details: [
      'Resets know[x][y] = 0 across the entire current floor, leaving only your immediate surroundings visible.',
      'Does not erase known spells, stats, or other floors.',
    ],
    warnings: [],
    tips: ['Sell identified copies at the Trading Post for 60 gp.'],
  },
  {
    summary: 'Ordinary water with no magical effect.',
    badges: [{ label: 'Dud / Junk', tone: 'neutral' }],
    details: ['Consumes the potion and 1 turn with no effect.'],
    warnings: [],
    tips: ['Safe to drop or sell at the Trading Post for 40 gp.'],
  },
  {
    summary: 'Curses you with Blindness for 500 turns, blocking vision, scrolls, and spellbooks.',
    badges: [{ label: 'Curse / Hazard', tone: 'danger' }],
    details: [
      'Sets Blindness for 500 turns: drops torchlight radius to 0 and stops map exploration.',
      'Prevents reading scrolls and spellbooks (not affected by Time Warp).',
    ],
    warnings: ['Scroll of Remove Curse CANNOT be read while blind—cure with Cure Blindness (cbl), Potion of Instant Healing, or a College course!'],
    tips: ['Sell identified copies for 80 gp.'],
  },
  {
    summary: 'Curses you with Confusion for 21–29 turns, scrambling movement and fizzling aimed spells.',
    badges: [{ label: 'Curse / Hazard', tone: 'danger' }],
    details: ['Applies 21–29 turns of Confusion: 75% random movement steps and aimed spell/Pulverization fizzles.'],
    warnings: ['Can stumble you into traps, pits, or Spheres of Annihilation.'],
    tips: ['Cleanse with Remove Curse or Instant Healing; sell identified copies for 70 gp.'],
  },
  {
    summary: 'Grants +11 to ALL 6 attributes for 250 turns—and leaves +1 to all 6 permanently when it expires!',
    badges: [{ label: 'Mega Buff + Perm +1 All', tone: 'epic' }],
    details: [
      'If HERO is not active, adds +11 to STR, INT, WIS, CON, DEX, and CHA for 250 turns.',
      'Upon expiring, only subtracts -10 from each—permanently keeping +1 to all 6 stats!',
    ],
    warnings: [
      'Do NOT drink a second Heroism while HERO is already active, or you only extend the timer and lose the permanent +1 to all 6 stats!',
      'Not extended by Spell Extension.',
    ],
    tips: ['Always wait until the HERO buff disappears before drinking another bottle.'],
  },
  {
    summary: 'Permanently increases Constitution by +1.',
    badges: [{ label: '+CON', tone: 'good' }],
    details: [
      'Adds +1 to base CON, boosting HP gained on future level-ups and shortening Potion of Sleep duration.',
    ],
    warnings: ['Does not retroactively add HP for past levels.'],
    tips: ['Buy and drink early (900 gp) before gaining multiple hero levels.'],
  },
  {
    summary: 'Grants +21 bonus Strength for 700 turns—and leaves +1 Strength permanently when it expires!',
    badges: [{ label: 'Combat Buff + Perm +1 STR', tone: 'good' }],
    details: [
      'If GIANT-STR is not active, adds +21 strExtra (+21 base melee damage per hit) for 700 turns.',
      'Upon expiring, only subtracts -20—permanently keeping +1 Strength!',
    ],
    warnings: [
      'Do NOT drink a second Giant Strength while GIANT-STR is already active, or you forfeit the permanent +1 STR!',
      'Not extended by Spell Extension.',
    ],
    tips: ['Wait for GIANT-STR to wear off before drinking another bottle.'],
  },
  {
    summary: 'Grants Fire Resistance for 1,000 turns (10 mobuls), negating fire breath completely.',
    badges: [{ label: 'Defense Buff', tone: 'good' }],
    details: [
      'Adds +1,000 turns to Fire Resistance, reducing Hell Hound and Dragon/Type I Demon Lord fire breath damage to 0.',
    ],
    warnings: ['Does NOT block Cold breath, Poison tail, or Psionics. Not extended by Spell Extension.'],
    tips: ['Drink before engaging Red/Bronze/Silver Dragons or Type I Demon Lords.'],
  },
  {
    summary: 'Reveals all gemstones, standard gold piles, and The Eye of Larn across the current floor.',
    badges: [{ label: 'Detection', tone: 'good' }],
    details: [
      'Marks tiles containing Diamonds, Rubies, Emeralds, Sapphires, standard gold piles (OGOLDPILE/OMAXGOLD), and The Eye of Larn as explored.',
    ],
    warnings: ['Omits ODGOLD/OKGOLD gold piles (use Gold Detection for all gold).'],
    tips: ['Pop on Dungeon 15 to locate The Eye of Larn right away, or on deep floors to spot gem vaults.'],
  },
  {
    summary: 'Fully restores HP to maximum and cleanses all active curses and sickness.',
    badges: [{ label: 'Full Heal + Cleanse', tone: 'good' }],
    details: [
      'Heals you to full hpMax and clears Blindness, Confusion, Sickness/Poison, Itching, Clumsiness, Aggravate, and Haste Monsters.',
      'Unlike scrolls, potions can be drunk while Blind—making this a reliable cure for Blindness!',
    ],
    warnings: ['Does not grant +1 Max HP at full HP (unlike Potion of Healing).'],
    tips: ['Carry 1–2 as emergency Volcano insurance.'],
  },
  {
    summary: 'QUEST WIN ITEM — DO NOT DRINK! Deliver this to Your Home in Town within 400 mobuls to win.',
    badges: [{ label: 'Quest Win Item', tone: 'epic' }, { label: 'DO NOT DRINK', tone: 'danger' }],
    details: [
      'Always recognized from the start of the game; spawns only on Volcano V5 guarded by Lucifer.',
      'Entering Your Home in Town while carrying it (with gtime ≤ 40,000) cures your daughter and wins the game!',
    ],
    warnings: [
      'Drinking it consumes the potion with no benefit and permanently ruins your run!',
      'Can be stolen by Nymphs unless you carry a Device of Theft-Prevention.',
    ],
    tips: ['Never click Drink! Escape straight to Town as soon as you pick it up.'],
  },
  {
    summary: 'Curses you with Sickness for 201–400 turns, halving all weapon and spell damage you deal.',
    badges: [{ label: 'Curse / Hazard', tone: 'danger' }],
    details: [
      'Applies 201–400 turns of Sickness (halfDam), cutting melee and hitMon spell damage in half.',
      'Does not drain HP over time.',
    ],
    warnings: ['Extended if you warp backward with a Scroll of Time Warp.'],
    tips: ['Cleanse with Remove Curse or Instant Healing; sell identified copies for 100 gp.'],
  },
  {
    summary: 'Grants See Invisible for 401–1,400 turns, exposing Invisible Stalkers.',
    badges: [{ label: 'Vision Buff', tone: 'good' }],
    details: [
      'Adds 401–1,400 turns to See Invisible, revealing Invisible Stalkers on the map.',
      'While carrying an Amulet of Invisibility, See Invisible NEVER ticks down!',
    ],
    warnings: ['Does NOT reveal Demon Lords, Demon Prince, or Lucifer (those require The Eye of Larn).'],
    tips: ['Drink after acquiring an Amulet of Invisibility for permanent See Invisible.'],
  },
];

const RING_DETAILS = {
  [OBJ.ORINGOFEXTRA]: {
    summary: (arg) => `Passive (works in pack): Grants +${5 * (arg + 1)} HP per regeneration tick (base +5, +5 per enchant).`,
    bonusText: (arg) => `+${5 * (arg + 1)} HP/tick`,
    details: [
      'Works passively in your pack—no equip slot or 2-ring limit; stacks additively with all regeneration rings.',
      'HP regen ticks every max(1, 22 + 2×difficulty − level) turns in Classic, or max(1, 14 + difficulty − level) in Casual.',
      'Spawns only in DND Store (1 copy) and rarely on dungeon floors (0.66%/floor at +0).',
    ],
    tips: ['One of the best gold buys in the DND Store (10,000 gp), giving 6× baseline HP regen even unlabeled (+0).'],
  },
  [OBJ.OREGENRING]: {
    summary: (arg) => `Passive (works in pack): Grants +${arg + 1} HP per regeneration tick.`,
    bonusText: (arg) => `+${arg + 1} HP/tick`,
    details: [
      'Works passively in your pack and stacks additively with baseline regen and other regeneration rings.',
      'HP regen ticks every max(1, 22 + 2×difficulty − level) turns in Classic, or max(1, 14 + difficulty − level) in Casual.',
    ],
    tips: ['Affordable early recovery boost (2,200 gp) before you can buy Extra Regeneration.'],
  },
  [OBJ.OPROTRING]: {
    summary: (arg) => `Passive (works in pack): Grants +${arg + 1} AC (base +1, plus enchantment bonus).`,
    bonusText: (arg) => `+${arg + 1} AC`,
    details: [
      'Works passively in your pack and stacks with armor, shields, and other rings.',
      'AC reduces incoming damage and lowers enemy hit and special-attack chances.',
      'Completely immune to Rust Monsters.',
    ],
    tips: ['The DND Store Ring of Protection +1 (1,500 gp) actually grants +2 AC at just 1 lb—an incredible early buy.'],
  },
  [OBJ.OENERGYRING]: {
    summary: (arg) => `Passive (works in pack): Grants +${arg + 1} Energy, speeding up Spell Point (SP) regeneration.`,
    bonusText: (arg) => `+${arg + 1} Energy`,
    details: [
      'Classic SP interval: max(5, 100 + 4×(difficulty − level − Energy)) turns (−4 turns per point).',
      'Casual SP interval: max(4, 50 + 2×(difficulty − level − Energy)) turns (−2 turns per point).',
      'Does not raise maximum SP.',
    ],
    tips: ['Sell surplus Energy Rings once your hero level + Energy reaches the 5-turn (Classic) or 4-turn (Casual) regen cap.'],
  },
  [OBJ.ODEXRING]: {
    summary: (arg) => `Passive (works in pack): Grants +${arg + 1} Dexterity.`,
    bonusText: (arg) => `+${arg + 1} DEX`,
    details: [
      'Boosts melee hit chance (+5% per DEX in toHit), pit-trap avoidance (+9 margin per DEX), and safe carry weight climbing out of the Volcano (+5 lbs per DEX).',
      'Does not reduce monster melee damage (only AC does that).',
    ],
    tips: ['High priority for low-DEX brawlers (Ogre, Dwarf, Rambo) to land hits on armored enemies.'],
  },
  [OBJ.OSTRRING]: {
    summary: (arg) => `Passive (works in pack): Grants +${arg + 1} bonus Strength (strExtra).`,
    bonusText: (arg) => `+${arg + 1} STR`,
    details: [
      'Adds directly 1:1 to base melee damage in fullHit() (twice as much damage per point as Weapon Class!) and scales Sleep/Web touch spell damage.',
      'Raises safe pack weight thresholds in the Volcano shaft (+3 lbs down, +5 lbs up per STR).',
    ],
    tips: ['At 850 gp for +2 STR, the DND Store Ring of Strength +1 is the highest-value early damage buy!'],
  },
  [OBJ.OCLEVERRING]: {
    summary: (arg) => `Passive (works in pack): Grants +${arg + 1} Intelligence.`,
    bonusText: (arg) => `+${arg + 1} INT`,
    details: [
      'Reduces spell fizzle chance (stat failure eliminated at INT ≥ 18, leaving only a flat 1/23 fizzle rate) and steadies Spheres of Annihilation.',
      'Store-exclusive: the single copy in the DND Store is the only one in the game.',
    ],
    tips: ['Keep for reaching 18 INT or buffering permanent INT costs on Permanence / Invulnerability.'],
  },
  [OBJ.ODAMRING]: {
    summary: (arg) => `Passive (works in pack): Grants +${arg + 1} Weapon Class (WC).`,
    bonusText: (arg) => `+${arg + 1} WC`,
    details: [
      'Adds +(arg + 1) WC, contributing +0.5 max melee damage per WC (wc >> 1) and +1 accuracy per 4 WC.',
      'Store-exclusive: the single copy in the DND Store is the only one in the game.',
    ],
    tips: ['Ring of Strength (+2 STR for 850 gp) and Belt of Striking (+2+ WC) give better damage per gold; buy this as late-game filler.'],
  },
};

const ARMOR_EXTRA = {
  [OBJ.OLEATHER]: {
    summary: 'Light body armor that never rusts.',
    tips: ['Great lightweight (8 lb) rust-proof starter armor, especially enchanted +3 to +5 drops.'],
  },
  [OBJ.OSTUDLEATHER]: {
    summary: 'Light-medium leather armor reinforced with metal studs.',
    tips: ['Acceptable starting armor for Klingon, though Ring Mail or Chain Mail quickly outclasses it.'],
  },
  [OBJ.ORING]: {
    summary: 'Metal ring mail body armor (not a magic ring!).',
    tips: ['Solid 400 gp early AC upgrade for unarmored classes like Ogre, Dwarf, or Wizard.'],
  },
  [OBJ.OCHAIN]: {
    summary: 'Medium interlocking chain armor with solid mid-game protection.',
    tips: ['Enchanted +3 to +5 dungeon Chain Mail can carry you cleanly until Stainless Plate or Elven Chain.'],
  },
  [OBJ.OSPLINT]: {
    summary: 'Heavy splint armor that spawns rarely on dungeon floors (never in normal loot tables).',
    tips: ['Usually skipped in the DND Store in favor of Chain Mail + Ring of Protection +1.'],
  },
  [OBJ.OPLATE]: {
    summary: 'Heavy steel plate mail offering strong mid-to-late protection.',
    tips: ['Deep floor drops (4+) can roll up to +7; watch out for Rust Monsters.'],
  },
  [OBJ.OPLATEARMOR]: {
    summary: 'Store-exclusive heavy plate armor (40 lbs).',
    tips: ['Still rustable despite its 9,000 gp cost—saving for rust-proof Stainless Plate Armor is usually wiser.'],
  },
  [OBJ.OSSPLATE]: {
    summary: 'Store-exclusive endgame stainless steel plate that is completely immune to Rust Monsters!',
    tips: ['Guaranteed best buyable armor (12 AC, rust-proof); enchant safely up to +9 for 21 AC.'],
  },
  [OBJ.OELVENCHAIN]: {
    summary: 'Unique artifact armor: highest AC in the game (15 base), lightweight (15 lbs), and rust-proof!',
    tips: ['Best-in-slot armor; enchant safely up to +9 for 24 AC at only 15 lbs.'],
  },
};

const WEAPON_EXTRA = {
  [OBJ.ODAGGER]: {
    summary: 'Light 1-lb starter blade with low damage.',
    tips: ['Upgrade quickly to a Spear, Flail, or Battle Axe unless carrying a +4/+5 copy for Rust Monsters.'],
  },
  [OBJ.OSPEAR]: {
    summary: 'Lightweight 1-handed starter weapon compatible with a Shield.',
    tips: ['Great 200 gp early weapon for unarmed classes (Ogre, Klingon, Elf).'],
  },
  [OBJ.OFLAIL]: {
    summary: 'Mid-tier 1-handed weapon compatible with a Shield.',
    tips: ['Decent early upgrade, though Ring of Strength +1 (850 gp) often adds more damage for almost the same price.'],
  },
  [OBJ.OBATTLEAXE]: {
    summary: 'Heavy 1-handed axe compatible with a Shield.',
    tips: ['Affordable mid-game bridge before Longsword or Sunsword.'],
  },
  [OBJ.OLONGSWORD]: {
    summary: 'Reliable 1-handed sword compatible with a Shield.',
    tips: ['Solid mid-game workhorse until you acquire a Sunsword or unique artifact weapon.'],
  },
  [OBJ.O2SWORD]: {
    summary: 'Heavy two-handed blade with high WC—cannot be wielded alongside a Shield.',
    tips: ['Floor spawns on levels 4+ can roll +1 to +6; otherwise Longsword + Shield or saving for Sunsword is safer.'],
  },
  [OBJ.OSWORD]: {
    summary: 'Endgame 1-handed sunsword (32 base WC) that cannot dull below +0 or disintegrate!',
    tips: ['Best non-unique weapon in the game—Shield-compatible, indestructible, and safe to enchant up to +9 (41 WC).'],
  },
  [OBJ.OLANCE]: {
    summary: 'Legendary lance: deals 10,000 damage/hit to standard foes, but drops to 300 damage vs. Demon Lords and Lucifer.',
    details: [
      'Sets lanceDeath when wielded: fullHit() returns 10,000 against monsters below Demon Lord (IDs 1–56).',
      'Against Demon Lords, the Demon Prince, and Lucifer, damage per hit is capped at 300 ("merely tickles...").',
      'Still requires passing the melee toHit accuracy roll!',
    ],
    warnings: ['Rambo cannot sell his starting Lance of Death at the Trading Post.'],
    tips: ['Raise DEX and level so hits land reliably; switch to Slayer for Demon Lords and Lucifer.'],
  },
  [OBJ.OSWORDofSLASHING]: {
    summary: 'Unique indestructible 1-handed sword (30 base WC) that passively grants +5 DEX in your pack.',
    details: [
      'Passively adds +5 DEX simply by being carried in your pack.',
      'Cannot dull below +0 or disintegrate against Rust Monsters, Disenchantresses, or Cubes.',
    ],
    tips: ['Premier all-around weapon—even if wielding another blade later, carrying it keeps +5 DEX.'],
  },
  [OBJ.OHAMMER]: {
    summary: 'Unique hammer with the highest base WC (35), granting +10 STR and +10 DEX in pack at the cost of -10 INT.',
    details: [
      'Passively grants +10 STR (strExtra) and +10 DEX while in your pack.',
      'Imposes -10 INT (floored at 1) while carried; your original INT is restored when dropped or sold.',
    ],
    warnings: ['The -10 INT penalty severely hurts spell reliability while in your pack!'],
    tips: ['Unbeatable for pure melee bruisers; spellcasters should sell it (15,000+ gp) or drop it before casting.'],
  },
  [OBJ.OVORPAL]: {
    summary: 'Unique 1-lb blade with a 5% (1/20) chance per hit to instantly behead standard headed enemies.',
    details: [
      'On melee hit against a headed, beheadable monster (including Dragons!), 1-in-20 chance to kill it in one blow.',
      'Omitted from packWeight(), so it weighs only 1 lb.',
    ],
    warnings: ['Water Lord, Spirit Naga, Demon Lords, Demon Prince, Lucifer, and headless monsters are immune to beheading.'],
    tips: ['Great lightweight Dragon-killer or 16,000 gp sale at the Trading Post.'],
  },
  [OBJ.OSLAYER]: {
    summary: 'Ultimate anti-demon sword: passively grants +10 INT and deals 10,000 dmg/hit to Demon Lords & Lucifer.',
    details: [
      'Passively adds +10 INT while carried in your pack.',
      'When wielded against Demon Lords, Demon Prince, or Lucifer: deals 10,000 dmg/hit and cuts their physical melee damage by 10%–50%.',
    ],
    warnings: ['Dullable—avoid swinging it into Rust Monsters or Cubes without backup.'],
    tips: ['Must-wield endgame weapon for Dungeon 11–15 and Volcano V1–V5.'],
  },
  [OBJ.OPSTAFF]: {
    summary: 'Unique indestructible staff whose best powers work passively in your pack: +10 WIS & 75% special-attack block.',
    details: [
      'Passively grants +10 WIS while carried in your pack (even when not wielded!).',
      'Passively gives a 75% chance to block special attacks from Wraiths, Vampires, Demon Lords, and the Demon Prince.',
      'Cannot dull below +0 or disintegrate.',
    ],
    warnings: ['Does NOT block Lucifer special attacks, and has only 10 base WC in melee.'],
    tips: ['Leave it unwielded in your pack for its passive +10 WIS and 75% special defense while wielding Slayer or Sunsword.'],
  },
};

const RELIC_INFO = {
  [OBJ.OLARNEYE]: {
    title: 'The Eye of Larn',
    category: 'Unique Quest Relic',
    badges: [{ label: 'Passive · Pack', tone: 'good' }, { label: 'Reveals Demons', tone: 'epic' }],
    summary: 'Passive (works in pack): Reveals invisible Demon Lords, the Demon Prince, and Lucifer, and appraises for huge gold at the Bank.',
    details: [
      'Guaranteed drop on Dungeon 15 guarded by a Demon Prince.',
      'Allows you to see Demon Lords (57–63), the Demon Prince (64), and Lucifer (65).',
      'Appraises at the Bank for 250,000 − 700 × mobuls elapsed (minimum 50,000 gp).',
    ],
    warnings: [
      'Unsellable at the Trading Post and unaffected by Scroll of Gem Perfection.',
      'Do NOT sell it at the Level 8 Bank before finishing Volcano V5, or demons will become invisible again!',
    ],
    tips: ['Keep in pack throughout the Volcano, then sell at the Bank on your way home if you want score/gold.'],
  },
  [OBJ.OORB]: {
    title: 'Orb of Enlightenment',
    category: 'Unique Relic',
    badges: [{ label: 'Passive · Pack', tone: 'good' }],
    summary: 'Passive (works in pack): Grants permanent Expanded Awareness across every floor.',
    details: [
      'Expands map reveal radius to 7×7 and torchlight sight radius from 4 to 6.',
      'Shows monsters across all explored tiles on the current floor.',
    ],
    warnings: ['Still requires See Invisible for Invisible Stalkers and The Eye of Larn for Demon Lords/Lucifer.'],
    tips: ['Pairs cleanly with Magic Mapping or Enlightenment scrolls.'],
  },
  [OBJ.OORBOFDRAGON]: {
    title: 'Orb of Dragon Slaying',
    category: 'Unique Relic',
    badges: [{ label: 'Passive · Pack', tone: 'good' }],
    summary: 'Passive (works in pack): Triples (×3) all weapon and spell damage dealt to Dragons!',
    details: [
      'Multiplies hitMon() damage by ×3 against White, Bronze, Green, Silver, Platinum, and Red Dragons.',
      'Applies to both melee attacks and damage spells.',
    ],
    warnings: ['Multiple copies do not stack beyond ×3.'],
    tips: ['Huge power spike on deep Dungeon floors (8–15) where Dragons yield massive XP.'],
  },
  [OBJ.OSPIRITSCARAB]: {
    title: 'Scarab of Negate Spirit',
    category: 'Unique Relic',
    badges: [{ label: 'Passive · Pack', tone: 'good' }],
    summary: 'Passive (works in pack): Halves attack damage taken from Poltergeists and Spirit Nagas.',
    details: [
      'Halves physical attack damage from Poltergeists and Spirit Nagas.',
      'Does not stack further with Scroll of Spirit Protection.',
    ],
    warnings: ['Does not block Spirit Naga randomized special attacks.'],
    tips: ['Carry through Dungeon 10+ to blunt Spirit Naga damage at just 1 lb.'],
  },
  [OBJ.OCUBEofUNDEAD]: {
    title: 'Cube of Undead Control',
    category: 'Unique Relic',
    badges: [{ label: 'Passive · Pack', tone: 'good' }],
    summary: 'Passive (works in pack): Halves undead damage and completely blocks Wraith & Vampire drain attacks!',
    details: [
      'Halves melee damage from Zombies, Wraiths, and Vampires.',
      'Completely blocks Wraith and Vampire special level/HP drain attacks.',
    ],
    warnings: ['Does not stack further with Scroll of Undead Protection; does not affect Gelatinous Cubes.'],
    tips: ['Essential protection against permanent level and max-HP loss.'],
  },
  [OBJ.ONOTHEFT]: {
    title: 'Device of Theft-Prevention',
    category: 'Unique Relic',
    badges: [{ label: 'Passive · Pack', tone: 'good' }],
    summary: 'Passive (works in pack): Completely blocks Leprechaun gold theft and Nymph item theft.',
    details: [
      'Prevents Leprechauns, Nymphs, and Spirit Nagas (rolling theft) from stealing gold, rings, or Cure Dianthroritis.',
    ],
    warnings: ['Does not prevent Disenchantress disenchanting or Rust Monster corrosion.'],
    tips: ['Keep in pack at all times once carrying valuable passive rings, artifacts, or Cure Dianthroritis!'],
  },
  [OBJ.OHANDofFEAR]: {
    title: 'The Hand of Fear',
    category: 'Unique Relic',
    badges: [{ label: 'Passive · Pack', tone: 'good' }],
    summary: 'Passive (works in pack): Causes 40% monster flee chance and triples Scare Monster (sca) spell duration.',
    details: [
      'Gives standard monsters (up through Type I Demon Lord, excluding Platinum Dragon) a 40% chance/turn to flee randomly.',
      'Triples Scare Monster (sca) spell duration, and when active gives even Bosses & Lucifer a 50% chance/turn to flee.',
    ],
    warnings: ['Fleeing monsters move randomly and can still attack if they step onto your tile.'],
    tips: ['Strong defensive crowd control for casters or fast escapes.'],
  },
  [OBJ.OSPHTALISMAN]: {
    title: 'The Talisman of the Sphere',
    category: 'Unique Relic',
    badges: [{ label: 'Passive · Pack', tone: 'good' }],
    summary: 'Passive (works in pack): Grants Sphere of Annihilation immunity and empowers Spheres to destroy Demon Lords.',
    details: [
      'Protects you from colliding with or walking into Spheres of Annihilation.',
      'Lets your conjured Spheres (sph) destroy Demon Lords & the Demon Prince (and gives a 70% chance to destroy Lucifer).',
    ],
    warnings: ['Does NOT prevent the 1-in-23 cast-time self-kill backfire when casting Sphere of Annihilation (sph)!'],
    tips: ['Must-carry if using the sph spell in the deep Dungeon or Volcano.'],
  },
  [OBJ.OWWAND]: {
    title: 'Wand of Wonder',
    category: 'Unique Relic',
    badges: [{ label: 'Passive · Pack', tone: 'good' }],
    summary: 'Passive (works in pack): Lets you float safely over all Pits and Trapdoors.',
    details: [
      'Prevents falling into Pits and Trapdoors—including bottomless instant-death pits/trapdoors on Dungeon 15 and Volcano V5!',
    ],
    warnings: ['Does NOT protect against Express Elevators, arrow/dart traps, or teleport traps.'],
    tips: ['Priceless 1-lb safety net for Dungeon 15 and Volcano V5.'],
  },
  [OBJ.OBRASSLAMP]: {
    title: 'Brass Lamp',
    category: 'Unique Relic',
    badges: [{ label: 'Floor Active (Drop & Rub)', tone: 'epic' }],
    summary: 'Drop on the floor and step on it to rub: can summon a Genie to teach you ANY spell!',
    details: [
      '25%–35% chance (scaling with level) to summon a friendly Genie offering any of the 39 spells.',
      '10% chance an angry Genie blasts you for floor(HP/2) + 1 un-saveable damage (safe if HP ≥ 3).',
      'Otherwise nothing happens, with a 14% chance the lamp vanishes (allowing another to spawn later).',
    ],
    warnings: ['Cannot be rubbed from inside the Pack drawer—you must Drop it and step on it! Ensure HP ≥ 3 before rubbing.'],
    tips: ['Wish for game-changing spells like Permanence (per), Time Stop (stp), Genocide (gen), or Walk Through Walls (wtw).'],
  },
  [OBJ.OAMULET]: {
    title: 'Amulet of Invisibility',
    category: 'Special Relic',
    badges: [{ label: 'Passive · Pack', tone: 'good' }],
    summary: 'Passive (works in pack): Extends Invisibility (inv) spell duration and freezes See Invisible permanently.',
    details: [
      'Adds (arg + 1) × 128 turns (+768 turns for the DND Store +5 copy) to every Invisibility (inv) spell cast.',
      'Prevents an active Potion of See Invisible timer from ticking down while carried.',
    ],
    warnings: ['Does NOT make you passively invisible on its own—you still need to cast the Invisibility (inv) spell!'],
    tips: ['Great 4,000 gp buy if you cast inv or want permanent See Invisible from one potion.'],
  },
  [OBJ.OBELT]: {
    title: 'Belt of Striking',
    category: 'Special Relic / Weapon',
    badges: [{ label: 'Passive · Pack', tone: 'good' }, { label: 'Can Dull (if Wielded)', tone: 'warn' }],
    summary: 'Passive (works in pack): Grants +(2×arg + 2) Weapon Class just by carrying it; can also be wielded.',
    details: [
      'Passively adds (arg × 2) + 2 WC simply by sitting in your pack (+2 WC at +0, +4 at +1, +20 at +9).',
      'When wielded, adds 7 + arg WC on top of the passive bonus and can be enchanted with Scroll of Enchant Weapon.',
    ],
    warnings: ['Dullable if wielded! Keep it unwielded in your pack during combat (only wield momentarily to enchant).'],
    tips: ['Stacks across multiple belts and leaves your weapon hand free for Sunsword or Slayer!'],
  },
};

const DRUG_INFO = {
  [OBJ.OSPEED]: {
    title: 'Killer Speed',
    summary: 'Grants temporary Haste Self (+200 + level turns), but inflicts Sickness (half-damage) for 301–500 turns.',
  },
  [OBJ.OACID]: {
    title: 'Groovy Acid',
    summary: 'Adds +2 WIS and +2 CHA permanently, at the cost of Confusion (11–20 turns) and 151–350 turns of Blindness.',
  },
  [OBJ.OHASH]: {
    title: 'Monster Hash',
    summary: 'Grants +2 WIS and +2 INT permanently, while triggering Aggravate Monsters (1,500 turns) and Expanded Awareness (1,500 turns).',
  },
  [OBJ.OSHROOMS]: {
    title: 'Trippy Shrooms',
    summary: 'Adds +2 INT & +2 WIS, lowers CON & DEX by 2, hastes monsters (26–100 turns), and hallucinates for 51–150 turns.',
  },
  [OBJ.OCOKE]: {
    title: 'Cool Coke',
    summary: 'Massive 10-turn stat surge (+33 all stats; loses 34 on expiry = -1 net!) plus -2 DEX, -2 CON, +3 CHA, and +10 turns.',
  },
};

export function getItemWeight(obj, arg = 0) {
  switch (obj) {
    case OBJ.OSSPLATE:
    case OBJ.OPLATEARMOR:
      return 40;
    case OBJ.OPLATE:
      return 35;
    case OBJ.OHAMMER:
      return 30;
    case OBJ.OSPLINT:
      return 26;
    case OBJ.OCHAIN:
    case OBJ.OBATTLEAXE:
    case OBJ.O2SWORD:
      return 23;
    case OBJ.OLONGSWORD:
    case OBJ.OPSTAFF:
    case OBJ.OSWORD:
    case OBJ.ORING:
    case OBJ.OFLAIL:
      return 20;
    case OBJ.OELVENCHAIN:
    case OBJ.OSWORDofSLASHING:
    case OBJ.OLANCE:
    case OBJ.OSLAYER:
    case OBJ.OSTUDLEATHER:
      return 15;
    case OBJ.OLEATHER:
    case OBJ.OSPEAR:
      return 8;
    case OBJ.OORBOFDRAGON:
    case OBJ.OORB:
    case OBJ.OBELT:
      return 4;
    case OBJ.OSHIELD:
      return 7;
    case OBJ.OCHEST:
      return 30 + (arg || 0);
    default:
      return 1;
  }
}

export function computeTradeValue(obj, arg = 0, { rambo = false, identified = true } = {}) {
  if (!obj) return 0;
  if ((obj === OBJ.OSCROLL || obj === OBJ.OPOTION) && !identified) return -1;
  if (obj === OBJ.OLANCE && rambo) return -2;
  if (GEM_IDS.has(obj)) return 20 * arg;
  if (obj === OBJ.OSCROLL) return (SCROLL_BASE_PRICES[arg] || 0) * 2;
  if (obj === OBJ.OPOTION) return (POTION_BASE_PRICES[arg] || 0) * 2;
  const base = ITEM_BASE_PRICES[obj];
  if (!base) return 0;
  let val = arg >= 0 ? base * 2 : base;
  for (let k = arg; k > 0 && val < 500000; k--) {
    val = Math.floor((14 * (67 + val)) / 10);
  }
  return val;
}

function formatName(obj, arg = 0) {
  const base = (OBJECT_NAMES[obj] || 'Item').replace(/^(a|an|the|some)\s+/i, '');
  const titled = base.replace(/\b\w/g, (c) => c.toUpperCase());
  if (obj === OBJ.OBOOK || obj === OBJ.OCOOKIE || obj === OBJ.OCHEST || GEM_IDS.has(obj) || RELIC_INFO[obj]) {
    if (obj === OBJ.OAMULET || obj === OBJ.OBELT) {
      if (arg > 0) return `${titled} +${arg}`;
      if (arg < 0) return `${titled} ${arg}`;
    }
    return OBJECT_NAMES[obj] ? (RELIC_INFO[obj]?.title || titled) : titled;
  }
  if (arg > 0) return `${titled} +${arg}`;
  if (arg < 0) return `${titled} ${arg}`;
  return titled;
}

function formatSignedDelta(delta, unit = '') {
  if (delta === 0) return `0${unit}`;
  return `${delta > 0 ? '+' : ''}${delta}${unit}`;
}

function appendTradeAndPriceStats(stats, { obj, arg, rambo, identified, price }) {
  if (price !== null && price !== undefined) {
    stats.push({ label: 'Store Price', value: `${price.toLocaleString()} gp` });
  }
  const sell = computeTradeValue(obj, arg, { rambo, identified });
  if (sell > 0) {
    stats.push({ label: 'Trading Post', value: `${sell.toLocaleString()} gp` });
  } else if (sell === -1) {
    stats.push({ label: 'Trading Post', value: 'Unidentified' });
  } else if (sell === -2) {
    stats.push({ label: 'Trading Post', value: 'Soulbound (Rambo)' });
  } else if (obj === OBJ.OLARNEYE) {
    stats.push({ label: 'Trading Post', value: 'Not accepted (use Bank)' });
  } else {
    stats.push({ label: 'Trading Post', value: 'Not accepted' });
  }
}

export function getItemInfo(game, { obj, arg = 0, slotIdx = null, source = 'pack', price = null } = {}) {
  const rambo = Boolean(game?.rambo);
  const weight = getItemWeight(obj, arg);

  // 1. Scrolls
  if (obj === OBJ.OSCROLL) {
    if (source === 'gallery') {
      return {
        obj, arg,
        title: 'Magic Scroll (24 Types)',
        category: 'Scroll',
        identified: false,
        badges: [{ label: '24 Scroll Types', tone: 'neutral' }, { label: 'Starts Unidentified', tone: 'warn' }],
        summary: 'Single-use parchment inscribed with one of 24 arcane effects, ranging from gear upgrades and mapping to rare nukes and curses.',
        stats: [
          { label: 'Reading Cost', value: '1 turn (Pulverization aims)' },
          { label: 'Weight', value: `${weight} lb` },
          { label: 'Trading Post', value: '20–7,800 gp (once known)' },
        ],
        details: [
          'All 24 scroll types begin unidentified each run and are learned by reading, Scroll of Identify, or buying from the DND Store.',
          'Includes Enchant Armor/Weapon, Enlightenment, Magic Mapping, Teleportation, Hold Monsters, Gem Perfection, Spell Extension, Annihilation, Pulverization, and Life Protection.',
        ],
        warnings: ['Some scrolls carry hazards or curses (Aggravate Monsters, Haste Monsters, Monster Healing, Create Monster).'],
        tips: ['Save unknown scrolls in your pack until you find or buy a Scroll of Identify.'],
      };
    }
    const identified = source === 'dnd' || Boolean(game?.scrollKnown?.[arg]);
    if (!identified) {
      const stats = [
        { label: 'Status', value: 'Unidentified', tone: 'warn' },
        { label: 'Weight', value: `${weight} lb` },
      ];
      appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: false, price });
      return {
        obj, arg,
        title: 'Unidentified Magic Scroll',
        category: 'Scroll',
        identified: false,
        badges: [{ label: 'Unidentified', tone: 'warn' }],
        summary: 'A mysterious magic scroll whose runes have not yet been deciphered.',
        stats,
        details: [
          'Identified permanently for this run when read, identified via a Scroll of Identify, or bought from the DND Store.',
          'Cannot be read while Blind or while Time Stop is active from inventory.',
        ],
        warnings: ['Some scrolls are curses or hazards (Aggravate, Haste Monsters, Monster Healing, Create Monster)—test in a safe spot or identify first!'],
        tips: ['Save unknown scrolls in your pack until you find or buy a Scroll of Identify to reveal all of them at once.'],
      };
    }

    const meta = SCROLL_INFO[arg] || SCROLL_INFO[3];
    const name = SCROLLS[arg] || 'mystery';
    const title = `Scroll of ${name.replace(/\b\w/g, (c) => c.toUpperCase())}`;
    const stats = [
      { label: 'Reading Cost', value: arg === 22 ? '1 turn on fire (Esc refunds)' : '1 turn' },
      { label: 'Weight', value: `${weight} lb` },
    ];
    appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: true, price });

    const warnings = [...meta.warnings];
    if (arg === 0 && game) {
      const worn = game.wear >= 0 ? game.iven?.[game.wear] : null;
      const sh = game.shield >= 0 ? game.iven?.[game.shield] : null;
      if (!worn && !sh) warnings.unshift('No armor or shield is currently equipped—reading now will waste this scroll!');
      else if ((worn && worn.arg >= 9) || (sh && sh.arg >= 9)) {
        warnings.unshift('Equipped armor or shield is already +9+! Enchanting to +10 risks a 90% destruction chance!');
      }
    } else if (arg === 1 && game) {
      const wep = game.wield >= 0 ? game.iven?.[game.wield] : null;
      if (!wep) warnings.unshift('No weapon or item is currently wielded—reading now will waste this scroll!');
      else if (wep.arg >= 9) {
        warnings.unshift(`Your wielded ${OBJECT_NAMES[wep.obj] || 'item'} is +${wep.arg}! Enchanting to +10 risks a 90% shatter chance!`);
      }
    }

    return {
      obj, arg,
      title,
      category: 'Scroll',
      identified: true,
      badges: [...meta.badges],
      summary: meta.summary,
      stats,
      details: [...meta.details],
      warnings,
      tips: [...meta.tips],
    };
  }

  // 2. Potions
  if (obj === OBJ.OPOTION) {
    if (source === 'gallery' && arg !== 21) {
      return {
        obj, arg,
        title: 'Magic Potion (24 Types)',
        category: 'Potion',
        identified: false,
        badges: [{ label: '24 Potion Types', tone: 'neutral' }, { label: 'Starts Unidentified', tone: 'warn' }],
        summary: 'Single-use alchemical vial holding one of 24 effects—from permanent stat boosts and healing to dangerous curses.',
        stats: [
          { label: 'Action Cost', value: '1 turn (drinkable while blind)' },
          { label: 'Weight', value: `${weight} lb` },
          { label: 'Trading Post', value: '40–1,040 gp (once known)' },
        ],
        details: [
          '23 of 24 potions start unidentified; only Potion of Cure Dianthroritis is always recognized from the start.',
          'Unlike scrolls, potions can be drunk while Blind—making Instant Healing a lifesaver against Blindness.',
        ],
        warnings: ['Unknown potions can inflict Sleep, Blindness, Confusion, Forgetfulness, Poison (half damage), or -1 STR.'],
        tips: ['Test unknown potions in Town or cleared rooms, or identify them all at once with Scroll of Identify.'],
      };
    }
    const identified = source === 'dnd' || arg === 21 || Boolean(game?.potionKnown?.[arg]);
    if (!identified) {
      const stats = [
        { label: 'Status', value: 'Unidentified', tone: 'warn' },
        { label: 'Weight', value: `${weight} lb` },
      ];
      appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: false, price });
      return {
        obj, arg,
        title: 'Unidentified Magic Potion',
        category: 'Potion',
        identified: false,
        badges: [{ label: 'Unidentified', tone: 'warn' }],
        summary: 'A corked glass vial filled with an unknown alchemical brew.',
        stats,
        details: [
          'Identified permanently for this run when drunk, identified via a Scroll of Identify, or bought from the DND Store.',
          'Unlike scrolls, potions can be drunk even while Blind.',
        ],
        warnings: ['Unknown potions can inflict Blindness, Sleep, Poison (half damage), Confusion, Forgetfulness, or -1 STR!'],
        tips: ['Test unknown potions only in Town or cleared rooms, or wait for a Scroll of Identify.'],
      };
    }

    const meta = POTION_INFO[arg] || POTION_INFO[12];
    const name = POTIONS[arg] || 'mystery';
    const title = `Potion of ${name.replace(/\b\w/g, (c) => c.toUpperCase())}`;
    const stats = [
      { label: 'Action Cost', value: arg === 21 ? 'Carry Home (DO NOT DRINK)' : '1 turn (drinkable while blind)' },
      { label: 'Weight', value: `${weight} lb` },
    ];
    appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: true, price });

    const warnings = [...meta.warnings];
    const tips = [...meta.tips];
    if (game?.stats) {
      if (arg === 1 && game.stats.hp === game.stats.hpMax) {
        tips.unshift('You are at full HP right now—drinking this now will permanently add +1 Max HP!');
      } else if (arg === 5 && game.stats.str < 12) {
        tips.unshift(`Your base STR is ${game.stats.str} (< 12)—drinking now will jump base STR straight to 12!`);
      } else if (arg === 15 && (game.timers?.hero || 0) > 0) {
        warnings.unshift('HERO is currently active! Wait until it expires before drinking, or you will miss the permanent +1 to all stats!');
      } else if (arg === 17 && (game.timers?.giantStr || 0) > 0) {
        warnings.unshift('GIANT-STR is currently active! Wait until it expires before drinking, or you will miss the permanent +1 STR!');
      }
    }

    return {
      obj, arg,
      title,
      category: 'Potion',
      identified: true,
      badges: [...meta.badges],
      summary: meta.summary,
      stats,
      details: [...meta.details],
      warnings,
      tips,
    };
  }

  // 3. Magic Rings (32..39)
  if (RING_IDS.has(obj)) {
    const r = RING_DETAILS[obj];
    const badges = [{ label: 'Passive · Stacks in Pack', tone: 'good' }];
    if (STORE_EXCLUSIVE_ITEMS.has(obj)) badges.push({ label: 'Store Exclusive', tone: 'epic' });
    if (arg === 0) badges.push({ label: 'Disenchant-Safe (+0)', tone: 'neutral' });

    const stats = [
      { label: 'Effective Bonus', value: r.bonusText(arg), tone: 'good' },
      { label: 'Weight', value: `${weight} lb` },
      { label: 'Disenchant Risk', value: arg > 0 ? 'Vulnerable (+arg > 0)' : 'Immune (at +0)' },
    ];
    appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: true, price });

    const warnings = ['Nymphs (and Spirit Nagas rolling theft) can steal passive rings unless you carry a Device of Theft-Prevention.'];
    if (arg > 0) {
      warnings.push('Can lose up to 3 enchantment levels to a Disenchantress (but retains its base +1 bonus even at +0).');
    }
    if (obj === OBJ.OENERGYRING && game?.stats) {
      const cap = game.isCasualBalance ? 23 : 24;
      if (game.stats.level + game.stats.energy - game.difficulty >= cap) {
        warnings.unshift(`SP regeneration is already at its minimum floor (${game.isCasualBalance ? 4 : 5} turns/SP)—extra Energy gives no further speed!`);
      }
    }

    return {
      obj, arg,
      title: formatName(obj, arg),
      category: 'Magic Ring',
      identified: true,
      badges,
      summary: r.summary(arg),
      stats,
      details: [...r.details],
      warnings,
      tips: [...r.tips],
    };
  }

  // 4. Armors & Shield
  if (ARMOR_IDS.has(obj) || obj === OBJ.OSHIELD) {
    const isShield = obj === OBJ.OSHIELD;
    const baseAc = ARMOR_AC[obj] || 0;
    const effAc = baseAc + arg;
    const rustFloor = isShield ? -1 : RUST_ARMOR_FLOOR[obj];
    const rustImmune = rustFloor === undefined;
    const badges = [
      { label: isShield ? 'Shield Slot' : 'Body Armor Slot', tone: 'neutral' },
      rustImmune
        ? { label: 'Rust-Immune', tone: 'good' }
        : { label: `Can Rust (min 1 AC)`, tone: 'warn' },
    ];
    if (STORE_EXCLUSIVE_ITEMS.has(obj)) badges.push({ label: 'Store Exclusive', tone: 'epic' });
    if (obj === OBJ.OELVENCHAIN) badges.push({ label: 'Unique Artifact', tone: 'epic' });

    const stats = [
      { label: 'Effective AC', value: `${effAc} AC (${baseAc} base${arg >= 0 ? ` + ${arg}` : ` ${arg}`})`, tone: 'good' },
      { label: 'Weight', value: `${weight} lbs` },
      { label: 'Rust Protection', value: rustImmune ? 'Immune' : `Rusts down to ${rustFloor} (1 AC)` },
    ];

    const warnings = [];
    if (arg >= 9) {
      warnings.push('Already at +9 or higher! Reading Scroll of Enchant Armor risks a 90% chance of destroying it at +10.');
    }
    if (weight >= 35) {
      warnings.push(`Heavy armor (${weight} lbs) increases pit-trap fall chance and Volcano shaft slip risk.`);
    }

    if (game?.iven) {
      const eqSlot = isShield ? game.shield : game.wear;
      const eq = eqSlot >= 0 ? game.iven[eqSlot] : null;
      if (source === 'pack' && slotIdx !== null && eqSlot === slotIdx) {
        stats.push({ label: 'Equipped Status', value: 'Currently Worn', tone: 'good' });
      } else if (eq) {
        const eqAc = (ARMOR_AC[eq.obj] || 0) + eq.arg;
        const eqW = getItemWeight(eq.obj, eq.arg);
        const acDelta = effAc - eqAc;
        const wDelta = weight - eqW;
        stats.push({
          label: 'vs. Equipped',
          value: `${formatSignedDelta(acDelta, ' AC')}, ${formatSignedDelta(wDelta, ' lbs')}`,
          tone: acDelta > 0 ? 'good' : acDelta < 0 ? 'danger' : 'neutral',
        });
      } else {
        stats.push({ label: 'vs. Equipped', value: `+${effAc} AC (slot empty)`, tone: 'good' });
      }

      if (isShield && game.wield >= 0 && game.iven[game.wield]?.obj === OBJ.O2SWORD) {
        warnings.unshift('Cannot equip while wielding a Two-Handed Sword! Unwield it first.');
      }
    }

    appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: true, price });

    const extra = isShield
      ? {
        summary: 'Off-hand shield worn alongside body armor, absorbing Rust Monster hits first (down to -1 / 1 AC).',
        details: [
          'Equips in its own shield slot alongside body armor (+2 base AC + enchant).',
          'If worn with arg > -1, Rust Monsters corrode the shield before touching body armor.',
          'Cannot be worn while wielding a Two-Handed Sword.',
        ],
        tips: ['Acts as a cheap AC boost and rust buffer for expensive body armor.'],
      }
      : ARMOR_EXTRA[obj];

    return {
      obj, arg,
      title: formatName(obj, arg),
      category: isShield ? 'Shield' : 'Body Armor',
      identified: true,
      badges,
      summary: extra.summary,
      stats,
      details: extra.details || [
        `Adds ${baseAc} base AC + enchantment (${arg >= 0 ? `+${arg}` : arg}) while worn.`,
        rustImmune
          ? 'Immune to Rust Monsters and acid corrosion.'
          : `Can be corroded by Rust Monsters down to ${rustFloor} (minimum 1 effective AC).`,
        '50% chance per turn to be torn off while cursed with Itching (remains in pack).',
      ],
      warnings,
      tips: [...extra.tips],
    };
  }

  // 5. Weapons & Belt of Striking
  if (WEAPON_IDS.has(obj) || obj === OBJ.OBELT) {
    const isBelt = obj === OBJ.OBELT;
    const baseWc = WEAPON_WC[obj] || 0;
    const effWc = baseWc + arg;
    const dullable = DULLABLE_WEAPONS.has(obj);
    const is2H = obj === OBJ.O2SWORD;
    const passiveBeltWc = isBelt ? (arg * 2) + 2 : 0;

    const badges = [
      { label: isBelt ? 'Passive Pack + Wield' : is2H ? '2-Handed (No Shield)' : '1-Handed Weapon', tone: is2H ? 'warn' : 'neutral' },
      dullable ? { label: 'Can Dull (-10 Shatters)', tone: 'warn' } : { label: 'Indestructible (Min +0)', tone: 'good' },
    ];
    if ([OBJ.OSWORDofSLASHING, OBJ.OHAMMER, OBJ.OVORPAL, OBJ.OSLAYER, OBJ.OPSTAFF].includes(obj)) {
      badges.push({ label: 'Unique Artifact', tone: 'epic' });
    }

    const stats = [];
    if (isBelt) {
      stats.push({ label: 'Passive Pack Bonus', value: `+${passiveBeltWc} WC (just in pack)`, tone: 'good' });
      stats.push({ label: 'Wielded Bonus', value: `+${effWc} WC (on top of passive)` });
    } else {
      stats.push({ label: 'Effective WC', value: `${effWc} WC (${baseWc} base${arg >= 0 ? ` + ${arg}` : ` ${arg}`})`, tone: 'good' });
    }
    stats.push({ label: 'Weight', value: `${weight} lb${weight === 1 ? '' : 's'}` });
    stats.push({ label: 'Durability', value: dullable ? 'Dulls to -10 (shatters!)' : 'Never drops below +0' });

    const warnings = [];
    if (dullable) {
      warnings.push(isBelt
        ? 'Fighting with a Belt of Striking wielded can dull and shatter it at -10! Leave it unwielded in your pack.'
        : 'Hitting Rust Monsters, Disenchantresses, or Gelatinous Cubes dulls this weapon (-1 per hit, disintegrating at -10)!');
    }
    if (arg >= 9) {
      warnings.push('Already at +9 or higher! Reading Scroll of Enchant Weapon risks a 90% shatter chance at +10.');
    }
    if (game?.iven) {
      if (is2H && game.shield >= 0) {
        warnings.unshift('Cannot wield while wearing a Shield! Remove your Shield first.');
      }
      const wepSlot = game.wield;
      const eq = wepSlot >= 0 ? game.iven[wepSlot] : null;
      if (!isBelt && source === 'pack' && slotIdx !== null && slotIdx === wepSlot) {
        stats.push({ label: 'Equipped Status', value: 'Currently Wielded', tone: 'good' });
      } else if (!isBelt) {
        const eqWc = eq ? ((WEAPON_WC[eq.obj] || 0) + eq.arg) : 0;
        const wcDelta = effWc - eqWc;
        const dmgDelta = Math.floor(effWc / 2) - Math.floor(eqWc / 2);
        const eqW = eq ? getItemWeight(eq.obj, eq.arg) : 0;
        stats.push({
          label: 'vs. Wielded',
          value: `${formatSignedDelta(wcDelta, ' WC')} (${formatSignedDelta(dmgDelta)} max dmg), ${formatSignedDelta(weight - eqW, ' lbs')}`,
          tone: wcDelta > 0 ? 'good' : wcDelta < 0 ? 'danger' : 'neutral',
        });
      }
    }

    appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: true, price });

    if (isBelt) {
      const beltMeta = RELIC_INFO[OBJ.OBELT];
      return {
        obj, arg,
        title: formatName(obj, arg),
        category: 'Special Relic / Weapon',
        identified: true,
        badges,
        summary: beltMeta.summary,
        stats,
        details: [...beltMeta.details],
        warnings: [...warnings],
        tips: [...beltMeta.tips],
      };
    }

    const extra = WEAPON_EXTRA[obj];
    const baseDetails = [
      'Every +2 WC adds +1 max melee damage (and boosts Sleep/Web touch spells); every +4 WC adds +1 to-hit accuracy.',
      dullable
        ? 'Vulnerable to dulling against Rust Monsters, Disenchantresses, and Gelatinous Cubes (shatters at -10).'
        : 'Positive +arg can dull down to +0, but never drops below +0 and can never disintegrate.',
    ];
    return {
      obj, arg,
      title: formatName(obj, arg),
      category: 'Weapon',
      identified: true,
      badges,
      summary: extra.summary,
      stats,
      details: [...(extra.details || []), ...baseDetails],
      warnings: [...(extra.warnings || []), ...warnings],
      tips: [...extra.tips],
    };
  }

  // 6. Unique & Special Relics
  if (RELIC_INFO[obj]) {
    const r = RELIC_INFO[obj];
    const stats = [{ label: 'Weight', value: `${weight} lb${weight === 1 ? '' : 's'}` }];
    if (obj === OBJ.OLARNEYE) {
      const bankVal = game ? Math.max(50000, 250000 - Math.floor((game.gtime * 7) / 100) * 100) : 250000;
      stats.push({ label: 'Bank Appraisal', value: `${bankVal.toLocaleString()} gp (now)`, tone: 'good' });
    }
    if (obj === OBJ.OAMULET) {
      stats.push({ label: 'Invisibility Bonus', value: `+${(arg + 1) * 128} turns/cast`, tone: 'good' });
      stats.push({ label: 'See Invisible', value: 'Frozen (infinite while carried)', tone: 'good' });
    }
    appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: true, price });
    return {
      obj, arg,
      title: formatName(obj, arg),
      category: r.category,
      identified: true,
      badges: [...r.badges],
      summary: r.summary,
      stats,
      details: [...r.details],
      warnings: [...r.warnings],
      tips: [...r.tips],
    };
  }

  // 7. Gemstones
  if (GEM_IDS.has(obj)) {
    const isPreview = source === 'gallery' && arg <= 0;
    const bankVal = arg * 100;
    const stats = isPreview
      ? [
        { label: 'Bank Appraisal', value: '100× carat rating', tone: 'good' },
        { label: 'Trading Post', value: '20× carat rating' },
        { label: 'Weight', value: `${weight} lb` },
      ]
      : [
        { label: 'Carat Rating', value: `${arg}` },
        { label: 'Bank Appraisal', value: `${bankVal.toLocaleString()} gp`, tone: 'good' },
        { label: 'Weight', value: `${weight} lb` },
      ];
    if (!isPreview) appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: true, price });
    return {
      obj, arg,
      title: formatName(obj, arg),
      category: 'Gemstone',
      identified: true,
      badges: [{ label: 'Treasure', tone: 'good' }],
      summary: isPreview
        ? 'A precious gemstone worth 100× its carat rating at the Bank (5× more than at the Trading Post!).'
        : `A precious gemstone worth ${bankVal.toLocaleString()} gp at the Bank (5× more than at the Trading Post!).`,
      stats,
      details: [
        'Bank pays 100× carat rating; Trading Post pays only 20× carat rating.',
        'Reading Scroll of Gem Perfection doubles carat value (capped at 2,550 = 255,000 gp at Bank).',
      ],
      warnings: ['Never sell gemstones at the Trading Post—always bring them to the Bank!'],
      tips: ['Hold onto high-value gems until you find or buy a Scroll of Gem Perfection.'],
    };
  }

  // 8. Gold piles & Legacy Urn
  if (GOLD_IDS.has(obj)) {
    return {
      obj, arg,
      title: 'Gold Pile',
      category: 'Currency',
      identified: true,
      badges: [{ label: 'Currency', tone: 'good' }],
      summary: 'Stacks of gold pieces collected automatically into your carried gold when picked up.',
      stats: [
        { label: 'Carried Weight', value: '1 lb per 1,000 gp' },
        { label: 'Bank Interest', value: 'Accrues over mobuls (up to 1M)' },
      ],
      details: [
        'Used to buy gear at the DND Store, take attribute courses at the College, pay LRS taxes, or buy at McDope\'s Pad.',
        'Carried gold adds floor(gold / 1,000) lbs to packWeight().',
      ],
      warnings: ['Leprechauns can steal up to half your carried gold unless you carry a Device of Theft-Prevention!'],
      tips: ['Deposit spare gold in the Bank of Ularn to protect it from Leprechauns and earn interest.'],
    };
  }

  if (obj === OBJ.OURN) {
    return {
      obj, arg,
      title: 'Golden Urn',
      category: 'Legacy Relic',
      identified: true,
      badges: [{ label: 'Unused / Legacy', tone: 'neutral' }],
      summary: 'A classic Ularn object preserved for engine parity; does not spawn on normal dungeon floors.',
      stats: [{ label: 'Weight', value: `${weight} lb` }],
      details: ['Present in the original Ularn object table and rendered in the gallery for completeness.'],
      warnings: [],
      tips: [],
    };
  }

  // 9. Spellbook, Chest, Cookie, Drugs
  if (obj === OBJ.OBOOK) {
    const isGalleryBook = source === 'gallery';
    const maxIdx = arg <= 3
      ? (SPLEV[Math.max(0, arg)] || 1) - 1
      : Math.min(SPELLS.length - 1, SPLEV[Math.min(20, arg)] || 1);
    const stats = [
      { label: 'Book Tier', value: isGalleryBook ? 'Scales with floor depth' : `Level ${arg}` },
      { label: 'Weight', value: `${weight} lb` },
    ];
    appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: true, price });
    return {
      obj, arg,
      title: isGalleryBook ? 'Spellbook' : `Spellbook (Level ${arg})`,
      category: 'Spellbook',
      identified: true,
      badges: [{ label: 'Learn Spell', tone: 'good' }],
      summary: 'Teaches a random arcane spell scaled to the book\'s level, with a 10% chance of +1 permanent INT.',
      stats,
      details: [
        isGalleryBook
          ? 'Higher-level floors yield deeper spellbooks capable of teaching endgame spells.'
          : `Can teach spells up through spell index ${Math.max(0, Math.min(SPELLS.length - 1, maxIdx))} (${SPELLS[Math.max(0, Math.min(SPELLS.length - 1, maxIdx))]?.name || 'High Spell'}).`,
        '10% chance (rnd(10) === 4) on read to permanently gain +1 INT.',
        'Cannot be read while Blind or while Time Stop is active.',
      ],
      warnings: ['Can roll a spell you already know (still gives the 10% +1 INT roll).'],
      tips: ['Smash Himmel Statues with Vaporize Rock or Pulverization to uncover more spellbooks!'],
    };
  }

  if (obj === OBJ.OCHEST) {
    const stats = [
      { label: 'Chest Tier', value: `Level ${arg}` },
      { label: 'Weight', value: `${weight} lbs` },
    ];
    appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: true, price });
    return {
      obj, arg,
      title: `Treasure Chest (Level ${arg})`,
      category: 'Container',
      identified: true,
      badges: [{ label: 'Trapped Loot', tone: 'warn' }],
      summary: 'A heavy locked chest containing gold, gems, and loot—but often rigged with traps!',
      stats,
      details: [
        'Must be opened on the floor (step on it and choose Open).',
        'Opening has a 60% lock-resist chance (retryable) and triggers an explosion/trap roll when pried open.',
      ],
      warnings: [
        `Very heavy (${weight} lbs)! Carrying chests increases pit and Volcano shaft slip risk.`,
        'Traps can deal explosion damage or inflict Itching, Clumsiness, or Sickness.',
      ],
      tips: ['Open chests on the floor rather than hauling their weight around, or sell unopened in Town for 1,180+ gp.'],
    };
  }

  if (obj === OBJ.OCOOKIE) {
    const stats = [{ label: 'Weight', value: `${weight} lb` }];
    appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: true, price });
    return {
      obj, arg,
      title: 'Fortune Cookie',
      category: 'Consumable',
      identified: true,
      badges: [{ label: 'Hint', tone: 'neutral' }],
      summary: 'A crisp fortune cookie containing a classic Ularn dungeon hint inside.',
      stats,
      details: ['Eat to read a random fortune hint from the classic Ularn fortunes list (requires sight).'],
      warnings: [],
      tips: ['Fun for gameplay tips when not Blind, or sell for 20 gp.'],
    };
  }

  if (DRUG_INFO[obj]) {
    const d = DRUG_INFO[obj];
    const stats = [{ label: 'Weight', value: `${weight} lb` }];
    appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: true, price });
    return {
      obj, arg,
      title: d.title,
      category: 'Street Drug',
      identified: true,
      badges: [{ label: 'Floor Use · Risky', tone: 'warn' }],
      summary: d.summary,
      stats,
      details: ['Purchased at Dealer McDope\'s Pad and used directly from the floor prompt.'],
      warnings: ['Almost every drug inflicts severe side effects or curses alongside its stat changes.'],
      tips: ['Keep Remove Curse or Instant Healing ready if experimenting with McDope\'s wares.'],
    };
  }

  const stats = [{ label: 'Weight', value: `${weight} lb${weight === 1 ? '' : 's'}` }];
  appendTradeAndPriceStats(stats, { obj, arg, rambo, identified: true, price });
  return {
    obj, arg,
    title: formatName(obj, arg),
    category: 'Item',
    identified: true,
    badges: [],
    summary: OBJECT_NAMES[obj] ? `It is ${OBJECT_NAMES[obj]}.` : 'A dungeon item.',
    stats,
    details: [],
    warnings: [],
    tips: [],
  };
}

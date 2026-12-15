# ULarn 2000 — Complete Potion Reference (`potions.md`)

This document catalogs all **24 potions (`ID 0`–`23`)** in **ULarn 2000**, verified directly against the game engine ([constants.js](file:///home/chat/repos/ularn/src/engine/constants.js), [game.js](file:///home/chat/repos/ularn/src/engine/game.js), [levelgen.js](file:///home/chat/repos/ularn/src/engine/levelgen.js), [renderer.js](file:///home/chat/repos/ularn/src/render/renderer.js), and [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js)).

Its purpose is to serve as the authoritative design reference for implementing a modern in-game **Item Info dialog** (opened from the Pack drawer and reusable in shops and floor prompts) so players can make informed tactical and survival decisions.

---

## General Potion Mechanics

- **Total potion types:** 24 (`POTIONS` in `src/engine/constants.js`).
- **Identification:**
  - **23 of 24** potion types begin **unidentified** (`potionKnown` initialized to `false`, including any potions granted at character creation).
  - **Exception:** **Potion of Cure Dianthroritis (`ID 21`)** is **always identified** from turn 0 (`this.potionKnown[21] = true`).
  - Unidentified potions appear as `"an unidentified magic potion"` and cannot be sold at the **Ularn Trading Post** (`getTradeValue` returns `-1`).
  - A potion type becomes permanently identified for the remainder of the run when you:
    1. **Drink** a copy of that potion (`quaffPotion(pot)` sets `potionKnown[pot] = true`).
    2. Read a **Scroll of Identify (`ID 19`)** while holding that potion in your pack.
    3. **Purchase** that potion from the **Ularn Thrift Shoppe (DND Store)** (`buyDndItem`).
- **Drinking rules & turn cost:**
  - Drinking from inventory (`useInventorySlot(idx, 'quaff')`) consumes the potion and advances **1 turn** (`finishTurn()`).
  - **Blindness:** Unlike scrolls and spellbooks, you **CAN drink potions while blind**—crucial for curing blindness with a **Potion of Instant Healing (`ID 20`)**.
  - **Time Stop (`timers.timeStop > 0`):** Blocked from inventory (`"Nothing happens while time is stopped."`; the potion is not consumed).
    - *Minor engine quirk:* Standing on a potion and clicking `"Drink Now"` on the floor prompt ([game.js](file:///home/chat/repos/ularn/src/engine/game.js#L1094)) calls `quaffPotion(arg)` directly without checking `timeStop`.
- **Pack weight:** Every potion adds **1 lb** to `packWeight()`.
- **Starting class potions:**
  - **Ogre (`a`):** Starts with **2 random potions** drawn from IDs `0..5`.
  - **Wizard (`b`):** Starts with **1 `Potion of Treasure Finding` (`ID 19`)** (unidentified at start).
  - **Klingon (`c`):** Starts with **1 random potion** drawn from IDs `0..5`.
- **Drop rates & economy:**
  - Floor drop weights come from `POTION_PROB` (**41** total entries). Note that `ID 21` (**Cure Dianthroritis**) has weight `0` and never drops randomly—it spawns only on **Volcano V5**, guarded by **Lucifer**.
  - **DND Store Buy Price** = `entry.price * 10` gp. **15** potion types are stocked in limited quantities; **9** are never sold in the store.
  - **Trading Post Sell Price** = `POTION_BASE_PRICES[id] * 2` gp once identified (`ID 21` = `0` / unsellable).

---

## Quick Reference Summary Table

| ID | Name | Category | Drop Weight (`POTION_PROB`) | DND Store Buy (Qty) | Trading Post Sell |
|---:|---|---|---:|---:|---:|
| 0 | `sleep` | Hazard (Incapacitate) | 2/41 (4.88%) | Not sold | 40 gp |
| 1 | `healing` | Beneficial (Heal / +HP Max) | 3/41 (7.32%) | 900 gp (5) | 180 gp |
| 2 | `raise level` | Beneficial (Level Up) | 1/41 (2.44%) | 5,200 gp (1) | 1,040 gp |
| 3 | `increase ability` | Beneficial (Random Stat) | 2/41 (4.88%) | 1,000 gp (2) | 200 gp |
| 4 | `wisdom` | Beneficial (+WIS) | 2/41 (4.88%) | 500 gp (2) | 100 gp |
| 5 | `strength` | Beneficial (+STR) | 2/41 (4.88%) | 1,500 gp (2) | 300 gp |
| 6 | `raise charisma` | Beneficial (+CHA) | 2/41 (4.88%) | Not sold | 140 gp |
| 7 | `dizziness` | Hazard (-STR) | 2/41 (4.88%) | Not sold | 60 gp |
| 8 | `learning` | Beneficial (+INT) | 1/41 (2.44%) | 2,000 gp (1) | 400 gp |
| 9 | `gold detection` | Beneficial (Detect) | 3/41 (7.32%) | 500 gp (1) | 100 gp |
| 10 | `monster detection` | Beneficial (Detect) | 3/41 (7.32%) | 800 gp (1) | 160 gp |
| 11 | `forgetfulness` | Hazard (Map Wipe) | 2/41 (4.88%) | Not sold | 60 gp |
| 12 | `water` | Dud / Junk | 2/41 (4.88%) | Not sold | 40 gp |
| 13 | `blindness` | Curse / Hazard | 1/41 (2.44%) | Not sold | 80 gp |
| 14 | `confusion` | Curse / Hazard | 1/41 (2.44%) | Not sold | 70 gp |
| 15 | `heroism` | Beneficial (Mega Buff + Perm +1 All) | 1/41 (2.44%) | 5,200 gp (1) | 1,040 gp |
| 16 | `sturdiness` | Beneficial (+CON) | 1/41 (2.44%) | 900 gp (2) | 180 gp |
| 17 | `giant strength` | Beneficial (STR Buff + Perm +1 STR) | 1/41 (2.44%) | 2,000 gp (2) | 400 gp |
| 18 | `fire resistance` | Beneficial (Defense Buff) | 1/41 (2.44%) | 2,200 gp (4) | 440 gp |
| 19 | `treasure finding` | Beneficial (Detect) | 2/41 (4.88%) | 800 gp (6) | 160 gp |
| 20 | `instant healing` | Beneficial (Full Heal + Cleanse) | 2/41 (4.88%) | 3,700 gp (3) | 740 gp |
| 21 | `cure dianthroritis` | **Quest Win Item (DO NOT DRINK!)** | 0/41 (0%, V5 only) | Not sold | Unsellable (0 gp) |
| 22 | `poison` | Curse / Hazard (Sickness) | 2/41 (4.88%) | Not sold | 100 gp |
| 23 | `see invisible` | Beneficial (Vision Buff) | 2/41 (4.88%) | 1,500 gp (3) | 300 gp |

---

## Detailed Potion Encyclopedia (`ID 0`–`23`)

### 0. Potion of Sleep
- **ID:** `0` | **Category:** Hazard (Incapacitate) | **Drop Rate:** 2/41 (4.88%) | **DND Store:** Not sold | **Sell Value:** 40 gp
- **Exact Mechanics:**
  - Calls `advanceIncapacitatedTurns(Math.max(0, rnd(11) - (s.con >> 2) + 1))`.
  - Puts you to sleep for up to **`12 - Math.floor(CON / 4)` turns** (for example, at `CON 12`, `rnd(11) - 3 + 1` = **0 to 9 turns**; at `CON >= 48`, always `0` turns).
  - During each sleep turn, `moveMonsters()` runs (twice per turn if `hasteMonst > 0`), `regen()` ticks (consuming mobuls and buff/curse timers), and random dungeon spawns (`rmst`) continue ticking.
- **Risks / Caveats / Quirks:**
  - Drinking an unidentified `Potion of Sleep` next to strong enemies gives them free turns to hit or drain you.
- **Strategic Advice:**
  - Test unidentified potions only in Town or on cleared rooms with no adjacent monsters. Once identified, sell copies at the Trading Post for 40 gp.
- **Suggested Item Info Dialog Summary:**
  > Puts you to sleep for up to 12 − (CON ÷ 4) turns, giving nearby monsters free turns to move and attack. Safe to discard or sell for 40 gp.

---

### 1. Potion of Healing
- **ID:** `1` | **Category:** Beneficial (Heal / +HP Max) | **Drop Rate:** 3/41 (7.32%) | **DND Store:** 900 gp (qty 5) | **Sell Value:** 180 gp
- **Exact Mechanics:**
  - **When injured (`hp < hpMax`):** Restores `rnd(20) + 20 + stats.level` (**`21 + level` to `40 + level`** HP, capped at `hpMax`).
  - **When already at full HP (`hp === hpMax`):** Permanently increases both **`hpMax` and `hp` by `+1`**!
- **Risks / Caveats / Quirks:**
  - Does **not** cure curses or sickness (unlike `Potion of Instant Healing`).
  - Drinking at `hpMax - 1` just heals 1 HP instead of raising `hpMax`!
- **Strategic Advice:**
  - If you are only missing a couple HP, wait a few turns for natural `regen()` to reach full `hpMax` before drinking—converting extra Healing potions (900 gp in DND Store) into permanent `+1 max HP` upgrades!
- **Suggested Item Info Dialog Summary:**
  > Restores 21–40 + Hero Level HP when wounded. Hidden bonus: drinking at full HP permanently increases your Max HP by +1!

---

### 2. Potion of Raise Level
- **ID:** `2` | **Category:** Beneficial (Level Up) | **Drop Rate:** 1/41 (2.44%) | **DND Store:** 5,200 gp (qty 1) | **Sell Value:** 1,040 gp
- **Exact Mechanics:**
  - Calls `raiseLevel()`, advancing your XP to `SKILL_XP[stats.level]` to immediately gain `+1` hero level (with full level-up `hpMax` and `spellMax` gains, plus new rank title).
  - Also grants an extra **`+1 hpMax` and `+1 hp`** on top of the level-up!
- **Risks / Caveats / Quirks:**
  - Because `SKILL_XP` scales exponentially (`10, 20, 40, ..., 1M, 2M, ...`), drinking this at Level 1–5 only saves ~10–160 XP, whereas drinking it at Level 15+ saves **hundreds of thousands or millions of XP**.
  - Note: `raiseLevel()` only functions while `stats.level < MAXPLEVEL` (`100`).
- **Strategic Advice:**
  - Hoard every `Potion of Raise Level` until late game (Dungeon 10+ / Volcano) when natural leveling slows down—and boost your `CON` first if possible so the level-up HP roll is bigger.
- **Suggested Item Info Dialog Summary:**
  > Instantly promotes you to the next hero level (granting full HP/SP gains) plus +1 bonus Max HP. Save for high levels when XP requirements grow huge!

---

### 3. Potion of Increase Ability
- **ID:** `3` | **Category:** Beneficial (Random Stat) | **Drop Rate:** 2/41 (4.88%) | **DND Store:** 1,000 gp (qty 2) | **Sell Value:** 200 gp
- **Exact Mechanics:**
  - Permanently adds **`+1`** to one randomly chosen attribute from `['str', 'int', 'wis', 'con', 'dex', 'cha']` (`1/6` chance each).
- **Risks / Caveats / Quirks:**
  - Adds to base stats (including `stats.str`, unlike `Giant Strength` which adds to `strExtra`).
- **Strategic Advice:**
  - Drink immediately once identified. Also reasonably priced at 1,000 gp in the DND Store once core gear is secured.
- **Suggested Item Info Dialog Summary:**
  > Permanently increases one random base attribute (STR, INT, WIS, CON, DEX, or CHA) by +1.

---

### 4. Potion of Wisdom
- **ID:** `4` | **Category:** Beneficial (+WIS) | **Drop Rate:** 2/41 (4.88%) | **DND Store:** 500 gp (qty 2) | **Sell Value:** 100 gp
- **Exact Mechanics:**
  - Permanently adds `rnd(2)` (**`+1` or `+2`**, 50/50 chance) to `stats.wis`.
  - Higher `WIS` directly improves two lethal spells:
    - **Phantasmal Forces (`pha`):** Succeeds when `rnd(11) + 7 <= stats.wis` (`100%` reliable at **`WIS >= 18`**).
    - **Finger of Death (`fgr`):** Succeeds when `stats.wis > rnd(10) + 10` (`100%` reliable at **`WIS >= 21`**).
- **Risks / Caveats / Quirks:**
  - `WIS` does not raise max SP or SP regeneration (those depend on level-ups and `Energy Ring` / `s.energy`).
- **Strategic Advice:**
  - At **500 gp** in the DND Store (50% chance for `+2 WIS`!), this is an ultra-cheap boost for casters building toward `WIS 18–21` for guaranteed `Finger of Death` kills.
- **Suggested Item Info Dialog Summary:**
  > Permanently increases Wisdom by +1 or +2, improving the reliability of Phantasmal Forces (100% at 18 WIS) and Finger of Death (100% at 21 WIS).

---

### 5. Potion of Strength
- **ID:** `5` | **Category:** Beneficial (+STR) | **Drop Rate:** 2/41 (4.88%) | **DND Store:** 1,500 gp (qty 2) | **Sell Value:** 300 gp
- **Exact Mechanics:**
  - Sets `stats.str = stats.str < 12 ? 12 : stats.str + 1`.
  - If your base `STR` is below `12` (e.g., **Wizard `8`, Elf `8`, Rogue `8`, Rambo `3`**), drinking one jumps your base `STR` **straight to `12`** (`+4` to `+9` permanent STR)! Otherwise adds `+1` permanent STR.
- **Risks / Caveats / Quirks:**
  - Checks base `stats.str` (not `strExtra` from `Ring of Strength` or `Giant Strength`), so carrying strength rings won't spoil the `< 12 -> 12` jump.
- **Strategic Advice:**
  - Essential early buy (1,500 gp) for low-STR heroes like Wizard, Elf, Rogue, or Rambo for an instant massive melee damage spike.
- **Suggested Item Info Dialog Summary:**
  > Permanently increases base Strength by +1—or jumps straight to 12 if your base STR is currently below 12!

---

### 6. Potion of Raise Charisma
- **ID:** `6` | **Category:** Beneficial (+CHA) | **Drop Rate:** 2/41 (4.88%) | **DND Store:** Not sold | **Sell Value:** 140 gp
- **Exact Mechanics:**
  - Permanently adds **`+1`** to `stats.cha`.
  - Higher `CHA` extends **Charm Monster (`chm`)** duration (`stats.cha << 1` turns) and improves the awe check (`rnd(30) + 5 * mon.lv - stats.cha < 30`) so charmed monsters skip attacks.
- **Risks / Caveats / Quirks:**
  - Does **not** discount prices in the DND Store or raise Trading Post sell prices (those use fixed base tables).
- **Strategic Advice:**
  - Drink it whenever found unless you desperately need 140 gp at the Trading Post.
- **Suggested Item Info Dialog Summary:**
  > Permanently increases Charisma by +1, extending Charm Monster duration and making charmed enemies freeze more reliably. (Does not affect shop prices.)

---

### 7. Potion of Dizziness
- **ID:** `7` | **Category:** Hazard (-STR) | **Drop Rate:** 2/41 (4.88%) | **DND Store:** Not sold | **Sell Value:** 60 gp
- **Exact Mechanics:**
  - Permanently reduces base `stats.str` by **`-1`** (`Math.max(3, stats.str - 1)`).
- **Risks / Caveats / Quirks:**
  - Not a temporary status timer—cannot be cured by `Remove Curse` or `Instant Healing`! Only `Potion of Strength` / `Increase Ability` / `Heroism` / College courses rebuild lost base `STR`.
- **Strategic Advice:**
  - Never drink once identified; sell at the Trading Post for 60 gp or drop.
- **Suggested Item Info Dialog Summary:**
  > Permanently lowers your base Strength by 1 (minimum 3). Cannot be cured with Remove Curse—discard or sell for 60 gp.

---

### 8. Potion of Learning
- **ID:** `8` | **Category:** Beneficial (+INT) | **Drop Rate:** 1/41 (2.44%) | **DND Store:** 2,000 gp (qty 1) | **Sell Value:** 400 gp
- **Exact Mechanics:**
  - Permanently adds **`+1`** to `stats.int`.
  - Improves spell success (`executeSpell` fizzles on `rnd(23) === 7 || rnd(18) > s.int` → `INT >= 18` eliminates the stat check), stabilizes `Sphere of Annihilation` steering (`INT > 14`), and buffers INT spent on `Invulnerability` / `Permanence`.
- **Risks / Caveats / Quirks:**
  - Does not directly raise `spellMax` or SP regen rate.
- **Strategic Advice:**
  - Drink whenever found; worth buying in the DND Store (2,000 gp) if pushing a caster toward `18 INT` or recovering INT after casting `Permanence` / `Invulnerability`.
- **Suggested Item Info Dialog Summary:**
  > Permanently increases Intelligence by +1, improving spell reliability (maxed at 18 INT) and stabilizing Spheres of Annihilation.

---

### 9. Potion of Gold Detection
- **ID:** `9` | **Category:** Beneficial (Detect) | **Drop Rate:** 3/41 (7.32%) | **DND Store:** 500 gp (qty 1) | **Sell Value:** 100 gp
- **Exact Mechanics:**
  - Calls `detectOnMap` to mark `know[x][y] = 1` on every tile on the current floor containing `OGOLDPILE`, `OMAXGOLD`, `ODGOLD`, or `OKGOLD`.
- **Risks / Caveats / Quirks:**
  - Reveals **gold piles only**—does **not** reveal gemstones, **The Eye of Larn**, chests, or monsters (`Potion of Treasure Finding` reveals gems and the Eye of Larn).
- **Strategic Advice:**
  - Useful for spotting sealed treasure vaults (`troom`) packed with gold piles before using `Vaporize Rock`, `Walk Through Walls`, or `Pulverization`.
- **Suggested Item Info Dialog Summary:**
  > Reveals the locations of all gold piles across the current floor (does not reveal gemstones, chests, or The Eye of Larn).

---

### 10. Potion of Monster Detection
- **ID:** `10` | **Category:** Beneficial (Detect) | **Drop Rate:** 3/41 (7.32%) | **DND Store:** 800 gp (qty 1) | **Sell Value:** 160 gp
- **Exact Mechanics:**
  - Calls `detectOnMap((_it, m) => m > 0)` to mark `know[x][y] = 1` on every tile on the current floor currently occupied by a monster.
- **Risks / Caveats / Quirks:**
  - **Renderer visibility quirk:** In [renderer.js](file:///home/chat/repos/ularn/src/render/renderer.js#L3143), monster sprites beyond your 4-tile torchlight `sightRadius` are only rendered if `timers.awareness > 0` or `passives.orb` is active! Without Awareness or the Orb of Enlightenment, this potion only reveals the floor tiles where monsters stood at the moment you drank it (helping spot occupied rooms/vaults on the map, not live tracking).
- **Strategic Advice:**
  - Helpful for finding hidden monster-filled vaults or checking if a corner of the floor is populated, though `Scroll of Expanded Awareness` / `Orb of Enlightenment` is far stronger for live monster vision.
- **Suggested Item Info Dialog Summary:**
  > Reveals the floor tiles currently occupied by monsters on this level. Note: without Expanded Awareness or the Orb of Enlightenment, distant monster sprites stay hidden outside torchlight.

---

### 11. Potion of Forgetfulness
- **ID:** `11` | **Category:** Hazard (Map Wipe) | **Drop Rate:** 2/41 (4.88%) | **DND Store:** Not sold | **Sell Value:** 60 gp
- **Exact Mechanics:**
  - Resets `know[x][y] = 0` across the entire `67 × 17` current floor, then calls `revealAround(px, py)` so only your immediate surroundings remain visible.
- **Risks / Caveats / Quirks:**
  - Only wipes the **map knowledge of the current floor**—does **not** erase known spells, stats, or other floors' maps.
- **Strategic Advice:**
  - Once identified, sell at the Trading Post for 60 gp or drop. If testing unidentified potions, try to do so on a floor you've already cleared or right before leaving a floor.
- **Suggested Item Info Dialog Summary:**
  > Erases your explored map memory of the current floor (your stats and known spells remain intact). Discard or sell for 60 gp.

---

### 12. Potion of Water
- **ID:** `12` | **Category:** Dud / Junk | **Drop Rate:** 2/41 (4.88%) | **DND Store:** Not sold | **Sell Value:** 40 gp
- **Exact Mechanics:**
  - Does nothing (`"It tastes like ordinary water."`). Consumes the potion and 1 turn.
- **Risks / Caveats / Quirks:**
  - Pure filler/dud potion.
- **Strategic Advice:**
  - Once identified, sell at the Trading Post for 40 gp or drop when pack slots run low.
- **Suggested Item Info Dialog Summary:**
  > Ordinary water with no magical effect. Safe to drop or sell for 40 gp.

---

### 13. Potion of Blindness
- **ID:** `13` | **Category:** Curse / Hazard | **Drop Rate:** 1/41 (2.44%) | **DND Store:** Not sold | **Sell Value:** 80 gp
- **Exact Mechanics:**
  - Applies curse `blind` for **`500` turns** (`BLIND` HUD pill).
  - While blind: torchlight `sightRadius` drops to `0`, `revealAround` does not explore new tiles, and **reading scrolls and spellbooks is blocked** (and fortune cookie text cannot be read).
- **Risks / Caveats / Quirks:**
  - **Cannot be cured with `Scroll of Remove Curse`** (because blindness blocks reading scrolls!).
  - **How to cure:** Cast `Cure Blindness` (`cbl`), drink a **`Potion of Instant Healing` (`ID 20`)** (potions *can* be drunk while blind!), or take any **College of Ularn** course.
  - Not affected by `Scroll of Time Warp`.
- **Strategic Advice:**
  - Never drink unidentified potions unless you have `Cure Blindness`, an identified `Instant Healing` potion, or are safe in Town/near stairs. Once identified, sell for 80 gp.
- **Suggested Item Info Dialog Summary:**
  > Curses you with Blindness for 500 turns, dropping vision to 0 and blocking scrolls and spellbooks. Cure with Cure Blindness, Instant Healing, or a College course (Remove Curse cannot be read while blind).

---

### 14. Potion of Confusion
- **ID:** `14` | **Category:** Curse / Hazard | **Drop Rate:** 1/41 (2.44%) | **DND Store:** Not sold | **Sell Value:** 70 gp
- **Exact Mechanics:**
  - Applies curse `confuse` for `20 + rnd(9)` (**`21–29` turns**, `CONFUSED` HUD pill).
  - While confused: **75%** of movement steps go in a random direction (`rnd(100) < 75`), and directional/missile spells + `Scroll of Pulverization` fizzle.
- **Risks / Caveats / Quirks:**
  - Can walk you into pits, traps, Spheres of Annihilation, or strong monsters. Not affected by `Scroll of Time Warp`.
  - Curable with `Scroll of Remove Curse`, `Potion of Instant Healing`, or a College course.
- **Strategic Advice:**
  - If hit while testing unidentified potions, wait in place (`Space`/`.`) if safe or cleanse with `Remove Curse` / `Instant Healing`. Sell identified copies for 70 gp.
- **Suggested Item Info Dialog Summary:**
  > Curses you with Confusion for 21–29 turns, scrambling 75% of your movement and fizzling aimed spells. Curable with Remove Curse or Instant Healing.

---

### 15. Potion of Heroism
- **ID:** `15` | **Category:** Beneficial (Mega Buff + Perm +1 All) | **Drop Rate:** 1/41 (2.44%) | **DND Store:** 5,200 gp (qty 1) | **Sell Value:** 1,040 gp
- **Exact Mechanics:**
  - If `timers.hero === 0`: immediately adds **`+11` to ALL 6 base attributes** (`str`, `int`, `wis`, `con`, `dex`, `cha`).
  - Adds **`+250` turns** to `timers.hero` (`HERO` HUD pill).
  - **Classic ULarn secret (`regen()`, line 3876):** When `timers.hero` expires, it only subtracts **`-10`** from each attribute—leaving a **permanent `+1` to ALL 6 attributes**!
- **Risks / Caveats / Quirks:**
  - **Do NOT stack while `HERO` is active!** If you drink a second `Potion of Heroism` while `timers.hero > 0`, it only adds `+250` turns without adding `+11` again—costing you a permanent `+1` to all 6 stats!
  - Not extended by `Scroll of Spell Extension`.
- **Strategic Advice:**
  - Worth every copper of its 5,200 gp DND Store price: gives huge temporary combat/spell power for 250 turns *and* permanently raises all 6 attributes by `+1` once it wears off. Always wait for the `HERO` pill to vanish before drinking another.
- **Suggested Item Info Dialog Summary:**
  > Grants +11 to ALL 6 attributes for 250 turns—and leaves +1 to all 6 permanently when it expires! Tip: never drink a second one while HERO is still active or you lose the permanent +1 bonus.

---

### 16. Potion of Sturdiness
- **ID:** `16` | **Category:** Beneficial (+CON) | **Drop Rate:** 1/41 (2.44%) | **DND Store:** 900 gp (qty 2) | **Sell Value:** 180 gp
- **Exact Mechanics:**
  - Permanently adds **`+1`** to `stats.con`.
  - Higher `CON` increases HP gained on every level-up (`rnd(Math.max(1, (con - diff) >> 1))` + early-level bonus `con >> 2` below level `7 - difficulty`) and shortens `Potion of Sleep` duration (`con >> 2`).
- **Risks / Caveats / Quirks:**
  - Retroactively does *not* add HP for past levels—it boosts future level-ups!
- **Strategic Advice:**
  - Buy and drink early (900 gp) before gaining multiple levels so every future level-up grants more max HP.
- **Suggested Item Info Dialog Summary:**
  > Permanently increases Constitution by +1, boosting HP gained on future level-ups and shortening sleep effects.

---

### 17. Potion of Giant Strength
- **ID:** `17` | **Category:** Beneficial (STR Buff + Perm +1 STR) | **Drop Rate:** 1/41 (2.44%) | **DND Store:** 2,000 gp (qty 2) | **Sell Value:** 400 gp
- **Exact Mechanics:**
  - If `timers.giantStr === 0`: adds **`+21` to `stats.strExtra`**.
  - Adds **`+700` turns** to `timers.giantStr` (`GIANT-STR` HUD pill).
  - **Classic ULarn secret (`regen()`, line 3882):** When `timers.giantStr` expires, it only subtracts **`-20`**—leaving a **permanent `+1` `strExtra`**!
- **Risks / Caveats / Quirks:**
  - **Do NOT drink while `GIANT-STR` is active!** Drinking a second copy while `timers.giantStr > 0` only adds `+700` turns and forfeits the permanent `+1` Strength.
  - Because `fullHit()` scales `1:1` with `strExtra`, `+21` Strength adds **+21 base melee damage per hit** for 700 turns!
  - Not extended by `Scroll of Spell Extension`.
- **Strategic Advice:**
  - Massive boss-killing and deep-dungeon steroid for 2,000 gp, plus a permanent `+1` STR when it wears off. Wait for `GIANT-STR` to expire before drinking a second bottle.
- **Suggested Item Info Dialog Summary:**
  > Grants +21 bonus Strength (+21 base melee damage) for 700 turns—and leaves +1 Strength permanently when it expires! Wait for GIANT-STR to wear off before drinking another.

---

### 18. Potion of Fire Resistance
- **ID:** `18` | **Category:** Beneficial (Defense Buff) | **Drop Rate:** 1/41 (2.44%) | **DND Store:** 2,200 gp (qty 4) | **Sell Value:** 440 gp
- **Exact Mechanics:**
  - Adds **`+1000` turns** (10 mobuls) to `timers.fireResist` (`FIRE-RES` HUD pill).
  - While active, completely **negates 100% of fire breath damage** in `specialAttack()` (`att === 2` light fire from Hell Hounds, and `att === 3` heavy dragon fire from Bronze/Silver/Red Dragons & Type I Demon Lords).
- **Risks / Caveats / Quirks:**
  - Does **not** protect against Cold Breath (`att === 5`, Ice Lizards / White Dragons / Type II Demon Lords), Poison Tail (`att === 10`, Green Dragons), or Psionics (`att === 13`).
  - Not extended by `Scroll of Spell Extension`.
- **Strategic Advice:**
  - Essential preparation before fighting Red/Bronze/Silver Dragons or Type I Demon Lords. Check the DND Store (`qty 4` stocked at 2,200 gp) before diving deep.
- **Suggested Item Info Dialog Summary:**
  > Grants Fire Resistance for 1,000 turns (10 mobuls), completely negating fire breath from Hell Hounds, Bronze/Silver/Red Dragons, and Type I Demon Lords. (Does not block Cold or Poison.)

---

### 19. Potion of Treasure Finding
- **ID:** `19` | **Category:** Beneficial (Detect) | **Drop Rate:** 2/41 (4.88%) | **DND Store:** 800 gp (qty 6) | **Sell Value:** 160 gp
- **Exact Mechanics:**
  - Calls `detectOnMap` to mark `know[x][y] = 1` on every tile containing:
    - Any gemstone in `GEM_IDS` (**Diamond**, **Ruby**, **Emerald**, **Sapphire**)
    - `OGOLDPILE` or `OMAXGOLD`
    - **`OLARNEYE` (The Eye of Larn)**!
  - Wizards start with 1 copy (unidentified at start).
- **Risks / Caveats / Quirks:**
  - *Minor classic quirk:* Unlike `Gold Detection`, `Treasure Finding` checks `OGOLDPILE` and `OMAXGOLD` but omits `ODGOLD` and `OKGOLD`.
- **Strategic Advice:**
  - Great on Dungeon 15 to locate **The Eye of Larn** immediately, or on levels `1..15` to spot gem-filled vaults (`troom`) and loose diamonds/rubies without searching every corridor.
- **Suggested Item Info Dialog Summary:**
  > Reveals the locations of all gemstones (Diamonds, Rubies, Emeralds, Sapphires), standard gold piles, and The Eye of Larn across the current floor.

---

### 20. Potion of Instant Healing
- **ID:** `20` | **Category:** Beneficial (Full Heal + Cleanse) | **Drop Rate:** 2/41 (4.88%) | **DND Store:** 3,700 gp (qty 3) | **Sell Value:** 740 gp
- **Exact Mechanics:**
  - Restores `stats.hp` to full **`stats.hpMax`**.
  - Calls `removeCurses()`, immediately expiring all active curses/ailments (`blind`, `confuse`, `aggravate`, `hasteMonst`, `itching`, `clumsiness`, `halfDam` / sickness).
- **Risks / Caveats / Quirks:**
  - Unlike `Potion of Healing`, does **not** grant `+1 hpMax` when drunk at full HP.
- **Strategic Advice:**
  - The ultimate emergency panic button in ULarn—and because potions can be drunk while blind, it is also one of the few ways to cure **Blindness** on the spot. Carry 1–2 into the Volcano!
- **Suggested Item Info Dialog Summary:**
  > Fully restores your HP to maximum and cleanses all active curses and ailments (including Blindness, Confusion, Sickness/Poison, Itching, Clumsiness, Aggravate, and Haste Monsters).

---

### 21. Potion of Cure Dianthroritis
- **ID:** `21` | **Category:** **Quest Win Item (DO NOT DRINK!)** | **Drop Rate:** 0/41 (Volcano V5 only) | **DND Store:** Not sold | **Sell Value:** Unsellable (0 gp)
- **Exact Mechanics:**
  - **Always identified** from turn 0 (`potionKnown[21] = true`).
  - Spawns **once per game** on **Volcano V5 (`VBOTTOM`)**, guarded by **Lucifer (`God of Hellfire`)** (`loadCannedLevel`, `!` tile).
  - Carrying it in your pack into **Your Home (`OHOME`)** in Town before `gtime > 40000` (`400` mobuls) **wins the game**!
- **Risks / Caveats / Quirks:**
  - **RUN-ENDING MISTAKE IF DRUNK:** Drinking it consumes the potion with `"You don't seem affected... (Save this for your daughter at home!)"`, permanently destroying your only win item!
  - **Vulnerable to Nymph theft:** Unless you carry a **Device of Theft-Prevention (`ONOTHEFT`)**, a Nymph (or Spirit Naga rolling theft) can steal it out of your pack—if that happens, you must slay that exact Nymph to recover it.
- **Strategic Advice:**
  - **NEVER click Drink on this potion!** Pick it up on V5 and immediately escape to Town (`0`) via stairs, `Teleportation` scroll (V1 can land in Town), or Level 10+ self-teleport before mobul 400 runs out.
- **Suggested Item Info Dialog Summary:**
  > QUEST ITEM — DO NOT DRINK! Bring this potion to Your Home in Town before 400 mobuls elapse to save your daughter and win the game. Drinking it destroys it and ruins your run!

---

### 22. Potion of Poison
- **ID:** `22` | **Category:** Curse / Hazard (Sickness) | **Drop Rate:** 2/41 (4.88%) | **DND Store:** Not sold | **Sell Value:** 100 gp
- **Exact Mechanics:**
  - Calls `applySickness(200 + rnd(200), 'poison potion')`, setting `timers.halfDam` (`SICK` HUD pill) for **`201–400` turns**.
  - While `halfDam > 0`, `hitMon()` **halves all damage you deal** (`dmg >>= 1`, minimum `1`).
- **Risks / Caveats / Quirks:**
  - Despite the name, Poison in ULarn does **not** deal HP damage over time—it halves your combat damage output (`SICK`).
  - Curable with `Scroll of Remove Curse` or `Potion of Instant Healing`. Duration is shifted by `Scroll of Time Warp` (`halfDam` is in `TIME_CHANGE_KEYS`).
- **Strategic Advice:**
  - Never drink once identified; sell at the Trading Post for 100 gp.
- **Suggested Item Info Dialog Summary:**
  > Curses you with Sickness for 201–400 turns, halving all weapon and spell damage you deal (does not drain HP). Curable with Remove Curse or Instant Healing.

---

### 23. Potion of See Invisible
- **ID:** `23` | **Category:** Beneficial (Vision Buff) | **Drop Rate:** 2/41 (4.88%) | **DND Store:** 1,500 gp (qty 3) | **Sell Value:** 300 gp
- **Exact Mechanics:**
  - Adds `rnd(1000) + 400` (**`401–1400` turns**) to `timers.seeInvis` (`SEE-INV` HUD pill).
  - Reveals **Invisible Stalkers (`MON_ID.INVISIBLESTALKER`)**, which are otherwise completely hidden on the map and invisible when attacking.
- **Risks / Caveats / Quirks:**
  - **Does NOT reveal Demon Lords, Demon Prince, or Lucifer** (`monId >= 57`)—those require **The Eye of Larn (`OLARNEYE`)**!
  - **Amulet of Invisibility synergy:** In `regen()` ([game.js](file:///home/chat/repos/ularn/src/engine/game.js#L3897)), `timers.seeInvis` only ticks down if `!this.hasItem(OBJ.OAMULET)`. Carrying an **Amulet of Invisibility** makes an active `See Invisible` potion **last forever**!
- **Strategic Advice:**
  - Drink one as soon as you carry an `Amulet of Invisibility` (or keep a spare for mid-dungeon floors where Invisible Stalkers spawn).
- **Suggested Item Info Dialog Summary:**
  > Grants See Invisible for 401–1,400 turns, exposing Invisible Stalkers (does not reveal Demon Lords, which require The Eye of Larn). Lasts forever while carrying an Amulet of Invisibility!

---

## Design Notes for Future Modern In-Game Potion Feature

When designing the modern **Item Info dialog** feature for potions, this research highlights several critical UX improvements:

1. **Item Info Dialog UX & Entry Points:**
   - **Pack drawer trigger:** In [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js#L880-L888), make each item's `.inv-label` (30×30 icon + name + tags) a clickable/tappable button with a subtle `ⓘ` cue that opens the **Item Info dialog**, keeping `Drink` and `Drop` cleanly separated on the right.
   - **Reusable overlay:** Render the dialog above `#side-drawer` and `#modal-backdrop` so players can inspect potions in the **Pack**, **DND Store**, **Trading Post**, and **floor pickup prompts** without losing scroll position or closing shops.
2. **Gate descriptions behind `game.potionKnown[arg]`:**
   - Only show full mechanics for identified potions (and in the DND Store, where potions are named). For unidentified potions, show an `"Unidentified Potion"` dialog explaining how to identify safely (`Scroll of Identify` or DND Store).
   - **Exception:** `ID 21 Potion of Cure Dianthroritis` is always identified (`potionKnown[21] = true`) and should show a prominent **`QUEST ITEM — DO NOT DRINK`** warning!
3. **Safety guard for `Potion of Cure Dianthroritis` (`ID 21`):**
   - Strongly consider hiding `Drink` (or adding a `"Hold on—drinking this destroys the quest win item!"` confirmation) on `ID 21`, because clicking `Drink` by accident permanently soft-locks victory.
4. **Surface hidden mechanics & live state warnings:**
   - Warn on `Heroism` / `Giant Strength` if `HERO` or `GIANT-STR` is already active (explaining that drinking now skips the extra permanent `+1` stat gain).
   - Highlight the full-HP `+1 Max HP` trick on `Healing`, the `< 12 -> 12` jump on `Strength`, the `Amulet of Invisibility` infinite-duration combo on `See Invisible`, and the torchlight limitation on `Monster Detection`.
5. **Minor engine quirk to note:**
   - Floor `"Drink Now"` (`game.js` line 1094) currently bypasses the `timers.timeStop > 0` check enforced by `useInventorySlot`.

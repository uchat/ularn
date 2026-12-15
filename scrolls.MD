# ULarn 2000 — Complete Scroll Reference (`scrolls.MD`)

This document catalogs all **24 scrolls (`ID 0`–`23`)** in **ULarn 2000**, verified directly against the game engine ([constants.js](file:///home/chat/repos/ularn/src/engine/constants.js), [game.js](file:///home/chat/repos/ularn/src/engine/game.js), [levelgen.js](file:///home/chat/repos/ularn/src/engine/levelgen.js), [renderer.js](file:///home/chat/repos/ularn/src/render/renderer.js), and [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js)).

Its purpose is to serve as the authoritative design reference for implementing a modern in-game **Item Info dialog** (opened from the Pack drawer and reusable in shops and floor prompts) so players can make informed tactical and economic decisions.

---

## General Scroll Mechanics

- **Total scroll types**: 24 (`SCROLLS` in `src/engine/constants.js`).
- **Identification**:
  - All 24 scroll types begin **unidentified** (`scrollKnown` initialized to `false` on a new game, including any scrolls granted at character creation).
  - Unidentified scrolls appear as `"an unidentified magic scroll"` and cannot be sold at the **Ularn Trading Post** (`getTradeValue` returns `-1`).
  - A scroll type becomes permanently identified for the remainder of the run when you:
    1. **Read** a copy of that scroll (`readScroll(typ)` sets `scrollKnown[typ] = true`).
    2. Read a **Scroll of Identify (`ID 19`)** while holding that scroll in your pack.
    3. **Purchase** that scroll from the **Ularn Thrift Shoppe (DND Store)** (`buyDndItem`).
- **Reading rules & turn cost**:
  - Reading a scroll from your inventory consumes the scroll and advances **1 turn** (`finishTurn()`), except **Scroll of Pulverization (`ID 22`)**, which enters 8-way directional aim mode without advancing a turn (`Esc` cancels aim and restores the scroll to its slot; firing the ray advances 1 turn).
  - **Blindness (`timers.blind > 0`)**: Prevents reading scrolls from inventory and hides the `"Read Now"` option on floor prompts.
  - **Time Stop (`timers.timeStop > 0`)**: Prevents reading scrolls from inventory (`"Nothing happens while time is stopped."`; the scroll is not consumed).
    - *Minor engine quirk*: Standing on a scroll and clicking `"Read Now"` on the floor prompt calls `readScroll(arg)` directly without checking `timeStop`, and for Pulverization passes `scrollSlotIdx = undefined` (so cancelling aim does not return the scroll to inventory).
- **Pack weight**: Every scroll adds **1 weight unit** to `packWeight()`.
- **Starting class scrolls**:
  - **Wizard (`b`)**: Starts with **2 random scrolls** drawn from IDs `0..5`.
  - **Elf (`d`)**: Starts with **1 random scroll** drawn from IDs `0..5`.
  - **Rogue (`e`)**: Starts with **1 `Scroll of Stealth` (`ID 14`)** (unidentified at start).
- **Drop rates & economy**:
  - Floor drop weights come from `SCROLL_PROB` (**81** total entries).
  - **DND Store Buy Price** = `entry.price * 10` gp. **16** scroll types are stocked in limited quantities; **8** scroll types are never sold in the store.
  - **Trading Post Sell Price** = `SCROLL_BASE_PRICES[id] * 2` gp (only sellable once identified).

---

## Quick Reference Summary Table

| ID | Name | Category | Drop Weight (`SCROLL_PROB`) | DND Store Buy (Qty) | Trading Post Sell |
|---:|---|---|---:|---:|---:|
| 0 | `enchant armor` | Beneficial (Upgrade) | 4/81 (4.94%) | 1,000 gp (2) | 200 gp |
| 1 | `enchant weapon` | Beneficial (Upgrade) | 5/81 (6.17%) | 1,250 gp (2) | 250 gp |
| 2 | `enlightenment` | Beneficial (Mapping) | 6/81 (7.41%) | 600 gp (4) | 120 gp |
| 3 | `blank paper` | Dud / Junk | 5/81 (6.17%) | Not sold | 20 gp |
| 4 | `create monster` | Hazard / Farming | 3/81 (3.70%) | Not sold | 200 gp |
| 5 | `create artifact` | Beneficial (Loot) | 5/81 (6.17%) | 2,000 gp (2) | 400 gp |
| 6 | `aggravate monsters` | Curse / Hazard | 5/81 (6.17%) | Not sold | 220 gp |
| 7 | `time warp` | Mixed / Risk-Reward | 4/81 (4.94%) | Not sold | 1,000 gp |
| 8 | `teleportation` | Utility / Escape | 3/81 (3.70%) | 2,000 gp (2) | 400 gp |
| 9 | `expanded awareness` | Beneficial (Vision) | 4/81 (4.94%) | 2,500 gp (4) | 500 gp |
| 10 | `haste monsters` | Curse / Hazard | 4/81 (4.94%) | Not sold | 40 gp |
| 11 | `monster healing` | Hazard | 3/81 (3.70%) | Not sold | 60 gp |
| 12 | `spirit protection` | Beneficial (Defense) | 3/81 (3.70%) | 3,400 gp (1) | 680 gp |
| 13 | `undead protection` | Beneficial (Defense) | 4/81 (4.94%) | 3,400 gp (1) | 680 gp |
| 14 | `stealth` | Beneficial (Utility) | 2/81 (2.47%) | 3,000 gp (2) | 600 gp |
| 15 | `magic mapping` | Beneficial (Mapping) | 2/81 (2.47%) | 4,000 gp (2) | 800 gp |
| 16 | `hold monsters` | Beneficial (Control) | 3/81 (3.70%) | 5,000 gp (2) | 1,000 gp |
| 17 | `gem perfection` | Beneficial (Economy) | 2/81 (2.47%) | 10,000 gp (1) | 2,000 gp |
| 18 | `spell extension` | Beneficial (Buff) | 2/81 (2.47%) | 5,000 gp (1) | 1,000 gp |
| 19 | `identify` | Beneficial (Knowledge) | 3/81 (3.70%) | 3,400 gp (2) | 680 gp |
| 20 | `remove curse` | Beneficial (Cleanse) | 4/81 (4.94%) | 2,200 gp (3) | 440 gp |
| 21 | `annihilation` | Beneficial (Ultra-Rare Nuke) | 1/81 (1.23%) | Not sold | 7,800 gp |
| 22 | `pulverization` | Beneficial (Attack/Dig Ray) | 3/81 (3.70%) | 6,100 gp (1) | 1,220 gp |
| 23 | `life protection` | Beneficial (Ultra-Rare Extra Life) | 1/81 (1.23%) | Not sold | 6,000 gp |

---

## Detailed Scroll Encyclopedia (`ID 0`–`23`)

### 0. Scroll of Enchant Armor
- **ID:** `0` | **Category:** Beneficial (Upgrade) | **Drop Rate:** 4/81 (4.94%) | **DND Store:** 1,000 gp (qty 2) | **Sell Value:** 200 gp
- **Exact Mechanics:**
  - Increments `arg` by `+1` (`+1 AC`) on your equipped body armor or shield.
  - If both body armor (`this.wear >= 0`) and a shield (`this.shield >= 0`) are equipped, chooses the shield when `rnd(100) < 50` (**49%** shield, **51%** armor).
  - If only one is equipped, targets that item. If neither is equipped, the scroll is wasted (`"You feel a sense of loss (no armor equipped)."`).
  - Calls `recalc()` immediately and also increases the item's Trading Post resale value.
- **Risks / Caveats / Quirks:**
  - **Over-enchantment destruction:** If the resulting bonus reaches **`+10` or higher** (`it.arg >= 10`), there is a **90% chance** (`rnd(10) <= 9`) the item vibrates violently, crumbles to dust, and is permanently destroyed. Up to **`+9`** is 100% safe.
- **Strategic Advice:**
  - Always unequip your shield (if you want to upgrade body armor) or unequip your body armor (if you want to upgrade your shield) before reading, so the enchantment never lands on the wrong piece.
  - Wait until you acquire endgame armor (such as Plate Armor, Stainless Steel Plate, or Elven Chain) before spending enchant scrolls, and stop at `+9` unless willing to gamble.
- **Suggested Item Info Dialog Summary:**
  > Permanently grants +1 AC to your equipped armor or shield (chosen at random if both are worn). Safe up to +9; pushing to +10 or higher has a 90% chance to destroy the item.

---

### 1. Scroll of Enchant Weapon
- **ID:** `1` | **Category:** Beneficial (Upgrade) | **Drop Rate:** 5/81 (6.17%) | **DND Store:** 1,250 gp (qty 2) | **Sell Value:** 250 gp
- **Exact Mechanics:**
  - Increments `arg` by `+1` on whatever item is currently in your wielded slot (`this.wield >= 0`), granting `+1 WC` on weapons and higher Trading Post resale value.
  - If nothing is wielded, the scroll is wasted (`"You feel depressed (no weapon wielded)."`).
  - Also calls `adjustStatRing(it.obj, 1)` and `recalc()`.
- **Risks / Caveats / Quirks:**
  - **Over-enchantment destruction:** If the resulting bonus reaches **`+10` or higher** (`it.arg >= 10`), there is a **90% chance** (`rnd(10) <= 9`) the item shatters permanently (also stripping its passive pickup effects via `removeItemEffects`). Up to **`+9`** is 100% safe.
  - **Classic ULarn wield quirk:** `useInventorySlot(idx, 'wield')` allows wielding almost any inventory item other than potions, scrolls, or currently worn armor/shield. Because `enchantWeapon` enchants *any* wielded item, you can wield **Rings** (`Protection`, `Strength`, `Dexterity`, `Cleverness`, `Increase Damage`, `Regeneration`, `Extra Regeneration`, `Energy`) or the **Belt of Striking** (which grants **`+2 WC` per `+1` arg**) and enchant them! `adjustStatRing` updates stat rings immediately, and `recalc()` applies the rest.
- **Strategic Advice:**
  - Save these for a top-tier weapon (Sword of Slashing, Vorpal Blade, Slayer, Hammer, Lance of Death) or exploit the classic ring/Belt of Striking wielding trick. Never push past `+9` unless you have a backup.
- **Suggested Item Info Dialog Summary:**
  > Permanently grants +1 enchantment bonus to your currently wielded item (weapons gain +1 WC; rings and belts can also be wielded to enchant them). Safe up to +9; +10 or higher carries a 90% shatter risk.

---

### 2. Scroll of Enlightenment
- **ID:** `2` | **Category:** Beneficial (Mapping) | **Drop Rate:** 6/81 (7.41%) | **DND Store:** 600 gp (qty 4) | **Sell Value:** 120 gp
- **Exact Mechanics:**
  - Marks tiles as explored (`know[x][y] = 1`) in a rectangle spanning `x ∈ [px - 25, px + 24]` (**50 tiles wide**) and `y ∈ [py - 7, py + 6]` (**14 tiles tall**), clamped to the `67 × 17` level bounds.
  - Substantially larger than the `Enlightenment` (`enl`) spell, which reveals `31 × 11`.
- **Risks / Caveats / Quirks:**
  - Reveals walls, rooms, stairs, traps, fixtures, and floor items, **not** monsters outside your torchlight sight radius (unless you also have Expanded Awareness or the Orb of Enlightenment).
  - Most common scroll in `SCROLL_PROB` (`7.41%`).
- **Strategic Advice:**
  - Best read near the center of an unexplored floor to map most of the level at once and spot vaults, stairs, or thrones without walking into traps.
- **Suggested Item Info Dialog Summary:**
  > Reveals a large 50×14 area of the dungeon map around you, exposing rooms, traps, stairs, and floor items (but not distant monsters).

---

### 3. Scroll of Blank Paper
- **ID:** `3` | **Category:** Dud / Junk | **Drop Rate:** 5/81 (6.17%) | **DND Store:** Not sold | **Sell Value:** 20 gp
- **Exact Mechanics:**
  - Has no gameplay effect (`"The parchment is blank."`). Still consumes the scroll and 1 turn when read.
- **Risks / Caveats / Quirks:**
  - Pure filler/dud scroll that dilutes unidentified scroll piles.
- **Strategic Advice:**
  - Once identified (ideally via a Scroll of Identify), never waste a turn reading additional copies—sell them at the Trading Post for 20 gp each or drop them if pack space is tight.
- **Suggested Item Info Dialog Summary:**
  > An empty sheet of parchment with no magical effect. Safe to drop or sell at the Trading Post for 20 gp.

---

### 4. Scroll of Create Monster
- **ID:** `4` | **Category:** Hazard / Farming | **Drop Rate:** 3/81 (3.70%) | **DND Store:** Not sold | **Sell Value:** 200 gp
- **Exact Mechanics:**
  - Calls `createMonsterNear(makeMonst(this.level + 1, this.genocided), 'scroll')`, spawning **1 monster** rolled as if one level deeper (`this.level + 1`) on an empty, non-wall/non-closed-door adjacent tile.
  - Respects `this.genocided` (skips genocided monster IDs).
- **Risks / Caveats / Quirks:**
  - Can spawn dangerous out-of-depth monsters (including lemmings or floor-appropriate threats from `level + 1`) right next to you. If all 8 adjacent tiles are blocked/occupied, nothing spawns.
  - Does not spawn monsters stronger than the `makeMonst` cap (clamped to `lev <= 12`).
- **Strategic Advice:**
  - Reading unidentified scrolls at low HP is risky because of this scroll. Once identified, either sell copies for 200 gp or intentionally read them in a controlled spot to farm XP/loot drops.
- **Suggested Item Info Dialog Summary:**
  > Summons a monster appropriate for one floor deeper onto an adjacent open tile. Dangerous when low on HP, though useful for XP farming or worth 200 gp at the Trading Post.

---

### 5. Scroll of Create Artifact
- **ID:** `5` | **Category:** Beneficial (Loot) | **Drop Rate:** 5/81 (6.17%) | **DND Store:** 2,000 gp (qty 2) | **Sell Value:** 400 gp
- **Exact Mechanics:**
  - Calls `dropSomethingNear(this.px, this.py, this.level)`, which spawns a random item generated by `newObject(this.level, this.difficulty)` onto an empty adjacent tile (`createItemNear`).
  - Has a recursive `7/101` (**~6.93%**, `rnd(101) < 8`) chance to roll another item drop (which can chain again).
  - Item pool (`NOBJ_TAB`) includes scrolls, potions, gold piles, spellbooks, daggers, leather/studded/ring/chain/plate armor, spears, flails, longswords, two-handed swords, shields, belts, and rings; higher item tiers unlock when `level > 4` and `level > 6`, and generated item bonuses scale with `this.level`.
- **Risks / Caveats / Quirks:**
  - **Misleading classic name:** It does *not* generate unique special artifacts (like Vorpal Blade or Orb of Dragon); it rolls from the standard dungeon floor loot table (`newObject`).
  - **Requires an empty adjacent tile:** If all 8 surrounding tiles already contain items or walls, the dropped item fails to place (`createItemNear` returns silently).
  - **Depth-dependent:** Reading it in Town (`level 0`) generates weak `level 0` loot (and some dagger/leather rolls can return empty `{ obj: 0 }`).
- **Strategic Advice:**
  - Never read in Town. Carry spares to deep Dungeon/Volcano floors (`level 7+`) and stand where at least a few adjacent floor tiles are completely empty before reading.
- **Suggested Item Info Dialog Summary:**
  > Conjures a random piece of dungeon loot (scrolls, potions, gold, spellbooks, or gear—never unique artifacts) on an empty adjacent tile, with a small chance for bonus drops. Quality scales with current floor depth.

---

### 6. Scroll of Aggravate Monsters
- **ID:** `6` | **Category:** Curse / Hazard | **Drop Rate:** 5/81 (6.17%) | **DND Store:** Not sold | **Sell Value:** 220 gp
- **Exact Mechanics:**
  - Adds **`+800` turns** (8 mobuls) to `timers.aggravate` and displays the `AGGRAVATE` debuff pill on the HUD.
  - While `aggravate > 0`:
    - Expands the active monster movement/aggro box around the player from `11 × 7` (`x ± 5`, `y ± 3`) to **`21 × 11`** (`x ± 10`, `y ± 5`).
    - Completely **overrides `Stealth`** (`timers.stealth`), waking non-alerted monsters across the expanded area.
- **Risks / Caveats / Quirks:**
  - Treated as a curse in `CURSE_KEYS`, so it can be cleansed with a **Scroll of Remove Curse (`ID 20`)** or **Potion of Instant Healing (`ID 20`)**.
  - Duration is affected by **Time Warp (`ID 7`)** (`TIME_CHANGE_KEYS` includes `aggravate`).
- **Strategic Advice:**
  - Avoid reading unknown scrolls on dangerous floors without a Remove Curse or escape plan. Once identified, sell at the Trading Post for 220 gp.
- **Suggested Item Info Dialog Summary:**
  > Curses you with Aggravate Monsters for 800 turns, alerting enemies in a wide 21×11 radius and negating Stealth. Can be cured with Remove Curse or Instant Healing.

---

### 7. Scroll of Time Warp
- **ID:** `7` | **Category:** Mixed / Risk-Reward | **Drop Rate:** 4/81 (4.94%) | **DND Store:** Not sold | **Sell Value:** 1,000 gp
- **Exact Mechanics:**
  - Computes `delta = Math.trunc((rnd(1000) - 850) / 100)`. If `delta === 0`, sets `delta = 1`.
  - Updates `this.gtime = Math.max(0, this.gtime + delta * 100)` and calls `this.adjustTime(delta * 100)`.
  - Exact probability distribution (`rnd(1000)` uniform on `1..1000`):
    - **75.0% chance** to warp **backward 1 to 8 mobuls** (`-1` through `-7` at 10.0% each; `-8` at 5.0%), refunding **100–800 turns** toward the 400-mobul (`40,000`-turn) time limit.
    - **25.0% chance** to warp **forward 1 mobul** (`+100` turns: `19.9%` from `delta === 0 -> 1` plus `5.1%` from `delta === 1`).
  - `adjustTime(delta * 100)` shifts every active timer in `TIME_CHANGE_KEYS` by `-delta * 100` (clamped down to `1` if expiring):
    - **Time backward (`delta < 0`)** *adds* `|delta| * 100` turns to all active buffs AND active curses in `TIME_CHANGE_KEYS` (`hasteSelf`, `hero`, `altPro`, `protection`, `dexCount`, `strCount`, `giantStr`, `charm`, `invis`, `cancellation`, `aggravate`, `scareMonst`, `stealth`, `awareness`, `holdMonst`, `hasteMonst`, `fireResist`, `globe`, `spiritPro`, `undeadPro`, `halfDam`, `seeInvis`, `itching`, `clumsiness`, `wtw`).
    - **Time forward (`delta > 0`)** subtracts `100` turns from those timers.
    - Excluded from `TIME_CHANGE_KEYS`: `blind`, `confuse`, `coked`, and `timeStop`.
- **Risks / Caveats / Quirks:**
  - If you currently have a curse/debuff active (such as `aggravate`, `hasteMonst`, `halfDam`, `itching`, or `clumsiness`), warping backward will extend that debuff by 100–800 turns too!
  - Also affects `gtime`-based systems: **Eye of Larn** bank appraisal (`250,000 - floor((gtime * 7) / 100) * 100`, minimum `50,000` gp) and Bank interest calculations.
  - Because hitting 0 mobuls left does not kill you until you enter Home (`TIMELIMIT`), a backward Time Warp can rescue a run that has gone overtime.
- **Strategic Advice:**
  - Worth 1,000 gp at the Trading Post if you have plenty of time left. Keep one in reserve if running close to the 400-mobul deadline—or read while loaded with strong buffs (and zero curses) for a 75% chance to massively extend your buff timers.
- **Suggested Item Info Dialog Summary:**
  > Shifts elapsed game time: 75% chance to jump backward 1–8 mobuls (100–800 turns) and 25% chance to jump forward 1 mobul. Warping backward also extends most active buff—and curse—durations by the same amount.

---

### 8. Scroll of Teleportation
- **ID:** `8` | **Category:** Utility / Escape | **Drop Rate:** 3/81 (3.70%) | **DND Store:** 2,000 gp (qty 2) | **Sell Value:** 400 gp
- **Exact Mechanics:**
  - Calls `teleportPlayer(false)`:
    - Because `allowRockDeath` is `false`, reading this scroll **never** kills you by materializing inside solid rock (unlike the Level 10+ self-teleport command).
    - **Destination level:**
      - From **Town (`0`)**: stays in Town (`0`), warps to a random tile (`x ∈ [1..65]`, `y ∈ [1..15]`).
      - From **Dungeon (`1..15`)**: `dest = clamp(0, 15, rnd(5) + level - 3)` (`-2` to `+2` levels; can send you back to Town from D1 or D2).
      - From **Volcano (`V1..V5`, `16..20`)**: `dest = rnd(4) + level - 2` (`-1` to `+2` levels; capped at `V5`, and rolling below `V1` (`< 16`) warps you straight to **Town (`0`)**).
    - If landing on the same level, warps to a random coordinate; if changing levels, places you on a random valid spot on the destination floor.
    - Sets `stats.teleFlag = (dest !== 0)` (unless in Wizard mode), causing the HUD floor badge and logs to read **`Floor ??`** / **`an unknown floor`** until you return to Town (`0`) or enter the Dungeon Branch Bank on Level 8.
- **Risks / Caveats / Quirks:**
  - Can drop you onto a deeper, more dangerous floor (up to `+2` levels) or into the middle of monsters, and hides your current floor number (`Floor ??`).
  - Note: `positionPlayer()` ensures a safe landing tile on level transitions, and same-level warps call `positionPlayer()` to find a walkable tile if needed.
- **Strategic Advice:**
  - Essential emergency escape from deadly surrounds or traps. Also usable in Volcano V1 (`~25%` chance to land in Town) or to skip ahead/back through dungeon floors.
- **Suggested Item Info Dialog Summary:**
  > Safely teleports you without rock-death risk, jumping ±2 floors in the Dungeon (or -1 to +2 in the Volcano, where below V1 returns to Town). Masks your floor indicator as "Floor ??" until you visit Town or the Level 8 Bank.

---

### 9. Scroll of Expanded Awareness
- **ID:** `9` | **Category:** Beneficial (Vision) | **Drop Rate:** 4/81 (4.94%) | **DND Store:** 2,500 gp (qty 4) | **Sell Value:** 500 gp
- **Exact Mechanics:**
  - Adds **`+1800` turns** (18 mobuls) to `timers.awareness` and shows the `AWARE` pill on the HUD.
  - While `awareness > 0` (same effect as carrying the **Orb of Enlightenment**, `passives.orb`):
    - Expands `revealAround` exploration radius to **`3`** (`7 × 7` tiles around you as you walk, up from `3 × 3` in Classic or `5 × 5` in Casual).
    - Expands torchlight `sightRadius` in the renderer from **`4`** to **`6`**.
    - Reveals monsters on **all explored (`know === 1`) tiles** across the entire floor regardless of distance.
- **Risks / Caveats / Quirks:**
  - **Does not pierce special monster invisibility:** Invisible Stalkers still require `See Invisible` (`Potion` or `Amulet of Invisibility`), and Demon Lords / Demon Prince / Lucifer (`monId >= 57`) still require **The Eye of Larn** (`passives.eyeOfLarn`) to see.
  - Redundant if you already carry the **Orb of Enlightenment** (which grants permanent Awareness).
  - Not extended by **Spell Extension (`ID 18`)**.
- **Strategic Advice:**
  - Pairs brilliantly with **Magic Mapping (`ID 15`)** or **Enlightenment (`ID 2`)**—once tiles are mapped, Awareness lets you track almost every monster on the floor in real time.
- **Suggested Item Info Dialog Summary:**
  > Grants Expanded Awareness for 1,800 turns (18 mobuls), widening your reveal and torchlight radii and showing monsters on all explored tiles. Does not reveal Invisible Stalkers or Demon Lords without their specific counter-items.

---

### 10. Scroll of Haste Monsters
- **ID:** `10` | **Category:** Curse / Hazard | **Drop Rate:** 4/81 (4.94%) | **DND Store:** Not sold | **Sell Value:** 40 gp
- **Exact Mechanics:**
  - Adds `rnd(55) + 12` (**13–67 turns**) to `timers.hasteMonst`.
  - While `timers.hasteMonst > 0`, `moveMonsters()` runs **twice per turn** (including on wait turns), giving monsters two moves/attacks for every single action you take.
- **Risks / Caveats / Quirks:**
  - Extremely lethal if read near strong melee enemies or spellcasters.
  - **No HUD badge:** `src/ui/hud.js` does not currently display a buff/debuff pill for `hasteMonst`, so players only see the log message (`"Monsters accelerate!"`).
  - Treated as a curse in `CURSE_KEYS`, so it can be cleared with **Scroll of Remove Curse (`ID 20`)** or **Potion of Instant Healing (`ID 20`)**.
- **Strategic Advice:**
  - Never read unidentified scrolls next to dangerous monsters. Sell identified copies at the Trading Post (40 gp) or discard them.
- **Suggested Item Info Dialog Summary:**
  > Curses the floor for 13–67 turns so monsters move and attack twice per turn. Can be cleansed with Remove Curse or Instant Healing.

---

### 11. Scroll of Monster Healing
- **ID:** `11` | **Category:** Hazard | **Drop Rate:** 3/81 (3.70%) | **DND Store:** Not sold | **Sell Value:** 60 gp
- **Exact Mechanics:**
  - Iterates over every tile on `this.currentLevel` and resets every living monster's HP (`lv.hitp[x][y]`) back to its full base `MONSTERS[m].hp`.
- **Risks / Caveats / Quirks:**
  - Purely harmful in combat (especially against Demon Lords, Demon Prince, or Lucifer, where it undoes all prior damage).
  - Completely harmless if read when no monsters on the current floor are damaged (e.g., to identify a scroll safely on a cleared floor).
- **Strategic Advice:**
  - Once identified, sell at the Trading Post for 60 gp or drop. When testing unidentified scrolls, do so when no injured high-HP enemy is on the floor.
- **Suggested Item Info Dialog Summary:**
  > Restores every monster on the current floor to full HP. Harmless if no enemies are wounded, but devastating during a tough fight.

---

### 12. Scroll of Spirit Protection
- **ID:** `12` | **Category:** Beneficial (Defense) | **Drop Rate:** 3/81 (3.70%) | **DND Store:** 3,400 gp (qty 1) | **Sell Value:** 680 gp
- **Exact Mechanics:**
  - Adds `300 + rnd(200)` (**301–500 turns**) to `timers.spiritPro`.
  - Halves incoming attack damage (`dam >>= 1`) from **Poltergeists** (`MON_ID.POLTERGEIST`, `40`) and **Spirit Nagas** (`MON_ID.SPIRITNAGA`, `52`).
- **Risks / Caveats / Quirks:**
  - **Does not stack** with the **Scarab of Negate Spirit** (`passives.negateSpirit > 0` — the condition uses `||`, so carrying the Scarab already provides this permanently).
  - **Does not block** Spirit Naga's special attack (`att: 12`, if triggered — only reduces `dam` in `hitPlayer`).
  - Not extended by **Spell Extension (`ID 18`)**.
  - **No HUD badge:** `hud.js` does not currently display a buff pill for `spiritPro`.
- **Strategic Advice:**
  - Save for mid-to-late Dungeon floors where Poltergeists and Spirit Nagas appear if you haven't found a Scarab of Negate Spirit yet; otherwise sell for 680 gp.
- **Suggested Item Info Dialog Summary:**
  > Grants Spirit Protection for 301–500 turns, halving damage taken from Poltergeists and Spirit Nagas. Does not stack with the Scarab of Negate Spirit.

---

### 13. Scroll of Undead Protection
- **ID:** `13` | **Category:** Beneficial (Defense) | **Drop Rate:** 4/81 (4.94%) | **DND Store:** 3,400 gp (qty 1) | **Sell Value:** 680 gp
- **Exact Mechanics:**
  - Adds `300 + rnd(200)` (**301–500 turns**) to `timers.undeadPro`.
  - While active:
    1. **Halves melee damage** (`dam >>= 1`) from **Zombies** (`17`), **Wraiths** (`32`), and **Vampires** (`38`).
    2. **Completely blocks special attacks** (level/life drain) from **Wraiths** and **Vampires** in `specialAttack()`.
- **Risks / Caveats / Quirks:**
  - **Does not stack** with the **Cube of Undead Control** (`passives.cubeUndead > 0` — carrying the Cube already gives the exact same protection permanently).
  - Not extended by **Spell Extension (`ID 18`)**.
  - **No HUD badge:** `hud.js` does not currently display a buff pill for `undeadPro`.
- **Strategic Advice:**
  - Very valuable if you lack a Cube of Undead Control when facing Wraiths or Vampires (preventing devastating level/HP drain). If you already carry the Cube, sell for 680 gp.
- **Suggested Item Info Dialog Summary:**
  > Grants Undead Protection for 301–500 turns, halving damage from Zombies, Wraiths, and Vampires and completely blocking Wraith and Vampire drain attacks. Does not stack with the Cube of Undead Control.

---

### 14. Scroll of Stealth
- **ID:** `14` | **Category:** Beneficial (Utility) | **Drop Rate:** 2/81 (2.47%) | **DND Store:** 3,000 gp (qty 2) | **Sell Value:** 600 gp
- **Exact Mechanics:**
  - Adds `250 + rnd(250)` (**251–500 turns**) to `timers.stealth` and shows the `STEALTH` pill on the HUD.
  - In `moveMonsters()`, when `timers.stealth > 0` and `timers.aggravate <= 0`, any monster with `lv.stealth[x][y] === 0` is skipped and will not move or attack.
  - Rogues start the game with 1 copy of this scroll.
- **Risks / Caveats / Quirks:**
  - **Not total immunity:** Monsters that spawn pre-alerted (`lv.stealth = 1`: **Rothes**, **Poltergeists**, and **Vampires**) or any monster you attack (`hitMon` sets `lv.stealth[x][y] = 1`) will still chase and attack you.
  - **Overridden by Aggravate Monsters:** If `timers.aggravate > 0`, Stealth is completely ignored.
  - Not extended by **Spell Extension (`ID 18`)**.
- **Strategic Advice:**
  - Great for sneaking past lethal rooms in the deep Dungeon or Volcano, or slipping through floors while carrying the Potion of Cure Dianthroritis. Avoid hitting sleeping monsters if you want to stay unnoticed.
- **Suggested Item Info Dialog Summary:**
  > Grants Stealth for 251–500 turns, preventing unalerted monsters from noticing or attacking you. Does not fool Rothes, Poltergeists, Vampires, enemies you strike, or monsters while Aggravate is active.

---

### 15. Scroll of Magic Mapping
- **ID:** `15` | **Category:** Beneficial (Mapping) | **Drop Rate:** 2/81 (2.47%) | **DND Store:** 4,000 gp (qty 2) | **Sell Value:** 800 gp
- **Exact Mechanics:**
  - Sets `know[x][y] = 1` for **every tile (`67 × 17`)** on the current floor (`"The entire floor map is revealed!"`).
- **Risks / Caveats / Quirks:**
  - Reveals all walls, rooms, secret/vault layouts, traps, stairs, chests, altars, and floor items—but monsters outside your torchlight radius still remain hidden unless you also have **Expanded Awareness** or the **Orb of Enlightenment**.
- **Strategic Advice:**
  - Best saved for large or dangerous deep floors (e.g., Dungeon 10–15 or Volcano V1–V5) to immediately locate stairs, secret vaults, and loot without wasting mobuls wandering dead ends.
- **Suggested Item Info Dialog Summary:**
  > Reveals the entire 67×17 layout of the current floor, exposing all rooms, stairs, traps, and floor items (monsters outside torchlight still require Awareness to see).

---

### 16. Scroll of Hold Monsters
- **ID:** `16` | **Category:** Beneficial (Control) | **Drop Rate:** 3/81 (3.70%) | **DND Store:** 5,000 gp (qty 2) | **Sell Value:** 1,000 gp
- **Exact Mechanics:**
  - Adds **`+30` turns** to `timers.holdMonst`.
  - While `holdMonst > 0`, `moveMonsters()` returns immediately after moving Spheres of Annihilation—**every monster on the floor is frozen** and cannot move or attack.
- **Risks / Caveats / Quirks:**
  - **Breaks immediately on damage:** Calling `hitMon` (any melee attack or damage spell against any monster) immediately sets `this.timers.holdMonst = 0`, releasing **all** monsters on the floor!
  - **Spheres of Annihilation** (`moveSpheres()`) still move while monsters are held.
  - **Synergy:** `holdMonst` **is** in `EXTEND_KEYS`, so reading a **Scroll of Spell Extension (`ID 18`)** doubles its remaining duration.
  - **No HUD badge:** `hud.js` does not currently display a buff pill for `holdMonst`.
- **Strategic Advice:**
  - Use to escape being cornered, walk safely past lethal packs, or buy time to heal/cast buffs. Do **not** attack any monster until you are ready for the freeze to end.
- **Suggested Item Info Dialog Summary:**
  > Freezes all monsters on the floor for 30 turns (can be doubled with Spell Extension). Warning: dealing damage to any monster immediately breaks the hold for all enemies!

---

### 17. Scroll of Gem Perfection
- **ID:** `17` | **Category:** Beneficial (Economy) | **Drop Rate:** 2/81 (2.47%) | **DND Store:** 10,000 gp (qty 1) | **Sell Value:** 2,000 gp
- **Exact Mechanics:**
  - Iterates over your inventory (`this.iven`) and doubles `it.arg` (`Math.min(2550, it.arg * 2)`) for every gemstone in `GEM_IDS` (**Diamond**, **Ruby**, **Emerald**, **Sapphire**).
  - At the **Bank**, gems appraise at `arg * 100` gp (so a capped `2550` gem sells for **255,000 gp**). At the **Trading Post**, gems only sell for `arg * 20` gp.
- **Risks / Caveats / Quirks:**
  - Does **not** affect **The Eye of Larn** (`OBJ.OLARNEYE`) or non-gem loot.
  - Single-use per scroll, so using it while holding only 1–2 low-value gems wastes its huge multiplier.
- **Strategic Advice:**
  - Hoard your high-value gems (Diamonds and Rubies especially) in your pack or store them until you have multiple gems, then read Gem Perfection before selling them at the **Bank** (never sell gems at the Trading Post!). Even buying the 10,000 gp copy from the DND Store turns a massive profit if you hold >10,000 gp worth of gems.
- **Suggested Item Info Dialog Summary:**
  > Doubles the carat value (up to 2,550) of every Diamond, Ruby, Emerald, and Sapphire in your pack—worth up to 255,000 gp each at the Bank. Does not affect the Eye of Larn.

---

### 18. Scroll of Spell Extension
- **ID:** `18` | **Category:** Beneficial (Buff) | **Drop Rate:** 2/81 (2.47%) | **DND Store:** 5,000 gp (qty 1) | **Sell Value:** 1,000 gp
- **Exact Mechanics:**
  - Doubles (`Math.min(99999, timer * 2)`) every active timer listed in `EXTEND_KEYS`:
    - `protection` (`pro` spell)
    - `dexCount` (`dex` spell)
    - `strCount` (`str` spell)
    - `charm` (`chm` spell)
    - `invis` (`inv` spell)
    - `cancellation` (`can` spell)
    - `hasteSelf` (`has` spell)
    - `globe` (`glo` / Invulnerability spell)
    - `scareMonst` (`sca` spell)
    - `holdMonst` (`hld` spell / Hold Monsters scroll)
    - `timeStop` (`stp` spell — *note: inventory reading is blocked while `timeStop > 0`, so `timeStop` normally cannot be extended from inventory*)
- **Risks / Caveats / Quirks:**
  - **Does NOT extend:**
    - Potion buffs (`hero`, `giantStr`, `fireResist`, `seeInvis`)
    - Other scroll buffs (`awareness`, `stealth`, `spiritPro`, `undeadPro`)
    - Altar protection (`altPro`) or Walk Through Walls (`wtw`)
    - Any curses (`CURSE_KEYS`)
- **Strategic Advice:**
  - Stack your key spell buffs first (`Protection`, `Invulnerability`, `Haste Self`, `Invisibility`, `Cancellation`, `Strength`, `Dexterity`, `Charm`, `Hold Monster`), then read **Spell Extension** to double all of them at once.
- **Suggested Item Info Dialog Summary:**
  > Doubles the remaining duration of active spell buffs (Protection, Haste Self, Invisibility, Invulnerability, Cancellation, Charm, Scare/Hold Monster, STR/DEX). Does not extend potion buffs, Stealth, Awareness, or curses.

---

### 19. Scroll of Identify
- **ID:** `19` | **Category:** Beneficial (Knowledge) | **Drop Rate:** 3/81 (3.70%) | **DND Store:** 3,400 gp (qty 2) | **Sell Value:** 680 gp
- **Exact Mechanics:**
  - Loops over every item in `this.iven` and sets `this.potionKnown[it.arg] = true` for all potions and `this.scrollKnown[it.arg] = true` for all scrolls currently in your pack.
- **Risks / Caveats / Quirks:**
  - Only identifies **scrolls and potions** in your inventory (weapons, armor, rings, and books do not use `scrollKnown`/`potionKnown` and already show their names/bonuses).
  - Does not identify items lying on the floor.
- **Strategic Advice:**
  - Hold onto unidentified scrolls and potions until your pack has several unknown types, then read Identify to learn them all safely at once—avoiding bad potions (Poison, Blindness, Forgetfulness, Sleep) and bad scrolls (Aggravate, Haste Monsters, Monster Healing), while unlocking Trading Post sales for junk items.
- **Suggested Item Info Dialog Summary:**
  > Permanently identifies every potion and scroll currently in your pack, eliminating guesswork and allowing identified items to be sold at the Trading Post.

---

### 20. Scroll of Remove Curse
- **ID:** `20` | **Category:** Beneficial (Cleanse) | **Drop Rate:** 4/81 (4.94%) | **DND Store:** 2,200 gp (qty 3) | **Sell Value:** 440 gp
- **Exact Mechanics:**
  - Sets every active timer in `CURSE_KEYS` (`> 0`) to `1`, so it expires immediately during that turn's end-of-turn `regen()`:
    - `blind` (Blindness)
    - `confuse` (Confusion)
    - `aggravate` (Aggravate Monsters)
    - `hasteMonst` (Haste Monsters)
    - `itching` (Itching — tears off armor/shield)
    - `clumsiness` (Clumsiness — drops wielded weapon)
    - `halfDam` (Sickness / Poison — halves your damage)
- **Risks / Caveats / Quirks:**
  - **Blindness catch-22:** Because `useInventorySlot` blocks reading scrolls while `timers.blind > 0` (and floor prompts hide `"Read Now"`), you **cannot read a Scroll of Remove Curse to cure Blindness** directly—use `Cure Blindness` (`cbl`), a Potion of Instant Healing, or a College course instead.
  - Equipment in ULarn 2000 cannot become "cursed-stuck" to your body, so this scroll solely cleanses active status/curse timers.
- **Strategic Advice:**
  - Keep at least one in your pack as cheap insurance against Itching, Clumsiness, Poison/Sickness, Aggravate Monsters, or Haste Monsters.
- **Suggested Item Info Dialog Summary:**
  > Immediately clears active curses and ailments: Confusion, Sickness (half damage), Itching, Clumsiness, Aggravate Monsters, and Haste Monsters. (Cannot be read while Blind.)

---

### 21. Scroll of Annihilation
- **ID:** `21` | **Category:** Beneficial (Ultra-Rare Nuke) | **Drop Rate:** 1/81 (1.23%) | **DND Store:** Not sold | **Sell Value:** 7,800 gp
- **Exact Mechanics:**
  - Calls `annihilateNearby()`, hitting every monster in the `3 × 3` tiles centered on you (`[px-1..px+1, py-1..py+1]`):
    - **Standard monsters (`monId < MON_ID.DEMONLORD`, i.e., IDs `1..56`, including Platinum/Red Dragons, Spirit Nagas, Water Lords, Gnome Kings):** **Instantly killed** regardless of HP, and grants their full `mon.exp` XP.
    - **Demon Lords, Demon Prince, and God of Hellfire/Lucifer (`monId >= 57`):** Survive, but their **current HP is halved** (`(hp >> 1) + 1`).
- **Risks / Caveats / Quirks:**
  - **No loot/gold drops on kill:** Unlike `hitMon()`, `annihilateNearby()` removes killed monsters directly without calling `dropMonsterLoot()`, `dropGoldNear()`, or dropping `lv.stolen` items! Avoid using it on a **Leprechaun** or **Nymph** that stole your gear/gold, or on a boss whose loot you want.
  - Tied with Life Protection as the rarest scroll in `SCROLL_PROB` (`1/81`, `1.23%`), and has the **highest sell price** of any scroll (**7,800 gp**).
- **Strategic Advice:**
  - Save for desperate multi-threat surrounds or to chunk Demon Lords / Demon Prince / Lucifer in the Volcano (`V1–V5`)—or cash it in at the Trading Post for 7,800 gp if you're already dominating combat.
- **Suggested Item Info Dialog Summary:**
  > Ultra-rare scroll. Instantly obliterates all non-demon-lord monsters in the 3×3 area around you for full XP (warning: no loot or stolen items drop), and halves the current HP of Demon Lords and Lucifer.

---

### 22. Scroll of Pulverization
- **ID:** `22` | **Category:** Beneficial (Attack/Dig Ray) | **Drop Rate:** 3/81 (3.70%) | **DND Store:** 6,100 gp (qty 1) | **Sell Value:** 1,220 gp
- **Exact Mechanics:**
  - Enters 8-way directional aim mode (`pendingDirection = { spellIdx: 22, code: 'pulv', name: 'Pulverization', isScrollRay: true, scrollSlotIdx }`). Pressing `Esc` cancels targeting and restores the scroll to `scrollSlotIdx` (when read from inventory) with **0 turns elapsed**; firing advances **1 turn**.
  - Fires a piercing ray (`fireMissile`) with **starting power `150`**, losing `3 + Math.floor(this.difficulty / 2)` power per tile traveled (up to 200 steps).
  - **Monsters:** Deals up to remaining `power` damage and **pierces through** monsters along the line, subtracting `absorbed` HP from `power`.
  - **Terrain & Fixtures** (the ray stops upon hitting these):
    - **Stone Wall (`OWALL`):** Shatters the wall into floor if `power >= 50 + this.difficulty`, the tile is inside the border (`0 < x < MAXX-1`, `0 < y < MAXY-1`), and **`this.level < VBOTTOM - 2`** (works in Town, Dungeon `1..15`, and Volcano `V1–V2`; **cannot break walls in `V3`, `V4`, or `V5`**).
    - **Closed Door (`OCLOSEDDOOR`):** Blasts door to splinters if `power >= 40`.
    - **Throne (`OTHRONE`):** Shatters throne into `OTHRONE2` if `power > 33`, **spawning a Gnome King** nearby.
    - **Statue (`OSTATUE`):** Crumbles statue into a **Spellbook** of `this.level` if `power > 44` (except on `difficulty > 3`, where `rnd(60) < 30` fails to leave a spellbook).
- **Risks / Caveats / Quirks:**
  - **Reflection hazard:**
    - **Mirrors (`OMIRROR`)** **always reflect** the beam straight back (`dx = -dx, dy = -dy`), which can hit you for up to ~140+ damage (`loseHp(power)`).
    - **Lucifer** (`MON_ID.LUCIFER`) **always reflects** the ray; **Demon Lords & Demon Prince (`>= 57`)** have a **9% chance** (`rnd(100) < 10`) to reflect it back!
  - **Confusion:** Firing while `timers.confuse > 0` fizzles (`"You can't aim while confused!"`) and wastes the scroll.
  - **Floor prompt quirk:** If read directly via `"Read Now"` from the floor (`scrollSlotIdx === undefined`) and cancelled with `Esc`, it cannot be returned to an inventory slot.
- **Strategic Advice:**
  - Excellent for breaking into sealed treasure vaults, cracking Statues for Spellbooks, or piercing a corridor full of monsters. Always check for Mirrors or Demon Lords in the line of fire before shooting!
- **Suggested Item Info Dialog Summary:**
  > Aim a piercing 150-power blast in any direction, damaging a line of enemies and shattering walls (above Volcano V3), closed doors, thrones (angering a Gnome King), or statues (revealing a spellbook). Beware: Mirrors and Lucifer always reflect the beam back at you!

---

### 23. Scroll of Life Protection
- **ID:** `23` | **Category:** Beneficial (Ultra-Rare Extra Life) | **Drop Rate:** 1/81 (1.23%) | **DND Store:** Not sold | **Sell Value:** 6,000 gp
- **Exact Mechanics:**
  - Permanently increments `this.stats.lifeProt` by `+1` (**stackable**, no turn timer).
  - Whenever `die(reason, { saveable = true })` is called while `stats.lifeProt > 0`:
    - Consumes `1` charge (`lifeProt--`).
    - Restores HP to full `stats.hpMax`, keeps you alive, and plays `"LIFE SAVED!"` FX.
  - Saves against combat deaths, traps, bottomless pits/trapdoors, Spheres of Annihilation, cursed fountain sleep, Finger of Death backfire, solid-rock self-teleportation, and reflected spells.
- **Risks / Caveats / Quirks:**
  - **Does NOT save against timeout (`saveable: false`):** Returning Home (or failing to bring the Potion of Cure Dianthroritis Home) after `400` mobuls still ends the run regardless of `lifeProt`.
  - **No HUD badge:** `hud.js` does not currently render a Life Protection charge indicator on the HUD.
  - Tied with Annihilation as the rarest scroll in the game (`1/81`, `1.23%`).
- **Strategic Advice:**
  - Almost always read immediately upon identification—an extra life with full-HP resurrection is priceless in the deep Dungeon and Volcano. Only sell (6,000 gp) if you somehow desperately need gold in Town.
- **Suggested Item Info Dialog Summary:**
  > Ultra-rare scroll. Grants a permanent, stackable Life Protection charge that automatically revives you at full HP upon lethal damage or fatal traps (does not prevent running out of the 400-mobul time limit).

---

## Design Notes for Future Modern In-Game Scroll Feature

When designing the modern **Item Info dialog** feature that explains scrolls to players, the research above highlights several important guidelines and edge cases:

1. **Item Info Dialog UX & Entry Points:**
   - **Pack drawer trigger:** In [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js#L880-L888), make each item's `.inv-label` (30×30 icon + name + tags) a clickable/tappable button with a subtle `ⓘ` cue that opens the **Item Info dialog**. This gives a comfortable mobile tap target while keeping right-side action buttons (`Read` / `Drop`) uncluttered and safe from mis-taps.
   - **Reusable overlay:** Render the dialog in a dedicated overlay layer above both `#side-drawer` and `#modal-backdrop` so the exact same component can also inspect items inside the **DND Store**, **Trading Post**, and **floor pickup prompts** without losing drawer/shop scroll state when closed.
   - **Structured dialog layout:** Display a large item icon, category/risk badges, summary blurb, exact mechanics, live context-aware warnings (e.g., warning if equipped armor or wielded weapon is already `+9`), strategic tips, pack weight (`1 lb`), and Trading Post sell value.
2. **Gate descriptions behind identification (`game.scrollKnown[arg]`):**
   - Only display full mechanical explanations and risk warnings once `scrollKnown[arg]` is `true` (and in the DND Store, where scrolls are already named).
   - For unidentified scrolls (`scrollKnown[arg] === false`), show a clean unknown-scroll dialog explaining how identification works (reading, Scroll of Identify, or buying from the DND Store) rather than spoiling the hidden scroll type.
3. **Surface critical risk warnings prominently:**
   - **Shatter warnings** on `Enchant Armor` and `Enchant Weapon` when equipped/wielded gear is already at `+9` (or would hit `+10` with a 90% destruction chance).
   - **Rule-breaker warnings** on `Hold Monsters` (attacking any monster breaks the hold for all), `Pulverization` (Mirror / Lucifer / Demon reflection + V3–V5 wall immunity), `Annihilation` (no loot/stolen-item drops), and `Time Warp` (75% backward / 25% forward; backward also extends active curses).
   - **Clear Hazard / Curse tags** on `Aggravate Monsters`, `Haste Monsters`, `Monster Healing`, and `Create Monster` so players immediately see why they should sell or discard them instead of reading them by mistake.
4. **HUD visibility gaps discovered during research:**
   - `src/ui/hud.js` currently renders buff/debuff pills for `AWARE`, `STEALTH`, and `AGGRAVATE`, but has **no HUD indicators** for `hasteMonst`, `holdMonst`, `spiritPro`, `undeadPro`, or remaining `stats.lifeProt` charges. Adding pills for those alongside the Item Info dialog would make scroll effects far clearer in combat.
5. **Minor engine quirks to keep in mind if touching scroll UI later:**
   - Floor `"Read Now"` (`game.js` line 1040) currently bypasses the `timeStop` check and omits `scrollSlotIdx` for Pulverization.

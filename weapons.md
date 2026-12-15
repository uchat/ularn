# ULarn 2000 — Complete Weapon Reference (`weapons.md`)

This document catalogs all **14 wieldable weapons** (**7 Standard / Store Weapons** + **6 Unique / Legendary Artifact Weapons** + **1 Wieldable Accessory `Belt of Striking`**) in **ULarn 2000**, verified directly against the game engine ([constants.js](file:///home/chat/repos/ularn/src/engine/constants.js), [game.js](file:///home/chat/repos/ularn/src/engine/game.js), [levelgen.js](file:///home/chat/repos/ularn/src/engine/levelgen.js), [items.js](file:///home/chat/repos/ularn/src/render/tiles/items.js), and [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js)).

Its purpose is to serve as the authoritative design reference for implementing a modern in-game **Item Info dialog** (opened from the Pack drawer and reusable in shops and floor prompts) so players can compare Weapon Class (`WC`), dulling risk, handedness, and hidden passive bonuses before wielding, buying, or enchanting.

---

## General Weapon & Combat Mechanics

- **Equipping (`useInventorySlot(idx, 'wield')`):**
  - Uses `this.wield` (1 slot) and adds `WEAPON_WC[obj] + arg` to `stats.wc` (on top of passive `Ring of Increase Damage`, `Belt of Striking`, and `moreDam`), advancing **1 turn** (`finishTurn()`).
  - **Two-Handed Sword conflict:** `Two-Handed Sword` (`O2SWORD`) **cannot be wielded** while wearing a `Shield` (`OSHIELD`), and vice versa.
  - **Unarmed (`wield === -1`):** Base `WC` from wielded slot is `0` (passive rings/belts/`moreDam` still apply), and unarmed attacks never dull.
- **Exact Melee Combat Formulas (`hitMonster()` & `fullHit()`):**
  - **To-Hit check:**
    - `toHit = mon.ac + stats.level + stats.dex + Math.floor(stats.wc / 4) - toHitOffset - difficulty` (`toHitOffset` = `12` in Classic, `8` in Casual).
    - Hits when `rnd(20) < toHit` OR minimum-hit floor triggers (`rnd(71) < 5` = `5.63%` in Classic; `35%` normal / `25%` Demon Lord in Casual).
    - Every **`+4 WC` adds `+1` to-hit (`+5%` hit chance)** until capped.
  - **Melee Damage (`fullHit`):**
    - `maxDmg = (stats.wc >> 1) + stats.str + stats.strExtra - difficulty - 12 + stats.moreDam` (minimum `1`).
    - Each hit rolls `rnd(maxDmg) + 1` (unless overridden by `Lance of Death`, `Slayer` vs Demons, or `The Vorpal Blade` beheading).
    - Notice **`+2 WC` = `+1` max melee damage** (`wc >> 1`), while `+1 STR` = `+1` max melee damage.
  - **Touch Spell Scaling:** `Sleep` (`sle`) and `Web` (`web`) call `fullHit(hits)`, so higher `WC` boosts their damage too!
- **Weapon Dulling & Disintegration (`DULLABLE_WEAPONS`, [game.js](file:///home/chat/repos/ularn/src/engine/game.js#L2921-L2945)):**
  - Landing a melee hit on a **Rust Monster (`16`)**, **Disenchantress (`41`)**, or **Gelatinous Cube (`27`)** dulls your wielded weapon by **`-1 arg`** per hit:
    - **11 Dullable Weapons (`DULLABLE_WEAPONS`):** `Dagger`, `Spear`, `Flail`, `Battle Axe`, `Longsword`, `Two-Handed Sword`, `Lance of Death`, `Bessman's Flailing Hammer`, `The Vorpal Blade`, `Slayer`, and `Belt of Striking`. These dull below `0` down to `-10`; hitting again at **`arg <= -10` permanently disintegrates the weapon** (and cancels the hit!).
    - **3 Indestructible (Non-Dullable) Weapons:** **`Sunsword` (`OSWORD`)**, **`Sword of Slashing` (`OSWORDofSLASHING`)**, and **`Staff of Power` (`OPSTAFF`)**. Positive `+arg` can still dull down to `+0`, but they **never drop below `+0` and can NEVER disintegrate!**
- **Enchanting, Disenchanting & Curses:**
  - **`Scroll of Enchant Weapon` (`ID 1`):** Adds `+1 WC` (`arg++`). Safe up to **`+9`**; pushing to **`+10`** has a **90% chance** to shatter permanently! Altar enchanting caps safely at `+9`.
  - **Disenchantress (`att = 9`):** Reduces `arg` by up to `3` (floored at `0`) on a random pack item with `arg > 0`.
  - **Clumsiness Curse (`timers.clumsiness > 0`):** **33% chance per turn** (`rnd(100) < 33`) to drop your wielded weapon onto the floor if the tile is empty!
- **Starting Weapons by Class:**
  - **Rogue (`e`), Geek (`f`):** `Dagger +0` (wielded)
  - **Dwarf (`g`):** `Spear +0` (wielded)
  - **Rambo (`h`):** `Lance of Death +0` (wielded, unsellable at Trading Post)
  - **Ogre (`a`), Wizard (`b`), Klingon (`c`), Elf (`d`):** None (unarmed).

---

## Quick Reference Summary Table

| Group | ID | Name | Base WC | Weight | Dullable | Hand / Mode | DND Store Buy (Qty) | Sell (`-1` / `+0` / `+1` / `+3` / `+9`) | Spawn Sources |
|---|---:|---|---:|---:|---|---|---:|---:|---|
| Standard | 31 | `a dagger` | 3 | **1 lb** | Yes (`-10`) | 1H | 20 gp (3) | 2 / 4 / 99 / 418 / 4,673 gp | `NOBJ_TAB` (3 slots, `+1..+5`); Rogue/Geek |
| Standard | 30 | `a spear` | 10 | 8 lbs | Yes (`-10`) | 1H | 200 gp (3) | 20 / 40 / 149 / 516 / 5,412 gp | `NOBJ_TAB` (`lev >= 3`) + `fRoom` (`3.97%`, `1..5`); Dwarf |
| Standard | 59 | `a flail` | 14 | 20 lbs | Yes (`-10`) | 1H | 800 gp (2) | 80 / 160 / 317 / 845 / 7,884 gp | `NOBJ_TAB` (`0..floor(lev/2)`) + `fRoom` (`2.65%`, `0..2`) |
| Standard | 57 | `a battle axe` | 17 | 23 lbs | Yes (`-10`) | 1H | 1,500 gp (2) | 150 / 300 / 513 / 1,230 / 10,782 gp | `fRoom` only (`0.66%`/floor, `0..2`) |
| Standard | 58 | `a longsword` | 22 | 20 lbs | Yes (`-10`) | 1H | 4,500 gp (2) | 450 / 900 / 1,353 / 2,877 / 23,188 gp | `NOBJ_TAB` (`lev > 6`) + `fRoom` (`2.65%`, `0..2`) |
| Standard | 29 | `a two-handed sword` | 26 | 23 lbs | Yes (`-10`) | **2H (no Shield)** | 10,000 gp (2) | 1,000 / 2,000 / 2,893 / 5,895 / 45,911 gp | `NOBJ_TAB` (`lev > 4`) + `fRoom` (`lev >= 4`, `2.65%`, `1..6`) |
| Standard | 28 | `a sunsword` | **32** | 20 lbs | **No (min 0)** | 1H | 50,000 gp (1) | 5,000 / 10,000 / 14,093 / 27,847 / 211,198 gp | `fRoom` (`lev >= 4`, `1.32%`, `0..5`) + DND Store |
| Unique | 65 | `a Lance of Death` | 20 | 15 lbs | Yes (`-10`) | 1H (10k/300 dmg) | 200,000 gp (1) | 20,000 / 40,000 / 56,093 / 110,167 / 593,525 gp | Rambo starter / DND Store |
| Unique | 26 | `a Sword of Slashing` | 30 | 15 lbs | **No (min 0)** | 1H (+Pack `+5 DEX`) | Not sold | 2,000 / 4,000 / 5,693 / 11,383 / 87,232 gp | Unique (`5.83%`/floor) |
| Unique | 27 | `Bessman's Flailing Hammer` | **35** | 30 lbs | Yes (`-10`) | 1H (+Pack `+10 STR/DEX, -10 INT`) | Not sold | 7,500 / 15,000 / 21,093 / 41,567 / 314,503 gp | Unique (`5.83%`/floor) |
| Unique | 90 | `the Vorpal Blade` | 22 | **1 lb** | Yes (`-10`) | 1H (`5%` behead) | Not sold | 8,000 / 16,000 / 22,493 / 44,311 / 335,167 gp | Unique (`5.83%`/floor) |
| Unique | 91 | `Slayer` | 30 | 15 lbs | Yes (`-10`) | 1H (+Pack `+10 INT`; 10k vs Demons) | Not sold | 10,000 / 20,000 / 28,093 / 55,287 / 417,809 gp | Unique `D10–V5` (`15–25%`/floor) |
| Unique | 89 | `a Staff of Power` | 10 | 20 lbs | **No (min 0)** | 1H (+Pack `+10 WIS`, 75% block) | Not sold | 9,500 / 19,000 / 26,693 / 52,543 / 397,152 gp | Unique `D8–V5` (`13–25%`/floor) |
| Special | 40 | `a belt of striking` | 7 | 4 lbs | Yes (`-10`) | Pack `+(2×arg+2)` WC + 1H Wield | 2,800 gp (1) | 280 / 560 / 877 / 1,943 / 16,157 gp | `NOBJ_TAB` + `fRoom` (`lev >= 4`, `1.32%`, `0..6`) + DND |

---

## Detailed Weapon Encyclopedia (`1`–`14`)

### 1. Dagger
- **OBJ ID:** `31` (`OBJ.ODAGGER`) | **Base WC:** `3` | **Weight:** `1 lb` *(quirk)* | **Dullable:** Yes (`-10`) | **Hand:** 1H | **DND Store:** `20 gp` (qty 3) | **Sell (`+0`):** `4 gp` (base 2) | **Starter:** Rogue, Geek
- **Exact Mechanics:**
  - Grants `3 + arg` WC when wielded.
  - In `NOBJ_TAB` (3 slots), rolls `newDagger()` (`NDGG`: `0..5`) and **discards `arg === 0`**, so dungeon daggers always drop at `+1` to `+5` (`4–8 WC`).
- **Risks / Caveats / Quirks:**
  - Lowest WC weapon in the game (`3 WC`), and dulls down to `-10` (disintegrating).
  - Omitted from `packWeight()`'s heavy-item switch, so it weighs only **`1 lb`**.
- **Strategic Advice:**
  - Better than bare fists (`+3 WC`) at Level 1, and a `+4` or `+5` dungeon dagger (`7–8 WC`, `1 lb`) is decent early backup vs. Rust Monsters—otherwise upgrade quickly.
- **Suggested Item Info Dialog Summary:**
  > Light starter blade (3 WC + enchant, 1 lb). Can dull and shatter at -10 against rust/dull monsters.

---

### 2. Spear
- **OBJ ID:** `30` (`OBJ.OSPEAR`) | **Base WC:** `10` | **Weight:** `8 lbs` | **Dullable:** Yes (`-10`) | **Hand:** 1H | **DND Store:** `200 gp` (qty 3) | **Sell (`+0`):** `40 gp` (base 20) | **Starter:** Dwarf
- **Exact Mechanics:**
  - Grants `10 + arg` WC when wielded.
  - `NOBJ_TAB` rolls `rund(Math.floor(lev / 3) + 1)` (only dropping when `arg > 0`, i.e., `lev >= 3`), while `fRoom` spawns it on `6/151` (**3.97%**) of floors at **`arg = rnd(5)` (`+1` to `+5`, i.e., `11–15 WC`)**!
- **Risks / Caveats / Quirks:**
  - Dullable (`DULLABLE_WEAPONS`).
- **Strategic Advice:**
  - Great `200 gp` starter weapon for unarmed classes (Ogre, Klingon, Elf), and `+3` to `+5` `fRoom` Spears (`13–15 WC` at `8 lbs`) outperform store Flails early on.
- **Suggested Item Info Dialog Summary:**
  > Light 1-handed weapon (10 WC + enchant, 8 lbs). Can dull and shatter at -10 against rust/dull monsters.

---

### 3. Flail
- **OBJ ID:** `59` (`OBJ.OFLAIL`) | **Base WC:** `14` | **Weight:** `20 lbs` | **Dullable:** Yes (`-10`) | **Hand:** 1H | **DND Store:** `800 gp` (qty 2) | **Sell (`+0`):** `160 gp` (base 80) | **Spawns:** `NOBJ_TAB` (`0..floor(lev/2)`) + `fRoom` (`2.65%`, `0..2`)
- **Exact Mechanics:**
  - Grants `14 + arg` WC when wielded.
- **Risks / Caveats / Quirks:**
  - Weighs `20 lbs` and is dullable (`DULLABLE_WEAPONS`).
- **Strategic Advice:**
  - Solid early-to-mid-game step up (`800 gp` for `14 WC`), though a `Battle Axe` (`1,500 gp`, `17 WC`) or `Ring of Strength +1` (`850 gp`, `+2` fullHit damage) competes closely.
- **Suggested Item Info Dialog Summary:**
  > Mid-tier 1-handed weapon (14 WC + enchant, 20 lbs). Can dull and shatter at -10 against rust/dull monsters.

---

### 4. Battle Axe
- **OBJ ID:** `57` (`OBJ.OBATTLEAXE`) | **Base WC:** `17` | **Weight:** `23 lbs` | **Dullable:** Yes (`-10`) | **Hand:** 1H | **DND Store:** `1,500 gp` (qty 2) | **Sell (`+0`):** `300 gp` (base 150) | **Spawns:** `fRoom` only (`0.66%`/floor, `0..2`)
- **Exact Mechanics:**
  - Grants `17 + arg` WC when wielded.
- **Risks / Caveats / Quirks:**
  - Never appears in `NOBJ_TAB`—rare on the floor (`1/151` per level via `fRoom`), heavy (`23 lbs`), and dullable.
- **Strategic Advice:**
  - Affordable mid-game 1-handed upgrade (`1,500 gp`) that still lets you wear a Shield, before jumping to Longsword (`4,500 gp`) or Sunsword (`50,000 gp`).
- **Suggested Item Info Dialog Summary:**
  > Heavy 1-handed axe (17 WC + enchant, 23 lbs). Compatible with a Shield; can dull and shatter at -10.

---

### 5. Longsword
- **OBJ ID:** `58` (`OBJ.OLONGSWORD`) | **Base WC:** `22` | **Weight:** `20 lbs` | **Dullable:** Yes (`-10`) | **Hand:** 1H | **DND Store:** `4,500 gp` (qty 2) | **Sell (`+0`):** `900 gp` (base 450) | **Spawns:** `NOBJ_TAB` (`lev > 6`, `NSW`) + `fRoom` (`2.65%`, `0..2`)
- **Exact Mechanics:**
  - Grants `22 + arg` WC when wielded.
  - In `NOBJ_TAB` (`lev > 6`), rolls `newSword(difficulty)` (`0..4` on difficulty `0`, always `0` on difficulty `> 0`).
- **Risks / Caveats / Quirks:**
  - Dullable (`DULLABLE_WEAPONS`).
- **Strategic Advice:**
  - Workhorse mid-game 1-handed sword (`22 WC`, pairs with Shield) until you acquire a `Sunsword` or unique artifact sword.
- **Suggested Item Info Dialog Summary:**
  > Reliable 1-handed sword (22 WC + enchant, 20 lbs). Compatible with a Shield; can dull and shatter at -10.

---

### 6. Two-Handed Sword
- **OBJ ID:** `29` (`OBJ.O2SWORD`) | **Base WC:** `26` | **Weight:** `23 lbs` | **Dullable:** Yes (`-10`) | **Hand:** **2H (Blocks Shield!)** | **DND Store:** `10,000 gp` (qty 2) | **Sell (`+0`):** `2,000 gp` (base 1,000) | **Spawns:** `NOBJ_TAB` (`lev > 4`) + `fRoom` (`lev >= 4`, `2.65%`, `1..6`)
- **Exact Mechanics:**
  - Grants `26 + arg` WC when wielded.
  - Deep `fRoom` spawns (`lev >= 4`, when `difficulty < 3 || rnd(4) === 3`) roll **`rnd(6)` (`+1` to `+6`, i.e., `27–32 WC`)**!
- **Risks / Caveats / Quirks:**
  - **Blocks Shield:** Cannot be wielded while wearing a Shield (`OSHIELD`), costing you `2+ AC` and your shield's rust-absorption buffer!
  - Dullable (`DULLABLE_WEAPONS`).
- **Strategic Advice:**
  - Only worth using if you find a heavily enchanted `+4` to `+6` floor copy (`30–32 WC`) or don't have a Shield; buying it for `10,000 gp` is usually outperformed by `Longsword` (`4,500 gp`) + `Shield` (`1,500 gp`) or saving for `Sunsword` / `Ring of Extra Regeneration`.
- **Suggested Item Info Dialog Summary:**
  > Heavy two-handed blade (26 WC + enchant, 23 lbs). Cannot be wielded while wearing a Shield; can dull and shatter at -10.

---

### 7. Sunsword
- **OBJ ID:** `28` (`OBJ.OSWORD`) | **Base WC:** **`32`** | **Weight:** `20 lbs` | **Dullable:** **No (Indestructible below +0)** | **Hand:** 1H | **DND Store:** `50,000 gp` (qty 1) | **Sell (`+0`):** `10,000 gp` (base 5,000) | **Spawns:** `fRoom` (`lev >= 4`, `1.32%`, `0..5`) + DND Store
- **Exact Mechanics:**
  - Grants **`32 + arg` WC** (second highest base WC in the game after `Bessman's Flailing Hammer`!) while remaining **1-handed** (Shield-compatible).
  - **Indestructible below `+0`:** Excluded from `DULLABLE_WEAPONS`, so Rust Monsters, Disenchantresses, and Gelatinous Cubes can reduce positive `+arg` down to `+0`, but **never below `+0` and can NEVER shatter it**.
- **Risks / Caveats / Quirks:**
  - Expensive in the DND Store (`50,000 gp`), though deep `fRoom` spawns (`lev >= 4`, `2/151` per floor) can drop it up to `+5` (`37 WC`) for free!
- **Strategic Advice:**
  - The best non-unique weapon in the game—safely enchantable up to `+9` (`41 WC`), Shield-compatible, and completely safe to swing at Rust Monsters and Cubes.
- **Suggested Item Info Dialog Summary:**
  > Endgame 1-handed sword (32 WC + enchant, 20 lbs) compatible with a Shield. Cannot dull below +0 or disintegrate!

---

### 8. Lance of Death
- **OBJ ID:** `65` (`OBJ.OLANCE`) | **Base WC:** `20` | **Weight:** `15 lbs` | **Dullable:** Yes (`-10`) | **Hand:** 1H | **DND Store:** `200,000 gp` (qty 1) | **Sell (`+0`):** `40,000 gp` *(Rambo cannot sell)* | **Starter:** Rambo
- **Exact Mechanics:**
  - Grants `20 + arg` WC and sets `passives.lanceDeath = true` when wielded.
  - Deals **`10,000` damage per melee hit** (`fullHit`) to all non-demon-lord monsters (`monId < 57`), 1-shotting everything up through Platinum Dragons—but drops to **`300` damage per hit** against Demon Lords, Demon Prince, and Lucifer (`monId >= 57`).
  - *Cross-reference:* See [artifacts.md](file:///home/chat/repos/ularn/artifacts.md#17-lance-of-death).
- **Risks / Caveats / Quirks:**
  - Must still pass `hitMonster()`'s `toHit` check (`20 WC` alone won't carry `3 DEX` Rambo without raising `DEX` / `level`). Dullable (`-10`), and Rambo cannot sell his starting copy.
- **Strategic Advice:**
  - Unmatched for clearing non-demon monsters on Dungeon `1..15`, then swap to `Slayer` for Demon Lords and Lucifer.
- **Suggested Item Info Dialog Summary:**
  > Legendary 1-handed lance (20 WC + enchant, 15 lbs, can dull). Deals 10,000 damage per hit to standard foes, but caps at 300 damage vs. Demon Lords and Lucifer.

---

### 9. Sword of Slashing
- **OBJ ID:** `26` (`OBJ.OSWORDofSLASHING`) | **Base WC:** `30` | **Weight:** `15 lbs` | **Dullable:** **No (min 0)** | **Hand:** 1H (+Pack `+5 DEX`) | **Spawns:** Unique (`5.83%`/floor) | **Sell (`+0`):** `4,000 gp`
- **Exact Mechanics:**
  - Grants `30 + arg` WC when wielded, **cannot dull below `+0` or disintegrate**, and passively grants **`+5 DEX`** simply by sitting in your pack!
  - *Cross-reference:* See [artifacts.md](file:///home/chat/repos/ularn/artifacts.md#11-sword-of-slashing).
- **Risks / Caveats / Quirks:**
  - Carrying it solely as a passive `+5 DEX` stat-stick costs `15 lbs` pack weight.
- **Strategic Advice:**
  - Premier all-around 1-handed weapon (`30 WC` + `+5 DEX` + indestructible).
- **Suggested Item Info Dialog Summary:**
  > Unique indestructible 1-handed sword (30 WC + enchant, 15 lbs). Passively grants +5 DEX in your pack and never dulls below +0.

---

### 10. Bessman's Flailing Hammer
- **OBJ ID:** `27` (`OBJ.OHAMMER`) | **Base WC:** **`35`** | **Weight:** `30 lbs` | **Dullable:** Yes (`-10`) | **Hand:** 1H (+Pack `+10 STR, +10 DEX, -10 INT`) | **Spawns:** Unique (`5.83%`/floor) | **Sell (`+0`):** `15,000 gp`
- **Exact Mechanics:**
  - Grants **`35 + arg` WC** (highest base WC in ULarn) when wielded, and passively grants **`+10 STR` (`strExtra`) and `+10 DEX`** in your pack at the cost of **`-10 INT`** (restored on drop).
  - *Cross-reference:* See [artifacts.md](file:///home/chat/repos/ularn/artifacts.md#12-bessmans-flailing-hammer).
- **Risks / Caveats / Quirks:**
  - The `-10 INT` penalty cripples spellcasting while in your pack; it is `30 lbs` and **dullable** down to `-10`.
- **Strategic Advice:**
  - Godlike for non-caster melee fighters; spellcasters should sell it for `15,000 gp`.
- **Suggested Item Info Dialog Summary:**
  > Unique hammer with the highest base WC (35 + enchant, 30 lbs, can dull). Passively grants +10 STR and +10 DEX in pack, but imposes -10 INT until dropped!

---

### 11. The Vorpal Blade
- **OBJ ID:** `90` (`OBJ.OVORPAL`) | **Base WC:** `22` | **Weight:** `1 lb` *(quirk)* | **Dullable:** Yes (`-10`) | **Hand:** 1H (`5%` behead) | **Spawns:** Unique (`5.83%`/floor) | **Sell (`+0`):** `16,000 gp`
- **Exact Mechanics:**
  - Grants `22 + arg` WC when wielded, plus a **5% (`1/20`) chance per melee hit** to instantly behead (1-shot) standard headed monsters (including Dragons!).
  - *Cross-reference:* See [artifacts.md](file:///home/chat/repos/ularn/artifacts.md#13-the-vorpal-blade).
- **Risks / Caveats / Quirks:**
  - Demon Lords, Demon Prince, Lucifer, Water Lord, Spirit Naga, and headless monsters are immune to beheading; weapon is **dullable** (`-10`), and weighs only `1 lb`.
- **Strategic Advice:**
  - Great lightweight dragon-killer, or worth `16,000 gp` at the Trading Post.
- **Suggested Item Info Dialog Summary:**
  > Unique 1-lb blade (22 WC + enchant, can dull). 5% chance per hit to instantly behead non-boss headed foes; Demon Lords, Lucifer, and headless monsters are immune.

---

### 12. Slayer
- **OBJ ID:** `91` (`OBJ.OSLAYER`) | **Base WC:** `30` | **Weight:** `15 lbs` | **Dullable:** Yes (`-10`) | **Hand:** 1H (+Pack `+10 INT`) | **Spawns:** `D10–V5` (`15%–25%`/floor) | **Sell (`+0`):** `20,000 gp`
- **Exact Mechanics:**
  - Passively grants **`+10 INT`** in pack. When wielded (`30 + arg` WC) against **Demon Lords, Demon Prince, or Lucifer (`monId >= 57`)**, deals **`10,000` dmg/hit** and cuts incoming physical demon damage by **10%–50%**.
  - *Cross-reference:* See [artifacts.md](file:///home/chat/repos/ularn/artifacts.md#14-slayer).
- **Risks / Caveats / Quirks:**
  - **Dullable (`DULLABLE_WEAPONS`):** Protect it from Rust Monsters, Disenchantresses, and Gelatinous Cubes, and keep `DEX` high so hits land against negative-AC demon bosses.
- **Strategic Advice:**
  - Must-wield endgame weapon for Volcano `V1–V5` and Demon Lords.
- **Suggested Item Info Dialog Summary:**
  > Unique anti-demon sword (30 WC + enchant, 15 lbs, can dull). Passively grants +10 INT in pack; when wielded, deals 10,000 damage/hit to Demon Lords & Lucifer and reduces their damage by 10%–50%.

---

### 13. Staff of Power
- **OBJ ID:** `89` (`OBJ.OPSTAFF`) | **Base WC:** `10` | **Weight:** `20 lbs` | **Dullable:** **No (min 0)** | **Hand:** 1H (+Pack `+10 WIS`, 75% block) | **Spawns:** `D8–V5` (`13%–25%`/floor) | **Sell (`+0`):** `19,000 gp`
- **Exact Mechanics:**
  - Grants `10 + arg` WC when wielded (non-dullable), and **passively in pack** grants **`+10 WIS`** plus a **75% chance** to block special attacks from Wraiths, Vampires, Demon Lords, and the Demon Prince (not Lucifer).
  - *Cross-reference:* See [artifacts.md](file:///home/chat/repos/ularn/artifacts.md#15-staff-of-power).
- **Risks / Caveats / Quirks:**
  - Weak melee WC (`10`) and heavy (`20 lbs`)—almost never worth wielding over real weapons since its best effects work passively in the pack.
- **Strategic Advice:**
  - Leave it unwielded in your pack for `+10 WIS` and 75% demon/undead special-attack immunity while wielding `Slayer` or `Sunsword`.
- **Suggested Item Info Dialog Summary:**
  > Unique indestructible staff (10 WC + enchant, 20 lbs). Its best powers work passively in your pack: +10 WIS and a 75% chance to block Wraith, Vampire, and Demon Lord special attacks.

---

### 14. Belt of Striking *(Wieldable Accessory)*
- **OBJ ID:** `40` (`OBJ.OBELT`) | **Base WC:** `7` *(wielded)* + **`+(2×arg + 2)`** *(passive in pack)* | **Weight:** `4 lbs` | **Dullable:** Yes (`-10` if wielded) | **DND Store:** `2,800 gp` (qty 1) | **Sell (`+0`):** `560 gp` | **Spawns:** `NOBJ_TAB` + `fRoom` (`lev >= 4`, `1.32%`, `0..6`)
- **Exact Mechanics:**
  - **Passive in pack:** Adds **`(arg * 2) + 2` WC** automatically (`+2` at `+0`, `+4` at `+1`, up to `+20` at `+9`!), stacking across multiple belts.
  - **Wielded (`hud.js` shows `Wield`):** Adds `7 + arg` WC on top of the passive bonus, allowing you to enchant it with `Scroll of Enchant Weapon` (`+2` passive WC per `+1`!).
  - *Cross-reference:* See [artifacts.md](file:///home/chat/repos/ularn/artifacts.md#19-belt-of-striking).
- **Risks / Caveats / Quirks:**
  - **Dullable when wielded:** Only wield it momentarily to read `Scroll of Enchant Weapon`; fighting with it wielded exposes it to dulling/disintegration at `-10`.
- **Strategic Advice:**
  - Keep unwielded in your pack as a lightweight (`4 lbs`) passive WC booster alongside your main weapon!
- **Suggested Item Info Dialog Summary:**
  > Passive WC booster (+2 WC at +0, +2 more per enchant) simply by carrying it! Can also be wielded (7 WC) or enchanted, though fighting with it wielded risks dulling.

---

## Design Notes for Future Modern In-Game Weapon Feature

When building the **Item Info dialog** for weapons, this research highlights six key UX improvements:

1. **Item Info Dialog UX & Entry Points:**
   - **Pack drawer trigger:** Make each item's `.inv-label` (30×30 icon + name + tags) in [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js#L880-L888) a clickable/tappable button with a subtle `ⓘ` cue that opens the **Item Info dialog**, keeping `Wield` / `Unwield` and `Drop` cleanly separated on the right.
   - **Reusable overlay:** Render above `#side-drawer` and `#modal-backdrop` so players can inspect weapons in the **Pack**, **DND Store** (before spending `50,000 gp` on Sunsword or `200,000 gp` on Lance of Death), **Trading Post**, and **floor pickup prompts**.
2. **Show Effective WC + Live Comparison vs. Currently Wielded Weapon:**
   - Display `Effective WC: base + arg` alongside a live delta vs. the currently wielded weapon (e.g., `"+8 WC (+4 max dmg, +2 accuracy), -3 lbs vs. Battle Axe"`), making upgrades immediately intuitive.
3. **Clear Dulling & Handedness Badges:**
   - Tag `Sunsword`, `Sword of Slashing`, and `Staff of Power` as **`Indestructible (Min +0)`**, and tag all 11 `DULLABLE_WEAPONS` as **`Can Dull / Shatter at -10`**.
   - Tag `Two-Handed Sword` clearly as **`2-Handed (Blocks Shield)`**, and show a live conflict warning when a Shield is worn.
4. **Clarify Hybrid Pack-Passive Weapons & `Belt of Striking`:**
   - Explicitly show passive pack bonuses on `Sword of Slashing` (`+5 DEX`), `Bessman's Flailing Hammer` (`+10 STR/+10 DEX/-10 INT`), `Slayer` (`+10 INT`), `Staff of Power` (`+10 WIS` + `75%` block), and `Belt of Striking` (`+(2×arg+2)` WC) so players don't mistakenly think they must wield `Staff of Power` or `Belt of Striking` to benefit!
5. **Enchant & Special-Kill Clarifications:**
   - Warn on `+9` wielded weapons that `Scroll of Enchant Weapon` carries a 90% shatter risk at `+10`.
   - Note boss limits (`Lance of Death` dropping to `300` vs Demons, `Vorpal Blade` unable to behead bosses/headless monsters).
6. **Visual differentiation opportunity:**
   - In [items.js](file:///home/chat/repos/ularn/src/render/tiles/items.js#L641-L645), `Dagger`, `Spear`, `Flail`, `Battle Axe`, `Longsword`, and `Two-Handed Sword` all share `drawRegularWeapon`, while `Sunsword` and the 5 unique artifact weapons all share `drawPowerfulWeapon`. Distinct silhouettes (especially axes, spears, flails, hammers, and staves) would pair well with the Item Info dialog.

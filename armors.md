# ULarn 2000 — Complete Armor & Shield Reference (`armors.md`)

This document catalogs all **10 defensive gear items** (**9 Body Armors** in `ARMOR_IDS` + **1 Shield** `OBJ.OSHIELD`) in **ULarn 2000**, verified directly against the game engine ([constants.js](file:///home/chat/repos/ularn/src/engine/constants.js), [game.js](file:///home/chat/repos/ularn/src/engine/game.js), [levelgen.js](file:///home/chat/repos/ularn/src/engine/levelgen.js), [items.js](file:///home/chat/repos/ularn/src/render/tiles/items.js), and [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js)).

Its purpose is to serve as the authoritative design reference for implementing a modern in-game **Item Info dialog** (opened from the Pack drawer and reusable in shops and floor prompts) so players can compare AC, weight, rust vulnerability, and slot conflicts before equipping or buying gear.

---

## General Armor & Defense Mechanics

- **Equipment slots & equipping (`useInventorySlot(idx, 'wear')`):**
  - **Body Armor (`ARMOR_IDS`, 9 types):** Uses `this.wear` (1 slot) and adds `ARMOR_AC[obj] + arg` to `stats.ac`.
  - **Shield (`OBJ.OSHIELD`):** Uses `this.shield` (1 separate slot) and adds `2 + arg` to `stats.ac`.
  - Putting on or taking off armor or a shield advances **1 turn** (`finishTurn()`).
  - **Two-Handed Sword conflict:** You **cannot** equip a Shield while wielding a **Two-Handed Sword (`O2SWORD`)**, and you cannot wield a Two-Handed Sword while wearing a Shield.
- **How AC (`stats.ac`) protects you (`hitPlayer()` & `specialAttack()`):**
  1. **Direct damage reduction:** Subtracts `s.ac` from monster melee hits (`Math.max(0, dam - s.ac)`), barbed tail (`rnd(25) - s.ac`), psionics (`rnd(15) + 30 - s.ac`), and bite attacks (`rnd(10)+5 - s.ac` / `rnd(15)+10 - s.ac`).
  2. **Melee dodge check:** Monsters hit when `dam + bias > s.ac` (or `rnd(Math.max(1, s.ac)) === 1`), where `bias = difficulty + 1`.
  3. **Special-attack avoidance:** Monsters trigger special attacks (rust, poison, drain, theft, etc.) when `dam + bias + 8 > s.ac` (or `rnd(Math.max(1, s.ac)) === 1`).
- **Rust Mechanics (`RUST_ARMOR`, `specialAttack` case `1`):**
  - **Shield rusts FIRST:** Whenever a Rust Monster (or Spirit Naga rolling rust) lands a rust attack, if you wear a Shield with `arg > -1`, your **Shield** loses `-1` (`down to -1`, leaving `1 AC`) before your body armor is touched!
  - **3 Rust-Immune Armors:** `Leather Armor`, `Stainless Plate Armor`, and `Elven Chain` **never rust**.
  - **6 Rustable Body Armors:** `Studded Leather` (floor `-2`), `Ring Mail` (`-4`), `Chain Mail` (`-5`), `Splint Mail` (`-6`), `Plate Mail` (`-8`), and `Plate Armor` (`-9`). Notice every rustable armor and shield bottoms out at exactly **`+1` effective AC** (never `0` or negative).
- **Enchanting, Disenchanting & Curses:**
  - **`Scroll of Enchant Armor` (`ID 0`):** Adds `+1 AC`. If both body armor and a shield are worn, picks Shield **49%** / Armor **51%** (`rnd(100) < 50`). Safe up to **`+9`**; pushing to **`+10`** has a **90% chance** to crumble to dust!
  - **Holy Altar enchantment (`enchantArmor(true)`):** Safe! Caps at `+9` without destroying the item.
  - **Disenchantress (`att = 9`):** Reduces `arg` by up to `3` (floored at `0`) on a random pack item with `arg > 0`.
  - **Itching Curse (`timers.itching > 0`):** **50% chance per turn** (`rnd(100) < 50`) to tear off both your worn armor (`wear = -1`) and shield (`shield = -1`)!
- **Weight Impact (`packWeight()`):**
  - Heavy armors (`Plate Mail` 35 lbs, `Plate Armor` 40 lbs, `Stainless Plate Armor` 40 lbs) increase **pit-trap fall chance** (`rnd(70) > 9 * dex - packWeight()`) and **Volcano shaft slip risk** (`> 45 + 3*(str+strExtra)` down; `> 40 + 5*(dex+str+strExtra)` up).
- **Starting Armors by Class:**
  - **Klingon (`c`):** `Studded Leather Armor +0` (worn)
  - **Elf (`d`), Rogue (`e`), Geek (`f`):** `Leather Armor +0` (worn)
  - **Ogre (`a`), Wizard (`b`), Dwarf (`g`), Rambo (`h`):** None (unarmored).
- **Economy & Spawns:**
  - **DND Store-Exclusive Armors:** `Plate Armor` (`9,000 gp`) and `Stainless Plate Armor` (`26,000 gp`) never spawn in the dungeon.
  - **Unique Dungeon-Only Armor:** `Elven Chain` (`uniqueFirst`, `5.83%`, never sold in DND Store).
  - **Trading Post (`getTradeValue`):** Unrusted (`arg >= 0`) starts at `base * 2`, compounding `arg` times with `Math.floor((14 * (67 + val)) / 10)` up to `500,000 gp`; rusted (`arg < 0`) sells for `base` (`1×`).

---

## Quick Reference Summary Table

| ID | Name | Slot | Base AC | Weight | Rust Floor (Min AC) | DND Store Buy (Qty) | Sell (`-1` / `+0` / `+1` / `+3` / `+9`) | Spawn Sources |
|---:|---|---|---:|---:|---|---:|---:|---|
| 25 | `leather armor` | Body | 2 | 8 lbs | **Immune** (2 AC) | 20 gp (3) | 2 / 4 / 99 / 418 / 4,673 gp | `NOBJ_TAB` (3 slots, `+1..+5` diff 0 / `+1..+3` diff>0); starters |
| 61 | `studded leather armor` | Body | 3 | 15 lbs | `-2` (1 AC) | 100 gp (2) | 10 / 20 / 121 / 462 / 5,000 gp | `NOBJ_TAB` (`lev >= 2`, `1..floor(lev/2)`); `fRoom` bug (`0%`); Klingon |
| 60 | `ring mail` | Body | 5 | 20 lbs | `-4` (1 AC) | 400 gp (2) | 40 / 80 / 205 / 625 / 6,230 gp | `NOBJ_TAB` (`0..floor(lev/2)`) + `fRoom` (`0.66%`/floor, `+0`) |
| 24 | `chain mail` | Body | 6 | 23 lbs | `-5` (1 AC) | 850 gp (2) | 85 / 170 / 331 / 873 / 8,101 gp | `NOBJ_TAB` (`NCH`: `0..5`) |
| 62 | `splint mail` | Body | 7 | 26 lbs | `-6` (1 AC) | 2,200 gp (1) | 220 / 440 / 709 / 1,614 / 13,679 gp | `fRoom` only (`1.32%`/floor, `+0`) |
| 23 | `plate mail` | Body | 9 | 35 lbs | `-8` (1 AC) | 4,000 gp (1) | 400 / 800 / 1,213 / 2,602 / 21,116 gp | `NOBJ_TAB` (`lev > 4`) + `fRoom` (`lev >= 4`, `1.99%`/floor, `0..7`) |
| 63 | `plate armor` | Body | 10 | 40 lbs | `-9` (1 AC) | 9,000 gp (1) | 900 / 1,800 / 2,613 / 5,346 / 41,783 gp | **DND Store Only** |
| 64 | `stainless plate armor` | Body | 12 | 40 lbs | **Immune** (12 AC) | 26,000 gp (1) | 2,600 / 5,200 / 7,373 / 14,676 / 112,029 gp | **DND Store Only** |
| 92 | `elven chain` | Body | **15** | 15 lbs | **Immune** (15 AC) | Not sold | 5,000 / 10,000 / 14,093 / 27,847 / 211,198 gp | Unique `uniqueFirst` (`5.83%`, last priority) |
| 68 | `a shield` | Shield | 2 | 7 lbs | `-1` (1 AC) | 1,500 gp (1) | 150 / 300 / 513 / 1,230 / 10,782 gp | `NOBJ_TAB` (`0..floor(lev/3)`) + `fRoom` (`2.65%`/floor, `0..2`) |

---

## Detailed Armor Encyclopedia (`1`–`10`)

### 1. Leather Armor
- **OBJ ID:** `25` (`OBJ.OLEATHER`) | **Slot:** Body (`wear`) | **Base AC:** `2` | **Weight:** `8 lbs` | **Rust:** **Immune** | **DND Store:** `20 gp` (qty 3) | **Sell (`+0`):** `4 gp` (base 2) | **Starter:** Elf, Rogue, Geek
- **Exact Mechanics:**
  - Grants `2 + arg` AC.
  - Not listed in `RUST_ARMOR`, so **Rust Monsters cannot corrode it**.
  - In `NOBJ_TAB` (3 slots), rolls `newLeather(difficulty)` (`NLPTS`: `0..5` on difficulty `0`, `0..3` on difficulty `> 0`) and **discards the drop if `arg === 0`**—meaning dungeon drops are always `+1` to `+5` (`3–7 AC`)!
- **Risks / Caveats / Quirks:**
  - Low base AC (`2`), so even enchanted leather falls behind Plate / Stainless Plate / Elven Chain unless heavily enchanted.
- **Strategic Advice:**
  - Surprisingly useful early backup armor because it weighs only `8 lbs` and never rusts—especially if you find a `+3` to `+5` enchanted copy (`5–7 AC` at `8 lbs`!) in the dungeon.
- **Suggested Item Info Dialog Summary:**
  > Light body armor (2 AC + enchant, 8 lbs). Completely immune to Rust Monsters!

---

### 2. Studded Leather Armor
- **OBJ ID:** `61` (`OBJ.OSTUDLEATHER`) | **Slot:** Body (`wear`) | **Base AC:** `3` | **Weight:** `15 lbs` | **Rust Floor:** `-2` (`1 AC` min) | **DND Store:** `100 gp` (qty 2) | **Sell (`+0`):** `20 gp` (base 10) | **Starter:** Klingon
- **Exact Mechanics:**
  - Grants `3 + arg` AC.
  - Can rust down to `arg = -2` (`1 AC`).
  - In `NOBJ_TAB`, rolls `rund(Math.floor(lev / 2) + 1)` and discards `arg === 0`, so it only drops via `NOBJ_TAB` at `lev >= 2` (`+1` to `+floor(lev/2)`).
- **Risks / Caveats / Quirks:**
  - **Classic `fRoom` bug:** `fRoom(data, 1, OBJ.OSTUDLEATHER, 0)` rolls `rnd(151) < 1`, which is `0%` (never fires).
  - Heavy (`15 lbs`, same weight as `Elven Chain`!) for only `3 AC`, and rustable unlike plain Leather.
- **Strategic Advice:**
  - Acceptable starting armor for Klingon, but not worth buying—save 300 more gold for `Ring Mail` (`5 AC`) or `Chain Mail` (`6 AC`).
- **Suggested Item Info Dialog Summary:**
  > Light-medium body armor (3 AC + enchant, 15 lbs). Can be rusted by Rust Monsters down to -2 (1 AC).

---

### 3. Ring Mail
- **OBJ ID:** `60` (`OBJ.ORING`) | **Slot:** Body (`wear`) | **Base AC:** `5` | **Weight:** `20 lbs` | **Rust Floor:** `-4` (`1 AC` min) | **DND Store:** `400 gp` (qty 2) | **Sell (`+0`):** `80 gp` (base 40) | **Spawns:** `NOBJ_TAB` (`0..floor(lev/2)`) + `fRoom` (`0.66%`/floor, `+0`)
- **Exact Mechanics:**
  - Grants `5 + arg` AC. Can rust down to `arg = -4` (`1 AC`).
- **Risks / Caveats / Quirks:**
  - **Not a magic ring!** Despite having `"ring"` in the name, it is standard `20 lb` metal armor that must be worn in `this.wear` and rusts.
- **Strategic Advice:**
  - Good cheap early AC boost (`400 gp` for `5 AC`) for unarmored starters like Ogre, Dwarf, or Wizard before entering Dungeon `1–3`.
- **Suggested Item Info Dialog Summary:**
  > Metal body armor (5 AC + enchant, 20 lbs)—not a magic ring! Can rust down to -4 (1 AC).

---

### 4. Chain Mail
- **OBJ ID:** `24` (`OBJ.OCHAIN`) | **Slot:** Body (`wear`) | **Base AC:** `6` | **Weight:** `23 lbs` | **Rust Floor:** `-5` (`1 AC` min) | **DND Store:** `850 gp` (qty 2) | **Sell (`+0`):** `170 gp` (base 85) | **Spawns:** `NOBJ_TAB` (`NCH`: `0..5`)
- **Exact Mechanics:**
  - Grants `6 + arg` AC. Can rust down to `arg = -5` (`1 AC`).
  - `NOBJ_TAB` uses `NCH` (`[0,0,0,1,1,1,2,2,3,4,5]`), so dungeon drops frequently come with `+1` to `+5` (`7–11 AC`).
- **Risks / Caveats / Quirks:**
  - Rustable and moderately heavy (`23 lbs`).
- **Strategic Advice:**
  - Solid early-to-mid-game upgrade (`850 gp`), and dungeon `+3` to `+5` Chain Mail (`9–11 AC`) can carry you cleanly until Stainless Plate or Elven Chain.
- **Suggested Item Info Dialog Summary:**
  > Medium metal armor (6 AC + enchant, 23 lbs). Can rust down to -5 (1 AC).

---

### 5. Splint Mail
- **OBJ ID:** `62` (`OBJ.OSPLINT`) | **Slot:** Body (`wear`) | **Base AC:** `7` | **Weight:** `26 lbs` | **Rust Floor:** `-6` (`1 AC` min) | **DND Store:** `2,200 gp` (qty 1) | **Sell (`+0`):** `440 gp` (base 220) | **Spawns:** `fRoom` only (`1.32%`/floor, `+0`)
- **Exact Mechanics:**
  - Grants `7 + arg` AC. Can rust down to `arg = -6` (`1 AC`).
- **Risks / Caveats / Quirks:**
  - Never drops from `NOBJ_TAB`—only spawns via `fRoom` (`2/151` per floor at `+0`) or DND Store (`2,200 gp`).
- **Strategic Advice:**
  - Awkward middle tier in the DND Store: `Ring of Protection +1` (`1,500 gp` for `+2 AC`, `1 lb`, non-rustable) plus `Chain Mail` (`850 gp`) beats buying `Splint Mail` (`2,200 gp`, `26 lbs`).
- **Suggested Item Info Dialog Summary:**
  > Heavy metal armor (7 AC + enchant, 26 lbs). Can rust down to -6 (1 AC).

---

### 6. Plate Mail
- **OBJ ID:** `23` (`OBJ.OPLATE`) | **Slot:** Body (`wear`) | **Base AC:** `9` | **Weight:** `35 lbs` | **Rust Floor:** `-8` (`1 AC` min) | **DND Store:** `4,000 gp` (qty 1) | **Sell (`+0`):** `800 gp` (base 400) | **Spawns:** `NOBJ_TAB` (`lev > 4`, `NPLT`) + `fRoom` (`lev >= 4`, `1.99%`, `0..7`)
- **Exact Mechanics:**
  - Grants `9 + arg` AC. Can rust down to `arg = -8` (`1 AC`).
  - On `difficulty === 0`, `NOBJ_TAB` drops roll `0..5` (`9–14 AC`); on `difficulty > 0`, `NPLT` always gives `+0`. Deep `fRoom` spawns (`lev >= 4`) can roll `0..7` (`9–16 AC`)!
- **Risks / Caveats / Quirks:**
  - Very heavy (`35 lbs`) and still rustable down to `1 AC` if you fight Rust Monsters head-on.
- **Strategic Advice:**
  - Strong mid-game armor—especially `+4` to `+7` floor drops found on levels `4+`—until you can afford `Stainless Plate Armor` or find `Elven Chain`.
- **Suggested Item Info Dialog Summary:**
  > Heavy plate armor (9 AC + enchant, 35 lbs). Can rust down to -8 (1 AC); heavy weight increases pit and Volcano shaft slip risk.

---

### 7. Plate Armor
- **OBJ ID:** `63` (`OBJ.OPLATEARMOR`) | **Slot:** Body (`wear`) | **Base AC:** `10` | **Weight:** `40 lbs` | **Rust Floor:** `-9` (`1 AC` min) | **DND Store:** `9,000 gp` (qty 1) | **Sell (`+0`):** `1,800 gp` (base 900) | **Spawns:** **DND Store Only**
- **Exact Mechanics:**
  - Grants `10 + arg` AC. Can rust down to `arg = -9` (`1 AC`).
- **Risks / Caveats / Quirks:**
  - **DND Store exclusive** (never spawns in the dungeon).
  - Tied for heaviest armor in the game (`40 lbs`) and **still rustable**—paying `9,000 gp` only to have a Rust Monster or Spirit Naga corrode it hurts!
- **Strategic Advice:**
  - Generally poor value compared to saving for **`Stainless Plate Armor`** (`26,000 gp`, `12 AC`, rust-immune) or buying `Plate Mail` (`4,000 gp`) + `Ring of Protection +1` (`1,500 gp`).
- **Suggested Item Info Dialog Summary:**
  > Store-exclusive heavy plate (10 AC + enchant, 40 lbs). Can still rust down to -9 (1 AC)—consider saving for rust-proof Stainless Plate!

---

### 8. Stainless Plate Armor
- **OBJ ID:** `64` (`OBJ.OSSPLATE`) | **Slot:** Body (`wear`) | **Base AC:** `12` | **Weight:** `40 lbs` | **Rust:** **Immune** (12 AC) | **DND Store:** `26,000 gp` (qty 1) | **Sell (`+0`):** `5,200 gp` (base 2,600) | **Spawns:** **DND Store Only**
- **Exact Mechanics:**
  - Grants `12 + arg` AC.
  - **Completely immune to Rust Monsters** (omitted from `RUST_ARMOR`).
- **Risks / Caveats / Quirks:**
  - **DND Store exclusive** (never spawns in the dungeon).
  - Weighs **`40 lbs`**—watch your `packWeight()` when climbing down or up the Volcano shaft or walking over pit traps!
- **Strategic Advice:**
  - The gold-standard guaranteed endgame armor if `Elven Chain` never drops in your run. Worth enchanting safely up to `+9` (`21 AC`).
- **Suggested Item Info Dialog Summary:**
  > Store-exclusive endgame armor (12 AC + enchant, 40 lbs). Completely immune to Rust Monsters! Watch total pack weight near pits and the Volcano shaft.

---

### 9. Elven Chain
- **OBJ ID:** `92` (`OBJ.OELVENCHAIN`) | **Slot:** Body (`wear`) | **Base AC:** **`15`** | **Weight:** `15 lbs` | **Rust:** **Immune** (15 AC) | **DND Store:** Not sold | **Sell (`+0`):** `10,000 gp` (base 5,000) | **Spawns:** Unique `uniqueFirst` (`5.83%`, last priority)
- **Exact Mechanics:**
  - Grants **`15 + arg` AC**—the highest base AC armor in ULarn.
  - **Completely immune to Rust Monsters** and weighs only **`15 lbs`** (`25 lbs` lighter than Stainless Plate!).
- **Risks / Caveats / Quirks:**
  - Unique dungeon drop (last in the `uniqueFirst` priority chain), so it won't appear in every run.
- **Strategic Advice:**
  - Best-in-slot armor by a wide margin. Always wear it and enchant up to `+9` (`24 AC` at `15 lbs`!). (See also [artifacts.md](file:///home/chat/repos/ularn/artifacts.md#16-elven-chain).)
- **Suggested Item Info Dialog Summary:**
  > Unique artifact armor: highest AC in the game (15 AC + enchant), lightweight (15 lbs), and completely immune to Rust Monsters.

---

### 10. Shield
- **OBJ ID:** `68` (`OBJ.OSHIELD`) | **Slot:** Shield (`shield`) | **Base AC:** `2` | **Weight:** `7 lbs` | **Rust Floor:** `-1` (`1 AC` min) | **DND Store:** `1,500 gp` (qty 1) | **Sell (`+0`):** `300 gp` (base 150) | **Spawns:** `NOBJ_TAB` (`0..floor(lev/3)`) + `fRoom` (`2.65%`/floor, `0..2`)
- **Exact Mechanics:**
  - Equips in its **own dedicated `this.shield` slot** alongside body armor, granting **`2 + arg` AC** (so a `+0` shield adds `+2 AC` on top of your armor!).
  - **Rust priority:** In `specialAttack` case `1`, if your worn Shield has `arg > -1`, Rust Monsters corrode the **Shield first** (down to `-1` = `1 AC`) before ever touching your body armor!
- **Risks / Caveats / Quirks:**
  - **Blocked by Two-Handed Sword:** Cannot be worn at the same time as `Two-Handed Sword` (`O2SWORD`).
  - **Enchant Armor split:** When wearing both a Shield and Body Armor, `Scroll of Enchant Armor` (`ID 0`) hits the Shield `49%` of the time—take off the Shield before reading `Enchant Armor` if you want to upgrade body armor (or vice versa).
  - *Engine trivia:* `WEAPON_WC` lists `[OBJ.OSHIELD]: 8`, though `hud.js` only displays `Wear` / `Drop` for shields (cannot be wielded from the UI).
- **Strategic Advice:**
  - A `+0` Shield is essentially a cheap `1,500 gp` `+2 AC` slot that also acts as a rust sponge protecting your main armor—and dungeon drops up to `+2` grant `4 AC` at `7 lbs`.
- **Suggested Item Info Dialog Summary:**
  > Off-hand shield (2 AC + enchant, 7 lbs). Worn alongside body armor, absorbs Rust Monster hits first (down to -1 / 1 AC), and cannot be used with a Two-Handed Sword.

---

## Design Notes for Future Modern In-Game Armor Feature

When building the **Item Info dialog** for armors and shields, this research highlights six actionable UX improvements:

1. **Item Info Dialog UX & Entry Points:**
   - **Pack drawer trigger:** Make each item's `.inv-label` (30×30 icon + name + tags) in [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js#L880-L888) a clickable/tappable button with a subtle `ⓘ` cue that opens the **Item Info dialog**, keeping `Wear` / `Remove` and `Drop` cleanly separated on the right.
   - **Reusable overlay:** Render above `#side-drawer` and `#modal-backdrop` so players can inspect armors in the **Pack**, **DND Store** (before spending `26,000 gp` on Stainless Plate!), **Trading Post**, and **floor pickup prompts**.
2. **Show Effective AC + Live Comparison vs. Equipped Gear:**
   - Display `Effective AC: base + arg` (e.g., `12 AC`) AND a clear comparison delta against the currently worn armor/shield (e.g., `"+3 AC, +12 lbs vs. Ring Mail"`), so players don't have to memorize `ARMOR_AC` values.
3. **Clear Rust-Immunity vs. Rust-Floor Badges:**
   - Tag `Leather Armor`, `Stainless Plate Armor`, and `Elven Chain` as **`Rust-Immune`**, and show **`Can Rust (min 1 AC)`** on all other armors/shields—plus noting that a worn Shield takes Rust hits before body armor.
4. **Surface Weight, Store-Exclusive & Enchant Warnings:**
   - Show weight (`8–40 lbs`) with a subtle warning on `35–40 lb` plate armors near pit/Volcano thresholds.
   - Tag `Plate Armor` and `Stainless Plate Armor` as **`Store Exclusive`**.
   - Show a warning on `Shield` if a `Two-Handed Sword` is currently wielded (explaining why `Wear` is blocked), and warn on `+9` worn armor/shields that another `Scroll of Enchant Armor` risks a 90% shatter!
5. **Visual differentiation opportunity:**
   - In [items.js](file:///home/chat/repos/ularn/src/render/tiles/items.js#L578-L622), `Ring Mail`, `Chain Mail`, `Splint Mail`, `Plate Mail`, and `Plate Armor` all share the exact same slate-gray `#94a3b8` cuirass palette. Differentiating their flat-color trim/palettes (keeping `Leather` brown, `Stainless Plate` bright steel+blue, and `Elven Chain` cyan) would help players tell armors apart at a glance.

# ULarn 2000 — Complete Ring Reference (`rings.md`)

This document catalogs all **8 magic rings (`OBJ` IDs `32`–`39`)** in **ULarn 2000**, verified directly against the game engine ([constants.js](file:///home/chat/repos/ularn/src/engine/constants.js), [game.js](file:///home/chat/repos/ularn/src/engine/game.js), [levelgen.js](file:///home/chat/repos/ularn/src/engine/levelgen.js), [items.js](file:///home/chat/repos/ularn/src/render/tiles/items.js), [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js), and [itemIcon.js](file:///home/chat/repos/ularn/src/ui/itemIcon.js)).

Its purpose is to serve as the authoritative design reference for implementing a modern in-game **Item Info dialog** (opened from the Pack drawer and reusable in shops and floor prompts) so players can understand ULarn's non-obvious ring rules and make better gear and gold decisions.

> **Disambiguation:** **Ring Mail (`OBJ.ORING = 60`)** is body armor (`20 lbs`, base AC `5`, rustable down to `-4`), **not** a magic ring.

---

## General Ring Mechanics

- **Total magic rings:** 8 types (`OBJ.ORINGOFEXTRA = 32` through `OBJ.ODAMRING = 39`).
- **Always identified:** Unlike scrolls and potions, rings have no hidden identification table—their exact name and `+arg` bonus appear immediately on the floor, in the DND Store, and in your pack (`itemLabel`).
- **Passive carry — no finger limit & unlimited stacking:**
  - Rings do **not** need to be worn or wielded; they take effect automatically simply by sitting in your inventory (`this.iven`).
  - There is **no 2-ring limit**—you can carry as many rings as your inventory slots allow (`inventoryLimit = Math.min(26, 15 + Math.floor(level / 2))`, up to 26 slots), and **all bonuses stack additively** across both identical and different rings.
  - Every ring weighs only **1 lb** in `packWeight()` (default `k += 1`), making rings the most weight-efficient stat items in the game.
- **The hidden `+1` bonus offset (major UX confusion point):**
  - Every ring's mechanical bonus uses **`arg + 1`**, while `itemLabel(obj, arg)` hides `+0` whenever `arg === 0`.
  - For example:
    - An unlabeled `"a ring of extra regeneration"` (`arg = 0`) grants **`+5` HP per regen tick** (`5 * (0 + 1)`).
    - `"a ring of protection +1"` (`arg = 1`, as sold in the DND Store) grants **`+2 AC`** (`1 + 1`).
    - Even if disenchanted down to `arg = 0`, a ring still retains its full `+1` base bonus (`+5` for Extra Regeneration).
- **Two engine application paths:**
  1. **Recalculated passive rings (`recalc()`):** `Ring of Protection`, `Ring of Increase Damage`, `Ring of Regeneration`, `Ring of Extra Regeneration`, and `Energy Ring` are summed fresh from `this.iven` on every `recalc()`.
  2. **Pickup-applied stat rings (`applyPickupEffects` / `removeItemEffects` / `adjustStatRing`):** `Ring of Dexterity`, `Ring of Strength`, and `Ring of Cleverness` add `+(arg + 1)` when added to inventory, subtract `-(arg + 1)` when removed (clamping `dex` and `int` to `>= 3`), and adjust incrementally via `adjustStatRing(obj, delta)` when enchanted, dulled, or disenchanted.
- **Threats, enchanting & economy:**
  - **Nymph theft (`specialAttack` case 14, also rollable by Spirit Naga case 12):** Can steal any pack item that is not worn, wielded, or equipped as a shield—meaning passive rings in your pack are prime targets! Carrying a **Device of Theft-Prevention (`ONOTHEFT`)** blocks theft; otherwise slay the Nymph to recover stolen rings from `lv.stolen`.
  - **Disenchantress (`specialAttack` case 9, also Type III Demon Lord & Spirit Naga):** Picks a random pack item with `arg > 0` (excluding scrolls and potions) and reduces `arg` by up to `3` (floored at `0`), syncing stat rings via `adjustStatRing`. **Rings at `arg === 0` are completely immune to Disenchantress.**
  - **Enchanting rings via `Scroll of Enchant Weapon` (`ID 1`):** In `game.js`, `useInventorySlot(idx, 'wield')` allows wielding any non-potion, non-scroll item not currently worn as armor/shield (granting `0 WC`), which lets `Scroll of Enchant Weapon` increment `it.arg` by `+1` (safe up to `+9`; `+10` carries a 90% shatter chance).
    - *Important UI gap:* `src/ui/hud.js` (line 869) only renders a `Wield` button for `WEAPON_IDS` and `OBJ.OBELT`, so players cannot currently wield rings from the UI inventory drawer even though the engine supports it.
    - If a ring *is* wielded and hits a Rust Monster, Disenchantress, or Gelatinous Cube, rings are **not** in `DULLABLE_WEAPONS`, so they only dull down to `arg = 0` (never negative and never disintegrate).
  - **DND Store & Trading Post pricing:**
    - All **8** rings are stocked in the **DND Store** (`qty = 1` each, cost = `entry.price * 10` gp; 4 are stocked at `arg = 1` and 4 at `arg = 0`).
    - **Trading Post sell value (`getTradeValue`):** Starts at `base * 2` (for `arg >= 0`, or `base` if `arg < 0`), then compounds `arg` times via `val = Math.floor((14 * (67 + val)) / 10)` (capped at `500,000` gp).
- **Dungeon spawn sources:**
  - **`NOBJ_TAB` general loot drops** (floor items, chests, monster drops, `troom` vaults, canned-map `-` tiles, `Scroll of Create Artifact`): Only **5 rings** appear in `NOBJ_TAB` (`OREGENRING`, `OPROTRING`, `OENERGYRING`, `ODEXRING`, `OSTRRING`), each at **1/32 (3.13%)** on levels `0–4`, **1/35 (2.86%)** on levels `5–6`, and **1/37 (2.70%)** on levels `7+`.
  - **Per-floor `fRoom` spawns** (`rnd(151) < n` → `(n - 1) / 151` per generated dungeon/volcano level): `OREGENRING` (`3/151` = **1.99%**), `OSTRRING` (`1/151` = **0.66%**), `ORINGOFEXTRA` (`1/151` = **0.66%**), and `OENERGYRING` (`2/151` = **1.32%**, only on `lev >= 4` when `difficulty < 3 || rnd(4) === 3`). Plus a classic preserved bug/quirk: `fRoom(data, 1, OBJ.OPROTRING, rund(3))` rolls `rnd(151) < 1`, which is **0.00% (never fires)**.
  - **DND Store-exclusive rings:** **`Ring of Cleverness` (`38`)** and **`Ring of Increase Damage` (`39`)** NEVER spawn in `NOBJ_TAB` or `fRoom`—the single copy in the DND Store is the **only** copy in the game.

---

## Quick Reference Summary Table

| ID | Name | Effective Bonus | DND Store Buy (Bonus, Qty) | Sell (`+0` / `+1` / `+3` / `+5` / `+9`) | Dungeon Spawns |
|---:|---|---|---|---:|---|
| 32 | `ring of extra regeneration` | `+5 × (arg + 1)` HP/tick | 10,000 gp (`+0`, qty 1) | 2,000 / 2,893 / 5,895 / 11,778 / 45,911 gp | `fRoom` only (`0.66%`/floor, `+0`) |
| 33 | `ring of regeneration` | `+(arg + 1)` HP/tick | 2,200 gp (`+0`, qty 1) | 440 / 709 / 1,614 / 3,388 / 13,679 gp | `NOBJ_TAB` (`0..floor(lev/3)`) + `fRoom` (`1.99%`/floor, `0..2`) |
| 34 | `ring of protection` | `+(arg + 1)` AC | 1,500 gp (`+1` = +2 AC, qty 1) | 300 / 513 / 1,230 / 2,634 / 10,782 gp | `NOBJ_TAB` (`1..floor(lev/4)+1`); `fRoom` bug (`0%`) |
| 35 | `energy ring` | `+(arg + 1)` Energy | 1,800 gp (`+0` = +1, qty 1) | 360 / 597 / 1,394 / 2,956 / 12,020 gp | `NOBJ_TAB` (`0..floor(lev/4)`) + `fRoom` (`1.32%`/floor, `lev >= 4`, `0..5`) |
| 36 | `ring of dexterity` | `+(arg + 1)` DEX | 1,200 gp (`+1` = +2 DEX, qty 1) | 240 / 429 / 1,065 / 2,311 / 9,542 gp | `NOBJ_TAB` (`1..floor(lev/4)+1`) |
| 37 | `ring of strength` | `+(arg + 1)` STR | 850 gp (`+1` = +2 STR, qty 1) | 170 / 331 / 873 / 1,936 / 8,101 gp | `NOBJ_TAB` (`1..floor(lev/2)+1`) + `fRoom` (`0.66%`/floor, `0..4`) |
| 38 | `ring of cleverness` | `+(arg + 1)` INT | 1,200 gp (`+1` = +2 INT, qty 1) | 240 / 429 / 1,065 / 2,311 / 9,542 gp | **DND Store Only** |
| 39 | `ring of increase damage` | `+(arg + 1)` WC | 1,250 gp (`+0` = +1 WC, qty 1) | 250 / 443 / 1,093 / 2,367 / 9,756 gp | **DND Store Only** |

---

## Detailed Ring Encyclopedia (`OBJ 32`–`39`)

### 32. Ring of Extra Regeneration
- **OBJ ID:** `32` (`OBJ.ORINGOFEXTRA`) | **Category:** Passive Recovery | **DND Store:** 10,000 gp (`+0`, qty 1) | **Sell (`+0`):** 2,000 gp (base 1,000) | **Spawns:** `fRoom` only (`0.66%`/floor at `+0`)
- **Exact Mechanics:**
  - In `recalc()`, adds **`5 * (it.arg + 1)`** to `stats.regen` (baseline hero `stats.regen = 1`).
  - In `regen()`, whenever `hp < hpMax` and `regenCounter` reaches `0`, the hero heals `stats.regen` HP (capped at `hpMax`). The tick interval is:
    - **Classic:** `Math.max(1, 22 + (difficulty * 2) - level)` turns
    - **Casual:** `Math.max(1, 14 + difficulty - level)` turns
  - Carrying a single unlabeled (`+0`) ring jumps healing from `1` HP per tick to **`6` HP per tick** (`6×` baseline). By hero level `22+` (Classic, difficulty `0`), ticks occur every single turn (`1` turn), restoring `6+` HP/turn automatically.
- **Risks / Caveats / Quirks:**
  - Never drops from `NOBJ_TAB` (chests, monster loot, or `Create Artifact` scrolls). Only 1 copy exists in the DND Store, plus a `1/151` (`0.66%`) floor spawn chance at `+0`.
  - Because floor/store copies spawn at `arg = 0`, they are **immune to Disenchantress** (`arg > 0` check), though still vulnerable to Nymph theft without a `Device of Theft-Prevention`.
- **Strategic Advice:**
  - One of the best gold investments in the game—buying the DND Store copy for 10,000 gp makes sustained exploration and Volcano boss fights dramatically safer, and any extra `+0` copies found in the dungeon stack additively (`+5` each) for massive passive healing.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Grants +5 HP per regeneration tick (+10 at +1, etc.). Stacks with all other regeneration rings.

---

### 33. Ring of Regeneration
- **OBJ ID:** `33` (`OBJ.OREGENRING`) | **Category:** Passive Recovery | **DND Store:** 2,200 gp (`+0`, qty 1) | **Sell (`+0`/`+1`/`+2`):** 440 / 709 / 1,086 gp (base 220) | **Spawns:** `NOBJ_TAB` (`0..floor(lev/3)`) + `fRoom` (`1.99%`/floor, `0..2`)
- **Exact Mechanics:**
  - In `recalc()`, adds **`it.arg + 1`** to `stats.regen`.
  - Shares the exact same `regenCounter` tick cadence as `Ring of Extra Regeneration` (`Math.max(1, 22 + 2*difficulty - level)` in Classic; `Math.max(1, 14 + difficulty - level)` in Casual).
  - Stacks additively with baseline `1`, other `Ring of Regeneration` copies, and `Ring of Extra Regeneration`.
- **Risks / Caveats / Quirks:**
  - Each `+1` of bonus grants only **1/5th** as much healing as `Ring of Extra Regeneration` (`+1` vs `+5` HP/tick).
  - Unenchanted (`+0`) copies only add `+1` HP/tick (doubling baseline regen from `1` to `2`), which feels modest on low hero levels when ticks take ~20 turns—though it still scales strongly at higher levels or when found at `+2`–`+5` in deep floors.
- **Strategic Advice:**
  - Great early-game purchase (2,200 gp) if you can't yet afford the 10,000 gp `Ring of Extra Regeneration`, and worth keeping all found copies until your pack slots fill up with stronger items.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Grants +1 HP per regeneration tick (+1 additional per enchantment level). Stacks freely in your pack.

---

### 34. Ring of Protection
- **OBJ ID:** `34` (`OBJ.OPROTRING`) | **Category:** Passive Defense | **DND Store:** 1,500 gp (`+1` = +2 AC, qty 1) | **Sell (`+0`/`+1`/`+3`):** 300 / 513 / 1,230 gp (base 150) | **Spawns:** `NOBJ_TAB` (`1..floor(lev/4)+1`); `fRoom` bug (`0%`)
- **Exact Mechanics:**
  - In `recalc()`, adds **`it.arg + 1`** to `stats.ac`.
  - Higher `stats.ac` provides three layers of defense in `hitPlayer()` and `specialAttack()`:
    1. **Direct damage reduction:** Subtracts `s.ac` from monster melee hits (`Math.max(0, dam - s.ac)`), barbed tail (`rnd(25) - s.ac`), psionics (`rnd(15) + 30 - s.ac`), and bite attacks (`rnd(10)+5 - s.ac` / `rnd(15)+10 - s.ac`).
    2. **Melee dodge chance:** Monsters only hit when `dam + bias > s.ac` (or `rnd(s.ac) === 1`).
    3. **Special attack avoidance:** Monsters only trigger special attacks (rust, poison, drain, theft, etc.) when `dam + bias + 8 > s.ac` (or `rnd(s.ac) === 1`).
- **Risks / Caveats / Quirks:**
  - **Label vs. actual AC:** The DND Store's `"a ring of protection +1"` actually grants **`+2 AC`** (`1 + 1`). Deep dungeon drops (`NOBJ_TAB`, `arg = 1..floor(lev/4)+1`) reach `+1..+6` (`+2` to `+7` AC).
  - **Immune to rust:** Unlike metal body armor and shields, `Ring of Protection` cannot be rusted by Rust Monsters. (Only Disenchantress can reduce `arg > 0`.)
  - **Classic `fRoom` bug preserved:** `fRoom(data, 1, OBJ.OPROTRING, rund(3))` rolls `rnd(151) < 1`, which is impossible (`rnd` returns `1..151`), so `fRoom` never places standalone Rings of Protection.
- **Strategic Advice:**
  - At **1,500 gp for +2 AC**, the DND Store's `Ring of Protection +1` is one of the best early-game defensive buys—comparable to upgrading armor without any weight (`1 lb` vs `20–40 lbs`) or rust risk.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Adds +2 AC (base +1, plus enchantment bonus), reducing incoming damage and enemy hit/special-attack chances. Cannot rust.

---

### 35. Energy Ring
- **OBJ ID:** `35` (`OBJ.OENERGYRING`) | **Category:** Passive Magic | **DND Store:** 1,800 gp (`+0` = +1 Energy, qty 1) | **Sell (`+0`/`+1`/`+3`):** 360 / 597 / 1,394 gp (base 180) | **Spawns:** `NOBJ_TAB` (`0..floor(lev/4)`) + `fRoom` (`1.32%`/floor, `lev >= 4`, `0..5`)
- **Exact Mechanics:**
  - In `recalc()`, adds **`it.arg + 1`** to `stats.energy` (baseline `0`).
  - In `regen()`, whenever `spells < spellMax` and `eCounter` hits `0`, you recover `+1 SP`. The turn interval between SP ticks is:
    - **Classic:** `Math.max(5, 100 + 4 * (difficulty - level - s.energy))` turns — each `+1` Energy shaves **4 turns** off SP recovery.
    - **Casual:** `Math.max(4, 50 + 2 * (difficulty - level - s.energy))` turns — each `+1` Energy shaves **2 turns** off SP recovery.
- **Risks / Caveats / Quirks:**
  - **Hard speed floor (diminishing / zero returns above cap):** Once `level + s.energy - difficulty >= 24` (Classic) or `>= 23` (Casual), SP regeneration hits its minimum floor of **5 turns/SP** (Classic) or **4 turns/SP** (Casual). Carrying extra Energy Rings past that threshold provides **zero** additional benefit.
  - **Does not raise max SP:** `spellMax` only grows on hero level-ups (or `Wisdom` / `Learning` effects), not from Energy Rings.
- **Strategic Advice:**
  - Valuable for Wizards, Elves, and mid-game casters early on, when `100` turns per SP is painfully slow. Once your hero level + Energy reaches ~24, sell surplus Energy Rings at the Trading Post (`360–2,956+` gp) to free pack space.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Accelerates Spell Point (SP) regeneration (+4 turns faster per point in Classic, +2 in Casual), down to the minimum cap of 5 turns/SP (4 in Casual). Does not raise max SP.

---

### 36. Ring of Dexterity
- **OBJ ID:** `36` (`OBJ.ODEXRING`) | **Category:** Passive Attribute | **DND Store:** 1,200 gp (`+1` = +2 DEX, qty 1) | **Sell (`+0`/`+1`/`+3`):** 240 / 429 / 1,065 gp (base 120) | **Spawns:** `NOBJ_TAB` (`1..floor(lev/4)+1`)
- **Exact Mechanics:**
  - Applied on pickup (`applyPickupEffects`) and removed on drop/theft (`removeItemEffects`): adds **`arg + 1`** to `stats.dex` (clamped `>= 3` on removal).
  - Downstream formulas using `stats.dex`:
    1. **Melee accuracy (`hitMonster`):** `toHit = mon.ac + level + s.dex + Math.floor(s.wc / 4) - toHitOffset - difficulty` (`toHitOffset = 12` Classic / `8` Casual; hit succeeds when `rnd(20) < toHit`). Every `+1 DEX` adds **`+5%` hit chance** until hitting the 95%/100% bracket.
    2. **Pit trap avoidance (`handlePit`):** You fall if `rnd(70) > 9 * s.dex - packWeight()` (or flat `4/101` chance). Each `+1 DEX` gives **`+9` safety margin** against falling into pits.
    3. **Volcano climb-out safety (`climbVolcanoUp`):** Slip threshold is `packWeight() > 40 + 5 * (s.dex + s.str + s.strExtra)`. Each `+1 DEX` adds **`+5 lbs`** safe carry capacity when climbing out of Volcano V1 to Town.
- **Risks / Caveats / Quirks:**
  - Unlike AC, `DEX` does **not** grant dodge/evasion against monster attacks in `hitPlayer()`—it is purely offensive accuracy plus pit/Volcano traversal safety.
  - Because `removeItemEffects` clamps `dex = Math.max(3, dex)` only after subtraction, losing a stat ring never breaks the `3` stat floor.
- **Strategic Advice:**
  - High priority for low-DEX melee classes (Ogre `6`, Wizard `6`, Dwarf `4`, Rambo `3`) so attacks actually connect against armored monsters and Demon Lords (`ac -40` to `-127`). Also helps prevent nasty pit falls when carrying heavy plate armor.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Increases Dexterity by +2 (base +1, plus enchantment bonus), boosting melee hit chance (+5% per point), pit-trap avoidance, and safe weight limit when climbing out of the Volcano.

---

### 37. Ring of Strength
- **OBJ ID:** `37` (`OBJ.OSTRRING`) | **Category:** Passive Attribute | **DND Store:** 850 gp (`+1` = +2 STR, qty 1) | **Sell (`+0`/`+1`/`+3`):** 170 / 331 / 873 gp (base 85) | **Spawns:** `NOBJ_TAB` (`1..floor(lev/2)+1`) + `fRoom` (`0.66%`/floor, `0..4`)
- **Exact Mechanics:**
  - Applied on pickup (`applyPickupEffects`) and removed on drop/theft (`removeItemEffects`): adds **`arg + 1`** to `stats.strExtra` (displayed summed with `stats.str` on the HUD as `STR`).
  - Downstream formulas using `stats.str + stats.strExtra`:
    1. **Melee & touch-spell damage (`fullHit`):** `val = mult * ((s.wc >> 1) + s.str + s.strExtra - difficulty - 12 + s.moreDam)`. Notice **`+1 STR` adds twice as much `fullHit` damage as `+1 WC`** (since `s.wc` is halved by `>> 1`), and also scales `Sleep` (`sle`) and `Web` (`web`) spell damage!
    2. **Volcano climb-down safety (`climbVolcanoDown`):** Slip threshold is `packWeight() > 45 + 3 * (s.str + s.strExtra)` (`+3 lbs` per `+1 STR`).
    3. **Volcano climb-up safety (`climbVolcanoUp`):** Slip threshold is `packWeight() > 40 + 5 * (s.dex + s.str + s.strExtra)` (`+5 lbs` per `+1 STR`).
- **Risks / Caveats / Quirks:**
  - Does **not** increase `inventoryLimit` (which depends only on hero `level`), and does **not** increase melee hit chance (unlike `DEX` and `WC`).
  - Scales fastest of all rings in `NOBJ_TAB` (`arg = rnd(floor(lev / 2) + 1)` → up to `+11` in Volcano V5, i.e., `+12 STR`!).
- **Strategic Advice:**
  - At **850 gp for +2 STR**, the DND Store's `Ring of Strength +1` is the cheapest ring in the store and arguably the highest-value early damage purchase for any melee hero.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Increases Strength by +2 (base +1, plus enchantment bonus), adding twice as much melee damage per point as Weapon Class and raising your safe carry weight in the Volcano shaft.

---

### 38. Ring of Cleverness
- **OBJ ID:** `38` (`OBJ.OCLEVERRING`) | **Category:** Passive Attribute | **DND Store:** 1,200 gp (`+1` = +2 INT, qty 1) | **Sell (`+0`/`+1`):** 240 / 429 gp (base 120) | **Spawns:** **DND Store Only**
- **Exact Mechanics:**
  - Applied on pickup (`applyPickupEffects`) and removed on drop/theft (`removeItemEffects`): adds **`arg + 1`** to `stats.int` (clamped `>= 3` on removal).
  - Downstream formulas using `stats.int`:
    1. **Spell casting reliability (`executeSpell`):** A spell fizzles when `rnd(23) === 7 || rnd(18) > s.int`. Reaching **`INT >= 18`** completely eliminates the `rnd(18) > s.int` check, leaving only the unavoidable `1/23` (`4.35%`) fizzle chance.
    2. **Sphere of Annihilation stability (`moveSpheres`):** Random course-change chance is `rnd(Math.max(7, s.int >> 1)) <= 2` — pushing `INT` above `14` reduces erratic wandering of your conjured Spheres.
    3. **Cost buffer for `Invulnerability` (`glo`) & `Permanence` (`per`):** Both spells permanently consume `1 INT` per cast (down to `3`).
- **Risks / Caveats / Quirks:**
  - **DND Store exclusive:** Never spawns in `NOBJ_TAB` or `fRoom`. Only **1 copy** exists per run (in the DND Store for 1,200 gp at `+1` = `+2 INT`).
  - **Does not raise `spellMax` or SP regen:** Those are governed by hero level-ups and `Energy Ring` / `s.energy`.
- **Strategic Advice:**
  - Huge for mid-INT or low-INT classes trying to hit the `18 INT` spell-reliability threshold (e.g., Elf `14`, Klingon `12`, Rogue `12`, Geek `12`, or Ogre/Dwarf), or as a disposable `INT` buffer when casting `Permanence` / `Invulnerability`. Do not sell it if you cast spells!
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Increases Intelligence by +2 (base +1, plus enchantment bonus), reducing spell fizzle chance (eliminated above 18 INT except a flat 1/23 chance) and steadying Spheres of Annihilation. Store-exclusive.

---

### 39. Ring of Increase Damage
- **OBJ ID:** `39` (`OBJ.ODAMRING`) | **Category:** Passive Offense | **DND Store:** 1,250 gp (`+0` = +1 WC, qty 1) | **Sell (`+0`/`+1`):** 250 / 443 gp (base 125) | **Spawns:** **DND Store Only**
- **Exact Mechanics:**
  - In `recalc()`, adds **`it.arg + 1`** to `stats.wc`.
  - Downstream formulas using `stats.wc`:
    1. **Melee damage (`fullHit`):** Contributes `s.wc >> 1` (`+0.5` base damage per `+1 WC`, rounded down).
    2. **Melee accuracy (`hitMonster`):** Contributes `Math.floor(s.wc / 4)` (`+1` to-hit per `+4 WC`).
- **Risks / Caveats / Quirks:**
  - **DND Store exclusive:** Never spawns in `NOBJ_TAB` or `fRoom`. Only **1 copy** exists per run (in the DND Store for 1,250 gp at `+0` = `+1 WC`).
  - **Poor value compared to Ring of Strength:** In the DND Store, `Ring of Increase Damage` costs **1,250 gp** for **`+1 WC`** (`+0` or `+1` `fullHit` damage depending on parity), whereas `Ring of Strength +1` costs **850 gp** for **`+2 STR`** (`+2` `fullHit` damage). Even a `Belt of Striking` (`2,800 gp`, `+2 WC` per enchant, `+2` at `+0`) gives double the WC per enchantment.
- **Strategic Advice:**
  - Only buy as a late-game filler once you have spare gold and want every extra point of WC (or if enchanting items with spare `Scroll of Enchant Weapon` scrolls). Always buy `Ring of Strength +1` first.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Adds +1 Weapon Class (+1 additional per enchantment level), slightly boosting melee damage and to-hit (+1 accuracy per 4 WC). Store-exclusive.

---

## Design Notes for Future Modern In-Game Ring Feature

When implementing the modern **Item Info dialog** feature for rings, this research surfaces six key UX improvements:

1. **Item Info Dialog UX & Entry Points:**
   - **Pack drawer trigger:** In [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js#L880-L888), make each item's `.inv-label` (30×30 icon + name + tags) a clickable/tappable button with a subtle `ⓘ` cue that opens the **Item Info dialog**. This gives a comfortable mobile tap target while keeping right-side action buttons cleanly separated from inspection taps.
   - **Reusable overlay:** Render the dialog in a dedicated overlay layer above both `#side-drawer` and `#modal-backdrop` so players can inspect rings in the **Pack**, **DND Store** (before spending 10,000 gp), **Trading Post**, and **floor pickup prompts** without losing scroll position or closing the shop.
   - **Structured dialog layout:** Display the item icon, passive-stacking badge, computed live bonus, downstream stat formulas, risk/exclusivity warnings, strategic tips, pack weight (`1 lb`), and Trading Post sell value.
2. **Always display the computed effective bonus (`arg + 1`):**
   - Because `itemLabel()` hides `+0` and labels `+1` when the actual effect is `+2`, players frequently misread ring power. The Item Info dialog should explicitly show the real active effect (e.g., `"Effective: +6 HP/tick"` or `"Effective: +2 AC"`).
3. **Teach "Passive in Pack & Unlimited Stacking" upfront:**
   - Players familiar with classic RPGs look for a "Ring Slot" and wonder why there is no `Wear` button. Every ring description should include a clear **`Passive — works in pack (stacks infinitely, 1 lb)`** badge.
4. **Surface hidden caps, exclusives, and theft/disenchant alerts:**
   - Show a `"Regen Cap Reached"` indicator on `Energy Ring` when `level + s.energy - difficulty >= 24` (Classic) or `>= 23` (Casual).
   - Tag `Ring of Cleverness` and `Ring of Increase Damage` as **`Store Exclusive (1 per run)`** so players don't unknowingly sell their only copy.
   - Note **Disenchantress immunity at `+0`** vs vulnerability at `+1+`, and **Nymph theft risk** without a `Device of Theft-Prevention`.
5. **Visual differentiation opportunity:**
   - In [items.js](file:///home/chat/repos/ularn/src/render/tiles/items.js#L635-L640), all 8 rings currently draw as identical plain gold circles (`#facc15`). Adding a distinct flat-color gemstone accent per ring type (following the art rules in [GEMINI.md](file:///home/chat/repos/ularn/GEMINI.md)) would make rings immediately distinguishable on the dungeon floor and in inventory icons.
6. **Resolve the "Wield Ring to Enchant" UI discrepancy:**
   - [game.js](file:///home/chat/repos/ularn/src/engine/game.js#L1645-L1659) permits wielding rings (letting `Scroll of Enchant Weapon` upgrade them), whereas [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js#L869-L871) only displays a `Wield` button for `WEAPON_IDS` and `OBELT`. Decide whether to expose `Wield` on rings/items as an intentional classic tactic or document/gate it cleanly.

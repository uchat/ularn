# ULarn 2000 — Complete Artifact & Relic Reference (`artifacts.md`)

This document catalogs all **16 unique artifacts** (10 unique relics + 6 unique weapons/armor) plus **3 special non-unique relics/gear** (`Lance of Death`, `Amulet of Invisibility`, `Belt of Striking`) in **ULarn 2000**, verified directly against the game engine ([constants.js](file:///home/chat/repos/ularn/src/engine/constants.js), [game.js](file:///home/chat/repos/ularn/src/engine/game.js), [levelgen.js](file:///home/chat/repos/ularn/src/engine/levelgen.js), [drawTile.js](file:///home/chat/repos/ularn/src/render/tiles/drawTile.js), [items.js](file:///home/chat/repos/ularn/src/render/tiles/items.js), and [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js)).

Its purpose is to serve as the authoritative design reference for implementing a modern in-game **Item Info dialog** (opened from the Pack drawer and reusable in shops and floor prompts) so players immediately understand which artifacts work passively in their pack, which must be wielded/worn, and what hidden penalties or quirks apply.

---

## General Artifact & Relic Mechanics

- **Always identified:** Every artifact and special relic displays its exact name (and `+arg` enchantment bonus for enchantable weapons, armor, belts, and amulets) immediately on pickup and on the floor.
- **How unique artifacts spawn ([levelgen.js](file:///home/chat/repos/ularn/src/engine/levelgen.js#L535-L553)):**
  - **The Eye of Larn (`OLARNEYE`):** Guaranteed once per run on **Dungeon 15 (`DBOTTOM`)**, guarded by a **Demon Prince** (`loadCannedLevel`, `~` tile).
  - **10 mutually-exclusive-per-floor unique relics (`uniqueFirst`):** Checked in strict priority order on each generated dungeon/volcano level (`LAMP` → `WAND` → `DRAGSLAY` → `NEGATE` → `CUBEUNDEAD` → `DEVICE` → `TALISMAN` → `HAND` → `ORB` → `ELVEN`). Each unspawned flag rolls `rnd(120) < 8` (**7/120 = 5.83%**), and the loop **`break`s after the first hit**—so at most **one** of these 10 can spawn per newly generated floor (except `LAMP` resetting to `0` if rubbed into smoke).
  - **5 independently rolled unique weapons:**
    - `Sword of Slashing`, `Bessman's Flailing Hammer`, `The Vorpal Blade`: `7/120` (**5.83%**) per floor on any dungeon/volcano level.
    - `Staff of Power`: Floors **Dungeon 8 – Volcano V5** (`lev 8..20`), `rnd(100) > 85 - (lev - 10)` (**13%** on D8 up to **25%** on V5).
    - `Slayer`: Floors **Dungeon 10 – Volcano V5** (`lev 10..20`), `rnd(100) > 85 - (lev - 10)` (**15%** on D10 up to **25%** on V5).
  - *Note on canned levels:* On floors replaced by `loadCannedLevel()` (50% of floors `1..14`, `16..19`, and 100% of `D15` and `V5`), `uniqueFirst` and the 5 unique weapon rolls are skipped—so those floors do not roll random unique artifacts (aside from `The Eye of Larn` on `D15`).
- **Passive-in-pack vs. Wielded / Worn / Floor-Only:**
  - **9 unique relics** work **passively simply by sitting in your pack** (`this.iven`).
  - **Hybrid unique weapons** (`Sword of Slashing`, `Bessman's Flailing Hammer`, `Slayer`, `Staff of Power`) grant their **attribute bonuses (`+DEX`, `+STR/-INT`, `+INT`, `+WIS`) and `Staff of Power`'s 75% special-attack block passively in your pack**, while their **Weapon Class (`WC`) and melee hit/kill effects** require **wielding** them!
  - **Elven Chain** must be **worn** for its `15 AC`.
  - **Brass Lamp** must be **on the floor** (`Rub Lamp` prompt when standing on it).
- **Threats, dulling & weight:**
  - **Nymph theft:** Any unequipped artifact sitting in your pack can be stolen by a Nymph (or Spirit Naga rolling theft) unless you carry a **Device of Theft-Prevention (`ONOTHEFT`)**; slay the Nymph to recover stolen gear from `lv.stolen`.
  - **Dulling & rust:** `Elven Chain` is immune to rust. `Sword of Slashing` and `Staff of Power` are **not** in `DULLABLE_WEAPONS` (cannot dull below `0` or disintegrate). `Bessman's Flailing Hammer`, `Vorpal Blade`, `Slayer`, `Lance of Death`, and `Belt of Striking` **are** in `DULLABLE_WEAPONS` (if wielded against Rust Monsters, Disenchantresses, or Gelatinous Cubes, they can dull down to `-10` and disintegrate!). Non-enchanted relics (`arg = 0`) are immune to Disenchantress.
  - **Pack weight quirks:** Most small relics weigh **1 lb**, Orbs and Belt weigh **4 lbs**, `Elven Chain` / `Sword of Slashing` / `Slayer` / `Lance of Death` weigh **15 lbs**, `Staff of Power` weighs **20 lbs**, and `Bessman's Flailing Hammer` weighs **30 lbs**. **`The Vorpal Blade` (`OVORPAL`)** is omitted from the `packWeight()` switch and weighs only **1 lb**!
- **Economy:** All artifacts except `The Eye of Larn` sell at the Trading Post for `ITEM_BASE_PRICES[id] * 2` (compounding with `+arg`); `The Eye of Larn` appraises at the **Bank** (time-decaying value).

---

## Quick Reference Summary Table

| Group | ID | Name | Usage Mode | Weight | Base WC/AC | Core Effect | Spawn Source | Sell / Appraisal (`+0`) |
|---|---:|---|---|---:|---:|---|---|---:|
| Relic | 22 | `The Eye of Larn` | Passive (pack) | 1 lb | — | Reveals Demon Lords & Lucifer | D15 (Demon Prince) | Bank: 250k→50k gp |
| Relic | 3 | `Orb of Enlightenment` | Passive (pack) | 4 lbs | — | Permanent Expanded Awareness | `uniqueFirst` (5.83%) | 2,000 gp |
| Relic | 46 | `Orb of Dragon Slaying` | Passive (pack) | 4 lbs | — | **×3 damage** vs all Dragons | `uniqueFirst` (5.83%) | 1,700 gp |
| Relic | 47 | `Scarab of Negate Spirit` | Passive (pack) | 1 lb | — | ½ damage from Poltergeist/Spirit Naga | `uniqueFirst` (5.83%) | 1,500 gp |
| Relic | 48 | `Cube of Undead Control` | Passive (pack) | 1 lb | — | ½ dmg & blocks drain vs Undead | `uniqueFirst` (5.83%) | 1,000 gp |
| Relic | 49 | `Device of Theft-Prevention` | Passive (pack) | 1 lb | — | Blocks Leprechaun & Nymph theft | `uniqueFirst` (5.83%) | 1,200 gp |
| Relic | 86 | `The Hand of Fear` | Passive (pack) | 1 lb | — | 40% monster flee; ×3 `sca` spell | `uniqueFirst` (5.83%) | 1,332 gp |
| Relic | 87 | `Talisman of the Sphere` | Passive (pack) | 1 lb | — | Sphere immunity + boss Sphere kills | `uniqueFirst` (5.83%) | 600 gp |
| Relic | 88 | `Wand of Wonder` | Passive (pack) | 1 lb | — | Float safely over Pits & Trapdoors | `uniqueFirst` (5.83%) | 300 gp |
| Relic | 85 | `Brass Lamp` | **Floor Active** | 1 lb | — | Rub for genie wish (any spell!) | `uniqueFirst` (5.83%) | 100 gp |
| Weapon | 26 | `Sword of Slashing` | Pack + Wield | 15 lbs | 30 WC | Pack: `+5 DEX`; non-dullable | Unique roll (5.83%) | 4,000 gp |
| Weapon | 27 | `Bessman's Flailing Hammer` | Pack + Wield | 30 lbs | 35 WC | Pack: `+10 STR, +10 DEX, -10 INT` | Unique roll (5.83%) | 15,000 gp |
| Weapon | 90 | `The Vorpal Blade` | Wield | **1 lb** | 22 WC | 5% behead 1-shot (headed non-boss) | Unique roll (5.83%) | 16,000 gp |
| Weapon | 91 | `Slayer` | Pack + Wield | 15 lbs | 30 WC | Pack: `+10 INT`; Wield: 10k vs Demons | D10–V5 (15–25%) | 20,000 gp |
| Weapon | 89 | `Staff of Power` | Pack + Wield | 20 lbs | 10 WC | Pack: `+10 WIS` & 75% block specials | D8–V5 (13–25%) | 19,000 gp |
| Armor | 92 | `Elven Chain` | Wear | 15 lbs | **15 AC** | Highest AC armor; cannot rust | `uniqueFirst` (5.83%) | 10,000 gp |
| Special | 65 | `Lance of Death` | Wield | 15 lbs | 20 WC | 10k dmg vs normal; 300 vs Demons | Rambo / DND (200k) | 40,000 gp |
| Special | 45 | `Amulet of Invisibility` | Passive (pack) | 1 lb | — | Boosts `inv` spell; freezes `See Invis` | DND Store (4k, `+5`) | 800 gp (`+0`) / 5,324 (`+5`) |
| Special | 40 | `Belt of Striking` | Passive (+Wield) | 4 lbs | 7 WC | Pack: `+(arg×2)+2` WC (enchantable) | DND (2.8k) / Drops | 560 gp (`+0`) |

---

## Detailed Encyclopedia — Part A: Unique Relics (`10` items)

### 1. The Eye of Larn
- **OBJ ID:** `22` (`OBJ.OLARNEYE`) | **Mode:** Passive (pack) | **Weight:** `1 lb` | **Spawn:** Dungeon 15 (`DBOTTOM`, Demon Prince tile) | **Value:** Bank Appraisal (`50,000–250,000` gp; unsellable at Trading Post)
- **Exact Mechanics:**
  - Sets `passives.eyeOfLarn = true` and shows the `EYE OF LARN` epic HUD pill.
  - Allows you to see **Demon Lords (`57–63`), the Demon Prince (`64`), and God of Hellfire / Lucifer (`65`)**—all of whom are completely invisible without it!
  - Also reveals invisible `monId >= 57` positions on `Potion of Treasure Finding` (`ID 19`).
  - At the **Bank**, appraises for `Math.max(50000, 250000 - Math.floor((gtime * 7) / 100) * 100)` gp (loses **700 gp per mobul** elapsed, floored at **50,000 gp**).
- **Risks / Caveats / Quirks:**
  - Cannot be sold at the Trading Post (`0` base price) and is **not** affected by `Scroll of Gem Perfection`.
  - Selling it at the Level 8 Bank before descending into the Volcano leaves you blind to Lucifer and Demon Lords!
- **Strategic Advice:**
  - Always keep `The Eye of Larn` in your pack throughout the Volcano (`V1–V5`) so Lucifer and Demon Princes can't ambush you unseen; only cash it in at the Bank on your way back to Town if you want gold/score.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Reveals invisible Demon Lords, the Demon Prince, and Lucifer! Appraises at the Bank for up to 250,000 gp (loses 700 gp per mobul, min 50,000 gp). Keep until done fighting demons!

---

### 2. Orb of Enlightenment
- **OBJ ID:** `3` (`OBJ.OORB`) | **Mode:** Passive (pack) | **Weight:** `4 lbs` | **Spawn:** `uniqueFirst` (`5.83%`) | **Sell Value:** `2,000 gp`
- **Exact Mechanics:**
  - Sets `passives.orb = true` and keeps `timers.awareness >= 1` (`AWARE` HUD pill).
  - Expands walk exploration radius (`revealAround`) to `3` (`7 × 7` tiles), expands torchlight `sightRadius` from `4` to `6`, and makes monsters visible on **all explored tiles** across the floor.
- **Risks / Caveats / Quirks:**
  - Does **not** reveal Invisible Stalkers (requires `See Invisible`) or Demon Lords/Lucifer (requires `The Eye of Larn`).
- **Strategic Advice:**
  - Top-tier utility relic; pairs with `Magic Mapping` or `Enlightenment` scrolls to turn entire floors transparent.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Grants permanent Expanded Awareness—wider map reveal (7×7), brighter torchlight (6 tiles), and live monster vision across all explored tiles.

---

### 3. Orb of Dragon Slaying
- **OBJ ID:** `46` (`OBJ.OORBOFDRAGON`) | **Mode:** Passive (pack) | **Weight:** `4 lbs` | **Spawn:** `uniqueFirst` (`5.83%`) | **Sell Value:** `1,700 gp`
- **Exact Mechanics:**
  - Increments `passives.slaying` (`> 0`).
  - In `hitMon()` ([game.js](file:///home/chat/repos/ularn/src/engine/game.js#L3019)), **triples (`×3`) all damage dealt** to monsters with `mon.kind === 'dragon'` (**White, Bronze, Green, Silver, Platinum, and Red Dragons**).
  - Because `applySpellHit()` calls `hitMon()`, this `×3` multiplier applies to **both melee hits and damage spells**!
- **Risks / Caveats / Quirks:**
  - Carrying multiple copies does not multiply beyond `×3` (`passives.slaying > 0` check). Does not affect Demon Lords.
- **Strategic Advice:**
  - Huge damage multiplier on deep Dungeon floors (`8–15`) where high-HP Dragons yield `2,500–25,000` XP each.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Triples (×3) all weapon and spell damage you deal to every species of Dragon!

---

### 4. Scarab of Negate Spirit
- **OBJ ID:** `47` (`OBJ.OSPIRITSCARAB`) | **Mode:** Passive (pack) | **Weight:** `1 lb` | **Spawn:** `uniqueFirst` (`5.83%`) | **Sell Value:** `1,500 gp`
- **Exact Mechanics:**
  - Increments `passives.negateSpirit` (`> 0`).
  - In `hitPlayer()`, halves incoming attack damage (`dam >>= 1`) from **Poltergeists** and **Spirit Nagas**.
- **Risks / Caveats / Quirks:**
  - Same flag condition (`||`) as `Scroll of Spirit Protection`—they do not stack to 1/4 damage. Only halves physical `dam` in `hitPlayer()`, not Spirit Naga's randomized `specialAttack` (`att: 12`).
- **Strategic Advice:**
  - Lightweight (`1 lb`) defensive relic—worth carrying through Spirit Naga territory (`D10+`), or sell for `1,500 gp` once you outgear them.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Halves attack damage taken from Poltergeists and Spirit Nagas. (Does not stack further with Scroll of Spirit Protection.)

---

### 5. Cube of Undead Control
- **OBJ ID:** `48` (`OBJ.OCUBEofUNDEAD`) | **Mode:** Passive (pack) | **Weight:** `1 lb` | **Spawn:** `uniqueFirst` (`5.83%`) | **Sell Value:** `1,000 gp`
- **Exact Mechanics:**
  - Increments `passives.cubeUndead` (`> 0`).
  - Halves melee attack damage (`dam >>= 1`) from **Zombies**, **Wraiths**, and **Vampires**, AND **100% blocks special attacks** (level/HP drain) from **Wraiths** and **Vampires** in `specialAttack()`.
- **Risks / Caveats / Quirks:**
  - Same condition as `Scroll of Undead Protection` (does not stack further). Note: does **not** protect against `Gelatinous Cube` (`MON_ID.CUBE`), only undead (`Zombie`, `Wraith`, `Vampire`).
- **Strategic Advice:**
  - Essential protection against Wraith/Vampire XP & max-HP drain—always keep in pack when exploring mid/deep floors.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Halves damage from Zombies, Wraiths, and Vampires, and completely blocks Wraith and Vampire drain attacks!

---

### 6. Device of Theft-Prevention
- **OBJ ID:** `49` (`OBJ.ONOTHEFT`) | **Mode:** Passive (pack) | **Weight:** `1 lb` | **Spawn:** `uniqueFirst` (`5.83%`) | **Sell Value:** `1,200 gp`
- **Exact Mechanics:**
  - Increments `passives.noTheft` (`> 0`).
  - In `specialAttack()` cases `8` and `14`, completely blocks **Leprechaun** gold theft and **Nymph** item theft (including when a **Spirit Naga** rolls `8` or `14` via `att: 12`)!
- **Risks / Caveats / Quirks:**
  - Does not block `Disenchantress` (`att: 9`) or `Rust Monster` (`att: 1`).
- **Strategic Advice:**
  - One of the best quality-of-life & safety relics in ULarn: protects your gold, passive rings, artifacts, and **Potion of Cure Dianthroritis** from being snatched and teleported away!
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Completely prevents Leprechauns from stealing your gold and Nymphs (or Spirit Nagas) from stealing items out of your pack.

---

### 7. The Hand of Fear
- **OBJ ID:** `86` (`OBJ.OHANDofFEAR`) | **Mode:** Passive (pack) | **Weight:** `1 lb` | **Spawn:** `uniqueFirst` (`5.83%`) | **Sell Value:** `1,332 gp`
- **Exact Mechanics:**
  - In `stepSingleMonster()` ([game.js](file:///home/chat/repos/ularn/src/engine/game.js#L3177-L3182)):
    1. Standard monsters (`m <= MON_ID.DEMONLORD`, i.e., `1..57`, excluding `Platinum Dragon`) have a **40% chance per turn** (`rnd(10) <= 4`) to panic and move randomly instead of chasing you.
    2. Casting **Scare Monster (`sca`)** while holding the Hand of Fear **triples (`×3`)** `timers.scareMonst` duration!
    3. While `timers.scareMonst > 0`, combining it with the Hand of Fear gives even **Platinum Dragons, Type II–VII Demon Lords, Demon Prince, and Lucifer** a **50% chance per turn** (`rnd(10) > 5`) to flee randomly (instead of `0%` with the Hand alone!).
- **Risks / Caveats / Quirks:**
  - Fleeing monsters step to a random adjacent tile (`rnd(3) - 2`); if that random step lands on `(px, py)`, they still melee you!
  - Chasing fleeing monsters down corridors can be annoying if you want to kill them for XP/loot.
- **Strategic Advice:**
  - Strong defensive crowd-control relic for squishy casters or speedruns—especially when paired with the `Scare Monster` (`sca`) spell.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Gives standard enemies a 40% chance each turn to flee randomly, triples Scare Monster (sca) spell duration, and gives even Bosses/Lucifer a 50% flee chance while Scare Monster is active.

---

### 8. The Talisman of the Sphere
- **OBJ ID:** `87` (`OBJ.OSPHTALISMAN`) | **Mode:** Passive (pack) | **Weight:** `1 lb` | **Spawn:** `uniqueFirst` (`5.83%`) | **Sell Value:** `600 gp`
- **Exact Mechanics:**
  - Checked via `hasItem(OBJ.OSPHTALISMAN)` in four places:
    1. **Collision immunity:** Stepping onto a `Sphere of Annihilation` (`OBJ.OANNIHILATION`), spawning one on your tile, or having one drift onto you does **zero harm** (`"The Talisman of the Sphere shields you from annihilation!"`).
    2. **Boss annihilation:** Allows your conjured Spheres (`sph` spell) to **instantly kill Demon Lords (`57–63`) and the Demon Prince (`64`)** instead of being dispelled!
    3. **Lucifer chance:** Gives your Spheres a **70% chance** (`rnd(10) <= 7`) to annihilate **Lucifer** (`65`) on contact (instead of `0%`).
- **Risks / Caveats / Quirks:**
  - **Cast-time backfire still kills you!** In `executeSpell` case `33` ([game.js](file:///home/chat/repos/ularn/src/engine/game.js#L2320)), `rnd(23) === 5 && !this.wizard` kills you on cast (`"enveloped by their own Sphere of Annihilation"`) **before** `spawnSphere()`—and does **not** check for the Talisman (though `Life Protection` can save you).
- **Strategic Advice:**
  - Essential if you plan to clear Demon Lords or Lucifer using the `Sphere of Annihilation` (`sph`) spell.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Protects you from colliding with Spheres of Annihilation, lets your Spheres destroy Demon Lords & the Demon Prince, and gives a 70% chance to destroy Lucifer. (Does not prevent the 1/23 cast backfire!)

---

### 9. Wand of Wonder
- **OBJ ID:** `88` (`OBJ.OWWAND`) | **Mode:** Passive (pack) | **Weight:** `1 lb` | **Spawn:** `uniqueFirst` (`5.83%`) | **Sell Value:** `300 gp`
- **Exact Mechanics:**
  - Checked via `hasItem(OBJ.OWWAND)` in `handlePit()` and `OBJ.OTRAPDOOR` / `OBJ.OIVTRAPDOOR`: lets you **float effortlessly over all Pits and Trapdoors**—including **bottomless pits and trapdoors on Dungeon 15 and Volcano V5** (which are otherwise instant-death traps in Classic balance)!
- **Risks / Caveats / Quirks:**
  - Does **not** protect against Express Elevators (`OELEVATORUP` / `OELEVATORDOWN`), arrow/dart traps, or teleport traps.
  - Not a usable/zappable wand—purely passive in pack.
- **Strategic Advice:**
  - Priceless (`1 lb`) safety net on `D15` and `V5` where stepping onto an unrevealed trapdoor or pit can otherwise cost a Life Protection charge or end your run.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Lets you float safely over all Pits and Trapdoors, including instant-death bottomless pits/trapdoors on Dungeon 15 and Volcano V5.

---

### 10. Brass Lamp
- **OBJ ID:** `85` (`OBJ.OBRASSLAMP`) | **Mode:** **Floor Active (`Rub Lamp`)** | **Weight:** `1 lb` | **Spawn:** `uniqueFirst` (`5.83%`, first priority) | **Sell Value:** `100 gp`
- **Exact Mechanics:**
  - Stepping onto a Brass Lamp on the floor opens the `"Found a Brass Lamp"` prompt with **`Rub Lamp`** (`rubLamp()`):
    - **10% (`rnd(100) > 90`):** An angry genie blasts you for **`Math.floor(hp / 2) + 1` damage** with **`saveable: false`** (cannot be saved by `Life Protection` if lethal—though `Math.floor(hp / 2) + 1` is only lethal when `hp <= 2`!).
    - **Else if `rnd(100) + Math.floor(stats.level / 2) > 75` (~25% at Level 1 up to ~35% at Level 20+):** A friendly genie opens the **Genie Wish modal (`'genie'`)**, letting you learn **ANY of the 39 spells** (`genieWishSpell`) and consuming the lamp!
    - **Else (~58–65%):** Nothing happens—with a **14% (`rnd(100) < 15`)** chance the lamp vanishes in smoke (and resets `worldFlags.LAMP = 0` so another Brass Lamp can spawn on a future floor!).
- **Risks / Caveats / Quirks:**
  - **Floor-only interaction:** There is **no `Rub` button inside the Pack drawer**! If you take the Brass Lamp into your pack, you must **Drop** it on an empty floor tile and step onto it (or wait for the prompt) to rub it.
  - Make sure `hp >= 3` before rubbing so the `10%` angry-genie blast (`floor(hp/2) + 1`) can never kill you!
- **Strategic Advice:**
  - Rub it repeatedly whenever `hp >= 3` (if you don't vanish it, you can rub again next turn!). Wishing for **`Permanence` (`per`)**, **`Time Stop` (`stp`)**, **`Genocide` (`gen`)**, **`Walk Through Walls` (`wtw`)**, or **`Alter Reality` (`alt`)** can define a run.
- **Suggested Item Info Dialog Summary:**
  > Floor-active relic (drop on the floor and step on it to rub): Has a chance to summon a genie who teaches you ANY spell! Beware a 10% chance of an angry genie dealing half your HP + 1 damage (safe if HP ≥ 3).

---

## Detailed Encyclopedia — Part B: Unique Artifact Weapons & Armor (`6` items)

### 11. Sword of Slashing
- **OBJ ID:** `26` (`OBJ.OSWORDofSLASHING`) | **Mode:** Hybrid (Pack `+5 DEX` + Wield `30 WC`) | **Weight:** `15 lbs` | **Spawn:** Independent unique (`5.83%`) | **Sell Value:** `4,000 gp`
- **Exact Mechanics:**
  - **Passive in pack:** `applyPickupEffects` grants **`+5 DEX`** (`removeItemEffects` subtracts `5` on drop/theft).
  - **When wielded:** Provides **`30 WC`** (`+arg`).
  - **Not dullable:** Excluded from `DULLABLE_WEAPONS` (never drops below `+0` or disintegrates vs. Rust Monsters / Disenchantresses).
- **Risks / Caveats / Quirks:**
  - Weighs `15 lbs` in pack, so keeping it solely as a passive `+5 DEX` stat-stick costs `15 lbs` carry weight.
- **Strategic Advice:**
  - Incredible mid-to-late-game weapon (`30 WC` + `+5 DEX` accuracy + non-dullable!). Even if you switch to `Slayer` or `Lance of Death` later, holding it in pack keeps the `+5 DEX`.
- **Suggested Item Info Dialog Summary:**
  > Hybrid artifact weapon (30 WC when wielded, immune to dulling below +0). Passively grants +5 Dexterity just by carrying it in your pack!

---

### 12. Bessman's Flailing Hammer
- **OBJ ID:** `27` (`OBJ.OHAMMER`) | **Mode:** Hybrid (Pack `+10 STR, +10 DEX, -10 INT` + Wield `35 WC`) | **Weight:** `30 lbs` | **Spawn:** Independent unique (`5.83%`) | **Sell Value:** `15,000 gp`
- **Exact Mechanics:**
  - **Passive in pack:** `applyPickupEffects` grants **`+10 DEX` and `+10 STR` (`strExtra`)**, while reducing **`stats.int` by `-10`** (floored at `1`, saving your original INT in `passives.hammerOrigInt` and restoring it when dropped!).
  - **When wielded:** Provides **`35 WC`**—the **highest base Weapon Class in the entire game**!
- **Risks / Caveats / Quirks:**
  - **Severe `-10 INT` penalty in pack:** Dropping INT by 10 makes spellcasting fizzle constantly (`rnd(18) > s.int`) until you drop the hammer.
  - **Dullable (`DULLABLE_WEAPONS`):** Can dull below `0` and disintegrate at `-10` against Rust Monsters / Disenchantresses / Gelatinous Cubes!
  - Very heavy (`30 lbs`).
- **Strategic Advice:**
  - Phenomenal for pure melee bruisers (Ogre, Dwarf, Klingon, Rambo) who don't cast spells—gives `+10` melee damage (`strExtra`), `+50%` to-hit (`+10 DEX`), and `35 WC`! Spellcasters should sell it for `15,000 gp` (or drop it before casting).
- **Suggested Item Info Dialog Summary:**
  > Hybrid artifact weapon (35 WC—highest base WC in the game; can dull!). Passively grants +10 STR and +10 DEX in your pack, at the cost of -10 INT (original INT is restored if dropped).

---

### 13. The Vorpal Blade
- **OBJ ID:** `90` (`OBJ.OVORPAL`) | **Mode:** Wield | **Weight:** `1 lb` *(quirk)* | **Spawn:** Independent unique (`5.83%`) | **Sell Value:** `16,000 gp`
- **Exact Mechanics:**
  - **When wielded:** Provides **`22 WC`** (`+arg`), plus a **`1/20` (5%) chance on every melee hit** (`rnd(20) === 1`) to **instantly behead (1-shot)** the target monster (`dmg = lv.hitp[x][y]`) if `(mon.flags & FL_HEAD) && !(mon.flags & FL_NOBEHEAD)` (`"Snicker-snack! The Vorpal Blade beheads the ...!"`).
- **Risks / Caveats / Quirks:**
  - **Bosses & headless foes are immune:** Water Lord, Spirit Naga, all Demon Lords (`57–63`), Demon Prince (`64`), and Lucifer (`65`) have `FL_NOBEHEAD`, and headless monsters (`floating eye`, `cube`, `vortex`, `violet fungi`, `mimic`, `green urchin`) lack `FL_HEAD`—so Vorpal Blade **cannot behead** any of them! (It *can* behead Platinum Dragons, Red Dragons, Purple Worms, etc.)
  - **Dullable (`DULLABLE_WEAPONS`):** Can dull and disintegrate at `-10`.
  - **1 lb weight quirk:** Omitted from `packWeight()`, so it weighs only `1 lb`.
- **Strategic Advice:**
  - Fun mid/late-game dragon-slayer (`1 lb`), or a massive `16,000 gp` payday at the Trading Post if you already own a stronger weapon.
- **Suggested Item Info Dialog Summary:**
  > Artifact sword (22 WC, 1 lb, can dull). Each melee hit has a 1-in-20 (5%) chance to instantly behead standard headed foes (even Dragons!). Bosses, Demon Lords, and headless monsters are immune.

---

### 14. Slayer
- **OBJ ID:** `91` (`OBJ.OSLAYER`) | **Mode:** Hybrid (Pack `+10 INT` + Wield `30 WC` / Demon Bane) | **Weight:** `15 lbs` | **Spawn:** Floors `D10–V5` (`15%–25%`/floor) | **Sell Value:** `20,000 gp`
- **Exact Mechanics:**
  - **Passive in pack:** `applyPickupEffects` grants **`+10 INT`** (`removeItemEffects` subtracts `10` on drop/theft).
  - **When wielded:** Provides **`30 WC`** (`+arg`), PLUS two anti-demon powers against **Demon Lords (`57–63`), Demon Prince (`64`), and Lucifer (`65`)**:
    1. **10,000 damage per hit (`hitMon`):** 1-shots every Demon Lord and the Demon Prince (1,000 HP), and kills Lucifer (32,767 HP) in **4 hits**!
    2. **10%–50% demon damage reduction (`hitPlayer`):** Reduces incoming physical `dam` by `10% × rnd(5)` (`Math.floor(dam * (1 - 0.1 * rnd(5)))`).
- **Risks / Caveats / Quirks:**
  - **Dullable (`DULLABLE_WEAPONS`):** Be careful swinging `Slayer` at Rust Monsters, Disenchantresses, or Gelatinous Cubes—keep it enchanted above `0` or swap weapons against rust/dull monsters!
  - Still must pass `hitMonster()`'s `toHit` check (`mon.ac` is `-40` to `-127` on Demon Lords/Lucifer, so high `level`, `DEX`, and `WC` matter!).
- **Strategic Advice:**
  - The undisputed endgame weapon for clearing `D11–D15` and `Volcano V1–V5`—and even if you prefer another weapon, keeping `Slayer` in your pack gives a massive `+10 INT`.
- **Suggested Item Info Dialog Summary:**
  > Ultimate anti-demon sword (30 WC, can dull). Passively grants +10 INT in pack; when wielded, deals 10,000 damage per hit to Demon Lords and Lucifer and reduces their melee damage by 10%–50%.

---

### 15. Staff of Power
- **OBJ ID:** `89` (`OBJ.OPSTAFF`) | **Mode:** Hybrid (Pack `+10 WIS` + 75% Special Block + Wield `10 WC`) | **Weight:** `20 lbs` | **Spawn:** Floors `D8–V5` (`13%–25%`/floor) | **Sell Value:** `19,000 gp`
- **Exact Mechanics:**
  - **Passive in pack (even when NOT wielded!):**
    1. Grants **`+10 WIS`**.
    2. In `specialAttack()` ([game.js](file:///home/chat/repos/ularn/src/engine/game.js#L3467)), grants a **75% chance (`rnd(100) < 75`) to completely block special attacks** from **Wraiths, Vampires, Demon Lords (`57–63`), and the Demon Prince (`64`)** (does **not** block Lucifer!).
  - **When wielded:** Provides `10 WC` (`+arg`), and is **not dullable**.
- **Risks / Caveats / Quirks:**
  - Heavy (`20 lbs`), and weak as a melee weapon (`10 WC`)—you almost always want it sitting in your pack while wielding `Slayer`, `Sword of Slashing`, or `Lance of Death`!
  - Does **not** block Lucifer's special attack (`att: 6`, poison/drain).
- **Strategic Advice:**
  - Carry it in your pack (without wielding it!) alongside `Slayer` in the late game: `+10 WIS` guarantees `Finger of Death` / `Phantasmal Forces` success, and blocking 75% of Demon Lord special attacks is huge survivability.
- **Suggested Item Info Dialog Summary:**
  > Hybrid artifact (10 WC, non-dullable). Passively grants +10 WIS and a 75% chance to block special attacks from Wraiths, Vampires, Demon Lords, and the Demon Prince simply by carrying it in your pack!

---

### 16. Elven Chain
- **OBJ ID:** `92` (`OBJ.OELVENCHAIN`) | **Mode:** Wear | **Weight:** `15 lbs` | **Spawn:** `uniqueFirst` (`5.83%`, last priority) | **Sell Value:** `10,000 gp`
- **Exact Mechanics:**
  - **When worn:** Grants **`15 AC`** (`+arg`)—the **highest base AC armor in the game** (`Stainless Plate` is `12 AC`, `Plate Armor` is `10 AC`).
  - **Immune to rust:** Not listed in `RUST_ARMOR`, so Rust Monsters cannot corrode it!
- **Risks / Caveats / Quirks:**
  - Weighs only **`15 lbs`** (compared to `40 lbs` for Plate Armor / Stainless Plate), making pit traps and climbing the Volcano shaft far safer.
  - Because it is listed **last** in `uniqueFirst`, it only rolls on floors where none of the 9 earlier relics hit their `5.83%` roll.
- **Strategic Advice:**
  - Best body armor in ULarn—enchant it safely up to `+9` with `Scroll of Enchant Armor` for `24 AC` at just `15 lbs`!
- **Suggested Item Info Dialog Summary:**
  > Best armor in the game: 15 AC, lightweight (15 lbs), and completely immune to Rust Monsters. Enchant safely up to +9 for 24 AC.

---

## Detailed Encyclopedia — Part C: Special Non-Unique Relics & Gear (`3` items)

These 3 items are not unique-flagged (`worldFlags`) drops, so they can be bought in the DND Store (or dropped/rolled multiple times), but have special relic-like mechanics players frequently misunderstand:

### 17. Lance of Death
- **OBJ ID:** `65` (`OBJ.OLANCE`) | **Mode:** Wield | **Weight:** `15 lbs` | **Source:** Rambo (`h`) starter / DND Store (`200,000 gp`, qty 1) | **Sell Value:** `40,000 gp` *(Rambo cannot sell)*
- **Exact Mechanics:**
  - **When wielded:** Sets `passives.lanceDeath = true`, `20 WC` (`+arg`).
  - In `fullHit()`: returns **`10,000` damage** on every melee hit against all standard monsters (`monId < 57`), 1-shotting anything short of Demon Lords!
  - Against **Demon Lords, Demon Prince, and Lucifer (`monId >= 57`)**: damage in `hitMon()` is **overridden down to `300` per hit** (`"Your Lance of Death merely tickles the ...!"`).
- **Risks / Caveats / Quirks:**
  - **Still requires passing `toHit`!** Low-level / low-DEX Rambo (`3 DEX`, `20 WC`) will miss often until raising `DEX` / `level` / enchantment.
  - **Dullable (`DULLABLE_WEAPONS`):** Can dull and disintegrate at `-10`.
  - **Rambo lock:** Rambo cannot sell his starting Lance at the Trading Post (`getTradeValue` returns `-2`: `"Rambo wouldn't part with his Lance of Death!"`).
- **Strategic Advice:**
  - Instant-kill machine for clearing Dungeon `1..15` (and Dragons/Nagas), though `Slayer` (`10,000` dmg vs Demons) is much faster against Demon Lords and Lucifer (`300` dmg/hit takes ~110 hits on Lucifer!).
- **Suggested Item Info Dialog Summary:**
  > Legendary weapon (20 WC, can dull). Deals 10,000 damage per hit to all non-demon-lord enemies, but drops to 300 damage against Demon Lords and Lucifer. (Still requires high DEX/level to hit!)

---

### 18. Amulet of Invisibility
- **OBJ ID:** `45` (`OBJ.OAMULET`) | **Mode:** Passive (pack) | **Weight:** `1 lb` | **Source:** DND Store (`4,000 gp`, stocked at `+5`, qty 1) | **Sell Value:** `800 gp` (`+0`) / `5,324 gp` (`+5`)
- **Exact Mechanics:**
  - Does **NOT** make you passively invisible! Instead provides **two passive effects** while in your pack:
    1. **Boosts `Invisibility` (`inv`) spell duration:** Adds `(it.arg + 1) * 128` turns per amulet on every `inv` cast (so the DND Store's `+5` amulet adds **`+768` turns** per cast!). Stacks across multiple amulets.
    2. **Freezes `See Invisible` (`timers.seeInvis`):** In `regen()` ([game.js](file:///home/chat/repos/ularn/src/engine/game.js#L3897)), `timers.seeInvis` never decrements while you carry an Amulet of Invisibility—making a `Potion of See Invisible` permanent!
- **Risks / Caveats / Quirks:**
  - Biggest trap in the DND Store for new players: buying it expecting permanent invisibility like NetHack's cloak/ring of invisibility! You still need the **`inv`** spell (`Invisibility`) to turn invisible.
- **Strategic Advice:**
  - Worth 4,000 gp if you know the `inv` spell or want permanent `See Invisible` from a single potion. Note that its `+5` bonus makes it vulnerable to Disenchantress (`arg > 0`)!
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Does NOT make you invisible on its own! Instead adds +(arg+1)×128 turns (+768 at +5) to every Invisibility (inv) spell cast, and prevents an active See Invisible potion from expiring.

---

### 19. Belt of Striking
- **OBJ ID:** `40` (`OBJ.OBELT`) | **Mode:** Passive (pack) + optional Wield | **Weight:** `4 lbs` | **Source:** DND Store (`2,800 gp`, `+0`, qty 1) / `NOBJ_TAB` (`0..floor(lev/2)`) / `fRoom` (`lev >= 4`, `1.32%`, `0..6`) | **Sell Value:** `560 gp` (`+0`) / `877 gp` (`+1`) / `5,740 gp` (`+6`)
- **Exact Mechanics:**
  - **Passive in pack:** In `recalc()`, adds **`(it.arg * 2) + 2` WC** simply by sitting in your pack (`+2 WC` at `+0`, `+4 WC` at `+1`, `+14 WC` at `+6`, `+20 WC` at `+9`!). Stacks across multiple belts!
  - **Optional wield:** `hud.js` shows a `Wield` button for `OBELT`, which grants **`7 + arg` WC** on top of the passive `(arg * 2) + 2` bonus—allowing you to enchant it with `Scroll of Enchant Weapon` (`+2` passive WC per `+1`, or `+3` if wielded!).
- **Risks / Caveats / Quirks:**
  - **Dullable if wielded:** `OBELT` is in `DULLABLE_WEAPONS`, so if you *wield* it against a Rust Monster/Disenchantress/Cube, it can dull or disintegrate at `-10`! Keep it **unwielded in your pack** when fighting with a real weapon (only wield it momentarily to read `Enchant Weapon`).
  - Vulnerable to Disenchantress when `arg > 0`.
- **Strategic Advice:**
  - Much stronger than `Ring of Increase Damage`! Enchanting a `Belt of Striking` up to `+9` gives `+20 WC` passively in your pack for just `4 lbs`, leaving your hands free for `Slayer` or `Sword of Slashing`.
- **Suggested Item Info Dialog Summary:**
  > Passive (works in pack): Adds +(2×enchant + 2) Weapon Class (+2 WC at +0, +4 at +1, etc.) just by carrying it! Can also be wielded (7 WC) or enchanted, though wielding exposes it to dulling.

---

## Design Notes for Future Modern In-Game Artifact Feature

When building the **Item Info dialog** for artifacts and special relics, this research highlights six critical UX points:

1. **Item Info Dialog UX & Entry Points:**
   - **Pack drawer trigger:** Make each item's `.inv-label` (30×30 icon + name + tags) in [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js#L880-L888) a clickable/tappable button with a subtle `ⓘ` cue that opens the **Item Info dialog**.
   - **Reusable overlay:** Render above `#side-drawer` and `#modal-backdrop` so players can inspect items in the **Pack**, **DND Store** (especially `Amulet of Invisibility`, `Belt of Striking`, `Lance of Death`), **Trading Post**, and **floor pickup prompts**.
2. **Display crystal-clear Usage Mode badges:**
   - Tag every item cleanly as **`Passive (works in pack)`**, **`Must Wield`**, **`Must Wear`**, **`Hybrid (Pack Passive + Wield)`**, or **`Floor-Only Active (Drop & Rub)`** (`Brass Lamp`)—eliminating confusion over why `Staff of Power`, `Slayer`, `Sword of Slashing`, `Belt of Striking`, and relics work without equip slots.
3. **Surface hidden penalties, backfires & misconceptions:**
   - Warn clearly on `Bessman's Flailing Hammer`'s **`-10 INT` penalty in pack** (and reassure players their INT returns when dropped).
   - Warn on `Amulet of Invisibility` that it **does not grant passive invisibility**.
   - Warn on `Talisman of the Sphere`'s **`1/23` cast-time self-kill backfire** (`sph`).
   - Show live Bank appraisal value (`getGemAppraisal`) on `The Eye of Larn` inside the dialog, plus a reminder not to sell it before clearing Demon Lords/Lucifer.
   - Note `Brass Lamp`'s floor-only rub rule and `hp >= 3` safety rule against the `10%` angry genie blast (`saveable: false`).
4. **Dulling & rust immunity tags:**
   - Explicitly label **`Immune to Rust`** (`Elven Chain`), **`Immune to Dulling`** (`Sword of Slashing`, `Staff of Power`), vs. **`Can Dull / Shatter at -10`** (`Hammer`, `Vorpal Blade`, `Slayer`, `Lance of Death`, `Belt of Striking` if wielded).
5. **Visual differentiation opportunity:**
   - In [drawTile.js](file:///home/chat/repos/ularn/src/render/tiles/drawTile.js) and [items.js](file:///home/chat/repos/ularn/src/render/tiles/items.js), `Eye of Larn`, `Orb of Enlightenment`, `Orb of Dragon Slaying`, `Elven Chain`, and `Lance of Death` have dedicated sprites, while the other relics (`Scarab`, `Cube`, `Device`, `Hand of Fear`, `Talisman`, `Wand of Wonder`, `Brass Lamp`, `Amulet`, `Belt`) share `drawRelicMedallion` and the 5 powerful artifact weapons share `drawPowerfulWeapon`. Distinct sprites would make floor and pack identification effortless alongside the Item Info dialog.

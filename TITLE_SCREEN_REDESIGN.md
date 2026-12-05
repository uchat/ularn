# Title Screen Redesign — Living Town Courtyard Spec

_Brainstormed: 2026-12-05 (Ready for implementation in a new session)_

---

## 1. Overview & Goals

Replace the static `#title-overlay` form card in [index.html](file:///home/chat/repos/ularn/index.html) with a **living isometric Town Courtyard diorama** rendered directly onto the full-viewport `#game-canvas`, paired with translucent `.hud-panel` overlays matching the in-game UI.

- **Show off the game's art immediately**: All 8 redesigned hero classes (wearing and wielding their actual starting gear), animated Town tilework, and flat Canvas 2D props are front and center on launch.
- **Encourage exploration**: Start with an empty stage so players click around the courtyard, watch heroes walk onto the stage, compare stats/gear, and inspect the graveyard.
- **Stay true to the art style**: Strictly follow `## Art Style Guidelines` in [README.md](file:///home/chat/repos/ularn/README.md) — simple, lightweight, charmingly flimsy flat Canvas 2D shapes with solid fills, soft ground shadows (`rgba(0,0,0,0.32)`), and 2:1 isometric geometry.
- **Work cleanly on both desktop and mobile phones**: Auto-frame the courtyard in the open band between top and bottom HUD panels so heroes, stage, and graveyard stay visible and tappable even in narrow mobile portrait viewports.

---

## 2. Locked-In Design Decisions

| Area | Decision |
| --- | --- |
| **Setting** | Open **Town Courtyard** (~`11×9` isometric cobblestone plaza bordered by Town grass) with **Your Home** in the back-left and a new simple stone **Town Archway** in the back-right. |
| **Default Stage State** | **No hero on stage at launch.** Stats pop-up stays hidden and **"Enter the Caverns of Ularn"** stays disabled (labeled `"Select a Hero"`) until a hero is clicked. A subtle pulsing prompt sits on the empty stage tile. |
| **Continue Saved Game** | Placed in the bottom Expedition Setup panel (`.title-hud-setup`), visually separated from the New Game fields. Hidden when no save exists; always enabled when `UlarnGame.hasSave()` is true (highlighted as the active accent button while no hero is selected), and displays a compact saved-run summary (e.g., `▶ Continue · Adventurer (Lv 4 Dwarf · Dungeon 3)` via `UlarnGame.getSaveSummary()`). |
| **Story Homage** | Keep the authentic 1987 dianthroritis / 400-mobul quest story visible in the top banner, styled compactly on narrow phones so the courtyard keeps ~45–50% of viewport height. |
| **Graveyard Corner** | **5–6 bare dirt pads** + a small wooden signpost off to the right, empty on a fresh browser. Clickable for **Hall of Fame** even when empty. Deaths (`!sc.won`) populate plots with flat tombstones; victories (`sc.won`) add flowers / a golden monument (reserving up to **1–2 spots** for victories so winning runs aren't pushed off-screen by later deaths, filling remaining spots with deaths up to 6 plots total). |
| **Re-clicking Staged Hero** | Keep the hero selected and trigger a playful weapon-swing / idle flourish (`attackAmt = 0.01`, with subtle swing SFX if desired) rather than deselecting. |
| **Launch Transition** | Clicking **"Enter the Caverns of Ularn"** plays a brief (~`0.6s`) send-off where the selected hero turns and jogs from the stage through the **Town Archway**, followed by a quick fade into the live Town map. |
| **Discoverability & Mobile** | Subtle class name labels on canvas beneath/above each hero + generous screen-space hitboxes + hover highlight + `‹` / `›` cycle buttons in the stats HUD (plus `←` / `→` keyboard support). |

---

## 3. Scene Layout, Coordinates & Art Assets

### 3.1 Courtyard Grid (~`11×9` Isometric Tiles)
Render using `gridToIso(gx, gy)` from [isoMath.js](file:///home/chat/repos/ularn/src/render/isoMath.js) and depth-sort all ground props, buildings, heroes, and tombstones by isometric depth (`gx + gy`, with tie-breaking for stage/hero order):

- **Ground tiles**: Reuses `drawFloorTile(ctx, iso.x, iso.y, gx, gy, 'town', groundType, time)` from [terrain.js](file:///home/chat/repos/ularn/src/render/tiles/terrain.js):
  - Outer border tiles: Town grass.
  - Inner plaza (`~9×7`): Cobblestone courtyard.
- **Back-left landmark — Your Home**: Reuses `drawHome(ctx, cx, cy, time)` from [buildings.js](file:///home/chat/repos/ularn/src/render/tiles/buildings.js), visually grounding the dianthroritis / 400-mobul quest story.
- **Back-right landmark — Town Archway**: New flat stone gateway (`drawTownArchway`), serving as the visual exit point when the hero departs into Town.
- **Upper courtyard arc — 8 Hero Lineup Slots**:
  - The 8 playable classes from `CHARACTER_CLASSES` (`Ogre`, `Wizard`, `Klingon`, `Elf`, `Rogue`, `Geek`, `Dwarf`, `Rambo`) stand in a gentle, non-overlapping staggered arc behind the stage facing toward the player (`isBack: false`).
  - Subtle class name pill/label drawn on canvas directly below each waiting hero (or subtly highlighted on hover/selection).
- **Front-center — Raised Stage Tile**:
  - New flat 2:1 isometric stone pedestal/dais (`drawStageTile`) positioned in front of the lineup.
  - When empty: renders a soft pulsing golden/cyan selection ring and subtle `"Select a Hero"` ground/floating prompt.
- **Right corner — Graveyard Plots (5–6 spots + Signpost)**:
  - Fixed grid slots off to the right side of the plaza so tombstones never overlap heroes, the stage, or the archway.
  - Small wooden signpost (`drawGraveyardSignpost`) beside the plots so players immediately recognize the area as clickable for the Hall of Fame even with 0 recorded runs.

### 3.2 New Flat Canvas 2D Props (Create `src/render/tiles/titleProps.js` or keep modular)
All new props must follow the flat Canvas 2D rules (solid polygons/ellipses, soft `rgba(0,0,0,0.32)` ground shadow, no `shadowBlur` or heavy gradients, 2:1 isometric perspective):

1. **`drawStageTile(ctx, cx, cy, { hasHero, hovered, time })`**:
   - Low 2:1 isometric octagonal/diamond stone dais (`drawIsoBox` or layered flat stone diamond faces in warm slate `#475569` / `#64748b` / `#334155`) with a subtle trimmed inner rim (`#facc15` glow alpha pulse when empty or hovered).
2. **`drawTownArchway(ctx, cx, cy, time)`**:
   - Two flat stone pillars aligned along the 2:1 isometric axis with a warm stone arch/lintel bridging them, subtle darker arch shadow beneath, and a tiny warm lantern or cobblestone path leading through into Town.
3. **`drawDirtPad(ctx, cx, cy, hovered)`**:
   - Flat oval/iso-diamond earth patch (`#5c4033` / `#451a03`) with a couple of tiny pebbles; subtle pale rim highlight when hovered.
4. **`drawTombstone(ctx, cx, cy, scoreEntry, hovered)`**:
   - Rounded-top flat weathered stone slab (`#94a3b8` front, `#64748b` side, tiny dark engraved cross/lines) rising from the dirt pad, leaning slightly (`±0.05 rad` seeded by index) for charm.
5. **`drawVictoryMonument(ctx, cx, cy, scoreEntry, hovered)`**:
   - Small gold-trimmed stone plinth (`#facc15` plaque) or bright wildflower cluster (`#4ade80` stems + `#f472b6`/`#facc15` petals) on the dirt pad to celebrate winning runs (`sc.won === true`).
6. **`drawGraveyardSignpost(ctx, cx, cy, hovered)`**:
   - Simple angled wooden post + weathered plaque (`#92400e` / `#b45309`) with tiny engraved trophy/lines, brightening subtly on hover.

---

## 4. Hero Lineup & Simultaneous Walk Choreography

### 4.1 Cached Starting Gear
In the existing [hud.js](file:///home/chat/repos/ularn/src/ui/hud.js#L172-L175), `cls.startItems()` is called inside the animation loop (`animateTitlePreviews`). For the new `titleScene.js`, compute each class's starting gear **once at initialization** (so random starting potions/scrolls aren't rerolled every frame, and there's zero per-frame allocation):
- `wieldObj`: `cls.wield >= 0 && items[cls.wield] ? items[cls.wield].id : 0`
- `wearObj`: `cls.wear >= 0 && items[cls.wear] ? items[cls.wear].id : 0`
- `hasShield`: `false` (no starting class begins with a shield)

Pass directly to `drawHero(ctx, sx, sy, opts)` from [drawHero.js](file:///home/chat/repos/ularn/src/render/hero/drawHero.js#L620).

### 4.2 Per-Hero State Machine
Each of the 8 hero actors tracks:
- `cls`: `CHARACTER_CLASSES` entry
- `slotGx, slotGy`: home lineup coordinates
- `gx, gy`: current interpolated grid coordinates
- `state`: `'idle_lineup' | 'walking_to_stage' | 'on_stage' | 'walking_to_lineup' | 'departing'`
- `walkPhase`, `walkAmt`, `isBack`, `flipX`
- `pathProgress`, `pathDuration`, `curveOffset`, `fromGx`, `fromGy`, `toGx`, `toGy`
- `stepSfxTimer` (emits soft `sound.play('step')` at stride cadence when walking)

### 4.3 Simultaneous Switching & Anti-Overlap Paths
When the player clicks hero **B** while hero **A** is on stage (or mid-walk):
1. **Hero A** transitions immediately to `walking_to_lineup` from its **current** `(gx, gy)` back to `(slotGx, slotGy)`:
   - Set `isBack = true` (since the lineup is behind the stage in isometric depth, hero A faces away as they walk back — showing off the Back-view hair/capes/helmets!).
   - Adjust `flipX` based on horizontal screen delta `dxScreen < 0`.
2. **Hero B** transitions immediately to `walking_to_stage` from its **current** `(gx, gy)` to `(stageGx, stageGy)`:
   - Set `isBack = false` (facing forward toward the camera).
   - Adjust `flipX` based on horizontal screen delta toward the stage.
3. **Crossing choreography**: Give each path a slight lateral quadratic Bezier arc (`curveOffset` perpendicular to the travel vector — e.g. incoming hero curves slightly left/front, returning hero curves slightly right/back) so if two heroes cross simultaneously, they weave cleanly around each other instead of overlapping at the midpoint.
4. **Rapid re-click resilience**: Because transitions start from each hero's current `(gx, gy)`, clicking a third hero **C** before **A**/**B** finish walking smoothly redirects **B** back to its slot and **C** onto the stage with zero snap/teleport.
5. **Arrival**: When `pathProgress >= 1`, snap to destination, reset `walkAmt = 0`, set `isBack = false`, `flipX = false` (facing neatly forward on stage or in lineup).
6. **Re-clicking the already staged hero**: Keep them selected and trigger a playful weapon-swing / flourish animation (`attackAmt = 0.01`) in place.

### 4.4 Launch Send-Off (`"Enter the Caverns of Ularn"`)
1. Disable title UI inputs/buttons and block further hero clicks (`isLaunching = true`).
2. Selected hero enters `departing`, turning toward the **Town Archway** (`isBack: true` if archway is behind the stage, `flipX` matching direction) and jogging briskly (`~0.6s`, `walkAmt = 1`) from the stage through the archway.
3. Optional quick canvas fade-out over the final `~0.18s`.
4. Call `callbacks.onNewGame(selectedClassId, name, difficulty, balance)` and transition cleanly into `game.state === 'playing'`.

*(Note: Clicking **"Continue Saved Game"** skips the send-off and loads immediately via `callbacks.onLoadGame()`.)*

---

## 5. Graveyard & Hall of Fame Integration

### 5.1 Score Data Source
Reads `UlarnGame.loadScores()` from `localStorage` (`ularn_iso_scores_v1`), whose entries (written in [game.js](file:///home/chat/repos/ularn/src/engine/game.js#L3277-L3294)) have shape:
```js
{
  name: string,
  cls: string,
  score: number,
  level: number,
  floor: string,
  won: boolean,
  reason: string,
  date: string, // YYYY-MM-DD
}
```
*(Currently `recordScore()` sorts by `score` descending and caps storage at 20 entries.)*

### 5.2 Plot Mapping & Refresh
- Pre-define **6** fixed graveyard dirt pad coordinates in the right corner + **1** wooden signpost.
- **0 entries**: All 6 pads stay bare dirt; signpost remains clickable to open the (empty) Hall of Fame.
- **1–6+ entries**: Reserve up to **2 spots** for winning runs (`sc.won`, top scores) so victories are never pushed off-screen by deaths, and fill the remaining spots (up to 6 plots total) with deaths (`!sc.won`), assigning each to a dirt pad:
  - `!sc.won` -> renders `drawTombstone`
  - `sc.won` -> renders `drawVictoryMonument`
- **Refresh trigger**: Whenever returning to the title screen (`newGame` -> `gameOver` -> `Return to Title`, or `showTitle()`), rebuild graveyard plot bindings from `UlarnGame.loadScores()` and reset stage selection (or clear `departing` state).

### 5.3 Hover & Click Behavior
- **Hover**: Show a crisp floating canvas or DOM tooltip near the cursor / plot:
  - Populated tombstone/monument: e.g. `Sir Bob (Dwarf) · 12,450 pts — killed by a red dragon on Dungeon 10` (or `Saved daughter (184 mobuls)`).
  - Empty dirt pad / signpost: `"Hall of Fame — Click to view runs"`.
- **Click**: Clicking **any** dirt pad (empty or populated), tombstone, monument, signpost, or the top-right `🏆` HUD button opens the Hall of Fame modal/drawer directly on the title screen.
- **DOM Note**: Currently `#drawer-panel` in [index.html](file:///home/chat/repos/ularn/index.html#L139) is a child of `#hud.hidden`, so it is hidden when `game.state === 'title'`. During implementation, either move `#drawer-panel` outside `#hud` (sibling in `<body>`) or reuse `#modal-backdrop` / a standalone `#scores-modal` so Hall of Fame renders properly on both the title screen and in-game!

---

## 6. Translucent In-Game-Style HUD & Responsive Layout

All title UI cards should use the existing glassmorphic HUD language (`--panel: rgba(11, 17, 30, 0.86)`, `--border: rgba(251, 191, 36, 0.28)`, compact `.hud-panel` styling in [styles.css](file:///home/chat/repos/ularn/styles.css)) instead of an opaque full-screen backdrop.

### 6.1 HUD Regions
1. **Top Banner (`.title-hud-top`)**:
   - Left/Center: Crest (`⚔️`), `THE CAVERNS OF ULARN`, subtitle (`Classic 1987 Roguelike Reimagined in Animated Isometric 2.5D`), and the authentic quest blurb (*"Your daughter has contracted **dianthroritis** and has only **400 mobuls** to live. Descend through 15 dungeon levels and 5 volcanic depths to recover the **Potion of Cure Dianthroritis** and bring it home!"*).
   - Right utility buttons: `🔊` Mute toggle (matching `#btn-mute`) and `🏆` Hall of Fame button (helpful fallback on ultra-narrow screens or keyboard navigation).
2. **Hero Stats Pop-Up (`.title-hud-stats`, hidden until a hero is selected)**:
   - Appears smoothly once a hero is clicked (`classList.remove('hidden')`).
   - Header: `‹` previous-class button, Class Name pill + Tagline, `›` next-class button.
   - Starting HP / SP summary, 6 attribute pills (`STR`, `INT`, `WIS`, `CON`, `DEX`, `CHA`), starting gear list (e.g. `Spear`, `Leather Armor`, `2 Potions`), and starting spells (e.g. `Magic Missile`, `Protection`).
3. **Expedition Setup Panel (`.title-hud-setup`)**:
   - **Hero Name** text input (`maxlength="24"`, default `"Adventurer"`).
   - **Difficulty** select (`0 — Classic Normal` .. `3 — Nightmare`).
   - **Balance Mode** select (`Classic (1987 Authentic)` / `Casual (Balanced)`).
   - **Primary CTA (`#start-game-btn`)**: Disabled and labeled `"Select a Hero"` while no hero is selected; enabled and labeled `"Enter the Caverns of Ularn"` once a hero is chosen.
   - **Secondary CTA (`#continue-game-btn`)**: Placed in the `.title-hud-setup` action area, visually separated from the New Game setup fields (e.g., via a divider or stacked accent row). Hidden when no save exists; always enabled when `UlarnGame.hasSave()` is true, highlighted as the active accent button while no hero is selected, and displaying a compact saved-run summary (`▶ Continue · <Name> (Lv <N> <Class> · <Floor>)`) read from `ularn_iso_save_v1` via a small static helper `UlarnGame.getSaveSummary()`.

### 6.2 Desktop vs. Mobile Portrait Layout
- **Desktop (`> 768px`)**:
  - Top banner centered or docked top-left (`pointer-events: auto` only on panels, `pointer-events: none` on the wrapper so the `#game-canvas` behind remains clickable).
  - Hero Stats Pop-Up docked **bottom-left** (mirroring in-game `.hud-panel.bottom-left` / `.top-left`).
  - Expedition Setup docked **bottom-right** (mirroring in-game `.hud-panel.bottom-right`).
  - Courtyard diorama centers cleanly in the wide middle canvas area.
- **Mobile Portrait (`<= 768px`)**:
  - Top banner switches to a compact layout (smaller crest/title font and condensed 2-line story spacing) so it takes minimal vertical space.
  - Bottom region stacks **Hero Stats** (when visible, compact 2-row summary) above **Expedition Setup** at the bottom edge.
  - **Dynamic Camera Framing (`computeTitleCamera`)**: Measure the actual bounding rectangles (`getBoundingClientRect()`) of the top title HUD and bottom HUD stack, compute the unobstructed middle canvas band (`safeTop` to `safeBottom`, `safeLeft` to `safeRight`), and automatically solve `zoom` + `(camX, camY)` so the entire courtyard (Home, 8 heroes, stage, archway, 6 graveyard plots) fits comfortably inside the open window (~45–50%+ of screen height) without being covered by HUD panels.

---

## 7. Proposed File Architecture

| File | Action | Responsibility |
| --- | --- | --- |
| `src/render/tiles/titleProps.js` | **Create** (or embed in `titleScene.js`) | Flat Canvas 2D renderers for `drawStageTile`, `drawTownArchway`, `drawDirtPad`, `drawTombstone`, `drawVictoryMonument`, `drawGraveyardSignpost`. |
| `src/render/titleScene.js` | **Create** | Courtyard state, hero lineup & walk choreography, cached gear, graveyard binding, dynamic camera auto-fit, screen-space hit-testing (`hitTest(x, y)`), hover state, update/render loop, launch send-off animation. |
| `index.html` | **Update** | Replace `#title-overlay` card with floating title HUD panels (`pointer-events: none` wrapper with `.hud-panel` children); move `#drawer-panel` (or Hall of Fame modal) outside `#hud.hidden` so it works on title screen too. |
| `styles.css` | **Update** | Add styles for `.title-hud-*`, pop-up animation for Hero Stats, compact mobile portrait breakpoints, disabled `"Select a Hero"` CTA state, and canvas hover cursor/tooltip styling. |
| `src/ui/hud.js` | **Update** | Remove 8 mini-preview `<canvas>` loops (`animateTitlePreviews`); bind `‹` / `›` buttons, stats pop-up sync (`showTitleHeroStats(cls)` / `hideTitleHeroStats()`), launch-lock state, and Hall of Fame open/close while in `game.state === 'title'`. |
| `src/main.js` | **Update** | Instantiate `TitleScene`; when `game.state === 'title'`, update/render `titleScene` on `#game-canvas`, route canvas pointer move/click & `←`/`→`/`Enter` keys to `titleScene`, play `'step'` SFX via `sound.play()`, and refresh graveyard/reset stage when returning to title. |
| `src/engine/game.js` | **Minor optional update** | Add a tiny pure static helper `UlarnGame.getSaveSummary()` (peeking `ularn_iso_save_v1` for name/level/class/floor); core engine stays 100% pure and Node-testable. |

---

## 8. Verification Checklist (For Implementation Session)

1. `node --check` on all touched JS files (`src/main.js`, `src/ui/hud.js`, `src/render/titleScene.js`, `src/render/tiles/titleProps.js`).
2. `npm test` passes cleanly (engine/iso/sequencer tests untouched and green).
3. Browser verification on **desktop** (`~1280×800`) and **mobile portrait** (`~390×844`):
   - Launch with empty `localStorage`: no hero on stage, Stats HUD hidden, Start button disabled (`"Select a Hero"`), 6 bare dirt pads + clickable signpost visible.
   - Click hero **A** -> walks onto stage (`isBack: false`), Stats HUD pops up, Start button enables.
   - Click hero **A** again while on stage -> stays selected and plays the weapon-swing flourish in place.
   - Click hero **B** mid-walk -> **A** turns (`isBack: true`) and returns to slot simultaneously while **B** weaves cleanly onto stage without overlapping.
   - Cycle with `‹` / `›` and `←` / `→` keys; verify `Hero Name` typing doesn't trigger arrow shortcuts.
   - Seed `localStorage` with 6+ deaths + victories -> tombstones & victory monuments render on dirt pads (with up to 1–2 victory monuments preserved despite 6+ deaths), hover shows tooltip, click opens Hall of Fame.
   - Click `"Enter the Caverns of Ularn"` -> ~`0.6s` jog through Town Archway -> clean transition into Town (H).
   - Verify `"Continue Saved Game"` renders the saved-run summary (`name`, `level`, `class`, `floor`) in the bottom Setup panel, stays enabled even with an empty stage, and loads immediately without triggering the archway send-off.
   - Die / return to title -> graveyard updates with the new tombstone and stage resets cleanly.

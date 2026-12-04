import { UlarnGame } from './engine/game.js';
import { findPath } from './engine/pathfinding.js';
import { deltaToDirIndex } from './render/isoMath.js';
import { IsoRenderer } from './render/renderer.js';
import { UIController } from './ui/hud.js';
import { showBuildingGallery } from './ui/buildingGallery.js';
import { showMonsterGallery } from './ui/monsterGallery.js';
import { showFixtureGallery } from './ui/fixtureGallery.js';
import { showItemGallery } from './ui/itemGallery.js';
import { showHeroGallery } from './ui/heroGallery.js';
import { showFxGallery } from './ui/fxGallery.js';
import { sound } from './audio.js';
import { splitTurnEvents } from './render/turnSequencer.js';
import { MAXX, MAXY } from './engine/constants.js';

const canvas = document.getElementById('game-canvas');
const minimap = document.getElementById('minimap-canvas');

const game = new UlarnGame();
const renderer = new IsoRenderer(canvas, minimap);

/** Print current diagnostic stats to the browser console and return them. */
globalThis.showStats = function showStats() {
  const stats = game.getDiagnosticStats();
  console.log(`Diagnostic Stats — Walking steps: ${stats.walkingSteps}`);
  return stats;
};

/** Clear all diagnostic stats and return the reset counters. */
globalThis.clearStats = function clearStats() {
  game.clearDiagnosticStats();
  const stats = game.getDiagnosticStats();
  console.log('Diagnostic stats cleared.');
  return stats;
};

/** Open a modal gallery displaying all building and portal designs. */
globalThis.show_building = function show_building() {
  return showBuildingGallery();
};

/** Open a scrollable modal gallery displaying all monster designs. */
globalThis.show_monsters = function show_monsters() {
  return showMonsterGallery();
};

/** Open a scrollable modal gallery displaying all dungeon fixture, door, and trap designs. */
globalThis.show_fixtures = function show_fixtures() {
  return showFixtureGallery();
};

/** Open a scrollable modal gallery displaying all collectible floor item designs. */
globalThis.show_items = function show_items() {
  return showItemGallery();
};

/** Open a modal gallery displaying all playable hero class designs. */
globalThis.show_heroes = function show_heroes() {
  return showHeroGallery();
};

/** Open an interactive modal sandbox to preview combat, trap, fixture, and spell VFX & SFX. */
globalThis.show_fx = function show_fx() {
  return showFxGallery();
};

console.info('Diagnostic console commands available: showStats(), clearStats(), show_building(), show_monsters(), show_fixtures(), show_items(), show_heroes(), show_fx().');

let walkQueue = [];
let walkStepTimer = 0;
let deathDialogTimer = 0;
let pendingBeats = [];

function applyBeatEvents(events) {
  for (const ev of events) {
    if (ev.type === 'sfx') sound.play(ev.name);
    if (ev.type === 'playerDied') {
      walkQueue = [];
      renderer.previewPath = [];
      ui.deferEndgameDialog = true;
      deathDialogTimer = 1.7; // ~0.65s fall animation + ~1.05s dramatic pause
    }
  }
  renderer.processGameEvents(events, game);
}

function flushPendingBeats() {
  if (pendingBeats.length === 0) return;
  while (pendingBeats.length > 0) {
    const beat = pendingBeats.shift();
    applyBeatEvents(beat.events);
  }
  ui.sync();
}

function flushEventsAndSync() {
  const events = game.consumeEvents();
  const beats = splitTurnEvents(events);
  if (beats.length <= 1) {
    if (beats.length === 1) applyBeatEvents(beats[0].events);
    ui.sync();
    return;
  }

  // Defer Game Over dialog immediately if a later beat in this turn is lethal
  if (beats.slice(1).some((b) => b.events.some((ev) => ev.type === 'playerDied'))) {
    walkQueue = [];
    renderer.previewPath = [];
    ui.deferEndgameDialog = true;
  }
  applyBeatEvents(beats[0].events);
  pendingBeats.push(...beats.slice(1));
  ui.sync();
}

const ui = new UIController(game, renderer, {
  onNewGame(classId, name, difficulty, balanceMode) {
    walkQueue = [];
    pendingBeats = [];
    deathDialogTimer = 0;
    ui.deferEndgameDialog = false;
    ui.resetStatTracking();
    game.startNewGame(classId, name, difficulty, balanceMode);
    renderer.snapCameraToPlayer(game);
    flushEventsAndSync();
  },
  onLoadGame() {
    if (game.loadGame()) {
      walkQueue = [];
      pendingBeats = [];
      deathDialogTimer = 0;
      ui.deferEndgameDialog = false;
      ui.resetStatTracking();
      renderer.snapCameraToPlayer(game);
      flushEventsAndSync();
    }
  },
  onWait() {
    flushPendingBeats();
    if (game.state !== 'playing') return;
    walkQueue = [];
    game.waitTurn();
    flushEventsAndSync();
  },
  onSearch() {
    flushPendingBeats();
    if (game.state !== 'playing') return;
    walkQueue = [];
    game.identifyTraps();
    flushEventsAndSync();
  },
  onCloseDoor() {
    flushPendingBeats();
    if (game.state !== 'playing') return;
    walkQueue = [];
    game.closeDoor();
    flushEventsAndSync();
  },
  onTeleport() {
    flushPendingBeats();
    if (game.state !== 'playing') return;
    walkQueue = [];
    game.selfTeleportCommand();
    flushEventsAndSync();
  },
  onToggleMute() {
    return sound.toggleMute();
  },
  onResolvePrompt(key) {
    flushPendingBeats();
    if (game.state !== 'playing') return;
    walkQueue = [];
    game.resolvePrompt(key);
    flushEventsAndSync();
  },
  onBeforeAction() {
    flushPendingBeats();
    return game.state === 'playing';
  },
  onFlush() {
    flushEventsAndSync();
  },
  onCycleWallMode() {
    renderer.cycleWallMode();
    const btn = document.getElementById('btn-walls');
    if (btn) btn.textContent = `🧱 ${renderer.getWallModeLabel()}`;
    game.addLog(`Wall view mode: ${renderer.getWallModeLabel()}.`, 'info');
    ui.sync();
  },
});

// ==================== KEYBOARD CONTROLS ====================

// Isometric-friendly directional mapping:
// Standard grid dirs (1:S, 2:E, 3:N, 4:W, 5:NE, 6:NW, 7:SE, 8:SW)
// With WASD / Arrows aligned naturally to the isometric screen axes:
//   W / ArrowUp    -> up-left on screen (NW: dir 6) OR North (dir 3)?
// Let's check: in 2:1 iso, grid (x-1, y-1) moves STRAIGHT UP on screen!
// Grid (x+1, y+1) moves STRAIGHT DOWN on screen!
// Grid (x+1, y-1) moves STRAIGHT RIGHT on screen!
// Grid (x-1, y+1) moves STRAIGHT LEFT on screen!
// And diagonals Q/E/Z/X (or classic h/j/k/l/y/u/b/n) cover all 8 directions!
// Wait: for Arrow keys & WASD, mapping screen-up = (-1,-1), screen-down = (+1,+1), screen-right = (+1,-1), screen-left = (-1,+1)
// feels SO natural in isometric! Wait — what about 1-tile-wide orthogonal corridors in Ularn's mazes?
// IMPORTANT INSIGHT!
// Ularn's mazes (both Umaps and eat()) are carved along ORTHOGONAL grid axes (N/S/E/W: dx=±1,dy=0 and dx=0,dy=±1)!
// In 2:1 isometric view:
//   N (0, -1) goes up-right
//   S (0, +1) goes down-left
//   E (+1, 0) goes down-right
//   W (-1, 0) goes up-left
// If W/Up moved (-1,-1), pressing Up in a horizontal/vertical corridor would immediately hit a wall!
// Whereas mapping W/Up -> N (0,-1) or W (-1,0) lets players walk cleanly along corridors!
// Even better:
//   W / ArrowUp    -> North (0, -1) [dir 3]
//   S / ArrowDown  -> South (0, +1) [dir 1]
//   D / ArrowRight -> East  (+1, 0) [dir 2]
//   A / ArrowLeft  -> West  (-1, 0) [dir 4]
//   Q / y -> NW (-1, -1) [dir 6]
//   E / u -> NE (+1, -1) [dir 5]
//   Z / b -> SW (-1, +1) [dir 8] (note: Shift+Z = Teleport)
//   X / n -> SE (+1, +1) [dir 7]
//   Classic Vi-keys: h(4), j(1), k(3), l(2), y(6), u(5), b(8), n(7)
//   Numpad 1..9 also supported!
//   PLUS click-to-walk on any tile automatically navigates corridors with A*!

const DIR_KEYS = {
  ArrowUp: 3, w: 3, k: 3, '8': 3,
  ArrowDown: 1, s: 1, j: 1, '2': 1,
  ArrowRight: 2, d: 2, l: 2, '6': 2,
  ArrowLeft: 4, a: 4, h: 4, '4': 4,
  y: 6, q: 6, '7': 6,
  u: 5, e: 5, '9': 5,
  b: 8, '1': 8,
  n: 7, '3': 7,
};

window.addEventListener('keydown', (ev) => {
  if (game.state !== 'playing') return;
  if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'SELECT' || ev.target.tagName === 'TEXTAREA')) {
    return;
  }

  if (ev.key === 'Escape') {
    if (game.pendingDirection) { game.cancelAim(); ui.sync(); return; }
    if (game.pendingModal || ui.activeDrawer) { ui.closeAllOverlays(); return; }
    if (game.pendingPrompt) { game.pendingPrompt = null; ui.sync(); return; }
    return;
  }

  if (game.pendingModal) return;

  // Fast-forward any pending combat beats when the player issues a new gameplay command
  if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && (DIR_KEYS[ev.key] || game.pendingPrompt || 'icC^.Z'.includes(ev.key))) {
    flushPendingBeats();
    if (game.state !== 'playing') return;
  }

  // If a context prompt is active (e.g., [G] Go Inside, [T] Take, [D] Drink), check prompt hotkeys first
  if (game.pendingPrompt && !ev.ctrlKey && !ev.metaKey && !ev.altKey && ev.key.length === 1) {
    const handled = game.resolvePrompt(ev.key);
    if (handled) {
      ev.preventDefault();
      walkQueue = [];
      flushEventsAndSync();
      return;
    }
  }

  // UI drawer & utility shortcuts
  if (ev.key === 'i') { ui.toggleDrawer('inventory'); return; }
  if (ev.key === 'c') { ui.toggleDrawer('spells'); return; }
  if (ev.key === 'C') { walkQueue = []; game.closeDoor(); flushEventsAndSync(); return; }
  if (ev.key === '^') { walkQueue = []; game.identifyTraps(); flushEventsAndSync(); return; }
  if (ev.key === '.') { walkQueue = []; game.waitTurn(); flushEventsAndSync(); return; }
  if (ev.key === 'Z') { walkQueue = []; game.selfTeleportCommand(); flushEventsAndSync(); return; }
  if (ev.key === 'S') { game.saveGame(); ui.sync(); return; }
  if (ev.key === 'v' || ev.key === 'V') {
    renderer.cycleWallMode();
    const btn = document.getElementById('btn-walls');
    if (btn) btn.textContent = `🧱 ${renderer.getWallModeLabel()}`;
    game.addLog(`Wall view mode: ${renderer.getWallModeLabel()}.`, 'info');
    ui.sync();
    return;
  }
  if (ev.key === '?') { ui.toggleDrawer('help'); return; }
  if (ev.key === '=') {
    const pw = window.prompt('Enter Wizard Mode password (hint: main(){}):');
    if (pw === 'main(){}') {
      game.wizard = !game.wizard;
      if (game.wizard) {
        const lv = game.currentLevel;
        for (let y = 0; y < MAXY; y++) for (let x = 0; x < MAXX; x++) lv.know[x][y] = 1;
        game.addLog('Wizard Mode enabled! Entire floor revealed.', 'magic');
      } else {
        game.addLog('Wizard Mode disabled.', 'info');
      }
      ui.sync();
    }
    return;
  }

  const dir = DIR_KEYS[ev.key];
  if (dir) {
    ev.preventDefault();
    walkQueue = [];
    renderer.previewPath = [];
    game.moveDir(dir);
    flushEventsAndSync();
  }
});

// ==================== MOUSE CLICK-TO-WALK, PAN & ZOOM ====================

let isDragging = false;
let dragStart = { x: 0, y: 0, panX: 0, panY: 0 };

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('mousedown', (ev) => {
  if (game.state !== 'playing' || game.pendingModal) return;
  if (ev.button === 2 || ev.button === 1) {
    isDragging = true;
    dragStart = { x: ev.clientX, y: ev.clientY, panX: renderer.cam.panOffsetX, panY: renderer.cam.panOffsetY };
    return;
  }
  if (ev.button !== 0) return;

  flushPendingBeats();
  if (game.state !== 'playing') return;

  const tile = renderer.pickTile(ev.clientX, ev.clientY);
  if (tile.x < 0 || tile.x >= MAXX || tile.y < 0 || tile.y >= MAXY) return;
  renderer.setHoveredTile(tile, true);

  // If aiming a spell, compute direction from player to clicked tile
  if (game.pendingDirection) {
    const dir = deltaToDirIndex(tile.x - game.px, tile.y - game.py);
    if (dir > 0) {
      game.castSpellInDirection(dir);
      flushEventsAndSync();
    }
    return;
  }

  // Click on player's own tile -> wait or re-trigger prompt
  if (tile.x === game.px && tile.y === game.py) {
    walkQueue = [];
    if (game.currentLevel.item[game.px][game.py]) {
      game.lookForObject();
    } else {
      game.waitTurn();
    }
    flushEventsAndSync();
    return;
  }

  // Reset manual pan when issuing a walk command
  renderer.cam.panOffsetX = 0;
  renderer.cam.panOffsetY = 0;

  // Adjacent tile -> immediate single step / melee attack
  if (Math.abs(tile.x - game.px) <= 1 && Math.abs(tile.y - game.py) <= 1) {
    walkQueue = [];
    const dir = deltaToDirIndex(tile.x - game.px, tile.y - game.py);
    if (dir > 0) {
      game.moveDir(dir);
      flushEventsAndSync();
    }
    return;
  }

  // Distant tile -> A* pathfind and walk smoothly!
  const path = findPath(game.currentLevel, game.px, game.py, tile.x, tile.y, game.timers.wtw > 0, true);
  if (path && path.length > 0) {
    walkQueue = path;
    renderer.previewPath = path.slice();
    walkStepTimer = 0; // start stepping immediately
  }
});

window.addEventListener('mousemove', (ev) => {
  if (game.state !== 'playing') return;
  if (isDragging) {
    const dx = (ev.clientX - dragStart.x) / renderer.cam.zoom;
    const dy = (ev.clientY - dragStart.y) / renderer.cam.zoom;
    renderer.cam.panOffsetX = dragStart.panX - dx;
    renderer.cam.panOffsetY = dragStart.panY - dy;
    return;
  }
  const rect = canvas.getBoundingClientRect();
  if (ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
    renderer.setHoveredTile(renderer.pickTile(ev.clientX, ev.clientY));
  } else {
    renderer.setHoveredTile(null);
  }
});

window.addEventListener('mouseup', () => {
  isDragging = false;
});

canvas.addEventListener('wheel', (ev) => {
  if (game.state !== 'playing') return;
  ev.preventDefault();
  renderer.setZoomDelta(ev.deltaY < 0 ? 0.14 : -0.14);
}, { passive: false });

// ==================== MAIN 60FPS ANIMATION LOOP ====================

let lastTs = performance.now();

function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;

  if (game.state === 'title') {
    ui.animateTitlePreviews(ts / 1000);
  } else {
    // Play out staggered combat beats before advancing queued auto-walk
    if (pendingBeats.length > 0) {
      pendingBeats[0].delay -= dt;
      while (pendingBeats.length > 0 && pendingBeats[0].delay <= 0) {
        const leftover = pendingBeats[0].delay;
        const beat = pendingBeats.shift();
        applyBeatEvents(beat.events);
        if (pendingBeats.length > 0) pendingBeats[0].delay += leftover;
      }
      if (pendingBeats.length === 0) {
        ui.sync();
      }
    }

    // Advance queued click-to-walk steps smoothly synced with walk animation
    if (pendingBeats.length === 0 && walkQueue.length > 0 && game.state === 'playing' && !game.pendingModal && !game.pendingPrompt) {
      walkStepTimer -= dt;
      if (walkStepTimer <= 0) {
        const next = walkQueue.shift();
        renderer.previewPath = walkQueue.slice();
        const dir = deltaToDirIndex(next.x - game.px, next.y - game.py);
        const hpBefore = game.stats.hp;
        const lvBefore = game.level;
        const moved = dir > 0 ? game.moveDir(dir) : false;
        flushEventsAndSync();
        walkStepTimer = 0.145; // matches smooth stride tempo!
        // Stop auto-walk if blocked, took damage, changed floors, or stepped on an interactive prompt
        if (!moved || game.stats.hp < hpBefore || game.level !== lvBefore || game.pendingPrompt) {
          walkQueue = [];
          renderer.previewPath = [];
        }
      }
    }

    // Reveal the Game Over summary dialog once the death fall animation + pause finishes
    if (deathDialogTimer > 0) {
      deathDialogTimer -= dt;
      if (deathDialogTimer <= 0) {
        deathDialogTimer = 0;
        ui.deferEndgameDialog = false;
        ui.sync();
      }
    }

    renderer.update(dt, game);
    renderer.render(game);
  }

  requestAnimationFrame(frame);
}

ui.sync();
requestAnimationFrame(frame);

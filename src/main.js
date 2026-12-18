import { UlarnGame } from './engine/game.js';
import { findPath } from './engine/pathfinding.js';
import { deltaToDirIndex } from './render/isoMath.js';
import { IsoRenderer } from './render/renderer.js';
import { TitleScene } from './render/titleScene.js';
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
import { is_debug as checkIsDebug } from './debug.js';
import { initDebugToolbar } from './ui/debugToolbar.js';
import { FEATURES } from './features.js';
import { HoldRepeatController, captureHoldPreState, HOLD_REPEAT_INTERVAL } from './holdRepeat.js';
import { TouchGestureController } from './touchGestures.js';

const canvas = document.getElementById('game-canvas');
const minimap = document.getElementById('minimap-canvas');

const game = new UlarnGame();
const renderer = new IsoRenderer(canvas, minimap, FEATURES);
const titleScene = new TitleScene(canvas, {
  onSelectHero(cls) {
    ui.showTitleHeroStats(cls);
  },
  onSfx(name) {
    sound.play(name);
  },
});

/** Return true only when hosted on the local machine (localhost, 127.0.0.1, ::1, etc.). */
function is_debug() {
  return checkIsDebug();
}
globalThis.is_debug = is_debug;

/** Print current diagnostic stats to the browser console and return them. */
globalThis.showStats = function showStats() {
  if (!is_debug()) return;
  const stats = game.getDiagnosticStats();
  const curseList = Object.values(stats.curses || {});
  const activeCurses = curseList.filter((c) => c.active);
  const activeSummary = activeCurses.length > 0
    ? activeCurses
      .map((c) => `${c.name} (${c.remainingTurns} ${c.remainingTurns === 1 ? 'turn' : 'turns'}, ${c.source})`)
      .join(', ')
    : 'none';
  console.log(
    `Diagnostic Stats — Walking steps: ${stats.walkingSteps} | Active curses (${activeCurses.length}/${curseList.length}): ${activeSummary}`,
  );
  const rows = curseList.map((c) => ({
    curse: c.name,
    key: c.key,
    status: c.status,
    remainingTurns: c.remainingTurns,
    source: c.source ?? '-',
    affectedByTimeWarp: c.affectedByTimeWarp ? 'yes' : 'no',
    effect: c.effect,
  }));
  if (typeof console.table === 'function') {
    console.table(rows);
  } else {
    console.log(rows);
  }
  return stats;
};

/** Clear all diagnostic stats and return the reset counters. */
globalThis.clearStats = function clearStats() {
  if (!is_debug()) return;
  game.clearDiagnosticStats();
  const stats = game.getDiagnosticStats();
  console.log('Diagnostic stats cleared.');
  return stats;
};

/** Open a modal gallery displaying all building and portal designs. */
globalThis.show_building = function show_building() {
  if (!is_debug()) return;
  return showBuildingGallery();
};

/** Open a scrollable modal gallery displaying all monster designs. */
globalThis.show_monsters = function show_monsters() {
  if (!is_debug()) return;
  return showMonsterGallery();
};

/** Open a scrollable modal gallery displaying all dungeon fixture, door, and trap designs. */
globalThis.show_fixtures = function show_fixtures() {
  if (!is_debug()) return;
  return showFixtureGallery();
};

/** Open a scrollable modal gallery displaying all collectible floor item designs. */
globalThis.show_items = function show_items() {
  if (!is_debug()) return;
  return showItemGallery();
};

/** Open a modal gallery displaying all playable hero class designs. */
globalThis.show_heroes = function show_heroes() {
  if (!is_debug()) return;
  return showHeroGallery();
};

/** Open an interactive modal sandbox to preview combat, trap, fixture, and spell VFX & SFX. */
globalThis.show_fx = function show_fx() {
  if (!is_debug()) return;
  return showFxGallery();
};

if (is_debug()) {
  console.info('Diagnostic console commands available: is_debug(), showStats(), clearStats(), show_building(), show_monsters(), show_fixtures(), show_items(), show_heroes(), show_fx().');
  initDebugToolbar();
}

let walkQueue = [];
let walkStepTimer = 0;
let deathDialogTimer = 0;
let pendingBeats = [];
const holdRepeat = new HoldRepeatController(FEATURES);
const touchGestures = new TouchGestureController(FEATURES);

function cancelHoldRepeat(pointerId = null) {
  holdRepeat.cancel(pointerId);
  if (!holdRepeat.isActive) renderer.holdIndicator = null;
}

function cancelTouchGestures() {
  touchGestures.reset();
  if (!holdRepeat.isActive) renderer.holdIndicator = null;
}

function clearWalkQueue() {
  walkQueue = [];
  renderer.previewPath = [];
}

function applyBeatEvents(events) {
  for (const ev of events) {
    if (ev.type === 'sfx') sound.play(ev.name);
    if (ev.type === 'playerDied') {
      clearWalkQueue();
      cancelHoldRepeat();
      cancelTouchGestures();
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

let beforeUnloadAttached = false;

function handleBeforeUnload(ev) {
  if (!game.shouldConfirmUnload()) return;
  ev.preventDefault();
  ev.returnValue = '';
}

function syncBeforeUnloadGuard() {
  const shouldGuard = game.shouldConfirmUnload();
  if (shouldGuard && !beforeUnloadAttached) {
    window.addEventListener('beforeunload', handleBeforeUnload);
    beforeUnloadAttached = true;
  } else if (!shouldGuard && beforeUnloadAttached) {
    window.removeEventListener('beforeunload', handleBeforeUnload);
    beforeUnloadAttached = false;
  }
}

function flushEventsAndSync() {
  syncBeforeUnloadGuard();
  const events = game.consumeEvents();
  const beats = splitTurnEvents(events);
  if (beats.length <= 1) {
    if (beats.length === 1) applyBeatEvents(beats[0].events);
    ui.sync();
    return events;
  }

  // Defer Game Over dialog immediately if a later beat in this turn is lethal
  if (beats.slice(1).some((b) => b.events.some((ev) => ev.type === 'playerDied'))) {
    clearWalkQueue();
    cancelHoldRepeat();
    cancelTouchGestures();
    ui.deferEndgameDialog = true;
  }
  applyBeatEvents(beats[0].events);
  pendingBeats.push(...beats.slice(1));
  ui.sync();
  return events;
}

function startNewRun(classId, name, difficulty, balanceMode) {
  clearWalkQueue();
  pendingBeats = [];
  isDragging = false;
  dragPointerId = null;
  dragMode = null;
  cancelHoldRepeat();
  cancelTouchGestures();
  deathDialogTimer = 0;
  ui.deferEndgameDialog = false;
  ui.activeDrawer = null;
  ui.resetDiaryState();
  ui.hideTitleTooltip();
  ui.setTitleLaunching(false);
  ui.resetStatTracking();
  ui.clearLogToasts();
  canvas.style.cursor = '';
  game.startNewGame(classId, name, difficulty, balanceMode);
  renderer.snapCameraToPlayer(game);
  flushEventsAndSync();
}

function loadSavedRun(classId) {
  if (!game.loadGame(classId)) return false;
  clearWalkQueue();
  pendingBeats = [];
  isDragging = false;
  dragPointerId = null;
  dragMode = null;
  cancelHoldRepeat();
  cancelTouchGestures();
  deathDialogTimer = 0;
  ui.deferEndgameDialog = false;
  ui.activeDrawer = null;
  ui.resetDiaryState();
  ui.hideTitleTooltip();
  ui.setTitleLaunching(false);
  ui.resetStatTracking();
  ui.clearLogToasts();
  canvas.style.cursor = '';
  renderer.snapCameraToPlayer(game);
  flushEventsAndSync();
  return true;
}

const ui = new UIController(game, renderer, {
  onCycleHero(delta) {
    titleScene.cycleHero(delta);
  },
  onRequestLaunch(classId, name, difficulty, balanceMode) {
    const activeClassId = titleScene.selectedClassId || classId;
    if (titleScene.isLaunching || !activeClassId) return;
    ui.activeDrawer = null;
    ui.renderDrawer();
    ui.hideTitleTooltip();
    ui.setTitleLaunching(true);
    const started = titleScene.startLaunch(() => {
      startNewRun(activeClassId, name, difficulty, balanceMode);
    });
    if (!started) ui.setTitleLaunching(false);
  },
  onNewGame(classId, name, difficulty, balanceMode) {
    startNewRun(classId, name, difficulty, balanceMode);
  },
  onLoadGame(classId) {
    const activeClassId = classId || titleScene.selectedClassId;
    if (titleScene.isLaunching || !activeClassId || !UlarnGame.hasSave(activeClassId)) return;
    ui.activeDrawer = null;
    ui.renderDrawer();
    ui.hideTitleTooltip();
    ui.setTitleLaunching(true);
    const started = titleScene.startLaunch(() => {
      if (!loadSavedRun(activeClassId)) {
        ui.setTitleLaunching(false);
      }
    }, activeClassId);
    if (!started) {
      ui.setTitleLaunching(false);
      loadSavedRun(activeClassId);
    }
  },
  onReturnToTitle() {
    clearWalkQueue();
    pendingBeats = [];
    isDragging = false;
    dragPointerId = null;
    dragMode = null;
    cancelHoldRepeat();
    cancelTouchGestures();
    deathDialogTimer = 0;
    ui.deferEndgameDialog = false;
    ui.activeDrawer = null;
    ui.resetDiaryState();
    ui.hideTitleTooltip();
    game.state = 'title';
    syncBeforeUnloadGuard();
    canvas.style.cursor = 'default';
    ui.resetTitleSelection();
    titleScene.resetForTitle();
    ui.sync();
  },
  onWait() {
    cancelHoldRepeat();
    cancelTouchGestures();
    flushPendingBeats();
    if (game.state !== 'playing') return;
    clearWalkQueue();
    game.waitTurn();
    flushEventsAndSync();
  },
  onSearch() {
    cancelHoldRepeat();
    cancelTouchGestures();
    flushPendingBeats();
    if (game.state !== 'playing') return;
    clearWalkQueue();
    game.identifyTraps();
    flushEventsAndSync();
  },
  onCloseDoor() {
    cancelHoldRepeat();
    cancelTouchGestures();
    flushPendingBeats();
    if (game.state !== 'playing') return;
    clearWalkQueue();
    game.closeDoor();
    flushEventsAndSync();
  },
  onTeleport() {
    cancelHoldRepeat();
    cancelTouchGestures();
    flushPendingBeats();
    if (game.state !== 'playing') return;
    clearWalkQueue();
    game.selfTeleportCommand();
    flushEventsAndSync();
  },
  onToggleMute() {
    return sound.toggleMute();
  },
  onResolvePrompt(key) {
    cancelHoldRepeat();
    cancelTouchGestures();
    flushPendingBeats();
    if (game.state !== 'playing') return;
    clearWalkQueue();
    game.resolvePrompt(key);
    flushEventsAndSync();
  },
  onBeforeAction() {
    cancelHoldRepeat();
    cancelTouchGestures();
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
  if (document.querySelector('dialog[open]')) return;
  if (game.state === 'title') {
    if (ui.isTitleInfoOpen()) return;
    if (ev.key === 'Escape' && ui.activeDrawer) {
      ui.closeAllOverlays();
      return;
    }
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'SELECT' || ev.target.tagName === 'TEXTAREA')) {
      return;
    }
    if (ui.activeDrawer || titleScene.isLaunching) return;
    if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      titleScene.cycleHero(-1);
      return;
    }
    if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      titleScene.cycleHero(1);
      return;
    }
    if (ev.key === 'Enter' && titleScene.hasStagedHero() && ev.target?.tagName !== 'BUTTON') {
      ev.preventDefault();
      if (titleScene.getSaveSummaryFor(titleScene.selectedClassId)) {
        ui.triggerContinueGame(titleScene.selectedClassId);
      } else {
        ui.triggerStartGame();
      }
    }
    return;
  }

  if (game.state !== 'playing') return;
  if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'SELECT' || ev.target.tagName === 'TEXTAREA')) {
    return;
  }

  if (ev.key === 'Escape') {
    if (game.pendingDirection) { game.cancelAim(); ui.sync(); return; }
    if (game.pendingModal || ui.activeDrawer) { ui.closeAllOverlays(); return; }
    if (game.pendingPrompt) { clearWalkQueue(); game.pendingPrompt = null; ui.sync(); return; }
    return;
  }

  if (game.pendingModal) return;

  // Fast-forward any pending combat beats when the player issues a new gameplay command
  if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && (DIR_KEYS[ev.key] || game.pendingPrompt || 'icmMC^.Z'.includes(ev.key))) {
    cancelHoldRepeat();
    cancelTouchGestures();
    flushPendingBeats();
    if (game.state !== 'playing') return;
  }

  // If a context prompt is active (e.g., [G] Go Inside, [T] Take, [D] Drink), check prompt hotkeys first
  if (game.pendingPrompt && !ev.ctrlKey && !ev.metaKey && !ev.altKey && ev.key.length === 1) {
    const handled = game.resolvePrompt(ev.key);
    if (handled) {
      ev.preventDefault();
      clearWalkQueue();
      flushEventsAndSync();
      return;
    }
  }

  // UI drawer & utility shortcuts
  if (ev.key === 'i') { ui.toggleDrawer('inventory'); return; }
  if (ev.key === 'c') { ui.toggleDrawer('spells'); return; }
  if (ev.key === 'm' || ev.key === 'M') { ui.toggleDrawer('diary'); return; }
  if (ev.key === 'C') { clearWalkQueue(); game.closeDoor(); flushEventsAndSync(); return; }
  if (ev.key === '^') { clearWalkQueue(); game.identifyTraps(); flushEventsAndSync(); return; }
  if (ev.key === '.') { clearWalkQueue(); game.waitTurn(); flushEventsAndSync(); return; }
  if (ev.key === 'Z') { clearWalkQueue(); game.selfTeleportCommand(); flushEventsAndSync(); return; }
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
        game.updateSeenDiaryMonsters();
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
    clearWalkQueue();
    game.moveDir(dir);
    flushEventsAndSync();
  }
});

// ==================== POINTER CLICK-TO-WALK, PRESS-AND-HOLD, PAN & ZOOM ====================

let isDragging = false;
let dragPointerId = null;
let dragMode = null; // 'game' | 'title' | null
let dragStart = { x: 0, y: 0, panX: 0, panY: 0 };
let suppressTitleClickUntil = 0;

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function executeTileInteraction(tile, { pointerId, pointerType, clientX, clientY, allowHoldStart }) {
  flushPendingBeats();
  if (game.state !== 'playing') return;
  if (!tile || tile.x < 0 || tile.x >= MAXX || tile.y < 0 || tile.y >= MAXY) return;

  renderer.setHoveredTile(tile, true);

  // If aiming a spell, compute direction from player to clicked/tapped tile
  if (game.pendingDirection) {
    const dir = deltaToDirIndex(tile.x - game.px, tile.y - game.py);
    if (dir > 0) {
      game.castSpellInDirection(dir);
      flushEventsAndSync();
    }
    return;
  }

  // Click/tap on player's own tile -> wait (or re-trigger prompt), with optional hold-to-wait
  if (tile.x === game.px && tile.y === game.py) {
    clearWalkQueue();
    if (game.currentLevel.item[game.px][game.py]) {
      game.lookForObject();
      flushEventsAndSync();
    } else {
      const preState = allowHoldStart ? captureHoldPreState(game) : null;
      game.waitTurn();
      const events = flushEventsAndSync();
      if (allowHoldStart && preState) {
        holdRepeat.startWait({
          pointerId,
          pointerType,
          clientX,
          clientY,
          tileX: tile.x,
          tileY: tile.y,
          preState,
          events,
          game,
        });
      }
    }
    return;
  }

  // Adjacent tile -> recenter and take immediate single step / melee attack (+ press-and-hold on monster)
  if (Math.abs(tile.x - game.px) <= 1 && Math.abs(tile.y - game.py) <= 1) {
    renderer.recenterCamera();
    clearWalkQueue();
    const dir = deltaToDirIndex(tile.x - game.px, tile.y - game.py);
    if (dir > 0) {
      const monId = game.currentLevel.mon[tile.x][tile.y];
      const preState = allowHoldStart && monId > 0 ? captureHoldPreState(game) : null;
      game.moveDir(dir);
      const events = flushEventsAndSync();
      if (allowHoldStart && monId > 0 && preState) {
        holdRepeat.startAttack({
          pointerId,
          pointerType,
          clientX,
          clientY,
          tileX: tile.x,
          tileY: tile.y,
          dir,
          monId,
          preState,
          events,
          game,
        });
      }
    }
    return;
  }

  // Distant tile -> A* pathfind and walk smoothly (only recenter if reachable)
  const path = findPath(
    game.currentLevel,
    game.px,
    game.py,
    tile.x,
    tile.y,
    game.timers.wtw > 0,
    true,
    (x, y, monId) => game.isMonsterVisibleAt(x, y, monId),
  );
  if (path && path.length > 0) {
    if (game.pendingPrompt) {
      game.pendingPrompt = null;
      ui.sync();
    }
    renderer.recenterCamera();
    walkQueue = path;
    renderer.previewPath = path.slice();
    walkStepTimer = 0; // start stepping immediately
  }
}

function computeTouchHoldCandidate(tile) {
  if (game.pendingDirection || game.pendingPrompt || !tile) return null;
  if (tile.x === game.px && tile.y === game.py) {
    if (FEATURES.holdRepeatSelfWait && !game.currentLevel.item[game.px][game.py]) {
      return {
        mode: 'wait',
        tileX: tile.x,
        tileY: tile.y,
        level: game.level,
        playerX: game.px,
        playerY: game.py,
      };
    }
    return null;
  }
  if (Math.abs(tile.x - game.px) <= 1 && Math.abs(tile.y - game.py) <= 1) {
    const monId = game.currentLevel.mon[tile.x][tile.y];
    const dir = deltaToDirIndex(tile.x - game.px, tile.y - game.py);
    if (FEATURES.holdRepeatAttack && monId > 0 && dir > 0) {
      return {
        mode: 'attack',
        tileX: tile.x,
        tileY: tile.y,
        dir,
        monId,
        level: game.level,
        playerX: game.px,
        playerY: game.py,
      };
    }
  }
  return null;
}

function handleTitleTap(clientX, clientY) {
  const hit = titleScene.handleClick(clientX, clientY);
  if (hit?.type === 'hero') {
    ui.hideTitleTooltip();
    titleScene.selectHero(hit.classId);
  } else if (hit?.type === 'graveyard') {
    ui.hideTitleTooltip();
    ui.toggleDrawer('scores');
  } else if (hit?.type === 'archway' && hit.canEnter) {
    ui.hideTitleTooltip();
    if (hit.saveSummary) {
      ui.triggerContinueGame(hit.classId);
    } else {
      ui.triggerStartGame();
    }
  }
}

canvas.addEventListener('pointerdown', (ev) => {
  if (game.state === 'title') {
    if (ui.activeDrawer || ui.isTitleInfoOpen() || titleScene.isLaunching) return;
    if (ev.pointerType === 'touch') {
      touchGestures.onPointerDown({
        pointerId: ev.pointerId,
        clientX: ev.clientX,
        clientY: ev.clientY,
        tile: null,
        holdCandidate: null,
      });
      return;
    }
    if ((ev.button === 2 || ev.button === 1) && ev.isPrimary) {
      isDragging = true;
      dragMode = 'title';
      dragPointerId = ev.pointerId;
      dragStart = {
        x: ev.clientX,
        y: ev.clientY,
        panX: titleScene.cam.panOffsetX,
        panY: titleScene.cam.panOffsetY,
      };
    }
    return;
  }

  if (game.state !== 'playing' || game.pendingModal) return;

  if (ev.pointerType === 'touch') {
    const picked = renderer.pickTile(ev.clientX, ev.clientY);
    const tile = picked.x >= 0 && picked.x < MAXX && picked.y >= 0 && picked.y < MAXY ? picked : null;
    const holdCandidate = tile ? computeTouchHoldCandidate(tile) : null;
    const res = touchGestures.onPointerDown({
      pointerId: ev.pointerId,
      clientX: ev.clientX,
      clientY: ev.clientY,
      tile,
      holdCandidate,
    });
    if (res?.cancelHold) cancelHoldRepeat();
    return;
  }

  if (!ev.isPrimary) {
    cancelHoldRepeat();
    return;
  }
  if (ev.button === 2 || ev.button === 1) {
    cancelHoldRepeat();
    isDragging = true;
    dragMode = 'game';
    dragPointerId = ev.pointerId;
    dragStart = { x: ev.clientX, y: ev.clientY, panX: renderer.cam.panOffsetX, panY: renderer.cam.panOffsetY };
    return;
  }
  if (ev.button !== 0) return;

  cancelHoldRepeat();
  const tile = renderer.pickTile(ev.clientX, ev.clientY);
  executeTileInteraction(tile, {
    pointerId: ev.pointerId,
    pointerType: ev.pointerType,
    clientX: ev.clientX,
    clientY: ev.clientY,
    allowHoldStart: true,
  });
});

canvas.addEventListener('click', (ev) => {
  if (performance.now() < suppressTitleClickUntil) return;
  if (game.state !== 'title' || ui.activeDrawer || ui.isTitleInfoOpen() || titleScene.isLaunching) return;
  handleTitleTap(ev.clientX, ev.clientY);
});

canvas.addEventListener('mouseleave', () => {
  if (game.state === 'title') {
    titleScene.clearHover();
    canvas.style.cursor = 'default';
    ui.hideTitleTooltip();
  }
});

window.addEventListener('pointermove', (ev) => {
  if (game.state === 'title') {
    if (ev.pointerType === 'touch') {
      if (ui.activeDrawer || ui.isTitleInfoOpen() || titleScene.isLaunching) {
        cancelTouchGestures();
        return;
      }
      const res = touchGestures.onPointerMove({
        pointerId: ev.pointerId,
        clientX: ev.clientX,
        clientY: ev.clientY,
      });
      if (res?.type === 'panMove') {
        ui.hideTitleTooltip();
        titleScene.applyTouchPan(res.dx, res.dy);
      } else if (res?.type === 'pinchMove') {
        ui.hideTitleTooltip();
        titleScene.applyTouchPan(res.midX - res.prevMidX, res.midY - res.prevMidY);
      }
      return;
    }
    if (isDragging && dragMode === 'title' && ev.pointerId === dragPointerId) {
      const dx = (ev.clientX - dragStart.x) / titleScene.cam.zoom;
      const dy = (ev.clientY - dragStart.y) / titleScene.cam.zoom;
      ui.hideTitleTooltip();
      titleScene.setPanOffset(dragStart.panX - dx, dragStart.panY - dy);
      return;
    }
    if (ui.activeDrawer || ui.isTitleInfoOpen() || titleScene.isLaunching) {
      titleScene.clearHover();
      canvas.style.cursor = 'default';
      ui.hideTitleTooltip();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const inside = ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom;
    if (!inside) {
      titleScene.clearHover();
      canvas.style.cursor = 'default';
      ui.hideTitleTooltip();
      return;
    }
    const hit = titleScene.handlePointerMove(ev.clientX, ev.clientY);
    const clickable = hit && (hit.type === 'hero' || hit.type === 'graveyard' || (hit.type === 'archway' && hit.canEnter));
    canvas.style.cursor = clickable ? 'pointer' : 'default';
    ui.updateTitleTooltip(hit, ev.clientX, ev.clientY);
    return;
  }
  if (game.state !== 'playing') return;
  if (ev.pointerType === 'touch') {
    if (game.pendingModal) {
      cancelTouchGestures();
      cancelHoldRepeat();
      return;
    }
    const res = touchGestures.onPointerMove({
      pointerId: ev.pointerId,
      clientX: ev.clientX,
      clientY: ev.clientY,
    });
    if (res?.type === 'panMove') {
      cancelHoldRepeat();
      renderer.applyTouchPan(res.dx, res.dy);
    } else if (res?.type === 'pinchMove') {
      cancelHoldRepeat();
      renderer.applyPinchZoom(res.zoomScale, res.prevMidX, res.prevMidY, res.midX, res.midY);
    } else if (res?.type === 'holdMove') {
      const rect = canvas.getBoundingClientRect();
      const inside = ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom;
      const pickedTile = inside ? renderer.pickTile(ev.clientX, ev.clientY) : null;
      holdRepeat.onPointerMove(ev.pointerId, ev.clientX, ev.clientY, pickedTile);
    }
    return;
  }
  if (isDragging && dragMode === 'game' && ev.pointerId === dragPointerId) {
    const dx = (ev.clientX - dragStart.x) / renderer.cam.zoom;
    const dy = (ev.clientY - dragStart.y) / renderer.cam.zoom;
    renderer.setPanOffset(dragStart.panX - dx, dragStart.panY - dy);
    return;
  }
  const rect = canvas.getBoundingClientRect();
  const inside = ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom;
  const pickedTile = inside ? renderer.pickTile(ev.clientX, ev.clientY) : null;
  holdRepeat.onPointerMove(ev.pointerId, ev.clientX, ev.clientY, pickedTile);
  renderer.setHoveredTile(pickedTile);
});

window.addEventListener('pointerup', (ev) => {
  if (ev.pointerType === 'touch') {
    const res = touchGestures.onPointerUp(ev.pointerId, { cancelled: false });
    if (game.state === 'title') {
      if (res) suppressTitleClickUntil = performance.now() + 450;
      if (res?.type === 'tap' && !ui.activeDrawer && !ui.isTitleInfoOpen() && !titleScene.isLaunching) {
        handleTitleTap(res.clientX, res.clientY);
      }
      return;
    }
    if (res?.type === 'tap' && res.tile && game.state === 'playing' && !game.pendingModal) {
      executeTileInteraction(res.tile, {
        pointerId: ev.pointerId,
        pointerType: 'touch',
        clientX: res.clientX,
        clientY: res.clientY,
        allowHoldStart: false,
      });
    } else if (res?.type === 'holdEnd') {
      cancelHoldRepeat(ev.pointerId);
    }
    return;
  }
  if (ev.pointerId === dragPointerId) {
    isDragging = false;
    dragPointerId = null;
    dragMode = null;
  }
  cancelHoldRepeat(ev.pointerId);
});

window.addEventListener('pointercancel', (ev) => {
  if (ev.pointerType === 'touch') {
    const res = touchGestures.onPointerUp(ev.pointerId, { cancelled: true });
    if (game.state === 'title') {
      if (res) suppressTitleClickUntil = performance.now() + 450;
      return;
    }
    if (res?.type === 'holdEnd') {
      cancelHoldRepeat(ev.pointerId);
    }
    return;
  }
  if (ev.pointerId === dragPointerId) {
    isDragging = false;
    dragPointerId = null;
    dragMode = null;
  }
  cancelHoldRepeat(ev.pointerId);
});

window.addEventListener('blur', () => {
  isDragging = false;
  dragPointerId = null;
  dragMode = null;
  cancelHoldRepeat();
  cancelTouchGestures();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    isDragging = false;
    dragPointerId = null;
    dragMode = null;
    cancelHoldRepeat();
    cancelTouchGestures();
  }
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
    titleScene.update(dt);
    titleScene.render();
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

    // Advance touch stationary hold-to-repeat trigger before advancing HoldRepeatController
    const touchRes = touchGestures.update(dt, {
      canTriggerHold:
        game.state === 'playing' &&
        !game.pendingModal &&
        !game.pendingPrompt &&
        !game.pendingDirection &&
        pendingBeats.length === 0,
      isHoldStillValid: (c) => {
        if (game.level !== c.level || game.px !== c.playerX || game.py !== c.playerY) return false;
        if (c.mode === 'attack') return game.currentLevel?.mon?.[c.tileX]?.[c.tileY] === c.monId;
        if (c.mode === 'wait') return !game.currentLevel?.item?.[game.px]?.[game.py];
        return false;
      },
    });
    if (touchRes?.type === 'holdTrigger') {
      const { pointerId, clientX, clientY, tile, holdCandidate } = touchRes;
      flushPendingBeats();
      if (game.state === 'playing') {
        renderer.setHoveredTile(tile, true);
        if (holdCandidate.mode === 'attack') {
          renderer.recenterCamera();
          clearWalkQueue();
          const preState = captureHoldPreState(game);
          game.moveDir(holdCandidate.dir);
          const events = flushEventsAndSync();
          holdRepeat.startAttack({
            pointerId,
            pointerType: 'touch',
            clientX,
            clientY,
            tileX: holdCandidate.tileX,
            tileY: holdCandidate.tileY,
            dir: holdCandidate.dir,
            monId: holdCandidate.monId,
            preState,
            events,
            game,
            initialDelay: HOLD_REPEAT_INTERVAL,
            startRepeating: true,
          });
        } else if (holdCandidate.mode === 'wait') {
          clearWalkQueue();
          const preState = captureHoldPreState(game);
          game.waitTurn();
          const events = flushEventsAndSync();
          holdRepeat.startWait({
            pointerId,
            pointerType: 'touch',
            clientX,
            clientY,
            tileX: holdCandidate.tileX,
            tileY: holdCandidate.tileY,
            preState,
            events,
            game,
            initialDelay: HOLD_REPEAT_INTERVAL,
            startRepeating: true,
          });
        }
      }
    }

    // Advance press-and-hold repeat attack / wait
    holdRepeat.update(dt, {
      game,
      canStep: pendingBeats.length === 0,
      executeTurn: (active) => {
        if (active.mode === 'attack') {
          game.moveDir(active.dir);
        } else {
          game.waitTurn();
        }
        return flushEventsAndSync();
      },
    });
    renderer.holdIndicator = holdRepeat.getIndicator() || touchGestures.getPendingIndicator();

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
        // Stop auto-walk if blocked, didn't reach next tile (e.g. bumped hidden monster/door), took damage, changed floors, or stepped on an interactive prompt
        if (!moved || game.px !== next.x || game.py !== next.y || game.stats.hp < hpBefore || game.level !== lvBefore || game.pendingPrompt) {
          clearWalkQueue();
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
    ui.syncFloatingCenterButton();
  }

  requestAnimationFrame(frame);
}

titleScene.resetForTitle();
canvas.style.cursor = 'default';
ui.sync();
requestAnimationFrame(frame);

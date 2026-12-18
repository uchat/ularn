import { UlarnGame } from '../engine/game.js';
import { DIR_OFF, MONSTERS, MON_ID, OBJ, SPELLS } from '../engine/constants.js';
import { IsoRenderer, HERO_BUFF_SPELL_FX } from '../render/renderer.js';
import { sound } from '../audio.js';

const HERO_X = 20;
const HERO_Y = 8;
const ZOOM_OPTIONS = [1, 1.5, 2];
const MON_ENTRIES = MONSTERS.filter((m) => m.id > 0 && m.name);

const MON_OFFSETS = [
  { label: 'NW', dx: -1, dy: 0 },
  { label: 'NE', dx: 0, dy: -1 },
  { label: 'SE', dx: 1, dy: 0 },
  { label: 'SW', dx: 0, dy: 1 },
];

const SPECIAL_NAMES = {
  1: 'Rust',
  2: 'Light Fire',
  3: 'Fire Breath',
  4: 'STR Sting',
  5: 'Cold Breath',
  6: 'Level Drain',
  7: 'Water Gusher',
  8: 'Steal Gold',
  9: 'Disenchant',
  10: 'Barbed Tail',
  11: 'Confusion Gaze',
  12: 'Random Special',
  13: 'Psionics',
  14: 'Steal Item',
  15: 'Light Bite',
  16: 'Heavy Bite',
};

const QUICK_PRESETS = [
  { label: 'Fire Breath', monId: MON_ID.REDDRAGON },
  { label: 'Light Fire (Hell Hound)', monId: MON_ID.HELLHOUND },
  { label: 'Frost Breath', monId: MON_ID.WHITEDRAGON },
  { label: 'Water Gusher', monId: MON_ID.WATERLORD },
  { label: 'Psionics', monId: MON_ID.PLATINUMDRAGON },
  { label: 'Confusion Gaze', monId: MON_ID.UMBERHULK },
  { label: 'Disenchant', monId: MON_ID.DISENCHANTRESS },
  { label: 'Bite', monId: MON_ID.OSEQUIP },
  { label: 'Barbed Tail', monId: MON_ID.GREENDRAGON },
  { label: 'Theft (Leprechaun)', monId: MON_ID.LEPRECHAUN },
  { label: 'Theft (Nymph)', monId: MON_ID.NYMPH },
  { label: 'STR Sting', monId: MON_ID.ANT },
  { label: 'Level Drain', monId: MON_ID.WRAITH },
  { label: 'Rust', monId: MON_ID.RUSTMONSTER },
  { label: 'Elf Arrow', monId: MON_ID.ELF, style: 'arrow' },
];

let fxDialog = null;
let rafId = null;
let currentZoom = 1.5;
let offsetIdx = 0;
let selectedMonId = MON_ID.WHITEDRAGON;
let sfxMuted = false;
let sandboxGame = null;
let sandboxRenderer = null;

function formatMonsterName(name) {
  return name.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatEventTag(ev) {
  switch (ev.type) {
    case 'sfx':
      return `sfx(${ev.name})`;
    case 'playerHurt':
      return `playerHurt(-${ev.dmg})`;
    case 'monsterAttack':
      return `monsterAttack(${ev.style ? `${ev.style} ` : ''}${ev.hit ? (ev.dmg > 0 ? `-${ev.dmg}` : 'block') : 'miss'})`;
    case 'monsterLunge':
      return `monsterLunge(att:${ev.att})`;
    case 'monsterBreath':
      return `monsterBreath(${ev.element}${ev.dmg > 0 ? ` -${ev.dmg}` : ''})`;
    case 'monsterPsionics':
      return ev.variant
        ? `monsterPsionics(${ev.variant})`
        : `monsterPsionics(${ev.dmg > 0 ? `-${ev.dmg}` : '0'})`;
    case 'monsterTheft':
      return `monsterTheft(${ev.label || 'vanish'})`;
    case 'playerDebuff':
      return `playerDebuff(${ev.label})`;
    case 'playerFall':
      return `playerFall(${ev.dmg > 0 ? `-${ev.dmg}` : 'safe'})`;
    case 'spellFizzle':
      return `spellFizzle(${ev.reason || 'fizzle'})`;
    case 'projectile':
      return ev.style ? `projectile(${ev.style})` : 'projectile';
    case 'aoe':
      return ev.style ? `aoe(${ev.style})` : 'aoe';
    case 'spellCast':
      return ev.code ? `spellCast(${ev.code})` : 'spellCast';
    case 'directSpellFx':
      return ev.style ? `directSpellFx(${ev.style}${ev.reflected ? ' reflected' : ''})` : 'directSpellFx';
    case 'heal':
      return `heal(${ev.target}${ev.amount > 0 ? ` +${ev.amount}` : ''}${ev.source ? ` ${ev.source}` : ''})`;
    case 'playerDrain':
      return `playerDrain(${ev.style || 'drain'}${ev.source ? ` ${ev.source}` : ''})`;
    case 'monsterAppear':
      return `monsterAppear(${ev.monId ? `#${ev.monId}` : ''}${ev.source ? ` ${ev.source}` : ''})`;
    case 'floatingText':
      return `text(${ev.text})`;
    default:
      return ev.type;
  }
}

function createSandboxGame() {
  const g = new UlarnGame();
  g.startNewGame('f', 'FXTester', 0);
  g.enterLevel(1, HERO_X, HERO_Y, false);
  g.wizard = true;

  const lv = g.currentLevel;
  for (let x = HERO_X - 4; x <= HERO_X + 4; x++) {
    for (let y = HERO_Y - 4; y <= HERO_Y + 4; y++) {
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.iarg[x][y] = 0;
      lv.stolen[x][y] = [];
      lv.know[x][y] = 1;
      const isBorder = x === HERO_X - 4 || x === HERO_X + 4 || y === HERO_Y - 4 || y === HERO_Y + 4;
      lv.item[x][y] = isBorder ? OBJ.OWALL : 0;
    }
  }
  g.consumeEvents();
  return g;
}

function prepareStage({ monId = selectedMonId, fixtureAtMon = 0, fixtureAtHero = 0 } = {}) {
  const g = sandboxGame;
  const r = sandboxRenderer;
  const lv = g.currentLevel;
  const off = MON_OFFSETS[offsetIdx];
  const mx = HERO_X + off.dx;
  const my = HERO_Y + off.dy;

  g.state = 'playing';
  g.wizard = true;
  g.px = HERO_X;
  g.py = HERO_Y;
  g.stats.hpMax = 999;
  g.stats.hp = 999;
  g.stats.ac = 0;
  g.stats.str = 14;
  g.stats.gold = 500;
  g.stats.level = 10;
  g.stats.xp = 100000;
  g.stats.lifeProt = 0;
  g.passives.noTheft = 0;
  g.passives.eyeOfLarn = false;
  g.timers.fireResist = 0;
  g.timers.invis = 0;
  g.timers.seeInvis = 0;
  g.timers.cancellation = 0;
  g.timers.undeadPro = 0;
  g.timers.blind = 0;

  r.playerAnim.dying = false;
  r.playerAnim.deathAmt = 0;
  r.playerAnim.thudDone = false;
  r.playerAnim.hurtFlash = 0;
  r.playerAnim.hurtFlashColor = '#ffffff';
  r.playerAnim.gx = HERO_X;
  r.playerAnim.gy = HERO_Y;
  r.playerAnim.fromX = HERO_X;
  r.playerAnim.fromY = HERO_Y;
  r.playerAnim.toX = HERO_X;
  r.playerAnim.toY = HERO_Y;
  r.playerAnim.t = 1;
  r.monAnims.clear();

  for (let x = HERO_X - 3; x <= HERO_X + 3; x++) {
    for (let y = HERO_Y - 3; y <= HERO_Y + 3; y++) {
      lv.item[x][y] = 0;
      lv.iarg[x][y] = 0;
      lv.mon[x][y] = 0;
      lv.hitp[x][y] = 0;
      lv.stolen[x][y] = [];
    }
  }

  if (fixtureAtHero) {
    lv.item[HERO_X][HERO_Y] = fixtureAtHero;
  }

  if (fixtureAtMon) {
    lv.item[mx][my] = fixtureAtMon;
  } else if (monId > 0) {
    lv.mon[mx][my] = monId;
    lv.hitp[mx][my] = MONSTERS[monId].hp;
  }

  g.consumeEvents();
  return { mx, my };
}

function flushSandboxEvents(actionLabel, eventBar) {
  const events = sandboxGame.consumeEvents();
  for (const ev of events) {
    if (ev.type === 'sfx' && !sfxMuted) {
      sound.play(ev.name);
    }
  }
  sandboxRenderer.processGameEvents(events, sandboxGame);
  const summary = events.length > 0 ? events.map(formatEventTag).join(', ') : '(none)';
  eventBar.textContent = `${actionLabel} → Events: ${summary}`;
}

function prepareSpecialInventory(g) {
  g.iven = new Array(26).fill(null);
  g.iven[0] = { obj: OBJ.OSHIELD, arg: 2 };
  g.iven[1] = { obj: OBJ.OSWORD, arg: 3 };
  g.iven[2] = { obj: OBJ.ODAGGER, arg: 3 };
  g.shield = 0;
  g.wield = 1;
  g.wear = -1;
}

function ensureFxDialog() {
  if (fxDialog && document.body.contains(fxDialog)) {
    return fxDialog;
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'fx-gallery-dialog';
  dialog.className = 'building-gallery-dialog fx-gallery-dialog';
  dialog.setAttribute('aria-label', 'FX & Combat Sandbox');

  const shell = document.createElement('div');
  shell.className = 'gallery-shell';

  const header = document.createElement('div');
  header.className = 'gallery-header';

  const titleWrap = document.createElement('div');
  const title = document.createElement('h2');
  title.className = 'gallery-title';
  title.textContent = 'FX & Combat Sandbox';
  const subtitle = document.createElement('p');
  subtitle.className = 'gallery-subtitle';
  subtitle.textContent = 'Live IsoRenderer + Web Audio preview of attacks, traps, fixtures & spells';
  titleWrap.append(title, subtitle);

  const controls = document.createElement('div');
  controls.className = 'gallery-controls';

  const sideBtn = document.createElement('button');
  sideBtn.type = 'button';
  sideBtn.className = 'gallery-zoom-btn';
  sideBtn.textContent = `Side: ${MON_OFFSETS[offsetIdx].label}`;
  sideBtn.title = 'Cycle monster / fixture direction around hero';

  const sfxBtn = document.createElement('button');
  sfxBtn.type = 'button';
  sfxBtn.className = 'gallery-zoom-btn active';
  sfxBtn.textContent = 'SFX: On';
  sfxBtn.title = 'Toggle sandbox sound effects';
  sfxBtn.addEventListener('click', () => {
    sfxMuted = !sfxMuted;
    sfxBtn.textContent = sfxMuted ? 'SFX: Off' : 'SFX: On';
    sfxBtn.classList.toggle('active', !sfxMuted);
  });

  const zoomBtns = ZOOM_OPTIONS.map((z) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `gallery-zoom-btn${z === currentZoom ? ' active' : ''}`;
    btn.textContent = `${z}×`;
    btn.addEventListener('click', () => {
      currentZoom = z;
      if (sandboxRenderer) {
        sandboxRenderer.cam.zoom = z;
        sandboxRenderer.cam.targetZoom = z;
      }
      for (const b of zoomBtns) b.classList.toggle('active', b === btn);
    });
    return btn;
  });

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'gallery-close-btn';
  closeBtn.textContent = '✕ Close';
  closeBtn.addEventListener('click', () => dialog.close());

  controls.append(sideBtn, sfxBtn, ...zoomBtns, closeBtn);
  header.append(titleWrap, controls);

  const stageWrap = document.createElement('div');
  stageWrap.className = 'fx-stage-wrap';

  const stageCanvas = document.createElement('canvas');
  stageCanvas.className = 'fx-stage-canvas';

  const eventBar = document.createElement('div');
  eventBar.className = 'fx-event-bar';
  eventBar.textContent = 'Ready — click any action below to preview VFX & SFX.';

  stageWrap.append(stageCanvas, eventBar);

  sandboxGame = createSandboxGame();
  sandboxRenderer = new IsoRenderer(stageCanvas, null);
  sandboxRenderer.snapCameraToPlayer(sandboxGame);
  sandboxRenderer.cam.zoom = currentZoom;
  sandboxRenderer.cam.targetZoom = currentZoom;
  prepareStage({ monId: selectedMonId });

  const panel = document.createElement('div');
  panel.className = 'fx-panel';

  const makeSection = (heading) => {
    const sec = document.createElement('div');
    const h = document.createElement('div');
    h.className = 'fx-section-title';
    h.textContent = heading;
    sec.appendChild(h);
    return sec;
  };

  const makeBtn = (label, onClick) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fx-btn';
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    return btn;
  };

  // 1. Monster Attacks section
  const monSection = makeSection('Monster Attacks');
  const monSelectRow = document.createElement('div');
  monSelectRow.className = 'fx-btn-row';

  const monSelect = document.createElement('select');
  monSelect.className = 'fx-select';
  monSelect.setAttribute('aria-label', 'Select Monster');
  for (const mon of MON_ENTRIES) {
    const opt = document.createElement('option');
    opt.value = String(mon.id);
    const attTag = mon.att > 0 ? ` [att ${mon.att}: ${SPECIAL_NAMES[mon.att] || 'Special'}]` : '';
    opt.textContent = `#${mon.id} ${formatMonsterName(mon.name)}${attTag}`;
    monSelect.appendChild(opt);
  }
  monSelect.value = String(selectedMonId);

  const specialBtn = makeBtn('Special', () => {
    const mon = MONSTERS[selectedMonId];
    if (!mon || mon.att <= 0) return;
    const { mx, my } = prepareStage({ monId: selectedMonId });
    prepareSpecialInventory(sandboxGame);
    sandboxGame.specialAttack(mon.att, mx, my, mon);
    flushSandboxEvents(`${formatMonsterName(mon.name)} (${SPECIAL_NAMES[mon.att] || `att ${mon.att}`})`, eventBar);
  });

  const syncSelectedMonsterControls = () => {
    const mon = MONSTERS[selectedMonId];
    if (mon && mon.att > 0) {
      specialBtn.disabled = false;
      specialBtn.textContent = `Special: ${SPECIAL_NAMES[mon.att] || `att ${mon.att}`}`;
    } else {
      specialBtn.disabled = true;
      specialBtn.textContent = 'Special: None';
    }
  };
  syncSelectedMonsterControls();

  monSelect.addEventListener('change', () => {
    selectedMonId = Number(monSelect.value);
    syncSelectedMonsterControls();
    prepareStage({ monId: selectedMonId });
    eventBar.textContent = `Stage ready: ${formatMonsterName(MONSTERS[selectedMonId].name)}`;
  });

  sideBtn.addEventListener('click', () => {
    offsetIdx = (offsetIdx + 1) % MON_OFFSETS.length;
    sideBtn.textContent = `Side: ${MON_OFFSETS[offsetIdx].label}`;
    prepareStage({ monId: selectedMonId });
    eventBar.textContent = `Monster side set to ${MON_OFFSETS[offsetIdx].label}.`;
  });

  const meleeHitBtn = makeBtn('Melee Hit', () => {
    const mon = MONSTERS[selectedMonId];
    const isArrow = selectedMonId === MON_ID.ELF;
    const { mx, my } = prepareStage({ monId: selectedMonId });
    const dmg = Math.max(4, mon.dam + mon.lv);
    sandboxGame.emit('monsterAttack', { fromX: mx, fromY: my, toX: HERO_X, toY: HERO_Y, hit: true, dmg, monName: mon.name, monId: selectedMonId, ...(isArrow ? { style: 'arrow' } : {}) });
    sandboxGame.emit('sfx', { name: isArrow ? 'dart' : 'hurt' });
    sandboxGame.emit('floatingText', { x: HERO_X, y: HERO_Y, text: `-${dmg}`, color: '#ef4444' });
    sandboxGame.loseHp(dmg, { customFx: true });
    flushSandboxEvents(`${formatMonsterName(mon.name)} ${isArrow ? 'Arrow Hit' : 'Melee Hit'}`, eventBar);
  });

  const meleeBlockBtn = makeBtn('Armor Block', () => {
    const mon = MONSTERS[selectedMonId];
    const isArrow = selectedMonId === MON_ID.ELF;
    const { mx, my } = prepareStage({ monId: selectedMonId });
    sandboxGame.emit('monsterAttack', { fromX: mx, fromY: my, toX: HERO_X, toY: HERO_Y, hit: true, dmg: 0, monName: mon.name, monId: selectedMonId, ...(isArrow ? { style: 'arrow' } : {}) });
    if (isArrow) sandboxGame.emit('sfx', { name: 'dart' });
    flushSandboxEvents(`${formatMonsterName(mon.name)} Armor Block`, eventBar);
  });

  const meleeMissBtn = makeBtn('Melee Miss', () => {
    const mon = MONSTERS[selectedMonId];
    const isArrow = selectedMonId === MON_ID.ELF;
    const { mx, my } = prepareStage({ monId: selectedMonId });
    sandboxGame.emit('monsterAttack', { fromX: mx, fromY: my, toX: HERO_X, toY: HERO_Y, hit: false, dmg: 0, monName: mon.name, monId: selectedMonId, ...(isArrow ? { style: 'arrow' } : {}) });
    if (isArrow) sandboxGame.emit('sfx', { name: 'dart' });
    flushSandboxEvents(`${formatMonsterName(mon.name)} ${isArrow ? 'Arrow Miss' : 'Melee Miss'}`, eventBar);
  });

  const invisAtkBtn = makeBtn('Invisible Attack', () => {
    if (selectedMonId !== MON_ID.INVISIBLESTALKER && selectedMonId < MON_ID.DEMONLORD) {
      selectedMonId = MON_ID.INVISIBLESTALKER;
      monSelect.value = String(selectedMonId);
      syncSelectedMonsterControls();
    }
    const mon = MONSTERS[selectedMonId];
    const { mx, my } = prepareStage({ monId: selectedMonId });
    sandboxGame.wizard = false;
    const dmg = Math.max(4, mon.dam + mon.lv);
    sandboxGame.emit('monsterAttack', { fromX: mx, fromY: my, toX: HERO_X, toY: HERO_Y, hit: true, dmg, monName: mon.name, monId: selectedMonId });
    sandboxGame.emit('sfx', { name: 'hurt' });
    sandboxGame.emit('floatingText', { x: HERO_X, y: HERO_Y, text: `-${dmg}`, color: '#ef4444' });
    sandboxGame.loseHp(dmg, { customFx: true });
    flushSandboxEvents(`${formatMonsterName(mon.name)} Invisible Attack`, eventBar);
  });

  monSelectRow.append(monSelect, meleeHitBtn, meleeBlockBtn, meleeMissBtn, invisAtkBtn, specialBtn);

  const presetRow = document.createElement('div');
  presetRow.className = 'fx-btn-row';
  for (const preset of QUICK_PRESETS) {
    presetRow.appendChild(makeBtn(preset.label, () => {
      selectedMonId = preset.monId;
      monSelect.value = String(selectedMonId);
      syncSelectedMonsterControls();
      const mon = MONSTERS[selectedMonId];
      const { mx, my } = prepareStage({ monId: selectedMonId });
      if (preset.style === 'arrow') {
        const dmg = Math.max(4, mon.dam + mon.lv);
        sandboxGame.emit('monsterAttack', { fromX: mx, fromY: my, toX: HERO_X, toY: HERO_Y, hit: true, dmg, monName: mon.name, style: 'arrow' });
        sandboxGame.emit('sfx', { name: 'dart' });
        sandboxGame.emit('floatingText', { x: HERO_X, y: HERO_Y, text: `-${dmg}`, color: '#ef4444' });
        sandboxGame.loseHp(dmg, { customFx: true });
      } else {
        prepareSpecialInventory(sandboxGame);
        sandboxGame.specialAttack(mon.att, mx, my, mon);
      }
      flushSandboxEvents(`${preset.label} (${formatMonsterName(mon.name)})`, eventBar);
    }));
  }

  monSection.append(monSelectRow, presetRow);

  // 2. Traps & Hazards section
  const trapSection = makeSection('Traps & Hazards');
  const trapRow = document.createElement('div');
  trapRow.className = 'fx-btn-row';
  trapRow.append(
    makeBtn('Chest Explosion', () => {
      prepareStage({ monId: 0, fixtureAtHero: OBJ.OCHEST });
      sandboxGame.emit('chestExplosion', { x: HERO_X, y: HERO_Y, dmg: 8, noxious: false });
      sandboxGame.emit('sfx', { name: 'explosion' });
      sandboxGame.loseHp(8, { customFx: true });
      flushSandboxEvents('Chest Explosion', eventBar);
    }),
    makeBtn('Noxious Chest', () => {
      prepareStage({ monId: 0, fixtureAtHero: OBJ.OCHEST });
      sandboxGame.emit('chestExplosion', { x: HERO_X, y: HERO_Y, dmg: 7, noxious: true });
      sandboxGame.emit('sfx', { name: 'explosion' });
      sandboxGame.loseHp(7, { customFx: true });
      flushSandboxEvents('Noxious Chest', eventBar);
    }),
    makeBtn('Arrow Trap', () => {
      prepareStage({ monId: 0, fixtureAtHero: OBJ.OTRAPARROW });
      sandboxGame.emit('arrowTrap', { x: HERO_X, y: HERO_Y, dmg: 12 });
      sandboxGame.emit('sfx', { name: 'dart' });
      sandboxGame.loseHp(12, { customFx: true });
      flushSandboxEvents('Arrow Trap', eventBar);
    }),
    makeBtn('Poison Dart', () => {
      prepareStage({ monId: 0, fixtureAtHero: OBJ.ODARTRAP });
      sandboxGame.emit('dartTrap', { x: HERO_X, y: HERO_Y, dmg: 4, strLost: 1 });
      sandboxGame.emit('sfx', { name: 'dart' });
      sandboxGame.loseHp(4, { customFx: true });
      flushSandboxEvents('Poison Dart', eventBar);
    }),
    makeBtn('Electric Shock', () => {
      const { mx, my } = prepareStage({ monId: 0, fixtureAtMon: OBJ.OCLOSEDDOOR });
      sandboxGame.emit('electricShock', { fromX: mx, fromY: my, x: HERO_X, y: HERO_Y, dmg: 14 });
      sandboxGame.emit('sfx', { name: 'shock' });
      sandboxGame.loseHp(14, { customFx: true });
      flushSandboxEvents('Electric Shock', eventBar);
    }),
    makeBtn('Door Alarm', () => {
      prepareStage({ monId: 0, fixtureAtMon: OBJ.OCLOSEDDOOR });
      sandboxGame.emit('sfx', { name: 'alarm' });
      sandboxGame.emit('floatingText', { x: HERO_X, y: HERO_Y, text: 'ALARM!', color: '#f59e0b' });
      flushSandboxEvents('Door Alarm', eventBar);
    }),
    makeBtn('Door STR Latch', () => {
      prepareStage({ monId: 0, fixtureAtMon: OBJ.OCLOSEDDOOR });
      sandboxGame.emit('playerDebuff', { x: HERO_X, y: HERO_Y, color: '#84cc16', label: '-1 STR' });
      sandboxGame.emit('sfx', { name: 'hurt' });
      flushSandboxEvents('Door STR Latch', eventBar);
    }),
    makeBtn('Fall / Pit', () => {
      prepareStage({ monId: 0, fixtureAtHero: OBJ.OPIT });
      sandboxGame.emitPlayerFall(11);
      flushSandboxEvents('Fall / Pit', eventBar);
    }),
  );
  trapSection.appendChild(trapRow);

  // 3. Fixtures, Spells & Hero section
  const miscSection = makeSection('Fixtures, Spells & Hero');
  const miscRow = document.createElement('div');
  miscRow.className = 'fx-btn-row';
  miscRow.append(
    makeBtn('Foul / Acid Fountain', () => {
      prepareStage({ monId: 0, fixtureAtHero: OBJ.OFOUNTAIN });
      sandboxGame.loseHp(9);
      flushSandboxEvents('Foul / Acid Fountain', eventBar);
    }),
    makeBtn('Fountain Blessing', () => {
      prepareStage({ monId: 0, fixtureAtHero: OBJ.OFOUNTAIN });
      sandboxGame.emitHeal('hero', HERO_X, HERO_Y, 0, { source: 'fountain', showText: false });
      sandboxGame.emit('sfx', { name: 'magic' });
      flushSandboxEvents('Fountain Blessing', eventBar);
    }),
    makeBtn('Fountain Drain', () => {
      prepareStage({ monId: 0, fixtureAtHero: OBJ.OFOUNTAIN });
      sandboxGame.emitPlayerDrain({ style: 'drain', source: 'fountain' });
      sandboxGame.emit('sfx', { name: 'disenchant' });
      flushSandboxEvents('Fountain Drain', eventBar);
    }),
    makeBtn('Fountain Sickness', () => {
      prepareStage({ monId: 0, fixtureAtHero: OBJ.OFOUNTAIN });
      sandboxGame.emitPlayerDrain({ style: 'sickness', source: 'fountain' });
      sandboxGame.emit('sfx', { name: 'fizzle' });
      flushSandboxEvents('Fountain Sickness', eventBar);
    }),
    makeBtn('Angry Genie', () => {
      prepareStage({ monId: 0, fixtureAtHero: OBJ.OBRASSLAMP });
      sandboxGame.loseHp(24);
      flushSandboxEvents('Angry Genie', eventBar);
    }),
    makeBtn('Drain Life', () => {
      const { mx, my } = prepareStage({ monId: selectedMonId });
      const mon = MONSTERS[selectedMonId];
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('projectile', {
        path: [{ x: HERO_X, y: HERO_Y }, { x: mx, y: my }],
        color: '#a855f7',
      });
      sandboxGame.emit('playerAttack', {
        x: HERO_X, y: HERO_Y, targetX: mx, targetY: my, hit: true, dmg: 30, killed: false, monName: mon.name,
      });
      sandboxGame.emit('floatingText', { x: mx, y: my, text: '-30', color: '#a855f7' });
      sandboxGame.emit('playerDebuff', { x: HERO_X, y: HERO_Y, color: '#a855f7', label: '-15 HP' });
      sandboxGame.emit('sfx', { name: 'hurt' });
      sandboxGame.loseHp(15, { customFx: true });
      flushSandboxEvents('Drain Life', eventBar);
    }),
    makeBtn('Reflected Missile', () => {
      const { mx, my } = prepareStage({ monId: 0, fixtureAtMon: OBJ.OMIRROR });
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('projectile', {
        path: [{ x: HERO_X, y: HERO_Y }, { x: mx, y: my }, { x: HERO_X, y: HERO_Y }],
        color: '#60a5fa',
      });
      sandboxGame.loseHp(18);
      flushSandboxEvents('Reflected Missile', eventBar);
    }),
    makeBtn('Lightning (lit)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.timers.confuse = 0;
      const off = MON_OFFSETS[offsetIdx];
      const dir = DIR_OFF.findIndex(([dx, dy]) => dx === off.dx && dy === off.dy);
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'lit', name: 'Lightning', color: '#fde047', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.fireMissile(22, 42, 'A crackling lightning bolt strikes', dir, '#fde047', { style: 'lightning' });
      flushSandboxEvents('Lightning (lit)', eventBar);
    }),
    makeBtn('Reflected Lightning', () => {
      const { mx, my } = prepareStage({ monId: 0, fixtureAtMon: OBJ.OMIRROR });
      sandboxGame.emit('sfx', { name: 'lightning' });
      sandboxGame.emit('projectile', {
        path: [{ x: HERO_X, y: HERO_Y }, { x: mx, y: my }, { x: HERO_X, y: HERO_Y }],
        color: '#fde047',
        style: 'lightning',
      });
      sandboxGame.loseHp(22);
      flushSandboxEvents('Reflected Lightning', eventBar);
    }),
    ...[
      ['Fireball (bal)', 14, 'bal', 'Fireball', 42, 'Your fireball scorches', '#f97316', 'fireball'],
      ['Cone of Cold (cld)', 15, 'cld', 'Cone of Cold', 38, 'Your cone of cold freezes', '#38bdf8', 'frost'],
      ['Sonic Spear (ssp)', 5, 'ssp', 'Sonic Spear', 28, 'Your sonic spear blasts', '#e879f9', 'sonic'],
    ].map(([label, spIdx, code, name, dmg, prefix, color, style]) => makeBtn(label, () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.timers.confuse = 0;
      const off = MON_OFFSETS[offsetIdx];
      const dir = DIR_OFF.findIndex(([dx, dy]) => dx === off.dx && dy === off.dy);
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code, name, color, fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.fireMissile(spIdx, dmg, prefix, dir, color, { style });
      flushSandboxEvents(label, eventBar);
    })),
    makeBtn('Cloud Kill (ckl)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'ckl', name: 'Cloud Kill', color: '#84cc16', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.omniSpell(19, 34, 'gasps in your poison cloud!', '#84cc16', { style: 'cloudkill' });
      flushSandboxEvents('Cloud Kill (ckl)', eventBar);
    }),
    makeBtn('Flood (flo)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'flo', name: 'Flood', color: '#0ea5e9', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.omniSpell(25, 36, 'struggles for air in your flood!', '#0ea5e9', { style: 'flood' });
      flushSandboxEvents('Flood (flo)', eventBar);
    }),
    makeBtn('Magic Fire (mfi)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'mfi', name: 'Magic Fire', color: '#ef4444', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.omniSpell(31, 40, 'cringes in your curtain of magic fire!', '#ef4444', { style: 'magicfire' });
      flushSandboxEvents('Magic Fire (mfi)', eventBar);
    }),
    makeBtn('Web (web)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.timers.confuse = 0;
      const off = MON_OFFSETS[offsetIdx];
      const dir = DIR_OFF.findIndex(([dx, dy]) => dx === off.dx && dy === off.dy);
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'web', name: 'Web', color: '#e2e8f0', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.directSpell(6, 24, 'Entangled in webs, you struck it 3 times!', dir, { style: 'web' });
      flushSandboxEvents('Web (web)', eventBar);
    }),
    makeBtn('Sleep (sle)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.timers.confuse = 0;
      const off = MON_OFFSETS[offsetIdx];
      const dir = DIR_OFF.findIndex(([dx, dy]) => dx === off.dx && dy === off.dy);
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'sle', name: 'Sleep', color: '#a5b4fc', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.directSpell(3, 18, 'While it slept, you smashed it 2 times!', dir, { style: 'sleep' });
      flushSandboxEvents('Sleep (sle)', eventBar);
    }),
    makeBtn('Finger of Death (fgr)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.timers.confuse = 0;
      const off = MON_OFFSETS[offsetIdx];
      const dir = DIR_OFF.findIndex(([dx, dy]) => dx === off.dx && dy === off.dy);
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'fgr', name: 'Finger of Death', color: '#dc2626', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.directSpell(26, 2000, 'Its heart stops instantly!', dir, { style: 'death' });
      flushSandboxEvents('Finger of Death (fgr)', eventBar);
    }),
    makeBtn('Dehydration (dry)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.timers.confuse = 0;
      const off = MON_OFFSETS[offsetIdx];
      const dir = DIR_OFF.findIndex(([dx, dy]) => dx === off.dx && dy === off.dy);
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'dry', name: 'Dehydration', color: '#f59e0b', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.directSpell(21, 110, 'The creature shrivels from intense dehydration!', dir, { style: 'dehydrate' });
      flushSandboxEvents('Dehydration (dry)', eventBar);
    }),
    makeBtn('Phantasmal Forces (pha)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.timers.confuse = 0;
      const off = MON_OFFSETS[offsetIdx];
      const dir = DIR_OFF.findIndex(([dx, dy]) => dx === off.dx && dy === off.dy);
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'pha', name: 'Phantasmal Forces', color: '#c084fc', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.directSpell(12, 34, 'The monster believes your deadly illusions!', dir, { style: 'phantasm' });
      flushSandboxEvents('Phantasmal Forces (pha)', eventBar);
    }),
    makeBtn('Summon Demon (sum)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.timers.confuse = 0;
      const off = MON_OFFSETS[offsetIdx];
      const dir = DIR_OFF.findIndex(([dx, dy]) => dx === off.dx && dy === off.dy);
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'sum', name: 'Summon Demon', color: '#f97316', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.directSpell(35, 150, 'A summoned demon tears into your foe!', dir, { style: 'demon' });
      flushSandboxEvents('Summon Demon (sum)', eventBar);
    }),
    makeBtn('Vaporize Rock (vpr)', () => {
      prepareStage({ monId: 0 });
      const lv = sandboxGame.currentLevel;
      lv.item[HERO_X - 1][HERO_Y - 1] = OBJ.OWALL;
      lv.item[HERO_X][HERO_Y - 1] = OBJ.OWALL;
      lv.item[HERO_X + 1][HERO_Y - 1] = OBJ.OWALL;
      lv.item[HERO_X + 1][HERO_Y] = OBJ.OSTATUE;
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'vpr', name: 'Vaporize Rock', color: '#94a3b8', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.vaporizeRock();
      flushSandboxEvents('Vaporize Rock (vpr)', eventBar);
    }),
    makeBtn('Pulverization Ray', () => {
      prepareStage({ monId: 0 });
      sandboxGame.timers.confuse = 0;
      const off = MON_OFFSETS[offsetIdx];
      const dir = DIR_OFF.findIndex(([dx, dy]) => dx === off.dx && dy === off.dy);
      sandboxGame.currentLevel.item[HERO_X + off.dx * 2][HERO_Y + off.dy * 2] = OBJ.OWALL;
      sandboxGame.fireMissile(22, 150, 'The pulverization ray blasts', dir, '#f43f5e');
      flushSandboxEvents('Pulverization Ray', eventBar);
    }),
    makeBtn('Make a Wall (mkw)', () => {
      prepareStage({ monId: 0 });
      sandboxGame.timers.confuse = 0;
      const off = MON_OFFSETS[offsetIdx];
      const dir = DIR_OFF.findIndex(([dx, dy]) => dx === off.dx && dy === off.dy);
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'mkw', name: 'Make a Wall', color: '#94a3b8', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.makeWallDir(dir);
      flushSandboxEvents('Make a Wall (mkw)', eventBar);
    }),
    makeBtn('Scare Monster (sca)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.emit('spellCast', { code: 'sca', name: 'Scare Monster', color: '#ef4444', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.emit('sfx', { name: 'scare' });
      flushSandboxEvents('Scare Monster (sca)', eventBar);
    }),
    makeBtn('Hold Monster (hld)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.emit('spellCast', { code: 'hld', name: 'Hold Monster', color: '#38bdf8', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.emit('sfx', { name: 'hold' });
      flushSandboxEvents('Hold Monster (hld)', eventBar);
    }),
    makeBtn('Time Stop (stp)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.emit('spellCast', { code: 'stp', name: 'Time Stop', color: '#818cf8', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.emit('sfx', { name: 'timeStop' });
      flushSandboxEvents('Time Stop (stp)', eventBar);
    }),
    makeBtn('Teleport Away (tel)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.timers.confuse = 0;
      const off = MON_OFFSETS[offsetIdx];
      const dir = DIR_OFF.findIndex(([dx, dy]) => dx === off.dx && dy === off.dy);
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'tel', name: 'Teleport Away', color: '#38bdf8', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.teleportMonsterDir(dir);
      flushSandboxEvents('Teleport Away (tel)', eventBar);
    }),
    makeBtn('Warp / Teleport In', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.emit('sfx', { name: 'teleport' });
      sandboxGame.emit('directSpellFx', { style: 'teleportArrive', x: HERO_X, y: HERO_Y, color: '#38bdf8' });
      flushSandboxEvents('Warp / Teleport In', eventBar);
    }),
    makeBtn('Invisibility (inv)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.timers.invis = 20;
      sandboxGame.emit('spellCast', { code: 'inv', name: 'Invisibility', color: '#e2e8f0', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.emit('sfx', { name: 'invis' });
      flushSandboxEvents('Invisibility (inv)', eventBar);
    }),
    (() => {
      const heroBuffCodes = Object.keys(HERO_BUFF_SPELL_FX);
      let heroBuffIdx = Math.max(0, heroBuffCodes.indexOf('str'));
      const btn = makeBtn(`Hero Buff (${heroBuffCodes[heroBuffIdx]})`, () => {
        const code = heroBuffCodes[heroBuffIdx];
        const sp = SPELLS.find((s) => s.code === code) || { name: code, color: '#fde047' };
        prepareStage({ monId: selectedMonId });
        sandboxGame.emit('sfx', { name: 'spell' });
        sandboxGame.emit('spellCast', { code, name: sp.name, color: sp.color, fromX: HERO_X, fromY: HERO_Y });
        flushSandboxEvents(`Hero Buff (${sp.name} / ${code})`, eventBar);
        heroBuffIdx = (heroBuffIdx + 1) % heroBuffCodes.length;
        btn.textContent = `Hero Buff (${heroBuffCodes[heroBuffIdx]})`;
      });
      return btn;
    })(),
    makeBtn('Demon Backfire', () => {
      const { mx, my } = prepareStage({ monId: 0 });
      sandboxGame.emit('monsterBreath', {
        fromX: mx, fromY: my, toX: HERO_X, toY: HERO_Y,
        element: 'fire', heavy: true, dmg: 48, resisted: false,
        noLunge: true, monName: 'summoned demon',
      });
      sandboxGame.emit('sfx', { name: 'fire' });
      sandboxGame.loseHp(48, { customFx: true });
      flushSandboxEvents('Demon Backfire', eventBar);
    }),
    makeBtn('Spell Fizzle (Hero)', () => {
      const off = MON_OFFSETS[offsetIdx];
      prepareStage({ monId: selectedMonId });
      sandboxGame.emit('spellFizzle', {
        x: HERO_X, y: HERO_Y, dx: off.dx, dy: off.dy,
        fromX: HERO_X, fromY: HERO_Y, color: '#60a5fa', reason: 'fizzle',
      });
      sandboxGame.emit('sfx', { name: 'fizzle' });
      flushSandboxEvents('Spell Fizzle (Hero)', eventBar);
    }),
    makeBtn('Spell Dud (Target)', () => {
      const { mx, my } = prepareStage({ monId: selectedMonId });
      sandboxGame.emit('spellFizzle', {
        x: mx, y: my, dx: 0, dy: 0,
        fromX: HERO_X, fromY: HERO_Y, color: '#a855f7', reason: 'dud',
      });
      sandboxGame.emit('sfx', { name: 'fizzle' });
      flushSandboxEvents('Spell Dud (Target)', eventBar);
    }),
    makeBtn('Life Protection', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.stats.hp = 5;
      sandboxGame.stats.lifeProt = 1;
      sandboxGame.loseHp(25);
      flushSandboxEvents('Life Protection', eventBar);
    }),
    makeBtn('Hero Death', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.stats.hp = 0;
      sandboxGame.state = 'dead';
      sandboxGame.emit('playerDied', { x: HERO_X, y: HERO_Y, reason: 'slain in FX sandbox' });
      sandboxGame.emit('sfx', { name: 'death' });
      flushSandboxEvents('Hero Death', eventBar);
    }),
    makeBtn('Hero Heal (Potion)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.stats.hp = 950;
      sandboxGame.quaffPotion(1);
      flushSandboxEvents('Hero Heal (Potion)', eventBar);
    }),
    makeBtn('Hero Heal (Spell)', () => {
      prepareStage({ monId: selectedMonId });
      sandboxGame.stats.hp = 950;
      const amt = 20 + (sandboxGame.stats.level << 1);
      sandboxGame.stats.hp = Math.min(sandboxGame.stats.hpMax, sandboxGame.stats.hp + amt);
      sandboxGame.emit('sfx', { name: 'spell' });
      sandboxGame.emit('spellCast', { code: 'hel', name: 'Cure Light Wounds', color: '#4ade80', fromX: HERO_X, fromY: HERO_Y });
      sandboxGame.emitHeal('hero', HERO_X, HERO_Y, amt, { source: 'spell' });
      flushSandboxEvents('Hero Heal (Spell)', eventBar);
    }),
    makeBtn('Monster Heal (Scroll)', () => {
      const mon = MONSTERS[selectedMonId];
      const { mx, my } = prepareStage({ monId: selectedMonId });
      sandboxGame.currentLevel.hitp[mx][my] = Math.min(mon.hp - 1, Math.floor(mon.hp / 2));
      sandboxGame.readScroll(11);
      flushSandboxEvents(`Monster Heal (${formatMonsterName(mon.name)})`, eventBar);
    }),
    makeBtn('Troll Regen', () => {
      selectedMonId = MON_ID.TROLL;
      monSelect.value = String(selectedMonId);
      syncSelectedMonsterControls();
      const { mx, my } = prepareStage({ monId: MON_ID.TROLL });
      const lv = sandboxGame.currentLevel;
      lv.hitp[mx][my] = Math.max(1, MONSTERS[MON_ID.TROLL].hp - 10);
      lv.hitp[mx][my]++;
      sandboxGame.emitHeal('monster', mx, my, 1, { source: 'regen', monId: MON_ID.TROLL, subtle: true });
      flushSandboxEvents('Troll Regen', eventBar);
    }),
    makeBtn('Monster Appear (Altar)', () => {
      const mon = MONSTERS[selectedMonId];
      const { mx, my } = prepareStage({ monId: selectedMonId, fixtureAtHero: OBJ.OALTAR });
      sandboxGame.emitMonsterAppear(mx, my, selectedMonId, { source: 'altar' });
      flushSandboxEvents(`Monster Appear (${formatMonsterName(mon.name)})`, eventBar);
    }),
  );
  miscSection.appendChild(miscRow);

  panel.append(monSection, trapSection, miscSection);
  shell.append(header, stageWrap, panel);
  dialog.appendChild(shell);

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  dialog.addEventListener('close', () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  });

  document.body.appendChild(dialog);
  fxDialog = dialog;
  return dialog;
}

function startRenderLoop(dialog) {
  if (rafId !== null) cancelAnimationFrame(rafId);
  let last = performance.now();

  const renderFrame = (now) => {
    if (!dialog.open) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    sandboxRenderer.update(dt, sandboxGame);
    sandboxRenderer.render(sandboxGame);
    rafId = requestAnimationFrame(renderFrame);
  };

  rafId = requestAnimationFrame(renderFrame);
}

/**
 * Open an interactive sandbox modal to preview combat, trap, fixture, and spell VFX & SFX.
 * Intended for browser DevTools debugging (`show_fx()`).
 */
export function showFxGallery() {
  const dialog = ensureFxDialog();
  if (!dialog.open) {
    dialog.showModal();
  }
  sandboxRenderer.snapCameraToPlayer(sandboxGame);
  sandboxRenderer.cam.zoom = currentZoom;
  sandboxRenderer.cam.targetZoom = currentZoom;
  prepareStage({ monId: selectedMonId });
  startRenderLoop(dialog);
  return 'FX Sandbox opened';
}

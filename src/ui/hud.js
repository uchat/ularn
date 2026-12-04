import {
  CHARACTER_CLASSES, LEVEL_NAMES, OBJ, ARMOR_IDS, WEAPON_IDS, SPELLS,
  COLLEGE_COURSES, MCDOPE_ITEMS, MONSTERS, TIMELIMIT,
} from '../engine/constants.js';
import { UlarnGame } from '../engine/game.js';
import { drawHero } from '../render/hero/drawHero.js';

export class UIController {
  constructor(game, renderer, callbacks) {
    this.game = game;
    this.renderer = renderer;
    this.cb = callbacks;
    this.activeDrawer = null; // 'inventory' | 'spells' | 'help' | 'scores' | null
    this.selectedClassId = 'f'; // Geek default
    this.modalMessage = '';
    this.lastModalKey = null;
    this.classPreviewCanvases = [];
    this.deferEndgameDialog = false;
    this.lastSeenLogEntry = null;
    this.logToastTimer = null;
    this.prevHudStats = null;
    this.statValEls = {};

    this.els = {
      titleOverlay: document.getElementById('title-overlay'),
      classGrid: document.getElementById('class-grid'),
      heroNameInput: document.getElementById('hero-name-input'),
      diffSelect: document.getElementById('difficulty-select'),
      balanceSelect: document.getElementById('balance-mode-select'),
      startBtn: document.getElementById('start-game-btn'),
      continueBtn: document.getElementById('continue-game-btn'),

      hud: document.getElementById('hud'),
      heroClassBadge: document.getElementById('hero-class-badge'),
      heroNameHud: document.getElementById('hero-name-hud'),
      heroLevelRank: document.getElementById('hero-level-rank'),
      floorBadge: document.getElementById('floor-badge'),
      hpBarFill: document.getElementById('hp-bar-fill'),
      hpText: document.getElementById('hp-text'),
      spBarFill: document.getElementById('sp-bar-fill'),
      spText: document.getElementById('sp-text'),
      goldText: document.getElementById('gold-text'),
      mobulText: document.getElementById('mobul-text'),
      buffStrip: document.getElementById('buff-strip'),
      statsStrip: document.getElementById('stats-strip'),
      logList: document.getElementById('log-list'),

      promptCard: document.getElementById('prompt-card'),
      aimBanner: document.getElementById('aim-banner'),
      drawerOverlay: document.getElementById('drawer-panel'),
      modalBackdrop: document.getElementById('modal-backdrop'),
      modalContent: document.getElementById('modal-content'),
      endgameOverlay: document.getElementById('endgame-overlay'),
      endgameContent: document.getElementById('endgame-content'),

      topLeftPanel: document.querySelector('.hud-panel.top-left'),
      topRightPanel: document.querySelector('.hud-panel.top-right'),
      bottomLeftPanel: document.querySelector('.hud-panel.bottom-left'),
      bottomRightPanel: document.querySelector('.hud-panel.bottom-right'),
      btnMobileMap: document.getElementById('btn-mobile-map'),
      btnMobileLog: document.getElementById('btn-mobile-log'),
      btnMobileStats: document.getElementById('btn-mobile-stats'),
    };

    this.initTitleScreen();
    this.initStatsStrip();
    this.bindHudButtons();
  }

  initStatsStrip() {
    const defs = [
      ['str', 'STR', false],
      ['int', 'INT', false],
      ['wis', 'WIS', false],
      ['con', 'CON', false],
      ['dex', 'DEX', false],
      ['cha', 'CHA', false],
      ['ac', 'AC', true],
      ['wc', 'WC', true],
      ['xp', 'XP', false],
    ];
    this.els.statsStrip.innerHTML = defs
      .map(([key, label, hi]) => `<span${hi ? ' class="stat-hi"' : ''}><b>${label}</b> <span class="stat-num" data-stat="${key}">0</span></span>`)
      .join('');
    for (const [key] of defs) {
      this.statValEls[key] = this.els.statsStrip.querySelector(`[data-stat="${key}"]`);
    }
  }

  resetStatTracking() {
    this.prevHudStats = null;
    const clear = (el) => el?.classList.remove('stat-flash-up', 'stat-flash-down');
    clear(this.els.heroLevelRank);
    clear(this.els.hpText);
    clear(this.els.spText);
    for (const el of Object.values(this.statValEls)) clear(el);
  }

  flashStat(el, dir) {
    if (!el || !dir) return;
    el.classList.remove('stat-flash-up', 'stat-flash-down');
    void el.offsetWidth;
    el.classList.add(dir > 0 ? 'stat-flash-up' : 'stat-flash-down');
  }

  initTitleScreen() {
    const grid = this.els.classGrid;
    grid.innerHTML = '';
    this.classPreviewCanvases = [];

    for (const cls of CHARACTER_CLASSES) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `class-card ${cls.id === this.selectedClassId ? 'selected' : ''}`;
      card.dataset.classId = cls.id;

      const preview = document.createElement('canvas');
      preview.width = 76;
      preview.height = 76;
      preview.className = 'class-preview-canvas';
      this.classPreviewCanvases.push({ canvas: preview, cls });

      const info = document.createElement('div');
      info.className = 'class-card-info';
      info.innerHTML = `
        <div class="class-name">${cls.name}</div>
        <div class="class-tag">${cls.tagline}</div>
        <div class="class-mini-stats">HP ${cls.hp} · SP ${cls.spellMax} · STR ${cls.stats.str} · INT ${cls.stats.int} · DEX ${cls.stats.dex}</div>
      `;

      card.appendChild(preview);
      card.appendChild(info);
      card.addEventListener('click', () => {
        this.selectedClassId = cls.id;
        grid.querySelectorAll('.class-card').forEach((el) => {
          el.classList.toggle('selected', el.dataset.classId === cls.id);
        });
      });
      grid.appendChild(card);
    }

    this.els.startBtn.addEventListener('click', () => {
      const name = this.els.heroNameInput.value.trim() || 'Adventurer';
      const diff = Number(this.els.diffSelect.value) || 0;
      const balance = this.els.balanceSelect?.value || 'classic';
      this.cb.onNewGame(this.selectedClassId, name, diff, balance);
    });

    this.els.continueBtn.addEventListener('click', () => {
      this.cb.onLoadGame();
    });

    this.refreshContinueButton();
  }

  refreshContinueButton() {
    this.els.continueBtn.style.display = UlarnGame.hasSave() ? 'inline-flex' : 'none';
  }

  animateTitlePreviews(time) {
    if (this.game.state !== 'title') return;
    for (const { canvas, cls } of this.classPreviewCanvases) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const selected = cls.id === this.selectedClassId;
      // Ground tile disc
      ctx.fillStyle = selected ? 'rgba(250,204,21,0.18)' : 'rgba(148,163,184,0.1)';
      ctx.beginPath();
      ctx.ellipse(38, 60, 24, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      const startItems = cls.startItems();
      const wieldObj = cls.wield >= 0 && startItems[cls.wield] ? startItems[cls.wield].id : 0;
      const wearObj = cls.wear >= 0 && startItems[cls.wear] ? startItems[cls.wear].id : 0;

      drawHero(ctx, 38, 59, {
        classDef: cls,
        walkPhase: time * (selected ? 8.5 : 4.5),
        walkAmt: selected ? 1 : 0.45,
        flipX: false,
        isBack: false,
        attackAmt: 0,
        wieldObj,
        wearObj,
        hasShield: false,
        timers: {},
        time,
        scale: 1.05,
      });
    }
  }

  bindHudButtons() {
    document.getElementById('btn-inventory').addEventListener('click', () => this.toggleDrawer('inventory'));
    document.getElementById('btn-spells').addEventListener('click', () => this.toggleDrawer('spells'));
    document.getElementById('btn-wait').addEventListener('click', () => this.cb.onWait());
    document.getElementById('btn-search').addEventListener('click', () => this.cb.onSearch());
    document.getElementById('btn-door').addEventListener('click', () => this.cb.onCloseDoor());
    document.getElementById('btn-teleport').addEventListener('click', () => this.cb.onTeleport());
    document.getElementById('btn-save').addEventListener('click', () => { this.game.saveGame(); this.sync(); });
    document.getElementById('btn-help').addEventListener('click', () => this.toggleDrawer('help'));
    document.getElementById('btn-scores').addEventListener('click', () => this.toggleDrawer('scores'));
    document.getElementById('btn-mute').addEventListener('click', (e) => {
      const muted = this.cb.onToggleMute();
      e.currentTarget.textContent = muted ? '🔇' : '🔊';
    });
    document.getElementById('btn-walls').addEventListener('click', () => {
      this.cb.onCycleWallMode();
    });
    document.getElementById('btn-zoom-in').addEventListener('click', () => this.renderer.setZoomDelta(0.18));
    document.getElementById('btn-zoom-out').addEventListener('click', () => this.renderer.setZoomDelta(-0.18));
    document.getElementById('btn-center').addEventListener('click', () => {
      this.renderer.cam.panOffsetX = 0;
      this.renderer.cam.panOffsetY = 0;
    });
    document.getElementById('btn-cancel-aim').addEventListener('click', () => {
      this.game.cancelAim();
      this.sync();
    });

    this.els.btnMobileMap?.addEventListener('click', () => {
      const opening = !this.els.topRightPanel.classList.contains('mobile-open');
      this.els.topRightPanel.classList.toggle('mobile-open', opening);
      if (opening) {
        this.els.bottomLeftPanel?.classList.remove('mobile-open');
        this.els.bottomRightPanel?.classList.remove('mobile-open');
        this.els.btnMobileLog?.classList.remove('mobile-active');
        this.els.btnMobileStats?.classList.remove('mobile-active');
      }
    });

    this.els.btnMobileLog?.addEventListener('click', () => {
      const opening = !this.els.bottomLeftPanel.classList.contains('mobile-open');
      this.els.bottomLeftPanel.classList.toggle('mobile-open', opening);
      this.els.btnMobileLog.classList.toggle('mobile-active', opening);
      if (opening) {
        if (this.logToastTimer) {
          clearTimeout(this.logToastTimer);
          this.logToastTimer = null;
        }
        this.els.bottomLeftPanel.classList.remove('log-toast-active');
        this.els.topRightPanel?.classList.remove('mobile-open');
        this.els.logList.scrollTop = this.els.logList.scrollHeight;
      }
    });

    this.els.btnMobileStats?.addEventListener('click', () => {
      const opening = !this.els.bottomRightPanel.classList.contains('mobile-open');
      this.els.bottomRightPanel.classList.toggle('mobile-open', opening);
      this.els.btnMobileStats.classList.toggle('mobile-active', opening);
      if (opening) {
        this.els.topRightPanel?.classList.remove('mobile-open');
      }
    });

    this.els.topLeftPanel?.addEventListener('click', () => {
      this.els.topLeftPanel.classList.toggle('mobile-open');
    });
  }

  closeMobilePopovers() {
    this.els.topLeftPanel?.classList.remove('mobile-open');
    this.els.topRightPanel?.classList.remove('mobile-open');
    this.els.bottomLeftPanel?.classList.remove('mobile-open');
    this.els.bottomRightPanel?.classList.remove('mobile-open');
    this.els.btnMobileLog?.classList.remove('mobile-active');
    this.els.btnMobileStats?.classList.remove('mobile-active');
  }

  triggerLogToast() {
    const panel = this.els.bottomLeftPanel;
    if (!panel) return;
    panel.classList.add('log-toast-active');
    if (this.logToastTimer) clearTimeout(this.logToastTimer);
    this.logToastTimer = setTimeout(() => {
      panel.classList.remove('log-toast-active');
      this.logToastTimer = null;
    }, 4000);
  }

  toggleDrawer(name) {
    this.activeDrawer = this.activeDrawer === name ? null : name;
    if (this.activeDrawer) {
      this.closeMobilePopovers();
    }
    this.sync();
  }

  closeAllOverlays() {
    this.activeDrawer = null;
    this.closeMobilePopovers();
    if (this.game.pendingModal) {
      this.game.pendingModal = null;
      this.modalMessage = '';
    }
    this.sync();
  }

  sync() {
    const g = this.game;
    const isTitle = g.state === 'title';
    this.els.titleOverlay.classList.toggle('hidden', !isTitle);
    this.els.hud.classList.toggle('hidden', isTitle);
    if (isTitle) {
      this.resetStatTracking();
      this.lastSeenLogEntry = null;
      if (this.logToastTimer) {
        clearTimeout(this.logToastTimer);
        this.logToastTimer = null;
      }
      this.els.bottomLeftPanel?.classList.remove('log-toast-active');
      this.closeMobilePopovers();
      this.refreshContinueButton();
      return;
    }

    // Top-left Hero stats
    const s = g.stats;
    this.els.heroClassBadge.textContent = g.classDef.name;
    this.els.heroNameHud.textContent = g.playerName;
    this.els.heroLevelRank.textContent = `Lv ${s.level} · ${g.rankTitle}`;
    this.els.floorBadge.textContent = s.teleFlag ? 'Floor ??' : LEVEL_NAMES[g.level];
    this.els.floorBadge.className = `floor-badge ${g.level === 0 ? 'town' : g.level > 15 ? 'volcano' : 'dungeon'}`;

    const hpPct = s.hpMax > 0 ? Math.max(0, Math.min(100, (s.hp / s.hpMax) * 100)) : 0;
    this.els.hpBarFill.style.width = `${hpPct}%`;
    this.els.hpText.textContent = `${s.hp} / ${s.hpMax}`;

    const spPct = s.spellMax > 0 ? Math.max(0, Math.min(100, (s.spells / s.spellMax) * 100)) : 0;
    this.els.spBarFill.style.width = `${spPct}%`;
    this.els.spText.textContent = `${s.spells} / ${s.spellMax}`;

    this.els.goldText.textContent = `${s.gold.toLocaleString()} gp`;
    const mobLeft = g.mobulsLeft;
    this.els.mobulText.textContent = `${g.mobulsElapsed} / 400 mobuls (${mobLeft} left)`;
    this.els.mobulText.classList.toggle('urgent', mobLeft < 60);

    // Active buffs
    const buffs = [];
    const t = g.timers;
    if (t.protection > 0 || t.altPro > 0) buffs.push(['PRO', 'buff-good']);
    if (t.globe > 0) buffs.push(['GLOBE', 'buff-good']);
    if (t.hasteSelf > 0) buffs.push(['HASTE', 'buff-good']);
    if (t.invis > 0) buffs.push(['INVIS', 'buff-good']);
    if (t.stealth > 0) buffs.push(['STEALTH', 'buff-good']);
    if (t.fireResist > 0) buffs.push(['FIRE-RES', 'buff-good']);
    if (t.awareness > 0 || g.passives.orb) buffs.push(['AWARE', 'buff-good']);
    if (t.seeInvis > 0) buffs.push(['SEE-INV', 'buff-good']);
    if (t.hero > 0) buffs.push(['HERO', 'buff-good']);
    if (t.giantStr > 0) buffs.push(['GIANT-STR', 'buff-good']);
    if (t.wtw > 0) buffs.push(['PHASE-WALL', 'buff-good']);
    if (t.timeStop > 0) buffs.push(['TIME-STOP', 'buff-good']);
    if (g.passives.eyeOfLarn) buffs.push(['EYE OF LARN', 'buff-epic']);
    if (t.blind > 0) buffs.push(['BLIND', 'buff-bad']);
    if (t.confuse > 0) buffs.push(['CONFUSED', 'buff-bad']);
    if (t.halfDam > 0) buffs.push(['SICK', 'buff-bad']);
    if (t.aggravate > 0) buffs.push(['AGGRAVATE', 'buff-bad']);
    if (g.wizard) buffs.push(['WIZARD', 'buff-epic']);
    if (g.balanceMode === 'casual') buffs.push(['CASUAL', 'buff-good']);
    this.els.buffStrip.innerHTML = buffs.map(([lbl, cls]) => `<span class="buff-pill ${cls}">${lbl}</span>`).join('');

    // Bottom stats strip (preserve DOM nodes so CSS flash animations complete across turns)
    const curr = {
      level: s.level,
      hp: s.hp,
      hpMax: s.hpMax,
      spells: s.spells,
      spellMax: s.spellMax,
      str: s.str + s.strExtra,
      int: s.int,
      wis: s.wis,
      con: s.con,
      dex: s.dex,
      cha: s.cha,
      ac: s.ac,
      wc: s.wc,
      xp: s.xp,
    };
    for (const key of ['str', 'int', 'wis', 'con', 'dex', 'cha', 'ac', 'wc', 'xp']) {
      const el = this.statValEls[key];
      if (el) el.textContent = key === 'xp' ? curr.xp.toLocaleString() : String(curr[key]);
    }

    if (this.prevHudStats) {
      const prev = this.prevHudStats;
      if (curr.level !== prev.level) {
        this.flashStat(this.els.heroLevelRank, curr.level - prev.level);
      }
      if (curr.hp !== prev.hp || curr.hpMax !== prev.hpMax) {
        const hpDir = curr.hp !== prev.hp ? curr.hp - prev.hp : curr.hpMax - prev.hpMax;
        this.flashStat(this.els.hpText, hpDir);
      }
      if (curr.spells !== prev.spells || curr.spellMax !== prev.spellMax) {
        const spDir = curr.spells !== prev.spells ? curr.spells - prev.spells : curr.spellMax - prev.spellMax;
        this.flashStat(this.els.spText, spDir);
      }
      for (const key of ['str', 'int', 'wis', 'con', 'dex', 'cha', 'ac', 'wc', 'xp']) {
        if (curr[key] !== prev[key]) {
          this.flashStat(this.statValEls[key], curr[key] - prev[key]);
        }
      }
    }
    this.prevHudStats = curr;

    // Adventure log (last 8 entries)
    const recent = g.log.slice(-8);
    this.els.logList.innerHTML = recent.map((entry) => `<div class="log-entry log-${entry.kind}">${escapeHtml(entry.text)}</div>`).join('');
    this.els.logList.scrollTop = this.els.logList.scrollHeight;

    const latestEntry = g.log.length > 0 ? g.log[g.log.length - 1] : null;
    if (latestEntry && latestEntry !== this.lastSeenLogEntry) {
      this.lastSeenLogEntry = latestEntry;
      if (!this.els.bottomLeftPanel?.classList.contains('mobile-open')) {
        this.triggerLogToast();
      }
    }

    // Spell targeting banner
    if (g.pendingDirection) {
      this.els.aimBanner.classList.remove('hidden');
      this.els.aimBanner.querySelector('span').textContent = `Aiming ${g.pendingDirection.name} — Click a direction or press an arrow/WASD key`;
    } else {
      this.els.aimBanner.classList.add('hidden');
    }

    // Floating context prompt
    if (g.pendingPrompt && !g.pendingModal && g.state === 'playing') {
      const p = g.pendingPrompt;
      this.els.promptCard.classList.remove('hidden');
      this.els.promptCard.innerHTML = `
        <div class="prompt-title">${escapeHtml(p.title)}</div>
        <div class="prompt-desc">${escapeHtml(p.description)}</div>
        <div class="prompt-actions">
          ${p.options.map((o) => `<button class="prompt-btn" data-key="${o.key}"><kbd>${o.key.toUpperCase()}</kbd> ${escapeHtml(o.label)}</button>`).join('')}
        </div>
      `;
      this.els.promptCard.querySelectorAll('.prompt-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.cb.onResolvePrompt(btn.dataset.key);
        });
      });
    } else {
      this.els.promptCard.classList.add('hidden');
    }

    // Side Drawer
    this.renderDrawer();

    // Service Modal
    this.renderServiceModal();

    // Endgame overlay (Won / Dead — delayed briefly after death so fall animation plays out)
    if (g.state === 'won' || (g.state === 'dead' && !this.deferEndgameDialog)) {
      this.els.endgameOverlay.classList.remove('hidden');
      const won = g.state === 'won';
      this.els.endgameContent.innerHTML = `
        <div class="endgame-badge ${won ? 'won' : 'dead'}">${won ? 'VICTORY!' : 'YOU HAVE PERISHED'}</div>
        <h2>${won ? 'Your Daughter Is Saved!' : `${escapeHtml(g.playerName)} Fell in Ularn`}</h2>
        <p class="endgame-sub">${won
          ? `You returned with the Potion of Cure Dianthroritis in ${g.mobulsElapsed} mobuls!`
          : `Cause of death: ${escapeHtml(g.deathReason)}`}</p>
        <div class="endgame-stats">
          <div><span>Class</span><b>${g.classDef.name}</b></div>
          <div><span>Level</span><b>${s.level} (${g.rankTitle})</b></div>
          <div><span>Final Floor</span><b>${LEVEL_NAMES[g.level]}</b></div>
          <div><span>Final Score</span><b>${g.getScore().toLocaleString()}</b></div>
        </div>
        <div class="endgame-actions">
          <button id="endgame-restart-btn" class="primary-btn">Return to Title Screen</button>
        </div>
      `;
      document.getElementById('endgame-restart-btn').addEventListener('click', () => {
        g.state = 'title';
        this.els.endgameOverlay.classList.add('hidden');
        this.sync();
      });
    } else {
      this.els.endgameOverlay.classList.add('hidden');
    }
  }

  renderDrawer() {
    const panel = this.els.drawerOverlay;
    if (!this.activeDrawer) {
      panel.classList.add('hidden');
      return;
    }
    panel.classList.remove('hidden');
    const g = this.game;

    if (this.activeDrawer === 'inventory') {
      const itemsHtml = [];
      for (let i = 0; i < g.inventoryLimit; i++) {
        const it = g.iven[i];
        if (!it) continue;
        const letter = String.fromCharCode(97 + i);
        const tags = [];
        if (g.wield === i) tags.push('<span class="eq-tag">WIELDED</span>');
        if (g.wear === i) tags.push('<span class="eq-tag">WORN</span>');
        if (g.shield === i) tags.push('<span class="eq-tag">SHIELD</span>');

        const btns = [];
        if (WEAPON_IDS.has(it.obj) || it.obj === OBJ.OBELT) {
          btns.push(`<button class="mini-btn" data-slot="${i}" data-act="wield">${g.wield === i ? 'Unwield' : 'Wield'}</button>`);
        }
        if (ARMOR_IDS.has(it.obj) || it.obj === OBJ.OSHIELD) {
          btns.push(`<button class="mini-btn" data-slot="${i}" data-act="wear">${(g.wear === i || g.shield === i) ? 'Remove' : 'Wear'}</button>`);
        }
        if (it.obj === OBJ.OPOTION) btns.push(`<button class="mini-btn" data-slot="${i}" data-act="quaff">Drink</button>`);
        if (it.obj === OBJ.OSCROLL || it.obj === OBJ.OBOOK) btns.push(`<button class="mini-btn" data-slot="${i}" data-act="read">Read</button>`);
        if (it.obj === OBJ.OCOOKIE) btns.push(`<button class="mini-btn" data-slot="${i}" data-act="eat">Eat</button>`);
        btns.push(`<button class="mini-btn danger" data-slot="${i}" data-act="drop">Drop</button>`);

        itemsHtml.push(`
          <div class="inv-row">
            <div class="inv-label"><kbd>${letter}</kbd> ${escapeHtml(g.itemLabel(it.obj, it.arg))} ${tags.join(' ')}</div>
            <div class="inv-btns">${btns.join('')}</div>
          </div>
        `);
      }

      panel.innerHTML = `
        <div class="drawer-header">
          <h3>Pack (${g.iven.filter(Boolean).length}/${g.inventoryLimit} · ${g.packWeight()} lbs)</h3>
          <button class="close-x" id="drawer-close-btn">✕</button>
        </div>
        <div class="drawer-body">
          ${itemsHtml.length ? itemsHtml.join('') : '<div class="empty-msg">Your pack is empty.</div>'}
        </div>
      `;
      panel.querySelectorAll('.mini-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.cb.onBeforeAction && !this.cb.onBeforeAction()) return;
          g.useInventorySlot(Number(btn.dataset.slot), btn.dataset.act);
          if (this.cb.onFlush) this.cb.onFlush();
          else this.sync();
        });
      });
    } else if (this.activeDrawer === 'spells') {
      const known = [];
      for (let i = 0; i < SPELLS.length; i++) {
        if (!g.spellKnown[i]) continue;
        const sp = SPELLS[i];
        known.push(`
          <div class="spell-row">
            <div>
              <div class="spell-name"><span class="spell-code">${sp.code}</span> ${escapeHtml(sp.name)}</div>
              <div class="spell-desc">${escapeHtml(sp.desc)}</div>
            </div>
            <button class="mini-btn cast-btn" data-spell="${i}" ${g.stats.spells <= 0 ? 'disabled' : ''}>Cast</button>
          </div>
        `);
      }
      panel.innerHTML = `
        <div class="drawer-header">
          <h3>Spellbook (${g.stats.spells}/${g.stats.spellMax} SP)</h3>
          <button class="close-x" id="drawer-close-btn">✕</button>
        </div>
        <div class="drawer-body">
          <div class="spell-code-bar">
            <input id="spell-code-input" type="text" maxlength="3" placeholder="3-letter code (e.g. mle)" />
            <button id="spell-code-cast" class="mini-btn">Cast</button>
          </div>
          ${known.length ? known.join('') : '<div class="empty-msg">You know no spells yet. Read spellbooks found in the dungeon!</div>'}
        </div>
      `;
      panel.querySelectorAll('.cast-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.cb.onBeforeAction && !this.cb.onBeforeAction()) return;
          this.activeDrawer = null;
          g.beginCastSpell(Number(btn.dataset.spell));
          if (this.cb.onFlush) this.cb.onFlush();
          else this.sync();
        });
      });
      const codeInput = panel.querySelector('#spell-code-input');
      const doCode = () => {
        if (!codeInput.value.trim()) return;
        if (this.cb.onBeforeAction && !this.cb.onBeforeAction()) return;
        this.activeDrawer = null;
        g.castSpellByCode(codeInput.value);
        if (this.cb.onFlush) this.cb.onFlush();
        else this.sync();
      };
      panel.querySelector('#spell-code-cast').addEventListener('click', doCode);
      codeInput.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') doCode();
      });
    } else if (this.activeDrawer === 'help') {
      panel.innerHTML = `
        <div class="drawer-header">
          <h3>Ularn Controls & Quest Guide</h3>
          <button class="close-x" id="drawer-close-btn">✕</button>
        </div>
        <div class="drawer-body help-body">
          <p><b>Your Quest:</b> Your daughter has dianthroritis! Explore the 15-level Dungeon and 5-level Volcano to recover the <b>Potion of Cure Dianthroritis</b> (guarded on V5) and bring it Home within <b>400 mobuls</b>.</p>
          <p><b>Movement:</b> Click any tile to walk (with automatic pathfinding), or use <b>WASD</b>, <b>Arrow Keys</b>, <b>Numpad</b>, or classic roguelike keys <b>h j k l y u b n</b>. Bump monsters to attack!</p>
          <p><b>Camera:</b> Scroll wheel to zoom, right-click & drag to peek around the map.</p>
          <p><b>Shortcuts:</b></p>
          <ul>
            <li><kbd>I</kbd> Inventory & Equip · <kbd>C</kbd> Spellbook</li>
            <li><kbd>.</kbd> Wait 1 turn · <kbd>^</kbd> Search traps</li>
            <li><kbd>Shift+C</kbd> Close open door · <kbd>Z</kbd> Self-teleport (Lv 10+)</li>
            <li><kbd>V</kbd> Cycle Wall View (Cutaway / X-Ray / Low)</li>
            <li><kbd>S</kbd> Save Game · <kbd>Esc</kbd> Close panel / Cancel aim</li>
          </ul>
        </div>
      `;
    } else if (this.activeDrawer === 'scores') {
      const scores = UlarnGame.loadScores();
      panel.innerHTML = `
        <div class="drawer-header">
          <h3>Hall of Fame</h3>
          <button class="close-x" id="drawer-close-btn">✕</button>
        </div>
        <div class="drawer-body">
          ${scores.length === 0 ? '<div class="empty-msg">No completed runs recorded yet.</div>' : scores.map((sc, idx) => `
            <div class="score-row ${sc.won ? 'won' : ''}">
              <div><b>#${idx + 1} ${escapeHtml(sc.name)}</b> (${sc.cls} Lv ${sc.level})</div>
              <div class="score-meta">${sc.score.toLocaleString()} pts · ${escapeHtml(sc.reason)}</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    const closeBtn = panel.querySelector('#drawer-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', () => { this.activeDrawer = null; this.sync(); });
  }

  renderServiceModal() {
    const g = this.game;
    const modal = g.pendingModal;
    if (!modal) {
      this.els.modalBackdrop.classList.add('hidden');
      this.lastModalKey = null;
      return;
    }
    if (this.lastModalKey !== modal) {
      this.modalMessage = '';
      this.lastModalKey = modal;
    }
    this.els.modalBackdrop.classList.remove('hidden');
    const box = this.els.modalContent;
    const msgBanner = this.modalMessage ? `<div class="modal-msg">${escapeHtml(this.modalMessage)}</div>` : '';

    if (modal === 'dnd') {
      const rows = g.dndStore
        .map((e, i) => ({ e, i }))
        .filter(({ e }) => e.qty > 0)
        .map(({ e, i }) => {
          const cost = e.price * 10;
          const label = e.obj === OBJ.OPOTION ? `potion of ${SPELLS_OR_POT(e)}`
            : e.obj === OBJ.OSCROLL ? `scroll of ${SCROLL_LABEL(e)}`
            : g.itemLabel(e.obj, e.arg);
          return `
            <div class="shop-row">
              <div><b>${escapeHtml(label)}</b> <span class="qty">×${e.qty}</span></div>
              <button class="mini-btn buy-btn" data-idx="${i}" ${g.stats.gold < cost ? 'disabled' : ''}>${cost.toLocaleString()} gp</button>
            </div>
          `;
        }).join('');
      box.innerHTML = `
        <div class="modal-header">
          <h2>Ularn Thrift Shoppe (DND Store)</h2>
          <span class="modal-gold">Gold: ${g.stats.gold.toLocaleString()} gp</span>
          <button class="close-x" id="modal-close">✕</button>
        </div>
        ${msgBanner}
        <div class="modal-list two-col">${rows}</div>
      `;
      box.querySelectorAll('.buy-btn').forEach((b) => {
        b.addEventListener('click', () => {
          this.modalMessage = g.buyDndItem(Number(b.dataset.idx));
          this.sync();
        });
      });
    } else if (modal === 'bank') {
      const gems = [];
      for (let i = 0; i < g.iven.length; i++) {
        const val = g.getGemAppraisal(i);
        if (val > 0) {
          gems.push(`
            <div class="shop-row">
              <div><b>${escapeHtml(g.itemLabel(g.iven[i].obj, g.iven[i].arg))}</b></div>
              <button class="mini-btn sell-gem-btn" data-slot="${i}">Sell for ${val.toLocaleString()} gp</button>
            </div>
          `);
        }
      }
      box.innerHTML = `
        <div class="modal-header">
          <h2>First National Bank of Ularn</h2>
          <button class="close-x" id="modal-close">✕</button>
        </div>
        ${msgBanner}
        <div class="bank-balances">
          <div>Carried Gold: <b>${g.stats.gold.toLocaleString()} gp</b></div>
          <div>Bank Account: <b>${g.stats.bank.toLocaleString()} gp</b></div>
        </div>
        <div class="bank-controls">
          <input id="bank-amt" type="number" min="1" placeholder="Amount" value="${Math.max(100, g.stats.gold)}" />
          <button class="mini-btn" id="bank-dep">Deposit</button>
          <button class="mini-btn" id="bank-dep-all">Deposit All</button>
          <button class="mini-btn" id="bank-wit">Withdraw</button>
          <button class="mini-btn" id="bank-wit-all">Withdraw All</button>
        </div>
        <h4 class="sub-head">Gemstone Appraisal</h4>
        <div class="modal-list">${gems.length ? gems.join('') : '<div class="empty-msg">You carry no gemstones or Eye of Larn to appraise.</div>'}</div>
      `;
      const amtEl = box.querySelector('#bank-amt');
      amtEl.addEventListener('keydown', (e) => e.stopPropagation());
      box.querySelector('#bank-dep').addEventListener('click', () => { this.modalMessage = g.bankDeposit(Number(amtEl.value)); this.sync(); });
      box.querySelector('#bank-dep-all').addEventListener('click', () => { this.modalMessage = g.bankDeposit(g.stats.gold); this.sync(); });
      box.querySelector('#bank-wit').addEventListener('click', () => { this.modalMessage = g.bankWithdraw(Number(amtEl.value)); this.sync(); });
      box.querySelector('#bank-wit-all').addEventListener('click', () => { this.modalMessage = g.bankWithdraw(g.stats.bank); this.sync(); });
      box.querySelectorAll('.sell-gem-btn').forEach((b) => {
        b.addEventListener('click', () => { this.modalMessage = g.sellGemAtBank(Number(b.dataset.slot)); this.sync(); });
      });
    } else if (modal === 'college') {
      const rows = COLLEGE_COURSES.map((c) => {
        const done = g.coursesTaken[c.id];
        const locked = c.prereq !== null && !g.coursesTaken[c.prereq];
        return `
          <div class="shop-row">
            <div>
              <b>${c.name}</b> <span class="qty">(${c.effect} · ${c.mobuls} mobuls)</span>
            </div>
            <button class="mini-btn enroll-btn" data-id="${c.id}" ${done || locked || g.stats.gold < c.cost ? 'disabled' : ''}>
              ${done ? 'Completed' : locked ? 'Needs Prereq' : `${c.cost} gp`}
            </button>
          </div>
        `;
      }).join('');
      box.innerHTML = `
        <div class="modal-header">
          <h2>College of Ularn</h2>
          <span class="modal-gold">Gold: ${g.stats.gold.toLocaleString()} gp</span>
          <button class="close-x" id="modal-close">✕</button>
        </div>
        ${msgBanner}
        <p class="modal-note">Courses permanently boost your attributes and fully restore HP & Spells, at the cost of 250 gp and time (mobuls).</p>
        <div class="modal-list">${rows}</div>
      `;
      box.querySelectorAll('.enroll-btn').forEach((b) => {
        b.addEventListener('click', () => { this.modalMessage = g.takeCollegeCourse(Number(b.dataset.id)); this.sync(); });
      });
    } else if (modal === 'trading') {
      const rows = [];
      for (let i = 0; i < g.iven.length; i++) {
        if (!g.iven[i]) continue;
        const val = g.getTradeValue(i);
        rows.push(`
          <div class="shop-row">
            <div><b>${escapeHtml(g.itemLabel(g.iven[i].obj, g.iven[i].arg))}</b></div>
            <button class="mini-btn sell-trade-btn" data-slot="${i}" ${val <= 0 ? 'disabled' : ''}>
              ${val === -1 ? 'Unidentified' : val === -2 ? 'Soulbound' : val <= 0 ? 'Not Accepted' : `Sell ${val.toLocaleString()} gp`}
            </button>
          </div>
        `);
      }
      box.innerHTML = `
        <div class="modal-header">
          <h2>Ularn Trading Post</h2>
          <span class="modal-gold">Gold: ${g.stats.gold.toLocaleString()} gp</span>
          <button class="close-x" id="modal-close">✕</button>
        </div>
        ${msgBanner}
        <div class="modal-list">${rows.length ? rows.join('') : '<div class="empty-msg">You have nothing in your pack to sell.</div>'}</div>
      `;
      box.querySelectorAll('.sell-trade-btn').forEach((b) => {
        b.addEventListener('click', () => { this.modalMessage = g.sellAtTradingPost(Number(b.dataset.slot)); this.sync(); });
      });
    } else if (modal === 'home') {
      box.innerHTML = `
        <div class="modal-header">
          <h2>Your Home</h2>
          <button class="close-x" id="modal-close">✕</button>
        </div>
        <div class="home-story">
          <p>Welcome home, <b>${escapeHtml(g.playerName)}</b>. The doctor's diagnosis is confirmed as <b>dianthroritis</b>.</p>
          <p>He estimates your daughter has only <b>${g.mobulsLeft} mobuls</b> remaining. Only the legendary <b>Potion of Cure Dianthroritis</b> — hidden deep within the 5th level of the Volcano (V5) — can save her.</p>
          <p>Return here while carrying the potion to cure her and win the game!</p>
        </div>
      `;
    } else if (modal === 'lrs') {
      box.innerHTML = `
        <div class="modal-header">
          <h2>Ularn Revenue Service (LRS)</h2>
          <button class="close-x" id="modal-close">✕</button>
        </div>
        ${msgBanner}
        <div class="home-story">
          <p>Outstanding Taxes Owed: <b>${g.outstandingTaxes.toLocaleString()} gp</b></p>
          <p>Gold Carried: <b>${g.stats.gold.toLocaleString()} gp</b></p>
          ${g.outstandingTaxes > 0 ? '<button class="mini-btn" id="lrs-pay-btn">Pay Outstanding Taxes</button>' : '<p>You are in good standing with the Ularn Revenue Service.</p>'}
        </div>
      `;
      const payBtn = box.querySelector('#lrs-pay-btn');
      if (payBtn) payBtn.addEventListener('click', () => { this.modalMessage = g.payTaxes(g.outstandingTaxes); this.sync(); });
    } else if (modal === 'pad') {
      const rows = MCDOPE_ITEMS.map((d) => `
        <div class="shop-row">
          <div><b>${d.name}</b></div>
          <button class="mini-btn mcdope-btn" data-id="${d.id}" ${g.drugsBought[d.id] || g.stats.gold < d.cost ? 'disabled' : ''}>
            ${g.drugsBought[d.id] ? 'Sold Out' : `${d.cost} gp`}
          </button>
        </div>
      `).join('');
      box.innerHTML = `
        <div class="modal-header">
          <h2>Dealer McDope's Pad</h2>
          <span class="modal-gold">Cash: ${g.stats.gold.toLocaleString()} gp</span>
          <button class="close-x" id="modal-close">✕</button>
        </div>
        ${msgBanner}
        <div class="modal-list">${rows}</div>
      `;
      box.querySelectorAll('.mcdope-btn').forEach((b) => {
        b.addEventListener('click', () => { this.modalMessage = g.buyMcDope(Number(b.dataset.id)); this.sync(); });
      });
    } else if (modal === 'genie') {
      const rows = SPELLS.map((sp, i) => `
        <div class="shop-row">
          <div><span class="spell-code">${sp.code}</span> <b>${sp.name}</b> — <span class="qty">${sp.desc}</span></div>
          <button class="mini-btn genie-btn" data-idx="${i}">Learn</button>
        </div>
      `).join('');
      box.innerHTML = `
        <div class="modal-header">
          <h2>The Magic Genie's Wish</h2>
          <button class="close-x" id="modal-close">✕</button>
        </div>
        <p class="modal-note">Choose any spell in Ularn to learn permanently:</p>
        <div class="modal-list">${rows}</div>
      `;
      box.querySelectorAll('.genie-btn').forEach((b) => {
        b.addEventListener('click', () => { g.genieWishSpell(Number(b.dataset.idx)); this.sync(); });
      });
    } else if (modal === 'genocide') {
      const rows = MONSTERS.slice(1, 57).map((m) => `
        <div class="shop-row">
          <div><b>${m.name}</b> <span class="qty">(LV ${m.lv})</span></div>
          <button class="mini-btn gen-btn" data-id="${m.id}" ${g.genocided.has(m.id) ? 'disabled' : ''}>${g.genocided.has(m.id) ? 'Extinct' : 'Genocide'}</button>
        </div>
      `).join('');
      box.innerHTML = `
        <div class="modal-header">
          <h2>Cast Genocide</h2>
          <button class="close-x" id="modal-close">✕</button>
        </div>
        <div class="modal-list two-col">${rows}</div>
      `;
      box.querySelectorAll('.gen-btn').forEach((b) => {
        b.addEventListener('click', () => { g.genocideMonster(Number(b.dataset.id)); this.sync(); });
      });
    }

    const closeBtn = box.querySelector('#modal-close');
    if (closeBtn) closeBtn.addEventListener('click', () => { g.pendingModal = null; this.modalMessage = ''; this.sync(); });
  }
}

import { POTIONS, SCROLLS } from '../engine/constants.js';
function SPELLS_OR_POT(e) { return POTIONS[e.arg] || 'mystery'; }
function SCROLL_LABEL(e) { return SCROLLS[e.arg] || 'mystery'; }

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

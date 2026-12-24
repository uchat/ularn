import {
  CHARACTER_CLASSES, LEVEL_NAMES, OBJ, OBJECT_NAMES, ARMOR_IDS, WEAPON_IDS, SPELLS,
  COLLEGE_COURSES, MCDOPE_ITEMS, MONSTERS, TIMELIMIT,
} from '../engine/constants.js';
import { UlarnGame } from '../engine/game.js';
import { pickRandomHeroName } from './heroNames.js';
import { MonsterDiaryView } from './monsterDiaryView.js';
import { drawItemIcon, ITEM_ICON_SIZE } from './itemIcon.js';
import { drawMonsterIcon, MONSTER_ICON_W, MONSTER_ICON_H } from './monsterIcon.js';
import { ItemInfoModal } from './itemInfoModal.js';

export class UIController {
  constructor(game, renderer, callbacks) {
    this.game = game;
    this.renderer = renderer;
    this.cb = callbacks;
    this.activeDrawer = null; // 'inventory' | 'spells' | 'diary' | 'help' | 'scores' | null
    this.diaryView = new MonsterDiaryView();
    this.itemInfoModal = new ItemInfoModal(document.getElementById('item-info-dialog'));
    this.selectedClassId = null;
    this.titleLaunching = false;
    this.modalMessage = '';
    this.lastModalKey = null;
    this.deferEndgameDialog = false;
    this.lastSeenLogEntry = null;
    this.logToasts = [];
    this.logToastStaggerTimers = [];
    this.prevHudStats = null;
    this.statValEls = {};
    this._floatingCenterVisible = false;
    this._lastBottomBarH = 0;

    this.els = {
      titleOverlay: document.getElementById('title-overlay'),
      titleStatsPanel: document.getElementById('title-hud-stats'),
      titleHeroClass: document.getElementById('title-hero-class'),
      titleHeroVitals: document.getElementById('title-hero-vitals'),
      titleHeroTagline: document.getElementById('title-hero-tagline'),
      titleHeroAttrs: document.getElementById('title-hero-attrs'),
      titleHeroGear: document.getElementById('title-hero-gear'),
      titleHeroSpells: document.getElementById('title-hero-spells'),
      btnHeroPrev: document.getElementById('btn-hero-prev'),
      btnHeroNext: document.getElementById('btn-hero-next'),
      btnTitleMute: document.getElementById('btn-title-mute'),
      btnTitleInfo: document.getElementById('btn-title-info'),
      titleInfoDialog: document.getElementById('title-info-dialog'),
      titleInfoClose: document.getElementById('title-info-close'),
      titleTooltip: document.getElementById('title-tooltip'),
      heroNameInput: document.getElementById('hero-name-input'),
      btnRandomName: document.getElementById('btn-random-name'),
      diffSelect: document.getElementById('difficulty-select'),
      balanceSelect: document.getElementById('balance-mode-select'),
      startBtn: document.getElementById('start-game-btn'),
      continueRow: document.getElementById('continue-row'),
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
      logToastStack: document.getElementById('log-toast-stack'),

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
      btnDiary: document.getElementById('btn-diary'),
      btnMobileMap: document.getElementById('btn-mobile-map'),
      btnMobileLog: document.getElementById('btn-mobile-log'),
      btnMobileStats: document.getElementById('btn-mobile-stats'),
      btnFloatingCenter: document.getElementById('btn-floating-center'),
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
    this.els.btnHeroPrev?.addEventListener('click', () => {
      this.cb.onCycleHero?.(-1);
    });
    this.els.btnHeroNext?.addEventListener('click', () => {
      this.cb.onCycleHero?.(1);
    });
    this.els.btnTitleMute?.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.syncMuteButtons(muted);
    });
    this.els.btnTitleInfo?.addEventListener('click', () => {
      this.openTitleInfo();
    });
    this.els.titleInfoClose?.addEventListener('click', () => {
      this.closeTitleInfo();
    this.syncBottomBarHeight();
    });
    this.els.titleInfoDialog?.addEventListener('click', (e) => {
      if (e.target === this.els.titleInfoDialog) {
        this.closeTitleInfo();
    this.syncBottomBarHeight();
      }
    });
    this.els.btnRandomName?.addEventListener('click', () => {
      if (this.titleLaunching || !this.els.heroNameInput) return;
      this.els.heroNameInput.value = pickRandomHeroName(this.els.heroNameInput.value);
    });

    this.els.startBtn.addEventListener('click', () => {
      this.triggerStartGame();
    });

    this.els.continueBtn.addEventListener('click', () => {
      this.triggerContinueGame();
    });

    this.resetTitleSelection();
  }

  syncMuteButtons(muted) {
    const icon = muted ? '🔇' : '🔊';
    if (this.els.btnTitleMute) this.els.btnTitleMute.textContent = icon;
    const hudMute = document.getElementById('btn-mute');
    if (hudMute) hudMute.textContent = icon;
  }

  formatGearLabel(objId) {
    const raw = (OBJECT_NAMES[objId] || 'item').replace(/^(a|an|the)\s+/i, '');
    return raw
      .split(' ')
      .map((w, i) => (i > 0 && w.toLowerCase() === 'of' ? 'of' : w.charAt(0).toUpperCase() + w.slice(1)))
      .join(' ');
  }

  formatStartingGear(cls) {
    const items = cls.startItems();
    const parts = [];
    let potions = 0;
    let scrolls = 0;
    for (const it of items) {
      if (it.id === OBJ.OPOTION) potions++;
      else if (it.id === OBJ.OSCROLL) scrolls++;
      else parts.push(this.formatGearLabel(it.id));
    }
    if (potions > 0) parts.push(`${potions} ${potions === 1 ? 'Potion' : 'Potions'}`);
    if (scrolls > 0) parts.push(`${scrolls} ${scrolls === 1 ? 'Scroll' : 'Scrolls'}`);
    return parts.length ? parts.join(', ') : 'None';
  }

  formatStartingSpells(cls) {
    if (!cls.knownSpells || cls.knownSpells.length === 0) return 'None';
    return cls.knownSpells.map((idx) => SPELLS[idx]?.name).filter(Boolean).join(', ') || 'None';
  }

  showTitleHeroStats(cls) {
    if (!cls) return;
    this.selectedClassId = cls.id;
    this.els.titleHeroClass.textContent = cls.name;
    this.els.titleHeroVitals.textContent = `HP ${cls.hp} · SP ${cls.spellMax}`;
    this.els.titleHeroTagline.textContent = cls.tagline;

    const attrs = [
      ['STR', cls.stats.str],
      ['INT', cls.stats.int],
      ['WIS', cls.stats.wis],
      ['CON', cls.stats.con],
      ['DEX', cls.stats.dex],
      ['CHA', cls.stats.cha],
    ];
    this.els.titleHeroAttrs.innerHTML = attrs
      .map(([lbl, val]) => `<div class="title-attr-pill"><b>${lbl}</b>${val}</div>`)
      .join('');

    this.els.titleHeroGear.innerHTML = `<b>Gear:</b> ${escapeHtml(this.formatStartingGear(cls))}`;
    this.els.titleHeroSpells.innerHTML = `<b>Spells:</b> ${escapeHtml(this.formatStartingSpells(cls))}`;

    this.els.titleStatsPanel.classList.remove('hidden');
    this.els.startBtn.disabled = this.titleLaunching;
    this.els.startBtn.textContent = 'Start New Game';
    this.refreshContinueButton();
  }

  hideTitleHeroStats() {
    this.selectedClassId = null;
    this.els.titleStatsPanel.classList.add('hidden');
    this.els.startBtn.disabled = true;
    this.els.startBtn.textContent = 'Select a Hero';
    this.refreshContinueButton();
  }

  resetTitleSelection() {
    this.setTitleLaunching(false);
    this.hideTitleHeroStats();
    this.hideTitleTooltip();
  }

  isTitleInfoOpen() {
    return Boolean(this.els.titleInfoDialog?.open);
  }

  openTitleInfo() {
    const dlg = this.els.titleInfoDialog;
    if (!dlg || this.titleLaunching) return;
    this.hideTitleTooltip();
    if (this.activeDrawer) {
      this.activeDrawer = null;
      this.renderDrawer();
    }
    if (!dlg.open) {
      if (typeof dlg.showModal === 'function') dlg.showModal();
      else dlg.setAttribute('open', '');
    }
  }

  closeTitleInfo() {
    const dlg = this.els.titleInfoDialog;
    if (!dlg) return;
    if (dlg.open) {
      if (typeof dlg.close === 'function') dlg.close();
      else dlg.removeAttribute('open');
    }
  }

  setTitleLaunching(launching) {
    this.titleLaunching = launching;
    if (launching) this.closeTitleInfo();
    if (this.els.heroNameInput) this.els.heroNameInput.disabled = launching;
    if (this.els.btnRandomName) this.els.btnRandomName.disabled = launching;
    if (this.els.diffSelect) this.els.diffSelect.disabled = launching;
    if (this.els.balanceSelect) this.els.balanceSelect.disabled = launching;
    this.refreshContinueButton();
    if (this.els.btnHeroPrev) this.els.btnHeroPrev.disabled = launching;
    if (this.els.btnHeroNext) this.els.btnHeroNext.disabled = launching;
    if (this.els.btnTitleScores) this.els.btnTitleScores.disabled = launching;
    if (this.els.btnTitleInfo) this.els.btnTitleInfo.disabled = launching;
    if (this.els.startBtn) this.els.startBtn.disabled = launching || !this.selectedClassId;
  }

  triggerStartGame() {
    if (!this.selectedClassId || this.titleLaunching) return;
    const name = this.els.heroNameInput.value.trim() || 'Adventurer';
    const diff = Number(this.els.diffSelect.value) || 0;
    const balance = this.els.balanceSelect?.value || 'classic';
    this.cb.onRequestLaunch(this.selectedClassId, name, diff, balance);
  }

  triggerContinueGame(classId = null) {
    const targetId = classId || this.selectedClassId;
    if (!targetId || this.titleLaunching) return;
    if (!UlarnGame.hasSave(targetId)) return;
    this.cb.onLoadGame(targetId);
  }

  refreshContinueButton() {
    const hasAnySave = UlarnGame.hasSave();
    if (!hasAnySave) {
      this.els.continueRow?.classList.add('hidden');
      this.els.continueBtn?.classList.remove('continue-accent');
      if (this.els.continueBtn) this.els.continueBtn.disabled = true;
      return;
    }
    this.els.continueRow?.classList.remove('hidden');
    const summary = this.selectedClassId ? UlarnGame.getSaveSummary(this.selectedClassId) : null;
    if (summary) {
      this.els.continueBtn.disabled = this.titleLaunching;
      this.els.continueBtn.textContent = `▶ Continue · ${summary.name} (Lv ${summary.level} ${summary.cls} · ${summary.floor})`;
      this.els.continueBtn.classList.add('continue-accent');
    } else {
      this.els.continueBtn.disabled = true;
      this.els.continueBtn.classList.remove('continue-accent');
      const cls = CHARACTER_CLASSES.find((c) => c.id === this.selectedClassId);
      this.els.continueBtn.textContent = cls ? `No Saved Game for ${cls.name}` : 'Select a Saved Hero to Continue';
    }
  }

  updateTitleTooltip(hit, clientX, clientY) {
    const tip = this.els.titleTooltip;
    if (!tip) return;
    if (!hit || (hit.type !== 'graveyard' && hit.type !== 'archway' && hit.type !== 'hero')) {
      this.hideTitleTooltip();
      return;
    }
    if (hit.type === 'hero') {
      const s = hit.saveSummary;
      if (!s) {
        this.hideTitleTooltip();
        return;
      }
      tip.textContent = `Saved: ${s.name} · Lv ${s.level} ${s.cls} · ${s.floor}`;
    } else if (hit.type === 'archway') {
      if (!hit.canEnter) {
        tip.textContent = 'Select a Hero first to enter Town';
      } else if (hit.saveSummary) {
        const s = hit.saveSummary;
        tip.textContent = `▶ Continue · ${s.name} (Lv ${s.level} ${s.cls} · ${s.floor})`;
      } else {
        tip.textContent = `Start New Game as ${hit.className}`;
      }
    } else if (hit.isSignpost || !hit.entry) {
      tip.textContent = 'Hall of Fame — Click to view runs';
    } else {
      const sc = hit.entry;
      const prefix = sc.won ? '🏆 ' : '';
      const floorSuffix = sc.won ? '' : ` (${sc.floor})`;
      tip.textContent = `${prefix}${sc.name} (${sc.cls}) · ${Number(sc.score || 0).toLocaleString()} pts — ${sc.reason}${floorSuffix}`;
    }
    tip.classList.remove('hidden');
    const pad = 10;
    const w = tip.offsetWidth || 220;
    const h = tip.offsetHeight || 36;
    const left = Math.max(pad, Math.min(window.innerWidth - w - pad, clientX + 14));
    const top = Math.max(pad, Math.min(window.innerHeight - h - pad, clientY - h - 10));
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  }

  hideTitleTooltip() {
    this.els.titleTooltip?.classList.add('hidden');
  }

  bindHudButtons() {
    document.getElementById('btn-inventory').addEventListener('click', () => this.toggleDrawer('inventory'));
    document.getElementById('btn-spells').addEventListener('click', () => this.toggleDrawer('spells'));
    document.getElementById('btn-wait').addEventListener('click', () => this.cb.onWait());
    document.getElementById('btn-search').addEventListener('click', () => this.cb.onSearch());
    document.getElementById('btn-door').addEventListener('click', () => this.cb.onCloseDoor());
    document.getElementById('btn-teleport').addEventListener('click', () => this.cb.onTeleport());
    document.getElementById('btn-save').addEventListener('click', () => { this.game.saveGame(); this.sync(); });
    document.getElementById('btn-diary').addEventListener('click', () => this.toggleDrawer('diary'));
    document.getElementById('btn-help').addEventListener('click', () => this.toggleDrawer('help'));
    document.getElementById('btn-mute').addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.syncMuteButtons(muted);
    });
    document.getElementById('btn-walls').addEventListener('click', () => {
      this.cb.onCycleWallMode();
    });
    document.getElementById('btn-zoom-in').addEventListener('click', () => this.renderer.setZoomDelta(0.18));
    document.getElementById('btn-zoom-out').addEventListener('click', () => this.renderer.setZoomDelta(-0.18));
    document.getElementById('btn-center').addEventListener('click', () => {
      this.renderer.recenterCamera();
      this.syncFloatingCenterButton();
    });
    this.els.btnFloatingCenter?.addEventListener('click', () => {
      this.renderer.recenterCamera();
      this.syncFloatingCenterButton();
    });
    document.getElementById('btn-cancel-aim').addEventListener('click', () => {
      this.game.cancelAim();
      this.sync();
    });

    this.els.btnMobileMap?.addEventListener('click', () => {
      const opening = !this.els.topRightPanel.classList.contains('mobile-open');
      this.els.topRightPanel.classList.toggle('mobile-open', opening);
      if (opening) {
        if (this.activeDrawer) {
          this.activeDrawer = null;
          this.diaryView.stopAnimation();
          this.renderDrawer();
        }
        this.els.bottomLeftPanel?.classList.remove('mobile-open');
        this.els.bottomRightPanel?.classList.remove('mobile-open');
        this.els.btnMobileLog?.classList.remove('mobile-active');
        this.els.btnMobileStats?.classList.remove('mobile-active');
        this.syncBottomBarHeight();
        this.syncFloatingCenterButton();
      }
    });

    this.els.btnMobileLog?.addEventListener('click', () => {
      const opening = !this.els.bottomLeftPanel.classList.contains('mobile-open');
      this.els.bottomLeftPanel.classList.toggle('mobile-open', opening);
      this.els.btnMobileLog.classList.toggle('mobile-active', opening);
      if (opening) {
        if (this.activeDrawer) {
          this.activeDrawer = null;
          this.diaryView.stopAnimation();
          this.renderDrawer();
        }
        this.els.topRightPanel?.classList.remove('mobile-open');
        this.els.logList.scrollTop = this.els.logList.scrollHeight;
        this.syncFloatingCenterButton();
      }
    });

    this.els.btnMobileStats?.addEventListener('click', () => {
      const opening = !this.els.bottomRightPanel.classList.contains('mobile-open');
      this.els.bottomRightPanel.classList.toggle('mobile-open', opening);
      this.els.btnMobileStats.classList.toggle('mobile-active', opening);
      if (opening) {
        this.els.topRightPanel?.classList.remove('mobile-open');
      }
      this.syncBottomBarHeight();
    });

    this.els.topLeftPanel?.addEventListener('click', () => {
      this.els.topLeftPanel.classList.toggle('mobile-open');
    });

    if (this.els.bottomRightPanel && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => this.syncBottomBarHeight());
      ro.observe(this.els.bottomRightPanel);
    }
    window.addEventListener('resize', () => this.syncBottomBarHeight());
  }

  syncBottomBarHeight() {
    const el = this.els.bottomRightPanel;
    if (!el) return;
    const h = Math.ceil(el.getBoundingClientRect().height);
    if (h > 0 && h !== this._lastBottomBarH) {
      this._lastBottomBarH = h;
      document.documentElement.style.setProperty('--bottom-bar-h', `${h}px`);
    }
  }

  closeMobilePopovers({ keepStats = false } = {}) {
    this.els.topLeftPanel?.classList.remove('mobile-open');
    this.els.topRightPanel?.classList.remove('mobile-open');
    this.els.bottomLeftPanel?.classList.remove('mobile-open');
    this.els.btnMobileLog?.classList.remove('mobile-active');
    if (!keepStats) {
      this.els.bottomRightPanel?.classList.remove('mobile-open');
      this.els.btnMobileStats?.classList.remove('mobile-active');
    }
    this.syncBottomBarHeight();
  }

  syncFloatingCenterButton() {
    const show =
      this.game.state === 'playing' &&
      !this.game.pendingModal &&
      !this.activeDrawer &&
      this.renderer.isPanned();
    if (show !== this._floatingCenterVisible) {
      this._floatingCenterVisible = show;
      this.els.btnFloatingCenter?.classList.toggle('hidden', !show);
    }
  }

  getMaxVisibleLogToasts() {
    return window.matchMedia('(max-width: 768px), (max-height: 540px)').matches ? 3 : 5;
  }

  clearLogToasts() {
    for (const tid of this.logToastStaggerTimers) clearTimeout(tid);
    this.logToastStaggerTimers = [];
    for (const rec of this.logToasts) {
      if (rec.hideTimer) clearTimeout(rec.hideTimer);
      if (rec.removeTimer) clearTimeout(rec.removeTimer);
      rec.el.remove();
    }
    this.logToasts = [];
    if (this.els.logToastStack) this.els.logToastStack.innerHTML = '';
    this.lastSeenLogEntry = null;
  }

  enqueueLogToasts(entries) {
    if (!this.els.logToastStack || !entries.length) return;
    const batch = entries.slice(-this.getMaxVisibleLogToasts());
    this.pushLogToast(batch[0]);
    for (let i = 1; i < batch.length; i++) {
      const entry = batch[i];
      const tid = setTimeout(() => {
        const idx = this.logToastStaggerTimers.indexOf(tid);
        if (idx !== -1) this.logToastStaggerTimers.splice(idx, 1);
        if (this.game.state !== 'title') this.pushLogToast(entry);
      }, i * 65);
      this.logToastStaggerTimers.push(tid);
    }
  }

  pushLogToast(entry) {
    const stack = this.els.logToastStack;
    if (!stack || !entry) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const existing = this.logToasts.filter((t) => !t.leaving);
    const firstTops = new Map();

    if (!reducedMotion) {
      for (const t of existing) {
        t.el.style.transition = 'none';
        t.el.style.transform = '';
        t.el.classList.remove('log-toast-enter');
        firstTops.set(t, t.el.getBoundingClientRect().top);
      }
    }

    const el = document.createElement('div');
    el.className = `log-toast log-${entry.kind || 'normal'} log-toast-enter`;
    el.textContent = entry.text;
    stack.appendChild(el);

    if (!reducedMotion) {
      for (const t of existing) {
        const dy = firstTops.get(t) - t.el.getBoundingClientRect().top;
        if (Math.abs(dy) > 0.5) {
          t.el.style.transform = `translateY(${dy}px)`;
        }
      }
    }

    void stack.offsetHeight;

    el.classList.remove('log-toast-enter');
    if (!reducedMotion) {
      for (const t of existing) {
        t.el.style.transition = '';
        t.el.style.transform = '';
      }
    }

    const rec = { el, leaving: false, hideTimer: null, removeTimer: null };
    rec.hideTimer = setTimeout(() => this.dismissLogToast(rec), 4000);
    this.logToasts.push(rec);

    const maxVisible = this.getMaxVisibleLogToasts();
    const active = this.logToasts.filter((t) => !t.leaving);
    for (let i = 0; i < active.length - maxVisible; i++) {
      this.dismissLogToast(active[i]);
    }
  }

  dismissLogToast(rec) {
    if (!rec || rec.leaving) return;
    rec.leaving = true;
    if (rec.hideTimer) {
      clearTimeout(rec.hideTimer);
      rec.hideTimer = null;
    }
    rec.el.style.transition = '';
    rec.el.style.transform = '';
    rec.el.classList.remove('log-toast-enter');
    rec.el.classList.add('log-toast-leaving');

    const cleanup = () => {
      if (rec.removeTimer) {
        clearTimeout(rec.removeTimer);
        rec.removeTimer = null;
      }
      rec.el.removeEventListener('transitionend', onEnd);
      rec.el.remove();
      const idx = this.logToasts.indexOf(rec);
      if (idx !== -1) this.logToasts.splice(idx, 1);
    };
    const onEnd = (e) => {
      if (e.target === rec.el && e.propertyName === 'opacity') cleanup();
    };
    rec.el.addEventListener('transitionend', onEnd);
    rec.removeTimer = setTimeout(cleanup, 450);
  }

  resetDiaryState() {
    this.diaryView.reset();
  }

  toggleDrawer(name) {
    this.activeDrawer = this.activeDrawer === name ? null : name;
    if (this.activeDrawer === 'diary') {
      this.game.markMonsterDiaryRead();
    } else {
      this.diaryView.stopAnimation();
    }
    if (this.activeDrawer) {
      this.closeMobilePopovers({ keepStats: true });
    }
    this.sync();
  }

  closeAllOverlays() {
    this.activeDrawer = null;
    this.diaryView.stopAnimation();
    this.itemInfoModal?.close();
    this.closeTitleInfo();
    this.syncBottomBarHeight();
    this.closeMobilePopovers();
    if (this.game.pendingModal) {
      this.game.dismissModal();
      this.modalMessage = '';
    }
    this.sync();
  }

  sync() {
    const g = this.game;
    const isTitle = g.state === 'title';
    document.body.classList.toggle('on-title-screen', isTitle);
    this.els.titleOverlay.classList.toggle('hidden', !isTitle);
    this.els.hud.classList.toggle('hidden', isTitle);
    if (isTitle) {
      this.diaryView.stopAnimation();
      this.itemInfoModal?.close();
      this.resetStatTracking();
      this.clearLogToasts();
      this.closeMobilePopovers();
      this.syncFloatingCenterButton();
      this.refreshContinueButton();
      this.renderDrawer();
      return;
    }
    this.closeTitleInfo();
    this.syncBottomBarHeight();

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
    const hasUnreadDiary = Boolean(g.monsterDiaryUnread);
    this.els.btnDiary?.classList.toggle('has-unread', hasUnreadDiary);
    this.els.btnMobileMap?.classList.toggle('has-unread', hasUnreadDiary);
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
    if (g.stats.lifeProt > 0) {
      const lp = g.stats.lifeProt;
      const lbl = lp > 1 ? `LIFE-PROT ×${lp}` : 'LIFE-PROT';
      const tip = `Revives you at full HP upon fatal harm (${lp} charge${lp === 1 ? '' : 's'} remaining; does not prevent Home time limit or Angry Genie)`;
      buffs.push([lbl, 'buff-epic', tip]);
    }
    if (t.blind > 0) buffs.push(['BLIND', 'buff-bad', 'Cannot see surroundings or read scrolls, books, or fortunes']);
    if (t.confuse > 0) buffs.push(['CONFUSED', 'buff-bad', '75% chance of random movement; aimed spells fizzle']);
    if (t.halfDam > 0) buffs.push(['SICK', 'buff-bad', 'Halves melee attack damage dealt to monsters']);
    if (t.aggravate > 0) buffs.push(['AGGRAVATE', 'buff-bad', 'Wakes monsters on the floor and makes them pursue you']);
    if (t.hasteMonst > 0) buffs.push(['HASTE-MON', 'buff-bad', 'Monsters move and act twice per turn']);
    if (t.itching > 0) buffs.push(['ITCHING', 'buff-bad', '50% chance per turn to tear off equipped armor and shield']);
    if (t.clumsiness > 0) buffs.push(['CLUMSY', 'buff-bad', '33% chance per turn to drop wielded weapon']);
    if (g.wizard) buffs.push(['WIZARD', 'buff-epic']);
    if (g.balanceMode === 'casual') buffs.push(['CASUAL', 'buff-good']);
    this.els.buffStrip.innerHTML = buffs
      .map(([lbl, cls, tip]) => `<span class="buff-pill ${cls}"${tip ? ` title="${tip}"` : ''}>${lbl}</span>`)
      .join('');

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

    if (g.log.length > 0) {
      let newEntries = [];
      if (!this.lastSeenLogEntry) {
        newEntries = g.log.slice(-this.getMaxVisibleLogToasts());
      } else {
        const prevIdx = g.log.indexOf(this.lastSeenLogEntry);
        newEntries = prevIdx === -1
          ? g.log.slice(-this.getMaxVisibleLogToasts())
          : g.log.slice(prevIdx + 1);
      }
      this.lastSeenLogEntry = g.log[g.log.length - 1];
      if (newEntries.length > 0) {
        this.enqueueLogToasts(newEntries);
      }
    } else {
      this.lastSeenLogEntry = null;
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

    this.syncFloatingCenterButton();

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
        this.els.endgameOverlay.classList.add('hidden');
        this.cb.onReturnToTitle();
      });
    } else {
      this.els.endgameOverlay.classList.add('hidden');
    }
  }

  renderDrawer() {
    const panel = this.els.drawerOverlay;
    if (!this.activeDrawer) {
      this.diaryView.stopAnimation();
      panel.dataset.drawer = '';
      panel.classList.add('hidden');
      return;
    }
    panel.classList.remove('hidden');
    const g = this.game;

    if (this.activeDrawer !== 'diary') {
      this.diaryView.stopAnimation();
      panel.dataset.drawer = this.activeDrawer;
    }

    if (this.activeDrawer === 'diary') {
      this.diaryView.render(panel, g, () => {
        this.activeDrawer = null;
        this.diaryView.stopAnimation();
        this.sync();
      });
      return;
    }

    if (this.activeDrawer === 'inventory') {
      const itemsHtml = [];
      for (let i = 0; i < g.inventoryLimit; i++) {
        const it = g.iven[i];
        if (!it) continue;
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
            <button type="button" class="inv-label item-info-trigger" data-slot="${i}" title="Inspect item details">
              <canvas class="inv-icon" width="${ITEM_ICON_SIZE}" height="${ITEM_ICON_SIZE}" data-obj="${it.obj}" data-arg="${it.arg ?? 0}" aria-hidden="true"></canvas>
              <span class="inv-name">${escapeHtml(g.itemLabel(it.obj, it.arg))}${tags.length ? ` ${tags.join(' ')}` : ''}</span>
              <span class="info-cue" aria-hidden="true">ⓘ</span>
            </button>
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
      panel.querySelectorAll('canvas.inv-icon').forEach((canvas) => {
        drawItemIcon(canvas, Number(canvas.dataset.obj), Number(canvas.dataset.arg));
      });
      panel.querySelectorAll('.item-info-trigger').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slotIdx = Number(btn.dataset.slot);
          const item = g.iven[slotIdx];
          if (!item) return;
          this.itemInfoModal.open(g, { obj: item.obj, arg: item.arg, slotIdx, source: 'pack' });
        });
      });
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
          <h3>ULarn 2000 Controls & Quest Guide</h3>
          <button class="close-x" id="drawer-close-btn">✕</button>
        </div>
        <div class="drawer-body help-body">
          <p><b>Your Quest:</b> Your daughter has dianthroritis! Explore the Dungeon and Volcano to recover the <b>Potion of Cure Dianthroritis</b>and bring it Home within <b>400 mobuls</b>.</p>
          <p><b>Movement &amp; Combat:</b> Click or tap any tile to walk, or use <b>WASD</b>, <b>Arrow Keys</b>, <b>Numpad</b>, or classic roguelike keys <b>h j k l y u b n</b>. Bump monsters to attack, and <b>press &amp; hold</b> (mouse or touch) for repeated actions.</p>
          <p><b>Camera:</b> Scroll wheel or pinch to zoom; right-click drag (desktop) or 1-finger drag (touch) to pan around the map.</p>
          <p><b>Shortcuts:</b></p>
          <ul>
            <li><kbd>I</kbd> Inventory & Equip · <kbd>C</kbd> Spellbook · <kbd>M</kbd> Monster Diary</li>
            <li><kbd>.</kbd> Wait 1 turn · <kbd>^</kbd> Search traps</li>
            <li><kbd>Shift+C</kbd> Close open door · <kbd>Z</kbd> Self-teleport (Lv 10+)</li>
            <li><kbd>V</kbd> Cycle Wall View (Cutaway / X-Ray / Low)</li>
            <li><kbd>S</kbd> Save Game · <kbd>Esc</kbd> Close panel / Cancel aim</li>
          </ul>
          <p><b>More Help:</b> <a href="https://github.com/ularn/ularn/blob/master/README.spoilers" target="_blank" rel="noopener noreferrer">Hints &amp; Spoilers</a></p>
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
    const isNewModal = this.lastModalKey !== modal;
    if (isNewModal) {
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
              <button type="button" class="shop-item-btn item-info-trigger" data-idx="${i}" title="Inspect item details">
                <canvas class="inv-icon" width="${ITEM_ICON_SIZE}" height="${ITEM_ICON_SIZE}" data-obj="${e.obj}" data-arg="${e.arg ?? 0}" aria-hidden="true"></canvas>
                <span class="inv-name"><b>${escapeHtml(label)}</b> <span class="qty">×${e.qty}</span></span>
                <span class="info-cue" aria-hidden="true">ⓘ</span>
              </button>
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
      box.querySelectorAll('canvas.inv-icon').forEach((canvas) => {
        drawItemIcon(canvas, Number(canvas.dataset.obj), Number(canvas.dataset.arg));
      });
      box.querySelectorAll('.item-info-trigger').forEach((b) => {
        b.addEventListener('click', () => {
          const entry = g.dndStore[Number(b.dataset.idx)];
          if (!entry) return;
          this.itemInfoModal.open(g, { obj: entry.obj, arg: entry.arg, source: 'dnd', price: entry.price * 10 });
        });
      });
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
              <button type="button" class="shop-item-btn item-info-trigger" data-slot="${i}" title="Inspect item details">
                <canvas class="inv-icon" width="${ITEM_ICON_SIZE}" height="${ITEM_ICON_SIZE}" data-obj="${g.iven[i].obj}" data-arg="${g.iven[i].arg ?? 0}" aria-hidden="true"></canvas>
                <span class="inv-name"><b>${escapeHtml(g.itemLabel(g.iven[i].obj, g.iven[i].arg))}</b></span>
                <span class="info-cue" aria-hidden="true">ⓘ</span>
              </button>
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
      box.querySelectorAll('canvas.inv-icon').forEach((canvas) => {
        drawItemIcon(canvas, Number(canvas.dataset.obj), Number(canvas.dataset.arg));
      });
      box.querySelectorAll('.item-info-trigger').forEach((b) => {
        b.addEventListener('click', () => {
          const slotIdx = Number(b.dataset.slot);
          const item = g.iven[slotIdx];
          if (!item) return;
          this.itemInfoModal.open(g, { obj: item.obj, arg: item.arg, slotIdx, source: 'bank' });
        });
      });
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
            <button type="button" class="shop-item-btn item-info-trigger" data-slot="${i}" title="Inspect item details">
              <canvas class="inv-icon" width="${ITEM_ICON_SIZE}" height="${ITEM_ICON_SIZE}" data-obj="${g.iven[i].obj}" data-arg="${g.iven[i].arg ?? 0}" aria-hidden="true"></canvas>
              <span class="inv-name"><b>${escapeHtml(g.itemLabel(g.iven[i].obj, g.iven[i].arg))}</b></span>
              <span class="info-cue" aria-hidden="true">ⓘ</span>
            </button>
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
      box.querySelectorAll('canvas.inv-icon').forEach((canvas) => {
        drawItemIcon(canvas, Number(canvas.dataset.obj), Number(canvas.dataset.arg));
      });
      box.querySelectorAll('.item-info-trigger').forEach((b) => {
        b.addEventListener('click', () => {
          const slotIdx = Number(b.dataset.slot);
          const item = g.iven[slotIdx];
          if (!item) return;
          this.itemInfoModal.open(g, { obj: item.obj, arg: item.arg, slotIdx, source: 'trading' });
        });
      });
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
          <p>He estimates your daughter has only <b>${g.mobulsLeft} mobuls</b> remaining. Only the legendary <b>Potion of Cure Dianthroritis</b> — hidden deep within the Volcano — can save her.</p>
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
      const rows = MONSTERS.slice(1, 57).map((m) => {
        const extinct = g.genocided.has(m.id);
        return `
        <div class="shop-row${extinct ? ' gen-row-extinct' : ''}">
          <div class="inv-label">
            <canvas class="monster-icon" width="${MONSTER_ICON_W}" height="${MONSTER_ICON_H}" data-mon-id="${m.id}" aria-hidden="true"></canvas>
            <span class="inv-name"><b>${escapeHtml(m.name)}</b> <span class="qty">(LV ${m.lv})</span></span>
          </div>
          <button class="mini-btn gen-btn" data-id="${m.id}" ${extinct ? 'disabled' : ''}>${extinct ? 'Extinct' : 'Genocide'}</button>
        </div>
      `;
      }).join('');
      box.innerHTML = `
        <div class="modal-header">
          <h2>Cast Genocide</h2>
          <button class="close-x" id="modal-close">✕</button>
        </div>
        <p class="modal-note">Choose a monster species to erase from Ularn (forgets this spell and costs 1 INT). Close or press Esc to cancel.</p>
        <div class="modal-list two-col">${rows}</div>
      `;
      box.querySelectorAll('canvas.monster-icon').forEach((canvas) => {
        const mon = MONSTERS[Number(canvas.dataset.monId)];
        if (mon) drawMonsterIcon(canvas, mon);
      });
      box.querySelectorAll('.gen-btn').forEach((b) => {
        b.addEventListener('click', () => {
          g.genocideMonster(Number(b.dataset.id));
          if (this.cb.onFlush) this.cb.onFlush();
          else this.sync();
        });
      });
    } else if (modal === 'altar') {
      const gold = g.stats.gold;
      const defaultAmt = Math.min(gold, Math.max(50, Math.floor(gold / 10)));
      box.innerHTML = `
        <div class="modal-header">
          <h2>Holy Altar — Make an Offering</h2>
          <button class="close-x" id="modal-close">✕</button>
        </div>
        ${msgBanner}
        <p class="modal-note">How much gold do you wish to donate to the altar?</p>
        <div class="bank-balances">
          <div>Carried Gold: <b>${gold.toLocaleString()} gp</b></div>
        </div>
        <div class="bank-controls">
          <input id="altar-amt" type="number" min="0" max="${gold}" step="1" placeholder="Amount" value="${defaultAmt}" />
          <button class="mini-btn" id="altar-donate-btn">Donate</button>
          <button class="mini-btn" id="altar-cancel-btn">Back</button>
        </div>
      `;
      const amtEl = box.querySelector('#altar-amt');
      const submit = () => {
        const raw = amtEl.value.trim();
        const val = raw === '' ? NaN : Number(raw);
        const res = g.altarDonate(val);
        if (!res.ok) {
          this.modalMessage = res.message;
          this.sync();
          return;
        }
        this.modalMessage = '';
        if (this.cb.onFlush) this.cb.onFlush();
        else this.sync();
      };
      amtEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          submit();
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          g.dismissModal();
          this.modalMessage = '';
          this.sync();
          return;
        }
        e.stopPropagation();
      });
      box.querySelector('#altar-donate-btn').addEventListener('click', submit);
      box.querySelector('#altar-cancel-btn').addEventListener('click', () => {
        g.dismissModal();
        this.modalMessage = '';
        this.sync();
      });
      if (isNewModal && typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)')?.matches) {
        amtEl.focus();
        amtEl.select();
      }
    }

    const closeBtn = box.querySelector('#modal-close');
    if (closeBtn) closeBtn.addEventListener('click', () => { g.dismissModal(); this.modalMessage = ''; this.sync(); });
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

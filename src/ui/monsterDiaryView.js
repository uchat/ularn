import { MONSTERS } from '../engine/constants.js';
import { getMonsterDiaryEntries } from '../engine/monsterDiary.js';
import { drawFloorTile } from '../render/tiles/drawTile.js';
import {
  drawMonster, isHugeMonster,
  INVIS_SILHOUETTE_COLOR, INVIS_SILHOUETTE_PEAK_ALPHA,
} from '../render/monsters/drawMonster.js';

const SORT_OPTIONS = [
  { id: 'recent', label: 'Recent' },
  { id: 'level', label: 'Level' },
  { id: 'kills', label: 'Slain' },
  { id: 'name', label: 'Name' },
];

const THUMB_W = 48;
const THUMB_H = 44;
const PORTRAIT_W = 92;
const PORTRAIT_H = 84;

function drawStaticThumb(canvas, mon, { unseen = false } = {}) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(THUMB_W * dpr);
  canvas.height = Math.round(THUMB_H * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const huge = isHugeMonster(mon);
  const scale = huge ? 0.56 : 0.76;
  const anchorY = huge ? 39 : 37;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, THUMB_W, THUMB_H);
  ctx.translate(THUMB_W / 2, anchorY);
  ctx.scale(scale, scale);
  drawMonster(ctx, 0, 0, {
    mon,
    hp: mon.hp,
    maxHp: mon.hp,
    walkPhase: 0,
    walkAmt: 0,
    flipX: false,
    time: 0.4,
    hurtFlash: 0,
    ...(unseen ? {
      silhouette: { color: INVIS_SILHOUETTE_COLOR, alpha: INVIS_SILHOUETTE_PEAK_ALPHA },
    } : {}),
  });
  ctx.restore();
}

export class MonsterDiaryView {
  constructor() {
    this.sortBy = 'recent';
    this.expandedId = null;
    this.lastRenderKey = null;
    this.rafId = null;
    this.activePortrait = null;
  }

  reset() {
    this.sortBy = 'recent';
    this.expandedId = null;
    this.lastRenderKey = null;
    this.stopAnimation();
  }

  stopAnimation() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.activePortrait = null;
  }

  startPortraitLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (!this.activePortrait) return;

    const renderFrame = (now) => {
      const target = this.activePortrait;
      if (!target || !target.canvas.isConnected) {
        this.rafId = null;
        return;
      }
      const { canvas, mon, unseen } = target;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        this.rafId = null;
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pxW = Math.round(PORTRAIT_W * dpr);
      const pxH = Math.round(PORTRAIT_H * dpr);
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
      }

      const time = now / 1000;
      const huge = isHugeMonster(mon);
      const scale = huge ? 0.92 : 1.12;
      const anchorY = huge ? 67 : 63;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, PORTRAIT_W, PORTRAIT_H);

      const bg = ctx.createRadialGradient(
        PORTRAIT_W / 2, PORTRAIT_H * 0.66, 6,
        PORTRAIT_W / 2, PORTRAIT_H * 0.62, 50,
      );
      bg.addColorStop(0, mon.lv >= 16 ? 'rgba(69, 10, 10, 0.45)' : 'rgba(30, 41, 59, 0.55)');
      bg.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, PORTRAIT_W, PORTRAIT_H);

      ctx.translate(PORTRAIT_W / 2, anchorY);
      ctx.scale(scale, scale);
      drawFloorTile(ctx, 0, 0, 5, 5, mon.lv >= 16 ? 'volcano' : 'dungeon', 0, time);
      drawMonster(ctx, 0, 0, {
        mon,
        hp: mon.hp,
        maxHp: mon.hp,
        walkPhase: time * 4 + mon.id,
        walkAmt: 0.45,
        flipX: false,
        time,
        hurtFlash: 0,
        ...(unseen ? {
          silhouette: { color: INVIS_SILHOUETTE_COLOR, alpha: INVIS_SILHOUETTE_PEAK_ALPHA },
        } : {}),
      });
      ctx.restore();

      this.rafId = requestAnimationFrame(renderFrame);
    };

    this.rafId = requestAnimationFrame(renderFrame);
  }

  render(panel, game, onClose, opts = {}) {
    const {
      anchorMonId = null,
      ensureExpandedVisible = false,
      resetScroll = false,
    } = opts;
    const entries = getMonsterDiaryEntries(game.monsterDiary, this.sortBy, game.genocided);
    if (this.expandedId !== null && !entries.some((e) => e.id === this.expandedId)) {
      this.expandedId = null;
    }

    const entriesSig = entries.map((e) => `${e.id}:${e.kills}:${e.genocided ? 1 : 0}:${e.seen ? 1 : 0}`).join(',');
    const renderKey = `${this.sortBy}|${this.expandedId ?? ''}|${entriesSig}`;
    if (panel.dataset.drawer === 'diary' && this.lastRenderKey === renderKey) {
      return;
    }

    const prevBody = panel.dataset.drawer === 'diary' && !resetScroll
      ? panel.querySelector('.drawer-body')
      : null;
    const prevScrollTop = prevBody ? prevBody.scrollTop : 0;
    let anchorOffset = null;
    if (anchorMonId !== null && prevBody) {
      const prevCard = prevBody.querySelector(`.diary-card[data-mon-id="${anchorMonId}"]`);
      if (prevCard) {
        anchorOffset = prevCard.getBoundingClientRect().top - prevBody.getBoundingClientRect().top;
      }
    }

    this.lastRenderKey = renderKey;
    panel.dataset.drawer = 'diary';
    this.stopAnimation();

    panel.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'drawer-header';
    const title = document.createElement('h3');
    title.textContent = 'Monster Diary';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.id = 'drawer-close-btn';
    closeBtn.className = 'close-x';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', onClose);
    header.append(title, closeBtn);

    const body = document.createElement('div');
    body.className = 'drawer-body';

    if (entries.length > 1) {
      const sortBar = document.createElement('div');
      sortBar.className = 'diary-sort-bar';
      for (const opt of SORT_OPTIONS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `diary-sort-btn${this.sortBy === opt.id ? ' active' : ''}`;
        btn.textContent = opt.label;
        btn.setAttribute('aria-pressed', String(this.sortBy === opt.id));
        btn.addEventListener('click', () => {
          if (this.sortBy === opt.id) return;
          this.sortBy = opt.id;
          this.render(panel, game, onClose, { resetScroll: true });
        });
        sortBar.appendChild(btn);
      }
      body.appendChild(sortBar);
    }

    if (entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-msg';
      empty.textContent = 'No monsters slain yet. Defeat monsters in combat to record them here.';
      body.appendChild(empty);
      panel.append(header, body);
      return;
    }

    const list = document.createElement('div');
    list.className = 'diary-list';

    for (const entry of entries) {
      const mon = MONSTERS[entry.id];
      const expanded = this.expandedId === entry.id;

      const card = document.createElement('div');
      card.className = `diary-card${expanded ? ' expanded' : ''}`;
      card.dataset.monId = String(entry.id);

      const headBtn = document.createElement('button');
      headBtn.type = 'button';
      headBtn.className = 'diary-card-head';
      headBtn.setAttribute('aria-expanded', String(expanded));
      headBtn.addEventListener('click', () => {
        this.expandedId = expanded ? null : entry.id;
        this.render(panel, game, onClose, {
          anchorMonId: entry.id,
          ensureExpandedVisible: !expanded,
        });
      });

      const thumb = document.createElement('canvas');
      thumb.className = 'diary-thumb';
      thumb.style.width = `${THUMB_W}px`;
      thumb.style.height = `${THUMB_H}px`;
      drawStaticThumb(thumb, mon, { unseen: !entry.seen });

      const main = document.createElement('div');
      main.className = 'diary-card-main';

      const titleRow = document.createElement('div');
      titleRow.className = 'diary-card-title';
      const nameSpan = document.createElement('span');
      nameSpan.textContent = entry.name;
      titleRow.appendChild(nameSpan);
      if (!entry.seen) {
        const unseenTag = document.createElement('span');
        unseenTag.className = 'diary-unseen-tag';
        unseenTag.textContent = 'Unseen';
        titleRow.appendChild(unseenTag);
      }
      if (entry.genocided) {
        const genoTag = document.createElement('span');
        genoTag.className = 'diary-genocide-tag';
        genoTag.textContent = 'Genocided';
        titleRow.appendChild(genoTag);
      }

      const subRow = document.createElement('div');
      subRow.className = 'diary-card-sub';
      const primaryAbility = entry.abilities[0]?.label || 'Melee';
      subRow.textContent = `Lv ${entry.level} · HP ${entry.hp.toLocaleString()} · ${primaryAbility}`;

      main.append(titleRow, subRow);

      const killsPill = document.createElement('span');
      killsPill.className = 'diary-kills-pill';
      killsPill.textContent = `×${entry.kills}`;

      const chevron = document.createElement('span');
      chevron.className = 'diary-chevron';
      chevron.setAttribute('aria-hidden', 'true');
      chevron.textContent = expanded ? '▾' : '▸';

      headBtn.append(thumb, main, killsPill, chevron);
      card.appendChild(headBtn);

      if (expanded) {
        const detail = document.createElement('div');
        detail.className = 'diary-card-body';

        const top = document.createElement('div');
        top.className = 'diary-detail-top';

        const portrait = document.createElement('canvas');
        portrait.className = 'diary-portrait';
        portrait.style.width = `${PORTRAIT_W}px`;
        portrait.style.height = `${PORTRAIT_H}px`;
        this.activePortrait = { canvas: portrait, mon, unseen: !entry.seen };

        const statsGrid = document.createElement('div');
        statsGrid.className = 'diary-stats';
        const statItems = [
          ['HP', entry.hp.toLocaleString()],
          ['AC', String(entry.ac), 'Lower AC is harder to hit'],
          ['DMG', String(entry.damage)],
          ['XP', entry.exp.toLocaleString()],
          ['INT', String(entry.intelligence)],
          ['Gold', entry.gold > 0 ? `${entry.gold + 1}–${entry.gold * 2}` : '—'],
        ];
        for (const [label, val, hint] of statItems) {
          const cell = document.createElement('div');
          cell.className = 'diary-stat-cell';
          if (hint) cell.title = hint;
          const lbl = document.createElement('span');
          lbl.className = 'diary-stat-label';
          lbl.textContent = label;
          const num = document.createElement('strong');
          num.className = 'diary-stat-val';
          num.textContent = val;
          cell.append(lbl, num);
          statsGrid.appendChild(cell);
        }

        top.append(portrait, statsGrid);

        const abList = document.createElement('div');
        abList.className = 'diary-abilities';
        for (const ab of entry.abilities) {
          const row = document.createElement('div');
          row.className = 'diary-ab-row';
          const tag = document.createElement('span');
          tag.className = `diary-ab-tag kind-${ab.kind}`;
          tag.textContent = ab.label;
          const desc = document.createElement('span');
          desc.className = 'diary-ab-detail';
          desc.textContent = ab.detail;
          row.append(tag, desc);
          abList.appendChild(row);
        }

        const foot = document.createElement('div');
        foot.className = 'diary-detail-foot';
        foot.textContent = `Slain this session: ${entry.kills}${!entry.seen ? ' · Slain while unseen' : ''}${entry.genocided ? ' · Genocided' : ''}`;

        detail.append(top, abList, foot);
        card.appendChild(detail);
      }

      list.appendChild(card);
    }

    body.appendChild(list);
    panel.append(header, body);

    if (anchorMonId !== null) {
      const newCard = body.querySelector(`.diary-card[data-mon-id="${anchorMonId}"]`);
      if (newCard) {
        if (anchorOffset !== null) {
          const cardTopInBody = body.scrollTop + (newCard.getBoundingClientRect().top - body.getBoundingClientRect().top);
          body.scrollTop = Math.max(0, cardTopInBody - anchorOffset);
        } else if (prevBody) {
          body.scrollTop = prevScrollTop;
        }
        if (ensureExpandedVisible) {
          const pad = 8;
          const bodyRect = body.getBoundingClientRect();
          const cardRect = newCard.getBoundingClientRect();
          if (cardRect.bottom > bodyRect.bottom - pad) {
            const overflow = cardRect.bottom - (bodyRect.bottom - pad);
            const maxDown = Math.max(0, cardRect.top - (bodyRect.top + pad));
            body.scrollTop += Math.min(overflow, maxDown);
          } else if (cardRect.top < bodyRect.top + pad) {
            body.scrollTop = Math.max(0, body.scrollTop - ((bodyRect.top + pad) - cardRect.top));
          }
        }
      } else if (prevBody) {
        body.scrollTop = prevScrollTop;
      }
    } else if (prevBody) {
      body.scrollTop = prevScrollTop;
    }

    if (this.activePortrait) {
      this.startPortraitLoop();
    }
  }
}

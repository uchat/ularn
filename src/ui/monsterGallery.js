import { MONSTERS } from '../engine/constants.js';
import { drawFloorTile } from '../render/tiles/drawTile.js';
import { drawMonster } from '../render/monsters/drawMonster.js';

const MONSTER_ENTRIES = MONSTERS.filter((m) => m.id > 0 && m.name);

const CANVAS_W = 148;
const CANVAS_H = 136;
const ZOOM_OPTIONS = [1, 1.5, 2];

let galleryDialog = null;
let rafId = null;
let currentZoom = 1.5;
let isWalking = false;

function formatMonsterName(name) {
  return name.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function ensureGalleryDialog() {
  if (galleryDialog && document.body.contains(galleryDialog)) {
    return { dialog: galleryDialog, cards: galleryDialog._cards };
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'monster-gallery-dialog';
  dialog.className = 'building-gallery-dialog';
  dialog.setAttribute('aria-label', 'Monster Designs Gallery');

  const shell = document.createElement('div');
  shell.className = 'gallery-shell';

  const header = document.createElement('div');
  header.className = 'gallery-header';

  const titleWrap = document.createElement('div');
  const title = document.createElement('h2');
  title.className = 'gallery-title';
  title.textContent = 'Monster Designs Gallery';
  const subtitle = document.createElement('p');
  subtitle.className = 'gallery-subtitle';
  subtitle.textContent = `${MONSTER_ENTRIES.length} Dungeon & Volcano Monsters`;
  titleWrap.append(title, subtitle);

  const controls = document.createElement('div');
  controls.className = 'gallery-controls';

  const walkBtn = document.createElement('button');
  walkBtn.type = 'button';
  walkBtn.className = 'gallery-zoom-btn';
  walkBtn.textContent = 'Idle';
  walkBtn.title = 'Toggle Walk / Idle animation';
  walkBtn.addEventListener('click', () => {
    isWalking = !isWalking;
    walkBtn.textContent = isWalking ? 'Walk' : 'Idle';
    walkBtn.classList.toggle('active', isWalking);
  });

  const zoomBtns = ZOOM_OPTIONS.map((z) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `gallery-zoom-btn${z === currentZoom ? ' active' : ''}`;
    btn.textContent = `${z}×`;
    btn.addEventListener('click', () => {
      currentZoom = z;
      for (const b of zoomBtns) b.classList.toggle('active', b === btn);
    });
    return btn;
  });

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'gallery-close-btn';
  closeBtn.textContent = '✕ Close';
  closeBtn.addEventListener('click', () => dialog.close());

  controls.append(walkBtn, ...zoomBtns, closeBtn);
  header.append(titleWrap, controls);

  const grid = document.createElement('div');
  grid.className = 'gallery-grid';

  const cards = MONSTER_ENTRIES.map((mon) => {
    const card = document.createElement('div');
    card.className = 'gallery-card';

    const canvas = document.createElement('canvas');
    canvas.className = 'gallery-canvas';
    canvas.style.width = `${CANVAS_W}px`;
    canvas.style.height = `${CANVAS_H}px`;

    const caption = document.createElement('div');
    caption.className = 'gallery-caption';
    const labelEl = document.createElement('strong');
    labelEl.textContent = formatMonsterName(mon.name);
    const metaEl = document.createElement('code');
    metaEl.textContent = `#${mon.id} · ${mon.kind} · Lv ${mon.lv} · HP ${mon.hp}`;
    caption.append(labelEl, metaEl);

    card.append(canvas, caption);
    grid.appendChild(card);

    return { mon, canvas, ctx: canvas.getContext('2d') };
  });

  shell.append(header, grid);
  dialog.appendChild(shell);

  // Light-dismiss when clicking directly on the backdrop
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
  dialog._cards = cards;
  galleryDialog = dialog;
  return { dialog, cards };
}

function startRenderLoop(dialog, cards) {
  if (rafId !== null) cancelAnimationFrame(rafId);

  const renderFrame = (now) => {
    if (!dialog.open) {
      rafId = null;
      return;
    }
    const time = now / 1000;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxW = Math.round(CANVAS_W * dpr);
    const pxH = Math.round(CANVAS_H * dpr);

    for (const { mon, canvas, ctx } of cards) {
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      const bg = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H * 0.68, 8, CANVAS_W / 2, CANVAS_H * 0.62, 82);
      bg.addColorStop(0, mon.lv >= 16 ? 'rgba(69, 10, 10, 0.42)' : 'rgba(30, 41, 59, 0.52)');
      bg.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.translate(CANVAS_W / 2, CANVAS_H * 0.74);
      ctx.scale(currentZoom, currentZoom);

      drawFloorTile(ctx, 0, 0, 5, 5, 'dungeon', 0, time);
      drawMonster(ctx, 0, 0, {
        mon,
        hp: mon.hp,
        maxHp: mon.hp,
        walkPhase: time * 5 + mon.id,
        walkAmt: isWalking ? 0.85 : 0,
        flipX: false,
        time,
        hurtFlash: 0,
      });

      ctx.restore();
    }

    rafId = requestAnimationFrame(renderFrame);
  };

  rafId = requestAnimationFrame(renderFrame);
}

/**
 * Open a scrollable modal gallery showing all Ularn monsters with live animations.
 * Intended for browser DevTools debugging (`show_monsters()`).
 */
export function showMonsterGallery() {
  const { dialog, cards } = ensureGalleryDialog();
  if (!dialog.open) {
    dialog.showModal();
  }
  startRenderLoop(dialog, cards);
  return MONSTER_ENTRIES.map((m) => m.name);
}

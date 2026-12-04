import { CHARACTER_CLASSES } from '../engine/constants.js';
import { drawFloorTile } from '../render/tiles/drawTile.js';
import { drawHero } from '../render/hero/drawHero.js';

const HERO_ENTRIES = CHARACTER_CLASSES.map((cls, idx) => {
  const startItems = cls.startItems();
  const wieldObj = cls.wield >= 0 && startItems[cls.wield] ? startItems[cls.wield].id : 0;
  const wearObj = cls.wear >= 0 && startItems[cls.wear] ? startItems[cls.wear].id : 0;
  return { cls, idx, wieldObj, wearObj };
});

const CANVAS_W = 148;
const CANVAS_H = 152;
const ZOOM_OPTIONS = [1, 1.5, 2];

let galleryDialog = null;
let rafId = null;
let currentZoom = 1.5;
let isWalking = false;
let isBackView = false;

function ensureGalleryDialog() {
  if (galleryDialog && document.body.contains(galleryDialog)) {
    return { dialog: galleryDialog, cards: galleryDialog._cards };
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'hero-gallery-dialog';
  dialog.className = 'building-gallery-dialog';
  dialog.setAttribute('aria-label', 'Hero Designs Gallery');

  const shell = document.createElement('div');
  shell.className = 'gallery-shell';

  const header = document.createElement('div');
  header.className = 'gallery-header';

  const titleWrap = document.createElement('div');
  const title = document.createElement('h2');
  title.className = 'gallery-title';
  title.textContent = 'Hero Designs Gallery';
  const subtitle = document.createElement('p');
  subtitle.className = 'gallery-subtitle';
  subtitle.textContent = `${HERO_ENTRIES.length} Playable Character Classes`;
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

  const viewBtn = document.createElement('button');
  viewBtn.type = 'button';
  viewBtn.className = 'gallery-zoom-btn';
  viewBtn.textContent = 'Front';
  viewBtn.title = 'Toggle Front / Back view';
  viewBtn.addEventListener('click', () => {
    isBackView = !isBackView;
    viewBtn.textContent = isBackView ? 'Back' : 'Front';
    viewBtn.classList.toggle('active', isBackView);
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

  controls.append(walkBtn, viewBtn, ...zoomBtns, closeBtn);
  header.append(titleWrap, controls);

  const grid = document.createElement('div');
  grid.className = 'gallery-grid';

  const cards = HERO_ENTRIES.map((entry) => {
    const { cls } = entry;
    const card = document.createElement('div');
    card.className = 'gallery-card';

    const canvas = document.createElement('canvas');
    canvas.className = 'gallery-canvas';
    canvas.style.width = `${CANVAS_W}px`;
    canvas.style.height = `${CANVAS_H}px`;

    const caption = document.createElement('div');
    caption.className = 'gallery-caption';
    const labelEl = document.createElement('strong');
    labelEl.textContent = cls.name;
    const metaEl = document.createElement('code');
    metaEl.textContent = `${cls.id} · ${cls.helmet} · HP ${cls.hp} · SP ${cls.spellMax}`;
    caption.append(labelEl, metaEl);

    card.append(canvas, caption);
    grid.appendChild(card);

    return { ...entry, canvas, ctx: canvas.getContext('2d') };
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

    for (const { cls, idx, wieldObj, wearObj, canvas, ctx } of cards) {
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      const bg = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H * 0.68, 8, CANVAS_W / 2, CANVAS_H * 0.62, 82);
      bg.addColorStop(0, 'rgba(30, 41, 59, 0.52)');
      bg.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.translate(CANVAS_W / 2, CANVAS_H * 0.78);
      ctx.scale(currentZoom, currentZoom);

      drawFloorTile(ctx, 0, 0, 5, 5, 'dungeon', 0, time);
      drawHero(ctx, 0, 0, {
        classDef: cls,
        walkPhase: time * 6.5 + idx,
        walkAmt: isWalking ? 0.85 : 0,
        flipX: false,
        isBack: isBackView,
        attackAmt: 0,
        deathAmt: 0,
        wieldObj,
        wearObj,
        hasShield: false,
        timers: {},
        time,
      });

      ctx.restore();
    }

    rafId = requestAnimationFrame(renderFrame);
  };

  rafId = requestAnimationFrame(renderFrame);
}

/**
 * Open a modal gallery showing all playable hero classes with Idle/Walk and Front/Back toggles.
 * Intended for browser DevTools debugging (`show_heroes()`).
 */
export function showHeroGallery() {
  const { dialog, cards } = ensureGalleryDialog();
  if (!dialog.open) {
    dialog.showModal();
  }
  startRenderLoop(dialog, cards);
  return HERO_ENTRIES.map((e) => e.cls.name);
}

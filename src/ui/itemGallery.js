import { OBJ, OBJECT_NAMES, BUILDING_IDS } from '../engine/constants.js';
import { drawFloorTile, drawPropOrBuilding } from '../render/tiles/drawTile.js';
import { ItemInfoModal } from './itemInfoModal.js';

const EXCLUDED_IDS = new Set([
  ...BUILDING_IDS,
  OBJ.NONE,
  OBJ.OWALL,
  OBJ.OOPENDOOR,
  OBJ.OCLOSEDDOOR,
  OBJ.OSTAIRSDOWN,
  OBJ.OSTAIRSUP,
  OBJ.OELEVATORUP,
  OBJ.OELEVATORDOWN,
  OBJ.OVOLUP,
  OBJ.OALTAR,
  OBJ.OFOUNTAIN,
  OBJ.ODEADFOUNTAIN,
  OBJ.OTHRONE,
  OBJ.OTHRONE2,
  OBJ.ODEADTHRONE,
  OBJ.OSTATUE,
  OBJ.OMIRROR,
  OBJ.OCHEST,
  OBJ.OPIT,
  OBJ.OTRAPDOOR,
  OBJ.OIVTRAPDOOR,
  OBJ.OTRAPARROW,
  OBJ.OTRAPARROWIV,
  OBJ.ODARTRAP,
  OBJ.OIVDARTRAP,
  OBJ.OTELEPORTER,
  OBJ.OIVTELETRAP,
  OBJ.OANNIHILATION,
]);

function formatItemName(id, key) {
  const raw = (OBJECT_NAMES[id] || key).replace(/^(?:an?|the)\s+/i, '');
  return raw.replace(/\b\w+/g, (word, idx) => {
    const lower = word.toLowerCase();
    if (idx > 0 && lower === 'of') return lower;
    return lower[0].toUpperCase() + lower.slice(1);
  });
}

const ITEM_ENTRIES = Object.entries(OBJ)
  .filter(([, id]) => !EXCLUDED_IDS.has(id))
  .sort(([, a], [, b]) => a - b)
  .flatMap(([key, id]) => {
    const base = { name: formatItemName(id, key), obj: id, arg: 0, code: `#${id} · OBJ.${key}` };
    if (id === OBJ.OPOTION) {
      return [
        base,
        {
          name: 'Potion of Cure Dianthroritis',
          obj: OBJ.OPOTION,
          arg: 21,
          code: `#${id} · OBJ.OPOTION (arg 21)`,
        },
      ];
    }
    return [base];
  });

const CANVAS_W = 148;
const CANVAS_H = 132;
const ZOOM_OPTIONS = [1, 1.5, 2];

let galleryDialog = null;
let itemInfoModal = null;
let rafId = null;
let currentZoom = 1.5;

function getItemInfoModal() {
  if (itemInfoModal && itemInfoModal.dialog && document.body.contains(itemInfoModal.dialog)) {
    return itemInfoModal;
  }
  let dialogEl = document.getElementById('item-info-dialog');
  if (!dialogEl) {
    dialogEl = document.createElement('dialog');
    dialogEl.id = 'item-info-dialog';
    dialogEl.className = 'info-dialog item-info-dialog';
    dialogEl.setAttribute('aria-labelledby', 'item-info-title');
    dialogEl.setAttribute('closedby', 'any');
    document.body.appendChild(dialogEl);
  }
  itemInfoModal = new ItemInfoModal(dialogEl);
  return itemInfoModal;
}

function ensureGalleryDialog() {
  if (galleryDialog && document.body.contains(galleryDialog)) {
    return { dialog: galleryDialog, cards: galleryDialog._cards };
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'item-gallery-dialog';
  dialog.className = 'building-gallery-dialog';
  dialog.setAttribute('aria-label', 'Item Designs Gallery');

  const shell = document.createElement('div');
  shell.className = 'gallery-shell';

  const header = document.createElement('div');
  header.className = 'gallery-header';

  const titleWrap = document.createElement('div');
  const title = document.createElement('h2');
  title.className = 'gallery-title';
  title.textContent = 'Item Designs Gallery';
  const subtitle = document.createElement('p');
  subtitle.className = 'gallery-subtitle';
  subtitle.textContent = `${ITEM_ENTRIES.length} Collectible Floor Items & Artifacts · Click any card for details`;
  titleWrap.append(title, subtitle);

  const controls = document.createElement('div');
  controls.className = 'gallery-controls';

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

  controls.append(...zoomBtns, closeBtn);
  header.append(titleWrap, controls);

  const grid = document.createElement('div');
  grid.className = 'gallery-grid';

  const cards = ITEM_ENTRIES.map((entry) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'gallery-card gallery-card-btn';
    card.title = `Inspect ${entry.name}`;
    card.addEventListener('click', () => {
      getItemInfoModal().open(null, { obj: entry.obj, arg: entry.arg, source: 'gallery' });
    });

    const canvas = document.createElement('canvas');
    canvas.className = 'gallery-canvas';
    canvas.style.width = `${CANVAS_W}px`;
    canvas.style.height = `${CANVAS_H}px`;

    const caption = document.createElement('div');
    caption.className = 'gallery-caption';
    const labelEl = document.createElement('strong');
    labelEl.textContent = entry.name;
    const codeEl = document.createElement('code');
    codeEl.textContent = entry.code;
    caption.append(labelEl, codeEl);

    card.append(canvas, caption);
    grid.appendChild(card);

    return { entry, canvas, ctx: canvas.getContext('2d') };
  });

  shell.append(header, grid);
  dialog.appendChild(shell);

  // Light-dismiss when clicking directly on the backdrop
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  dialog.addEventListener('close', () => {
    itemInfoModal?.close();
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

    for (const { entry, canvas, ctx } of cards) {
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      const bg = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H * 0.68, 8, CANVAS_W / 2, CANVAS_H * 0.62, 80);
      bg.addColorStop(0, 'rgba(30, 41, 59, 0.52)');
      bg.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.translate(CANVAS_W / 2, CANVAS_H * 0.72);
      ctx.scale(currentZoom, currentZoom);

      drawFloorTile(ctx, 0, 0, 5, 5, 'dungeon', 0, time);
      drawPropOrBuilding(ctx, 0, 0, entry.obj, entry.arg, time, 'dungeon');

      ctx.restore();
    }

    rafId = requestAnimationFrame(renderFrame);
  };

  rafId = requestAnimationFrame(renderFrame);
}

/**
 * Open a scrollable modal gallery showing all Ularn collectible floor items.
 * Intended for browser DevTools debugging (`show_items()`).
 */
export function showItemGallery() {
  const { dialog, cards } = ensureGalleryDialog();
  if (!dialog.open) {
    dialog.showModal();
  }
  startRenderLoop(dialog, cards);
  return ITEM_ENTRIES.map((e) => e.name);
}

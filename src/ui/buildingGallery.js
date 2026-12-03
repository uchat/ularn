import { OBJ } from '../engine/constants.js';
import { drawFloorTile, drawDungeonExit, drawPropOrBuilding } from '../render/tiles/drawTile.js';

const BUILDING_ENTRIES = [
  { name: 'Home', obj: OBJ.OHOME, code: 'OBJ.OHOME', biome: 'town' },
  { name: 'DND Store', obj: OBJ.ODNDSTORE, code: 'OBJ.ODNDSTORE', biome: 'town' },
  { name: 'Bank', obj: OBJ.OBANK, code: 'OBJ.OBANK', biome: 'town' },
  { name: 'Bank Branch', obj: OBJ.OBANK2, code: 'OBJ.OBANK2', biome: 'dungeon' },
  { name: 'College', obj: OBJ.OSCHOOL, code: 'OBJ.OSCHOOL', biome: 'town' },
  { name: 'Trading Post', obj: OBJ.OTRADEPOST, code: 'OBJ.OTRADEPOST', biome: 'town' },
  { name: 'LRS Tax', obj: OBJ.OLRS, code: 'OBJ.OLRS', biome: 'town' },
  { name: 'Dungeon Entrance', obj: OBJ.OENTRANCE, code: 'OBJ.OENTRANCE', biome: 'town' },
  { name: 'Dungeon Exit', custom: 'dungeonExit', code: 'drawDungeonExit', biome: 'dungeon' },
  { name: 'Volcano Entrance', obj: OBJ.OVOLDOWN, code: 'OBJ.OVOLDOWN', biome: 'town' },
  { name: 'Volcano Exit', obj: OBJ.OVOLUP, code: 'OBJ.OVOLUP', biome: 'volcano' },
  { name: "Dealer McDope's Pad", obj: OBJ.OPAD, code: 'OBJ.OPAD', biome: 'dungeon' },
];

const CANVAS_W = 176;
const CANVAS_H = 168;
const ZOOM_OPTIONS = [1, 1.5, 2];

let galleryDialog = null;
let rafId = null;
let currentZoom = 1.5;

function ensureGalleryDialog() {
  if (galleryDialog && document.body.contains(galleryDialog)) {
    return { dialog: galleryDialog, cards: galleryDialog._cards };
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'building-gallery-dialog';
  dialog.className = 'building-gallery-dialog';
  dialog.setAttribute('aria-label', 'Building Designs Gallery');

  const shell = document.createElement('div');
  shell.className = 'gallery-shell';

  const header = document.createElement('div');
  header.className = 'gallery-header';

  const titleWrap = document.createElement('div');
  const title = document.createElement('h2');
  title.className = 'gallery-title';
  title.textContent = 'Building Designs Gallery';
  const subtitle = document.createElement('p');
  subtitle.className = 'gallery-subtitle';
  subtitle.textContent = `${BUILDING_ENTRIES.length} Town, Dungeon & Volcano Landmarks`;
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

  const cards = BUILDING_ENTRIES.map((entry) => {
    const card = document.createElement('div');
    card.className = 'gallery-card';

    const canvas = document.createElement('canvas');
    canvas.className = 'gallery-canvas';
    canvas.style.width = `${CANVAS_W}px`;
    canvas.style.height = `${CANVAS_H}px`;

    const caption = document.createElement('div');
    caption.className = 'gallery-caption';
    const labelEl = document.createElement('strong');
    labelEl.textContent = entry.name;
    const codeEl = document.createElement('code');
    codeEl.textContent = `${entry.code} · ${entry.biome}`;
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

      // Subtle vignette backdrop behind each tile
      const bg = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H * 0.68, 8, CANVAS_W / 2, CANVAS_H * 0.62, 92);
      bg.addColorStop(0, entry.biome === 'volcano' ? 'rgba(69, 10, 10, 0.45)' : 'rgba(30, 41, 59, 0.55)');
      bg.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.translate(CANVAS_W / 2, CANVAS_H * 0.76);
      ctx.scale(currentZoom, currentZoom);

      drawFloorTile(ctx, 0, 0, 5, 5, entry.biome, entry.biome === 'town' ? 1 : 0, time);
      if (entry.custom === 'dungeonExit') {
        drawDungeonExit(ctx, 0, 0, time);
      } else {
        drawPropOrBuilding(ctx, 0, 0, entry.obj, 0, time, entry.biome);
      }

      ctx.restore();
    }

    rafId = requestAnimationFrame(renderFrame);
  };

  rafId = requestAnimationFrame(renderFrame);
}

/**
 * Open a modal gallery showing all Ularn buildings and portals with live animations.
 * Intended for browser DevTools debugging (`show_building()`).
 */
export function showBuildingGallery() {
  const { dialog, cards } = ensureGalleryDialog();
  if (!dialog.open) {
    dialog.showModal();
  }
  startRenderLoop(dialog, cards);
  return BUILDING_ENTRIES.map((e) => e.name);
}

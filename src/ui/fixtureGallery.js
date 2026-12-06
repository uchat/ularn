import { OBJ } from '../engine/constants.js';
import { drawFloorTile, drawPropOrBuilding } from '../render/tiles/drawTile.js';
import {
  drawDirtPad,
  drawTombstone,
  drawVictoryMonument,
  drawGraveyardSignpost,
} from '../render/tiles/titleProps.js';

const FIXTURE_ENTRIES = [
  { name: 'Closed Door (X)', obj: OBJ.OCLOSEDDOOR, code: 'OBJ.OCLOSEDDOOR · x', opts: { doorAxis: 'x' } },
  { name: 'Closed Door (Y)', obj: OBJ.OCLOSEDDOOR, code: 'OBJ.OCLOSEDDOOR · y', opts: { doorAxis: 'y' } },
  { name: 'Open Door (X)', obj: OBJ.OOPENDOOR, code: 'OBJ.OOPENDOOR · x', opts: { doorAxis: 'x' } },
  { name: 'Open Door (Y)', obj: OBJ.OOPENDOOR, code: 'OBJ.OOPENDOOR · y', opts: { doorAxis: 'y' } },
  { name: 'Stairs Down', obj: OBJ.OSTAIRSDOWN, code: 'OBJ.OSTAIRSDOWN' },
  { name: 'Stairs Up', obj: OBJ.OSTAIRSUP, code: 'OBJ.OSTAIRSUP' },
  { name: 'Elevator Up', obj: OBJ.OELEVATORUP, code: 'OBJ.OELEVATORUP' },
  { name: 'Elevator Down', obj: OBJ.OELEVATORDOWN, code: 'OBJ.OELEVATORDOWN' },
  { name: 'Holy Altar', obj: OBJ.OALTAR, code: 'OBJ.OALTAR' },
  { name: 'Bubbling Fountain', obj: OBJ.OFOUNTAIN, code: 'OBJ.OFOUNTAIN' },
  { name: 'Dead Fountain', obj: OBJ.ODEADFOUNTAIN, code: 'OBJ.ODEADFOUNTAIN' },
  { name: 'Jeweled Throne', obj: OBJ.OTHRONE, code: 'OBJ.OTHRONE' },
  { name: 'Dead Throne', obj: OBJ.ODEADTHRONE, code: 'OBJ.ODEADTHRONE' },
  { name: 'Himmel Statue', obj: OBJ.OSTATUE, code: 'OBJ.OSTATUE' },
  { name: 'Mirror', obj: OBJ.OMIRROR, code: 'OBJ.OMIRROR' },
  { name: 'Treasure Chest', obj: OBJ.OCHEST, code: 'OBJ.OCHEST' },
  { name: 'Pit / Trapdoor', obj: OBJ.OPIT, code: 'OBJ.OPIT' },
  { name: 'Arrow / Dart Trap', obj: OBJ.OTRAPARROW, code: 'OBJ.OTRAPARROW' },
  { name: 'Teleporter', obj: OBJ.OTELEPORTER, code: 'OBJ.OTELEPORTER' },
  { name: 'Sphere of Annihilation', obj: OBJ.OANNIHILATION, code: 'OBJ.OANNIHILATION' },
  { name: 'Dirt Pad', code: 'titleProps.drawDirtPad', theme: 'town', draw: (ctx) => drawDirtPad(ctx, 0, 0, false) },
  { name: 'Tombstone', code: 'titleProps.drawTombstone', theme: 'town', draw: (ctx) => drawTombstone(ctx, 0, 0, null, false, 0) },
  { name: 'Victory Monument', code: 'titleProps.drawVictoryMonument', theme: 'town', draw: (ctx, time) => drawVictoryMonument(ctx, 0, 0, null, false, 0, time) },
  { name: 'Graveyard Signpost', code: 'titleProps.drawGraveyardSignpost', theme: 'town', draw: (ctx) => drawGraveyardSignpost(ctx, 0, 0, false) },
];

const CANVAS_W = 156;
const CANVAS_H = 142;
const ZOOM_OPTIONS = [1, 1.5, 2];

let galleryDialog = null;
let rafId = null;
let currentZoom = 1.5;

function ensureGalleryDialog() {
  if (galleryDialog && document.body.contains(galleryDialog)) {
    return { dialog: galleryDialog, cards: galleryDialog._cards };
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'fixture-gallery-dialog';
  dialog.className = 'building-gallery-dialog';
  dialog.setAttribute('aria-label', 'Fixture Designs Gallery');

  const shell = document.createElement('div');
  shell.className = 'gallery-shell';

  const header = document.createElement('div');
  header.className = 'gallery-header';

  const titleWrap = document.createElement('div');
  const title = document.createElement('h2');
  title.className = 'gallery-title';
  title.textContent = 'Fixture Designs Gallery';
  const subtitle = document.createElement('p');
  subtitle.className = 'gallery-subtitle';
  subtitle.textContent = `${FIXTURE_ENTRIES.length} Dungeon Fixtures, Doors, Traps & Title Props`;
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

  const cards = FIXTURE_ENTRIES.map((entry) => {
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

      const bg = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H * 0.68, 8, CANVAS_W / 2, CANVAS_H * 0.62, 84);
      bg.addColorStop(0, 'rgba(30, 41, 59, 0.55)');
      bg.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.translate(CANVAS_W / 2, CANVAS_H * 0.74);
      ctx.scale(currentZoom, currentZoom);

      const theme = entry.theme || 'dungeon';
      drawFloorTile(ctx, 0, 0, 5, 5, theme, 0, time);
      if (entry.draw) {
        entry.draw(ctx, time);
      } else {
        drawPropOrBuilding(ctx, 0, 0, entry.obj, 0, time, theme, entry.opts || {});
      }

      ctx.restore();
    }

    rafId = requestAnimationFrame(renderFrame);
  };

  rafId = requestAnimationFrame(renderFrame);
}

/**
 * Open a scrollable modal gallery showing all Ularn dungeon fixtures, doors, and traps.
 * Intended for browser DevTools debugging (`show_fixtures()`).
 */
export function showFixtureGallery() {
  const { dialog, cards } = ensureGalleryDialog();
  if (!dialog.open) {
    dialog.showModal();
  }
  startRenderLoop(dialog, cards);
  return FIXTURE_ENTRIES.map((e) => e.name);
}

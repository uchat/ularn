import { is_debug } from '../debug.js';

export const DEBUG_TOOLBAR_ITEMS = [
  { id: 'debug-btn-heroes', label: 'Heroes', fnName: 'show_heroes' },
  { id: 'debug-btn-buildings', label: 'Buildings', fnName: 'show_building' },
  { id: 'debug-btn-monsters', label: 'Monsters', fnName: 'show_monsters' },
  { id: 'debug-btn-fixtures', label: 'Fixtures', fnName: 'show_fixtures' },
  { id: 'debug-btn-items', label: 'Items', fnName: 'show_items' },
  { id: 'debug-btn-fx', label: 'FX', fnName: 'show_fx' },
];

/**
 * Mount the bottom-center debug toolbar when running in local debug mode (`is_debug() === true`).
 *
 * @param {Record<string, Function>} [actions]
 * @returns {HTMLDivElement | null}
 */
export function initDebugToolbar(actions = globalThis) {
  if (!is_debug()) return null;
  if (typeof document === 'undefined' || !document.body) return null;

  const existing = document.getElementById('debug-toolbar');
  if (existing) return existing;

  document.body.classList.add('debug-mode');

  const toolbar = document.createElement('div');
  toolbar.id = 'debug-toolbar';
  toolbar.className = 'debug-toolbar';
  toolbar.setAttribute('role', 'toolbar');
  toolbar.setAttribute('aria-label', 'Debug tools');

  for (const item of DEBUG_TOOLBAR_ITEMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = item.id;
    btn.className = 'debug-btn';
    btn.title = `${item.fnName}()`;
    btn.textContent = item.label;
    btn.addEventListener('click', () => {
      actions?.[item.fnName]?.();
    });
    toolbar.appendChild(btn);
  }

  document.body.appendChild(toolbar);
  return toolbar;
}

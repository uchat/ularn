import { getItemInfo } from '../engine/itemInfo.js';
import { drawItemIcon } from './itemIcon.js';

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}

/**
 * Reusable Top-Layer modal dialog displaying detailed ULarn item mechanics,
 * live state-aware warnings, stats, and strategic tips.
 */
export class ItemInfoModal {
  /**
   * @param {HTMLDialogElement|null} dialogEl
   */
  constructor(dialogEl) {
    this.dialog = dialogEl;
    if (this.dialog) {
      this.dialog.addEventListener('click', (ev) => {
        if (ev.target === this.dialog) {
          this.close();
        }
      });
    }
  }

  isOpen() {
    return Boolean(this.dialog?.open);
  }

  close() {
    if (this.dialog?.open) {
      this.dialog.close();
    }
  }

  /**
   * Populate and display the dialog for any item in Pack, DND Store, Trading Post, or Bank.
   * @param {import('../engine/game.js').UlarnGame} game
   * @param {{ obj: number, arg?: number, slotIdx?: number|null, source?: string, price?: number|null }} opts
   */
  open(game, opts) {
    if (!this.dialog || !opts?.obj) return;
    const info = getItemInfo(game, opts);

    // disable tips for now
    info.tips = [];

    const badgesHtml = info.badges.length
      ? `<div class="item-info-badges">${info.badges
        .map((b) => `<span class="item-badge tone-${escapeHtml(b.tone || 'neutral')}">${escapeHtml(b.label)}</span>`)
        .join('')}</div>`
      : '';

    const statsHtml = info.stats.length
      ? `<div class="item-info-stats">${info.stats
        .map((st) => `
          <div class="item-stat-cell">
            <span class="item-stat-label">${escapeHtml(st.label)}</span>
            <span class="item-stat-val${st.tone ? ` tone-${escapeHtml(st.tone)}` : ''}">${escapeHtml(st.value)}</span>
          </div>
        `).join('')}</div>`
      : '';

    const warningsHtml = info.warnings.length
      ? `<div class="item-info-warnings" role="note">
          <div class="item-info-sec-title">Warnings</div>
          <ul>${info.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul>
        </div>`
      : '';

    const detailsHtml = info.details.length
      ? `<div class="item-info-section">
          <div class="item-info-sec-title">Mechanics</div>
          <ul>${info.details.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul>
        </div>`
      : '';

    const tipsHtml = info.tips.length
      ? `<div class="item-info-section">
          <div class="item-info-sec-title">Tips</div>
          <ul>${info.tips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
        </div>`
      : '';

    this.dialog.innerHTML = `
      <div class="modal-header item-info-header">
        <div class="item-info-title-wrap">
          <canvas class="item-info-icon" width="48" height="48" aria-hidden="true"></canvas>
          <div>
            <h2 id="item-info-title">${escapeHtml(info.title)}</h2>
            <div class="item-info-cat">${escapeHtml(info.category)}</div>
          </div>
        </div>
        <button id="item-info-close" class="close-x" type="button" aria-label="Close">✕</button>
      </div>
      <div class="item-info-body">
        ${badgesHtml}
        <p class="item-info-summary">${escapeHtml(info.summary)}</p>
        ${statsHtml}
        ${warningsHtml}
        ${detailsHtml}
        ${tipsHtml}
      </div>
    `;

    const iconCanvas = this.dialog.querySelector('canvas.item-info-icon');
    drawItemIcon(iconCanvas, info.obj, info.arg, 48);

    const closeBtn = this.dialog.querySelector('#item-info-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.close());
    }

    if (!this.dialog.open) {
      if (typeof this.dialog.showModal === 'function') this.dialog.showModal();
      else this.dialog.setAttribute('open', '');
    }

    const bodyEl = this.dialog.querySelector('.item-info-body');
    if (bodyEl) bodyEl.scrollTop = 0;
  }
}

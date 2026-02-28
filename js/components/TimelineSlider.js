// ============================================
// LifeMap — Timeline Slider Component
// ============================================

import { formatCurrency } from '../core/utils.js';
import { MonteCarloEngine } from '../modules/MonteCarloEngine.js';

const mc = new MonteCarloEngine({ iterations: 200 });

export class TimelineSlider {
    constructor(container, decision, onUpdate) {
        this.container = container;
        this.decision = decision;
        this.onUpdate = onUpdate;
        this.currentYear = 1;
        this.maxYear = decision.timeHorizon || 5;
        this.render();
    }

    render() {
        this.container.innerHTML = `
      <div class="timeline-slider-wrapper">
        <div class="timeline-header">
          <h3 style="font-size: var(--fs-base); font-weight: var(--fw-semibold);">
            ⏱️ Timeline Explorer
          </h3>
          <span class="badge badge--cyan" id="tl-year-badge">Year ${this.currentYear}</span>
        </div>

        <!-- Year slider -->
        <div style="position: relative; padding: var(--sp-4) 0 var(--sp-2);">
          <input type="range" min="1" max="${this.maxYear}" step="1" value="${this.currentYear}"
            id="timeline-range"
            style="width: 100%;"
            oninput="window.__tlUpdate(this.value)" />
          <div style="display: flex; justify-content: space-between; margin-top: var(--sp-1);">
            ${Array.from({ length: this.maxYear }, (_, i) => `
              <span style="font-size: var(--fs-xs); color: var(--text-tertiary);">Y${i + 1}</span>
            `).join('')}
          </div>
        </div>

        <!-- Projection cards per option -->
        <div id="timeline-projections" style="display: grid; grid-template-columns: repeat(${this.decision.options.length}, 1fr); gap: var(--sp-3); margin-top: var(--sp-4);">
          ${this._renderProjectionCards(this.currentYear)}
        </div>
      </div>
    `;

        window.__tlUpdate = (val) => {
            this.currentYear = parseInt(val);
            document.getElementById('tl-year-badge').textContent = `Year ${this.currentYear}`;
            document.getElementById('timeline-projections').innerHTML =
                this._renderProjectionCards(this.currentYear);
            if (this.onUpdate) this.onUpdate(this.currentYear);
        };
    }

    _renderProjectionCards(year) {
        return this.decision.options.map((opt, i) => {
            const growthRate = opt.growthRate / 100 * 0.15;
            const baseIncome = 50000 * (1 + opt.financialImpact / 100 * 0.3);
            const projected = baseIncome * Math.pow(1 + growthRate, year);
            const bands = mc.getConfidenceBands(opt, year, 40);
            const finalBand = bands[bands.length - 1];
            const colorClass = ['cyan', 'purple', 'pink'][i];

            return `
        <div style="padding: var(--sp-3); background: var(--bg-card); border-radius: var(--radius-md); border: 1px solid var(--border-secondary); text-align: center; animation: scaleIn 0.3s ease;">
          <span class="badge badge--${colorClass}" style="margin-bottom: var(--sp-2);">${opt.name}</span>
          <div style="font-size: var(--fs-xl); font-weight: var(--fw-bold); color: var(--accent-cyan); margin-bottom: var(--sp-1);">
            ${formatCurrency(projected)}
          </div>
          <div style="font-size: var(--fs-xs); color: var(--text-tertiary);">
            95th: ${formatCurrency(finalBand?.p95 || projected * 1.3)}<br>
            5th: ${formatCurrency(finalBand?.p5 || projected * 0.7)}
          </div>
        </div>
      `;
        }).join('');
    }

    destroy() {
        delete window.__tlUpdate;
        this.container.innerHTML = '';
    }
}

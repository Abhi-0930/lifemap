// ============================================
// LifeMap — Dashboard View
// ============================================

import { store } from '../core/store.js';
import { formatDate, formatCurrency, animateValue, getScoreClass } from '../core/utils.js';
import { LineChart } from '../charts/LineChart.js';
import { RadarChart } from '../charts/RadarChart.js';

let lineChart = null;
let radarChart = null;

export function renderDashboard(container) {
    const decisions = store.getDecisions();

    container.innerHTML = `
    <div class="page-container">
      <div class="page-header">
        <h1 class="page-header__title">Dashboard</h1>
        <p class="page-header__subtitle">Your decision intelligence overview</p>
      </div>

      <!-- Stats Row -->
      <div class="grid grid--4 stagger-children" style="margin-bottom: var(--sp-8);">
        <div class="card card--glow-cyan">
          <div class="card__header">
            <span class="card__icon card__icon--cyan">📊</span>
          </div>
          <div class="stat">
            <div class="stat__value" id="stat-total">0</div>
            <div class="stat__label">Total Decisions</div>
          </div>
        </div>
        <div class="card card--glow-purple">
          <div class="card__header">
            <span class="card__icon card__icon--purple">⚡</span>
          </div>
          <div class="stat">
            <div class="stat__value" id="stat-avg">0</div>
            <div class="stat__label">Avg Score</div>
          </div>
        </div>
        <div class="card card--glow-pink">
          <div class="card__header">
            <span class="card__icon card__icon--pink">🎯</span>
          </div>
          <div class="stat">
            <div class="stat__value" id="stat-best">—</div>
            <div class="stat__label">Best Decision</div>
          </div>
        </div>
        <div class="card card--glow-cyan">
          <div class="card__header">
            <span class="card__icon card__icon--green">📈</span>
          </div>
          <div class="stat">
            <div class="stat__value" id="stat-recent">—</div>
            <div class="stat__label">Latest Activity</div>
          </div>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="grid grid--2" style="margin-bottom: var(--sp-8);">
        <div class="card">
          <div class="chart-header">
            <h3 class="chart-title">Decision Score Trends</h3>
            <span class="badge badge--cyan">Last 10</span>
          </div>
          <div class="chart-wrapper" id="chart-line-wrapper">
            <canvas id="chart-line"></canvas>
          </div>
        </div>
        <div class="card">
          <div class="chart-header">
            <h3 class="chart-title">Latest Decision Profile</h3>
            <span class="badge badge--purple">Radar</span>
          </div>
          <div class="chart-wrapper chart-wrapper--square" id="chart-radar-wrapper">
            <canvas id="chart-radar"></canvas>
          </div>
        </div>
      </div>

      <!-- Recent Decisions -->
      <div class="card">
        <div class="card__header">
          <h3 class="card__title">Recent Decisions</h3>
          <a href="#/decision" class="btn btn--primary btn--sm">+ New Decision</a>
        </div>
        <div id="decisions-list">
          ${decisions.length === 0 ? renderEmptyState() : renderDecisionsList(decisions)}
        </div>
      </div>
    </div>
  `;

    // Animate stats
    requestAnimationFrame(() => {
        const totalEl = document.getElementById('stat-total');
        const avgEl = document.getElementById('stat-avg');
        const bestEl = document.getElementById('stat-best');
        const recentEl = document.getElementById('stat-recent');

        if (totalEl) animateValue(totalEl, 0, decisions.length, 800);

        if (decisions.length > 0) {
            const avgScore = Math.round(
                decisions.reduce((sum, d) => sum + (getBestScore(d) || 0), 0) / decisions.length
            );
            if (avgEl) animateValue(avgEl, 0, avgScore, 1000);

            const best = decisions.reduce((a, b) => (getBestScore(a) > getBestScore(b) ? a : b));
            if (bestEl) bestEl.textContent = (getBestScore(best) || 0).toFixed(0);

            if (recentEl) recentEl.textContent = formatDate(decisions[0].createdAt, 'relative');
        }

        // Line chart
        initLineChart(decisions);
        initRadarChart(decisions);
    });
}

function getBestScore(decision) {
    if (!decision.scores || !decision.scores.length) return 0;
    return Math.max(...decision.scores);
}

function initLineChart(decisions) {
    const canvas = document.getElementById('chart-line');
    if (!canvas) return;
    if (lineChart) lineChart.destroy();

    const recent = decisions.slice(0, 10).reverse();
    if (recent.length === 0) {
        // Demo data
        lineChart = new LineChart(canvas);
        lineChart.setData({
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            series: [{
                name: 'Demo Score',
                values: [45, 62, 58, 74, 68, 82]
            }]
        });
        return;
    }

    lineChart = new LineChart(canvas);
    lineChart.setData({
        labels: recent.map((d, i) => `#${i + 1}`),
        series: [{
            name: 'Best Score',
            values: recent.map(d => getBestScore(d))
        }]
    });
}

function initRadarChart(decisions) {
    const canvas = document.getElementById('chart-radar');
    if (!canvas) return;
    if (radarChart) radarChart.destroy();

    radarChart = new RadarChart(canvas);

    if (decisions.length === 0) {
        radarChart.setData({
            axes: ['Financial', 'Career', 'Lifestyle', 'Risk', 'Emotional'],
            series: [{ name: 'Demo', values: [70, 55, 80, 40, 65] }]
        });
        return;
    }

    const latest = decisions[0];
    const weights = latest.weights || {};
    radarChart.setData({
        axes: ['Financial', 'Career', 'Lifestyle', 'Risk Tolerance', 'Emotional'],
        series: [{
            name: latest.title || 'Latest',
            values: [
                (weights.financial || 0.5) * 100,
                (weights.career || 0.5) * 100,
                (weights.lifestyle || 0.5) * 100,
                (latest.emotionalData?.riskTolerance || 50),
                (latest.emotionalData?.emotionalWeight || 50)
            ]
        }]
    });
}

function renderEmptyState() {
    return `
    <div class="empty-state">
      <div class="empty-state__icon">🧭</div>
      <h3 class="empty-state__title">No decisions yet</h3>
      <p class="empty-state__text">Start by creating your first decision analysis to see your intelligence dashboard come to life.</p>
      <a href="#/decision" class="btn btn--primary">Create First Decision</a>
    </div>
  `;
}

function renderDecisionsList(decisions) {
    return `
    <div class="stagger-children" style="display: flex; flex-direction: column; gap: var(--sp-3);">
      ${decisions.slice(0, 5).map(d => {
        const score = getBestScore(d);
        const scoreClass = getScoreClass(score);
        return `
          <div class="decision-row" style="display: flex; align-items: center; justify-content: space-between; padding: var(--sp-4); background: var(--bg-card); border-radius: var(--radius-md); border: 1px solid var(--border-secondary); transition: all var(--duration-fast);">
            <div style="flex: 1;">
              <div style="font-weight: var(--fw-semibold); margin-bottom: 2px;">${d.title || 'Untitled Decision'}</div>
              <div style="font-size: var(--fs-xs); color: var(--text-tertiary);">
                ${d.options?.length || 0} options · ${formatDate(d.createdAt, 'relative')}
              </div>
            </div>
            <div style="display: flex; align-items:center; gap: var(--sp-4);">
              <span class="badge badge--${scoreClass === 'high' ? 'green' : scoreClass === 'mid' ? 'orange' : 'pink'}">
                Score: ${score.toFixed(0)}
              </span>
              <a href="#/simulator?id=${d.decisionId}" class="btn btn--ghost btn--sm">View →</a>
            </div>
          </div>
        `;
    }).join('')}
    </div>
  `;
}

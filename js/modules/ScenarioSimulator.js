// ============================================
// LifeMap — Scenario Simulator Module (Phase 2)
// ============================================

import { store } from '../core/store.js';
import { formatCurrency, getScoreClass, debounce } from '../core/utils.js';
import { LineChart } from '../charts/LineChart.js';
import { BarChart } from '../charts/BarChart.js';
import { HeatmapChart } from '../charts/HeatmapChart.js';
import { OpportunityCostChart } from '../charts/OpportunityCostChart.js';
import { RiskMeter } from '../charts/RiskMeter.js';
import { MonteCarloEngine } from './MonteCarloEngine.js';
import { TimelineSlider } from '../components/TimelineSlider.js';

let timelineSlider = null;

let projLineChart = null;
let compBarChart = null;
let riskHeatmap = null;
let oppCostChart = null;
let riskMeterChart = null;
let mcEngine = new MonteCarloEngine({ iterations: 500 });
let currentVolatility = 50;

export function renderSimulator(container) {
  const decisions = store.getDecisions();
  const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
  const selectedId = params.get('id');
  const selected = selectedId ? store.getDecision(selectedId) : (decisions[0] || null);

  container.innerHTML = `
    <div class="page-container">
      <div class="page-header">
        <h1 class="page-header__title">Scenario Simulator</h1>
        <p class="page-header__subtitle">Project outcomes with advanced Monte Carlo analysis</p>
      </div>

      <!-- Decision Selector + Volatility Control -->
      <div class="card" style="margin-bottom: var(--sp-6);">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-6);">
          <div class="form-group">
            <label class="form-label">Select Decision</label>
            <select class="form-input" id="sim-decision-select" onchange="window.__simSelectDecision(this.value)">
              ${decisions.length === 0
      ? '<option value="">No decisions yet — create one first</option>'
      : decisions.map(d => `<option value="${d.decisionId}" ${d.decisionId === selected?.decisionId ? 'selected' : ''}>${d.title || 'Untitled'}</option>`).join('')
    }
            </select>
          </div>
          <div class="slider-container">
            <div class="slider-header">
              <span class="slider-label">Scenario Volatility</span>
              <span class="slider-value" id="volatility-val">${currentVolatility}%</span>
            </div>
            <input type="range" min="0" max="100" value="${currentVolatility}"
              oninput="window.__simUpdateVolatility(this.value)" />
            <div style="display: flex; justify-content: space-between; font-size: var(--fs-xs); color: var(--text-tertiary);">
              <span>Stable</span><span>Volatile</span>
            </div>
          </div>
        </div>
      </div>

      ${selected ? renderSimulatorContent(selected) : renderNoDecision()}
    </div>
  `;

  // Global handlers
  window.__simSelectDecision = (id) => {
    window.location.hash = '#/simulator?id=' + id;
  };

  window.__simUpdateVolatility = debounce((val) => {
    currentVolatility = parseInt(val);
    document.getElementById('volatility-val').textContent = val + '%';
    if (selected) initSimCharts(selected);
  }, 200);

  if (selected) {
    requestAnimationFrame(() => initSimCharts(selected));
  }
}

function renderNoDecision() {
  return `
    <div class="card">
      <div class="empty-state">
        <div class="empty-state__icon">🔮</div>
        <h3 class="empty-state__title">No decisions to simulate</h3>
        <p class="empty-state__text">Create a decision first using the Decision Builder, then come back to see projections and simulations.</p>
        <a href="#/decision" class="btn btn--primary">Create Decision</a>
      </div>
    </div>
  `;
}

function renderSimulatorContent(decision) {
  const projections = calculateProjections(decision);
  const mcResults = mcEngine.simulateAll(decision.options, decision.timeHorizon || 5, currentVolatility);

  return `
    <!-- Option Score Cards -->
    <div class="grid grid--3 stagger-children" style="margin-bottom: var(--sp-6);">
      ${decision.options.map((o, i) => {
    const score = decision.scores?.[i] || 0;
    const cls = getScoreClass(score);
    const proj = projections[i];
    const mc = mcResults[i].result;
    return `
          <div class="card card--glow-${['cyan', 'purple', 'pink'][i]}">
            <div class="card__header">
              <h3 class="card__title">
                <span class="badge badge--${['cyan', 'purple', 'pink'][i]}">${String.fromCharCode(65 + i)}</span>
                ${o.name}
              </h3>
              <span class="badge badge--${cls === 'high' ? 'green' : cls === 'mid' ? 'orange' : 'pink'}">
                ${score.toFixed(1)}
              </span>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-3); margin-top: var(--sp-4);">
              <div>
                <div style="font-size: var(--fs-xs); color: var(--text-tertiary);">Median Outcome</div>
                <div style="font-weight: var(--fw-bold); color: var(--accent-cyan);">
                  ${formatCurrency(mc.median)}
                </div>
              </div>
              <div>
                <div style="font-size: var(--fs-xs); color: var(--text-tertiary);">Best Case (95th)</div>
                <div style="font-weight: var(--fw-bold); color: var(--accent-green);">
                  ${formatCurrency(mc.p95)}
                </div>
              </div>
              <div>
                <div style="font-size: var(--fs-xs); color: var(--text-tertiary);">Worst Case (5th)</div>
                <div style="font-weight: var(--fw-bold); color: var(--accent-pink);">
                  ${formatCurrency(mc.p5)}
                </div>
              </div>
              <div>
                <div style="font-size: var(--fs-xs); color: var(--text-tertiary);">Stress Index</div>
                <div style="font-weight: var(--fw-bold); color: ${proj.stress > 60 ? 'var(--accent-pink)' : proj.stress > 30 ? 'var(--accent-orange)' : 'var(--accent-green)'};">
                  ${proj.stress.toFixed(0)}%
                </div>
              </div>
            </div>
            <!-- Confidence Band -->
            <div style="margin-top: var(--sp-3); padding-top: var(--sp-3); border-top: 1px solid var(--border-secondary);">
              <div style="display: flex; justify-content: space-between; font-size: var(--fs-xs); color: var(--text-tertiary);">
                <span>90% Confidence</span>
                <span>${formatCurrency(mc.p5)} — ${formatCurrency(mc.p95)}</span>
              </div>
              <div class="progress progress--sm" style="margin-top: var(--sp-2);">
                <div class="progress__fill" style="width: ${Math.min(100, (mc.median / mc.p95) * 100)}%"></div>
              </div>
            </div>
          </div>
        `;
  }).join('')}
    </div>

    <!-- Projection Charts Row -->
    <div class="grid grid--2" style="margin-bottom: var(--sp-6);">
      <div class="card">
        <div class="chart-header">
          <h3 class="chart-title">📈 Monte Carlo Projections</h3>
          <span class="badge badge--cyan">Confidence Bands</span>
        </div>
        <div class="chart-wrapper" id="sim-line-wrapper">
          <canvas id="sim-line-chart"></canvas>
        </div>
      </div>
      <div class="card">
        <div class="chart-header">
          <h3 class="chart-title">📊 Score Comparison</h3>
          <span class="badge badge--purple">By Category</span>
        </div>
        <div class="chart-wrapper" id="sim-bar-wrapper">
          <canvas id="sim-bar-chart"></canvas>
        </div>
      </div>
    </div>

    <!-- Opportunity Cost + Risk Meter Row -->
    <div class="grid grid--2" style="margin-bottom: var(--sp-6);">
      <div class="card">
        <div class="chart-header">
          <h3 class="chart-title">⚖️ Opportunity Cost</h3>
          <span class="badge badge--green">Gain vs Sacrifice</span>
        </div>
        <div class="chart-wrapper" id="sim-opp-wrapper">
          <canvas id="sim-opp-chart"></canvas>
        </div>
      </div>
      <div class="card">
        <div class="chart-header">
          <h3 class="chart-title">🛡️ Risk Assessment</h3>
          <span class="badge badge--pink">Multi-Dimensional</span>
        </div>
        <div class="chart-wrapper chart-wrapper--square" id="sim-risk-wrapper">
          <canvas id="sim-risk-meter"></canvas>
        </div>
      </div>
    </div>

    <!-- Risk Heatmap -->
    <div class="card" style="margin-bottom: var(--sp-6);">
      <div class="chart-header">
        <h3 class="chart-title">🔥 Risk Heatmap</h3>
        <span class="badge badge--orange">Assessment Grid</span>
      </div>
      <div class="chart-wrapper chart-wrapper--wide" id="sim-heatmap-wrapper">
        <canvas id="sim-heatmap"></canvas>
      </div>
    </div>

    <!-- Timeline Slider (Phase 4) -->
    <div class="card" id="timeline-slider-mount"></div>
  `;
}


function calculateProjections(decision) {
  const baseIncome = 50000;
  return decision.options.map((o) => {
    const growthRate = o.growthRate / 100 * 0.15;
    const financial = [1, 3, 5].map(years =>
      baseIncome * (1 + o.financialImpact / 100 * 0.3) * Math.pow(1 + growthRate, years)
    );

    const riskTol = (decision.emotionalData?.riskTolerance || 50) / 100;
    const emoWeight = (decision.emotionalData?.emotionalWeight || 50) / 100;
    const stress = (1 - riskTol) * emoWeight * (o.risk / 50) * 100;

    const opportunity = (o.financialImpact * 0.3 + o.growthRate * 0.3 +
      o.satisfaction * 0.25 - o.risk * 0.15);

    return { financial, stress, opportunity };
  });
}

function initSimCharts(decision) {
  const projections = calculateProjections(decision);
  const years = decision.timeHorizon || 5;

  // ── Monte Carlo Line Chart ──
  const lineCanvas = document.getElementById('sim-line-chart');
  if (lineCanvas) {
    if (projLineChart) projLineChart.destroy();
    projLineChart = new LineChart(lineCanvas);

    // Compute confidence bands per option (use median line)
    const labels = [];
    for (let y = 0; y <= years; y++) labels.push(y === 0 ? 'Now' : `Y${y}`);

    const series = decision.options.map((o, i) => {
      const bands = mcEngine.getConfidenceBands(o, years, currentVolatility);
      return {
        name: o.name,
        values: bands.map(b => b.median)
      };
    });

    projLineChart.setData({ labels, series });
  }

  // ── Category Bar Chart ──
  const barCanvas = document.getElementById('sim-bar-chart');
  if (barCanvas) {
    if (compBarChart) compBarChart.destroy();
    compBarChart = new BarChart(barCanvas);
    compBarChart.setData({
      labels: ['Financial', 'Growth', 'Satisfaction', 'Risk'],
      series: decision.options.map((o) => ({
        name: o.name,
        values: [o.financialImpact, o.growthRate, o.satisfaction, o.risk]
      }))
    });
  }

  // ── Opportunity Cost Chart ──
  const oppCanvas = document.getElementById('sim-opp-chart');
  if (oppCanvas) {
    if (oppCostChart) oppCostChart.destroy();
    oppCostChart = new OpportunityCostChart(oppCanvas);

    const bestOption = decision.options.reduce((a, b) =>
      (a.financialImpact + a.growthRate + a.satisfaction > b.financialImpact + b.growthRate + b.satisfaction) ? a : b
    );

    oppCostChart.setData({
      options: decision.options.map(o => ({
        name: o.name,
        gains: Array.from({ length: years }, (_, y) =>
          (o.financialImpact * 0.3 + o.growthRate * 0.4 + o.satisfaction * 0.3) * (y + 1) / years * 100
        ),
        sacrifices: Array.from({ length: years }, (_, y) =>
          (o.risk * 0.5 + (100 - o.satisfaction) * 0.3 + (100 - o.growthRate) * 0.2) * (y + 1) / years * 60
        )
      }))
    });
  }

  // ── Risk Meter ──
  const riskCanvas = document.getElementById('sim-risk-meter');
  if (riskCanvas) {
    if (riskMeterChart) riskMeterChart.destroy();
    riskMeterChart = new RiskMeter(riskCanvas);

    // Use most-recently-selected option or best score option
    const bestIdx = (decision.scores || []).indexOf(Math.max(...(decision.scores || [0])));
    const opt = decision.options[bestIdx] || decision.options[0];
    const proj = projections[bestIdx] || projections[0];

    riskMeterChart.setData({
      risks: [
        { label: 'Financial Risk', value: Math.min(100, opt.risk * 0.8) },
        { label: 'Burnout Risk', value: Math.min(100, proj.stress * 0.9) },
        { label: 'Stagnation', value: Math.max(0, 100 - opt.growthRate) },
        { label: 'Regret Index', value: Math.min(100, (100 - opt.satisfaction) * 0.7 + opt.risk * 0.3) }
      ]
    });
  }

  // ── Risk Heatmap ──
  const heatCanvas = document.getElementById('sim-heatmap');
  if (heatCanvas) {
    if (riskHeatmap) riskHeatmap.destroy();
    riskHeatmap = new HeatmapChart(heatCanvas);
    riskHeatmap.setData({
      xLabels: ['Financial Risk', 'Burnout Risk', 'Stagnation', 'Regret Index'],
      yLabels: decision.options.map(o => o.name),
      values: decision.options.map((o, i) => {
        const stress = projections[i].stress;
        return [
          o.risk * 0.8,
          stress * 0.9,
          Math.max(0, 100 - o.growthRate),
          Math.max(0, (100 - o.satisfaction) * 0.7 + o.risk * 0.3)
        ];
      })
    });
  }

  // ── Timeline Slider ──
  const tlMount = document.getElementById('timeline-slider-mount');
  if (tlMount && decision.options.length) {
    if (timelineSlider) timelineSlider.destroy();
    timelineSlider = new TimelineSlider(tlMount, decision, () => { });
  }
}


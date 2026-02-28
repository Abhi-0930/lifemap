// ============================================
// LifeMap — Decision Builder Module
// ============================================

import { store } from '../core/store.js';
import { generateId, sanitize, getScoreClass } from '../core/utils.js';
import { db } from '../core/db.js';

let currentDecision = null;
let currentStep = 0;
const TOTAL_STEPS = 6;

export function renderDecisionBuilder(container) {
    currentStep = 0;
    currentDecision = {
        decisionId: generateId(),
        title: '',
        description: '',
        options: [
            { name: 'Option A', financialImpact: 50, growthRate: 50, satisfaction: 50, risk: 50 },
            { name: 'Option B', financialImpact: 50, growthRate: 50, satisfaction: 50, risk: 50 },
            { name: 'Option C', financialImpact: 50, growthRate: 50, satisfaction: 50, risk: 50 }
        ],
        weights: { financial: 0.30, career: 0.25, lifestyle: 0.25, risk: 0.20 },
        emotionalData: { emotionalWeight: 50, riskTolerance: 50 },
        timeHorizon: 3,
        scores: [],
        createdAt: ''
    };

    container.innerHTML = `
    <div class="page-container">
      <div class="page-header">
        <h1 class="page-header__title">Decision Builder</h1>
        <p class="page-header__subtitle">Analyze your choices with precision</p>
      </div>

      <div class="card" style="padding: var(--sp-8);">
        <div class="wizard">
          <!-- Step Progress -->
          <div class="wizard__progress" id="wizard-progress"></div>

          <!-- Wizard Body -->
          <div class="wizard__body" id="wizard-body"></div>

          <!-- Footer -->
          <div class="wizard__footer">
            <button class="btn btn--secondary" id="wizard-prev" onclick="window.__wizardPrev()">
              ← Previous
            </button>
            <span style="font-size: var(--fs-sm); color: var(--text-tertiary);" id="wizard-step-label">
              Step 1 of ${TOTAL_STEPS}
            </span>
            <button class="btn btn--primary" id="wizard-next" onclick="window.__wizardNext()">
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

    // Global handlers
    window.__wizardPrev = () => goToStep(currentStep - 1);
    window.__wizardNext = () => {
        if (currentStep === TOTAL_STEPS - 1) {
            saveDecision();
        } else {
            goToStep(currentStep + 1);
        }
    };
    window.__updateOption = updateOption;
    window.__updateWeight = updateWeight;
    window.__updateEmotional = updateEmotional;
    window.__updateTitle = (val) => { currentDecision.title = val; };
    window.__updateDesc = (val) => { currentDecision.description = val; };
    window.__updateHorizon = (val) => { currentDecision.timeHorizon = parseInt(val); };
    window.__updateOptionName = (idx, val) => { currentDecision.options[idx].name = val; };

    goToStep(0);
}

function goToStep(step) {
    if (step < 0 || step >= TOTAL_STEPS) return;
    currentStep = step;
    renderProgress();
    renderPanel();
    updateFooter();
}

function renderProgress() {
    const el = document.getElementById('wizard-progress');
    if (!el) return;

    let html = '';
    for (let i = 0; i < TOTAL_STEPS; i++) {
        const cls = i < currentStep ? 'completed' : i === currentStep ? 'active' : '';
        const icon = i < currentStep ? '✓' : (i + 1);
        html += `<span class="wizard__step-dot ${cls}">${icon}</span>`;
        if (i < TOTAL_STEPS - 1) {
            html += `<span class="wizard__step-line ${i < currentStep ? 'completed' : ''}"></span>`;
        }
    }
    el.innerHTML = html;
}

function renderPanel() {
    const body = document.getElementById('wizard-body');
    if (!body) return;

    const panels = [renderStep1, renderStep2, renderStep3, renderStep4, renderStep5, renderStep6];
    body.innerHTML = `<div class="wizard__panel active">${panels[currentStep]()}</div>`;
}

function updateFooter() {
    const prev = document.getElementById('wizard-prev');
    const next = document.getElementById('wizard-next');
    const label = document.getElementById('wizard-step-label');

    if (prev) prev.style.visibility = currentStep === 0 ? 'hidden' : 'visible';
    if (next) next.textContent = currentStep === TOTAL_STEPS - 1 ? '✓ Save Decision' : 'Next →';
    if (label) label.textContent = `Step ${currentStep + 1} of ${TOTAL_STEPS}`;
}

// ── Steps ──

function renderStep1() {
    const d = currentDecision;
    return `
    <h2 style="margin-bottom: var(--sp-6);">📝 Define Your Decision</h2>
    <div class="form-group" style="margin-bottom: var(--sp-5);">
      <label class="form-label">Decision Title</label>
      <input class="form-input" type="text" placeholder="e.g., Should I switch careers?"
        value="${sanitize(d.title)}" oninput="__updateTitle(this.value)" />
    </div>
    <div class="form-group" style="margin-bottom: var(--sp-5);">
      <label class="form-label">Description (optional)</label>
      <textarea class="form-input" rows="3" placeholder="Describe the context of your decision..."
        oninput="__updateDesc(this.value)">${sanitize(d.description)}</textarea>
    </div>
    <div style="display: flex; flex-direction: column; gap: var(--sp-3);">
      <label class="form-label">Option Names</label>
      ${d.options.map((o, i) => `
        <div style="display: flex; align-items: center; gap: var(--sp-3);">
          <span class="badge badge--${['cyan', 'purple', 'pink'][i]}" style="min-width: 24px; text-align: center;">${String.fromCharCode(65 + i)}</span>
          <input class="form-input" style="flex: 1;" type="text" value="${sanitize(o.name)}"
            oninput="__updateOptionName(${i}, this.value)" />
        </div>
      `).join('')}
    </div>
  `;
}

function renderStep2() {
    return `
    <h2 style="margin-bottom: var(--sp-2);">💰 Financial Impact</h2>
    <p style="margin-bottom: var(--sp-6); font-size: var(--fs-sm);">Rate the financial impact of each option (0 = negative, 100 = very positive)</p>
    ${currentDecision.options.map((o, i) => renderSliderRow(o.name, 'financialImpact', i, o.financialImpact, ['cyan', 'purple', 'pink'][i])).join('')}
    <div class="divider"></div>
    ${renderWeightSlider('financial', 'Financial Weight', currentDecision.weights.financial)}
  `;
}

function renderStep3() {
    return `
    <h2 style="margin-bottom: var(--sp-2);">🚀 Career Growth</h2>
    <p style="margin-bottom: var(--sp-6); font-size: var(--fs-sm);">Rate career growth potential for each option</p>
    ${currentDecision.options.map((o, i) => renderSliderRow(o.name, 'growthRate', i, o.growthRate, ['cyan', 'purple', 'pink'][i])).join('')}
    <div class="divider"></div>
    ${renderWeightSlider('career', 'Career Weight', currentDecision.weights.career)}
  `;
}

function renderStep4() {
    return `
    <h2 style="margin-bottom: var(--sp-2);">🎨 Lifestyle Satisfaction</h2>
    <p style="margin-bottom: var(--sp-6); font-size: var(--fs-sm);">How much does each option contribute to your overall life satisfaction?</p>
    ${currentDecision.options.map((o, i) => renderSliderRow(o.name, 'satisfaction', i, o.satisfaction, ['cyan', 'purple', 'pink'][i])).join('')}
    <div class="divider"></div>
    ${renderWeightSlider('lifestyle', 'Lifestyle Weight', currentDecision.weights.lifestyle)}
  `;
}

function renderStep5() {
    return `
    <h2 style="margin-bottom: var(--sp-2);">⚠️ Risk & Emotional Assessment</h2>
    <p style="margin-bottom: var(--sp-6); font-size: var(--fs-sm);">Evaluate the risk and emotional factors for each option</p>
    ${currentDecision.options.map((o, i) => renderSliderRow(o.name + ' — Risk Level', 'risk', i, o.risk, ['cyan', 'purple', 'pink'][i])).join('')}
    <div class="divider"></div>
    ${renderWeightSlider('risk', 'Risk Weight', currentDecision.weights.risk)}
    <div class="divider"></div>
    <div class="slider-container" style="margin-bottom: var(--sp-5);">
      <div class="slider-header">
        <span class="slider-label">Risk Tolerance</span>
        <span class="slider-value" id="val-riskTolerance">${currentDecision.emotionalData.riskTolerance}</span>
      </div>
      <input type="range" min="0" max="100" value="${currentDecision.emotionalData.riskTolerance}"
        oninput="__updateEmotional('riskTolerance', this.value)" />
    </div>
    <div class="slider-container" style="margin-bottom: var(--sp-5);">
      <div class="slider-header">
        <span class="slider-label">Emotional Weight</span>
        <span class="slider-value" id="val-emotionalWeight">${currentDecision.emotionalData.emotionalWeight}</span>
      </div>
      <input type="range" min="0" max="100" value="${currentDecision.emotionalData.emotionalWeight}"
        oninput="__updateEmotional('emotionalWeight', this.value)" />
    </div>
    <div class="form-group">
      <label class="form-label">Time Horizon</label>
      <select class="form-input" onchange="__updateHorizon(this.value)">
        ${[1, 2, 3, 4, 5].map(y => `<option value="${y}" ${currentDecision.timeHorizon === y ? 'selected' : ''}>${y} Year${y > 1 ? 's' : ''}</option>`).join('')}
      </select>
    </div>
  `;
}

function renderStep6() {
    calculateScores();
    const d = currentDecision;
    const bestIdx = d.scores.indexOf(Math.max(...d.scores));

    return `
    <h2 style="margin-bottom: var(--sp-6);">📊 Decision Score Preview</h2>
    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sp-6); margin-bottom: var(--sp-8);">
      ${d.options.map((o, i) => {
        const score = d.scores[i] || 0;
        const cls = getScoreClass(score);
        const isBest = i === bestIdx;
        return `
          <div class="card ${isBest ? 'card--glow-cyan' : ''}" style="text-align: center; ${isBest ? 'border-color: var(--accent-cyan);' : ''}">
            <span class="badge badge--${['cyan', 'purple', 'pink'][i]}" style="margin-bottom: var(--sp-3); display: inline-block;">
              ${o.name}
            </span>
            ${isBest ? '<span class="badge badge--green" style="margin-left: var(--sp-2);">⭐ Best</span>' : ''}
            <div class="score-display score-display--${cls}" style="margin: var(--sp-4) auto;">
              <span class="score-display__number">${score.toFixed(1)}</span>
            </div>
            <div style="font-size: var(--fs-xs); color: var(--text-tertiary); margin-top: var(--sp-2);">
              Financial: ${o.financialImpact} · Growth: ${o.growthRate}<br>
              Satisfaction: ${o.satisfaction} · Risk: ${o.risk}
            </div>
          </div>
        `;
    }).join('')}
    </div>
    <div style="text-align: center;">
      <p style="font-size: var(--fs-sm); color: var(--text-secondary); margin-bottom: var(--sp-2);">
        Time Horizon: <strong>${d.timeHorizon} year${d.timeHorizon > 1 ? 's' : ''}</strong> ·
        Risk Tolerance: <strong>${d.emotionalData.riskTolerance}%</strong>
      </p>
      <p style="font-size: var(--fs-xs); color: var(--text-tertiary);">
        Scores are computed using your weighted formula. Higher is better.
      </p>
    </div>
  `;
}

// ── Helpers ──

function renderSliderRow(label, field, optionIdx, value, colorClass) {
    return `
    <div class="slider-container" style="margin-bottom: var(--sp-5);">
      <div class="slider-header">
        <span class="slider-label">
          <span class="badge badge--${colorClass}" style="margin-right: var(--sp-2);">${String.fromCharCode(65 + optionIdx)}</span>
          ${label}
        </span>
        <span class="slider-value" id="val-${field}-${optionIdx}">${value}</span>
      </div>
      <input type="range" min="0" max="100" value="${value}"
        oninput="__updateOption(${optionIdx}, '${field}', this.value)" />
    </div>
  `;
}

function renderWeightSlider(key, label, value) {
    return `
    <div class="slider-container" style="margin-bottom: var(--sp-4);">
      <div class="slider-header">
        <span class="slider-label">${label}</span>
        <span class="slider-value" id="val-weight-${key}">${(value * 100).toFixed(0)}%</span>
      </div>
      <input type="range" min="0" max="100" value="${(value * 100).toFixed(0)}"
        oninput="__updateWeight('${key}', this.value)" />
    </div>
  `;
}

function updateOption(idx, field, value) {
    currentDecision.options[idx][field] = parseInt(value);
    const el = document.getElementById(`val-${field}-${idx}`);
    if (el) el.textContent = value;
}

function updateWeight(key, value) {
    currentDecision.weights[key] = parseInt(value) / 100;
    const el = document.getElementById(`val-weight-${key}`);
    if (el) el.textContent = value + '%';
}

function updateEmotional(key, value) {
    currentDecision.emotionalData[key] = parseInt(value);
    const el = document.getElementById(`val-${key}`);
    if (el) el.textContent = value;
}

function calculateScores() {
    const { options, weights, emotionalData } = currentDecision;
    currentDecision.scores = options.map(o => {
        return (weights.financial * o.financialImpact) +
            (weights.career * o.growthRate) +
            (weights.lifestyle * o.satisfaction) -
            (weights.risk * o.risk);
    });
}

function saveDecision() {
    if (!currentDecision.title.trim()) {
        currentDecision.title = 'Untitled Decision';
    }
    calculateScores();
    store.saveDecision(currentDecision);

    // Log to history
    db.addHistory({
        id: generateId(),
        type: 'decision_created',
        decisionId: currentDecision.decisionId,
        title: currentDecision.title,
        timestamp: new Date().toISOString()
    });

    // Show success toast and redirect
    showSaveToast();
    setTimeout(() => {
        window.location.hash = '#/simulator?id=' + currentDecision.decisionId;
    }, 800);
}

function showSaveToast() {
    const toastContainer = document.querySelector('.toast-container') || createToastContainer();
    const toast = document.createElement('div');
    toast.className = 'toast toast--success';
    toast.innerHTML = `
    <span class="toast__icon">✅</span>
    <div class="toast__content">
      <div class="toast__title">Decision Saved!</div>
      <div class="toast__message">Opening simulator...</div>
    </div>
  `;
    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('removing');
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}

function createToastContainer() {
    const c = document.createElement('div');
    c.className = 'toast-container';
    document.body.appendChild(c);
    return c;
}

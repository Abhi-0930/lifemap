// ============================================
// LifeMap — AI Insights Module (Phase 3)
// ============================================

import { gemini } from '../ai/geminiService.js';
import { store } from '../core/store.js';
import { db } from '../core/db.js';
import { sanitize, generateId } from '../core/utils.js';

export function renderAIPanel(container) {
  const decisions = store.getDecisions();

  container.innerHTML = `
    <div class="page-container">
      <div class="page-header">
        <h1 class="page-header__title">AI Intelligence</h1>
        <p class="page-header__subtitle">Powered by Gemini — deep analysis, bias detection, future simulation</p>
      </div>

      <!-- AI Features Grid -->
      <div class="grid grid--2 stagger-children" style="margin-bottom: var(--sp-6);">

        <!-- 1. Decision Breakdown -->
        <div class="card card--glow-cyan" id="ai-breakdown-card">
          <div class="card__header">
            <h3 class="card__title">🧠 Decision Breakdown</h3>
            <span class="card__icon card__icon--cyan">AI</span>
          </div>
          <p style="font-size: var(--fs-sm); color: var(--text-secondary); margin-bottom: var(--sp-4);">
            Describe a decision and get structured analysis with hidden risks, skill gaps, and transition steps.
          </p>
          <div class="form-group" style="margin-bottom: var(--sp-4);">
            <textarea class="form-input" id="ai-breakdown-input" rows="3"
              placeholder="e.g., I'm considering leaving my tech job to start a freelance design business..."></textarea>
          </div>
          <button class="btn btn--primary btn--full" onclick="window.__runBreakdown()" id="btn-breakdown">
            Analyze Decision
          </button>
          <div id="ai-breakdown-result" style="margin-top: var(--sp-4);"></div>
        </div>

        <!-- 2. Emotional Bias Analysis -->
        <div class="card card--glow-purple" id="ai-bias-card">
          <div class="card__header">
            <h3 class="card__title">💭 Emotional Bias Detector</h3>
            <span class="card__icon card__icon--purple">AI</span>
          </div>
          <p style="font-size: var(--fs-sm); color: var(--text-secondary); margin-bottom: var(--sp-4);">
            Paste your journal entry or thoughts. AI detects cognitive biases and suggests reframing.
          </p>
          <div class="form-group" style="margin-bottom: var(--sp-4);">
            <textarea class="form-input" id="ai-bias-input" rows="3"
              placeholder="e.g., I feel like I've invested too much in this path to switch now..."></textarea>
          </div>
          <button class="btn btn--primary btn--full" onclick="window.__runBiasAnalysis()" id="btn-bias">
            Detect Biases
          </button>
          <div id="ai-bias-result" style="margin-top: var(--sp-4);"></div>
        </div>

        <!-- 3. Future You Simulator -->
        <div class="card card--glow-pink" id="ai-future-card">
          <div class="card__header">
            <h3 class="card__title">🔮 Future You Simulator</h3>
            <span class="card__icon card__icon--pink">AI</span>
          </div>
          <p style="font-size: var(--fs-sm); color: var(--text-secondary); margin-bottom: var(--sp-4);">
            Select a saved decision and option. AI generates a realistic narrative of your future self.
          </p>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-3); margin-bottom: var(--sp-4);">
            <div class="form-group">
              <label class="form-label">Decision</label>
              <select class="form-input" id="ai-future-decision" onchange="window.__updateFutureOptions()">
                <option value="">Select...</option>
                ${decisions.map(d => `<option value="${d.decisionId}">${d.title || 'Untitled'}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Option</label>
              <select class="form-input" id="ai-future-option">
                <option value="">Select decision first</option>
              </select>
            </div>
          </div>
          <button class="btn btn--primary btn--full" onclick="window.__runFutureYou()" id="btn-future">
            Generate Future Narrative
          </button>
          <div id="ai-future-result" style="margin-top: var(--sp-4);"></div>
        </div>

        <!-- 4. Regret Probability -->
        <div class="card card--glow-cyan" id="ai-regret-card">
          <div class="card__header">
            <h3 class="card__title">😰 Regret Probability Engine</h3>
            <span class="card__icon card__icon--cyan">AI</span>
          </div>
          <p style="font-size: var(--fs-sm); color: var(--text-secondary); margin-bottom: var(--sp-4);">
            AI analyzes your risk profile and decision data to predict regret probability.
          </p>
          <div class="form-group" style="margin-bottom: var(--sp-4);">
            <label class="form-label">Decision</label>
            <select class="form-input" id="ai-regret-decision">
              <option value="">Select...</option>
              ${decisions.map(d => `<option value="${d.decisionId}">${d.title || 'Untitled'}</option>`).join('')}
            </select>
          </div>
          <button class="btn btn--primary btn--full" onclick="window.__runRegret()" id="btn-regret">
            Analyze Regret
          </button>
          <div id="ai-regret-result" style="margin-top: var(--sp-4);"></div>
        </div>

      </div>

      <!-- 5. Scenario Comparison -->
      <div class="card" style="margin-bottom: var(--sp-6);">
        <div class="card__header">
          <h3 class="card__title">⚔️ AI Scenario Comparison</h3>
          <span class="badge badge--purple">Strategic Analysis</span>
        </div>
        <div style="display: flex; gap: var(--sp-3); align-items: flex-end; margin-bottom: var(--sp-4);">
          <div class="form-group" style="flex: 1;">
            <label class="form-label">Decision</label>
            <select class="form-input" id="ai-compare-decision">
              <option value="">Select...</option>
              ${decisions.map(d => `<option value="${d.decisionId}">${d.title || 'Untitled'}</option>`).join('')}
            </select>
          </div>
          <button class="btn btn--primary" onclick="window.__runComparison()" id="btn-compare">Compare</button>
        </div>
        <div id="ai-compare-result"></div>
      </div>

      <!-- 6. Generate Report -->
      <div class="card">
        <div class="card__header">
          <h3 class="card__title">📄 Decision Report Generator</h3>
          <span class="badge badge--green">PDF Export</span>
        </div>
        <div style="display: flex; gap: var(--sp-3); align-items: flex-end; margin-bottom: var(--sp-4);">
          <div class="form-group" style="flex: 1;">
            <label class="form-label">Decision</label>
            <select class="form-input" id="ai-report-decision">
              <option value="">Select...</option>
              ${decisions.map(d => `<option value="${d.decisionId}">${d.title || 'Untitled'}</option>`).join('')}
            </select>
          </div>
          <button class="btn btn--primary" onclick="window.__runReport()" id="btn-report">Generate Report</button>
          <button class="btn btn--secondary" onclick="window.__exportPDF()" id="btn-pdf" style="display: none;">Export PDF</button>
        </div>
        <div id="ai-report-result"></div>
      </div>

    </div>
  `;

  // ── Wire up handlers ──

  window.__updateFutureOptions = () => {
    const id = document.getElementById('ai-future-decision')?.value;
    const dec = store.getDecision(id);
    const sel = document.getElementById('ai-future-option');
    if (sel && dec) {
      sel.innerHTML = dec.options.map((o, i) => `<option value="${i}">${o.name}</option>`).join('');
    }
  };

  // ── AI Feature Runners ──

  window.__runBreakdown = async () => {
    const input = document.getElementById('ai-breakdown-input')?.value?.trim();
    if (!input) return;
    const resultEl = document.getElementById('ai-breakdown-result');
    const btn = document.getElementById('btn-breakdown');
    btn.disabled = true; btn.innerHTML = '<span class="spinner spinner--sm"></span> Analyzing...';

    try {
      const result = await gemini.analyzeDecision(input);
      resultEl.innerHTML = renderBreakdownResult(result);
    } catch (e) {
      resultEl.innerHTML = renderError(e.message);
    }
    btn.disabled = false; btn.textContent = 'Analyze Decision';
  };

  window.__runBiasAnalysis = async () => {
    const input = document.getElementById('ai-bias-input')?.value?.trim();
    if (!input) return;
    const resultEl = document.getElementById('ai-bias-result');
    const btn = document.getElementById('btn-bias');
    btn.disabled = true; btn.innerHTML = '<span class="spinner spinner--sm"></span> Analyzing...';

    try {
      const result = await gemini.analyzeBias(input);
      resultEl.innerHTML = renderBiasResult(result);
    } catch (e) {
      resultEl.innerHTML = renderError(e.message);
    }
    btn.disabled = false; btn.textContent = 'Detect Biases';
  };

  window.__runFutureYou = async () => {
    const decId = document.getElementById('ai-future-decision')?.value;
    const optIdx = parseInt(document.getElementById('ai-future-option')?.value);
    if (!decId || isNaN(optIdx)) return;
    const dec = store.getDecision(decId);
    if (!dec) return;
    const resultEl = document.getElementById('ai-future-result');
    const btn = document.getElementById('btn-future');
    btn.disabled = true; btn.innerHTML = '<span class="spinner spinner--sm"></span> Simulating...';

    try {
      const result = await gemini.generateFutureNarrative(dec, optIdx, {});
      resultEl.innerHTML = renderFutureResult(result);
    } catch (e) {
      resultEl.innerHTML = renderError(e.message);
    }
    btn.disabled = false; btn.textContent = 'Generate Future Narrative';
  };

  window.__runRegret = async () => {
    const decId = document.getElementById('ai-regret-decision')?.value;
    if (!decId) return;
    const dec = store.getDecision(decId);
    if (!dec) return;
    const resultEl = document.getElementById('ai-regret-result');
    const btn = document.getElementById('btn-regret');
    btn.disabled = true; btn.innerHTML = '<span class="spinner spinner--sm"></span> Analyzing...';

    try {
      const result = await gemini.analyzeRegret(dec);
      resultEl.innerHTML = renderRegretResult(result);
    } catch (e) {
      resultEl.innerHTML = renderError(e.message);
    }
    btn.disabled = false; btn.textContent = 'Analyze Regret';
  };

  window.__runComparison = async () => {
    const decId = document.getElementById('ai-compare-decision')?.value;
    if (!decId) return;
    const dec = store.getDecision(decId);
    if (!dec) return;
    const resultEl = document.getElementById('ai-compare-result');
    const btn = document.getElementById('btn-compare');
    btn.disabled = true; btn.innerHTML = '<span class="spinner spinner--sm"></span> Comparing...';

    try {
      const result = await gemini.compareScenarios(dec);
      resultEl.innerHTML = renderComparisonResult(result);
    } catch (e) {
      resultEl.innerHTML = renderError(e.message);
    }
    btn.disabled = false; btn.textContent = 'Compare';
  };

  window.__runReport = async () => {
    const decId = document.getElementById('ai-report-decision')?.value;
    if (!decId) return;
    const dec = store.getDecision(decId);
    if (!dec) return;
    const resultEl = document.getElementById('ai-report-result');
    const btn = document.getElementById('btn-report');
    const pdfBtn = document.getElementById('btn-pdf');
    btn.disabled = true; btn.innerHTML = '<span class="spinner spinner--sm"></span> Generating...';

    try {
      const result = await gemini.generateReportInsights(dec);
      resultEl.innerHTML = renderReportResult(result, dec);
      pdfBtn.style.display = 'inline-flex';
    } catch (e) {
      resultEl.innerHTML = renderError(e.message);
    }
    btn.disabled = false; btn.textContent = 'Generate Report';
  };

  window.__exportPDF = () => {
    const reportContent = document.getElementById('ai-report-result');
    if (!reportContent) return;
    const w = window.open('', '_blank');
    w.document.write(`
      <html><head><title>LifeMap Decision Report</title>
      <style>
        body { font-family: 'Inter', 'Segoe UI', sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; color: #1a1a2e; }
        h1 { color: #0096c7; border-bottom: 2px solid #0096c7; padding-bottom: 10px; }
        h2 { color: #7c3aed; margin-top: 24px; }
        .insight { background: #f8fafc; border-left: 4px solid #0096c7; padding: 12px 16px; margin: 8px 0; border-radius: 4px; }
        .step { background: #f0fdf4; border-left: 4px solid #10b981; padding: 12px 16px; margin: 8px 0; border-radius: 4px; }
        @media print { body { padding: 20px; } }
      </style></head><body>
      ${reportContent.innerHTML}
      <script>window.onload = () => window.print();<\/script>
      </body></html>
    `);
    w.document.close();
  };
}

// ── Result Renderers ──

function renderError(msg) {
  return `<div style="padding: var(--sp-3); background: var(--surface-danger); border-radius: var(--radius-md); color: var(--color-danger); font-size: var(--fs-sm);">
    ⚠️ ${sanitize(msg)}
  </div>`;
}

function renderBreakdownResult(r) {
  return `
    <div class="animate-slide-in" style="padding: var(--sp-4); background: var(--bg-card); border-radius: var(--radius-md); border: 1px solid var(--border-secondary);">
      ${r.summary ? `<p style="font-weight: var(--fw-semibold); margin-bottom: var(--sp-4);">${sanitize(r.summary)}</p>` : ''}
      ${r.key_variables ? `<div style="margin-bottom: var(--sp-3);">
        <h4 style="font-size: var(--fs-sm); margin-bottom: var(--sp-2);">🔑 Key Variables</h4>
        ${r.key_variables.map(v => `<span class="badge badge--cyan" style="margin: 2px;">${sanitize(v)}</span>`).join('')}
      </div>` : ''}
      ${r.hidden_risks ? `<div style="margin-bottom: var(--sp-3);">
        <h4 style="font-size: var(--fs-sm); margin-bottom: var(--sp-2);">⚠️ Hidden Risks</h4>
        <ul style="list-style: disc; padding-left: var(--sp-5); font-size: var(--fs-sm); color: var(--text-secondary);">
          ${r.hidden_risks.map(v => `<li style="margin-bottom: 4px;">${sanitize(v)}</li>`).join('')}
        </ul>
      </div>` : ''}
      ${r.skill_gaps ? `<div style="margin-bottom: var(--sp-3);">
        <h4 style="font-size: var(--fs-sm); margin-bottom: var(--sp-2);">📚 Skill Gaps</h4>
        ${r.skill_gaps.map(v => `<span class="badge badge--orange" style="margin: 2px;">${sanitize(v)}</span>`).join('')}
      </div>` : ''}
      ${r.transition_steps ? `<div style="margin-bottom: var(--sp-3);">
        <h4 style="font-size: var(--fs-sm); margin-bottom: var(--sp-2);">✅ Steps</h4>
        <ol style="padding-left: var(--sp-5); font-size: var(--fs-sm); color: var(--text-secondary);">
          ${r.transition_steps.map(v => `<li style="margin-bottom: 4px;">${sanitize(v)}</li>`).join('')}
        </ol>
      </div>` : ''}
      ${r.success_probability ? `<div class="badge badge--green">${sanitize(r.success_probability)}</div>` : ''}
    </div>
  `;
}

function renderBiasResult(r) {
  return `
    <div class="animate-slide-in" style="padding: var(--sp-4); background: var(--bg-card); border-radius: var(--radius-md); border: 1px solid var(--border-secondary);">
      ${r.emotional_state ? `<div style="margin-bottom: var(--sp-3);">
        <span class="badge badge--purple">Emotional State: ${sanitize(r.emotional_state)}</span>
      </div>` : ''}
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-3); margin-bottom: var(--sp-4);">
        <div style="text-align: center; padding: var(--sp-3); background: var(--surface-danger); border-radius: var(--radius-md);">
          <div style="font-size: var(--fs-2xl); font-weight: var(--fw-bold); color: var(--accent-pink);">${r.anxiety_score ?? '—'}</div>
          <div style="font-size: var(--fs-xs); color: var(--text-tertiary);">Anxiety Score</div>
        </div>
        <div style="text-align: center; padding: var(--sp-3); background: var(--surface-info); border-radius: var(--radius-md);">
          <div style="font-size: var(--fs-2xl); font-weight: var(--fw-bold); color: var(--accent-cyan);">${r.confidence_score ?? '—'}</div>
          <div style="font-size: var(--fs-xs); color: var(--text-tertiary);">Confidence Score</div>
        </div>
      </div>
      ${r.detected_biases ? `<div style="margin-bottom: var(--sp-3);">
        <h4 style="font-size: var(--fs-sm); margin-bottom: var(--sp-2);">🔍 Detected Biases</h4>
        ${r.detected_biases.map(b => `
          <div style="padding: var(--sp-2) var(--sp-3); margin-bottom: var(--sp-2); background: var(--surface-warning); border-radius: var(--radius-sm); font-size: var(--fs-sm);">
            <strong>${sanitize(b.name || b)}</strong>
            ${b.description ? `<br><span style="color: var(--text-secondary);">${sanitize(b.description)}</span>` : ''}
            ${b.severity ? ` <span class="badge badge--${b.severity === 'high' ? 'pink' : b.severity === 'medium' ? 'orange' : 'green'}">${b.severity}</span>` : ''}
          </div>
        `).join('')}
      </div>` : ''}
      ${r.reframing_suggestions ? `<div>
        <h4 style="font-size: var(--fs-sm); margin-bottom: var(--sp-2);">💡 Reframing Suggestions</h4>
        <ul style="list-style: disc; padding-left: var(--sp-5); font-size: var(--fs-sm); color: var(--text-secondary);">
          ${r.reframing_suggestions.map(v => `<li style="margin-bottom: 4px;">${sanitize(v)}</li>`).join('')}
        </ul>
      </div>` : ''}
    </div>
  `;
}

function renderFutureResult(r) {
  return `
    <div class="animate-slide-in" style="padding: var(--sp-4); background: var(--bg-card); border-radius: var(--radius-md); border: 1px solid var(--border-secondary);">
      ${r.confidence_level ? `<span class="badge badge--${r.confidence_level === 'high' ? 'green' : r.confidence_level === 'medium' ? 'orange' : 'pink'}" style="margin-bottom: var(--sp-3); display: inline-block;">Confidence: ${r.confidence_level}</span>` : ''}
      ${r.narrative ? `<p style="line-height: var(--lh-relaxed); margin-bottom: var(--sp-4); font-size: var(--fs-sm);">${sanitize(r.narrative)}</p>` : ''}
      ${r.key_milestones ? `<div style="margin-bottom: var(--sp-3);">
        <h4 style="font-size: var(--fs-sm); margin-bottom: var(--sp-2);">🏆 Key Milestones</h4>
        ${r.key_milestones.map(m => `<span class="badge badge--cyan" style="margin: 2px;">${sanitize(m)}</span>`).join('')}
      </div>` : ''}
      ${r.biggest_challenge ? `<div style="padding: var(--sp-2) var(--sp-3); background: var(--surface-warning); border-radius: var(--radius-sm); font-size: var(--fs-sm); margin-bottom: var(--sp-2);">
        ⚡ <strong>Biggest Challenge:</strong> ${sanitize(r.biggest_challenge)}
      </div>` : ''}
      ${r.unexpected_benefit ? `<div style="padding: var(--sp-2) var(--sp-3); background: var(--surface-success); border-radius: var(--radius-sm); font-size: var(--fs-sm); margin-bottom: var(--sp-2);">
        🎁 <strong>Unexpected Benefit:</strong> ${sanitize(r.unexpected_benefit)}
      </div>` : ''}
      ${r.alternate_outcome ? `<div style="padding: var(--sp-2) var(--sp-3); background: var(--surface-info); border-radius: var(--radius-sm); font-size: var(--fs-sm);">
        🔄 <strong>Alternate Path:</strong> ${sanitize(r.alternate_outcome)}
      </div>` : ''}
    </div>
  `;
}

function renderRegretResult(r) {
  return `
    <div class="animate-slide-in" style="padding: var(--sp-4); background: var(--bg-card); border-radius: var(--radius-md); border: 1px solid var(--border-secondary);">
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-4); margin-bottom: var(--sp-4);">
        <div style="text-align: center;">
          <div style="position: relative; width: 90px; height: 90px; margin: 0 auto var(--sp-2);">
            <svg viewBox="0 0 36 36" style="transform: rotate(-90deg);">
              <path d="M18 2.0845a16 16 0 1 1 0 32 16 16 0 0 1 0-32" fill="none" stroke="var(--border-primary)" stroke-width="3"/>
              <path d="M18 2.0845a16 16 0 1 1 0 32 16 16 0 0 1 0-32" fill="none" stroke="var(--accent-pink)"
                stroke-width="3" stroke-dasharray="${r.regret_action ?? 0}, 100" stroke-linecap="round"/>
            </svg>
            <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: var(--fs-lg); font-weight: var(--fw-bold); color: var(--accent-pink);">
              ${r.regret_action ?? 0}%
            </div>
          </div>
          <div style="font-size: var(--fs-sm); color: var(--text-tertiary);">Regret of Action</div>
        </div>
        <div style="text-align: center;">
          <div style="position: relative; width: 90px; height: 90px; margin: 0 auto var(--sp-2);">
            <svg viewBox="0 0 36 36" style="transform: rotate(-90deg);">
              <path d="M18 2.0845a16 16 0 1 1 0 32 16 16 0 0 1 0-32" fill="none" stroke="var(--border-primary)" stroke-width="3"/>
              <path d="M18 2.0845a16 16 0 1 1 0 32 16 16 0 0 1 0-32" fill="none" stroke="var(--accent-cyan)"
                stroke-width="3" stroke-dasharray="${r.regret_inaction ?? 0}, 100" stroke-linecap="round"/>
            </svg>
            <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: var(--fs-lg); font-weight: var(--fw-bold); color: var(--accent-cyan);">
              ${r.regret_inaction ?? 0}%
            </div>
          </div>
          <div style="font-size: var(--fs-sm); color: var(--text-tertiary);">Regret of Inaction</div>
        </div>
      </div>
      ${r.recommended_option ? `<div class="badge badge--green" style="margin-bottom: var(--sp-3);">Recommended: ${sanitize(r.recommended_option)}</div>` : ''}
      ${r.explanation ? `<p style="font-size: var(--fs-sm); color: var(--text-secondary); margin-bottom: var(--sp-3);">${sanitize(r.explanation)}</p>` : ''}
      ${r.mitigation_strategies ? `<div>
        <h4 style="font-size: var(--fs-sm); margin-bottom: var(--sp-2);">🛡️ Mitigation Strategies</h4>
        <ul style="list-style: disc; padding-left: var(--sp-5); font-size: var(--fs-sm); color: var(--text-secondary);">
          ${r.mitigation_strategies.map(v => `<li style="margin-bottom: 4px;">${sanitize(v)}</li>`).join('')}
        </ul>
      </div>` : ''}
    </div>
  `;
}

function renderComparisonResult(r) {
  return `
    <div class="animate-slide-in" style="padding: var(--sp-4); background: var(--bg-card); border-radius: var(--radius-md); border: 1px solid var(--border-secondary);">
      ${r.strongest_path ? `<div style="padding: var(--sp-3); background: var(--surface-success); border-radius: var(--radius-md); margin-bottom: var(--sp-3);">
        <strong>🏆 Strongest Path: ${sanitize(r.strongest_path.option)}</strong><br>
        <span style="font-size: var(--fs-sm); color: var(--text-secondary);">${sanitize(r.strongest_path.reason)}</span>
      </div>` : ''}
      ${r.risk_differences ? `<p style="font-size: var(--fs-sm); color: var(--text-secondary); margin-bottom: var(--sp-3);">
        <strong>Risk Differences:</strong> ${sanitize(r.risk_differences)}
      </p>` : ''}
      ${r.long_term_impact ? `<p style="font-size: var(--fs-sm); color: var(--text-secondary); margin-bottom: var(--sp-3);">
        <strong>Long-term Impact:</strong> ${sanitize(r.long_term_impact)}
      </p>` : ''}
      ${r.trade_offs ? `<div style="margin-bottom: var(--sp-3);">
        <h4 style="font-size: var(--fs-sm); margin-bottom: var(--sp-2);">⚖️ Trade-offs</h4>
        ${r.trade_offs.map(t => `
          <div style="display: flex; gap: var(--sp-2); font-size: var(--fs-sm); margin-bottom: var(--sp-2);">
            <span class="badge badge--purple">${sanitize(t.choosing || '')}</span>
            <span style="color: var(--accent-green);">+${sanitize(t.gaining || '')}</span>
            <span style="color: var(--accent-pink);">-${sanitize(t.losing || '')}</span>
          </div>
        `).join('')}
      </div>` : ''}
      ${r.recommendation ? `<div style="padding: var(--sp-3); background: var(--surface-info); border-radius: var(--radius-md);">
        <strong>📌 Recommendation:</strong> ${sanitize(r.recommendation)}
      </div>` : ''}
    </div>
  `;
}

function renderReportResult(r, decision) {
  return `
    <div class="animate-slide-in" id="report-content" style="padding: var(--sp-6); background: var(--bg-card); border-radius: var(--radius-md); border: 1px solid var(--border-secondary);">
      <h1 style="font-size: var(--fs-2xl); margin-bottom: var(--sp-2);">📋 Decision Report: ${sanitize(decision.title)}</h1>
      <p style="font-size: var(--fs-xs); color: var(--text-tertiary); margin-bottom: var(--sp-6);">Generated by LifeMap AI · ${new Date().toLocaleDateString()}</p>

      ${r.executive_summary ? `
        <h2 style="font-size: var(--fs-lg); margin-bottom: var(--sp-2);">Executive Summary</h2>
        <p style="font-size: var(--fs-sm); color: var(--text-secondary); margin-bottom: var(--sp-4);">${sanitize(r.executive_summary)}</p>
      ` : ''}

      ${r.key_insights ? `
        <h2 style="font-size: var(--fs-lg); margin-bottom: var(--sp-2);">Key Insights</h2>
        <div style="margin-bottom: var(--sp-4);">
          ${r.key_insights.map(i => `<div class="insight" style="padding: var(--sp-2) var(--sp-3); margin-bottom: var(--sp-2); border-left: 3px solid var(--accent-cyan); background: var(--surface-info); border-radius: var(--radius-sm); font-size: var(--fs-sm);">💡 ${sanitize(i)}</div>`).join('')}
        </div>
      ` : ''}

      ${r.risk_assessment ? `
        <h2 style="font-size: var(--fs-lg); margin-bottom: var(--sp-2);">Risk Assessment</h2>
        <p style="font-size: var(--fs-sm); color: var(--text-secondary); margin-bottom: var(--sp-4);">${sanitize(r.risk_assessment)}</p>
      ` : ''}

      ${r.recommended_action ? `
        <h2 style="font-size: var(--fs-lg); margin-bottom: var(--sp-2);">Recommended Action</h2>
        <div style="padding: var(--sp-3); background: var(--surface-success); border-radius: var(--radius-md); font-size: var(--fs-sm); margin-bottom: var(--sp-4);">✅ ${sanitize(r.recommended_action)}</div>
      ` : ''}

      ${r.next_steps ? `
        <h2 style="font-size: var(--fs-lg); margin-bottom: var(--sp-2);">Next Steps</h2>
        <div style="margin-bottom: var(--sp-4);">
          ${r.next_steps.map((s, i) => `<div class="step" style="padding: var(--sp-2) var(--sp-3); margin-bottom: var(--sp-2); border-left: 3px solid var(--accent-green); background: var(--surface-success); border-radius: var(--radius-sm); font-size: var(--fs-sm);"><strong>${i + 1}.</strong> ${sanitize(s)}</div>`).join('')}
        </div>
      ` : ''}

      ${r.timeline ? `
        <p style="font-size: var(--fs-sm); color: var(--text-tertiary);">⏰ Timeline: ${sanitize(r.timeline)}</p>
      ` : ''}
    </div>
  `;
}

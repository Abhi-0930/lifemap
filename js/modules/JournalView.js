// ============================================
// LifeMap — Journal View (Phase 1 Basic)
// ============================================

import { db } from '../core/db.js';
import { store } from '../core/store.js';
import { generateId, formatDate, sanitize } from '../core/utils.js';

export async function renderJournal(container) {
    const journals = await db.getAllJournals() || [];
    const decisions = store.getDecisions();

    const moods = [
        { emoji: '😊', label: 'Happy', value: 'happy' },
        { emoji: '😐', label: 'Neutral', value: 'neutral' },
        { emoji: '😰', label: 'Anxious', value: 'anxious' },
        { emoji: '💪', label: 'Confident', value: 'confident' },
        { emoji: '😔', label: 'Uncertain', value: 'uncertain' },
        { emoji: '🔥', label: 'Motivated', value: 'motivated' }
    ];

    container.innerHTML = `
    <div class="page-container">
      <div class="page-header flex justify-between items-center">
        <div>
          <h1 class="page-header__title">Reflection Journal</h1>
          <p class="page-header__subtitle">Track your thoughts and emotional patterns</p>
        </div>
        <button class="btn btn--primary" onclick="window.__toggleJournalForm()">+ New Entry</button>
      </div>

      <!-- New Entry Form (hidden by default) -->
      <div id="journal-form" class="card" style="margin-bottom: var(--sp-6); display: none;">
        <h3 style="margin-bottom: var(--sp-4);">✍️ New Journal Entry</h3>

        <div class="form-group" style="margin-bottom: var(--sp-4);">
          <label class="form-label">How are you feeling?</label>
          <div style="display: flex; gap: var(--sp-3); flex-wrap: wrap;" id="mood-selector">
            ${moods.map(m => `
              <button class="btn btn--secondary mood-btn" data-mood="${m.value}" onclick="window.__selectMood('${m.value}', this)">
                <span style="font-size: var(--fs-lg);">${m.emoji}</span>
                ${m.label}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="form-group" style="margin-bottom: var(--sp-4);">
          <label class="form-label">Your Thoughts</label>
          <textarea class="form-input" id="journal-text" rows="5"
            placeholder="Write about your decision-making process, feelings, or reflections..."></textarea>
        </div>

        <div class="form-group" style="margin-bottom: var(--sp-6);">
          <label class="form-label">Link to Decision (optional)</label>
          <select class="form-input" id="journal-decision-link">
            <option value="">— No link —</option>
            ${decisions.map(d => `<option value="${d.decisionId}">${d.title || 'Untitled'}</option>`).join('')}
          </select>
        </div>

        <div style="display: flex; gap: var(--sp-3); justify-content: flex-end;">
          <button class="btn btn--secondary" onclick="window.__toggleJournalForm()">Cancel</button>
          <button class="btn btn--primary" onclick="window.__saveJournal()">Save Entry</button>
        </div>
      </div>

      <!-- Journal Entries -->
      <div id="journal-list">
        ${journals.length === 0 ? renderJournalEmpty() : renderJournalEntries(journals.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)))}
      </div>
    </div>
  `;

    // Global handlers
    let selectedMood = '';
    window.__toggleJournalForm = () => {
        const form = document.getElementById('journal-form');
        if (form) form.style.display = form.style.display === 'none' ? 'block' : 'none';
    };

    window.__selectMood = (mood, btn) => {
        selectedMood = mood;
        document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('btn--primary'));
        btn.classList.remove('btn--secondary');
        btn.classList.add('btn--primary');
    };

    window.__saveJournal = async () => {
        const text = document.getElementById('journal-text')?.value?.trim();
        if (!text) return;

        const entry = {
            id: generateId(),
            text,
            mood: selectedMood || 'neutral',
            decisionId: document.getElementById('journal-decision-link')?.value || '',
            createdAt: new Date().toISOString()
        };

        await db.addJournal(entry);
        renderJournal(container);
    };

    window.__deleteJournal = async (id) => {
        await db.deleteJournal(id);
        renderJournal(container);
    };
}

function renderJournalEmpty() {
    return `
    <div class="card">
      <div class="empty-state">
        <div class="empty-state__icon">📔</div>
        <h3 class="empty-state__title">Your journal is empty</h3>
        <p class="empty-state__text">Start writing reflections to track your emotional patterns and decision-making journey.</p>
      </div>
    </div>
  `;
}

function renderJournalEntries(journals) {
    const moodEmojis = { happy: '😊', neutral: '😐', anxious: '😰', confident: '💪', uncertain: '😔', motivated: '🔥' };

    return `
    <div class="stagger-children" style="display: flex; flex-direction: column; gap: var(--sp-4);">
      ${journals.map(j => `
        <div class="card">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: var(--sp-3);">
            <div style="display: flex; align-items: center; gap: var(--sp-3);">
              <span style="font-size: var(--fs-2xl);">${moodEmojis[j.mood] || '😐'}</span>
              <div>
                <div style="font-weight: var(--fw-semibold); text-transform: capitalize;">${j.mood}</div>
                <div style="font-size: var(--fs-xs); color: var(--text-tertiary);">${formatDate(j.createdAt, 'long')}</div>
              </div>
            </div>
            <button class="btn btn--ghost btn--sm" onclick="__deleteJournal('${j.id}')" title="Delete">🗑️</button>
          </div>
          <p style="line-height: var(--lh-relaxed); white-space: pre-wrap;">${sanitize(j.text)}</p>
          ${j.decisionId ? `<div style="margin-top: var(--sp-3);"><span class="badge badge--cyan">🔗 Linked Decision</span></div>` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

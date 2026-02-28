// ============================================
// LifeMap — App Bootstrapper
// ============================================

import { router } from './router.js';
import { theme } from './theme.js';
import { renderDashboard } from '../modules/DashboardView.js';
import { renderDecisionBuilder } from '../modules/DecisionBuilder.js';
import { renderSimulator } from '../modules/ScenarioSimulator.js';
import { renderJournal } from '../modules/JournalView.js';
import { renderAIPanel } from '../modules/AIInsights.js';

class App {
    constructor() {
        this.init();
    }

    init() {
        // Init theme
        theme.init();
        this.setupThemeToggle();

        // Register routes
        router
            .register('/dashboard', renderDashboard)
            .register('/decision', renderDecisionBuilder)
            .register('/simulator', renderSimulator)
            .register('/journal', renderJournal)
            .register('/ai', renderAIPanel);

        // Init router
        router.init('app');

        // Mobile sidebar
        this.setupMobileSidebar();

        // Toast container
        this.ensureToastContainer();

        // Keyboard shortcuts
        this.setupKeyboard();

        // Adaptive UI based on mood / decisions
        this.setupAdaptiveUI();

        console.log('%c🧭 LifeMap Initialized', 'color: #00e5ff; font-size: 14px; font-weight: bold;');
    }

    setupThemeToggle() {
        const updateIcon = (isDark) => {
            document.querySelectorAll('.theme-icon').forEach(el => {
                el.textContent = isDark ? '☀️' : '🌙';
            });
            // Adaptive UI: reflect theme state on toggle badge
            const badge = document.getElementById('theme-badge');
            if (badge) badge.textContent = isDark ? 'Dark' : 'Light';
        };

        document.getElementById('theme-toggle')?.addEventListener('click', () => {
            theme.toggle();
            updateIcon(theme.isDark);
            router.resolve(); // Re-render so charts pick up new colors
        });

        document.getElementById('theme-toggle-mobile')?.addEventListener('click', () => {
            theme.toggle();
            updateIcon(theme.isDark);
            router.resolve();
        });

        theme.onChange((t) => updateIcon(t === 'dark'));
        updateIcon(theme.isDark);
    }

    setupMobileSidebar() {
        const hamburger = document.getElementById('hamburger-btn');
        const sidebar = document.querySelector('.sidebar');
        const overlay = document.querySelector('.sidebar-overlay');

        hamburger?.addEventListener('click', () => {
            sidebar?.classList.toggle('open');
            overlay?.classList.toggle('visible');
        });

        overlay?.addEventListener('click', () => {
            sidebar?.classList.remove('open');
            overlay?.classList.remove('visible');
        });

        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                if (window.innerWidth <= 768) {
                    sidebar?.classList.remove('open');
                    overlay?.classList.remove('visible');
                }
            });
        });
    }

    ensureToastContainer() {
        if (!document.querySelector('.toast-container')) {
            const tc = document.createElement('div');
            tc.className = 'toast-container';
            document.body.appendChild(tc);
        }
    }

    setupKeyboard() {
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal.visible, .modal-backdrop.visible').forEach(el => {
                    el.classList.remove('visible');
                });
            }
            // Quick nav shortcuts: Alt+1..5
            if (e.altKey) {
                const routes = ['/dashboard', '/decision', '/simulator', '/journal', '/ai'];
                const idx = parseInt(e.key) - 1;
                if (idx >= 0 && idx < routes.length) {
                    e.preventDefault();
                    router.navigate(routes[idx]);
                }
            }
        });
    }

    setupAdaptiveUI() {
        // Watch for high-stress patterns in decisions and shift UI color temperature
        const decisions = JSON.parse(localStorage.getItem('lifemap_decisions') || '[]');
        if (!decisions.length) return;

        const avgRisk = decisions.reduce((sum, d) => {
            const r = (d.options || []).reduce((s, o) => s + (o.risk || 0), 0) / (d.options?.length || 1);
            return sum + r;
        }, 0) / decisions.length;

        const root = document.documentElement;
        if (avgRisk > 65) {
            // High stress: warm tint overlay signal
            root.style.setProperty('--accent-cyan', theme.isDark ? '#ff9057' : '#e55a00');
        } else if (avgRisk < 30) {
            // Low stress: cooler, calmer cyan
            root.style.setProperty('--accent-cyan', theme.isDark ? '#00e5ff' : '#0096c7');
        }
    }
}

// Boot
document.addEventListener('DOMContentLoaded', () => {
    new App();
});

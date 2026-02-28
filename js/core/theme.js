// ============================================
// LifeMap — Theme Manager
// ============================================

class ThemeManager {
    constructor() {
        this.storageKey = 'lifemap_theme';
        this.theme = this.load();
        this.listeners = [];
    }

    load() {
        const saved = localStorage.getItem(this.storageKey);
        if (saved) return saved;

        // System preference
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
            return 'light';
        }
        return 'dark';
    }

    init() {
        this.apply(this.theme);

        // Listen for system changes
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (!localStorage.getItem(this.storageKey)) {
                this.apply(e.matches ? 'dark' : 'light');
            }
        });
    }

    apply(theme) {
        this.theme = theme;
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem(this.storageKey, theme);
        this.listeners.forEach(fn => fn(theme));
    }

    toggle() {
        this.apply(this.theme === 'dark' ? 'light' : 'dark');
    }

    get isDark() {
        return this.theme === 'dark';
    }

    onChange(fn) {
        this.listeners.push(fn);
    }
}

export const theme = new ThemeManager();

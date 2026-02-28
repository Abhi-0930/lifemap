// ============================================
// LifeMap — LocalStorage Store
// ============================================

class Store {
    constructor(namespace = 'lifemap') {
        this.namespace = namespace;
    }

    _key(key) {
        return `${this.namespace}_${key}`;
    }

    get(key, fallback = null) {
        try {
            const raw = localStorage.getItem(this._key(key));
            return raw ? JSON.parse(raw) : fallback;
        } catch {
            return fallback;
        }
    }

    set(key, value) {
        try {
            localStorage.setItem(this._key(key), JSON.stringify(value));
            return true;
        } catch (e) {
            console.error('Store.set error:', e);
            return false;
        }
    }

    delete(key) {
        localStorage.removeItem(this._key(key));
    }

    // ── Decision-specific helpers ──

    getDecisions() {
        return this.get('decisions', []);
    }

    saveDecision(decision) {
        const decisions = this.getDecisions();
        const index = decisions.findIndex(d => d.decisionId === decision.decisionId);
        if (index >= 0) {
            decisions[index] = { ...decisions[index], ...decision, updatedAt: new Date().toISOString() };
        } else {
            decision.createdAt = new Date().toISOString();
            decisions.unshift(decision);
        }
        this.set('decisions', decisions);
        return decision;
    }

    getDecision(id) {
        return this.getDecisions().find(d => d.decisionId === id) || null;
    }

    deleteDecision(id) {
        const decisions = this.getDecisions().filter(d => d.decisionId !== id);
        this.set('decisions', decisions);
    }

    getSettings() {
        return this.get('settings', {});
    }

    setSetting(key, value) {
        const settings = this.getSettings();
        settings[key] = value;
        this.set('settings', settings);
    }
}

export const store = new Store();

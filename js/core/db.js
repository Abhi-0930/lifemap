// ============================================
// LifeMap — IndexedDB Database
// ============================================

const DB_NAME = 'lifemapDB';
const DB_VERSION = 1;

class Database {
    constructor() {
        this.db = null;
        this.ready = this.init();
    }

    init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (e) => {
                const db = e.target.result;

                if (!db.objectStoreNames.contains('journals')) {
                    const journalStore = db.createObjectStore('journals', { keyPath: 'id' });
                    journalStore.createIndex('createdAt', 'createdAt', { unique: false });
                    journalStore.createIndex('decisionId', 'decisionId', { unique: false });
                    journalStore.createIndex('mood', 'mood', { unique: false });
                }

                if (!db.objectStoreNames.contains('history')) {
                    const historyStore = db.createObjectStore('history', { keyPath: 'id' });
                    historyStore.createIndex('timestamp', 'timestamp', { unique: false });
                    historyStore.createIndex('type', 'type', { unique: false });
                }
            };

            request.onsuccess = (e) => {
                this.db = e.target.result;
                resolve(this.db);
            };

            request.onerror = (e) => {
                console.error('IndexedDB error:', e.target.error);
                reject(e.target.error);
            };
        });
    }

    async _tx(storeName, mode = 'readonly') {
        await this.ready;
        return this.db.transaction(storeName, mode).objectStore(storeName);
    }

    _request(store, method, ...args) {
        return new Promise((resolve, reject) => {
            const req = store[method](...args);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }

    // ── Journal Methods ──

    async addJournal(entry) {
        const store = await this._tx('journals', 'readwrite');
        return this._request(store, 'put', entry);
    }

    async getJournal(id) {
        const store = await this._tx('journals');
        return this._request(store, 'get', id);
    }

    async getAllJournals() {
        const store = await this._tx('journals');
        return this._request(store, 'getAll');
    }

    async deleteJournal(id) {
        const store = await this._tx('journals', 'readwrite');
        return this._request(store, 'delete', id);
    }

    async getJournalsByDecision(decisionId) {
        const store = await this._tx('journals');
        const index = store.index('decisionId');
        return this._request(index, 'getAll', decisionId);
    }

    // ── History Methods ──

    async addHistory(entry) {
        const store = await this._tx('history', 'readwrite');
        return this._request(store, 'put', entry);
    }

    async getAllHistory() {
        const store = await this._tx('history');
        return this._request(store, 'getAll');
    }

    async clearHistory() {
        const store = await this._tx('history', 'readwrite');
        return this._request(store, 'clear');
    }
}

export const db = new Database();

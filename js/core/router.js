// ============================================
// LifeMap — SPA Router
// ============================================

class Router {
    constructor() {
        this.routes = {};
        this.currentRoute = null;
        this.container = null;
        this.onNavigate = null;
    }

    init(containerId = 'app') {
        this.container = document.getElementById(containerId);

        window.addEventListener('hashchange', () => this.resolve());
        window.addEventListener('load', () => {
            if (!window.location.hash) {
                window.location.hash = '#/dashboard';
            } else {
                this.resolve();
            }
        });
    }

    register(path, handler) {
        this.routes[path] = handler;
        return this;
    }

    resolve() {
        const hash = window.location.hash || '#/dashboard';
        const path = hash.replace('#', '');
        const route = this.routes[path];

        if (!route) {
            console.warn(`Route not found: ${path}`);
            window.location.hash = '#/dashboard';
            return;
        }

        // Update active nav
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === hash);
        });

        // Transition out
        if (this.container) {
            this.container.style.opacity = '0';
            this.container.style.transform = 'translateY(10px)';

            setTimeout(() => {
                this.currentRoute = path;
                route(this.container);

                // Transition in
                requestAnimationFrame(() => {
                    this.container.style.opacity = '1';
                    this.container.style.transform = 'translateY(0)';
                });

                if (this.onNavigate) this.onNavigate(path);
            }, 150);
        }
    }

    navigate(path) {
        window.location.hash = '#' + path;
    }

    getCurrentPath() {
        return (window.location.hash || '#/dashboard').replace('#', '');
    }
}

export const router = new Router();

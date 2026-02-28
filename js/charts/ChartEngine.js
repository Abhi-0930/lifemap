// ============================================
// LifeMap — Base Chart Engine (Canvas)
// ============================================

export class ChartEngine {
    constructor(canvas, options = {}) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.options = {
            padding: { top: 40, right: 30, bottom: 50, left: 60 },
            animationDuration: 800,
            fontFamily: "'Inter', sans-serif",
            gridLines: true,
            gridColor: 'rgba(148, 163, 184, 0.08)',
            ...options
        };
        this.animationProgress = 0;
        this.animationId = null;
        this.tooltip = null;
        this.dpr = window.devicePixelRatio || 1;
        this.resize();
        this._setupResize();
    }

    resize() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.width = rect.width;
        this.height = rect.height;
        this.canvas.width = this.width * this.dpr;
        this.canvas.height = this.height * this.dpr;
        this.canvas.style.width = this.width + 'px';
        this.canvas.style.height = this.height + 'px';
        this.ctx.scale(this.dpr, this.dpr);
    }

    _setupResize() {
        const ro = new ResizeObserver(() => {
            this.resize();
            this.draw(1);
        });
        ro.observe(this.canvas.parentElement);
    }

    get plotArea() {
        const p = this.options.padding;
        return {
            x: p.left,
            y: p.top,
            width: this.width - p.left - p.right,
            height: this.height - p.top - p.bottom
        };
    }

    getThemeColors() {
        const style = getComputedStyle(document.documentElement);
        return {
            text: style.getPropertyValue('--text-secondary').trim() || '#94a3b8',
            textPrimary: style.getPropertyValue('--text-primary').trim() || '#f1f5f9',
            grid: style.getPropertyValue('--border-secondary').trim() || 'rgba(148,163,184,0.06)',
            cyan: style.getPropertyValue('--accent-cyan').trim() || '#00e5ff',
            purple: style.getPropertyValue('--accent-purple').trim() || '#b388ff',
            pink: style.getPropertyValue('--accent-pink').trim() || '#ff4081',
            green: style.getPropertyValue('--accent-green').trim() || '#69f0ae',
            orange: style.getPropertyValue('--accent-orange').trim() || '#ffab40',
            bg: style.getPropertyValue('--bg-secondary').trim() || '#111827',
        };
    }

    get seriesColors() {
        const c = this.getThemeColors();
        return [c.cyan, c.purple, c.pink, c.green, c.orange];
    }

    clear() {
        this.ctx.clearRect(0, 0, this.width, this.height);
    }

    drawGrid(xLabels, yMin, yMax, ySteps = 5) {
        const { ctx } = this;
        const area = this.plotArea;
        const colors = this.getThemeColors();

        ctx.strokeStyle = this.options.gridColor;
        ctx.lineWidth = 1;

        // Horizontal grid
        for (let i = 0; i <= ySteps; i++) {
            const y = area.y + (area.height / ySteps) * i;
            ctx.beginPath();
            ctx.moveTo(area.x, y);
            ctx.lineTo(area.x + area.width, y);
            ctx.stroke();

            // Y labels
            const val = yMax - ((yMax - yMin) / ySteps) * i;
            ctx.fillStyle = colors.text;
            ctx.font = `11px ${this.options.fontFamily}`;
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.formatValue(val), area.x - 10, y);
        }

        // X labels
        if (xLabels && xLabels.length) {
            ctx.fillStyle = colors.text;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            xLabels.forEach((label, i) => {
                const x = area.x + (area.width / (xLabels.length - 1 || 1)) * i;
                ctx.fillText(label, x, area.y + area.height + 12);
            });
        }
    }

    formatValue(val) {
        if (Math.abs(val) >= 1e6) return (val / 1e6).toFixed(1) + 'M';
        if (Math.abs(val) >= 1e3) return (val / 1e3).toFixed(1) + 'K';
        return Math.round(val).toString();
    }

    animate(drawFn) {
        if (this.animationId) cancelAnimationFrame(this.animationId);
        const start = performance.now();
        const duration = this.options.animationDuration;

        const frame = (now) => {
            const elapsed = now - start;
            this.animationProgress = Math.min(elapsed / duration, 1);
            // Ease out cubic
            const eased = 1 - Math.pow(1 - this.animationProgress, 3);
            this.clear();
            drawFn(eased);
            if (this.animationProgress < 1) {
                this.animationId = requestAnimationFrame(frame);
            }
        };
        this.animationId = requestAnimationFrame(frame);
    }

    draw(progress = 1) {
        // Override in subclass
    }

    createGradient(color, startY, endY, alphaStart = 0.3, alphaEnd = 0) {
        const { ctx } = this;
        const gradient = ctx.createLinearGradient(0, startY, 0, endY);
        gradient.addColorStop(0, this.hexToRgba(color, alphaStart));
        gradient.addColorStop(1, this.hexToRgba(color, alphaEnd));
        return gradient;
    }

    hexToRgba(hex, alpha) {
        if (hex.startsWith('rgba') || hex.startsWith('rgb')) {
            return hex.replace(/[\d.]+\)$/, alpha + ')');
        }
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    destroy() {
        if (this.animationId) cancelAnimationFrame(this.animationId);
    }
}

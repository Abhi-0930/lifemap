// ============================================
// LifeMap — Heatmap Chart
// ============================================

import { ChartEngine } from './ChartEngine.js';

export class HeatmapChart extends ChartEngine {
    constructor(canvas, options = {}) {
        super(canvas, {
            padding: { top: 30, right: 20, bottom: 40, left: 80 },
            ...options
        });
        this.data = null;
    }

    setData(data) {
        // data = { xLabels: [], yLabels: [], values: [[row][col]] (0-100) }
        this.data = data;
        this.animate((p) => this.draw(p));
    }

    draw(progress = 1) {
        if (!this.data) return;
        const { ctx } = this;
        const area = this.plotArea;
        const { xLabels, yLabels, values } = this.data;
        const themeColors = this.getThemeColors();

        const rows = yLabels.length;
        const cols = xLabels.length;
        const cellW = area.width / cols;
        const cellH = area.height / rows;
        const gap = 3;

        // Y labels
        ctx.fillStyle = themeColors.text;
        ctx.font = `11px ${this.options.fontFamily}`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        yLabels.forEach((label, i) => {
            ctx.fillText(label, area.x - 10, area.y + cellH * i + cellH / 2);
        });

        // X labels
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        xLabels.forEach((label, i) => {
            ctx.fillText(label, area.x + cellW * i + cellW / 2, area.y + area.height + 8);
        });

        // Cells
        values.forEach((row, ri) => {
            row.forEach((val, ci) => {
                const animatedVal = val * progress;
                const color = this.getHeatColor(animatedVal);
                const x = area.x + cellW * ci + gap / 2;
                const y = area.y + cellH * ri + gap / 2;
                const w = cellW - gap;
                const h = cellH - gap;
                const r = Math.min(4, w / 4, h / 4);

                ctx.beginPath();
                ctx.moveTo(x + r, y);
                ctx.lineTo(x + w - r, y);
                ctx.quadraticCurveTo(x + w, y, x + w, y + r);
                ctx.lineTo(x + w, y + h - r);
                ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
                ctx.lineTo(x + r, y + h);
                ctx.quadraticCurveTo(x, y + h, x, y + h - r);
                ctx.lineTo(x, y + r);
                ctx.quadraticCurveTo(x, y, x + r, y);
                ctx.closePath();
                ctx.fillStyle = color;
                ctx.fill();

                // Value text
                if (progress >= 1 && w > 30 && h > 20) {
                    ctx.fillStyle = val > 60 ? '#fff' : themeColors.text;
                    ctx.font = `bold 11px ${this.options.fontFamily}`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(Math.round(val), x + w / 2, y + h / 2);
                }
            });
        });
    }

    getHeatColor(value) {
        // 0 = green, 50 = yellow, 100 = red
        const v = value / 100;
        if (v <= 0.5) {
            const t = v * 2;
            const r = Math.round(105 + (255 - 105) * t);
            const g = Math.round(240 + (171 - 240) * t);
            const b = Math.round(174 + (64 - 174) * t);
            return `rgba(${r}, ${g}, ${b}, 0.8)`;
        }
        const t = (v - 0.5) * 2;
        const r = Math.round(255);
        const g = Math.round(171 + (64 - 171) * t);
        const b = Math.round(64 + (129 - 64) * t);
        return `rgba(${r}, ${g}, ${b}, 0.8)`;
    }
}

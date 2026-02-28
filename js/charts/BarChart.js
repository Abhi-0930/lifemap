// ============================================
// LifeMap — Bar Chart
// ============================================

import { ChartEngine } from './ChartEngine.js';

export class BarChart extends ChartEngine {
    constructor(canvas, options = {}) {
        super(canvas, options);
        this.data = null;
    }

    setData(data) {
        // data = { labels: [], series: [{ name, values, color? }] }
        this.data = data;
        this.animate((p) => this.draw(p));
    }

    draw(progress = 1) {
        if (!this.data) return;
        const { ctx } = this;
        const area = this.plotArea;
        const { labels, series } = this.data;
        const colors = this.seriesColors;

        let yMax = 0;
        series.forEach(s => {
            s.values.forEach(v => { if (v > yMax) yMax = v; });
        });
        yMax = Math.ceil(yMax * 1.15 / 10) * 10 || 100;

        this.drawGrid(labels, 0, yMax);

        const groupWidth = area.width / labels.length;
        const barGap = 6;
        const barWidth = Math.max(8, (groupWidth - (series.length + 1) * barGap) / series.length);

        labels.forEach((label, li) => {
            series.forEach((s, si) => {
                const color = s.color || colors[si % colors.length];
                const val = s.values[li] || 0;
                const barH = (val / yMax) * area.height * progress;

                const x = area.x + groupWidth * li + barGap + (barWidth + barGap) * si
                    + (groupWidth - (barWidth * series.length + barGap * (series.length + 1))) / 2;
                const y = area.y + area.height - barH;

                // Bar gradient
                const grad = ctx.createLinearGradient(x, y, x, area.y + area.height);
                grad.addColorStop(0, color);
                grad.addColorStop(1, this.hexToRgba(color, 0.4));

                // Rounded rect
                const r = Math.min(4, barWidth / 2);
                ctx.beginPath();
                ctx.moveTo(x + r, y);
                ctx.lineTo(x + barWidth - r, y);
                ctx.quadraticCurveTo(x + barWidth, y, x + barWidth, y + r);
                ctx.lineTo(x + barWidth, area.y + area.height);
                ctx.lineTo(x, area.y + area.height);
                ctx.lineTo(x, y + r);
                ctx.quadraticCurveTo(x, y, x + r, y);
                ctx.closePath();
                ctx.fillStyle = grad;
                ctx.fill();

                // Value on top
                if (progress >= 1 && val > 0) {
                    ctx.fillStyle = this.getThemeColors().text;
                    ctx.font = `bold 10px ${this.options.fontFamily}`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'bottom';
                    ctx.fillText(this.formatValue(val), x + barWidth / 2, y - 4);
                }
            });
        });
    }
}

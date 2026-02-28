// ============================================
// LifeMap — Radar Chart
// ============================================

import { ChartEngine } from './ChartEngine.js';

export class RadarChart extends ChartEngine {
    constructor(canvas, options = {}) {
        super(canvas, {
            padding: { top: 40, right: 40, bottom: 40, left: 40 },
            ...options
        });
        this.data = null;
    }

    setData(data) {
        // data = { axes: [string], series: [{ name, values: [0-100], color? }] }
        this.data = data;
        this.animate((p) => this.draw(p));
    }

    draw(progress = 1) {
        if (!this.data) return;
        const { ctx } = this;
        const area = this.plotArea;
        const { axes, series } = this.data;
        const colors = this.seriesColors;
        const themeColors = this.getThemeColors();

        const cx = area.x + area.width / 2;
        const cy = area.y + area.height / 2;
        const radius = Math.min(area.width, area.height) / 2 - 20;
        const sides = axes.length;
        const angleStep = (Math.PI * 2) / sides;
        const startAngle = -Math.PI / 2;

        // Grid rings
        const rings = 5;
        for (let r = 1; r <= rings; r++) {
            const ringRadius = (radius / rings) * r;
            ctx.beginPath();
            for (let i = 0; i <= sides; i++) {
                const angle = startAngle + i * angleStep;
                const x = cx + Math.cos(angle) * ringRadius;
                const y = cy + Math.sin(angle) * ringRadius;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.strokeStyle = this.options.gridColor;
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        // Axis lines & labels
        axes.forEach((label, i) => {
            const angle = startAngle + i * angleStep;
            const x = cx + Math.cos(angle) * radius;
            const y = cy + Math.sin(angle) * radius;

            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(x, y);
            ctx.strokeStyle = this.options.gridColor;
            ctx.lineWidth = 1;
            ctx.stroke();

            // Label
            const labelDist = radius + 18;
            const lx = cx + Math.cos(angle) * labelDist;
            const ly = cy + Math.sin(angle) * labelDist;
            ctx.fillStyle = themeColors.text;
            ctx.font = `11px ${this.options.fontFamily}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // Adjust alignment near edges
            if (Math.abs(Math.cos(angle)) > 0.5) {
                ctx.textAlign = Math.cos(angle) > 0 ? 'left' : 'right';
            }
            ctx.fillText(label, lx, ly);
        });

        // Data polygons
        series.forEach((s, si) => {
            const color = s.color || colors[si % colors.length];
            const values = s.values.map(v => (v / 100) * radius * progress);

            ctx.beginPath();
            values.forEach((v, i) => {
                const angle = startAngle + i * angleStep;
                const x = cx + Math.cos(angle) * v;
                const y = cy + Math.sin(angle) * v;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            });
            ctx.closePath();

            ctx.fillStyle = this.hexToRgba(color, 0.15);
            ctx.fill();

            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.stroke();

            // Dots
            if (progress >= 1) {
                values.forEach((v, i) => {
                    const angle = startAngle + i * angleStep;
                    const x = cx + Math.cos(angle) * v;
                    const y = cy + Math.sin(angle) * v;
                    ctx.beginPath();
                    ctx.arc(x, y, 4, 0, Math.PI * 2);
                    ctx.fillStyle = color;
                    ctx.fill();
                });
            }
        });
    }
}

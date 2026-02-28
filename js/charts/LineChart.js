// ============================================
// LifeMap — Line Chart
// ============================================

import { ChartEngine } from './ChartEngine.js';

export class LineChart extends ChartEngine {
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

        // Compute Y range
        let yMin = Infinity, yMax = -Infinity;
        series.forEach(s => {
            s.values.forEach(v => {
                if (v < yMin) yMin = v;
                if (v > yMax) yMax = v;
            });
        });
        // Add some padding
        const yPad = (yMax - yMin) * 0.1 || 10;
        yMin = Math.floor((yMin - yPad) / 10) * 10;
        yMax = Math.ceil((yMax + yPad) / 10) * 10;
        if (yMin === yMax) { yMin -= 10; yMax += 10; }

        this.drawGrid(labels, yMin, yMax);

        // Draw each series
        series.forEach((s, si) => {
            const color = s.color || colors[si % colors.length];
            const points = s.values.map((v, i) => ({
                x: area.x + (area.width / (labels.length - 1 || 1)) * i,
                y: area.y + area.height - ((v - yMin) / (yMax - yMin)) * area.height
            }));

            // Animate — reveal left to right
            const visibleCount = Math.floor(points.length * progress);
            const partial = (points.length * progress) - visibleCount;
            const drawPoints = points.slice(0, visibleCount + 1).map((p, i) => {
                if (i === visibleCount && i < points.length) {
                    const prev = points[Math.max(0, i - 1)];
                    return {
                        x: prev.x + (p.x - prev.x) * partial,
                        y: prev.y + (p.y - prev.y) * partial
                    };
                }
                return p;
            });

            if (drawPoints.length < 2) return;

            // Gradient fill
            ctx.beginPath();
            ctx.moveTo(drawPoints[0].x, drawPoints[0].y);
            for (let i = 1; i < drawPoints.length; i++) {
                const prev = drawPoints[i - 1];
                const curr = drawPoints[i];
                const cx = (prev.x + curr.x) / 2;
                ctx.bezierCurveTo(cx, prev.y, cx, curr.y, curr.x, curr.y);
            }
            ctx.lineTo(drawPoints[drawPoints.length - 1].x, area.y + area.height);
            ctx.lineTo(drawPoints[0].x, area.y + area.height);
            ctx.closePath();
            ctx.fillStyle = this.createGradient(color, area.y, area.y + area.height, 0.2, 0);
            ctx.fill();

            // Line
            ctx.beginPath();
            ctx.moveTo(drawPoints[0].x, drawPoints[0].y);
            for (let i = 1; i < drawPoints.length; i++) {
                const prev = drawPoints[i - 1];
                const curr = drawPoints[i];
                const cx = (prev.x + curr.x) / 2;
                ctx.bezierCurveTo(cx, prev.y, cx, curr.y, curr.x, curr.y);
            }
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Dots
            if (progress >= 1) {
                drawPoints.forEach((p, i) => {
                    if (i >= points.length) return;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
                    ctx.fillStyle = color;
                    ctx.fill();
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
                    ctx.fillStyle = this.getThemeColors().bg;
                    ctx.fill();
                });
            }
        });
    }
}

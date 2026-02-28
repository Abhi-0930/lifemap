// ============================================
// LifeMap — Radial Risk Meter
// ============================================

import { ChartEngine } from '../charts/ChartEngine.js';

export class RiskMeter extends ChartEngine {
    constructor(canvas, options = {}) {
        super(canvas, {
            padding: { top: 20, right: 20, bottom: 20, left: 20 },
            animationDuration: 1500,
            ...options
        });
        this.data = null;
    }

    setData(data) {
        // data = { risks: [{ label, value: 0-100, icon? }] }
        this.data = data;
        this.animate((p) => this.draw(p));
    }

    draw(progress = 1) {
        if (!this.data) return;
        const { ctx } = this;
        const area = this.plotArea;
        const colors = this.getThemeColors();
        const { risks } = this.data;

        const cx = area.x + area.width / 2;
        const cy = area.y + area.height / 2;
        const maxRadius = Math.min(area.width, area.height) / 2 - 10;

        const ringsCount = risks.length;
        const ringWidth = Math.min(maxRadius / ringsCount - 4, 22);

        risks.forEach((risk, i) => {
            const radius = maxRadius - (ringWidth + 6) * i;
            const value = risk.value * progress;
            const startAngle = -Math.PI / 2;
            const endAngle = startAngle + (Math.PI * 2) * (value / 100);

            // Background ring
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.strokeStyle = this.hexToRgba(colors.text, 0.06);
            ctx.lineWidth = ringWidth;
            ctx.lineCap = 'round';
            ctx.stroke();

            // Value ring with gradient color
            const color = this._getRiskColor(risk.value);
            const gradient = ctx.createConicGradient(startAngle, cx, cy);
            gradient.addColorStop(0, this.hexToRgba(color, 0.6));
            gradient.addColorStop(value / 100 * 0.8, color);
            gradient.addColorStop(1, this.hexToRgba(color, 0.2));

            ctx.beginPath();
            ctx.arc(cx, cy, radius, startAngle, endAngle);
            ctx.strokeStyle = color;
            ctx.lineWidth = ringWidth;
            ctx.lineCap = 'round';
            ctx.stroke();

            // Glow effect
            ctx.shadowColor = color;
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(cx, cy, radius, endAngle - 0.1, endAngle);
            ctx.strokeStyle = color;
            ctx.lineWidth = ringWidth * 0.6;
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Label — to the right
            if (progress >= 0.8) {
                const labelAlpha = Math.min((progress - 0.8) / 0.2, 1);
                const labelAngle = endAngle;
                const labelRadius = radius;
                const dotX = cx + Math.cos(labelAngle) * labelRadius;
                const dotY = cy + Math.sin(labelAngle) * labelRadius;

                // Bright dot at end
                ctx.beginPath();
                ctx.arc(dotX, dotY, ringWidth / 2 + 2, 0, Math.PI * 2);
                ctx.fillStyle = this.hexToRgba(color, 0.3 * labelAlpha);
                ctx.fill();

                // Label text
                const rightX = area.x + area.width + 10;
                const labelY = area.y + 18 + i * 28;

                ctx.globalAlpha = labelAlpha;
                ctx.fillStyle = color;
                ctx.font = `bold 11px ${this.options.fontFamily}`;
                ctx.textAlign = 'right';
                ctx.fillText(`${Math.round(value)}%`, area.x + area.width - 5, labelY);

                ctx.fillStyle = colors.text;
                ctx.font = `11px ${this.options.fontFamily}`;
                ctx.textAlign = 'left';
                ctx.fillText(risk.label, area.x + 5, labelY);
                ctx.globalAlpha = 1;
            }
        });

        // Center label
        if (progress >= 0.9) {
            const avg = risks.reduce((s, r) => s + r.value, 0) / risks.length;
            const avgColor = this._getRiskColor(avg);

            ctx.fillStyle = avgColor;
            ctx.font = `bold 24px ${this.options.fontFamily}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(Math.round(avg * progress), cx, cy - 6);

            ctx.fillStyle = colors.text;
            ctx.font = `10px ${this.options.fontFamily}`;
            ctx.fillText('AVG RISK', cx, cy + 14);
        }
    }

    _getRiskColor(value) {
        if (value <= 33) return this.getThemeColors().green;
        if (value <= 66) return this.getThemeColors().orange;
        return this.getThemeColors().pink;
    }
}

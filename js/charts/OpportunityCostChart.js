// ============================================
// LifeMap — Opportunity Cost Visualizer
// ============================================

import { ChartEngine } from '../charts/ChartEngine.js';

export class OpportunityCostChart extends ChartEngine {
    constructor(canvas, options = {}) {
        super(canvas, {
            padding: { top: 50, right: 30, bottom: 60, left: 70 },
            animationDuration: 1200,
            ...options
        });
        this.data = null;
        this.hoverIndex = -1;
        this._setupHover();
    }

    setData(data) {
        // data = { options: [{ name, gains: [year0..yearN], sacrifices: [year0..yearN] }] }
        this.data = data;
        this.animate((p) => this.draw(p));
    }

    draw(progress = 1) {
        if (!this.data) return;
        const { ctx } = this;
        const area = this.plotArea;
        const { options } = this.data;
        const colors = this.getThemeColors();

        // Title
        ctx.fillStyle = colors.textPrimary;
        ctx.font = `bold 13px ${this.options.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.fillText('Gain vs Sacrifice Over Time', this.width / 2, 20);

        const totalOptions = options.length;
        const sectionWidth = area.width / totalOptions;

        options.forEach((opt, oi) => {
            const sectionX = area.x + sectionWidth * oi;
            const barAreaWidth = sectionWidth - 20;
            const midX = sectionX + sectionWidth / 2;

            // Option label
            ctx.fillStyle = colors.text;
            ctx.font = `bold 12px ${this.options.fontFamily}`;
            ctx.textAlign = 'center';
            ctx.fillText(opt.name, midX, area.y - 8);

            const years = opt.gains.length;
            const barPairWidth = barAreaWidth / years;
            const barWidth = Math.max(6, (barPairWidth - 8) / 2);

            // Find max for scale
            const allVals = [...opt.gains, ...opt.sacrifices];
            const maxVal = Math.max(...allVals, 1);

            opt.gains.forEach((gain, yi) => {
                const sacrifice = opt.sacrifices[yi] || 0;
                const x = sectionX + 10 + barPairWidth * yi;

                // Gain bar (grows up, green)
                const gainH = (gain / maxVal) * area.height * 0.45 * progress;
                const gainY = area.y + area.height / 2 - gainH;
                const gainGrad = ctx.createLinearGradient(0, gainY, 0, area.y + area.height / 2);
                gainGrad.addColorStop(0, colors.green);
                gainGrad.addColorStop(1, this.hexToRgba(colors.green, 0.3));
                this._roundedRect(x, gainY, barWidth, gainH, 3);
                ctx.fillStyle = gainGrad;
                ctx.fill();

                // Sacrifice bar (grows down, pink)
                const sacH = (sacrifice / maxVal) * area.height * 0.45 * progress;
                const sacY = area.y + area.height / 2;
                const sacGrad = ctx.createLinearGradient(0, sacY, 0, sacY + sacH);
                sacGrad.addColorStop(0, this.hexToRgba(colors.pink, 0.3));
                sacGrad.addColorStop(1, colors.pink);
                this._roundedRect(x + barWidth + 2, sacY, barWidth, sacH, 3);
                ctx.fillStyle = sacGrad;
                ctx.fill();

                // Year label
                if (progress >= 1) {
                    ctx.fillStyle = colors.text;
                    ctx.font = `10px ${this.options.fontFamily}`;
                    ctx.textAlign = 'center';
                    ctx.fillText(`Y${yi + 1}`, x + barWidth, area.y + area.height + 14);
                }
            });

            // Midline
            ctx.strokeStyle = this.hexToRgba(colors.text, 0.2);
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(sectionX + 5, area.y + area.height / 2);
            ctx.lineTo(sectionX + sectionWidth - 5, area.y + area.height / 2);
            ctx.stroke();
            ctx.setLineDash([]);
        });

        // Legend
        if (progress >= 1) {
            const legendY = area.y + area.height + 35;
            ctx.font = `11px ${this.options.fontFamily}`;
            ctx.textAlign = 'center';

            ctx.fillStyle = colors.green;
            ctx.fillRect(this.width / 2 - 70, legendY - 4, 10, 10);
            ctx.fillStyle = colors.text;
            ctx.textAlign = 'left';
            ctx.fillText('Gain', this.width / 2 - 55, legendY + 5);

            ctx.fillStyle = colors.pink;
            ctx.fillRect(this.width / 2 + 10, legendY - 4, 10, 10);
            ctx.fillStyle = colors.text;
            ctx.fillText('Sacrifice', this.width / 2 + 25, legendY + 5);
        }
    }

    _roundedRect(x, y, w, h, r) {
        const { ctx } = this;
        if (h <= 0 || w <= 0) return;
        r = Math.min(r, w / 2, h / 2);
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
    }

    _setupHover() {
        // Placeholder for future interactivity
    }
}

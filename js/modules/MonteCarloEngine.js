// ============================================
// LifeMap — Monte Carlo Simulation Engine
// ============================================

import { clamp } from '../core/utils.js';

export class MonteCarloEngine {
    constructor(options = {}) {
        this.iterations = options.iterations || 1000;
        this.confidenceLevel = options.confidenceLevel || 0.95;
    }

    /**
     * Run Monte Carlo simulation for a decision option
     * @param {Object} option - { financialImpact, growthRate, satisfaction, risk }
     * @param {number} years - projection horizon
     * @param {number} volatility - 0-100 slider
     * @returns {Object} { mean, median, p5, p95, distribution, yearlyPaths }
     */
    simulate(option, years = 5, volatility = 50) {
        const baseGrowth = option.growthRate / 100 * 0.15;
        const baseIncome = 50000 * (1 + option.financialImpact / 100 * 0.3);
        const vol = (volatility / 100) * 0.3; // Max 30% annual variance

        const finalValues = [];
        const paths = [];

        for (let i = 0; i < this.iterations; i++) {
            let value = baseIncome;
            const path = [value];

            for (let y = 1; y <= years; y++) {
                // Box-Muller normal random
                const z = this._normalRandom();
                const yearReturn = baseGrowth + z * vol;
                value *= (1 + yearReturn);
                value = Math.max(0, value);
                path.push(value);
            }

            finalValues.push(value);
            if (i < 50) paths.push(path); // Store subset for visualization
        }

        finalValues.sort((a, b) => a - b);

        const p5Idx = Math.floor(this.iterations * 0.05);
        const p25Idx = Math.floor(this.iterations * 0.25);
        const p50Idx = Math.floor(this.iterations * 0.50);
        const p75Idx = Math.floor(this.iterations * 0.75);
        const p95Idx = Math.floor(this.iterations * 0.95);

        return {
            mean: finalValues.reduce((a, b) => a + b, 0) / this.iterations,
            median: finalValues[p50Idx],
            p5: finalValues[p5Idx],
            p25: finalValues[p25Idx],
            p75: finalValues[p75Idx],
            p95: finalValues[p95Idx],
            min: finalValues[0],
            max: finalValues[this.iterations - 1],
            distribution: this._buildDistribution(finalValues, 20),
            paths: paths
        };
    }

    /**
     * Simulate all options for comparison
     */
    simulateAll(options, years = 5, volatility = 50) {
        return options.map(opt => ({
            option: opt,
            result: this.simulate(opt, years, volatility)
        }));
    }

    /**
     * Compute confidence interval bands for each year
     */
    getConfidenceBands(option, years = 5, volatility = 50) {
        const baseGrowth = option.growthRate / 100 * 0.15;
        const baseIncome = 50000 * (1 + option.financialImpact / 100 * 0.3);
        const vol = (volatility / 100) * 0.3;

        const yearValues = Array.from({ length: years + 1 }, () => []);

        for (let i = 0; i < this.iterations; i++) {
            let value = baseIncome;
            yearValues[0].push(value);

            for (let y = 1; y <= years; y++) {
                const z = this._normalRandom();
                value *= (1 + baseGrowth + z * vol);
                value = Math.max(0, value);
                yearValues[y].push(value);
            }
        }

        return yearValues.map(vals => {
            vals.sort((a, b) => a - b);
            const n = vals.length;
            return {
                p5: vals[Math.floor(n * 0.05)],
                p25: vals[Math.floor(n * 0.25)],
                median: vals[Math.floor(n * 0.50)],
                p75: vals[Math.floor(n * 0.75)],
                p95: vals[Math.floor(n * 0.95)],
                mean: vals.reduce((a, b) => a + b, 0) / n
            };
        });
    }

    /**
     * Compute stress simulation over time
     */
    simulateStress(option, emotionalData, years = 5) {
        const baseStress = (1 - emotionalData.riskTolerance / 100) *
            (emotionalData.emotionalWeight / 100) * (option.risk / 50) * 100;

        const stressPaths = [];
        for (let i = 0; i < 100; i++) {
            let stress = baseStress;
            const path = [clamp(stress, 0, 100)];
            for (let y = 1; y <= years; y++) {
                // Stress tends to decay over time (adaptation) but with random spikes
                const decay = -5 * (1 - option.risk / 100);
                const spike = this._normalRandom() * 15;
                stress = clamp(stress + decay + spike, 0, 100);
                path.push(stress);
            }
            stressPaths.push(path);
        }

        // Build bands
        const bands = [];
        for (let y = 0; y <= years; y++) {
            const vals = stressPaths.map(p => p[y]).sort((a, b) => a - b);
            bands.push({
                p5: vals[5],
                median: vals[50],
                p95: vals[95],
                mean: vals.reduce((a, b) => a + b, 0) / vals.length
            });
        }

        return { paths: stressPaths.slice(0, 30), bands };
    }

    _normalRandom() {
        // Box-Muller transform
        const u1 = Math.random();
        const u2 = Math.random();
        return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    }

    _buildDistribution(sortedValues, bins) {
        const min = sortedValues[0];
        const max = sortedValues[sortedValues.length - 1];
        const binWidth = (max - min) / bins || 1;
        const distribution = Array(bins).fill(0);

        sortedValues.forEach(v => {
            const idx = Math.min(Math.floor((v - min) / binWidth), bins - 1);
            distribution[idx]++;
        });

        return {
            bins: distribution,
            binWidth,
            min,
            max,
            labels: distribution.map((_, i) => Math.round(min + binWidth * (i + 0.5)))
        };
    }
}

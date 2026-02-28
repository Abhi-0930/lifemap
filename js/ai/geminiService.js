// ============================================
// LifeMap — AI Service (Groq API)
// ============================================

import { CONFIG } from '../config.js';

const DEFAULT_MODEL = 'llama-3.3-70b-versatile';
const BASE_URL = 'https://api.groq.com/openai/v1/chat/completions';

class AIService {
    constructor() {
        this.apiKey = CONFIG.API_KEY;
        this.model = DEFAULT_MODEL;
        this.maxRequestsPerMinute = 10;
        this.requestTimestamps = [];
    }

    // Rate limiting
    _checkRateLimit() {
        const now = Date.now();
        this.requestTimestamps = this.requestTimestamps.filter(t => now - t < 60000);
        if (this.requestTimestamps.length >= this.maxRequestsPerMinute) {
            throw new Error('Rate limit reached. Please wait a moment before trying again.');
        }
        this.requestTimestamps.push(now);
    }

    async _call(prompt, systemInstruction = '') {
        this._checkRateLimit();

        const messages = [];
        if (systemInstruction) {
            messages.push({ role: 'system', content: systemInstruction });
        }
        messages.push({ role: 'user', content: prompt });

        try {
            const response = await fetch(BASE_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: this.model,
                    messages,
                    temperature: 0.7,
                    max_tokens: 2048,
                    response_format: { type: 'json_object' }
                })
            });

            if (!response.ok) {
                const err = await response.json().catch(() => ({}));
                throw new Error(err.error?.message || `API error: ${response.status}`);
            }

            const data = await response.json();
            const text = data.choices?.[0]?.message?.content || '';

            try {
                return JSON.parse(text);
            } catch {
                const jsonMatch = text.match(/```json?\s*([\s\S]*?)```/);
                if (jsonMatch) return JSON.parse(jsonMatch[1]);
                return { raw: text };
            }
        } catch (error) {
            console.error('Groq API error:', error);
            throw error;
        }
    }

    // ─────────────────────────────────────────
    // Feature 1: Structured Decision Breakdown
    // ─────────────────────────────────────────
    async analyzeDecision(userInput) {
        const prompt = `Analyze the following decision and provide a structured breakdown:

"${userInput}"

Return a JSON object with exactly these fields:
{
  "summary": "One sentence summary of the decision",
  "key_variables": ["list of 4-6 key variables that affect this decision"],
  "hidden_risks": ["list of 3-5 hidden risks the person may not have considered"],
  "skill_gaps": ["list of 2-4 skills needed to succeed with this decision"],
  "transition_steps": ["list of 5-7 concrete actionable steps to execute this decision"],
  "time_estimate": "realistic time estimate to see results",
  "success_probability": "percentage estimate with brief rationale"
}`;

        return this._call(prompt, 'You are a rational decision analyst. Be specific, practical, and avoid generic advice. Base analysis on real-world patterns and data. Always respond with valid JSON only.');
    }

    // ─────────────────────────────────────────
    // Feature 2: Emotional Bias Analysis
    // ─────────────────────────────────────────
    async analyzeBias(journalText, decisionContext = '') {
        const prompt = `Analyze the following journal text for emotional biases and cognitive patterns:

Journal entry: "${journalText}"
${decisionContext ? `Decision context: "${decisionContext}"` : ''}

Return a JSON object with exactly these fields:
{
  "detected_biases": [
    {"name": "bias name", "description": "how it manifests in this text", "severity": "low|medium|high"}
  ],
  "anxiety_score": 0,
  "confidence_score": 0,
  "emotional_state": "primary emotional state detected",
  "reframing_suggestions": ["list of 3-4 cognitive reframing suggestions"],
  "blind_spots": ["list of 2-3 things the writer may not be seeing"],
  "strengths": ["list of 2-3 positive patterns in the writing"]
}

Note: anxiety_score and confidence_score must be integers between 0 and 100.`;

        return this._call(prompt, 'You are a cognitive behavioral therapist and decision science expert. Be empathetic but honest. Identify specific biases like confirmation bias, sunk cost fallacy, anchoring, loss aversion, etc. Always respond with valid JSON only.');
    }

    // ─────────────────────────────────────────
    // Feature 3: Future You Simulator
    // ─────────────────────────────────────────
    async generateFutureNarrative(decision, optionIndex, projections) {
        const option = decision.options[optionIndex];
        const prompt = `Based on the following decision data, generate a realistic narrative of what life looks like 3 years after choosing "${option.name}":

Decision: "${decision.title}"
Option chosen: "${option.name}"
Financial Impact: ${option.financialImpact}/100
Career Growth: ${option.growthRate}/100
Lifestyle Satisfaction: ${option.satisfaction}/100
Risk Level: ${option.risk}/100
Risk Tolerance: ${decision.emotionalData?.riskTolerance || 50}/100
Time Horizon: ${decision.timeHorizon || 3} years

Return a JSON object with exactly these fields:
{
  "narrative": "A realistic 200-word narrative in second person describing life 3 years after this choice.",
  "confidence_level": "low|medium|high",
  "key_milestones": ["list of 3-4 milestones reached by year 3"],
  "biggest_challenge": "the single biggest challenge faced",
  "unexpected_benefit": "one unexpected positive outcome",
  "alternate_outcome": "A brief 50-word description of what might have happened if the opposite choice was made"
}`;

        return this._call(prompt, 'You are a futurist and scenario planner. Write realistic, grounded narratives. Do not exaggerate outcomes. Always respond with valid JSON only.');
    }

    // ─────────────────────────────────────────
    // Feature 4: Regret Probability
    // ─────────────────────────────────────────
    async analyzeRegret(decision) {
        const prompt = `Analyze the regret probability for the following decision:

Decision: "${decision.title}"
Options: ${decision.options.map((o, i) => `${String.fromCharCode(65 + i)}: ${o.name} (Financial: ${o.financialImpact}, Growth: ${o.growthRate}, Satisfaction: ${o.satisfaction}, Risk: ${o.risk})`).join(', ')}
Risk Tolerance: ${decision.emotionalData?.riskTolerance || 50}/100
Emotional Weight: ${decision.emotionalData?.emotionalWeight || 50}/100
Scores: ${(decision.scores || []).map((s, i) => `${decision.options[i].name}: ${s.toFixed(1)}`).join(', ')}

Return a JSON object with exactly these fields:
{
  "regret_action": 35,
  "regret_inaction": 65,
  "recommended_option": "which option has lowest overall regret",
  "explanation": "2-3 sentence explanation of the regret analysis",
  "regret_factors": [{"factor": "name", "impact": "low|medium|high", "description": "brief"}],
  "mitigation_strategies": ["list of 2-3 strategies to minimize future regret"]
}

Note: regret_action and regret_inaction must be plain integers between 0 and 100.`;

        return this._call(prompt, 'You are a behavioral economist specializing in regret theory and prospect theory. Always respond with valid JSON only.');
    }

    // ─────────────────────────────────────────
    // Feature 5: Scenario Comparison Summary
    // ─────────────────────────────────────────
    async compareScenarios(decision) {
        const prompt = `Compare the following decision options and provide a strategic analysis:

Decision: "${decision.title}"
${decision.options.map((o, i) => `Option ${String.fromCharCode(65 + i)} "${o.name}": Financial=${o.financialImpact}, Growth=${o.growthRate}, Satisfaction=${o.satisfaction}, Risk=${o.risk}, Score=${(decision.scores?.[i] || 0).toFixed(1)}`).join('\n')}

Return a JSON object with exactly these fields:
{
  "strongest_path": {"option": "name", "reason": "2-sentence justification"},
  "weakest_assumptions": [{"option": "name", "assumption": "what weak assumption this relies on"}],
  "risk_differences": "1-2 sentence comparison of risk profiles",
  "long_term_impact": "2-3 sentence summary of long-term implications",
  "recommendation": "Clear 2-sentence recommendation",
  "trade_offs": [{"choosing": "option name", "gaining": "what you gain", "losing": "what you sacrifice"}]
}`;

        return this._call(prompt, 'You are a strategic advisor. Be decisive and clear. Always respond with valid JSON only.');
    }

    // ─────────────────────────────────────────
    // Feature 6: Decision Report Data
    // ─────────────────────────────────────────
    async generateReportInsights(decision) {
        const prompt = `Generate comprehensive decision report insights for:

Decision: "${decision.title}"
${decision.description ? `Context: "${decision.description}"` : ''}
${decision.options.map((o, i) => `Option ${String.fromCharCode(65 + i)} "${o.name}": Financial=${o.financialImpact}, Growth=${o.growthRate}, Satisfaction=${o.satisfaction}, Risk=${o.risk}, Score=${(decision.scores?.[i] || 0).toFixed(1)}`).join('\n')}
Weights: Financial=${decision.weights?.financial}, Career=${decision.weights?.career}, Lifestyle=${decision.weights?.lifestyle}, Risk=${decision.weights?.risk}

Return a JSON object with exactly these fields:
{
  "executive_summary": "3-4 sentence executive summary of the analysis",
  "key_insights": ["list of 4-5 key insights"],
  "risk_assessment": "2-3 sentence overall risk assessment",
  "recommended_action": "Clear recommended action with rationale",
  "next_steps": ["list of 5 concrete next steps"],
  "timeline": "Suggested implementation timeline"
}`;

        return this._call(prompt, 'You are a senior strategic consultant writing a professional decision report. Be concise, data-driven, and actionable. Always respond with valid JSON only.');
    }
}

export const gemini = new AIService();

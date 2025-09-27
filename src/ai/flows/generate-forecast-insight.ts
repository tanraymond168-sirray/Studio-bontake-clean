
'use server';
/**
 * @fileOverview An AI agent that analyzes financial data to provide a key insight.
 * 
 * - generateForecastInsight - A function that generates the insight.
 */

import { ai } from '@/ai/genkit';
import { addAuditLog } from '@/services/audit';
import { GenerateForecastInsightInputSchema, GenerateForecastInsightOutputSchema, type GenerateForecastInsightInput, type GenerateForecastInsightOutput } from './generate-forecast-insight.types';

const prompt = ai.definePrompt({
    name: 'generateForecastInsightPrompt',
    input: { schema: GenerateForecastInsightInputSchema },
    output: { schema: GenerateForecastInsightOutputSchema },
    prompt: `You are an expert CFO AI advisor. Your task is to analyze the provided cash flow and budget data to identify the single most important insight a business leader should know.

    **Data Provided:**
    - Cash Flow Summary: {{{json cashFlowData}}}
    - Budget vs. Actuals: {{{json budgetData}}}
    
    **Your Analysis Should:**
    1.  Identify the most significant trend, risk, or opportunity. Is the company burning cash too quickly? Is a department significantly over budget? Is revenue from operations strong?
    2.  Create a concise, impactful **headline**.
    3.  Provide a simple **explanation** of the situation and its business impact.
    4.  Suggest a concrete, actionable **recommendedAction**. For example, "Review the Engineering department's spending" or "Drill down into operating cash flow."

    **Example Output:**
    If the Engineering budget is overspent, you might return:
    {
      "headline": "Engineering Department Over-Budget by 10%",
      "explanation": "The Engineering department has exceeded its budget by $1,500. This could impact our ability to fund other projects this quarter if not addressed.",
      "recommendedAction": "Review the 'Engineering' cost center for recent large expenses."
    }
    
    Return a single, structured JSON object with the headline, explanation, and recommendedAction.
    `,
});


export async function generateForecastInsight(input: GenerateForecastInsightInput): Promise<GenerateForecastInsightOutput> {
    const { output } = await prompt(input);
    
    await addAuditLog({
        companyId: input.companyId,
        user: "AI Assistant",
        action: 'DASHBOARD_FORECAST_INSIGHT',
        entityType: 'AI Insight',
        entityId: `insight-${Date.now()}`,
        details: `Generated dashboard insight: "${output!.headline}"`,
    });

    return output!;
}

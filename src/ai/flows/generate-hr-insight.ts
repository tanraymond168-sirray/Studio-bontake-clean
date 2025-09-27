
'use server';
/**
 * @fileOverview An AI agent that analyzes HR data to provide a key insight.
 * 
 * - generateHrInsight - A function that generates the insight.
 */

import { ai } from '@/ai/genkit';
import { addAuditLog } from '@/services/audit';
import { GenerateHrInsightInputSchema, GenerateHrInsightOutputSchema, type GenerateHrInsightInput, type GenerateHrInsightOutput } from './generate-hr-insight.types';

const prompt = ai.definePrompt({
    name: 'generateHrInsightPrompt',
    input: { schema: GenerateHrInsightInputSchema },
    output: { schema: GenerateHrInsightOutputSchema },
    prompt: `You are an expert Chief People Officer (CPO) AI advisor. Your task is to analyze the provided HR dashboard data and identify the single most important insight a business leader should focus on.

    **Data Provided:**
    - Headcount: {{{json headcount}}}
    - Compliance Status: {{{json complianceItems}}}
    - Upcoming Anniversaries: {{{json upcomingAnniversaries}}}
    
    **Your Analysis Should:**
    1.  Identify the most significant trend, risk, or opportunity. Is there a compliance risk? Is a key employee's anniversary approaching? Is hiring outpacing attrition?
    2.  Create a concise, impactful **headline**.
    3.  Provide a simple **explanation** of the situation and its business impact from a strategic perspective.
    4.  Suggest a concrete, actionable **recommendedAction**. For example, "Review expiring work permits" or "Prepare for Alice's 3-year work anniversary."

    **Example Output:**
    If a key work permit is expiring soon, you might return:
    {
      "headline": "Critical Compliance Risk: Key Work Permit Expiring",
      "explanation": "An 'Expiring Soon' work permit for a key employee was detected. Failure to renew in time could result in non-compliance and potential loss of the employee.",
      "recommendedAction": "Navigate to the HR Compliance Dashboard to review the item and start the renewal process."
    }
    
    Return a single, structured JSON object with the headline, explanation, and recommendedAction.
    `,
});


export async function generateHrInsight(input: GenerateHrInsightInput): Promise<GenerateHrInsightOutput> {
    const { output } = await prompt(input);
    
    await addAuditLog({
        companyId: input.companyId,
        user: "AI Assistant",
        action: 'DASHBOARD_HR_INSIGHT',
        entityType: 'AI Insight',
        entityId: `hr-insight-${Date.now()}`,
        details: `Generated dashboard HR insight: "${output!.headline}"`,
    });

    return output!;
}

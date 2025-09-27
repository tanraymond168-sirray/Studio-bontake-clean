
'use server';
/**
 * @fileOverview An AI agent that suggests optimal payment timing for a payment run.
 *
 * - optimizePaymentTiming - A function that generates the payment timing advice.
 */

import {ai} from '@/ai/genkit';
import {
    OptimizePaymentTimingInputSchema,
    OptimizePaymentTimingOutputSchema,
    type OptimizePaymentTimingInput,
    type OptimizePaymentTimingOutput,
} from './optimize-payment-timing-flow.types';
import { addAuditLog } from '@/services/audit';
import { addDays, isAfter, isBefore } from 'date-fns';


export async function optimizePaymentTiming(input: OptimizePaymentTimingInput): Promise<OptimizePaymentTimingOutput> {
  return optimizePaymentTimingFlow(input);
}

const prompt = ai.definePrompt({
  name: 'optimizePaymentTimingPrompt',
  input: {schema: OptimizePaymentTimingInputSchema},
  output: {schema: OptimizePaymentTimingOutputSchema},
  prompt: `You are an expert CFO AI specializing in cash flow management. Your task is to analyze a proposed payment run against the company's 13-week cash flow forecast and provide actionable advice on when to schedule the payment.

The total amount of the payment run is {{#with runItems~}}
  {{#reduce @root.runItems on="sum" property="amount"}}{{/reduce~}}
{{/with}}.

Analyze the cash flow forecast provided.
- If the payment run would cause the projected cash balance to drop below a healthy buffer (e.g., $50,000), suggest scheduling the payment for a later week when the cash position is stronger.
- If the cash position is very strong and there are early payment discounts available (assume a standard 2/10, net 30 discount is possible), suggest paying early to capture the discount.
- If the cash flow is tight, recommend a specific payment date that balances paying on time with preserving cash.

For each suggestion, provide a clear 'title', a concise 'description', an 'actionType', and an 'actionValue' if applicable.
- For suggesting a specific payment date, use actionType 'SET_SCHEDULE_DATE' and provide the date in 'YYYY-MM-DD' format as the actionValue.

Here is the data to analyze:
- Current Cash Balance: {{{currentCashBalance}}}
- Payment Run Items: {{{json runItems}}}
- 13-Week Cash Flow Forecast: {{{json cashFlowForecast}}}

Return a JSON object with a 'suggestions' array.
  `,
});

const optimizePaymentTimingFlow = ai.defineFlow(
  {
    name: 'optimizePaymentTimingFlow',
    inputSchema: OptimizePaymentTimingInputSchema,
    outputSchema: OptimizePaymentTimingOutputSchema,
  },
  async (input, context) => {
    const {output} = await prompt(input);
    if (!output?.suggestions) {
        return { suggestions: [] };
    }

    const validSuggestions = [];
    const today = new Date();
    const maxDate = addDays(today, 90);

    for (const suggestion of output.suggestions) {
        let isValid = true;
        let reason = '';

        if (suggestion.actionType === 'SET_SCHEDULE_DATE') {
            const suggestedDate = new Date(suggestion.actionValue || '');
            if (isNaN(suggestedDate.getTime()) || isBefore(suggestedDate, today) || isAfter(suggestedDate, maxDate)) {
                isValid = false;
                reason = `Suggested date ${suggestion.actionValue} is out of the acceptable range (today to 90 days from now).`;
            }
        }

        if (isValid) {
            validSuggestions.push(suggestion);
        } else {
             await addAuditLog({
                companyId: 'C-001', // Replace with actual companyId from context
                user: "AI Assistant",
                action: "AI_ADVICE_DISCARDED",
                entityType: "PaymentTimingSuggestion",
                entityId: `SUGGESTION-${Date.now()}`,
                details: `Discarded invalid suggestion: "${suggestion.title}". Reason: ${reason}`,
            });
        }
    }

    return { suggestions: validSuggestions };
  }
);

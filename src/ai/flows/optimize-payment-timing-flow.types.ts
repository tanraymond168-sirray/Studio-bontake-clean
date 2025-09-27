
import {z} from 'genkit';

/**
 * @fileOverview Types for the optimize-payment-timing-flow.
 */

const RunItemSchema = z.object({
  vendor: z.string(),
  amount: z.number(),
  dueDate: z.string(),
});

const ForecastPointSchema = z.object({
  week: z.string(),
  projectedBalance: z.number(),
});

export const OptimizePaymentTimingInputSchema = z.object({
  runItems: z.array(RunItemSchema).describe('A list of items in the payment run.'),
  cashFlowForecast: z.array(ForecastPointSchema).describe('A 13-week cash flow forecast.'),
  currentCashBalance: z.number().describe('The current cash balance.'),
});
export type OptimizePaymentTimingInput = z.infer<typeof OptimizePaymentTimingInputSchema>;


const SuggestionSchema = z.object({
    title: z.string().describe("A short, clear title for the suggestion."),
    description: z.string().describe("A concise explanation of the suggestion and its impact."),
    actionType: z.enum(['SET_SCHEDULE_DATE', 'PAY_EARLY', 'DELAY_ITEMS']).describe("The type of action this suggestion implies."),
    actionValue: z.string().optional().describe("The value for the action, e.g., an ISO date string for SET_SCHEDULE_DATE."),
});

export const OptimizePaymentTimingOutputSchema = z.object({
    suggestions: z.array(SuggestionSchema).describe("An array of 1-3 actionable suggestions for optimizing the payment run timing."),
});
export type OptimizePaymentTimingOutput = z.infer<typeof OptimizePaymentTimingOutputSchema>;

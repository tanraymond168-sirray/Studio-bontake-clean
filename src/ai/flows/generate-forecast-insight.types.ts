
import { z } from 'genkit';

/**
 * @fileOverview Types and schemas for the generateForecastInsight flow.
 */

const CashFlowDataItemSchema = z.object({
  activity: z.string(),
  Inflow: z.number(),
  Outflow: z.number(),
});

const BudgetDataItemSchema = z.object({
  name: z.string(),
  budget: z.number(),
  actual: z.number(),
});

export const GenerateForecastInsightInputSchema = z.object({
  companyId: z.string(),
  cashFlowData: z.array(CashFlowDataItemSchema).describe("A summary of cash flow from operating, investing, and financing activities."),
  budgetData: z.array(BudgetDataItemSchema).describe("A summary of budget vs. actual spending by department or category."),
});
export type GenerateForecastInsightInput = z.infer<typeof GenerateForecastInsightInputSchema>;

export const GenerateForecastInsightOutputSchema = z.object({
    headline: z.string().describe("A concise, attention-grabbing headline for the insight (max 10 words)."),
    explanation: z.string().describe("A 2-3 sentence plain-language explanation of what is happening and why it's important."),
    recommendedAction: z.string().describe("A single, clear, actionable next step the user should take."),
});
export type GenerateForecastInsightOutput = z.infer<typeof GenerateForecastInsightOutputSchema>;

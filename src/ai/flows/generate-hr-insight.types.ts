
import { z } from 'genkit';

/**
 * @fileOverview Types and schemas for the generateHrInsight flow.
 */

export const HrComplianceItemSchema = z.object({
  id: z.string(),
  employeeName: z.string(),
  type: z.string(),
  status: z.string(),
  expiryDate: z.string(),
});

export const HrAnniversarySchema = z.object({
    name: z.string(),
    tenure: z.string(),
});

export const GenerateHrInsightInputSchema = z.object({
  companyId: z.string(),
  headcount: z.object({
    total: z.number(),
    newHires: z.number(),
    exits: z.number(),
  }),
  complianceItems: z.array(HrComplianceItemSchema),
  upcomingAnniversaries: z.array(HrAnniversarySchema),
});
export type GenerateHrInsightInput = z.infer<typeof GenerateHrInsightInputSchema>;

export const GenerateHrInsightOutputSchema = z.object({
    headline: z.string().describe("A concise, attention-grabbing headline for the HR insight (max 10 words)."),
    explanation: z.string().describe("A 2-3 sentence plain-language explanation of what is happening and why it's important for a CFO or business leader."),
    recommendedAction: z.string().describe("A single, clear, actionable next step the user should take."),
});
export type GenerateHrInsightOutput = z.infer<typeof GenerateHrInsightOutputSchema>;

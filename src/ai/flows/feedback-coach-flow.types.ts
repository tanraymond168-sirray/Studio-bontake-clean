
import { z } from 'genkit';

/**
 * @fileOverview Types for the feedbackCoachFlow.
 */

export const FeedbackCoachInputSchema = z.object({
  rawFeedback: z.string().describe('The manager\'s raw, bullet-point feedback notes.'),
  companyId: z.string(),
});
export type FeedbackCoachInput = z.infer<typeof FeedbackCoachInputSchema>;

export const FeedbackCoachOutputSchema = z.object({
  refinedFeedback: z.string().describe('The AI-rewritten, constructive, and actionable feedback.'),
});
export type FeedbackCoachOutput = z.infer<typeof FeedbackCoachOutputSchema>;

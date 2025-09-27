
import {z} from 'genkit';

/**
 * @fileOverview Types and schemas for the explainExceptionsFlow.
 * This file does not contain server-side logic and is safe for client-side imports.
 */

const ExceptionSchema = z.object({
    id: z.string(),
    type: z.enum(['Overdue Invoice', 'Unreconciled Transaction', 'Policy Violation']),
    description: z.string(),
    amount: z.number(),
    date: z.string(),
});

export const ExplainExceptionsInputSchema = z.object({
  exceptions: z.array(ExceptionSchema),
});
export type ExplainExceptionsInput = z.infer<typeof ExplainExceptionsInputSchema>;

const ExplanationSchema = z.object({
    exceptionId: z.string(),
    rootCause: z.string().describe("A concise explanation of the most likely root cause of the problem."),
    impact: z.string().describe("A brief summary of the business impact if this exception is not addressed."),
    recommendedFix: z.string().describe("A clear, actionable next step for the user to resolve the issue."),
    fixLink: z.string().describe("A deep link within the app to the page where the user can fix the issue. E.g., '/accounting/invoicing' or '/accounting/bank-reconciliation'.")
});

export const ExplainExceptionsOutputSchema = z.object({
    explanations: z.array(ExplanationSchema)
});
export type ExplainExceptionsOutput = z.infer<typeof ExplainExceptionsOutputSchema>;

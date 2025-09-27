
import {z} from 'genkit';

/**
 * @fileOverview Types and schemas for the month-close-flow.
 * This file does not contain server-side logic and is safe for client-side imports.
 */

// Types for generateMonthClosePlan
export const GenerateMonthClosePlanInputSchema = z.object({
  month: z.string().describe("The month being closed, e.g., 'July 2024'."),
});
export type GenerateMonthClosePlanInput = z.infer<typeof GenerateMonthClosePlanInputSchema>;


const MonthCloseTaskSchema = z.object({
    title: z.string().describe("A concise name for the task."),
    why: z.string().describe("A brief (1-sentence) explanation of why this task is important."),
    link: z.string().describe("A deep link within the app to the page where the task can be performed."),
    status: z.enum(['Pending', 'In Progress', 'Completed', 'Failed', 'Not Started', 'Blocked']).describe("The current status of the task."),
    verifyFnName: z.string().optional().describe("The name of a backend function to call for verification."),
});
export type MonthCloseTask = z.infer<typeof MonthCloseTaskSchema>;


export const GenerateMonthClosePlanOutputSchema = z.object({
    tasks: z.array(MonthCloseTaskSchema).describe("An array of tasks for the month-end close checklist.")
});
export type GenerateMonthClosePlanOutput = z.infer<typeof GenerateMonthClosePlanOutputSchema>;


// Types for explainCloseVariances
const IssueSchema = z.object({
    id: z.string().describe("A unique identifier for the issue, e.g., 'TB-UNBALANCED'."),
    type: z.enum(['Trial Balance', 'Incomplete Task', 'Variance', 'Other']).describe("The type of issue found."),
    description: z.string().describe("A plain-language explanation of the issue."),
    severity: z.enum(['High', 'Medium', 'Low']).describe("The severity level of the issue."),
    suggestedAction: z.string().describe("A concrete next step for the user to resolve the issue."),
});

export const ExplainCloseVariancesInputSchema = z.object({
  companyId: z.string(),
  period: z.string(),
  trialBalance: z.any().describe("The trial balance report object."),
  financialStatements: z.any().describe("The P&L and Balance Sheet objects."),
  checklist: z.any().describe("The current month-end checklist object."),
});
export type ExplainCloseVariancesInput = z.infer<typeof ExplainCloseVariancesInputSchema>;

export const ExplainCloseVariancesOutputSchema = z.object({
    issues: z.array(IssueSchema).describe("An array of identified issues and suggested actions.")
});
export type ExplainCloseVariancesOutput = z.infer<typeof ExplainCloseVariancesOutputSchema>;

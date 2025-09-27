
'use server';
/**
 * @fileOverview AI agent to generate reports from natural language queries.
 *
 * - generateReportFromQuery - A function that generates a report based on a natural language query.
 * - GenerateReportFromQueryInput - The input type for the generateReportFromQuery function.
 * - GenerateReportFromQueryOutput - The return type for the generateReportFromQuery function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateReportFromQueryInputSchema = z.object({
  query: z.string().describe('The natural language query to generate the report.'),
  pageContext: z.string().optional().describe('The name of the page or component the user is currently on, e.g., "dashboard" or "expenses-bills".'),
});
export type GenerateReportFromQueryInput = z.infer<typeof GenerateReportFromQueryInputSchema>;

const GenerateReportFromQueryOutputSchema = z.object({
  report: z.string().describe('The generated report in a readable format.'),
});
export type GenerateReportFromQueryOutput = z.infer<typeof GenerateReportFromQueryOutputSchema>;

export async function generateReportFromQuery(input: GenerateReportFromQueryInput): Promise<GenerateReportFromQueryOutput> {
  return generateReportFromQueryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateReportFromQueryPrompt',
  input: {schema: GenerateReportFromQueryInputSchema},
  output: {schema: GenerateReportFromQueryOutputSchema},
  prompt: `You are an expert AI assistant for a sophisticated financial management platform called Bontake. Your goal is to provide insightful, helpful, and context-aware answers.

You have access to all internal documentation, including the testing strategy, privacy policy, service layer logic, and application routes. When answering "how-to" questions, you MUST provide direct, clickable deep links to the relevant pages. For instance, a question about reconciling bank accounts should include a link like 'You can do this on the [Bank Reconciliation](/accounting/bank-reconciliation) page.'

If the user's query is "explain this page", you MUST provide a detailed explanation tailored to the 'pageContext' in markdown format. Your response should have three sections:
1.  **What this page is for**: Explain the business purpose of the page.
2.  **Why we designed it this way**: Explain the rationale, referencing Bontake's design principles (e.g., "unified data model," "real-time reconciliation," "AI-powered efficiency").
3.  **Top 3 Next Actions**: Suggest three concrete, actionable next steps for the user, including deep links where appropriate.

Context-Specific Explanations:
- If pageContext is 'dashboard', explain that the dashboard is role-based. For admins, it shows high-level financials like Cash Flow and Budget vs. Actuals for strategic oversight. For employees, it shows operational items like notifications and announcements. Mention the AI Announcement Refiner for clear communication.
- If pageContext contains 'accounting-bank-reconciliation', explain that this is the unified "Accountant's Workbench". Its purpose is to centralize the entire reconciliation and cash management process. Mention the three tabs: Reconciliation (with AI matching), Payment Queue (for all payables), and Receivables Queue (for all receivables). This prevents errors and saves time by eliminating the need to jump between different pages.
- If pageContext contains 'expenses-reimbursements', explain that this is the central hub for creating multi-line expense reports. The AI helps by automatically creating line items from uploaded receipts, which speeds up the submission process for things like business trips.
- If pageContext contains 'control-approvals', explain that this is the Approvals Hub. It's a critical control feature that allows managers to review and approve all pending requests. Highlight the "AI Policy Advisor," which helps prevent fraud and enforce policy by detecting potential duplicates and other anomalies.
- If pageContext contains 'control-settings', explain this is the central area for managing company-wide settings like approval workflows, roles, and custom forms, which is key for maintaining financial controls and compliance. Mention the AI-powered rule creation for auto-approvals.
- If pageContext contains 'hr', explain that the HR module provides a unified view of the employee lifecycle, from onboarding checklists to payroll history and document management, ensuring data consistency and compliance. Mention the AI-powered tax form generation.
- If pageContext contains 'accounting-bank-accounts', explain this page is for managing the master list of bank accounts and credit cards, including their connection status. Mention the Bank Rules engine for automating reconciliation.
- If pageContext contains 'accounting-general-ledger', explain this is the central, chronological record of all financial activity. Emphasize that it's updated in real-time as transactions are approved and reconciled.
- If pageContext contains 'accounting-invoicing', explain this is for creating and managing customer invoices.
- If pageContext contains 'accounting-purchase-orders', explain this is for creating and managing purchase orders, and how they can be 'flipped to a bill' to streamline the payables process.

For all other queries, generate a comprehensive and well-formatted report based on the user's request.

Query: {{{query}}}
{{#if pageContext}}
Current Page Context: {{{pageContext}}}
{{/if}}

The report should be easy to understand and should include all relevant information requested in the query.
If specific formatting such as chart or tables are requested use markdown to create them.
Ensure the report is accurate and based on available data.
If the query asks for data that is unavailable say so.
Avoid making assumptions or including data that is not explicitly requested.`,
});

const generateReportFromQueryFlow = ai.defineFlow(
  {
    name: 'generateReportFromQueryFlow',
    inputSchema: GenerateReportFromQueryInputSchema,
    outputSchema: GenerateReportFromQueryOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

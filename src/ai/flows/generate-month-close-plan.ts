
'use server';
/**
 * @fileOverview An AI agent that generates a month-end close checklist and explains variances.
 *
 * - generateMonthClosePlan - A function that creates the checklist.
 * - explainCloseVariances - A function that analyzes and explains month-end variances.
 */

import {ai} from '@/ai/genkit';
import {
    GenerateMonthClosePlanInputSchema,
    GenerateMonthClosePlanOutputSchema,
    ExplainCloseVariancesInputSchema,
    ExplainCloseVariancesOutputSchema,
    type GenerateMonthClosePlanInput,
    type GenerateMonthClosePlanOutput,
    type ExplainCloseVariancesInput,
    type ExplainCloseVariancesOutput
} from './month-close-flow.types';
import { addAuditLog } from '@/services/audit';


export async function generateMonthClosePlan(input: GenerateMonthClosePlanInput): Promise<GenerateMonthClosePlanOutput> {
  return generateMonthClosePlanFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateMonthClosePlanPrompt',
  input: {schema: GenerateMonthClosePlanInputSchema},
  output: {schema: GenerateMonthClosePlanOutputSchema},
  prompt: `You are an expert financial controller AI. Your task is to generate a standard month-end close checklist for a small to medium-sized business.

  The user is closing the books for the month of {{month}}. Today is {{currentDate}}.
  
  The checklist should include standard accounting procedures. For each task, you must provide:
  - 'title': A concise name for the task.
  - 'why': A brief (1-sentence) explanation of why this task is important.
  - 'link': A deep link within the Bontake app to the page where the task can be performed.
  - 'status': The initial status, which should always be 'Pending'.
  - 'verifyFnName': The name of a backend function that could be called to programmatically verify this step.

  Here are the available pages and verification functions:
  - Lock FX Rates: link: '/control/settings?tab=currency', verifyFnName: 'verifyFxRatesLocked'
  - Reconcile Bank Accounts: link: '/accounting/bank-reconciliation', verifyFnName: 'verifyBankRecs'
  - Review Open Exceptions: link: '/dashboard', verifyFnName: 'verifyNoOpenExceptions'
  - Review Accounts Receivable Aging: link: '/accounting/ar-aging', verifyFnName: 'verifyARAging'
  - Review Accounts Payable Aging: link: '/reports?report=ap-aging', verifyFnName: 'verifyAPAging'
  - Record Accruals & Prepayments: link: '/accounting/general-ledger', verifyFnName: 'verifyAccruals'
  - Review Financial Statements (P&L, Balance Sheet): link: '/reports', verifyFnName: 'verifyFinancials'
  - Lock the Period: link: '/accounting/bank-reconciliation', verifyFnName: 'verifyPeriodLock'

  Generate a list of at least 5-7 core tasks. Ensure the tasks are in a logical order for a month-end close process. The "Review Open Exceptions" task should come before the bank reconciliation.
  Return a JSON object with a 'tasks' array.
  `,
});

const generateMonthClosePlanFlow = ai.defineFlow(
  {
    name: 'generateMonthClosePlanFlow',
    inputSchema: GenerateMonthClosePlanInputSchema,
    outputSchema: GenerateMonthClosePlanOutputSchema,
  },
  async input => {
    const {output} = await prompt({...input, currentDate: new Date().toDateString()});
    return output!;
  }
);


export async function explainCloseVariances(input: ExplainCloseVariancesInput): Promise<ExplainCloseVariancesOutput> {
  return explainCloseVariancesFlow(input);
}

const variancePrompt = ai.definePrompt({
    name: 'explainCloseVariancesPrompt',
    input: { schema: ExplainCloseVariancesInputSchema },
    output: { schema: ExplainCloseVariancesOutputSchema },
    prompt: `You are an expert enterprise financial controller AI. Your task is to analyze the provided month-end close data and identify any issues, discrepancies, or unusual variances.

For each issue found, provide a concise description, a severity level ('High', 'Medium', 'Low'), and a clear suggested action for the user.

Data for period {{period}}:
- Incomplete Tasks: {{json checklist.tasks}}
- Trial Balance: {{json trialBalance}}
- Financial Statements: {{json financialStatements}}

Analyze the data for the following problems:
1.  Check if the trial balance's total debits equal total credits. If not, this is a 'High' severity issue. Suggest investigating the suspense account or recent manual journal entries.
2.  Review the checklist for any tasks that are not 'Completed'. If critical tasks like 'Bank Reconciliation' or 'Post Accruals' are incomplete, flag it as a 'High' severity issue because it prevents the period from being locked.
3.  Analyze the financial statements for unusual variances. For example, a sudden large increase in a specific expense account compared to historical norms (assume norms for this exercise). Flag these as 'Medium' severity and suggest drilling down into the specific account on the General Ledger.
4.  If the FX revaluation task is incomplete, flag it as a 'Medium' severity issue.

Return a JSON object with an 'issues' array.
`,
});

const explainCloseVariancesFlow = ai.defineFlow(
    {
        name: 'explainCloseVariancesFlow',
        inputSchema: ExplainCloseVariancesInputSchema,
        outputSchema: ExplainCloseVariancesOutputSchema,
    },
    async (input) => {
        await addAuditLog({
            companyId: input.companyId,
            user: "AI Assistant",
            action: 'AI_CLOSE_VARIANCE_ANALYZED',
            entityType: 'MonthEndClose',
            entityId: input.period,
            details: 'AI analysis initiated for month-end close variances.',
        });
        const { output } = await variancePrompt(input);
        return output!;
    }
);

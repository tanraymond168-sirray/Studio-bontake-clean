
'use server';
/**
 * @fileOverview An AI agent that explains financial exceptions and suggests fixes.
 *
 * - explainExceptions - A function that handles the exception explanation process.
 */

import {ai} from '@/ai/genkit';
import {
    ExplainExceptionsInputSchema,
    ExplainExceptionsOutputSchema,
    type ExplainExceptionsInput,
    type ExplainExceptionsOutput
} from './explain-exceptions.types';


export async function explainExceptions(input: ExplainExceptionsInput): Promise<ExplainExceptionsOutput> {
  return explainExceptionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'explainExceptionsPrompt',
  input: {schema: ExplainExceptionsInputSchema},
  output: {schema: ExplainExceptionsOutputSchema},
  prompt: `You are an expert financial controller AI for a business. Your task is to analyze a list of financial exceptions and provide a clear, actionable explanation for each one.

  For each exception, you must determine:
  1.  **Root Cause**: What is the most likely reason this happened? (e.g., "The customer has not paid their invoice by the due date.", "This bank transaction could not be automatically matched to any internal record.")
  2.  **Impact**: What is the business impact? (e.g., "Delayed cash flow, risk of bad debt.", "Inaccurate financial statements, risk of misstated cash balance.")
  3.  **Recommended Fix**: What is the single most important next step? (e.g., "Contact the customer to follow up on the payment.", "Manually match this transaction or create a new record for it.")
  4.  **Fix Link**: Provide the direct deep link to the page where the user can perform the recommended action.

  Here are the possible links:
  - Overdue Invoices: '/accounting/invoicing'
  - Unreconciled Transactions: '/accounting/bank-reconciliation'
  - Policy Violations (e.g., Uncategorized Expenses): '/expenses/corporate-card'

  Here is the list of exceptions to analyze:
  {{{json exceptions}}}
  
  Return a JSON object with an 'explanations' array, containing an object for each exception.
  `,
});

const explainExceptionsFlow = ai.defineFlow(
  {
    name: 'explainExceptionsFlow',
    inputSchema: ExplainExceptionsInputSchema,
    outputSchema: ExplainExceptionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);


'use server';
/**
 * @fileOverview An AI agent that provides cash flow optimization advice.
 *
 * - generateCashOptimizationTips - A function that generates the tips.
 */

import {ai} from '@/ai/genkit';
import {
    GenerateCashOptimizationTipsInputSchema,
    GenerateCashOptimizationTipsOutputSchema,
    type GenerateCashOptimizationTipsInput,
    type GenerateCashOptimizationTipsOutput,
} from './generate-cash-optimization-tips.types';


export async function generateCashOptimizationTips(input: GenerateCashOptimizationTipsInput): Promise<GenerateCashOptimizationTipsOutput> {
  return generateCashOptimizationTipsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateCashOptimizationTipsPrompt',
  input: {schema: GenerateCashOptimizationTipsInputSchema},
  output: {schema: GenerateCashOptimizationTipsOutputSchema},
  prompt: `You are an expert CFO advisor AI. Your task is to analyze a company's financial position and provide 2-3 highly specific and actionable tips to optimize their cash flow.

  Analyze the provided data: cash balance, open payables (money out), open receivables (money in), and monthly burn rate.
  
  Your suggestions should fall into one of three categories: 'Payables', 'Receivables', or 'Treasury'.

  **Payables Advice:**
  - If there are large upcoming bills, suggest negotiating longer payment terms (e.g., Net 60 instead of Net 30).
  - If cash balance is healthy, suggest asking a specific vendor for an early payment discount (e.g., "2/10 Net 30").

  **Receivables Advice:**
  - If there are large overdue invoices, suggest implementing a more aggressive collections process for that specific customer.
  - Suggest offering a small discount for early payment to customers to accelerate cash inflow.

  **Treasury Advice:**
  - Based on the cash balance and burn rate, calculate the cash runway (in months).
  - If the runway is short (e.g., < 6 months), suggest securing a line of credit or exploring venture debt.
  - If the runway is long and cash balance is high, suggest moving a portion of the cash from a checking account to a high-yield savings account or short-term treasury bills to earn interest.

  For each tip, provide a clear 'title' and a concise 'description'.

  Current Financials:
  - Cash Balance: {{{cashBalance}}}
  - Monthly Burn: {{{monthlyBurn}}}
  - Open Payables: {{{json openPayables}}}
  - Open Receivables: {{{json openReceivables}}}
  `,
});

const generateCashOptimizationTipsFlow = ai.defineFlow(
  {
    name: 'generateCashOptimizationTipsFlow',
    inputSchema: GenerateCashOptimizationTipsInputSchema,
    outputSchema: GenerateCashOptimizationTipsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

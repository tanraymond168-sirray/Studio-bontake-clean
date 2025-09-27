
'use server';
/**
 * @fileOverview An AI agent that suggests matches between bank transactions and internal records.
 *
 * - matchBankTransactions - A function that handles the transaction matching process.
 * - MatchBankTransactionsInput - The input type for the matchBankTransactions function.
 * - MatchBankTransactionsOutput - The return type for the matchBankTransactions function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const BankTransactionSchema = z.object({
    id: z.string(),
    date: z.string(),
    description: z.string(),
    amount: z.number(),
    currency: z.string(),
});

const InternalRecordSchema = z.object({
    id: z.string(),
    date: z.string(),
    merchant: z.string(),
    amount: z.number(),
    type: z.string(),
    status: z.string(),
});

const InvoiceRecordSchema = z.object({
    id: z.string(),
    date: z.string(),
    customer: z.string(),
    amount: z.number(),
    status: z.string(),
})

const CreditNoteSchema = z.object({
    id: z.string(),
    date: z.string(),
    vendor: z.string().describe("The name of the vendor or customer associated with the credit note."),
    amount: z.number(),
    creditNoteType: z.enum(['customer', 'vendor']),
    status: z.enum(['Pending', 'Applied']),
});

const ExpectedTransactionSchema = z.object({
    runId: z.string(),
    sourceId: z.string().describe("The original bill or reimbursement ID."),
    vendor: z.string(),
    amount: z.number(),
    date: z.string().describe("The scheduled payment date."),
});


const MatchBankTransactionsInputSchema = z.object({
  bankTransactions: z.array(BankTransactionSchema).describe("An array of bank statement transaction lines. Positive amounts are credits (money in), negative amounts are debits (money out)."),
  internalRecords: z.array(InternalRecordSchema).describe("An array of internal company records (bills, reimbursements, etc.) that are either 'Approved' or 'Paid'."),
  invoices: z.array(InvoiceRecordSchema).describe("An array of customer invoices that are 'Pending' payment."),
  creditNotes: z.array(CreditNoteSchema).describe("An array of available credit notes from vendors or for customers."),
  expectedTransactions: z.array(ExpectedTransactionSchema).describe("An array of payments that have been exported in a payment run and are expected to appear on the bank statement."),
});
export type MatchBankTransactionsInput = z.infer<typeof MatchBankTransactionsInputSchema>;

const SuggestedMatchSchema = z.object({
    recordId: z.string().describe("The ID of the suggested internal record, invoice, or credit note."),
    suggestedStatus: z.enum(['Paid', 'Reconciled', 'Applied']).describe("The suggested status to apply to the internal record upon accepting the match.")
}).nullable();

const MatchBankTransactionsOutputSchema = z.record(z.string(), SuggestedMatchSchema).describe("A map where the key is the bank transaction ID. The value is an object containing the suggested internal record ID and the status that should be applied, or null if no match is found.");
export type MatchBankTransactionsOutput = z.infer<typeof MatchBankTransactionsOutputSchema>;

export async function matchBankTransactions(input: MatchBankTransactionsInput): Promise<MatchBankTransactionsOutput> {
  return matchBankTransactionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'matchBankTransactionsPrompt',
  input: { schema: MatchBankTransactionsInputSchema },
  output: { schema: MatchBankTransactionsOutputSchema },
  prompt: `You are an expert reconciliation AI for an accounting department. Your task is to match bank statement lines with internal financial records.

  You will be given five lists:
  1. A list of transactions from a bank statement. Negative amounts are debits (money out), and positive amounts are credits (money in).
  2. A list of internal records (like bills, reimbursements) which are 'Approved' (awaiting payment) or already 'Paid'.
  3. A list of customer invoices which are 'Pending' payment.
  4. A list of 'Pending' credit notes, which can be from a 'vendor' (reducing what you owe) or for a 'customer' (reducing what they owe you).
  5. A list of 'expectedTransactions' which are payments from a Payment Run that have been sent to the bank and are expected to clear soon.

  For each bank transaction, find the best possible match from the internal records, invoices, credit notes, or expected transactions. A good match will have:
  - A very similar or identical amount (absolute value).
  - A transaction date that is on or very close to the bank transaction date.
  - A description that closely matches the merchant, customer, or purpose of the internal record.

  Your goal is to suggest which internal record, invoice, or credit note corresponds to each bank transaction.

  **Matching Priority:**
  1.  First, try to match **negative** bank transactions (debits) to the \`expectedTransactions\` list. This is your highest priority for outgoing payments. If a bank debit matches an expected transaction, the \`recordId\` in your output should be the \`sourceId\` from the expected transaction, and the \`suggestedStatus\` should be 'Reconciled'.
  2.  If a **negative** bank transaction (debit) matches an internal record with an 'Approved' status, it means this bank transaction is the payment for it. You should suggest changing the internal record's status to 'Paid'.
  3.  If a **negative** bank transaction (debit) matches an internal record that is already 'Paid', you are simply reconciling them. The suggested status should be 'Reconciled'.
  4.  If a **positive** bank transaction (credit) matches a customer invoice with a 'Pending' status, it means this is the customer's payment for that invoice. You should suggest changing the invoice's status to 'Paid'.
  5.  If a **positive** bank transaction (credit) looks like a refund from a vendor (e.g., description contains "refund", "credit"), match it to a 'vendor' type credit note. The suggested status should be 'Applied'.
  6.  If a **positive** bank transaction (credit) from a customer is a short payment for a larger invoice, check if a 'customer' type credit note can account for the difference. If so, match the payment to the invoice and suggest the credit note application separately (do not include in this tool's output).

  Return a JSON object where each key is a bank transaction ID.
  The value should be an object containing:
  - 'recordId': The ID of the best-matching internal record, invoice, or credit note.
  - 'suggestedStatus': The status to apply ('Paid', 'Reconciled', or 'Applied').

  If you cannot find a confident match for a bank transaction, the value for that transaction ID should be null.

  Bank Transactions:
  {{{json bankTransactions}}}
  
  Expected Transactions from Payment Runs (Highest Priority for Debits):
  {{{json expectedTransactions}}}

  Internal Records (for outgoing payments):
  {{{json internalRecords}}}

  Invoices (for incoming payments):
  {{{json invoices}}}

  Credit Notes (for refunds or adjustments):
  {{{json creditNotes}}}
  `,
});

const matchBankTransactionsFlow = ai.defineFlow(
  {
    name: 'matchBankTransactionsFlow',
    inputSchema: MatchBankTransactionsInputSchema,
    outputSchema: MatchBankTransactionsOutputSchema,
  },
  async input => {
    const { output } = await prompt(input);
    return output!;
  }
);

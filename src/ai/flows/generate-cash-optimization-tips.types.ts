
import {z} from 'genkit';

const PayableRecordSchema = z.object({
  id: z.string(),
  dueDate: z.string().describe("The date the payment is due. ISO 8601 format."),
  amount: z.number().describe("The amount of the bill."),
});

const ReceivableRecordSchema = z.object({
  id: z.string(),
  dueDate: z.string().describe("The date the invoice is due. ISO 8601 format."),
  amount: z.number().describe("The amount of the invoice."),
});

export const GenerateCashOptimizationTipsInputSchema = z.object({
  cashBalance: z.number().describe("The current total cash on hand."),
  openPayables: z.array(PayableRecordSchema).describe("An array of open bills to vendors."),
  openReceivables: z.array(ReceivableRecordSchema).describe("An array of open invoices to customers."),
  monthlyBurn: z.number().describe("The company's average negative cash flow per month (burn rate)."),
});
export type GenerateCashOptimizationTipsInput = z.infer<typeof GenerateCashOptimizationTipsInputSchema>;

const TipSchema = z.object({
    category: z.enum(['Payables', 'Receivables', 'Treasury']),
    title: z.string().describe("A short, actionable title for the tip. E.g., 'Negotiate Early Payment Discount'"),
    description: z.string().describe("A 1-2 sentence description explaining the suggestion and its potential impact."),
});

export const GenerateCashOptimizationTipsOutputSchema = z.object({
    tips: z.array(TipSchema).describe("An array of 2-3 actionable cash optimization tips.")
});
export type GenerateCashOptimizationTipsOutput = z.infer<typeof GenerateCashOptimizationTipsOutputSchema>;

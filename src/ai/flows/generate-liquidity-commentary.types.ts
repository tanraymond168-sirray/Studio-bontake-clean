import {z} from 'genkit';

export const GenerateLiquidityCommentaryInputSchema = z.object({
  currentRatio: z.number().describe("The company's current ratio (Current Assets / Current Liabilities)."),
  quickRatio: z.number().describe("The company's quick ratio ((Current Assets - Inventory) / Current Liabilities)."),
  cashRatio: z.number().describe("The company's cash ratio (Cash / Current Liabilities)."),
  cashOnHand: z.number().describe("The company's total cash on hand."),
  monthlyBurn: z.number().describe("The company's average negative cash flow per month (burn rate)."),
});
export type GenerateLiquidityCommentaryInput = z.infer<typeof GenerateLiquidityCommentaryInputSchema>;

export const GenerateLiquidityCommentaryOutputSchema = z.object({
    commentary: z.string().describe("A concise, expert analysis of the liquidity situation. It should be 1-2 sentences."),
    cashRunway: z.string().describe("A calculation and statement of the cash runway in weeks or months. Example: 'Approx. 8 weeks'"),
});
export type GenerateLiquidityCommentaryOutput = z.infer<typeof GenerateLiquidityCommentaryOutputSchema>;

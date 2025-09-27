
'use server';
/**
 * @fileOverview An AI agent that analyzes liquidity ratios and provides financial commentary.
 *
 * - generateLiquidityCommentary - A function that generates the commentary.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {
    GenerateLiquidityCommentaryInputSchema,
    GenerateLiquidityCommentaryOutputSchema,
    type GenerateLiquidityCommentaryInput,
    type GenerateLiquidityCommentaryOutput,
} from './generate-liquidity-commentary.types';


export async function generateLiquidityCommentary(input: GenerateLiquidityCommentaryInput): Promise<GenerateLiquidityCommentaryOutput> {
  return generateLiquidityCommentaryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateLiquidityCommentaryPrompt',
  input: {schema: GenerateLiquidityCommentaryInputSchema},
  output: {schema: GenerateLiquidityCommentaryOutputSchema},
  prompt: `You are an expert financial analyst AI. Your task is to provide concise, actionable commentary on a company's liquidity position based on the provided ratios.

  - A current ratio > 2 is very healthy. 1.5-2 is healthy. 1-1.5 is okay. < 1 is a concern.
  - A quick ratio > 1 is healthy. < 1 means the company relies on inventory to meet short-term obligations.
  - A cash ratio > 0.5 is very strong. 0.2-0.5 is reasonable. < 0.2 may indicate cash flow problems.
  
  Calculate the cash runway in weeks (cashOnHand / (monthlyBurn / 4.33)).
  
  Based on the ratios, provide a 1-2 sentence 'commentary' on the overall liquidity health. If liquidity is tightening, suggest actions like delaying vendor payments or securing a line of credit.

  Ratios:
  - Current Ratio: {{{currentRatio}}}
  - Quick Ratio: {{{quickRatio}}}
  - Cash Ratio: {{{cashRatio}}}
  - Cash on Hand: {{{cashOnHand}}}
  - Monthly Burn: {{{monthlyBurn}}}
  `,
});

const generateLiquidityCommentaryFlow = ai.defineFlow(
  {
    name: 'generateLiquidityCommentaryFlow',
    inputSchema: GenerateLiquidityCommentaryInputSchema,
    outputSchema: GenerateLiquidityCommentaryOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

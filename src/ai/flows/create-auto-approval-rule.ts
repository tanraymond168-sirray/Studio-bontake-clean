'use server';
/**
 * @fileOverview An AI agent that creates structured auto-approval rules from natural language.
 *
 * - createAutoApprovalRule - A function that handles the rule creation process.
 * - CreateAutoApprovalRuleInput - The input type for the createAutoApprovalRule function.
 * - CreateAutoApprovalRuleOutput - The return type for the createAutoApprovalRule function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CreateAutoApprovalRuleInputSchema = z.object({
  description: z
    .string()
    .describe('A natural language description of the auto-approval rule.'),
});
export type CreateAutoApprovalRuleInput = z.infer<typeof CreateAutoApprovalRuleInputSchema>;

const CreateAutoApprovalRuleOutputSchema = z.object({
  name: z.string().describe('A concise name for the rule.'),
  conditions: z
    .string()
    .describe(
      'The structured conditions for the rule in a human-readable format. Use "AND" for multiple conditions. Example: \'Type is "Software" AND Amount is less than $50\''
    ),
});
export type CreateAutoApprovalRuleOutput = z.infer<typeof CreateAutoApprovalRuleOutputSchema>;

export async function createAutoApprovalRule(
  input: CreateAutoApprovalRuleInput
): Promise<CreateAutoApprovalRuleOutput> {
  return createAutoApprovalRuleFlow(input);
}

const prompt = ai.definePrompt({
  name: 'createAutoApprovalRulePrompt',
  input: {schema: CreateAutoApprovalRuleInputSchema},
  output: {schema: CreateAutoApprovalRuleOutputSchema},
  prompt: `You are an expert at converting natural language descriptions into structured business rules for an expense management system.

  Analyze the user's description of an auto-approval rule and convert it into a structured format.

  Description: {{{description}}}

  The output must be a JSON object with two keys:
  1.  'name': A short, descriptive name for the rule (e.g., "Auto-approve software under $50").
  2.  'conditions': A structured string representing the logic. Combine multiple conditions with "AND". The condition should follow the format: [Field] [Operator] [Value].

  Example:
  User Description: "automatically approve any software expenses that are less than 50 dollars"
  Your Output:
  {
    "name": "Auto-approve software under $50",
    "conditions": "Type is \"Software\" AND Amount is less than $50"
  }
  `,
});

const createAutoApprovalRuleFlow = ai.defineFlow(
  {
    name: 'createAutoApprovalRuleFlow',
    inputSchema: CreateAutoApprovalRuleInputSchema,
    outputSchema: CreateAutoApprovalRuleOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

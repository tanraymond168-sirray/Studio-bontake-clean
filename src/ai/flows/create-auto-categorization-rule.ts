'use server';
/**
 * @fileOverview An AI agent that creates structured auto-categorization rules from natural language.
 *
 * - createAutoCategorizationRule - A function that handles the rule creation process.
 * - CreateAutoCategorizationRuleInput - The input type for the createAutoCategorizationRule function.
 * - CreateAutoCategorizationRuleOutput - The return type for the createAutoCategorizationRule function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CreateAutoCategorizationRuleInputSchema = z.object({
  description: z
    .string()
    .describe('A natural language description of the auto-categorization rule.'),
});
export type CreateAutoCategorizationRuleInput = z.infer<typeof CreateAutoCategorizationRuleInputSchema>;

const CreateAutoCategorizationRuleOutputSchema = z.object({
  name: z.string().describe('A concise name for the rule.'),
  conditions: z
    .string()
    .describe(
      'The structured conditions for the rule in a human-readable format. Example: \'Description contains "Uber" OR Payee is "Uber Technologies"\''
    ),
    category: z.string().describe("The expense category to apply when the conditions are met. Must be one of: 'Travel', 'Software', 'Meals', 'Supplies', 'Utilities', 'Other'.")
});
export type CreateAutoCategorizationRuleOutput = z.infer<typeof CreateAutoCategorizationRuleOutputSchema>;

export async function createAutoCategorizationRule(
  input: CreateAutoCategorizationRuleInput
): Promise<CreateAutoCategorizationRuleOutput> {
  return createAutoCategorizationRuleFlow(input);
}

const prompt = ai.definePrompt({
  name: 'createAutoCategorizationRulePrompt',
  input: {schema: CreateAutoCategorizationRuleInputSchema},
  output: {schema: CreateAutoCategorizationRuleOutputSchema},
  prompt: `You are an expert at converting natural language descriptions into structured business rules for an accounting system.

  Analyze the user's description of a bank transaction categorization rule and convert it into a structured format.

  Description: {{{description}}}

  The output must be a JSON object with three keys:
  1.  'name': A short, descriptive name for the rule (e.g., "Categorize Uber as Travel").
  2.  'conditions': A structured string representing the logic. Combine multiple conditions with "OR". The condition should follow the format: [Field] [Operator] [Value]. Supported fields are "Description", "Payee", and "Amount".
  3.  'category': The expense category to assign. You must choose from one of the following options: 'Travel', 'Software', 'Meals', 'Supplies', 'Utilities', 'Other'.

  Example:
  User Description: "for any transaction that has Uber in the description, categorize it as travel"
  Your Output:
  {
    "name": "Categorize Uber as Travel",
    "conditions": "Description contains \"Uber\"",
    "category": "Travel"
  }
  `,
});

const createAutoCategorizationRuleFlow = ai.defineFlow(
  {
    name: 'createAutoCategorizationRuleFlow',
    inputSchema: CreateAutoCategorizationRuleInputSchema,
    outputSchema: CreateAutoCategorizationRuleOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

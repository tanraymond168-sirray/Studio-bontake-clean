
import { z } from 'genkit';

/**
 * @fileOverview Types for the hrPolicyQueryFlow.
 */

export const HrPolicyInputSchema = z.object({
  question: z.string().describe('The user\'s question about HR policies.'),
  companyId: z.string().describe('The ID of the company to search policies for.'),
  userContext: z.object({
      role: z.string().describe("The user's role, e.g., 'Employee', 'Manager'."),
      countryCode: z.string().optional().describe("The user's country code, e.g., 'SG', 'US'."),
  }),
});
export type HrPolicyInput = z.infer<typeof HrPolicyInputSchema>;

export const HrPolicyOutputSchema = z.object({
  answer: z.string().describe('A clear, concise answer to the user\'s question based on the provided policies.'),
  sources: z.array(z.object({
    policyId: z.string().describe('The ID of the source policy document.'),
    title: z.string().describe('The title of the source policy document.'),
  })).describe('An array of policy documents used to formulate the answer.'),
});
export type HrPolicyOutput = z.infer<typeof HrPolicyOutputSchema>;

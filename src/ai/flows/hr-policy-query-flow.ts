
'use server';
/**
 * @fileOverview An AI agent that answers questions about HR policies.
 *
 * - queryHrPolicies - The main flow function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getPolicies, searchPolicies, type Policy } from '@/services/hr-policies';
import { addAuditLog } from '@/services/audit';
import { HrPolicyInputSchema, HrPolicyOutputSchema, type HrPolicyInput, type HrPolicyOutput } from './hr-policy-query-flow.types';


const searchPoliciesTool = ai.defineTool(
    {
        name: 'searchPolicies',
        description: 'Searches the company\'s HR policies based on a query.',
        inputSchema: z.object({
            query: z.string().describe("The search query, which should be keywords from the user's question."),
        }),
        outputSchema: z.array(z.custom<Policy>()),
    },
    async (input, context) => {
        // In a real app, companyId would come from the context auth object
        const { companyId } = context.auth as any;
        return searchPolicies(input.query, companyId);
    }
)


const prompt = ai.definePrompt({
  name: 'hrPolicyQueryPrompt',
  tools: [searchPoliciesTool],
  input: { schema: HrPolicyInputSchema },
  output: { schema: HrPolicyOutputSchema },
  prompt: `You are an expert HR assistant. Your goal is to answer employee questions accurately based *only* on the policy documents provided by the 'searchPolicies' tool.

    User's Question: {{{question}}}
    User's Country: {{{userContext.countryCode}}}
    
    1. First, use the 'searchPolicies' tool to find relevant policy documents. Use keywords from the user's question in your search query.
    2. Analyze the search results. If no relevant policies are found, state that you cannot find an answer in the available documents. DO NOT use your general knowledge.
    3. Formulate a clear and concise answer to the user's question based *strictly* on the content of the provided policies.
    4. You MUST cite your sources. In the 'sources' array, include the 'policyId' and 'title' of every policy document you used to form your answer.
    `,
});

export async function queryHrPolicies(input: HrPolicyInput): Promise<HrPolicyOutput> {
    await addAuditLog({
        companyId: input.companyId,
        user: "user@example.com", // This should be the actual user's email
        action: 'HR_POLICY_QA_RAN',
        entityType: 'AI Assistant',
        entityId: 'hr-policy-copilot',
        details: `User asked: "${input.question}"`,
    });
    
    const llmResponse = await prompt(input, { auth: { companyId: input.companyId } });
    
    return llmResponse.output!;
}


'use server';
/**
 * @fileOverview An AI agent that triages incoming HR cases.
 *
 * - triageHrCase - The main flow function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { searchPolicies, type Policy } from '@/services/hr-policies';
import { addAuditLog } from '@/services/audit';
import { HrCaseTriageInputSchema, HrCaseTriageOutputSchema, type HrCaseTriageInput, type HrCaseTriageOutput } from './hr-case-triage-flow.types';


const searchPoliciesTool = ai.defineTool(
    {
        name: 'searchPolicies',
        description: 'Searches the company\'s HR policies to find relevant documents.',
        inputSchema: z.object({
            query: z.string().describe("Keywords from the user's case description to search for relevant policies."),
        }),
        outputSchema: z.array(z.custom<Policy>()),
    },
    async (input, context) => {
        const { companyId } = context.auth as any;
        return searchPolicies(input.query, companyId);
    }
)


const prompt = ai.definePrompt({
  name: 'hrCaseTriagePrompt',
  tools: [searchPoliciesTool],
  input: { schema: HrCaseTriageInputSchema },
  output: { schema: HrCaseTriageOutputSchema },
  prompt: `You are an expert HR service desk agent. Your task is to triage an incoming employee case.

Case Subject: {{{subject}}}
Case Description: {{{description}}}

1.  **Categorize the case**: Based on the content, assign it to one of the following categories: 'Payroll', 'Leave', 'Benefits', 'Onboarding', or 'General'.
2.  **Set Priority**: Determine the priority. Issues related to pay, benefits, or urgent leave are 'High'. General questions are 'Low'. Everything else is 'Medium'.
3.  **Suggest Knowledge Base Articles**: Use the 'searchPolicies' tool to find relevant HR policy documents. Return up to 2 of the most relevant documents that could help the employee or the HR agent resolve this case.

Return a structured JSON object with the category, priority, and suggested KB articles.
`,
});

export async function triageHrCase(input: HrCaseTriageInput): Promise<HrCaseTriageOutput> {
    const { output } = await prompt(input, { auth: { companyId: input.companyId } });
    
    await addAuditLog({
        companyId: input.companyId,
        user: "AI Assistant",
        action: 'HR_CASE_TRIAGED',
        entityType: 'HR Case',
        entityId: 'new_case',
        details: `AI triaged case "${input.subject}". Category: ${output!.category}, Priority: ${output!.priority}.`,
    });

    return output!;
}

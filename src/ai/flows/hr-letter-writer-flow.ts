
'use server';
/**
 * @fileOverview An AI agent that drafts HR letters.
 *
 * - generateHrLetter - The main flow function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { addAuditLog } from '@/services/audit';
import { getCountryProfile } from '@/services/country-profiles';
import { getPolicies } from '@/services/hr-policies';
import { HrLetterWriterInputSchema, HrLetterWriterOutputSchema, type HrLetterWriterInput, type HrLetterWriterOutput } from './hr-letter-writer-flow.types';


const prompt = ai.definePrompt({
    name: 'hrLetterWriterPrompt',
    input: { schema: HrLetterWriterInputSchema },
    output: { schema: HrLetterWriterOutputSchema },
    prompt: `You are an expert HR professional specializing in drafting clear, compliant, and professional employee letters. Your tone should be formal but empathetic.

    Your task is to draft a/an '{{letterType}}' letter for an employee named {{employeeName}}, who is currently in the position of {{employeePosition}}.

    **Key Instructions:**
    1.  **Use Company Context**: The company's name is "Bontake Inc.".
    2.  **Incorporate Specific Details**: You MUST incorporate the following custom details provided by the user:
        ---
        {{customDetails}}
        ---
    3.  **Ensure Compliance**: The letter should adhere to standard professional and legal practices. For terminations or warnings, be objective and state facts clearly. For promotions, be encouraging and clear about new responsibilities.
    4.  **Format as HTML**: The output must be a well-structured HTML document. Use paragraphs, bold tags for emphasis, and lists where appropriate. DO NOT include <html> or <body> tags.

    Draft the letter based on the type requested.
    -   **Promotion**: Announce the new role, effective date, and new salary/responsibilities.
    -   **Warning**: Clearly state the issue, reference company policy, outline required improvements, and state consequences.
    -   **Termination**: State the termination of employment, effective date, and next steps regarding final pay and exit procedures.
    -   **Employment Verification**: Confirm employment status, start date, and position. Only include salary if explicitly mentioned in the custom details.

    Return a JSON object with a single key, 'letterContent'.
    `,
});

export async function generateHrLetter(input: HrLetterWriterInput): Promise<HrLetterWriterOutput> {
    
    // In a real application, you'd fetch the company ID from the user's session
    const companyId = "C-001"; 

    await addAuditLog({
        companyId,
        user: "AI Assistant",
        action: 'HR_LETTER_GENERATED',
        entityType: 'HR Document',
        entityId: input.letterType,
        details: `AI drafted a ${input.letterType} letter for ${input.employeeName}.`,
    });

    const { output } = await prompt(input);
    return output!;
}

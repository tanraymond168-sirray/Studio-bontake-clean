
'use server';
/**
 * @fileOverview An AI agent that pre-fills onboarding forms from resume text.
 *
 * - prefillOnboardingForm - The main flow function.
 */

import { ai } from '@/ai/genkit';
import { addAuditLog } from '@/services/audit';
import { PrefillOnboardingFormInputSchema, PrefillOnboardingFormOutputSchema, type PrefillOnboardingFormInput, type PrefillOnboardingFormOutput } from './pre-fill-onboarding-form.types';


const prompt = ai.definePrompt({
    name: 'prefillOnboardingFormPrompt',
    input: { schema: PrefillOnboardingFormInputSchema },
    output: { schema: PrefillOnboardingFormOutputSchema },
    prompt: `You are an expert HR data entry specialist. Your task is to accurately extract information from a resume and populate the fields of an onboarding form.

    Analyze the provided resume text and extract the values for the following fields based on their descriptions:
    
    {{#each formSchema}}
    - **{{@key}}**: {{this}}
    {{/each}}
    
    Resume Text:
    ---
    {{{resumeText}}}
    ---
    
    Return a JSON object where the keys are the field IDs and the values are the extracted information. If you cannot find a value for a field, return an empty string for it.
    `,
});

export async function prefillOnboardingForm(input: PrefillOnboardingFormInput): Promise<PrefillOnboardingFormOutput> {
    await addAuditLog({
        companyId: input.companyId,
        user: "AI Assistant",
        action: 'HR_ONBOARDING_PREFILL',
        entityType: 'AI Action',
        entityId: 'prefillOnboardingForm',
        details: 'AI attempted to pre-fill onboarding form data from a resume.',
    });
    const { output } = await prompt(input);
    return output!;
}

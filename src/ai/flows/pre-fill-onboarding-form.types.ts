
import { z } from 'genkit';

/**
 * @fileOverview Types for the prefillOnboardingForm flow.
 */

export const PrefillOnboardingFormInputSchema = z.object({
  resumeText: z.string().describe('The full text content of a resume or CV.'),
  formSchema: z.record(z.string()).describe('A key-value object where keys are the field IDs to extract (e.g., "fullName", "emailAddress") and values are descriptions of what to extract for that field.'),
  companyId: z.string(),
});
export type PrefillOnboardingFormInput = z.infer<typeof PrefillOnboardingFormInputSchema>;

export const PrefillOnboardingFormOutputSchema = z.record(z.string()).describe('A map of form field IDs to the extracted string values.');
export type PrefillOnboardingFormOutput = z.infer<typeof PrefillOnboardingFormOutputSchema>;

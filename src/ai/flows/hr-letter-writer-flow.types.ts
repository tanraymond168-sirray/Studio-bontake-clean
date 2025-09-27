
import { z } from 'genkit';

/**
 * @fileOverview Types for the hrLetterWriterFlow.
 */

export const HrLetterWriterInputSchema = z.object({
  letterType: z.enum(['Promotion', 'Warning', 'Termination', 'Employment Verification']),
  employeeName: z.string(),
  employeePosition: z.string(),
  customDetails: z.string().describe('Any specific details to include, e.g., new salary, reason for warning, effective date.'),
});
export type HrLetterWriterInput = z.infer<typeof HrLetterWriterInputSchema>;

export const HrLetterWriterOutputSchema = z.object({
  letterContent: z.string().describe('The full, professionally drafted letter content in HTML format.'),
});
export type HrLetterWriterOutput = z.infer<typeof HrLetterWriterOutputSchema>;

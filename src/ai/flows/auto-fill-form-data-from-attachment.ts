
'use server';
/**
 * @fileOverview An AI agent that automatically fills form data from uploaded attachments or text descriptions.
 *
 * - autoFillFormDataFromAttachment - A function that handles the form data auto-filling process.
 * - AutoFillFormDataFromAttachmentInput - The input type for the autoFillFormDataFromAttachment function.
 * - AutoFillFormDataFromAttachmentOutput - The return type for the autoFillFormDataFromAttachment function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AutoFillFormDataFromAttachmentInputSchema = z.object({
  attachmentDataUri: z
    .string()
    .optional()
    .describe(
      "The attachment file as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  description: z.string().optional().describe('A text description of the transaction, e.g., from a bank statement.'),
  formFields: z
    .array(z.string())
    .describe('An array of form field names to be filled.'),
});
export type AutoFillFormDataFromAttachmentInput = z.infer<typeof AutoFillFormDataFromAttachmentInputSchema>;

const AutoFillFormDataFromAttachmentOutputSchema = z.record(z.string(), z.string()).describe('A map of form fields to their pre-filled values.');
export type AutoFillFormDataFromAttachmentOutput = z.infer<typeof AutoFillFormDataFromAttachmentOutputSchema>;

export async function autoFillFormDataFromAttachment(input: AutoFillFormDataFromAttachmentInput): Promise<AutoFillFormDataFromAttachmentOutput> {
  return autoFillFormDataFromAttachmentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'autoFillFormDataFromAttachmentPrompt',
  input: {schema: AutoFillFormDataFromAttachmentInputSchema},
  output: {schema: AutoFillFormDataFromAttachmentOutputSchema},
  prompt: `You are an AI assistant specialized in extracting information from documents or predicting form fields from text descriptions.

  Your goal is to populate the following form fields:
  {{#each formFields}}
  - {{this}}
  {{/each}}
  
  For the 'category' field, you must choose from one of the following options: 'travel', 'software', 'meals', 'supplies', 'utilities', 'other'.
  For the 'currency' field, extract the three-letter currency code (e.g., USD, EUR, SGD). If no currency is found, default to USD.

  {{#if attachmentDataUri}}
  Analyze the attached document and extract the values for the fields.
  Attachment: {{media url=attachmentDataUri}}
  {{else if description}}
  Analyze the following transaction description and predict the most likely values for the fields. Focus on predicting the 'category'.
  Description: {{{description}}}
  {{/if}}

  Return a JSON object where the keys are the form field names and the values are the extracted or predicted values. If a field cannot be determined, return an empty string for that field.

  The output must be a valid JSON object.
  `,
});

const autoFillFormDataFromAttachmentFlow = ai.defineFlow(
  {
    name: 'autoFillFormDataFromAttachmentFlow',
    inputSchema: AutoFillFormDataFromAttachmentInputSchema,
    outputSchema: AutoFillFormDataFromAttachmentOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);



'use server';

/**
 * @fileOverview An AI agent to generate tax compliant forms.
 *
 * - generateTaxCompliantForms - A function that handles the tax form generation process.
 * - GenerateTaxCompliantFormsInput - The input type for the generateTaxCompliantForms function.
 * - GenerateTaxCompliantFormsOutput - The return type for the generateTaxCompliantForms function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateTaxCompliantFormsInputSchema = z.object({
  employeeData: z
    .string()
    .describe('A JSON string of employee data including salary, deductions, and personal information.'),
  taxYear: z.string().describe('The tax year for which the form is being generated.'),
  formType: z
    .string()
    .describe(
      'The type of tax form to generate (e.g., IR8A). Must be a supported tax form.'
    ),
  templateContent: z.string().optional().describe('The optional content of the tax form template to be filled out.'),
});
export type GenerateTaxCompliantFormsInput = z.infer<
  typeof GenerateTaxCompliantFormsInputSchema
>;

const GenerateTaxCompliantFormsOutputSchema = z.object({
  taxFormContent: z
    .string()
    .describe('The content of the generated tax form in a suitable format (e.g., HTML).'),
  complianceReport: z
    .string()
    .describe(
      'A report indicating the compliance status of the generated form and any potential issues.'
    ),
});
export type GenerateTaxCompliantFormsOutput = z.infer<
  typeof GenerateTaxCompliantFormsOutputSchema
>;

export async function generateTaxCompliantForms(
  input: GenerateTaxCompliantFormsInput
): Promise<GenerateTaxCompliantFormsOutput> {
  return generateTaxCompliantFormsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateTaxCompliantFormsPrompt',
  input: {schema: GenerateTaxCompliantFormsInputSchema},
  output: {schema: GenerateTaxCompliantFormsOutputSchema},
  prompt: `You are an expert in generating tax-compliant forms for HR departments. Your task is to take structured employee data and a tax form template, and produce a completed, compliant tax form as an HTML document.

You will be given:
1.  **Employee Data**: Key-value pairs of employee information in a JSON string.
2.  **Tax Year**: The relevant tax year.
3.  **Form Type**: The name of the tax form.
4.  **Template Content**: The raw text or markup of the form template. This may be a binary file's text representation. Analyze it for structure and placeholders.

Your instructions are:
1.  Analyze the provided **Template Content** to understand its structure and identify placeholders (e.g., {{employee_name}}, [S1], __SALARY__).
2.  Parse the structured **Employee Data**.
3.  Map the employee data to the corresponding placeholders.
4.  Generate the final \`taxFormContent\` as a well-structured **HTML document**. This HTML should be suitable for copying and pasting directly into a Microsoft Word document, preserving tables, lists, and formatting.
5.  Ensure the generated form is fully compliant with all relevant tax regulations for the specified **Form Type** and **Tax Year**.
6.  Generate a brief \`complianceReport\` confirming that the form was filled according to the template and regulations.

{{#if templateContent}}
**Template to use (analyze for structure):**
\`\`\`
{{{templateContent}}}
\`\`\`
{{else}}
You must generate the content for the specified form type from scratch based on your knowledge, as no template was provided.
{{/if}}

**Data to Fill:**
- **Employee Data:** {{{employeeData}}}
- **Tax Year:** {{{taxYear}}}
- **Form Type:** {{{formType}}}

Produce the output as a single JSON object containing \`taxFormContent\` (as HTML) and \`complianceReport\`.
`,
});

const generateTaxCompliantFormsFlow = ai.defineFlow(
  {
    name: 'generateTaxCompliantFormsFlow',
    inputSchema: GenerateTaxCompliantFormsInputSchema,
    outputSchema: GenerateTaxCompliantFormsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);


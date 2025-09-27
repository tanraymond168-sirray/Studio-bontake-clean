'use server';
/**
 * @fileOverview An AI agent that refines announcements.
 *
 * - refineAnnouncement - A function that handles the announcement refinement process.
 * - RefineAnnouncementInput - The input type for the refineAnnouncement function.
 * - RefineAnnouncementOutput - The return type for the refineAnnouncement function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RefineAnnouncementInputSchema = z.object({
  title: z.string().describe('The title of the announcement.'),
  content: z.string().describe('The content of the announcement.'),
});
export type RefineAnnouncementInput = z.infer<typeof RefineAnnouncementInputSchema>;

const RefineAnnouncementOutputSchema = z.object({
  refinedTitle: z.string().describe('The AI-refined title for the announcement.'),
  refinedContent: z.string().describe('The AI-refined content for the announcement.'),
});
export type RefineAnnouncementOutput = z.infer<typeof RefineAnnouncementOutputSchema>;

export async function refineAnnouncement(
  input: RefineAnnouncementInput
): Promise<RefineAnnouncementOutput> {
  return refineAnnouncementFlow(input);
}

const prompt = ai.definePrompt({
  name: 'refineAnnouncementPrompt',
  input: {schema: RefineAnnouncementInputSchema},
  output: {schema: RefineAnnouncementOutputSchema},
  prompt: `You are a corporate communications expert. Your task is to refine the following announcement to make it more professional, clear, and concise.

  Original Title: {{{title}}}
  Original Content: {{{content}}}

  Return a JSON object with 'refinedTitle' and 'refinedContent' keys containing the improved text.
  `,
});

const refineAnnouncementFlow = ai.defineFlow(
  {
    name: 'refineAnnouncementFlow',
    inputSchema: RefineAnnouncementInputSchema,
    outputSchema: RefineAnnouncementOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

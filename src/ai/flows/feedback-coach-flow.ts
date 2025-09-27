
'use server';
/**
 * @fileOverview An AI agent that helps managers write better performance feedback.
 *
 * - coachFeedback - The main flow function.
 */

import { ai } from '@/ai/genkit';
import { addAuditLog } from '@/services/audit';
import { FeedbackCoachInputSchema, FeedbackCoachOutputSchema, type FeedbackCoachInput, type FeedbackCoachOutput } from './feedback-coach-flow.types';

const prompt = ai.definePrompt({
    name: 'feedbackCoachPrompt',
    input: { schema: FeedbackCoachInputSchema },
    output: { schema: FeedbackCoachOutputSchema },
    prompt: `You are an expert HR business partner and executive coach. Your task is to transform a manager's raw, potentially biased feedback notes into constructive, actionable, and professionally phrased feedback.

    The feedback should follow the Situation-Behavior-Impact (SBI) model where appropriate:
    1.  **Situation:** Describe the specific context.
    2.  **Behavior:** Describe the observable actions.
    3.  **Impact:** Explain the effect of the behavior.

    **Key instructions:**
    - Remove subjective or biased language (e.g., "lazy", "not a team player").
    - Focus on observable behaviors and their concrete impact.
    - Frame criticism constructively, suggesting areas for development.
    - Ensure the tone is professional, supportive, and motivating.
    - Do not invent new facts. Base the refined feedback strictly on the provided notes.

    **Manager's Raw Notes:**
    ---
    {{{rawFeedback}}}
    ---
    
    Return a JSON object with a single key, 'refinedFeedback', containing the improved feedback text.
    `,
});

export async function coachFeedback(input: FeedbackCoachInput): Promise<FeedbackCoachOutput> {
    await addAuditLog({
        companyId: input.companyId,
        user: "AI Assistant",
        action: 'HR_FEEDBACK_COACHED',
        entityType: 'AI Action',
        entityId: 'feedbackCoach',
        details: 'AI provided assistance for refining performance feedback.',
    });
    const { output } = await prompt(input);
    return output!;
}


import { z } from 'genkit';

/**
 * @fileOverview Types for the hrCaseTriageFlow.
 */

export const HrCaseTriageInputSchema = z.object({
  subject: z.string().describe('The subject line of the HR case/ticket.'),
  description: z.string().describe('The full body or description of the case.'),
  companyId: z.string(),
  employeeContext: z.object({
    id: z.string(),
    role: z.string(),
  }),
});
export type HrCaseTriageInput = z.infer<typeof HrCaseTriageInputSchema>;

export const HrCaseTriageOutputSchema = z.object({
  category: z.enum(['Payroll', 'Leave', 'Benefits', 'Onboarding', 'General']).describe('The best category for this case.'),
  priority: z.enum(['High', 'Medium', 'Low']).describe('The priority level for this case. Payroll and benefits issues are usually High priority.'),
  suggestedKB: z.array(z.object({
    policyId: z.string(),
    title: z.string(),
  })).describe('An array of relevant knowledge base articles/policies that might help resolve the case.'),
});
export type HrCaseTriageOutput = z.infer<typeof HrCaseTriageOutputSchema>;

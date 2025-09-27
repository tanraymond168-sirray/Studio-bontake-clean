
import {z} from 'genkit';

/**
 * @fileOverview Types and schemas for the queryAuditTrailFlow.
 * This file does not contain server-side logic and is safe for client-side imports.
 */

export const QueryAuditTrailInputSchema = z.object({
  query: z.string().describe('The natural language query about the audit trail.'),
});
export type QueryAuditTrailInput = z.infer<typeof QueryAuditTrailInputSchema>;

export const LogEntrySchema = z.object({
    id: z.string(),
    timestamp: z.string(),
    user: z.string(),
    action: z.string(),
    entityType: z.string(),
    entityId: z.string(),
    details: z.string(),
});

export const QueryAuditTrailOutputSchema = z.object({
    logs: z.array(LogEntrySchema).describe('A list of relevant audit log entries.'),
});
export type QueryAuditTrailOutput = z.infer<typeof QueryAuditTrailOutputSchema>;

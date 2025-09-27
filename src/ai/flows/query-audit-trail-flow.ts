
'use server';
/**
 * @fileOverview An AI agent that queries the audit trail.
 *
 * - queryAuditTrail - A function that handles querying the audit trail.
 */

import {ai} from '@/ai/genkit';
import { getAuditLogs as getLogsFromService } from '@/services/audit';
import {z} from 'genkit';
import { 
    QueryAuditTrailInputSchema,
    QueryAuditTrailOutputSchema,
    type QueryAuditTrailInput,
    type QueryAuditTrailOutput,
    LogEntrySchema
} from './query-audit-trail-flow.types';


const getAuditLogsTool = ai.defineTool(
    {
        name: 'getAuditLogs',
        description: 'Retrieves audit logs based on filters. The primary tool for answering questions about user actions.',
        inputSchema: z.object({
            user: z.string().optional().describe('The email or name of the user to filter by.'),
            action: z.string().optional().describe('The action to filter by (e.g., CREATE, UPDATE, APPROVE).'),
            entityType: z.string().optional().describe('The type of entity to filter by (e.g., User, Expense, Role).'),
            startDate: z.string().optional().describe('The start date for the logs in ISO 8601 format.'),
            endDate: z.string().optional().describe('The end date for the logs in ISO 8601 format.'),
        }),
        outputSchema: z.array(z.object({
            id: z.string(),
            timestamp: z.string(),
            user: z.string(),
            action: z.string(),
            entityType: z.string(),
            entityId: z.string(),
            details: z.string(),
        })),
    },
    async (input, context) => {
        if (!context || !context.auth) {
            throw new Error("User authentication context is required.");
        }
        const { companyId } = context.auth as any;
        return getLogsFromService({ companyId, ...input });
    }
)


export async function queryAuditTrail(input: QueryAuditTrailInput, context?: any): Promise<QueryAuditTrailOutput> {
  return queryAuditTrailFlow(input, context);
}

const prompt = ai.definePrompt({
  name: 'queryAuditTrailPrompt',
  input: {schema: QueryAuditTrailInputSchema},
  output: {schema: QueryAuditTrailOutputSchema},
  tools: [getAuditLogsTool],
  prompt: `You are an AI assistant specialized in querying and interpreting audit trails for a financial software platform.
Your task is to use the available tools to find relevant audit logs based on the user's query and return them in a structured format.

If the user asks "What did [user] do?", you should use the getAuditLogs tool to find their actions.
If the query is vague, use your best judgment to filter the logs. For instance, a query about "yesterday" should be translated into the correct date range.

User Query: {{{query}}}

Analyze the user's query, call the getAuditLogs tool with the appropriate filters, and return the results.
`,
});

const queryAuditTrailFlow = ai.defineFlow(
  {
    name: 'queryAuditTrailFlow',
    inputSchema: QueryAuditTrailInputSchema,
    outputSchema: QueryAuditTrailOutputSchema,
  },
  async (input, context) => {
    const llmResponse = await prompt(input, context);
    const toolCalls = llmResponse.toolCalls();

    if (toolCalls.length === 0) {
        // If the model doesn't call a tool, maybe it's a direct answer or it needs more info.
        // For this flow, we will assume it should always find logs.
        return { logs: [] };
    }

    const toolOutputs = await Promise.all(
        toolCalls.map(async (call) => {
            const toolOutput = await call.run(context);
            return toolOutput;
        })
    );

    // Assuming the tool returns the logs in the correct format.
    const logs = toolOutputs.flat() as z.infer<typeof LogEntrySchema>[];

    return { logs };
  }
);

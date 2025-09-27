
import {z} from 'genkit';

const SourceEnum = z.enum(['AR', 'AP', 'Payroll', 'Loan']);

const FlowItemSchema = z.object({
  source: SourceEnum.describe("The source of the cash flow item."),
  date: z.string().describe("The expected date of the cash flow. ISO 8601 format."),
  amount: z.number().describe("The amount of the transaction."),
  description: z.string().describe("A brief description of the item."),
});

export const GenerateCashFlowForecastInputSchema = z.object({
  companyId: z.string().describe("The ID of the company for which to generate the forecast."),
  currentCashBalance: z.number().describe("The starting cash balance."),
  sources: z.array(SourceEnum).describe("An array of sources to include in the forecast."),
  inflows: z.array(FlowItemSchema).optional().describe("An array of expected cash inflows."),
  outflows: z.array(FlowItemSchema).optional().describe("An array of expected cash outflows."),
});
export type GenerateCashFlowForecastInput = z.infer<typeof GenerateCashFlowForecastInputSchema>;

const ForecastPointSchema = z.object({
    week: z.string().describe("The week number, e.g., 'Week 1', 'Week 2'."),
    inflows: z.number().describe("Total cash inflows for the week."),
    outflows: z.number().describe("Total cash outflows for the week (as a positive number)."),
    netFlow: z.number().describe("The net cash flow for the week (inflows - outflows)."),
    projectedBalance: z.number().describe("The projected cash balance at the end of that week."),
});
export type ForecastPoint = z.infer<typeof ForecastPointSchema>;

export const GenerateCashFlowForecastOutputSchema = z.object({
    forecast: z.array(ForecastPointSchema).describe("An array of 13 weekly forecast points.")
});
export type GenerateCashFlowForecastOutput = z.infer<typeof GenerateCashFlowForecastOutputSchema>;


// Types for Scenario Planning
export const ScenarioSchema = z.object({
    type: z.enum(['DelayAP', 'RevenueDrop', 'LoanReschedule', 'Custom']),
    params: z.record(z.any()),
});
export type Scenario = z.infer<typeof ScenarioSchema>;

export const GenerateCashFlowScenarioInputSchema = z.object({
    companyId: z.string(),
    currentCashBalance: z.number(),
    sources: z.array(SourceEnum),
    scenario: ScenarioSchema,
});
export type GenerateCashFlowScenarioInput = z.infer<typeof GenerateCashFlowScenarioInputSchema>;


export const ScenarioCommentaryInputSchema = z.object({
    baseForecast: z.array(ForecastPointSchema),
    scenarioForecast: z.array(ForecastPointSchema),
    scenario: ScenarioSchema,
});

export const ScenarioCommentaryOutputSchema = z.object({
    commentary: z.string().describe("A 2-3 sentence expert analysis comparing the base and scenario forecasts, explaining the impact on liquidity and cash runway."),
});
export type ScenarioCommentaryOutput = z.infer<typeof ScenarioCommentaryOutputSchema>;


export const GenerateCashFlowScenarioOutputSchema = z.object({
    baseForecast: z.array(ForecastPointSchema),
    scenarioForecast: z.array(ForecastPointSchema),
    commentary: z.string(),
});
export type GenerateCashFlowScenarioOutput = z.infer<typeof GenerateCashFlowScenarioOutputSchema>;

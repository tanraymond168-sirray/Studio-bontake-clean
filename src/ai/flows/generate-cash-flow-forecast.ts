
'use server';
/**
 * @fileOverview An AI agent that generates a 13-week cash flow forecast.
 *
 * - generateCashFlowForecast - A function that generates the forecast.
 * - generateCashFlowScenario - A function that simulates a what-if scenario.
 */

import {ai} from '@/ai/genkit';
import {
  GenerateCashFlowForecastInputSchema,
  GenerateCashFlowForecastOutputSchema,
  GenerateCashFlowScenarioInputSchema,
  GenerateCashFlowScenarioOutputSchema,
  ScenarioCommentaryInputSchema,
  ScenarioCommentaryOutputSchema,
  type GenerateCashFlowForecastInput,
  type GenerateCashFlowForecastOutput,
  type GenerateCashFlowScenarioInput,
  type GenerateCashFlowScenarioOutput,
  type Scenario,
} from './generate-cash-flow-forecast.types';
import { getARAgingReport } from '@/services/ar-aging';
import { getAPAgingReport } from '@/services/ap-aging';
import { getUpcomingPayrollRuns } from '@/services/payroll';
import { getLoanSchedule } from '@/services/loans';
import { addAuditLog } from '@/services/audit';
import { addDays, parseISO } from 'date-fns';

export async function generateCashFlowForecast(input: GenerateCashFlowForecastInput): Promise<GenerateCashFlowForecastOutput> {
    
    const [arReport, apReport, payrollRuns, loanSchedule] = await Promise.all([
        getARAgingReport(input.companyId, new Date()),
        getAPAgingReport(input.companyId),
        getUpcomingPayrollRuns(input.companyId),
        getLoanSchedule(input.companyId),
    ]);

    const inflows = [
        ...Object.values(arReport.buckets).flatMap(bucket => 
            bucket.invoices.map(inv => ({
                source: 'AR' as const,
                date: inv.dueDate || inv.transactionDate,
                amount: inv.amountDue || inv.convertedAmount,
                description: `Invoice ${inv.id} from ${inv.merchant}`
            }))
        ),
        ...loanSchedule.filter(item => item.type === 'disbursement').map(item => ({
            source: 'Loan' as const,
            date: item.date,
            amount: item.amount,
            description: `Loan disbursement: ${item.description}`
        })),
    ];

    const outflows = [
        ...apReport.map(bill => ({
            source: 'AP' as const,
            date: bill.dueDate,
            amount: bill.amountDue,
            description: `Bill to ${bill.vendor}`
        })),
        ...payrollRuns.map(run => ({
            source: 'Payroll' as const,
            date: run.payDate,
            amount: run.netPay,
            description: `Payroll for ${run.payPeriod}`
        })),
        ...loanSchedule.filter(item => item.type === 'repayment').map(item => ({
            source: 'Loan' as const,
            date: item.date,
            amount: item.amount,
            description: `Loan repayment: ${item.description}`
        }))
    ];
    
    const filteredInflows = inflows.filter(i => input.sources.includes(i.source));
    const filteredOutflows = outflows.filter(o => input.sources.includes(o.source));


    const fullInput = {
      ...input,
      inflows: filteredInflows,
      outflows: filteredOutflows,
    };
    
    await addAuditLog({
        companyId: input.companyId,
        user: "system",
        action: 'CASH_FORECAST_GENERATED',
        entityType: 'Report',
        entityId: 'Cash Flow Forecast',
        details: `Generated forecast including ${filteredInflows.length} inflows and ${filteredOutflows.length} outflows.`,
    });

    return generateCashFlowForecastFlow(fullInput);
}

const prompt = ai.definePrompt({
  name: 'generateCashFlowForecastPrompt',
  input: {schema: GenerateCashFlowForecastInputSchema},
  output: {schema: GenerateCashFlowForecastOutputSchema},
  prompt: `You are an expert financial analyst AI. Your task is to generate a 13-week rolling cash flow forecast.

  You will be given the current cash balance, a list of cash inflows, and a list of cash outflows.

  Today's date is {{currentDate}}.

  1. Start with the 'currentCashBalance'.
  2. For each of the next 13 weeks, project the ending cash balance.
  3. For each week, sum up all 'inflows' and 'outflows' that fall within that week's date range, based on their 'date'.
  4. Calculate the net cash flow for each week and adjust the balance accordingly.
  
  The final output must be a JSON object containing a 'forecast' array with 13 data points. 
  Each data point should have:
  - 'week' (e.g., "Week 1").
  - 'inflows' (total inflows for that week).
  - 'outflows' (total outflows for that week, as a positive number).
  - 'netFlow' (inflows - outflows).
  - 'projectedBalance' (the ending cash balance for that week).

  Current Cash Balance: {{{currentCashBalance}}}

  Cash Inflows:
  {{{json inflows}}}

  Cash Outflows:
  {{{json outflows}}}
  `,
});

const generateCashFlowForecastFlow = ai.defineFlow(
  {
    name: 'generateCashFlowForecastFlow',
    inputSchema: GenerateCashFlowForecastInputSchema,
    outputSchema: GenerateCashFlowForecastOutputSchema,
  },
  async input => {
    const {output} = await prompt({...input, currentDate: new Date().toDateString() });
    return output!;
  }
);


// Scenario Planning Flow

export async function generateCashFlowScenario(input: GenerateCashFlowScenarioInput): Promise<GenerateCashFlowScenarioOutput> {
    const { companyId, scenario } = input;

    // 1. Generate the base forecast
    const baseForecastOutput = await generateCashFlowForecast(input);
    const baseForecast = baseForecastOutput.forecast;

    // 2. Apply scenario to generate a modified forecast
    const scenarioForecastOutput = await generateModifiedForecast(input);
    const scenarioForecast = scenarioForecastOutput.forecast;

    // 3. Get AI commentary on the scenario
    const commentaryOutput = await generateScenarioCommentary({ baseForecast, scenarioForecast, scenario });

    await addAuditLog({
        companyId: companyId,
        user: "system", // In a real app, this would be the current user
        action: 'CASH_SCENARIO_RUN',
        entityType: 'Report',
        entityId: 'Cash Flow Scenario',
        details: `Ran scenario: ${scenario.type} with params ${JSON.stringify(scenario.params)}`,
    });

    return {
        baseForecast,
        scenarioForecast,
        commentary: commentaryOutput.commentary,
    };
}


const generateModifiedForecast = ai.defineFlow(
  {
    name: 'generateModifiedForecastFlow',
    inputSchema: GenerateCashFlowScenarioInputSchema,
    outputSchema: GenerateCashFlowForecastOutputSchema,
  },
  async ({ scenario, ...rest }) => {
    
    // Fetch base data
    const [arReport, apReport, payrollRuns, loanSchedule] = await Promise.all([
        getARAgingReport(rest.companyId, new Date()),
        getAPAgingReport(rest.companyId),
        getUpcomingPayrollRuns(rest.companyId),
        getLoanSchedule(rest.companyId),
    ]);

    let inflows = [
        ...Object.values(arReport.buckets).flatMap(bucket => bucket.invoices.map(inv => ({ source: 'AR' as const, date: inv.dueDate || inv.transactionDate, amount: inv.amountDue || inv.convertedAmount, description: `Invoice ${inv.id} from ${inv.merchant}` }))),
        ...loanSchedule.filter(item => item.type === 'disbursement').map(item => ({ source: 'Loan' as const, date: item.date, amount: item.amount, description: `Loan disbursement: ${item.description}` })),
    ];
    let outflows = [
        ...apReport.map(bill => ({ source: 'AP' as const, date: bill.dueDate, amount: bill.amountDue, description: `Bill to ${bill.vendor}`})),
        ...payrollRuns.map(run => ({ source: 'Payroll' as const, date: run.payDate, amount: run.netPay, description: `Payroll for ${run.payPeriod}`})),
        ...loanSchedule.filter(item => item.type === 'repayment').map(item => ({ source: 'Loan' as const, date: item.date, amount: item.amount, description: `Loan repayment: ${item.description}`})),
    ];

    // Apply scenario modifications
    switch(scenario.type) {
        case 'DelayAP':
            const delayDays = scenario.params.days as number;
            outflows = outflows.map(o => o.source === 'AP' ? { ...o, date: addDays(parseISO(o.date), delayDays).toISOString() } : o);
            break;
        case 'RevenueDrop':
             const dropPercent = (scenario.params.percent as number) / 100;
             inflows = inflows.map(i => i.source === 'AR' ? { ...i, amount: i.amount * (1 - dropPercent) } : i);
            break;
        case 'LoanReschedule':
            // This is a placeholder for more complex logic
            outflows = outflows.filter(o => o.source !== 'Loan');
            break;
    }

    const filteredInflows = inflows.filter(i => rest.sources.includes(i.source));
    const filteredOutflows = outflows.filter(o => rest.sources.includes(o.source));

    const modifiedInput = { ...rest, inflows: filteredInflows, outflows: filteredOutflows };
    
    // Call the original forecast prompt with modified data
    const { output } = await prompt({...modifiedInput, currentDate: new Date().toDateString() });
    return output!;
  }
);


const generateScenarioCommentaryPrompt = ai.definePrompt({
    name: 'generateScenarioCommentaryPrompt',
    input: { schema: ScenarioCommentaryInputSchema },
    output: { schema: ScenarioCommentaryOutputSchema },
    prompt: `You are an expert CFO AI advisor. Analyze the difference between a base cash flow forecast and a new scenario.
    
    Scenario: '{{scenario.type}}' with parameters {{json scenario.params}}.

    Base Forecast Summary:
    - Starting Balance: {{{baseForecast.0.projectedBalance}}}
    - Ending Balance (Week 13): {{{baseForecast.12.projectedBalance}}}

    Scenario Forecast Summary:
    - Starting Balance: {{{scenarioForecast.0.projectedBalance}}}
    - Ending Balance (Week 13): {{{scenarioForecast.12.projectedBalance}}}

    Based on the changes, provide a concise, 2-3 sentence commentary. Explain the impact on the company's liquidity and cash runway. For example, if delaying payables improves the short-term cash balance, mention that. If a revenue drop significantly shortens the runway, highlight the risk.
    `,
});


const generateScenarioCommentary = ai.defineFlow({
    name: 'generateScenarioCommentaryFlow',
    inputSchema: ScenarioCommentaryInputSchema,
    outputSchema: ScenarioCommentaryOutputSchema,
}, async (input) => {
    const { output } = await generateScenarioCommentaryPrompt(input);
    return output!;
});

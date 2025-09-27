
"use client";

import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableHeader,
  TableHead,
} from "@/components/ui/table";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Download, Bot, Loader2, LineChart, AlertCircle, BarChart3, TrendingUp, Info, ShieldCheck, Lightbulb, TrendingDown, Wallet, Briefcase, FileText, Activity } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { calculateCashFlow, type CashFlowStatement, type CashFlowCategory } from "@/services/cashflow";
import Link from "next/link";
import { useUser } from "@/contexts/user-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Bar, BarChart as RechartsBarChart, ComposedChart } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { getReimbursements } from "@/services/reimbursement";
import { generateCashFlowForecast, generateCashFlowScenario } from "@/ai/flows/generate-cash-flow-forecast";
import { type GenerateCashFlowForecastOutput, type GenerateCashFlowScenarioOutput, type ForecastPoint } from "@/ai/flows/generate-cash-flow-forecast.types";
import { addAuditLog } from "@/services/audit";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { hasAICapability } from "@/services/permissions";
import { format, addWeeks } from "date-fns";
import { Input } from "@/components/ui/input";
import { generateLiquidityCommentary } from "@/ai/flows/generate-liquidity-commentary";
import { generateCashOptimizationTips } from "@/ai/flows/generate-cash-optimization-tips";
import { getAPAgingReport } from "@/services/ap-aging";
import { getARAgingReport } from "@/services/ar-aging";
import type { GenerateLiquidityCommentaryOutput } from "@/ai/flows/generate-liquidity-commentary.types";
import type { GenerateCashOptimizationTipsOutput } from "@/ai/flows/generate-cash-optimization-tips.types";


const formatCurrency = (value: number) => {
    const formatted = Math.abs(value).toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return value < 0 ? `(${formatted})` : formatted;
};

const CashFlowSection = ({ category }: { category: CashFlowCategory }) => (
    <AccordionItem value={category.name}>
        <AccordionTrigger className="text-base font-semibold hover:no-underline">
            <div className="flex justify-between w-full pr-4">
                <span>{category.name}</span>
                <span className="font-mono">{formatCurrency(category.total)}</span>
            </div>
        </AccordionTrigger>
        <AccordionContent>
            <div className="border-t">
                <Table>
                    <TableBody>
                        {category.items.map((item, index) => (
                            <TableRow key={index}>
                                <TableCell className="pl-8">
                                    {item.href ? (
                                        <Link href={item.href} className="text-primary hover:underline">{item.label}</Link>
                                    ) : (
                                        item.label
                                    )}
                                </TableCell>
                                <TableCell className="text-right font-mono">{formatCurrency(item.amount)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </AccordionContent>
    </AccordionItem>
);

const SummaryRow = ({ label, value, isBold = false }: { label: string, value: number, isBold?: boolean }) => (
    <div className={`flex justify-between items-center py-2 ${isBold ? 'font-bold text-lg' : ''}`}>
        <span>{label}</span>
        <span className="font-mono">{formatCurrency(value)}</span>
    </div>
)

const CashFlowStatementTab = () => {
    const { allCompanies, companyId: currentCompanyContext, setCompanyId } = useUser();
    const { toast } = useToast();
    const [statement, setStatement] = React.useState<CashFlowStatement | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);
    const [selectedView, setSelectedView] = React.useState<string>(currentCompanyContext);

    React.useEffect(() => {
        const fetchData = async () => {
            if(!selectedView) return;
            setIsLoading(true);
            try {
                const companyToFetch = selectedView === 'consolidated' ? undefined : selectedView;
                const data = await calculateCashFlow(companyToFetch);
                setStatement(data);
            } catch (error) {
                console.error("Failed to calculate cash flow:", error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchData();
    }, [selectedView]);

    const handleExport = (format: 'PDF' | 'Excel') => {
        toast({
            title: `Exporting ${format}`,
            description: `Your cash flow statement is being generated as a ${format} file.`,
        });
    };

     if (isLoading) {
        return <Skeleton className="h-[600px] w-full" />;
    }
    
    if (!statement) {
        return <div>Error loading cash flow statement.</div>
    }

    const companyOptions = [...allCompanies, { id: 'consolidated', name: 'Consolidated View' }];

    return (
        <Card className="max-w-4xl mx-auto">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>Cash Flow Statement</CardTitle>
                        <CardDescription>An overview of the movement of cash within the business.</CardDescription>
                    </div>
                     <div className="flex items-center gap-2">
                        <Select value={selectedView} onValueChange={setSelectedView}>
                            <SelectTrigger className="w-[220px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {companyOptions.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Button variant="outline" onClick={() => handleExport('Excel')}><Download className="mr-2 h-4 w-4" /> Export CSV</Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <Accordion type="multiple" defaultValue={[statement.operatingActivities.name]} className="w-full">
                    <CashFlowSection category={statement.operatingActivities} />
                    <CashFlowSection category={statement.investingActivities} />
                    <CashFlowSection category={statement.financingActivities} />
                </Accordion>
                <div className="mt-6 pt-4 border-t space-y-2">
                    <SummaryRow label="Net Increase/Decrease in Cash" value={statement.netCashFlow} />
                    <SummaryRow label="Cash at Beginning of Period" value={statement.cashAtBeginning} />
                    <div className="border-b border-dashed"></div>
                    <SummaryRow label="Cash at End of Period" value={statement.cashAtEnd} isBold />
                </div>
            </CardContent>
        </Card>
    );
}

type ForecastSource = 'AR' | 'AP' | 'Payroll' | 'Loan';

const CashFlowForecastTab = () => {
    const { companyId } = useUser();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = React.useState(false);
    const [forecast, setForecast] = React.useState<GenerateCashFlowForecastOutput['forecast'] | null>(null);
    const [sources, setSources] = React.useState<ForecastSource[]>(['AR', 'AP', 'Payroll']);

    const handleGenerateForecast = async () => {
        if(!companyId) return;
        setIsLoading(true);
        setForecast(null);
        try {
            const result = await generateCashFlowForecast({
                companyId,
                currentCashBalance: 250000, // This would come from a service
                sources,
            });
            setForecast(result.forecast);
        } catch (error) {
            console.error("Failed to generate forecast:", error);
            toast({ title: "Error", description: "Could not generate forecast.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }
    
    const handleExport = async () => {
        if (!forecast || !companyId) return;

        await addAuditLog({
            companyId,
            user: "admin@example.com",
            action: "CASH_FORECAST_EXPORTED",
            entityType: "Report",
            entityId: "Cash Flow Forecast",
            details: `Exported 13-week cash flow forecast.`,
        });

        const headers = ["Week", "Start Date", "End Date", "Inflows", "Outflows", "Net Flow", "Ending Balance"];
        const csvRows = [
            headers.join(','),
            ...forecast.map((weekData, i) => {
                const startDate = format(addWeeks(new Date(), i), 'yyyy-MM-dd');
                const endDate = format(addWeeks(new Date(), i + 1), 'yyyy-MM-dd');
                return [
                    weekData.week,
                    startDate,
                    endDate,
                    weekData.inflows.toFixed(2),
                    weekData.outflows.toFixed(2),
                    weekData.netFlow.toFixed(2),
                    weekData.projectedBalance.toFixed(2),
                ].join(',');
            })
        ];

        const csvContent = csvRows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'cash_flow_forecast.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        toast({ title: "Export Started", description: "Your forecast is being downloaded." });
    }

    const sourceOptions: {id: ForecastSource, label: string}[] = [
        { id: 'AR', label: 'A/R Inflows' },
        { id: 'AP', label: 'A/P Outflows' },
        { id: 'Payroll', label: 'Payroll' },
        { id: 'Loan', label: 'Loan Schedules' },
    ];
    
    const chartConfig = {
      inflows: { label: 'Inflows', color: 'hsl(var(--chart-1))' },
      outflows: { label: 'Outflows', color: 'hsl(var(--chart-2))' },
      netFlow: { label: 'Net Flow', color: 'hsl(var(--chart-3))' },
    };

    return (
        <Card className="max-w-4xl mx-auto">
             <CardHeader>
                <CardTitle>AI-Powered Cash Flow Forecast</CardTitle>
                <CardDescription>A 13-week rolling forecast based on open invoices, bills, and recurring expenses.</CardDescription>
            </CardHeader>
            <CardContent>
                <Card className="mb-6 bg-muted/50">
                    <CardHeader>
                        <CardTitle className="text-lg">Forecast Configuration</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label className="font-semibold">Include Data Sources</Label>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
                                {sourceOptions.map(opt => (
                                    <div key={opt.id} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={`source-${opt.id}`}
                                            checked={sources.includes(opt.id)}
                                            onCheckedChange={(checked) => {
                                                setSources(prev => 
                                                    checked ? [...prev, opt.id] : prev.filter(s => s !== opt.id)
                                                )
                                            }}
                                        />
                                        <Label htmlFor={`source-${opt.id}`} className="font-normal">{opt.label}</Label>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <Button onClick={handleGenerateForecast} disabled={isLoading}>
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bot className="mr-2 h-4 w-4"/>}
                                Generate Forecast
                            </Button>
                        </div>
                    </CardContent>
                </Card>
                 {isLoading ? (
                    <div className="h-[350px] w-full flex items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                 ) : forecast ? (
                    <div className="space-y-6">
                        <ChartContainer config={chartConfig} className="h-[300px] w-full">
                           <RechartsBarChart data={forecast} accessibilityLayer>
                                <CartesianGrid vertical={false} />
                                <XAxis dataKey="week" tickLine={false} axisLine={false} tickMargin={8} />
                                <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `$${value / 1000}k`} />
                                <ChartTooltip content={<ChartTooltipContent />} />
                                <Legend />
                                <Bar dataKey="inflows" fill="var(--color-inflows)" radius={4} />
                                <Bar dataKey="outflows" fill="var(--color-outflows)" radius={4} />
                           </RechartsBarChart>
                        </ChartContainer>
                        <div>
                            <div className="flex items-center justify-between">
                                <h3 className="font-semibold">Forecast Details</h3>
                                <Button variant="outline" size="sm" onClick={handleExport}><Download className="mr-2 h-4 w-4"/>Export CSV</Button>
                            </div>
                            <div className="rounded-md border mt-2">
                                <Table>
                                    <TableHeader><TableRow>
                                        <TableHead>Week</TableHead>
                                        <TableHead className="text-right">Inflows</TableHead>
                                        <TableHead className="text-right">Outflows</TableHead>
                                        <TableHead className="text-right">Net Flow</TableHead>
                                        <TableHead className="text-right">Ending Balance</TableHead>
                                    </TableRow></TableHeader>
                                    <TableBody>
                                        {forecast.map(week => (
                                            <TableRow key={week.week}>
                                                <TableCell>{week.week}</TableCell>
                                                <TableCell className="text-right font-mono text-green-600">{formatCurrency(week.inflows)}</TableCell>
                                                <TableCell className="text-right font-mono text-destructive">{formatCurrency(week.outflows)}</TableCell>
                                                <TableCell className={cn("text-right font-mono", week.netFlow < 0 ? "text-destructive" : "text-green-600")}>{formatCurrency(week.netFlow)}</TableCell>
                                                <TableCell className="text-right font-mono font-semibold">{formatCurrency(week.projectedBalance)}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    </div>
                 ) : (
                    <div className="h-[350px] flex flex-col items-center justify-center text-center border-2 border-dashed rounded-lg">
                        <LineChart className="h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-medium">Generate a forecast to see your cash projection</h3>
                        <p className="mt-2 text-sm text-muted-foreground">Select data sources and click "Generate Forecast" to get started.</p>
                    </div>
                 )}
            </CardContent>
        </Card>
    )
}

const ScenarioPlanningTab = () => {
    const { companyId } = useUser();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = React.useState(false);
    const [scenarioResults, setScenarioResults] = React.useState<GenerateCashFlowScenarioOutput | null>(null);
    const [scenarioType, setScenarioType] = React.useState<'DelayAP' | 'RevenueDrop'>('DelayAP');
    const [scenarioParams, setScenarioParams] = React.useState<Record<string, any>>({ days: 15, percent: 20 });

    const handleRunScenario = async () => {
        if (!companyId) return;
        setIsLoading(true);
        setScenarioResults(null);
        try {
            const result = await generateCashFlowScenario({
                companyId,
                currentCashBalance: 250000,
                sources: ['AR', 'AP', 'Payroll', 'Loan'], // Include all for scenario
                scenario: {
                    type: scenarioType,
                    params: scenarioType === 'DelayAP' ? { days: scenarioParams.days } : { percent: scenarioParams.percent },
                }
            });
            setScenarioResults(result);
        } catch (error) {
            console.error(error);
            toast({ title: 'Error', description: 'Could not run scenario.', variant: 'destructive'});
        } finally {
            setIsLoading(false);
        }
    }
    
    const handleExport = async () => {
        if (!scenarioResults || !companyId) return;

        await addAuditLog({
            companyId,
            user: "admin@example.com",
            action: "CASH_SCENARIO_EXPORTED",
            entityType: "Report",
            entityId: "Cash Flow Scenario",
            details: `Exported cash flow scenario: ${scenarioType}`,
        });
        
        const headers = ["Week", "Base Balance", "Scenario Balance", "Variance"];
        const csvRows = [
            ["AI Commentary", `"${scenarioResults.commentary.replace(/"/g, '""')}"`],
            [],
            headers.join(','),
            ...scenarioResults.baseForecast.map((base, index) => {
                const scenario = scenarioResults.scenarioForecast[index];
                const variance = scenario.projectedBalance - base.projectedBalance;
                return [
                    base.week,
                    base.projectedBalance.toFixed(2),
                    scenario.projectedBalance.toFixed(2),
                    variance.toFixed(2)
                ].join(',');
            })
        ];
        
        const csvContent = csvRows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `cash_flow_scenario_${scenarioType}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast({ title: "Export Started", description: "Your scenario results are being downloaded." });
    }

    const chartData = React.useMemo(() => {
        if (!scenarioResults) return null;
        return scenarioResults.baseForecast.map((base, index) => ({
            week: base.week,
            baseBalance: base.projectedBalance,
            scenarioBalance: scenarioResults.scenarioForecast[index].projectedBalance,
        }))
    }, [scenarioResults]);
    
     const chartConfig = {
      baseBalance: { label: 'Base Forecast', color: 'hsl(var(--chart-2))' },
      scenarioBalance: { label: 'Scenario Forecast', color: 'hsl(var(--chart-1))' },
    };

    return (
         <Card className="max-w-4xl mx-auto">
             <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle>What-If Scenario Planning</CardTitle>
                    {scenarioResults && (
                        <Button variant="outline" size="sm" onClick={handleExport}><Download className="mr-2 h-4 w-4"/>Export Scenario</Button>
                    )}
                </div>
                <CardDescription>Simulate business decisions and see their immediate impact on your cash flow.</CardDescription>
            </CardHeader>
            <CardContent>
                <Card className="mb-6 bg-muted/50">
                    <CardHeader>
                        <CardTitle className="text-lg">Define Scenario</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                        <div className="space-y-2">
                            <Label htmlFor="scenario-type">Scenario Type</Label>
                            <Select value={scenarioType} onValueChange={(v) => setScenarioType(v as any)}>
                                <SelectTrigger id="scenario-type"><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="DelayAP">Delay AP Payments</SelectItem>
                                    <SelectItem value="RevenueDrop">Revenue Drop</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                         <div className="space-y-2">
                             <Label htmlFor="scenario-param">{scenarioType === 'DelayAP' ? 'Days to Delay' : 'Percentage Drop'}</Label>
                            {scenarioType === 'DelayAP' ? (
                                <Input id="scenario-param" type="number" value={scenarioParams.days} onChange={(e) => setScenarioParams(p => ({ ...p, days: Number(e.target.value)}))} />
                            ) : (
                                <Input id="scenario-param" type="number" value={scenarioParams.percent} onChange={(e) => setScenarioParams(p => ({ ...p, percent: Number(e.target.value)}))} />
                            )}
                        </div>
                        <Button onClick={handleRunScenario} disabled={isLoading}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Activity className="mr-2 h-4 w-4"/>}
                            Run Scenario
                        </Button>
                    </CardContent>
                </Card>
                 {isLoading ? (
                    <div className="h-[350px] w-full flex items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                 ) : scenarioResults ? (
                    <div className="space-y-6">
                         <Card>
                            <CardHeader className="flex-row items-center gap-3">
                                <Bot className="h-5 w-5 text-primary flex-shrink-0"/>
                                <CardTitle className="text-lg">AI Commentary</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm italic text-muted-foreground">{scenarioResults.commentary}</p>
                            </CardContent>
                        </Card>
                        <ChartContainer config={chartConfig} className="h-[300px] w-full">
                           <RechartsBarChart data={chartData || []} accessibilityLayer>
                                <CartesianGrid vertical={false} />
                                <XAxis dataKey="week" tickLine={false} axisLine={false} tickMargin={8} />
                                <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `$${value / 1000}k`} />
                                <ChartTooltip content={<ChartTooltipContent />} />
                                <Legend />
                                <Bar dataKey="baseBalance" fill="var(--color-baseBalance)" radius={4} name="Base Balance"/>
                                <Bar dataKey="scenarioBalance" fill="var(--color-scenarioBalance)" radius={4} name="Scenario Balance"/>
                           </RechartsBarChart>
                        </ChartContainer>
                    </div>
                 ) : (
                     <div className="h-[350px] flex flex-col items-center justify-center text-center border-2 border-dashed rounded-lg">
                        <Activity className="h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-medium">Define and run a scenario to see the results</h3>
                        <p className="mt-2 text-sm text-muted-foreground">Compare your base forecast against potential business decisions.</p>
                    </div>
                 )}
            </CardContent>
        </Card>
    )
}

const VarianceAnalysisTab = () => {
    // This component remains unchanged for this step.
    return <Card><CardContent className="pt-6">Variance Analysis coming soon.</CardContent></Card>;
}

const LiquidityRatiosTab = () => {
    const { companyId } = useUser();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = React.useState(false);
    const [analysis, setAnalysis] = React.useState<GenerateLiquidityCommentaryOutput | null>(null);

    const handleAnalyze = async () => {
        setIsLoading(true);
        setAnalysis(null);
        try {
            const result = await generateLiquidityCommentary({
                currentRatio: 1.8,
                quickRatio: 1.2,
                cashRatio: 0.6,
                cashOnHand: 250000,
                monthlyBurn: 55000,
            });
            setAnalysis(result);
        } catch (error) {
            console.error(error);
            toast({ title: 'Error', description: 'Could not get AI analysis.', variant: 'destructive'});
        } finally {
            setIsLoading(false);
        }
    }
    
    return (
        <Card className="max-w-4xl mx-auto">
             <CardHeader>
                <CardTitle>Liquidity Dashboard</CardTitle>
                <CardDescription>A real-time overview of your company's liquidity position.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card><CardHeader><CardTitle className="text-sm font-medium">Current Ratio</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">1.8</p></CardContent></Card>
                    <Card><CardHeader><CardTitle className="text-sm font-medium">Quick Ratio</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">1.2</p></CardContent></Card>
                    <Card><CardHeader><CardTitle className="text-sm font-medium">Cash Ratio</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">0.6</p></CardContent></Card>
                    <Card><CardHeader><CardTitle className="text-sm font-medium">Cash Runway</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{analysis ? analysis.cashRunway : '-'}</p></CardContent></Card>
                </div>
                 <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                             <CardTitle className="text-lg flex items-center gap-2"><Bot className="text-primary"/>AI Commentary</CardTitle>
                            <Button onClick={handleAnalyze} disabled={isLoading}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                                Get AI Analysis
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {analysis ? (
                             <p className="text-sm italic text-muted-foreground">{analysis.commentary}</p>
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-4">Click "Get AI Analysis" for insights on your liquidity.</p>
                        )}
                    </CardContent>
                 </Card>
            </CardContent>
        </Card>
    );
};

const CovenantComplianceTab = () => {
    // This component remains unchanged for this step.
    return <Card><CardContent className="pt-6">Covenant Compliance coming soon.</CardContent></Card>;
}

const CashAdvisorTab = () => {
    const { companyId } = useUser();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = React.useState(false);
    const [liquidity, setLiquidity] = React.useState<GenerateLiquidityCommentaryOutput | null>(null);
    const [tips, setTips] = React.useState<GenerateCashOptimizationTipsOutput | null>(null);
    
    const handleGetAdvice = async () => {
        if (!companyId) return;
        setIsLoading(true);
        setLiquidity(null);
        setTips(null);
        try {
            const apReport = await getAPAgingReport(companyId);
            const arReport = await getARAgingReport(companyId, new Date());
            
            const [liquidityResult, tipsResult] = await Promise.all([
                generateLiquidityCommentary({
                    currentRatio: 1.8,
                    quickRatio: 1.2,
                    cashRatio: 0.6,
                    cashOnHand: 250000,
                    monthlyBurn: 55000,
                }),
                generateCashOptimizationTips({
                    cashBalance: 250000,
                    monthlyBurn: 55000,
                    openPayables: apReport.map(b => ({id: b.id, dueDate: b.dueDate, amount: b.amountDue})).slice(0, 5),
                    openReceivables: Object.values(arReport.buckets).flatMap(b => b.invoices.map(i => ({id: i.id, dueDate: i.dueDate || i.transactionDate, amount: i.amountDue || i.convertedAmount}))).slice(0,5),
                }),
            ]);
            setLiquidity(liquidityResult);
            setTips(tipsResult);
            
            await addAuditLog({
                companyId,
                user: 'system',
                action: 'TREASURY_ADVISOR_RUN',
                entityType: 'Report',
                entityId: 'AI_Treasury_Advisor',
                details: 'AI Treasury Advisor analysis generated.'
            })

        } catch (error) {
            console.error(error);
            toast({ title: 'Error', description: 'Could not get AI treasury advice.', variant: 'destructive'});
        } finally {
            setIsLoading(false);
        }
    }
    
    const handleAccept = async (recommendation: any) => {
        await addAuditLog({
            companyId: companyId!,
            user: 'user@example.com',
            action: 'TREASURY_ADVICE_ACCEPTED',
            entityType: 'AI_Recommendation',
            entityId: recommendation.title.replace(/\s+/g, '_'),
            details: `User accepted AI treasury advice: "${recommendation.title}"`,
        });
        toast({ title: 'Action Logged', description: `Your acceptance of the recommendation has been logged in the audit trail.`})
    }

    const TipIcon = ({ category }: { category: string }) => {
        switch(category) {
            case 'Payables': return <TrendingDown className="h-5 w-5 text-green-600 flex-shrink-0" />;
            case 'Receivables': return <TrendingUp className="h-5 w-5 text-green-600 flex-shrink-0" />;
            case 'Treasury': return <Wallet className="h-5 w-5 text-blue-600 flex-shrink-0" />;
            default: return <Lightbulb className="h-5 w-5 text-yellow-500 flex-shrink-0" />;
        }
    }

    return (
        <Card className="max-w-4xl mx-auto">
             <CardHeader>
                <CardTitle>AI Treasury Advisor</CardTitle>
                <CardDescription>Get CFO-level recommendations on liquidity and cash management strategy.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex justify-end">
                     <Button onClick={handleGetAdvice} disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Bot className="mr-2 h-4 w-4"/>}
                        Get AI Advice
                    </Button>
                </div>

                {isLoading ? (
                    <div className="space-y-4">
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-32 w-full" />
                    </div>
                ) : liquidity || tips ? (
                    <div className="space-y-6">
                        {liquidity && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Liquidity Ratios</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                     <div className="flex items-center gap-3 p-3 bg-muted rounded-md">
                                        <Info className="h-5 w-5 text-primary flex-shrink-0"/>
                                        <div>
                                            <p className="font-semibold">{liquidity.commentary}</p>
                                            <p className="text-sm text-muted-foreground">Cash Runway: <span className="font-bold">{liquidity.cashRunway}</span></p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                        {tips && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Cash Optimization Tips</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {tips.tips.map((tip, index) => (
                                        <div key={index} className="flex items-start justify-between gap-4 p-3 bg-muted rounded-md">
                                            <div className="flex items-start gap-3">
                                                <TipIcon category={tip.category} />
                                                <div>
                                                    <p className="font-semibold">{tip.title}</p>
                                                    <p className="text-sm text-muted-foreground">{tip.description}</p>
                                                </div>
                                            </div>
                                            <Button size="sm" variant="secondary" onClick={() => handleAccept(tip)}>Accept & Log</Button>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>
                        )}
                    </div>
                ) : (
                    <div className="h-64 flex flex-col items-center justify-center text-center border-2 border-dashed rounded-lg">
                        <Bot className="h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-medium">Click "Get AI Advice" to start</h3>
                        <p className="mt-2 text-sm text-muted-foreground">The AI will analyze your cash position and provide actionable recommendations.</p>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}


export default function CashFlowPage() {
    const [activeTab, setActiveTab] = React.useState("liquidity");
    
    return (
        <Tabs defaultValue="liquidity" value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-4 grid w-full grid-cols-7">
                <TabsTrigger value="statement">Statement</TabsTrigger>
                <TabsTrigger value="variance">Variance Analysis</TabsTrigger>
                <TabsTrigger value="forecast">Forecast</TabsTrigger>
                <TabsTrigger value="scenarios">Scenario Planning</TabsTrigger>
                <TabsTrigger value="liquidity">Liquidity</TabsTrigger>
                <TabsTrigger value="covenants">Covenants</TabsTrigger>
                <TabsTrigger value="advisor">AI Advisor</TabsTrigger>
            </TabsList>
            <TabsContent value="statement">
                <CashFlowStatementTab />
            </TabsContent>
             <TabsContent value="variance">
                <VarianceAnalysisTab />
            </TabsContent>
            <TabsContent value="forecast">
                <CashFlowForecastTab />
            </TabsContent>
             <TabsContent value="scenarios">
                <ScenarioPlanningTab />
            </TabsContent>
            <TabsContent value="liquidity">
                <LiquidityRatiosTab />
            </TabsContent>
             <TabsContent value="covenants">
                <CovenantComplianceTab />
            </TabsContent>
            <TabsContent value="advisor">
                <CashAdvisorTab />
            </TabsContent>
        </Tabs>
    );
}

    
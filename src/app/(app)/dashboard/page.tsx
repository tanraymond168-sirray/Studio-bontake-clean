

"use client";

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { AiChatBox } from "./_components/ai-chat-box";
import { AlertTriangle, BarChart, Bell, Calendar, FileCheck, Loader2, MessageSquare, Paperclip, RefreshCw, ShieldCheck, Sparkles, TrendingUp, TrendingDown, Package, Banknote, HelpCircle, Bot, Link as LinkIcon, Info, Lightbulb, Send, Users } from "lucide-react";
import { useUser } from '@/contexts/user-context';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { addAuditLog } from '@/services/audit';
import { explainExceptions } from '@/ai/flows/explain-exceptions';
import { type ExplainExceptionsOutput } from '@/ai/flows/explain-exceptions.types';
import { Skeleton } from '@/components/ui/skeleton';
import { getARAgingReport } from '@/services/ar-aging';
import { listRuns, PaymentRun } from '@/services/payment-runs';
import { DashboardGrid } from '@/components/dashboard/DashboardGrid';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { generateForecastInsight } from '@/ai/flows/generate-forecast-insight';
import { type GenerateForecastInsightOutput } from '@/ai/flows/generate-forecast-insight.types';
import { generateHrInsight } from '@/ai/flows/generate-hr-insight';
import { type GenerateHrInsightOutput } from '@/ai/flows/generate-hr-insight.types';
import { cn } from "@/lib/utils";


const cashFlowData = [
  { activity: "Operating", Inflow: 4000, Outflow: -2400 },
  { activity: "Investing", Inflow: 0, Outflow: -5000 },
  { activity: "Financing", Inflow: 10000, Outflow: -1000 },
]

const budgetData = [
  { name: 'Marketing', budget: 5000, actual: 4500 },
  { name: 'Engineering', budget: 15000, actual: 16500 },
  { name: 'Sales', budget: 8000, actual: 7800 },
  { name: 'G&A', budget: 10000, actual: 9500 },
  { name: 'Product', budget: 7000, actual: 7100 },
];

const chartConfig = {
  budget: {
    label: "Budget",
    color: "hsl(var(--chart-1))",
  },
  actual: {
    label: "Actual",
    color: "hsl(var(--chart-2))",
  },
};

const PaymentRunsWidget = ({ companyId }: { companyId: string }) => {
    const [runs, setRuns] = React.useState<PaymentRun[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        const fetchRuns = async () => {
            if (!companyId) return;
            setIsLoading(true);
            try {
                const data = await listRuns(companyId);
                setRuns(data);
            } catch (error) {
                console.error(error);
            } finally {
                // Simulate loading
                setTimeout(() => setIsLoading(false), 1000);
            }
        }
        fetchRuns();
    }, [companyId]);

    const summary = React.useMemo(() => {
        return runs.reduce((acc, run) => {
            if (run.status === 'Draft' || run.status === 'PendingApproval' || run.status === 'Approved') {
                acc[run.status] = (acc[run.status] || 0) + 1;
            }
            return acc;
        }, {} as Record<string, number>);
    }, [runs]);

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex justify-between items-center p-3 rounded-md bg-muted">
                        <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-3 w-28" /></div>
                        <Skeleton className="h-6 w-8 rounded-full" />
                    </div>
                    <div className="flex justify-between items-center p-3 rounded-md bg-muted">
                         <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-3 w-32" /></div>
                         <Skeleton className="h-6 w-8 rounded-full" />
                    </div>
                     <div className="flex justify-between items-center p-3 rounded-md bg-muted">
                         <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-3 w-24" /></div>
                         <Skeleton className="h-6 w-8 rounded-full" />
                    </div>
                </CardContent>
                 <CardFooter>
                    <Skeleton className="h-10 w-full" />
                </CardFooter>
            </Card>
        )
    }
    
    return (
         <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Send className="h-5 w-5 text-primary"/>Payment Runs</CardTitle>
                <CardDescription>Status of open payment runs.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="flex justify-between items-center p-3 rounded-md bg-muted">
                    <div>
                        <p className="font-medium">Drafts</p>
                        <p className="text-sm text-muted-foreground">Runs being prepared.</p>
                    </div>
                    <Badge variant="secondary">{summary['Draft'] || 0}</Badge>
                </div>
                 <div className="flex justify-between items-center p-3 rounded-md bg-muted">
                    <div>
                        <p className="font-medium">Pending Approval</p>
                        <p className="text-sm text-muted-foreground">Runs waiting for sign-off.</p>
                    </div>
                     <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-700">{summary['PendingApproval'] || 0}</Badge>
                </div>
                <div className="flex justify-between items-center p-3 rounded-md bg-muted">
                    <div>
                        <p className="font-medium">Approved</p>
                        <p className="text-sm text-muted-foreground">Ready for bank file export.</p>
                    </div>
                    <Badge variant="secondary" className="bg-green-500/20 text-green-700">{summary['Approved'] || 0}</Badge>
                </div>
            </CardContent>
            <CardFooter>
                <Button asChild variant="outline" className="w-full">
                    <Link href="/accounting/payment-runs">Go to Payment Runs</Link>
                </Button>
            </CardFooter>
        </Card>
    )
}

const ConsolidatedInsightsWidget = ({ companyId }: { companyId: string }) => {
    const [financeInsight, setFinanceInsight] = React.useState<GenerateForecastInsightOutput | null>(null);
    const [hrInsight, setHrInsight] = React.useState<GenerateHrInsightOutput | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);
    const { user } = useUser();

    const fetchInsights = React.useCallback(async () => {
        if (!companyId) return;
        setIsLoading(true);
        try {
            const [financeResult, hrResult] = await Promise.all([
                generateForecastInsight({
                    companyId,
                    cashFlowData,
                    budgetData,
                }),
                generateHrInsight({
                    companyId,
                    headcount: { total: 21, newHires: 3, exits: 1 },
                    complianceItems: [{ id: 'CI-002', employeeName: 'Bob Builder', type: 'Training', status: 'Expiring Soon', expiryDate: '2024-08-20' }],
                    upcomingAnniversaries: [{ name: 'Alice Wonderland', tenure: '3 years' }],
                }),
            ]);
            setFinanceInsight(financeResult);
            setHrInsight(hrResult);

            await addAuditLog({
                companyId,
                user: user?.email || 'system',
                action: 'DASHBOARD_CONSOLIDATED_INSIGHTS',
                entityType: 'AI Insight',
                entityId: `consolidated-insight-${Date.now()}`,
                details: 'Generated consolidated finance and HR insights for dashboard.',
            });
        } catch (error) {
            console.error("Failed to fetch consolidated insights:", error);
        } finally {
            setIsLoading(false);
        }
    }, [companyId, user]);

    React.useEffect(() => {
        fetchInsights();
    }, [fetchInsights]);

    const renderInsight = (type: 'finance' | 'hr') => {
        const insight = type === 'finance' ? financeInsight : hrInsight;
        
        if (isLoading) {
            return (
                <div className="space-y-3">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                    <Skeleton className="h-4 w-1/2" />
                </div>
            );
        }
        if (!insight) {
            return <p className="text-sm text-muted-foreground text-center py-8">Could not load insight.</p>;
        }
        return (
            <div className="space-y-2">
                <h3 className="font-semibold">{insight.headline}</h3>
                <p className="text-sm text-muted-foreground">{insight.explanation}</p>
                <p className="text-sm pt-2">
                    <span className="font-semibold">Next Step:</span>{' '}
                    <Link href="#" className="text-primary hover:underline">{insight.recommendedAction}</Link>
                </p>
            </div>
        );
    };

    return (
        <Card className="md:col-span-2">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">AI Insights</CardTitle>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={fetchInsights} disabled={isLoading}>
                        <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
                    </Button>
                </div>
                <CardDescription>A consolidated view of the most important AI-driven insights for your business.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                     <h3 className="font-semibold flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-primary" /> Finance
                    </h3>
                    {renderInsight('finance')}
                </div>
                <div className="space-y-4">
                     <h3 className="font-semibold flex items-center gap-2">
                        <Bot className="h-5 w-5 text-primary" /> HR
                    </h3>
                    {renderInsight('hr')}
                </div>
            </CardContent>
        </Card>
    );
};


const CfoDashboard = () => {
    const { companyId, user } = useUser();
    const [isExplainOpen, setIsExplainOpen] = React.useState(false);
    const [isExplaining, setIsExplaining] = React.useState(false);
    const [explanations, setExplanations] = React.useState<ExplainExceptionsOutput['explanations'] | null>(null);
    const [exceptionCount, setExceptionCount] = React.useState(0);
    const [isLoadingExceptions, setIsLoadingExceptions] = React.useState(true);
    
    const anniversaryData = [
        { name: 'Alice Wonderland', date: 'August 15, 2021', tenure: '3 years', avatar: 'https://i.pravatar.cc/150?u=alice' },
        { name: 'Bob Builder', date: 'September 1, 2023', tenure: '1 year', avatar: 'https://i.pravatar.cc/150?u=bob' },
    ];
    
    const exceptionsForAI = React.useMemo(() => [
        { id: 'bt-005', type: 'Unreconciled Transaction' as const, description: 'Bank Statement Line ID #BT-005, Amount: -$15.00', date: '2024-07-24', amount: -15.00 },
        { id: 'INV-002', type: 'Overdue Invoice' as const, description: `Invoice #INV-002 to Tech Solutions Ltd., Amount: $5000.00`, date: '2024-08-21T00:00:00Z', amount: 5000.00 },
        { id: 'CC-002', type: 'Policy Violation' as const, description: 'Card Transaction #CC-002, Merchant: The Ritz-Carlton, Amount: $850.50', date: '2024-07-27', amount: 850.50 },
    ], []);

    React.useEffect(() => {
        const fetchExceptions = async () => {
            if (!companyId) return;
            setIsLoadingExceptions(true);
            const agingReport = await getARAgingReport(companyId, new Date());
            const overdueInvoices = [
                ...agingReport.buckets['31-60'].invoices,
                ...agingReport.buckets['61-90'].invoices,
                ...agingReport.buckets['>90'].invoices,
            ];
            
            const newExceptionsCount = 1 + overdueInvoices.length + 1; // 1 unreconciled, N overdue, 1 policy violation
            setTimeout(() => {
                setExceptionCount(newExceptionsCount);
                setIsLoadingExceptions(false);
            }, 1000);
        }
        fetchExceptions();
    }, [companyId]);

    const handleExplain = async () => {
        setIsExplainOpen(true);
        setIsExplaining(true);
        try {
            const result = await explainExceptions({ exceptions: exceptionsForAI });
            setExplanations(result.explanations);
            await addAuditLog({
                companyId: companyId!,
                user: user?.email || 'user@example.com',
                action: 'AI_EXCEPTION_EXPLAINED',
                entityType: 'Dashboard',
                entityId: 'cfo-dashboard',
                details: 'User requested AI explanation for key exceptions.'
            });
        } catch (error) {
            console.error("Failed to explain exceptions:", error);
        } finally {
            setIsExplaining(false);
        }
    }

    return (
        <>
             <Dialog open={isExplainOpen} onOpenChange={setIsExplainOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>AI Exception Analysis</DialogTitle>
                        <DialogDescription>
                            The AI has analyzed the key exceptions and provided the following insights.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-4 max-h-[60vh] overflow-y-auto pr-4">
                        {isExplaining ? (
                            <div className="space-y-4">
                                <Skeleton className="h-24 w-full" />
                                <Skeleton className="h-24 w-full" />
                                <Skeleton className="h-24 w-full" />
                            </div>
                        ) : explanations ? (
                            explanations.map(exp => {
                                const originalException = exceptionsForAI.find(e => e.id === exp.exceptionId);
                                return (
                                <Card key={exp.exceptionId} className="bg-muted/50">
                                     <CardHeader>
                                        <CardTitle className="text-base flex items-center gap-2">
                                            <AlertTriangle className="text-destructive h-4 w-4"/>
                                            {originalException?.type}
                                        </CardTitle>
                                        <CardDescription>{originalException?.description}</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-3 text-sm">
                                         <div className="flex items-start gap-3">
                                            <Info className="h-4 w-4 mt-1 text-primary flex-shrink-0" />
                                            <div><span className="font-semibold">Root Cause:</span> {exp.rootCause}</div>
                                        </div>
                                         <div className="flex items-start gap-3">
                                            <TrendingDown className="h-4 w-4 mt-1 text-destructive flex-shrink-0" />
                                            <div><span className="font-semibold">Impact:</span> {exp.impact}</div>
                                        </div>
                                        <div className="flex items-start gap-3">
                                            <Lightbulb className="h-4 w-4 mt-1 text-yellow-500 flex-shrink-0" />
                                            <div><span className="font-semibold">Recommended Fix:</span> {exp.recommendedFix}</div>
                                        </div>
                                    </CardContent>
                                    <CardFooter>
                                        <Button asChild variant="outline" size="sm">
                                            <Link href={exp.fixLink}><LinkIcon className="mr-2 h-4 w-4" /> Go to Fix</Link>
                                        </Button>
                                    </CardFooter>
                                </Card>
                            )})
                        ) : (
                            <p>Could not load explanations.</p>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            <h2 className="text-xl font-semibold mb-4 mt-6">AI Insights</h2>
            <DashboardGrid>
                <ConsolidatedInsightsWidget companyId={companyId} />
            </DashboardGrid>

            <h2 className="text-xl font-semibold mb-4 mt-6">Finance</h2>
            <DashboardGrid>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Banknote className="h-5 w-5 text-primary"/>Cash Flow Summary</CardTitle>
                        <CardDescription>Overview of cash movements for the current period.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer config={{
                            Inflow: { label: 'Inflow', color: 'hsl(var(--chart-1))' },
                            Outflow: { label: 'Outflow', color: 'hsl(var(--chart-2))' }
                        }} className="h-[250px] w-full">
                        <RechartsBarChart data={cashFlowData} accessibilityLayer>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="activity" tickLine={false} tickMargin={10} axisLine={false} />
                            <YAxis tickLine={false} axisLine={false} />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Legend />
                            <Bar dataKey="Inflow" fill="var(--color-Inflow)" radius={4} />
                            <Bar dataKey="Outflow" fill="var(--color-Outflow)" radius={4} />
                        </RechartsBarChart>
                        </ChartContainer>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5 text-primary"/>Budget vs. Actuals</CardTitle>
                        <CardDescription>Top 5 budget variances by department.</CardDescription>
                    </CardHeader>
                     <CardContent>
                        <ChartContainer config={chartConfig} className="h-[250px] w-full">
                            <RechartsBarChart data={budgetData} accessibilityLayer>
                                <CartesianGrid vertical={false} />
                                <XAxis dataKey="name" tickLine={false} tickMargin={10} axisLine={false} />
                                <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `$${value / 1000}k`} />
                                <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
                                <Legend />
                                <Bar dataKey="budget" fill="var(--color-budget)" radius={4} />
                                <Bar dataKey="actual" fill="var(--color-actual)" radius={4} />
                            </RechartsBarChart>
                        </ChartContainer>
                    </CardContent>
                </Card>
                <PaymentRunsWidget companyId={companyId} />
                <Card>
                     <CardHeader>
                         <div className="flex items-center justify-between">
                             <div>
                                <CardTitle className="flex items-center gap-2"><AlertTriangle className="text-destructive"/> Key Exceptions</CardTitle>
                                <CardDescription>Items requiring immediate attention.</CardDescription>
                            </div>
                         </div>
                    </CardHeader>
                     <CardContent className="flex flex-col items-center justify-center h-full">
                        {isLoadingExceptions ? (
                            <Skeleton className="h-16 w-24" />
                        ) : (
                            <div className="text-5xl font-bold text-destructive">{exceptionCount}</div>
                        )}
                        <p className="text-sm text-muted-foreground mt-2">items require attention</p>
                    </CardContent>
                    <CardFooter className="flex-col gap-2">
                         <Button className="w-full" onClick={handleExplain} disabled={exceptionCount === 0}>
                            <Bot className="mr-2 h-4 w-4" /> Explain with AI
                        </Button>
                        <Button variant="outline" className="w-full" asChild>
                            <Link href="/accounting/bank-reconciliation">Review Exceptions</Link>
                        </Button>
                    </CardFooter>
                </Card>
            </DashboardGrid>
            
            <h2 className="text-xl font-semibold mb-4 mt-6">HR</h2>
            <DashboardGrid>
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5 text-primary"/>Headcount</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {isLoadingExceptions ? (
                            <>
                                <Skeleton className="h-8 w-12" />
                                <Skeleton className="h-4 w-24" />
                            </>
                        ) : (
                            <>
                                <div className="text-3xl font-bold">21</div>
                                <p className="text-sm text-muted-foreground">+3 since last month</p>
                            </>
                        )}
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary"/>Compliance</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {isLoadingExceptions ? (
                            <>
                                <Skeleton className="h-6 w-32" />
                                <Skeleton className="h-4 w-40" />
                                <Skeleton className="h-9 w-32 mt-2" />
                            </>
                        ): (
                            <>
                                <div className="text-lg font-bold">3 items expiring soon</div>
                                <p className="text-sm text-muted-foreground">Work permits and certifications.</p>
                                <Button asChild variant="outline" size="sm" className="mt-2">
                                    <Link href="/hr/compliance">View Compliance</Link>
                                </Button>
                            </>
                        )}
                    </CardContent>
                </Card>
                 <Card className="md:col-span-1">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Calendar className="h-5 w-5 text-primary"/>Upcoming Anniversaries</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {isLoadingExceptions ? (
                            Array.from({length: 2}).map((_, i) => (
                                <div key={i} className="flex items-center gap-4">
                                    <Skeleton className="h-10 w-10 rounded-full" />
                                    <div className="flex-1 space-y-2">
                                        <Skeleton className="h-4 w-24" />
                                        <Skeleton className="h-3 w-32" />
                                    </div>
                                    <Skeleton className="h-4 w-12" />
                                </div>
                            ))
                        ) : anniversaryData.map((item) => (
                            <div key={item.name} className="flex items-center gap-4">
                                <Avatar>
                                    <AvatarImage src={item.avatar} />
                                    <AvatarFallback>{item.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                    <p className="font-medium">{item.name}</p>
                                    <p className="text-sm text-muted-foreground">{item.date}</p>
                                </div>
                                <div className="text-sm font-medium">{item.tenure}</div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </DashboardGrid>

            <h2 className="text-xl font-semibold mb-2 mt-6">AI Assistant</h2>
            <div className="grid grid-cols-1">
                <AiChatBox />
            </div>
        </>
    )
}

const AuditorDashboard = () => (
    <div className="space-y-6">
        <Card>
             <CardHeader>
                <CardTitle>Auditor Quick Links</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
                <Button asChild variant="outline" className="h-auto py-4 flex-col gap-1">
                    <Link href="/control/audit-trail">
                        <FileCheck className="h-6 w-6 text-primary"/>
                        <span>Full Audit Trail</span>
                    </Link>
                </Button>
                <Button asChild variant="outline" className="h-auto py-4 flex-col gap-1">
                     <Link href="/reports">
                        <BarChart className="h-6 w-6 text-primary"/>
                        <span>Reports Library</span>
                    </Link>
                </Button>
                <Button asChild variant="outline" className="h-auto py-4 flex-col gap-1">
                     <Link href="/control/compliance-dashboard">
                        <FileCheck className="h-6 w-6 text-primary"/>
                        <span>Compliance Dashboard</span>
                    </Link>
                </Button>
            </CardContent>
        </Card>
    </div>
)

const EmployeeDashboard = () => {
    return (
        <>
            <h2 className="text-xl font-semibold mb-2 mt-6">AI Assistant</h2>
            <div className="grid grid-cols-1">
                <AiChatBox />
            </div>
        </>
    )
}

export default function DashboardPage() {
    const { effectiveRole } = useUser();

    const renderDashboard = () => {
        switch (effectiveRole) {
            case 'Super Admin':
            case 'Admin':
                return (
                    <div className="space-y-6">
                        <CfoDashboard />
                    </div>
                );
            case 'Auditor':
                return <AuditorDashboard />;
            case 'Employee':
            case 'Manager':
            case 'Accountant':
            case 'Bookkeeper':
            default:
                return (
                    <div className="h-full">
                        <EmployeeDashboard />
                    </div>
                )
        }
    }


  return (
    <div className="h-full flex flex-col space-y-6">
       <div className="flex items-center justify-between">
        <div>
            <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
            Welcome back. Here's what's happening in your company.
            </p>
        </div>
      </div>
      {renderDashboard()}
    </div>
  );
}


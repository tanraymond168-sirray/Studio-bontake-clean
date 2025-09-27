
"use client";

import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { MoreHorizontal, ArrowLeft, Check, X, Download, Banknote, Calendar, CheckCircle, Circle, Send, User, AlertTriangle, Save, Loader2, Bot, Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { getRun, submitForApproval, approve, cancel, markExported, markPaid, type PaymentRun, type PaymentRunStatus, type PaymentRunItem, updateItemAmount, updateRunMeta } from "@/services/payment-runs";
import { getVendors, type Vendor } from "@/services/vendors";
import { Skeleton } from "@/components/ui/skeleton";
import { useUser } from "@/contexts/user-context";
import { useParams, useRouter } from "next/navigation";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { bankExportTemplates } from "@/services/bank-export-templates";
import { Input } from "@/components/ui/input";
import { getReimbursements } from "@/services/reimbursement";
import { sendRemittance } from "@/services/remittance";
import { optimizePaymentTiming } from "@/ai/flows/optimize-payment-timing-flow";
import { type OptimizePaymentTimingOutput } from "@/ai/flows/optimize-payment-timing-flow.types";
import { generateCashFlowForecast } from "@/ai/flows/generate-cash-flow-forecast";
import { addAuditLog } from "@/services/audit";

const getStatusBadgeClass = (status: PaymentRunStatus) => {
    switch (status) {
        case 'Paid':
        case 'Approved':
            return 'bg-green-500/20 text-green-700';
        case 'PendingApproval':
            return 'bg-yellow-500/20 text-yellow-700';
        case 'Canceled':
            return 'bg-red-500/20 text-red-700';
        case 'Draft':
        case 'Exported':
        default:
            return 'bg-gray-500/20 text-gray-700';
    }
}

const TimelineStep = ({ title, user, timestamp, isCompleted, isCurrent, isLast }: { title: string, user?: string, timestamp?: string, isCompleted: boolean, isCurrent: boolean, isLast: boolean }) => {
    const Icon = isCompleted ? CheckCircle : isCurrent ? Send : Circle;
    
    return (
        <div className="relative flex items-start gap-4">
            {!isLast && <div className="absolute left-[9px] top-5 h-full w-px bg-border" />}
            <div className="flex-shrink-0">
                <Icon className={cn("h-5 w-5", isCompleted ? "text-green-500" : isCurrent ? "text-blue-500" : "text-muted-foreground")} />
            </div>
            <div>
                <p className={cn("font-medium", isCurrent && "text-blue-500")}>{title}</p>
                {user && <p className="text-xs text-muted-foreground">by {user}</p>}
                {timestamp && <p className="text-xs text-muted-foreground">{format(new Date(timestamp), "PPP, p")}</p>}
            </div>
        </div>
    )
}

const PaymentRunTimeline = ({ run }: { run: PaymentRun }) => {
    const statuses: PaymentRunStatus[] = ['Draft', 'PendingApproval', 'Approved', 'Exported', 'Paid'];
    const currentStatusIndex = run.status === 'Canceled' ? -1 : statuses.indexOf(run.status);
    
    const getStepDetails = (status: PaymentRunStatus, index: number) => {
        let isCompleted = currentStatusIndex > index;
        let isCurrent = currentStatusIndex === index;
        
        let user: string | undefined = undefined;
        let timestamp: string | undefined = undefined;

        if (status === 'Draft') {
            user = run.createdBy;
            timestamp = run.createdAt;
            isCompleted = true; // Draft is always the starting point
            isCurrent = currentStatusIndex === 0;
        } else if (status === 'Approved' && run.approvals.length > 0) {
            user = run.approvals[0].userId;
            timestamp = run.approvals[0].at;
        }

        if (run.status === 'Paid') isCompleted = true;
        if (run.status === 'Canceled') {
            isCompleted = false;
            isCurrent = false;
        }
        
        return { user, timestamp, isCompleted, isCurrent };
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Status Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                 {run.status === 'Canceled' && (
                    <div className="flex items-start gap-4 p-3 rounded-md bg-destructive/10 border border-destructive/20">
                         <X className="h-5 w-5 text-destructive" />
                        <div>
                            <p className="font-medium text-destructive">Run Canceled</p>
                            <p className="text-xs text-destructive/80">This run was canceled and cannot be processed.</p>
                        </div>
                    </div>
                )}
                {statuses.map((status, index) => {
                    const { user, timestamp, isCompleted, isCurrent } = getStepDetails(status, index);
                    return (
                        <TimelineStep 
                            key={status}
                            title={status.replace(/([A-Z])/g, ' $1').trim()}
                            user={user}
                            timestamp={timestamp}
                            isCompleted={isCompleted}
                            isCurrent={isCurrent}
                            isLast={index === statuses.length - 1}
                        />
                    )
                })}
            </CardContent>
        </Card>
    )
}

const AiAdvisor = ({ run, onApplySuggestion }: { run: PaymentRun, onApplySuggestion: (suggestion: OptimizePaymentTimingOutput['suggestions'][0]) => void }) => {
    const [isLoading, setIsLoading] = React.useState(false);
    const [advice, setAdvice] = React.useState<OptimizePaymentTimingOutput | null>(null);
    const { toast } = useToast();

    const handleGetAdvice = async () => {
        setIsLoading(true);
        setAdvice(null);
        try {
            // In a real app, these inputs would be more dynamic
             const forecastResult = await generateCashFlowForecast({
                currentCashBalance: 250000, 
                openReceivables: [],
                openPayables: [],
                recurringExpenses: [ { description: "Payroll", amount: 60000, frequency: 'bi-weekly' }, { description: "Rent", amount: 15000, frequency: 'monthly' } ]
            });
            const result = await optimizePaymentTiming({
                runItems: run.items.map(item => ({ vendor: item.vendorId, amount: item.amount, dueDate: run.scheduledDate || new Date().toISOString() })),
                cashFlowForecast: forecastResult.forecast,
                currentCashBalance: 250000,
            });
            setAdvice(result);
            toast({ title: 'AI Advice Generated', description: 'Review the suggestions below.' });
        } catch (error) {
            console.error(error);
            toast({ title: 'Error', description: 'Could not generate AI advice.', variant: 'destructive' });
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Bot className="text-primary"/> AI Payment Advisor
                    </CardTitle>
                    <Button variant="outline" size="sm" onClick={handleGetAdvice} disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                        Get AI Timing Advice
                    </Button>
                </div>
                <CardDescription>Optimize your payment schedule based on cash flow projections.</CardDescription>
            </CardHeader>
            <CardContent>
                {advice ? (
                    <div className="space-y-4">
                        {advice.suggestions.map((suggestion, index) => (
                            <div key={index} className="flex items-start justify-between p-3 rounded-md bg-muted text-sm">
                                <div className="flex items-start gap-3">
                                    <Lightbulb className="h-4 w-4 mt-1 text-yellow-500"/>
                                    <div>
                                        <p className="font-semibold">{suggestion.title}</p>
                                        <p className="text-muted-foreground">{suggestion.description}</p>
                                    </div>
                                </div>
                                <Button size="sm" onClick={() => onApplySuggestion(suggestion)}>Apply</Button>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">Click "Get AI Timing Advice" to generate suggestions.</p>
                )}
            </CardContent>
        </Card>
    )
}

export default function PaymentRunDetailsPage() {
    const router = useRouter();
    const params = useParams();
    const { companyId, user } = useUser();
    const { toast } = useToast();
    const runId = params.id as string;
    const [run, setRun] = React.useState<PaymentRun | null>(null);
    const [vendors, setVendors] = React.useState<Vendor[]>([]);
    const [transactions, setTransactions] = React.useState<any[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [editingAmounts, setEditingAmounts] = React.useState<Record<string, string>>({});

    const fetchRunData = React.useCallback(async () => {
        if (!runId || !companyId) return;
        setIsLoading(true);
        try {
            const [runData, vendorData, transactionData] = await Promise.all([
                getRun(runId, companyId),
                getVendors(companyId),
                getReimbursements(companyId)
            ]);

            if (runData) {
                setRun(runData);
            } else {
                // notFound();
            }
            setVendors(vendorData);
            setTransactions(transactionData);
        } catch (error) {
            console.error("Failed to fetch payment run data:", error);
            toast({ title: "Error", description: "Could not load payment run.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [runId, companyId, toast]);

    React.useEffect(() => {
        fetchRunData();
    }, [fetchRunData]);

    const handleAction = async (action: () => Promise<any>, successMessage: string) => {
        try {
            await action();
            toast({ title: "Success", description: successMessage });
            await fetchRunData();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    }
    
    const handleExport = async (templateId: string) => {
        if (!run) return;
        
        const template = bankExportTemplates.find(t => t.id === templateId);
        if(!template) {
            toast({title: "Error", description: "Export template not found.", variant: "destructive"});
            return;
        }

        const headers = Object.values(template.mapping);
        const rows = run.items.map(item => {
            return Object.keys(template.mapping).map(sourceField => {
                let value = (item as any)[sourceField];
                if (sourceField === 'beneficiaryName') value = item.vendorId; // Example mapping
                if (sourceField === 'reference') value = item.sourceId; // Example mapping
                return value;
            }).join(',');
        });

        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        const fileName = `${run.id}_${template.name.replace(/ /g, '_')}.csv`;
        link.setAttribute('download', fileName);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        await handleAction(
            () => markExported(runId, companyId, { fileName, format: 'csv' }),
            'Bank file has been generated and the run status is updated.'
        );
    }
    
    const validatedItems = React.useMemo(() => {
        if (!run) return [];
        return run.items.map(item => {
            const vendor = vendors.find(v => v.name === item.vendorId);
            const originalTransaction = transactions.find(t => t.id === item.sourceId);
            const hasPaymentDetails = !!vendor?.paymentDetails;
            const isCurrencyMismatch = !!vendor && vendor.defaultCurrency !== run.currency;

            return {
                ...item,
                isValid: hasPaymentDetails && !isCurrencyMismatch,
                isCurrencyMismatch,
                vendor,
                outstandingAmount: originalTransaction?.amountDue ?? originalTransaction?.convertedAmount,
            };
        });
    }, [run, vendors, transactions]);

    const isRunValidForAction = validatedItems.every(item => item.isValid);
    
    const handleAmountChange = (itemId: string, value: string) => {
        setEditingAmounts(prev => ({...prev, [itemId]: value}));
    };
    
    const handleSaveAmount = async (itemId: string) => {
        const newAmount = parseFloat(editingAmounts[itemId]);
        if (isNaN(newAmount) || !run) return;

        try {
            await updateItemAmount(run.id, companyId, itemId, newAmount);
            toast({ title: 'Amount Updated', description: 'The payment amount has been updated.' });
            setEditingAmounts(prev => {
                const newEditing = {...prev};
                delete newEditing[itemId];
                return newEditing;
            });
            await fetchRunData();
        } catch (error: any) {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        }
    }
    
    const handleSendRemittance = async () => {
        if (!run) return;
        await handleAction(
            () => sendRemittance(run.id, companyId, user.email),
            'Remittance advices have been sent to vendors.'
        );
    }
    
    const handleExportRemittance = async () => {
        if (!run) return;
        
        const headers = ["Run ID", "Payment Date", "Vendor", "Reference ID", "Amount Paid", "Currency"];
        const rows = run.items.map(item => [
            run.id,
            run.scheduledDate || format(new Date(), "yyyy-MM-dd"),
            item.vendorId,
            item.sourceId,
            item.amount,
            run.currency,
        ].join(','));
        
        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `remittance_advice_${run.id}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        await addAuditLog({
            companyId,
            user: user.email,
            action: 'REMITTANCE_EXPORTED',
            entityType: 'PaymentRun',
            entityId: run.id,
            details: `Exported remittance advice as CSV.`
        });

        toast({ title: 'Remittance Exported', description: 'The remittance advice CSV has been downloaded.' });
    };

    const handleApplyAISuggestion = async (suggestion: OptimizePaymentTimingOutput['suggestions'][0]) => {
        if (!run) return;
        
        let success = false;
        if (suggestion.actionType === 'SET_SCHEDULE_DATE' && suggestion.actionValue) {
            await updateRunMeta(run.id, companyId, { scheduledDate: suggestion.actionValue });
            success = true;
        }
        
        if (success) {
            await addAuditLog({
                companyId,
                user: user.email,
                action: 'AI_PAYMENT_TIMING_ADVICE_APPLIED',
                entityType: 'PaymentRun',
                entityId: run.id,
                details: `Applied AI suggestion: "${suggestion.title}"`,
            });
            toast({ title: "AI Suggestion Applied", description: "The payment run has been updated." });
            await fetchRunData();
        } else {
            toast({ title: "Action Not Supported", description: "This AI suggestion cannot be automatically applied yet.", variant: "destructive" });
        }
    }


    if (isLoading) {
        return <div>Loading...</div>; // Replace with Skeleton
    }

    if (!run) {
        return <div>Payment run not found.</div>; // Replace with a proper not found component
    }
    
    const ActionButtons = () => {
        // Assume user object has email property for this check
        const currentUserEmail = user?.email || "user@example.com";
        const isCreator = run.createdBy === currentUserEmail;

        switch(run.status) {
            case 'Draft':
                return (
                    <Button onClick={() => handleAction(() => submitForApproval(runId, companyId, currentUserEmail), 'Payment run submitted for approval.')} disabled={!isRunValidForAction}>
                        Submit for Approval
                    </Button>
                );
            case 'PendingApproval':
                return (
                    <div className="flex gap-2">
                         <Button variant="outline" onClick={() => handleAction(() => cancel(runId, companyId, currentUserEmail), 'Payment run has been rejected.')}>
                            <X className="mr-2 h-4 w-4"/>
                            Reject
                        </Button>
                        <Button onClick={() => handleAction(() => approve(runId, companyId, currentUserEmail), 'Payment run has been approved.')} disabled={isCreator || !isRunValidForAction}>
                            <Check className="mr-2 h-4 w-4"/>
                            Approve
                        </Button>
                    </div>
                );
            case 'Approved':
                return (
                     <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button disabled={!isRunValidForAction}>
                                <Download className="mr-2 h-4 w-4"/>
                                Export Bank File
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            {bankExportTemplates.map(template => (
                                <DropdownMenuItem key={template.id} onSelect={() => handleExport(template.id)}>
                                    {template.name}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            case 'Exported':
            case 'Paid':
                 return (
                    <div className="flex gap-2">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline">
                                    <Send className="mr-2 h-4 w-4" />
                                    Remittance Advice
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                <DropdownMenuItem onSelect={handleSendRemittance}>Send by Email</DropdownMenuItem>
                                <DropdownMenuItem onSelect={handleExportRemittance}>Download as CSV</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                         {run.status === 'Exported' && (
                            <Button onClick={() => handleAction(() => markPaid(runId, companyId, 'BANK-TXN-123'), 'Payment run marked as paid.')}>
                               Mark as Paid
                           </Button>
                         )}
                    </div>
                );
            default:
                return null;
        }
    }

    return (
        <div className="space-y-6">
             <div className="flex items-start justify-between">
                <div>
                    <Button variant="ghost" size="sm" className="mb-2" asChild>
                        <Link href="/accounting/payment-runs"><ArrowLeft className="mr-2 h-4 w-4"/> Back to all runs</Link>
                    </Button>
                    <h1 className="text-2xl font-bold tracking-tight">Payment Run: {run.id}</h1>
                    <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className={cn("border-none", getStatusBadgeClass(run.status))}>
                            {run.status}
                        </Badge>
                        <span className="text-muted-foreground text-sm">Created on {format(new Date(run.createdAt), "PPP")} by {run.createdBy}</span>
                    </div>
                </div>
                <div className="flex gap-2 items-center">
                    {run.status !== 'Canceled' && <ActionButtons />}
                </div>
            </div>
             {!isRunValidForAction && run.status !== 'Canceled' && run.status !== 'Paid' && (
                <Card className="border-destructive bg-destructive/10">
                    <CardHeader className="flex-row items-center gap-3">
                        <AlertTriangle className="h-5 w-5 text-destructive"/>
                        <div>
                            <CardTitle className="text-destructive">Action Required</CardTitle>
                            <CardDescription className="text-destructive/80">
                                One or more vendors have invalid payment details or a currency mismatch. Please update their profiles before proceeding.
                            </CardDescription>
                        </div>
                    </CardHeader>
                </Card>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                <div className="lg:col-span-2 space-y-6">
                    <div className="grid gap-4 md:grid-cols-3">
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Total Amount</CardTitle>
                                <Banknote className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">${run.totalAmount.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
                                <p className="text-xs text-muted-foreground">{run.items.length} items</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Payment Date</CardTitle>
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{run.scheduledDate ? format(new Date(run.scheduledDate), "PPP") : 'ASAP'}</div>
                                <p className="text-xs text-muted-foreground">Scheduled payment date</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Paying Account</CardTitle>
                                <Banknote className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold truncate">DBS Bank Account</div>
                                <p className="text-xs text-muted-foreground">****-1234</p>
                            </CardContent>
                        </Card>
                    </div>

                    {(run.status === 'Draft' || run.status === 'PendingApproval') && (
                        <AiAdvisor run={run} onApplySuggestion={handleApplyAISuggestion} />
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle>Items in this Run ({run.items.length})</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Source ID</TableHead>
                                            <TableHead>Vendor/Payee</TableHead>
                                            <TableHead>Validation Status</TableHead>
                                            <TableHead className="text-right">Outstanding</TableHead>
                                            <TableHead className="text-right">Payment Amount ({run.currency})</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {validatedItems.map((item) => (
                                            <TableRow key={item.id}>
                                                <TableCell className="font-medium text-primary hover:underline">
                                                    <Link href={`/expenses/transactions?search=${item.sourceId}`}>{item.sourceId}</Link>
                                                </TableCell>
                                                <TableCell>{item.vendorId}</TableCell>
                                                <TableCell>
                                                    {item.isValid ? (
                                                        <span className="flex items-center gap-2 text-green-600">
                                                            <CheckCircle className="h-4 w-4"/>
                                                            Valid
                                                        </span>
                                                    ) : (
                                                        <div className="flex items-center gap-2 text-destructive">
                                                            <AlertTriangle className="h-4 w-4"/>
                                                            {item.isCurrencyMismatch
                                                                ? `Currency Mismatch (${item.vendor?.defaultCurrency})`
                                                                : 'Missing Bank Details'
                                                            }
                                                            <Button asChild variant="link" size="sm" className="p-0 h-auto">
                                                                <Link href="/control/settings?tab=vendors" target="_blank">Fix</Link>
                                                            </Button>
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right font-mono">${(item.outstandingAmount || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</TableCell>
                                                <TableCell className="text-right font-mono">
                                                    {run.status === 'Draft' ? (
                                                        <div className="flex items-center justify-end gap-2">
                                                            <Input 
                                                                type="number"
                                                                value={editingAmounts[item.id] ?? item.amount}
                                                                onChange={(e) => handleAmountChange(item.id, e.target.value)}
                                                                className="w-28 h-8 text-right"
                                                            />
                                                            {editingAmounts[item.id] !== undefined && (
                                                                <Button size="icon" className="h-8 w-8" onClick={() => handleSaveAmount(item.id)}>
                                                                    <Save className="h-4 w-4" />
                                                                </Button>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        `$${item.amount.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </div>
                <div className="lg:col-span-1">
                    <PaymentRunTimeline run={run} />
                </div>
            </div>
        </div>
    )
}

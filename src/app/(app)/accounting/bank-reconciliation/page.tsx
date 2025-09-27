
"use client";

import * as React from "react";
import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Upload, Check, FileWarning, Search, Plus, Bot, Loader2, Banknote, ListTodo, MoreHorizontal, Download, FileText, Send, CheckCircle, Circle, X, PlusCircle, FilePlus, Receipt, Edit2, ShieldCheck, Lock, Landmark, Zap, ArrowRightLeft, FileClock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { addAuditLog } from "@/services/audit";
import { matchBankTransactions, type MatchBankTransactionsOutput } from "@/ai/flows/match-bank-transactions-flow";
import { getReimbursements, markReimbursementsAsPaid, Reimbursement, updateTransaction, addReimbursement, getLedgerEntriesFromTransactions, LedgerEntry, writeOffTransaction, applyCreditNoteAsTransaction } from "@/services/reimbursement";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { Label } from "@/components/ui/label";
import { useUser } from "@/contexts/user-context";
import { getBankRules, type BankRule } from "@/services/bank-rules";
import { getBankAccounts, type BankAccount } from "@/services/bank-accounts";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { learnBankRuleFromCorrection } from "@/services/ai-learning";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { createRun, addItems as addItemsToRun } from "@/services/payment-runs";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { PaymentItemsTable } from "@/components/accounting/PaymentItemsTable";


type SuggestedMatch = {
    recordId: string;
    suggestedStatus: 'Paid' | 'Reconciled' | 'Applied';
    source?: 'AI' | 'Rule';
}

const initialBankTransactions = [
  { id: 'bt-001', date: '2024-07-28', description: 'UBER   TRIP', amount: -15.75, status: 'unmatched', suggestion: null as SuggestedMatch | null, currency: 'USD' },
  { id: 'bt-002', date: '2024-07-27', description: 'Zoom Video Communications', amount: -149.99, status: 'unmatched', suggestion: null as SuggestedMatch | null, currency: 'USD' },
  { id: 'bt-003', date: '2024-07-26', description: 'Marriott Bonvoy', amount: -450.75, status: 'matched', suggestion: { recordId: 'CARD-001', suggestedStatus: 'Reconciled', source: 'AI' } as SuggestedMatch, currency: 'USD' },
  { id: 'bt-004', date: '2024-07-25', description: 'Payment from Innovate Corp', amount: 2500.00, status: 'unmatched', suggestion: null as SuggestedMatch | null, currency: 'USD' },
  { id: 'bt-005', date: '2024-07-24', description: 'Bank Fee', amount: -15.00, status: 'unmatched', suggestion: null as SuggestedMatch | null, currency: 'USD' },
  { id: 'bt-006', date: '2024-07-23', description: 'SGD Payment to STAPLES', amount: -350.00, status: 'unmatched', suggestion: { recordId: 'BILL-002', suggestedStatus: 'Paid', source: 'AI' } as SuggestedMatch, currency: 'SGD' },
];

type InternalRecord = Reimbursement;
type Invoice = Reimbursement & { customer: string, dueDate: string, total: number };
type CreditNote = { id: string; vendor: string; date: string; amount: number; reason: string; status: 'Pending' | 'Applied'; creditNoteType: 'customer' | 'vendor' };
type Payment = Reimbursement & { creditsApplied?: number; amountDue?: number };

const mockCreditNotes: CreditNote[] = [
    { id: 'CN-001', vendor: 'AWS', date: '2024-07-29', amount: 50.00, reason: 'Service Outage Credit', status: 'Pending', creditNoteType: 'vendor' },
    { id: 'CN-002', vendor: 'Staples', date: '2024-07-25', amount: 25.50, reason: 'Returned Goods', status: 'Applied', creditNoteType: 'vendor' },
    { id: 'CN-003', vendor: 'Innovate Corp', date: '2024-07-28', amount: 100.00, reason: 'Service Level Credit', status: 'Pending', creditNoteType: 'customer' },
];


const TransactionDetailsDialog = ({
    transaction,
    isOpen,
    onOpenChange,
}: {
    transaction: (InternalRecord | Invoice) | null;
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
}) => {

    const workflowSteps = React.useMemo(() => {
        if (!transaction) return [];
        const baseSteps = [{ name: 'Manager Approval', approver: transaction.requestor === 'myself' ? 'Alice' : 'Manager', status: 'Completed' }];
        if (transaction.status === 'Paid' || transaction.status === 'Reconciled') {
            baseSteps[0].status = 'Completed';
            baseSteps.push({ name: 'Finance Payment', approver: 'Diana', status: 'Completed' });
        } else if (transaction.status === 'Approved') {
             baseSteps[0].status = 'Completed';
             baseSteps.push({ name: 'Finance Payment', approver: 'Diana', status: 'Current' });
        } else if (transaction.status === 'Pending') {
            baseSteps[0].status = 'Current';
            baseSteps.push({ name: 'Finance Payment', approver: 'Diana', status: 'Pending' });
        } else if (transaction.status === 'Rejected') {
            baseSteps[0].status = 'Rejected';
            baseSteps.push({ name: 'Finance Payment', approver: 'Diana', status: 'Pending' });
        }
        return baseSteps;
    }, [transaction]);

    const WorkflowStep = ({ name, approver, status, isLast }: { name: string, approver: string, status: string, isLast: boolean }) => {
        const getIcon = () => {
            if (status === 'Completed') return <CheckCircle className="h-5 w-5 text-green-500" />;
            if (status === 'Current') return <Send className="h-5 w-5 text-blue-500" />;
            if (status === 'Rejected') return <X className="h-5 w-5 text-red-500" />;
            return <Circle className="h-5 w-5 text-muted-foreground" />;
        }
        return (
            <div className="relative flex items-start gap-4">
                {!isLast && <div className="absolute left-[9px] top-5 h-full w-px bg-border" />}
                <div className="flex-shrink-0">{getIcon()}</div>
                <div>
                    <p className={cn("font-medium", status === 'Current' && 'text-blue-500')}>{name}</p>
                    <p className="text-sm text-muted-foreground">Approver: {approver}</p>
                </div>
            </div>
        )
    };

    if (!transaction) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Transaction Details: {transaction.id}</DialogTitle>
                    <DialogDescription>
                        Full details and approval status for this transaction.
                    </DialogDescription>
                </DialogHeader>
                 <div className="space-y-6 py-4 max-h-[70vh] overflow-y-auto pr-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 space-y-6">
                             <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                                <div className="space-y-1">
                                    <p className="text-sm text-muted-foreground">Type</p>
                                    <div className="font-medium"><Badge variant="secondary">{transaction.type}</Badge></div>
                                </div>
                                 <div className="space-y-1">
                                    <p className="text-sm text-muted-foreground">Status</p>
                                    <div className="font-medium"><Badge variant="outline" className={cn("border-none", transaction.status === 'Approved' ? 'bg-green-500/20 text-green-700' : '')}>{transaction.status}</Badge></div>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-sm text-muted-foreground">Submitter</p>
                                    <p className="font-medium">{transaction.requestor}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-sm text-muted-foreground">Merchant / Vendor</p>
                                    <p className="font-medium">{transaction.merchant}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-sm text-muted-foreground">Date</p>
                                    <p className="font-medium">{format(new Date(transaction.transactionDate), "PPP")}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="font-medium text-lg">{transaction.convertedAmount.toFixed(2)} USD</p>
                                </div>
                                 <div className="space-y-1">
                                    <p className="text-sm text-muted-foreground">Category</p>
                                    <p className="font-medium">{transaction.category}</p>
                                 </div>
                                 <div className="space-y-1">
                                    <p className="text-sm text-muted-foreground">Budget</p>
                                    <p className="font-medium">{transaction.budget || 'N/A'}</p>
                                 </div>
                                 <div className="space-y-1 col-span-2">
                                    <p className="text-sm text-muted-foreground">Description</p>
                                    <p className="text-sm font-medium">{transaction.description}</p>
                                 </div>
                            </div>
                             <div className="space-y-4 rounded-md border p-4">
                                <h4 className="font-semibold flex items-center gap-2">
                                    <FileClock className="h-4 w-4 text-primary" />
                                    Reconciliation & Audit History
                                </h4>
                                <div className="space-y-4">
                                    <WorkflowStep name="Submitted" approver={transaction.requestor || 'system'} status="Completed" isLast={false} />
                                    {transaction.status === 'Reconciled' ? (
                                        <WorkflowStep name="Reconciled" approver="diana@example.com" status="Completed" isLast={true} />
                                    ) : (
                                        <WorkflowStep name="Reconciled" approver="Finance Team" status="Pending" isLast={true} />
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="md:col-span-1 space-y-2">
                            <p className="text-sm text-muted-foreground">Attachment</p>
                            <div className="relative aspect-video rounded-md border-2 border-dashed flex items-center justify-center">
                                <Image
                                    src={`https://picsum.photos/seed/${transaction.id}/600/400`}
                                    alt="Receipt attachment"
                                    layout="fill"
                                    objectFit="cover"
                                    className="rounded-md"
                                    data-ai-hint="receipt invoice"
                                />
                            </div>
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const getInvoiceStatusBadgeClass = (status: string) => {
    switch (status) {
        case 'Paid':
            return 'bg-green-500/20 text-green-700';
        case 'Sent':
            return 'bg-blue-500/20 text-blue-700';
        case 'Pending':
            return 'bg-yellow-500/20 text-yellow-700';
        case 'Overdue':
            return 'bg-red-500/20 text-red-700';
        default:
            return 'bg-gray-500/20 text-gray-700';
    }
}


const InvoicesTable = ({ 
    invoices, 
    isLoading,
    onViewDetails
}: { 
    invoices: Invoice[], 
    isLoading: boolean,
    onViewDetails: (invoice: Invoice) => void,
}) => {
    const { toast } = useToast();

    const handleAction = (action: string, invoiceId: string) => {
        toast({
            title: `Action: ${action}`,
            description: `Triggered "${action}" for invoice ${invoiceId}.`,
        });
    };
    
    return (
         <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                     <CardTitle>Customer Invoices</CardTitle>
                     <Button asChild>
                        <Link href="/accounting/invoicing">
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Create Invoice
                        </Link>
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                 <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Invoice #</TableHead>
                                <TableHead>Customer</TableHead>
                                <TableHead>Issue Date</TableHead>
                                <TableHead>Due Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Total (USD)</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                             {isLoading ? (
                                Array.from({ length: 3 }).map((_, i) => (
                                    <TableRow key={i}>
                                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                        <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                                        <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                                        <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                                    </TableRow>
                                ))
                            ) : invoices.map((invoice) => (
                                <TableRow key={invoice.id}>
                                    <TableCell className="font-medium">{invoice.id}</TableCell>
                                    <TableCell>{invoice.customer}</TableCell>
                                    <TableCell>{format(new Date(invoice.transactionDate), 'yyyy-MM-dd')}</TableCell>
                                    <TableCell>{format(new Date(invoice.dueDate), 'yyyy-MM-dd')}</TableCell>
                                    <TableCell>
                                        <Badge 
                                            variant="outline"
                                            className={cn("border-none", getInvoiceStatusBadgeClass(invoice.status))}
                                        >
                                            {invoice.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right font-mono">${invoice.total.toFixed(2)}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                {invoice.status !== 'Paid' && <DropdownMenuItem onClick={() => handleAction('Edit', invoice.id)}>Edit</DropdownMenuItem>}
                                                {invoice.status !== 'Paid' && <DropdownMenuItem onClick={() => handleAction('Mark as Paid', invoice.id)}>Mark as Paid</DropdownMenuItem>}
                                                <DropdownMenuItem onClick={() => onViewDetails(invoice)}>View Details</DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                              {invoices.length === 0 && !isLoading && (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                                        No outstanding invoices.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
};

type BuilderItem = Payment & { paymentAmount: number };

const RunBuilderSheet = ({
    isOpen,
    onOpenChange,
    items,
    bankAccounts,
    companyId,
    user
}: {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    items: Payment[];
    bankAccounts: BankAccount[];
    companyId: string;
    user: any;
}) => {
    const router = useRouter();
    const { toast } = useToast();
    const [bankAccountId, setBankAccountId] = useState('');
    const [scheduledDate, setScheduledDate] = useState<Date>();
    const [isCreating, setIsCreating] = useState(false);
    const [builderItems, setBuilderItems] = useState<BuilderItem[]>([]);

    useEffect(() => {
        if (items) {
            setBuilderItems(items.map(item => ({
                ...item,
                paymentAmount: item.amountDue || item.convertedAmount,
            })));
        }
    }, [items]);

    const handleAmountChange = (itemId: string, newAmountStr: string) => {
        const newAmount = parseFloat(newAmountStr) || 0;
        setBuilderItems(prevItems => prevItems.map(item =>
            item.id === itemId ? { ...item, paymentAmount: newAmount } : item
        ));
    };

    const totalAmount = useMemo(() => builderItems.reduce((sum, item) => sum + item.paymentAmount, 0), [builderItems]);
    const currency = useMemo(() => items.length > 0 ? items[0].currency : 'USD', [items]);

    const handleCreateRun = async () => {
        if (!bankAccountId) {
            toast({ title: "Validation Error", description: "Please select a bank account.", variant: "destructive" });
            return;
        }
        setIsCreating(true);
        try {
            const newRun = await createRun(companyId, user?.email || "user@example.com", currency);
            const runItems = builderItems.map(item => ({
                sourceType: item.type as 'Bill' | 'Reimbursement' | 'Payroll',
                sourceId: item.id,
                vendorId: item.merchant, // Assuming merchant is vendorId
                amount: item.paymentAmount,
                currency: item.currency,
            }));
            await addItemsToRun(newRun.id, companyId, runItems);
            
            toast({
                title: "Payment Run Created",
                description: `Draft payment run ${newRun.id} has been created with ${items.length} items.`,
            });
            onOpenChange(false);
            router.push(`/accounting/payment-runs/${newRun.id}`);
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "Failed to create payment run.", variant: "destructive" });
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <Sheet open={isOpen} onOpenChange={onOpenChange}>
            <SheetContent className="sm:max-w-xl w-full">
                <SheetHeader>
                    <SheetTitle>Create Payment Run</SheetTitle>
                    <SheetDescription>
                        Review items and adjust amounts before creating the run.
                    </SheetDescription>
                </SheetHeader>
                <div className="py-4 space-y-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Summary</CardDescription>
                            <CardTitle className="text-2xl">${totalAmount.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} {currency}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">{items.length} transactions selected.</p>
                        </CardContent>
                    </Card>
                    <div className="space-y-2">
                        <Label>Pay From Account</Label>
                        <Select onValueChange={setBankAccountId} value={bankAccountId}>
                            <SelectTrigger><SelectValue placeholder="Select a bank account..." /></SelectTrigger>
                            <SelectContent>
                                {bankAccounts.filter(acc => acc.status === 'Active' && acc.type === 'Bank Account').map(acc => (
                                    <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.currency})</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2">
                        <Label>Scheduled Payment Date</Label>
                         <Popover>
                            <PopoverTrigger asChild>
                                <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !scheduledDate && "text-muted-foreground")}>
                                    <Zap className="mr-2 h-4 w-4" />
                                    {scheduledDate ? format(scheduledDate, "PPP") : <span>Select a date</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <Calendar mode="single" selected={scheduledDate} onSelect={setScheduledDate} initialFocus />
                            </PopoverContent>
                        </Popover>
                    </div>
                     <div className="space-y-2">
                        <Label>Items to Pay</Label>
                        <div className="rounded-md border max-h-64 overflow-y-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Vendor</TableHead>
                                        <TableHead className="text-right">Outstanding</TableHead>
                                        <TableHead className="text-right">Amount to Pay</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {builderItems.map(item => (
                                        <TableRow key={item.id}>
                                            <TableCell>
                                                <p className="font-medium">{item.merchant}</p>
                                                <p className="text-xs text-muted-foreground">{item.id}</p>
                                            </TableCell>
                                            <TableCell className="text-right font-mono">${(item.amountDue || item.convertedAmount).toFixed(2)}</TableCell>
                                            <TableCell className="text-right">
                                                <Input
                                                    type="number"
                                                    value={item.paymentAmount}
                                                    onChange={(e) => handleAmountChange(item.id, e.target.value)}
                                                    max={item.amountDue || item.convertedAmount}
                                                    className="h-8 w-28 text-right ml-auto"
                                                />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                </div>
                 <div className="absolute bottom-6 right-6 left-6">
                    <Button onClick={handleCreateRun} className="w-full" disabled={isCreating}>
                        {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                        Create Draft Run
                    </Button>
                </div>
            </SheetContent>
        </Sheet>
    )
}

const PaymentQueue = () => {
    const { companyId, user } = useUser();
    const router = useRouter();
    const [payments, setPayments] = useState<Payment[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [selectedTransaction, setSelectedTransaction] = useState<Payment | null>(null);
    const [runBuilderOpen, setRunBuilderOpen] = useState(false);
    const [selectedRunItems, setSelectedRunItems] = useState<Payment[]>([]);

    const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
    
    // Mock applied credits for demo purposes
    const mockAppliedVendorCredits: Record<string, number> = {
        'BILL-002': 25.50,
    };

    const fetchData = React.useCallback(async () => {
        if (!companyId) return;
        setIsLoading(true);
        try {
            const [allTransactions, accounts] = await Promise.all([
                getReimbursements(companyId),
                getBankAccounts(companyId)
            ]);
            
            const approvedTransactions = allTransactions.filter(p => p.status === 'Approved');
            setPayments(approvedTransactions);
            setBankAccounts(accounts);
        } catch (error) {
            console.error("Failed to fetch data:", error);
            toast({ title: "Error", description: "Could not fetch payments and invoices.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [companyId, toast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);
    
    const augmentedPayments = useMemo(() => {
        return payments.map(p => {
            const creditsApplied = mockAppliedVendorCredits[p.id] || 0;
            return {
                ...p,
                creditsApplied,
                amountDue: p.convertedAmount - creditsApplied,
            }
        })
    }, [payments]);

    const reimbursements = augmentedPayments.filter(p => p.type === 'Reimbursement');
    const bills = augmentedPayments.filter(p => p.type === 'Bill');
    const payrolls = augmentedPayments.filter(p => p.type === 'Payroll');

    const totalAmountDue = augmentedPayments.reduce((acc, p) => acc + (p.amountDue || p.convertedAmount), 0);
    const totalUnpaidTransactions = augmentedPayments.length;

    const handleMarkAsPaid = async (ids: string[]) => {
        if (!companyId) return;
        try {
            await markReimbursementsAsPaid(ids);
            
            for (const id of ids) {
                const payment = payments.find(p => p.id === id);
                if (payment) {
                    await addAuditLog({
                        companyId,
                        user: "admin@example.com",
                        action: "UPDATE",
                        entityType: "Payment",
                        entityId: id,
                        details: `Marked ${payment.type} to ${payment.merchant || payment.requestor} as Paid. Amount: $${payment.convertedAmount.toFixed(2)}`,
                    });
                }
            }
            
            toast({ title: "Success", description: `${ids.length} transaction(s) marked as paid.` });
            await fetchData();
        } catch (error) {
             console.error("Failed to mark as paid:", error);
             toast({ title: "Error", description: "Could not mark transactions as paid.", variant: "destructive" });
        }
    }
    
    const handleViewDetails = (payment: Payment) => {
        setSelectedTransaction(payment);
        setIsDetailsOpen(true);
    }

    const handleCreatePaymentRun = (items: Payment[]) => {
        setSelectedRunItems(items);
        setRunBuilderOpen(true);
    }
    
    const vendorCreditNotes = mockCreditNotes.filter(cn => cn.creditNoteType === 'vendor');

    return (
        <div className="space-y-6">
            <TransactionDetailsDialog
                transaction={selectedTransaction}
                isOpen={isDetailsOpen}
                onOpenChange={setIsDetailsOpen}
            />
             <RunBuilderSheet 
                isOpen={runBuilderOpen}
                onOpenChange={setRunBuilderOpen}
                items={selectedRunItems}
                bankAccounts={bankAccounts}
                companyId={companyId}
                user={user}
            />
            <Card>
                 <CardHeader>
                    <CardTitle>Payables Queue</CardTitle>
                    <CardDescription>A unified list of all approved bills, reimbursements, and pay runs awaiting payment.</CardDescription>
                 </CardHeader>
                 <CardContent>
                    <div className="grid gap-4 md:grid-cols-2">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Total Amount Due (USD)</CardTitle>
                                <Banknote className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                {isLoading ? <Skeleton className="h-8 w-32" /> : <div className="text-2xl font-bold">${totalAmountDue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>}
                                <p className="text-xs text-muted-foreground">The total value of approved, unpaid transactions.</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Unpaid Transactions</CardTitle>
                                <ListTodo className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                {isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{totalUnpaidTransactions}</div>}
                                <p className="text-xs text-muted-foreground">The number of bills, reimbursements, and pay runs awaiting payment.</p>
                            </CardContent>
                        </Card>
                    </div>
                </CardContent>
            </Card>
            
            <Tabs defaultValue="reimbursements">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="reimbursements">Reimbursements ({reimbursements.length})</TabsTrigger>
                    <TabsTrigger value="bills">Vendor Bills & Credits ({bills.length + vendorCreditNotes.length})</TabsTrigger>
                    <TabsTrigger value="payroll">Payroll ({payrolls.length})</TabsTrigger>
                </TabsList>
                <TabsContent value="reimbursements">
                    <Card>
                        <PaymentItemsTable
                            payments={reimbursements}
                            isLoading={isLoading}
                            onMarkAsPaid={handleMarkAsPaid}
                            onViewDetails={handleViewDetails}
                            onPaymentRunCreate={handleCreatePaymentRun}
                            showCreateRunButton={true}
                        />
                    </Card>
                </TabsContent>
                <TabsContent value="bills">
                     <Card>
                        <PaymentItemsTable
                            payments={bills}
                            isLoading={isLoading}
                            onMarkAsPaid={handleMarkAsPaid}
                            onViewDetails={handleViewDetails}
                            onPaymentRunCreate={handleCreatePaymentRun}
                            showCreateRunButton={true}
                        />
                    </Card>
                      <Card className="mt-6">
                        <CardHeader>
                            <CardTitle>Vendor Credit Notes</CardTitle>
                            <CardDescription>Unapplied credit notes from your vendors.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Vendor</TableHead>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Reason</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right">Amount (USD)</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {vendorCreditNotes.map((note) => (
                                            <TableRow key={note.id}>
                                                <TableCell className="font-medium">{note.vendor}</TableCell>
                                                <TableCell>{note.date}</TableCell>
                                                <TableCell>{note.reason}</TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className={cn("border-none", note.status === 'Applied' ? 'bg-green-500/20 text-green-700' : 'bg-yellow-500/20 text-yellow-700')}>
                                                        {note.status}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right font-mono">${note.amount.toFixed(2)}</TableCell>
                                                <TableCell className="text-right">
                                                     <Button variant="outline" size="sm" disabled={note.status === 'Applied'}>Apply to Bill</Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {vendorCreditNotes.length === 0 && (
                                             <TableRow>
                                                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                                                    No pending vendor credit notes.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="payroll">
                    <Card>
                        <PaymentItemsTable
                            payments={payrolls}
                            isLoading={isLoading}
                            onMarkAsPaid={handleMarkAsPaid}
                            onViewDetails={handleViewDetails}
                            onPaymentRunCreate={handleCreatePaymentRun}
                            showCreateRunButton={true}
                        />
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
};

const ReceivablesQueue = () => {
    const { companyId } = useUser();
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [creditNotes, setCreditNotes] = useState<CreditNote[]>(mockCreditNotes);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [selectedTransaction, setSelectedTransaction] = useState<Invoice | null>(null);
    const [isCreditNoteOpen, setIsCreditNoteOpen] = useState(false);

    const fetchData = React.useCallback(async () => {
        if (!companyId) return;
        setIsLoading(true);
        try {
            const allTransactions = await getReimbursements(companyId);
            const pendingInvoices = allTransactions
                .filter(p => p.type === 'Invoice' && (p.status === 'Pending' || p.status === 'Sent'))
                .map(p => ({
                    ...p,
                    customer: p.merchant,
                    total: p.amount,
                    // Mocking due date, in a real scenario this would be on the data model
                    dueDate: format(new Date(p.transactionDate).setDate(new Date(p.transactionDate).getDate() + 30), 'yyyy-MM-dd')
                }));
            setInvoices(pendingInvoices);

        } catch (error) {
            console.error("Failed to fetch data:", error);
            toast({ title: "Error", description: "Could not fetch invoices.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [companyId, toast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleViewDetails = (invoice: Invoice) => {
        setSelectedTransaction(invoice);
        setIsDetailsOpen(true);
    }

    const handleMarkNoteApplied = async (note: CreditNote) => {
        if(!companyId) return;

        if (note.status === 'Applied') {
            toast({
                title: "Warning",
                description: "This credit note has already been applied.",
                variant: "destructive",
            });
            await addAuditLog({
                companyId,
                user: "admin@example.com",
                action: 'CREDIT_NOTE_APPLY_FAILED',
                entityType: 'Credit Note',
                entityId: note.id,
                details: `Attempted to re-apply an already applied credit note. Reason: Credit note already applied.`
            });
            return;
        }

        try {
            const newTransaction = await applyCreditNoteAsTransaction({
                companyId,
                note,
            });

            await addAuditLog({
                companyId,
                user: "admin@example.com",
                action: 'CREDIT_NOTE_APPLIED',
                entityType: 'Credit Note',
                entityId: note.id,
                details: `Applied credit note ${note.id} for $${note.amount.toFixed(2)} to ${note.vendor}. Created transaction ${newTransaction.id}. Credit note type: ${note.creditNoteType}.`
            });
            
            setCreditNotes(prev => prev.map(cn => cn.id === note.id ? {...cn, status: 'Applied'} : cn));
            toast({ title: 'Credit Note Applied', description: 'A transaction for the credit has been created and will appear in your GL.'})
        } catch (error) {
            console.error(error);
            toast({ title: 'Error', description: 'Could not apply credit note.', variant: 'destructive'})
        }
    }
    
    const customerCreditNotes = creditNotes.filter(cn => cn.creditNoteType === 'customer');

    return (
        <div className="space-y-6">
            <TransactionDetailsDialog
                transaction={selectedTransaction}
                isOpen={isDetailsOpen}
                onOpenChange={setIsDetailsOpen}
            />
            <InvoicesTable invoices={invoices} isLoading={isLoading} onViewDetails={handleViewDetails} />
             <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Customer Credit Notes</CardTitle>
                         <Button variant="outline" onClick={() => setIsCreditNoteOpen(true)}>
                            <FilePlus className="mr-2 h-4 w-4" />
                            Add Credit Note
                        </Button>
                    </div>
                     <CardDescription>
                        Track refunds or credits issued to your customers.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Customer</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Reason</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Amount (USD)</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {customerCreditNotes.map((note) => (
                                    <TableRow key={note.id}>
                                        <TableCell className="font-medium">{note.vendor}</TableCell>
                                        <TableCell>{note.date}</TableCell>
                                        <TableCell>{note.reason}</TableCell>
                                        <TableCell>
                                             <Badge variant="outline" className={cn("border-none", note.status === 'Applied' ? 'bg-green-500/20 text-green-700' : 'bg-yellow-500/20 text-yellow-700')}>
                                                {note.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right font-mono">${note.amount.toFixed(2)}</TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0" disabled={note.status === 'Applied'}>
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    {note.status === 'Pending' && <DropdownMenuItem onClick={() => handleMarkNoteApplied(note)}>Mark as Applied</DropdownMenuItem>}
                                                    <DropdownMenuItem>View Details</DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                 {customerCreditNotes.length === 0 && (
                                     <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                                            No pending customer credit notes.
                                        </TableCell>
                                    </TableRow>
                                 )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
            <Dialog open={isCreditNoteOpen} onOpenChange={setIsCreditNoteOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add Credit Note</DialogTitle>
                        <DialogDescription>Record a new credit note for a vendor or customer.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2"><Label>Vendor/Customer</Label><Input placeholder="e.g. Innovate Corp"/></div>
                        <div className="space-y-2"><Label>Amount</Label><Input type="number" placeholder="0.00"/></div>
                        <div className="space-y-2"><Label>Reason</Label><Input placeholder="e.g. Service Level Credit"/></div>
                        <div className="space-y-2"><Label>Type</Label>
                            <Select><SelectTrigger><SelectValue placeholder="Select credit note type..."/></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="customer">Customer Credit (AR)</SelectItem>
                                    <SelectItem value="vendor">Vendor Credit (AP)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsCreditNoteOpen(false)}>Cancel</Button>
                        <Button onClick={() => { setIsCreditNoteOpen(false); toast({title: "Credit Note Added"})}}>Save</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

type PartialMatch = { recordId: string, amount: number };

const FindMatchDialog = ({
    bankTx,
    records,
    onManualMatch,
    onViewDetails,
    isOpen,
    onOpenChange
}: {
    bankTx: typeof initialBankTransactions[0] | null;
    records: (InternalRecord | Invoice)[];
    onManualMatch: (bankTxId: string, matches: PartialMatch[]) => void;
    onViewDetails: (record: InternalRecord | Invoice) => void;
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
}) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [allocations, setAllocations] = useState<Record<string, number>>({});

    const filteredRecords = useMemo(() => {
        return records.filter(rec => 
            rec.merchant?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            ('requestor' in rec && rec.requestor?.toLowerCase().includes(searchTerm.toLowerCase())) ||
            rec.id.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [records, searchTerm]);

    const handleAllocationChange = (recordId: string, amountStr: string) => {
        const amount = parseFloat(amountStr) || 0;
        setAllocations(prev => ({ ...prev, [recordId]: amount }));
    }
    
    const handleCheckboxChange = (record: InternalRecord | Invoice, checked: boolean) => {
        const newAllocations = { ...allocations };
        if (checked) {
            newAllocations[record.id] = record.convertedAmount;
        } else {
            delete newAllocations[record.id];
        }
        setAllocations(newAllocations);
    }
    
    const totalAllocated = useMemo(() => Object.values(allocations).reduce((sum, amount) => sum + amount, 0), [allocations]);
    const remainingToAllocate = useMemo(() => (bankTx ? Math.abs(bankTx.amount) : 0) - totalAllocated, [bankTx, totalAllocated]);

    const handleMatch = () => {
        if (!bankTx) return;
        const matches: PartialMatch[] = Object.entries(allocations)
            .filter(([, amount]) => amount > 0)
            .map(([recordId, amount]) => ({ recordId, amount }));
        
        onManualMatch(bankTx.id, matches);
        onOpenChange(false);
    }

    if (!bankTx) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Find Match for Bank Transaction</DialogTitle>
                    <DialogDescription>
                        Apply bank payment of <span className="font-bold font-mono">${Math.abs(bankTx.amount).toFixed(2)}</span> to one or more internal records.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-4">
                     <div className="grid grid-cols-2 gap-4 p-4 border rounded-lg bg-muted">
                        <div className="text-center">
                            <p className="text-sm text-muted-foreground">Total Allocated</p>
                            <p className="text-2xl font-bold font-mono text-primary">${totalAllocated.toFixed(2)}</p>
                        </div>
                        <div className="text-center">
                            <p className="text-sm text-muted-foreground">Remaining to Allocate</p>
                            <p className={cn("text-2xl font-bold font-mono", remainingToAllocate < 0 ? 'text-destructive' : 'text-green-600' )}>${remainingToAllocate.toFixed(2)}</p>
                        </div>
                    </div>
                    <Input 
                        placeholder="Search by merchant, requestor, customer, or ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <div className="rounded-md border max-h-64 overflow-y-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead padding="checkbox"><Checkbox disabled /></TableHead>
                                    <TableHead>ID</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Merchant/Customer</TableHead>
                                    <TableHead>Total Amount</TableHead>
                                    <TableHead className="w-48">Amount to Apply</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredRecords.map(rec => (
                                    <TableRow key={rec.id}>
                                        <TableCell padding="checkbox">
                                            <Checkbox 
                                                onCheckedChange={(checked) => handleCheckboxChange(rec, !!checked)}
                                                checked={!!allocations[rec.id]}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Button variant="link" className="p-0 h-auto" onClick={() => onViewDetails(rec)}>{rec.id}</Button>
                                        </TableCell>
                                        <TableCell>{rec.transactionDate}</TableCell>
                                        <TableCell>{rec.merchant || ('requestor' in rec && rec.requestor)}</TableCell>
                                        <TableCell>${rec.convertedAmount.toFixed(2)}</TableCell>
                                        <TableCell>
                                             <Input
                                                type="number"
                                                value={allocations[rec.id] || ''}
                                                onChange={(e) => handleAllocationChange(rec.id, e.target.value)}
                                                placeholder="0.00"
                                                className="text-right"
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </div>
                 <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleMatch} disabled={totalAllocated <= 0 || remainingToAllocate < 0}>Match Transactions</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const ViewMatchDialog = ({
    matchData,
    isOpen,
    onOpenChange,
    onConfirm,
    onReject,
    isSuggestion = false,
}: {
    matchData: { bankTx: typeof initialBankTransactions[0], internalRecord: InternalRecord | Invoice } | null,
    isOpen: boolean,
    onOpenChange: (open: boolean) => void;
    onConfirm?: () => void;
    onReject?: () => void;
    isSuggestion?: boolean;
}) => {
    if (!matchData) {
        return (
            <Dialog open={isOpen} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-lg">
                    {/* Empty shell to allow animations to complete */}
                </DialogContent>
            </Dialog>
        );
    }
    
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{isSuggestion ? "Confirm AI Suggestion" : "Reconciliation Match Details"}</DialogTitle>
                    <DialogDescription>
                        {isSuggestion ? "AI has suggested a match. Please review and confirm." : "Comparing bank statement line with the linked internal record."}
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <div className="rounded-md border">
                        <Table>
                             <TableHeader>
                                <TableRow>
                                    <TableHead className="w-1/3">Field</TableHead>
                                    <TableHead className="w-1/3 font-semibold">Bank Statement</TableHead>
                                    <TableHead className="w-1/3 font-semibold">Internal Record</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow>
                                    <TableCell className="text-muted-foreground">Date</TableCell>
                                    <TableCell>{format(new Date(matchData.bankTx.date), 'PP')}</TableCell>
                                    <TableCell>{format(new Date(matchData.internalRecord.transactionDate), 'PP')}</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="text-muted-foreground">Description / Merchant</TableCell>
                                    <TableCell>{matchData.bankTx.description}</TableCell>
                                    <TableCell>{matchData.internalRecord.merchant}</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="text-muted-foreground">Amount</TableCell>
                                    <TableCell className={cn('font-mono', matchData.bankTx.amount < 0 && 'text-destructive')}>
                                        ${matchData.bankTx.amount.toFixed(2)} {matchData.bankTx.currency}
                                    </TableCell>
                                    <TableCell className="font-mono">
                                        ${matchData.internalRecord.convertedAmount.toFixed(2)} USD
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="text-muted-foreground">Type</TableCell>
                                    <TableCell>Bank Transaction</TableCell>
                                    <TableCell>{matchData.internalRecord.type}</TableCell>
                                </TableRow>
                                 <TableRow>
                                    <TableCell className="text-muted-foreground">Reference ID</TableCell>
                                    <TableCell>{matchData.bankTx.id}</TableCell>
                                    <TableCell>{matchData.internalRecord.id}</TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => { onReject?.(); onOpenChange(false); }}>
                        {isSuggestion ? 'Reject' : 'Close'}
                    </Button>
                    {isSuggestion && onConfirm && <Button onClick={onConfirm}><Check className="mr-2 h-4 w-4" />Confirm Match</Button>}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const TransferDialog = ({
    isOpen,
    onOpenChange,
    onConfirm,
    bankTx,
    accounts,
}: {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: (bankTx: typeof initialBankTransactions[0], destinationAccountId: string) => void;
    bankTx: typeof initialBankTransactions[0] | null;
    accounts: BankAccount[];
}) => {
    const [selectedAccount, setSelectedAccount] = useState('');
    const searchParams = useSearchParams();
    const currentAccountId = searchParams.get('accountId');

    if (!bankTx) return null;

    const handleConfirm = () => {
        if (selectedAccount) {
            onConfirm(bankTx, selectedAccount);
            onOpenChange(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Mark as Internal Transfer</DialogTitle>
                    <DialogDescription>
                        Select the other bank account involved in this transfer. This will create a corresponding transaction and mark both as reconciled.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-1">
                        <Label htmlFor="from-to-account">From/To Account</Label>
                        <Select value={selectedAccount} onValueChange={setSelectedAccount}>
                            <SelectTrigger id="from-to-account">
                                <SelectValue placeholder="Select an account..." />
                            </SelectTrigger>
                            <SelectContent>
                                {accounts
                                    .filter(acc => acc.id !== currentAccountId)
                                    .map(acc => (
                                        <SelectItem key={acc.id} value={acc.id}>
                                            {acc.name} ({acc.currency})
                                        </SelectItem>
                                    ))
                                }
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleConfirm} disabled={!selectedAccount}>Confirm Transfer</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

const Reconciliation = () => {
    const { companyId } = useUser();
    const { toast } = useToast();
    const router = useRouter();
    const [bankTransactions, setBankTransactions] = useState(initialBankTransactions);
    const [internalRecords, setInternalRecords] = useState<InternalRecord[]>([]);
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [isMatching, setIsMatching] = useState(false);
    const [isFindMatchOpen, setIsFindMatchOpen] = useState(false);
    const [isViewMatchOpen, setIsViewMatchOpen] = useState(false);
    const [selectedBankTx, setSelectedBankTx] = useState<typeof bankTransactions[0] | null>(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [selectedDetailItem, setSelectedDetailItem] = useState<(InternalRecord | Invoice) | null>(null);
    const [selectedMatchData, setSelectedMatchData] = useState<{bankTx: typeof bankTransactions[0], internalRecord: InternalRecord | Invoice} | null>(null);
    const [bankRules, setBankRules] = useState<BankRule[]>([]);
    const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false);
    const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
    const [selectedTxIds, setSelectedTxIds] = React.useState<string[]>([]);


    const [statementBalance, setStatementBalance] = useState(50000);
    const [glBalance, setGlBalance] = useState(50100);
    const [periodLocked, setPeriodLocked] = useState(false);


    const fetchInternalRecords = React.useCallback(async () => {
        if (!companyId) return;
        const allTransactions = await getReimbursements(companyId);
        setInternalRecords(allTransactions); // Keep all records for matching
        setInvoices(allTransactions.filter(t => t.type === 'Invoice').map(p => ({
            ...p,
            customer: p.merchant,
            total: p.amount,
            dueDate: format(new Date(p.transactionDate).setDate(new Date(p.transactionDate).getDate() + 30), 'yyyy-MM-dd')
        })));
    }, [companyId]);

    const fetchBankData = React.useCallback(async () => {
        if (!companyId) return;
        const [rules, accounts] = await Promise.all([
            getBankRules(companyId),
            getBankAccounts(companyId)
        ]);
        setBankRules(rules);
        setBankAccounts(accounts);
    }, [companyId]);

    useEffect(() => {
        fetchInternalRecords();
        fetchBankData();
    }, [fetchInternalRecords, fetchBankData]);
    
    const handleFindMatch = (bankTx: typeof bankTransactions[0]) => {
        setSelectedBankTx(bankTx);
        setIsFindMatchOpen(true);
    };
    
    const handleTransferClick = (bankTx: typeof bankTransactions[0]) => {
        setSelectedBankTx(bankTx);
        setIsTransferDialogOpen(true);
    };

    const handleAction = async (action: string, details: string, entityType: string, entityId: string) => {
        if (!companyId) return;
        await addAuditLog({ companyId, user: "admin@example.com", action, entityType, entityId, details });
        toast({ title: "Action Logged", description: details });
    };

    const handleCreateFromTransaction = (tx: typeof bankTransactions[0]) => {
        const query = new URLSearchParams({
            vendor: tx.description,
            invoiceAmount: Math.abs(tx.amount).toString(),
            currency: tx.currency,
            invoiceDate: tx.date,
        }).toString();

        router.push(`/expenses/bills?${query}`);
    };

    const applyBankRules = (txs: typeof initialBankTransactions) => {
        return txs.map(tx => {
            if (tx.suggestion) return tx; // Don't override existing suggestions
            for (const rule of bankRules) {
                let match = false;
                if (rule.conditionField === 'description' && rule.conditionOperator === 'contains') {
                    match = tx.description.toLowerCase().includes(rule.conditionValue.toLowerCase());
                } else if (rule.conditionField === 'description' && rule.conditionOperator === 'equals') {
                    match = tx.description.toLowerCase() === rule.conditionValue.toLowerCase();
                } // ... other conditions for amount etc. can be added here
                
                if (match) {
                     return { ...tx, suggestion: { recordId: rule.actionValue, suggestedStatus: 'Reconciled', source: 'Rule' } };
                }
            }
            return tx;
        });
    }

    const handleAiMatch = async () => {
        if (!companyId) return;
        setIsMatching(true);
        toast({ title: "Matching In Progress...", description: "AI and bank rules are analyzing transactions..." });
        
        // 1. Apply Bank Rules first
        const ruleAppliedTxs = applyBankRules(bankTransactions);
        setBankTransactions(ruleAppliedTxs);
        const ruleMatchCount = ruleAppliedTxs.filter(tx => tx.suggestion?.source === 'Rule').length;
        if(ruleMatchCount > 0) {
             toast({ title: "Bank Rules Applied", description: `${ruleMatchCount} matches found based on your rules.` });
        }
        
        try {
            const unmatchedBankTxs = ruleAppliedTxs.filter(t => t.status === 'unmatched' && !t.suggestion);
            if (unmatchedBankTxs.length === 0) {
                 toast({ title: "AI Auto-Match", description: "No remaining transactions to match." });
                 setIsMatching(false);
                 return;
            }
            
            const result: MatchBankTransactionsOutput = await matchBankTransactions({
                bankTransactions: unmatchedBankTxs.map(t => ({...t, amount: t.amount})),
                internalRecords: internalRecords.map(t => ({ id: t.id, date: t.transactionDate, merchant: t.merchant, amount: t.convertedAmount, type: t.type, status: t.status })),
                invoices: invoices.map(i => ({ id: i.id, date: i.transactionDate, customer: i.customer, amount: i.total, status: i.status })),
                creditNotes: mockCreditNotes.map(cn => ({...cn})),
                expectedTransactions: [],
            });

            setBankTransactions(prevTxs => prevTxs.map(tx => {
                if (result[tx.id]) {
                    return { ...tx, suggestion: { ...result[tx.id]!, source: 'AI' }};
                }
                return tx;
            }));
            const aiMatchCount = Object.values(result).filter(v => v).length;
            if(aiMatchCount > 0) {
                await addAuditLog({ companyId, user: 'AI Assistant', action: 'AI_SUGGESTION', entityType: 'Bank Reconciliation', entityId: `BR-${Date.now()}`, details: `AI suggested ${aiMatchCount} matches for bank transactions.` });
                toast({ title: "AI Complete", description: `AI has suggested ${aiMatchCount} potential matches.` });
            } else if (ruleMatchCount === 0) {
                 toast({ title: "No Matches Found", description: "Neither Bank Rules nor AI could find any new matches." });
            }

        } catch (error) {
            console.error("AI matching error:", error);
            toast({ title: "AI Error", description: "Could not perform AI matching.", variant: "destructive" });
        } finally {
            setIsMatching(false);
        }
    }
    
    const acceptMatch = async (bankTxId: string, recordId: string, suggestedStatus: 'Paid' | 'Reconciled' | 'Applied', amount?: number) => {
        if (!companyId) return;
        
        const allRecords = [...internalRecords, ...invoices];
        const recordToUpdate = allRecords.find(rec => rec.id === recordId);
        if (!recordToUpdate) {
             // Handle Credit Note case separately for now
            const creditNote = mockCreditNotes.find(cn => cn.id === recordId);
            if (creditNote && suggestedStatus === 'Applied') {
                 await addAuditLog({ companyId, user: "admin@example.com", action: 'CREDIT_NOTE_APPLIED', entityType: 'Bank Transaction', entityId: bankTxId, details: `Applied credit note ${creditNote.id} to bank transaction.` });
                toast({ title: "Credit Note Applied", description: `Credit Note ${creditNote.id} applied.` });
                 setBankTransactions(prevTxs => prevTxs.map(tx => tx.id === bankTxId ? { ...tx, status: 'matched', suggestion: { recordId, suggestedStatus } } : tx));
            } else {
                 toast({ title: "Error", description: "Could not find internal record to match.", variant: "destructive" });
            }
            return;
        }
    
        markReimbursementsAsPaid([recordId]);
        
        setBankTransactions(prevTxs => prevTxs.map(tx => tx.id === bankTxId ? { ...tx, status: 'matched', suggestion: { recordId, suggestedStatus } } : tx));
        
        let auditAction = recordToUpdate.type === 'Invoice' ? 'AR_RECEIPT_APPLIED' : 'AI_ACTION_ACCEPTED';
        let auditDetails = `User accepted AI match for transaction ${bankTxId}. Linked to internal record ${recordId} and set status to ${suggestedStatus}.`;
        if (amount) {
            auditDetails += ` Applied amount: $${amount.toFixed(2)}.`;
        }
        
        if(auditAction === 'AR_RECEIPT_APPLIED') {
            auditDetails = `Applied receipt for bank tx ${bankTxId} to invoice ${recordId}.`;
        }

        await addAuditLog({ companyId, user: "admin@example.com", action: auditAction, entityType: "Bank Transaction", entityId: bankTxId, details: auditDetails });
        toast({ title: "Match Accepted", description: `Transaction reconciled and status updated to ${suggestedStatus}.` });
        
        await fetchInternalRecords();
    }
    
    const handleAcceptSuggestion = (bankTx: typeof bankTransactions[0]) => {
        if (!bankTx.suggestion) return;
        const allRecords = [...internalRecords, ...invoices, ...mockCreditNotes];
        const matchedRecord = allRecords.find(r => r.id === bankTx.suggestion!.recordId);
        
        if (matchedRecord) {
            setSelectedMatchData({ bankTx, internalRecord: matchedRecord as any });
            setIsViewMatchOpen(true);
        } else {
            toast({title: "Record not found", description: "The matched record details are not available in the current view."})
        }
    }
    
    const handleConfirmSuggestion = () => {
        if (!selectedMatchData || !selectedMatchData.bankTx.suggestion) return;
        const { bankTx } = selectedMatchData;
        const { recordId, suggestedStatus } = bankTx.suggestion!;
        acceptMatch(bankTx.id, recordId, suggestedStatus);
        setIsViewMatchOpen(false);
    }
    
    const handleRejectSuggestion = async (bankTxId: string) => {
        setBankTransactions(prevTxs => prevTxs.map(tx => tx.id === bankTxId ? { ...tx, suggestion: null } : tx));
        await addAuditLog({
            companyId: companyId!,
            user: "admin@example.com",
            action: 'AI_ACTION_REJECTED',
            entityType: 'Bank Transaction',
            entityId: bankTxId,
            details: `User rejected AI match for transaction ${bankTxId}`
        });
        toast({ title: 'Suggestion Rejected', description: 'The AI suggestion has been dismissed.'});
    }

    
    const handleManualMatch = async (bankTxId: string, matches: PartialMatch[]) => {
        if (!companyId) return;

        let auditDetails = `Manually matched bank transaction ${bankTxId} to multiple records: `;
        const allocations: string[] = [];
        let isAR = false;

        for (const match of matches) {
            const { recordId, amount } = match;
            const recordToUpdate = [...internalRecords, ...invoices].find(rec => rec.id === recordId);
            if (!recordToUpdate) continue;
            
            if (recordToUpdate.type === 'Invoice') isAR = true;

            // In a real app, you'd update the internal record's balance.
            // For now, we simulate by marking as paid if fully paid.
            if(amount === recordToUpdate.convertedAmount) {
                markReimbursementsAsPaid([recordId]);
            } else {
                updateTransaction(recordId, { amountDue: recordToUpdate.convertedAmount - amount, status: 'PartPaid' });
            }
            allocations.push(`$${amount.toFixed(2)} to ${recordId}`);

            const bankTx = bankTransactions.find(btx => btx.id === bankTxId);
            if (bankTx && recordToUpdate.glAccount) {
                await learnBankRuleFromCorrection({
                    companyId,
                    description: bankTx.description,
                    merchant: recordToUpdate.merchant,
                    chosenGL: recordToUpdate.glAccount,
                });
            }
        }
        
        auditDetails += allocations.join(', ');

        setBankTransactions(prevTxs => prevTxs.map(tx => tx.id === bankTxId ? { ...tx, status: 'matched', description: `${tx.description} (Split Payment)` } : tx));
        
        await addAuditLog({ companyId, user: "admin@example.com", action: isAR ? "AR_PARTIAL_RECEIPT_APPLIED" : "MATCH", entityType: "Bank Transaction", entityId: bankTxId, details: auditDetails });
        
        toast({ title: "Split Match Accepted", description: `Transaction has been split and reconciled.` });
        
        fetchInternalRecords();
        setIsFindMatchOpen(false);
    }
    
    const handleMarkAsTransfer = async (tx: typeof initialBankTransactions[0], destinationAccountId: string) => {
        if (!companyId) return;

        const destinationAccount = bankAccounts.find(acc => acc.id === destinationAccountId);
        if (!destinationAccount) {
            toast({ title: "Error", description: "Destination account not found.", variant: "destructive" });
            return;
        }

        try {
            await addReimbursement({
                companyId,
                type: 'Transfer',
                merchant: `Transfer to ${destinationAccount.name}`,
                description: `Internal transfer from bank transaction ${tx.id}`,
                amount: Math.abs(tx.amount),
                currency: tx.currency,
                convertedAmount: Math.abs(tx.amount), // Assuming same currency for simplicity
                transactionDate: tx.date,
                category: 'Internal Transfer',
                status: 'Reconciled',
            });

            setBankTransactions(prev => prev.map(t => t.id === tx.id ? { ...t, status: 'matched' } : t));

            await addAuditLog({
                companyId,
                user: "admin@example.com",
                action: "TRANSFER",
                entityType: "Bank Transaction",
                entityId: tx.id,
                details: `Marked as transfer to ${destinationAccount.name}`,
            });

            toast({ title: "Transfer Recorded", description: "The internal bank transfer has been recorded." });

        } catch (error) {
            console.error("Transfer error:", error);
            toast({ title: "Error", description: "Could not record bank transfer.", variant: "destructive" });
        }
    }

    const handleWriteOff = async (tx: typeof bankTransactions[0]) => {
        if (!companyId) return;
        try {
            await writeOffTransaction({
                companyId,
                merchant: tx.description,
                amount: Math.abs(tx.amount),
                currency: tx.currency,
                transactionDate: tx.date,
            });
             setBankTransactions(prevTxs => prevTxs.map(t => t.id === tx.id ? { ...tx, status: 'matched' } : t));
             await addAuditLog({
                 companyId,
                 user: "admin@example.com",
                 action: "WRITE_OFF",
                 entityType: "Bank Transaction",
                 entityId: tx.id,
                 details: `Wrote off transaction: ${tx.description} for ${tx.amount} ${tx.currency}`,
             });
             toast({ title: "Transaction Written Off", description: "The transaction has been reconciled as a bank fee/misc expense." });
        } catch (error) {
             console.error("Write-off error:", error);
            toast({ title: "Error", description: "Could not write off transaction.", variant: "destructive" });
        }
    }
    
    const handleLockPeriod = async () => {
        if(difference !== 0) {
            toast({ title: "Cannot Lock Period", description: "The difference must be zero before locking.", variant: "destructive" });
            return;
        }
        if (!companyId) return;
        setPeriodLocked(true);
        await addAuditLog({
            companyId,
            user: 'admin@example.com',
            action: 'LOCK',
            entityType: 'Reconciliation Period',
            entityId: `REC-2024-07`,
            details: 'Locked reconciliation period for July 2024.'
        });
        toast({ title: "Period Locked", description: "July 2024 has been locked. No further edits are allowed."});
    }

    const difference = useMemo(() => glBalance - statementBalance, [glBalance, statementBalance]);

    const handleViewDetails = (record: InternalRecord | Invoice | null) => {
        if (record) {
            setSelectedDetailItem(record);
            setIsDetailsOpen(true);
        }
    };
    
    const handleViewMatch = (bankTx: typeof bankTransactions[0]) => {
        if (!bankTx.suggestion) return;
        const allRecords = [...internalRecords, ...invoices];
        const matchedRecord = allRecords.find(r => r.id === bankTx.suggestion!.recordId);
        
        if (matchedRecord) {
            setSelectedMatchData({ bankTx, internalRecord: matchedRecord });
            setIsViewMatchOpen(true);
        } else {
            toast({title: "Record not found", description: "The matched record details are not available in the current view."})
        }
    };
    
    const handleSelectAll = (checked: boolean | string) => {
        if (checked === true) {
            setSelectedTxIds(bankTransactions.filter(tx => tx.suggestion).map(tx => tx.id));
        } else {
            setSelectedTxIds([]);
        }
    };

    const handleRowSelect = (txId: string, checked: boolean) => {
        setSelectedTxIds(prev =>
            checked ? [...prev, txId] : prev.filter(id => id !== txId)
        );
    };

    const handleConfirmSelected = () => {
        const txsToConfirm = bankTransactions.filter(
            tx => selectedTxIds.includes(tx.id) && tx.suggestion
        );
        txsToConfirm.forEach(tx => {
            if (tx.suggestion) {
                acceptMatch(tx.id, tx.suggestion.recordId, tx.suggestion.suggestedStatus);
            }
        });
        setSelectedTxIds([]);
    };
    
    const selectedWithSuggestions = bankTransactions.filter(tx => selectedTxIds.includes(tx.id) && tx.suggestion);


    return (
        <div className="space-y-6">
            <FindMatchDialog
                bankTx={selectedBankTx}
                records={[...internalRecords, ...invoices]}
                onManualMatch={handleManualMatch}
                onViewDetails={handleViewDetails}
                isOpen={isFindMatchOpen}
                onOpenChange={setIsFindMatchOpen}
            />
            <TransactionDetailsDialog
                transaction={selectedDetailItem}
                isOpen={isDetailsOpen}
                onOpenChange={setIsDetailsOpen}
            />
             <ViewMatchDialog
                matchData={selectedMatchData}
                isOpen={isViewMatchOpen}
                onOpenChange={setIsViewMatchOpen}
                onConfirm={handleConfirmSuggestion}
                onReject={() => selectedMatchData && handleRejectSuggestion(selectedMatchData.bankTx.id)}
                isSuggestion={!!selectedMatchData && selectedMatchData.bankTx.status !== 'matched'}
            />
            <TransferDialog
                isOpen={isTransferDialogOpen}
                onOpenChange={setIsTransferDialogOpen}
                onConfirm={handleMarkAsTransfer}
                bankTx={selectedBankTx}
                accounts={bankAccounts}
            />
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div><CardTitle>Bank Statement Transactions</CardTitle><CardDescription>Match imported bank statement lines with your internal records.</CardDescription></div>
                        <div className="flex gap-2">
                            <Button onClick={handleAiMatch} disabled={isMatching || periodLocked}>
                                {isMatching ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Bot className="mr-2 h-4 w-4" />}
                                Auto-Match
                            </Button>
                            <Button onClick={() => handleAction('IMPORT', 'Imported new bank statement.', 'Bank Statement', `STMT-${Date.now()}`)} disabled={periodLocked}>
                                <Upload className="mr-2 h-4 w-4" /> Import Bank Statement
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Card className="mb-6 bg-muted/50">
                        <CardHeader>
                             <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <ShieldCheck className="h-5 w-5 text-primary"/>
                                    <CardTitle className="text-lg">Reconciliation Summary</CardTitle>
                                </div>
                                <div className="flex items-center gap-4">
                                     <Badge variant={periodLocked ? "secondary" : "default"} className={cn(periodLocked ? "bg-red-200 text-red-800" : "bg-green-200 text-green-800")}>
                                        {periodLocked ? "Period Locked" : "Period Open"}
                                    </Badge>
                                    <Button onClick={handleLockPeriod} disabled={periodLocked || difference !== 0}>
                                        <Lock className="mr-2 h-4 w-4" /> Lock Period
                                    </Button>
                                </div>
                            </div>
                            <CardDescription>Verify that the bank statement balance matches the general ledger.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                                <div>
                                    <Label htmlFor="statement-balance">Bank Statement Balance</Label>
                                    <Input id="statement-balance" type="number" value={statementBalance} onChange={(e) => setStatementBalance(parseFloat(e.target.value) || 0)} disabled={periodLocked} />
                                </div>
                                <div>
                                     <Label>GL Balance (Cash Account)</Label>
                                     <div className="text-lg font-mono p-2 rounded-md border bg-background">${glBalance.toLocaleString()}</div>
                                </div>
                                <div>
                                    <Label>Difference</Label>
                                    <div className={cn("text-lg font-mono p-2 rounded-md border", difference !== 0 ? "text-destructive border-destructive bg-destructive/10" : "text-green-600 border-green-600/50 bg-green-500/10")}>
                                        ${difference.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </div>
                                </div>
                             </div>
                        </CardContent>
                    </Card>
                    <div className="rounded-md border">
                        <div className="p-4 flex items-center justify-end">
                             {selectedWithSuggestions.length > 0 && (
                                <Button onClick={handleConfirmSelected}>
                                    <Check className="mr-2 h-4 w-4" />
                                    Confirm {selectedWithSuggestions.length} Selected
                                </Button>
                            )}
                        </div>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead padding="checkbox">
                                        <Checkbox
                                            checked={
                                                selectedTxIds.length > 0 &&
                                                selectedTxIds.length === bankTransactions.filter(tx => tx.suggestion).length &&
                                                bankTransactions.filter(tx => tx.suggestion).length > 0
                                            }
                                            onCheckedChange={handleSelectAll}
                                            aria-label="Select all"
                                        />
                                    </TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead className="text-center">Status</TableHead>
                                    <TableHead className="text-center">Suggested Match</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {bankTransactions.map((tx) => (
                                    <TableRow key={tx.id}>
                                         <TableCell padding="checkbox">
                                            <Checkbox
                                                checked={selectedTxIds.includes(tx.id)}
                                                onCheckedChange={(checked) => handleRowSelect(tx.id, !!checked)}
                                                aria-label={`Select transaction ${tx.id}`}
                                                disabled={!tx.suggestion}
                                            />
                                        </TableCell>
                                        <TableCell>{tx.date}</TableCell>
                                        <TableCell className="font-medium">{tx.description}</TableCell>
                                        <TableCell className="text-right font-mono">
                                            <div className={cn(tx.amount < 0 ? 'text-destructive' : 'text-green-600')}>{tx.amount < 0 ? `-$${Math.abs(tx.amount).toFixed(2)}` : `$${tx.amount.toFixed(2)}`}</div>
                                            {tx.currency !== 'USD' && <div className="text-xs text-muted-foreground">{Math.abs(tx.amount).toFixed(2)} {tx.currency}</div>}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            {tx.status === 'matched' ? <span className="flex items-center justify-center gap-2 text-green-600"><Check className="h-4 w-4"/> Matched</span> : <span className="flex items-center justify-center gap-2 text-yellow-600"><FileWarning className="h-4 w-4"/> Unmatched</span>}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            {tx.suggestion && tx.suggestion.recordId ? (
                                                <div className="flex items-center justify-center gap-1">
                                                    <Badge variant="outline" className={cn("border-none", tx.suggestion.source === 'Rule' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700')}>{tx.suggestion.source}</Badge>
                                                    <Button variant="link" size="sm" onClick={() => handleViewMatch(tx)}>{tx.suggestion.recordId}</Button>
                                                </div>
                                            ) : <span className="text-muted-foreground">-</span>}
                                        </TableCell>
                                        <TableCell className="text-right space-x-2">
                                            {tx.status === 'unmatched' && (
                                                <>
                                                    {tx.suggestion ? <Button variant="outline" size="sm" onClick={() => handleAcceptSuggestion(tx)} disabled={periodLocked}>
                                                        <Check className="mr-2 h-4 w-4"/>View & Confirm Match
                                                    </Button> : null}
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                             <Button variant="outline" size="sm" disabled={periodLocked}>Actions</Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent>
                                                            <DropdownMenuItem onClick={() => handleFindMatch(tx)}><Search className="mr-2 h-4 w-4"/>Find Match</DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleTransferClick(tx)}><ArrowRightLeft className="mr-2 h-4 w-4"/>Mark as Transfer</DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleCreateFromTransaction(tx)}><Plus className="mr-2 h-4 w-4"/>Create</DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem className="text-amber-600 focus:text-amber-700" onClick={() => handleWriteOff(tx)}>
                                                                <Edit2 className="mr-2 h-4 w-4"/>Write-off as Misc.
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </>
                                            )}
                                            {tx.status === 'matched' && (
                                                <Button variant="outline" size="sm" onClick={() => handleViewMatch(tx)}>
                                                    View Match
                                                </Button>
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
    );
};

export default function BankReconciliationPage() {
  const test = 1;
    return (
        <Card>
            <CardHeader>
                <CardTitle>Accountant's Workbench</CardTitle>
                <CardDescription>Reconcile bank statements, process payments, and manage receivables in one place.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Tabs defaultValue="reconciliation">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="reconciliation">Reconciliation</TabsTrigger>
                        <TabsTrigger value="payment-queue">Payment Queue</TabsTrigger>
                        <TabsTrigger value="receivables-queue">Receivables Queue</TabsTrigger>
                    </TabsList>
                    <TabsContent value="reconciliation" className="pt-6">
                        <Reconciliation />
                    </TabsContent>
                    <TabsContent value="payment-queue" className="pt-6">
                        <PaymentQueue />
                    </TabsContent>
                    <TabsContent value="receivables-queue" className="pt-6">
                        <ReceivablesQueue />
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    )
}

    
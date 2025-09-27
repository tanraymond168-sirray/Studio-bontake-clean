

"use client";

import * as React from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DateRange } from "react-day-picker";
import { addDays, format } from "date-fns";
import { CalendarIcon, Search, Undo, Edit, Save, FileClock, Send, CheckCircle, Circle, X, FileText, Loader2, ListTodo, Banknote } from "lucide-react";
import { cn } from "@/lib/utils";
import { getReimbursements, Reimbursement, updateTransaction, undoReconciliation } from "@/services/reimbursement";
import { Skeleton } from "@/components/ui/skeleton";
import { useUser } from "@/contexts/user-context";
import { addAuditLog } from "@/services/audit";
import { useToast } from "@/hooks/use-toast";
import Image from "next/image";
import Link from "next/link";
import { PaymentItemsTable } from "@/components/accounting/PaymentItemsTable";
import { getCapabilities, Capabilities } from "@/services/settings";
import { createRun, addItems as addItemsToRun } from "@/services/payment-runs";
import { getBankAccounts, type BankAccount } from "@/services/bank-accounts";
import { useRouter } from "next/navigation";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";

// Augment Reimbursement to include costCenter for display purposes
type Transaction = Reimbursement & { costCenter?: string };
type Payment = Reimbursement & { creditsApplied?: number; amountDue?: number };

const EditTransactionDialog = ({
    transaction,
    isOpen,
    onOpenChange,
    onSave,
}: {
    transaction: Transaction | null;
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onSave: (id: string, merchant: string, description: string) => void;
}) => {
    const [merchant, setMerchant] = React.useState('');
    const [description, setDescription] = React.useState('');

    React.useEffect(() => {
        if (transaction) {
            setMerchant(transaction.merchant);
            setDescription(transaction.description || '');
        }
    }, [transaction]);

    if (!transaction) return null;
    
    const handleSave = () => {
        onSave(transaction.id, merchant, description);
        onOpenChange(false);
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Edit Transaction {transaction.id}</DialogTitle>
                    <DialogDescription>
                        Make changes to the transaction details. All changes will be logged.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="merchant">Merchant</Label>
                        <Input id="merchant" value={merchant} onChange={(e) => setMerchant(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSave}>
                        <Save className="mr-2 h-4 w-4" /> Save Changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const TransactionDetailsDialog = ({
    transaction,
    isOpen,
    onOpenChange,
}: {
    transaction: Transaction | null;
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
}) => {

    const workflowSteps = React.useMemo(() => {
        if (!transaction) return [];
        // This is mock logic. A real implementation would fetch this from a service.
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
                                    <p className="text-sm text-muted-foreground">Amount</p>
                                    <p className="font-medium text-lg">{transaction.amount.toFixed(2)} {transaction.currency}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-sm text-muted-foreground">Converted Amount</p>
                                    <p className="font-medium text-lg">${transaction.convertedAmount.toFixed(2)} USD</p>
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
    const [bankAccountId, setBankAccountId] = React.useState('');
    const [scheduledDate, setScheduledDate] = React.useState<Date>();
    const [isCreating, setIsCreating] = React.useState(false);

    const totalAmount = React.useMemo(() => items.reduce((sum, item) => sum + (item.amountDue || item.convertedAmount), 0), [items]);
    const currency = React.useMemo(() => items.length > 0 ? items[0].currency : 'USD', [items]);

    const handleCreateRun = async () => {
        if (!bankAccountId) {
            toast({ title: "Validation Error", description: "Please select a bank account.", variant: "destructive" });
            return;
        }
        setIsCreating(true);
        try {
            const newRun = await createRun(companyId, user?.email || "user@example.com", currency);
            const runItems = items.map(item => ({
                sourceType: item.type as 'Bill' | 'Reimbursement' | 'Payroll',
                sourceId: item.id,
                vendorId: item.merchant, // Assuming merchant is vendorId
                amount: item.amountDue || item.convertedAmount,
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
            <SheetContent className="sm:max-w-md">
                <SheetHeader>
                    <SheetTitle>Create Payment Run</SheetTitle>
                    <SheetDescription>
                        Review the selected items and create a new payment run.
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
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {scheduledDate ? format(scheduledDate, "PPP") : <span>Select a date</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <Calendar mode="single" selected={scheduledDate} onSelect={setScheduledDate} initialFocus />
                            </PopoverContent>
                        </Popover>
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

export default function AllTransactionsPage() {
    const [date, setDate] = React.useState<DateRange | undefined>({
        from: new Date(2024, 6, 1),
        to: addDays(new Date(), 30),
      })
    const [transactions, setTransactions] = React.useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const { effectiveRole, companyId, user } = useUser();
    const { toast } = useToast();
    const router = useRouter();

    const [isEditOpen, setIsEditOpen] = React.useState(false);
    const [isDetailsOpen, setIsDetailsOpen] = React.useState(false);
    const [selectedTransaction, setSelectedTransaction] = React.useState<Transaction | null>(null);
    const [capabilities, setCapabilities] = React.useState<Capabilities | null>(null);
    
    const [runBuilderOpen, setRunBuilderOpen] = React.useState(false);
    const [selectedRunItems, setSelectedRunItems] = React.useState<Payment[]>([]);
    const [bankAccounts, setBankAccounts] = React.useState<BankAccount[]>([]);

    const canEdit = effectiveRole === 'Admin' || effectiveRole === 'Super Admin';
    const canViewDetails = ['Super Admin', 'Admin', 'Manager', 'Accountant', 'Bookkeeper', 'Auditor'].includes(effectiveRole);

    const fetchTransactions = React.useCallback(async () => {
         try {
            const data = await getReimbursements(companyId);
            const dataWithCostCenters = data.map((t, i) => ({
                ...t,
                costCenter: i % 3 === 0 ? 'Engineering' : i % 3 === 1 ? 'Sales' : 'Marketing'
            }));
            setTransactions(dataWithCostCenters);
        } catch (error) {
            console.error("Failed to fetch transactions:", error);
        } finally {
            setIsLoading(false);
        }
    }, [companyId]);

    React.useEffect(() => {
        const fetchPageData = async () => {
            if(!companyId) return;
            setIsLoading(true);
            try {
                const [caps, accounts, data] = await Promise.all([
                    getCapabilities(companyId),
                    getBankAccounts(companyId),
                    getReimbursements(companyId)
                ]);
                
                setCapabilities(caps);
                setBankAccounts(accounts);
                
                const dataWithCostCenters = data.map((t, i) => ({
                    ...t,
                    costCenter: i % 3 === 0 ? 'Engineering' : i % 3 === 1 ? 'Sales' : 'Marketing'
                }));
                setTransactions(dataWithCostCenters);

            } catch (error) {
                console.error("Failed to fetch data:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchPageData();
    }, [companyId]);


    const handleEditClick = (transaction: Transaction) => {
        setSelectedTransaction(transaction);
        setIsEditOpen(true);
    };

    const handleDetailsClick = (transaction: Transaction) => {
        setSelectedTransaction(transaction);
        setIsDetailsOpen(true);
    };

    const handleSaveEdit = async (id: string, merchant: string, description: string) => {
        const originalTx = transactions.find(t => t.id === id);
        if (!originalTx) return;

        try {
            await updateTransaction(id, { merchant, description });

            const changes = [];
            if(originalTx.merchant !== merchant) changes.push(`merchant from "${originalTx.merchant}" to "${merchant}"`);
            if(originalTx.description !== description) changes.push(`description to "${description}"`);

            await addAuditLog({
                companyId,
                user: "admin@example.com",
                action: "UPDATE",
                entityType: "Transaction",
                entityId: id,
                details: `Updated transaction: ${changes.join(', ')}`,
            });
            toast({
                title: "Transaction Updated",
                description: `Transaction ${id} has been successfully updated.`,
            });
            await fetchTransactions();
        } catch (error) {
            console.error(error);
            toast({
                title: "Error",
                description: "Failed to update transaction.",
                variant: "destructive",
            });
        }
    }
    
    const handleUndoReconciliation = async (transaction: Transaction) => {
        try {
            await undoReconciliation(transaction.id);
             await addAuditLog({
                companyId,
                user: "admin@example.com",
                action: "UNDO_RECONCILIATION",
                entityType: "Transaction",
                entityId: transaction.id,
                details: `Reconciliation undone for transaction ${transaction.id}`,
            });
             toast({
                title: "Reconciliation Undone",
                description: `Transaction ${transaction.id} is now marked as unreconciled.`,
            });
            await fetchTransactions();
        } catch (error) {
             console.error(error);
            toast({
                title: "Error",
                description: "Failed to undo reconciliation.",
                variant: "destructive",
            });
        }
    }
    
    const handleCreatePaymentRun = (items: Payment[]) => {
        setSelectedRunItems(items);
        setRunBuilderOpen(true);
    }
    
    const approvedTransactions = React.useMemo(() => {
        return transactions.filter(t => t.status === 'Approved');
    }, [transactions]);


    return (
        <>
            <EditTransactionDialog
                isOpen={isEditOpen}
                onOpenChange={setIsEditOpen}
                transaction={selectedTransaction}
                onSave={handleSaveEdit}
            />
             <TransactionDetailsDialog
                isOpen={isDetailsOpen}
                onOpenChange={setIsDetailsOpen}
                transaction={selectedTransaction}
            />
            {capabilities?.accounting && (
                <RunBuilderSheet 
                    isOpen={runBuilderOpen}
                    onOpenChange={setRunBuilderOpen}
                    items={selectedRunItems}
                    bankAccounts={bankAccounts}
                    companyId={companyId}
                    user={user}
                />
            )}
            <Tabs defaultValue="all-transactions">
                <TabsList>
                    <TabsTrigger value="all-transactions">All Transactions</TabsTrigger>
                    <TabsTrigger value="payment-queue">
                        Payment Queue <Badge variant="secondary" className="ml-2">{approvedTransactions.length}</Badge>
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="all-transactions" className="pt-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>All Transactions</CardTitle>
                            <CardDescription>
                                A single source of truth for all financial activity.
                            </CardDescription>
                            <div className="pt-4 space-y-2">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                                    <Input placeholder="Search by merchant..." className="lg:col-span-2" />
                                    <Select>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Filter by type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="reimbursement">Reimbursement</SelectItem>
                                            <SelectItem value="bill-payment">Bill Payment</SelectItem>
                                            <SelectItem value="corporate-card">Corporate Card</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Select>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Filter by status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="paid">Paid</SelectItem>
                                            <SelectItem value="approved">Approved</SelectItem>
                                            <SelectItem value="pending">Pending</SelectItem>
                                            <SelectItem value="reconciled">Reconciled</SelectItem>
                                            <SelectItem value="rejected">Rejected</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                        <Button
                                            id="date"
                                            variant={"outline"}
                                            className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !date && "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {date?.from ? (
                                            date.to ? (
                                                <>
                                                {format(date.from, "LLL dd, y")} -{" "}
                                                {format(date.to, "LLL dd, y")}
                                                </>
                                            ) : (
                                                format(date.from, "LLL dd, y")
                                            )
                                            ) : (
                                            <span>Pick a date</span>
                                            )}
                                        </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar
                                            initialFocus
                                            mode="range"
                                            defaultMonth={date?.from}
                                            selected={date}
                                            onSelect={setDate}
                                            numberOfMonths={2}
                                        />
                                        </PopoverContent>
                                    </Popover>
                                </div>
                                <div className="flex justify-end gap-2">
                                    <Button variant="outline">Clear Filters</Button>
                                    <Button><Search className="mr-2 h-4 w-4"/>Filter</Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                             <PaymentItemsTable
                                payments={transactions}
                                isLoading={isLoading}
                                onViewDetails={handleDetailsClick}
                                showCreateRunButton={false} // No direct run creation from this view
                            />
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="payment-queue" className="pt-4">
                     <Card>
                         <CardHeader>
                            <CardTitle>Payment Queue</CardTitle>
                            <CardDescription>A unified list of all approved bills, reimbursements, and pay runs awaiting payment.</CardDescription>
                         </CardHeader>
                         <CardContent>
                            <div className="grid gap-4 md:grid-cols-2 mb-6">
                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">Total Amount Due (USD)</CardTitle>
                                        <Banknote className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        {isLoading ? <Skeleton className="h-8 w-32" /> : <div className="text-2xl font-bold">${approvedTransactions.reduce((acc, p) => acc + p.convertedAmount, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>}
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">Unpaid Transactions</CardTitle>
                                        <ListTodo className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        {isLoading ? <Skeleton className="h-8 w-16" /> : <div className="text-2xl font-bold">{approvedTransactions.length}</div>}
                                    </CardContent>
                                </Card>
                            </div>
                            <PaymentItemsTable
                                payments={approvedTransactions}
                                isLoading={isLoading}
                                onViewDetails={handleDetailsClick}
                                onPaymentRunCreate={capabilities?.accounting ? handleCreatePaymentRun : undefined}
                                showCreateRunButton={!!capabilities?.accounting}
                            />
                         </CardContent>
                     </Card>
                </TabsContent>
            </Tabs>
        </>
    )
}

    

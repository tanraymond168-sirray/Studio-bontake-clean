

"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MoreHorizontal, PlusCircle, Landmark, CreditCard, AlertTriangle, ArrowRight, CheckCircle, Clock, Download, Zap, Edit, Trash2, Archive, Unarchive, HelpCircle, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { addAuditLog } from "@/services/audit";
import { getBankAccounts, addBankAccount, updateBankAccountStatus, type BankAccount } from "@/services/bank-accounts";
import { useUser } from "@/contexts/user-context";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { getBankRules, addBankRule, updateBankRule, deleteBankRule, type BankRule } from "@/services/bank-rules";
import { getVendors, type Vendor } from "@/services/vendors";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { generateReportFromQuery } from "@/ai/flows/generate-report-from-query";

const allCurrencies = [
    { value: "USD", label: "USD - United States Dollar" }, { value: "EUR", label: "EUR - Euro" }, { value: "GBP", label: "GBP - British Pound" }, { value: "JPY", label: "JPY - Japanese Yen" }, { value: "SGD", label: "SGD - Singapore Dollar" }, { value: "CNY", label: "CNY - Chinese Yuan" }, { value: "HKD", label: "HKD - Hong Kong Dollar" }, { value: "KRW", label: "KRW - South Korean Won" }, { value: "INR", label: "INR - Indian Rupee" }, { value: "AUD", label: "AUD - Australian Dollar" }, { value: "CAD", label: "CAD - Canadian Dollar" }, { value: "CHF", label: "CHF - Swiss Franc" }, { value: "MYR", label: "MYR - Malaysian Ringgit" }, { value: "THB", label: "THB - Thai Baht" }, { value: "PHP", label: "PHP - Philippine Peso" }, { value: "VND", label: "VND - Vietnamese Dong" }
];

const mockGlAccounts = [
    { value: '6200', label: '6200 - Software Expense' },
    { value: '6300', label: '6300 - Travel Expense' },
    { value: '6400', label: '6400 - Meals & Entertainment' },
    { value: '8100', label: '8100 - Bank Fees & Discrepancies' },
];


const AddAccountDialog = ({ onSave, children }: { onSave: (account: Omit<BankAccount, 'id' | 'statementBalance' | 'glBalance' | 'unreconciledItems' | 'lastImportDate' | 'status'>) => void, children: React.ReactNode }) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [accountName, setAccountName] = React.useState('');
    const [accountType, setAccountType] = React.useState<'Bank Account' | 'Credit Card'>();
    const [accountNumber, setAccountNumber] = React.useState('');
    const [currency, setCurrency] = React.useState('');
    const [connectionType, setConnectionType] = React.useState<'Bank Feed' | 'Manual Import'>();

    const handleSave = () => {
        if (accountName && accountType && accountNumber && currency && connectionType) {
            onSave({
                name: accountName,
                type: accountType,
                accountNumber,
                currency,
                connectionType
            } as any); // Type assertion needed because companyId is added in parent
            setIsOpen(false);
        }
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Add Bank Account</DialogTitle>
                    <DialogDescription>Link a new bank account or credit card to your company.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2"><Label>Account Name</Label><Input value={accountName} onChange={e => setAccountName(e.target.value)} placeholder="e.g., Main Operating Account" /></div>
                    <div className="space-y-2"><Label>Account Type</Label><Select onValueChange={v => setAccountType(v as any)}><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger><SelectContent><SelectItem value="Bank Account">Bank Account</SelectItem><SelectItem value="Credit Card">Credit Card</SelectItem></SelectContent></Select></div>
                    <div className="space-y-2"><Label>Account Number</Label><Input value={accountNumber} onChange={e => setAccountNumber(e.target.value)} placeholder="Last 4 digits are sufficient" /></div>
                    <div className="space-y-2"><Label>Currency</Label><Select onValueChange={v => setCurrency(v)}><SelectTrigger><SelectValue placeholder="Select currency" /></SelectTrigger><SelectContent>{allCurrencies.map(c => <SelectItem key={c.value} value={c.value}>{c.value}</SelectItem>)}</SelectContent></Select></div>
                    <div className="space-y-2"><Label>Connection Type</Label><Select onValueChange={v => setConnectionType(v as any)}><SelectTrigger><SelectValue placeholder="Select connection type" /></SelectTrigger><SelectContent><SelectItem value="Bank Feed">Bank Feed (Automated)</SelectItem><SelectItem value="Manual Import">Manual Import</SelectItem></SelectContent></Select></div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Add Account</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const BankRulesDialog = ({ companyId }: { companyId: string }) => {
    const { toast } = useToast();
    const [isOpen, setIsOpen] = React.useState(false);
    const [rules, setRules] = React.useState<BankRule[]>([]);
    const [vendors, setVendors] = React.useState<Vendor[]>([]);
    const [editingRule, setEditingRule] = React.useState<BankRule | null>(null);

    const fetchRules = React.useCallback(async () => {
        if(!companyId) return;
        const [fetchedRules, fetchedVendors] = await Promise.all([
            getBankRules(companyId),
            getVendors(companyId),
        ]);
        setRules(fetchedRules);
        setVendors(fetchedVendors);
    }, [companyId]);

    React.useEffect(() => {
        if(isOpen) {
            fetchRules();
        }
    }, [isOpen, fetchRules]);

    const handleSaveRule = async (ruleData: Omit<BankRule, 'id'> | BankRule) => {
        if ('id' in ruleData) {
            await updateBankRule(ruleData.id, ruleData);
            toast({ title: "Rule Updated" });
        } else {
            await addBankRule(ruleData as Omit<BankRule, 'id'>);
            toast({ title: "Rule Created" });
        }
        await fetchRules();
        setEditingRule(null);
    }
    
    const handleDeleteRule = async (id: string) => {
        await deleteBankRule(id);
        await fetchRules();
        toast({ title: "Rule Deleted" });
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline"><Zap className="mr-2 h-4 w-4"/>Bank Rules</Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Bank Rules Engine</DialogTitle>
                    <DialogDescription>Automate transaction matching with custom rules.</DialogDescription>
                </DialogHeader>
                 <div className="py-4 space-y-4">
                    <div className="flex justify-end">
                        <Button onClick={() => setEditingRule({ name: '', conditionField: 'description', conditionOperator: 'contains', conditionValue: '', actionType: 'categorize', actionValue: '', companyId } as any)}>
                            <PlusCircle className="mr-2 h-4 w-4"/> Add New Rule
                        </Button>
                    </div>
                     <div className="rounded-md border">
                         <Card>
                            <CardContent className="pt-6">
                                {editingRule ? (
                                    <EditBankRuleForm rule={editingRule} vendors={vendors} onSave={handleSaveRule} onCancel={() => setEditingRule(null)} />
                                ) : (
                                    <div className="space-y-2">
                                        {rules.map(rule => (
                                            <div key={rule.id} className="flex justify-between items-center p-3 rounded-md bg-muted">
                                                <div>
                                                    <p className="font-semibold">{rule.name}</p>
                                                    <p className="text-sm text-muted-foreground">IF <span className="font-mono">{rule.conditionField}</span> {rule.conditionOperator} <span className="font-mono">'{rule.conditionValue}'</span> THEN {rule.actionType} to <span className="font-mono">'{rule.actionValue}'</span></p>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Button variant="ghost" size="sm" onClick={() => setEditingRule(rule)}><Edit className="mr-2 h-4 w-4"/> Edit</Button>
                                                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDeleteRule(rule.id)}><Trash2 className="mr-2 h-4 w-4"/> Delete</Button>
                                                </div>
                                            </div>
                                        ))}
                                        {rules.length === 0 && <p className="text-center text-muted-foreground py-4">No rules created yet.</p>}
                                    </div>
                                )}
                            </CardContent>
                         </Card>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}

const EditBankRuleForm = ({ rule, vendors, onSave, onCancel }: { rule: BankRule | Omit<BankRule, 'id'>, vendors: Vendor[], onSave: (data: any) => void, onCancel: () => void }) => {
    const [currentRule, setCurrentRule] = React.useState(rule);

    const handleSave = () => {
        onSave(currentRule);
    }

    const setField = (field: keyof BankRule, value: any) => {
        setCurrentRule(prev => ({...prev, [field]: value}));
    }

    return (
        <div className="space-y-6 p-2">
            <div className="space-y-2">
                <Label>Rule Name</Label>
                <Input value={currentRule.name} onChange={e => setField('name', e.target.value)} placeholder="e.g., Categorize Stripe Fees"/>
            </div>
            <div className="space-y-2">
                <Label>Condition (IF)</Label>
                <div className="grid grid-cols-3 gap-2">
                    <Select value={currentRule.conditionField} onValueChange={v => setField('conditionField', v)}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="description">Description</SelectItem>
                            <SelectItem value="payee">Payee</SelectItem>
                            <SelectItem value="amount">Amount</SelectItem>
                        </SelectContent>
                    </Select>
                    <Select value={currentRule.conditionOperator} onValueChange={v => setField('conditionOperator', v)}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="contains">contains</SelectItem>
                            <SelectItem value="equals">equals</SelectItem>
                        </SelectContent>
                    </Select>
                    <Input value={currentRule.conditionValue} onChange={e => setField('conditionValue', e.target.value)} placeholder="Value to match"/>
                </div>
            </div>
             <div className="space-y-2">
                <Label>Action (THEN)</Label>
                <div className="grid grid-cols-2 gap-2">
                    <Select value={currentRule.actionType} onValueChange={v => setField('actionType', v)}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="categorize">Categorize to</SelectItem>
                            <SelectItem value="matchVendor">Match to Vendor</SelectItem>
                        </SelectContent>
                    </Select>
                    {currentRule.actionType === 'categorize' ? (
                         <Select value={currentRule.actionValue} onValueChange={v => setField('actionValue', v)}>
                            <SelectTrigger><SelectValue placeholder="Select GL Account"/></SelectTrigger>
                            <SelectContent>
                                {mockGlAccounts.map(acc => <SelectItem key={acc.value} value={acc.value}>{acc.label}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    ) : (
                         <Select value={currentRule.actionValue} onValueChange={v => setField('actionValue', v)}>
                            <SelectTrigger><SelectValue placeholder="Select Vendor"/></SelectTrigger>
                            <SelectContent>
                                {vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    )}
                </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
                <Button onClick={handleSave}>Save Rule</Button>
            </div>
        </div>
    )
}

const ExplainPageDialog = ({ 
    isOpen, 
    onOpenChange,
    pageId,
    companyId,
    userRole,
}: { 
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    pageId: string;
    companyId: string;
    userRole: string;
}) => {
    const [explanation, setExplanation] = React.useState("");
    const [isLoading, setIsLoading] = React.useState(false);

    React.useEffect(() => {
        if (isOpen) {
            const getExplanation = async () => {
                setIsLoading(true);
                try {
                    const result = await generateReportFromQuery({ query: "explain this page", pageContext: pageId });
                    setExplanation(result.report);
                    await addAuditLog({
                        companyId,
                        user: 'user@example.com', // Replace with actual user
                        action: 'EXPLAIN_PAGE',
                        entityType: 'AI Assistant',
                        entityId: pageId,
                        details: `User requested an explanation for the ${pageId} page.`
                    });
                } catch (error) {
                    console.error("Failed to get explanation:", error);
                    setExplanation("Sorry, I couldn't generate an explanation for this page right now.");
                } finally {
                    setIsLoading(false);
                }
            };
            getExplanation();
        }
    }, [isOpen, pageId, companyId]);

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <HelpCircle className="text-primary"/>
                        About This Page
                    </DialogTitle>
                </DialogHeader>
                <div className="py-4 prose prose-sm dark:prose-invert max-w-none">
                    {isLoading ? (
                        <div className="flex items-center justify-center h-48">
                            <Loader2 className="h-8 w-8 animate-spin" />
                        </div>
                    ) : (
                        <div dangerouslySetInnerHTML={{ __html: explanation.replace(/\n/g, '<br />') }} />
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default function BankAccountsPage() {
    const { companyId, effectiveRole } = useUser();
    const { toast } = useToast();
    const [accounts, setAccounts] = React.useState<BankAccount[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isExplainPageOpen, setIsExplainPageOpen] = React.useState(false);

    const canManageAccounts = effectiveRole === 'Super Admin' || effectiveRole === 'Admin';

    const fetchAccounts = React.useCallback(async () => {
        if(!companyId) return;
        setIsLoading(true);
        const data = await getBankAccounts(companyId);
        setAccounts(data);
        setIsLoading(false);
    }, [companyId]);
    
    React.useEffect(() => {
        fetchAccounts();
    }, [fetchAccounts]);

    const handleAddAccount = async (accountData: Omit<BankAccount, 'id' | 'statementBalance' | 'glBalance' | 'unreconciledItems' | 'lastImportDate' | 'status'>) => {
        if (!companyId) return;
        const newAccount = await addBankAccount({ ...accountData, companyId });
        await addAuditLog({
            user: "admin@example.com", // In a real app, this would be the current user
            action: "CREATE",
            entityType: "Bank Account",
            entityId: newAccount.id,
            details: `Added new bank account: ${newAccount.name}`,
            companyId,
        });
        await fetchAccounts();
        toast({ title: 'Bank Account Added', description: `Successfully added ${newAccount.name}.` });
    };
    
    const handleToggleArchive = async (account: BankAccount) => {
        if(!companyId) return;
        const newStatus = account.status === 'Active' ? 'Archived' : 'Active';
        try {
            await updateBankAccountStatus(account.id, newStatus);
            await addAuditLog({
                companyId,
                user: 'admin@example.com',
                action: newStatus === 'Archived' ? 'ARCHIVE' : 'UNARCHIVE',
                entityType: 'Bank Account',
                entityId: account.id,
                details: `${newStatus} bank account: ${account.name}`,
            });
            await fetchAccounts();
            toast({
                title: `Account ${newStatus}`,
                description: `Successfully ${newStatus.toLowerCase()} ${account.name}.`
            })
        } catch (error) {
            console.error("Failed to update account status:", error);
            toast({ title: 'Error', description: 'Could not update account status.', variant: 'destructive'})
        }
    }

    const handleExport = async () => {
        if (!companyId) return;
        await addAuditLog({
            user: "admin@example.com", // This should be the current user's email
            action: "EXPORT",
            entityType: "Bank Account Summary",
            entityId: "N/A",
            details: "Exported Bank Account Summary report.",
            companyId: companyId,
        });
        toast({
            title: "Export Started",
            description: "Your bank account summary report is being generated.",
        });
    };

    return (
        <div className="space-y-6">
            <ExplainPageDialog 
                isOpen={isExplainPageOpen}
                onOpenChange={setIsExplainPageOpen}
                pageId="accounting-bank-accounts"
                companyId={companyId}
                userRole={effectiveRole}
            />
             <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Bank Accounts</h1>
                    <p className="text-muted-foreground">Manage and reconcile all your company bank accounts and credit cards.</p>
                </div>
                 <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => setIsExplainPageOpen(true)}>
                        <HelpCircle className="mr-2 h-4 w-4"/>
                        Explain This Page
                    </Button>
                    {canManageAccounts && (
                        <>
                            <Button variant="outline" onClick={handleExport}><Download className="mr-2 h-4 w-4"/>Export Summary</Button>
                            <BankRulesDialog companyId={companyId} />
                            <AddAccountDialog onSave={handleAddAccount}>
                                <Button><PlusCircle className="mr-2 h-4 w-4"/>Add Bank Account</Button>
                            </AddAccountDialog>
                        </>
                    )}
                </div>
            </div>
            
            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {Array.from({length: 3}).map((_, i) => <Skeleton key={i} className="h-72" />)}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {accounts.map(account => {
                        const variance = account.glBalance - account.statementBalance;
                        const isCreditCard = account.type === 'Credit Card';
                        const balanceDisplay = isCreditCard ? -account.statementBalance : account.statementBalance;

                        return (
                            <Card key={account.id} className={cn("flex flex-col", account.status === 'Archived' && 'bg-muted/50 opacity-70')}>
                                <CardHeader>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="p-3 bg-muted rounded-full">
                                                {isCreditCard ? <CreditCard className="h-6 w-6 text-primary" /> : <Landmark className="h-6 w-6 text-primary" />}
                                            </div>
                                            <div>
                                                <CardTitle className="text-lg">{account.name}</CardTitle>
                                                <CardDescription>{account.type} ending in {account.accountNumber.slice(-4)}</CardDescription>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {account.status === 'Archived' && <Badge variant="destructive">Archived</Badge>}
                                            {canManageAccounts && (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon">
                                                            <MoreHorizontal className="h-4 w-4"/>
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                     <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => handleToggleArchive(account)}>
                                                            {account.status === 'Active' ? <><Archive className="mr-2 h-4 w-4"/>Archive</> : <><Unarchive className="mr-2 h-4 w-4"/>Unarchive</>}
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            )}
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="flex-1 space-y-4">
                                     <div className="p-4 rounded-lg bg-muted space-y-2">
                                        <div className="flex justify-between items-baseline">
                                            <p className="text-sm text-muted-foreground">Bank Balance ({account.currency})</p>
                                            <p className="font-mono text-2xl font-semibold">${balanceDisplay.toLocaleString(undefined, {minimumFractionDigits: 2})}</p>
                                        </div>
                                        <div className="flex justify-between items-baseline text-sm">
                                            <p className="text-muted-foreground">GL Balance (in USD)</p>
                                            <p className="font-mono">${account.glBalance.toLocaleString(undefined, {minimumFractionDigits: 2})}</p>
                                        </div>
                                         <div className={cn(
                                             "flex justify-between items-center text-sm pt-2 border-t border-dashed",
                                             variance === 0 ? "text-green-600" : "text-destructive"
                                             )}>
                                                <p className="font-medium flex items-center gap-1">
                                                    {variance === 0 ? <CheckCircle className="h-4 w-4"/> : <AlertTriangle className="h-4 w-4"/>}
                                                    {variance === 0 ? 'Balanced' : 'Variance'}
                                                </p>
                                                <p className="font-mono font-semibold">
                                                    ${variance.toLocaleString(undefined, {minimumFractionDigits: 2})}
                                                </p>
                                            </div>
                                    </div>
                                     <div className="space-y-3 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground flex items-center gap-2"><Clock className="h-4 w-4"/> Last Import</span>
                                            <span className="font-medium">{account.lastImportDate ? format(new Date(account.lastImportDate), 'PPP') : 'N/A'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground flex items-center gap-2"><AlertTriangle className="h-4 w-4"/> Unreconciled Items</span>
                                            <span className={cn("font-medium", account.unreconciledItems > 0 && "text-destructive")}>{account.unreconciledItems}</span>
                                        </div>
                                     </div>
                                </CardContent>
                                <CardFooter className="flex gap-2">
                                    <Button className="flex-1" asChild disabled={account.status === 'Archived'}>
                                        <Link href={`/accounting/bank-reconciliation?accountId=${account.id}`}>
                                            Go to Reconcile <ArrowRight className="ml-2 h-4 w-4"/>
                                        </Link>
                                    </Button>
                                    <Button variant="outline" className="flex-1" asChild disabled={account.status === 'Archived'}>
                                        <Link href={`/accounting/general-ledger?search=${encodeURIComponent(account.name)}`}>
                                            Account Transactions
                                        </Link>
                                    </Button>
                                </CardFooter>
                            </Card>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

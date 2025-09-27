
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { MoreHorizontal, Download, Upload, PlusCircle, FileClock, ArrowRight } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const initialAccounts = [
  { id: 'ACC-001', name: 'Software & Subscriptions', code: '6150', type: 'Expense', tax: 'VAT', status: 'Active', lastModifiedBy: 'admin', lastModifiedDate: '2024-07-28' },
  { id: 'ACC-002', name: 'Travel', code: '7210', type: 'Expense', tax: 'No Tax', status: 'Active', lastModifiedBy: 'system', lastModifiedDate: '2024-07-20' },
  { id: 'ACC-003', name: 'Meals & Entertainment', code: '7220', type: 'Expense', tax: 'GST', status: 'Active', lastModifiedBy: 'alice', lastModifiedDate: '2024-07-22' },
  { id: 'ACC-004', name: 'Office Supplies', code: '6800', type: 'Expense', tax: 'VAT', status: 'Active', lastModifiedBy: 'admin', lastModifiedDate: '2024-07-25' },
  { id: 'ACC-005', name: 'Bank Fees', code: '8100', type: 'Expense', tax: 'No Tax', status: 'Inactive', lastModifiedBy: 'system', lastModifiedDate: '2024-07-20' },
];

type Account = typeof initialAccounts[0];

const getStatusBadgeClass = (status: string) => {
    return status === 'Active' ? 'bg-green-500/20 text-green-700' : 'bg-gray-500/20 text-gray-700';
}

const AccountDialog = ({
  account,
  onSave,
  children,
}: {
  account: Omit<Account, 'id'> | Account;
  onSave: (accountData: Omit<Account, 'id'> | Account) => void;
  children: React.ReactNode;
}) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [accountData, setAccountData] = React.useState(account);

    React.useEffect(() => {
        setAccountData(account);
    }, [account, isOpen]);

    const handleChange = (key: keyof Omit<Account, 'id'>, value: string) => {
        setAccountData(prev => ({ ...prev, [key]: value }));
    }

    const handleSave = () => {
        onSave(accountData);
        setIsOpen(false);
    }
    
    const isEditing = 'id' in account;

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Account' : 'Create Account'}</DialogTitle>
                    <DialogDescription>
                         {isEditing ? 'Update the details for this account.' : 'Add a new account to your Chart of Accounts.'}
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="name">Account Name</Label>
                        <Input id="name" value={accountData.name} onChange={e => handleChange('name', e.target.value)} placeholder="e.g., Office Supplies" />
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="code">Account Code</Label>
                            <Input id="code" value={accountData.code} onChange={e => handleChange('code', e.target.value)} placeholder="e.g., 6520" />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="type">Account Type</Label>
                            <Select value={accountData.type} onValueChange={v => handleChange('type', v)}>
                                <SelectTrigger id="type"><SelectValue placeholder="Select type" /></SelectTrigger>
                                <SelectContent><SelectItem value="Expense">Expense</SelectItem><SelectItem value="Asset">Asset</SelectItem><SelectItem value="Liability">Liability</SelectItem><SelectItem value="Equity">Equity</SelectItem><SelectItem value="Revenue">Revenue</SelectItem></SelectContent>
                            </Select>
                        </div>
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="tax">Default Tax Rate</Label>
                            <Select value={accountData.tax} onValueChange={v => handleChange('tax', v)}>
                                <SelectTrigger id="tax"><SelectValue placeholder="Select tax" /></SelectTrigger>
                                <SelectContent><SelectItem value="VAT">VAT</SelectItem><SelectItem value="GST">GST</SelectItem><SelectItem value="No Tax">No Tax</SelectItem></SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="status">Status</Label>
                            <Select value={accountData.status} onValueChange={v => handleChange('status', v)}>
                                <SelectTrigger id="status"><SelectValue /></SelectTrigger>
                                <SelectContent><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}


export const ChartOfAccountsContent = () => {
    const [accounts, setAccounts] = React.useState<Account[]>(initialAccounts);
    const [selectedAccounts, setSelectedAccounts] = React.useState<string[]>([]);
    const fileInputRef = React.useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    const handleSelectAll = (checked: boolean | string) => {
        if (checked) {
            setSelectedAccounts(accounts.map(a => a.id));
        } else {
            setSelectedAccounts([]);
        }
    }

    const handleSelectRow = (id: string, checked: boolean) => {
        if (checked) {
            setSelectedAccounts(prev => [...prev, id]);
        } else {
            setSelectedAccounts(prev => prev.filter(rowId => rowId !== id));
        }
    }

    const handleSaveAccount = async (accountData: Omit<Account, 'id'> | Account) => {
        const isEditing = 'id' in accountData;
        const toastTitle = isEditing ? 'Account Updated' : 'Account Created';
        let newAccount: Account;

        const updatedData = {
            ...accountData,
            lastModifiedBy: 'admin',
            lastModifiedDate: new Date().toISOString().split('T')[0],
        };

        if (isEditing) {
            setAccounts(prev => prev.map(acc => acc.id === updatedData.id ? updatedData : acc));
            newAccount = updatedData;
        } else {
            newAccount = { ...updatedData, id: `ACC-${Date.now()}` };
            setAccounts(prev => [...prev, newAccount]);
        }
        
        await addAuditLog({
            user: "admin@example.com",
            action: isEditing ? "UPDATE" : "CREATE",
            entityType: "Chart of Account",
            entityId: newAccount.id,
            details: `${isEditing ? 'Updated' : 'Created'} account: "${newAccount.name}" (${newAccount.code})`,
        });

        toast({ title: toastTitle, description: `Account "${newAccount.name}" has been saved.` });
    }

    const handleToggleStatus = async (account: Account) => {
        const newStatus = account.status === 'Active' ? 'Inactive' : 'Active';
        const updatedAccount = { ...account, status: newStatus, lastModifiedBy: 'admin', lastModifiedDate: new Date().toISOString().split('T')[0] };
        setAccounts(prev => prev.map(acc => acc.id === account.id ? updatedAccount : acc));
        
        await addAuditLog({
            user: "admin@example.com",
            action: "UPDATE",
            entityType: "Chart of Account",
            entityId: account.id,
            details: `Set status for "${account.name}" to ${newStatus}`,
        });

        toast({ title: "Account Status Updated", description: `Account "${account.name}" has been set to ${newStatus}.` });
    }

    const handleDownloadCSV = () => {
        const headers = ['id', 'name', 'code', 'type', 'tax', 'status'];
        const csvContent = [
            headers.join(','),
            ...accounts.map(row => headers.map(header => row[header as keyof Account]).join(','))
        ].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        if (link.href) {
            URL.revokeObjectURL(link.href);
        }
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'chart_of_accounts_template.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (e) => {
            const text = e.target?.result as string;
            const rows = text.split('\n').slice(1); // skip header
            const newAccounts: Account[] = rows.map((rowStr, index) => {
                const [id, name, code, type, tax, status] = rowStr.split(',');
                return { 
                    id: id || `imported-${Date.now()}-${index}`, 
                    name, 
                    code, 
                    type, 
                    tax, 
                    status: (status as Account['status']) || 'Active',
                    lastModifiedBy: 'admin',
                    lastModifiedDate: new Date().toISOString().split('T')[0],
                };
            }).filter(a => a.name); // basic validation
            setAccounts(prev => [...prev, ...newAccounts]);
             await addAuditLog({
                user: "admin@example.com",
                action: "CREATE",
                entityType: "Chart of Account",
                entityId: "batch_import",
                details: `Imported ${newAccounts.length} new accounts from CSV.`,
            });
            toast({ title: "Import Successful", description: `${newAccounts.length} accounts have been imported.`});
        };
        reader.readAsText(file);
    };


    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div>
                            <CardTitle>Chart of Accounts (Categories)</CardTitle>
                            <CardDescription>Manage your company's financial accounts. This is the backbone of your general ledger.</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button variant="outline" onClick={handleDownloadCSV}><Download className="mr-2 h-4 w-4"/> Download Template</Button>
                            <Button variant="outline" onClick={handleImportClick}><Upload className="mr-2 h-4 w-4"/> Import CSV</Button>
                            <input type="file" ref={fileInputRef} className="hidden" accept=".csv" onChange={handleFileImport} />
                            <AccountDialog
                                onSave={handleSaveAccount}
                                account={{
                                    name: '', code: '', type: '', tax: '', status: 'Active',
                                    lastModifiedBy: 'admin', lastModifiedDate: new Date().toISOString().split('T')[0]
                                }}
                            >
                                <Button><PlusCircle className="mr-2 h-4 w-4"/> New Chart of Account</Button>
                            </AccountDialog>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div>
                        <h3 className="text-lg font-semibold">All Accounts</h3>
                        <p className="text-sm text-muted-foreground">The complete list of asset, liability, equity, revenue, and expense accounts.</p>
                    </div>
                    <div className="rounded-md border mt-4">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead padding="checkbox">
                                        <Checkbox 
                                            onCheckedChange={handleSelectAll}
                                            checked={selectedAccounts.length === accounts.length && accounts.length > 0}
                                            aria-label="Select all"
                                        />
                                    </TableHead>
                                    <TableHead>Account Name</TableHead>
                                    <TableHead>Account Code</TableHead>
                                    <TableHead>Account Type</TableHead>
                                    <TableHead>Default Tax</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {accounts.map((account) => (
                                    <TableRow key={account.id} data-state={selectedAccounts.includes(account.id) && "selected"}>
                                        <TableCell padding="checkbox">
                                            <Checkbox
                                                 checked={selectedAccounts.includes(account.id)}
                                                 onCheckedChange={(checked) => handleSelectRow(account.id, !!checked)}
                                                 aria-label={`Select account ${account.id}`}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <p className="font-medium">{account.name}</p>
                                            {account.lastModifiedBy && (
                                                <p className="text-xs text-muted-foreground/80 mt-1">
                                                    Modified by {account.lastModifiedBy} on {format(new Date(account.lastModifiedDate), 'PPP')}
                                                </p>
                                            )}
                                        </TableCell>
                                        <TableCell className="font-mono">{account.code}</TableCell>
                                        <TableCell>{account.type}</TableCell>
                                        <TableCell>
                                            <Select defaultValue={account.tax}>
                                                <SelectTrigger className="w-[120px]">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent><SelectItem value="VAT">VAT</SelectItem><SelectItem value="GST">GST</SelectItem><SelectItem value="No Tax">No Tax</SelectItem></SelectContent>
                                            </Select>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={cn("border-none", getStatusBadgeClass(account.status))}>
                                                {account.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <AccountDialog onSave={handleSaveAccount} account={account}>
                                                        <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                            Edit
                                                        </DropdownMenuItem>
                                                    </AccountDialog>
                                                    <DropdownMenuItem onClick={() => handleToggleStatus(account)}>
                                                        {account.status === 'Active' ? 'Deactivate' : 'Activate'}
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex-row items-center gap-4">
                    <FileClock className="h-6 w-6 text-primary"/>
                    <div>
                        <CardTitle className="text-lg">Audit Trail</CardTitle>
                        <CardDescription>All changes to the Chart of Accounts are recorded.</CardDescription>
                    </div>
                </CardHeader>
                <CardFooter>
                    <Button variant="outline" asChild>
                        <Link href="/control/audit-trail">View Audit Trail <ArrowRight className="ml-2 h-4 w-4"/></Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}

    
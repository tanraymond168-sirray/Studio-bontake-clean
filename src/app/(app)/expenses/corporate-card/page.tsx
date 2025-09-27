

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
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Upload, Search, MoreHorizontal, User, MinusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getUsers, type User as UserType } from "@/services/users";
import { addAuditLog } from "@/services/audit";


type Transaction = {
  id: string;
  date: string;
  merchant: string;
  amount: number;
  status: 'Reconciled' | 'Unreconciled' | 'Personal (Deduct)';
  currency: string;
  owner: string;
};

const mockCardTransactions: Transaction[] = [
  { id: 'cc-txn-001', date: '2024-07-28', merchant: 'Lufthansa', amount: 1250.00, status: 'Reconciled', currency: 'USD', owner: 'Alice' },
  { id: 'cc-txn-002', date: '2024-07-27', merchant: 'The Ritz-Carlton', amount: 850.50, status: 'Unreconciled', currency: 'USD', owner: 'Alice' },
  { id: 'cc-txn-003', date: '2024-07-26', merchant: 'Netflix', amount: 15.99, status: 'Personal (Deduct)', currency: 'USD', owner: 'Bob' },
  { id: 'cc-txn-004', date: '2024-07-25', merchant: 'Staples', amount: 75.20, status: 'Reconciled', currency: 'USD', owner: 'Charlie' },
  { id: 'cc-txn-005', date: '2024-07-24', merchant: 'GrabFood', amount: 22.80, status: 'Unreconciled', currency: 'SGD', owner: 'Bob' },
  { id: 'cc-txn-006', date: '2024-07-23', merchant: 'AWS', amount: 1800.00, status: 'Reconciled', currency: 'USD', owner: 'System' },
];

const getStatusBadgeClass = (status: string) => {
    switch (status) {
        case 'Reconciled':
            return 'bg-green-500/20 text-green-700';
        case 'Unreconciled':
            return 'bg-yellow-500/20 text-yellow-700';
        case 'Personal (Deduct)':
            return 'bg-blue-500/20 text-blue-700';
        default:
            return 'bg-gray-500/20 text-gray-700';
    }
}


const ReconcileDialog = ({ 
    transaction, 
    isOpen, 
    onOpenChange, 
    onSave 
}: { 
    transaction: Transaction | null, 
    isOpen: boolean, 
    onOpenChange: (open: boolean) => void,
    onSave: (transactionId: string) => void,
}) => {
    if (!transaction) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Reconcile Transaction</DialogTitle>
                    <DialogDescription>
                        Add accounting details for the transaction with {transaction.merchant}.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="category">Category</Label>
                        <Select>
                            <SelectTrigger id="category">
                                <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="travel">Travel</SelectItem>
                                <SelectItem value="software">Software</SelectItem>
                                <SelectItem value="meals">Meals & Entertainment</SelectItem>
                                <SelectItem value="supplies">Office Supplies</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea id="description" placeholder="e.g., Dinner with client from Acme Corp." />
                    </div>
                     <div className="space-y-2">
                        <Label>Receipt</Label>
                        <Button variant="outline" className="w-full">
                            <Upload className="mr-2 h-4 w-4" />
                            Upload Receipt
                        </Button>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={() => onSave(transaction.id)}>Save and Reconcile</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const ImportStatementDialog = ({
    isOpen,
    onOpenChange,
    onImport,
    users
}: {
    isOpen: boolean,
    onOpenChange: (open: boolean) => void,
    onImport: (cardHolder: string) => void,
    users: UserType[],
}) => {
    const fileInputRef = React.useRef<HTMLInputElement>(null);
    const [fileName, setFileName] = React.useState('');
    const [cardHolder, setCardHolder] = React.useState('');
    
    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setFileName(file.name);
        }
    };
    
    const handleImportClick = () => {
        fileInputRef.current?.click();
    }
    
    const handleProcessStatement = () => {
        if (cardHolder && fileName) {
            onImport(cardHolder);
            onOpenChange(false);
            setFileName('');
            setCardHolder('');
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                 <DialogHeader>
                    <DialogTitle>Import Card Statement</DialogTitle>
                    <DialogDescription>
                        Select a statement file and assign it to a cardholder.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                     <div className="space-y-2">
                        <Label>Card Holder</Label>
                         <Select onValueChange={setCardHolder} value={cardHolder}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a user" />
                            </SelectTrigger>
                            <SelectContent>
                                {users.map(user => (
                                    <SelectItem key={user.id} value={user.name}>{user.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Statement File</Label>
                        <Button variant="outline" className="w-full" onClick={handleImportClick}>
                            <Upload className="mr-2 h-4 w-4" />
                            {fileName || "Select statement file..."}
                        </Button>
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            accept=".csv,.qif,.ofx" 
                            onChange={handleFileChange} 
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleProcessStatement} disabled={!fileName || !cardHolder}>Process Statement</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const SetOwnerDialog = ({
    transaction,
    isOpen,
    onOpenChange,
    onSave,
    users
}: {
    transaction: Transaction | null;
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onSave: (transactionId: string, newOwner: string) => void;
    users: UserType[];
}) => {
    const [selectedUser, setSelectedUser] = React.useState('');

    React.useEffect(() => {
        if (transaction) {
            setSelectedUser(transaction.owner);
        }
    }, [transaction]);

    if (!transaction) return null;

    const handleSave = () => {
        if(selectedUser) {
            onSave(transaction.id, selectedUser);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Set Transaction Owner</DialogTitle>
                    <DialogDescription>
                        Select a new card holder for the transaction from {transaction.merchant} for ${transaction.amount}.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="user-select">New Card Holder</Label>
                        <Select onValueChange={setSelectedUser} value={selectedUser}>
                            <SelectTrigger id="user-select">
                                <SelectValue placeholder="Select a user" />
                            </SelectTrigger>
                            <SelectContent>
                                {users.map(user => (
                                    <SelectItem key={user.id} value={user.name}>{user.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Save and Assign</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};


export default function CorporateCardPage() {
    const { toast } = useToast();
    const [transactions, setTransactions] = React.useState(mockCardTransactions);
    const [users, setUsers] = React.useState<UserType[]>([]);
    
    const [isImportOpen, setIsImportOpen] = React.useState(false);
    const [isReconcileOpen, setIsReconcileOpen] = React.useState(false);
    const [isSetOwnerOpen, setIsSetOwnerOpen] = React.useState(false);
    const [selectedTransaction, setSelectedTransaction] = React.useState<Transaction | null>(null);

    React.useEffect(() => {
        const fetchUsers = async () => {
            const userList = await getUsers();
            setUsers(userList);
        };
        fetchUsers();
    }, []);
    
    const handleImport = async (cardHolder: string) => {
        const statementId = `STMT-${Date.now()}`;
        await addAuditLog({
            user: "admin@example.com",
            action: "IMPORT",
            entityType: "Card Statement",
            entityId: statementId,
            details: `Imported new card statement and assigned to ${cardHolder}.`,
        });

        // In a real app, you would parse the file and populate the transactions.
        setTransactions(prev => prev.map(t => ({...t, owner: cardHolder, status: 'Unreconciled'})));
        toast({
            title: "Statement Imported",
            description: `Transactions have been imported for ${cardHolder}.`,
        });
    };

    const handleReconcileClick = (transaction: Transaction) => {
        setSelectedTransaction(transaction);
        setIsReconcileOpen(true);
    };

    const handleSetOwnerClick = (transaction: Transaction) => {
        setSelectedTransaction(transaction);
        setIsSetOwnerOpen(true);
    };
    
    const handleSaveReconciliation = async (transactionId: string) => {
        const tx = transactions.find(t => t.id === transactionId);
        if (tx) {
            await addAuditLog({
                user: "admin@example.com",
                action: "RECONCILE",
                entityType: "Card Transaction",
                entityId: transactionId,
                details: `Reconciled transaction for ${tx.merchant} of ${tx.amount} ${tx.currency}.`,
            });
        }
        setTransactions(prev => prev.map(t => 
            t.id === transactionId ? { ...t, status: 'Reconciled' } : t
        ));
        toast({
            title: "Transaction Reconciled",
            description: "The transaction has been successfully reconciled.",
        });
        setIsReconcileOpen(false);
    };

    const handleSaveOwner = async (transactionId: string, newOwner: string) => {
        const tx = transactions.find(t => t.id === transactionId);
        if(tx) {
            await addAuditLog({
                user: "admin@example.com",
                action: "UPDATE",
                entityType: "Card Transaction",
                entityId: transactionId,
                details: `Changed owner of transaction from ${tx.owner} to ${newOwner}.`,
            });
        }
        setTransactions(prev => prev.map(t =>
            t.id === transactionId ? { ...t, owner: newOwner } : t
        ));
        toast({
            title: "Transaction Owner Set",
            description: `The transaction owner has been set to ${newOwner}.`
        });
        setIsSetOwnerOpen(false);
    };
    
    return (
        <Card>
            <ReconcileDialog
                transaction={selectedTransaction}
                isOpen={isReconcileOpen}
                onOpenChange={setIsReconcileOpen}
                onSave={handleSaveReconciliation}
            />
             <SetOwnerDialog
                transaction={selectedTransaction}
                isOpen={isSetOwnerOpen}
                onOpenChange={setIsSetOwnerOpen}
                onSave={handleSaveOwner}
                users={users}
            />
             <ImportStatementDialog
                isOpen={isImportOpen}
                onOpenChange={setIsImportOpen}
                onImport={handleImport}
                users={users}
            />
            <CardHeader>
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                     <div>
                        <CardTitle>Corporate Card Reconciliation</CardTitle>
                        <CardDescription>Reconcile transactions from your corporate card statements.</CardDescription>
                    </div>
                    <Button onClick={() => setIsImportOpen(true)}>
                        <Upload className="mr-2 h-4 w-4" />
                        Import Card Statement
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                 <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Card Holder</TableHead>
                                <TableHead>Merchant</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                                <TableHead className="text-center">Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {transactions.map((tx) => (
                                <TableRow key={tx.id}>
                                    <TableCell>{tx.date}</TableCell>
                                    <TableCell className="font-medium">{tx.owner}</TableCell>
                                    <TableCell className="font-medium">{tx.merchant}</TableCell>
                                    <TableCell className="text-right font-mono">
                                        <div>{tx.amount < 0 ? `-$${Math.abs(tx.amount).toFixed(2)}` : `$${tx.amount.toFixed(2)}`}</div>
                                        {tx.currency !== 'USD' && <div className="text-xs text-muted-foreground">{tx.amount.toFixed(2)} {tx.currency}</div>}
                                    </TableCell>
                                    <TableCell className="text-center">
                                         <Badge 
                                            variant="outline"
                                            className={cn("border-none", getStatusBadgeClass(tx.status))}
                                        >
                                            {tx.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right space-x-2">
                                        {tx.status === 'Unreconciled' ? (
                                            <>
                                                <Button variant="outline" size="sm" onClick={() => handleReconcileClick(tx)}><Search className="mr-2 h-4 w-4"/>Reconcile</Button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                                            <span className="sr-only">Open menu</span>
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => handleSetOwnerClick(tx)}>
                                                            <User className="mr-2 h-4 w-4 text-blue-500" />
                                                            Set Owner
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem>
                                                            <MinusCircle className="mr-2 h-4 w-4 text-blue-500" />
                                                            Mark for Payroll Deduction
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </>
                                        ) : (
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => handleSetOwnerClick(tx)}>
                                                        <User className="mr-2 h-4 w-4 text-blue-500" />
                                                        Set Owner
                                                    </DropdownMenuItem>
                                                    {tx.status !== 'Personal (Deduct)' && 
                                                        <DropdownMenuItem>
                                                            <MinusCircle className="mr-2 h-4 w-4 text-blue-500" />
                                                            Mark for Payroll Deduction
                                                        </DropdownMenuItem>
                                                    }
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}

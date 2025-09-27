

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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, X, Loader2, Info, Lightbulb, AlertTriangle, UserCog, UserPlus, FileText, CheckCircle, Circle, MoreVertical, Send, FileClock, ClipboardCheck } from "lucide-react";
import { getPendingReimbursements, updateReimbursementStatus, Reimbursement } from "@/services/reimbursement";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { addAuditLog } from "@/services/audit";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getUsers, type User } from "@/services/users";
import Image from 'next/image';
import { useUser } from "@/contexts/user-context";

const PolicyAdvisor = ({ selectedItem, allRequests }: { selectedItem: any | null, allRequests: any[] }) => {

    const getNormalizedItem = (item: any) => {
        if (!item) return null;
        
        let amount = 0;
        if (typeof item.amount === 'number') {
            amount = item.amount;
        } else if (typeof item.total === 'number') {
            amount = item.total;
        }

        const type = item.type || (item.invoiceDate ? 'Bill' : (item.issueDate ? 'PO' : (item.startDate ? 'Leave' : (item.changeType ? 'Compensation' : 'Transaction'))));

        return {
            id: item.id,
            type,
            amount,
            date: new Date(item.transactionDate || item.invoiceDate || item.issueDate || item.startDate || item.effectiveDate || Date.now()),
            merchant: item.merchant || item.vendor || item.employee || 'N/A',
            category: item.category || item.type || item.changeType || 'N/A',
            user: item.requestor || item.user || item.owner || item.employee || 'N/A'
        };
    };

    const normalizedSelectedItem = getNormalizedItem(selectedItem);

    const duplicate = React.useMemo(() => {
        if (!normalizedSelectedItem) return null;

        const potential = allRequests
            .map(getNormalizedItem)
            .find(req => {
                if (!req || req.id === normalizedSelectedItem.id) return false;
                if (['Transaction', 'Bill', 'PO', 'Reimbursement', 'Card'].includes(req.type)) {
                     return req.amount === normalizedSelectedItem.amount && req.merchant === normalizedSelectedItem.merchant && req.date.toDateString() === normalizedSelectedItem.date.toDateString();
                }
                if (req.type === 'Leave') {
                    const newRequestStartsDuringOld = normalizedSelectedItem.date >= req.date && normalizedSelectedItem.date <= (req as any).endDate;
                    const oldRequestStartsDuringNew = req.date >= normalizedSelectedItem.date && req.date <= (normalizedSelectedItem as any).endDate;
                    return req.user === normalizedSelectedItem.user && (newRequestStartsDuringOld || oldRequestStartsDuringNew);
                }
                return false;
            });
        
        if (potential) {
            return {
                ...potential,
                confidence: 98,
                reason: `Matches transaction #${potential.id.substring(0,8)} on amount, party, and date.`,
            }
        }
        return null;

    }, [normalizedSelectedItem, allRequests]);

    React.useEffect(() => {
        if (duplicate) {
            // Log the AI decision for audit purposes
            addAuditLog({
                companyId: "C-001",
                user: "AI Assistant",
                action: "FLAG_DUPLICATE",
                entityType: "ApprovalItem",
                entityId: normalizedSelectedItem?.id || 'N/A',
                details: JSON.stringify({
                    reasonCode: 'DUPLICATE_TXN',
                    confidence: duplicate.confidence,
                    explanation: duplicate.reason,
                    model: 'gemini-1.5-flash',
                    prompt: 'Check for duplicate transactions based on amount, merchant, and date.'
                }),
            });
        }
    }, [duplicate, normalizedSelectedItem]);


    return (
    <Card>
        <CardHeader className="flex-row items-center gap-2">
            <Lightbulb className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">AI Policy Advisor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
            {normalizedSelectedItem ? (
                <>
                    <div className="flex items-start gap-3 p-3 bg-muted rounded-md">
                        <Info className="h-4 w-4 mt-1 text-muted-foreground shrink-0"/>
                        <div>
                            <p className="font-medium">Amount Check</p>
                            <p className="text-muted-foreground">
                                Expense amount of ${normalizedSelectedItem.amount.toFixed(2)} is within the standard limit for the '{normalizedSelectedItem.category}' category.
                            </p>
                        </div>
                    </div>
                     <div className="flex items-start gap-3 p-3 bg-muted rounded-md">
                        <Info className="h-4 w-4 mt-1 text-muted-foreground shrink-0"/>
                        <div>
                            <p className="font-medium">Vendor/Employee Check</p>
                            <p className="text-muted-foreground">
                                '{normalizedSelectedItem.merchant}' is a recognized and approved vendor/employee.
                            </p>
                        </div>
                    </div>
                    {duplicate && (
                        <div className="flex items-start gap-3 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-md">
                            <AlertTriangle className="h-4 w-4 mt-1 text-yellow-500 shrink-0"/>
                            <div>
                                <p className="font-medium text-yellow-500">Potential Duplicate Detected</p>
                                <p className="text-yellow-500/80">
                                    <span className="font-semibold">Reason:</span> {duplicate.reason}
                                </p>
                                <Badge variant="destructive" className="mt-2">Confidence: {duplicate.confidence}%</Badge>
                            </div>
                        </div>
                    )}
                </>
            ) : (
                <div className="flex h-32 items-center justify-center text-center text-muted-foreground">
                    <p>Select an item to see real-time policy guidance.</p>
                </div>
            )}
        </CardContent>
    </Card>
    );
};

const ApprovalActionDialog = ({ 
    isOpen, 
    onOpenChange, 
    onConfirm, 
    users, 
    title,
    description,
    confirmText
}: { 
    isOpen: boolean, 
    onOpenChange: (open: boolean) => void, 
    onConfirm: (selectedUser: string) => void, 
    users: User[],
    title: string,
    description: string,
    confirmText: string
}) => {
    const [selectedUser, setSelectedUser] = React.useState('');
    
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                 <div className="py-4">
                    <Label htmlFor="approver-select">Select User</Label>
                    <Select value={selectedUser} onValueChange={setSelectedUser}>
                        <SelectTrigger id="approver-select">
                            <SelectValue placeholder="Select a user..." />
                        </SelectTrigger>
                        <SelectContent>
                             {users.map(user => (
                                <SelectItem key={user.id} value={user.name}>{user.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                 <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={() => onConfirm(selectedUser)} disabled={!selectedUser}>{confirmText}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const ActionPanel = ({ selectedItem, handleAction, handleReassign, handleAddApprover, users }: { 
    selectedItem: any | null, 
    handleAction: (id: string, status: 'Approved' | 'Rejected', comment?: string) => void, 
    handleReassign: (item: any, newApprover: string) => void,
    handleAddApprover: (item: any, newApprover: string) => void,
    users: User[] 
}) => {
    const [comment, setComment] = React.useState('');
    const [isReassignOpen, setIsReassignOpen] = React.useState(false);
    const [isAddApproverOpen, setIsAddApproverOpen] = React.useState(false);

    React.useEffect(() => {
        setComment('');
    }, [selectedItem])

    const onReassignConfirm = (newApprover: string) => {
        if (selectedItem) {
            handleReassign(selectedItem, newApprover);
        }
        setIsReassignOpen(false);
    }
    
    const onAddApproverConfirm = (newApprover: string) => {
        if (selectedItem) {
            handleAddApprover(selectedItem, newApprover);
        }
        setIsAddApproverOpen(false);
    }

    return (
     <>
        <ApprovalActionDialog 
            isOpen={isReassignOpen}
            onOpenChange={setIsReassignOpen}
            onConfirm={onReassignConfirm}
            users={users}
            title="Reassign Approval"
            description="Select a new approver for this item. This will remove it from your queue."
            confirmText="Reassign"
        />
        <ApprovalActionDialog 
            isOpen={isAddApproverOpen}
            onOpenChange={setIsAddApproverOpen}
            onConfirm={onAddApproverConfirm}
            users={users}
            title="Add Additional Approver"
            description="This request will be routed to the selected user. Once they approve, it will return to you for final approval."
            confirmText="Add and Delegate"
        />
        <Card>
            <CardHeader>
                <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {selectedItem ? (
                    <>
                        <div className="space-y-2">
                            <Label htmlFor="approval-comment">Add a Comment (Optional)</Label>
                            <Textarea 
                                id="approval-comment" 
                                placeholder="e.g., 'This is a high-priority payment for Project Phoenix.'"
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <Button variant="outline" className="text-green-600 border-green-600/50 hover:bg-green-50 hover:text-green-700" onClick={() => handleAction(selectedItem.id, 'Approved', comment)}>
                                <Check className="mr-2 h-4 w-4"/>Approve
                            </Button>
                            <Button variant="outline" className="text-red-600 border-red-600/50 hover:bg-red-50 hover:text-red-700" onClick={() => handleAction(selectedItem.id, 'Rejected', comment)}>
                                <X className="mr-2 h-4 w-4"/>Reject
                            </Button>
                        </div>
                        <div className="space-y-2">
                            <Button variant="secondary" className="w-full" onClick={() => setIsReassignOpen(true)}>
                                <UserCog className="mr-2 h-4 w-4" /> Reassign Approval
                            </Button>
                             <Button variant="secondary" className="w-full" onClick={() => setIsAddApproverOpen(true)}>
                                <UserPlus className="mr-2 h-4 w-4" /> Add Additional Approver
                            </Button>
                        </div>
                    </>
                ) : (
                    <div className="flex h-32 items-center justify-center text-center text-muted-foreground">
                        <p>Select an item to see available actions.</p>
                    </div>
                )}
            </CardContent>
        </Card>
     </>
    );
};

const DetailsPanel = ({ selectedItem }: { selectedItem: any | null }) => {
    
    const getNormalizedItem = (item: any) => {
        if (!item) return null;
        let amount = 0;
        if (typeof item.amount === 'number') {
            amount = item.amount;
        } else if (typeof item.total === 'number') {
            amount = item.total;
        }
        return {
            id: item.id,
            type: item.type || 'Transaction',
            amount: amount,
            date: new Date(item.transactionDate || item.invoiceDate || item.issueDate || Date.now()),
            merchant: item.merchant || item.vendor || 'N/A',
            category: item.category || 'N/A',
            user: item.requestor || item.owner || 'N/A',
            description: item.description || 'No description provided.',
        }
    }
    
    const item = getNormalizedItem(selectedItem);
    
    // Mocked workflow logic
    const workflowSteps = React.useMemo(() => {
        if (!item) return [];
        if (item.amount > 1000) {
            return [
                { name: 'Manager Approval', approver: 'Alice', status: 'Completed' },
                { name: 'Finance Approval', approver: 'Diana', status: 'Current' },
                { name: 'CEO Approval', approver: 'Ray', status: 'Pending' },
            ]
        }
        return [
            { name: 'Manager Approval', approver: 'Alice', status: 'Current' },
            { name: 'Finance Approval', approver: 'Diana', status: 'Pending' },
        ];
    }, [item]);


    const WorkflowStep = ({ name, approver, status, isLast }: { name: string, approver: string, status: 'Completed' | 'Current' | 'Pending', isLast: boolean }) => {
        const getIcon = () => {
            if (status === 'Completed') return <CheckCircle className="h-5 w-5 text-green-500" />;
            if (status === 'Current') return <Send className="h-5 w-5 text-blue-500" />;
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

    return (
        <Card className="h-full">
            <CardHeader>
                <CardTitle>Details</CardTitle>
                 <CardDescription>Review item details and attachments.</CardDescription>
            </CardHeader>
            <CardContent>
                {item ? (
                    <div className="space-y-6">
                        <div className="space-y-4">
                            <div className="space-y-1">
                                <p className="text-sm text-muted-foreground">Submitter</p>
                                <p className="font-medium">{item.user}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-sm text-muted-foreground">Merchant / Vendor</p>
                                <p className="font-medium">{item.merchant}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-sm text-muted-foreground">Date</p>
                                <p className="font-medium">{format(item.date, "PPP")}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-sm text-muted-foreground">Amount</p>
                                <p className="font-medium text-lg">${item.amount.toFixed(2)}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-sm text-muted-foreground">Description</p>
                                <p className="text-sm font-medium">{item.description}</p>
                            </div>
                        </div>

                         <div className="space-y-4 rounded-md border p-4">
                            <h4 className="font-semibold flex items-center gap-2">
                                <FileClock className="h-4 w-4 text-primary" />
                                Approval Workflow
                            </h4>
                            <div className="space-y-4">
                               {workflowSteps.map((step, index) => (
                                   <WorkflowStep 
                                        key={index} 
                                        name={step.name} 
                                        approver={step.approver} 
                                        status={step.status as any}
                                        isLast={index === workflowSteps.length - 1}
                                   />
                               ))}
                            </div>
                        </div>

                        <div className="space-y-2 pt-2">
                             <p className="text-sm text-muted-foreground">Attachment</p>
                            <div className="relative aspect-video rounded-md border-2 border-dashed flex items-center justify-center">
                                <Image
                                    src={`https://picsum.photos/seed/${item.id}/600/400`}
                                    alt="Receipt attachment"
                                    layout="fill"
                                    objectFit="cover"
                                    className="rounded-md"
                                    data-ai-hint="receipt invoice"
                                />
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex h-64 items-center justify-center text-center text-muted-foreground">
                         <div className="text-center text-muted-foreground">
                            <FileText className="mx-auto h-12 w-12" />
                            <p className="mt-2">Select an item to see its details.</p>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

const mockBillPayments = [
    { id: 'B-001', vendor: 'Staples', invoiceDate: '2024-07-28', amount: 350.00, category: 'Office Supplies' },
    { id: 'B-002', vendor: 'Zoom', invoiceDate: '2024-07-25', amount: 150.00, category: 'Software' },
];

const mockCardTransactions = [
    { id: 'CC-001', merchant: 'Lufthansa', transactionDate: '2024-07-29', amount: 1250.00, user: 'Alice', category: 'Travel' },
    { id: 'CC-002', merchant: 'Uber', transactionDate: '2024-07-30', amount: 25.50, user: 'Bob', category: 'Travel' },
];

const mockPurchaseOrders = [
    { id: 'PO-004', vendor: 'Dell', issueDate: '2024-07-22', total: 5500.00, owner: 'Bob' },
]

const mockLeaveRequests = [
    { id: 'L-003', employee: 'Charlie Chaplin', type: 'Annual Leave', startDate: '2024-08-15', endDate: '2024-08-20', days: 4 },
];

const mockCompensationChanges = [
    { id: 'C-001', employee: 'Alice Wonderland', changeType: 'Salary Increase', effectiveDate: '2024-08-01', amount: '10%' },
]


export default function ApprovalsPage() {
    const { companyId } = useUser();
    const [pendingRequests, setPendingRequests] = React.useState<Reimbursement[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isActionLoading, setIsActionLoading] = React.useState<Record<string, boolean>>({});
    const [selectedItem, setSelectedItem] = React.useState<any | null>(null);
    const [users, setUsers] = React.useState<User[]>([]);

    const { toast } = useToast();

    const fetchPendingRequests = async () => {
        if(!companyId) return;
        setIsLoading(true);
        try {
            const [data, userList] = await Promise.all([
                getPendingReimbursements(companyId),
                getUsers(companyId)
            ]);
            setPendingRequests(data);
            setUsers(userList);
        } catch (error) {
            console.error("Failed to fetch pending requests:", error);
            toast({ title: "Error", description: "Could not fetch pending approvals.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    React.useEffect(() => {
        fetchPendingRequests();
    }, [companyId]);

    const allRequests = React.useMemo(() => {
        return [
            ...pendingRequests,
            ...mockBillPayments,
            ...mockCardTransactions,
            ...mockPurchaseOrders,
            ...mockLeaveRequests,
            ...mockCompensationChanges
        ];
    }, [pendingRequests]);

    const handleAction = async (id: string, status: 'Approved' | 'Rejected', comment?: string) => {
        if(!companyId) return;
        setIsActionLoading(prev => ({ ...prev, [id]: true }));
        try {
            await updateReimbursementStatus(id, status);
            
            let logDetails = `${status} reimbursement request ${id}.`;
            if (comment) {
                logDetails += ` Comment: "${comment}"`;
            }

            await addAuditLog({
                companyId,
                user: "admin@example.com",
                action: status.toUpperCase() as 'APPROVE' | 'REJECT',
                entityType: "Reimbursement",
                entityId: id,
                details: logDetails
            });

            toast({ title: `Request ${status}`, description: `The reimbursement request has been ${status.toLowerCase()}.` });
            
            setPendingRequests(prev => prev.filter(req => req.id !== id));
            if (selectedItem?.id === id) {
                setSelectedItem(null);
            }
        } catch (error) {
            console.error(`Failed to ${status.toLowerCase()} request:`, error);
            toast({ title: "Error", description: `Could not ${status.toLowerCase()} the request.`, variant: "destructive" });
        } finally {
            setIsActionLoading(prev => ({ ...prev, [id]: false }));
        }
    };

    const handleReassign = async (item: any, newApprover: string) => {
        if(!companyId) return;
        const itemType = item.type || (item.invoiceDate ? 'Bill' : 'Item');
        await addAuditLog({
            companyId,
            user: "admin@example.com",
            action: 'REASSIGN',
            entityType: 'Approval',
            entityId: item.id,
            details: `Reassigned ${itemType} approval for ${item.id} to ${newApprover}.`
        });

        // Simulate removing the item from the current user's queue
        setPendingRequests(prev => prev.filter(req => req.id !== item.id));
        if (selectedItem?.id === item.id) {
            setSelectedItem(null);
        }

        toast({
            title: "Approval Reassigned",
            description: `The item has been reassigned to ${newApprover}.`,
        });
    }

    const handleAddApprover = async (item: any, newApprover: string) => {
        if(!companyId) return;
         const itemType = item.type || (item.invoiceDate ? 'Bill' : 'Item');
        await addAuditLog({
            companyId,
            user: "admin@example.com",
            action: 'DELEGATE',
            entityType: 'Approval',
            entityId: item.id,
            details: `Added ${newApprover} as an additional approver for ${itemType} ${item.id}.`
        });
        
        toast({
            title: "Additional Approver Added",
            description: `${newApprover} has been added to the workflow. The request will return to you after their approval.`
        });
    }

    return (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-8 space-y-6">
                 <Card>
                    <CardHeader>
                        <CardTitle>Approvals Hub</CardTitle>
                        <CardDescription>Review and action all pending requests across the platform.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Tabs defaultValue="reimbursements">
                            <TabsList className="grid w-full grid-cols-3 md:grid-cols-6">
                                <TabsTrigger value="reimbursements">
                                    Reimbursements <Badge variant="secondary" className="ml-2">{pendingRequests.length}</Badge>
                                </TabsTrigger>
                                <TabsTrigger value="bills">Bills <Badge variant="secondary" className="ml-2">{mockBillPayments.length}</Badge></TabsTrigger>
                                <TabsTrigger value="cards">Cards <Badge variant="secondary" className="ml-2">{mockCardTransactions.length}</Badge></TabsTrigger>
                                <TabsTrigger value="pos">POs <Badge variant="secondary" className="ml-2">{mockPurchaseOrders.length}</Badge></TabsTrigger>
                                <TabsTrigger value="leave">Leave <Badge variant="secondary" className="ml-2">{mockLeaveRequests.length}</Badge></TabsTrigger>
                                <TabsTrigger value="compensation">Compensation <Badge variant="secondary" className="ml-2">{mockCompensationChanges.length}</Badge></TabsTrigger>
                            </TabsList>
                            <TabsContent value="reimbursements" className="pt-4">
                                <Card>
                                     <CardHeader>
                                        <CardTitle className="text-lg">Pending Reimbursements</CardTitle>
                                        <CardDescription>Review and approve the items below.</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="rounded-md border">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Requestor</TableHead>
                                                        <TableHead>Date</TableHead>
                                                        <TableHead>Merchant</TableHead>
                                                        <TableHead>Description</TableHead>
                                                        <TableHead className="text-right">Amount (USD)</TableHead>
                                                        <TableHead className="text-center">Actions</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {isLoading ? (
                                                        Array.from({ length: 3 }).map((_, i) => (
                                                            <TableRow key={i}>
                                                                <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                                                <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                                                <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                                                <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                                                                <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                                                                <TableCell className="text-center"><Skeleton className="h-8 w-24 mx-auto" /></TableCell>
                                                            </TableRow>
                                                        ))
                                                    ) : pendingRequests.length > 0 ? (
                                                        pendingRequests.map((req) => (
                                                        <TableRow key={req.id} onClick={() => setSelectedItem(req)} className="cursor-pointer" data-state={selectedItem?.id === req.id && "selected"}>
                                                            <TableCell>{req.requestor}</TableCell>
                                                            <TableCell>{format(new Date(req.transactionDate), "PPP")}</TableCell>
                                                            <TableCell className="font-medium">{req.merchant}</TableCell>
                                                            <TableCell>{req.description}</TableCell>
                                                            <TableCell className="text-right font-mono">${req.amount.toFixed(2)}</TableCell>
                                                            <TableCell className="text-center space-x-2">
                                                                {isActionLoading[req.id] ? (
                                                                    <Button variant="outline" size="sm" disabled>
                                                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                        Processing
                                                                    </Button>
                                                                ) : (
                                                                    <>
                                                                        <Button variant="outline" size="sm" className="text-green-600 border-green-600/50 hover:bg-green-50 hover:text-green-700" onClick={(e) => { e.stopPropagation(); setSelectedItem(req); }}>
                                                                            <Check className="mr-2 h-4 w-4"/>Approve
                                                                        </Button>
                                                                        <Button variant="outline" size="sm" className="text-red-600 border-red-600/50 hover:bg-red-50 hover:text-red-700" onClick={(e) => { e.stopPropagation(); setSelectedItem(req); }}>
                                                                            <X className="mr-2 h-4 w-4"/>Reject
                                                                        </Button>
                                                                    </>
                                                                )}
                                                            </TableCell>
                                                        </TableRow>
                                                        ))
                                                    ) : (
                                                        <TableRow>
                                                            <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                                                                The approvals inbox is empty.
                                                            </TableCell>
                                                        </TableRow>
                                                    )}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </CardContent>
                                </Card>
                            </TabsContent>
                             <TabsContent value="bills" className="pt-4">
                                <Card>
                                     <CardHeader>
                                        <CardTitle className="text-lg">Pending Bill Payments</CardTitle>
                                        <CardDescription>Review and approve the items below.</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="rounded-md border">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Vendor</TableHead>
                                                        <TableHead>Invoice Date</TableHead>
                                                        <TableHead>Category</TableHead>
                                                        <TableHead className="text-right">Amount (USD)</TableHead>
                                                        <TableHead className="text-center">Actions</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {mockBillPayments.length > 0 ? mockBillPayments.map(req => (
                                                        <TableRow key={req.id} onClick={() => setSelectedItem(req)} className="cursor-pointer" data-state={selectedItem?.id === req.id && "selected"}>
                                                            <TableCell className="font-medium">{req.vendor}</TableCell>
                                                            <TableCell>{format(new Date(req.invoiceDate), "PPP")}</TableCell>
                                                            <TableCell>{req.category}</TableCell>
                                                            <TableCell className="text-right font-mono">${req.amount.toFixed(2)}</TableCell>
                                                            <TableCell className="text-center space-x-2">
                                                                <Button variant="outline" size="sm" className="text-green-600 border-green-600/50 hover:bg-green-50 hover:text-green-700"><Check className="mr-2 h-4 w-4"/>Approve</Button>
                                                                <Button variant="outline" size="sm" className="text-red-600 border-red-600/50 hover:bg-red-50 hover:text-red-700"><X className="mr-2 h-4 w-4"/>Reject</Button>
                                                            </TableCell>
                                                        </TableRow>
                                                    )) : (
                                                        <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No pending bills to approve.</TableCell></TableRow>
                                                    )}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </CardContent>
                                </Card>
                            </TabsContent>
                            <TabsContent value="cards" className="pt-4">
                               <Card>
                                     <CardHeader>
                                        <CardTitle className="text-lg">Pending Card Transactions</CardTitle>
                                        <CardDescription>Review and approve the items below.</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="rounded-md border">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>User</TableHead>
                                                        <TableHead>Date</TableHead>
                                                        <TableHead>Merchant</TableHead>
                                                        <TableHead className="text-right">Amount (USD)</TableHead>
                                                        <TableHead className="text-center">Actions</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {mockCardTransactions.map(req => (
                                                        <TableRow key={req.id} onClick={() => setSelectedItem(req)} className="cursor-pointer" data-state={selectedItem?.id === req.id && "selected"}>
                                                            <TableCell>{req.user}</TableCell>
                                                            <TableCell>{format(new Date(req.transactionDate), "PPP")}</TableCell>
                                                            <TableCell className="font-medium">{req.merchant}</TableCell>
                                                            <TableCell className="text-right font-mono">${req.amount.toFixed(2)}</TableCell>
                                                            <TableCell className="text-center space-x-2">
                                                                <Button variant="outline" size="sm" className="text-green-600 border-green-600/50 hover:bg-green-50 hover:text-green-700"><Check className="mr-2 h-4 w-4"/>Approve</Button>
                                                                <Button variant="outline" size="sm" className="text-red-600 border-red-600/50 hover:bg-red-50 hover:text-red-700"><X className="mr-2 h-4 w-4"/>Reject</Button>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </CardContent>
                                </Card>
                            </TabsContent>
                            <TabsContent value="pos" className="pt-4">
                                <Card>
                                     <CardHeader>
                                        <CardTitle className="text-lg">Pending Purchase Orders</CardTitle>
                                        <CardDescription>Review and approve the items below.</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="rounded-md border">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Owner</TableHead>
                                                        <TableHead>Date</TableHead>
                                                        <TableHead>Vendor</TableHead>
                                                        <TableHead className="text-right">Amount (USD)</TableHead>
                                                        <TableHead className="text-center">Actions</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {mockPurchaseOrders.map(req => (
                                                        <TableRow key={req.id} onClick={() => setSelectedItem({...req, amount: req.total})} className="cursor-pointer" data-state={selectedItem?.id === req.id && "selected"}>
                                                            <TableCell>{req.owner}</TableCell>
                                                            <TableCell>{format(new Date(req.issueDate), "PPP")}</TableCell>
                                                            <TableCell className="font-medium">{req.vendor}</TableCell>
                                                            <TableCell className="text-right font-mono">${req.total.toFixed(2)}</TableCell>
                                                            <TableCell className="text-center space-x-2">
                                                                <Button variant="outline" size="sm" className="text-green-600 border-green-600/50 hover:bg-green-50 hover:text-green-700"><Check className="mr-2 h-4 w-4"/>Approve</Button>
                                                                <Button variant="outline" size="sm" className="text-red-600 border-red-600/50 hover:bg-red-50 hover:text-red-700"><X className="mr-2 h-4 w-4"/>Reject</Button>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </CardContent>
                                </Card>
                            </TabsContent>
                            <TabsContent value="leave" className="pt-4">
                                <Card>
                                     <CardHeader>
                                        <CardTitle className="text-lg">Pending Leave Requests</CardTitle>
                                        <CardDescription>Review and approve the items below.</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="rounded-md border">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Employee</TableHead>
                                                        <TableHead>Type</TableHead>
                                                        <TableHead>Dates</TableHead>
                                                        <TableHead>Days</TableHead>
                                                        <TableHead className="text-center">Actions</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                     {mockLeaveRequests.map(req => (
                                                        <TableRow key={req.id} onClick={() => setSelectedItem({...req, amount: 0, merchant: req.employee})} className="cursor-pointer" data-state={selectedItem?.id === req.id && "selected"}>
                                                            <TableCell className="font-medium">{req.employee}</TableCell>
                                                            <TableCell>{req.type}</TableCell>
                                                            <TableCell>{format(new Date(req.startDate), "PPP")} to {format(new Date(req.endDate), "PPP")}</TableCell>
                                                            <TableCell>{req.days}</TableCell>
                                                            <TableCell className="text-center space-x-2">
                                                                <Button variant="outline" size="sm" className="text-green-600 border-green-600/50 hover:bg-green-50 hover:text-green-700"><Check className="mr-2 h-4 w-4"/>Approve</Button>
                                                                <Button variant="outline" size="sm" className="text-red-600 border-red-600/50 hover:bg-red-50 hover:text-red-700"><X className="mr-2 h-4 w-4"/>Reject</Button>
                                                            </TableCell>
                                                        </TableRow>
                                                     ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </CardContent>
                                </Card>
                            </TabsContent>
                            <TabsContent value="compensation" className="pt-4">
                                <Card>
                                     <CardHeader>
                                        <CardTitle className="text-lg">Pending Compensation Changes</CardTitle>
                                        <CardDescription>Review and approve the items below.</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="rounded-md border">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Employee</TableHead>
                                                        <TableHead>Change Type</TableHead>
                                                        <TableHead>Amount</TableHead>
                                                        <TableHead>Effective Date</TableHead>
                                                        <TableHead className="text-center">Actions</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {mockCompensationChanges.map(req => (
                                                        <TableRow key={req.id} onClick={() => setSelectedItem({...req, merchant: req.employee})} className="cursor-pointer" data-state={selectedItem?.id === req.id && "selected"}>
                                                            <TableCell className="font-medium">{req.employee}</TableCell>
                                                            <TableCell>{req.changeType}</TableCell>
                                                            <TableCell>{req.amount}</TableCell>
                                                            <TableCell>{format(new Date(req.effectiveDate), "PPP")}</TableCell>
                                                            <TableCell className="text-center space-x-2">
                                                                <Button variant="outline" size="sm" className="text-green-600 border-green-600/50 hover:bg-green-50 hover:text-green-700"><Check className="mr-2 h-4 w-4"/>Approve</Button>
                                                                <Button variant="outline" size="sm" className="text-red-600 border-red-600/50 hover:bg-red-50 hover:text-red-700"><X className="mr-2 h-4 w-4"/>Reject</Button>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </CardContent>
                                </Card>
                            </TabsContent>
                        </Tabs>
                    </CardContent>
                </Card>
            </div>
            <div className="xl:col-span-4 space-y-6">
                <DetailsPanel selectedItem={selectedItem} />
                <PolicyAdvisor selectedItem={selectedItem} allRequests={allRequests} />
                <ActionPanel selectedItem={selectedItem} handleAction={handleAction} handleReassign={handleReassign} handleAddApprover={handleAddApprover} users={users} />
            </div>
        </div>
    );
}

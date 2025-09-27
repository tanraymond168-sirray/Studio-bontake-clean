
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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { listRuns, type PaymentRun, type PaymentRunStatus } from "@/services/payment-runs";
import { Skeleton } from "@/components/ui/skeleton";
import { useUser } from "@/contexts/user-context";
import { format } from "date-fns";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useRouter } from "next/navigation";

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

export default function PaymentRunsListPage() {
    const router = useRouter();
    const { companyId } = useUser();
    const [runs, setRuns] = React.useState<PaymentRun[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [statusFilter, setStatusFilter] = React.useState<PaymentRunStatus | 'all'>('all');

    React.useEffect(() => {
        const fetchRuns = async () => {
            if (!companyId) return;
            setIsLoading(true);
            const data = await listRuns(companyId);
            setRuns(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
            setIsLoading(false);
        };
        fetchRuns();
    }, [companyId]);

    const filteredRuns = React.useMemo(() => {
        if (statusFilter === 'all') return runs;
        return runs.filter(run => run.status === statusFilter);
    }, [runs, statusFilter]);

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div>
                        <CardTitle>Payment Runs</CardTitle>
                        <CardDescription>View and manage all payment runs.</CardDescription>
                    </div>
                    <Button onClick={() => router.push('/accounting/bank-reconciliation?tab=payment-queue')}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Payment Run
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                 <div className="mb-4 flex items-center gap-2">
                     <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
                        <SelectTrigger className="w-full md:w-[180px]">
                            <SelectValue placeholder="Filter by Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="Draft">Draft</SelectItem>
                            <SelectItem value="PendingApproval">Pending Approval</SelectItem>
                            <SelectItem value="Approved">Approved</SelectItem>
                            <SelectItem value="Exported">Exported</SelectItem>
                            <SelectItem value="Paid">Paid</SelectItem>
                            <SelectItem value="Canceled">Canceled</SelectItem>
                        </SelectContent>
                    </Select>
                 </div>
                 <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Run ID</TableHead>
                                <TableHead>Created</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Items</TableHead>
                                <TableHead className="text-right">Total Amount</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array.from({length: 3}).map((_, i) => (
                                    <TableRow key={i}>
                                        <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                        <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                                        <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                                        <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                                    </TableRow>
                                ))
                            ) : filteredRuns.length > 0 ? (
                                filteredRuns.map((run) => (
                                    <TableRow key={run.id} className="cursor-pointer" onClick={() => router.push(`/accounting/payment-runs/${run.id}`)}>
                                        <TableCell className="font-medium text-primary hover:underline">{run.id}</TableCell>
                                        <TableCell>{format(new Date(run.createdAt), "PPP")}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={cn("border-none", getStatusBadgeClass(run.status))}>
                                                {run.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>{run.items.length}</TableCell>
                                        <TableCell className="text-right font-mono">${run.totalAmount.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); router.push(`/accounting/payment-runs/${run.id}`) }}>
                                                <ArrowRight className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-24 text-center">No payment runs found for the selected filters.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    )
}

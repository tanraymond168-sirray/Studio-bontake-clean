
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MoreHorizontal, Download, AlertTriangle, FileCheck, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useUser } from "@/contexts/user-context";
import { getComplianceItems, ComplianceItem, ComplianceStatus } from "@/services/compliance";
import { Skeleton } from "@/components/ui/skeleton";
import { format, differenceInDays } from "date-fns";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

const getStatusBadgeClass = (status: ComplianceStatus) => {
    switch (status) {
        case 'Active':
            return 'bg-green-500/20 text-green-700';
        case 'Expiring Soon':
            return 'bg-yellow-500/20 text-yellow-700';
        case 'Expired':
            return 'bg-red-500/20 text-red-700';
        default:
            return 'bg-gray-500/20 text-gray-700';
    }
};

const StatusCard = ({ title, count, icon: Icon, variant }: { title: string; count: number; icon: React.ElementType; variant: 'ok' | 'warning' | 'error' }) => {
    const colorClasses = {
        ok: 'text-green-600',
        warning: 'text-yellow-600',
        error: 'text-red-600',
    };
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className={cn("h-4 w-4 text-muted-foreground", colorClasses[variant])} />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{count}</div>
            </CardContent>
        </Card>
    );
};

export default function CompliancePage() {
    const { companyId } = useUser();
    const [items, setItems] = React.useState<ComplianceItem[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    
    // Filters
    const [typeFilter, setTypeFilter] = React.useState('all');
    const [statusFilter, setStatusFilter] = React.useState('all');
    const [searchTerm, setSearchTerm] = React.useState('');

    const fetchItems = React.useCallback(async () => {
        if (!companyId) return;
        setIsLoading(true);
        const data = await getComplianceItems(companyId);
        setItems(data);
        setIsLoading(false);
    }, [companyId]);

    React.useEffect(() => {
        fetchItems();
    }, [fetchItems]);
    
    const filteredItems = React.useMemo(() => {
        return items.filter(item => {
            const typeMatch = typeFilter === 'all' || item.type === typeFilter;
            const statusMatch = statusFilter === 'all' || item.status === statusFilter;
            const searchMatch = searchTerm === '' || item.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) || item.description.toLowerCase().includes(searchTerm.toLowerCase());
            return typeMatch && statusMatch && searchMatch;
        });
    }, [items, typeFilter, statusFilter, searchTerm]);

    const summary = React.useMemo(() => {
        return items.reduce((acc, item) => {
            if (item.status === 'Expiring Soon') acc.expiringSoon++;
            if (item.status === 'Expired') acc.expired++;
            return acc;
        }, { expiringSoon: 0, expired: 0 });
    }, [items]);

    return (
        <div className="space-y-6">
             <Card>
                <CardHeader>
                    <CardTitle>HR Compliance</CardTitle>
                    <CardDescription>Track employee certifications, permits, and policy requirements.</CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
                        <StatusCard title="Total Items Tracked" count={items.length} icon={FileCheck} variant="ok" />
                        <StatusCard title="Items Expiring Soon" count={summary.expiringSoon} icon={AlertTriangle} variant="warning" />
                        <StatusCard title="Expired Items" count={summary.expired} icon={AlertTriangle} variant="error" />
                    </div>
                     <div className="mb-4 flex flex-col md:flex-row gap-2">
                        <Input 
                            placeholder="Search by employee or description..."
                            className="flex-1"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <Select value={typeFilter} onValueChange={setTypeFilter}>
                            <SelectTrigger className="w-full md:w-[200px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Types</SelectItem>
                                <SelectItem value="Work Permit">Work Permit</SelectItem>
                                <SelectItem value="Training">Training</SelectItem>
                                <SelectItem value="Certification">Certification</SelectItem>
                            </SelectContent>
                        </Select>
                         <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-full md:w-[200px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Statuses</SelectItem>
                                <SelectItem value="Active">Active</SelectItem>
                                <SelectItem value="Expiring Soon">Expiring Soon</SelectItem>
                                <SelectItem value="Expired">Expired</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button variant="outline"><Download className="mr-2 h-4 w-4"/>Export</Button>
                    </div>
                     <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Employee</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Country</TableHead>
                                    <TableHead>Expiry Date</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                             <TableBody>
                                {isLoading ? (
                                    Array.from({length: 3}).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell colSpan={7}><Skeleton className="h-8 w-full" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : filteredItems.length > 0 ? (
                                    filteredItems.map(item => (
                                        <TableRow key={item.id}>
                                            <TableCell className="font-medium">{item.employeeName}</TableCell>
                                            <TableCell>{item.type}</TableCell>
                                            <TableCell>{item.description}</TableCell>
                                            <TableCell><Badge variant="outline">{item.country}</Badge></TableCell>
                                            <TableCell>{format(new Date(item.expiryDate), 'PPP')}</TableCell>
                                            <TableCell><Badge variant="outline" className={cn("border-none", getStatusBadgeClass(item.status))}>{item.status}</Badge></TableCell>
                                            <TableCell className="text-right">
                                                 <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                                            <span className="sr-only">Open menu</span>
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem>Send Reminder</DropdownMenuItem>
                                                        <DropdownMenuItem>Update Record</DropdownMenuItem>
                                                        <DropdownMenuItem className="text-destructive">Delete</DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow><TableCell colSpan={7} className="h-24 text-center">No compliance items found.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

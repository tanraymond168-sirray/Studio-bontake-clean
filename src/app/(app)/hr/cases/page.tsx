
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
import { MoreHorizontal, Bot, Check, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useUser } from "@/contexts/user-context";
import { getCasesForHR, assignCase, resolveCase, type Case } from "@/services/hr-cases";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const getStatusBadgeClass = (status: string) => {
    switch (status) {
        case 'Resolved':
        case 'Closed':
            return 'bg-green-500/20 text-green-700';
        case 'In Progress':
            return 'bg-blue-500/20 text-blue-700';
        case 'Open':
        default:
            return 'bg-yellow-500/20 text-yellow-700';
    }
};

const getPriorityBadgeClass = (priority: string) => {
    switch(priority) {
        case 'High': return 'bg-destructive text-destructive-foreground';
        case 'Medium': return 'bg-yellow-500 text-yellow-900';
        case 'Low':
        default: return 'bg-muted text-muted-foreground';
    }
}

export default function HrCasesPage() {
    const { companyId, user } = useUser();
    const [cases, setCases] = React.useState<Case[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const { toast } = useToast();

    const fetchCases = React.useCallback(async () => {
        if (!companyId) return;
        setIsLoading(true);
        try {
            const data = await getCasesForHR(companyId);
            setCases(data.sort((a,b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()));
        } catch (error) {
            console.error(error);
            toast({ title: 'Error', description: 'Could not fetch HR cases.', variant: 'destructive'});
        } finally {
            setIsLoading(false);
        }
    }, [companyId, toast]);

    React.useEffect(() => {
        fetchCases();
    }, [fetchCases]);
    
    const handleAssign = async (caseId: string) => {
        if (!user?.name) return;
        try {
            await assignCase(caseId, user.name, user.id);
            toast({ title: 'Case Assigned', description: `You have been assigned case ${caseId}.`});
            await fetchCases();
        } catch (error) {
            console.error(error);
            toast({ title: 'Error', description: 'Could not assign case.', variant: 'destructive'});
        }
    }

    const handleResolve = async (caseId: string) => {
        if (!user?.id) return;
        try {
            await resolveCase(caseId, user.id);
            toast({ title: 'Case Resolved', description: `Case ${caseId} has been marked as resolved.`});
            await fetchCases();
        } catch (error) {
            console.error(error);
            toast({ title: 'Error', description: 'Could not resolve case.', variant: 'destructive'});
        }
    }

    const openCases = cases.filter(c => c.status === 'Open' || c.status === 'In Progress');
    const resolvedCases = cases.filter(c => c.status === 'Resolved' || c.status === 'Closed');

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>HR Case Management</CardTitle>
                    <CardDescription>View, assign, and resolve all employee HR inquiries.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border">
                        <Table>
                             <TableHeader>
                                <TableRow>
                                    <TableHead>Subject</TableHead>
                                    <TableHead>Employee</TableHead>
                                    <TableHead>Submitted</TableHead>
                                    <TableHead>AI Triage</TableHead>
                                    <TableHead>Assignee</TableHead>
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
                                ) : openCases.length > 0 ? (
                                    openCases.map(c => (
                                         <TableRow key={c.id}>
                                            <TableCell className="font-medium">{c.subject}</TableCell>
                                            <TableCell>{c.employeeName}</TableCell>
                                            <TableCell>{formatDistanceToNow(new Date(c.submittedAt), { addSuffix: true })}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <Badge variant="secondary" className="gap-1.5 pl-1.5"><Bot className="h-3 w-3"/>{c.category}</Badge>
                                                    <Badge className={getPriorityBadgeClass(c.priority)}>{c.priority}</Badge>
                                                </div>
                                            </TableCell>
                                            <TableCell>{c.assignee || 'Unassigned'}</TableCell>
                                            <TableCell><Badge variant="outline" className={cn("border-none", getStatusBadgeClass(c.status))}>{c.status}</Badge></TableCell>
                                            <TableCell className="text-right">
                                                {c.status === 'Open' ? (
                                                    <Button size="sm" onClick={() => handleAssign(c.id)}>
                                                        <UserPlus className="mr-2 h-4 w-4"/> Assign to Me
                                                    </Button>
                                                ) : c.status === 'In Progress' && c.assignee === user?.name ? (
                                                    <Button size="sm" onClick={() => handleResolve(c.id)}>
                                                        <Check className="mr-2 h-4 w-4"/> Mark Resolved
                                                    </Button>
                                                ) : null}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-24 text-center">All caught up! No open cases.</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Resolved Cases</CardTitle>
                </CardHeader>
                <CardContent>
                     <div className="rounded-md border">
                        <Table>
                             <TableHeader>
                                <TableRow>
                                    <TableHead>Case ID</TableHead>
                                    <TableHead>Subject</TableHead>
                                    <TableHead>Employee</TableHead>
                                    <TableHead>Resolved By</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                     <TableRow><TableCell colSpan={4}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                                ) : resolvedCases.map(c => (
                                    <TableRow key={c.id}>
                                        <TableCell className="font-mono text-xs">{c.id}</TableCell>
                                        <TableCell>{c.subject}</TableCell>
                                        <TableCell>{c.employeeName}</TableCell>
                                        <TableCell>{c.assignee}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

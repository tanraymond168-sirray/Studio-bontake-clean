

"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PlusCircle, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/contexts/user-context";
import { createCase, getCasesForEmployee, Case } from "@/services/hr-cases";
import { triageHrCase } from "@/ai/flows/hr-case-triage-flow";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { cn } from "@/lib/utils";

const NewRequestDialog = ({ isOpen, onOpenChange, onSave }: { isOpen: boolean, onOpenChange: (open: boolean) => void, onSave: () => void }) => {
    const [subject, setSubject] = React.useState('');
    const [description, setDescription] = React.useState('');
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const { companyId, user } = useUser();
    const { toast } = useToast();

    const handleSubmit = async () => {
        if (!subject || !description) {
            toast({ title: 'Please fill out all fields.', variant: 'destructive' });
            return;
        }
        setIsSubmitting(true);
        try {
            // First, get AI triage suggestions
            const triageResult = await triageHrCase({
                subject,
                description,
                companyId,
                employeeContext: { id: user?.id || 'U-002', role: user?.role || 'Employee' }
            });

            // Now create the case with the AI's suggestions
            await createCase({
                companyId,
                employeeId: user?.id || 'U-002',
                employeeName: user?.name || 'Bob Builder',
                subject,
                description,
                category: triageResult.category,
                priority: triageResult.priority,
            });

            toast({ title: 'Request Submitted', description: 'Your request has been sent to the HR team.' });
            onSave();
            onOpenChange(false);
            setSubject('');
            setDescription('');

        } catch (error) {
            console.error(error);
            toast({ title: 'Submission Failed', description: 'Could not submit your request.', variant: 'destructive' });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Create New HR Request</DialogTitle>
                    <DialogDescription>
                        Describe your issue, and our AI will automatically categorize and prioritize it for the HR team.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="subject">Subject</Label>
                        <Input id="subject" value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g., Question about Payslip" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea id="description" value={description} onChange={e => setDescription(e.target.value)} placeholder="Please describe your issue in detail..." rows={5} />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSubmit} disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                        Submit Request
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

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

export default function MyRequestsPage() {
    const { user } = useUser();
    const [cases, setCases] = React.useState<Case[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isNewRequestOpen, setIsNewRequestOpen] = React.useState(false);

    const fetchCases = React.useCallback(async () => {
        if (!user?.id) return;
        setIsLoading(true);
        const data = await getCasesForEmployee(user.id);
        setCases(data.sort((a,b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()));
        setIsLoading(false);
    }, [user?.id]);
    
    React.useEffect(() => {
        fetchCases();
    }, [fetchCases]);

    return (
        <>
        <NewRequestDialog isOpen={isNewRequestOpen} onOpenChange={setIsNewRequestOpen} onSave={fetchCases} />
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>My HR Requests</CardTitle>
                        <CardDescription>Track the status of your inquiries to the HR team.</CardDescription>
                    </div>
                    <Button onClick={() => setIsNewRequestOpen(true)}>
                        <PlusCircle className="mr-2 h-4 w-4"/>
                        New Request
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Case ID</TableHead>
                                <TableHead>Subject</TableHead>
                                <TableHead>Submitted</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array.from({length: 3}).map((_, i) => (
                                    <TableRow key={i}>
                                        <TableCell><Skeleton className="h-4 w-20"/></TableCell>
                                        <TableCell><Skeleton className="h-4 w-48"/></TableCell>
                                        <TableCell><Skeleton className="h-4 w-24"/></TableCell>
                                        <TableCell><Skeleton className="h-6 w-20 rounded-full"/></TableCell>
                                    </TableRow>
                                ))
                            ) : cases.length > 0 ? (
                                cases.map(c => (
                                    <TableRow key={c.id}>
                                        <TableCell className="font-mono text-xs">{c.id}</TableCell>
                                        <TableCell className="font-medium">{c.subject}</TableCell>
                                        <TableCell>{format(new Date(c.submittedAt), "PPP")}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={cn("border-none", getStatusBadgeClass(c.status))}>
                                                {c.status}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">You have not submitted any requests yet.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
        </>
    );
}



"use client";

import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Send, Mail, Clock, CheckCircle, ArrowLeft } from "lucide-react";
import { getDunningCandidates, sendDunningNotice, DunningCandidate } from "@/services/dunning";
import { useUser } from "@/contexts/user-context";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { format, formatDistanceToNow } from "date-fns";
import { addAuditLog } from "@/services/audit";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

const EmailPreviewDialog = ({ 
    isOpen, 
    onOpenChange, 
    candidate 
} : { 
    isOpen: boolean; 
    onOpenChange: (open: boolean) => void;
    candidate: DunningCandidate | null;
}) => {
    if (!candidate) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Email Preview: {candidate.emailTemplate.subject}</DialogTitle>
                    <DialogDescription>
                        This is a preview of the email that will be sent to {candidate.customerName}.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-4">
                    <div className="text-sm">
                        <p><strong>To:</strong> {candidate.customerContactEmail}</p>
                        <p><strong>From:</strong> ar@bontake.com</p>
                        <p><strong>Subject:</strong> {candidate.emailTemplate.subject}</p>
                    </div>
                    <div 
                        className="prose prose-sm dark:prose-invert max-w-none h-64 overflow-y-auto rounded-md border p-4"
                        dangerouslySetInnerHTML={{ __html: candidate.emailTemplate.body.replace(/\n/g, '<br />') }}
                    />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}


export default function DunningConsolePage() {
    const { companyId } = useUser();
    const { toast } = useToast();
    const searchParams = useSearchParams();
    const [candidates, setCandidates] = React.useState<DunningCandidate[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [sending, setSending] = React.useState<Record<string, boolean>>({});
    const [snoozed, setSnoozed] = React.useState<Record<string, boolean>>({});
    const [previewingCandidate, setPreviewingCandidate] = React.useState<DunningCandidate | null>(null);

    const filteredInvoiceId = searchParams.get('invoiceId');

    const fetchCandidates = React.useCallback(async () => {
        if (!companyId) return;
        setIsLoading(true);
        try {
            const data = await getDunningCandidates(companyId);
            setCandidates(data);
        } catch (error) {
            console.error("Failed to fetch dunning candidates:", error);
            toast({ title: "Error", description: "Could not fetch dunning candidates.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [companyId, toast]);

    React.useEffect(() => {
        fetchCandidates();
    }, [fetchCandidates]);

    const displayedCandidates = React.useMemo(() => {
        if (filteredInvoiceId) {
            return candidates.filter(c => c.invoiceId === filteredInvoiceId);
        }
        return candidates;
    }, [candidates, filteredInvoiceId]);

    const handleSendReminder = async (invoiceId: string, level: number) => {
        if (!companyId) return;
        setSending(prev => ({...prev, [invoiceId]: true}));
        try {
            await sendDunningNotice(companyId, invoiceId, level);
            await addAuditLog({
                companyId,
                user: "system",
                action: 'AR_DUNNING_SENT',
                entityType: 'Invoice',
                entityId: invoiceId,
                details: `Dunning notice level ${level} sent for invoice ${invoiceId}.`,
            });
            toast({ title: "Reminder Sent", description: `A dunning notice has been sent for invoice ${invoiceId}.`});
            await fetchCandidates();
        } catch (error) {
             console.error("Failed to send reminder:", error);
            toast({ title: "Error", description: "Could not send reminder.", variant: "destructive" });
        } finally {
            setSending(prev => ({...prev, [invoiceId]: false}));
        }
    }
    
    const handleSnooze = async (invoiceId: string) => {
        if (!companyId) return;
        setSnoozed(prev => ({...prev, [invoiceId]: true}));

        await addAuditLog({
            companyId,
            user: "admin@example.com", // This should be the current user
            action: 'AR_DUNNING_SNOOZED',
            entityType: 'Invoice',
            entityId: invoiceId,
            details: `Dunning reminders snoozed for 7 days for invoice ${invoiceId}.`,
        });

        toast({
            title: "Reminder Snoozed",
            description: `Invoice ${invoiceId} will be excluded from reminders for 7 days.`
        });
    }

    return (
        <>
            <EmailPreviewDialog 
                isOpen={!!previewingCandidate}
                onOpenChange={(open) => !open && setPreviewingCandidate(null)}
                candidate={previewingCandidate}
            />
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Dunning Console</CardTitle>
                            <CardDescription>Review and send payment reminders for overdue invoices.</CardDescription>
                        </div>
                        {filteredInvoiceId && (
                             <Button variant="outline" asChild>
                                <Link href="/accounting/invoicing">
                                    <ArrowLeft className="mr-2 h-4 w-4"/> Back to Invoices
                                </Link>
                            </Button>
                        )}
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Customer</TableHead>
                                    <TableHead>Invoice #</TableHead>
                                    <TableHead>Amount Due</TableHead>
                                    <TableHead>Days Overdue</TableHead>
                                    <TableHead>Last Reminder</TableHead>
                                    <TableHead>Recommended Action</TableHead>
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
                                ) : displayedCandidates.length > 0 ? (
                                    displayedCandidates.map((candidate) => (
                                        <TableRow key={candidate.invoiceId} className={snoozed[candidate.invoiceId] ? 'opacity-50' : ''}>
                                            <TableCell className="font-medium">{candidate.customerName}</TableCell>
                                            <TableCell>{candidate.invoiceId}</TableCell>
                                            <TableCell className="font-mono">${candidate.amountDue.toFixed(2)}</TableCell>
                                            <TableCell>{candidate.daysOverdue}</TableCell>
                                            <TableCell>{candidate.lastReminderAt ? formatDistanceToNow(new Date(candidate.lastReminderAt), { addSuffix: true }) : 'Never'}</TableCell>
                                            <TableCell>
                                                <Badge>Level {candidate.dunningLevel} Reminder</Badge>
                                            </TableCell>
                                            <TableCell className="text-right space-x-2">
                                                {snoozed[candidate.invoiceId] ? (
                                                     <div className="flex items-center justify-end text-muted-foreground text-sm gap-2">
                                                        <CheckCircle className="h-4 w-4"/> Snoozed
                                                    </div>
                                                ) : (
                                                    <>
                                                        <Button variant="ghost" size="sm" onClick={() => setPreviewingCandidate(candidate)}><Mail className="mr-2 h-4 w-4"/> Preview</Button>
                                                        <Button variant="outline" size="sm" onClick={() => handleSnooze(candidate.invoiceId)}><Clock className="mr-2 h-4 w-4"/> Snooze</Button>
                                                        <Button 
                                                            size="sm" 
                                                            onClick={() => handleSendReminder(candidate.invoiceId, candidate.dunningLevel)}
                                                            disabled={sending[candidate.invoiceId]}
                                                        >
                                                            <Send className="mr-2 h-4 w-4"/> Send Reminder
                                                        </Button>
                                                    </>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-24 text-center">
                                            {filteredInvoiceId ? `No dunning actions available for invoice ${filteredInvoiceId}.` : 'No invoices require dunning at this time.'}
                                        </TableCell>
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


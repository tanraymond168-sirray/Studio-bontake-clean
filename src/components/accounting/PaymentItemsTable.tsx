
"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Loader2, MoreHorizontal, Download } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { bankExportTemplates } from "@/services/bank-export-templates";
import { useToast } from "@/hooks/use-toast";

type Payment = {
    id: string;
    requestor?: string;
    merchant: string;
    type: string;
    transactionDate: string;
    convertedAmount: number;
    creditsApplied?: number;
    amountDue?: number;
    currency: string;
};

interface PaymentItemsTableProps {
    payments: Payment[];
    isLoading: boolean;
    onViewDetails: (payment: Payment) => void;
    onMarkAsPaid?: (ids: string[]) => void;
    onPaymentRunCreate?: (items: Payment[]) => void;
    showCreateRunButton: boolean;
}

export const PaymentItemsTable = ({
    payments,
    isLoading,
    onViewDetails,
    onMarkAsPaid,
    onPaymentRunCreate,
    showCreateRunButton,
}: PaymentItemsTableProps) => {
    const { toast } = useToast();
    const [selectedRows, setSelectedRows] = useState<string[]>([]);
    const [isActionLoading, setIsActionLoading] = useState(false);
    
    useEffect(() => {
        setSelectedRows([]);
    }, [payments]);

    const handleSelectAll = (checked: boolean | string) => {
        if (checked) {
            setSelectedRows(payments.map(p => p.id));
        } else {
            setSelectedRows([]);
        }
    };

    const handleSelectRow = (id: string, checked: boolean) => {
        if (checked) {
            setSelectedRows(prev => [...prev, id]);
        } else {
            setSelectedRows(prev => prev.filter(rowId => rowId !== id));
        }
    };

    const onMarkAsPaidClick = async (ids: string[]) => {
        if (!onMarkAsPaid) return;
        setIsActionLoading(true);
        await onMarkAsPaid(ids);
        setIsActionLoading(false);
    }
    
     const handleExport = (templateId?: string) => {
        const dataToExport = selectedRows.length > 0 ? payments.filter(p => selectedRows.includes(p.id)) : payments;

        if (dataToExport.length === 0) {
            toast({ title: "No data to export", variant: "destructive"});
            return;
        }
        
        const template = bankExportTemplates.find(t => t.id === templateId);

        const headers = template 
            ? Object.values(template.mapping)
            : ["ID", "Requestor/Vendor", "Type", "Date", "Original Amount", "Credits Applied", "Amount Due"];
        
        const csvRows = [
            headers.join(','),
            ...dataToExport.map(p => {
                if (template) {
                     return Object.keys(template.mapping).map(sourceField => {
                        let value = (p as any)[sourceField];
                         if (sourceField === 'beneficiaryName') value = p.requestor || p.merchant;
                         if (sourceField === 'reference') value = p.id;
                         if (typeof value === 'string' && value.includes(',')) return `"${value}"`;
                        return value;
                    }).join(',');
                }
                // Fallback to default format
                return [
                    p.id,
                    `"${p.requestor || p.merchant}"`,
                    p.type,
                    p.transactionDate,
                    p.convertedAmount.toFixed(2),
                    (p.creditsApplied || 0).toFixed(2),
                    (p.amountDue || p.convertedAmount).toFixed(2)
                ].join(',');
            })
        ];
        
        const csvContent = csvRows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `payment_export_${format(new Date(), 'yyyy-MM-dd')}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

         toast({
            title: "Export Started",
            description: `Exporting ${dataToExport.length} items.`,
        });
    };

    const handleCreatePaymentRun = () => {
        if (!onPaymentRunCreate) return;
        const selectedPayments = payments.filter(p => selectedRows.includes(p.id));
        onPaymentRunCreate(selectedPayments);
    }

    return (
        <div>
            <div className="flex items-center justify-end p-4">
                 <div className="flex items-center gap-2">
                    {selectedRows.length > 0 && (
                        <>
                            {onMarkAsPaid && <Button onClick={() => onMarkAsPaidClick(selectedRows)} disabled={isActionLoading}>
                                {isActionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                                Mark {selectedRows.length} as Paid
                            </Button>}
                            {showCreateRunButton && onPaymentRunCreate && (
                                <Button variant="outline" onClick={handleCreatePaymentRun}>Create Payment Run</Button>
                            )}
                        </>
                    )}
                     <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                        <Button variant="outline">
                                <Download className="mr-2 h-4 w-4" />
                                Download CSV
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleExport()}>Standard CSV</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuLabel>Bank Export Templates</DropdownMenuLabel>
                            {bankExportTemplates.map(template => (
                                <DropdownMenuItem key={template.id} onClick={() => handleExport(template.id)}>{template.name}</DropdownMenuItem>
                            ))}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                                <Link href="/control/settings?tab=exports">Customize Templates...</Link>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                 </div>
            </div>
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead padding="checkbox">
                                <Checkbox 
                                    onCheckedChange={handleSelectAll}
                                    checked={selectedRows.length === payments.length && payments.length > 0}
                                    aria-label="Select all" 
                                />
                            </TableHead>
                            <TableHead>Requestor/Vendor</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Original Amount</TableHead>
                            <TableHead className="text-right">Credits Applied</TableHead>
                            <TableHead className="text-right">Amount Due</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 3 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell padding="checkbox"><Checkbox disabled /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                    <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                                    <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                                    <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                                    <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : payments.map((payment) => (
                            <TableRow key={payment.id}>
                                <TableCell padding="checkbox">
                                    <Checkbox 
                                        checked={selectedRows.includes(payment.id)}
                                        onCheckedChange={(checked) => handleSelectRow(payment.id, !!checked)}
                                        aria-label={`Select payment ${payment.id}`}
                                    />
                                </TableCell>
                                <TableCell>{payment.requestor || payment.merchant}</TableCell>
                                <TableCell>{payment.type}</TableCell>
                                <TableCell>{new Date(payment.transactionDate).toLocaleDateString()}</TableCell>
                                <TableCell className="text-right font-mono">${payment.convertedAmount.toFixed(2)}</TableCell>
                                <TableCell className="text-right font-mono text-blue-500">${(payment.creditsApplied || 0).toFixed(2)}</TableCell>
                                <TableCell className="text-right font-mono font-semibold">${(payment.amountDue || payment.convertedAmount).toFixed(2)}</TableCell>
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Open menu</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onClick={() => onViewDetails(payment)}>View Details</DropdownMenuItem>
                                            {onMarkAsPaid && <DropdownMenuItem onClick={() => onMarkAsPaidClick([payment.id])}>Mark as Paid</DropdownMenuItem>}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        ))}
                         {payments.length === 0 && !isLoading && (
                            <TableRow>
                                <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                                    No items in this queue.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}

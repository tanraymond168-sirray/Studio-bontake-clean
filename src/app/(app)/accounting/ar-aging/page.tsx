
"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CalendarIcon, Download, TrendingDown, TrendingUp, Hourglass, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, differenceInDays } from "date-fns";
import { getARAgingReport, ARAgingReport, type CreditNote } from "@/services/ar-aging";
import { getCustomers, Customer } from "@/services/customers";
import { useUser } from "@/contexts/user-context";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";
import { useRouter } from "next/navigation";


const SummaryCard = ({ title, value, icon: Icon, bucket }: { title: string, value: number, icon: React.ElementType, bucket?: string }) => {
    const getBucketColor = () => {
        switch(bucket) {
            case '0-30': return 'text-green-600';
            case '31-60': return 'text-yellow-600';
            case '61-90': return 'text-orange-600';
            case '>90': return 'text-red-600';
            default: return 'text-primary';
        }
    }
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className={cn("h-4 w-4 text-muted-foreground", getBucketColor())} />
            </CardHeader>
            <CardContent>
                <div className={cn("text-2xl font-bold", getBucketColor())}>
                    ${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
            </CardContent>
        </Card>
    )
};


export default function ARAgingPage() {
    const { companyId } = useUser();
    const router = useRouter();
    const { toast } = useToast();
    const [report, setReport] = React.useState<ARAgingReport | null>(null);
    const [customers, setCustomers] = React.useState<Customer[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [asOfDate, setAsOfDate] = React.useState<Date>(new Date());
    const [customerFilter, setCustomerFilter] = React.useState('all');

    const fetchReport = React.useCallback(async (date: Date) => {
        if (!companyId) return;
        setIsLoading(true);
        try {
            const [reportData, customerData] = await Promise.all([
                getARAgingReport(companyId, date),
                getCustomers(companyId),
            ]);
            setReport(reportData);
            setCustomers(customerData);
        } catch (error) {
            console.error("Failed to fetch AR Aging report:", error);
            toast({ title: "Error", description: "Could not fetch AR Aging data.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [companyId, toast]);

    React.useEffect(() => {
        fetchReport(asOfDate);
    }, [asOfDate, fetchReport]);
    
    const allInvoices = React.useMemo(() => {
        if (!report) return [];
        const invoices = Object.entries(report.buckets).flatMap(([bucketName, bucketData]) =>
            bucketData.invoices.map(inv => ({
                ...inv,
                bucket: bucketName,
                daysPastDue: differenceInDays(asOfDate, inv.dueDate ? new Date(inv.dueDate) : new Date(inv.transactionDate)),
                creditsApplied: report.appliedCredits[inv.id] || 0
            }))
        );

        if (customerFilter !== 'all') {
            return invoices.filter(inv => inv.merchant === customerFilter);
        }
        return invoices;

    }, [report, asOfDate, customerFilter]);
    
    const handleExport = async () => {
        if (!companyId || !allInvoices) return;

        const params = {
            asOfDate: format(asOfDate, "yyyy-MM-dd"),
            customerFilter: customerFilter
        };

        await addAuditLog({
            companyId,
            user: "admin@example.com",
            action: 'EXPORT_AR_AGING',
            entityType: 'Report',
            entityId: 'AR_AGING',
            details: `Exported AR Aging report with parameters: ${JSON.stringify(params)}`,
        });
        
        // Generate CSV content
        const headers = ["Customer", "Invoice No.", "Due Date", "Days Past Due", "Bucket", "Original Amount", "Credits Applied", "Amount Due"];
        const csvRows = [
            headers.join(','),
            ...allInvoices.map(invoice => [
                `"${invoice.merchant}"`,
                invoice.id,
                invoice.dueDate ? format(new Date(invoice.dueDate), "yyyy-MM-dd") : 'N/A',
                invoice.daysPastDue,
                invoice.bucket,
                invoice.convertedAmount.toFixed(2),
                (invoice.creditsApplied || 0).toFixed(2),
                invoice.amountDue?.toFixed(2) || '0.00'
            ].join(','))
        ];
        
        const csvContent = csvRows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `ar_aging_report_${format(new Date(), 'yyyy-MM-dd')}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast({
            title: "Export Started",
            description: "Your AR Aging report is being generated and will download shortly."
        });
    }

    const handleRowClick = (invoiceId: string) => {
        router.push(`/expenses/transactions?search=${invoiceId}`);
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Accounts Receivable Aging</h1>
                    <p className="text-muted-foreground">An overview of unpaid customer invoices.</p>
                </div>
                 <div className="flex items-center gap-2">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className={cn("w-[280px] justify-start text-left font-normal")}>
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                As of: {asOfDate ? format(asOfDate, "PPP") : <span>Pick a date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <Calendar mode="single" selected={asOfDate} onSelect={(date) => date && setAsOfDate(date)} initialFocus />
                        </PopoverContent>
                    </Popover>
                     <Select value={customerFilter} onValueChange={setCustomerFilter}>
                        <SelectTrigger className="w-[200px]">
                            <SelectValue placeholder="Filter by customer" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Customers</SelectItem>
                            {customers.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Button variant="outline" onClick={handleExport}><Download className="mr-2 h-4 w-4" /> Export CSV</Button>
                </div>
            </div>

            {isLoading ? (
                 <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                    {Array.from({length: 5}).map((_, i) => <Skeleton key={i} className="h-24" />)}
                </div>
            ) : report && (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                    <SummaryCard title="Total Amount Due" value={report.totalDue} icon={TrendingUp} />
                    <SummaryCard title="0-30 Days" value={report.buckets['0-30'].total} icon={Hourglass} bucket="0-30"/>
                    <SummaryCard title="31-60 Days" value={report.buckets['31-60'].total} icon={Hourglass} bucket="31-60"/>
                    <SummaryCard title="61-90 Days" value={report.buckets['61-90'].total} icon={AlertCircle} bucket="61-90"/>
                    <SummaryCard title=">90 Days" value={report.buckets['>90'].total} icon={AlertCircle} bucket=">90"/>
                </div>
            )}
            
            <Card>
                <CardHeader>
                    <CardTitle>Aging Details</CardTitle>
                    <CardDescription>A detailed list of all outstanding invoices.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Customer</TableHead>
                                    <TableHead>Invoice No.</TableHead>
                                    <TableHead>Due Date</TableHead>
                                    <TableHead>Days Past Due</TableHead>
                                    <TableHead>Bucket</TableHead>
                                    <TableHead className="text-right">Credits Applied</TableHead>
                                    <TableHead className="text-right">Amount Due</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                     Array.from({length: 5}).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell colSpan={7}><Skeleton className="h-5 w-full" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : allInvoices.length > 0 ? (
                                    allInvoices.map((invoice) => (
                                        <TableRow key={invoice.id} onClick={() => handleRowClick(invoice.id)} className="cursor-pointer">
                                            <TableCell className="font-medium">{invoice.merchant}</TableCell>
                                            <TableCell>{invoice.id}</TableCell>
                                            <TableCell>{invoice.dueDate ? format(new Date(invoice.dueDate), "PPP") : 'N/A'}</TableCell>
                                            <TableCell>{invoice.daysPastDue}</TableCell>
                                            <TableCell>{invoice.bucket}</TableCell>
                                            <TableCell className="text-right font-mono">${(invoice.creditsApplied || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                                            <TableCell className="text-right font-mono">${invoice.amountDue?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-24 text-center">
                                            No outstanding invoices for the selected filters.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

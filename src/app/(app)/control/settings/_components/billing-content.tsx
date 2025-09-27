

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
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Banknote, Users, FileText, ArrowRight, DollarSign, WalletCards, Briefcase, Info, Printer, FileClock } from "lucide-react";
import { cn } from "@/lib/utils";
import { allModules, useModules } from "@/contexts/module-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Logo } from "@/components/icons/logo";
import Link from "next/link";


type Invoice = {
    period: string;
    issueDate: string;
    dueDate: string;
    status: 'Paid' | 'Pending';
    paymentDate?: string;
    amount: number;
    details: {
        baseFee: number;
        activeModules: number;
        userFee: number;
        userCount: number;
        transactionFee: number;
        transactionCount: number;
    }
}

const billingHistory: Invoice[] = [
  {
    period: 'April 2025',
    issueDate: '2025-05-01',
    dueDate: '2025-05-30',
    status: 'Paid',
    paymentDate: '2025-05-15',
    amount: 650.00,
    details: {
        baseFee: 400,
        activeModules: 2,
        userFee: 25,
        userCount: 5,
        transactionFee: 225,
        transactionCount: 450,
    }
  },
  {
    period: 'May 2025',
    issueDate: '2025-06-01',
    dueDate: '2025-06-30',
    status: 'Pending',
    amount: 855.00,
    details: {
        baseFee: 600,
        activeModules: 3,
        userFee: 30,
        userCount: 6,
        transactionFee: 225,
        transactionCount: 450,
    }
  },
];


const InvoiceDetailsDialog = ({ isOpen, onOpenChange, invoice }: { isOpen: boolean, onOpenChange: (open: boolean) => void, invoice: Invoice | null }) => {
    if (!invoice) return null;

    const handlePrint = () => {
        window.print();
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl">
                 <DialogHeader>
                    <DialogTitle>Invoice Details</DialogTitle>
                    <DialogDescription>
                        Viewing invoice for billing period: {invoice.period}
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-6 printable-content">
                     <div className="flex justify-between items-start">
                        <div>
                            <div className="flex items-center gap-2">
                                <Logo className="size-8 text-primary" />
                                <h2 className="text-xl font-semibold">Bontake Inc.</h2>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                36 Carpenter Street, #02-01<br />
                                Singapore 059915
                            </p>
                        </div>
                        <div className="text-right">
                             <h1 className="text-2xl font-bold">INVOICE</h1>
                             <Badge variant={invoice.status === 'Paid' ? 'secondary' : 'default'} className={cn('mt-1', invoice.status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800')}>
                                {invoice.status}
                            </Badge>
                        </div>
                    </div>
                    <Separator />
                     <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <p className="text-muted-foreground">Billed To</p>
                            <p className="font-medium">Your Company Inc.</p>
                            <p>123 Innovation Drive</p>
                            <p>San Francisco, CA 94105</p>
                        </div>
                        <div className="text-right">
                            <p><span className="text-muted-foreground">Issue Date:</span> {invoice.issueDate}</p>
                            <p><span className="text-muted-foreground">Due Date:</span> {invoice.dueDate}</p>
                        </div>
                    </div>
                     <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Description</TableHead>
                                    <TableHead className="text-center">Quantity</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow>
                                    <TableCell>Base Fee ({invoice.details.activeModules} modules)</TableCell>
                                    <TableCell className="text-center">-</TableCell>
                                    <TableCell className="text-right">${invoice.details.baseFee.toFixed(2)}</TableCell>
                                </TableRow>
                                 <TableRow>
                                    <TableCell>Users</TableCell>
                                    <TableCell className="text-center">{invoice.details.userCount}</TableCell>
                                    <TableCell className="text-right">${invoice.details.userFee.toFixed(2)}</TableCell>
                                </TableRow>
                                 <TableRow>
                                    <TableCell>Transactions</TableCell>
                                    <TableCell className="text-center">{invoice.details.transactionCount}</TableCell>
                                    <TableCell className="text-right">${invoice.details.transactionFee.toFixed(2)}</TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                     </div>
                     <div className="flex justify-end">
                        <div className="w-full max-w-xs space-y-2">
                             <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span>${invoice.amount.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Taxes</span>
                                <span>$0.00</span>
                            </div>
                            <Separator/>
                            <div className="flex justify-between font-bold text-lg">
                                <span>Total Due</span>
                                <span>${invoice.amount.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                </div>
                 <div className="flex justify-end">
                    <Button onClick={handlePrint} variant="outline">
                        <Printer className="mr-2 h-4 w-4" /> Print
                    </Button>
                </div>
                 <style jsx global>{`
                    @media print {
                        body * {
                            visibility: hidden;
                        }
                        .printable-content, .printable-content * {
                            visibility: visible;
                        }
                        .printable-content {
                            position: absolute;
                            left: 0;
                            top: 0;
                            width: 100%;
                        }
                    }
                `}</style>
            </DialogContent>
        </Dialog>
    )
}


export const BillingContent = () => {
    const { enabledModules, toggleModule } = useModules();
    const [isInvoiceOpen, setIsInvoiceOpen] = React.useState(false);
    const [selectedInvoice, setSelectedInvoice] = React.useState<Invoice | null>(null);

    const activeModuleCount = Object.values(enabledModules).filter(Boolean).length;
    const baseFee = activeModuleCount * 200;
    const userFee = 30;
    const transactionFee = 625;
    const estimatedTotal = baseFee + userFee + transactionFee;
    
    const handleViewDetails = (invoice: Invoice) => {
        setSelectedInvoice(invoice);
        setIsInvoiceOpen(true);
    };


    return (
        <div className="space-y-6">
            <InvoiceDetailsDialog 
                isOpen={isInvoiceOpen}
                onOpenChange={setIsInvoiceOpen}
                invoice={selectedInvoice}
            />
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Billing & Subscription</h1>
                <p className="text-muted-foreground">Manage your plan, modules, and view your billing history.</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-2 space-y-8">
                    <Card>
                        <CardHeader>
                            <CardTitle>Manage Subscription</CardTitle>
                            <CardDescription>Toggle modules to customize your plan. Changes will apply from the next billing cycle.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {allModules.map((module) => (
                                    <div key={module.id} className="flex items-start justify-between rounded-lg border p-4">
                                        <div className="flex items-start gap-4">
                                            <div className="p-2 bg-muted rounded-md border mt-1">
                                                <module.icon className="h-6 w-6 text-primary" />
                                            </div>
                                            <div>
                                                <h3 className="font-semibold">{module.name}</h3>
                                                <p className="text-sm text-muted-foreground">{module.description}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Label htmlFor={`module-switch-${module.id}`}>{enabledModules[module.id] ? 'Active' : 'Inactive'}</Label>
                                            <Switch 
                                                id={`module-switch-${module.id}`} 
                                                checked={enabledModules[module.id]}
                                                onCheckedChange={(checked) => toggleModule(module.id, checked)}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                             <Alert className="mt-6">
                                <Info className="h-4 w-4" />
                                <AlertTitle>Need more control?</AlertTitle>
                                <AlertDescription>
                                    Explore granular permissions for each role under <a href="/control/settings?tab=roles" className="font-semibold underline">Roles & Permissions</a> to fine-tune user access within each module.
                                </AlertDescription>
                            </Alert>
                        </CardContent>
                    </Card>

                     <Card>
                        <CardHeader>
                            <CardTitle>Billing History</CardTitle>
                            <CardDescription>A list of all your past and present invoices.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Billing Period</TableHead>
                                            <TableHead>Issue Date</TableHead>
                                            <TableHead>Due Date</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Payment Date</TableHead>
                                            <TableHead className="text-right">Amount</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {billingHistory.map((invoice) => (
                                            <TableRow key={invoice.period}>
                                                <TableCell className="font-medium">{invoice.period}</TableCell>
                                                <TableCell>{invoice.issueDate}</TableCell>
                                                <TableCell>{invoice.dueDate}</TableCell>
                                                <TableCell>
                                                    <Badge variant={invoice.status === 'Paid' ? 'secondary' : 'default'} className={cn(invoice.status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800')}>
                                                        {invoice.status}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>{invoice.paymentDate || 'N/A'}</TableCell>
                                                <TableCell className="text-right font-mono">${invoice.amount.toFixed(2)}</TableCell>
                                                <TableCell className="text-right">
                                                    {invoice.status === 'Paid' ? (
                                                        <Button variant="link" size="sm" onClick={() => handleViewDetails(invoice)}>View Details</Button>
                                                    ) : (
                                                        <div className="flex items-center justify-end gap-2">
                                                            <Button variant="link" size="sm" onClick={() => handleViewDetails(invoice)}>View Details</Button>
                                                            <Button variant="outline" size="sm">Pay Now</Button>
                                                        </div>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="lg:col-span-1 space-y-4 sticky top-6">
                     <Card>
                        <CardHeader>
                            <CardTitle>Plan Summary</CardTitle>
                            <CardDescription>Your estimated monthly bill.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="flex items-center gap-2 text-muted-foreground"><WalletCards className="h-4 w-4" /> Base Fee ({activeModuleCount} Modules)</span>
                                    <span>${baseFee.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="flex items-center gap-2 text-muted-foreground"><Users className="h-4 w-4" /> Users (6 users @ $5/user)</span>
                                    <span>${userFee.toFixed(2)}</span>
                                </div>
                                 <div className="flex justify-between">
                                    <span className="flex items-center gap-2 text-muted-foreground"><FileText className="h-4 w-4" /> Transactions (~1250)</span>
                                    <span>${transactionFee.toFixed(2)}</span>
                                </div>
                            </div>
                            <Separator />
                            <div className="flex justify-between items-center">
                                <span className="text-lg font-semibold">Estimated Total</span>
                                <span className="text-2xl font-bold">${estimatedTotal.toFixed(2)}</span>
                            </div>
                             <p className="text-xs text-muted-foreground">This is an estimate. Your final bill may vary based on actual usage.</p>
                             <Button className="w-full">Change Plan</Button>
                             <Button variant="outline" className="w-full">Cancel Subscription</Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
             <Card>
                <CardHeader className="flex-row items-center gap-4">
                    <FileClock className="h-6 w-6 text-primary"/>
                    <div>
                        <CardTitle className="text-lg">Audit Trail</CardTitle>
                        <CardDescription>All changes to your Billing & Subscription are recorded.</CardDescription>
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
};


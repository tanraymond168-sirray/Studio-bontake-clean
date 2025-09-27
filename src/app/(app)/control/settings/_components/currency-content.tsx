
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
    DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { DollarSign, MoreHorizontal, PlusCircle, Save, CheckCircle, FileClock, ArrowRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { applyFxRateToTransactions } from "@/services/reimbursement";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";


type FxRate = {
    id: string;
    month: string;
    currency: string;
    rate: number;
    status: 'Applied' | 'Not Applied';
    lastModifiedBy?: string;
    lastModifiedDate?: string;
};

const initialFxRates: FxRate[] = [
  { id: 'fx-001', month: 'August 2024', currency: 'USD', rate: 0.74, status: 'Applied', lastModifiedBy: 'admin', lastModifiedDate: '2024-07-29' },
  { id: 'fx-002', month: 'August 2024', currency: 'EUR', rate: 0.67, status: 'Applied', lastModifiedBy: 'system', lastModifiedDate: '2024-07-20' },
  { id: 'fx-003', month: 'August 2024', currency: 'GBP', rate: 0.58, status: 'Not Applied', lastModifiedBy: 'alice', lastModifiedDate: '2024-07-28' },
];

const allCurrencies = [
    { value: "USD", label: "USD - United States Dollar" }, { value: "EUR", label: "EUR - Euro" }, { value: "GBP", label: "GBP - British Pound" }, { value: "JPY", label: "JPY - Japanese Yen" }, { value: "SGD", label: "SGD - Singapore Dollar" }, { value: "CNY", label: "CNY - Chinese Yuan" }, { value: "HKD", label: "HKD - Hong Kong Dollar" }, { value: "KRW", label: "KRW - South Korean Won" }, { value: "INR", label: "INR - Indian Rupee" }, { value: "AUD", label: "AUD - Australian Dollar" }, { value: "CAD", label: "CAD - Canadian Dollar" }, { value: "CHF", label: "CHF - Swiss Franc" }, { value: "MYR", label: "MYR - Malaysian Ringgit" }, { value: "THB", label: "THB - Thai Baht" }, { value: "PHP", label: "PHP - Philippine Peso" }, { value: "VND", label: "VND - Vietnamese Dong" }
];

const monthOptions = [
    "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"
];
const yearOptions = () => {
    const currentYear = new Date().getFullYear();
    return [currentYear - 1, currentYear, currentYear + 1, currentYear + 2].map(String);
};


const NewRateDialog = ({ onSave }: { onSave: (newRate: Omit<FxRate, 'id' | 'status'>) => void }) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [selectedMonth, setSelectedMonth] = React.useState('');
    const [selectedYear, setSelectedYear] = React.useState('');
    const [currency, setCurrency] = React.useState('');
    const [rate, setRate] = React.useState(0);

    const handleSave = () => {
        const month = `${selectedMonth} ${selectedYear}`;
        if (selectedMonth && selectedYear && currency && rate > 0) {
            onSave({ month, currency, rate });
            setIsOpen(false);
            setSelectedMonth('');
            setSelectedYear('');
            setCurrency('');
            setRate(0);
        }
    }
    
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button><PlusCircle className="mr-2 h-4 w-4"/> Add Rate</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add New FX Rate</DialogTitle>
                    <DialogDescription>
                        Set a fixed exchange rate for a specific month.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                         <div className="grid gap-2">
                            <Label htmlFor="month">Month</Label>
                            <Select onValueChange={setSelectedMonth} value={selectedMonth}>
                                <SelectTrigger id="month"><SelectValue placeholder="Select month" /></SelectTrigger>
                                <SelectContent>
                                    {monthOptions.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="year">Year</Label>
                             <Select onValueChange={setSelectedYear} value={selectedYear}>
                                <SelectTrigger id="year"><SelectValue placeholder="Select year" /></SelectTrigger>
                                <SelectContent>
                                    {yearOptions().map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="currency">Currency</Label>
                            <Select onValueChange={setCurrency} value={currency}>
                                <SelectTrigger id="currency"><SelectValue placeholder="Select currency" /></SelectTrigger>
                                <SelectContent>
                                    {allCurrencies.map(c => <SelectItem key={c.value} value={c.value}>{c.label.split(' - ')[0]}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="rate">Rate</Label>
                            <Input id="rate" type="number" value={rate} onChange={(e) => setRate(parseFloat(e.target.value) || 0)} />
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Add Rate</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export const CurrencyContent = () => {
    const { toast } = useToast();
    const [baseCurrency, setBaseCurrency] = React.useState("SGD");
    const [fxRates, setFxRates] = React.useState<FxRate[]>(initialFxRates);

    const handleSaveChanges = async () => {
        await addAuditLog({
            user: "admin@example.com",
            action: "UPDATE",
            entityType: "Currency",
            entityId: "BaseCurrency",
            details: `Updated base currency to ${baseCurrency}`,
        });
        toast({
            title: "Settings Saved",
            description: "Your currency settings have been updated.",
        });
    }

    const handleAddRate = async (newRateData: Omit<FxRate, 'id' | 'status'>) => {
        const newRate: FxRate = {
            ...newRateData,
            id: `fx-${Date.now()}`,
            status: 'Not Applied',
            lastModifiedBy: 'admin',
            lastModifiedDate: new Date().toISOString().split('T')[0],
        };
        setFxRates(prev => [...prev, newRate]);
         await addAuditLog({
            user: "admin@example.com",
            action: "CREATE",
            entityType: "Currency",
            entityId: newRate.id,
            details: `Created new FX rate for ${newRate.currency} for ${newRate.month} at a rate of 1 ${baseCurrency} = ${newRate.rate} ${newRate.currency}`,
        });
        toast({
            title: "Rate Added",
            description: "A new FX rate row has been added. Save and apply it.",
        });
    }
    
    const handleDeleteRate = async (id: string) => {
        const rateToDelete = fxRates.find(rate => rate.id === id);
        if (!rateToDelete) return;

        setFxRates(prev => prev.filter(rate => rate.id !== id));
        await addAuditLog({
            user: "admin@example.com",
            action: "DELETE",
            entityType: "Currency",
            entityId: id,
            details: `Deleted FX rate for ${rateToDelete.currency} for month ${rateToDelete.month}`,
        });
        toast({
            title: "Rate Deleted",
            description: "The FX rate has been removed.",
        });
    }

    const handleRateChange = (id: string, newRate: number) => {
        setFxRates(prev => prev.map(rate => rate.id === id ? {...rate, rate: newRate} : rate));
    }

    const handleSaveRate = async (id: string) => {
        const rateToSave = fxRates.find(rate => rate.id === id);
        if (!rateToSave) return;
        
        setFxRates(prev => prev.map(rate => 
            rate.id === id 
            ? { ...rate, lastModifiedBy: 'admin', lastModifiedDate: new Date().toISOString().split('T')[0] } 
            : rate
        ));

        await addAuditLog({
            user: "admin@example.com",
            action: "UPDATE",
            entityType: "Currency",
            entityId: id,
            details: `Updated FX rate for ${rateToSave.currency} for ${rateToSave.month} to 1 ${baseCurrency} = ${rateToSave.rate} ${rateToSave.currency}`,
        });
         toast({
            title: "Rate Saved",
            description: "The exchange rate has been saved. You can now apply it.",
        });
    }

    const handleApplyRate = async (id: string) => {
        const rateToApply = fxRates.find(rate => rate.id === id);
        if (!rateToApply) return;
        
        try {
            await applyFxRateToTransactions(rateToApply.currency, rateToApply.rate);
            setFxRates(prev => prev.map(rate => rate.id === id ? {...rate, status: 'Applied'} : rate));
            await addAuditLog({
                user: "admin@example.com",
                action: "APPLY",
                entityType: "Currency",
                entityId: id,
                details: `Applied FX rate for ${rateToApply.currency} for ${rateToApply.month} to all transactions. Rate: 1 ${baseCurrency} = ${rateToApply.rate} ${rateToApply.currency}`,
            });
            toast({
                title: "Rate Applied",
                description: `The FX rate has been applied to all relevant transactions for the month.`,
            });
        } catch (error) {
            console.error("Failed to apply FX rate:", error);
            toast({
                title: "Error",
                description: "Could not apply the FX rate.",
                variant: "destructive"
            });
        }
    }


    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex items-start gap-4">
                        <div className="p-2 bg-background rounded-md border mt-1">
                            <DollarSign className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                            <CardTitle>Base Currency</CardTitle>
                            <CardDescription>This is the primary currency for your financial reporting. All foreign currency transactions will be converted to this currency.</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="max-w-sm space-y-4">
                        <Select value={baseCurrency} onValueChange={setBaseCurrency}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {allCurrencies.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Button onClick={handleSaveChanges}>Save Changes</Button>
                    </div>
                </CardContent>
            </Card>

             <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div>
                            <CardTitle>Monthly FX Rates</CardTitle>
                            <CardDescription>
                                Optionally set fixed exchange rates for specific months. This rate will apply to all transaction types (reimbursements, bills, corporate cards).
                                If not set, live rates will be used by default.
                            </CardDescription>
                        </div>
                         <NewRateDialog onSave={handleAddRate} />
                    </div>
                </CardHeader>
                <CardContent>
                     <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Month</TableHead>
                                    <TableHead>Foreign Currency</TableHead>
                                    <TableHead>Exchange Rate</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {fxRates.map((rate) => (
                                    <TableRow key={rate.id}>
                                        <TableCell>
                                            <p className="font-medium">{rate.month}</p>
                                            {rate.lastModifiedBy && (
                                                <p className="text-xs text-muted-foreground/80 mt-1">
                                                    Modified by {rate.lastModifiedBy} on {rate.lastModifiedDate}
                                                </p>
                                            )}
                                        </TableCell>
                                        <TableCell>{rate.currency}</TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-sm text-muted-foreground whitespace-nowrap">1 {baseCurrency} =</span>
                                                <Input 
                                                    type="number" 
                                                    value={rate.rate}
                                                    onChange={(e) => handleRateChange(rate.id, parseFloat(e.target.value))}
                                                    className="w-24 h-8"
                                                    disabled={rate.status === 'Applied'}
                                                />
                                                <span className="font-mono text-sm text-muted-foreground">{rate.currency}</span>
                                            </div>
                                        </TableCell>
                                         <TableCell>
                                            <Badge variant="outline" className={cn(
                                                "border-none", 
                                                rate.status === 'Applied' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                                            )}>
                                                {rate.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right space-x-2">
                                            {rate.status !== 'Applied' && (
                                                <>
                                                    <Button variant="outline" size="sm" onClick={() => handleSaveRate(rate.id)}>
                                                        <Save className="mr-2 h-4 w-4" /> Save
                                                    </Button>
                                                    <Button variant="default" size="sm" onClick={() => handleApplyRate(rate.id)}>
                                                        <CheckCircle className="mr-2 h-4 w-4" /> Apply
                                                    </Button>
                                                </>
                                            )}
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDeleteRate(rate.id)}>Delete</DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex-row items-center gap-4">
                    <FileClock className="h-6 w-6 text-primary"/>
                    <div>
                        <CardTitle className="text-lg">Audit Trail</CardTitle>
                        <CardDescription>All changes to Currency Settings are recorded.</CardDescription>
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
}

    

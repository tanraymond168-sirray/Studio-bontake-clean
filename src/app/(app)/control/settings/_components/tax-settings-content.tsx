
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
import { MoreHorizontal, Download, Upload, PlusCircle, FileClock, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { format } from "date-fns";


const initialTaxRates = [
  { id: 'tax-001', name: 'GST', rate: '7%', type: 'Sales Tax', isDefault: true, lastModifiedBy: 'admin', lastModifiedDate: '2024-07-28' },
  { id: 'tax-002', name: 'VAT', rate: '20%', type: 'Value Added Tax', isDefault: false, lastModifiedBy: 'system', lastModifiedDate: '2024-07-20' },
  { id: 'tax-003', name: 'No Tax', rate: '0%', type: 'Exempt', isDefault: false, lastModifiedBy: 'alice', lastModifiedDate: '2024-07-22' },
];

type TaxRate = typeof initialTaxRates[0];

const TaxRateDialog = ({ onSave, children, taxRate }: { onSave: (data: TaxRate) => void, children: React.ReactNode, taxRate: TaxRate }) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [name, setName] = React.useState('');
    const [rate, setRate] = React.useState('');
    const [type, setType] = React.useState('');

    React.useEffect(() => {
        if (taxRate) {
            setName(taxRate.name);
            setRate(taxRate.rate);
            setType(taxRate.type);
        }
    }, [taxRate])

    const handleSave = () => {
        if (name && rate && type) {
            onSave({ 
                ...taxRate,
                name, 
                rate, 
                type, 
                lastModifiedBy: 'admin', 
                lastModifiedDate: new Date().toISOString().split('T')[0] 
            });
            setIsOpen(false);
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Edit Tax Rate</DialogTitle>
                    <DialogDescription>
                        Update the details for this tax rate.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="name">Tax Name</Label>
                        <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Service Tax" />
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="rate">Rate (%)</Label>
                            <Input id="rate" value={rate} onChange={e => setRate(e.target.value)} placeholder="e.g., 10%" />
                        </div>
                        <div className="grid gap-2">
                             <Label htmlFor="type">Tax Type</Label>
                            <Input id="type" value={type} onChange={e => setType(e.target.value)} placeholder="e.g., Goods & Services Tax" />
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const NewTaxRateDialog = ({ onSave, children }: { onSave: (data: Omit<TaxRate, 'id' | 'isDefault'>) => void, children: React.ReactNode }) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [name, setName] = React.useState('');
    const [rate, setRate] = React.useState('');
    const [type, setType] = React.useState('');

    const handleSave = () => {
        if (name && rate && type) {
            onSave({ 
                name, 
                rate, 
                type,
                lastModifiedBy: 'admin',
                lastModifiedDate: new Date().toISOString().split('T')[0]
            });
            setIsOpen(false);
            setName('');
            setRate('');
            setType('');
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Create Tax Rate</DialogTitle>
                    <DialogDescription>
                        Add a new tax rate to your system.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="new-name">Tax Name</Label>
                        <Input id="new-name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Service Tax" />
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="new-rate">Rate (%)</Label>
                            <Input id="new-rate" value={rate} onChange={e => setRate(e.target.value)} placeholder="e.g., 10%" />
                        </div>
                        <div className="grid gap-2">
                             <Label htmlFor="new-type">Tax Type</Label>
                            <Input id="new-type" value={type} onChange={e => setType(e.target.value)} placeholder="e.g., Goods & Services Tax" />
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Create Rate</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}


export const TaxSettingsContent = () => {
    const { toast } = useToast();
    const [taxRates, setTaxRates] = React.useState(initialTaxRates);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleSaveRate = async (rateData: TaxRate) => {
        setTaxRates(prev => prev.map(r => r.id === rateData.id ? rateData : r));
        await addAuditLog({
            user: "admin@example.com",
            action: "UPDATE",
            entityType: "Tax Rate",
            entityId: rateData.id,
            details: `Updated tax rate: "${rateData.name}" to ${rateData.rate}`,
        });
        toast({ title: "Tax Rate Updated", description: `The "${rateData.name}" rate has been updated.` });
    }
    
    const handleAddRate = async (rateData: Omit<TaxRate, 'id' | 'isDefault'>) => {
         const newRate: TaxRate = {
            ...rateData,
            id: `tax-${Date.now()}`,
            isDefault: false,
        };
        setTaxRates(prev => [...prev, newRate]);
        await addAuditLog({
            user: "admin@example.com",
            action: "CREATE",
            entityType: "Tax Rate",
            entityId: newRate.id,
            details: `Created new tax rate: "${newRate.name}" at ${newRate.rate}`,
        });
        toast({ title: "Tax Rate Created", description: `New rate "${newRate.name}" has been added.` });
    }

    const handleDeleteRate = async (id: string) => {
        const rateToDelete = taxRates.find(rate => rate.id === id);
        if (!rateToDelete) return;
        setTaxRates(prev => prev.filter(rate => rate.id !== id));
        await addAuditLog({
            user: "admin@example.com",
            action: "DELETE",
            entityType: "Tax Rate",
            entityId: id,
            details: `Deleted tax rate: "${rateToDelete.name}" (${rateToDelete.rate})`,
        });
        toast({ title: "Tax Rate Deleted", description: "The tax rate has been removed." });
    }

    const handleSetDefault = async (id: string) => {
        const rateToSet = taxRates.find(rate => rate.id === id);
        if (!rateToSet) return;
        setTaxRates(prev => prev.map(rate => ({...rate, isDefault: rate.id === id})));
        await addAuditLog({
            user: "admin@example.com",
            action: "UPDATE",
            entityType: "Tax Rate",
            entityId: id,
            details: `Set "${rateToSet.name}" as default tax rate.`,
        });
        toast({ title: "Default Rate Set", description: `"${rateToSet.name}" is now the default tax rate.` });
    }
    
    const handleDownloadCSV = () => {
        const headers = ['name', 'rate', 'type'];
        const csvContent = [
            headers.join(','),
            ...initialTaxRates.map(row => headers.map(header => row[header as keyof TaxRate]).join(','))
        ].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', 'tax_rates_template.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (e) => {
            const text = e.target?.result as string;
            const rows = text.split('\n').slice(1); // skip header
            const newRates: TaxRate[] = rows.map((rowStr, index) => {
                const [name, rate, type] = rowStr.split(',');
                return { 
                    id: `imported-${Date.now()}-${index}`, 
                    name, 
                    rate, 
                    type,
                    isDefault: false,
                    lastModifiedBy: 'admin',
                    lastModifiedDate: new Date().toISOString().split('T')[0],
                };
            }).filter(a => a.name && a.rate && a.type); // basic validation
            setTaxRates(prev => [...prev, ...newRates]);
             await addAuditLog({
                user: "admin@example.com",
                action: "CREATE",
                entityType: "Tax Rate",
                entityId: "batch_import",
                details: `Imported ${newRates.length} new tax rates from CSV.`,
            });
            toast({ title: "Import Successful", description: `${newRates.length} tax rates have been imported.`});
        };
        reader.readAsText(file);
         if(event.target) {
            event.target.value = "";
        }
    };


    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div>
                            <CardTitle>Tax Settings</CardTitle>
                            <CardDescription>Manage your company's tax rates.</CardDescription>
                        </div>
                         <div className="flex items-center gap-2">
                            <Button variant="outline" onClick={handleDownloadCSV}><Download className="mr-2 h-4 w-4"/> Download Template</Button>
                            <Button variant="outline" onClick={handleImportClick}><Upload className="mr-2 h-4 w-4"/> Import CSV</Button>
                            <input type="file" ref={fileInputRef} className="hidden" accept=".csv" onChange={handleFileImport} />
                            <NewTaxRateDialog onSave={handleAddRate}>
                                <Button><PlusCircle className="mr-2 h-4 w-4"/> New Tax Rate</Button>
                            </NewTaxRateDialog>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div>
                        <h3 className="text-lg font-semibold">All Tax Rates</h3>
                        <p className="text-sm text-muted-foreground">The single source of truth for all tax rates in your system.</p>
                    </div>
                     <div className="rounded-md border mt-4">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Rate</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {taxRates.map((tax) => (
                                    <TableRow key={tax.id}>
                                        <TableCell>
                                            <div className="font-medium flex items-center gap-2">
                                                {tax.name}
                                                {tax.isDefault && <Badge variant="secondary">Default</Badge>}
                                            </div>
                                             {tax.lastModifiedBy && (
                                                <p className="text-xs text-muted-foreground/80 mt-1">
                                                    Modified by {tax.lastModifiedBy} on {format(new Date(tax.lastModifiedDate), 'PPP')}
                                                </p>
                                            )}
                                        </TableCell>
                                        <TableCell>{tax.rate}</TableCell>
                                        <TableCell>{tax.type}</TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                     <TaxRateDialog onSave={handleSaveRate} taxRate={tax}>
                                                         <DropdownMenuItem onSelect={(e) => e.preventDefault()}>Edit</DropdownMenuItem>
                                                     </TaxRateDialog>
                                                    {!tax.isDefault && <DropdownMenuItem onClick={() => handleSetDefault(tax.id)}>Set as Default</DropdownMenuItem>}
                                                    <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDeleteRate(tax.id)}>Delete</DropdownMenuItem>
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
                        <CardDescription>All changes to Tax Settings are recorded.</CardDescription>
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

    
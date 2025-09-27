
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
import { MoreHorizontal, PlusCircle, FileText, FileClock, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";

const mockSourceFields = [
    { id: 'id', name: 'Transaction ID' },
    { id: 'transactionDate', name: 'Transaction Date' },
    { id: 'amount', name: 'Amount' },
    { id: 'merchant', name: 'Merchant' },
    { id: 'requestor', name: 'Requestor' },
    { id: 'category', name: 'Category' },
    { id: 'description', name: 'Description' },
    { id: 'status', name: 'Status' },
    { id: 'type', name: 'Type' },
    { id: 'currency', name: 'Currency' },
    { id: 'budget', name: 'Budget' },
    { id: 'invoiceNumber', name: 'Invoice Number' },
    { id: 'dueDate', name: 'Due Date' },
    { id: 'poNumber', name: 'PO Number' },
    { id: 'tax', name: 'Tax' },
];

const initialBankTemplates = [
    { id: 'bt-001', name: 'DBS Bank GIRO Payout', mappings: { transactionDate: 'payment_date', amount: 'payment_amount', merchant: 'recipient_name' }, lastModifiedBy: 'admin', lastModifiedDate: '2024-07-28' },
];

const initialAccountingTemplates = [
    { id: 'at-001', name: 'Xero Bill Export', mappings: { id: 'InvoiceID', transactionDate: 'Date', amount: 'Total', merchant: 'ContactName' }, lastModifiedBy: 'system', lastModifiedDate: '2024-07-20' },
];

type Mapping = Record<string, string>;

type Template = {
    id: string;
    name: string;
    mappings: Mapping;
    lastModifiedBy?: string;
    lastModifiedDate?: string;
};

const EditTemplateDialog = ({ template, isOpen, onOpenChange, onSave }: { template: Template | null, isOpen: boolean, onOpenChange: (open: boolean) => void, onSave: (templateId: string, newMappings: Mapping) => void }) => {
    const [currentMappings, setCurrentMappings] = React.useState<Mapping>({});

    React.useEffect(() => {
        if (template) {
            setCurrentMappings(template.mappings);
        }
    }, [template]);

    if (!template) return null;

    const handleMappingChange = (sourceFieldId: string, value: string) => {
        setCurrentMappings(prev => ({ ...prev, [sourceFieldId]: value }));
    };

    const handleSaveChanges = () => {
        onSave(template.id, currentMappings);
        onOpenChange(false);
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Edit Template: {template.name}</DialogTitle>
                    <DialogDescription>Map your source fields to the desired destination headers in your CSV export.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto pr-4">
                    <div className="grid grid-cols-2 gap-x-8 gap-y-4 items-center">
                        <Label className="font-semibold text-muted-foreground">Source Field (from BizVan)</Label>
                        <Label className="font-semibold text-muted-foreground">Destination Header (in CSV)</Label>
                       
                        {mockSourceFields.map(field => (
                             <React.Fragment key={field.id}>
                                <div>
                                    <Label htmlFor={field.id}>{field.name}</Label>
                                </div>
                                <div>
                                    <Input 
                                        id={field.id} 
                                        value={currentMappings[field.id] || ''} 
                                        onChange={(e) => handleMappingChange(field.id, e.target.value)}
                                        placeholder="Enter CSV header name"
                                    />
                                </div>
                            </React.Fragment>
                        ))}
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSaveChanges}>Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export const ExportTemplatesContent = () => {
    const [bankTemplates, setBankTemplates] = React.useState<Template[]>(initialBankTemplates);
    const [accountingTemplates, setAccountingTemplates] = React.useState<Template[]>(initialAccountingTemplates);
    const { toast } = useToast();

    const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);
    const [selectedTemplate, setSelectedTemplate] = React.useState<Template | null>(null);

    const bankFileInputRef = React.useRef<HTMLInputElement>(null);
    const accountingFileInputRef = React.useRef<HTMLInputElement>(null);

    const getMappedFieldsCount = (mappings: Mapping) => {
        return Object.values(mappings).filter(Boolean).length;
    };

    const handleNewTemplate = (type: 'bank' | 'accounting') => {
        if (type === 'bank') {
            bankFileInputRef.current?.click();
        } else {
            accountingFileInputRef.current?.click();
        }
    }

    const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>, type: 'bank' | 'accounting') => {
        const file = event.target.files?.[0];
        if (!file) return;

        const newTemplate: Template = {
            id: `${type}-${Date.now()}`,
            name: file.name.replace(/\.csv$/i, ''),
            mappings: {},
            lastModifiedBy: 'admin',
            lastModifiedDate: new Date().toISOString().split('T')[0],
        };

        if (type === 'bank') {
            setBankTemplates(prev => [...prev, newTemplate]);
        } else {
            setAccountingTemplates(prev => [...prev, newTemplate]);
        }
        
        await addAuditLog({
            user: "admin@example.com",
            action: "CREATE",
            entityType: "Export Template",
            entityId: newTemplate.id,
            details: `Created new ${type} export template: "${newTemplate.name}"`,
        });

        toast({ title: "Template Uploaded", description: `New ${type} template "${newTemplate.name}" has been added.` });

        if(event.target) {
            event.target.value = "";
        }
    };

    const handleDeleteTemplate = async (id: string, type: 'bank' | 'accounting') => {
        let templateName = "";
        if (type === 'bank') {
            templateName = bankTemplates.find(t => t.id === id)?.name || "";
            setBankTemplates(prev => prev.filter(t => t.id !== id));
        } else {
            templateName = accountingTemplates.find(t => t.id === id)?.name || "";
            setAccountingTemplates(prev => prev.filter(t => t.id !== id));
        }

        await addAuditLog({
            user: "admin@example.com",
            action: "DELETE",
            entityType: "Export Template",
            entityId: id,
            details: `Deleted export template: "${templateName}"`,
        });

        toast({ title: "Template Deleted", description: `The template has been successfully deleted.`, variant: 'destructive' });
    }
    
    const handleEditTemplate = (template: Template) => {
        setSelectedTemplate(template);
        setIsEditModalOpen(true);
    };

    const handleSaveTemplate = async (templateId: string, newMappings: Mapping) => {
        const updater = (templates: Template[]) => templates.map(t => t.id === templateId ? { ...t, mappings: newMappings, lastModifiedBy: 'admin', lastModifiedDate: new Date().toISOString().split('T')[0] } : t);
        setBankTemplates(updater);
        setAccountingTemplates(updater);

        const template = bankTemplates.find(t => t.id === templateId) || accountingTemplates.find(t => t.id === templateId);
        if (template) {
            await addAuditLog({
                user: "admin@example.com",
                action: "UPDATE",
                entityType: "Export Template",
                entityId: templateId,
                details: `Updated mappings for export template: "${template.name}"`,
            });
        }
        
        toast({ title: "Template Saved", description: "Your template mappings have been updated." });
    };

    const handleAction = (action: 'duplicate') => {
        toast({ title: 'Action triggered', description: `The "${action}" action is not yet implemented.`});
    }


    return (
        <div className="space-y-6">
            <Card>
                <input type="file" ref={bankFileInputRef} className="hidden" accept=".csv" onChange={(e) => handleFileImport(e, 'bank')} />
                <input type="file" ref={accountingFileInputRef} className="hidden" accept=".csv" onChange={(e) => handleFileImport(e, 'accounting')} />
                
                <EditTemplateDialog 
                    template={selectedTemplate}
                    isOpen={isEditModalOpen}
                    onOpenChange={setIsEditModalOpen}
                    onSave={handleSaveTemplate}
                />

                <CardHeader>
                    <CardTitle>Export Templates</CardTitle>
                    <CardDescription>Manage custom CSV formats for bank payouts and accounting software.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                    <Card className="bg-muted/50">
                        <CardHeader className="flex-row items-center gap-4 space-y-0">
                            <div className="p-2 bg-background rounded-md border">
                                <FileText className="h-6 w-6 text-primary" />
                            </div>
                            <div>
                                <CardTitle className="text-lg">Export Template Control</CardTitle>
                                <CardDescription>
                                    These templates can be used to generate files from the <a href="/accounting/payments" className="text-primary hover:underline">Payments</a> and <a href="/expenses/transactions" className="text-primary hover:underline">Transactions</a> pages.
                                </CardDescription>
                            </div>
                        </CardHeader>
                    </Card>

                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="text-lg font-semibold">Bank Payout Templates</h3>
                                <p className="text-sm text-muted-foreground">Create custom CSV templates for generating payout files for your bank.</p>
                            </div>
                            <Button onClick={() => handleNewTemplate('bank')}><PlusCircle className="mr-2 h-4 w-4"/> New Template</Button>
                        </div>
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Template Name</TableHead>
                                        <TableHead>Mapped Fields</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {bankTemplates.map((template) => (
                                        <TableRow key={template.id}>
                                            <TableCell>
                                                <p className="font-medium">{template.name}</p>
                                                {template.lastModifiedBy && (
                                                    <p className="text-xs text-muted-foreground/80 mt-1">
                                                        Modified by {template.lastModifiedBy} on {template.lastModifiedDate}
                                                    </p>
                                                )}
                                            </TableCell>
                                            <TableCell>{getMappedFieldsCount(template.mappings)}/{mockSourceFields.length}</TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                                            <span className="sr-only">Open menu</span>
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => handleEditTemplate(template)}>Edit</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleAction('duplicate')}>Duplicate</DropdownMenuItem>
                                                        <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteTemplate(template.id, 'bank')}>Delete</DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="text-lg font-semibold">Accounting Sync Templates</h3>
                                <p className="text-sm text-muted-foreground">Create templates for exporting transaction data for your accounting software (e.g., Xero, QuickBooks).</p>
                            </div>
                            <Button onClick={() => handleNewTemplate('accounting')}><PlusCircle className="mr-2 h-4 w-4"/> New Template</Button>
                        </div>
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Template Name</TableHead>
                                        <TableHead>Mapped Fields</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {accountingTemplates.map((template) => (
                                        <TableRow key={template.id}>
                                            <TableCell>
                                                <p className="font-medium">{template.name}</p>
                                                {template.lastModifiedBy && (
                                                    <p className="text-xs text-muted-foreground/80 mt-1">
                                                        Modified by {template.lastModifiedBy} on {template.lastModifiedDate}
                                                    </p>
                                                )}
                                            </TableCell>
                                            <TableCell>{getMappedFieldsCount(template.mappings)}/{mockSourceFields.length}</TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                                            <span className="sr-only">Open menu</span>
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => handleEditTemplate(template)}>Edit</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleAction('duplicate')}>Duplicate</DropdownMenuItem>
                                                        <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteTemplate(template.id, 'accounting')}>Delete</DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>

                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex-row items-center gap-4">
                    <FileClock className="h-6 w-6 text-primary"/>
                    <div>
                        <CardTitle className="text-lg">Audit Trail</CardTitle>
                        <CardDescription>All changes to Export Templates are recorded.</CardDescription>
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

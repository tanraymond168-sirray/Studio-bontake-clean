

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
import { MoreHorizontal, Upload, PlusCircle, FileClock, ArrowRight, HandCoins } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";
import { getTaxFormTemplates, addTaxFormTemplate, deleteTaxFormTemplate, type TaxFormTemplate } from "@/services/tax-templates";


type PayslipTemplate = {
    id: string;
    name: string;
    fileName: string;
    lastModifiedBy?: string;
    lastModifiedDate?: string;
};

const initialTemplates: PayslipTemplate[] = [
    { id: 'pst-001', name: 'Standard Singapore Payslip', fileName: 'standard_sg.html', lastModifiedBy: 'system', lastModifiedDate: '2024-07-20' },
    { id: 'pst-002', name: 'US Detailed Payslip', fileName: 'detailed_us.html', lastModifiedBy: 'admin', lastModifiedDate: '2024-07-28' },
];

const TemplateDialog = ({
    template,
    onSave,
    children,
} : {
    template: Omit<PayslipTemplate, 'id'> | PayslipTemplate | null,
    onSave: (data: Omit<PayslipTemplate, 'id'> | PayslipTemplate) => void,
    children: React.ReactNode,
}) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [name, setName] = React.useState('');
    const [fileName, setFileName] = React.useState('');
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        if (template && isOpen) {
            setName(template.name);
            setFileName(template.fileName);
        } else if (!isOpen) {
            setName('');
            setFileName('');
        }
    }, [template, isOpen]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setFileName(file.name);
            // In a real app, you'd probably read the file content here to store it
        }
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleSave = () => {
        if (name && fileName) {
            const data = {
                ...(template || {}),
                name,
                fileName,
                lastModifiedBy: 'admin',
                lastModifiedDate: new Date().toISOString().split('T')[0],
            }
            onSave(data as any);
            setIsOpen(false);
        }
    }

    const isEditing = template && 'id' in template;

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit' : 'Upload'} Payslip Template</DialogTitle>
                    <DialogDescription>
                        {isEditing ? 'Update the details for this template.' : 'Upload a new HTML-based payslip template.'}
                    </DialogDescription>
                </DialogHeader>
                 <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="template-name">Template Name</Label>
                        <Input id="template-name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Singapore Standard Payslip" />
                    </div>
                    <div className="space-y-2">
                        <Label>Template File</Label>
                         <p className="text-xs text-muted-foreground">Upload a text-based template (e.g., .html). The AI will analyze its structure to generate content.</p>
                        <Button variant="outline" className="w-full" onClick={handleUploadClick}>
                            <Upload className="mr-2 h-4 w-4" />
                            {fileName || "Select file..."}
                        </Button>
                         <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".html" />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button onClick={handleSave} disabled={!name || !fileName}>{isEditing ? 'Save Changes' : 'Save Template'}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const TaxFormTemplateDialog = ({
    template,
    onSave,
    children,
} : {
    template: Omit<TaxFormTemplate, 'id'> | TaxFormTemplate | null,
    onSave: (data: Omit<TaxFormTemplate, 'id'> | TaxFormTemplate) => void,
    children: React.ReactNode,
}) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [name, setName] = React.useState('');
    const [fileName, setFileName] = React.useState('');
    const [content, setContent] = React.useState('');
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        if (template && isOpen) {
            setName(template.name);
            setFileName(template.fileName || '');
            setContent(template.content || '');
        } else if (!isOpen) {
            setName('');
            setFileName('');
            setContent('');
        }
    }, [template, isOpen]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setFileName(file.name);
            const reader = new FileReader();
            reader.onload = (e) => {
                setContent(e.target?.result as string);
            }
            reader.readAsText(file);
        }
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleSave = () => {
        if (name) {
            const data = {
                ...(template || {}),
                name,
                fileName: fileName || undefined,
                content: content || undefined,
            }
            onSave(data as any);
            setIsOpen(false);
        }
    }

    const isEditing = template && 'id' in template;

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit' : 'Add'} Tax Form Template</DialogTitle>
                    <DialogDescription>
                        {isEditing ? 'Update the details for this template.' : 'Upload a new HTML or text-based tax form template.'}
                    </DialogDescription>
                </DialogHeader>
                 <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="tax-template-name">Template Name</Label>
                        <Input id="tax-template-name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., IR8A (Singapore)" />
                    </div>
                    <div className="space-y-2">
                        <Label>Template File (Optional)</Label>
                         <p className="text-xs text-muted-foreground">Upload a text-based template (e.g., .html, .txt). The AI will analyze its structure to fill it out. If not provided, the AI will generate the form from scratch based on its knowledge.</p>
                        <Button variant="outline" className="w-full" onClick={handleUploadClick}>
                            <Upload className="mr-2 h-4 w-4" />
                            {fileName || "Select template file..."}
                        </Button>
                         <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".html,.txt,.md" />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button onClick={handleSave} disabled={!name}>{isEditing ? 'Save Changes' : 'Save Template'}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export const PayrollSettingsContent = () => {
    const { toast } = useToast();
    const [payslipTemplates, setPayslipTemplates] = React.useState<PayslipTemplate[]>(initialTemplates);
    const [taxFormTemplates, setTaxFormTemplates] = React.useState<TaxFormTemplate[]>([]);

    const fetchTaxTemplates = React.useCallback(async () => {
        const templates = await getTaxFormTemplates();
        setTaxFormTemplates(templates);
    }, []);

    React.useEffect(() => {
        fetchTaxTemplates();
    }, [fetchTaxTemplates]);


    const handleSavePayslip = async (data: Omit<PayslipTemplate, 'id'> | PayslipTemplate) => {
        const isEditing = 'id' in data;
        let newTemplate: PayslipTemplate;
        
        if (isEditing) {
            newTemplate = data;
            setPayslipTemplates(prev => prev.map(t => t.id === newTemplate.id ? newTemplate : t));
        } else {
            newTemplate = { ...data, id: `pst-${Date.now()}` } as PayslipTemplate;
            setPayslipTemplates(prev => [...prev, newTemplate]);
        }

        await addAuditLog({
            user: "admin@example.com",
            action: isEditing ? "UPDATE" : "CREATE",
            entityType: "Payslip Template",
            entityId: newTemplate.id,
            details: `${isEditing ? 'Updated' : 'Created'} payslip template: "${newTemplate.name}"`,
        });

        toast({ title: `Template ${isEditing ? 'Updated' : 'Created'}`, description: `The template "${newTemplate.name}" has been saved.` });
    }

    const handleDeletePayslip = async (id: string) => {
        const template = payslipTemplates.find(t => t.id === id);
        if (template) {
            setPayslipTemplates(prev => prev.filter(t => t.id !== id));
            await addAuditLog({
                user: "admin@example.com",
                action: "DELETE",
                entityType: "Payslip Template",
                entityId: id,
                details: `Deleted payslip template: "${template.name}"`,
            });
            toast({ title: "Template Deleted", description: `The template "${template.name}" has been removed.` });
        }
    }
    
    const handleSaveTaxForm = async (data: Omit<TaxFormTemplate, 'id'> | TaxFormTemplate) => {
        const isEditing = 'id' in data;
        let newTemplate: TaxFormTemplate;

        if (isEditing) {
            await deleteTaxFormTemplate(data.id);
            newTemplate = await addTaxFormTemplate(data);
        } else {
            newTemplate = await addTaxFormTemplate(data);
        }
        
        await addAuditLog({
            user: "admin@example.com",
            action: isEditing ? "UPDATE" : "CREATE",
            entityType: "Tax Form Template",
            entityId: newTemplate.id,
            details: `${isEditing ? 'Updated' : 'Created'} tax form template: "${newTemplate.name}"`,
        });

        await fetchTaxTemplates();
        toast({ title: `Tax Form Template ${isEditing ? 'Updated' : 'Added'}`, description: `The template "${newTemplate.name}" has been saved.` });
    }
    
    const handleDeleteTaxForm = async (id: string) => {
        const template = taxFormTemplates.find(t => t.id === id);
        if (template) {
            await deleteTaxFormTemplate(id);
            await addAuditLog({
                user: "admin@example.com",
                action: "DELETE",
                entityType: "Tax Form Template",
                entityId: id,
                details: `Deleted tax form template: "${template.name}"`,
            });
            await fetchTaxTemplates();
            toast({ title: "Template Deleted", description: `The template "${template.name}" has been removed.` });
        }
    }


    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div>
                            <CardTitle>Payroll and Taxation Settings</CardTitle>
                            <CardDescription>Manage general payroll settings and templates for payslips and tax forms.</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-8">
                     <Card className="bg-muted/50">
                        <CardHeader className="flex-row items-center gap-4 space-y-0">
                            <div className="p-2 bg-background rounded-md border">
                                <HandCoins className="h-6 w-6 text-primary" />
                            </div>
                            <div>
                                <CardTitle className="text-lg">Payroll General Settings</CardTitle>
                                <CardDescription>
                                    Configure company-wide settings for payroll processing.
                                </CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="pay-schedule">Default Pay Schedule</Label>
                                <p className="text-xs text-muted-foreground">This can be overridden at the employee level.</p>
                                <Input id="pay-schedule" value="Monthly, paid on the last working day" disabled/>
                            </div>
                        </CardContent>
                    </Card>

                    <div>
                         <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold">Payslip Templates</h3>
                            <TemplateDialog
                                template={null}
                                onSave={handleSavePayslip}
                            >
                                <Button><PlusCircle className="mr-2 h-4 w-4"/> Upload Payslip Template</Button>
                            </TemplateDialog>
                        </div>
                        <p className="text-sm text-muted-foreground mb-4">Manage custom HTML templates for generating employee payslips.</p>
                         <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Template Name</TableHead>
                                        <TableHead>File Name</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {payslipTemplates.map((template) => (
                                        <TableRow key={template.id}>
                                            <TableCell>
                                                <p className="font-medium">{template.name}</p>
                                                {template.lastModifiedBy && (
                                                    <p className="text-xs text-muted-foreground/80 mt-1">
                                                        Modified by {template.lastModifiedBy} on {template.lastModifiedDate}
                                                    </p>
                                                )}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">{template.fileName}</TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                                            <span className="sr-only">Open menu</span>
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <TemplateDialog template={template} onSave={handleSavePayslip}>
                                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>Edit</DropdownMenuItem>
                                                        </TemplateDialog>
                                                        <DropdownMenuItem className="text-destructive" onClick={() => handleDeletePayslip(template.id)}>Delete</DropdownMenuItem>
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
                            <h3 className="text-lg font-semibold">Tax Form Templates</h3>
                             <TaxFormTemplateDialog template={null} onSave={handleSaveTaxForm}>
                                <Button><PlusCircle className="mr-2 h-4 w-4"/> Add Tax Form Template</Button>
                            </TaxFormTemplateDialog>
                        </div>
                        <p className="text-sm text-muted-foreground mb-4">Manage templates for AI-powered tax form generation (e.g., IR8A, W-2).</p>
                         <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Template Name</TableHead>
                                        <TableHead>File Name</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {taxFormTemplates.map((template) => (
                                        <TableRow key={template.id}>
                                            <TableCell>
                                                <p className="font-medium">{template.name}</p>
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">{template.fileName || "AI Generated"}</TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                                            <span className="sr-only">Open menu</span>
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                         <TaxFormTemplateDialog template={template} onSave={handleSaveTaxForm}>
                                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>Edit</DropdownMenuItem>
                                                        </TaxFormTemplateDialog>
                                                        <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteTaxForm(template.id)}>Delete</DropdownMenuItem>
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
                        <CardDescription>All changes to Payroll and Taxation Settings are recorded.</CardDescription>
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

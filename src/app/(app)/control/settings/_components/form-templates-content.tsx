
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
import { MoreHorizontal, PlusCircle, Trash2, FileClock, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";

type CustomField = {
    id: string;
    label: string;
    type: 'text' | 'number' | 'date' | 'dropdown';
    placeholder: string;
    required: boolean;
    multiSelect?: boolean;
    options?: { id: string; value: string }[];
};

type FormTemplate = {
  id: string;
  name: string;
  appliesTo: string[];
  customFields: CustomField[];
  lastModifiedBy?: string;
  lastModifiedDate?: string;
};


const initialTemplates: FormTemplate[] = [
  { id: 'ft-001', name: 'Standard Reimbursement', appliesTo: ['Reimbursement'], customFields: [
      { id: 'cf-1', label: 'Project Code', type: 'text', placeholder: 'e.g., Q3-Internal', required: true }
  ], lastModifiedBy: 'admin', lastModifiedDate: '2024-07-28' },
  { id: 'ft-002', name: 'Vendor Bill', appliesTo: ['Bill'], customFields: [
      { id: 'cf-2', label: 'Department', type: 'dropdown', placeholder: '', required: true, multiSelect: false, options: [ {id: 'opt-1', value: 'Engineering'}, {id: 'opt-2', value: 'Marketing'}, {id: 'opt-3', value: 'Sales'}] },
      { id: 'cf-3', label: 'Authorized By', type: 'text', placeholder: 'Manager Name', required: false },
  ], lastModifiedBy: 'system', lastModifiedDate: '2024-07-20' },
  { id: 'ft-003', name: 'Standard Card Transaction', appliesTo: ['Card'], customFields: [], lastModifiedBy: 'alice', lastModifiedDate: '2024-07-22' },
];


const TemplateDialog = ({
    template,
    trigger,
    onSave
}: {
    template: Omit<FormTemplate, 'id'> | FormTemplate | null;
    trigger: React.ReactNode;
    onSave: (templateData: Omit<FormTemplate, 'id'> | FormTemplate) => void;
}) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [name, setName] = React.useState("");
    const [appliesTo, setAppliesTo] = React.useState<string[]>([]);
    const [customFields, setCustomFields] = React.useState<CustomField[]>([]);

    React.useEffect(() => {
        if (template && isOpen) {
            setName(template.name);
            setAppliesTo(template.appliesTo);
            setCustomFields(JSON.parse(JSON.stringify(template.customFields))); // Deep copy
        } else {
            setName("");
            setAppliesTo([]);
            setCustomFields([]);
        }
    }, [template, isOpen]);

    const handleAddField = () => {
        setCustomFields(prev => [...prev, {
            id: `cf-${Date.now()}`,
            label: '',
            type: 'text',
            placeholder: '',
            required: false,
            multiSelect: false,
            options: [],
        }]);
    };

    const handleRemoveField = (id: string) => {
        setCustomFields(prev => prev.filter(field => field.id !== id));
    };

    const handleFieldChange = (id: string, key: keyof CustomField, value: any) => {
        setCustomFields(prev => prev.map(field => field.id === id ? { ...field, [key]: value } : field));
    };
    
    const handleAddOption = (fieldId: string) => {
        setCustomFields(prev => prev.map(field => {
            if (field.id === fieldId) {
                const newOptions = [...(field.options || []), { id: `opt-${Date.now()}`, value: '' }];
                return { ...field, options: newOptions };
            }
            return field;
        }));
    }

    const handleOptionChange = (fieldId: string, optionId: string, value: string) => {
        setCustomFields(prev => prev.map(field => {
            if (field.id === fieldId) {
                const newOptions = field.options?.map(opt => opt.id === optionId ? { ...opt, value } : opt);
                return { ...field, options: newOptions };
            }
            return field;
        }));
    }

    const handleRemoveOption = (fieldId: string, optionId: string) => {
        setCustomFields(prev => prev.map(field => {
            if (field.id === fieldId) {
                const newOptions = field.options?.filter(opt => opt.id !== optionId);
                return { ...field, options: newOptions };
            }
            return field;
        }));
    }

    const handleSave = () => {
        const templateData = { name, appliesTo, customFields };
        if (template && 'id' in template) {
            onSave({ ...templateData, id: template.id });
        } else {
            onSave(templateData);
        }
        setIsOpen(false);
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild onClick={() => setIsOpen(true)}>{trigger}</DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{template ? 'Edit' : 'Create'} Form Template</DialogTitle>
                    <DialogDescription>
                        Build a custom form by adding fields and applying it to submission types.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="template-name">Template Name</Label>
                        <Input id="template-name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Marketing Campaign Request" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="apply-to">Apply Template To</Label>
                        <Select onValueChange={(value) => setAppliesTo([value])} value={appliesTo[0] || ""}>
                            <SelectTrigger id="apply-to"><SelectValue placeholder="Select submission types..." /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Reimbursement">Reimbursement</SelectItem>
                                <SelectItem value="Bill">Bill</SelectItem>
                                <SelectItem value="Card">Card</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-4">
                         <Label>Custom Fields</Label>
                        <div className="space-y-4 rounded-md border p-4 max-h-[40vh] overflow-y-auto">
                            {customFields.length === 0 ? (
                                <p className="text-sm text-center text-muted-foreground py-4">No custom fields added yet.</p>
                            ) : (
                                customFields.map(field => (
                                    <div key={field.id} className="space-y-4 border-b pb-4 last:border-b-0">
                                        <div className="grid grid-cols-12 gap-2 items-end">
                                            <div className="col-span-5 space-y-1.5">
                                                <Label className="text-xs">Field Label</Label>
                                                <Input placeholder="e.g., Project Code" value={field.label} onChange={(e) => handleFieldChange(field.id, 'label', e.target.value)}/>
                                            </div>
                                             <div className="col-span-3 space-y-1.5">
                                                 <Label className="text-xs">Field Type</Label>
                                                <Select value={field.type} onValueChange={(v) => handleFieldChange(field.id, 'type', v as CustomField['type'])}>
                                                    <SelectTrigger><SelectValue/></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="text">Text</SelectItem>
                                                        <SelectItem value="number">Number</SelectItem>
                                                        <SelectItem value="date">Date</SelectItem>
                                                        <SelectItem value="dropdown">Dropdown</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                             <div className="col-span-3 space-y-1.5">
                                                <Label className="text-xs">Placeholder</Label>
                                                <Input placeholder="e.g., Q3-Internal" value={field.placeholder} onChange={(e) => handleFieldChange(field.id, 'placeholder', e.target.value)} />
                                            </div>
                                            <div className="col-span-1 flex justify-end">
                                                <Button variant="ghost" size="icon" onClick={() => handleRemoveField(field.id)}>
                                                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                                                </Button>
                                            </div>
                                        </div>
                                         <div className="col-span-12 flex items-center gap-4 pt-2">
                                             <div className="flex items-center gap-2">
                                                <Switch id={`required-${field.id}`} checked={field.required} onCheckedChange={(c) => handleFieldChange(field.id, 'required', c)} />
                                                <Label htmlFor={`required-${field.id}`} className="text-xs">Required</Label>
                                             </div>
                                             {field.type === 'dropdown' && (
                                                <div className="flex items-center gap-2">
                                                    <Switch id={`multiselect-${field.id}`} checked={field.multiSelect} onCheckedChange={(c) => handleFieldChange(field.id, 'multiSelect', c)} />
                                                    <Label htmlFor={`multiselect-${field.id}`} className="text-xs">Multi-select</Label>
                                                </div>
                                             )}
                                        </div>
                                        {field.type === 'dropdown' && (
                                            <div className="col-span-12 space-y-2 pl-2">
                                                <Label className="text-xs">Dropdown Options</Label>
                                                <div className="space-y-2">
                                                    {field.options?.map(option => (
                                                        <div key={option.id} className="flex items-center gap-2">
                                                            <Input 
                                                                value={option.value}
                                                                onChange={(e) => handleOptionChange(field.id, option.id, e.target.value)}
                                                                placeholder="Option value"
                                                                className="h-8"
                                                            />
                                                             <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleRemoveOption(field.id, option.id)}>
                                                                <Trash2 className="h-4 w-4 text-muted-foreground" />
                                                            </Button>
                                                        </div>
                                                    ))}
                                                </div>
                                                <Button type="button" variant="outline" size="sm" onClick={() => handleAddOption(field.id)}>Add Option</Button>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                        <Button variant="outline" type="button" onClick={handleAddField}><PlusCircle className="mr-2 h-4 w-4" /> Add Field</Button>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Save Template</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}


export const FormTemplatesContent = () => {
    const [templates, setTemplates] = React.useState<FormTemplate[]>(initialTemplates);
    const { toast } = useToast();

    const handleSaveTemplate = async (templateData: Omit<FormTemplate, 'id'> | FormTemplate) => {
        let toastTitle = "";
        let newTemplate: FormTemplate;

        const updatedData = {
            ...templateData,
            lastModifiedBy: 'admin',
            lastModifiedDate: new Date().toISOString().split('T')[0],
        };

        if ('id' in updatedData) {
            // Editing existing template
            setTemplates(prev => prev.map(t => t.id === updatedData.id ? updatedData as FormTemplate : t));
            toastTitle = "Template Updated";
            newTemplate = updatedData as FormTemplate;
             await addAuditLog({
                user: "admin@example.com",
                action: "UPDATE",
                entityType: "Form Template",
                entityId: newTemplate.id,
                details: `Updated form template: "${newTemplate.name}"`,
            });
        } else {
            // Creating new template
            newTemplate = { ...updatedData, id: `ft-${Date.now()}` } as FormTemplate;
            setTemplates(prev => [...prev, newTemplate]);
            toastTitle = "Template Created";
            await addAuditLog({
                user: "admin@example.com",
                action: "CREATE",
                entityType: "Form Template",
                entityId: newTemplate.id,
                details: `Created new form template: "${newTemplate.name}"`,
            });
        }
        toast({ title: toastTitle, description: `The "${newTemplate.name}" template has been saved.` });
    }

    const handleDeleteTemplate = async (id: string) => {
         const templateToDelete = templates.find(t => t.id === id);
         if (templateToDelete) {
             setTemplates(prev => prev.filter(t => t.id !== id));
             await addAuditLog({
                user: "admin@example.com",
                action: "DELETE",
                entityType: "Form Template",
                entityId: id,
                details: `Deleted form template: "${templateToDelete.name}"`,
            });
             toast({ title: "Template Deleted", description: "The form template has been deleted.", variant: "destructive"});
         }
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div>
                            <CardTitle>Form Templates</CardTitle>
                            <CardDescription>Create and manage custom fields for your submission forms.</CardDescription>
                        </div>
                        <TemplateDialog
                            template={null}
                            onSave={handleSaveTemplate}
                            trigger={<Button><PlusCircle className="mr-2 h-4 w-4"/> New Template</Button>}
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    <div>
                        <h3 className="text-lg font-semibold">All Form Templates</h3>
                        <p className="text-sm text-muted-foreground">Templates define the fields available on submission forms.</p>
                    </div>
                    <div className="rounded-md border mt-4">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Template Name</TableHead>
                                    <TableHead>Applies To</TableHead>
                                    <TableHead>Custom Fields</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {templates.map((template) => (
                                    <TableRow key={template.id}>
                                        <TableCell>
                                            <p className="font-medium">{template.name}</p>
                                            {template.lastModifiedBy && (
                                                <p className="text-xs text-muted-foreground/80 mt-1">
                                                    Modified by {template.lastModifiedBy} on {template.lastModifiedDate}
                                                </p>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {template.appliesTo.map(item => (
                                                <Badge key={item} variant="secondary" className="mr-1">{item}</Badge>
                                            ))}
                                        </TableCell>
                                        <TableCell>{template.customFields.length}</TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <TemplateDialog 
                                                        template={template} 
                                                        onSave={handleSaveTemplate}
                                                        trigger={<DropdownMenuItem onSelect={(e) => e.preventDefault()}>Edit</DropdownMenuItem>}
                                                    />
                                                    <DropdownMenuItem>Duplicate</DropdownMenuItem>
                                                    <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteTemplate(template.id)}>Delete</DropdownMenuItem>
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
                        <CardDescription>All changes to Form Templates are recorded.</CardDescription>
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

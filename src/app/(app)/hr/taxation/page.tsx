
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { Loader2, Download, Copy } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { getUsers, User } from "@/services/users";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { getTaxFormTemplates, TaxFormTemplate } from "@/services/tax-templates";
import { generateTaxCompliantForms } from "@/ai/flows/generate-tax-compliant-forms";


const formSchema = z.object({
  employeeIds: z.array(z.string()).min(1, { message: "Please select at least one employee." }),
  taxYear: z.string().length(4, { message: "Tax year must be 4 digits." }),
  formType: z.string({ required_error: "Please select a form type." }),
});

type FormValues = z.infer<typeof formSchema>;

type GeneratedDoc = {
    employeeName: string;
    formType: string;
    content: string;
};


const ViewGeneratedDocumentDialog = ({ doc, isOpen, onOpenChange }: { doc: GeneratedDoc | null, isOpen: boolean, onOpenChange: (open: boolean) => void }) => {
    const { toast } = useToast();
    if (!doc) return null;

    const handleCopyToClipboard = () => {
        navigator.clipboard.writeText(doc.content);
        toast({ title: "Copied to Clipboard", description: "The HTML content has been copied." });
    }
    
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Generated Document: {doc.formType} for {doc.employeeName}</DialogTitle>
                    <DialogDescription>Review the generated HTML content below. You can copy it and paste it into a Word document.</DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <div className="prose prose-sm dark:prose-invert max-w-none h-96 overflow-y-auto rounded-md border p-4" dangerouslySetInnerHTML={{ __html: doc.content }} />
                </div>
                 <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
                    <Button onClick={handleCopyToClipboard}>
                        <Copy className="mr-2 h-4 w-4" /> Copy HTML
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}


export default function TaxationPage() {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedDocs, setGeneratedDocs] = useState<GeneratedDoc[]>([]);
  const [taxFormTemplates, setTaxFormTemplates] = useState<TaxFormTemplate[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [viewingDoc, setViewingDoc] = useState<GeneratedDoc | null>(null);

  const fetchTemplates = React.useCallback(async () => {
    const templates = await getTaxFormTemplates();
    setTaxFormTemplates(templates);
  }, []);

  useEffect(() => {
    const fetchInitialData = async () => {
        const userList = await getUsers();
        setUsers(userList);
        await fetchTemplates();
    };
    fetchInitialData();
  }, [fetchTemplates])


  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      taxYear: new Date().getFullYear().toString(),
      formType: "IR8A (Singapore)",
      employeeIds: [],
    },
  });

  useEffect(() => {
      form.setValue('employeeIds', selectedEmployeeIds);
  }, [selectedEmployeeIds, form])


  async function onSubmit(values: FormValues) {
    setIsGenerating(true);
    setGeneratedDocs([]);

    const template = taxFormTemplates.find(t => t.name === values.formType);

    const results: GeneratedDoc[] = [];

    for (const employeeId of values.employeeIds) {
        const selectedUser = users.find(u => u.id === employeeId);
        if (!selectedUser) continue;
        
        const employeeDataForAI = JSON.stringify({
            employeeName: selectedUser.name,
            employeeEmail: selectedUser.email,
            annualSalary: (selectedUser.name.length * 8500) % 180000 + 60000,
            totalDeductions: (((selectedUser.name.length * 8500) % 180000) * 0.05).toFixed(2),
        });

        try {
          const result = await generateTaxCompliantForms({
              employeeData: employeeDataForAI,
              taxYear: values.taxYear,
              formType: values.formType,
              templateContent: template?.content,
          });
          
          results.push({
              employeeName: selectedUser.name,
              formType: values.formType,
              content: result.taxFormContent,
          });
        } catch (error) {
          console.error(`Failed to generate form for ${selectedUser.name}`, error);
          toast({
            title: `Generation Error for ${selectedUser.name}`,
            description: "Could not generate the tax form for this employee.",
            variant: "destructive",
          });
        }
    }
    setGeneratedDocs(results);
    if (results.length > 0) {
        toast({
            title: "Forms Generated",
            description: `${results.length} tax forms have been generated.`,
        });
    }

    setIsGenerating(false);
  }
  
  const selectedTemplateName = form.watch('formType');
  const selectedTemplate = taxFormTemplates.find(t => t.name === selectedTemplateName);

  const handleDownloadDoc = (doc: GeneratedDoc) => {
    const blob = new Blob([doc.content], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    // Use .doc extension so it opens in Word by default on many systems
    a.download = `${doc.employeeName} - ${doc.formType}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
        <ViewGeneratedDocumentDialog doc={viewingDoc} isOpen={!!viewingDoc} onOpenChange={(open) => !open && setViewingDoc(null)} />
      <Card>
        <CardHeader>
          <CardTitle>Generate Tax Forms</CardTitle>
          <CardDescription>Use AI to generate compliant tax forms like IR8A for multiple employees.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                 <FormField
                    control={form.control}
                    name="formType"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Form Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                                <SelectTrigger>
                                <SelectValue placeholder="Select a tax form" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {taxFormTemplates.map(template => (
                                    <SelectItem key={template.id} value={template.name}>
                                        {template.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="taxYear"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Tax Year</FormLabel>
                        <FormControl>
                        <Input placeholder="YYYY" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
              </div>

               {selectedTemplate && selectedTemplate.fileName && (
                <div className="text-sm text-muted-foreground p-3 bg-muted rounded-md">
                    Using custom template: <strong>{selectedTemplate.fileName}</strong>
                </div>
              )}
               
               <div className="space-y-2">
                    <Label>Select Employees</Label>
                    <div className="rounded-md border max-h-64 overflow-y-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead padding="checkbox">
                                        <Checkbox
                                            checked={selectedEmployeeIds.length === users.length && users.length > 0}
                                            onCheckedChange={(checked) => {
                                                if (checked) {
                                                    setSelectedEmployeeIds(users.map(u => u.id));
                                                } else {
                                                    setSelectedEmployeeIds([]);
                                                }
                                            }}
                                            aria-label="Select all"
                                        />
                                    </TableHead>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Email</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {users.map(user => (
                                    <TableRow key={user.id} data-state={selectedEmployeeIds.includes(user.id) && "selected"}>
                                        <TableCell padding="checkbox">
                                            <Checkbox
                                                checked={selectedEmployeeIds.includes(user.id)}
                                                onCheckedChange={(checked) => {
                                                    setSelectedEmployeeIds(prev => 
                                                        checked ? [...prev, user.id] : prev.filter(id => id !== user.id)
                                                    )
                                                }}
                                                aria-label={`Select ${user.name}`}
                                            />
                                        </TableCell>
                                        <TableCell>{user.name}</TableCell>
                                        <TableCell>{user.email}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                    <FormMessage>{form.formState.errors.employeeIds?.message}</FormMessage>
               </div>
              <Button type="submit" className="w-full" disabled={isGenerating}>
                {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Generate Form(s) for {selectedEmployeeIds.length} employee(s)
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Generated Documents</CardTitle>
          <CardDescription>The generated tax forms will appear here, ready for download.</CardDescription>
        </CardHeader>
        <CardContent>
          {isGenerating ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : generatedDocs.length > 0 ? (
            <div className="space-y-2 rounded-md border p-2">
                {generatedDocs.map((doc, index) => (
                    <div key={index} className="flex items-center justify-between p-2 rounded-md hover:bg-muted">
                        <div>
                            <p className="font-medium">{doc.employeeName}</p>
                            <p className="text-sm text-muted-foreground">{doc.formType}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm" onClick={() => setViewingDoc(doc)}>
                                View Content
                            </Button>
                             <Button variant="outline" size="sm" onClick={() => handleDownloadDoc(doc)}>
                                <Download className="mr-2 h-4 w-4" /> Download
                            </Button>
                        </div>
                    </div>
                ))}
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center rounded-md border-2 border-dashed">
              <p className="text-muted-foreground">Generated documents will be displayed here.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

    
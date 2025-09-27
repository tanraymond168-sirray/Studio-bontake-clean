

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Loader2, PlusCircle, Trash2, Upload, UserPlus, HelpCircle } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { ChangeEvent, useState, useEffect } from "react";
import { autoFillFormDataFromAttachment } from "@/ai/flows/auto-fill-form-data-from-attachment";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addReimbursement, getReimbursements, Reimbursement } from "@/services/reimbursement";
import { Label } from "@/components/ui/label";
import { getTaxRates, TaxRate } from "@/services/tax";
import { useFormTemplate, FormField as CustomFormField } from "@/hooks/use-form-template";
import { addAuditLog } from "@/services/audit";
import { getUsers, type User } from "@/services/users";
import { Combobox } from "@/components/ui/combobox";


const lineItemSchema = z.object({
  transactionDate: z.date({ required_error: "A transaction date is required." }),
  merchant: z.string().min(2, { message: "Merchant name is required." }),
  description: z.string().min(1, "Description is required."),
  note: z.string().min(1, "Note is required."),
  category: z.string({ required_error: "Please select a category." }),
  budget: z.string().optional(),
  tax: z.string().optional(),
  amount: z.coerce.number().positive({ message: "Amount must be positive." }),
  currency: z.string(),
  convertedAmount: z.coerce.number(),
  customFields: z.record(z.string(), z.any()).optional(),
});

const formSchema = z.object({
  requestor: z.string().optional(),
  title: z.string().min(1, "A report title is required."),
  additionalApprover: z.string().optional(),
  lineItems: z.array(lineItemSchema).min(1, "At least one line item is required."),
});

type FormValues = z.infer<typeof formSchema>;

const mockFxRates: Record<string, number> = {
    // NOTE: Rates are expressed as units of foreign currency per 1 unit of base currency (USD)
    "USD": 1.0, "EUR": 0.92, "GBP": 0.78, "JPY": 157.0, "SGD": 1.35, "MYR": 4.70, "CNY": 7.25, "AUD": 1.50, "CAD": 1.37, "CHF": 0.90, "HKD": 7.81,
};
const allCurrencies = Object.keys(mockFxRates);


export default function ReimbursementPage() {
  const { toast } = useToast();
  const [isAutofilling, setIsAutofilling] = useState(false);
  const [transactions, setTransactions] = useState<Reimbursement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const { fields: formTemplateFields, isLoading: isLoadingTemplate } = useFormTemplate("Reimbursement");

  useEffect(() => {
    const fetchInitialData = async () => {
        setIsLoading(true);
        const [fetchedTransactions, fetchedTaxRates, fetchedUsers] = await Promise.all([
            getReimbursements(),
            getTaxRates(),
            getUsers(),
        ]);
        setTransactions(fetchedTransactions.filter(t => t.type === 'Reimbursement'));
        setTaxRates(fetchedTaxRates);
        setUsers(fetchedUsers);
        setIsLoading(false);
    }
    fetchInitialData();
  }, [])

  const fetchReimbursements = async () => {
      const fetchedTransactions = await getReimbursements();
      setTransactions(fetchedTransactions.filter(t => t.type === 'Reimbursement'));
    }

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      requestor: "myself",
      title: "",
      lineItems: [],
    },
  });

  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: "lineItems",
  });
  
  const lineItems = form.watch('lineItems');
  
  const getTaxAmount = (taxName?: string) => {
      if (!taxName) return 0;
      const rateInfo = taxRates.find(r => r.name === taxName);
      if (!rateInfo) return 0;
      return parseFloat(rateInfo.rate.replace('%','')) / 100;
  }

  const totalAmount = lineItems.reduce((acc, item) => acc + (item.convertedAmount || 0), 0);
  
  useEffect(() => {
      if (lineItems.length > 0 && lineItems[0].merchant && form.getValues('title') === '') {
          form.setValue('title', lineItems[0].merchant);
      }
  }, [lineItems, form])

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAutofilling(true);
    toast({ title: "AI Autofill", description: "Analyzing receipt..." });
    
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
        try {
            const attachmentDataUri = reader.result as string;
            // The AI now takes the form fields as input
            const fieldsToExtract = formTemplateFields.map(f => f.id);
            fieldsToExtract.push('currency');
            const result = await autoFillFormDataFromAttachment({ attachmentDataUri, formFields: fieldsToExtract });
            
            const newLineItem: Partial<z.infer<typeof lineItemSchema>> = { customFields: {} };

            Object.entries(result).forEach(([key, value]) => {
              if (value) {
                const standardField = formTemplateFields.find(f => f.id === key && f.isStandard);
                const customField = formTemplateFields.find(f => f.id === key && !f.isStandard);
                
                if (standardField || key === 'currency') {
                    if (key === 'transactionDate') {
                      const date = new Date(value);
                      if (!isNaN(date.getTime())) {
                        (newLineItem as any)[key] = date;
                      }
                    } else if (key === 'amount') {
                      (newLineItem as any)[key] = parseFloat(value) || 0;
                    } else {
                      (newLineItem as any)[key] = value;
                    }
                } else if (customField) {
                    if (newLineItem.customFields) {
                        newLineItem.customFields[key] = value;
                    }
                }
              }
            });

            const currency = newLineItem.currency || 'USD';
            const amount = newLineItem.amount || 0;
            const baseCurrency = "USD"; 
            const fxRate = mockFxRates[currency] || 1.0;
            const convertedAmount = currency === baseCurrency ? amount : amount / fxRate;
            
            append({
                transactionDate: newLineItem.transactionDate || new Date(),
                merchant: newLineItem.merchant || '',
                description: newLineItem.description || '',
                note: newLineItem.note || 'Please review',
                category: newLineItem.category || '',
                budget: newLineItem.budget || undefined,
                tax: newLineItem.tax || undefined,
                amount: amount,
                currency: currency,
                convertedAmount: convertedAmount,
                customFields: newLineItem.customFields || {},
            });

            toast({ title: "AI Autofill", description: "New line item added. Please review." });
        } catch (error) {
            console.error(error);
            toast({ title: "AI Error", description: "Could not auto-fill from attachment.", variant: "destructive" });
        } finally {
            setIsAutofilling(false);
        }
    };
  };

  const handleAmountChange = (index: number, value: number) => {
        const currency = form.getValues(`lineItems.${index}.currency`);
        const fxRate = mockFxRates[currency] || 1.0;
        const taxRate = getTaxAmount(form.getValues(`lineItems.${index}.tax`));
        const totalAmount = value * (1 + taxRate);
        const baseCurrency = "USD"; // Should come from settings
        const convertedAmount = currency === baseCurrency ? totalAmount : totalAmount / fxRate;
        
        update(index, {
            ...form.getValues(`lineItems.${index}`),
            amount: value,
            convertedAmount: convertedAmount,
        });
  };

  const handleCurrencyChange = (index: number, value: string) => {
        const amount = form.getValues(`lineItems.${index}.amount`) || 0;
        const taxRate = getTaxAmount(form.getValues(`lineItems.${index}.tax`));
        const fxRate = mockFxRates[value] || 1.0;
        const totalAmount = amount * (1 + taxRate);
        const baseCurrency = "USD"; // Should come from settings
        const convertedAmount = value === baseCurrency ? totalAmount : totalAmount / fxRate;

         update(index, {
            ...form.getValues(`lineItems.${index}`),
            currency: value,
            convertedAmount: convertedAmount,
        });
  }

  async function onSubmit(values: FormValues) {
    try {
      let createdIds: string[] = [];
      for (const item of values.lineItems) {
        const newReimbursement: Omit<Reimbursement, 'id'> = {
            requestor: values.requestor,
            merchant: item.merchant,
            amount: item.amount,
            transactionDate: item.transactionDate.toISOString(),
            category: item.category,
            budget: item.budget,
            description: `${values.title} - ${item.description || item.merchant}`,
            status: 'Pending',
            type: 'Reimbursement',
            currency: item.currency,
            convertedAmount: item.convertedAmount,
        };
        const created = await addReimbursement(newReimbursement);
        createdIds.push(created.id);
      }
      
      let auditDetails = `Submitted reimbursement report "${values.title}" with ${values.lineItems.length} items for a total of $${totalAmount.toFixed(2)} USD.`;
      if (values.additionalApprover) {
          auditDetails += ` Routed to ${values.additionalApprover} for initial approval.`;
      }

      await addAuditLog({
          user: "admin@example.com",
          action: "SUBMIT",
          entityType: "Reimbursement",
          entityId: createdIds.join(', '),
          details: auditDetails,
      });

      await fetchReimbursements();

      toast({
        title: "Reimbursement Submitted",
        description: `Request "${values.title}" for $${totalAmount.toFixed(2)} has been submitted with ${values.lineItems.length} items.`,
      });
      form.reset();
    } catch (error) {
      console.error("Submission Error", error);
      toast({
        title: "Submission Error",
        description: "Failed to submit reimbursement.",
        variant: "destructive"
      });
    }
  }

  const renderFormField = (fieldConfig: CustomFormField, index: number) => {
    const fieldName = `lineItems.${index}.${fieldConfig.id}`;
    
    switch (fieldConfig.type) {
        case 'text':
            return (
                <FormField key={fieldName} control={form.control} name={fieldName as any} render={({ field }) => (
                    <FormItem><FormLabel>{fieldConfig.label} {fieldConfig.required && '*'}</FormLabel><FormControl><Input placeholder={fieldConfig.placeholder} {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
            );
        case 'textarea':
             return (
                <FormField key={fieldName} control={form.control} name={fieldName as any} render={({ field }) => (
                    <FormItem><FormLabel>{fieldConfig.label} {fieldConfig.required && '*'}</FormLabel><FormControl><Textarea placeholder={fieldConfig.placeholder} {...field} rows={1} className="resize-none" /></FormControl><FormMessage /></FormItem>
                )}/>
            );
        case 'date':
             return (
                <FormField key={fieldName} control={form.control} name={fieldName as any} render={({ field }) => (
                    <FormItem><FormLabel>{fieldConfig.label}</FormLabel><Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>{field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" /></Button></FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover><FormMessage /></FormItem>
                )}/>
            );
        case 'select':
             return (
                 <FormField key={fieldName} control={form.control} name={fieldName as any} render={({ field }) => (
                    <FormItem><FormLabel>{fieldConfig.label}</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder={fieldConfig.placeholder} /></SelectTrigger></FormControl>
                            <SelectContent>
                                {fieldConfig.options?.map(opt => <SelectItem key={opt.id} value={opt.value}>{opt.value}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                )}/>
            );
        case 'number':
             return (
                 <FormField key={fieldName} control={form.control} name={fieldName as any} render={({ field }) => (
                    <FormItem><FormLabel>{fieldConfig.label}</FormLabel><FormControl><Input type="number" placeholder={fieldConfig.placeholder} {...field} onChange={e => field.onChange(parseFloat(e.target.value))} /></FormControl><FormMessage /></FormItem>
                )}/>
            );
        case 'currency':
             const amountFieldName = `lineItems.${index}.amount`;
             const currencyFieldName = `lineItems.${index}.currency`;
             const convertedFieldName = `lineItems.${index}.convertedAmount`;

            return (
                 <div key={fieldName} className="grid grid-cols-3 gap-4">
                    <FormField control={form.control} name={amountFieldName as any} render={({ field }) => (
                        <FormItem className="col-span-1"><FormLabel>Amount</FormLabel><FormControl><Input type="number" placeholder="0.00" {...field} onChange={e => handleAmountChange(index, parseFloat(e.target.value))} /></FormControl><FormMessage /></FormItem>
                    )}/>
                    <FormField control={form.control} name={currencyFieldName as any} render={({ field }) => (
                        <FormItem className="col-span-1"><FormLabel>Currency</FormLabel>
                            <Select onValueChange={(v) => { field.onChange(v); handleCurrencyChange(index, v); }} value={field.value}>
                                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                <SelectContent>
                                    {allCurrencies.map(curr => <SelectItem key={curr} value={curr}>{curr}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}/>
                     <FormField control={form.control} name={convertedFieldName as any} render={({ field }) => (
                        <FormItem className="col-span-1"><FormLabel>Converted Amount (USD)</FormLabel><FormControl><Input type="number" {...field} className="bg-muted/50" readOnly /></FormControl><FormMessage /></FormItem>
                    )}/>
                </div>
            )
        default:
            return null;
    }
  }


  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
            <div className="flex items-center justify-between">
                <div>
                    <CardTitle>Submit Reimbursement</CardTitle>
                    <CardDescription>Fill out the form below or upload receipts to add line items.</CardDescription>
                </div>
                <Button variant="outline" size="sm">
                    <HelpCircle className="mr-2 h-4 w-4"/>
                    Explain This Page
                </Button>
            </div>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                        <FormItem className="lg:col-span-1">
                            <FormLabel>Report Title *</FormLabel>
                            <FormControl>
                            <Input placeholder="e.g., Q3 Client Trip to SF" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="requestor"
                        render={({ field }) => (
                        <FormItem className="lg:col-span-1">
                            <FormLabel>Submit on behalf of</FormLabel>
                             <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a user" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    <SelectItem value="myself">Myself</SelectItem>
                                    <SelectItem value="alice">Alice</SelectItem>
                                    <SelectItem value="bob">Bob</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="additionalApprover"
                        render={({ field }) => (
                        <FormItem className="lg:col-span-1">
                            <FormLabel className="flex items-center gap-2">
                                <UserPlus className="h-4 w-4 text-muted-foreground" />
                                Additional Approver
                            </FormLabel>
                            <Combobox
                                options={users.map(u => ({ value: u.name, label: u.name }))}
                                value={field.value || ''}
                                onValueChange={field.onChange}
                                placeholder="Select an initial approver..."
                                notFoundText="No user found."
                            />
                            <FormMessage />
                        </FormItem>
                        )}
                    />
                </div>
              
                <div>
                    <Label>Expense Line Items</Label>
                    <div className="mt-2 space-y-4">
                        {fields.map((field, index) => (
                            <div key={field.id} className="rounded-lg border bg-background p-4 space-y-4 relative">
                                <Button variant="ghost" size="icon" className="absolute top-2 right-2" onClick={() => remove(index)}>
                                    <Trash2 className="h-4 w-4 text-destructive"/>
                                </Button>
                               <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                    <div className="space-y-4">
                                        {formTemplateFields.filter(f => f.group === 'primary').map(f => renderFormField(f, index))}
                                    </div>
                                    <div className="space-y-4">
                                        {formTemplateFields.filter(f => f.group === 'secondary').map(f => renderFormField(f, index))}
                                    </div>
                               </div>
                            </div>
                        ))}
                    </div>

                    <FormMessage>{form.formState.errors.lineItems?.message || form.formState.errors.lineItems?.root?.message}</FormMessage>
                </div>

                <div className="flex justify-between items-center gap-2 mt-2">
                    <div className="flex gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => append({ transactionDate: new Date(), merchant: '', category: '', amount: 0, tax: undefined, description: '', note: '', currency: 'USD', convertedAmount: 0 })}>
                            <PlusCircle className="mr-2 h-4 w-4"/> Add Item
                        </Button>
                         <Button asChild variant="outline" size="sm">
                            <label className="cursor-pointer flex items-center">
                                {isAutofilling ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Upload className="mr-2 h-4 w-4" />}
                                Add via Receipt
                                <input type="file" className="hidden" onChange={handleFileChange} accept="image/*,application/pdf" disabled={isAutofilling}/>
                            </label>
                        </Button>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-muted-foreground">Total Amount (USD)</p>
                        <p className="text-xl font-bold">${totalAmount.toFixed(2)}</p>
                    </div>
                </div>

                <Button type="submit" className="w-full mt-6" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                    Submit Reimbursement
                </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
      
      <div className="space-y-6">
        <Card>
            <CardHeader>
                <CardTitle>My Reimbursements</CardTitle>
                <CardDescription>A log of your submitted reimbursement requests.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Merchant</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead className="text-right">Converted Amount (USD)</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                          <TableRow><TableCell colSpan={5} className="text-center">Loading...</TableCell></TableRow>
                        ) : (
                          transactions.filter(t => t.requestor === "myself").map(txn => (
                              <TableRow key={txn.id}>
                                  <TableCell className="font-medium">{txn.merchant}</TableCell>
                                  <TableCell>{format(new Date(txn.transactionDate), "PPP")}</TableCell>
                                  <TableCell>
                                    <Badge variant={
                                        txn.status === 'Paid' || txn.status === 'Approved' ? 'default' :
                                        txn.status === 'Pending' ? 'secondary' : 'destructive'
                                    }
                                    className={cn(
                                        txn.status === 'Paid' || txn.status === 'Approved' ? 'bg-green-500/20 text-green-700 border-transparent' :
                                        txn.status === 'Pending' ? 'bg-yellow-500/20 text-yellow-700 border-transparent' :
                                        'bg-red-500/20 text-red-700 border-transparent'
                                    )}
                                    >
                                        {txn.status}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-right font-mono">{txn.amount.toFixed(2)} {txn.currency}</TableCell>
                                  <TableCell className="text-right font-mono">${txn.convertedAmount.toFixed(2)}</TableCell>
                              </TableRow>
                          ))
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}

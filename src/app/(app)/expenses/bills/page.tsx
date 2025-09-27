
"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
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
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Loader2, Upload, FileText, ChevronLeft, ChevronRight, UserPlus, Bot } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { autoFillFormDataFromAttachment } from "@/ai/flows/auto-fill-form-data-from-attachment";
import { addReimbursement, Reimbursement } from "@/services/reimbursement";
import { getTaxRates, TaxRate } from "@/services/tax";
import { getVendors, addVendor, Vendor } from "@/services/vendors";
import { Combobox } from "@/components/ui/combobox";
import { addAuditLog } from "@/services/audit";
import { getUsers, type User } from "@/services/users";
import { Alert, AlertDescription } from "@/components/ui/alert";

const formSchema = z.object({
  vendor: z.string().min(1, "Vendor is required."),
  invoiceNumber: z.string().min(1, "Invoice number is required."),
  invoiceDate: z.date({ required_error: "Invoice date is required." }),
  dueDate: z.date({ required_error: "Due date is required." }),
  poNumber: z.string().optional(),
  invoiceAmount: z.coerce.number().positive(),
  currency: z.string().min(1, "Currency is required."),
  tax: z.string().optional(),
  convertedAmount: z.coerce.number().optional(),
  budget: z.string().optional(),
  category: z.string().min(1, "Category is required."),
  notes: z.string().optional(),
  requestor: z.string().min(1, "Requestor is required."),
  additionalApprover: z.string().optional(),
  invoiceFile: z.any().optional(),
  supportingDocs: z.any().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const steps = [
    { id: '01', name: 'Invoice Details' },
    { id: '02', name: 'Additional Details' },
    { id: '03', name: 'Review' },
]

const allCurrencies = [
    { value: "USD", label: "USD - United States Dollar" }, { value: "EUR", label: "EUR - Euro" }, { value: "GBP", label: "GBP - British Pound" }, { value: "JPY", label: "JPY - Japanese Yen" }, { value: "SGD", label: "SGD - Singapore Dollar" }, { value: "CNY", label: "CNY - Chinese Yuan" }, { value: "HKD", label: "HKD - Hong Kong Dollar" }, { value: "KRW", label: "KRW - South Korean Won" }, { value: "INR", label: "INR - Indian Rupee" }, { value: "AUD", label: "AUD - Australian Dollar" }, { value: "CAD", label: "CAD - Canadian Dollar" }, { value: "CHF", label: "CHF - Swiss Franc" }, { value: "MYR", label: "MYR - Malaysian Ringgit" }, { value: "THB", label: "THB - Thai Baht" }, { value: "PHP", label: "PHP - Philippine Peso" }, { value: "VND", label: "VND - Vietnamese Dong" }
];

const mockFxRates: Record<string, number> = {
    // NOTE: Rates are expressed as units of foreign currency per 1 unit of base currency (USD)
    "USD": 1.0, "EUR": 0.92, "GBP": 0.78, "JPY": 157.0, "SGD": 1.35, "MYR": 4.70, "CNY": 7.25, "AUD": 1.50, "CAD": 1.37, "CHF": 0.90, "HKD": 7.81,
};


export default function BillsPage() {
    const { toast } = useToast();
    const searchParams = useSearchParams();
    const [currentStep, setCurrentStep] = useState(0);
    const [isAutofilling, setIsAutofilling] = useState(false);
    const [filePreview, setFilePreview] = useState<string | null>(null);
    const [fileName, setFileName] = useState<string | null>(null);
    const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [categorySuggestion, setCategorySuggestion] = useState<string | null>(null);

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            requestor: "myself",
            currency: "USD",
            invoiceAmount: 0,
            convertedAmount: 0,
        },
    });

    useEffect(() => {
        const fetchInitialData = async () => {
            const [rates, fetchedVendors, fetchedUsers] = await Promise.all([
                getTaxRates(),
                getVendors(),
                getUsers()
            ]);
            setTaxRates(rates);
            setVendors(fetchedVendors);
            setUsers(fetchedUsers);
        }
        fetchInitialData();
    }, [])
    
    const watchedVendor = form.watch('vendor');
    
    useEffect(() => {
        if(watchedVendor) {
            const selectedVendor = vendors.find(v => v.name === watchedVendor);
            if (selectedVendor) {
                form.setValue('currency', selectedVendor.defaultCurrency);
            }
        }
    }, [watchedVendor, vendors, form]);

    useEffect(() => {
        const vendor = searchParams.get('vendor');
        const invoiceAmount = searchParams.get('invoiceAmount');
        const currency = searchParams.get('currency');
        const invoiceDate = searchParams.get('invoiceDate');

        if(vendor) form.setValue('vendor', vendor);
        if(invoiceAmount) form.setValue('invoiceAmount', parseFloat(invoiceAmount));
        if(currency) form.setValue('currency', currency);
        if(invoiceDate) form.setValue('invoiceDate', new Date(invoiceDate));

        // If we have a vendor description, let's ask the AI to categorize it.
        if (vendor && !searchParams.get('invoiceFile')) {
            handlePredictCategory(vendor);
        }

    }, [searchParams, form, toast]);

    const handlePredictCategory = async (vendorName: string) => {
        setIsAutofilling(true);
        setCategorySuggestion(null);
        try {
            const result = await autoFillFormDataFromAttachment({
                description: vendorName,
                formFields: ["category"],
            });
            if (result.category) {
                setCategorySuggestion(result.category);
                await addAuditLog({
                    user: "AI Assistant",
                    action: "AI_PREDICTION",
                    entityType: "Bill",
                    entityId: "new_bill",
                    details: `AI predicted category '${result.category}' for vendor '${vendorName}'.`,
                } as any);
            }
        } catch (error) {
            console.error("AI Category Prediction Error:", error);
        } finally {
            setIsAutofilling(false);
        }
    };
    
    const handleApplySuggestion = async () => {
        if (categorySuggestion) {
            form.setValue('category', categorySuggestion);
            await addAuditLog({
                user: "admin@example.com",
                action: "AI_ACTION_ACCEPTED",
                entityType: "Bill",
                entityId: "new_bill",
                details: `User accepted AI category suggestion: '${categorySuggestion}'.`,
            } as any);
            toast({ title: "AI Suggestion Applied", description: `Category set to "${categorySuggestion}".` });
            setCategorySuggestion(null);
        }
    };


    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setFileName(file.name);
        setIsAutofilling(true);
        toast({ title: "AI Autofill", description: "Analyzing invoice..." });
        
        const reader = new FileReader();
        reader.onload = async (event) => {
            const dataUri = event.target?.result as string;
            setFilePreview(dataUri);
            
            try {
                const result = await autoFillFormDataFromAttachment({ 
                    attachmentDataUri: dataUri, 
                    formFields: ["vendor", "invoiceNumber", "invoiceDate", "dueDate", "invoiceAmount", "category", "tax", "currency"] 
                });

                Object.entries(result).forEach(([key, value]) => {
                    if (value) {
                        if (key === 'invoiceDate' || key === 'dueDate') {
                            const date = new Date(value);
                            if (!isNaN(date.getTime())) {
                                form.setValue(key as any, date);
                            }
                        } else if (key === 'invoiceAmount') {
                            form.setValue(key as any, parseFloat(value));
                        } else {
                            form.setValue(key as any, value);
                        }
                    }
                });

                 toast({ title: "AI Autofill", description: "Invoice details populated. Please review." });
            } catch (error) {
                 toast({ title: "AI Error", description: "Could not auto-fill details from invoice.", variant: "destructive" });
                 console.error("AI Autofill Error:", error);
            } finally {
                setIsAutofilling(false);
            }
        };
        reader.readAsDataURL(file);
    };

    const next = async () => {
        const fieldsToValidate: (keyof FormValues)[] = currentStep === 0 
            ? ["vendor", "invoiceNumber", "invoiceDate", "dueDate", "invoiceAmount", "currency"]
            : ["category", "requestor"];

        const isValid = await form.trigger(fieldsToValidate);
        if (isValid) {
            setCurrentStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
        }
    }

    const prev = () => {
        setCurrentStep((prev) => (prev > 0 ? prev - 1 : prev));
    }

    async function onSubmit(values: FormValues) {
        const billData: Omit<Reimbursement, 'id'> = {
            requestor: values.requestor,
            merchant: values.vendor,
            amount: values.invoiceAmount,
            transactionDate: values.invoiceDate.toISOString(),
            category: values.category,
            description: values.notes,
            status: 'Pending',
            type: 'Bill' as any,
            currency: values.currency,
            convertedAmount: values.convertedAmount || values.invoiceAmount,
        };
        
        const newBill = await addReimbursement(billData);
        
        let auditDetails = `Submitted bill for ${values.vendor} totaling ${values.invoiceAmount} ${values.currency}.`;
        if (values.additionalApprover) {
            auditDetails += ` Routed to ${values.additionalApprover} for initial approval.`;
        }

        await addAuditLog({
            user: "admin@example.com",
            action: "SUBMIT",
            entityType: "Bill",
            entityId: newBill.id,
            details: auditDetails,
        } as any);

        toast({
            title: "Bill Submitted",
            description: `Bill from ${values.vendor} for ${values.invoiceAmount} ${values.currency} has been submitted.`,
        });
        form.reset();
        setCurrentStep(0);
        setFilePreview(null);
        setFileName(null);
    }
    
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card>
                <CardHeader>
                    <CardTitle>Submit a Bill Payment</CardTitle>
                    <CardDescription>Follow the steps to submit a vendor bill for payment.</CardDescription>
                </CardHeader>
                <CardContent>
                    {/* Progress Indicator */}
                    <nav aria-label="Progress">
                        <ol role="list" className="space-y-4 md:flex md:space-x-8 md:space-y-0 mb-8">
                            {steps.map((step, index) => (
                            <li key={step.name} className="md:flex-1">
                                {currentStep > index ? (
                                <div className="group flex w-full flex-col border-l-4 border-primary py-2 pl-4 transition-colors md:border-l-0 md:border-t-4 md:pb-0 md:pl-0 md:pt-4">
                                    <span className="text-sm font-medium text-primary transition-colors ">{step.id}</span>
                                    <span className="text-sm font-medium">{step.name}</span>
                                </div>
                                ) : currentStep === index ? (
                                <div
                                    className="flex w-full flex-col border-l-4 border-primary py-2 pl-4 md:border-l-0 md:border-t-4 md:pb-0 md:pl-0 md:pt-4"
                                    aria-current="step"
                                >
                                    <span className="text-sm font-medium text-primary">{step.id}</span>
                                    <span className="text-sm font-medium">{step.name}</span>
                                </div>
                                ) : (
                                <div className="group flex w-full flex-col border-l-4 border-gray-200 py-2 pl-4 transition-colors md:border-l-0 md:border-t-4 md:pb-0 md:pl-0 md:pt-4">
                                    <span className="text-sm font-medium text-gray-500 transition-colors">{step.id}</span>
                                    <span className="text-sm font-medium">{step.name}</span>
                                </div>
                                )}
                            </li>
                            ))}
                        </ol>
                    </nav>

                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                            {/* Step 1: Invoice Details */}
                            <div className={cn(currentStep !== 0 && "hidden")}>
                                <div className="space-y-4">
                                    <FormField
                                        control={form.control}
                                        name="invoiceFile"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Upload Invoice</FormLabel>
                                            <FormControl>
                                            <Button asChild variant="outline" className="w-full">
                                                <label className="cursor-pointer flex items-center justify-center gap-2">
                                                    {isAutofilling ? (
                                                        <>
                                                        <Loader2 className="h-4 w-4 animate-spin"/>
                                                        <span>Pre-filling with AI...</span>
                                                        </>
                                                    ): (
                                                        <>
                                                        <Upload className="h-4 w-4" />
                                                        <span>{fileName || "Upload Invoice for AI Autofill"}</span>
                                                        </>
                                                    )}
                                                
                                                <input type="file" className="hidden" onChange={handleFileChange} accept="image/*,application/pdf" disabled={isAutofilling}/>
                                                </label>
                                            </Button>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                     <p className="text-sm text-center text-muted-foreground p-2 rounded-md bg-muted">
                                        Fields below are pre-filled from your uploaded invoice.
                                    </p>
                                    <FormField
                                        control={form.control}
                                        name="vendor"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Vendor *</FormLabel>
                                                <Combobox
                                                    options={vendors.map(v => ({ value: v.name, label: v.name }))}
                                                    value={field.value}
                                                    onValueChange={field.onChange}
                                                    placeholder="Select a vendor..."
                                                    notFoundText="No vendor found."
                                                />
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                    <FormField control={form.control} name="invoiceNumber" render={({ field }) => (<FormItem><FormLabel>Invoice Number *</FormLabel><FormControl><Input placeholder="e.g., INV-12345" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                    <div className="grid grid-cols-2 gap-4">
                                        <FormField control={form.control} name="invoiceDate" render={({ field }) => (<FormItem className="flex flex-col"><FormLabel>Invoice Date *</FormLabel><Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>{field.value ? format(field.value, "PPP") : (<span>Pick a date</span>)}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" /></Button></FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover><FormMessage /></FormItem>)} />
                                        <FormField control={form.control} name="dueDate" render={({ field }) => (<FormItem className="flex flex-col"><FormLabel>Due Date *</FormLabel><Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>{field.value ? format(field.value, "PPP") : (<span>Pick a date</span>)}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" /></Button></FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover><FormMessage /></FormItem>)} />
                                    </div>
                                    <FormField control={form.control} name="poNumber" render={({ field }) => (<FormItem><FormLabel>PO Number</FormLabel><FormControl><Input placeholder="Optional" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                    <div className="grid grid-cols-2 gap-4">
                                         <FormField control={form.control} name="invoiceAmount" render={({ field }) => (<FormItem><FormLabel>Invoice Amount *</FormLabel><FormControl><Input type="number" placeholder="0.00" {...field} onChange={e => field.onChange(parseFloat(e.target.value))} /></FormControl><FormMessage /></FormItem>)} />
                                         <FormField
                                            control={form.control}
                                            name="currency"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Currency *</FormLabel>
                                                    <Select onValueChange={field.onChange} value={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger><SelectValue/></SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {allCurrencies.map(c => <SelectItem key={c.value} value={c.value}>{c.value}</SelectItem>)}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage />
                                                </FormItem>
                                            )} 
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <FormField
                                            control={form.control}
                                            name="tax"
                                            render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Tax</FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger><SelectValue placeholder="Select tax rate" /></SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {taxRates.map(rate => <SelectItem key={rate.id} value={rate.name}>{rate.name} ({rate.rate})</SelectItem>)}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                            )}
                                        />
                                        <FormField control={form.control} name="convertedAmount" render={({ field }) => (<FormItem><FormLabel>Converted Amount (USD)</FormLabel><FormControl><Input type="number" placeholder="0.00" value={((form.watch("invoiceAmount") || 0) / (mockFxRates[form.watch("currency")] || 1)) || 0} readOnly className="bg-muted" /></FormControl><FormMessage /></FormItem>)} />
                                    </div>
                                </div>
                            </div>
                           
                            {/* Step 2: Additional Details */}
                             <div className={cn(currentStep !== 1 && "hidden")}>
                                <div className="space-y-4">
                                     <FormField
                                        control={form.control}
                                        name="category"
                                        render={({ field }) => (
                                            <FormItem>
                                                <div className="flex items-center justify-between">
                                                    <FormLabel>Category *</FormLabel>
                                                     <Button 
                                                        type="button" 
                                                        variant="ghost" 
                                                        size="sm" 
                                                        onClick={() => handlePredictCategory(watchedVendor)}
                                                        disabled={isAutofilling || !watchedVendor}
                                                    >
                                                        {isAutofilling ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Bot className="mr-2 h-4 w-4"/>}
                                                        Ask AI
                                                    </Button>
                                                </div>
                                                <Select onValueChange={field.onChange} value={field.value} key={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger><SelectValue placeholder="Select a category"/></SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="software">Software</SelectItem>
                                                        <SelectItem value="marketing">Marketing</SelectItem>
                                                        <SelectItem value="office-supplies">Office Supplies</SelectItem>
                                                        <SelectItem value="travel">Travel</SelectItem>
                                                        <SelectItem value="meals">Meals</SelectItem>
                                                        <SelectItem value="utilities">Utilities</SelectItem>
                                                        <SelectItem value="other">Other</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                {categorySuggestion && (
                                                    <Alert>
                                                        <Bot className="h-4 w-4"/>
                                                        <AlertDescription className="flex items-center justify-between">
                                                            <span>AI suggests: <strong>{categorySuggestion}</strong></span>
                                                            <Button type="button" size="sm" onClick={handleApplySuggestion}>Apply</Button>
                                                        </AlertDescription>
                                                    </Alert>
                                                )}
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                     <FormField
                                        control={form.control}
                                        name="budget"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Budget</FormLabel>
                                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger><SelectValue placeholder="Select a budget (optional)"/></SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="main-team">Main Team</SelectItem>
                                                        <SelectItem value="q3-marketing">Q3 Marketing</SelectItem>
                                                        <SelectItem value="eng-infra">Eng-Infra</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                     <FormField
                                        control={form.control}
                                        name="requestor"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Submit on behalf of *</FormLabel>
                                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger><SelectValue /></SelectTrigger>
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
                                        <FormItem>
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
                                     <FormField control={form.control} name="notes" render={({ field }) => (<FormItem><FormLabel>Notes</FormLabel><FormControl><Textarea placeholder="Add any relevant notes..." {...field} /></FormControl><FormMessage /></FormItem>)} />
                                     <FormField
                                        control={form.control}
                                        name="supportingDocs"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Supporting Documents</FormLabel>
                                            <FormControl>
                                            <Button asChild variant="outline" className="w-full">
                                                <label className="cursor-pointer flex items-center justify-center gap-2">
                                                    <Upload className="h-4 w-4" />
                                                    <span>Upload Contracts, POs, etc.</span>
                                                <input type="file" multiple className="hidden" />
                                                </label>
                                            </Button>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                </div>
                            </div>


                            {/* Step 3: Review */}
                            <div className={cn(currentStep !== 2 && "hidden")}>
                                <div className="space-y-6">
                                    <h3 className="text-lg font-medium">Review Submission</h3>
                                    <div className="space-y-4 rounded-md border p-4">
                                        <h4 className="font-semibold">Invoice Details</h4>
                                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                                            <p><span className="text-muted-foreground">Vendor:</span> {form.watch("vendor")}</p>
                                            <p><span className="text-muted-foreground">Inv Number:</span> {form.watch("invoiceNumber")}</p>
                                            <p><span className="text-muted-foreground">Inv Date:</span> {form.watch("invoiceDate")?.toLocaleDateString()}</p>
                                            <p><span className="text-muted-foreground">Due Date:</span> {form.watch("dueDate")?.toLocaleDateString()}</p>
                                            <p><span className="text-muted-foreground">Amount:</span> {form.watch("invoiceAmount")} {form.watch("currency")}</p>
                                            <p><span className="text-muted-foreground">PO Number:</span> {form.watch("poNumber") || "N/A"}</p>
                                        </div>
                                    </div>
                                     <div className="space-y-4 rounded-md border p-4">
                                        <h4 className="font-semibold">Additional Details</h4>
                                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                                            <p><span className="text-muted-foreground">Category:</span> {form.watch("category")}</p>
                                            <p><span className="text-muted-foreground">Budget:</span> {form.watch("budget") || "N/A"}</p>
                                            <p><span className="text-muted-foreground">Requestor:</span> {form.watch("requestor")}</p>
                                            <p><span className="text-muted-foreground">Approver:</span> {form.watch("additionalApprover") || "Standard Flow"}</p>
                                            <p><span className="text-muted-foreground">Notes:</span> {form.watch("notes") || "N/A"}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                           

                            {/* Navigation Buttons */}
                            <div className="flex justify-between pt-4">
                                {currentStep > 0 ? (
                                    <Button type="button" variant="outline" onClick={prev}>
                                        <ChevronLeft className="h-4 w-4 mr-2" />
                                        Previous
                                    </Button>
                                ) : <div/> }
                                {currentStep < steps.length - 1 ? (
                                    <Button type="button" onClick={next} className="ml-auto">
                                        Next
                                        <ChevronRight className="h-4 w-4 ml-2" />
                                    </Button>
                                ) : (
                                     <Button type="submit" className="ml-auto" disabled={form.formState.isSubmitting}>
                                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                                        Submit Bill
                                    </Button>
                                )}
                            </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <CardTitle>File Preview</CardTitle>
                    <CardDescription>Your uploaded invoice will be shown here.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex h-full min-h-[500px] items-center justify-center rounded-md border-2 border-dashed">
                        {filePreview ? (
                            <object data={filePreview} type="application/pdf" width="100%" height="100%">
                               <img src={filePreview} alt="Invoice Preview" className="max-h-full max-w-full object-contain" />
                            </object>
                        ) : (
                            <div className="text-center text-muted-foreground">
                                <FileText className="mx-auto h-12 w-12" />
                                <p className="mt-2">Upload an invoice to see a preview.</p>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

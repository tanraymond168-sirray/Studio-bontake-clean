

"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, PlusCircle, CalendarIcon, Trash2, ArrowLeft, Send, HelpCircle, FileClock } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Textarea } from "@/components/ui/textarea";
import { format, formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { getCustomers, type Customer } from "@/services/customers";
import { addAuditLog } from "@/services/audit";
import { addReimbursement, getReimbursements, Reimbursement, updateTransactionStatus } from "@/services/reimbursement";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getCompanyProfile, type CompanyProfile } from "@/services/company";
import { DateRange } from "react-day-picker";
import { useUser } from "@/contexts/user-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const lineItemSchema = z.object({
  description: z.string().min(1, "Description is required."),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1."),
  price: z.coerce.number().positive("Price must be positive."),
});

const invoiceSchema = z.object({
  customer: z.string({ required_error: "Please select a customer." }),
  issueDate: z.date({ required_error: "Issue date is required." }),
  dueDate: z.date({ required_error: "Due date is required." }),
  lineItems: z.array(lineItemSchema).min(1, "At least one line item is required."),
  notes: z.string().optional(),
  currency: z.string().optional(),
});

type InvoiceFormValues = z.infer<typeof invoiceSchema>;

// Invoice type definition from the page data
type Invoice = Reimbursement & {
    customer: string,
    total: number,
    dueDate: string,
    lineItems?: z.infer<typeof lineItemSchema>[]
};


const InvoiceForm = ({
  onSave,
  customers,
  onOpenChange,
  invoice
}: {
  onSave: (values: InvoiceFormValues, id?: string) => void,
  customers: Customer[],
  onOpenChange: (open: boolean) => void,
  invoice?: Invoice | null
}) => {
     const form = useForm<InvoiceFormValues>({
        resolver: zodResolver(invoiceSchema),
        defaultValues: {
            customer: invoice?.customer || '',
            issueDate: invoice ? new Date(invoice.transactionDate) : new Date(),
            dueDate: invoice ? new Date(invoice.dueDate) : new Date(new Date().setDate(new Date().getDate() + 30)),
            lineItems: invoice?.lineItems || [{ description: "", quantity: 1, price: 0 }],
            notes: invoice?.description || '',
            currency: invoice?.currency || 'USD',
        }
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "lineItems",
    });
    
    const watchedCustomer = form.watch('customer');

    React.useEffect(() => {
        if(watchedCustomer) {
            const selectedCustomer = customers.find(c => c.name === watchedCustomer);
            if (selectedCustomer) {
                form.setValue('currency', selectedCustomer.defaultCurrency);
            }
        }
    }, [watchedCustomer, customers, form]);

    const lineItems = form.watch('lineItems');
    const grandTotal = lineItems.reduce((total, item) => total + (item.quantity * item.price), 0);
    const currency = form.watch('currency');

    const onSubmit = (values: InvoiceFormValues) => {
        onSave(values, invoice?.id);
        onOpenChange(false);
    }
    
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField
                        control={form.control}
                        name="customer"
                        render={({ field }) => (
                            <FormItem className="md:col-span-1">
                                <FormLabel>Customer</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger><SelectValue placeholder="Select a customer..." /></SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {customers.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                     <div className="md:col-span-2 grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="issueDate" render={({ field }) => (<FormItem className="flex flex-col"><FormLabel>Issue Date</FormLabel><Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>{field.value ? format(field.value, "PPP") : (<span>Pick a date</span>)}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" /></Button></FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover><FormMessage /></FormItem>)} />
                        <FormField control={form.control} name="dueDate" render={({ field }) => (<FormItem className="flex flex-col"><FormLabel>Due Date</FormLabel><Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>{field.value ? format(field.value, "PPP") : (<span>Pick a date</span>)}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" /></Button></FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover><FormMessage /></FormItem>)} />
                    </div>
                </div>
                <div className="space-y-2">
                    <Label>Line Items</Label>
                     <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-1/2">Description</TableHead>
                                    <TableHead>Qty</TableHead>
                                    <TableHead>Price</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                    <TableHead className="w-12"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {fields.map((field, index) => (
                                    <TableRow key={field.id}>
                                        <TableCell>
                                            <FormField control={form.control} name={`lineItems.${index}.description`} render={({ field }) => (<Input {...field} placeholder="Item or service description" />)} />
                                        </TableCell>
                                        <TableCell>
                                            <FormField control={form.control} name={`lineItems.${index}.quantity`} render={({ field }) => (<Input type="number" {...field} className="w-16 text-center" />)} />
                                        </TableCell>
                                        <TableCell>
                                            <FormField control={form.control} name={`lineItems.${index}.price`} render={({ field }) => (<Input type="number" {...field} className="w-24 text-right" placeholder="0.00" />)} />
                                        </TableCell>
                                        <TableCell className="text-right font-mono">
                                            ${(lineItems[index]?.quantity * lineItems[index]?.price || 0).toFixed(2)}
                                        </TableCell>
                                        <TableCell>
                                            {fields.length > 1 && (
                                                <Button variant="ghost" size="icon" onClick={() => remove(index)}>
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={() => append({ description: '', quantity: 1, price: 0 })}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Item
                    </Button>
                </div>
                 <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                            <Textarea
                            placeholder="Add any notes for the customer, e.g., payment terms."
                            className="resize-none"
                            {...field}
                            />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                <div className="flex justify-end items-center gap-4 pt-4">
                    <span className="text-lg font-bold">Grand Total ({currency})</span>
                    <span className="text-lg font-bold font-mono">${grandTotal.toFixed(2)}</span>
                </div>
                <DialogFooter className="!mt-8">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button type="submit">Save Invoice</Button>
                </DialogFooter>
            </form>
        </Form>
    )
}

const ViewInvoiceDialog = ({ invoice, isOpen, onOpenChange, companyProfile }: { invoice: Invoice | null; isOpen: boolean; onOpenChange: (open: boolean) => void; companyProfile: CompanyProfile | null; }) => {
    if (!invoice || !companyProfile) return null;

    const total = invoice.lineItems?.reduce((acc, item) => acc + (item.quantity * item.price), 0) || invoice.total;
    const brandColor = companyProfile.brandColor || "#000000";

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Invoice Details</DialogTitle>
                    <DialogDescription>
                        A summary of the invoice for {invoice.customer}.
                    </DialogDescription>
                </DialogHeader>
                <Tabs defaultValue="details">
                     <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="details">Invoice Details</TabsTrigger>
                        <TabsTrigger value="communication">Communication History</TabsTrigger>
                    </TabsList>
                    <TabsContent value="details" className="mt-4">
                         <div className="space-y-6 py-4 max-h-[70vh] overflow-y-auto pr-4">
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-3">
                                    <Avatar className="h-12 w-12">
                                        <AvatarImage src={companyProfile.logo || undefined} alt={companyProfile.name} />
                                        <AvatarFallback>{companyProfile.name?.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <h2 className="text-xl font-semibold" style={{ color: brandColor }}>{companyProfile.name}</h2>
                                        <p className="text-xs text-muted-foreground whitespace-pre-wrap">{companyProfile.address}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <h1 className="text-3xl font-bold uppercase" style={{ color: brandColor }}>Invoice</h1>
                                    <p className="text-muted-foreground"># {invoice.id}</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-muted-foreground text-sm mb-1">Billed To</p>
                                    <p className="font-medium">{invoice.customer}</p>
                                </div>
                                <div className="text-right">
                                    <p><span className="text-muted-foreground">Status:</span> <Badge variant="outline" className={cn("border-none ml-2", getInvoiceStatusBadgeClass(invoice.status))}>{invoice.status}</Badge></p>
                                    <p><span className="text-muted-foreground">Issue Date:</span> {format(new Date(invoice.transactionDate), "PPP")}</p>
                                    <p><span className="text-muted-foreground">Due Date:</span> {format(new Date(invoice.dueDate), "PPP")}</p>
                                </div>
                            </div>
                            <Separator />
                            <div className="space-y-2">
                                <Label>Line Items</Label>
                                <div className="rounded-md border">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Description</TableHead>
                                                <TableHead className="text-center">Qty</TableHead>
                                                <TableHead className="text-right">Price</TableHead>
                                                <TableHead className="text-right">Total</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {invoice.lineItems?.map((item, index) => (
                                                <TableRow key={index}>
                                                    <TableCell>{item.description}</TableCell>
                                                    <TableCell className="text-center">{item.quantity}</TableCell>
                                                    <TableCell className="text-right font-mono">${item.price.toFixed(2)}</TableCell>
                                                    <TableCell className="text-right font-mono">${(item.quantity * item.price).toFixed(2)}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                            <div className="flex justify-end items-center pt-4">
                                <div className="w-full max-w-xs space-y-2">
                                    <div className="flex justify-between font-bold text-lg">
                                        <span>Grand Total ({invoice.currency})</span>
                                        <span className="font-mono">${total.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>
                            {invoice.description && (
                                <>
                                    <Separator />
                                    <div className="space-y-2">
                                        <Label>Notes</Label>
                                        <p className="text-sm text-muted-foreground">{invoice.description}</p>
                                    </div>
                                </>
                            )}
                        </div>
                    </TabsContent>
                    <TabsContent value="communication" className="mt-4">
                        <div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto pr-4">
                            {invoice.communications && invoice.communications.length > 0 ? (
                                invoice.communications.map((comm, index) => (
                                    <div key={index} className="flex items-start gap-3 p-3 bg-muted rounded-md text-sm">
                                        <FileClock className="h-4 w-4 mt-1 text-muted-foreground" />
                                        <div>
                                            <p className="font-semibold">Level {comm.level} Reminder Sent</p>
                                            <p className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(comm.date), { addSuffix: true })}</p>
                                            <p className="mt-1">{comm.notes}</p>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="flex flex-col items-center justify-center text-center text-muted-foreground h-48 border-2 border-dashed rounded-md">
                                    <p>No communication history found.</p>
                                </div>
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const getInvoiceStatusBadgeClass = (status: string) => {
    switch (status) {
        case 'Paid':
            return 'bg-green-500/20 text-green-700';
        case 'Sent':
            return 'bg-blue-500/20 text-blue-700';
        case 'Pending':
            return 'bg-yellow-500/20 text-yellow-700';
        case 'Overdue':
            return 'bg-red-500/20 text-red-700';
        default:
            return 'bg-gray-500/20 text-gray-700';
    }
}

export default function InvoicingPage() {
    const { companyId, user } = useUser();
    const { toast } = useToast();
    const [customers, setCustomers] = React.useState<Customer[]>([]);
    const [invoices, setInvoices] = React.useState<Invoice[]>([]);
    const [companyProfile, setCompanyProfile] = React.useState<CompanyProfile | null>(null);
    const [isFormOpen, setIsFormOpen] = React.useState(false);
    const [isDetailsOpen, setIsDetailsOpen] = React.useState(false);
    const [selectedInvoice, setSelectedInvoice] = React.useState<Invoice | null>(null);
    
    // Filter states
    const [searchTerm, setSearchTerm] = React.useState('');
    const [statusFilter, setStatusFilter] = React.useState('all');
    const [customerFilter, setCustomerFilter] = React.useState('all');
    const [creatorFilter, setCreatorFilter] = React.useState('all');
    const [dateFilter, setDateFilter] = React.useState<DateRange | undefined>();

    const filteredInvoices = React.useMemo(() => {
        return invoices.filter(invoice => {
            const customerMatch = searchTerm === '' || invoice.customer.toLowerCase().includes(searchTerm.toLowerCase());
            const statusMatch = statusFilter === 'all' || invoice.status === statusFilter;
            const customerDropdownMatch = customerFilter === 'all' || invoice.customer === customerFilter;
            const creatorMatch = creatorFilter === 'all' || invoice.requestor === creatorFilter;
            const date = new Date(invoice.transactionDate);
            const dateMatch = (!dateFilter?.from || date >= dateFilter.from) && (!dateFilter?.to || date <= dateFilter.to);
            
            return customerMatch && statusMatch && customerDropdownMatch && creatorMatch && dateMatch;
        });
    }, [invoices, searchTerm, statusFilter, customerFilter, creatorFilter, dateFilter]);
    
    const uniqueCreators = React.useMemo(() => {
        return Array.from(new Set(invoices.map(inv => inv.requestor).filter(Boolean))) as string[];
    }, [invoices]);

    const fetchInvoices = React.useCallback(async () => {
        const allTransactions = await getReimbursements(companyId);
        const invoiceData = allTransactions
            .filter(t => t.type === 'Invoice')
            .map(p => ({
                ...p,
                customer: p.merchant,
                total: p.amount,
                dueDate: format(new Date(p.transactionDate).setDate(new Date(p.transactionDate).getDate() + 30), 'yyyy-MM-dd'),
                lineItems: [
                    { description: 'Service A', quantity: 1, price: p.amount * 0.6 },
                    { description: 'Service B', quantity: 2, price: p.amount * 0.2 },
                ]
            }));
        setInvoices(invoiceData);
    }, [companyId]);

    React.useEffect(() => {
        const fetchData = async () => {
            const [customerData, companyData] = await Promise.all([
                getCustomers(companyId),
                getCompanyProfile()
            ]);
            setCustomers(customerData);
            setCompanyProfile(companyData);
        }
        fetchData();
        fetchInvoices();
    }, [companyId, fetchInvoices]);

    const handleSaveInvoice = async (values: InvoiceFormValues, id?: string) => {
        const total = values.lineItems.reduce((acc, item) => acc + (item.quantity * item.price), 0);
        const customer = customers.find(c => c.name === values.customer);
        
        let newInvoice: Reimbursement;
        if(id) {
            newInvoice = { id: id, companyId: companyId, amount: total, merchant: values.customer, transactionDate: values.issueDate.toISOString(), currency: values.currency || customer?.defaultCurrency || 'USD', convertedAmount: total, status: 'Pending', type: 'Invoice', category: 'Sales', description: values.notes || `Invoice for ${values.customer}` };
            setInvoices(prev => prev.map(inv => inv.id === id ? {...inv, ...newInvoice, customer: values.customer, total, dueDate: values.dueDate.toISOString(), lineItems: values.lineItems, description: values.notes } : inv));
        } else {
            newInvoice = await addReimbursement({
                companyId,
                requestor: 'system',
                merchant: values.customer,
                amount: total,
                transactionDate: values.issueDate.toISOString(),
                category: 'Sales',
                description: values.notes || `Invoice for ${values.customer}`,
                status: 'Pending',
                type: 'Invoice',
                currency: values.currency || customer?.defaultCurrency || 'USD',
                convertedAmount: total,
            });
        }
        

        await addAuditLog({
            user: "admin@example.com",
            action: id ? "UPDATE" : "CREATE",
            entityType: "Invoice",
            entityId: newInvoice.id,
            details: `${id ? 'Updated' : 'Created'} invoice ${newInvoice.id} for ${newInvoice.merchant} totaling ${newInvoice.amount.toFixed(2)}`,
        });

        toast({ title: `Invoice ${id ? 'Updated' : 'Created'}`, description: `Invoice ${newInvoice.id} has been saved for ${values.customer}.` });
        fetchInvoices();
        setSelectedInvoice(null);
    };
    
    const handleSendInvoice = async (invoiceId: string) => {
        await updateTransactionStatus(invoiceId, 'Sent');
        await addAuditLog({
            user: "admin@example.com",
            action: "SEND",
            entityType: "Invoice",
            entityId: invoiceId,
            details: `Sent invoice ${invoiceId} to the customer.`,
        });

        await fetchInvoices();
        toast({
            title: "Invoice Sent",
            description: `Invoice ${invoiceId} has been sent to the customer.`,
        });
    }

    const handleDunningNavigate = async (invoiceId: string) => {
        await addAuditLog({
            companyId,
            user: user?.email || 'user@example.com',
            action: 'AR_DUNNING_NAVIGATE',
            entityType: 'Invoice',
            entityId: invoiceId,
            details: `User navigated to Dunning Console for invoice ${invoiceId}.`
        });
    };

    const handleOpenDialog = (invoice: Invoice | null) => {
        setSelectedInvoice(invoice);
        setIsFormOpen(true);
    }
    
    const handleViewDetails = (invoice: Invoice) => {
        setSelectedInvoice(invoice);
        setIsDetailsOpen(true);
    }
    
    const handleClearFilters = () => {
        setSearchTerm('');
        setStatusFilter('all');
        setCustomerFilter('all');
        setCreatorFilter('all');
        setDateFilter({ from: undefined, to: undefined });
    };

    return (
        <Card>
            <CardHeader>
                 <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>Invoicing</CardTitle>
                        <CardDescription>
                            Create and manage customer invoices.
                        </CardDescription>
                    </div>
                     <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm">
                            <HelpCircle className="mr-2 h-4 w-4"/>
                            Explain This Page
                        </Button>
                        <Dialog open={isFormOpen} onOpenChange={(open) => { setIsFormOpen(open); if(!open) setSelectedInvoice(null); }}>
                            <DialogTrigger asChild>
                                <Button onClick={() => handleOpenDialog(null)}>
                                    <PlusCircle className="mr-2 h-4 w-4" /> Create Invoice
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl">
                                <DialogHeader>
                                    <DialogTitle>{selectedInvoice ? 'Edit' : 'Create New'} Invoice</DialogTitle>
                                    <DialogDescription>Fill in the details to create and send a new invoice.</DialogDescription>
                                </DialogHeader>
                                <div className="py-4 max-h-[70vh] overflow-y-auto pr-4">
                                    <InvoiceForm onSave={handleSaveInvoice} customers={customers} onOpenChange={setIsFormOpen} invoice={selectedInvoice} />
                                </div>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                 <div className="space-y-2 mb-4">
                    <div className="flex flex-wrap items-center gap-2">
                        <Input 
                            placeholder="Search by customer..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="max-w-xs flex-1 min-w-[200px]"
                        />
                         <Select value={customerFilter} onValueChange={setCustomerFilter}>
                            <SelectTrigger className="w-full sm:w-[180px]">
                                <SelectValue placeholder="Filter by customer" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Customers</SelectItem>
                                {customers.map(customer => (
                                    <SelectItem key={customer.id} value={customer.name}>{customer.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-full sm:w-[160px]">
                                <SelectValue placeholder="Filter by status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Statuses</SelectItem>
                                <SelectItem value="Pending">Pending</SelectItem>
                                <SelectItem value="Sent">Sent</SelectItem>
                                <SelectItem value="Paid">Paid</SelectItem>
                                <SelectItem value="Overdue">Overdue</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={creatorFilter} onValueChange={setCreatorFilter}>
                            <SelectTrigger className="w-full sm:w-[160px]">
                                <SelectValue placeholder="Filter by creator" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Creators</SelectItem>
                                {uniqueCreators.map(creator => (
                                    <SelectItem key={creator} value={creator}>{creator}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Popover>
                            <PopoverTrigger asChild>
                            <Button
                                id="date"
                                variant={"outline"}
                                className={cn(
                                "w-full sm:w-auto justify-start text-left font-normal",
                                !dateFilter && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {dateFilter?.from ? (
                                dateFilter.to ? (
                                    <>
                                    {format(dateFilter.from, "LLL dd, y")} -{" "}
                                    {format(dateFilter.to, "LLL dd, y")}
                                    </>
                                ) : (
                                    format(dateFilter.from, "LLL dd, y")
                                )
                                ) : (
                                <span>Pick a date range</span>
                                )}
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                initialFocus
                                mode="range"
                                defaultMonth={dateFilter?.from}
                                selected={dateFilter}
                                onSelect={setDateFilter}
                                numberOfMonths={2}
                            />
                            </PopoverContent>
                        </Popover>
                    </div>
                     <div className="flex justify-end">
                        <Button variant="ghost" size="sm" onClick={handleClearFilters}>Clear Filters</Button>
                    </div>
                </div>

                <ViewInvoiceDialog invoice={selectedInvoice} isOpen={isDetailsOpen} onOpenChange={setIsDetailsOpen} companyProfile={companyProfile} />
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Invoice #</TableHead>
                                <TableHead>Customer</TableHead>
                                <TableHead>Issue Date</TableHead>
                                <TableHead>Due Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Creator</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredInvoices.map((invoice) => (
                                <TableRow key={invoice.id}>
                                    <TableCell className="font-medium">{invoice.id}</TableCell>
                                    <TableCell>{invoice.customer}</TableCell>
                                    <TableCell>{format(new Date(invoice.transactionDate), 'yyyy-MM-dd')}</TableCell>
                                    <TableCell>{format(new Date(invoice.dueDate), 'yyyy-MM-dd')}</TableCell>
                                    <TableCell>
                                        <Badge
                                            variant="outline"
                                            className={cn("border-none", getInvoiceStatusBadgeClass(invoice.status))}
                                        >
                                            {invoice.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>{invoice.requestor}</TableCell>
                                    <TableCell className="text-right font-mono">{invoice.total.toFixed(2)} {invoice.currency}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                {invoice.status !== 'Paid' && <DropdownMenuItem onClick={() => handleSendInvoice(invoice.id)} disabled={invoice.status === 'Sent'}><Send className="mr-2 h-4 w-4" /> Send Invoice</DropdownMenuItem>}
                                                {invoice.status === 'Overdue' && (
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/accounting/ar-dunning?invoiceId=${invoice.id}`} onClick={() => handleDunningNavigate(invoice.id)}>
                                                            <Send className="mr-2 h-4 w-4" /> Send Reminder (Dunning)
                                                        </Link>
                                                    </DropdownMenuItem>
                                                )}
                                                <DropdownMenuItem onClick={() => handleOpenDialog(invoice)} disabled={invoice.status === 'Paid'}>Edit</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleViewDetails(invoice)}>View Details</DropdownMenuItem>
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
    );
}



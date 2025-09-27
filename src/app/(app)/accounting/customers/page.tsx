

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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { getCustomers, addCustomer, type Customer } from "@/services/customers";
import { addAuditLog } from "@/services/audit";
import { useUser } from "@/contexts/user-context";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

const allCurrencies = [
    { value: "USD", label: "USD - United States Dollar" }, { value: "EUR", label: "EUR - Euro" }, { value: "GBP", label: "GBP - British Pound" }, { value: "JPY", label: "JPY - Japanese Yen" }, { value: "SGD", label: "SGD - Singapore Dollar" }, { value: "CNY", label: "CNY - Chinese Yuan" }, { value: "HKD", label: "HKD - Hong Kong Dollar" }, { value: "KRW", label: "KRW - South Korean Won" }, { value: "INR", label: "INR - Indian Rupee" }, { value: "AUD", label: "AUD - Australian Dollar" }, { value: "CAD", label: "CAD - Canadian Dollar" }, { value: "CHF", label: "CHF - Swiss Franc" }, { value: "MYR", label: "MYR - Malaysian Ringgit" }, { value: "THB", label: "THB - Thai Baht" }, { value: "PHP", label: "PHP - Philippine Peso" }, { value: "VND", label: "VND - Vietnamese Dong" }
];


const customerSchema = z.object({
  name: z.string().min(2, "Customer name must be at least 2 characters."),
  contactEmail: z.string().email("Please enter a valid email address."),
  contactName: z.string().min(2, "Contact name is required."),
  address: z.string().optional(),
  contactNumber: z.string().optional(),
  defaultCurrency: z.string().optional(),
});

type CustomerFormValues = z.infer<typeof customerSchema>;

const CustomerFormDialog = ({
    customer,
    onSave,
    children,
    isOpen,
    onOpenChange,
}: {
    customer?: Customer;
    onSave: (values: CustomerFormValues, id?: string) => void;
    children: React.ReactNode;
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
}) => {
    const { toast } = useToast();
    const isEditing = !!customer?.id;

    const form = useForm<CustomerFormValues>({
        resolver: zodResolver(customerSchema),
        defaultValues: {
            name: "",
            contactEmail: "",
            contactName: "",
            address: "",
            contactNumber: "",
            defaultCurrency: "USD",
        }
    });

    React.useEffect(() => {
        if (customer && isOpen) {
            form.reset(customer);
        } else if (!isOpen) {
            form.reset({
                name: "",
                contactEmail: "",
                contactName: "",
                address: "",
                contactNumber: "",
                defaultCurrency: "USD",
            });
        }
    }, [customer, isOpen, form]);

    const onSubmit = (values: CustomerFormValues) => {
        onSave(values, customer?.id);
        toast({ title: isEditing ? "Customer Updated" : "Customer Added", description: `${values.name} has been saved.` });
        onOpenChange(false);
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                 {children}
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Customer' : 'Create New Customer'}</DialogTitle>
                    <DialogDescription>{isEditing ? 'Update the details for this customer.' : 'Add a new customer to your system.'}</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField control={form.control} name="name" render={({ field }) => (<FormItem><FormLabel>Customer Name</FormLabel><FormControl><Input placeholder="e.g., Tech Solutions Inc." {...field} /></FormControl><FormMessage /></FormItem>)} />
                        <FormField control={form.control} name="contactEmail" render={({ field }) => (<FormItem><FormLabel>Contact Email</FormLabel><FormControl><Input placeholder="e.g., billing@techsolutions.com" {...field} /></FormControl><FormMessage /></FormItem>)} />
                        <FormField control={form.control} name="contactName" render={({ field }) => (<FormItem><FormLabel>Contact Name</FormLabel><FormControl><Input placeholder="e.g., John Doe" {...field} /></FormControl><FormMessage /></FormItem>)} />
                        <FormField
                            control={form.control}
                            name="defaultCurrency"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Default Currency</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            {allCurrencies.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField control={form.control} name="address" render={({ field }) => (<FormItem><FormLabel>Address</FormLabel><FormControl><Textarea placeholder="e.g., 123 Main St" {...field} className="resize-none" /></FormControl><FormMessage /></FormItem>)} />
                        <FormField control={form.control} name="contactNumber" render={({ field }) => (<FormItem><FormLabel>Contact Number</FormLabel><FormControl><Input placeholder="e.g., +1 123 456 7890" {...field} /></FormControl><FormMessage /></FormItem>)} />
                        <DialogFooter className="!mt-6">
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                            <Button type="submit">Save Customer</Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}

export default function CustomersPage() {
    const { companyId } = useUser();
    const [customers, setCustomers] = React.useState<Customer[]>([]);
    const [editingCustomer, setEditingCustomer] = React.useState<Customer | undefined>(undefined);
    const [isFormOpen, setIsFormOpen] = React.useState(false);
    const [searchTerm, setSearchTerm] = React.useState('');

    React.useEffect(() => {
        const fetchCustomers = async () => {
            const data = await getCustomers(companyId);
            setCustomers(data);
        }
        fetchCustomers();
    }, [companyId]);

    const filteredCustomers = React.useMemo(() => {
        const lowercasedFilter = searchTerm.toLowerCase();
        return customers.filter(customer =>
            customer.name.toLowerCase().includes(lowercasedFilter) ||
            customer.contactEmail.toLowerCase().includes(lowercasedFilter)
        );
    }, [customers, searchTerm]);

    const handleSaveCustomer = async (values: CustomerFormValues, id?: string) => {
        if (id) {
            // Editing existing customer
            // In a real app, this would be an updateCustomer call
            setCustomers(prev => prev.map(c => c.id === id ? { ...c, ...values } : c));
             await addAuditLog({
                user: "admin@example.com",
                action: "UPDATE",
                entityType: "Customer",
                entityId: id,
                details: `Updated customer details for ${values.name}`,
            });
        } else {
            // Adding new customer
            const newCustomer = await addCustomer({
                ...values,
                companyId,
                outstandingBalance: 0.00,
                defaultCurrency: values.defaultCurrency || 'USD'
            });
            setCustomers(prev => [newCustomer, ...prev]);
            await addAuditLog({
                user: "admin@example.com",
                action: "CREATE",
                entityType: "Customer",
                entityId: newCustomer.id,
                details: `Created new customer: ${newCustomer.name}`,
            });
        }
        setEditingCustomer(undefined);
    }
    
    const handleEditClick = (customer: Customer) => {
        setEditingCustomer(customer);
        setIsFormOpen(true);
    }

    const handleAddClick = () => {
        setEditingCustomer(undefined);
        setIsFormOpen(true);
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div>
                        <CardTitle>Customer Management</CardTitle>
                        <CardDescription>Centralize the management of your customer master file for invoicing.</CardDescription>
                    </div>
                     <Button onClick={handleAddClick}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Customer
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="mb-4">
                    <Input 
                        placeholder="Search by Customer Name or Email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                 <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Customer Name</TableHead>
                                <TableHead>Contact Information</TableHead>
                                <TableHead>Default Currency</TableHead>
                                <TableHead>Outstanding Balance (USD)</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredCustomers.map((customer) => (
                                <TableRow key={customer.id}>
                                    <TableCell className="font-medium">{customer.name}</TableCell>
                                    <TableCell>
                                        <div>{customer.contactName}</div>
                                        <div className="text-xs text-muted-foreground">{customer.contactEmail}</div>
                                    </TableCell>
                                    <TableCell className="font-mono">{customer.defaultCurrency}</TableCell>
                                    <TableCell className="font-mono">${customer.outstandingBalance.toFixed(2)}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onSelect={() => handleEditClick(customer)}>Edit</DropdownMenuItem>
                                                <DropdownMenuItem asChild>
                                                    <Link href={`/accounting/invoicing?customer=${encodeURIComponent(customer.name)}`}>
                                                        View Invoices
                                                    </Link>
                                                </DropdownMenuItem>
                                                 <DropdownMenuItem asChild>
                                                    <Link href={`/accounting/general-ledger?search=${encodeURIComponent(customer.name)}`}>
                                                        View Payments & Ledger
                                                    </Link>
                                                </DropdownMenuItem>
                                                <DropdownMenuItem asChild>
                                                    <Link href={`/control/audit-trail?entityType=Customer&entityId=${customer.id}`}>
                                                        View History
                                                    </Link>
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                <CustomerFormDialog
                    customer={editingCustomer}
                    onSave={handleSaveCustomer}
                    isOpen={isFormOpen}
                    onOpenChange={setIsFormOpen}
                >
                    <div className="hidden" />
                </CustomerFormDialog>
            </CardContent>
        </Card>
    );
}

    

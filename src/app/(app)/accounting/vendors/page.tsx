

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
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { getVendors, addVendor, type Vendor } from "@/services/vendors";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";
import { useUser } from "@/contexts/user-context";

const allCurrencies = [
    { value: "USD", label: "USD - United States Dollar" }, { value: "EUR", label: "EUR - Euro" }, { value: "GBP", label: "GBP - British Pound" }, { value: "JPY", label: "JPY - Japanese Yen" }, { value: "SGD", label: "SGD - Singapore Dollar" }, { value: "CNY", label: "CNY - Chinese Yuan" }, { value: "HKD", label: "HKD - Hong Kong Dollar" }, { value: "KRW", label: "KRW - South Korean Won" }, { value: "INR", label: "INR - Indian Rupee" }, { value: "AUD", label: "AUD - Australian Dollar" }, { value: "CAD", label: "CAD - Canadian Dollar" }, { value: "CHF", label: "CHF - Swiss Franc" }, { value: "MYR", label: "MYR - Malaysian Ringgit" }, { value: "THB", label: "THB - Thai Baht" }, { value: "PHP", label: "PHP - Philippine Peso" }, { value: "VND", label: "VND - Vietnamese Dong" }
];


const vendorSchema = z.object({
  legalName: z.string().min(2, "Legal name must be at least 2 characters."),
  dbaName: z.string().optional(),
  tin: z.string().min(1, "Taxpayer ID is required."),
  businessType: z.string().optional(),
  status: z.string().default('Active'),
  w9OnFile: z.boolean().default(false),
  contactName: z.string().min(2, "Contact name is required."),
  contactEmail: z.string().email("Please enter a valid email address."),
  address: z.string().optional(),
  paymentMethod: z.string().optional(),
  defaultCurrency: z.string().optional(),
  paymentDetails: z.string().optional(),
});

type VendorFormValues = z.infer<typeof vendorSchema>;

const AddVendorDialog = ({ onSave, children }: { onSave: (values: VendorFormValues) => void, children: React.ReactNode }) => {
    const [isOpen, setIsOpen] = React.useState(false);

    const form = useForm<VendorFormValues>({
        resolver: zodResolver(vendorSchema),
        defaultValues: {
            legalName: "",
            dbaName: "",
            tin: "",
            businessType: "",
            status: "Active",
            w9OnFile: false,
            contactName: "",
            contactEmail: "",
            address: "",
            paymentMethod: "ach",
            defaultCurrency: "USD",
            paymentDetails: "",
        },
    });

    const onSubmit = (values: VendorFormValues) => {
        onSave(values);
        setIsOpen(false);
        form.reset();
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Add New Vendor</DialogTitle>
                    <DialogDescription>
                        Follow a standardized naming convention to avoid duplicate entries. A W-9 form should be on file before any payments are made.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)}>
                        <Tabs defaultValue="vendor-info">
                             <TabsList className="grid w-full grid-cols-3">
                                <TabsTrigger value="vendor-info">Vendor Info</TabsTrigger>
                                <TabsTrigger value="address-contact">Address & Contact</TabsTrigger>
                                <TabsTrigger value="payment-details">Payment Details</TabsTrigger>
                            </TabsList>
                            <div className="py-6 max-h-[60vh] overflow-y-auto pr-4">
                                <TabsContent value="vendor-info">
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <FormField control={form.control} name="legalName" render={({ field }) => (<FormItem><FormLabel>Vendor Legal Name</FormLabel><FormControl><Input placeholder="e.g., International Business Machines" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                            <FormField control={form.control} name="dbaName" render={({ field }) => (<FormItem><FormLabel>DBA Name</FormLabel><FormControl><Input placeholder="e.g., IBM" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                        </div>
                                         <div className="grid grid-cols-2 gap-4">
                                            <FormField control={form.control} name="tin" render={({ field }) => (<FormItem><FormLabel>Taxpayer ID (TIN/EIN)</FormLabel><FormControl><Input placeholder="XX-XXXXXXX" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                            <FormField
                                                control={form.control}
                                                name="businessType"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Type of Business</FormLabel>
                                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                            <FormControl>
                                                                <SelectTrigger><SelectValue placeholder="Select type..." /></SelectTrigger>
                                                            </FormControl>
                                                            <SelectContent>
                                                                <SelectItem value="corporation">Corporation</SelectItem>
                                                                <SelectItem value="llc">LLC</SelectItem>
                                                                <SelectItem value="sole-proprietor">Sole Proprietor</SelectItem>
                                                                <SelectItem value="other">Other</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4 items-end">
                                             <FormField
                                                control={form.control}
                                                name="status"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Status</FormLabel>
                                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                            <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                                            <SelectContent><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={form.control}
                                                name="w9OnFile"
                                                render={({ field }) => (
                                                    <FormItem className="flex flex-row items-center gap-2 space-y-0">
                                                        <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                                                        <FormLabel className="font-normal">Form W-9 is on file</FormLabel>
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                    </div>
                                </TabsContent>
                                <TabsContent value="address-contact">
                                    <div className="space-y-4">
                                         <FormField control={form.control} name="contactName" render={({ field }) => (<FormItem><FormLabel>Contact Name</FormLabel><FormControl><Input placeholder="e.g., John Appleseed" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                         <FormField control={form.control} name="contactEmail" render={({ field }) => (<FormItem><FormLabel>Contact Email</FormLabel><FormControl><Input placeholder="e.g., john@acme.com" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                         <FormField control={form.control} name="address" render={({ field }) => (<FormItem><FormLabel>Address</FormLabel><FormControl><Textarea placeholder="123 Main Street, San Francisco, CA 94105" className="resize-none" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                    </div>
                                </TabsContent>
                                <TabsContent value="payment-details">
                                     <div className="space-y-4">
                                          <FormField
                                                control={form.control}
                                                name="paymentMethod"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Default Payment Method</FormLabel>
                                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                            <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                                            <SelectContent>
                                                                <SelectItem value="ach">ACH Transfer</SelectItem>
                                                                <SelectItem value="wire">Wire Transfer</SelectItem>
                                                                <SelectItem value="check">Check</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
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
                                            <FormField control={form.control} name="paymentDetails" render={({ field }) => (<FormItem><FormLabel>Payment Details</FormLabel><FormControl><Textarea placeholder="Bank Account Number, SWIFT, etc." className="resize-none" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                     </div>
                                </TabsContent>
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                                <Button type="submit">Save Vendor</Button>
                            </DialogFooter>
                        </Tabs>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}


export default function VendorsPage() {
    const { companyId } = useUser();
    const [vendors, setVendors] = React.useState<Vendor[]>([]);
    const [searchTerm, setSearchTerm] = React.useState('');
    const { toast } = useToast();

    React.useEffect(() => {
        const fetchVendors = async () => {
            const data = await getVendors(companyId);
            setVendors(data);
        }
        fetchVendors();
    }, [companyId]);

    const filteredVendors = React.useMemo(() => {
        const lowercasedFilter = searchTerm.toLowerCase();
        return vendors.filter(vendor => 
            vendor.name.toLowerCase().includes(lowercasedFilter) ||
            vendor.tin.toLowerCase().includes(lowercasedFilter)
        );
    }, [vendors, searchTerm]);

    const handleSaveVendor = async (values: VendorFormValues) => {
        const newVendorData = {
            name: values.legalName,
            contactName: values.contactName,
            contactEmail: values.contactEmail,
            tin: values.tin,
            defaultCurrency: values.defaultCurrency || 'USD',
            paymentDetails: values.paymentDetails,
            companyId,
        }
        const newVendor = await addVendor(newVendorData);
        setVendors(prev => [...prev, newVendor]);
        
        await addAuditLog({
            user: "admin@example.com",
            action: "CREATE",
            entityType: "Vendor",
            entityId: newVendor.id,
            details: `Created new vendor: ${newVendor.name}`,
        });

        toast({ title: "Vendor Added", description: `${values.legalName} has been saved.` });
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div>
                        <CardTitle>Vendor Management</CardTitle>
                        <CardDescription>Create and manage your master vendor file.</CardDescription>
                    </div>
                     <AddVendorDialog onSave={handleSaveVendor}>
                        <Button>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Vendor
                        </Button>
                    </AddVendorDialog>
                </div>
            </CardHeader>
            <CardContent>
                <div className="mb-4">
                    <Input 
                        placeholder="Search by Vendor Name or Taxpayer ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                 <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Vendor Name</TableHead>
                                <TableHead>Contact Information</TableHead>
                                <TableHead>Taxpayer ID (TIN/EIN)</TableHead>
                                <TableHead>Default Currency</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredVendors.map((vendor) => (
                                <TableRow key={vendor.id}>
                                    <TableCell className="font-medium">{vendor.name}</TableCell>
                                    <TableCell>
                                        <div>{vendor.contactName}</div>
                                        <div className="text-xs text-muted-foreground">{vendor.contactEmail}</div>
                                    </TableCell>
                                    <TableCell className="font-mono">{vendor.tin}</TableCell>
                                    <TableCell className="font-mono">{vendor.defaultCurrency}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem>Edit</DropdownMenuItem>
                                                <DropdownMenuItem asChild>
                                                    <Link href={`/expenses/transactions?search=${encodeURIComponent(vendor.name)}`}>View Bills</Link>
                                                </DropdownMenuItem>
                                                <DropdownMenuItem asChild>
                                                    <Link href={`/accounting/general-ledger?search=${encodeURIComponent(vendor.name)}`}>View Payments & Ledger</Link>
                                                </DropdownMenuItem>
                                                <DropdownMenuItem asChild>
                                                    <Link href={`/control/audit-trail?entityType=Vendor&entityId=${vendor.id}`}>View History</Link>
                                                </DropdownMenuItem>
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

    

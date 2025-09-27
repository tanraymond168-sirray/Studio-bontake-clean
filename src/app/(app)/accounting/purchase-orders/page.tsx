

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, PlusCircle, CalendarIcon, Trash2, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { getVendors, type Vendor } from "@/services/vendors";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";
import { DateRange } from "react-day-picker";
import { useRouter } from "next/navigation";

const mockPurchaseOrdersList = [
  { id: 'PO-001', vendor: 'AWS', issueDate: '2024-07-15', total: 850.00, status: 'Billed', owner: 'Admin' },
  { id: 'PO-002', vendor: 'Staples', issueDate: '2024-07-18', total: 95.00, status: 'Approved', owner: 'Admin' },
  { id: 'PO-003', vendor: 'Acme Corp', issueDate: '2024-07-20', total: 1250.75, status: 'Approved', owner: 'Alice' },
  { id: 'PO-004', vendor: 'Dell', issueDate: '2024-07-22', total: 5500.00, status: 'Pending Approval', owner: 'Bob' },
  { id: 'PO-005', vendor: 'Gusto', issueDate: '2024-07-25', total: 2000.00, status: 'Draft', owner: 'Charlie' },
  { id: 'PO-006', vendor: 'Marriott', issueDate: '2024-07-28', total: 1800.00, status: 'Closed', owner: 'Alice' },
];


const lineItemSchema = z.object({
  description: z.string().min(1, "Description is required."),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1."),
  price: z.coerce.number().positive("Price must be positive."),
});

const poSchema = z.object({
  vendor: z.string({ required_error: "Please select a vendor." }),
  issueDate: z.date({ required_error: "Issue date is required." }),
  lineItems: z.array(lineItemSchema).min(1, "At least one line item is required."),
  shippingAddress: z.string().optional(),
  notes: z.string().optional(),
});

type POFormValues = z.infer<typeof poSchema>;

const CreatePODialog = ({ onSave, children, vendors }: { onSave: (po: any) => void, children: React.ReactNode, vendors: Vendor[] }) => {
    const { toast } = useToast();
    const [isOpen, setIsOpen] = React.useState(false);

    const form = useForm<POFormValues>({
        resolver: zodResolver(poSchema),
        defaultValues: {
            issueDate: new Date(),
            lineItems: [{ description: "", quantity: 1, price: 0 }],
        }
    });
    
    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "lineItems",
    });
    
    const lineItems = form.watch('lineItems');
    const grandTotal = lineItems.reduce((total, item) => total + (item.quantity * item.price), 0);

    const onSubmit = (values: POFormValues) => {
        const total = values.lineItems.reduce((acc, item) => acc + (item.quantity * item.price), 0);
        const newPO = {
            ...values,
            id: `PO-${String(mockPurchaseOrdersList.length + 5).padStart(3, '0')}`,
            total,
            status: 'Draft',
            owner: 'Admin', // Or current user
        };
        onSave(newPO);
        toast({ title: "Purchase Order Created", description: `PO ${newPO.id} has been created for ${newPO.vendor}.` });
        form.reset();
        setIsOpen(false);
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                {children}
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl">
                 <DialogHeader>
                    <DialogTitle>Create New Purchase Order</DialogTitle>
                    <DialogDescription>
                        Fill in the details to create a new PO. Line items will be calculated automatically.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <FormField
                                control={form.control}
                                name="vendor"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Vendor</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger><SelectValue placeholder="Select a vendor..." /></SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {vendors.map(v => <SelectItem key={v.id} value={v.name}>{v.name}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField control={form.control} name="issueDate" render={({ field }) => (<FormItem className="flex flex-col"><FormLabel>Date</FormLabel><Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>{field.value ? format(field.value, "PPP") : (<span>Pick a date</span>)}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" /></Button></FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover><FormMessage /></FormItem>)} />
                             <div className="space-y-2">
                                <Label>PO Number</Label>
                                <Input disabled value="Will be auto-generated" />
                             </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Line Items</Label>
                             <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-1/2">Description</TableHead>
                                            <TableHead>Quantity</TableHead>
                                            <TableHead>Unit Price</TableHead>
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
                                                    <FormField control={form.control} name={`lineItems.${index}.quantity`} render={({ field }) => (<Input type="number" {...field} className="w-20 text-center" />)} />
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
                                Add Line Item
                            </Button>
                        </div>
                        <div className="flex justify-end items-center gap-4 pt-4">
                            <span className="text-lg font-bold">Grand Total</span>
                            <span className="text-lg font-bold font-mono">${grandTotal.toFixed(2)}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                             <FormField
                                control={form.control}
                                name="shippingAddress"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Shipping Address</FormLabel>
                                    <FormControl>
                                        <Textarea
                                        placeholder="Enter shipping address..."
                                        className="resize-none"
                                        {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="notes"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Notes / Terms</FormLabel>
                                    <FormControl>
                                        <Textarea
                                        placeholder="Enter any notes, payment terms, etc."
                                        className="resize-none"
                                        {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                            <Button type="submit">Save PO</Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}


const getStatusBadgeVariant = (status: string) => {
    switch (status) {
        case 'Approved':
            return 'default';
        case 'Billed':
        case 'Closed':
            return 'secondary';
        case 'Pending Approval':
            return 'outline';
        case 'Draft':
        default:
            return 'destructive';
    }
};

const getStatusBadgeClass = (status: string) => {
    switch (status) {
        case 'Approved':
            return 'bg-green-500/20 text-green-700';
        case 'Billed':
        case 'Closed':
            return 'bg-gray-500/20 text-gray-700';
        case 'Pending Approval':
            return 'bg-yellow-500/20 text-yellow-700';
        case 'Draft':
        default:
            return 'bg-blue-500/20 text-blue-700';
    }
}


export default function PurchaseOrdersPage() {
    const { toast } = useToast();
    const router = useRouter();
    const [purchaseOrders, setPurchaseOrders] = React.useState(mockPurchaseOrdersList);
    const [vendors, setVendors] = React.useState<Vendor[]>([]);
    
    const [searchTerm, setSearchTerm] = React.useState('');
    const [vendorFilter, setVendorFilter] = React.useState('all');
    const [ownerFilter, setOwnerFilter] = React.useState('all');
    const [statusFilter, setStatusFilter] = React.useState('all');
    const [dateFilter, setDateFilter] = React.useState<DateRange | undefined>();

    React.useEffect(() => {
        const fetchVendors = async () => {
            const data = await getVendors();
            setVendors(data);
        }
        fetchVendors();
    }, []);

    const handleSavePO = async (newPO: any) => {
        const formattedPO = {
            ...newPO,
            issueDate: format(newPO.issueDate, "yyyy-MM-dd"),
        }
        setPurchaseOrders(prev => [formattedPO, ...prev]);

        await addAuditLog({
            user: "admin@example.com",
            action: "CREATE",
            entityType: "Purchase Order",
            entityId: newPO.id,
            details: `Created new PO for ${newPO.vendor} totaling $${newPO.total.toFixed(2)}`,
        });
    }
    
    const handleFlipToBill = (po: typeof purchaseOrders[0]) => {
        const query = new URLSearchParams({
            vendor: po.vendor,
            invoiceAmount: po.total.toString(),
            poNumber: po.id
        }).toString();

        router.push(`/expenses/bills?${query}`);
    }

    const handleAction = (action: string, poId: string) => {
        if (action === 'View History') {
             toast({
                title: 'Navigating...',
                description: `Showing audit trail for PO ${poId}.`
            });
            // router.push(`/control/audit-trail?entityType=Purchase Order&entityId=${poId}`)
        } else {
             toast({
                title: `Action: ${action}`,
                description: `Triggered "${action}" for PO ${poId}.`,
            });
        }
    };
    
    const { uniqueVendors, uniqueOwners, uniqueStatuses, filteredPOs } = React.useMemo(() => {
        const uniqueVendors = Array.from(new Set(purchaseOrders.map(po => po.vendor)));
        const uniqueOwners = Array.from(new Set(purchaseOrders.map(po => po.owner)));
        const uniqueStatuses = Array.from(new Set(purchaseOrders.map(po => po.status)));
        
        const filteredPOs = purchaseOrders.filter(po => 
            (po.id.toLowerCase().includes(searchTerm.toLowerCase()) || po.vendor.toLowerCase().includes(searchTerm.toLowerCase())) &&
            (vendorFilter === 'all' || po.vendor === vendorFilter) &&
            (ownerFilter === 'all' || po.owner === ownerFilter) &&
            (statusFilter === 'all' || po.status === statusFilter) &&
            (!dateFilter?.from || new Date(po.issueDate) >= dateFilter.from) &&
            (!dateFilter?.to || new Date(po.issueDate) <= dateFilter.to)
        );

        return { uniqueVendors, uniqueOwners, uniqueStatuses, filteredPOs };

    }, [purchaseOrders, searchTerm, vendorFilter, ownerFilter, statusFilter, dateFilter]);

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div>
                        <CardTitle>Purchase Orders</CardTitle>
                        <CardDescription>Centralize the creation and tracking of your purchase orders.</CardDescription>
                    </div>
                     <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm">
                            <HelpCircle className="mr-2 h-4 w-4"/>
                            Explain This Page
                        </Button>
                        <CreatePODialog onSave={handleSavePO} vendors={vendors}>
                            <Button>
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Create PO
                            </Button>
                        </CreatePODialog>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                 <div className="mb-4 flex flex-col md:flex-row md:flex-wrap items-center gap-2">
                    <Input 
                        placeholder="Search by PO Number or Vendor..." 
                        className="flex-1 min-w-[200px]"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <Select value={vendorFilter} onValueChange={setVendorFilter}>
                        <SelectTrigger className="w-full md:w-[180px]">
                            <SelectValue placeholder="Filter by Vendor" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Vendors</SelectItem>
                            {uniqueVendors.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Select value={ownerFilter} onValueChange={setOwnerFilter}>
                        <SelectTrigger className="w-full md:w-[180px]">
                            <SelectValue placeholder="Filter by Owner" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Owners</SelectItem>
                            {uniqueOwners.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                        </SelectContent>
                    </Select>
                     <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-full md:w-[180px]">
                            <SelectValue placeholder="Filter by Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            {uniqueStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Popover>
                        <PopoverTrigger asChild>
                        <Button
                            id="date"
                            variant={"outline"}
                            className={cn(
                            "w-full lg:w-auto justify-start text-left font-normal",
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
                 <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>PO Number</TableHead>
                                <TableHead>Vendor</TableHead>
                                <TableHead>Issue Date</TableHead>
                                <TableHead>Owner</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Grand Total (USD)</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredPOs.map((po) => (
                                <TableRow key={po.id}>
                                    <TableCell className="font-medium">{po.id}</TableCell>
                                    <TableCell>{po.vendor}</TableCell>
                                    <TableCell>{po.issueDate}</TableCell>
                                    <TableCell>{po.owner}</TableCell>
                                    <TableCell>
                                        <Badge 
                                            variant={getStatusBadgeVariant(po.status)}
                                            className={cn(getStatusBadgeClass(po.status))}
                                        >
                                            {po.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right font-mono">${po.total.toFixed(2)}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => handleAction('Edit', po.id)}>Edit</DropdownMenuItem>
                                                {po.status === 'Approved' && (
                                                    <DropdownMenuItem onClick={() => handleFlipToBill(po)}>Flip to Bill</DropdownMenuItem>
                                                )}
                                                <DropdownMenuItem onClick={() => handleAction('View History', po.id)}>View History</DropdownMenuItem>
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

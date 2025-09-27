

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
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, Trash2, FileClock, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";

type LeaveType = {
    id: string;
    name: string;
    days: number;
};

type LeaveScheme = {
    id: string;
    name: string;
    description: string;
    isDefault: boolean;
    leaveTypes: LeaveType[];
    lastModifiedBy?: string;
    lastModifiedDate?: string;
};

const initialSchemes: LeaveScheme[] = [
    {
        id: 'scheme-1',
        name: 'Standard Employee',
        description: 'Default leave policy for full-time employees.',
        isDefault: true,
        leaveTypes: [
            { id: 'lt-1', name: 'Annual Leave', days: 14 },
            { id: 'lt-2', name: 'Sick Leave', days: 10 },
            { id: 'lt-3', name: 'Childcare Leave', days: 6 },
        ],
        lastModifiedBy: 'system',
        lastModifiedDate: '2024-07-20',
    },
    {
        id: 'scheme-2',
        name: 'Senior Management',
        description: 'Leave policy for senior leadership roles.',
        isDefault: false,
        leaveTypes: [
            { id: 'lt-4', name: 'Annual Leave', days: 21 },
            { id: 'lt-5', name: 'Sick Leave', days: 10 },
            { id: 'lt-6', name: 'Childcare Leave', days: 6 },
            { id: 'lt-7', name: 'Unpaid Leave', days: 30 },
        ],
        lastModifiedBy: 'admin',
        lastModifiedDate: '2024-07-28',
    },
];

const SchemeDialog = ({
    scheme,
    onSave,
    children
}: {
    scheme: Omit<LeaveScheme, 'id' | 'isDefault' | 'leaveTypes'> | LeaveScheme | null;
    onSave: (data: Omit<LeaveScheme, 'id'>) => void;
    children: React.ReactNode;
}) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [name, setName] = React.useState('');
    const [description, setDescription] = React.useState('');
    const [leaveTypes, setLeaveTypes] = React.useState<LeaveType[]>([]);

    React.useEffect(() => {
        if (scheme && isOpen) {
            setName(scheme.name);
            setDescription(scheme.description);
            setLeaveTypes('leaveTypes' in scheme ? JSON.parse(JSON.stringify(scheme.leaveTypes)) : []);
        }
    }, [scheme, isOpen]);

    const handleSave = () => {
        if (name && description) {
            const data = {
                ...(scheme || {}),
                name,
                description,
                leaveTypes,
                isDefault: (scheme && 'isDefault' in scheme) ? scheme.isDefault : false,
            } as Omit<LeaveScheme, 'id'>;
            onSave(data);
            setIsOpen(false);
            if (!scheme || !('id' in scheme)) {
                setName('');
                setDescription('');
                setLeaveTypes([]);
            }
        }
    };

    const handleLeaveTypeChange = (id: string, key: 'name' | 'days', value: string | number) => {
        setLeaveTypes(prev => prev.map(lt => lt.id === id ? { ...lt, [key]: value } : lt));
    };

    const handleAddLeaveType = () => {
        setLeaveTypes(prev => [...prev, { id: `lt-${Date.now()}`, name: '', days: 0 }]);
    };

    const handleRemoveLeaveType = (id: string) => {
        setLeaveTypes(prev => prev.filter(lt => lt.id !== id));
    };

    const isEditing = scheme && 'id' in scheme;

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit' : 'Create'} Leave Scheme</DialogTitle>
                    <DialogDescription>
                        {isEditing ? 'Update the details for this leave scheme.' : 'Define a new set of leave entitlements.'}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-4">
                    <div className="space-y-2">
                        <Label htmlFor="scheme-name">Scheme Name</Label>
                        <Input id="scheme-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Part-Time Staff" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="scheme-description">Description</Label>
                        <Input id="scheme-description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Briefly describe who this scheme applies to." />
                    </div>
                    <div className="space-y-2">
                        <Label>Leave Entitlements</Label>
                        <div className="space-y-2 rounded-md border p-4">
                            {leaveTypes.map(lt => (
                                <div key={lt.id} className="grid grid-cols-12 gap-2 items-center">
                                    <div className="col-span-6">
                                        <Input
                                            value={lt.name}
                                            onChange={(e) => handleLeaveTypeChange(lt.id, 'name', e.target.value)}
                                            placeholder="Leave Type Name"
                                        />
                                    </div>
                                    <div className="col-span-4">
                                        <Input
                                            type="number"
                                            value={lt.days}
                                            onChange={(e) => handleLeaveTypeChange(lt.id, 'days', parseInt(e.target.value) || 0)}
                                            placeholder="Days"
                                        />
                                    </div>
                                    <div className="col-span-2 flex justify-end">
                                        <Button variant="ghost" size="icon" onClick={() => handleRemoveLeaveType(lt.id)}>
                                            <Trash2 className="h-4 w-4 text-muted-foreground" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                            <Button variant="outline" size="sm" onClick={handleAddLeaveType}>Add Leave Type</Button>
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button onClick={handleSave}>{isEditing ? 'Save Changes' : 'Create Scheme'}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export const LeavePoliciesContent = () => {
    const { toast } = useToast();
    const [schemes, setSchemes] = React.useState(initialSchemes);
    
    const handleSaveScheme = async (schemeData: Omit<LeaveScheme, 'id'> | LeaveScheme) => {
        let toastTitle = "";
        let newScheme: LeaveScheme;

        const isEditing = 'id' in schemeData;
        
        const updatedData = {
            ...schemeData,
            lastModifiedBy: 'admin',
            lastModifiedDate: new Date().toISOString().split('T')[0],
        };

        if (isEditing) {
            setSchemes(prev => prev.map(s => s.id === updatedData.id ? updatedData : s));
            newScheme = updatedData;
            toastTitle = 'Scheme Updated';
        } else {
            newScheme = { ...updatedData, id: `scheme-${Date.now()}` } as LeaveScheme;
            setSchemes(prev => [...prev, newScheme]);
            toastTitle = 'Scheme Created';
        }
        
        await addAuditLog({
            user: "admin@example.com",
            action: isEditing ? "UPDATE" : "CREATE",
            entityType: "Leave Scheme",
            entityId: newScheme.id,
            details: `${isEditing ? 'Updated' : 'Created'} leave scheme: "${newScheme.name}"`,
        });

        toast({ title: toastTitle, description: `The "${newScheme.name}" scheme has been saved.` });
    };

    const handleDeleteScheme = async (id: string) => {
        const scheme = schemes.find(s => s.id === id);
        if (scheme) {
            setSchemes(prev => prev.filter(s => s.id !== id));
            await addAuditLog({
                user: "admin@example.com",
                action: "DELETE",
                entityType: "Leave Scheme",
                entityId: id,
                details: `Deleted leave scheme: "${scheme.name}"`,
            });
            toast({ title: "Scheme Deleted", description: `The "${scheme.name}" scheme has been removed.` });
        }
    };

    const handleSetDefault = async (id: string) => {
        const scheme = schemes.find(s => s.id === id);
        if (scheme) {
            setSchemes(prev => prev.map(s => ({ ...s, isDefault: s.id === id })));
            await addAuditLog({
                user: "admin@example.com",
                action: "UPDATE",
                entityType: "Leave Scheme",
                entityId: id,
                details: `Set "${scheme.name}" as the default leave scheme.`,
            });
            toast({ title: "Default Scheme Set", description: `"${scheme.name}" is now the default.` });
        }
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div>
                            <CardTitle>Leave Policies</CardTitle>
                            <CardDescription>Create and manage leave schemes for your organization.</CardDescription>
                        </div>
                        <SchemeDialog
                            scheme={{ name: '', description: '', isDefault: false, leaveTypes: [] }}
                            onSave={handleSaveScheme}
                        >
                             <Button><PlusCircle className="mr-2 h-4 w-4"/> New Scheme</Button>
                        </SchemeDialog>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Scheme Name</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Entitlements</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {schemes.map((scheme) => (
                                    <TableRow key={scheme.id}>
                                        <TableCell className="font-medium">
                                            {scheme.name}
                                            {scheme.isDefault && <span className="ml-2 text-xs text-muted-foreground">(Default)</span>}
                                            {scheme.lastModifiedBy && (
                                                <p className="text-xs text-muted-foreground/80 mt-1">
                                                    Modified by {scheme.lastModifiedBy} on {scheme.lastModifiedDate}
                                                </p>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground">{scheme.description}</TableCell>
                                        <TableCell>
                                            {scheme.leaveTypes.map(lt => `${lt.name} (${lt.days})`).join(', ')}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                     <SchemeDialog scheme={scheme} onSave={handleSaveScheme}>
                                                        <DropdownMenuItem onSelect={e => e.preventDefault()}>Edit</DropdownMenuItem>
                                                    </SchemeDialog>
                                                    {!scheme.isDefault && <DropdownMenuItem onClick={() => handleSetDefault(scheme.id)}>Set as Default</DropdownMenuItem>}
                                                    {!scheme.isDefault && <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDeleteScheme(scheme.id)}>Delete</DropdownMenuItem>}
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
                        <CardDescription>All changes to Leave Policies are recorded.</CardDescription>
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

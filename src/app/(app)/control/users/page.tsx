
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle, Save, ShieldAlert, UserCog, ArrowRight, ShieldCheck, FileClock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useModules } from "@/contexts/module-context";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { RolesPermissionsContent, PermissionCategory } from "../settings/_components/roles-permissions-content";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Combobox } from "@/components/ui/combobox";
import { addAuditLog } from "@/services/audit";
import { getUsers, addUser, type User } from "@/services/users";
import { Checkbox } from "@/components/ui/checkbox";
import { useUser } from "@/contexts/user-context";
import { format } from "date-fns";


const getStatusBadgeClass = (status: string) => {
    switch (status) {
        case 'Active':
            return 'bg-green-500/20 text-green-700';
        case 'Inactive':
            return 'bg-red-500/20 text-red-700';
        default:
            return 'bg-gray-500/20 text-gray-700';
    }
};

const AddUserDialog = ({ 
    allUsers, 
    onSave,
    currentCompanyId,
}: { 
    allUsers: User[],
    onSave: (newUser: Omit<User, 'id'>, addToEmployees: boolean) => void,
    currentCompanyId: string,
}) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [name, setName] = React.useState('');
    const [email, setEmail] = React.useState('');
    const [role, setRole] = React.useState('');
    const [reportingLine, setReportingLine] = React.useState('');
    const [addToEmployees, setAddToEmployees] = React.useState(false);
    const { toast } = useToast();

    const userOptions = allUsers.map(u => ({ value: u.name, label: u.name }));
    
    const handleSave = () => {
        if (!name || !email || !role) {
            toast({
                title: "Validation Error",
                description: "Name, email, and role are required.",
                variant: "destructive",
            });
            return;
        }

        onSave({
            companyId: currentCompanyId,
            name,
            email,
            mobile: '', // Assuming mobile is not captured in this simplified dialog
            role,
            reportingLine: reportingLine || 'N/A',
            status: 'Active',
        }, addToEmployees);
        setIsOpen(false);
        // Reset form
        setName('');
        setEmail('');
        setRole('');
        setReportingLine('');
        setAddToEmployees(false);
    }

    return (
         <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add User
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add New User</DialogTitle>
                    <DialogDescription>
                        Create a new user account with login access to the platform. They will be automatically associated with your company.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="add-name">Full Name</Label>
                        <Input id="add-name" value={name} onChange={(e) => setName(e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="add-email">Email</Label>
                        <Input id="add-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="add-role">Role</Label>
                        <Select value={role} onValueChange={setRole}>
                            <SelectTrigger id="add-role">
                                <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Super Admin">Super Admin</SelectItem>
                                <SelectItem value="Admin">Admin</SelectItem>
                                <SelectItem value="Manager">Manager</SelectItem>
                                <SelectItem value="Accountant">Accountant</SelectItem>
                                <SelectItem value="Bookkeeper">Bookkeeper</SelectItem>
                                <SelectItem value="Auditor">Auditor</SelectItem>
                                <SelectItem value="Employee">Employee</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="add-reportingLine">Direct Reporting Line</Label>
                        <Combobox
                            options={userOptions}
                            value={reportingLine}
                            onValueChange={setReportingLine}
                            placeholder="Select a manager..."
                            notFoundText="No user found."
                        />
                    </div>
                    <div className="flex items-center space-x-2 pt-2">
                        <Checkbox id="add-to-employees" checked={addToEmployees} onCheckedChange={(checked) => setAddToEmployees(!!checked)} />
                        <Label htmlFor="add-to-employees" className="font-normal">Also create an employee record for this user in HR Management</Label>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Add User</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}


const EditUserDialog = ({ 
    user,
    allUsers, 
    isOpen, 
    onOpenChange,
    onSave,
}: { 
    user: User | null, 
    allUsers: User[],
    isOpen: boolean, 
    onOpenChange: (open: boolean) => void,
    onSave: (userId: string, newRole: string, newStatus: User['status'], newReportingLine: string) => void,
}) => {
    const [role, setRole] = React.useState('');
    const [status, setStatus] = React.useState<User['status']>('Inactive');
    const [reportingLine, setReportingLine] = React.useState('');

    const userOptions = allUsers
        .filter(u => u.id !== user?.id)
        .map(u => ({ value: u.name, label: u.name }));

    React.useEffect(() => {
        if(user) {
            setRole(user.role);
            setStatus(user.status);
            setReportingLine(user.reportingLine);
        }
    }, [user]);

    if (!user) return null;

    const handleSave = () => {
        onSave(user.id, role, status, reportingLine);
        onOpenChange(false);
    }

    return (
         <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Edit User: {user.name}</DialogTitle>
                    <DialogDescription>
                        Update the role, status, and reporting line for this user.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="role">Role</Label>
                        <Select value={role} onValueChange={setRole}>
                            <SelectTrigger id="role">
                                <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Super Admin">Super Admin</SelectItem>
                                <SelectItem value="Admin">Admin</SelectItem>
                                <SelectItem value="Manager">Manager</SelectItem>
                                <SelectItem value="Accountant">Accountant</SelectItem>
                                <SelectItem value="Bookkeeper">Bookkeeper</SelectItem>
                                <SelectItem value="Auditor">Auditor</SelectItem>
                                <SelectItem value="Employee">Employee</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="status">Status</Label>
                        <Select value={status} onValueChange={(v) => setStatus(v as User['status'])}>
                            <SelectTrigger id="status">
                                <SelectValue placeholder="Select a status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Active">Active</SelectItem>
                                <SelectItem value="Inactive">Inactive</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="reportingLine">Direct Reporting Line</Label>
                        <Combobox
                            options={userOptions}
                            value={reportingLine}
                            onValueChange={setReportingLine}
                            placeholder="Select a manager..."
                            notFoundText="No user found."
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}


const ArchiveUserDialog = ({ user, isOpen, onOpenChange, onConfirm }: { user: User | null, isOpen: boolean, onOpenChange: (open: boolean) => void, onConfirm: () => void }) => {
    const [confirmText, setConfirmText] = React.useState("");

    React.useEffect(() => {
        if (!isOpen) {
            setConfirmText("");
        }
    }, [isOpen])

    if (!user) return null;

    const handleConfirm = () => {
        onConfirm();
        onOpenChange(false);
    }

    return (
        <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2">
                        <ShieldAlert className="text-destructive h-6 w-6"/> Are you absolutely sure?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently archive the user <strong>{user.name}</strong> and remove their access to the platform.
                        <br/><br/>
                        To confirm, please type <strong>ARCHIVE</strong> in the box below.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="py-2">
                     <Input 
                        value={confirmText}
                        onChange={(e) => setConfirmText(e.target.value)}
                        placeholder="Type ARCHIVE to confirm"
                    />
                </div>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction 
                        onClick={handleConfirm}
                        disabled={confirmText !== "ARCHIVE"}
                        className={buttonVariants({variant: 'destructive'})}
                    >
                        Archive User
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};

const CustomizePermissionsDialog = ({ user, isOpen, onOpenChange, onSave }: { user: User | null, isOpen: boolean, onOpenChange: (open: boolean) => void, onSave: (userId: string, permissions: User['permissions']) => void }) => {
    const { toast } = useToast();
    const [currentUser, setCurrentUser] = React.useState<User | null>(null);

    React.useEffect(() => {
        if (user) {
            // In a real app, you'd fetch the role's base permissions
            const basePermissions = {}; // Fetch or find role permissions
            setCurrentUser({
                ...user,
                permissions: user.permissions || basePermissions,
            });
        }
    }, [user]);

    if (!currentUser) return null;

     const handleSaveChanges = () => {
        if (!currentUser) return;
        onSave(currentUser.id, currentUser.permissions)
        toast({ title: "Permissions Updated", description: `Custom permissions for ${currentUser.name} have been saved.` });
        onOpenChange(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-4xl">
                 <DialogHeader>
                    <DialogTitle>Customize Permissions for {currentUser.name}</DialogTitle>
                    <DialogDescription>
                        Override the base permissions for the <Badge variant="secondary">{currentUser.role}</Badge> role. These changes will only affect this specific user.
                    </DialogDescription>
                </DialogHeader>
                 <div className="py-4 max-h-[70vh] overflow-y-auto pr-4">
                    <RolesPermissionsContent isDialogMode={true} singleRole={currentUser.role}/>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSaveChanges}><Save className="mr-2 h-4 w-4"/> Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}


export default function UsersPage() {
    const { enabledModules } = useModules();
    const { toast } = useToast();
    const { companyId } = useUser();
    
    const [users, setUsers] = React.useState<User[]>([]);
    
    const [userToEdit, setUserToEdit] = React.useState<User | null>(null);
    const [userToArchive, setUserToArchive] = React.useState<User | null>(null);
    const [userToCustomize, setUserToCustomize] = React.useState<User | null>(null);

    const [searchTerm, setSearchTerm] = React.useState('');
    const [roleFilter, setRoleFilter] = React.useState('all');
    const [reportingLineFilter, setReportingLineFilter] = React.useState('all');
    const [statusFilter, setStatusFilter] = React.useState('all');

    React.useEffect(() => {
        const fetchUsers = async () => {
            const userList = await getUsers(companyId);
            setUsers(userList);
        }
        fetchUsers();
    }, [companyId]);

    const handleAddUser = async (newUser: Omit<User, 'id'>, addToEmployees: boolean) => {
        const createdUser = await addUser(newUser);
        setUsers(prev => [...prev, createdUser]);
        toast({
            title: "User Added",
            description: `${createdUser.name} has been added as a user.`
        });
        if (addToEmployees) {
            // In a real app, this would call an addEmployee service
            console.log(`Adding ${createdUser.name} to employee records...`);
            toast({
                title: "Employee Record Created",
                description: "An employee record has also been created in the HR module."
            });
        }
    }

    const handleEditAction = (user: User) => {
        setUserToEdit(user);
    }
    
    const handleSaveUser = async (userId: string, newRole: string, newStatus: User['status'], newReportingLine: string) => {
        const user = users.find(u => u.id === userId);
        if (!user) return;
        
        let details = [];
        if (user.role !== newRole) details.push(`Role changed from "${user.role}" to "${newRole}".`);
        if (user.status !== newStatus) details.push(`Status changed from "${user.status}" to "${newStatus}".`);
        if (user.reportingLine !== newReportingLine) details.push(`Reporting line changed from "${user.reportingLine}" to "${newReportingLine}".`);

        if (details.length > 0) {
            await addAuditLog({
                user: "admin@example.com",
                action: "UPDATE",
                entityType: "User",
                entityId: userId,
                details: `Updated user ${user.name}: ${details.join(' ')}`,
            });
        }
        
        setUsers(prev => prev.map(u => u.id === userId ? {...u, role: newRole, status: newStatus, reportingLine: newReportingLine, lastModifiedBy: 'admin', lastModifiedDate: new Date().toISOString().split('T')[0] } : u));
        toast({ title: "User Updated", description: "The user's details have been updated." });
    }

    const handleArchiveAction = (user: User) => {
        setUserToArchive(user);
    }
    
    const handleConfirmArchive = async () => {
        if (!userToArchive) return;

        await addAuditLog({
            user: "admin@example.com",
            action: "ARCHIVE",
            entityType: "User",
            entityId: userToArchive.id,
            details: `Archived user: ${userToArchive.name}`,
        });

        setUsers(prev => prev.map(u => u.id === userToArchive.id ? { ...u, status: 'Inactive' } : u));
        toast({ title: "User Archived", description: `${userToArchive.name} has been successfully archived.` });
        setUserToArchive(null);
    }

    const handleReactivateUser = async (user: User) => {
        await addAuditLog({
            user: "admin@example.com",
            action: "UPDATE",
            entityType: "User",
            entityId: user.id,
            details: `Reactivated user: ${user.name}`,
        });
        setUsers(prev => prev.map(u => u.id === user.id ? { ...u, status: 'Active' } : u));
        toast({ title: "User Reactivated", description: `${user.name} has been successfully reactivated.` });
    }
    
    const handleCustomizeAction = (user: User) => {
        setUserToCustomize(user);
    }

    const handleSavePermissions = async (userId: string, permissions: User['permissions']) => {
        const user = users.find(u => u.id === userId);
        if(!user) return;

        await addAuditLog({
            user: "admin@example.com",
            action: "UPDATE",
            entityType: "User Permission",
            entityId: userId,
            details: `Custom permissions updated for user: ${user.name}`,
        });

        setUsers(prev => prev.map(u => u.id === userId ? { ...u, permissions, hasCustomPermissions: true, lastModifiedBy: 'admin', lastModifiedDate: new Date().toISOString().split('T')[0] } : u));
        // In a real app, this might trigger a state refresh or re-login for the user
    }
    
    const reportingLineOptions = React.useMemo(() => {
        const managers = new Set(users.map(u => u.reportingLine));
        return Array.from(managers).filter(m => m !== 'N/A').map(m => ({ value: m, label: m}));
    }, [users]);
    
    const filteredUsers = React.useMemo(() => {
        return users.filter(user => {
            const searchMatch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) || user.email.toLowerCase().includes(searchTerm.toLowerCase());
            const roleMatch = roleFilter === 'all' ? true : (roleFilter === 'customized' ? user.hasCustomPermissions : user.role === roleFilter);
            const reportingLineMatch = reportingLineFilter === 'all' ? true : user.reportingLine === reportingLineFilter;
            const statusMatch = statusFilter === 'all' ? true : user.status === statusFilter;

            return searchMatch && roleMatch && reportingLineMatch && statusMatch;
        });
    }, [users, searchTerm, roleFilter, reportingLineFilter, statusFilter]);

    return (
        <div className="space-y-6">
            <EditUserDialog
                user={userToEdit}
                allUsers={users}
                isOpen={!!userToEdit}
                onOpenChange={(open) => !open && setUserToEdit(null)}
                onSave={handleSaveUser}
            />
            <ArchiveUserDialog 
                user={userToArchive}
                isOpen={!!userToArchive}
                onOpenChange={(open) => !open && setUserToArchive(null)}
                onConfirm={handleConfirmArchive}
            />
            <CustomizePermissionsDialog
                user={userToCustomize}
                isOpen={!!userToCustomize}
                onOpenChange={(open) => !open && setUserToCustomize(null)}
                onSave={handleSavePermissions}
            />
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div>
                            <CardTitle>User Management</CardTitle>
                            <CardDescription>Manage all user accounts, roles, and permissions.</CardDescription>
                        </div>
                        <AddUserDialog allUsers={users} onSave={handleAddUser} currentCompanyId={companyId} />
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="mb-4 flex flex-col md:flex-row md:flex-wrap items-center gap-2">
                        <Input 
                            placeholder="Search by Name or Email..." 
                            className="flex-1 min-w-[200px]" 
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                         <Select value={roleFilter} onValueChange={setRoleFilter}>
                            <SelectTrigger className="w-full md:w-[180px]">
                                <SelectValue placeholder="Filter by Role" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Roles</SelectItem>
                                <DropdownMenuSeparator />
                                <SelectItem value="Super Admin">Super Admin</SelectItem>
                                <SelectItem value="Admin">Admin</SelectItem>
                                <SelectItem value="Manager">Manager</SelectItem>
                                <SelectItem value="Accountant">Accountant</SelectItem>
                                <SelectItem value="Bookkeeper">Bookkeeper</SelectItem>
                                <SelectItem value="Auditor">Auditor</SelectItem>
                                <SelectItem value="Employee">Employee</SelectItem>
                                <DropdownMenuSeparator />
                                <SelectItem value="customized">Customized Permissions</SelectItem>
                            </SelectContent>
                        </Select>
                         <Select value={reportingLineFilter} onValueChange={setReportingLineFilter}>
                            <SelectTrigger className="w-full md:w-auto md:min-w-[220px]">
                                <SelectValue placeholder="Filter by Direct Reporting Line" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Reporting Lines</SelectItem>
                                <DropdownMenuSeparator />
                                {reportingLineOptions.map(opt => (
                                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                         <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-full md:w-[180px]">
                                <SelectValue placeholder="Filter by Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Statuses</SelectItem>
                                <DropdownMenuSeparator />
                                <SelectItem value="Active">Active</SelectItem>
                                <SelectItem value="Inactive">Inactive</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead>Direct Reporting Line</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredUsers.map((user) => (
                                    <TableRow key={user.id} className={cn(user.status === 'Inactive' && 'bg-muted/50')}>
                                        <TableCell>
                                            <div className="font-medium">{user.name}</div>
                                            <div className="text-xs text-muted-foreground">{user.email}</div>
                                            {user.lastModifiedBy && (
                                                <div className="text-xs text-muted-foreground/80 mt-1">
                                                    Modified by {user.lastModifiedBy} on {format(new Date(user.lastModifiedDate), 'PPP')}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <span>{user.role}</span>
                                                {user.hasCustomPermissions && <Badge variant="secondary">Customized</Badge>}
                                            </div>
                                        </TableCell>
                                        <TableCell>{user.reportingLine}</TableCell>
                                        <TableCell>
                                            <Badge 
                                                variant="outline"
                                                className={cn("border-none", getStatusBadgeClass(user.status))}
                                            >
                                                {user.status}
                                            </Badge>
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
                                                    <DropdownMenuItem onClick={() => handleEditAction(user)}>
                                                        <UserCog className="mr-2 h-4 w-4" />
                                                        Edit Role/Status
                                                    </DropdownMenuItem>
                                                    {enabledModules.hr && (
                                                        <DropdownMenuItem asChild>
                                                            <Link href={`/hr/employees?id=${user.id}`}>View Full Profile</Link>
                                                        </DropdownMenuItem>
                                                    )}
                                                    <DropdownMenuItem onClick={() => handleCustomizeAction(user)}>
                                                        Customize Permission
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    {user.status === 'Active' ? (
                                                        <DropdownMenuItem 
                                                            className="text-destructive focus:text-destructive"
                                                            onClick={() => handleArchiveAction(user)}
                                                        >
                                                            Archive User
                                                        </DropdownMenuItem>
                                                    ) : (
                                                        <DropdownMenuItem onClick={() => handleReactivateUser(user)}>
                                                            Reactivate User
                                                        </DropdownMenuItem>
                                                    )}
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
                <CardHeader>
                    <div className="flex items-start gap-4">
                        <div className="p-2 bg-muted rounded-md border mt-1">
                            <ShieldCheck className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                            <CardTitle>Role Authorities</CardTitle>
                            <CardDescription>
                                Base permissions for each role are managed in the company settings. Adjusting a role here will affect all users assigned to it.
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardFooter>
                    <Button asChild>
                        <Link href="/control/settings?tab=roles">
                            Manage Role Permissions
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </Button>
                </CardFooter>
            </Card>

            <Card>
                <CardHeader className="flex-row items-center gap-4">
                    <FileClock className="h-6 w-6 text-primary"/>
                    <div>
                        <CardTitle className="text-lg">Audit Trail</CardTitle>
                        <CardDescription>All changes to User Management are recorded.</CardDescription>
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

    
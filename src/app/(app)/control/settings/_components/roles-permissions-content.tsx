

"use client";

import * as React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Save, Shield, FileClock, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";


export const permissionsConfig = {
    expenses: [
        { id: "submit-expenses", label: "Submit Expenses" },
        { id: "approve-expenses", label: "Approve Expenses" },
    ],
    accounting: [
        { id: "view-financials", label: "View All Financials" },
        { id: "process-payments", label: "Process Payments" },
        { id: "perform-reconciliation", label: "Perform Bank Reconciliation" },
        { id: "manage-bills", label: "Manage Bills & Vendors" },
        { id: "manage-invoices", label: "Manage Invoices & Customers" },
        { id: "manage-acct-settings", label: "Manage Accounting Settings" },
    ],
    hr: [
        { id: "view-hr-basic", label: "View HR Data (Basic)" },
        { id: "view-hr-sensitive", label: "View HR Data (Sensitive)" },
        { id: "manage-employees", label: "Manage Employees" },
        { id: "manage-payroll", label: "Manage Payroll" },
        { id: "manage-leave", label: "Manage Leave" },
        { id: "view-salary", label: "View Salary & Payroll" },
        { id: "make-announcements", label: "Make Announcements" },
    ],
    control: [
        { id: "manage-users", label: "Manage Users" },
        { id: "manage-settings", label: "Manage Company Settings" },
        { id: "manage-budgets", label: "Manage Budgets" },
        { id: "view-audit-trail", label: "View Audit Trail" },
        { id: "generate-reports", label: "Generate Reports" },
    ],
    superAdmin: [
        { id: "everything", label: "Everything" },
    ]
};

export type PermissionCategory = keyof typeof permissionsConfig;
type Permissions = Partial<Record<PermissionCategory, string[]>>;

type Role = {
    id: string;
    name: string;
    description: string;
    permissions: Permissions;
    lastModifiedBy?: string;
    lastModifiedDate?: string;
}

const initialRoles: Role[] = [
    { id: "super-admin", name: "Super Admin", description: "Full system access. Can manage all settings and users.", permissions: { superAdmin: ["everything"] }, lastModifiedBy: "system", lastModifiedDate: "2024-07-20" },
    { id: "admin", name: "Admin", description: "Can manage most company settings, users, and all financial modules.", permissions: { expenses: ["submit-expenses", "approve-expenses"], accounting: ["view-financials", "process-payments", "perform-reconciliation", "manage-bills", "manage-invoices", "manage-acct-settings"], hr: ["view-hr-basic", "view-hr-sensitive", "manage-employees", "manage-payroll", "manage-leave", "make-announcements"], control: ["manage-users", "manage-budgets", "view-audit-trail", "generate-reports"] }, lastModifiedBy: "diana", lastModifiedDate: "2024-07-29" },
    { id: "manager", name: "Manager", description: "Can approve expenses and manage their team's leave.", permissions: { expenses: ["submit-expenses", "approve-expenses"], hr: ["manage-leave"] }, lastModifiedBy: "admin", lastModifiedDate: "2024-07-22" },
    { id: "accountant", name: "Accountant", description: "Full access to the accounting module.", permissions: { expenses: ["submit-expenses"], accounting: ["view-financials", "process-payments", "perform-reconciliation", "manage-bills", "manage-invoices", "manage-acct-settings"] }, lastModifiedBy: "admin", lastModifiedDate: "2024-07-25" },
    { id: "bookkeeper", name: "Bookkeeper", description: "Limited access to accounting for data entry.", permissions: { accounting: ["manage-bills", "manage-invoices"], expenses: ["submit-expenses", "approve-expenses"] }, lastModifiedBy: "system", lastModifiedDate: "2024-07-20" },
    { id: "auditor", name: "Auditor", description: "Read-only access to financial records and audit trail.", permissions: { accounting: ["view-financials"], control: ["view-audit-trail"] }, lastModifiedBy: "system", lastModifiedDate: "2024-07-20" },
    { id: "employee", name: "Employee", description: "Can submit their own expenses and view their own data.", permissions: { expenses: ["submit-expenses"] }, lastModifiedBy: "system", lastModifiedDate: "2024-07-20" },
];


const PermissionGroup = ({ 
    title, 
    category, 
    rolePermissions, 
    hasSuperAdmin,
    isDialogMode,
    onPermissionChange 
}: { 
    title: string, 
    category: PermissionCategory, 
    rolePermissions: string[], 
    hasSuperAdmin: boolean,
    isDialogMode: boolean,
    onPermissionChange: (category: PermissionCategory, permissionId: string, checked: boolean) => void 
}) => {
    const allPermissions = permissionsConfig[category];

    return (
        <div>
            <h4 className="font-medium text-muted-foreground mb-3">{title}</h4>
            <div className="space-y-2">
                {allPermissions.map(permission => {
                     const isChecked = hasSuperAdmin || rolePermissions.includes(permission.id);
                     const isDisabled = (hasSuperAdmin && permission.id !== 'everything') && !isDialogMode;
                    return (
                        <div key={permission.id} className="flex items-center gap-2">
                            <Checkbox 
                                id={`${category}-${permission.id}`} 
                                checked={isChecked}
                                onCheckedChange={(checked) => onPermissionChange(category, permission.id, !!checked)}
                                disabled={isDisabled}
                             />
                            <Label htmlFor={`${category}-${permission.id}`} className="font-normal text-sm">{permission.label}</Label>
                        </div>
                    )
                })}
            </div>
        </div>
    );
}

interface RolesPermissionsContentProps {
    isDialogMode?: boolean;
    singleRole?: string;
}


export const RolesPermissionsContent = ({ isDialogMode = false, singleRole }: RolesPermissionsContentProps) => {
    const { toast } = useToast();
    const [roles, setRoles] = React.useState<Role[]>(initialRoles);
    const [dirtyRoles, setDirtyRoles] = React.useState<Set<string>>(new Set());

    const handlePermissionChange = (roleId: string, category: PermissionCategory, permissionId: string, checked: boolean) => {
        setRoles(prevRoles => prevRoles.map(role => {
            if (role.id === roleId) {
                let newPermissions: Permissions = { ...role.permissions };

                if (permissionId === 'everything') {
                    if (checked) {
                        // Grant all permissions
                        Object.keys(permissionsConfig).forEach(cat => {
                            newPermissions[cat as PermissionCategory] = permissionsConfig[cat as PermissionCategory].map(p => p.id);
                        });
                    } else {
                        // Revoke all permissions
                        newPermissions = {};
                    }
                } else {
                    const categoryPermissions = newPermissions[category] || [];
                    if (checked) {
                        if (!categoryPermissions.includes(permissionId)) {
                            newPermissions[category] = [...categoryPermissions, permissionId];
                        }
                    } else {
                        newPermissions[category] = categoryPermissions.filter(p => p !== permissionId);
                    }
                }

                // If 'everything' is unchecked, ensure superAdmin permission is also removed
                if (permissionId !== 'everything' && !checked && newPermissions.superAdmin?.includes('everything')) {
                    newPermissions.superAdmin = [];
                }
                
                return { ...role, permissions: newPermissions };
            }
            return role;
        }));

        setDirtyRoles(prev => new Set(prev).add(roleId));
    };

    const handleSaveChanges = async (roleId: string) => {
        const role = roles.find(r => r.id === roleId);
        if (!role) return;

        // In a real app, you would save this to your backend here.
        console.log("Saving changes for role:", role);
        
        await addAuditLog({
            user: "admin@example.com",
            action: "UPDATE",
            entityType: "Role",
            entityId: role.id,
            details: `Updated permissions for the "${role.name}" role.`,
        });

        // Update last modified info
        setRoles(prev => prev.map(r => 
            r.id === roleId 
            ? { ...r, lastModifiedBy: 'admin', lastModifiedDate: new Date().toISOString().split('T')[0] } 
            : r
        ));

        toast({
            title: "Role Updated",
            description: `Permissions for the "${role.name}" role have been saved.`,
        });

        setDirtyRoles(prev => {
            const newDirty = new Set(prev);
            newDirty.delete(roleId);
            return newDirty;
        });
    };
    
    const displayRoles = isDialogMode ? roles.filter(r => r.name === singleRole) : roles;

    const content = (
        <Accordion type="single" collapsible defaultValue={displayRoles[0]?.name} className="w-full">
            {displayRoles.map(role => {
                const hasSuperAdmin = role.permissions.superAdmin?.includes('everything') || false;
                return (
                <AccordionItem value={role.name} key={role.id}>
                    <AccordionTrigger className="text-base font-semibold">{role.name}</AccordionTrigger>
                    <AccordionContent className="pt-2">
                        {!isDialogMode && (
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <p className="text-sm text-muted-foreground max-w-xl">{role.description}</p>
                                    {role.lastModifiedBy && (
                                        <p className="text-xs text-muted-foreground/80 mt-1">
                                            Last modified by {role.lastModifiedBy} on {role.lastModifiedDate}
                                        </p>
                                    )}
                                </div>
                                <Button 
                                    variant="default" 
                                    onClick={() => handleSaveChanges(role.id)}
                                    disabled={!dirtyRoles.has(role.id)}
                                >
                                    <Save className="mr-2 h-4 w-4"/> Save Changes
                                </Button>
                            </div>
                        )}
                        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 p-4 rounded-md border bg-background">
                            {(Object.keys(permissionsConfig) as PermissionCategory[]).map(category => {
                                const categoryPermissions = role.permissions[category] || [];
                                if(permissionsConfig[category].length === 0) return null;
                                if (category === 'superAdmin' && role.id !== 'super-admin' && !isDialogMode) return null;

                                let title = "";
                                switch(category) {
                                    case 'expenses': title = "Expenses"; break;
                                    case 'accounting': title = "Accounting"; break;
                                    case 'hr': title = "HR Management"; break;
                                    case 'control': title = "Control"; break;
                                    case 'superAdmin': title = "Super Admin"; break;
                                }

                                return (
                                     <PermissionGroup 
                                        key={category}
                                        title={title} 
                                        category={category}
                                        rolePermissions={categoryPermissions}
                                        hasSuperAdmin={hasSuperAdmin}
                                        isDialogMode={isDialogMode}
                                        onPermissionChange={(cat, permId, checked) => handlePermissionChange(role.id, cat, permId, checked)}
                                    />
                                )
                            })}
                        </div>
                    </AccordionContent>
                </AccordionItem>
                )}
            )}
        </Accordion>
    );

    if(isDialogMode) {
        return content;
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex items-start gap-4">
                        <div className="p-2 bg-background rounded-md border mt-1">
                            <Shield className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                            <CardTitle>Roles & Permissions</CardTitle>
                            <CardDescription>Define what each role can see and do within the platform.</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Card className="bg-muted/50">
                        <CardHeader>
                            <CardTitle className="text-lg">Role Authorities</CardTitle>
                            <CardDescription>Customize permissions for each role. (Super Admin only)</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {content}
                        </CardContent>
                    </Card>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex-row items-center gap-4">
                    <FileClock className="h-6 w-6 text-primary"/>
                    <div>
                        <CardTitle className="text-lg">Audit Trail</CardTitle>
                        <CardDescription>All changes to Roles & Permissions are recorded.</CardDescription>
                    </div>
                </CardHeader>
                <CardFooter>
                    <Button variant="outline" asChild>
                        <Link href="/control/audit-trail">View Audit Trail <ArrowRight className="ml-2 h-4 w-4"/></Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    )
}

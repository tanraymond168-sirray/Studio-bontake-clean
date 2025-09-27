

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
import { MoreHorizontal, PlusCircle, HelpCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { getUsers, type User } from "@/services/users";
import { Skeleton } from "@/components/ui/skeleton";
import { useRouter } from "next/navigation";

const getStatusBadgeClass = (status: string) => {
    switch (status) {
        case 'Active':
            return 'bg-green-500/20 text-green-700';
        case 'On Leave':
            return 'bg-yellow-500/20 text-yellow-700';
        case 'Terminated':
        case 'Inactive':
            return 'bg-red-500/20 text-red-700';
        default:
            return 'bg-gray-500/20 text-gray-700';
    }
}

export default function EmployeesPage() {
    const router = useRouter();
    const [employees, setEmployees] = React.useState<User[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    
    React.useEffect(() => {
        const fetchUsers = async () => {
            setIsLoading(true);
            try {
                const userList = await getUsers();
                // Map to mock salary and other details for display
                const employeeList = userList.map(u => ({
                    ...u,
                    employeeId: `SUB-${u.id.padStart(3, '0')}`,
                    jobTitle: u.role === 'Admin' ? 'Administrator' : u.role === 'Super Admin' ? 'CEO' : `${u.role} Role`,
                    department: u.role === 'Admin' || u.role === 'Super Admin' ? 'Management' : 'Operations',
                    salary: (u.name.length * 7500) % 150000 + 50000,
                }));
                setEmployees(employeeList as any);
            } catch (error) {
                console.error("Failed to fetch users", error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchUsers();
    }, []);

    const handleRowClick = (employeeId: string) => {
        router.push(`/hr/employees/${employeeId}`);
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div>
                        <CardTitle>Employee Management</CardTitle>
                        <CardDescription>View, add, and manage all employee records.</CardDescription>
                    </div>
                     <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm">
                            <HelpCircle className="mr-2 h-4 w-4"/>
                            Explain This Page
                        </Button>
                        <Button asChild>
                            <Link href="/hr/employees/new">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Add Employee
                            </Link>
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="mb-4 flex items-center gap-2">
                    <Input placeholder="Search by Employee Name or ID..." className="flex-1" />
                     <Select>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filter by Department" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="engineering">Engineering</SelectItem>
                            <SelectItem value="product">Product</SelectItem>
                            <SelectItem value="design">Design</SelectItem>
                            <SelectItem value="hr">Human Resources</SelectItem>
                            <SelectItem value="marketing">Marketing</SelectItem>
                             <SelectItem value="management">Management</SelectItem>
                             <SelectItem value="operations">Operations</SelectItem>
                        </SelectContent>
                    </Select>
                     <Select>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filter by Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="on-leave">On Leave</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                 <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Employee ID</TableHead>
                                <TableHead>Job Title</TableHead>
                                <TableHead>Department</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Salary (Annual, USD)</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array.from({length: 5}).map((_, i) => (
                                    <TableRow key={i}>
                                        <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                        <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                        <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                                        <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                                    </TableRow>
                                ))
                            ) : employees.map((employee) => (
                                <TableRow key={employee.id} onClick={() => handleRowClick(employee.id)} className="cursor-pointer">
                                    <TableCell className="font-medium">
                                        <span className="hover:underline text-primary">
                                            {employee.name}
                                        </span>
                                    </TableCell>
                                    <TableCell>{(employee as any).employeeId}</TableCell>
                                    <TableCell>{(employee as any).jobTitle}</TableCell>
                                    <TableCell>{(employee as any).department}</TableCell>
                                     <TableCell>
                                        <Badge 
                                            variant="outline"
                                            className={cn("border-none", getStatusBadgeClass(employee.status))}
                                        >
                                            {employee.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right font-mono">${(employee as any).salary.toLocaleString()}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem>Edit</DropdownMenuItem>
                                                <DropdownMenuItem asChild>
                                                    <Link href={`/hr/employees/${employee.id}`}>View Profile</Link>
                                                </DropdownMenuItem>
                                                <DropdownMenuItem>Change Role</DropdownMenuItem>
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

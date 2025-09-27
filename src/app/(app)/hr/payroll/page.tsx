
"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowRight, CheckCircle, Clock, FileText, Landmark } from "lucide-react";
import { Payslip, PayslipDialog } from "@/app/(app)/hr/employees/[id]/_components/payslip-dialog";
import { getUsers, User } from "@/services/users";
import { addAuditLog } from "@/services/audit";
import { useToast } from "@/hooks/use-toast";

const payRunData = {
    current: {
        id: "PR-007",
        payPeriod: "July 1, 2024 - July 31, 2024",
        grossWages: 250000,
        employeePayslips: [
            { id: "PS-001", employeeId: 'U-001', employeeName: "Alice Wonderland", grossPay: 12500, deductions: 4000, netPay: 8500 },
            { id: "PS-002", employeeId: 'U-002', employeeName: "Bob Builder", grossPay: 10000, deductions: 3000, netPay: 7000 },
            { id: "PS-003", employeeId: 'U-003', employeeName: "Charlie Chaplin", grossPay: 8000, deductions: 2500, netPay: 5500 },
        ],
        payrollByLocation: [
            { location: "San Francisco, CA", amount: 150000 },
            { location: "New York, NY", amount: 75000 },
            { location: "Remote", amount: 25000 },
        ],
        status: "Draft"
    },
    previous: [
        { id: "PR-006", payPeriod: "June 1, 2024 - June 30, 2024", grossWages: 248000, status: "Paid" },
        { id: "PR-005", payPeriod: "May 1, 2024 - May 31, 2024", grossWages: 247500, status: "Paid" },
        { id: "PR-004", payPeriod: "April 1, 2024 - April 30, 2024", grossWages: 245000, status: "Paid" },
    ]
}

// Mock full payslip data for dialog
const fullPayslipData: Record<string, Payslip> = {
    "PS-001": { id: "PS-001", period: "July 2024", date: "2024-07-31", status: "Draft", netPay: 8500, details: { baseSalary: 12000, allowances: 500, bonus: 0, tax: 3500, socialSecurity: 500 } },
    "PS-002": { id: "PS-002", period: "July 2024", date: "2024-07-31", status: "Draft", netPay: 7000, details: { baseSalary: 9500, allowances: 500, bonus: 0, tax: 2500, socialSecurity: 500 } },
    "PS-003": { id: "PS-003", period: "July 2024", date: "2024-07-31", status: "Draft", netPay: 5500, details: { baseSalary: 7500, allowances: 500, bonus: 0, tax: 2000, socialSecurity: 500 } },
}


export default function PayrollPage() {
    const { toast } = useToast();
    const [isPayslipOpen, setIsPayslipOpen] = React.useState(false);
    const [selectedPayslip, setSelectedPayslip] = React.useState<Payslip | null>(null);
    const [selectedEmployee, setSelectedEmployee] = React.useState<User | null>(null);
    const [users, setUsers] = React.useState<User[]>([]);

    React.useEffect(() => {
        const fetchUsers = async () => {
            const userList = await getUsers();
            setUsers(userList);
        };
        fetchUsers();
    }, []);

    const handleViewPayslip = (payslipId: string, employeeId: string) => {
        const payslip = fullPayslipData[payslipId];
        const employee = users.find(u => u.id === employeeId);
        if (payslip && employee) {
            setSelectedPayslip(payslip);
            setSelectedEmployee(employee);
            setIsPayslipOpen(true);
        }
    };

    const handleFinalise = async () => {
        await addAuditLog({
            user: 'admin@example.com',
            action: 'UPDATE',
            entityType: 'Pay Run',
            entityId: payRunData.current.id,
            details: `Finalised pay run for period: ${payRunData.current.payPeriod}`
        });
        toast({
            title: "Pay Run Finalised",
            description: "The pay run is now ready for payment processing."
        })
    }

    return (
        <>
        <PayslipDialog 
            isOpen={isPayslipOpen} 
            onOpenChange={setIsPayslipOpen} 
            payslip={selectedPayslip} 
            employee={selectedEmployee} 
        />
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Pay Runs</h1>
                    <p className="text-muted-foreground">Manage current, future, and past pay runs.</p>
                </div>
                <Button onClick={handleFinalise}>Finalise Pay Run <ArrowRight className="ml-2 h-4 w-4"/></Button>
            </div>
            <Tabs defaultValue="current">
                <TabsList>
                    <TabsTrigger value="current">Current Pay Run</TabsTrigger>
                    <TabsTrigger value="next">Next Pay Run</TabsTrigger>
                    <TabsTrigger value="previous">Previous Pay Runs</TabsTrigger>
                </TabsList>
                <TabsContent value="current" className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Pay Period</CardTitle>
                                <Clock className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-lg font-bold">{payRunData.current.payPeriod}</div>
                                <p className="text-xs text-muted-foreground">Current open pay period</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Gross Wages (USD)</CardTitle>
                                <Landmark className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-lg font-bold">${payRunData.current.grossWages.toLocaleString()}</div>
                                <p className="text-xs text-muted-foreground">Total calculated gross wages</p>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Status</CardTitle>
                                <FileText className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-lg font-bold">{payRunData.current.status}</div>
                                <p className="text-xs text-muted-foreground">Pay run is not yet finalised</p>
                            </CardContent>
                        </Card>
                    </div>

                     <Card>
                        <CardHeader>
                            <CardTitle>Employee Payslips</CardTitle>
                            <CardDescription>Breakdown of all employee compensation for this pay period.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Employee</TableHead>
                                            <TableHead className="text-right">Gross Pay</TableHead>
                                            <TableHead className="text-right">Deductions</TableHead>
                                            <TableHead className="text-right">Net Pay</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {payRunData.current.employeePayslips.map((slip) => (
                                            <TableRow key={slip.id}>
                                                <TableCell className="font-medium">{slip.employeeName}</TableCell>
                                                <TableCell className="text-right font-mono">${slip.grossPay.toLocaleString()}</TableCell>
                                                <TableCell className="text-right font-mono">${slip.deductions.toLocaleString()}</TableCell>
                                                <TableCell className="text-right font-mono font-bold">${slip.netPay.toLocaleString()}</TableCell>
                                                <TableCell className="text-right">
                                                    <Button variant="outline" size="sm" onClick={() => handleViewPayslip(slip.id, slip.employeeId)}>View Payslip</Button>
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
                            <CardTitle>Total Payroll by Location</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Location</TableHead>
                                            <TableHead className="text-right">Amount (USD)</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {payRunData.current.payrollByLocation.map((item) => (
                                            <TableRow key={item.location}>
                                                <TableCell className="font-medium">{item.location}</TableCell>
                                                <TableCell className="text-right font-mono">${item.amount.toLocaleString()}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
                 <TabsContent value="next">
                     <Card>
                        <CardContent className="pt-6">
                            <div className="flex h-48 items-center justify-center rounded-md border-2 border-dashed">
                                <p className="text-muted-foreground">Next pay run details will appear here once the current run is finalised.</p>
                            </div>
                        </CardContent>
                     </Card>
                </TabsContent>
                <TabsContent value="previous">
                    <Card>
                        <CardHeader>
                            <CardTitle>Previous Pay Runs</CardTitle>
                            <CardDescription>A history of all finalised and paid pay runs.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Pay Run ID</TableHead>
                                            <TableHead>Pay Period</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right">Gross Wages (USD)</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {payRunData.previous.map((run) => (
                                            <TableRow key={run.id}>
                                                <TableCell className="font-medium">{run.id}</TableCell>
                                                <TableCell>{run.payPeriod}</TableCell>
                                                <TableCell>
                                                    <span className="flex items-center gap-2 text-green-600">
                                                        <CheckCircle className="h-4 w-4"/> {run.status}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="text-right font-mono">${run.grossWages.toLocaleString()}</TableCell>
                                                <TableCell className="text-right">
                                                    <Button variant="outline" size="sm">View Details</Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
        </>
    );
}

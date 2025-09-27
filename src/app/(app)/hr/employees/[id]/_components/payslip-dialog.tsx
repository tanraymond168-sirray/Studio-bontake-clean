
"use client"

import * as React from "react"
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { Logo } from "@/components/icons/logo";
import { cn } from "@/lib/utils";
import { Printer } from "lucide-react";
import type { User } from "@/services/users";

export type Payslip = {
    id: string;
    period: string;
    date: string;
    status: string;
    netPay: number;
    details: {
        baseSalary: number;
        allowances: number;
        bonus: number;
        tax: number;
        socialSecurity: number;
    }
}

export const PayslipDialog = ({ isOpen, onOpenChange, payslip, employee }: { isOpen: boolean, onOpenChange: (open: boolean) => void, payslip: Payslip | null, employee: User | null }) => {
    if (!payslip || !employee) return null;

    const grossPay = payslip.details.baseSalary + payslip.details.allowances + payslip.details.bonus;
    const totalDeductions = payslip.details.tax + payslip.details.socialSecurity;
    
    const handlePrint = () => {
        window.print();
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl">
                 <DialogHeader>
                    <DialogTitle>Payslip for {payslip.period}</DialogTitle>
                    <DialogDescription>
                        Issued on: {payslip.date}
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-6 printable-content">
                     <div className="flex justify-between items-start">
                        <div>
                            <div className="flex items-center gap-2">
                                <Logo className="size-8 text-primary" />
                                <h2 className="text-xl font-semibold">BizVan Inc.</h2>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                36 Carpenter Street, #02-01<br />
                                Singapore 059915
                            </p>
                        </div>
                        <div className="text-right">
                             <h1 className="text-2xl font-bold">PAYSLIP</h1>
                             <Badge variant={payslip.status === 'Paid' ? 'secondary' : 'default'} className={cn('mt-1', payslip.status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800')}>
                                {payslip.status}
                            </Badge>
                        </div>
                    </div>
                    <Separator />
                     <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <p className="text-muted-foreground">Employee</p>
                            <p className="font-medium">{employee.name}</p>
                            <p>{employee.email}</p>
                        </div>
                         <div>
                            <p className="text-muted-foreground">Department</p>
                            <p className="font-medium">{(employee as any).department || 'N/A'}</p>
                        </div>
                    </div>
                     <div className="grid grid-cols-2 gap-8">
                        <div className="space-y-2">
                             <h4 className="font-semibold">Earnings</h4>
                             <Table>
                                <TableBody>
                                    <TableRow><TableCell className="text-muted-foreground">Base Salary</TableCell><TableCell className="text-right font-mono">${payslip.details.baseSalary.toFixed(2)}</TableCell></TableRow>
                                    <TableRow><TableCell className="text-muted-foreground">Allowances</TableCell><TableCell className="text-right font-mono">${payslip.details.allowances.toFixed(2)}</TableCell></TableRow>
                                    <TableRow><TableCell className="text-muted-foreground">Bonus</TableCell><TableCell className="text-right font-mono">${payslip.details.bonus.toFixed(2)}</TableCell></TableRow>
                                    <TableRow className="font-bold"><TableCell>Gross Pay</TableCell><TableCell className="text-right font-mono">${grossPay.toFixed(2)}</TableCell></TableRow>
                                </TableBody>
                             </Table>
                        </div>
                         <div className="space-y-2">
                             <h4 className="font-semibold">Deductions</h4>
                              <Table>
                                <TableBody>
                                    <TableRow><TableCell className="text-muted-foreground">Income Tax</TableCell><TableCell className="text-right font-mono">${payslip.details.tax.toFixed(2)}</TableCell></TableRow>
                                    <TableRow><TableCell className="text-muted-foreground">Social Security (CPF)</TableCell><TableCell className="text-right font-mono">${payslip.details.socialSecurity.toFixed(2)}</TableCell></TableRow>
                                    <TableRow className="font-bold"><TableCell>Total Deductions</TableCell><TableCell className="text-right font-mono">${totalDeductions.toFixed(2)}</TableCell></TableRow>
                                </TableBody>
                             </Table>
                        </div>
                    </div>
                    <div className="bg-muted p-4 rounded-md flex justify-between items-center">
                        <span className="text-lg font-bold">Net Pay</span>
                        <span className="text-lg font-bold font-mono">${payslip.netPay.toFixed(2)}</span>
                    </div>
                </div>
                 <DialogFooter>
                     <Button onClick={handlePrint} variant="outline">
                        <Printer className="mr-2 h-4 w-4" /> Print
                    </Button>
                </DialogFooter>
                 <style jsx global>{`
                    @media print {
                        body * {
                            visibility: hidden;
                        }
                        .printable-content, .printable-content * {
                            visibility: visible;
                        }
                        .printable-content {
                            position: absolute;
                            left: 0;
                            top: 0;
                            width: 100%;
                        }
                    }
                `}</style>
            </DialogContent>
        </Dialog>
    )
}

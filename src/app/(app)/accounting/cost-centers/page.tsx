

"use client";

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
import Link from "next/link";
import { addAuditLog } from "@/services/audit";
import { useToast } from "@/hooks/use-toast";

const mockCostCenters = [
  { id: 'CC-001', name: 'Engineering', description: 'R&D and software development activities.' },
  { id: 'CC-002', name: 'Sales', description: 'Sales and business development team.' },
  { id: 'CC-003', name: 'Marketing', description: 'Marketing campaigns and team costs.' },
  { id: 'CC-004', name: 'General & Administrative', description: 'Overhead costs for running the business.' },
  { id: 'PROJ-001', name: 'Project Phoenix', description: 'A special internal project initiative.' },
];

export default function CostCentersPage() {
    const { toast } = useToast();
    
    const handleAction = async (action: string, details: string, entityType: string, entityId: string) => {
        await addAuditLog({
            user: "admin@example.com",
            action,
            entityType,
            entityId,
            details,
        } as any);
        toast({ title: "Action Logged", description: details });
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div>
                        <CardTitle>Cost Centers</CardTitle>
                        <CardDescription>Manage departments, projects, or initiatives for financial tracking.</CardDescription>
                    </div>
                    <Button onClick={() => handleAction('CREATE', 'Opened "New Cost Center" dialog.', 'Cost Center', 'N/A')}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Cost Center
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="mb-4">
                    <Input placeholder="Search by Cost Center Name or Description..." />
                </div>
                 <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {mockCostCenters.map((cc) => (
                                <TableRow key={cc.id}>
                                    <TableCell className="font-medium">
                                        <Link href={`/expenses/transactions?costCenter=${encodeURIComponent(cc.name)}`} className="text-primary hover:underline">
                                            {cc.name}
                                        </Link>
                                    </TableCell>
                                    <TableCell>{cc.description}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => handleAction('UPDATE', `Initiated edit for cost center: ${cc.name}`, 'Cost Center', cc.id)}>
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem asChild>
                                                    <Link href={`/expenses/transactions?costCenter=${encodeURIComponent(cc.name)}`}>
                                                        View Transactions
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
            </CardContent>
        </Card>
    );
}

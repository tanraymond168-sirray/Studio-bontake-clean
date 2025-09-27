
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MoreHorizontal, PlusCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { getBudgets, createBudget, Budget } from "@/services/budgets";
import { addAuditLog } from "@/services/audit";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { format } from "date-fns";

export default function BudgetsPage() {
    const { toast } = useToast();
    const [budgets, setBudgets] = React.useState<Budget[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        async function fetchBudgets() {
            setIsLoading(true);
            try {
                const fetchedBudgets = await getBudgets();
                setBudgets(fetchedBudgets);
            } catch (error) {
                console.error("Failed to fetch budgets", error);
                toast({
                    title: "Error",
                    description: "Could not fetch budget data.",
                    variant: "destructive"
                });
            } finally {
                setIsLoading(false);
            }
        }
        fetchBudgets();
    }, [toast]);

    const handleDuplicate = async (budgetId: string) => {
        const budgetToDuplicate = budgets.find(b => b.id === budgetId);
        if (budgetToDuplicate) {
             try {
                const newBudgetData = {
                    name: `${budgetToDuplicate.name} (Copy)`,
                    allocation: budgetToDuplicate.allocation,
                    spent: 0,
                    type: budgetToDuplicate.type,
                    members: budgetToDuplicate.members,
                    startDate: budgetToDuplicate.startDate,
                };
                const newBudget = await createBudget(newBudgetData);
                setBudgets(prev => [...prev, newBudget]);
                await addAuditLog({
                    user: "admin@example.com",
                    action: "CREATE",
                    entityType: "Budget",
                    entityId: newBudget.id,
                    details: `Duplicated budget from "${budgetToDuplicate.name}" to create "${newBudget.name}"`,
                });
                toast({
                    title: "Budget Duplicated",
                    description: `"${budgetToDuplicate.name}" has been duplicated.`,
                });
            } catch (error) {
                 console.error("Failed to duplicate budget:", error);
                 toast({
                    title: "Error",
                    description: "Could not duplicate the budget.",
                    variant: "destructive",
                });
            }
        }
    };
    
    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Budgets</h1>
                    <p className="text-muted-foreground">Create and manage budgets to control company spending.</p>
                </div>
                <Button asChild>
                    <Link href="/control/budgets/new">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Budget
                    </Link>
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>All Budgets</CardTitle>
                    <CardDescription>A list of all budgets for your company.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="mb-4">
                        <Input placeholder="Search by Budget Name..." />
                    </div>
                     <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[30%]">Budget Name</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Members</TableHead>
                                    <TableHead>Spending</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    Array.from({length: 4}).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                                            <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                            <TableCell><Skeleton className="h-10 w-24" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-full" /></TableCell>
                                            <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    budgets.map((budget) => (
                                        <TableRow key={budget.id}>
                                            <TableCell className="font-medium">
                                                <Link href={`/control/budgets/${budget.id}`} className="hover:underline">
                                                    {budget.name}
                                                </Link>
                                                {budget.lastModifiedBy && budget.lastModifiedDate && (
                                                    <p className="text-xs text-muted-foreground/80 mt-1">
                                                        Modified by {budget.lastModifiedBy} on {format(new Date(budget.lastModifiedDate), "PPP")}
                                                    </p>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="secondary">{budget.type}</Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex -space-x-2">
                                                    {budget.members.slice(0, 3).map(member => (
                                                        <Avatar key={member.name} className="border-2 border-background">
                                                            <AvatarImage src={member.src} />
                                                            <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                                                        </Avatar>
                                                    ))}
                                                    {budget.members.length > 3 && (
                                                        <Avatar className="border-2 border-background">
                                                            <AvatarFallback>+{budget.members.length - 3}</AvatarFallback>
                                                        </Avatar>
                                                    )}
                                                    {budget.members.length === 0 && <span className="text-muted-foreground text-xs">All Users</span>}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-4">
                                                    <div className="flex-1">
                                                        <Progress value={(budget.spent / budget.allocation) * 100} className="w-full h-2"/>
                                                    </div>
                                                    <div className="flex items-baseline gap-1.5 w-32 justify-end">
                                                        <span className="font-mono text-sm font-medium">
                                                            ${budget.spent.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                                                        </span>
                                                        <span className="text-xs text-muted-foreground">
                                                            / ${budget.allocation.toLocaleString()}
                                                        </span>
                                                    </div>
                                                </div>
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
                                                        <DropdownMenuItem>Edit</DropdownMenuItem>
                                                        <DropdownMenuItem onClick={() => handleDuplicate(budget.id)}>Duplicate</DropdownMenuItem>
                                                        <DropdownMenuItem>View History</DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

    
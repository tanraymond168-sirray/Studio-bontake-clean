
"use client";

import * as React from "react";
import { getBudgetById, Budget, BudgetMember } from "@/services/budgets";
import { notFound, useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Edit, MoreVertical, Trash2, UserPlus, FileClock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

const DetailItem = ({ label, value }: { label: string, value: React.ReactNode }) => (
    <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="font-medium">{value}</p>
    </div>
);

export default function BudgetDetailPage() {
    const router = useRouter();
    const params = useParams();
    const [budget, setBudget] = React.useState<Budget | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);
    const budgetId = params.id as string;

    React.useEffect(() => {
        if (!budgetId) return;
        
        const fetchBudget = async () => {
            setIsLoading(true);
            try {
                const budgetData = await getBudgetById(budgetId);
                if (!budgetData) {
                    notFound();
                } else {
                    setBudget(budgetData);
                }
            } catch (error) {
                console.error("Failed to fetch budget:", error);
                notFound();
            } finally {
                setIsLoading(false);
            }
        };

        fetchBudget();
    }, [budgetId]);

    if (isLoading) {
        return (
             <div className="space-y-6">
                 <div className="flex items-center justify-between">
                     <Skeleton className="h-10 w-48" />
                     <div className="flex gap-2">
                        <Skeleton className="h-10 w-24" />
                        <Skeleton className="h-10 w-24" />
                     </div>
                 </div>
                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        <Card><CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader><CardContent><Skeleton className="h-24 w-full" /></CardContent></Card>
                        <Card><CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader><CardContent><Skeleton className="h-48 w-full" /></CardContent></Card>
                    </div>
                    <Card><CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader><CardContent><Skeleton className="h-24 w-full" /></CardContent></Card>
                 </div>
             </div>
        )
    }

    if (!budget) return null;

    const spentPercentage = (budget.spent / budget.allocation) * 100;

    return (
        <div className="space-y-6">
             <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">{budget.name}</h1>
                    <p className="text-muted-foreground">Viewing budget details, members, and policies.</p>
                </div>
                 <div className="flex gap-2">
                    <Button variant="outline" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
                    </Button>
                    <Button asChild>
                        <Link href={`/control/budgets/${budget.id}/edit`}>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit Budget
                        </Link>
                    </Button>
                </div>
            </div>

             <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Budget Policies</CardTitle>
                            <CardDescription>The core rules governing this budget.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-6">
                            <DetailItem label="Allocation" value={`$${budget.allocation.toLocaleString()}`} />
                            <DetailItem label="Budget Use" value={budget.type} />
                            <DetailItem label="Budget Period" value="Annual" />
                            <DetailItem label="Start Date" value={format(new Date(budget.startDate), "PPP")} />
                            <DetailItem label="Users" value="All Users" />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Budget Members ({budget.members.length})</CardTitle>
                             <CardDescription>Manage who is part of this budget.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Member</TableHead>
                                            <TableHead>Role</TableHead>
                                            <TableHead>Spend</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {budget.members.map((member, index) => {
                                            const memberSpend = budget.spent / (index + 3); // Mock data
                                            const memberSpendPercentage = (memberSpend / budget.allocation) * 100;
                                            const isOwner = index === 0; // Mock owner
                                            return (
                                            <TableRow key={member.name}>
                                                <TableCell>
                                                    <div className="flex items-center gap-3">
                                                        <Avatar>
                                                            <AvatarImage src={member.src} />
                                                            <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                                                        </Avatar>
                                                        <div>
                                                            <p className="font-medium">{member.name}</p>
                                                            <p className="text-xs text-muted-foreground">{member.name.toLowerCase().replace(' ', '.')}@bizvan.com</p>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {isOwner ? <Badge>Owner</Badge> : <Badge variant="secondary">Member</Badge>}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Progress value={memberSpendPercentage} className="h-1.5 w-24" />
                                                        <span className="text-xs text-muted-foreground font-mono">
                                                            ${Math.floor(memberSpend).toLocaleString()}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon">
                                                                <MoreVertical className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent>
                                                            {!isOwner && (
                                                                <DropdownMenuItem>
                                                                    <UserPlus className="mr-2 h-4 w-4"/>
                                                                    Make Owner
                                                                </DropdownMenuItem>
                                                            )}
                                                            <DropdownMenuItem className="text-destructive">
                                                                <Trash2 className="mr-2 h-4 w-4"/>
                                                                Remove from Budget
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </TableCell>
                                            </TableRow>
                                        )})}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </div>
                <div className="lg:col-span-1 space-y-6">
                    <Card>
                        <CardHeader><CardTitle>Spending Summary</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                             <div>
                                <div className="flex justify-between items-baseline mb-1">
                                    <span className="font-mono text-2xl font-bold">${budget.spent.toLocaleString()}</span>
                                    <span className="text-sm text-muted-foreground">/ ${budget.allocation.toLocaleString()}</span>
                                </div>
                                 <Progress value={spentPercentage} />
                                <p className="text-xs text-muted-foreground mt-1">{spentPercentage.toFixed(1)}% of budget spent.</p>
                            </div>
                            <Separator />
                            <DetailItem label="Remaining" value={`$${(budget.allocation - budget.spent).toLocaleString()}`} />
                            <DetailItem label="Average Spend" value="$1,234.56" />
                            <Button className="w-full">View Transactions</Button>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex-row items-center gap-4 space-y-0">
                            <FileClock className="h-6 w-6 text-primary"/>
                            <CardTitle className="text-lg">History</CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm space-y-2">
                             {budget.lastModifiedBy && budget.lastModifiedDate && (
                                 <p className="text-muted-foreground">
                                    Last modified by <span className="font-medium text-foreground">{budget.lastModifiedBy}</span> on <span className="font-medium text-foreground">{format(new Date(budget.lastModifiedDate), "PPP")}</span>.
                                 </p>
                             )}
                            <Button variant="link" className="p-0 h-auto" asChild>
                                <Link href={`/control/audit-trail?entityType=Budget&entityId=${budget.id}`}>View full audit trail</Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
             </div>
        </div>
    );
}

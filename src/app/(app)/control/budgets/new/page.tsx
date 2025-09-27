
"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { PlusCircle, X, CalendarIcon, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { createBudget } from "@/services/budgets";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Combobox } from "@/components/ui/combobox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";


const SegmentedControlButton = ({ children, value, isSelected, onClick }: { children: React.ReactNode, value: string, isSelected: boolean, onClick: (value: string) => void }) => (
    <Button
        type="button"
        variant="outline"
        className={cn(
            "flex-1 justify-center rounded-none border-input bg-background text-muted-foreground shadow-sm hover:bg-accent hover:text-accent-foreground first:rounded-l-md last:rounded-r-md border-r-0 last:border-r",
            isSelected && "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground border-primary"
        )}
        onClick={() => onClick(value)}
    >
        {children}
    </Button>
)

const budgetPeriodNotes: Record<string, string> = {
    daily: "This budget allocation will repeat every day.",
    monthly: "This budget allocation will repeat every month.",
    annual: "This budget allocation will repeat every year.",
    "one-time": "This is a one-time budget that will not renew."
}

const mockUsers = [
    { value: 'alice@example.com', label: 'Alice Wonderland', avatar: 'https://i.pravatar.cc/150?u=alice' },
    { value: 'bob@example.com', label: 'Bob Builder', avatar: 'https://i.pravatar.cc/150?u=bob' },
    { value: 'charlie@example.com', label: 'Charlie Chaplin', avatar: 'https://i.pravatar.cc/150?u=charlie' },
    { value: 'diana@example.com', label: 'Diana Prince', avatar: 'https://i.pravatar.cc/150?u=diana' },
    { value: 'ethan@example.com', label: 'Ethan Hunt', avatar: 'https://i.pravatar.cc/150?u=ethan' },
];


export default function NewBudgetPage() {
    const { toast } = useToast();
    const router = useRouter();

    const [budgetUse, setBudgetUse] = React.useState('per-user');
    const [budgetPeriod, setBudgetPeriod] = React.useState('daily');
    const [owners, setOwners] = React.useState<{value: string, label: string, avatar: string}[]>([]);
    const [startDate, setStartDate] = React.useState<Date | undefined>(new Date());
    const [allocation, setAllocation] = React.useState(0);

    const handleCreateBudget = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (owners.length === 0) {
            toast({
                title: "Validation Error",
                description: "Please add at least one budget owner before creating the budget.",
                variant: "destructive",
            });
            return;
        }

        const formData = new FormData(event.currentTarget);
        const name = formData.get("name") as string;
        

        if (!name || allocation <= 0 || !startDate) {
            toast({
                title: "Validation Error",
                description: "Please provide a valid budget name, allocation, and start date.",
                variant: "destructive",
            });
            return;
        }
        
        try {
            const newBudget = await createBudget({
                name,
                allocation,
                spent: 0,
                type: 'Shared', // Placeholder
                members: owners.map(o => ({ name: o.label, src: o.avatar })), 
                startDate: format(startDate, "yyyy-MM-dd"),
            });
             await addAuditLog({
                user: "admin@example.com",
                action: "CREATE",
                entityType: "Budget",
                entityId: newBudget.id,
                details: `Created new budget: "${name}" with allocation of ${allocation}`,
            });
             toast({
                title: "Budget Created",
                description: `The "${name}" budget has been successfully created.`,
            });
            router.push("/control/budgets");
        } catch (error) {
            console.error("Failed to create budget:", error);
            toast({
                title: "Error",
                description: "There was an issue creating the budget.",
                variant: "destructive",
            });
        }
    };
    
    const handleAddOwner = (ownerValue: string) => {
        const ownerToAdd = mockUsers.find(u => u.value === ownerValue);
        if (ownerToAdd && !owners.some(o => o.value === ownerValue)) {
            setOwners(prev => [...prev, ownerToAdd]);
        }
    }

    const handleRemoveOwner = (ownerValue: string) => {
        setOwners(prev => prev.filter(o => o.value !== ownerValue));
    }


    return (
        <form onSubmit={handleCreateBudget}>
            <div className="space-y-6">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Create a New Budget</h1>
                        <p className="text-muted-foreground">Set up a new budget and define its policies.</p>
                    </div>
                     <div className="flex gap-2">
                        <Button variant="outline" asChild>
                            <Link href="/control/budgets">
                                <X className="mr-2 h-4 w-4" />
                                Cancel
                            </Link>
                        </Button>
                        <Button type="submit">Create Budget</Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Basic Details</CardTitle>
                            <CardDescription>Set up budget information and who can use it.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="name">Budget Name</Label>
                                <Input id="name" name="name" placeholder="Enter Budget name" />
                            </div>
                            <div className="space-y-2">
                                <Label>Owners</Label>
                                 <p className="text-sm text-muted-foreground">Budget owner can view budget info, spend, and configure policy</p>
                                 <Combobox
                                    options={mockUsers.filter(u => !owners.some(o => o.value === u.value))}
                                    value={""}
                                    onValueChange={handleAddOwner}
                                    placeholder="Add budget owners..."
                                    notFoundText="No users found."
                                 />
                                 {owners.length > 0 && (
                                     <div className="space-y-2 pt-2">
                                         {owners.map(owner => (
                                             <Badge key={owner.value} variant="secondary" className="flex items-center justify-between py-1.5 px-3">
                                                <div className="flex items-center gap-2">
                                                    <Avatar className="h-5 w-5">
                                                        <AvatarImage src={owner.avatar} />
                                                        <AvatarFallback>{owner.label.charAt(0)}</AvatarFallback>
                                                    </Avatar>
                                                    <span>{owner.label}</span>
                                                </div>
                                                 <button type="button" onClick={() => handleRemoveOwner(owner.value)} className="ml-2 rounded-full hover:bg-background/50 p-0.5">
                                                    <X className="h-3 w-3" />
                                                 </button>
                                             </Badge>
                                         ))}
                                     </div>
                                 )}
                            </div>
                             <div className="space-y-2">
                                <Label className={cn(owners.length === 0 && "text-muted-foreground/50")}>Users</Label>
                                 <RadioGroup defaultValue="all-users" className="gap-4" disabled={owners.length === 0}>
                                     <div className="flex items-center space-x-2">
                                         <RadioGroupItem value="all-users" id="all-users" />
                                         <Label htmlFor="all-users" className={cn("font-normal", owners.length === 0 && "text-muted-foreground/50")}>Apply for all current and future users</Label>
                                     </div>
                                      <div className="flex items-center space-x-2">
                                         <RadioGroupItem value="selected-users" id="selected-users" />
                                         <Label htmlFor="selected-users" className={cn("font-normal", owners.length === 0 && "text-muted-foreground/50")}>Apply for only to the selected user</Label>
                                     </div>
                                 </RadioGroup>
                            </div>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle>Budget Policies</CardTitle>
                            <CardDescription>Define how to use the budget.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                             <div className="space-y-2">
                                <Label htmlFor="allocation">Allocation</Label>
                                 <div className="flex items-center">
                                     <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground h-10">
                                         SGD
                                     </span>
                                     <Input id="allocation" name="allocation" type="number" value={allocation} onChange={e => setAllocation(Number(e.target.value))} placeholder="10,500,000" className="rounded-l-none text-right" />
                                 </div>
                            </div>
                             <div className="space-y-2">
                                <Label>Budget Use</Label>
                                 <div className="flex rounded-md shadow-sm">
                                     <SegmentedControlButton value="per-user" isSelected={budgetUse === 'per-user'} onClick={setBudgetUse}>Per User</SegmentedControlButton>
                                     <SegmentedControlButton value="shared" isSelected={budgetUse === 'shared'} onClick={setBudgetUse}>Shared Usage</SegmentedControlButton>
                                 </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Budget Period</Label>
                                 <div className="flex rounded-md shadow-sm">
                                    <SegmentedControlButton value="daily" isSelected={budgetPeriod === 'daily'} onClick={setBudgetPeriod}>Daily</SegmentedControlButton>
                                    <SegmentedControlButton value="monthly" isSelected={budgetPeriod === 'monthly'} onClick={setBudgetPeriod}>Monthly</SegmentedControlButton>
                                    <SegmentedControlButton value="annual" isSelected={budgetPeriod === 'annual'} onClick={setBudgetPeriod}>Annual</SegmentedControlButton>
                                    <SegmentedControlButton value="one-time" isSelected={budgetPeriod === 'one-time'} onClick={setBudgetPeriod}>One-time</SegmentedControlButton>
                                 </div>
                                 <p className="text-xs text-muted-foreground pt-1">{budgetPeriodNotes[budgetPeriod]}</p>
                            </div>
                             <div className="space-y-2">
                                <Label>Start Date</Label>
                                 <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !startDate && "text-muted-foreground")}>
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {startDate ? format(startDate, "PPP") : (<span>Pick a date</span>)}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar mode="single" selected={startDate} onSelect={setStartDate} initialFocus />
                                    </PopoverContent>
                                </Popover>
                                 <p className="text-xs text-muted-foreground pt-1">The budget will become active on this date.</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </form>
    );
}

    

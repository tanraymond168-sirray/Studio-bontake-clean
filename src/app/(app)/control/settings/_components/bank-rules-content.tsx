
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
import { MoreHorizontal, Bot, FileClock, ArrowRight, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";
import { createAutoCategorizationRule } from "@/ai/flows/create-auto-categorization-rule";

type BankRule = {
    id: string;
    name: string;
    conditions: string;
    category: string;
    lastModifiedBy?: string;
    lastModifiedDate?: string;
};

const initialRules: BankRule[] = [
    { id: 'br-001', name: 'Categorize Uber as Travel', conditions: 'Description contains "Uber"', category: 'Travel', lastModifiedBy: 'admin', lastModifiedDate: '2024-07-30' },
    { id: 'br-002', name: 'Categorize AWS as Software', conditions: 'Payee is "Amazon Web Services"', category: 'Software', lastModifiedBy: 'admin', lastModifiedDate: '2024-07-29' },
];


export const BankRulesContent = () => {
    const { toast } = useToast();
    const [rules, setRules] = React.useState<BankRule[]>(initialRules);
    const [ruleDescription, setRuleDescription] = React.useState('');
    const [isGenerating, setIsGenerating] = React.useState(false);

    const handleCreateRuleWithAI = async () => {
        if (!ruleDescription) {
            toast({ title: "Error", description: "Please describe the rule you want to create.", variant: "destructive" });
            return;
        }
        setIsGenerating(true);
        try {
            const result = await createAutoCategorizationRule({ description: ruleDescription });
            const newRule: BankRule = {
                id: `br-${Date.now()}`,
                name: result.name,
                conditions: result.conditions,
                category: result.category,
                lastModifiedBy: 'AI Assistant',
                lastModifiedDate: new Date().toISOString().split('T')[0],
            };
            setRules(prev => [...prev, newRule]);
             await addAuditLog({
                user: "AI Assistant",
                action: "CREATE",
                entityType: "Bank Rule",
                entityId: newRule.id,
                details: `AI created bank rule: "${newRule.name}" from description: "${ruleDescription}"`,
            } as any);
            toast({ title: "AI Rule Created", description: `New rule "${result.name}" has been added.` });
            setRuleDescription('');
        } catch (error) {
            console.error("AI Rule Creation Error:", error);
            toast({ title: "AI Error", description: "Could not create the rule. Please try again.", variant: "destructive" });
        } finally {
            setIsGenerating(false);
        }
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Bank Rules</CardTitle>
                    <CardDescription>Automate your bank reconciliation by creating rules to categorize transactions.</CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="space-y-4 rounded-md border bg-muted/50 p-4 mb-6">
                         <div className="flex items-center gap-2">
                            <Bot className="h-5 w-5 text-primary"/>
                            <h3 className="text-lg font-semibold">AI-Powered Rule Creation</h3>
                        </div>
                        <p className="text-sm text-muted-foreground">Describe a rule in plain English, and our AI will create it for you. For example: "If the payee is Starbucks, categorize it as Meals".</p>
                        <div className="flex items-center gap-2">
                            <Input 
                                placeholder="Describe the rule..."
                                value={ruleDescription}
                                onChange={(e) => setRuleDescription(e.target.value)}
                                disabled={isGenerating}
                            />
                            <Button onClick={handleCreateRuleWithAI} disabled={isGenerating}>
                                {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                                Create Rule
                            </Button>
                        </div>
                     </div>

                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Rule Name</TableHead>
                                    <TableHead>Conditions</TableHead>
                                    <TableHead>Action (Category)</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rules.map((rule) => (
                                    <TableRow key={rule.id}>
                                        <TableCell className="font-medium">
                                            {rule.name}
                                             {rule.lastModifiedBy && (
                                                <p className="text-xs text-muted-foreground/80 mt-1">
                                                    Modified by {rule.lastModifiedBy} on {rule.lastModifiedDate}
                                                </p>
                                            )}
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">{rule.conditions}</TableCell>
                                        <TableCell><Badge variant="secondary">{rule.category}</Badge></TableCell>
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
                                                    <DropdownMenuItem className="text-destructive">Delete</DropdownMenuItem>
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
                        <CardDescription>All changes to Bank Rules are recorded.</CardDescription>
                    </div>
                </CardHeader>
                <CardFooter>
                    <Button variant="outline" asChild>
                        <Link href="/control/audit-trail?entityType=Bank+Rule">View Audit Trail <ArrowRight className="ml-2 h-4 w-4"/></Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}

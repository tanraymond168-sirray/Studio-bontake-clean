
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
import { MoreHorizontal, PlusCircle, FileClock, ArrowRight, Edit, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";
import { getDunningPolicy, updateDunningPolicy, type DunningPolicy, type DunningLevel } from "@/services/dunning-policy";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const LevelDialog = ({ level, templates, isOpen, onOpenChange, onSave }: { level: DunningLevel | null, templates: Record<string, {id: string, name: string}>, isOpen: boolean, onOpenChange: (open: boolean) => void, onSave: (level: DunningLevel) => void }) => {
    const [daysOverdue, setDaysOverdue] = React.useState(0);
    const [templateId, setTemplateId] = React.useState('');

    React.useEffect(() => {
        if (level) {
            setDaysOverdue(level.daysOverdue);
            setTemplateId(level.templateId);
        }
    }, [level]);

    if (!level) return null;
    
    const handleSave = () => {
        onSave({ ...level, daysOverdue, templateId });
        onOpenChange(false);
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Edit Dunning Level {level.level}</DialogTitle>
                    <DialogDescription>Configure when this reminder is sent and which template to use.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="days-overdue">Send After (Days Overdue)</Label>
                        <Input id="days-overdue" type="number" value={daysOverdue} onChange={(e) => setDaysOverdue(parseInt(e.target.value) || 0)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="template-id">Email Template</Label>
                        <Select value={templateId} onValueChange={setTemplateId}>
                            <SelectTrigger id="template-id">
                                <SelectValue placeholder="Select a template" />
                            </SelectTrigger>
                            <SelectContent>
                                {Object.values(templates).map(t => (
                                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};


export const DunningPolicyContent = () => {
    const { toast } = useToast();
    const [policy, setPolicy] = React.useState<DunningPolicy | null>(null);
    const [editingLevel, setEditingLevel] = React.useState<DunningLevel | null>(null);

    const fetchPolicy = React.useCallback(async () => {
        // In a real app, companyId would come from user context
        const data = await getDunningPolicy("C-001");
        setPolicy(data);
    }, []);

    React.useEffect(() => {
        fetchPolicy();
    }, [fetchPolicy]);

    const handleSaveLevel = async (updatedLevel: DunningLevel) => {
        if (!policy) return;

        const newLevels = policy.levels.map(l => l.level === updatedLevel.level ? updatedLevel : l);
        const updatedPolicy = { ...policy, levels: newLevels };

        await updateDunningPolicy("C-001", updatedPolicy);
        setPolicy(updatedPolicy);

        await addAuditLog({
            user: "admin@example.com",
            action: "DUNNING_POLICY_UPDATED",
            entityType: "Dunning Policy",
            entityId: `level-${updatedLevel.level}`,
            details: `Updated dunning level ${updatedLevel.level} to trigger after ${updatedLevel.daysOverdue} days.`,
        });

        toast({ title: "Dunning Level Updated", description: "Your changes have been saved." });
    };

    const handleAddLevel = async () => {
        if (!policy) return;

        const newLevelNumber = policy.levels.length > 0 ? Math.max(...policy.levels.map(l => l.level)) + 1 : 1;
        const newLevel: DunningLevel = {
            level: newLevelNumber,
            daysOverdue: newLevelNumber * 7, // Default to weekly increments
            templateId: Object.keys(policy.templates)[0] || ''
        };
        
        const updatedPolicy = { ...policy, levels: [...policy.levels, newLevel] };
        await updateDunningPolicy("C-001", updatedPolicy);
        setPolicy(updatedPolicy);

        await addAuditLog({
            user: "admin@example.com",
            action: "DUNNING_POLICY_UPDATED",
            entityType: "Dunning Policy",
            entityId: `level-${newLevelNumber}`,
            details: `Added new dunning level ${newLevelNumber}.`,
        });

        toast({ title: "Dunning Level Added", description: `A new level has been added to the policy.` });
    };
    
    const handleDeleteLevel = async (level: DunningLevel) => {
        if (!policy) return;

        const updatedPolicy = { ...policy, levels: policy.levels.filter(l => l.level !== level.level) };
        await updateDunningPolicy("C-001", updatedPolicy);
        setPolicy(updatedPolicy);

        await addAuditLog({
            user: "admin@example.com",
            action: "DUNNING_POLICY_UPDATED",
            entityType: "Dunning Policy",
            entityId: `level-${level.level}`,
            details: `Deleted dunning level ${level.level}.`,
        });

        toast({ title: "Dunning Level Removed", description: `Level ${level.level} has been removed.`, variant: "destructive" });
    }

    if (!policy) {
        return <div>Loading...</div>;
    }
    
    const simpleTemplates = Object.fromEntries(Object.entries(policy.templates).map(([key, value]) => [key, {id: key, name: value.subject.split(': ')[0]}]));

    return (
        <div className="space-y-6">
            <LevelDialog
                level={editingLevel}
                templates={simpleTemplates}
                isOpen={!!editingLevel}
                onOpenChange={(open) => !open && setEditingLevel(null)}
                onSave={handleSaveLevel}
            />
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div>
                            <CardTitle>Dunning Policy</CardTitle>
                            <CardDescription>Configure the automated reminder schedule for overdue invoices.</CardDescription>
                        </div>
                        <Button onClick={handleAddLevel}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Add Reminder Level
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Level</TableHead>
                                    <TableHead>Days Overdue</TableHead>
                                    <TableHead>Email Template</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {policy.levels.map((level) => (
                                    <TableRow key={level.level}>
                                        <TableCell className="font-medium">Level {level.level}</TableCell>
                                        <TableCell>{level.daysOverdue} days</TableCell>
                                        <TableCell>{simpleTemplates[level.templateId]?.name || level.templateId}</TableCell>
                                        <TableCell className="text-right">
                                             <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => setEditingLevel(level)}>
                                                        <Edit className="mr-2 h-4 w-4" /> Edit
                                                    </DropdownMenuItem>
                                                     <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDeleteLevel(level)}>
                                                        <Trash2 className="mr-2 h-4 w-4" /> Delete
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
            <Card>
                <CardHeader className="flex-row items-center gap-4">
                    <FileClock className="h-6 w-6 text-primary"/>
                    <div>
                        <CardTitle className="text-lg">Audit Trail</CardTitle>
                        <CardDescription>All changes to Dunning Policies are recorded.</CardDescription>
                    </div>
                </CardHeader>
                <CardFooter>
                    <Button variant="outline" asChild>
                        <Link href="/control/audit-trail?entityType=Dunning+Policy">View Audit Trail <ArrowRight className="ml-2 h-4 w-4"/></Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
};

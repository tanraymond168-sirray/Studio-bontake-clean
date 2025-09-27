

"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlusCircle, Trash2, Bot, ArrowRight, MoreHorizontal, Info, Edit, X, Loader2, FileClock } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { Combobox } from "@/components/ui/combobox";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useModules } from "@/contexts/module-context";
import { createAutoApprovalRule } from "@/ai/flows/create-auto-approval-rule";
import Link from "next/link";
import { addAuditLog } from "@/services/audit";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Workflow = {
  id: string;
  name: string;
  module: string;
  triggerField: string;
  triggerOperator: string;
  triggerValue: string;
  steps: string[][];
  lastModifiedBy?: string;
  lastModifiedDate?: string;
};

type AutoApprovalRule = {
    id: string;
    name: string;
    conditions: string;
    lastModifiedBy?: string;
    lastModifiedDate?: string;
}

const initialWorkflows: Workflow[] = [
  {
    id: "wf-001",
    name: "Manager Approval for Expenses > $500",
    module: "Expenses",
    triggerField: "amount",
    triggerOperator: "greater-than",
    triggerValue: "500",
    steps: [["Submitter's Manager"]],
    lastModifiedBy: "admin",
    lastModifiedDate: "2024-07-22",
  },
  {
    id: "wf-002",
    name: "Finance & Manager for Invoices > $10,000",
    module: "Accounting",
    triggerField: "amount",
    triggerOperator: "greater-than",
    triggerValue: "10000",
    steps: [["Submitter's Manager"], ["Admin"]],
    lastModifiedBy: "diana",
    lastModifiedDate: "2024-07-25",
  },
  {
    id: "wf-003",
    name: "CEO approval for capital expenditure",
    module: "Expenses",
    triggerField: "category",
    triggerOperator: "equals",
    triggerValue: "capex",
    steps: [["Submitter's Manager"], ["Admin"], ["Super Admin"]],
    lastModifiedBy: "system",
    lastModifiedDate: "2024-07-20",
  },
   {
    id: "wf-004",
    name: "HR Manager approval for leave > 5 days",
    module: "HR",
    triggerField: "days",
    triggerOperator: "greater-than",
    triggerValue: "5",
    steps: [["Submitter's Manager"], ["Manager"]],
    lastModifiedBy: "system",
    lastModifiedDate: "2024-07-21",
  },
];

const initialAutoApprovalRules: AutoApprovalRule[] = [
    {
        id: 'ar-001',
        name: 'Auto-approve software under $50',
        conditions: 'Type is "Software" AND Amount is less than $50',
        lastModifiedBy: "admin",
        lastModifiedDate: "2024-07-28",
    }
]

const budgetOptions = [
    { value: "q3-marketing", label: "Q3 Marketing Campaign" },
    { value: "eng-infra", label: "Engineering Infrastructure" },
    { value: "sales-travel", label: "Sales T&E" },
    { value: "office-supplies", label: "Office Supplies" },
]

const categoryOptions = [
    { value: "travel", label: "Travel" },
    { value: "software", label: "Software & Subscriptions" },
    { value: "meals", label: "Meals & Entertainment" },
    { value: "supplies", label: "Office Supplies" },
    { value: "utilities", label: "Utilities" },
    { value: "capex", label: "Capital Expenditure" },
    { value: "other", label: "Other" },
]

const fullModuleOptions = [
    { value: 'Expenses', label: 'Expenses', moduleId: 'expenses'},
    { value: 'Accounting', label: 'Accounting', moduleId: 'accounting'},
    { value: 'HR', label: 'HR Management', moduleId: 'hr'},
]

const approverOptions = [
    { value: "submitters-manager", label: "Submitter's Manager" },
    { value: "role-admin", label: "Admin" },
    { value: "role-manager", label: "Manager" },
    { value: "role-employee", label: "Employee" },
    { value: "role-super-admin", label: "Super Admin" },
    { value: "user-alice", label: "Alice Wonderland" },
    { value: "user-bob", label: "Bob Builder" },
    { value: "user-charlie", label: "Charlie Chaplin" },
    { value: "user-diana", label: "Diana Prince" },
    { value: "user-ethan", label: "Ethan Hunt" },
]


const WorkflowDialog = ({ 
    isOpen, 
    onOpenChange, 
    onSave,
    workflow 
} : { 
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onSave: (workflow: Omit<Workflow, 'id'> | Workflow) => void;
    workflow: Omit<Workflow, 'id'> | Workflow | null;
}) => {
    const [name, setName] = React.useState("");
    const [module, setModule] = React.useState("Expenses");
    const [triggerField, setTriggerField] = React.useState("amount");
    const [triggerOperator, setTriggerOperator] = React.useState("greater-than");
    const [triggerValue, setTriggerValue] = React.useState("");
    const [steps, setSteps] = React.useState<string[][]>([]);
    const { enabledModules } = useModules();

    const moduleOptions = React.useMemo(() => {
        return fullModuleOptions.filter(opt => enabledModules[opt.moduleId as 'expenses' | 'accounting' | 'hr']);
    }, [enabledModules]);

    React.useEffect(() => {
        if (workflow && isOpen) {
            setName(workflow.name);
            setModule(workflow.module);
            setTriggerField(workflow.triggerField);
            setTriggerOperator(workflow.triggerOperator);
            setTriggerValue(workflow.triggerValue);
            setSteps(workflow.steps);
        } else if (!isOpen) {
            // Reset form when dialog closes
            setName("");
            setModule("Expenses");
            setTriggerField("amount");
            setTriggerOperator("greater-than");
            setTriggerValue("");
            setSteps([]);
        }
    }, [workflow, isOpen]);

    const handleSave = () => {
        const saveData = {
            ...(workflow || {}),
            name,
            module,
            triggerField,
            triggerOperator,
            triggerValue,
            steps,
        }
        onSave(saveData as Workflow);
        onOpenChange(false);
    }
    
    const renderTriggerValueInput = () => {
        switch(triggerField) {
            case 'category':
                return <Combobox options={categoryOptions} value={triggerValue} onValueChange={setTriggerValue} placeholder="Select a category..." notFoundText="No category found."/>
            case 'budget':
                return <Combobox options={budgetOptions} value={triggerValue} onValueChange={setTriggerValue} placeholder="Select a budget..." notFoundText="No budget found."/>
            case 'amount':
            default:
                return <Input placeholder="Enter value..." className="bg-background" value={triggerValue} onChange={(e) => setTriggerValue(e.target.value)}/>
        }
    }

    const handleAddStep = () => {
        setSteps(prev => [...prev, []]);
    }
    const handleRemoveStep = (index: number) => {
        setSteps(prev => prev.filter((_, i) => i !== index));
    }
    const handleAddApproverToStep = (index: number, approverValue: string) => {
        const approverLabel = approverOptions.find(opt => opt.value === approverValue)?.label;
        if (!approverLabel) return;
        setSteps(prev => {
            const newSteps = [...prev];
            if (!newSteps[index].includes(approverLabel)) {
                newSteps[index] = [...newSteps[index], approverLabel];
            }
            return newSteps;
        });
    }

    const handleRemoveApproverFromStep = (stepIndex: number, approverLabel: string) => {
         setSteps(prev => {
            const newSteps = [...prev];
            newSteps[stepIndex] = newSteps[stepIndex].filter(approver => approver !== approverLabel);
            return newSteps;
        });
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-3xl">
                 <DialogHeader>
                    <DialogTitle>{workflow && 'id' in workflow ? 'Edit' : 'Create'} Approval Workflow</DialogTitle>
                    <DialogDescription>
                        Define a multi-step approval process for expenses or payments.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-6 pt-4 max-h-[70vh] overflow-y-auto pr-4">
                    <div className="space-y-2">
                        <Label htmlFor="workflow-name">Workflow Name</Label>
                        <Input id="workflow-name" placeholder="e.g., High-Value Invoice Approval" value={name} onChange={(e) => setName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Module</Label>
                        <Select value={module} onValueChange={(v) => setModule(v)}>
                            <SelectTrigger className="w-[200px] bg-background"><SelectValue/></SelectTrigger>
                            <SelectContent>
                                {moduleOptions.map(opt => (
                                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">This workflow will apply to submissions in the selected module.</p>
                    </div>
                     <div className="space-y-2">
                        <Label>Trigger Conditions</Label>
                        <div className="flex items-center gap-2 p-3 bg-muted rounded-md">
                            <span className="text-sm font-medium">IF</span>
                            <Select value={triggerField} onValueChange={(v) => {setTriggerField(v); setTriggerValue('')}}>
                                <SelectTrigger className="w-[150px] bg-background"><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="amount">Amount</SelectItem>
                                    <SelectItem value="category">Category</SelectItem>
                                    <SelectItem value="budget">Budget</SelectItem>
                                    <SelectItem value="days">Days (for Leave)</SelectItem>
                                </SelectContent>
                            </Select>
                            <Select value={triggerOperator} onValueChange={setTriggerOperator}>
                                <SelectTrigger className="w-[180px] bg-background"><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="greater-than">Is Greater Than</SelectItem>
                                    <SelectItem value="less-than">Is Less Than</SelectItem>
                                    <SelectItem value="equals">Is Equal To</SelectItem>
                                </SelectContent>
                            </Select>
                            {renderTriggerValueInput()}
                        </div>
                    </div>
                     <div className="space-y-2">
                        <Label>Approval Steps</Label>
                        <div className="p-4 bg-muted rounded-md space-y-4">
                            {steps.length > 0 ? (
                                steps.map((step, index) => (
                                    <div key={index} className="flex items-start gap-2">
                                        {index > 0 && <div className="pt-3"><ArrowRight className="h-4 w-4 text-muted-foreground" /></div>}
                                        <div className="flex-1 space-y-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                {step.map(approver => (
                                                    <Badge key={approver} variant="secondary" className="gap-1.5 pr-1">
                                                        {approver}
                                                        <button onClick={() => handleRemoveApproverFromStep(index, approver)} className="rounded-full hover:bg-background/50">
                                                            <X className="h-3 w-3" />
                                                        </button>
                                                    </Badge>
                                                ))}
                                            </div>
                                            <Combobox
                                                options={approverOptions.filter(opt => !step.includes(opt.label))}
                                                value={""}
                                                onValueChange={(value) => handleAddApproverToStep(index, value)}
                                                placeholder="Select an approver..."
                                                notFoundText="No approver found."
                                            />
                                        </div>
                                        <Button variant="ghost" size="icon" onClick={() => handleRemoveStep(index)}>
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </div>
                                ))
                            ) : (
                                <div className="border-dashed border-2 flex items-center justify-center min-h-[80px] rounded-md">
                                    <p className="text-sm text-muted-foreground">No approval steps added yet.</p>
                                </div>
                            )}
                        </div>
                        <Button variant="outline" onClick={handleAddStep}><PlusCircle className="mr-2 h-4 w-4"/> Add Step</Button>
                    </div>

                    <div className="space-y-2">
                        <Label>Options</Label>
                        <div className="p-3 bg-muted rounded-md space-y-4">
                            <div className="flex items-start gap-4">
                                <Switch id="disallow-self-approval" defaultChecked />
                                <div>
                                    <Label htmlFor="disallow-self-approval">Disallow Self-Approval</Label>
                                    <p className="text-xs text-muted-foreground">
                                        If enabled, when a requestor is also an approver in a step, their approval is skipped. The request will pass to other approvers in the same step, or to an Admin if no other approvers exist.
                                    </p>
                                </div>
                            </div>
                             <div className="flex items-start gap-4">
                                <Switch id="one-time-approval" defaultChecked />
                                <div>
                                    <Label htmlFor="one-time-approval">One-time Approval</Label>
                                    <p className="text-xs text-muted-foreground">
                                        A user can only approve a transaction once in the entire flow, even if they appear in multiple steps. This prevents redundant approvals.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
                 <DialogFooter className="!mt-8">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Save Workflow</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const AutoApprovalRuleDialog = ({
    rule,
    isOpen,
    onOpenChange,
    onSave
} : {
    rule: AutoApprovalRule | null;
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onSave: (rule: AutoApprovalRule) => void;
}) => {
    const [name, setName] = React.useState('');
    const [conditions, setConditions] = React.useState('');

    React.useEffect(() => {
        if (rule && isOpen) {
            setName(rule.name);
            setConditions(rule.conditions);
        } else {
            setName('');
            setConditions('');
        }
    }, [rule, isOpen]);

    const handleSave = () => {
        if (rule) {
            onSave({ ...rule, name, conditions });
        }
        onOpenChange(false);
    }
    if (!rule) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Edit Auto-Approval Rule</DialogTitle>
                    <DialogDescription>Modify the name and conditions for this rule.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="rule-name">Rule Name</Label>
                        <Input id="rule-name" value={name} onChange={(e) => setName(e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="rule-conditions">Conditions</Label>
                        <Input id="rule-conditions" value={conditions} onChange={(e) => setConditions(e.target.value)} />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const WorkflowList = ({ workflows, onEdit, onDelete }: { workflows: Workflow[], onEdit: (wf: Workflow) => void, onDelete: (id: string) => void }) => {
    
    const getTriggerText = (wf: Workflow) => {
        let value = wf.triggerValue;
        if (wf.triggerField === 'category') {
            value = categoryOptions.find(c => c.value === wf.triggerValue)?.label || wf.triggerValue;
        } else if (wf.triggerField === 'budget') {
            value = budgetOptions.find(b => b.value === wf.triggerValue)?.label || wf.triggerValue;
        } else if (wf.triggerField === 'amount' || wf.triggerField === 'days') {
            value = `${wf.triggerField === 'amount' ? '$' : ''}${value}`;
        }
        return `${wf.triggerField} is ${wf.triggerOperator.replace('-', ' ')} ${value}`;
    }
    
    return (
        <div className="rounded-md border">
            <div className="grid grid-cols-12 px-4 py-2 font-medium text-muted-foreground text-sm">
                <div className="col-span-4">Workflow Name</div>
                <div className="col-span-3">Trigger</div>
                <div className="col-span-4">Steps</div>
                <div className="col-span-1 text-right">Actions</div>
            </div>
            <div className="divide-y border-t">
                {workflows.map(wf => (
                    <div key={wf.id} className="grid grid-cols-12 items-center px-4 py-3">
                        <div className="col-span-4">
                            <p className="font-medium">{wf.name}</p>
                            {wf.lastModifiedBy && (
                                <p className="text-xs text-muted-foreground/80 mt-1">
                                    Modified by {wf.lastModifiedBy} on {wf.lastModifiedDate}
                                </p>
                            )}
                        </div>
                        <div className="col-span-3 text-sm text-muted-foreground font-mono capitalize">{getTriggerText(wf)}</div>
                        <div className="col-span-4 flex items-center gap-2 flex-wrap">
                            {wf.steps.map((step, index) => (
                                <React.Fragment key={index}>
                                    {index > 0 && <ArrowRight className="h-4 w-4 text-muted-foreground"/>}
                                    <div className="flex flex-wrap gap-1">
                                        {step.map(approver => (
                                             <Badge key={approver} variant="secondary">{approver}</Badge>
                                        ))}
                                    </div>
                                </React.Fragment>
                            ))}
                        </div>
                        <div className="col-span-1 flex justify-end">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                        <span className="sr-only">Open menu</span>
                                        <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => onEdit(wf)}>Edit</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => {}}>Duplicate</DropdownMenuItem>
                                    <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => onDelete(wf.id)}>Delete</DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                ))}
                {workflows.length === 0 && (
                    <p className="text-center text-sm text-muted-foreground py-8">No workflows for this module.</p>
                )}
            </div>
        </div>
    )
}

export const ApprovalPoliciesContent = () => {
    const { toast } = useToast();
    const [workflows, setWorkflows] = React.useState<Workflow[]>(initialWorkflows);
    const [isWorkflowDialogOpen, setIsWorkflowDialogOpen] = React.useState(false);
    const [editingWorkflow, setEditingWorkflow] = React.useState<Omit<Workflow, 'id'> | Workflow | null>(null);

    const [autoApprovalRules, setAutoApprovalRules] = React.useState<AutoApprovalRule[]>(initialAutoApprovalRules);
    const [isRuleDialogOpen, setIsRuleDialogOpen] = React.useState(false);
    const [editingRule, setEditingRule] = React.useState<AutoApprovalRule | null>(null);
    const [isGeneratingRule, setIsGeneratingRule] = React.useState(false);
    const [ruleDescription, setRuleDescription] = React.useState('');

    const handleNewWorkflow = () => {
        setEditingWorkflow({ name: "", module: "Expenses", triggerField: "amount", triggerOperator: "greater-than", triggerValue: "", steps: [] });
        setIsWorkflowDialogOpen(true);
    };

    const handleEditWorkflow = (workflow: Workflow) => {
        setEditingWorkflow(workflow);
        setIsWorkflowDialogOpen(true);
    };

    const handleDeleteWorkflow = async (id: string) => {
        const workflowToDelete = workflows.find(wf => wf.id === id);
        if (!workflowToDelete) return;

        setWorkflows(prev => prev.filter(wf => wf.id !== id));
        
        await addAuditLog({
            user: "admin@example.com",
            action: "DELETE",
            entityType: "Approval Workflow",
            entityId: id,
            details: `Deleted workflow: "${workflowToDelete.name}"`,
        });

        toast({
            title: "Workflow Deleted",
            description: "The approval workflow has been deleted.",
        });
    };

    const handleSaveWorkflow = async (workflowData: Omit<Workflow, 'id'> | Workflow) => {
        const updatedData = {
            ...workflowData,
            lastModifiedBy: 'admin',
            lastModifiedDate: new Date().toISOString().split('T')[0],
        };

        if ('id' in updatedData) {
            // Editing existing
            setWorkflows(prev => prev.map(wf => wf.id === updatedData.id ? updatedData as Workflow : wf));
            await addAuditLog({
                user: "admin@example.com",
                action: "UPDATE",
                entityType: "Approval Workflow",
                entityId: updatedData.id,
                details: `Updated workflow: "${updatedData.name}"`,
            });
            toast({ title: "Workflow Updated", description: "The approval workflow has been saved."});
        } else {
            // Creating new
            const newWorkflow: Workflow = { ...updatedData, id: `wf-${Date.now()}` } as Workflow;
            setWorkflows(prev => [...prev, newWorkflow]);
            await addAuditLog({
                user: "admin@example.com",
                action: "CREATE",
                entityType: "Approval Workflow",
                entityId: newWorkflow.id,
                details: `Created new workflow: "${newWorkflow.name}"`,
            });
            toast({ title: "Workflow Created", description: "The new approval workflow has been created."});
        }
    };
    
    const handleEditRule = (rule: AutoApprovalRule) => {
        setEditingRule(rule);
        setIsRuleDialogOpen(true);
    }
    
    const handleSaveRule = async (ruleData: AutoApprovalRule) => {
        const updatedRule = { 
            ...ruleData, 
            lastModifiedBy: 'admin', 
            lastModifiedDate: new Date().toISOString().split('T')[0] 
        };
        setAutoApprovalRules(prev => prev.map(r => r.id === updatedRule.id ? updatedRule : r));

        await addAuditLog({
            user: "admin@example.com",
            action: "UPDATE",
            entityType: "Auto-Approval Rule",
            entityId: updatedRule.id,
            details: `Updated rule: "${updatedRule.name}"`,
        });

        toast({ title: "Rule Updated", description: "The auto-approval rule has been saved." });
    }

    const handleDeleteRule = async (id: string) => {
        const ruleToDelete = autoApprovalRules.find(r => r.id === id);
        if (!ruleToDelete) return;
        
        setAutoApprovalRules(prev => prev.filter(r => r.id !== id));
        
        await addAuditLog({
            user: "admin@example.com",
            action: "DELETE",
            entityType: "Auto-Approval Rule",
            entityId: id,
            details: `Deleted rule: "${ruleToDelete.name}"`,
        });
        toast({ title: "Rule Deleted", description: "The auto-approval rule has been deleted." });
    }

    const handleCreateRuleWithAI = async () => {
        if (!ruleDescription) {
            toast({ title: "Error", description: "Please describe the rule you want to create.", variant: "destructive" });
            return;
        }
        setIsGeneratingRule(true);
        try {
            const result = await createAutoApprovalRule({ description: ruleDescription });
            const newRule: AutoApprovalRule = {
                id: `ar-${Date.now()}`,
                name: result.name,
                conditions: result.conditions,
                lastModifiedBy: 'AI Assistant',
                lastModifiedDate: new Date().toISOString().split('T')[0],
            };
            setAutoApprovalRules(prev => [...prev, newRule]);
             await addAuditLog({
                user: "AI Assistant",
                action: "CREATE",
                entityType: "Auto-Approval Rule",
                entityId: newRule.id,
                details: `AI created rule: "${newRule.name}" from description: "${ruleDescription}"`,
            });
            toast({ title: "AI Rule Created", description: `New rule "${result.name}" has been added.` });
            setRuleDescription('');
        } catch (error) {
            console.error("AI Rule Creation Error:", error);
            toast({ title: "AI Error", description: "Could not create the rule. Please try again.", variant: "destructive" });
        } finally {
            setIsGeneratingRule(false);
        }
    }
    
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Approval Policies</h1>
                    <p className="text-muted-foreground">Define workflows for who needs to approve different expenses and payments.</p>
                </div>
                <Button onClick={handleNewWorkflow}><PlusCircle className="mr-2 h-4 w-4"/> New Workflow</Button>
            </div>

            <WorkflowDialog 
                isOpen={isWorkflowDialogOpen}
                onOpenChange={setIsWorkflowDialogOpen}
                onSave={handleSaveWorkflow}
                workflow={editingWorkflow}
            />

            <AutoApprovalRuleDialog
                rule={editingRule}
                isOpen={isRuleDialogOpen}
                onOpenChange={setIsRuleDialogOpen}
                onSave={handleSaveRule}
            />
            
            <Card className="bg-muted/30 border-dashed">
                <CardHeader>
                    <CardTitle>Default Approval Rule</CardTitle>
                    <CardDescription>
                        If a submission does not match any of the custom workflows below and no ad-hoc approver is assigned, it will automatically follow this default rule.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center gap-2 text-sm">
                        <span>Single-step approval by anyone with the</span>
                        <Badge variant="secondary">Admin</Badge>
                        <span>role.</span>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Custom Approval Workflows</CardTitle>
                    <CardDescription>All multi-step approval chains for your organization, organized by module.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="Expenses">
                        <TabsList>
                            <TabsTrigger value="Expenses">Expenses</TabsTrigger>
                            <TabsTrigger value="Accounting">Accounting</TabsTrigger>
                            <TabsTrigger value="HR">HR Management</TabsTrigger>
                        </TabsList>
                        <TabsContent value="Expenses" className="pt-4">
                            <WorkflowList workflows={workflows.filter(wf => wf.module === 'Expenses')} onEdit={handleEditWorkflow} onDelete={handleDeleteWorkflow}/>
                        </TabsContent>
                         <TabsContent value="Accounting" className="pt-4">
                             <WorkflowList workflows={workflows.filter(wf => wf.module === 'Accounting')} onEdit={handleEditWorkflow} onDelete={handleDeleteWorkflow}/>
                        </TabsContent>
                         <TabsContent value="HR" className="pt-4">
                             <WorkflowList workflows={workflows.filter(wf => wf.module === 'HR')} onEdit={handleEditWorkflow} onDelete={handleDeleteWorkflow}/>
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <Bot className="h-5 w-5 text-primary"/>
                        <CardTitle className="text-lg">AI-Powered Rule Creation</CardTitle>
                    </div>
                    <CardDescription>Describe an auto-approval rule in plain English, and our AI will create it for you. For example: "auto-approve software expenses under $50".</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="rule-description">Describe the rule...</Label>
                        <Input id="rule-description" placeholder="e.g., Auto-approve all travel expenses under $200" value={ruleDescription} onChange={(e) => setRuleDescription(e.target.value)} disabled={isGeneratingRule}/>
                    </div>
                    <div className="flex justify-end">
                        <Button onClick={handleCreateRuleWithAI} disabled={isGeneratingRule}>
                            {isGeneratingRule && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                            Create Auto-Approval Rule
                        </Button>
                    </div>
                </CardContent>
            </Card>

             <Card>
                <CardHeader>
                    <CardTitle>Auto-Approval Rules</CardTitle>
                    <CardDescription>Rules that automatically approve transactions without human intervention.</CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="rounded-md border">
                         <div className="grid grid-cols-12 px-4 py-2 font-medium text-muted-foreground text-sm">
                            <div className="col-span-5">Rule Name</div>
                            <div className="col-span-6">Conditions</div>
                            <div className="col-span-1 text-right">Actions</div>
                        </div>
                        <div className="divide-y border-t">
                            {autoApprovalRules.map(rule => (
                                <div key={rule.id} className="grid grid-cols-12 items-center px-4 py-3">
                                    <div className="col-span-5">
                                        <p className="font-medium">{rule.name}</p>
                                        {rule.lastModifiedBy && (
                                            <p className="text-xs text-muted-foreground/80 mt-1">
                                                Modified by {rule.lastModifiedBy} on {rule.lastModifiedDate}
                                            </p>
                                        )}
                                    </div>
                                    <div className="col-span-6 text-sm text-muted-foreground font-mono">{rule.conditions}</div>
                                    <div className="col-span-1 flex justify-end">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => handleEditRule(rule)}>Edit</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => {}}>Duplicate Rule</DropdownMenuItem>
                                                <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDeleteRule(rule.id)}>Delete</DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader className="flex-row items-center gap-4">
                    <FileClock className="h-6 w-6 text-primary"/>
                    <div>
                        <CardTitle className="text-lg">Audit Trail</CardTitle>
                        <CardDescription>All changes to Approval Policies are recorded.</CardDescription>
                    </div>
                </CardHeader>
                <CardFooter>
                    <Button variant="outline" asChild>
                        <Link href="/control/audit-trail">View Audit Trail <ArrowRight className="ml-2 h-4 w-4"/></Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}

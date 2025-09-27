

"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import {
  Lock,
  Loader2,
  CheckCircle,
  Circle,
  AlertCircle,
  MoreHorizontal,
  PlusCircle,
  Trash2,
  Unlock,
  Bot,
} from "lucide-react";
import { addAuditLog } from "@/services/audit";
import { useToast } from "@/hooks/use-toast";
import {
  getChecklist,
  updateTaskStatus,
  addTask,
  removeTask,
  listChecklists,
  lockPeriod,
  unlockPeriod,
  CloseChecklist,
  CloseTask,
  CloseTaskStatus,
} from "@/services/month-close";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { useUser } from "@/contexts/user-context";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { explainCloseVariances } from "@/ai/flows/month-close-flow";
import { type ExplainCloseVariancesOutput } from "@/ai/flows/month-close-flow.types";
import { generateTrialBalance } from "@/services/trial-balance";
import { generateBalanceSheet, generateProfitAndLoss } from "@/services/financial-statements";


const TaskStatusIcon = ({ status }: { status: CloseTaskStatus }) => {
  switch (status) {
    case "Completed":
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    case "Blocked":
      return <AlertCircle className="h-5 w-5 text-destructive" />;
    case "In Progress":
      return <Loader2 className="h-5 w-5 animate-spin text-blue-500" />;
    default:
      return <Circle className="h-5 w-5 text-muted-foreground" />;
  }
};

const AddTaskDialog = ({ onSave, period, companyId } : { onSave: () => void, period: string, companyId: string}) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [name, setName] = React.useState('');
    const [description, setDescription] = React.useState('');
    const { toast } = useToast();

    const handleSave = async () => {
        if (!name) {
            toast({ title: "Task name is required.", variant: "destructive"});
            return;
        }
        await addTask(companyId, period, { name, description, status: 'Not Started'});
        onSave();
        setIsOpen(false);
        setName('');
        setDescription('');
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Task
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Add Custom Task</DialogTitle>
                    <DialogDescription>Add a new task to the checklist for {period}.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="task-name">Task Name</Label>
                        <Input id="task-name" value={name} onChange={e => setName(e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="task-desc">Description (Optional)</Label>
                        <Input id="task-desc" value={description} onChange={e => setDescription(e.target.value)} />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button onClick={handleSave}>Save Task</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const AICloseAssistant = ({ checklist, companyId, period } : { checklist: CloseChecklist | null, companyId: string, period: string }) => {
    const [isAnalyzing, setIsAnalyzing] = React.useState(false);
    const [issues, setIssues] = React.useState<ExplainCloseVariancesOutput['issues'] | null>(null);
    const { toast } = useToast();

    const handleAnalyze = async () => {
        if (!checklist) {
            toast({ title: 'No checklist data available to analyze.', variant: 'destructive' });
            return;
        }
        setIsAnalyzing(true);
        setIssues(null);
        try {
            // In a real app, you'd probably fetch these fresh
            const trialBalance = await generateTrialBalance(companyId, period);
            const pAndL = await generateProfitAndLoss(companyId, period);
            const balanceSheet = await generateBalanceSheet(companyId, period);

            const result = await explainCloseVariances({
                companyId,
                period,
                trialBalance,
                financialStatements: { pAndL, balanceSheet },
                checklist
            });
            setIssues(result.issues);
        } catch (error) {
            console.error(error);
            toast({ title: 'AI Analysis Failed', description: 'Could not get analysis from the AI assistant.', variant: 'destructive' });
        } finally {
            setIsAnalyzing(false);
        }
    }
    
    const handleLogAdjustment = (issueDescription: string) => {
        addAuditLog({
            companyId,
            user: 'admin@example.com',
            action: 'MEC_AI_ADJUSTMENT_LOGGED',
            entityType: 'MonthEndClose',
            entityId: period,
            details: `User logged an adjustment based on AI suggestion: "${issueDescription}"`
        });
        toast({ title: 'Adjustment Logged', description: 'This action has been recorded in the audit trail.'});
    }
    
     const severityBadgeClass = (severity: 'High' | 'Medium' | 'Low') => {
        switch (severity) {
            case 'High': return 'bg-destructive/80 text-destructive-foreground';
            case 'Medium': return 'bg-yellow-500/80 text-white';
            case 'Low': return 'bg-blue-500/80 text-white';
        }
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Bot className="h-5 w-5 text-primary"/>
                        <CardTitle>AI Close Assistant</CardTitle>
                    </div>
                    <Button variant="outline" onClick={handleAnalyze} disabled={isAnalyzing}>
                        {isAnalyzing && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                        Analyze Variances
                    </Button>
                </div>
                <CardDescription>Get AI-powered insights on your month-end close process.</CardDescription>
            </CardHeader>
            <CardContent>
                {isAnalyzing && (
                    <div className="space-y-2">
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                    </div>
                )}
                {issues && issues.length > 0 && (
                     <div className="space-y-3">
                         {issues.map((issue, index) => (
                             <div key={index} className="p-3 rounded-md border bg-muted/50 space-y-2">
                                <div className="flex items-center justify-between">
                                    <h4 className="font-semibold text-sm">{issue.type}</h4>
                                     <Badge className={severityBadgeClass(issue.severity)}>{issue.severity}</Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">{issue.description}</p>
                                <div className="pt-2 flex justify-between items-center">
                                    <p className="text-xs font-medium">Suggested Action: <span className="font-normal italic">{issue.suggestedAction}</span></p>
                                    <Button size="sm" variant="secondary" onClick={() => handleLogAdjustment(issue.description)}>Log as Adjustment</Button>
                                </div>
                             </div>
                         ))}
                    </div>
                )}
                {issues && issues.length === 0 && !isAnalyzing && (
                    <div className="text-center py-8 text-muted-foreground text-sm">
                        <CheckCircle className="h-6 w-6 mx-auto mb-2 text-green-500"/>
                        <p>AI analysis complete. No high-priority issues found.</p>
                    </div>
                )}
                 {!issues && !isAnalyzing && (
                    <div className="text-center py-8 text-muted-foreground text-sm">
                        <p>Click "Analyze Variances" to get started.</p>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}

export default function MonthEndClosePage() {
  const { toast } = useToast();
  const { effectiveRole, companyId, user } = useUser();
  const [isLoading, setIsLoading] = React.useState(true);
  const [checklist, setChecklist] = React.useState<CloseChecklist | null>(null);
  const [progress, setProgress] = React.useState(0);
  
  const [selectedPeriod, setSelectedPeriod] = React.useState("2024-07");

  const canManageClose = effectiveRole === "Super Admin" || effectiveRole === "Admin";
  const canUnlock = effectiveRole === "Super Admin";

  const isPeriodLocked = checklist?.isLocked || false;
  
  const fetchChecklistData = React.useCallback(async () => {
    if (!companyId) return;
    setIsLoading(true);
    try {
        const checklistData = await getChecklist(companyId, selectedPeriod);
        const progressData = await listChecklists(companyId, parseInt(selectedPeriod.split('-')[0]));
        
        if(checklistData) {
            setChecklist(checklistData);
            const periodProgress = progressData.find(p => p.period === selectedPeriod);
            setProgress(periodProgress?.progress || 0);
        } else {
            // If no checklist exists, create one (in a real app, this might be a user action)
            const newChecklist = await createChecklist(companyId, selectedPeriod);
            setChecklist(newChecklist);
            setProgress(0);
        }
    } catch (error) {
        console.error(error);
        toast({ title: "Error fetching checklist.", variant: 'destructive'});
    } finally {
        setIsLoading(false);
    }
  }, [companyId, selectedPeriod, toast]);

  React.useEffect(() => {
    fetchChecklistData();
  }, [fetchChecklistData]);
  
  const handleStatusChange = async (taskId: string, newStatus: CloseTaskStatus) => {
    if (!companyId) return;
    if (isPeriodLocked) {
        toast({ title: "Period Locked", description: "Cannot update tasks in a locked period.", variant: "destructive"});
        return;
    }
    await updateTaskStatus(companyId, selectedPeriod, taskId, user?.id || "user-id-placeholder", newStatus);
    toast({ title: "Task Status Updated" });
    await fetchChecklistData();
  }
  
  const handleRemoveTask = async (taskId: string) => {
     if (!companyId) return;
     if (isPeriodLocked) {
        toast({ title: "Period Locked", description: "Cannot remove tasks from a locked period.", variant: "destructive"});
        return;
    }
     await removeTask(companyId, selectedPeriod, taskId);
     toast({ title: "Task Removed" });
     await fetchChecklistData();
  }

  const handleLockPeriod = async () => {
      if (!companyId) return;
      if (progress < 100) {
        toast({ title: "Cannot Lock Period", description: "All tasks must be completed before locking.", variant: "destructive" });
        return;
      }
      await lockPeriod(companyId, selectedPeriod, user?.id || "user-id-placeholder");
      toast({ title: "Period Locked", description: `The accounting period ${selectedPeriod} has been locked.`});
      await fetchChecklistData();
  }

   const handleUnlockPeriod = async () => {
      if (!companyId) return;
      if (!canUnlock) {
          toast({ title: "Permission Denied", description: "You do not have permission to unlock periods.", variant: "destructive"});
          return;
      }
      await unlockPeriod(companyId, selectedPeriod, user?.id || "user-id-placeholder");
      toast({ title: "Period Unlocked", description: `The accounting period ${selectedPeriod} has been unlocked.`});
      await fetchChecklistData();
  }
  
  const allTasksCompleted = progress === 100;

  if (!canManageClose) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Month-End Close</CardTitle>
          <CardDescription>
            Status of the current accounting period.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-48 flex flex-col items-center justify-center text-center border-2 border-dashed rounded-lg">
            <Lock className="h-8 w-8 text-muted-foreground" />
            <p className="mt-2 text-lg font-medium">Read-Only Access</p>
            <p className="text-muted-foreground">
              The month-end close process can only be managed by users with
              Admin or Controller roles.
            </p>
            <p className="mt-4 font-semibold">
              The period for July 2024 is currently{" "}
              <span className="text-green-600">Open</span>.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div>
                        <CardTitle>Month-End Close</CardTitle>
                        <CardDescription>A guided workflow to ensure a timely and accurate month-end close.</CardDescription>
                    </div>
                     <div className="flex items-center gap-2">
                        <Select value={selectedPeriod} onValueChange={setSelectedPeriod} disabled={isPeriodLocked}>
                            <SelectTrigger className="w-[200px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="2024-07">July 2024</SelectItem>
                                <SelectItem value="2024-06">June 2024</SelectItem>
                                <SelectItem value="2024-05">May 2024</SelectItem>
                            </SelectContent>
                        </Select>
                        <AddTaskDialog onSave={fetchChecklistData} period={selectedPeriod} companyId={companyId} />
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                 <div className="mb-6 space-y-2">
                    <div className="flex justify-between items-center text-sm">
                        <div className="text-muted-foreground">Checklist Progress</div>
                        {isPeriodLocked ? (
                            <div className="flex items-center gap-2 font-semibold text-red-600">
                                <Lock className="h-4 w-4" />
                                Period Locked
                            </div>
                        ) : (
                             <span>{Math.round(progress)}%</span>
                        )}
                    </div>
                    <Progress value={progress} />
                 </div>
                 {isLoading ? (
                     <div className="space-y-2">
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                     </div>
                 ) : checklist && checklist.tasks.length > 0 ? (
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Task</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Assigned To</TableHead>
                                    <TableHead>Completed At</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {checklist.tasks.map((task) => (
                                    <TableRow key={task.id} className={cn(isPeriodLocked && "opacity-60")}>
                                        <TableCell>
                                            <p className="font-medium flex items-center gap-2">
                                                <TaskStatusIcon status={task.status} /> {task.name}
                                            </p>
                                            <p className="text-xs text-muted-foreground pl-7">{task.description}</p>
                                        </TableCell>
                                        <TableCell>
                                            <Select value={task.status} onValueChange={(v) => handleStatusChange(task.id, v as CloseTaskStatus)} disabled={isPeriodLocked}>
                                                <SelectTrigger className="w-[150px]">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="Not Started">Not Started</SelectItem>
                                                    <SelectItem value="In Progress">In Progress</SelectItem>
                                                    <SelectItem value="Completed">Completed</SelectItem>
                                                    <SelectItem value="Blocked">Blocked</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                        <TableCell>{task.assignedTo || '-'}</TableCell>
                                        <TableCell>{task.completedAt ? new Date(task.completedAt).toLocaleDateString() : '-'}</TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0" disabled={isPeriodLocked}>
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent>
                                                    <DropdownMenuItem disabled={isPeriodLocked}>Add Note</DropdownMenuItem>
                                                    <DropdownMenuItem disabled={isPeriodLocked}>Reassign</DropdownMenuItem>
                                                    <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleRemoveTask(task.id)} disabled={isPeriodLocked}>
                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                        Remove Task
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                 ) : (
                    <div className="text-center py-12 text-muted-foreground">
                        <p>No checklist found for this period. Click 'Add Task' to create one.</p>
                    </div>
                 )}
            </CardContent>
             <CardFooter className="flex w-full justify-between items-center border-t pt-6">
                <AICloseAssistant checklist={checklist} companyId={companyId} period={selectedPeriod} />
                 <div className="flex gap-2">
                    {canUnlock && isPeriodLocked && (
                        <Button variant="destructive" onClick={handleUnlockPeriod}>
                             <Unlock className="mr-2 h-4 w-4" /> Unlock Period
                        </Button>
                    )}
                    {!isPeriodLocked && (
                        <Button onClick={handleLockPeriod} disabled={!allTasksCompleted}>
                             <Lock className="mr-2 h-4 w-4" /> Lock Period
                        </Button>
                    )}
                </div>
            </CardFooter>
        </Card>
    </div>
  );
}

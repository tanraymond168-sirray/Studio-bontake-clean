
"use server"

import { addAuditLog } from "./audit";

// --- Type Definitions ---

export type CloseTaskStatus = 'Not Started' | 'In Progress' | 'Completed' | 'Blocked';

export type CloseTask = {
  id: string;
  companyId: string;
  period: string; // e.g., "2024-07"
  name: string;   // e.g., "Bank Reconciliation", "Lock AP"
  description?: string;
  status: CloseTaskStatus;
  assignedTo?: string; // userId
  completedAt?: string;
  notes?: string;
};

export type CloseChecklist = {
  companyId: string;
  period: string;
  tasks: CloseTask[];
  createdAt: string;
  updatedAt: string;
  isLocked: boolean;
};

// --- Mock Data Store ---

let mockChecklists: CloseChecklist[] = [
    {
        companyId: 'C-001',
        period: '2024-07',
        createdAt: '2024-08-01T10:00:00Z',
        updatedAt: '2024-08-05T11:00:00Z',
        isLocked: false,
        tasks: [
            { id: 'task-1', companyId: 'C-001', period: '2024-07', name: 'Review AR Aging', description: "Ensure all customer payments are up to date.", status: 'Completed', completedAt: '2024-08-02T14:00:00Z' },
            { id: 'task-2', companyId: 'C-001', period: '2024-07', name: 'Review AP Aging', description: "Verify all vendor bills are accounted for.", status: 'Completed', completedAt: '2024-08-02T15:00:00Z' },
            { id: 'task-3', companyId: 'C-001', period: '2024-07', name: 'Post Accruals', description: "Post all necessary journal entries for accruals and prepayments.", status: 'In Progress', assignedTo: 'U-002' },
            { id: 'task-4', companyId: 'C-001', period: '2024-07', name: 'Bank Reconciliation', description: "Reconcile all company bank accounts.", status: 'Blocked', notes: "Waiting for final statement from OCBC." },
            { id: 'task-5', companyId: 'C-001', period: '2024-07', name: 'FX Revaluation', description: "Run foreign exchange revaluation.", status: 'Not Started' },
            { id: 'task-6', companyId: 'C-001', period: '2024-07', name: 'Generate Trial Balance', description: "Generate and review the trial balance.", status: 'Not Started' },
            { id: 'task-7', companyId: 'C-001', period: '2024-07', name: 'Lock Period', description: "Lock the accounting period to prevent further changes.", status: 'Not Started' },
        ]
    }
];

const defaultTasks: Omit<CloseTask, 'id' | 'companyId' | 'period' | 'status'>[] = [
    { name: "Review AR Aging", description: "Ensure all customer payments are up to date." },
    { name: "Review AP Aging", description: "Verify all vendor bills are accounted for." },
    { name: "FX Revaluation", description: "Run foreign exchange revaluation on all accounts." },
    { name: "Post Accruals", description: "Post all necessary journal entries for accruals and prepayments." },
    { name: "Bank Reconciliation", description: "Reconcile all company bank accounts." },
    { name: "Generate Trial Balance", description: "Generate and review the trial balance for accuracy." },
    { name: "Lock Period", description: "Lock the accounting period to prevent further changes." },
];

// --- Service Functions ---

export async function isPeriodLocked(companyId: string, date: Date | string): Promise<boolean> {
    const checkDate = new Date(date);
    const period = `${checkDate.getFullYear()}-${(checkDate.getMonth() + 1).toString().padStart(2, '0')}`;
    const checklist = await getChecklist(companyId, period);
    return checklist?.isLocked || false;
}

export async function createChecklist(companyId: string, period: string): Promise<CloseChecklist> {
    const existing = mockChecklists.find(c => c.companyId === companyId && c.period === period);
    if (existing) {
        throw new Error(`A checklist for ${period} already exists.`);
    }

    const now = new Date().toISOString();
    const newChecklist: CloseChecklist = {
        companyId,
        period,
        createdAt: now,
        updatedAt: now,
        isLocked: false,
        tasks: defaultTasks.map((task, index) => ({
            ...task,
            id: `task-${period}-${index}`,
            companyId,
            period,
            status: 'Not Started',
        })),
    };

    mockChecklists.push(newChecklist);

    await addAuditLog({
        companyId,
        user: "system",
        action: "MEC_CHECKLIST_CREATED",
        entityType: "MonthEndChecklist",
        entityId: period,
        details: `Created month-end close checklist for ${period}.`,
    });

    return JSON.parse(JSON.stringify(newChecklist));
}

export async function getChecklist(companyId: string, period: string): Promise<CloseChecklist | undefined> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const checklist = mockChecklists.find(c => c.companyId === companyId && c.period === period);
    return checklist ? JSON.parse(JSON.stringify(checklist)) : undefined;
}

export async function updateTaskStatus(companyId: string, period: string, taskId: string, userId: string, newStatus?: CloseTaskStatus): Promise<CloseTask> {
    const checklist = mockChecklists.find(c => c.companyId === companyId && c.period === period);
    if (!checklist) {
        throw new Error("Checklist not found.");
    }
    const task = checklist.tasks.find(t => t.id === taskId);
    if (!task) {
        throw new Error("Task not found.");
    }

    if (newStatus) {
        task.status = newStatus;
    }
    task.assignedTo = userId; // Log who last updated it
    task.completedAt = task.status === 'Completed' ? new Date().toISOString() : undefined;
    checklist.updatedAt = new Date().toISOString();
    
    await addAuditLog({
        companyId,
        user: userId,
        action: "MEC_TASK_UPDATED",
        entityType: "MonthEndTask",
        entityId: taskId,
        details: `Updated task "${task.name}" for period ${period} to status "${task.status}".`,
    });

    return JSON.parse(JSON.stringify(task));
}

export async function addTask(companyId: string, period: string, task: Omit<CloseTask, 'id' | 'companyId' | 'period'>): Promise<CloseTask> {
     const checklist = mockChecklists.find(c => c.companyId === companyId && c.period === period);
    if (!checklist) {
        throw new Error("Checklist not found.");
    }
    const newTask: CloseTask = {
        ...task,
        id: `task-custom-${Date.now()}`,
        companyId,
        period,
    };
    checklist.tasks.push(newTask);
    checklist.updatedAt = new Date().toISOString();

    await addAuditLog({
        companyId,
        user: task.assignedTo || 'system',
        action: "MEC_TASK_CREATED",
        entityType: "MonthEndTask",
        entityId: newTask.id,
        details: `Added custom task "${newTask.name}" to checklist for ${period}.`,
    });

    return JSON.parse(JSON.stringify(newTask));
}

export async function removeTask(companyId: string, period: string, taskId: string): Promise<void> {
    const checklist = mockChecklists.find(c => c.companyId === companyId && c.period === period);
    if (!checklist) {
        throw new Error("Checklist not found.");
    }
    const taskIndex = checklist.tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) {
        throw new Error("Task not found.");
    }
    
    const [removedTask] = checklist.tasks.splice(taskIndex, 1);
    checklist.updatedAt = new Date().toISOString();

    await addAuditLog({
        companyId,
        user: 'system', // Should be the current user
        action: "MEC_TASK_REMOVED",
        entityType: "MonthEndTask",
        entityId: taskId,
        details: `Removed task "${removedTask.name}" from checklist for ${period}.`,
    });
}

export async function listChecklists(companyId: string, year: number): Promise<{ period: string, progress: number }[]> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const yearStr = year.toString();
    const companyChecklists = mockChecklists.filter(c => c.companyId === companyId && c.period.startsWith(yearStr));

    return companyChecklists.map(checklist => {
        const completedTasks = checklist.tasks.filter(t => t.status === 'Completed').length;
        const totalTasks = checklist.tasks.length;
        const progress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
        return { period: checklist.period, progress: Math.round(progress) };
    });
}

export async function lockPeriod(companyId: string, period: string, userId: string): Promise<void> {
    const checklist = mockChecklists.find(c => c.companyId === companyId && c.period === period);
    if (!checklist) {
        throw new Error("Checklist not found.");
    }
    checklist.isLocked = true;
    checklist.updatedAt = new Date().toISOString();

    await addAuditLog({
        companyId,
        user: userId,
        action: 'MEC_PERIOD_LOCKED',
        entityType: 'Accounting Period',
        entityId: period,
        details: `Locked accounting period ${period}.`
    });
}

export async function unlockPeriod(companyId: string, period: string, userId: string): Promise<void> {
     const checklist = mockChecklists.find(c => c.companyId === companyId && c.period === period);
    if (!checklist) {
        throw new Error("Checklist not found.");
    }
    checklist.isLocked = false;
    checklist.updatedAt = new Date().toISOString();

    await addAuditLog({
        companyId,
        user: userId,
        action: 'MEC_PERIOD_UNLOCKED',
        entityType: 'Accounting Period',
        entityId: period,
        details: `Unlocked accounting period ${period}.`
    });
}

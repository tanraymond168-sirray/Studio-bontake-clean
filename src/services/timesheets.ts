
"use server";

import { addAuditLog } from "./audit";
import { isPeriodLocked } from "./month-close";

export type TimeEntry = {
    projectId: string;
    projectName: string;
    hours: number[]; // Array of 7 numbers for Mon-Sun
};

export type TimesheetStatus = 'Draft' | 'Submitted' | 'Approved' | 'Rejected';

export type Timesheet = {
    id: string;
    employeeId: string;
    employeeName: string;
    weekOf: string; // e.g., "2024-07-29" (Monday of the week)
    status: TimesheetStatus;
    totalHours: number;
    entries: TimeEntry[];
    submittedAt?: string;
    approvedAt?: string;
    approverId?: string;
};

// In-memory store
let mockTimesheets: Timesheet[] = [
    {
        id: 'TS-001',
        employeeId: 'U-003',
        employeeName: 'Charlie Chaplin',
        weekOf: '2024-07-29',
        status: 'Submitted',
        totalHours: 40,
        entries: [
            { projectId: 'PROJ-001', projectName: 'Project Phoenix', hours: [8, 8, 8, 8, 8, 0, 0] },
        ],
        submittedAt: '2024-08-05T10:00:00Z',
    },
    {
        id: 'TS-002',
        employeeId: 'U-002',
        employeeName: 'Bob Builder',
        weekOf: '2024-07-29',
        status: 'Draft',
        totalHours: 32,
        entries: [
             { projectId: 'PROJ-001', projectName: 'Project Phoenix', hours: [8, 8, 8, 8, 0, 0, 0] },
        ],
    },
];

export async function getTimesheetsForEmployee(employeeId: string): Promise<Timesheet[]> {
    return mockTimesheets.filter(t => t.employeeId === employeeId);
}

export async function getTimesheetsForManager(managerId: string): Promise<Timesheet[]> {
    // In a real app, this would check the reporting line.
    // Here, we just return all submitted timesheets not created by the manager.
    return mockTimesheets.filter(t => t.status === 'Submitted' && t.employeeId !== managerId);
}

export async function submitTimesheet(timesheetId: string, userId: string): Promise<Timesheet> {
    const timesheet = mockTimesheets.find(t => t.id === timesheetId);
    if (!timesheet) throw new Error("Timesheet not found");
    if (timesheet.employeeId !== userId) throw new Error("Permission denied");
    if (timesheet.status !== 'Draft') throw new Error("Only draft timesheets can be submitted.");

    if (await isPeriodLocked('C-001', timesheet.weekOf)) {
        throw new Error("Cannot submit timesheet for a locked period.");
    }

    timesheet.status = 'Submitted';
    timesheet.submittedAt = new Date().toISOString();
    
    await addAuditLog({
        companyId: "C-001",
        user: userId,
        action: 'TIMESHEET_SUBMITTED',
        entityType: 'Timesheet',
        entityId: timesheetId,
        details: `Submitted timesheet for week of ${timesheet.weekOf}. Total hours: ${timesheet.totalHours}.`
    });

    return timesheet;
}

export async function approveTimesheet(timesheetId: string, approverId: string): Promise<Timesheet> {
    const timesheet = mockTimesheets.find(t => t.id === timesheetId);
    if (!timesheet) throw new Error("Timesheet not found");
    if (timesheet.status !== 'Submitted') throw new Error("Only submitted timesheets can be approved.");
    
     if (await isPeriodLocked('C-001', timesheet.weekOf)) {
        throw new Error("Cannot approve timesheet for a locked period.");
    }
    
    timesheet.status = 'Approved';
    timesheet.approverId = approverId;
    timesheet.approvedAt = new Date().toISOString();

    await addAuditLog({
        companyId: "C-001",
        user: approverId,
        action: 'TIMESHEET_APPROVED',
        entityType: 'Timesheet',
        entityId: timesheetId,
        details: `Approved timesheet for ${timesheet.employeeName} for week of ${timesheet.weekOf}.`
    });

    return timesheet;
}

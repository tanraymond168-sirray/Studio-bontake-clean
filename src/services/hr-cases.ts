
"use server";

import { addAuditLog } from "./audit";

export type CaseCategory = 'Payroll' | 'Leave' | 'Benefits' | 'Onboarding' | 'General';
export type CasePriority = 'High' | 'Medium' | 'Low';
export type CaseStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

export type Case = {
    id: string;
    companyId: string;
    employeeId: string;
    employeeName: string;
    submittedAt: string;
    subject: string;
    description: string;
    category: CaseCategory;
    priority: CasePriority;
    status: CaseStatus;
    assignee?: string; // User ID of assigned HR person
};

let mockCases: Case[] = [
    {
        id: 'CASE-001',
        companyId: 'C-001',
        employeeId: 'U-002',
        employeeName: 'Bob Builder',
        submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        subject: 'Question about my last payslip',
        description: 'I think there might be a mistake in my tax deduction for last month. Can someone check it?',
        category: 'Payroll',
        priority: 'High',
        status: 'Open',
    },
    {
        id: 'CASE-002',
        companyId: 'C-001',
        employeeId: 'U-003',
        employeeName: 'Charlie Chaplin',
        submittedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        subject: 'Can I carry over my leave?',
        description: 'I have some unused annual leave from last year. Can I carry it over to this year?',
        category: 'Leave',
        priority: 'Medium',
        status: 'Resolved',
        assignee: 'Alice Wonderland'
    },
];

export async function createCase(data: Omit<Case, 'id' | 'submittedAt' | 'status'>): Promise<Case> {
    const newCase: Case = {
        ...data,
        id: `CASE-${String(mockCases.length + 3).padStart(3, '0')}`,
        submittedAt: new Date().toISOString(),
        status: 'Open',
    };
    mockCases.unshift(newCase);
    await addAuditLog({
        companyId: data.companyId,
        user: data.employeeName,
        action: 'HR_CASE_CREATED',
        entityType: 'HR Case',
        entityId: newCase.id,
        details: `Created new HR case: "${data.subject}"`,
    });
    return newCase;
}

export async function getCasesForEmployee(employeeId: string): Promise<Case[]> {
    return mockCases.filter(c => c.employeeId === employeeId);
}

export async function getCasesForHR(companyId: string): Promise<Case[]> {
    return mockCases.filter(c => c.companyId === companyId);
}

export async function assignCase(caseId: string, assignee: string, currentUserId: string): Promise<Case> {
    const caseIndex = mockCases.findIndex(c => c.id === caseId);
    if (caseIndex === -1) throw new Error("Case not found");

    mockCases[caseIndex].assignee = assignee;
    mockCases[caseIndex].status = 'In Progress';
    
    await addAuditLog({
        companyId: mockCases[caseIndex].companyId,
        user: currentUserId,
        action: 'HR_CASE_ASSIGNED',
        entityType: 'HR Case',
        entityId: caseId,
        details: `Assigned case ${caseId} to ${assignee}`,
    });

    return mockCases[caseIndex];
}

export async function resolveCase(caseId: string, currentUserId: string): Promise<Case> {
    const caseIndex = mockCases.findIndex(c => c.id === caseId);
    if (caseIndex === -1) throw new Error("Case not found");

    mockCases[caseIndex].status = 'Resolved';

     await addAuditLog({
        companyId: mockCases[caseIndex].companyId,
        user: currentUserId,
        action: 'HR_CASE_RESOLVED',
        entityType: 'HR Case',
        entityId: caseId,
        details: `Resolved case ${caseId}`,
    });
    
    return mockCases[caseIndex];
}

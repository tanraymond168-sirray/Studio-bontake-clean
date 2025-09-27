

"use server"

import { addAuditLog } from "./audit";
import { getReimbursements } from "./reimbursement";
import { createExpectedTransactionsForRun } from "./expected-bank-transactions";
import { isPeriodLocked } from "./month-close";

export type PaymentRunStatus = 'Draft' | 'PendingApproval' | 'Approved' | 'Exported' | 'Paid' | 'Canceled';

export type PaymentRunItem = { 
    id: string; 
    sourceType: 'Bill' | 'Reimbursement' | 'Payroll'; 
    sourceId: string; 
    vendorId: string; 
    amount: number; 
    currency: string; 
    costCenterId?: string; 
    notes?: string; 
};

export type PaymentRun = { 
    id: string; 
    companyId: string; 
    createdAt: string; 
    createdBy: string; 
    scheduledDate?: string; 
    bankAccountId?: string; 
    currency: string; 
    totalAmount: number; 
    status: PaymentRunStatus; 
    items: PaymentRunItem[]; 
    approvals: { userId: string; at: string; }[]; 
};


// In-memory store for mock data
let mockPaymentRuns: PaymentRun[] = [];

// Helper to find a run and check permissions
const findRun = (runId: string, companyId: string) => {
    const run = mockPaymentRuns.find(r => r.id === runId && r.companyId === companyId);
    if (!run) throw new Error("Payment run not found or access denied.");
    return run;
}

export async function createRun(companyId: string, createdBy: string, currency: string): Promise<PaymentRun> {
    const newRun: PaymentRun = {
        id: `PR-${Date.now()}`,
        companyId,
        createdAt: new Date().toISOString(),
        createdBy,
        currency,
        totalAmount: 0,
        status: 'Draft',
        items: [],
        approvals: [],
    };
    mockPaymentRuns.push(newRun);
    await addAuditLog({ companyId, user: createdBy, action: 'PAYMENT_RUN_CREATED', entityType: 'PaymentRun', entityId: newRun.id, details: `Created new draft payment run ${newRun.id} in ${currency}.` });
    return newRun;
}

export async function addItems(runId: string, companyId: string, items: Omit<PaymentRunItem, 'id'>[]): Promise<PaymentRun> {
    const run = findRun(runId, companyId);
    if (run.status !== 'Draft') throw new Error("Can only add items to a Draft payment run.");

    const newItems = items.map(item => ({ ...item, id: `PRI-${Date.now()}-${Math.random()}` }));
    run.items.push(...newItems);
    run.totalAmount = run.items.reduce((sum, item) => sum + item.amount, 0);
    
    await addAuditLog({ companyId, user: 'system', action: 'PAYMENT_RUN_UPDATED', entityType: 'PaymentRun', entityId: run.id, details: `Added ${items.length} items to payment run ${runId}.` });
    return run;
}

export async function removeItem(runId: string, companyId: string, itemId: string): Promise<PaymentRun> {
    const run = findRun(runId, companyId);
    if (run.status !== 'Draft') throw new Error("Can only remove items from a Draft payment run.");

    const originalLength = run.items.length;
    run.items = run.items.filter(item => item.id !== itemId);
    
    if(run.items.length < originalLength) {
        run.totalAmount = run.items.reduce((sum, item) => sum + item.amount, 0);
        await addAuditLog({ companyId, user: 'system', action: 'PAYMENT_RUN_UPDATED', entityType: 'PaymentRun', entityId: run.id, details: `Removed item ${itemId} from payment run ${runId}.` });
    }
    return run;
}

export async function updateRunMeta(runId: string, companyId: string, meta: { scheduledDate?: string, bankAccountId?: string }): Promise<PaymentRun> {
    const run = findRun(runId, companyId);
    if (run.status !== 'Draft' && run.status !== 'PendingApproval') throw new Error("Can only update metadata on a Draft or Pending Approval payment run.");
    
    run.scheduledDate = meta.scheduledDate ?? run.scheduledDate;
    run.bankAccountId = meta.bankAccountId ?? run.bankAccountId;
    
    await addAuditLog({ companyId, user: 'system', action: 'PAYMENT_RUN_UPDATED', entityType: 'PaymentRun', entityId: run.id, details: `Updated metadata for payment run ${runId}.` });
    return run;
}

export async function updateItemAmount(runId: string, companyId: string, itemId: string, newAmount: number): Promise<PaymentRun> {
    const run = findRun(runId, companyId);
    if (run.status !== 'Draft') throw new Error("Can only edit amounts in a Draft payment run.");
    
    const itemIndex = run.items.findIndex(i => i.id === itemId);
    if (itemIndex === -1) throw new Error("Item not found in payment run.");
    
    const item = run.items[itemIndex];
    
    // Fetch original bill to validate against outstanding amount
    const allTransactions = await getReimbursements(companyId);
    const originalTransaction = allTransactions.find(t => t.id === item.sourceId);
    const outstandingAmount = originalTransaction?.amountDue ?? originalTransaction?.convertedAmount ?? 0;

    if (newAmount > outstandingAmount) {
        throw new Error(`Payment amount ($${newAmount}) cannot exceed the outstanding amount ($${outstandingAmount}).`);
    }

    const oldAmount = item.amount;
    item.amount = newAmount;

    // Recalculate total
    run.totalAmount = run.items.reduce((sum, currentItem) => sum + currentItem.amount, 0);

    await addAuditLog({
        companyId,
        user: 'system', // In a real app, get current user
        action: 'PAYMENT_RUN_ITEM_UPDATED',
        entityType: 'PaymentRun',
        entityId: run.id,
        details: `Updated amount for item ${item.sourceId} in run ${runId} from $${oldAmount.toFixed(2)} to $${newAmount.toFixed(2)}.`,
    });

    return run;
}


export async function submitForApproval(runId: string, companyId: string, userId: string): Promise<PaymentRun> {
    const run = findRun(runId, companyId);
    if (run.status !== 'Draft') throw new Error("Can only submit a Draft payment run for approval.");
    if (run.items.length === 0) throw new Error("Cannot submit an empty payment run.");
    
    run.status = 'PendingApproval';
    await addAuditLog({ companyId, user: userId, action: 'PAYMENT_RUN_SUBMITTED_FOR_APPROVAL', entityType: 'PaymentRun', entityId: run.id, details: `Submitted payment run ${runId} for approval.` });
    return run;
}

export async function approve(runId: string, companyId: string, userId: string): Promise<PaymentRun> {
    const run = findRun(runId, companyId);
    if (run.status !== 'PendingApproval') throw new Error("Can only approve a run that is pending approval.");
    if (run.createdBy === userId) throw new Error("Maker-checker policy violation: Creator cannot approve their own payment run.");

    if (run.scheduledDate && await isPeriodLocked(companyId, run.scheduledDate)) {
         await addAuditLog({
            companyId,
            user: userId,
            action: 'PERIOD_LOCK_BLOCKED',
            entityType: 'PaymentRun',
            entityId: runId,
            details: `Attempted to approve payment run scheduled for a locked period.`,
        });
        throw new Error("Cannot approve a payment run scheduled for a locked accounting period.");
    }

    run.status = 'Approved';
    run.approvals.push({ userId, at: new Date().toISOString() });
    
    await addAuditLog({ companyId, user: userId, action: 'PAYMENT_RUN_APPROVED', entityType: 'PaymentRun', entityId: run.id, details: `Payment run ${runId} approved by ${userId}.` });
    return run;
}

export async function markExported(runId: string, companyId: string, meta: { fileName: string, format: string }): Promise<PaymentRun> {
    const run = findRun(runId, companyId);
    if (run.status !== 'Approved') throw new Error("Can only export an Approved payment run.");
    
    run.status = 'Exported';
    
    // Create expected transactions for reconciliation
    await createExpectedTransactionsForRun(run);

    await addAuditLog({ companyId, user: 'system', action: 'PAYMENT_RUN_EXPORTED', entityType: 'PaymentRun', entityId: run.id, details: `Generated bank file ${meta.fileName} for run ${runId} in ${meta.format} format.` });
    return run;
}

export async function markPaid(runId: string, companyId: string, bankTxnRef: string): Promise<PaymentRun> {
    const run = findRun(runId, companyId);
    if (run.status !== 'Exported') throw new Error("Can only mark an Exported payment run as paid.");
    
    run.status = 'Paid';
    await addAuditLog({ companyId, user: 'system', action: 'PAYMENT_RUN_PAID', entityType: 'PaymentRun', entityId: run.id, details: `Marked payment run ${runId} as paid. Bank Transaction Ref: ${bankTxnRef}.` });
    return run;
}

export async function cancel(runId: string, companyId: string, userId: string): Promise<PaymentRun> {
    const run = findRun(runId, companyId);
    if (run.status === 'Paid') throw new Error("Cannot cancel a paid payment run.");
    
    const originalStatus = run.status;
    const action = originalStatus === 'PendingApproval' ? 'PAYMENT_RUN_REJECTED' : 'PAYMENT_RUN_CANCELED';
    const details = originalStatus === 'PendingApproval'
        ? `Rejected payment run ${runId} by ${userId}.`
        : `Canceled payment run ${runId} from status: ${originalStatus}.`;

    run.status = 'Canceled';
    await addAuditLog({ companyId, user: userId, action, entityType: 'PaymentRun', entityId: run.id, details });
    return run;
}

export async function listRuns(companyId: string): Promise<PaymentRun[]> {
    return mockPaymentRuns.filter(r => r.companyId === companyId);
}

export async function getRun(runId: string, companyId: string): Promise<PaymentRun | undefined> {
    return mockPaymentRuns.find(r => r.id === runId && r.companyId === companyId);
}

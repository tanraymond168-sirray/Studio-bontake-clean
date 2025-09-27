

"use server"

// This service now acts as a unified transaction log for the demo.
// In a real application, you'd have separate services and a unified data layer.
import { isPeriodLocked } from "./month-close";
import { addAuditLog } from "./audit";

export type CommunicationLog = {
    date: string;
    level: number;
    type: 'Email' | 'Call';
    notes: string;
}

export interface Reimbursement {
    id: string;
    companyId: string;
    requestor?: string;
    merchant: string;
    amount: number;
    currency: string;
    convertedAmount: number;
    transactionDate: string;
    category: string;
    budget?: string;
    description?: string;
    attachment?: any;
    status: 'Pending' | 'Approved' | 'Rejected' | 'Paid' | 'Reconciled' | 'Unreconciled' | 'Sent' | 'Overdue' | 'PartPaid';
    type: 'Reimbursement' | 'Bill' | 'Corporate Card' | 'Payroll' | 'Invoice' | 'Write-Off' | 'Credit Note' | 'Transfer' | 'Intercompany';
    // Represents the converted amount at the time the transaction was recorded (e.g., invoice date)
    originalConvertedAmount?: number;
    glAccount?: string;
    dueDate?: string;
    amountDue?: number;
    lastReminderAt?: string;
    communications?: CommunicationLog[];
}

export interface LedgerEntry {
    id: string;
    date: string;
    type: string;
    ref: string;
    description: string;
    account: string;
    debit: number;
    credit: number;
}

// Mock database for all transactions
let mockUnifiedTransactions: Reimbursement[] = [
    { id: 'INV-001', companyId: 'C-001', requestor: 'system', merchant: 'Innovate Corp', amount: 2500.00, transactionDate: '2024-07-20T00:00:00Z', category: 'Sales', status: 'Paid', type: 'Invoice', currency: 'USD', convertedAmount: 2500.00, originalConvertedAmount: 2500.00, description: 'Q3 Consulting Services', glAccount: '4000 - Sales Revenue', dueDate: '2024-08-19T00:00:00Z', amountDue: 0, lastReminderAt: '2024-07-25T00:00:00Z' },
    { id: 'INV-002', companyId: 'C-001', requestor: 'system', merchant: 'Tech Solutions Ltd.', amount: 5000.00, transactionDate: '2024-07-22T00:00:00Z', category: 'Sales', status: 'Overdue', type: 'Invoice', currency: 'USD', convertedAmount: 5000.00, originalConvertedAmount: 5000.00, description: 'Software Development', glAccount: '4000 - Sales Revenue', dueDate: '2024-08-21T00:00:00Z', amountDue: 5000.00, lastReminderAt: '2024-08-28T00:00:00Z', communications: [{date: "2024-08-28T10:00:00Z", level: 1, type: "Email", notes: "Level 1 automated dunning notice sent."}]},
    { id: 'INV-003', companyId: 'C-001', requestor: 'system', merchant: 'Global Connect', amount: 15000.50, transactionDate: '2024-06-15T00:00:00Z', category: 'Sales', status: 'Overdue', type: 'Invoice', currency: 'USD', convertedAmount: 15000.50, originalConvertedAmount: 15000.50, description: 'Platform Subscription', glAccount: '4000 - Sales Revenue', dueDate: '2024-07-15T00:00:00Z', amountDue: 15000.50, lastReminderAt: '2024-07-20T00:00:00Z' },
    { id: 'REIM-004', companyId: 'C-001', requestor: 'charlie', merchant: 'Microsoft', amount: 69.00, transactionDate: '2024-07-30T09:00:00Z', category: 'Software', status: 'Pending', type: 'Reimbursement', currency: 'USD', convertedAmount: 69.00, budget: 'Engineering', description: 'Copilot Pro subscription', glAccount: '6200 - Software Expense' },
    { id: 'PAY-007', companyId: 'C-001', requestor: 'system', merchant: 'July 2024 Payroll', amount: 250000, transactionDate: '2024-07-31T00:00:00Z', category: 'Payroll', status: 'Approved', type: 'Payroll', currency: 'USD', convertedAmount: 250000, budget: 'Company', glAccount: '7000 - Salaries & Wages' },
    { id: 'REIM-001', companyId: 'C-001', requestor: 'myself', merchant: 'Uber', amount: 15.75, transactionDate: '2024-07-28T10:30:00Z', category: 'Travel', status: 'Pending', type: 'Reimbursement', currency: 'USD', convertedAmount: 15.75, budget: 'Sales', description: 'Ride to airport', glAccount: '6300 - Travel Expense' },
    { id: 'REIM-002', companyId: 'C-001', requestor: 'alice', merchant: 'Zoom', amount: 149.99, transactionDate: '2024-07-27T11:00:00Z', category: 'Software', status: 'Approved', type: 'Reimbursement', currency: 'USD', convertedAmount: 149.99, budget: 'Engineering', description: 'Annual subscription', glAccount: '6200 - Software Expense' },
    { id: 'BILL-001', companyId: 'C-001', requestor: 'system', merchant: 'AWS', amount: 1250.00, transactionDate: '2024-07-26T00:00:00Z', category: 'Software', status: 'Paid', type: 'Bill', currency: 'USD', convertedAmount: 1250.00, originalConvertedAmount: 1250.00, budget: 'Engineering', description: 'Monthly cloud hosting', glAccount: '6200 - Software Expense', dueDate: '2024-08-25T00:00:00Z', amountDue: 0.00 },
    { id: 'CARD-001', companyId: 'C-001', requestor: 'bob', merchant: 'Marriott Bonvoy', amount: 450.75, transactionDate: '2024-07-25T14:00:00Z', category: 'Travel', status: 'Reconciled', type: 'Corporate Card', currency: 'USD', convertedAmount: 450.75, budget: 'Sales', description: 'Hotel for client visit', glAccount: '6300 - Travel Expense' },
    { id: 'REIM-003', companyId: 'C-001', requestor: 'myself', merchant: 'Starbucks', amount: 5.25, transactionDate: '2024-07-24T08:00:00Z', category: 'Meals', status: 'Rejected', type: 'Reimbursement', currency: 'USD', convertedAmount: 5.25, budget: 'Marketing', description: 'Coffee', glAccount: '6400 - Meals & Entertainment' },
    { id: 'BILL-002', companyId: 'C-001', requestor: 'system', merchant: 'Staples', amount: 350.00, transactionDate: '2024-07-28T00:00:00Z', category: 'Office Supplies', status: 'Paid', type: 'Bill', currency: 'USD', convertedAmount: 350.00, originalConvertedAmount: 350.00, budget: 'Operations', description: 'Office supply restock', glAccount: '6500 - Office Supplies', dueDate: '2024-08-27T00:00:00Z', amountDue: 0.00 },
    { id: 'PAY-006', companyId: 'C-001', requestor: 'system', merchant: 'June 2024 Payroll', amount: 248000, transactionDate: '2024-06-30T00:00:00Z', category: 'Payroll', status: 'Paid', type: 'Payroll', currency: 'USD', convertedAmount: 248000, budget: 'Company', description: 'June Payroll', glAccount: '7000 - Salaries & Wages' },
    { id: 'BILL-003', companyId: 'C-001', requestor: 'system', merchant: 'Atlassian', amount: 1000.00, transactionDate: '2024-08-15T00:00:00Z', category: 'Software', status: 'Approved', type: 'Bill', currency: 'EUR', convertedAmount: 1080.00, originalConvertedAmount: 1050.00, description: 'Annual Jira Subscription', glAccount: '6200 - Software Expense', dueDate: '2024-09-14T00:00:00Z', amountDue: 1080.00 },

    // Data for Company B
    { id: 'B-INV-001', companyId: 'C-002', requestor: 'system', merchant: 'Local Biz', amount: 800.00, transactionDate: '2024-07-25T00:00:00Z', category: 'Sales', status: 'Paid', type: 'Invoice', currency: 'EUR', convertedAmount: 864.00, originalConvertedAmount: 864.00, description: 'Local services rendered', glAccount: '4000 - Sales Revenue', dueDate: '2024-08-24T00:00:00Z', amountDue: 0.00 },
    { id: 'B-REIM-001', companyId: 'C-002', requestor: 'frank', merchant: 'Local Cafe', amount: 25.00, transactionDate: '2024-07-29T10:30:00Z', category: 'Meals', status: 'Approved', type: 'Reimbursement', currency: 'EUR', convertedAmount: 27.00, budget: 'Sales', description: 'Client meeting', glAccount: '6400 - Meals & Entertainment' },

    // Intercompany Transactions
    { id: 'IC-001', companyId: 'C-001', requestor: 'system', merchant: 'Company B (Subsidiary)', amount: 10000.00, transactionDate: '2024-07-15T00:00:00Z', category: 'Intercompany', status: 'Paid', type: 'Intercompany', currency: 'USD', convertedAmount: 10000.00, description: 'Intercompany Loan to Subsidiary', glAccount: '1500 - Intercompany Receivables/Payables' },
    { id: 'IC-002', companyId: 'C-002', requestor: 'system', merchant: 'Company A (Parent)', amount: -10000.00, transactionDate: '2024-07-15T00:00:00Z', category: 'Intercompany', status: 'Paid', type: 'Intercompany', currency: 'EUR', convertedAmount: -10800.00, description: 'Intercompany Loan from Parent', glAccount: '1500 - Intercompany Receivables/Payables' },
];


const getCategoryExpenseAccount = (category: string): string => {
    const mapping: Record<string, string> = {
        'travel': '6300 - Travel Expense',
        'software': '6200 - Software Expense',
        'meals': '6400 - Meals & Entertainment',
        'supplies': '6500 - Office Supplies',
        'office supplies': '6500 - Office Supplies',
        'utilities': '6600 - Utilities Expense',
        'payroll': '7000 - Salaries & Wages',
        'sales': '4000 - Sales Revenue',
        'bank fees': '8100 - Bank Fees & Discrepancies',
        'internal transfer': '1020 - Inter-Account Transfers',
        'service outage credit': '6200 - Software Expense', // Map credit reason to an expense account
        'returned goods': '6500 - Office Supplies', // Map credit reason to an expense account
        'service level credit': '4100 - Sales Returns & Allowances',
        'intercompany': '1500 - Intercompany Receivables/Payables',
        'other': '6900 - Miscellaneous Expense',
    };
    return mapping[category.toLowerCase()] || '6900 - Miscellaneous Expense';
}

// Function to add a new transaction (reimbursement, bill, etc.)
export async function addReimbursement(reimbursementData: Omit<Reimbursement, 'id'>): Promise<Reimbursement> {
    if (await isPeriodLocked(reimbursementData.companyId, reimbursementData.transactionDate)) {
        await addAuditLog({
            companyId: reimbursementData.companyId,
            user: reimbursementData.requestor || "system",
            action: 'PERIOD_LOCK_BLOCKED',
            entityType: 'Transaction',
            entityId: `new-${reimbursementData.type}`,
            details: `Attempted to create a ${reimbursementData.type} in a locked period.`,
        });
        throw new Error("Cannot create transactions in a locked accounting period.");
    }
    const nextId = mockUnifiedTransactions.length + 1;
    let newId = '';
    if (reimbursementData.type === 'Reimbursement') newId = `REIM-${nextId}`;
    else if (reimbursementData.type === 'Bill') newId = `BILL-${nextId}`;
    else if (reimbursementData.type === 'Corporate Card') newId = `CARD-${nextId}`;
    else if (reimbursementData.type === 'Invoice') newId = `INV-${nextId}`;
    else if (reimbursementData.type === 'Transfer') newId = `TRN-${nextId}`;
    else newId = `TXN-${nextId}`;

    const convertedAmount = reimbursementData.convertedAmount || reimbursementData.amount;
    const newTransaction: Reimbursement = {
        id: newId,
        ...reimbursementData,
        currency: reimbursementData.currency || 'USD',
        convertedAmount: convertedAmount,
        originalConvertedAmount: convertedAmount, // Set original amount on creation
        status: reimbursementData.status || 'Pending',
        glAccount: getCategoryExpenseAccount(reimbursementData.category),
        dueDate: reimbursementData.dueDate,
        amountDue: reimbursementData.amountDue,
        lastReminderAt: reimbursementData.lastReminderAt,
    };
    mockUnifiedTransactions.unshift(newTransaction);
    return newTransaction;
}

export async function writeOffTransaction(data: { companyId: string, merchant: string, amount: number, currency: string, transactionDate: string }): Promise<Reimbursement> {
    const newWriteOff: Reimbursement = {
        id: `WOFF-${Date.now()}`,
        companyId: data.companyId,
        requestor: 'system',
        merchant: data.merchant,
        amount: data.amount,
        currency: data.currency,
        convertedAmount: data.amount, // Assuming write-offs are in base currency for simplicity
        transactionDate: data.transactionDate,
        category: 'Bank Fees',
        status: 'Reconciled',
        type: 'Write-Off',
        description: `Write-off for: ${data.merchant}`,
        glAccount: getCategoryExpenseAccount('Bank Fees'),
    };
    mockUnifiedTransactions.push(newWriteOff);
    return newWriteOff;
}

export async function applyCreditNoteAsTransaction(data: {
    companyId: string,
    note: { id: string, vendor: string, date: string, amount: number, reason: string, creditNoteType: 'customer' | 'vendor' }
}): Promise<Reimbursement> {
    const { companyId, note } = data;
    const newTransaction: Reimbursement = {
        id: `CN-TXN-${note.id}`,
        companyId,
        requestor: 'system',
        merchant: note.vendor,
        amount: -note.amount, // Negative amount as it's a credit
        currency: 'USD', // Assuming base currency for simplicity
        convertedAmount: -note.amount,
        transactionDate: note.date,
        category: note.reason, // Use reason as category to map to GL account
        status: 'Reconciled', // Applied credit notes are considered reconciled
        type: 'Credit Note',
        description: `Credit note from ${note.vendor} for ${note.reason}`,
        glAccount: getCategoryExpenseAccount(note.reason),
    };
    mockUnifiedTransactions.push(newTransaction);
    return newTransaction;
}


// Function to get all transactions
export async function getReimbursements(companyId?: string): Promise<Reimbursement[]> {
    if (companyId) {
        const transactions = mockUnifiedTransactions.filter(t => t.companyId === companyId);
        return [...transactions].sort((a,b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime());
    }
    return [...mockUnifiedTransactions].sort((a,b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime());
}

// Function to update a transaction
export async function updateTransaction(id: string, data: Partial<Reimbursement>): Promise<Reimbursement> {
    const index = mockUnifiedTransactions.findIndex(t => t.id === id);
    if (index === -1) {
        throw new Error('Transaction not found');
    }
    const originalTransaction = mockUnifiedTransactions[index];
    if (await isPeriodLocked(originalTransaction.companyId, originalTransaction.transactionDate)) {
         await addAuditLog({
            companyId: originalTransaction.companyId,
            user: "system", // Should be the current user
            action: 'PERIOD_LOCK_BLOCKED',
            entityType: 'Transaction',
            entityId: id,
            details: `Attempted to update a transaction in a locked period.`,
        });
        throw new Error("Cannot update transactions in a locked accounting period.");
    }
    mockUnifiedTransactions[index] = { ...mockUnifiedTransactions[index], ...data };
    return mockUnifiedTransactions[index];
}


// Function to get pending reimbursements for approval
export async function getPendingReimbursements(companyId: string): Promise<Reimbursement[]> {
    const all = await getReimbursements(companyId);
    return all.filter(t => t.status === 'Pending' && t.type === 'Reimbursement');
}

// Function to update the status of a reimbursement
export async function updateReimbursementStatus(id: string, status: 'Approved' | 'Rejected'): Promise<void> {
    const index = mockUnifiedTransactions.findIndex(t => t.id === id);
    if (index !== -1) {
        const originalTransaction = mockUnifiedTransactions[index];
         if (await isPeriodLocked(originalTransaction.companyId, originalTransaction.transactionDate)) {
            throw new Error("Cannot update transactions in a locked accounting period.");
        }
        mockUnifiedTransactions[index].status = status;
    }
}

// Function to update the status of any transaction
export async function updateTransactionStatus(id: string, status: Reimbursement['status']): Promise<void> {
    const index = mockUnifiedTransactions.findIndex(t => t.id === id);
    if (index !== -1) {
         const originalTransaction = mockUnifiedTransactions[index];
         if (await isPeriodLocked(originalTransaction.companyId, originalTransaction.transactionDate)) {
            throw new Error("Cannot update transactions in a locked accounting period.");
        }
        mockUnifiedTransactions[index].status = status;
    }
}

// Function to mark multiple reimbursements as paid
export async function markReimbursementsAsPaid(ids: string[]): Promise<void> {
    ids.forEach(async id => {
        const index = mockUnifiedTransactions.findIndex(t => t.id === id);
        if (index !== -1) {
            const originalTransaction = mockUnifiedTransactions[index];
            if (await isPeriodLocked(originalTransaction.companyId, originalTransaction.transactionDate)) {
                console.warn(`Skipping payment for ${id} as it is in a locked period.`);
                return;
            }
            mockUnifiedTransactions[index].status = 'Paid';
        }
    });
}

// Function to undo a reconciliation
export async function undoReconciliation(id: string): Promise<void> {
    const index = mockUnifiedTransactions.findIndex(t => t.id === id);
    if (index !== -1 && mockUnifiedTransactions[index].status === 'Reconciled') {
        // This is a simplified logic. A real app would need to know the previous status.
        // For this demo, we'll revert to 'Approved' if it's a bill/reimbursement, or 'Unreconciled' for cards.
        const originalType = mockUnifiedTransactions[index].type;
        const newStatus = ['Bill', 'Reimbursement'].includes(originalType) ? 'Approved' : 'Unreconciled';
        mockUnifiedTransactions[index].status = newStatus;
    }
}


/**
 * Generates ledger entries for all types of transactions (reimbursements, bills, card transactions).
 * This function simulates how a unified accounting system would create journal entries.
 */
export async function getLedgerEntriesFromTransactions(companyId?: string): Promise<LedgerEntry[]> {
    const transactions = await getReimbursements(companyId);
    const ledgerEntries: LedgerEntry[] = [];
    const paymentDate = new Date().toISOString();

    transactions.forEach(t => {
        if (t.status === 'Rejected') {
            return;
        }

        const initialAmountInBase = t.originalConvertedAmount || t.amount;
        const finalAmountInBase = t.convertedAmount || t.amount;
        const expenseAccount = t.glAccount || getCategoryExpenseAccount(t.category);
        const ref = t.id.split('-')[0] + '-' + (t.id.split('-')[1] || '').padStart(3, '0');

        switch(t.type) {
            case 'Transfer':
                 ledgerEntries.push({
                    id: `${t.id}-debit`, date: t.transactionDate, type: t.type, ref,
                    description: `Transfer`, account: expenseAccount, // Inter-Account Transfer Account
                    debit: t.convertedAmount, credit: 0,
                });
                ledgerEntries.push({
                    id: `${t.id}-credit`, date: t.transactionDate, type: t.type, ref,
                    description: `Transfer`, account: '1010 - Bank Account',
                    debit: 0, credit: t.convertedAmount,
                });
                break;
            case 'Credit Note':
                 ledgerEntries.push({
                    id: `${t.id}-debit-ap`, date: t.transactionDate, type: t.type, ref,
                    description: `Credit from ${t.merchant}`, account: '2000 - Accounts Payable',
                    debit: Math.abs(t.convertedAmount), credit: 0.00, // Debit A/P to reduce liability
                });
                ledgerEntries.push({
                    id: `${t.id}-credit-exp`, date: t.transactionDate, type: t.type, ref,
                    description: `Reversal for: ${t.description}`, account: expenseAccount,
                    debit: 0.00, credit: Math.abs(t.convertedAmount), // Credit the expense account
                });
                break;
            case 'Reimbursement':
            case 'Bill':
                 // Debit Expense, Credit Accounts Payable when approved
                ledgerEntries.push({
                    id: `${t.id}-debit`, date: t.transactionDate, type: t.type, ref,
                    description: `${t.merchant} - ${t.description || t.type}`, account: expenseAccount,
                    debit: initialAmountInBase, credit: 0.00,
                });
                ledgerEntries.push({
                    id: `${t.id}-credit-ap`, date: t.transactionDate, type: t.type, ref,
                    description: `Payable to ${t.requestor || t.merchant}`, account: '2000 - Accounts Payable',
                    debit: 0.00, credit: initialAmountInBase,
                });
                // If paid, clear Accounts Payable and credit Cash, accounting for FX gain/loss
                if (t.status === 'Paid') {
                    ledgerEntries.push({
                        id: `${t.id}-payment-debit`, date: paymentDate, type: 'Payment', ref,
                        description: `Payment for ${t.id}`, account: '2000 - Accounts Payable',
                        debit: initialAmountInBase, credit: 0.00,
                    });
                    ledgerEntries.push({
                        id: `${t.id}-payment-credit`, date: paymentDate, type: 'Payment', ref,
                        description: `Bank payment for ${t.id}`, account: '1010 - Bank Account',
                        debit: 0.00, credit: finalAmountInBase,
                    });
                     // Handle FX Gain/Loss
                    const fxDiff = finalAmountInBase - initialAmountInBase;
                    if (fxDiff !== 0) {
                        const isGain = fxDiff < 0; // It's a gain if we paid less in base currency than expected
                        ledgerEntries.push({
                            id: `${t.id}-fx`, date: paymentDate, type: 'FX Adjustment', ref,
                            description: `FX ${isGain ? 'Gain' : 'Loss'} on payment for ${t.id}`, account: '8500 - FX Gain/Loss',
                            debit: isGain ? 0 : fxDiff,
                            credit: isGain ? -fxDiff : 0,
                        });
                    }
                }
                break;
            
            case 'Corporate Card':
                if (t.status === 'Reconciled') {
                    // Debit Expense, Credit Corporate Card Liability
                    ledgerEntries.push({
                        id: `${t.id}-debit`, date: t.transactionDate, type: t.type, ref,
                        description: `${t.merchant} - ${t.description || t.type}`, account: expenseAccount,
                        debit: finalAmountInBase, credit: 0.00,
                    });
                    ledgerEntries.push({
                        id: `${t.id}-credit`, date: t.transactionDate, type: t.type, ref,
                        description: `Card payment to ${t.merchant}`, account: '2100 - Corporate Card Payable',
                        debit: 0.00, credit: finalAmountInBase,
                    });
                }
                break;
            
            case 'Payroll':
                // Debit Salary Expense, Credit Salaries Payable when approved
                ledgerEntries.push({
                    id: `${t.id}-debit`, date: t.transactionDate, type: t.type, ref,
                    description: `Gross wages for pay period`, account: expenseAccount,
                    debit: finalAmountInBase, credit: 0.00,
                });
                ledgerEntries.push({
                    id: `${t.id}-credit-payable`, date: t.transactionDate, type: t.type, ref,
                    description: `Net salaries payable for pay period`, account: '2200 - Salaries Payable',
                    debit: 0.00, credit: finalAmountInBase,
                });
                // If paid, clear Salaries Payable
                if (t.status === 'Paid') {
                    ledgerEntries.push({
                        id: `${t.id}-payment-debit`, date: paymentDate, type: 'Payment', ref,
                        description: `Payroll payment for ${t.id}`, account: '2200 - Salaries Payable',
                        debit: finalAmountInBase, credit: 0.00,
                    });
                    ledgerEntries.push({
                        id: `${t.id}-payment-credit`, date: paymentDate, type: 'Payment', ref,
                        description: `Bank payment for ${t.id}`, account: '1010 - Bank Account',
                        debit: 0.00, credit: finalAmountInBase,
                    });
                }
                break;

            case 'Invoice':
                // Debit Accounts Receivable, Credit Sales Revenue
                ledgerEntries.push({
                    id: `${t.id}-debit`, date: t.transactionDate, type: t.type, ref,
                    description: `Invoice to ${t.merchant}`, account: '1100 - Accounts Receivable',
                    debit: initialAmountInBase, credit: 0.00,
                });
                ledgerEntries.push({
                    id: `${t.id}-credit`, date: t.transactionDate, type: t.type, ref,
                    description: `${t.description || 'Sales'}`, account: getCategoryExpenseAccount('Sales'),
                    debit: 0.00, credit: initialAmountInBase,
                });

                // If paid, clear the receivable by crediting A/R and debiting Cash
                if (t.status === 'Paid' || t.status === 'PartPaid') {
                     ledgerEntries.push({
                        id: `${t.id}-payment-debit`, date: paymentDate, type: 'Payment', ref,
                        description: `Payment from ${t.merchant}`, account: '1010 - Bank Account',
                        debit: finalAmountInBase, credit: 0.00,
                    });
                    ledgerEntries.push({
                        id: `${t.id}-payment-credit`, date: paymentDate, type: 'Payment', ref,
                        description: `Clearing invoice ${t.id}`, account: '1100 - Accounts Receivable',
                        debit: 0.00, credit: initialAmountInBase,
                    });
                    // Handle FX Gain/Loss
                    const fxDiff = initialAmountInBase - finalAmountInBase;
                    if (fxDiff !== 0) {
                        const isGain = fxDiff < 0; // It's a gain if we received more in base currency
                        ledgerEntries.push({
                            id: `${t.id}-fx`, date: paymentDate, type: 'FX Adjustment', ref,
                            description: `FX ${isGain ? 'Gain' : 'Loss'} on payment for ${t.id}`, account: '8500 - FX Gain/Loss',
                            debit: isGain ? -fxDiff : 0,
                            credit: isGain ? 0 : fxDiff,
                        });
                    }
                }
                break;
            case 'Write-Off':
                ledgerEntries.push({
                    id: `${t.id}-debit`, date: t.transactionDate, type: t.type, ref,
                    description: t.description || 'Bank fee write-off',
                    account: getCategoryExpenseAccount('Bank Fees'), // Use a specific account for write-offs
                    debit: t.amount, credit: 0,
                });
                ledgerEntries.push({
                    id: `${t.id}-credit`, date: t.transactionDate, type: t.type, ref,
                    description: `Clearing bank transaction for ${t.merchant}`,
                    account: '1010 - Bank Account', // Credit the bank account
                    debit: 0, credit: t.amount,
                });
                break;
            case 'Intercompany':
                 // When the parent (C-001) lends money, it's a debit to Intercompany Receivable and credit to Cash.
                 // When the sub (C-002) receives money, it's a debit to Cash and credit to Intercompany Payable.
                 const isLoanFromParent = t.companyId === 'C-001';
                 if (isLoanFromParent) {
                     ledgerEntries.push({
                        id: `${t.id}-debit`, date: t.transactionDate, type: t.type, ref,
                        description: `Loan to ${t.merchant}`, account: '1500 - Intercompany Receivables/Payables',
                        debit: t.convertedAmount, credit: 0,
                     });
                      ledgerEntries.push({
                        id: `${t.id}-credit`, date: t.transactionDate, type: t.type, ref,
                        description: `Loan to ${t.merchant}`, account: '1010 - Bank Account',
                        debit: 0, credit: t.convertedAmount,
                     });
                 }
                 // The journal for the subsidiary receiving the cash would be handled within its own books.
                 // For consolidation purposes, we mainly need to identify and eliminate the intercompany receivable/payable balances.
                 // The cash flow statement logic will handle the elimination of the cash transfer itself.
                break;
        }
    });

    return ledgerEntries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

/**
 * Applies a new FX rate to all relevant transactions for a given currency and month.
 * In a real-world application, this would query a unified 'transactions' collection
 * that holds reimbursements, bills, corporate card expenses, etc.
 * For this demo, it will only apply to the 'reimbursements' collection.
 * 
 * @param currency The three-letter currency code (e.g., 'EUR').
 * @param newRate The new exchange rate, expressed as units of foreign currency per 1 unit of base currency.
 */
export async function applyFxRateToTransactions(currency: string, newRate: number): Promise<void> {
    
    mockUnifiedTransactions.forEach(t => {
        if (t.currency === currency) {
            // Set originalConvertedAmount if it's not already set
            if (!t.originalConvertedAmount) {
                t.originalConvertedAmount = t.convertedAmount;
            }
            // Recalculate the current converted amount based on the new rate
            t.convertedAmount = t.amount / newRate;
        }
    });
    
    console.log(`Successfully applied new FX rate (${newRate}) to all transactions for ${currency}.`);
}

    

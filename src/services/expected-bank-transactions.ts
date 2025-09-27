

"use server"

import { PaymentRun } from "./payment-runs";
import { addAuditLog } from "./audit";

type ExpectedTransaction = {
    id: string;
    runId: string;
    sourceId: string; // The original bill or reimbursement ID.
    vendorId: string;
    amount: number;
    date: string; // The scheduled payment date.
};

let mockExpectedTransactions: ExpectedTransaction[] = [];


export async function createExpectedTransactionsForRun(run: PaymentRun) {
    const newExpected: ExpectedTransaction[] = run.items.map(item => ({
        id: `ET-${item.id}`,
        runId: run.id,
        sourceId: item.sourceId,
        vendorId: item.vendorId,
        amount: item.amount,
        date: run.scheduledDate || new Date().toISOString().split('T')[0],
    }));

    mockExpectedTransactions.push(...newExpected);

    for (const et of newExpected) {
        await addAuditLog({
            companyId: run.companyId,
            user: "system",
            action: 'EXPECTED_TRANSACTION_CREATED',
            entityType: 'ExpectedTransaction',
            entityId: et.id,
            details: `Created expected transaction for ${et.sourceId} from payment run ${run.id}.`
        });
    }

    console.log(`Created ${newExpected.length} expected transactions for payment run ${run.id}`);
}

export async function getExpectedTransactions(companyId: string): Promise<ExpectedTransaction[]> {
    // In a real app, this would filter by companyId if it was stored on the records.
    return [...mockExpectedTransactions];
}

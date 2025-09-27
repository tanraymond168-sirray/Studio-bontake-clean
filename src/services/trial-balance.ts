
"use server"

import { getLedgerEntriesFromTransactions, LedgerEntry } from './reimbursement';
import { addAuditLog } from './audit';

type TrialBalanceAccount = {
    accountId: string;
    accountName: string;
    debit: number;
    credit: number;
}

export type TrialBalance = {
    period: string;
    accounts: TrialBalanceAccount[];
    totals: {
        debits: number;
        credits: number;
    }
};

export async function generateTrialBalance(companyId: string, period: string): Promise<TrialBalance> {
    // In a real app, 'period' would be used to filter entries.
    // For this demo, we'll use all available entries.
    const entries = await getLedgerEntriesFromTransactions(companyId);

    const accountsMap: Record<string, { name: string; debit: number; credit: number; }> = {};

    entries.forEach(entry => {
        if (!accountsMap[entry.account]) {
            accountsMap[entry.account] = {
                name: entry.account.split(' - ')[1],
                debit: 0,
                credit: 0
            };
        }
        accountsMap[entry.account].debit += entry.debit;
        accountsMap[entry.account].credit += entry.credit;
    });
    
    const accounts: TrialBalanceAccount[] = Object.entries(accountsMap).map(([accountId, data]) => ({
        accountId: accountId.split(' - ')[0],
        accountName: data.name,
        debit: data.debit,
        credit: data.credit,
    })).sort((a,b) => parseInt(a.accountId) - parseInt(b.accountId));

    const totals = accounts.reduce((acc, curr) => {
        acc.debits += curr.debit;
        acc.credits += curr.credit;
        return acc;
    }, { debits: 0, credits: 0 });

    const trialBalance: TrialBalance = {
        period,
        accounts,
        totals
    };

    await addAuditLog({
        companyId,
        user: "system",
        action: "TB_GENERATED",
        entityType: "Report",
        entityId: "Trial Balance",
        details: `Generated Trial Balance for period ${period}. Total Debits: ${totals.debits.toFixed(2)}, Total Credits: ${totals.credits.toFixed(2)}`,
    });

    return trialBalance;
}

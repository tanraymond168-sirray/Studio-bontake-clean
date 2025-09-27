
"use server"

import { generateTrialBalance, TrialBalance, TrialBalanceAccount } from './trial-balance';
import { addAuditLog } from './audit';

type FinancialStatementCategory = {
    total: number;
    accounts: TrialBalanceAccount[];
}

export type BalanceSheet = {
    period: string;
    assets: FinancialStatementCategory;
    liabilities: FinancialStatementCategory;
    equity: FinancialStatementCategory;
    totals: {
        assets: number;
        liabilitiesAndEquity: number;
    }
};

export type ProfitAndLoss = {
    period: string;
    revenue: FinancialStatementCategory;
    expenses: FinancialStatementCategory;
    netIncome: number;
};

const getAccountType = (accountId: string): 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense' | 'Other' => {
    const code = parseInt(accountId);
    if (code >= 1000 && code < 2000) return 'Asset';
    if (code >= 2000 && code < 3000) return 'Liability';
    if (code >= 3000 && code < 4000) return 'Equity';
    if (code >= 4000 && code < 5000) return 'Revenue';
    if (code >= 5000) return 'Expense'; // All COGS, Expense, Other Expense
    return 'Other';
};

export async function generateBalanceSheet(companyId: string, period: string): Promise<BalanceSheet> {
    const trialBalance = await generateTrialBalance(companyId, period);

    const bs: BalanceSheet = {
        period,
        assets: { total: 0, accounts: [] },
        liabilities: { total: 0, accounts: [] },
        equity: { total: 0, accounts: [] },
        totals: { assets: 0, liabilitiesAndEquity: 0 }
    };

    trialBalance.accounts.forEach(acc => {
        const balance = acc.debit - acc.credit;
        const type = getAccountType(acc.accountId);
        const accountData = { ...acc, balance };
        
        switch (type) {
            case 'Asset':
                bs.assets.accounts.push(accountData);
                bs.assets.total += balance;
                break;
            case 'Liability':
                // Liabilities have a natural credit balance, so we invert for reporting
                accountData.balance = -balance;
                bs.liabilities.accounts.push(accountData);
                bs.liabilities.total += -balance;
                break;
            case 'Equity':
                 // Equity has a natural credit balance
                accountData.balance = -balance;
                bs.equity.accounts.push(accountData);
                bs.equity.total += -balance;
                break;
        }
    });

    bs.totals.assets = bs.assets.total;
    bs.totals.liabilitiesAndEquity = bs.liabilities.total + bs.equity.total;
    
    await addAuditLog({
        companyId,
        user: "system",
        action: "BS_GENERATED",
        entityType: "Report",
        entityId: "Balance Sheet",
        details: `Generated Balance Sheet for period ${period}. Total Assets: ${bs.totals.assets.toFixed(2)}`,
    });

    return bs;
}

export async function generateProfitAndLoss(companyId: string, period: string): Promise<ProfitAndLoss> {
    const trialBalance = await generateTrialBalance(companyId, period);

    const pl: ProfitAndLoss = {
        period,
        revenue: { total: 0, accounts: [] },
        expenses: { total: 0, accounts: [] },
        netIncome: 0,
    };

    trialBalance.accounts.forEach(acc => {
        const balance = acc.debit - acc.credit;
        const type = getAccountType(acc.accountId);
        const accountData = { ...acc, balance };

        switch (type) {
            case 'Revenue':
                // Revenue has a natural credit balance, so we invert
                accountData.balance = -balance;
                pl.revenue.accounts.push(accountData);
                pl.revenue.total += -balance;
                break;
            case 'Expense':
                pl.expenses.accounts.push(accountData);
                pl.expenses.total += balance;
                break;
        }
    });

    pl.netIncome = pl.revenue.total - pl.expenses.total;

    await addAuditLog({
        companyId,
        user: "system",
        action: "PL_GENERATED",
        entityType: "Report",
        entityId: "Profit & Loss",
        details: `Generated P&L for period ${period}. Net Income: ${pl.netIncome.toFixed(2)}`,
    });

    return pl;
}

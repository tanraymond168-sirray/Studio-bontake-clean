

"use server"

import { getReimbursements, LedgerEntry, Reimbursement } from './reimbursement';

export type CashFlowCategory = {
    name: string;
    total: number;
    items: {
        label: string;
        amount: number;
        href?: string;
    }[];
}

export type CashFlowStatement = {
    operatingActivities: CashFlowCategory;
    investingActivities: CashFlowCategory;
    financingActivities: CashFlowCategory;
    netCashFlow: number;
    cashAtBeginning: number;
    cashAtEnd: number;
};

const getAccountCategory = (account: string): 'Operating' | 'Investing' | 'Financing' | 'NonCash' | 'Cash' | 'Intercompany' => {
    const code = parseInt(account.split(' - ')[0]);
    if (code >= 6000 && code < 7000) return 'Operating'; // Expenses
    if (code >= 4000 && code < 5000) return 'Operating'; // Revenue
    if (code >= 1200 && code < 1300) return 'Investing'; // Fixed Assets
    if (code >= 2000 && code < 2300) return 'Operating'; // Current Liabilities (A/P, Salaries)
    if (code >= 1100 && code < 1200) return 'Operating'; // Current Assets (A/R)
    if (code === 1500) return 'Intercompany'; // Intercompany
    if (code >= 3000 && code < 4000) return 'Financing'; // Equity
    if (code >= 2300 && code < 2500) return 'Financing'; // Long-term debt
    if (code >= 1000 && code < 1100) return 'Cash';      // Cash accounts
    
    return 'Operating'; // Default
}

const getLineItemLabel = (entry: LedgerEntry | Reimbursement): string => {
    if ('account' in entry && entry.account.toLowerCase().includes('accounts receivable')) return 'Changes in Accounts Receivable';
    if ('account' in entry && entry.account.toLowerCase().includes('accounts payable')) return 'Changes in Accounts Payable';
    if (entry.description?.toLowerCase().includes('payroll')) return 'Payroll';
    if (entry.type === 'Invoice') return 'Customer Payments';
    if (entry.type === 'Bill' || entry.type === 'Reimbursement' || entry.type === 'Corporate Card') return 'Payments to Suppliers';
    return 'Other Operating Activities'
}

// Simplified FX conversion for the demo
const convertToUsd = (amount: number, currency: string) => {
    const rates: Record<string, number> = { 'EUR': 1.08, 'SGD': 0.74, 'USD': 1 };
    return amount / (rates[currency] || 1);
};


export async function calculateCashFlow(companyId?: string): Promise<CashFlowStatement> {
    const entries = await getLedgerEntriesFromTransactions(companyId);
    let allTransactions = await getReimbursements(companyId);

    // If consolidating, we need all transactions
    if (!companyId) {
        allTransactions = await getReimbursements();
    }
    
    // For consolidated view, eliminate intercompany transactions
    if (!companyId) {
        allTransactions = allTransactions.filter(t => t.type !== 'Intercompany');
    }

    // Mock data for starting point
    let netIncome = companyId === 'C-002' ? 15000 : 85000;
    if (!companyId) netIncome += 15000; // Consolidated net income

    const operatingItems: Record<string, number> = {};
    const investingItems: Record<string, number> = {};
    const financingItems: Record<string, number> = {};

    allTransactions.forEach(t => {
        // Skip intercompany transactions for cash flow itemization (already handled in elimination)
        if(t.type === 'Intercompany') return;

        let amountInUsd = t.convertedAmount;
        if (!companyId) { // If consolidated view, ensure everything is in USD
            amountInUsd = convertToUsd(t.amount, t.currency);
        }
        
        const category = getAccountCategory(getCategoryExpenseAccount(t.category));
        const label = getLineItemLabel(t);
        
        switch (category) {
            case 'Operating':
                if(t.type === 'Invoice' && t.status === 'Paid') {
                     operatingItems[label] = (operatingItems[label] || 0) + amountInUsd;
                } else if (t.type !== 'Invoice') {
                     operatingItems[label] = (operatingItems[label] || 0) - amountInUsd;
                }
                break;
            case 'Investing':
                investingItems[label] = (investingItems[label] || 0) - amountInUsd;
                break;
            case 'Financing':
                 financingItems[label] = (financingItems[label] || 0) - amountInUsd;
                 break;
        }
    });

    const operatingActivities: CashFlowCategory = {
        name: 'Cash flow from Operating Activities',
        total: 0,
        items: [{ label: 'Net Income (mock)', amount: netIncome, href: '/accounting/general-ledger?search=Revenue' }],
    };

    Object.entries(operatingItems).forEach(([label, amount]) => {
        operatingActivities.items.push({ label, amount, href: '/accounting/general-ledger?search=' + encodeURIComponent(label) });
    });
    operatingActivities.total = operatingActivities.items.reduce((sum, item) => sum + item.amount, 0);

    const investingActivities: CashFlowCategory = {
        name: 'Cash flow from Investing Activities',
        total: 0,
        items: [],
    };
    Object.entries(investingItems).forEach(([label, amount]) => {
        investingActivities.items.push({ label, amount, href: '/accounting/general-ledger?search=' + encodeURIComponent(label) });
    });
    investingActivities.total = investingActivities.items.reduce((sum, item) => sum + item.amount, 0);

     const financingActivities: CashFlowCategory = {
        name: 'Cash flow from Financing Activities',
        total: 0,
        items: [],
    };
    Object.entries(financingItems).forEach(([label, amount]) => {
        financingActivities.items.push({ label, amount, href: '/accounting/general-ledger?search=' + encodeURIComponent(label) });
    });
    financingActivities.total = financingActivities.items.reduce((sum, item) => sum + item.amount, 0);

    const netCashFlow = operatingActivities.total + investingActivities.total + financingActivities.total;
    let cashAtBeginning = 150000; // Mock data for parent company
    if (companyId === 'C-002') cashAtBeginning = 50000;
    if (!companyId) cashAtBeginning += 50000; // Consolidated beginning cash

    const cashAtEnd = cashAtBeginning + netCashFlow;

    return {
        operatingActivities,
        investingActivities,
        financingActivities,
        netCashFlow,
        cashAtBeginning,
        cashAtEnd,
    };
}

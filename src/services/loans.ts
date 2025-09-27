
"use server"

export type LoanScheduleItem = {
    id: string;
    companyId: string;
    description: string;
    date: string;
    type: 'disbursement' | 'repayment';
    amount: number;
};

// Mock data, in a real app this would come from a database
const mockLoanSchedules: LoanScheduleItem[] = [
    {
        id: 'L-001-P1',
        companyId: 'C-001',
        description: 'Venture Debt - Series A',
        date: '2024-09-30',
        type: 'repayment',
        amount: 5000,
    },
    {
        id: 'L-001-P2',
        companyId: 'C-001',
        description: 'Venture Debt - Series A',
        date: '2024-12-31',
        type: 'repayment',
        amount: 5000,
    },
];

export async function getLoanSchedule(companyId: string): Promise<LoanScheduleItem[]> {
    await new Promise(resolve => setTimeout(resolve, 100));
    return mockLoanSchedules.filter(item => item.companyId === companyId);
}

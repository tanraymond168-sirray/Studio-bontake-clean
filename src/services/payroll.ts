
"use server"

import { addDays, endOfMonth, startOfMonth } from "date-fns";

export type UpcomingPayroll = {
    id: string;
    companyId: string;
    payPeriod: string;
    payDate: string;
    netPay: number;
};

export async function getUpcomingPayrollRuns(companyId: string): Promise<UpcomingPayroll[]> {
    await new Promise(resolve => setTimeout(resolve, 100));

    // For this mock, we'll generate the next 3 monthly payroll runs
    const upcomingRuns: UpcomingPayroll[] = [];
    const today = new Date();

    for (let i = 0; i < 3; i++) {
        const targetDate = new Date(today.getFullYear(), today.getMonth() + i, 1);
        const periodStart = format(startOfMonth(targetDate), 'MMMM d, yyyy');
        const periodEnd = format(endOfMonth(targetDate), 'MMMM d, yyyy');
        const payDate = endOfMonth(targetDate);
        
        upcomingRuns.push({
            id: `PAY-${targetDate.getFullYear()}-${targetDate.getMonth() + 1}`,
            companyId,
            payPeriod: `${periodStart} - ${periodEnd}`,
            payDate: format(payDate, 'yyyy-MM-dd'),
            netPay: 210000, // Mock fixed net pay
        });
    }

    return upcomingRuns;
}

// Helper function to format dates
const format = (date: Date, formatStr: string): string => {
  const monthNames = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
  
  if (formatStr === 'MMMM d, yyyy') {
    return `${monthNames[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }
  if (formatStr === 'yyyy-MM-dd') {
      return date.toISOString().split('T')[0];
  }
  return date.toDateString();
};

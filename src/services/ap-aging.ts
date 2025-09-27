
"use server"

import { getReimbursements, Reimbursement } from './reimbursement';
import { differenceInDays } from 'date-fns';

type Bill = {
    id: string;
    vendor: string;
    dueDate: string;
    amountDue: number;
    daysUntilDue: number;
};

export async function getAPAgingReport(companyId: string): Promise<Bill[]> {
  const allTransactions = (await getReimbursements(companyId));
  const unpaidBills = allTransactions.filter(t => t.type === 'Bill' && t.status === 'Approved');

  const today = new Date();

  return unpaidBills.map(bill => ({
      id: bill.id,
      vendor: bill.merchant,
      dueDate: bill.dueDate || bill.transactionDate,
      amountDue: bill.amountDue || bill.convertedAmount,
      daysUntilDue: differenceInDays(new Date(bill.dueDate || bill.transactionDate), today),
  })).sort((a,b) => a.daysUntilDue - b.daysUntilDue);
}

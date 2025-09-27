
"use server"

import { getReimbursements, Reimbursement } from './reimbursement';
import { differenceInDays } from 'date-fns';

export type CreditNote = { 
    id: string; 
    vendor: string; 
    date: string; 
    amount: number; 
    reason: string; 
    status: 'Pending' | 'Applied'; 
    creditNoteType: 'customer' | 'vendor'; 
    appliedToInvoiceId?: string;
};

// This is mock data. In a real application, this would come from a database.
const mockCreditNotes: CreditNote[] = [
    { id: 'CN-003', vendor: 'Innovate Corp', date: '2024-07-28', amount: 100.00, reason: 'Service Level Credit', status: 'Applied', creditNoteType: 'customer', appliedToInvoiceId: 'INV-001' },
];

export type AgingBucket = {
  total: number;
  invoices: Reimbursement[];
};

export type ARAgingReport = {
  totalDue: number;
  buckets: {
    '0-30': AgingBucket;
    '31-60': AgingBucket;
    '61-90': AgingBucket;
    '>90': AgingBucket;
  };
  appliedCredits: Record<string, number>; // Map of invoiceId to applied credit amount
};

export async function getARAgingReport(companyId: string, asOfDate: Date): Promise<ARAgingReport> {
  const allInvoices = (await getReimbursements(companyId)).filter(t => t.type === 'Invoice');
  const allCustomerCredits = mockCreditNotes.filter(cn => cn.creditNoteType === 'customer' && cn.status === 'Applied');

  const report: ARAgingReport = {
    totalDue: 0,
    buckets: {
      '0-30': { total: 0, invoices: [] },
      '31-60': { total: 0, invoices: [] },
      '61-90': { total: 0, invoices: [] },
      '>90': { total: 0, invoices: [] },
    },
    appliedCredits: {},
  };

  const creditsByInvoice = allCustomerCredits.reduce((acc, credit) => {
    if (credit.appliedToInvoiceId) {
        acc[credit.appliedToInvoiceId] = (acc[credit.appliedToInvoiceId] || 0) + credit.amount;
    }
    return acc;
  }, {} as Record<string, number>);

  report.appliedCredits = creditsByInvoice;

  allInvoices.forEach(invoice => {
    if (invoice.status === 'Paid' || invoice.status === 'Reconciled') {
      return;
    }

    const appliedCreditAmount = creditsByInvoice[invoice.id] || 0;
    const amountDue = (invoice.amountDue || invoice.convertedAmount) - appliedCreditAmount;
    if(amountDue <= 0) return;

    // Update the invoice object itself for accurate bucketing.
    invoice.amountDue = amountDue;

    const dueDate = invoice.dueDate ? new Date(invoice.dueDate) : new Date(invoice.transactionDate);
    if (dueDate > asOfDate) {
        // Not yet due, but we'll include it in the first bucket for simplicity in this report
        report.buckets['0-30'].total += amountDue;
        report.buckets['0-30'].invoices.push(invoice);
        return;
    }

    const daysPastDue = differenceInDays(asOfDate, dueDate);

    if (daysPastDue <= 30) {
      report.buckets['0-30'].total += amountDue;
      report.buckets['0-30'].invoices.push(invoice);
    } else if (daysPastDue <= 60) {
      report.buckets['31-60'].total += amountDue;
      report.buckets['31-60'].invoices.push(invoice);
    } else if (daysPastDue <= 90) {
      report.buckets['61-90'].total += amountDue;
      report.buckets['61-90'].invoices.push(invoice);
    } else {
      report.buckets['>90'].total += amountDue;
      report.buckets['>90'].invoices.push(invoice);
    }
  });
  
  report.totalDue = Object.values(report.buckets).reduce((sum, bucket) => sum + bucket.total, 0);

  return report;
}

// Example usage and mock testing
export async function testARAging() {
    console.log("--- Testing AR Aging Service with Credit Notes ---");
    const testCompanyId = 'C-001';
    const testDate = new Date('2024-08-30T00:00:00Z');

    const report = await getARAgingReport(testCompanyId, testDate);
    
    console.log(`Report generated on: ${testDate.toDateString()}`);
    console.log(`Total Amount Due (after credits): $${report.totalDue.toFixed(2)}`);
    console.log("\n--- BUCKETS ---");
    
    Object.entries(report.buckets).forEach(([bucketName, bucketData]) => {
        console.log(`${bucketName} Days: $${bucketData.total.toFixed(2)} (${bucketData.invoices.length} invoices)`);
        bucketData.invoices.forEach(inv => {
            const credit = report.appliedCredits[inv.id] || 0;
            const originalAmount = inv.convertedAmount;
            console.log(`  - ${inv.id} | ${inv.merchant} | Original: $${originalAmount.toFixed(2)}, Credit: $${credit.toFixed(2)}, Due: $${inv.amountDue?.toFixed(2)}`);
        });
    });

    console.log("--- Test Complete ---");

    return report;
}

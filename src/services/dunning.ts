
"use server"

import { differenceInDays } from "date-fns";
import { getReimbursements, Reimbursement, updateTransaction } from "./reimbursement";
import { getCustomers, Customer } from "./customers";
import { getDunningPolicy, EmailTemplate } from "./dunning-policy";

export type DunningCandidate = {
    invoiceId: string;
    customerName: string;
    customerContactEmail: string;
    amountDue: number;
    dueDate: string;
    daysOverdue: number;
    dunningLevel: number;
    lastReminderAt?: string;
    emailTemplate: EmailTemplate;
}

export async function getDunningCandidates(companyId: string): Promise<DunningCandidate[]> {
    const [invoices, customers, dunningPolicy] = await Promise.all([
        getReimbursements(companyId),
        getCustomers(companyId),
        getDunningPolicy(companyId)
    ]);
    
    const customerMap = new Map<string, Customer>(customers.map(c => [c.name, c]));
    const candidates: DunningCandidate[] = [];
    const today = new Date();

    const overdueInvoices = invoices.filter(inv => 
        inv.type === 'Invoice' && 
        inv.status === 'Overdue' &&
        inv.dueDate && new Date(inv.dueDate) < today
    );

    for (const invoice of overdueInvoices) {
        if (!invoice.dueDate) continue;

        const daysOverdue = differenceInDays(today, new Date(invoice.dueDate));
        const lastReminderDays = invoice.lastReminderAt ? differenceInDays(today, new Date(invoice.lastReminderAt)) : Infinity;
        
        // Don't send reminders more than once every 7 days
        if (lastReminderDays < 7) continue;

        let applicableLevel = -1;
        let applicableTemplateId = '';
        for (let i = dunningPolicy.levels.length - 1; i >= 0; i--) {
            if (daysOverdue >= dunningPolicy.levels[i].days) {
                applicableLevel = dunningPolicy.levels[i].level;
                applicableTemplateId = dunningPolicy.levels[i].templateId;
                break;
            }
        }
        
        if (applicableLevel > 0) {
            const customer = customerMap.get(invoice.merchant);
            if (!customer) continue;
            
            const template = dunningPolicy.templates[applicableTemplateId];

            if(!template) continue;

            candidates.push({
                invoiceId: invoice.id,
                customerName: customer.name,
                customerContactEmail: customer.contactEmail,
                amountDue: invoice.amountDue || invoice.convertedAmount,
                dueDate: invoice.dueDate,
                daysOverdue: daysOverdue,
                dunningLevel: applicableLevel,
                lastReminderAt: invoice.lastReminderAt,
                emailTemplate: {
                    ...template,
                    subject: template.subject.replace('[InvoiceID]', invoice.id),
                    body: template.body
                        .replace('[CustomerName]', customer.name)
                        .replace('[InvoiceID]', invoice.id)
                        .replace('[AmountDue]', (invoice.amountDue || invoice.convertedAmount).toFixed(2))
                        .replace('[DueDate]', new Date(invoice.dueDate).toLocaleDateString())
                }
            });
        }
    }

    return candidates.sort((a,b) => b.daysOverdue - a.daysOverdue);
}


export async function sendDunningNotice(companyId: string, invoiceId: string, level: number): Promise<Reimbursement> {
    const invoices = await getReimbursements(companyId);
    const invoice = invoices.find(inv => inv.id === invoiceId);

    if (!invoice) {
        throw new Error("Invoice not found");
    }

    // In a real app, this would trigger an email service.
    console.log(`Simulating sending Level ${level} dunning notice for invoice ${invoiceId}`);
    
    const updatedInvoice = await updateTransaction(invoiceId, {
        lastReminderAt: new Date().toISOString(),
        communications: [
            ...(invoice.communications || []),
            {
                date: new Date().toISOString(),
                level: level,
                type: 'Email',
                notes: `Level ${level} automated dunning notice sent.`
            }
        ]
    });
    
    return updatedInvoice;
}

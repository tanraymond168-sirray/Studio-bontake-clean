
"use server"

export type EmailTemplate = {
    id: string;
    subject: string;
    body: string;
}

export type DunningLevel = {
    level: number;
    daysOverdue: number;
    templateId: string;
};

export type DunningPolicy = {
    companyId: string;
    levels: DunningLevel[];
    templates: Record<string, EmailTemplate>;
}

// In a real app, this would come from a database.
let mockDunningPolicy: DunningPolicy = {
    companyId: "C-001",
    levels: [
        { level: 1, daysOverdue: 7, templateId: 'tpl-l1' },
        { level: 2, daysOverdue: 14, templateId: 'tpl-l2' },
        { level: 3, daysOverdue: 30, templateId: 'tpl-l3' },
    ],
    templates: {
        'tpl-l1': { 
            id: 'tpl-l1',
            subject: 'Friendly Reminder: Invoice [InvoiceID] is Overdue',
            body: `Hi [CustomerName],\n\nThis is a friendly reminder that invoice [InvoiceID] for the amount of $[AmountDue] was due on [DueDate].\n\nPlease let us know if you have any questions.\n\nBest,\nBontake Finance Team`
        },
        'tpl-l2': {
            id: 'tpl-l2',
            subject: 'Second Reminder: Invoice [InvoiceID] is Now 14 Days Overdue',
            body: `Hi [CustomerName],\n\nThis is our second reminder regarding invoice [InvoiceID] for $[AmountDue], which is now 14 days past its due date of [DueDate].\n\nCould you please provide an update on the payment status?\n\nBest,\nBontake Finance Team`
        },
         'tpl-l3': {
            id: 'tpl-l3',
            subject: 'URGENT: Invoice [InvoiceID] is Now 30+ Days Overdue',
            body: `Hi [CustomerName],\n\nThis is an urgent notice that invoice [InvoiceID] for $[AmountDue] is now over 30 days past due. Its due date was [DueDate].\n\nPlease remit payment immediately to avoid service interruption.\n\nRegards,\nBontake Finance Team`
        },
    }
}

export async function getDunningPolicy(companyId: string): Promise<DunningPolicy> {
    await new Promise(resolve => setTimeout(resolve, 100));
    // In a real app, you would fetch this from Firestore based on companyId
    return JSON.parse(JSON.stringify(mockDunningPolicy));
}

export async function updateDunningPolicy(companyId: string, policy: DunningPolicy): Promise<DunningPolicy> {
    await new Promise(resolve => setTimeout(resolve, 200));
    mockDunningPolicy = policy;
    return JSON.parse(JSON.stringify(mockDunningPolicy));
}

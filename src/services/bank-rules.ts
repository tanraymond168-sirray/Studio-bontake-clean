
"use server";

import { addAuditLog } from "./audit";

export type BankRule = {
    id: string;
    companyId: string;
    name: string;
    conditionField: 'description' | 'payee' | 'amount';
    conditionOperator: 'contains' | 'equals' | 'greater_than' | 'less_than';
    conditionValue: string;
    actionType: 'categorize' | 'matchVendor';
    actionValue: string; // This will be GL account for 'categorize', vendorId for 'matchVendor'
};

let mockBankRules: BankRule[] = [
    {
        id: 'rule-001',
        companyId: 'C-001',
        name: 'Categorize Stripe fees',
        conditionField: 'description',
        conditionOperator: 'contains',
        conditionValue: 'Stripe',
        actionType: 'categorize',
        actionValue: '8100', // Bank Fees GL Account Code
    },
    {
        id: 'rule-002',
        companyId: 'C-001',
        name: 'Match AWS Bills',
        conditionField: 'description',
        conditionOperator: 'contains',
        conditionValue: 'Amazon Web Services',
        actionType: 'matchVendor',
        actionValue: 'V-001', // Vendor ID for AWS
    }
];

export async function getBankRules(companyId: string): Promise<BankRule[]> {
    await new Promise(resolve => setTimeout(resolve, 100));
    return JSON.parse(JSON.stringify(mockBankRules.filter(r => r.companyId === companyId)));
}

export async function addBankRule(ruleData: Omit<BankRule, 'id'>): Promise<BankRule> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const newRule: BankRule = {
        ...ruleData,
        id: `rule-${Date.now()}`,
    };
    mockBankRules.push(newRule);
    await addAuditLog({
        companyId: ruleData.companyId,
        user: "admin@example.com",
        action: "CREATE",
        entityType: "Bank Rule",
        entityId: newRule.id,
        details: `Created new bank rule: "${newRule.name}"`,
    });
    return newRule;
}

export async function updateBankRule(id: string, updates: Partial<Omit<BankRule, 'id' | 'companyId'>>): Promise<BankRule> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const ruleIndex = mockBankRules.findIndex(r => r.id === id);
    if (ruleIndex === -1) {
        throw new Error("Bank rule not found");
    }
    const updatedRule = { ...mockBankRules[ruleIndex], ...updates };
    mockBankRules[ruleIndex] = updatedRule;
    await addAuditLog({
        companyId: updatedRule.companyId,
        user: "admin@example.com",
        action: "UPDATE",
        entityType: "Bank Rule",
        entityId: id,
        details: `Updated bank rule: "${updatedRule.name}"`,
    });
    return updatedRule;
}

export async function deleteBankRule(id: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 200));
    const ruleIndex = mockBankRules.findIndex(r => r.id === id);
    if (ruleIndex !== -1) {
         const ruleToDelete = mockBankRules[ruleIndex];
         await addAuditLog({
            companyId: ruleToDelete.companyId,
            user: "admin@example.com",
            action: "DELETE",
            entityType: "Bank Rule",
            entityId: id,
            details: `Deleted bank rule: "${ruleToDelete.name}"`,
        });
        mockBankRules.splice(ruleIndex, 1);
    }
}

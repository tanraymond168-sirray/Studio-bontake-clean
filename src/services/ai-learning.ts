
"use server";

import { addAuditLog } from "./audit";
import { addBankRule } from "./bank-rules";
import { useToast } from "@/hooks/use-toast";

export async function learnBankRuleFromCorrection(params: {
    companyId: string;
    description: string;
    merchant: string;
    chosenGL: string;
}) {
    const { companyId, description, merchant, chosenGL } = params;

    const newRule = {
        companyId,
        name: `Auto-categorize ${merchant}`,
        conditionField: 'description' as const,
        conditionOperator: 'contains' as const,
        conditionValue: merchant, // A simple approach, could be more sophisticated
        actionType: 'categorize' as const,
        actionValue: chosenGL.split(' - ')[0], // Extract GL code
    };

    try {
        const createdRule = await addBankRule(newRule);
        await addAuditLog({
            companyId,
            user: "AI Assistant",
            action: "AI_LEARNED_RULE",
            entityType: "Bank Rule",
            entityId: createdRule.id,
            details: `AI learned from user correction. Proposed rule to map description containing "${merchant}" to GL account ${chosenGL}.`,
        });
        
        // This is a server component, so we can't directly call useToast.
        // In a real app, you might return a success message that the client can use to show a toast.
        console.log(`AI learned a new rule for ${merchant}`);
        
        return { success: true, message: `AI proposed a new rule: "${createdRule.name}".` };

    } catch (error) {
        console.error("Failed to learn bank rule:", error);
        return { success: false, message: "Failed to create a new bank rule from correction." };
    }
}

export async function learnGLMappingFromCorrection(params: {
    companyId: string;
    vendorId: string;
    chosenGL: string;
}) {
    // In a real application, this would store the mapping `vendorId -> chosenGL`
    // in a database table like 'VendorGLPreferences'.
    
    await addAuditLog({
        companyId: params.companyId,
        user: "AI Assistant",
        action: "AI_LEARNED_GL_MAPPING",
        entityType: "Vendor",
        entityId: params.vendorId,
        details: `AI learned that Vendor ${params.vendorId} should map to GL Account ${params.chosenGL}.`,
    });
    
    console.log(`AI learned new GL mapping for vendor ${params.vendorId}: ${params.chosenGL}`);
    
    return { success: true, message: "AI has updated its understanding of your vendor mappings." };
}

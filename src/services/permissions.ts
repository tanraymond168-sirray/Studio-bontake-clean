
import type { UserRole } from '@/contexts/user-context';
import { addAuditLog } from './audit';

export type AiCapability = 
    | 'suggest'       // Can ask the AI for suggestions (e.g., autofill)
    | 'simulate'      // Can run "what-if" scenarios
    | 'execute'       // Can execute or apply AI-driven changes
    | 'explain';      // Can ask the AI to explain things

// This map defines which roles have which AI capabilities.
const aiCapabilitiesByRole: Record<UserRole, AiCapability[]> = {
    'Super Admin': ['suggest', 'simulate', 'execute', 'explain'],
    'Admin': ['suggest', 'simulate', 'execute', 'explain'],
    'Manager': ['suggest', 'explain'],
    'Accountant': ['suggest', 'simulate', 'explain'],
    'Bookkeeper': ['suggest'],
    'Employee': ['suggest', 'explain'],
    'Auditor': ['explain'],
};

/**
 * Checks if a given role has a specific AI capability.
 * @param role The user role to check.
 * @param capability The AI capability to verify.
 * @returns {boolean} True if the role has the capability, false otherwise.
 */
export function hasAICapability(role: UserRole, capability: AiCapability): boolean {
    return aiCapabilitiesByRole[role]?.includes(capability) || false;
}


/**
 * A server-side guard function to enforce AI permissions before executing a sensitive action.
 * Logs a denial to the audit trail if the check fails.
 * @param role The user role to check.
 * @param capability The AI capability required for the action.
 * @param companyId The ID of the company for logging purposes.
 * @param details Additional details for the audit log.
 * @returns {boolean} True if the user has permission, false otherwise.
 */
export async function checkAndLogAiPermission(
    role: UserRole, 
    capability: AiCapability,
    companyId: string,
    details: string
): Promise<boolean> {
    if (hasAICapability(role, capability)) {
        return true;
    }

    await addAuditLog({
        companyId,
        user: "system", // Or the actual user if available
        action: 'AI_PERMISSION_DENIED',
        entityType: 'AI Action',
        entityId: capability,
        details,
    });

    return false;
}

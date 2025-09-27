

"use server"

// This is a mock service to control feature flags based on a user's subscription.
// In a real application, this data would come from a billing or entitlements system.

export type Capabilities = {
    accounting: boolean;
    hr: boolean;
    expenses: boolean;
}

export async function getCapabilities(companyId: string): Promise<Capabilities> {
    // For this demo, we'll assume the main company has all features,
    // and other companies might not.
    if (companyId === 'C-001') {
        return {
            accounting: true,
            hr: true,
            expenses: true,
        };
    }

    // Default for any other company
    return {
        accounting: false,
        hr: true,
        expenses: true,
    };
}

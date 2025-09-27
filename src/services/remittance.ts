
"use server";

import { getRun, type PaymentRun } from "./payment-runs";
import { addAuditLog } from "./audit";

/**
 * Generates a simple HTML remittance advice for a given payment run.
 * @param runId The ID of the payment run.
 * @param companyId The ID of the company.
 * @returns An HTML string representing the remittance advice.
 */
export async function generateRemittance(runId: string, companyId: string): Promise<string> {
    const run = await getRun(runId, companyId);
    if (!run) {
        throw new Error("Payment run not found.");
    }

    const itemsByVendor: Record<string, any[]> = run.items.reduce((acc, item) => {
        if (!acc[item.vendorId]) {
            acc[item.vendorId] = [];
        }
        acc[item.vendorId].push(item);
        return acc;
    }, {} as Record<string, any[]>);

    let html = `<h1>Remittance Advice for Payment Run ${run.id}</h1>`;
    
    for (const vendorId in itemsByVendor) {
        const vendorItems = itemsByVendor[vendorId];
        const totalPaid = vendorItems.reduce((sum, item) => sum + item.amount, 0);

        html += `
            <div style="margin-top: 20px; border-top: 1px solid #ccc; padding-top: 10px;">
                <h2>Vendor: ${vendorId}</h2>
                <p>We've sent you a payment of <strong>$${totalPaid.toFixed(2)} ${run.currency}</strong>. This payment covers the following invoices/reimbursements:</p>
                <table border="1" cellpadding="5" cellspacing="0" style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr>
                            <th>Reference ID</th>
                            <th>Amount Paid</th>
                            <th>Type</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${vendorItems.map(item => `
                            <tr>
                                <td>${item.sourceId}</td>
                                <td>$${item.amount.toFixed(2)}</td>
                                <td>${item.sourceType}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    return html;
}

/**
 * Mocks sending the remittance advice. In a real app, this would use an email service.
 * @param runId The ID of the payment run.
 * @param companyId The ID of the company.
 * @param userId The ID of the user sending the advice.
 */
export async function sendRemittance(runId: string, companyId: string, userId: string): Promise<{ success: boolean }> {
    const run = await getRun(runId, companyId);
    if (!run) {
        throw new Error("Payment run not found.");
    }

    const vendorIds = Array.from(new Set(run.items.map(item => item.vendorId)));
    
    // In a real app, you would generate the HTML and send it via email here.
    // For this demo, we'll just log the action.
    console.log(`Simulating sending remittance advice for run ${runId} to ${vendorIds.length} vendors.`);
    
    await addAuditLog({
        companyId,
        user: userId,
        action: 'REMITTANCE_SENT',
        entityType: 'PaymentRun',
        entityId: runId,
        details: `Sent remittance advice to ${vendorIds.length} vendors: ${vendorIds.join(', ')}.`,
    });
    
    return { success: true };
}

    
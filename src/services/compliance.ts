
"use server";

import { addDays, format } from "date-fns";
import { getUsers, User } from "./users";

export type ComplianceItemType = 'Work Permit' | 'Training' | 'Certification';
export type ComplianceStatus = 'Active' | 'Expiring Soon' | 'Expired';

export type ComplianceItem = {
    id: string;
    companyId: string;
    employeeId: string;
    employeeName: string;
    type: ComplianceItemType;
    country: string;
    description: string;
    issueDate: string;
    expiryDate: string;
    status: ComplianceStatus;
};

// In a real app, this would be a database.
let mockComplianceItems: ComplianceItem[] = [];

// Function to initialize mock data since users are fetched asynchronously
async function initializeMockData() {
    if (mockComplianceItems.length > 0) return;

    const users = await getUsers("C-001");
    const today = new Date();
    
    mockComplianceItems = [
        { id: 'CI-001', companyId: 'C-001', employeeId: 'U-001', employeeName: 'Alice Wonderland', type: 'Work Permit', country: 'SG', description: 'Employment Pass', issueDate: '2023-09-01', expiryDate: format(addDays(today, 60), 'yyyy-MM-dd'), status: 'Active' },
        { id: 'CI-002', companyId: 'C-001', employeeId: 'U-002', employeeName: 'Bob Builder', type: 'Training', country: 'US', description: 'Anti-Harassment Training', issueDate: '2024-01-15', expiryDate: format(addDays(today, 25), 'yyyy-MM-dd'), status: 'Expiring Soon' },
        { id: 'CI-003', companyId: 'C-001', employeeId: 'U-003', employeeName: 'Charlie Chaplin', type: 'Certification', country: 'UK', description: 'First Aid Certification', issueDate: '2022-10-01', expiryDate: format(addDays(today, -10), 'yyyy-MM-dd'), status: 'Expired' },
        { id: 'CI-004', companyId: 'C-001', employeeId: 'U-004', employeeName: 'Diana Prince', type: 'Work Permit', country: 'US', description: 'H-1B Visa', issueDate: '2022-10-15', expiryDate: '2025-10-14', status: 'Active' },
    ];
}

function determineStatus(expiryDate: string): ComplianceStatus {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysUntilExpiry = (expiry.getTime() - today.getTime()) / (1000 * 3600 * 24);

    if (daysUntilExpiry < 0) return 'Expired';
    if (daysUntilExpiry <= 30) return 'Expiring Soon';
    return 'Active';
}


export async function getComplianceItems(companyId: string): Promise<ComplianceItem[]> {
    await initializeMockData();
    const companyItems = mockComplianceItems.filter(item => item.companyId === companyId);
    // Update status dynamically
    return companyItems.map(item => ({
        ...item,
        status: determineStatus(item.expiryDate),
    }));
}

export async function addComplianceItem(itemData: Omit<ComplianceItem, 'id' | 'status'>): Promise<ComplianceItem> {
    const newItem: ComplianceItem = {
        ...itemData,
        id: `CI-${Date.now()}`,
        status: determineStatus(itemData.expiryDate),
    };
    mockComplianceItems.push(newItem);
    return newItem;
}

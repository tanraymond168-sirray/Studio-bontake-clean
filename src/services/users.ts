

"use server"

export type User = { 
    id: string; 
    companyId: string;
    name: string; 
    email: string; 
    mobile: string; 
    role: string; 
    reportingLine: string; 
    status: 'Active' | 'Inactive' | 'On Leave' | 'Terminated';
    department?: string; // Added department
    permissions?: Partial<Record<any, string[]>>; // Using 'any' for PermissionCategory to avoid import
    lastModifiedBy?: string;
    lastModifiedDate?: string;
    hasCustomPermissions?: boolean;
};

const mockUsers: User[] = [
  { id: 'U-001', companyId: 'C-001', name: 'Alice Wonderland', email: 'alice@example.com', mobile: '123-456-7890', role: 'Admin', reportingLine: 'Diana Prince', status: 'Active', department: 'Engineering', lastModifiedBy: 'admin', lastModifiedDate: '2024-07-28', hasCustomPermissions: true },
  { id: 'U-002', companyId: 'C-001', name: 'Bob Builder', email: 'bob@example.com', mobile: '234-567-8901', role: 'Manager', reportingLine: 'Alice Wonderland', status: 'Active', department: 'Engineering', lastModifiedBy: 'admin', lastModifiedDate: '2024-07-25' },
  { id: 'U-003', companyId: 'C-001', name: 'Charlie Chaplin', email: 'charlie@example.com', mobile: '345-678-9012', role: 'Employee', reportingLine: 'Bob Builder', status: 'Active', department: 'Sales', lastModifiedBy: 'alice', lastModifiedDate: '2024-07-22' },
  { id: 'U-004', companyId: 'C-001', name: 'Diana Prince', email: 'diana@example.com', mobile: '456-789-0123', role: 'Super Admin', reportingLine: 'N/A', status: 'Active', department: 'General & Administrative', lastModifiedBy: 'system', lastModifiedDate: '2024-07-20' },
  { id: 'U-005', companyId: 'C-001', name: 'Ethan Hunt', email: 'ethan@example.com', mobile: '567-890-1234', role: 'Employee', reportingLine: 'Bob Builder', status: 'Inactive', department: 'Marketing', lastModifiedBy: 'admin', lastModifiedDate: '2024-06-15', hasCustomPermissions: true },
];

export async function getUsers(companyId?: string): Promise<User[]> {
    // In a real app, this would fetch from a database.
    // We'll add a slight delay to simulate network latency.
    await new Promise(resolve => setTimeout(resolve, 100));

    if (companyId) {
        const companyUsers = mockUsers.filter(u => u.companyId === companyId);
        return JSON.parse(JSON.stringify(companyUsers));
    }
    
    return JSON.parse(JSON.stringify(mockUsers));
}

export async function addUser(userData: Omit<User, 'id'>): Promise<User> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const newUser: User = {
        ...userData,
        id: `U-${String(mockUsers.length + 1).padStart(3, '0')}`,
        lastModifiedBy: 'admin', // Or the current logged-in user
        lastModifiedDate: new Date().toISOString().split('T')[0]
    };

    // **IMPORTANT FOR BACKEND IMPLEMENTATION**
    // After creating the user in Firestore/database, you must use the Firebase Admin SDK
    // to set their custom claims. This is a critical security step.
    //
    // Example (in a Cloud Function triggered on user create):
    //
    // import { auth } from 'firebase-admin';
    //
    // async function setCustomClaims(uid: string, companyId: string, role: string) {
    //   await auth().setCustomUserClaims(uid, { companyId, role });
    // }
    //
    // setCustomClaims(firebaseAuthUid, newUser.companyId, newUser.role);
    //
    // This embeds the companyId and role directly into the user's ID token,
    // which can then be securely accessed in Firestore security rules.

    mockUsers.push(newUser);
    return newUser;
}

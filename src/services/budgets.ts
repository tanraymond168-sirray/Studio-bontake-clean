
"use server"

// In a real application, this would be a database. For this demo, we'll use an in-memory array.
// This data will reset on each server restart.
import { getUsers } from "@/services/users";

export type BudgetMember = { 
    name: string; 
    src: string; 
};

export type Budget = { 
    id: string; 
    companyId: string;
    name: string; 
    type: 'Shared' | 'Individual';
    members: BudgetMember[];
    allocation: number; 
    spent: number; 
    startDate: string;
    lastModifiedBy?: string;
    lastModifiedDate?: string;
};

const mockBudgets: Budget[] = [
  {
    id: 'B-000',
    companyId: 'C-001',
    name: 'Main Team',
    type: 'Shared',
    members: [], // Empty members array signifies all users
    allocation: 1000000,
    spent: 450000,
    startDate: '2024-01-01',
    lastModifiedBy: 'system',
    lastModifiedDate: '2024-07-20',
  },
  { 
    id: 'B-001',
    companyId: 'C-001',
    name: 'Marketing Q4 Campaign', 
    type: 'Shared',
    members: [{ name: 'Alice Wonderland', src: 'https://i.pravatar.cc/150?u=alice' }, { name: 'Bob Builder', src: 'https://i.pravatar.cc/150?u=bob' }, { name: 'Charlie Chaplin', src: 'https://i.pravatar.cc/150?u=charlie' }],
    allocation: 50000, 
    spent: 17700,
    startDate: '2024-10-01',
    lastModifiedBy: 'diana',
    lastModifiedDate: '2024-07-28',
  },
  { 
    id: 'B-002',
    companyId: 'C-001',
    name: 'Engineering Infrastructure', 
    type: 'Shared',
    members: [{ name: 'Diana Prince', src: 'https://i.pravatar.cc/150?u=diana' }, { name: 'Ethan Hunt', src: 'https://i.pravatar.cc/150?u=ethan' }],
    allocation: 100000, 
    spent: 35150,
    startDate: '2024-01-01',
    lastModifiedBy: 'admin',
    lastModifiedDate: '2024-07-25',
  },
  { 
    id: 'B-003',
    companyId: 'C-001',
    name: 'General Corporate', 
    type: 'Shared',
    members: [{ name: 'Frank Sinatra', src: 'https://i.pravatar.cc/150?u=f' }, { name: 'Grace Kelly', src: 'https://i.pravatar.cc/150?u=g' }, { name: 'Henry Ford', src: 'https://i.pravatar.cc/150?u=h' }],
    allocation: 25000, 
    spent: 5495.50,
    startDate: '2024-01-01',
    lastModifiedBy: 'system',
    lastModifiedDate: '2024-07-20',
  },
];


export async function getBudgets(companyId?: string): Promise<Budget[]> {
    // Simulate a network delay
    await new Promise(resolve => setTimeout(resolve, 500));
    if (companyId) {
        return JSON.parse(JSON.stringify(mockBudgets.filter(b => b.companyId === companyId)));
    }
    return JSON.parse(JSON.stringify(mockBudgets));
}

export async function getBudgetById(id: string): Promise<Budget | undefined> {
    // Simulate a network delay
    await new Promise(resolve => setTimeout(resolve, 300));
    const budget = mockBudgets.find(b => b.id === id);

    if (budget && budget.id === 'B-000') {
        // Dynamically populate the members of the "Main Team" budget with all users
        const allUsers = await getUsers();
        const allUsersAsMembers: BudgetMember[] = allUsers.map(user => ({
            name: user.name,
            src: `https://i.pravatar.cc/150?u=${user.email}` // Re-create avatar URL for consistency
        }));
        return {
            ...budget,
            members: allUsersAsMembers,
        };
    }

    return budget;
}

export async function createBudget(budgetData: Omit<Budget, 'id'>): Promise<Budget> {
    // Simulate a network delay
    await new Promise(resolve => setTimeout(resolve, 300));
    const newBudget: Budget = {
        ...budgetData,
        id: `B-${Date.now()}`,
        lastModifiedBy: 'admin',
        lastModifiedDate: new Date().toISOString().split('T')[0],
    };
    mockBudgets.push(newBudget);
    return newBudget;
}

export async function updateBudget(id: string, budgetData: Omit<Budget, 'id' | 'companyId' | 'lastModifiedBy' | 'lastModifiedDate'>): Promise<Budget> {
    // Simulate a network delay
    await new Promise(resolve => setTimeout(resolve, 300));
    const budgetIndex = mockBudgets.findIndex(b => b.id === id);
    if (budgetIndex === -1) {
        throw new Error('Budget not found');
    }
    const updatedBudget: Budget = {
        ...mockBudgets[budgetIndex],
        ...budgetData,
        lastModifiedBy: 'admin',
        lastModifiedDate: new Date().toISOString().split('T')[0],
    };
    mockBudgets[budgetIndex] = updatedBudget;
    return updatedBudget;
}


"use server"

export type BankAccount = {
    id: string;
    companyId: string;
    name: string;
    type: 'Bank Account' | 'Credit Card';
    accountNumber: string;
    currency: string;
    connectionType: 'Bank Feed' | 'Manual Import';
    statementBalance: number;
    glBalance: number;
    unreconciledItems: number;
    lastImportDate: string;
    status: 'Active' | 'Archived';
};

const mockBankAccounts: BankAccount[] = [
  {
    id: 'ba-001',
    companyId: 'C-001',
    name: 'DBS Business Account',
    type: 'Bank Account',
    accountNumber: '****-1234',
    currency: 'SGD',
    connectionType: 'Bank Feed',
    statementBalance: 52340.50,
    glBalance: 52340.50,
    unreconciledItems: 0,
    lastImportDate: '2024-07-28',
    status: 'Active',
  },
   {
    id: 'ba-002',
    companyId: 'C-001',
    name: 'OCBC Multi-Currency Account',
    type: 'Bank Account',
    accountNumber: '****-5678',
    currency: 'USD',
    connectionType: 'Manual Import',
    statementBalance: 10500.00,
    glBalance: 10485.00,
    unreconciledItems: 2,
    lastImportDate: '2024-07-25',
    status: 'Active',
  },
  {
    id: 'ba-003',
    companyId: 'C-001',
    name: 'AMEX Corporate Card',
    type: 'Credit Card',
    accountNumber: '****-9012',
    currency: 'USD',
    connectionType: 'Bank Feed',
    statementBalance: -4580.20,
    glBalance: -4580.20,
    unreconciledItems: 0,
    lastImportDate: '2024-07-29',
    status: 'Active',
  },
];

const checkPermissions = () => {
  // In a real app, you would get the current user from the session and check their role.
  // For this demo, we'll simulate a check.
  const role = 'Admin'; // Assume we can get the role from session/context.
  if (role !== 'Admin' && role !== 'Super Admin') {
    throw new Error('You do not have permission to perform this action.');
  }
}

export async function getBankAccounts(companyId: string): Promise<BankAccount[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockBankAccounts.filter(acc => acc.companyId === companyId);
}

export async function addBankAccount(accountData: Omit<BankAccount, 'id' | 'statementBalance' | 'glBalance' | 'unreconciledItems' | 'lastImportDate' | 'status'>): Promise<BankAccount> {
    checkPermissions(); // Placeholder for server-side permission check.
    await new Promise(resolve => setTimeout(resolve, 300));
    const newAccount: BankAccount = {
        ...accountData,
        id: `ba-${Date.now()}`,
        statementBalance: 0,
        glBalance: 0,
        unreconciledItems: 0,
        lastImportDate: new Date().toISOString().split('T')[0],
        status: 'Active',
    };
    mockBankAccounts.push(newAccount);
    return newAccount;
}

export async function updateBankAccount(id: string, updates: Partial<Omit<BankAccount, 'id' | 'companyId'>>): Promise<BankAccount> {
    checkPermissions(); // Placeholder for server-side permission check.
    await new Promise(resolve => setTimeout(resolve, 300));
    const accountIndex = mockBankAccounts.findIndex(acc => acc.id === id);
    if (accountIndex === -1) {
        throw new Error('Bank account not found');
    }
    const updatedAccount = { ...mockBankAccounts[accountIndex], ...updates };
    mockBankAccounts[accountIndex] = updatedAccount;
    return updatedAccount;
}

export async function updateBankAccountStatus(id: string, status: 'Active' | 'Archived'): Promise<BankAccount> {
    checkPermissions();
    await new Promise(resolve => setTimeout(resolve, 200));
    const accountIndex = mockBankAccounts.findIndex(acc => acc.id === id);
    if (accountIndex === -1) {
        throw new Error("Bank account not found");
    }
    mockBankAccounts[accountIndex].status = status;
    return mockBankAccounts[accountIndex];
}

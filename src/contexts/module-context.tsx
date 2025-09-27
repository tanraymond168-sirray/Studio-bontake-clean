
"use client";

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { WalletCards, Banknote, Briefcase } from 'lucide-react';
import { addAuditLog } from '@/services/audit';

type ModuleId = 'expenses' | 'accounting' | 'hr';

type Module = {
    id: ModuleId;
    name: string;
    description: string;
    icon: React.ElementType;
}

export const allModules: Module[] = [
    { 
        id: 'expenses', 
        name: 'Expenses', 
        description: 'Reimbursements, Corporate Cards, Bill Payments, and Approvals.',
        icon: WalletCards,
    },
    {
        id: 'accounting',
        name: 'Accounting',
        description: 'General Ledger, Vendors, POs, and Reconciliation.',
        icon: Banknote,
    },
    {
        id: 'hr',
        name: 'HR Management',
        description: 'Employee records, Payroll, Leave, and HR reports.',
        icon: Briefcase,
    },
]

type EnabledModules = Record<ModuleId, boolean>;

interface ModuleContextType {
  enabledModules: EnabledModules;
  toggleModule: (moduleId: ModuleId, enabled: boolean) => void;
}

const ModuleContext = createContext<ModuleContextType | undefined>(undefined);

export const ModuleProvider = ({ children }: { children: ReactNode }) => {
  const [enabledModules, setEnabledModules] = useState<EnabledModules>({
    expenses: true,
    accounting: true,
    hr: true,
  });

  const toggleModule = async (moduleId: ModuleId, enabled: boolean) => {
    setEnabledModules(prev => ({
      ...prev,
      [moduleId]: enabled,
    }));
    const moduleName = allModules.find(m => m.id === moduleId)?.name || 'Unknown Module';
    await addAuditLog({
        user: "admin@example.com",
        action: "UPDATE",
        entityType: "Module",
        entityId: moduleId,
        details: `${enabled ? 'Enabled' : 'Disabled'} module: "${moduleName}"`,
    });
  };

  return (
    <ModuleContext.Provider value={{ enabledModules, toggleModule }}>
      {children}
    </ModuleContext.Provider>
  );
};

export const useModules = () => {
  const context = useContext(ModuleContext);
  if (context === undefined) {
    throw new Error('useModules must be used within a ModuleProvider');
  }
  return context;
};

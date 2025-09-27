
"use client";

import React, { createContext, useContext, useState, ReactNode, useMemo } from 'react';
import { getUsers, User } from '@/services/users';

export type UserRole = 'Super Admin' | 'Admin' | 'Manager' | 'Accountant' | 'Employee' | 'Bookkeeper' | 'Auditor';

export const allRoles: UserRole[] = ['Super Admin', 'Admin', 'Manager', 'Accountant', 'Employee', 'Bookkeeper', 'Auditor'];

type Company = {
    id: string;
    name: string;
}

interface UserContextType {
  user: User | null;
  originalRole: UserRole;
  effectiveRole: UserRole;
  companyId: string;
  setEffectiveRole: (role: UserRole) => void;
  setCompanyId: (companyId: string) => void;
  allRoles: UserRole[];
  allCompanies: Company[];
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider = ({ children }: { children: ReactNode }) => {
  // In a real app, the originalRole and companyId would come from an auth session.
  // We simulate a Super Admin from the "Bontake" internal company,
  // who is viewing the "C-001" demo company tenant.
  const [user, setUser] = useState<User | null>(null);
  const originalRole: UserRole = 'Super Admin'; 
  const [companyId, setCompanyId] = useState<string>('C-001'); // Default to parent company
  const [effectiveRole, setEffectiveRole] = useState<UserRole>(originalRole);
  
  React.useEffect(() => {
    // In a real app, you would fetch the currently logged-in user.
    // For this demo, we'll just grab the first Super Admin.
    const fetchUser = async () => {
        const users = await getUsers();
        const superAdmin = users.find(u => u.role === 'Super Admin');
        setUser(superAdmin || null);
    }
    fetchUser();
  }, []);

  const allCompanies: Company[] = [
      { id: 'C-001', name: 'Company A (Parent)' },
      { id: 'C-002', name: 'Company B (Subsidiary)' },
  ];

  const value = useMemo(() => ({
    user,
    originalRole,
    effectiveRole,
    companyId,
    setEffectiveRole,
    setCompanyId,
    allRoles,
    allCompanies,
  }), [user, originalRole, effectiveRole, companyId, allCompanies]);

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

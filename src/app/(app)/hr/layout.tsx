import React from 'react';

export default function HRLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">HR Management</h1>
        <p className="text-muted-foreground">
          Manage all employee-related data, from onboarding to payroll.
        </p>
      </div>
      {children}
    </div>
  );
}

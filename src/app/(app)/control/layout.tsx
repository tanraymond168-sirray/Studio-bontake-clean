import React from 'react';

export default function ControlLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Control</h1>
        <p className="text-muted-foreground">
          Manage approvals, users, budgets, and audit trails.
        </p>
      </div>
      {children}
    </div>
  );
}

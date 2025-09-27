
import React from 'react';

export default function AccountingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Accounting</h1>
        <p className="text-muted-foreground">
          Manage your general ledger, payments, and financials.
        </p>
      {children}
    </div>
  );
}

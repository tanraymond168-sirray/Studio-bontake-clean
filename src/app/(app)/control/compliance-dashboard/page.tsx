
"use client";

import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, AlertTriangle, XCircle, Clock, Users, FileCheck } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const StatusIndicator = ({ status, text }: { status: 'ok' | 'warning' | 'error', text: string }) => {
    const Icon = status === 'ok' ? CheckCircle : status === 'warning' ? AlertTriangle : XCircle;
    const colorClass = status === 'ok' ? 'text-green-600' : status === 'warning' ? 'text-yellow-600' : 'text-red-600';

    return (
        <div className="flex items-center gap-2">
            <Icon className={cn("h-5 w-5", colorClass)} />
            <span className="font-medium">{text}</span>
        </div>
    );
};


export default function ComplianceDashboardPage() {
    // These values would come from services that check the system's state
    const reconciliations = [
        { period: 'June 2024', status: 'ok' },
        { period: 'July 2024', status: 'warning' },
    ];
    const lastBackup = "2 hours ago";
    const unresolvedExceptions = 3;
    const superAdminCount = 2;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Internal Controls</h1>
                <p className="text-muted-foreground">
                    Monitor system controls and audit-related activities.
                </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileCheck className="h-5 w-5 text-primary" />
                            Reconciliation Status
                        </CardTitle>
                        <CardDescription>Status of monthly bank reconciliation periods.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {reconciliations.map(rec => (
                            <div key={rec.period} className="flex justify-between items-center p-3 bg-muted rounded-md">
                                <span className="font-medium">{rec.period}</span>
                                <StatusIndicator status={rec.status as any} text={rec.status === 'ok' ? 'Locked & Finalised' : 'Open'} />
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Clock className="h-5 w-5 text-primary" />
                            Backup & Recovery
                        </CardTitle>
                        <CardDescription>Status of automated data backups (SOC2).</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                         <div className="flex justify-between items-center p-3 bg-muted rounded-md">
                            <span className="font-medium">Last Successful Backup</span>
                            <StatusIndicator status="ok" text={lastBackup} />
                        </div>
                        <div className="flex justify-between items-center p-3 bg-muted rounded-md">
                            <span className="font-medium">Recovery Test (Quarterly)</span>
                            <StatusIndicator status="ok" text="Passed on July 1, 2024" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-primary" />
                            Unresolved Exceptions
                        </CardTitle>
                        <CardDescription>Items requiring manual intervention.</CardDescription>
                    </CardHeader>
                     <CardContent className="space-y-3">
                        <div className="flex justify-between items-center p-3 bg-muted rounded-md">
                            <span className="font-medium">Unreconciled items &gt; 30 days</span>
                             <StatusIndicator status={unresolvedExceptions > 0 ? 'warning' : 'ok'} text={`${unresolvedExceptions} items`} />
                        </div>
                         <Button variant="outline" asChild>
                            <Link href="/accounting/bank-reconciliation">Review Exceptions</Link>
                        </Button>
                    </CardContent>
                </Card>

                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5 text-primary" />
                            Access Control
                        </CardTitle>
                        <CardDescription>Review of high-privilege user accounts.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="flex justify-between items-center p-3 bg-muted rounded-md">
                            <span className="font-medium">Super Admin Users</span>
                             <StatusIndicator status={superAdminCount > 1 ? 'warning' : 'ok'} text={`${superAdminCount} users`} />
                        </div>
                         <Button variant="outline" asChild>
                            <Link href="/control/users">Review User Roles</Link>
                        </Button>
                    </CardContent>
                </Card>

            </div>
        </div>
    );
}

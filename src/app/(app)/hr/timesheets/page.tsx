
"use client";

import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { useUser } from "@/contexts/user-context";
import { getTimesheetsForEmployee, getTimesheetsForManager, submitTimesheet, approveTimesheet, Timesheet } from "@/services/timesheets";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const getStatusBadgeClass = (status: string) => {
    switch (status) {
        case 'Approved':
            return 'bg-green-500/20 text-green-700';
        case 'Submitted':
            return 'bg-yellow-500/20 text-yellow-700';
        case 'Draft':
        default:
            return 'bg-gray-500/20 text-gray-700';
    }
};

const EmployeeView = ({ userId }: { userId: string }) => {
    const [timesheets, setTimesheets] = React.useState<Timesheet[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const { toast } = useToast();

    const fetchTimesheets = React.useCallback(async () => {
        setIsLoading(true);
        const data = await getTimesheetsForEmployee(userId);
        setTimesheets(data);
        setIsLoading(false);
    }, [userId]);

    React.useEffect(() => {
        fetchTimesheets();
    }, [fetchTimesheets]);

    const handleUpdateHours = (timesheetId: string, entryIndex: number, dayIndex: number, hours: number) => {
        setTimesheets(prev => prev.map(ts => {
            if (ts.id === timesheetId) {
                const newEntries = [...ts.entries];
                newEntries[entryIndex].hours[dayIndex] = hours;
                const totalHours = newEntries.reduce((sum, entry) => sum + entry.hours.reduce((a, b) => a + b, 0), 0);
                return { ...ts, entries: newEntries, totalHours };
            }
            return ts;
        }));
    };
    
    const handleSubmit = async (timesheetId: string) => {
        try {
            await submitTimesheet(timesheetId, userId);
            toast({ title: "Timesheet Submitted", description: "Your timesheet has been sent for approval." });
            await fetchTimesheets();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    }

    if (isLoading) {
        return <Skeleton className="h-64 w-full" />;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>My Timesheets</CardTitle>
                <CardDescription>Enter your hours for the week and submit for approval.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {timesheets.map(ts => (
                    <div key={ts.id}>
                        <div className="flex justify-between items-center mb-2">
                             <div>
                                <h3 className="font-semibold">Week of {ts.weekOf}</h3>
                                <Badge variant="outline" className={cn("border-none", getStatusBadgeClass(ts.status))}>{ts.status}</Badge>
                             </div>
                             {ts.status === 'Draft' && (
                                <Button onClick={() => handleSubmit(ts.id)}><Send className="mr-2 h-4 w-4"/>Submit for Approval</Button>
                             )}
                        </div>
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Project</TableHead>
                                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <TableHead key={day} className="text-center">{day}</TableHead>)}
                                        <TableHead className="text-right">Total</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {ts.entries.map((entry, entryIndex) => {
                                        const rowTotal = entry.hours.reduce((a,b) => a + b, 0);
                                        return (
                                        <TableRow key={entry.projectId}>
                                            <TableCell className="font-medium">{entry.projectName}</TableCell>
                                            {entry.hours.map((h, dayIndex) => (
                                                <TableCell key={dayIndex}>
                                                    <Input
                                                        type="number"
                                                        className="w-16 h-8 text-center"
                                                        value={h}
                                                        onChange={(e) => handleUpdateHours(ts.id, entryIndex, dayIndex, parseInt(e.target.value) || 0)}
                                                        disabled={ts.status !== 'Draft'}
                                                    />
                                                </TableCell>
                                            ))}
                                            <TableCell className="text-right font-mono font-semibold">{rowTotal}</TableCell>
                                        </TableRow>
                                    )})}
                                </TableBody>
                            </Table>
                        </div>
                        <p className="text-right font-bold mt-2">Week Total: {ts.totalHours} hours</p>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
};

const ManagerView = ({ managerId }: { managerId: string }) => {
    const [timesheets, setTimesheets] = React.useState<Timesheet[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const { toast } = useToast();
    
    const fetchTimesheets = React.useCallback(async () => {
        setIsLoading(true);
        const data = await getTimesheetsForManager(managerId);
        setTimesheets(data);
        setIsLoading(false);
    }, [managerId]);

    React.useEffect(() => {
        fetchTimesheets();
    }, [fetchTimesheets]);

    const handleApprove = async (timesheetId: string) => {
        try {
            await approveTimesheet(timesheetId, managerId);
            toast({ title: "Timesheet Approved", description: "The timesheet has been approved and sent to payroll." });
            await fetchTimesheets();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };


    if (isLoading) {
        return <Skeleton className="h-64 w-full" />;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Team Timesheet Approvals</CardTitle>
                <CardDescription>Review and approve timesheets submitted by your direct reports.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="rounded-md border">
                    <Table>
                         <TableHeader>
                            <TableRow>
                                <TableHead>Employee</TableHead>
                                <TableHead>Week Of</TableHead>
                                <TableHead>Total Hours</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {timesheets.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">No timesheets awaiting your approval.</TableCell>
                                </TableRow>
                            ) : (
                                timesheets.map(ts => (
                                    <TableRow key={ts.id}>
                                        <TableCell className="font-medium">{ts.employeeName}</TableCell>
                                        <TableCell>{ts.weekOf}</TableCell>
                                        <TableCell>{ts.totalHours}</TableCell>
                                        <TableCell><Badge variant="outline" className={cn("border-none", getStatusBadgeClass(ts.status))}>{ts.status}</Badge></TableCell>
                                        <TableCell className="text-right">
                                            <Button size="sm" onClick={() => handleApprove(ts.id)}><Check className="mr-2 h-4 w-4"/> Approve</Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
};

export default function TimesheetsPage() {
  const { effectiveRole, user } = useUser();
  const isManager = effectiveRole === 'Manager' || effectiveRole === 'Admin' || effectiveRole === 'Super Admin';
  const userId = user?.id || 'U-002'; // Fallback for demo
  const managerId = user?.id || 'U-001'; // Fallback for demo

  return (
    <Tabs defaultValue="my-timesheet">
      <TabsList>
        <TabsTrigger value="my-timesheet">My Timesheet</TabsTrigger>
        {isManager && <TabsTrigger value="team-approvals">Team Approvals</TabsTrigger>}
      </TabsList>
      <TabsContent value="my-timesheet" className="pt-4">
        <EmployeeView userId={userId} />
      </TabsContent>
      {isManager && (
          <TabsContent value="team-approvals" className="pt-4">
            <ManagerView managerId={managerId} />
          </TabsContent>
      )}
    </Tabs>
  );
}

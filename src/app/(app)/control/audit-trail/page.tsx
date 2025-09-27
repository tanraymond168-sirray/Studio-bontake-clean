
"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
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
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DateRange } from "react-day-picker";
import { addDays, format, startOfDay } from "date-fns";
import { CalendarIcon, Search, FileDown, Trash2, Bot, Loader2, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { getAuditLogs, AuditLog } from "@/services/audit";
import { queryAuditTrail } from "@/ai/flows/query-audit-trail-flow";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUser } from "@/contexts/user-context";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

const LogDetailsDialog = ({ log, isOpen, onOpenChange }: { log: AuditLog | null; isOpen: boolean; onOpenChange: (open: boolean) => void }) => {
    if (!log) return null;

    let detailsContent: React.ReactNode = log.details;
    try {
        const parsedDetails = JSON.parse(log.details);
        detailsContent = (
            <pre className="text-xs bg-muted p-2 rounded-md whitespace-pre-wrap font-mono">
                {JSON.stringify(parsedDetails, null, 2)}
            </pre>
        )
    } catch (e) {
        // Not a JSON string, render as is.
    }


    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Audit Log Details</DialogTitle>
                    <DialogDescription>
                        Detailed information for log entry #{log.id}
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4 text-sm">
                    <div className="grid grid-cols-3 items-center gap-4">
                        <span className="text-muted-foreground">Timestamp</span>
                        <span className="col-span-2 font-mono">{log.timestamp}</span>
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                        <span className="text-muted-foreground">User</span>
                        <span className="col-span-2">{log.user}</span>
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                        <span className="text-muted-foreground">Action</span>
                        <span className="col-span-2">{log.action}</span>
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                        <span className="text-muted-foreground">Entity</span>
                        <span className="col-span-2">{log.entityType} ({log.entityId})</span>
                    </div>
                     <div className="grid grid-cols-3 items-start gap-4">
                        <span className="text-muted-foreground">Details</span>
                        <div className="col-span-2">{detailsContent}</div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}


export default function AuditTrailPage() {
    const searchParams = useSearchParams();
    const { companyId } = useUser();
    
    // State for manual filters
    const [searchTerm, setSearchTerm] = React.useState("");
    const [entityId, setEntityId] = React.useState("");
    const [entityType, setEntityType] = React.useState("all");
    const [action, setAction] = React.useState("all");
    const [date, setDate] = React.useState<DateRange | undefined>({
        from: addDays(new Date(), -7),
        to: new Date(),
    });

    // State for AI query
    const [aiQuery, setAiQuery] = React.useState("");
    
    // Common state
    const [isLoading, setIsLoading] = React.useState(true);
    const [displayLogs, setDisplayLogs] = React.useState<AuditLog[]>([]);
    
    const [viewingLog, setViewingLog] = React.useState<AuditLog | null>(null);

    const fetchLogsWithManualFilter = React.useCallback(async () => {
        setIsLoading(true);
        const filters = {
            companyId: companyId,
            user: searchTerm,
            entityId: entityId,
            entityType: entityType === 'all' ? undefined : entityType,
            action: action === 'all' ? undefined : action,
            startDate: date?.from?.toISOString(),
            endDate: date?.to?.toISOString(),
        }
        const logs = await getAuditLogs(filters);
        setDisplayLogs(logs);
        setIsLoading(false);
    }, [companyId, searchTerm, entityId, entityType, action, date])

    const fetchLogsWithAiQuery = async () => {
        if (!aiQuery) return;
        setIsLoading(true);
        try {
            const result = await queryAuditTrail({ query: aiQuery }, { auth: { companyId } });
            setDisplayLogs(result.logs);
        } catch (error) {
            console.error("AI Query Error:", error);
            setDisplayLogs([]);
        } finally {
            setIsLoading(false);
        }
    }
    
    React.useEffect(() => {
        const entityIdFromParams = searchParams.get('entityId');
        const entityTypeFromParams = searchParams.get('entityType');

        if (entityIdFromParams) {
            setEntityId(entityIdFromParams);
        }
        if (entityTypeFromParams) {
            setEntityType(entityTypeFromParams);
        }

        // Trigger fetch if params are present
        if (entityIdFromParams || entityTypeFromParams) {
           fetchLogsWithManualFilter();
        }

    }, [searchParams, fetchLogsWithManualFilter]);

    React.useEffect(() => {
        fetchLogsWithManualFilter();
    }, [fetchLogsWithManualFilter]);

    const handleClearFilters = () => {
        setSearchTerm("");
        setEntityId("");
        setEntityType("all");
        setAction("all");
        setDate({ from: undefined, to: undefined });
    };


    return (
        <Card>
            <LogDetailsDialog 
                isOpen={!!viewingLog} 
                onOpenChange={(open) => !open && setViewingLog(null)} 
                log={viewingLog}
            />
            <CardHeader>
                <CardTitle>Audit Trail</CardTitle>
                <CardDescription>A chronological log of every key action in the system. Use manual filters or AI for advanced queries.</CardDescription>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="manual">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="manual">Manual Filter</TabsTrigger>
                        <TabsTrigger value="ai-query">
                             <Bot className="mr-2 h-4 w-4" />
                            AI Query
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="manual" className="pt-4">
                        <div className="space-y-2">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                                <Input 
                                    placeholder="Search by Keyword..." 
                                    className="lg:col-span-2" 
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                                <Select value={entityType} onValueChange={setEntityType}>
                                    <SelectTrigger><SelectValue placeholder="Filter by Entity Type" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Entity Types</SelectItem>
                                        <SelectItem value="User">User</SelectItem>
                                        <SelectItem value="Expense">Expense</SelectItem>
                                        <SelectItem value="Invoice">Invoice</SelectItem>
                                        <SelectItem value="Vendor">Vendor</SelectItem>
                                        <SelectItem value="Role">Role</SelectItem>
                                        <SelectItem value="Approval Policy">Approval Policy</SelectItem>
                                        <SelectItem value="Currency">Currency</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Select value={action} onValueChange={setAction}>
                                    <SelectTrigger><SelectValue placeholder="Filter by Action" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Actions</SelectItem>
                                        <SelectItem value="CREATE">Create</SelectItem>
                                        <SelectItem value="UPDATE">Update</SelectItem>
                                        <SelectItem value="DELETE">Delete</SelectItem>
                                        <SelectItem value="APPROVE">Approve</SelectItem>
                                        <SelectItem value="REJECT">Reject</SelectItem>
                                        <SelectItem value="SUBMIT">Submit</SelectItem>
                                        <SelectItem value="LOGIN_FAIL">Login Fail</SelectItem>
                                        <SelectItem value="APPLY">Apply</SelectItem>
                                        <SelectItem value="DASHBOARD_CONSOLIDATED_INSIGHTS">Dashboard AI Insight</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Popover>
                                    <PopoverTrigger asChild>
                                    <Button
                                        id="date"
                                        variant={"outline"}
                                        className={cn(
                                        "justify-start text-left font-normal",
                                        !date && "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {date?.from ? (
                                        date.to ? (
                                            <>
                                            {format(date.from, "LLL dd, y")} -{" "}
                                            {format(date.to, "LLL dd, y")}
                                            </>
                                        ) : (
                                            format(date.from, "LLL dd, y")
                                        )
                                        ) : (
                                        <span>Pick a date range</span>
                                        )}
                                    </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        initialFocus
                                        mode="range"
                                        defaultMonth={date?.from}
                                        selected={date}
                                        onSelect={setDate}
                                        numberOfMonths={2}
                                    />
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <div className="flex justify-end gap-2">
                                <Button variant="ghost" onClick={handleClearFilters}><Trash2 className="mr-2 h-4 w-4"/>Clear Filters</Button>
                                <Button onClick={fetchLogsWithManualFilter}><Search className="mr-2 h-4 w-4"/>Filter</Button>
                            </div>
                        </div>
                    </TabsContent>
                    <TabsContent value="ai-query" className="pt-4">
                        <div className="space-y-2">
                            <div className="flex gap-2">
                                <Input 
                                    placeholder="Ask the AI... e.g., 'What did the Admin user do yesterday?'" 
                                    value={aiQuery}
                                    onChange={(e) => setAiQuery(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && fetchLogsWithAiQuery()}
                                />
                                <Button onClick={fetchLogsWithAiQuery} disabled={isLoading}>
                                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Search className="mr-2 h-4 w-4"/>}
                                    Ask AI
                                </Button>
                            </div>
                            <p className="text-xs text-muted-foreground">The AI can understand dates (e.g., "last week", "yesterday"), users, and actions.</p>
                        </div>
                    </TabsContent>
                </Tabs>
                
                <div className="mt-4 flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                        {isLoading ? 'Loading results...' : `Showing ${displayLogs.length} log entries.`}
                    </div>
                     <div className="flex items-center gap-2">
                        <Button variant="outline"><FileDown className="mr-2 h-4 w-4"/>Export Logs</Button>
                        <Button variant="secondary"><Shield className="mr-2 h-4 w-4"/>Export for SOC2 Audit</Button>
                     </div>
                </div>

                 <div className="mt-2 rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Timestamp</TableHead>
                                <TableHead>User</TableHead>
                                <TableHead>Action</TableHead>
                                <TableHead>Entity</TableHead>
                                <TableHead>Details</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                             {isLoading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                     <TableRow key={i}>
                                        <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                                        <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                                    </TableRow>
                                ))
                            ) : displayLogs.map((log) => (
                                <TableRow key={log.id}>
                                    <TableCell className="font-mono text-xs">{log.timestamp}</TableCell>
                                    <TableCell>{log.user}</TableCell>
                                    <TableCell>{log.action}</TableCell>
                                    <TableCell>
                                        <div>{log.entityType}</div>
                                        <div className="text-xs text-muted-foreground font-mono">{log.entityId}</div>
                                    </TableCell>
                                    <TableCell>{log.details}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="link" size="sm" onClick={() => setViewingLog(log)}>View Details</Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {!isLoading && displayLogs.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-24 text-center">
                                        No logs found for the current filters.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}

    
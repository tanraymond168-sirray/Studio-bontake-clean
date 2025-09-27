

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MoreHorizontal, Search, HelpCircle } from "lucide-react";
import { getLedgerEntriesFromTransactions, LedgerEntry } from "@/services/reimbursement";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { useUser } from "@/contexts/user-context";


export default function GeneralLedgerPage() {
    const { companyId } = useUser();
    const searchParams = useSearchParams();
    const [ledgerEntries, setLedgerEntries] = React.useState<LedgerEntry[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [searchTerm, setSearchTerm] = React.useState('');

    React.useEffect(() => {
        const initialSearch = searchParams.get('search');
        if (initialSearch) {
            setSearchTerm(initialSearch);
        }
    }, [searchParams]);

    React.useEffect(() => {
        async function fetchData() {
            try {
                setIsLoading(true);
                const allEntries = await getLedgerEntriesFromTransactions(companyId);
                setLedgerEntries(allEntries);
            } catch (error) {
                console.error("Failed to fetch ledger entries:", error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchData();
    }, [companyId])

    const filteredEntries = React.useMemo(() => {
        if (!searchTerm) return ledgerEntries;
        const lowercasedFilter = searchTerm.toLowerCase();
        return ledgerEntries.filter(entry => 
            entry.description.toLowerCase().includes(lowercasedFilter) ||
            entry.ref.toLowerCase().includes(lowercasedFilter) ||
            entry.account.toLowerCase().includes(lowercasedFilter)
        );
    }, [ledgerEntries, searchTerm]);

    const getSourceDocumentLink = (entry: LedgerEntry) => {
        // All source documents can be found in the unified transactions view
        return `/expenses/transactions?search=${encodeURIComponent(entry.ref)}`;
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>General Ledger</CardTitle>
                        <CardDescription>A central, chronological record of all financial activity in your base currency (USD).</CardDescription>
                    </div>
                    <Button variant="outline" size="sm">
                        <HelpCircle className="mr-2 h-4 w-4"/>
                        Explain This Page
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="mb-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="Search by description, reference, or account..."
                            className="pl-10"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
                 <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Transaction Type</TableHead>
                                <TableHead>Reference</TableHead>
                                <TableHead>Account</TableHead>
                                <TableHead className="text-right">Debit</TableHead>
                                <TableHead className="text-right">Credit</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                     <TableRow key={i}>
                                        <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                                        <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                                        <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                                        <TableCell><Skeleton className="h-8 w-8 rounded-md" /></TableCell>
                                    </TableRow>
                                ))
                            ) : filteredEntries.map((entry) => (
                                <TableRow key={entry.id}>
                                    <TableCell>{format(new Date(entry.date), "yyyy-MM-dd")}</TableCell>
                                    <TableCell>{entry.type}</TableCell>
                                    <TableCell>{entry.ref}</TableCell>
                                    <TableCell>
                                        <div className="font-medium">{entry.account}</div>
                                        <div className="text-xs text-muted-foreground">{entry.description}</div>
                                    </TableCell>
                                    <TableCell className="text-right font-mono">{entry.debit > 0 ? `$${entry.debit.toFixed(2)}` : '-'}</TableCell>
                                    <TableCell className="text-right font-mono">{entry.credit > 0 ? `$${entry.credit.toFixed(2)}` : '-'}</TableCell>
                                    <TableCell>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem asChild>
                                                    <Link href={getSourceDocumentLink(entry)}>View Source Document</Link>
                                                </DropdownMenuItem>
                                                <DropdownMenuItem asChild>
                                                   <Link href={`/control/audit-trail?entityType=${encodeURIComponent(entry.type)}&entityId=${encodeURIComponent(entry.ref)}`}>
                                                        View Audit Trail
                                                    </Link>
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}

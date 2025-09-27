
"use client";

import * as React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getPolicies, Policy } from "@/services/hr-policies";
import { useUser } from "@/contexts/user-context";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Library, Search, Bot, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { queryHrPolicies } from "@/ai/flows/hr-policy-query-flow";
import type { HrPolicyOutput } from "@/ai/flows/hr-policy-query-flow.types";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";


const AiPolicyCopilot = () => {
    const { companyId, user } = useUser();
    const { toast } = useToast();
    const [query, setQuery] = React.useState('');
    const [isLoading, setIsLoading] = React.useState(false);
    const [result, setResult] = React.useState<HrPolicyOutput | null>(null);

    const handleAsk = async () => {
        if (!query) return;
        setIsLoading(true);
        setResult(null);
        try {
            const response = await queryHrPolicies({
                question: query,
                companyId: companyId,
                userContext: {
                    role: user?.role || 'Employee',
                    countryCode: 'SG', // This could be dynamic based on user profile
                }
            });
            setResult(response);
        } catch (error) {
            console.error(error);
            toast({ title: 'Error', description: 'Could not get an answer from the AI assistant.', variant: 'destructive'});
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <Card className="bg-muted/50">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Bot className="h-5 w-5 text-primary"/>
                    HR Policy Copilot
                </CardTitle>
                <CardDescription>Ask a question about HR policies and get an answer based on the knowledge base.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex gap-2">
                    <Input 
                        placeholder="e.g., 'How many days of annual leave do I get?'"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
                    />
                    <Button onClick={handleAsk} disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Send className="mr-2 h-4 w-4" />}
                        Ask
                    </Button>
                </div>
                {result && (
                    <div className="pt-4 space-y-2">
                        <p className="text-sm">{result.answer}</p>
                        {result.sources.length > 0 && (
                            <div className="text-xs text-muted-foreground">
                                <span className="font-semibold">Sources:</span>
                                <ul className="list-disc pl-5">
                                    {result.sources.map(source => (
                                        <li key={source.policyId}>{source.title}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}

export default function HrPoliciesPage() {
  const { companyId, effectiveRole } = useUser();
  const [policies, setPolicies] = React.useState<Policy[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [countryFilter, setCountryFilter] = React.useState("all");

  React.useEffect(() => {
    const fetchPolicies = async () => {
      setIsLoading(true);
      try {
        const data = await getPolicies(companyId);
        setPolicies(data);
      } catch (error) {
        console.error("Failed to fetch policies:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPolicies();
  }, [companyId]);
  
  const filteredPolicies = React.useMemo(() => {
    return policies.filter(p => {
        const isAdmin = effectiveRole === 'Admin' || effectiveRole === 'Super Admin';
        const statusMatch = isAdmin || p.status === 'published';
        const countryMatch = countryFilter === 'all' || p.countryCode === countryFilter;
        const searchMatch = searchTerm === '' || p.title.toLowerCase().includes(searchTerm.toLowerCase()) || p.content.toLowerCase().includes(searchTerm.toLowerCase());
        return statusMatch && countryMatch && searchMatch;
    });
  }, [policies, effectiveRole, countryFilter, searchTerm]);

  const groupedPolicies = React.useMemo(() => {
    return filteredPolicies.reduce((acc, policy) => {
      (acc[policy.category] = acc[policy.category] || []).push(policy);
      return acc;
    }, {} as Record<string, Policy[]>);
  }, [filteredPolicies]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
            <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>HR Policy Knowledge Base</CardTitle>
                        <CardDescription>
                            Search and browse all company HR policies and documents.
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="mb-6 p-4 border rounded-lg bg-muted/50">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="lg:col-span-2 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input 
                                placeholder="Search by policy title or content..." 
                                className="pl-10"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <Select value={countryFilter} onValueChange={setCountryFilter}>
                            <SelectTrigger><SelectValue placeholder="All Countries" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Countries</SelectItem>
                                <SelectItem value="SG">Singapore</SelectItem>
                                <SelectItem value="US">United States</SelectItem>
                                <SelectItem value="UK">United Kingdom</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {isLoading ? (
                    <Skeleton className="h-64 w-full" />
                ) : Object.keys(groupedPolicies).length > 0 ? (
                    <Accordion type="multiple" defaultValue={Object.keys(groupedPolicies)}>
                        {Object.entries(groupedPolicies).map(([category, policiesInCategory]) => (
                            <AccordionItem value={category} key={category}>
                                <AccordionTrigger className="text-lg font-medium">{category}</AccordionTrigger>
                                <AccordionContent className="space-y-4">
                                    {policiesInCategory.map(policy => (
                                        <div key={policy.id} className="p-4 border rounded-md">
                                            <div className="flex items-center justify-between">
                                                <h4 className="font-semibold">{policy.title}</h4>
                                                <div className="flex items-center gap-2">
                                                    {policy.status === 'draft' && <Badge variant="outline">Draft</Badge>}
                                                    <Badge variant="secondary">{policy.countryCode}</Badge>
                                                </div>
                                            </div>
                                            <p className="text-sm text-muted-foreground mt-2 prose prose-sm dark:prose-invert max-w-none">{policy.content}</p>
                                            <p className="text-xs text-muted-foreground mt-4">Effective from: {format(new Date(policy.effectiveFrom), 'PPP')} | Version: {policy.version}</p>
                                        </div>
                                    ))}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                ) : (
                    <div className="flex h-64 items-center justify-center rounded-md border-2 border-dashed">
                        <div className="text-center text-muted-foreground">
                            <Library className="mx-auto h-12 w-12" />
                            <h3 className="mt-4 text-lg font-medium">No Policies Found</h3>
                            <p className="mt-1 text-sm">No policies matched your current filters.</p>
                        </div>
                    </div>
                )}
            </CardContent>
            </Card>
        </div>
        <div className="lg:col-span-1">
            <AiPolicyCopilot />
        </div>
    </div>
  );
}

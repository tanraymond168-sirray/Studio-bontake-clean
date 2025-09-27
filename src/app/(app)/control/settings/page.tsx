

"use client";
import * as React from "react";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Briefcase,
    Building2,
    ChevronRight,
    FileCheck,
    FilePlus,
    FileText,
    HandCoins,
    Landmark,
    Lock,
    Network,
    Receipt,
    Settings2,
    ShieldCheck,
    Users,
    Wallet,
    DollarSign,
    Calendar,
    Zap,
    AlarmClock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ChartOfAccountsContent } from "./_components/chart-of-accounts-content";
import { TaxSettingsContent } from "./_components/tax-settings-content";
import { ExportTemplatesContent } from "./_components/export-templates-content";
import { FormTemplatesContent } from "./_components/form-templates-content";
import { ApprovalPoliciesContent } from "./_components/approval-policies-content";
import { BillingContent } from "./_components/billing-content";
import { useModules } from "@/contexts/module-context";
import { RolesPermissionsContent } from "./_components/roles-permissions-content";
import { CurrencyContent } from "./_components/currency-content";
import { LeavePoliciesContent } from "./_components/leave-policies-content";
import { PayrollSettingsContent } from "./_components/payroll-settings-content";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { CompanyProfileContent } from "./_components/company-profile-content";
import { BankRulesContent } from "./_components/bank-rules-content";
import { DunningPolicyContent } from "./_components/dunning-policy-content";

const companyNav = [
  { name: "Company Profile", icon: Building2, id: "company-profile"},
  { name: "Billing & Subscription", icon: Briefcase, id: "billing" },
  { name: "Integrations", icon: Network, id: "integrations" },
  { name: "Chart of Accounts (Categories)", icon: Landmark, id: "coa" },
  { name: "Tax", icon: Receipt, id: "tax" },
  { name: "Currency", icon: DollarSign, id: "currency" },
  { name: "Bank Rules", icon: Zap, id: "bank-rules" },
  { name: "Form Templates", icon: FilePlus, id: "forms" },
  { name: "Export Templates", icon: FileText, id: "exports" },
  { name: "Approval Policies", icon: FileCheck, id: "approvals" },
  { name: "Dunning Policy", icon: AlarmClock, id: "dunning" },
  { name: "Leave Policies", icon: Calendar, id: "leave" },
  { name: "Payroll and Taxation", icon: HandCoins, id: "payroll" },
  { name: "Roles & Permissions", icon: ShieldCheck, id: "roles" },
];

const personalNav = [
  { name: "Profile", icon: Users, id: "profile" },
  { name: "Security", icon: Lock, id: "security" },
  { name: "Payout Details", icon: Building2, id: "payout" },
];

const XeroIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <circle cx="20" cy="20" r="20" fill="#EBF5FF"/>
        <path d="M26.216 12.8L21.056 20L26.216 27.2H23.512L19.648 21.8L15.784 27.2H13.08L18.24 20L13.08 12.8H15.784L19.648 18.2L23.512 12.8H26.216Z" fill="#1A82E3"/>
    </svg>
)

const QuickBooksIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <circle cx="20" cy="20" r="20" fill="#EAF7F0"/>
        <path fillRule="evenodd" clipRule="evenodd" d="M20 12.5C15.86 12.5 12.5 15.86 12.5 20C12.5 24.14 15.86 27.5 20 27.5C24.14 27.5 27.5 24.14 27.5 20C27.5 15.86 24.14 12.5 20 12.5ZM11 20C11 15.029 15.029 11 20 11C24.971 11 29 15.029 29 20C29 24.971 24.971 29 20 29C15.029 29 11 24.971 11 20Z" fill="#2CA056"/>
        <path d="M20.3391 19.5532C20.2031 19.2652 19.9811 19.0372 19.7051 18.9172L18.3971 18.3832C18.0191 18.2152 17.7611 17.8432 17.7611 17.4232C17.7611 16.8532 18.2291 16.3852 18.7991 16.3852H21.5771C21.8411 16.3852 22.0571 16.6012 22.0571 16.8652C22.0571 17.1292 21.8411 17.3452 21.5771 17.3452H18.9131C18.8471 17.3452 18.7931 17.3752 18.7631 17.4232C18.7451 17.4472 18.7601 17.4832 18.7991 17.4982L20.1071 18.0322C20.4851 18.1972 20.7431 18.5722 20.7431 18.9922C20.7431 19.5622 20.2751 20.0302 19.7051 20.0302H17.0951C16.8311 20.0302 16.6151 19.8142 16.6151 19.5502C16.6151 19.2862 16.8311 19.0702 17.0951 19.0702H19.5911C19.6841 19.0702 19.7411 19.0222 19.7561 18.9622C19.7651 18.9322 19.7471 18.9022 19.7051 18.8842L20.3391 19.5532Z" fill="#2CA056"/>
    </svg>
)

const SAPIcon = (props: React.SVGProps<SVGSVGElement>) => (
     <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <circle cx="20" cy="20" r="20" fill="#EBF5FF"/>
        <path d="M12 28V12H28V16H23C22.45 16 22 16.45 22 17V23C22 23.55 22.45 24 23 24H28V28H12Z" fill="#FDBA12"/>
        <path d="M22 17H16V20H22V17Z" fill="#007BFF"/>
    </svg>
)

const DynamicsIcon = (props: React.SVGProps<SVGSVGElement>) => (
     <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <path d="M12 12H28V28H12V12Z" fill="#0078D4"/>
        <path d="M12 12L20 20L12 28V12Z" fill="#005A9E"/>
    </svg>
)


const integrationsData = [
  { id: 'xero', name: 'Xero', description: 'Connect your Xero account to sync bills, payments, and invoices.', icon: XeroIcon, isConnected: true },
  { id: 'quickbooks', name: 'QuickBooks', description: 'Sync your accounting data with QuickBooks Online.', icon: QuickBooksIcon, isConnected: false },
  { id: 'sap', name: 'SAP', description: 'Integrate with SAP for enterprise-level financial management.', icon: SAPIcon, isConnected: false },
  { id: 'dynamics', name: 'MS Dynamics 365', description: 'Connect with Microsoft Dynamics for seamless data flow.', icon: DynamicsIcon, isConnected: false },
]

const IntegrationsContent = () => {
    const [connections, setConnections] = useState(integrationsData.reduce((acc, item) => ({...acc, [item.id]: item.isConnected}), {} as Record<string, boolean>));

    const handleToggle = (id: string, checked: boolean) => {
        setConnections(prev => ({...prev, [id]: checked}));
    }

    return (
        <div className="space-y-4">
            {integrationsData.map(item => (
                <Card key={item.id}>
                    <CardHeader className="flex flex-row items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                            <item.icon />
                            <div>
                                <CardTitle className="text-lg">{item.name}</CardTitle>
                                <CardDescription>{item.description}</CardDescription>
                            </div>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Label htmlFor={`switch-${item.id}`}>{connections[item.id] ? 'Active' : 'Inactive'}</Label>
                            <Switch id={`switch-${item.id}`} checked={connections[item.id]} onCheckedChange={(checked) => handleToggle(item.id, checked)} />
                        </div>
                    </CardHeader>
                </Card>
            ))}
        </div>
    )
}

const SettingsContent = ({ activeSetting }: { activeSetting: string | null }) => {
    const renderContent = () => {
        switch (activeSetting) {
            case 'company-profile':
                return <CompanyProfileContent />;
            case 'billing':
                return <BillingContent />;
            case 'integrations':
                return <IntegrationsContent />;
            case 'coa':
                return <ChartOfAccountsContent />;
            case 'tax':
                return <TaxSettingsContent />;
            case 'currency':
                return <CurrencyContent />;
            case 'bank-rules':
                return <BankRulesContent />;
            case 'exports':
                return <ExportTemplatesContent />;
            case 'forms':
                return <FormTemplatesContent />;
            case 'approvals':
                return <ApprovalPoliciesContent />;
            case 'dunning':
                return <DunningPolicyContent />;
            case 'leave':
                return <LeavePoliciesContent />;
            case 'payroll':
                return <PayrollSettingsContent />;
            case 'roles':
                return <RolesPermissionsContent />;
            default:
                const settingConfig = [...companyNav, ...personalNav].find(nav => nav.id === activeSetting);
                return (
                    <Card className="flex-1">
                        <CardHeader>
                            <CardTitle>{settingConfig?.name || 'Welcome to Settings'}</CardTitle>
                            <CardDescription>
                                {settingConfig 
                                    ? `Manage your ${settingConfig.name.toLowerCase()} settings.`
                                    : "Select a category from the left to get started."
                                }
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                             <div className="flex h-[400px] items-center justify-center rounded-md border-2 border-dashed">
                                <div className="text-center text-muted-foreground">
                                    <Settings2 className="mx-auto h-12 w-12" />
                                    <p className="mt-2">
                                        {settingConfig 
                                            ? `${settingConfig.name} settings will be displayed here.`
                                            : "Select a setting to configure."
                                        }
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                );
        }
    };
    
    return renderContent();
};

const PageContent = () => {
    const searchParams = useSearchParams();
    const tab = searchParams.get('tab');
    const [activeSetting, setActiveSetting] = useState<string | null>(null);

    useEffect(() => {
        setActiveSetting(tab || 'company-profile');
    }, [tab]);


  return (
    <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-4 lg:col-span-3">
                 <Accordion type="multiple" defaultValue={["company", "personal"]} className="w-full">
                    <AccordionItem value="company">
                        <AccordionTrigger className="font-semibold text-base px-2">Company Settings</AccordionTrigger>
                        <AccordionContent className="p-1 space-y-1">
                            {companyNav.map((item) => (
                                <Button 
                                    key={item.name} 
                                    variant="ghost" 
                                    className={cn(
                                        "w-full justify-start gap-2",
                                        activeSetting === item.id && "bg-muted font-semibold"
                                    )}
                                    onClick={() => setActiveSetting(item.id)}
                                >
                                    <item.icon className="h-4 w-4" />
                                    {item.name}
                                    <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
                                </Button>
                            ))}
                        </AccordionContent>
                    </AccordionItem>
                     <AccordionItem value="personal">
                        <AccordionTrigger className="font-semibold text-base px-2">Personal</AccordionTrigger>
                        <AccordionContent className="p-1 space-y-1">
                            {personalNav.map((item) => (
                               <Button 
                                    key={item.name} 
                                    variant="ghost" 
                                    className={cn(
                                        "w-full justify-start gap-2",
                                        activeSetting === item.id && "bg-muted font-semibold"
                                    )}
                                    onClick={() => setActiveSetting(item.id)}
                                >
                                    <item.icon className="h-4 w-4" />
                                    {item.name}
                                    <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
                                </Button>
                            ))}
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </div>
            <div className="md:col-span-8 lg:col-span-9">
                <SettingsContent activeSetting={activeSetting} />
            </div>
        </div>
    </div>
  );
}

export default function SettingsPage() {
    return (
        <React.Suspense fallback={<div>Loading...</div>}>
            <PageContent />
        </React.Suspense>
    );
}

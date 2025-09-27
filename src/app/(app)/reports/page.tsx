
"use client";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Star, BarChart3, Users, Receipt, Banknote, Download, FileText, ArrowUp, ArrowDown, GripVertical } from "lucide-react";
import { AiChatBox } from "../dashboard/_components/ai-chat-box";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";

type Report = {
  id: string;
  name: string;
  description: string;
  isFavorite: boolean;
};

type ReportCategory = {
  name: string;
  icon: React.ElementType;
  reports: Report[];
};

const initialReports: ReportCategory[] = [
  {
    name: "HR Management",
    icon: Users,
    reports: [
      { id: "hr-dist", name: "Employee Distribution", description: "Breakdown of employees by department, location, and role.", isFavorite: false },
      { id: "hr-salary", name: "Salary Analysis", description: "Analysis of salary ranges and averages across the company.", isFavorite: false },
      { id: "hr-attrition", name: "Attrition & Hiring", description: "Tracks employee turnover and hiring trends over time.", isFavorite: true },
      { id: "hr-leave", name: "Leave Balances", description: "Overview of accrued and used leave for all employees.", isFavorite: false },
      { id: "hr-ir8a", name: "Compliance (IR8A)", description: "Generate IR8A tax forms for employees.", isFavorite: false },
    ],
  },
  {
    name: "Expenses",
    icon: Receipt,
    reports: [
      { id: "exp-analysis", name: "Spending Analysis", description: "Analyze spending by category, vendor, or department.", isFavorite: true },
      { id: "exp-status", name: "Payment Status", description: "Track the status of all expense reimbursements and bill payments.", isFavorite: false },
      { id: "exp-compliance", name: "Compliance Reports", description: "Reports to ensure compliance with expense policies.", isFavorite: false },
      { id: "exp-csv", name: "Custom CSV Export", description: "Export raw transaction data to CSV.", isFavorite: false },
    ],
  },
  {
    name: "Accounting",
    icon: Banknote,
    reports: [
      { id: "acc-gl", name: "General Ledger", description: "View all financial transactions recorded in the system.", isFavorite: false },
      { id: "acc-pl", name: "Profit & Loss (P&L)", description: "Summarizes revenues, costs, and expenses during a period.", isFavorite: true },
      { id: "acc-bs", name: "Balance Sheet", description: "Shows the company's financial position at a specific time.", isFavorite: false },
      { id: "acc-cf", name: "Cash Flow Statement", description: "Tracks the movement of cash in and out of the company.", isFavorite: false },
      { id: "acc-aging", name: "Invoice Aging", description: "Report of unpaid customer invoices by date ranges.", isFavorite: false },
    ],
  },
];

const allExpenseColumns = [
    { id: 'id', name: 'ID'},
    { id: 'submissionDate', name: 'Submission Date' },
    { id: 'requestor', name: 'Requestor' },
    { id: 'merchant', name: 'Merchant / Vendor' },
    { id: 'amount', name: 'Amount' },
    { id: 'currency', name: 'Currency' },
    { id: 'convertedAmount', name: 'Converted Amount'},
    { id: 'category', name: 'Category' },
    { id: 'budget', name: 'Budget' },
    { id: 'status', name: 'Status' },
    { id: 'description', name: 'Description / Notes' },
    { id: 'type', name: 'Transaction Type' },
    { id: 'invoiceNumber', name: 'Invoice Number' },
    { id: 'dueDate', name: 'Due Date' },
    { id: 'poNumber', name: 'PO Number' },
    { id: 'tax', name: 'Tax' },
    { id: 'projectCode', name: 'Project Code (custom)' },
    { id: 'department', name: 'Department (custom)' },
    { id: 'authorizedBy', name: 'Authorized By (custom)' },
];

const allAccountingColumns = [
    { id: 'date', name: 'Date' },
    { id: 'transactionType', name: 'Transaction Type' },
    { id: 'reference', name: 'Reference' },
    { id: 'account', name: 'Account' },
    { id: 'debit', name: 'Debit' },
    { id: 'credit', name: 'Credit' },
    { id: 'customer', name: 'Customer' },
    { id: 'vendor', name: 'Vendor' },
    { id: 'dueDate', name: 'Due Date' },
    { id: 'status', name: 'Status' },
];

const allHrColumns = [
    { id: 'employeeId', name: 'Employee ID' },
    { id: 'name', name: 'Full Name' },
    { id: 'email', name: 'Email Address' },
    { id: 'jobTitle', name: 'Job Title' },
    { id: 'department', name: 'Department' },
    { id: 'startDate', name: 'Start Date' },
    { id: 'salary', name: 'Salary (Annual)' },
    { id: 'reportingLine', name: 'Reporting Line' },
    { id: 'status', name: 'Employment Status' },
];


const mockExpenseData = [
    { id: 'REIM-001', submissionDate: '2024-07-29', requestor: 'Alice', merchant: 'AWS', amount: 250.00, currency: 'USD', convertedAmount: 250.00, category: 'Software', budget: 'Eng-Infra', status: 'Paid', description: 'Monthly server costs', type: 'Bill', projectCode: 'Q3-Internal', department: 'Engineering', authorizedBy: 'Diana Prince' },
    { id: 'REIM-002', submissionDate: '2024-07-28', requestor: 'Bob', merchant: 'Marriott', amount: 450.75, currency: 'USD', convertedAmount: 450.75, category: 'Travel', budget: 'Sales T&E', status: 'Paid', description: 'Client visit to NYC', type: 'Reimbursement', projectCode: 'Sales-Trip-01', department: 'Sales', authorizedBy: 'Alice Wonderland' },
    { id: 'REIM-003', submissionDate: '2024-07-27', requestor: 'Charlie', merchant: 'Staples', amount: 95.50, currency: 'USD', convertedAmount: 95.50, category: 'Office Supplies', budget: 'Main Team', status: 'Approved', description: 'New keyboards and mice', type: 'Corporate Card', projectCode: 'Office-Refresh', department: 'Operations', authorizedBy: 'Bob Builder' },
];

const mockAccountingData = [
    { date: '2024-07-29', transactionType: 'Bill', reference: 'INV-123', account: '6200 - Software', debit: 250.00, credit: 0, vendor: 'AWS', status: 'Paid' },
    { date: '2024-07-29', transactionType: 'Payment', reference: 'PMT-456', account: '1010 - Cash', debit: 0, credit: 250.00, vendor: 'AWS', status: 'Paid' },
    { date: '2024-07-28', transactionType: 'Invoice', reference: 'INV-004', account: '4000 - Sales Revenue', debit: 0, credit: 800.00, customer: 'Data Systems', status: 'Sent' },
];

const mockHrData = [
    { employeeId: 'EMP-001', name: 'Alice Wonderland', email: 'alice@example.com', jobTitle: 'Head of Engineering', department: 'Engineering', startDate: '2022-08-15', salary: 150000, reportingLine: 'Diana Prince', status: 'Active' },
    { employeeId: 'EMP-002', name: 'Bob Builder', email: 'bob@example.com', jobTitle: 'Software Engineer', department: 'Engineering', startDate: '2023-09-01', salary: 110000, reportingLine: 'Alice Wonderland', status: 'Active' },
    { employeeId: 'EMP-003', name: 'Charlie Chaplin', email: 'charlie@example.com', jobTitle: 'QA Engineer', department: 'Engineering', startDate: '2023-10-20', salary: 95000, reportingLine: 'Alice Wonderland', status: 'On Leave' },
]

const dataConfig = {
    expenses: { fields: allExpenseColumns, data: mockExpenseData, name: 'All Expenses' },
    reimbursements: { fields: allExpenseColumns, data: mockExpenseData.filter(d => d.type === 'Reimbursement'), name: 'Reimbursements' },
    bills: { fields: allExpenseColumns, data: mockExpenseData.filter(d => d.type === 'Bill'), name: 'Bill Payments' },
    cards: { fields: allExpenseColumns, data: mockExpenseData.filter(d => d.type === 'Corporate Card'), name: 'Corporate Card' },
    accounting: { fields: allAccountingColumns, data: mockAccountingData, name: 'General Ledger' },
    hr: { fields: allHrColumns, data: mockHrData, name: 'Employee Data' },
}

type DataSource = keyof typeof dataConfig;


const ReportRow = ({ label, value, isSub = false, isBold = false }: { label: string, value: string | number, isSub?: boolean, isBold?: boolean }) => (
    <TableRow className={isBold ? "font-bold" : ""}>
        <TableCell className={isSub ? "pl-8" : ""}>{label}</TableCell>
        <TableCell className="text-right font-mono">{typeof value === 'number' ? `$${value.toLocaleString()}` : value}</TableCell>
    </TableRow>
)

const SampleReport = ({ report }: { report: Report | null }) => {
    if (!report) {
        return (
            <div className="flex h-full items-center justify-center text-center text-muted-foreground">
                <div>
                    <BarChart3 className="mx-auto h-12 w-12" />
                    <h3 className="mt-4 text-lg font-medium">Select a report to view a preview</h3>
                    <p className="mt-1 text-sm">Or, use the AI to build a custom report.</p>
                </div>
            </div>
        )
    }

    if (report.id === 'acc-pl') {
        const revenue = 150000;
        const cogs = 45000;
        const grossProfit = revenue - cogs;
        const salaries = 60000;
        const marketing = 15000;
        const other = 10000;
        const totalExpenses = salaries + marketing + other;
        const netIncome = grossProfit - totalExpenses;
        
        return (
            <div className="p-2">
                <h2 className="text-xl font-bold mb-1">{report.name}</h2>
                <p className="text-sm text-muted-foreground mb-4">For the period ending July 31, 2024</p>
                <Table>
                    <TableBody>
                        <ReportRow label="Revenue" value={revenue} />
                        <ReportRow label="Cost of Goods Sold (COGS)" value={cogs} />
                        <ReportRow label="Gross Profit" value={grossProfit} isBold />
                        <TableRow><TableCell colSpan={2} className="pt-6 font-semibold text-muted-foreground">Operating Expenses</TableCell></TableRow>
                        <ReportRow label="Salaries & Wages" value={salaries} isSub />
                        <ReportRow label="Marketing & Advertising" value={marketing} isSub />
                        <ReportRow label="Other Operating Expenses" value={other} isSub />
                        <ReportRow label="Total Operating Expenses" value={totalExpenses} isBold />
                        <TableRow><TableCell colSpan={2}><Separator /></TableCell></TableRow>
                        <ReportRow label="Net Income" value={netIncome} isBold />
                    </TableBody>
                </Table>
            </div>
        );
    }
    
     if (report.id === 'acc-bs') {
        return (
            <div className="p-2">
                <h2 className="text-xl font-bold mb-1">{report.name}</h2>
                <p className="text-sm text-muted-foreground mb-4">As of July 31, 2024</p>
                <Table>
                    <TableBody>
                         <TableRow><TableCell colSpan={2} className="font-semibold text-muted-foreground">ASSETS</TableCell></TableRow>
                         <ReportRow label="Current Assets" value="" />
                         <ReportRow label="Cash" value={250000} isSub />
                         <ReportRow label="Accounts Receivable" value={75000} isSub />
                         <ReportRow label="Total Current Assets" value={325000} isBold />
                         <ReportRow label="Non-Current Assets" value="" />
                         <ReportRow label="Property & Equipment" value={120000} isSub />
                         <ReportRow label="Total Non-Current Assets" value={120000} isBold />
                         <ReportRow label="TOTAL ASSETS" value={445000} isBold />

                        <TableRow><TableCell colSpan={2} className="pt-6 font-semibold text-muted-foreground">LIABILITIES & EQUITY</TableCell></TableRow>
                        <ReportRow label="Current Liabilities" value="" />
                        <ReportRow label="Accounts Payable" value={45000} isSub />
                        <ReportRow label="Salaries Payable" value={60000} isSub />
                        <ReportRow label="Total Current Liabilities" value={105000} isBold />
                        <ReportRow label="Equity" value="" />
                        <ReportRow label="Retained Earnings" value={340000} isSub />
                        <ReportRow label="Total Equity" value={340000} isBold />
                        <ReportRow label="TOTAL LIABILITIES & EQUITY" value={445000} isBold />
                    </TableBody>
                </Table>
            </div>
        );
    }

    // Fallback for other reports
    return (
        <div className="p-2">
            <h2 className="text-xl font-bold mb-1">{report.name}</h2>
            <p className="text-sm text-muted-foreground mb-4">{report.description}</p>
             <div className="flex h-64 items-center justify-center rounded-md border-2 border-dashed">
                <p className="text-muted-foreground">Report preview for "{report.name}"</p>
            </div>
        </div>
    )
}

const CustomReportBuilder = () => {
    const { toast } = useToast();
    const [dataSource, setDataSource] = useState<DataSource>('expenses');
    const [selectedColumns, setSelectedColumns] = useState<string[]>(['submissionDate', 'requestor', 'merchant', 'amount', 'status']);
    
    const currentFields = dataConfig[dataSource].fields;
    const currentData = dataConfig[dataSource].data;

    const handleDataSourceChange = (value: string) => {
        setDataSource(value as DataSource);
        // Reset selected columns when changing data source
        const defaultColumns = dataConfig[value as DataSource].fields.slice(0,5).map(f => f.id);
        setSelectedColumns(defaultColumns);
    }
    
    const handleColumnToggle = (columnId: string, checked: boolean) => {
        if (checked) {
            setSelectedColumns(prev => [...prev, columnId]);
        } else {
            setSelectedColumns(prev => prev.filter(id => id !== columnId));
        }
    };
    
    const moveColumn = (fieldId: string, direction: 'up' | 'down') => {
        const index = selectedColumns.indexOf(fieldId);
        if (index === -1) return;

        const newIndex = direction === 'up' ? index - 1 : index + 1;
        if (newIndex < 0 || newIndex >= selectedColumns.length) return;
        
        const newColumns = [...selectedColumns];
        const [movedItem] = newColumns.splice(index, 1);
        newColumns.splice(newIndex, 0, movedItem);

        setSelectedColumns(newColumns);
    };

    const orderedSelectedColumns = selectedColumns.map(id => currentFields.find(col => col.id === id)).filter(Boolean) as (typeof allExpenseColumns[0])[];

    const handleDownloadCsv = () => {
        if (orderedSelectedColumns.length === 0 || currentData.length === 0) {
            toast({
                title: "Cannot Download",
                description: "Please select columns and ensure there is data to export.",
                variant: "destructive",
            });
            return;
        }

        const headers = orderedSelectedColumns.map(col => col.name);
        const rows = currentData.map(row => 
            orderedSelectedColumns.map(col => {
                const value = (row as any)[col.id];
                if (typeof value === 'string' && value.includes(',')) {
                    return `"${value}"`; // Quote values with commas
                }
                return value;
            }).join(',')
        );

        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'custom_report.csv');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };


    return (
        <Card>
            <CardHeader>
                <CardTitle>Create Custom Report</CardTitle>
                <CardDescription>Select columns and arrange them to build a custom data table from any module.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="data-source">Data Source</Label>
                    <Select value={dataSource} onValueChange={handleDataSourceChange}>
                        <SelectTrigger id="data-source" className="w-full md:w-1/3">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                                <SelectLabel>Expenses</SelectLabel>
                                <SelectItem value="expenses">All Expenses</SelectItem>
                                <SelectItem value="reimbursements">Reimbursements</SelectItem>
                                <SelectItem value="bills">Bill Payments</SelectItem>
                                <SelectItem value="cards">Corporate Card</SelectItem>
                            </SelectGroup>
                             <SelectGroup>
                                <SelectLabel>Accounting</SelectLabel>
                                <SelectItem value="accounting">General Ledger</SelectItem>
                            </SelectGroup>
                             <SelectGroup>
                                <SelectLabel>HR Management</SelectLabel>
                                <SelectItem value="hr">Employee Data</SelectItem>
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                        <h4 className="font-medium mb-2">Step 1: Select Fields</h4>
                        <div className="space-y-2 h-64 overflow-y-auto pr-4 border rounded-md p-4">
                             {currentFields.map(col => (
                                <div key={col.id} className="flex items-center space-x-2">
                                    <Checkbox 
                                        id={`col-${col.id}`} 
                                        checked={selectedColumns.includes(col.id)}
                                        onCheckedChange={(checked) => handleColumnToggle(col.id, !!checked)}
                                    />
                                    <Label htmlFor={`col-${col.id}`} className="font-normal">{col.name}</Label>
                                </div>
                             ))}
                        </div>
                    </div>
                     <div>
                         <h4 className="font-medium mb-2">Step 2: Arrange Fields</h4>
                         <div className="space-y-2 rounded-md border p-4 bg-muted/50 h-64 overflow-y-auto">
                             {orderedSelectedColumns.map((col, index) => (
                                <div key={col.id} className="flex items-center justify-between p-2 rounded bg-background border">
                                    <div className="flex items-center gap-2">
                                        <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                                        <Label>{col.name}</Label>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => moveColumn(col.id, 'up')} disabled={index === 0}>
                                            <ArrowUp className="h-4 w-4"/>
                                        </Button>
                                         <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => moveColumn(col.id, 'down')} disabled={index === orderedSelectedColumns.length - 1}>
                                            <ArrowDown className="h-4 w-4"/>
                                        </Button>
                                    </div>
                                </div>
                             ))}
                             {orderedSelectedColumns.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Select fields to add them here.</p>}
                         </div>
                    </div>
                </div>

                {orderedSelectedColumns.length > 0 && currentData.length > 0 && (
                    <div className="pt-4">
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="text-lg font-semibold">Report Preview</h3>
                            <Button variant="outline" size="sm" onClick={handleDownloadCsv}><Download className="mr-2 h-4 w-4"/> Download CSV</Button>
                        </div>
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        {orderedSelectedColumns.map(col => <TableHead key={col.id}>{col.name}</TableHead>)}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {currentData.map((row, rowIndex) => (
                                        <TableRow key={rowIndex}>
                                            {orderedSelectedColumns.map(col => (
                                                <TableCell key={col.id}>{(row as any)[col.id] || 'N/A'}</TableCell>
                                            ))}
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                )}
                 {orderedSelectedColumns.length > 0 && currentData.length === 0 && (
                    <div className="pt-4 text-center text-muted-foreground">
                        No data available for the selected source.
                    </div>
                 )}
            </CardContent>
        </Card>
    )
}


export default function ReportsPage() {
  const [reportCategories, setReportCategories] = useState<ReportCategory[]>(initialReports);
  const [showDescriptions, setShowDescriptions] = useState(true);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  const favorites = reportCategories.flatMap(cat => cat.reports.filter(r => r.isFavorite));

  const toggleFavorite = (reportId: string) => {
    const newCategories = reportCategories.map(category => ({
      ...category,
      reports: category.reports.map(report =>
        report.id === reportId ? { ...report, isFavorite: !report.isFavorite } : report
      ),
    }));
    setReportCategories(newCategories);
  };
  
  const handleExport = () => {
    if (!selectedReport) return;

    let data: (string | number)[][] = [];
    let headers: string[] = [];

    if (selectedReport.id === 'acc-pl') {
      headers = ["Category", "Amount"];
      data = [
        ["Revenue", 150000],
        ["Cost of Goods Sold (COGS)", -45000],
        ["Gross Profit", 105000],
        ["Salaries & Wages", -60000],
        ["Marketing & Advertising", -15000],
        ["Other Operating Expenses", -10000],
        ["Net Income", 20000],
      ];
    } else {
        // Fallback for other reports
        headers = ["Info"];
        data = [[`Data for ${selectedReport.name}`]];
    }

    const csvContent = [
      headers.join(','),
      ...data.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${selectedReport.name.replace(/ /g, '_')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
       <div>
        <h1 className="text-2xl font-bold tracking-tight">Reports & Analysis</h1>
        <p className="text-muted-foreground">
          Access financial, operational, and compliance reports in one place.
        </p>
      </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 h-full">
        <div className="md:col-span-4 lg:col-span-3 h-full flex flex-col gap-4">
            <Card className="flex-1 flex flex-col">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">Reports Library</CardTitle>
                        <div className="flex items-center space-x-2">
                            <Label htmlFor="show-descriptions" className="text-xs">Descriptions</Label>
                            <Switch id="show-descriptions" checked={showDescriptions} onCheckedChange={setShowDescriptions} />
                        </div>
                    </div>
                </CardHeader>
            <CardContent className="flex-1 overflow-y-auto">
                <Accordion type="multiple" defaultValue={["favorites", ...reportCategories.map(c => c.name)]} className="w-full">
                    <AccordionItem value="favorites">
                        <AccordionTrigger>
                            <div className="flex items-center gap-2">
                                <Star className="h-4 w-4 text-yellow-400" />
                                <span className="font-semibold">Favorites</span>
                            </div>
                        </AccordionTrigger>
                        <AccordionContent>
                            {favorites.length > 0 ? (
                                favorites.map(report => (
                                    <div key={report.id} className="group flex items-center justify-between p-2 rounded-md hover:bg-muted">
                                        <button className="flex-1 text-left" onClick={() => setSelectedReport(report)}>
                                            <p className="text-sm font-medium">{report.name}</p>
                                            {showDescriptions && <p className="text-xs text-muted-foreground">{report.description}</p>}
                                        </button>
                                        <button onClick={() => toggleFavorite(report.id)}>
                                            <Star className={`h-4 w-4 ${report.isFavorite ? "text-yellow-400 fill-yellow-400" : "text-muted-foreground"} group-hover:text-yellow-400`} />
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <p className="p-2 text-xs text-muted-foreground">Star a report to see it here.</p>
                            )}
                        
                        </AccordionContent>
                    </AccordionItem>
                {reportCategories.map(category => (
                    <AccordionItem value={category.name} key={category.name}>
                    <AccordionTrigger>
                        <div className="flex items-center gap-2">
                            <category.icon className="h-4 w-4" />
                            <span className="font-semibold">{category.name}</span>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent>
                        {category.reports.map(report => (
                        <div key={report.id} className="group flex items-center justify-between p-2 rounded-md hover:bg-muted">
                            <button className="flex-1 text-left" onClick={() => setSelectedReport(report)}>
                                <p className="text-sm font-medium">{report.name}</p>
                                {showDescriptions && <p className="text-xs text-muted-foreground">{report.description}</p>}
                            </button>
                            <button onClick={() => toggleFavorite(report.id)}>
                                <Star className={`h-4 w-4 ${report.isFavorite ? "text-yellow-400 fill-yellow-400" : "text-muted-foreground"} group-hover:text-yellow-400`} />
                            </button>
                        </div>
                        ))}
                    </AccordionContent>
                    </AccordionItem>
                ))}
                </Accordion>
            </CardContent>
            </Card>
        </div>

        <div className="md:col-span-8 lg:col-span-9 h-full flex flex-col">
            <Card className="flex-1 flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                <CardTitle>Report Preview</CardTitle>
                <CardDescription>Select a report to see a sample or build a custom one with AI.</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" disabled={!selectedReport} onClick={handleExport}>
                        <Download className="mr-2 h-4 w-4" />
                        Export
                    </Button>
                    <Sheet>
                        <SheetTrigger asChild>
                            <Button>Ask AI to Build</Button>
                        </SheetTrigger>
                        <SheetContent className="w-full sm:max-w-2xl p-0">
                             <SheetHeader className="sr-only">
                                <SheetTitle>AI Assistant</SheetTitle>
                                <SheetDescription>
                                    Ask the AI assistant to build a custom report.
                                </SheetDescription>
                            </SheetHeader>
                            <AiChatBox isSheet={true} />
                        </SheetContent>
                    </Sheet>
                </div>
            </CardHeader>
            <CardContent className="flex-1">
                <div className="h-full w-full rounded-md border-2 border-dashed">
                    <SampleReport report={selectedReport} />
                </div>
            </CardContent>
            </Card>
        </div>
        </div>
        <div className="mt-6">
            <CustomReportBuilder />
        </div>
    </div>
  );
}

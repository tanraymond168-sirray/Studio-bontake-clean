

"use client"

import * as React from "react";
import { notFound, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getUsers, User } from "@/services/users";
import { addAuditLog } from "@/services/audit";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Edit, Save, PlusCircle, CalendarIcon, Check, X, Printer, Upload, Bot, Loader2, FileText, FileSignature } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { PayslipDialog, type Payslip } from "./_components/payslip-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { getOnboardingChecklistForEmployee, OnboardingTask as OnboardingTaskType, completeOnboardingTask } from "@/services/onboarding";
import { prefillOnboardingForm } from "@/ai/flows/pre-fill-onboarding-form";
import { DateRange } from "react-day-picker";
import { generateHrLetter } from "@/ai/flows/hr-letter-writer-flow";

const mockResumeText = `
Jane Doe
(123) 456-7890 | jane.doe@email.com | linkedin.com/in/janedoe

Summary
Experienced product manager with a track record of launching successful B2B SaaS products.

Experience
Product Manager, Tech Solutions Inc. (2020-Present)
- Led product strategy for a new analytics platform.

Associate Product Manager, Innovate Corp. (2018-2020)
- Worked on the core expense management product.

Education
National University of Singapore
B.Sc. in Computer Science
`;


const OnboardingTaskDialog = ({
    task,
    isOpen,
    onOpenChange,
    onComplete
}: {
    task: OnboardingTaskType,
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onComplete: () => void;
}) => {
    const { toast } = useToast();
    const [isPrefilling, setIsPrefilling] = React.useState(false);

    // Mock form state
    const [fullName, setFullName] = React.useState('');
    const [email, setEmail] = React.useState('');
    const [mobile, setMobile] = React.useState('');
    
    const handlePrefill = async () => {
        setIsPrefilling(true);
        try {
            const result = await prefillOnboardingForm({
                resumeText: mockResumeText,
                formSchema: {
                    fullName: "The employee's full name.",
                    emailAddress: "The employee's primary email address.",
                    mobileNumber: "The employee's mobile phone number.",
                },
                companyId: "C-001" // This would come from context
            });
            setFullName(result.fullName);
            setEmail(result.emailAddress);
            setMobile(result.mobileNumber);
            toast({ title: 'AI Prefill Complete', description: 'The form has been populated with data from the resume.'});
        } catch (error) {
            console.error(error);
            toast({ title: 'AI Error', description: 'Failed to pre-fill form.', variant: 'destructive'});
        } finally {
            setIsPrefilling(false);
        }
    }

    if (!task) return null;
    
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{task.title}</DialogTitle>
                    <DialogDescription>{task.description}</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="flex justify-end">
                         <Button variant="outline" size="sm" onClick={handlePrefill} disabled={isPrefilling}>
                            {isPrefilling ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Bot className="mr-2 h-4 w-4"/>}
                            AI Prefill from Resume
                        </Button>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="dialog-fullName">Full Name</Label>
                        <Input id="dialog-fullName" value={fullName} onChange={e => setFullName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="dialog-email">Email</Label>
                        <Input id="dialog-email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="dialog-mobile">Mobile Number</Label>
                        <Input id="dialog-mobile" value={mobile} onChange={e => setMobile(e.target.value)} />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={() => { onComplete(); onOpenChange(false); }}>Mark as Complete</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}


const OnboardingTask = ({ task, onUpdate }: { task: OnboardingTaskType; onUpdate: () => void; }) => {
    const { toast } = useToast();
    const [isDialogOpen, setIsDialogOpen] = React.useState(false);

    const handleComplete = async () => {
        await completeOnboardingTask(task.id);
        await addAuditLog({
            user: "admin@example.com",
            action: 'HR_ONBOARDING_TASK_COMPLETED',
            entityType: 'OnboardingTask',
            entityId: task.id,
            details: `Completed onboarding task: "${task.title}"`
        });
        toast({ title: "Task Completed", description: `"${task.title}" has been marked as complete.` });
        onUpdate(); // Re-fetch data to update UI
    }

    const renderAction = () => {
        if (task.stepType === 'form') {
            return (
                <Button variant="outline" size="sm" onClick={() => setIsDialogOpen(true)}>
                    Complete Form
                </Button>
            );
        }
        if (task.stepType === 'document') {
             return (
                <Button variant="outline" size="sm" asChild>
                    <a href={task.stepLink} target="_blank" rel="noopener noreferrer">View Document</a>
                </Button>
            );
        }
        return null;
    }
    
    return (
        <>
            {task.stepType === 'form' && (
                <OnboardingTaskDialog
                    task={task}
                    isOpen={isDialogOpen}
                    onOpenChange={setIsDialogOpen}
                    onComplete={handleComplete}
                />
            )}
            <div className="flex items-start gap-4">
                <Checkbox 
                    className="mt-1 rounded-full w-5 h-5" 
                    checked={task.isCompleted} 
                    onCheckedChange={(checked) => {
                        if (checked && task.stepType !== 'form') {
                            handleComplete();
                        }
                    }}
                    disabled={task.isCompleted || task.stepType === 'form'}
                />
                <div className="flex-1">
                    <p className="font-medium">{task.title}</p>
                    <p className="text-sm text-muted-foreground">{task.description}</p>
                </div>
                 {renderAction()}
            </div>
        </>
    );
};

const ProfileForm = ({ employee }: { employee: User }) => {
    const { toast } = useToast();
    const [isEditing, setIsEditing] = React.useState(false);

    const handleToggleEdit = async (e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        if (isEditing) {
            await addAuditLog({
                user: "admin@example.com",
                action: "UPDATE",
                entityType: "Employee Profile",
                entityId: employee.id,
                details: `Updated profile details for ${employee.name}`,
            });
            toast({
                title: "Profile Saved",
                description: "The employee's profile information has been updated.",
            });
        }
        setIsEditing(!isEditing);
    }
    
    return (
        <form>
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                            <div>
                            <CardTitle>Profile Information</CardTitle>
                            <CardDescription>Personal, employment, and bank details for this employee.</CardDescription>
                        </div>
                        <Button variant="outline" onClick={handleToggleEdit}>
                            {isEditing ? <Save className="mr-2 h-4 w-4"/> : <Edit className="mr-2 h-4 w-4"/>}
                            {isEditing ? 'Save Profile' : 'Edit Profile'}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-8">
                    <div>
                            <h3 className="text-lg font-medium mb-4">Personal Details</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="fullName">Full Name</Label>
                                <Input id="fullName" defaultValue={employee.name} disabled={!isEditing} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="email">Email Address</Label>
                                <Input id="email" defaultValue={employee.email} disabled={!isEditing} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="mobile">Mobile Number</Label>
                                <Input id="mobile" defaultValue={employee.mobile} disabled={!isEditing} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="nric">NRIC/ID</Label>
                                <Input id="nric" defaultValue={`S****${employee.id.slice(-4)}A`} disabled={!isEditing} />
                            </div>
                        </div>
                    </div>
                        <div>
                            <h3 className="text-lg font-medium mb-4">Employment Details</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                             <div className="space-y-2">
                                <Label htmlFor="jobTitle">Job Title</Label>
                                <Input id="jobTitle" defaultValue={employee.role} disabled={!isEditing} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="department">Department</Label>
                                <Input id="department" defaultValue={employee.department || "N/A"} disabled={!isEditing} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="startDate">Start Date</Label>
                                <Input id="startDate" defaultValue={format(new Date(), "PPP")} disabled={!isEditing} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="employmentType">Employment Type</Label>
                                <Select defaultValue="full-time" disabled={!isEditing}>
                                    <SelectTrigger><SelectValue/></SelectTrigger>
                                    <SelectContent><SelectItem value="full-time">Full-time</SelectItem><SelectItem value="part-time">Part-time</SelectItem></SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="salary">Salary (Annual)</Label>
                                <Input id="salary" defaultValue="$120,000" disabled={!isEditing} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="location">Location</Label>
                                <Input id="location" defaultValue="Singapore" disabled={!isEditing} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="reportingLine">Direct Reporting Line</Label>
                                <Input id="reportingLine" defaultValue={employee.reportingLine} disabled={!isEditing} />
                            </div>
                        </div>
                    </div>
                    <div>
                            <h3 className="text-lg font-medium mb-4">Bank Details</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="bankName">Bank Name</Label>
                                <Input id="bankName" defaultValue="DBS Bank" disabled={!isEditing} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="accountNumber">Account Number</Label>
                                <Input id="accountNumber" defaultValue="**** **** **** 1234" disabled={!isEditing} />
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </form>
    );
}

const PlanSection = ({ title, goals }: { title: string, goals: string[] }) => (
    <Card>
        <CardHeader>
            <CardTitle className="text-base">{title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            {goals.map((goal, index) => (
                <div key={index} className="flex items-start gap-3">
                    <Checkbox id={`goal-${title}-${index}`} className="mt-1" />
                    <Label htmlFor={`goal-${title}-${index}`} className="font-normal">{goal}</Label>
                </div>
            ))}
        </CardContent>
    </Card>
);

const PlanTabContent = ({ employee }: { employee: User | null }) => {
    const { toast } = useToast();
    const handleSaveNotes = async () => {
        await addAuditLog({
            user: "admin@example.com",
            action: "UPDATE",
            entityType: "Employee Plan",
            entityId: employee?.id || 'N/A',
            details: `Saved manager's notes for ${employee?.name}'s 30-60-90 plan.`,
        });
        toast({
            title: "Notes Saved",
            description: "Manager's notes have been saved.",
        });
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2 space-y-6">
                <PlanSection 
                    title="First 30 Days: Learning & Immersion"
                    goals={[
                        "Complete all HR onboarding and IT setup.",
                        "Meet with key team members and stakeholders.",
                        "Understand the company's product, vision, and values.",
                        "Review all relevant project documentation.",
                    ]}
                />
                <PlanSection 
                    title="First 60 Days: Contribution & Collaboration"
                    goals={[
                        "Take ownership of a small, well-defined project.",
                        "Contribute to team meetings and brainstorming sessions.",
                        "Identify an area for process improvement.",
                        "Complete first draft of performance goals.",
                    ]}
                />
                 <PlanSection 
                    title="First 90 Days: Ownership & Impact"
                    goals={[
                        "Deliver first significant project or feature.",
                        "Demonstrate a clear understanding of the team's roadmap and your role in it.",
                        "Establish strong working relationships across departments.",
                        "Finalize and get approval for Q2 performance goals.",
                    ]}
                />
                 <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Custom Plan (After 90 Days)</CardTitle>
                        <CardDescription>Add ongoing goals and development plans.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex gap-2">
                            <Input placeholder="Enter a new goal..." />
                            <Button><PlusCircle className="mr-2 h-4 w-4"/> Add Goal</Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
            <div className="lg:col-span-1 sticky top-6">
                 <Card>
                    <CardHeader>
                        <CardTitle>Manager's Notes</CardTitle>
                        <CardDescription>Your manager can add comments and feedback here.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Textarea placeholder="Type your notes here..." rows={8} />
                        <Button className="w-full" onClick={handleSaveNotes}>Save Notes</Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
};

const LeaveTabContent = () => {
    const [dateRange, setDateRange] = React.useState<DateRange | undefined>();

    const leaveBalances = [
        { type: "Annual Leave", taken: 5, balance: 15 },
        { type: "Sick Leave", taken: 2, balance: 8 },
        { type: "Childcare Leave", taken: 1, balance: 5 },
        { type: "Unpaid Leave", taken: 1, balance: "N/A" },
        { type: "Maternity Leave", taken: 0, balance: 90 },
        { type: "Paternity Leave", taken: 0, balance: 14 },
    ];

    const myHistory = [
        { id: "L-001", type: "Annual Leave", startDate: "2024-06-10", endDate: "2024-06-12", status: "Approved" },
        { id: "L-002", type: "Sick Leave", startDate: "2024-07-01", endDate: "2024-07-01", status: "Approved" },
        { id: "L-003", type: "Annual Leave", startDate: "2024-08-15", endDate: "2024-08-20", status: "Pending" },
    ];
    
    const getStatusBadgeClass = (status: string) => {
        switch (status) {
            case 'Approved': return 'bg-green-500/20 text-green-700';
            case 'Pending': return 'bg-yellow-500/20 text-yellow-700';
            case 'Rejected': return 'bg-red-500/20 text-red-700';
            default: return 'bg-gray-500/20 text-gray-700';
        }
    };


    return (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="md:col-span-3">
                 <Tabs defaultValue="submit-request">
                    <TabsList>
                        <TabsTrigger value="submit-request">Submit Request</TabsTrigger>
                        <TabsTrigger value="my-history">My History</TabsTrigger>
                    </TabsList>
                    <TabsContent value="submit-request" className="pt-4">
                        <Card>
                            <CardHeader><CardTitle>New Leave Request</CardTitle></CardHeader>
                            <CardContent className="space-y-4">
                                 <div className="space-y-2">
                                    <Label htmlFor="leave-type">Leave Type</Label>
                                     <Select>
                                        <SelectTrigger id="leave-type"><SelectValue placeholder="Select leave type" /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="annual">Annual Leave</SelectItem>
                                            <SelectItem value="sick">Sick Leave</SelectItem>
                                            <SelectItem value="childcare">Childcare Leave</SelectItem>
                                            <SelectItem value="maternity">Maternity Leave</SelectItem>
                                            <SelectItem value="paternity">Paternity Leave</SelectItem>
                                            <SelectItem value="compassionate">Compassionate Leave</SelectItem>
                                            <SelectItem value="hospitalization">Hospitalization Leave</SelectItem>
                                            <SelectItem value="unpaid">Unpaid Leave</SelectItem>
                                        </SelectContent>
                                    </Select>
                                 </div>
                                <div className="grid grid-cols-2 gap-4">
                                     <div className="space-y-2">
                                        <Label htmlFor="start-date">Start Date</Label>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button id="start-date" variant="outline" className={cn("w-full justify-start text-left font-normal", !dateRange?.from && "text-muted-foreground")}>
                                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                                    {dateRange?.from ? format(dateRange.from, "PPP") : <span>Pick a date</span>}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateRange?.from} onSelect={(d) => setDateRange(prev => ({...prev, from: d}))} initialFocus /></PopoverContent>
                                        </Popover>
                                    </div>
                                     <div className="space-y-2">
                                        <Label htmlFor="end-date">End Date</Label>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button id="end-date" variant="outline" className={cn("w-full justify-start text-left font-normal", !dateRange?.to && "text-muted-foreground")}>
                                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                                    {dateRange?.to ? format(dateRange.to, "PPP") : <span>Pick a date</span>}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0"><Calendar mode="range" selected={dateRange} onSelect={setDateRange} /></PopoverContent>
                                        </Popover>
                                    </div>
                                </div>
                                <Button className="w-full">Submit Request</Button>
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="my-history" className="pt-4">
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader><TableRow><TableHead>Type</TableHead><TableHead>Start Date</TableHead><TableHead>End Date</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {myHistory.map(req => (
                                        <TableRow key={req.id}>
                                            <TableCell>{req.type}</TableCell>
                                            <TableCell>{req.startDate}</TableCell>
                                            <TableCell>{req.endDate}</TableCell>
                                            <TableCell><Badge variant="outline" className={cn("border-none", getStatusBadgeClass(req.status))}>{req.status}</Badge></TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </TabsContent>
                </Tabs>
            </div>
            <div className="md:col-span-1">
                <Card>
                    <CardHeader>
                        <CardTitle>My Leave Balances</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {leaveBalances.map(lb => (
                                <div key={lb.type} className="flex justify-between items-center p-3 bg-muted rounded-md">
                                    <span className="font-medium text-sm">{lb.type}</span>
                                    <div className="text-right">
                                        <p className="text-sm">{lb.balance} <span className="text-xs text-muted-foreground">Balance</span></p>
                                        <p className="text-xs text-muted-foreground">{lb.taken} Taken</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

const PayrollTabContent = ({ employee }: { employee: User | null }) => {
    const [isPayslipOpen, setIsPayslipOpen] = React.useState(false);
    const [selectedPayslip, setSelectedPayslip] = React.useState<Payslip | null>(null);

    const payslips: Payslip[] = [
        { id: "PS-001", period: "July 2024", date: "2024-07-31", status: "Paid", netPay: 8500.00, details: { baseSalary: 10000, allowances: 500, bonus: 0, tax: 1500, socialSecurity: 500 } },
        { id: "PS-002", period: "June 2024", date: "2024-06-30", status: "Paid", netPay: 8500.00, details: { baseSalary: 10000, allowances: 500, bonus: 0, tax: 1500, socialSecurity: 500 } },
        { id: "PS-003", period: "May 2024", date: "2024-05-31", status: "Paid", netPay: 8250.00, details: { baseSalary: 10000, allowances: 250, bonus: 0, tax: 1500, socialSecurity: 500 } },
    ]

    const handleViewPayslip = (payslip: Payslip) => {
        setSelectedPayslip(payslip);
        setIsPayslipOpen(true);
    }

    return (
        <>
        <PayslipDialog isOpen={isPayslipOpen} onOpenChange={setIsPayslipOpen} payslip={selectedPayslip} employee={employee} />
        <Card>
            <CardHeader>
                <CardTitle>Payroll History</CardTitle>
                <CardDescription>A record of all past payslips for this employee.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Period</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Net Pay (USD)</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {payslips.map(slip => (
                                <TableRow key={slip.id}>
                                    <TableCell className="font-medium">{slip.period}</TableCell>
                                    <TableCell>{slip.date}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="border-none bg-green-500/20 text-green-700">
                                            {slip.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right font-mono">${slip.netPay.toFixed(2)}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="outline" size="sm" onClick={() => handleViewPayslip(slip)}>View Payslip</Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
        </>
    )
}

const DocumentsTabContent = () => {
    const documents = [
        { name: 'Employee_Contract.pdf', lastModified: '2022-08-15', size: '2.1 MB' },
        { name: 'Employee_NRIC.pdf', lastModified: '2022-08-15', size: '800 KB' },
        { name: 'Employee_Handbook_v3.pdf', lastModified: '2023-01-01', size: '5.5 MB' },
    ];
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            console.log("Selected file:", file.name);
            // Here you would typically handle the file upload process
        }
    };


    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>Employee Documents</CardTitle>
                        <CardDescription>All documents associated with this employee.</CardDescription>
                    </div>
                    <Button variant="outline" onClick={handleUploadClick}><Upload className="mr-2 h-4 w-4"/> Upload File</Button>
                    <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
                </div>
            </CardHeader>
            <CardContent>
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Last Modified</TableHead>
                                <TableHead>File Size</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {documents.map(doc => (
                                <TableRow key={doc.name}>
                                    <TableCell className="font-medium">{doc.name}</TableCell>
                                    <TableCell>{doc.lastModified}</TableCell>
                                    <TableCell>{doc.size}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    )
}

const OnboardingTabContent = ({ employeeId }: { employeeId: string }) => {
    const [tasks, setTasks] = React.useState<OnboardingTaskType[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);

    const fetchTasks = React.useCallback(async () => {
        const data = await getOnboardingChecklistForEmployee(employeeId, 'SG'); // Country code can be dynamic
        setTasks(data);
        setIsLoading(false);
    }, [employeeId]);
    
    React.useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    if (isLoading) {
        return <Skeleton className="h-64 w-full" />;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Your Onboarding Journey</CardTitle>
                <CardDescription>Follow these steps to complete your onboarding process.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {tasks.map(task => (
                    <OnboardingTask key={task.id} task={task} onUpdate={fetchTasks} />
                ))}
            </CardContent>
        </Card>
    )
}

const GenerateLetterDialog = ({ employee, isOpen, onOpenChange }: { employee: User; isOpen: boolean; onOpenChange: (open: boolean) => void }) => {
    const [letterType, setLetterType] = React.useState('');
    const [customDetails, setCustomDetails] = React.useState('');
    const [generatedContent, setGeneratedContent] = React.useState('');
    const [isGenerating, setIsGenerating] = React.useState(false);
    const { toast } = useToast();

    const handleGenerate = async () => {
        if (!letterType) {
            toast({ title: 'Please select a letter type.', variant: 'destructive'});
            return;
        }
        setIsGenerating(true);
        setGeneratedContent('');
        try {
            const result = await generateHrLetter({
                letterType: letterType as any,
                employeeName: employee.name,
                employeePosition: employee.role,
                customDetails
            });
            setGeneratedContent(result.letterContent);
        } catch (error) {
            console.error(error);
            toast({ title: 'Error', description: 'Failed to generate letter.', variant: 'destructive'});
        } finally {
            setIsGenerating(false);
        }
    }
    
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Generate HR Letter for {employee.name}</DialogTitle>
                    <DialogDescription>
                        Select a template and provide any custom details. The AI will draft the letter for your review.
                    </DialogDescription>
                </DialogHeader>
                 <div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto pr-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="letter-type">Letter Type</Label>
                             <Select onValueChange={setLetterType} value={letterType}>
                                <SelectTrigger id="letter-type">
                                    <SelectValue placeholder="Select a template..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Promotion">Promotion Letter</SelectItem>
                                    <SelectItem value="Warning">Warning Letter</SelectItem>
                                    <SelectItem value="Termination">Termination Letter</SelectItem>
                                    <SelectItem value="Employment Verification">Employment Verification Letter</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="custom-details">Additional Details</Label>
                        <Textarea 
                            id="custom-details" 
                            value={customDetails}
                            onChange={(e) => setCustomDetails(e.target.value)}
                            placeholder="e.g., 'Promoted to Senior Engineer with a new salary of $140,000, effective August 1st.' or 'Warning for repeated tardiness on project deadlines.'"
                            rows={3}
                        />
                    </div>
                    <Button onClick={handleGenerate} disabled={isGenerating}>
                        {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bot className="mr-2 h-4 w-4" />}
                        Generate Letter with AI
                    </Button>

                    {generatedContent && (
                        <div className="space-y-2 pt-4">
                             <Label>Generated Preview</Label>
                             <div className="prose prose-sm dark:prose-invert max-w-none h-64 overflow-y-auto rounded-md border p-4" dangerouslySetInnerHTML={{ __html: generatedContent.replace(/\n/g, '<br />') }} />
                        </div>
                    )}
                 </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
                    <Button disabled={!generatedContent}>
                        <FileText className="mr-2 h-4 w-4"/>
                        Save to Employee Documents
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default function EmployeeProfilePage() {
    const params = useParams();
    const [employee, setEmployee] = React.useState<User | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isGenerateLetterOpen, setIsGenerateLetterOpen] = React.useState(false);
    const employeeId = params.id as string;

    React.useEffect(() => {
        if (!employeeId) return;

        const fetchEmployee = async () => {
            setIsLoading(true);
            try {
                // In a real app, you'd fetch a single user by ID.
                // Here, we find the user from the mock list.
                const users = await getUsers();
                const user = users.find(u => u.id === employeeId);
                if (!user) {
                    notFound();
                } else {
                    setEmployee(user as User);
                }
            } catch (error) {
                console.error("Failed to fetch employee:", error);
                notFound();
            } finally {
                setIsLoading(false);
            }
        };

        fetchEmployee();
    }, [employeeId]);
    
    if (isLoading) {
        return (
             <div className="space-y-6">
                 <Skeleton className="h-24 w-full" />
                 <Skeleton className="h-10 w-full" />
                 <Skeleton className="h-64 w-full" />
             </div>
        )
    }

    if (!employee) return null;

    return (
        <div className="space-y-6">
             <GenerateLetterDialog 
                employee={employee} 
                isOpen={isGenerateLetterOpen} 
                onOpenChange={setIsGenerateLetterOpen} 
            />
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                    <Avatar className="h-24 w-24">
                        <AvatarImage src={`https://i.pravatar.cc/150?u=${employee.email}`} />
                        <AvatarFallback>{employee.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                        <h2 className="text-2xl font-semibold">{employee.name}</h2>
                        <p className="text-muted-foreground">{employee.email}</p>
                         <div className="flex items-center gap-2 mt-2">
                            <Badge variant="outline" className="border-green-600 bg-green-50 text-green-700">Active</Badge>
                            <span className="text-muted-foreground">{employee.role}</span>
                        </div>
                    </div>
                </div>
                 <Button variant="outline" onClick={() => setIsGenerateLetterOpen(true)}>
                    <FileSignature className="mr-2 h-4 w-4" />
                    Generate Letter
                </Button>
            </div>
            
            <Tabs defaultValue="profile" className="w-full">
              <TabsList>
                <TabsTrigger value="onboarding">Onboarding</TabsTrigger>
                <TabsTrigger value="profile">Profile</TabsTrigger>
                <TabsTrigger value="30-60-90">30-60-90 Plan</TabsTrigger>
                <TabsTrigger value="leave">Leave</TabsTrigger>
                <TabsTrigger value="payroll">Payroll</TabsTrigger>
                <TabsTrigger value="documents">Documents</TabsTrigger>
              </TabsList>
              <TabsContent value="onboarding" className="mt-4">
                <OnboardingTabContent employeeId={employee.id} />
              </TabsContent>
               <TabsContent value="profile" className="mt-4 space-y-6">
                 <ProfileForm employee={employee}/>
              </TabsContent>
               <TabsContent value="30-60-90" className="mt-4 space-y-6">
                 <PlanTabContent employee={employee} />
              </TabsContent>
              <TabsContent value="leave" className="mt-4 space-y-6">
                <LeaveTabContent />
              </TabsContent>
               <TabsContent value="payroll" className="mt-4 space-y-6">
                <PayrollTabContent employee={employee} />
              </TabsContent>
              <TabsContent value="documents" className="mt-4 space-y-6">
                <DocumentsTabContent />
              </TabsContent>
            </Tabs>

        </div>
    )
}

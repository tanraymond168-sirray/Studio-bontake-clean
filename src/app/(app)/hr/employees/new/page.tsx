

"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, CalendarIcon, Upload } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { addUser } from "@/services/users";
import { Combobox } from "@/components/ui/combobox";
import { Checkbox } from "@/components/ui/checkbox";
import { addAuditLog } from "@/services/audit";

const mockManagers = [
    { value: 'diana', label: 'Diana Prince' },
    { value: 'alice', label: 'Alice Wonderland' },
    { value: 'bob', label: 'Bob Builder' },
]

export default function NewEmployeePage() {
    const { toast } = useToast();
    const router = useRouter();
    const [startDate, setStartDate] = React.useState<Date>();
    const [photoPreview, setPhotoPreview] = React.useState<string | null>(null);
    const [createUserAccount, setCreateUserAccount] = React.useState(true);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if(file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setPhotoPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    }

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const fullName = formData.get("fullName") as string;
        
        try {
            // In a real app, this would call an addEmployee service
            console.log("Adding employee record for:", fullName);

            if (createUserAccount) {
                const newUser = await addUser({
                    name: fullName,
                    email: formData.get("email") as string,
                    mobile: formData.get("mobile") as string,
                    role: 'Employee', // Default role
                    reportingLine: formData.get("reportingLine") as string || "N/A",
                    status: 'Active',
                });
                await addAuditLog({
                    user: "admin@example.com",
                    action: "CREATE",
                    entityType: "Employee",
                    entityId: newUser.id,
                    details: `Created new employee record and user account for ${fullName}`,
                });
                toast({
                    title: "Employee & User Added",
                    description: `${fullName} has been added and a user account was created.`,
                });
            } else {
                 await addAuditLog({
                    user: "admin@example.com",
                    action: "CREATE",
                    entityType: "Employee",
                    entityId: `EMP-${Date.now()}`,
                    details: `Created new employee record for ${fullName} (no user account)`,
                });
                 toast({
                    title: "Employee Added",
                    description: `${fullName} has been added to HR records. No user account was created.`,
                });
            }
            
            router.push("/hr/employees");
        } catch (error) {
            console.error(error);
            toast({
                title: "Error",
                description: "Failed to add employee.",
                variant: "destructive"
            });
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Add Employee</h1>
                        <p className="text-muted-foreground">Manage employee details, from personal info to employment data.</p>
                    </div>
                     <div className="flex items-center gap-2">
                         <Button variant="outline" asChild>
                            <Link href="/hr/employees">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Employees
                            </Link>
                        </Button>
                        <Button type="submit">Save Employee</Button>
                     </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Personal Details */}
                    <Card className="lg:col-span-1">
                        <CardHeader>
                            <CardTitle>Personal</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex flex-col items-center gap-4">
                                <Avatar className="h-24 w-24">
                                    <AvatarImage src={photoPreview || undefined} alt="Employee Photo" />
                                    <AvatarFallback>PIC</AvatarFallback>
                                </Avatar>
                                 <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                                    <Upload className="mr-2 h-4 w-4" />
                                    Upload Photo
                                </Button>
                                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="fullName">Full Name</Label>
                                <Input id="fullName" name="fullName" placeholder="e.g. Jane Doe" required/>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="email">Email Address</Label>
                                <Input id="email" name="email" type="email" placeholder="name@company.com" required/>
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="mobile">Mobile Number</Label>
                                <Input id="mobile" name="mobile" type="tel" placeholder="+65 1234 5678" />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="nric">NRIC/ID</Label>
                                <Input id="nric" name="nric" placeholder="SXXXX123A" />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Employment & Bank Details */}
                    <div className="lg:col-span-2 space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Employment</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="jobTitle">Job Title</Label>
                                        <Input id="jobTitle" name="jobTitle" placeholder="e.g. Software Engineer" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="department">Department</Label>
                                        <Input id="department" name="department" placeholder="e.g. Engineering" />
                                    </div>
                                </div>
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="startDate">Start Date</Label>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button id="startDate" variant={"outline"} className={cn("w-full justify-start text-left font-normal", !startDate && "text-muted-foreground")}>
                                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                                    {startDate ? format(startDate, "PPP") : <span>Pick a date</span>}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={startDate} onSelect={setStartDate} initialFocus /></PopoverContent>
                                        </Popover>
                                    </div>
                                     <div className="space-y-2">
                                        <Label htmlFor="employmentType">Employment Type</Label>
                                         <Select name="employmentType">
                                            <SelectTrigger id="employmentType"><SelectValue placeholder="Select type" /></SelectTrigger>
                                            <SelectContent><SelectItem value="full-time">Full-time</SelectItem><SelectItem value="part-time">Part-time</SelectItem><SelectItem value="contract">Contract</SelectItem></SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                     <div className="space-y-2">
                                        <Label htmlFor="salary">Salary</Label>
                                        <Input id="salary" name="salary" type="number" placeholder="0.00" />
                                    </div>
                                     <div className="space-y-2">
                                        <Label htmlFor="location">Location</Label>
                                        <Input id="location" name="location" placeholder="e.g. Singapore" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="reportingLine">Direct Reporting Line</Label>
                                     <Select name="reportingLine">
                                        <SelectTrigger id="reportingLine"><SelectValue placeholder="Select a manager" /></SelectTrigger>
                                        <SelectContent>
                                            {mockManagers.map(manager => (
                                                <SelectItem key={manager.value} value={manager.label}>{manager.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="leaveScheme">Leave Scheme</Label>
                                    <Select name="leaveScheme" defaultValue="standard">
                                        <SelectTrigger id="leaveScheme"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="standard">Standard Employee (14 days AL, 10 days SL)</SelectItem>
                                            <SelectItem value="senior">Senior Management (21 days AL, 10 days SL)</SelectItem>
                                            <SelectItem value="part-time">Part-Time (Pro-rated)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex items-center space-x-2 pt-4">
                                    <Checkbox id="create-user" checked={createUserAccount} onCheckedChange={(checked) => setCreateUserAccount(!!checked)} />
                                    <Label htmlFor="create-user" className="font-normal">Create a user account for this employee with login access</Label>
                                </div>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader>
                                <CardTitle>Bank Details</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="bankName">Bank Name</Label>
                                        <Input id="bankName" name="bankName" placeholder="e.g. DBS Bank" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="accountNumber">Account Number</Label>
                                        <Input id="accountNumber" name="accountNumber" placeholder="Enter account number" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </form>
    );
}

    
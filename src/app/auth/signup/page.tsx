
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/icons/logo";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { addUser } from "@/services/users";
import { updateCompanyProfile } from "@/services/company";

export default function SignUpPage() {
  const { toast } = useToast();
  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get("fullName") as string;
    const email = formData.get("email") as string;
    const companyName = formData.get("companyName") as string;

    // In a real app, password would be handled securely
    
    // Simulate creating a new company and getting an ID
    const companyId = `C-${Date.now()}`;

    // Create the first user (Super Admin)
    await addUser({
        companyId,
        name,
        email,
        mobile: '', // Not collected on this form
        role: 'Super Admin', // Default for initial signup
        reportingLine: 'N/A',
        status: 'Active',
    });

    // Save the company profile information
    await updateCompanyProfile({
        name: companyName,
        contactName: name,
        contactEmail: email,
    });

    toast({
        title: "Account Created",
        description: "Welcome to Bontake! Redirecting you to the dashboard...",
    })
    router.push('/dashboard');
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-950 p-4">
        <Card className="w-full max-w-md bg-[#09153A] border-[#1A264D] text-white">
            <CardHeader className="text-center">
                <div className="flex justify-center mb-4">
                    <Logo className="size-8 text-primary"/>
                </div>
                <CardTitle className="text-2xl">Create your Account</CardTitle>
                <CardDescription className="text-gray-400">
                    Get started with your new financial command center.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form className="space-y-4" onSubmit={handleSignUp}>
                    <div className="space-y-2">
                        <Label htmlFor="companyName">Company Name</Label>
                        <Input id="companyName" name="companyName" type="text" placeholder="Your Company Inc." required className="bg-gray-900 border-gray-700 focus:ring-primary text-white" />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="fullName">Your Full Name</Label>
                        <Input id="fullName" name="fullName" type="text" placeholder="e.g., Jane Doe" required className="bg-gray-900 border-gray-700 focus:ring-primary text-white" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <Input id="email" name="email" type="email" placeholder="testing@bontake.com" required className="bg-gray-900 border-gray-700 focus:ring-primary text-white" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input id="password" type="password" required className="bg-gray-900 border-gray-700 focus:ring-primary text-white" defaultValue="password" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="currency">Base Currency</Label>
                        <Select>
                            <SelectTrigger id="currency" className="bg-gray-900 border-gray-700 focus:ring-primary text-white">
                                <SelectValue placeholder="Select a currency..." />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="USD">USD - United States Dollar</SelectItem>
                                <SelectItem value="EUR">EUR - Euro</SelectItem>
                                <SelectItem value="GBP">GBP - British Pound</SelectItem>
                                <SelectItem value="JPY">JPY - Japanese Yen</SelectItem>
                                <SelectItem value="SGD">SGD - Singapore Dollar</SelectItem>
                                <SelectItem value="CNY">CNY - Chinese Yuan</SelectItem>
                                <SelectItem value="HKD">HKD - Hong Kong Dollar</SelectItem>
                                <SelectItem value="KRW">KRW - South Korean Won</SelectItem>
                                <SelectItem value="INR">INR - Indian Rupee</SelectItem>
                                <SelectItem value="AUD">AUD - Australian Dollar</SelectItem>
                                <SelectItem value="CAD">CAD - Canadian Dollar</SelectItem>
                                <SelectItem value="CHF">CHF - Swiss Franc</SelectItem>
                                <SelectItem value="MYR">MYR - Malaysian Ringgit</SelectItem>
                                <SelectItem value="THB">THB - Thai Baht</SelectItem>
                                <SelectItem value="PHP">PHP - Philippine Peso</SelectItem>
                                <SelectItem value="VND">VND - Vietnamese Dong</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="role">Your Role (for demo)</Label>
                        <Select defaultValue="super-admin">
                            <SelectTrigger id="role" className="bg-gray-900 border-gray-700 focus:ring-primary text-white">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="super-admin">Super Admin</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex items-center space-x-2 pt-2">
                        <Checkbox id="terms" className="border-gray-600 data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
                        <label
                            htmlFor="terms"
                            className="text-sm font-medium leading-none text-gray-400 peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                            I agree to the{' '}
                            <Link href="/terms-of-service" className="underline text-primary">Terms of Service</Link> and{' '}
                             <Link href="/privacy-policy" className="underline text-primary">Privacy Policy</Link>.
                        </label>
                    </div>


                    <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-white !mt-6">
                        Sign Up
                    </Button>
                </form>
                <p className="mt-6 text-center text-sm text-gray-400">
                    Already have an account?{' '}
                    <Link href="/auth/login" className="font-semibold text-primary hover:underline">
                        Log in
                    </Link>
                </p>
            </CardContent>
        </Card>
    </div>
  );
}

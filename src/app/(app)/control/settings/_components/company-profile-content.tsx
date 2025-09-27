
"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, FileClock, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { addAuditLog } from "@/services/audit";
import Link from "next/link";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { getCompanyProfile, updateCompanyProfile, type CompanyProfile } from "@/services/company";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useUser } from "@/contexts/user-context";

export const CompanyProfileContent = () => {
    const { toast } = useToast();
    const { companyId } = useUser();
    const [profile, setProfile] = React.useState<CompanyProfile | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        const fetchProfile = async () => {
            setIsLoading(true);
            const data = await getCompanyProfile();
            setProfile(data);
            setIsLoading(false);
        };
        fetchProfile();
    }, []);

    const handleChange = (field: keyof CompanyProfile, value: string) => {
        if (profile) {
            setProfile({ ...profile, [field]: value });
        }
    };

    const handleSaveChanges = async () => {
        if (!profile) return;
        
        await updateCompanyProfile(profile);
        await addAuditLog({
            user: "admin@example.com",
            action: "UPDATE",
            entityType: "Company Profile",
            entityId: "company_profile",
            details: `Updated company branding settings.`,
        });
        toast({
            title: "Settings Saved",
            description: "Your company profile and branding have been updated.",
        });
    }
    
    const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file && profile) {
            const reader = new FileReader();
            reader.onloadend = () => {
                handleChange('logo', reader.result as string)
                toast({
                    title: "Logo Uploaded",
                    description: "Your company logo has been updated. Click save to apply changes.",
                });
            };
            reader.readAsDataURL(file);
        }
    };

    if (isLoading || !profile) {
        return <Skeleton className="h-[500px] w-full" />
    }
    
    const isDemoMode = companyId === 'C-001';

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Company Profile</CardTitle>
                    <CardDescription>Manage your company's branding and information for invoices and other documents.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="company-name">Company Name</Label>
                        <Input id="company-name" value={profile.name} onChange={e => handleChange('name', e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label>Company Logo</Label>
                        <div className="flex items-center gap-4">
                            <Avatar className="h-16 w-16">
                                <AvatarImage src={profile.logo || undefined} />
                                <AvatarFallback>Logo</AvatarFallback>
                            </Avatar>
                            <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                                <Upload className="mr-2 h-4 w-4" />
                                Upload Logo
                            </Button>
                            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleLogoUpload} />
                        </div>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="brand-color">Brand Color</Label>
                        <div className="flex items-center gap-2">
                            <Input id="brand-color" value={profile.brandColor || ''} onChange={e => handleChange('brandColor', e.target.value)} className="w-32" />
                            <div className="h-10 w-10 rounded-md border" style={{ backgroundColor: profile.brandColor || '#ffffff' }} />
                        </div>
                        <p className="text-xs text-muted-foreground">Enter a hex color code. This will be used on invoices.</p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="company-address">Company Address</Label>
                        <Textarea id="company-address" value={profile.address || ''} onChange={e => handleChange('address', e.target.value)} />
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                         <div className="space-y-2">
                            <Label htmlFor="contact-name">Contact Name</Label>
                            <Input id="contact-name" value={profile.contactName || ''} onChange={e => handleChange('contactName', e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="contact-email">Contact Email</Label>
                            <Input id="contact-email" value={profile.contactEmail || ''} onChange={e => handleChange('contactEmail', e.target.value)} />
                        </div>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button onClick={handleSaveChanges}>Save Changes</Button>
                </CardFooter>
            </Card>
             <Card>
                <CardHeader className="flex-row items-center gap-4">
                    <FileClock className="h-6 w-6 text-primary"/>
                    <div>
                        <CardTitle className="text-lg">Audit Trail</CardTitle>
                        <CardDescription>All changes to your Company Profile are recorded.</CardDescription>
                    </div>
                </CardHeader>
                <CardFooter>
                    <Button variant="outline" asChild>
                        <Link href="/control/audit-trail?entityType=Company+Profile">View Audit Trail <ArrowRight className="ml-2 h-4 w-4"/></Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    )
}

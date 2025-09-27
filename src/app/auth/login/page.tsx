

"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/icons/logo";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Separator } from "@/components/ui/separator";

const GoogleIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
        <title>Google</title>
        <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.667-.053-1.333-.16-2z" />
    </svg>
);


export default function LoginPage() {
  const { toast } = useToast();
  const router = useRouter();

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
        title: "Signed In Successfully",
        description: "Welcome back! Redirecting you to the dashboard...",
    })
    router.push('/dashboard');
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4 relative overflow-hidden">
        <div className="absolute inset-0 -z-10 h-full w-full bg-background bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px]"></div>
        <div className="absolute size-96 bg-primary/20 -top-20 -left-40 rounded-full blur-3xl animate-blob"></div>
        <div className="absolute size-96 bg-accent/20 -bottom-20 -right-40 rounded-full blur-3xl animate-blob animation-delay-2000"></div>

        <Card className="w-full max-w-md bg-card/60 backdrop-blur-lg border-white/10">
            <CardHeader className="text-center">
                <div className="flex justify-center mb-4">
                    <Logo className="size-8 text-primary"/>
                </div>
                <CardTitle className="text-2xl">Bontake</CardTitle>
                <CardDescription className="text-muted-foreground">
                    Enter your credentials to access your account
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form className="space-y-4" onSubmit={handleSignIn}>
                    <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <Input id="email" type="email" placeholder="name@bontake.com" required className="bg-white/5 border-white/10 focus:ring-primary text-foreground placeholder:text-muted-foreground" />
                    </div>
                    <div className="space-y-2">
                         <div className="flex justify-between">
                            <Label htmlFor="password">Password</Label>
                            <Link href="#" className="text-xs text-primary hover:underline">Forgot password?</Link>
                         </div>
                        <Input id="password" type="password" required className="bg-white/5 border-white/10 focus:ring-primary text-foreground placeholder:text-muted-foreground" defaultValue="password" />
                    </div>
                    
                    <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground !mt-6">
                        Sign In
                    </Button>
                </form>

                <div className="my-6 flex items-center gap-4">
                    <div className="flex-1 h-px bg-white/10"></div>
                    <span className="text-xs text-muted-foreground">OR</span>
                    <div className="flex-1 h-px bg-white/10"></div>
                </div>

                <Button variant="outline" className="w-full bg-white text-gray-800 hover:bg-gray-100">
                    <GoogleIcon className="h-4 w-4 mr-2" />
                    Sign in with Google
                </Button>

                <p className="mt-6 text-center text-sm text-muted-foreground">
                    Don't have an account?{' '}
                    <Link href="/auth/signup" className="font-semibold text-primary hover:underline">
                        Sign up
                    </Link>
                </p>
            </CardContent>
        </Card>
    </div>
  );
}

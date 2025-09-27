
"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/icons/logo";
import Link from "next/link";
import { Scale, Zap, Users, ShieldCheck, DollarSign, Bot, FileText, Blocks, Power, ListTree, Repeat, ArrowRight, PlayCircle, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Image from "next/image";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const features = [
    {
        icon: Zap,
        title: "Automated Expense Engine",
        description: "From receipt scans to automatic reconciliation, our AI eliminates manual data entry and enforces your policies 24/7.",
        oldWay: [
            "Manual receipt data entry.",
            "Endless invoice chasing.",
            "Painful card reconciliation.",
            "Slow reimbursement cycles.",
        ],
        bontakeWay: [
            "Instant data capture from photos.",
            "AI-powered invoice processing.",
            "Auto-matched card transactions.",
            "Real-time policy enforcement.",
        ],
    },
    {
        icon: Scale,
        title: "Integrated Accounting Core",
        description: "Your general ledger, payables, and receivables are always in sync, powered by a single, unified data model.",
         oldWay: [
            "Stressful month-end closing.",
            "Importing/exporting CSVs.",
            "Out-of-sync General Ledger.",
            "Manual invoice creation.",
        ],
        bontakeWay: [
            "Close your books in hours, not days.",
            "Eliminate manual journal entries.",
            "Gain a real-time, accurate financial view.",
            "Manage the full procure-to-pay cycle.",
        ],
    },
    {
        icon: Users,
        title: "Unified HR & Payroll Hub",
        description: "Connect your people directly to your finances from day one with integrated onboarding, payroll, and employee management.",
        oldWay: [
            "Paperwork-heavy onboarding.",
            "Disconnected payroll process.",
            "Managing leave in spreadsheets.",
            "Siloed employee & financial data.",
        ],
        bontakeWay: [
            "Seamless onboarding to payroll.",
            "Payroll integrated with your Core Ledger.",
            "Centralized employee records & leave.",
            "Holistic view of headcount costs.",
        ],
    },
]

const controls = [
    {
        icon: Repeat,
        title: "Dynamic Approvals",
        description: "Build multi-step approval chains for any transaction type.",
    },
    {
        icon: DollarSign,
        title: "Budget Control",
        description: "Create granular budgets and enforce spending rules in real time.",
    },
    {
        icon: ShieldCheck,
        title: "Role-Based Security",
        description: "Define exactly who can see and do what with granular permissions.",
    },
    {
        icon: Bot,
        title: "AI Policy Advisor",
        description: "Use AI as a copilot for approvals, flagging out-of-policy spend.",
    },
    {
        icon: FileText,
        title: "Customizable Forms",
        description: "Add custom fields to any submission form to capture the data you need.",
    },
    {
        icon: Blocks,
        title: "Flexible Export Templates",
        description: "Customize CSV templates for bank payouts or accounting software.",
    },
]

export default function MarketingPage() {
    const [isVideoOpen, setIsVideoOpen] = React.useState(false);

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="py-4 px-6 md:px-12 flex items-center justify-between z-10">
        <Link href="/" className="flex items-center gap-2">
          <Logo className="size-8 text-primary" />
          <span className="text-xl font-bold">Bontake</span>
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <Link href="#features" className="text-muted-foreground hover:text-foreground">Features</Link>
          <Link href="#controls" className="text-muted-foreground hover:text-foreground">Controls</Link>
          <Link href="#compliance" className="text-muted-foreground hover:text-foreground">Compliance</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Button variant="ghost" className="text-foreground hover:bg-muted hover:text-foreground" asChild>
            <Link href="/auth/login">Log In</Link>
          </Button>
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90" asChild>
            <Link href="/auth/signup">Get Started Free</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center text-center px-4">
        <section className="py-20 md:py-32 w-full relative overflow-hidden">
             <div className="absolute inset-0 -z-10 h-full w-full bg-background bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px]"></div>
            <div className="absolute size-96 bg-primary/20 -top-20 -left-40 rounded-full blur-3xl animate-blob"></div>
            <div className="absolute size-96 bg-accent/20 -bottom-20 -right-40 rounded-full blur-3xl animate-blob animation-delay-2000"></div>
            <div className="absolute size-72 bg-secondary/20 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl animate-blob animation-delay-4000"></div>
            
            <div className="max-w-4xl mx-auto z-10">
                <h1 className="text-4xl md:text-6xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white to-gray-400">
                    The Intelligent Command Center for Your Business
                </h1>
                <p className="mt-4 max-w-2xl mx-auto text-lg text-gray-300">
                    Stop wasting time on CSV uploads and manual reconciliation. Bontake uses AI to automate expenses, accounting, and HR, giving you complete control and real-time visibility.
                </p>
                <div className="mt-8 flex justify-center gap-4">
                <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90" asChild>
                    <Link href="/auth/signup">Get Started Free <ArrowRight className="ml-2 h-4 w-4"/></Link>
                </Button>
                <Button size="lg" variant="outline" className="bg-white/10 border-gray-700 text-white hover:bg-white/20 hover:text-white" asChild>
                    <a href="https://calendar.app.google/616vLnJw8WG3Rvdd9" target="_blank" rel="noopener noreferrer">
                        Book a Demo
                    </a>
                </Button>
                </div>
                <p className="mt-2 text-xs text-gray-500">
                Cancel anytime. No credit card required.
                </p>

            </div>
        </section>

        <section id="features" className="py-20 md:py-32 w-full bg-card/60 backdrop-blur-sm border-y border-white/10">
            <div className="container mx-auto max-w-6xl text-center">
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight">One Platform, Zero Manual Work</h2>
                <p className="mt-2 text-lg text-gray-300">Bontake's unified platform transforms your most time-consuming financial operations.</p>
                <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
                    {features.map((feature, index) => (
                        <Card key={index} className="text-left bg-card/50 border-white/10 hover:border-primary/50 transition-colors duration-300 transform hover:-translate-y-1">
                             <CardHeader className="flex flex-row items-center gap-4">
                                <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
                                    <feature.icon className="size-6 text-primary" />
                                </div>
                                <div>
                                    <CardTitle className="text-lg font-semibold text-white">{feature.title}</CardTitle>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-gray-400 mb-6">{feature.description}</p>
                                <div>
                                    <h4 className="font-semibold text-sm text-gray-400 mb-2">Before Bontake</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {feature.oldWay.map((item, i) => (
                                            <span key={i} className="text-xs bg-red-900/50 text-red-300 px-2 py-1 rounded-full">{item}</span>
                                        ))}
                                    </div>
                                </div>
                                 <div className="mt-4">
                                    <h4 className="font-semibold text-sm text-gray-400 mb-2">With Bontake</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {(feature as any).bontakeWay.map((item:any, i:any) => (
                                             <span key={i} className="text-xs bg-green-900/50 text-green-300 px-2 py-1 rounded-full">{item}</span>
                                        ))}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </section>

        <section id="controls" className="py-20 md:py-32 w-full">
             <div className="container mx-auto max-w-5xl text-center">
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Powerful Controls, Effortlessly Applied</h2>
                <p className="mt-2 text-lg text-gray-300">Go beyond automation with tools that give you complete visibility and control over company spending.</p>
                <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 text-left">
                    {controls.map((control, index) => (
                        <div key={index} className="flex flex-col gap-4 p-6 rounded-lg bg-card/60 border border-white/10">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-md bg-primary/20">
                                     <control.icon className="size-6 text-primary" />
                                </div>
                                <h3 className="font-semibold text-white">{control.title}</h3>
                            </div>
                            <p className="text-sm text-gray-400">{control.description}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
        
        <section id="compliance" className="py-20 md:py-32 w-full bg-card/60 backdrop-blur-sm border-y border-white/10">
             <div className="container mx-auto max-w-5xl text-center">
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Enterprise-Grade Compliance, Built-In</h2>
                <p className="mt-2 text-lg text-gray-300">Bontake is designed with the controls and transparency required for modern financial audits.</p>
                 <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                    <Card className="bg-card/50 border-white/10">
                        <CardHeader>
                            <CardTitle>SOX (Sarbanes-Oxley)</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p><strong>§302/404 Controls:</strong> Mapped to Role-Based Permissions, Approval Workflows, and Period Locking features to ensure data integrity.</p>
                        </CardContent>
                    </Card>
                     <Card className="bg-card/50 border-white/10">
                        <CardHeader>
                            <CardTitle>SOC 2</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p><strong>Security & Availability:</strong> Our comprehensive Audit Trails and Digital Sign-off features provide the necessary evidence for SOC 2 compliance.</p>
                        </CardContent>
                    </Card>
                     <Card className="bg-card/50 border-white/10">
                        <CardHeader>
                            <CardTitle>IFRS & GAAP</CardTitle>
                        </CardHeader>
                         <CardContent className="space-y-2 text-sm">
                            <p><strong>Materiality & Prudence:</strong> Addressed via our Exception Handling, Write-off, and automated FX Gain/Loss posting features.</p>
                        </CardContent>
                    </Card>
                     <Card className="bg-card/50 border-white/10">
                        <CardHeader>
                            <CardTitle>Data Governance</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <p><strong>GDPR & Retention:</strong> Formal data retention policies and Right-to-be-Forgotten workflows ensure compliance with global privacy standards.</p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </section>

        <section className="py-20 md:py-32 w-full">
            <div className="container mx-auto max-w-5xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                    <div className="text-left">
                         <h2 className="text-3xl md:text-4xl font-bold tracking-tight">This Isn't Just an App. It's a New Standard.</h2>
                         <p className="mt-4 text-gray-300">
                            The old way of doing things is broken. Stitching together separate tools for expenses, cards, bills, and accounting creates data silos, endless manual work, and costly integration errors.
                         </p>
                         <p className="mt-4 text-gray-300">
                            Bontake was built from the ground up on a single, unified platform. Every transaction, approval, and record lives in one place. That means what you see on your dashboard is always the real-time, undeniable truth. No syncs. No errors. No effort.
                         </p>
                    </div>
                     <div className="bg-primary/5 rounded-xl p-8 text-center border border-primary/20">
                        <div className="inline-flex p-3 bg-primary/10 rounded-lg">
                           <Power className="size-8 text-primary" />
                        </div>
                        <h3 className="mt-4 text-xl font-bold">The Power of One</h3>
                        <p className="mt-2 text-gray-400">Real-time data across your entire organization, with zero integration overhead. This is what it means to reform industry expectations.</p>
                    </div>
                </div>
            </div>
        </section>
      </main>

       <footer className="border-t border-white/10 bg-card/20">
        <div className="container mx-auto flex items-center justify-between py-6 px-6 md:px-12">
            <p className="text-sm text-gray-500">&copy; 2025 Bontake Inc. All rights reserved.</p>
            <div className="flex items-center gap-6 text-sm">
            <Link href="/privacy-policy" className="text-gray-400 hover:text-white">Privacy Policy</Link>
            <Link href="/terms-of-service" className="text-gray-400 hover:text-white">Terms of Service</Link>
            </div>
        </div>
      </footer>
    </div>
  );
}

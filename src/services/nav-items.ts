
import type { NavItem as NavItemSchema } from "./nav-schema";
import {
  LayoutDashboard,
  BarChart3,
  Receipt,
  Banknote,
  Briefcase,
  ShieldCheck,
  Settings,
  Users,
  FileText,
  Calendar,
  HandCoins,
  FileClock,
  BookUser,
  Building2,
  FilePlus,
  Landmark,
  Wallet,
  ArrowRightLeft,
  ListOrdered,
  Network,
  ClipboardCheck,
  User,
  Tags,
  ChevronDown,
  FileCheck,
  TrendingUp,
  Send,
  Activity,
  Library,
  Clock,
  MessageSquareQuestion,
  Inbox,
  Target,
  Circle, // Added fallback icon
} from "lucide-react";
import type { UserRole } from "@/contexts/user-context";
import type { Capabilities } from "@/services/settings";

type NavItem = {
  href: string;
  label: string;
  icon: React.ElementType;
  children?: NavItem[];
  tooltip: string;
  moduleId?: 'expenses' | 'accounting' | 'hr';
  capabilityId?: keyof Capabilities;
  allowedRoles?: UserRole[];
};

export const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, tooltip: "Dashboard", allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Accountant', 'Employee', 'Bookkeeper', 'Auditor'] },
  { href: "/reports", label: "Reports & Analysis", icon: BarChart3, tooltip: "Reports", allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Auditor'] },
  {
    href: "/expenses", label: "Expenses", icon: Receipt, tooltip: "Expenses", moduleId: 'expenses', capabilityId: 'expenses',
    allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Accountant', 'Employee', 'Bookkeeper'],
    children: [
      { href: "/expenses/transactions", label: "All Transactions", icon: ListOrdered, tooltip: "All Transactions", allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Accountant', 'Bookkeeper'] },
      { href: "/expenses/reimbursements", label: "Reimbursement", icon: HandCoins, tooltip: "Reimbursement", allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Accountant', 'Employee', 'Bookkeeper'] },
      { href: "/expenses/corporate-card", label: "Corporate Card", icon: Wallet, tooltip: "Corporate Card", allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Accountant', 'Bookkeeper'] },
      { href: "/expenses/bills", label: "Bill Payments", icon: FileText, tooltip: "Bill Payments", allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Accountant', 'Bookkeeper'] },
    ]
  },
  {
    href: "/accounting", label: "Accounting", icon: Banknote, tooltip: "Accounting", moduleId: 'accounting', capabilityId: 'accounting',
    allowedRoles: ['Super Admin', 'Admin', 'Accountant', 'Bookkeeper', 'Auditor'],
    children: [
      { href: "/accounting/general-ledger", label: "General Ledger", icon: BookUser, tooltip: "General Ledger", allowedRoles: ['Super Admin', 'Admin', 'Accountant', 'Auditor'] },
      { href: "/accounting/cash-flow", label: "Treasury", icon: Activity, tooltip: "Treasury", allowedRoles: ['Super Admin', 'Admin', 'Accountant', 'Auditor'] },
      { href: "/accounting/payment-runs", label: "Payment Runs", icon: Send, tooltip: "Payment Runs", allowedRoles: ['Super Admin', 'Admin', 'Accountant'], capabilityId: 'accounting' },
      { href: "/accounting/ar-aging", label: "AR Aging", icon: TrendingUp, tooltip: "AR Aging", allowedRoles: ['Super Admin', 'Admin', 'Accountant', 'Bookkeeper', 'Auditor'] },
      { href: "/accounting/bank-accounts", label: "Bank Accounts", icon: Landmark, tooltip: "Bank Accounts", allowedRoles: ['Super Admin', 'Admin', 'Accountant'] },
      { href: "/accounting/bank-reconciliation", label: "Bank Reconciliation", icon: ArrowRightLeft, tooltip: "Bank Reconciliation", allowedRoles: ['Super Admin', 'Admin', 'Accountant'] },
      { href: "/accounting/month-end-close", label: "Month-End Close", icon: FileClock, tooltip: "Month-End Close", allowedRoles: ['Super Admin', 'Admin', 'Accountant'] },
      { href: "/accounting/cost-centers", label: "Cost Centers", icon: Tags, tooltip: "Cost Centers", allowedRoles: ['Super Admin', 'Admin', 'Accountant'] },
      { href: "/accounting/vendors", label: "Vendors", icon: Building2, tooltip: "Vendors", allowedRoles: ['Super Admin', 'Admin', 'Accountant', 'Bookkeeper'] },
      { href: "/accounting/customers", label: "Customers", icon: Users, tooltip: "Customers", allowedRoles: ['Super Admin', 'Admin', 'Accountant', 'Bookkeeper'] },
      { href: "/accounting/invoicing", label: "Invoicing", icon: FilePlus, tooltip: "Invoicing", allowedRoles: ['Super Admin', 'Admin', 'Accountant', 'Bookkeeper'] },
      { href: "/accounting/purchase-orders", label: "Purchase Orders", icon: FileCheck, tooltip: "Purchase Orders", allowedRoles: ['Super Admin', 'Admin', 'Accountant'] },
    ]
  },
  {
    href: "/hr", label: "HR Management", icon: Briefcase, tooltip: "HR", moduleId: 'hr', capabilityId: 'hr',
    allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Employee'],
    children: [
        { href: "/hr/employees", label: "Employee Management", icon: Users, tooltip: "Employees", allowedRoles: ['Super Admin', 'Admin', 'Manager'] },
        { href: "/hr/employees/U-001", label: "My Profile", icon: User, tooltip: "My Profile", allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Employee'] },
        { href: "/hr/org-chart", label: "Organization Chart", icon: Network, tooltip: "Org Chart", allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Employee'] },
        { href: "/hr/performance", label: "Performance", icon: Target, tooltip: "Performance", allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Employee'] },
        { href: "/hr/timesheets", label: "Timesheets", icon: Clock, tooltip: "Timesheets", allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Employee'] },
        { href: "/hr/payroll", label: "Payroll Management", icon: HandCoins, tooltip: "Payroll", allowedRoles: ['Super Admin', 'Admin', 'Manager'] },
        { href: "/hr/taxation", label: "Taxation", icon: FileText, tooltip: "Taxation", allowedRoles: ['Super Admin', 'Admin'] },
        { href: "/hr/compliance", label: "HR Compliance", icon: ShieldCheck, tooltip: "HR Compliance", allowedRoles: ['Super Admin', 'Admin', 'Manager'] },
        { href: "/hr/cases", label: "Case Management", icon: Inbox, tooltip: "Case Management", allowedRoles: ['Super Admin', 'Admin', 'Manager'] },
        { href: "/hr/requests", label: "My HR Requests", icon: MessageSquareQuestion, tooltip: "My HR Requests", allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Employee'] },
        { href: "/hr/documents", label: "Documents", icon: FileCheck, tooltip: "Documents", allowedRoles: ['Super Admin', 'Admin', 'Manager'] },
        { href: "/hr/policies", label: "Policies", icon: Library, tooltip: "Policies", allowedRoles: ['Super Admin', 'Admin', 'Manager', 'Employee'] },
    ]
  },
  {
    href: "/control", label: "Control", icon: ShieldCheck, tooltip: "Control",
    allowedRoles: ['Super Admin', 'Admin', 'Auditor'],
    children: [
        { href: "/control/approvals", label: "Approvals", icon: ClipboardCheck, tooltip: "Approvals", allowedRoles: ['Super Admin', 'Admin'] },
        { href: "/control/users", label: "Users", icon: Users, tooltip: "Users", allowedRoles: ['Super Admin', 'Admin'] },
        { href: "/control/budgets", label: "Budgets", icon: Wallet, tooltip: "Budgets", allowedRoles: ['Super Admin', 'Admin'] },
        { href: "/control/audit-trail", label: "Audit Trail", icon: FileClock, tooltip: "Audit Trail", allowedRoles: ['Super Admin', 'Admin', 'Auditor'] },
        { href: "/control/compliance-dashboard", label: "Internal Controls", tooltip: "System & SOC2 compliance", allowedRoles: ['Super Admin', 'Admin', 'Auditor'] },
        { href: "/control/settings", label: "Settings", icon: Settings, tooltip: "Settings", allowedRoles: ['Super Admin', 'Admin'] }
    ]
  }
];

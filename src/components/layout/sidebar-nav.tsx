

"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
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
import { useModules } from "@/contexts/module-context";
import { UserRole, useUser } from "@/contexts/user-context";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "../ui/button";
import { getCapabilities, Capabilities } from "@/services/settings";
import { Skeleton } from "@/components/ui/skeleton";
import { navItems } from "@/services/nav-items";
import { validateNavItems } from "@/services/nav-schema";

type NavItem = {
  href: string;
  label: string;
  icon: React.ElementType;
  children?: NavItem[];
  tooltip: string;
  moduleId?: 'expenses' | 'accounting' | 'hr';
  capabilityId?: keyof Capabilities;
  allowedRoles?: UserRole[]; // Add roles that can see this item
};

const RoleSwitcher = () => {
    const { originalRole, effectiveRole, setEffectiveRole, allRoles } = useUser();

    if (originalRole !== 'Super Admin') {
        return null;
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 group-data-[collapsible=icon]:h-7 group-data-[collapsible=icon]:w-7">
                    <ChevronDown className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
                <div className="p-2 text-xs text-muted-foreground">Viewing as: <strong>{effectiveRole}</strong></div>
                 {allRoles.map(role => (
                    <DropdownMenuItem key={role} onSelect={() => setEffectiveRole(role)}>
                       {role}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export function SidebarNav() {
  const pathname = usePathname();
  const { enabledModules } = useModules();
  const { companyId, effectiveRole } = useUser();
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);

  useEffect(() => {
    // Validate navItems on component mount
    const allItems = navItems.flatMap(item => item.children ? [item, ...item.children] : [item]);
    const errors = validateNavItems(allItems as any);
    if (errors.length > 0) {
        console.warn("[nav] schema warnings:", errors);
    }
  }, []);

  useEffect(() => {
    const fetchCaps = async () => {
      if (companyId) {
        const caps = await getCapabilities(companyId);
        setCapabilities(caps);
      }
    };
    fetchCaps();
  }, [companyId]);

  const hasAccess = (item: NavItem) => {
    if (item.capabilityId && capabilities && !capabilities[item.capabilityId]) {
      return false;
    }
    if (!item.allowedRoles) return true; // Default to visible if not specified
    return item.allowedRoles.includes(effectiveRole);
  };

  const getIsActive = (itemPath: string, hasChildren: boolean) => {
    if (hasChildren) {
      return pathname.startsWith(itemPath);
    }
    return pathname === itemPath;
  };

  const renderNav = (items: NavItem[]) => (
    <SidebarMenu>
      {items.filter(hasAccess).map((item) => (
        <SidebarMenuItem key={item.href}>
            <div className="flex items-center">
                <SidebarMenuButton
                asChild
                isActive={getIsActive(item.href, !!item.children)}
                tooltip={{ children: item.tooltip }}
                className="flex-1"
                >
                <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                </Link>
                </SidebarMenuButton>
                {item.href === '/dashboard' && <RoleSwitcher />}
            </div>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );

   const renderGroupedNav = (items: NavItem[]) => (
    items.filter(hasAccess).map((item) => {
      if (item.moduleId && !enabledModules[item.moduleId]) {
        return null;
      }
      
      const visibleChildren = item.children?.filter(hasAccess) || [];
      if (visibleChildren.length === 0) return null;

      return (
        <SidebarGroup key={item.label}>
          {item.children ? (
            <>
              <SidebarMenuButton
                  asChild
                  isActive={pathname.startsWith(item.href)}
                  tooltip={{children: item.tooltip}}
                  className="mb-1"
                >
                  <Link href={item.href}>
                    <item.icon/>
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              <SidebarMenu className="ml-4 border-l pl-2">
                {visibleChildren.map(subItem => {
                  const Icon = subItem.icon || Circle; // Fallback Icon
                  if (!subItem.href) {
                    console.warn(`SidebarNav: Missing 'href' for subItem with label "${subItem.label}". Not rendering link.`);
                    return null;
                  }
                  return (
                  <SidebarMenuItem key={subItem.href}>
                    <SidebarMenuButton 
                        asChild
                        isActive={getIsActive(subItem.href, !!subItem.children)}
                        tooltip={{children: subItem.tooltip}}
                        size="sm"
                        className="w-full justify-start gap-2"
                    >
                      <Link href={subItem.href} className="flex items-center gap-2">
                        <Icon className="h-3 w-3"/>
                        <span>{subItem.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )})}
              </SidebarMenu>
            </>
          ) : (
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  asChild
                  isActive={pathname.startsWith(item.href)}
                  tooltip={{children: item.tooltip}}
                >
                  <Link href={item.href}>
                    <item.icon/>
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          )}
        </SidebarGroup>
      )
    })
  );

  const mainNavItems = navItems.filter(item => !item.children);
  const groupedNavItems = navItems.filter(item => item.children);
  const bottomNavItems = navItems.filter(item => item.href === '/control/settings');

  if (!capabilities) {
    return <div className="p-4"><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full mt-2" /></div>
  }

  return (
    <div className="flex flex-col justify-between h-full">
        <div className="flex flex-col gap-2 p-2">
            {renderNav(mainNavItems)}
            {renderGroupedNav(groupedNavItems)}
        </div>
        <div className="p-2">
            {renderNav(bottomNavItems)}
        </div>
    </div>
  );
}

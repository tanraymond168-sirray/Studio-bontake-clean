
"use client"
import { useEffect, useState } from "react";
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { Button } from "@/components/ui/button";
import { Bell, CreditCard, LogOut, Search, Settings, User, UserCircle, MessageSquare, Briefcase, FileClock } from "lucide-react";
import { Logo } from "@/components/icons/logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { ModuleProvider } from "@/contexts/module-context";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { UserProvider, useUser } from "@/contexts/user-context";
import { usePathname } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNotifications, NotificationProvider, UiNotification } from "@/contexts/notification-context";
import { featureUpdates } from "@/lib/data";
import { FloatingAiChat } from "@/components/layout/floating-ai-chat";

function ClientOnly({ children }: { children: React.ReactNode }) {
    const [hasMounted, setHasMounted] = useState(false);

    useEffect(() => {
        setHasMounted(true);
    }, []);

    if (!hasMounted) {
        return null;
    }

    return <>{children}</>;
}

const NotificationItem = ({ notification }: { notification: UiNotification }) => {
    const content = (
         <div className="flex items-start justify-between p-3 rounded-md hover:bg-muted/50 w-full">
            <div>
                <p className="font-medium text-sm">{notification.type}</p>
                <p className="text-sm text-muted-foreground">{notification.content}</p>
                <p className="text-xs text-muted-foreground mt-1">{notification.time}</p>
            </div>
            {notification.href && (
                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary self-center">&gt;</Button>
            )}
        </div>
    );

    if (notification.href) {
        return <Link href={notification.href} className="w-full">{content}</Link>;
    }
    return content;
}


const NotificationDropdown = () => {
    const { announcements, transactionNotifications } = useNotifications();
    const unreadCount = transactionNotifications.length;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                        <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-xs text-destructive-foreground">
                            {unreadCount}
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 md:w-96">
                 <Tabs defaultValue="transactions" className="p-2">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="transactions">Transactions</TabsTrigger>
                        <TabsTrigger value="features">Features</TabsTrigger>
                        <TabsTrigger value="announcements">Announcements</TabsTrigger>
                    </TabsList>
                    <TabsContent value="transactions" className="pt-2 max-h-80 overflow-y-auto">
                        <div className="space-y-1">
                            {transactionNotifications.length > 0 ? (
                                transactionNotifications.map((notification, index) => (
                                    <NotificationItem key={index} notification={notification} />
                                ))
                            ) : (
                                <div className="py-8 text-center text-sm text-muted-foreground">No new transaction notifications.</div>
                            )}
                        </div>
                    </TabsContent>
                    <TabsContent value="features" className="pt-2 max-h-80 overflow-y-auto">
                        <div className="space-y-1">
                            {featureUpdates.map((update, index) => (
                                <div key={index} className="flex items-start justify-between p-3 rounded-md hover:bg-muted/50">
                                    <div>
                                        <p className="text-sm font-medium">{update.title}</p>
                                        <p className="text-xs text-muted-foreground">{update.content}</p>
                                        <p className="text-xs text-muted-foreground mt-1">{update.time}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </TabsContent>
                     <TabsContent value="announcements" className="pt-2 max-h-80 overflow-y-auto">
                        {announcements.length > 0 ? (
                            <div className="space-y-1">
                            {announcements.map((announcement) => (
                                <div key={announcement.id} className="flex items-start justify-between p-3 rounded-md hover:bg-muted/50">
                                    <div>
                                        <p className="text-sm font-medium">{announcement.title}</p>
                                        <p className="text-xs text-muted-foreground">{announcement.content}</p>
                                        <p className="text-xs text-muted-foreground mt-1">{announcement.time}</p>
                                    </div>
                                </div>
                            ))}
                            </div>
                        ) : (
                            <div className="py-8 text-center text-sm text-muted-foreground">No announcements.</div>
                        )}
                    </TabsContent>
                </Tabs>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/dashboard" className="justify-center">View All Notifications</Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

const AppContent = ({ children }: { children: React.ReactNode }) => {
    const pathname = usePathname();
    const { companyId } = useUser();
    const isDashboard = pathname === '/dashboard';
    const isDemoMode = companyId === 'C-001';

    return (
        <SidebarProvider>
            <Sidebar>
                <SidebarHeader className="p-4">
                    <div className="flex items-center gap-2">
                        <Logo className="size-8 text-primary" />
                        <h1 className="text-xl font-semibold text-sidebar-foreground group-data-[collapsible=icon]:hidden">Bontake</h1>
                    </div>
                </SidebarHeader>
                <SidebarContent>
                    <SidebarNav />
                </SidebarContent>
            </Sidebar>
            <SidebarInset className="flex flex-col">
                 {isDemoMode && (
                    <div className="bg-yellow-500/20 text-yellow-500 text-center text-sm py-1.5 px-4 font-semibold border-b border-yellow-500/30">
                        You are in Demo Mode. Data here is sample only.
                    </div>
                 )}
                <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:px-6">
                    <div className="flex items-center gap-4">
                        <SidebarTrigger className="md:hidden" />
                        <Breadcrumbs />
                    </div>
                    <div className="flex flex-1 items-center justify-end gap-4">
                        <NotificationDropdown />
                        <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label="User Profile">
                                <UserCircle className="h-5 w-5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel className="font-normal">
                                <div className="flex flex-col space-y-1">
                                    <p className="text-sm font-medium leading-none">Sir Raymond</p>
                                    <p className="text-xs leading-none text-muted-foreground">sir.raymond@bontake.com</p>
                                </div>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                                <Link href="/hr/employees/U-001">
                                    <User className="mr-2 h-4 w-4" />
                                    <span>Profile</span>
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                                <Link href="/control/settings?tab=billing">
                                    <CreditCard className="mr-2 h-4 w-4" />
                                    <span>Billing</span>
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                                <Link href="/control/settings">
                                    <Settings className="mr-2 h-4 w-4" />
                                    <span>Settings</span>
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild>
                                <Link href="/auth">
                                <LogOut className="mr-2 h-4 w-4" />
                                <span>Log out</span>
                                </Link>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </header>
                <main className="flex-1 overflow-y-auto p-4 sm:p-6 relative">
                    <div className="mt-0">
                        {children}
                    </div>
                     {!isDashboard && <FloatingAiChat />}
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
};


export default function AppLayout({ children }: { children: React.ReactNode }) {
    
    return (
      <ClientOnly>
        <UserProvider>
          <ModuleProvider>
            <NotificationProvider>
              <AppContent>{children}</AppContent>
            </NotificationProvider>
          </ModuleProvider>
        </UserProvider>
      </ClientOnly>
    )
}

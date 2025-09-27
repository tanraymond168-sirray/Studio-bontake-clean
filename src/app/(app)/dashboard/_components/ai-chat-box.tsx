
"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Bot, User, CornerDownLeft, Hash, MessageSquare, PanelLeft, Sparkles, Loader2, Bell, Paperclip, Star, HelpCircle } from "lucide-react";
import { queryAuditTrailFlow } from "@/ai/flows/query-audit-trail-flow";
import { ScrollArea } from "@/components/ui/scroll-area";
import { generateReportFromQuery } from "@/ai/flows/generate-report-from-query";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";
import { useNotifications, UiNotification, NotificationProvider } from "@/contexts/notification-context";
import { featureUpdates, supportTickets } from "@/lib/data";
import Link from "next/link";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { addAnnouncement } from "@/services/documents";
import { useUser } from "@/contexts/user-context";
import { useToast } from "@/hooks/use-toast";
import { refineAnnouncement } from "@/ai/flows/refine-announcement-flow";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { allRoles } from "@/contexts/user-context";
import { addAuditLog } from "@/services/audit";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

type Message = {
  role: "user" | "agent";
  content: string;
  type?: "notification" | "chat";
  notificationData?: UiNotification;
  title?: string;
  time?: string;
};

type Channel = {
    id: string;
    name: string;
    unread?: number;
    messages: Message[];
}

const formatPathname = (pathname: string): string => {
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 0) return 'dashboard';
    
    const pageId = segments.join('-');

    if (pageId.endsWith('-new')) {
        return pageId.replace('-new', '');
    }

    if (pageId.includes('-U-')) {
        return 'hr-employees-id';
    }

    if (pageId.includes('-B-')) {
        return 'control-budgets-id';
    }
    
    return pageId;
};

const NotificationItem = ({ notification }: { notification: UiNotification }) => {
    const content = (
         <div className="flex items-start justify-between p-3 rounded-md border bg-muted/50 hover:bg-muted w-full">
            <div>
                <p className="font-medium">{notification.type}</p>
                <p className="text-sm text-muted-foreground">{notification.content}</p>
                <p className="text-xs text-muted-foreground mt-1">{notification.time}</p>
            </div>
            {notification.href && (
                <Button variant="ghost" size="sm" asChild>
                    <Link href={notification.href} className="self-center">&gt;</Link>
                </Button>
            )}
        </div>
    );

    if (notification.href) {
        return <Link href={notification.href} className="w-full block">{content}</Link>;
    }
    return content;
}

const StarRating = ({ onRate }: { onRate: (rating: number) => void }) => {
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);

    return (
        <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    className={cn(
                        "h-4 w-4 cursor-pointer transition-colors",
                        (hoverRating || rating) >= star ? "text-yellow-400 fill-yellow-400" : "text-muted-foreground/50"
                    )}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => { setRating(star); onRate(star); }}
                />
            ))}
        </div>
    );
};

const AnnouncementForm = ({ companyId, onPost }: { companyId: string, onPost: () => void }) => {
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
    const [isRefining, setIsRefining] = useState(false);
    const { toast } = useToast();

    const handleRefine = async () => {
        if (!title || !content) {
            toast({ title: 'Cannot Refine', description: 'Please provide a title and content for the announcement.', variant: 'destructive' });
            return;
        }
        setIsRefining(true);
        try {
            const result = await refineAnnouncement({ title, content });
            setTitle(result.refinedTitle);
            setContent(result.refinedContent);
            toast({ title: 'AI Refinement Complete', description: 'The announcement has been updated with AI suggestions.' });
        } catch (error) {
            console.error(error);
            toast({ title: 'Error', description: 'Failed to refine announcement.', variant: 'destructive' });
        } finally {
            setIsRefining(false);
        }
    };
    
    const handlePost = async () => {
        if (!title || !content) {
            toast({ title: 'Cannot Post', description: 'Please provide a title and content.', variant: 'destructive' });
            return;
        }
        await addAnnouncement({ companyId, title, content });
        toast({ title: 'Announcement Posted', description: `Your announcement has been sent to ${selectedRoles.length > 0 ? selectedRoles.join(', ') : 'all users'}.` });
        setTitle('');
        setContent('');
        setSelectedRoles([]);
        onPost(); // Callback to refresh announcements
    }

    return (
        <div className="space-y-3 p-1">
             <div className="space-y-1">
                <Label htmlFor="announcement-title">Title</Label>
                <Input id="announcement-title" placeholder="Announcement Title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
             <div className="space-y-1">
                <Label htmlFor="announcement-content">Content</Label>
                <Textarea id="announcement-content" placeholder="Write your announcement here..." value={content} onChange={(e) => setContent(e.target.value)} />
            </div>
            <div className="space-y-1">
                <Label>Announce To</Label>
                 <Popover>
                    <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start font-normal">
                        {selectedRoles.length > 0 ? selectedRoles.join(', ') : "All Users"}
                    </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                    <div className="p-4 space-y-2">
                        {allRoles.map(role => (
                             <div key={role} className="flex items-center space-x-2">
                                <Checkbox 
                                    id={`role-${role}`} 
                                    checked={selectedRoles.includes(role)}
                                    onCheckedChange={(checked) => {
                                        if(checked) {
                                            setSelectedRoles(prev => [...prev, role]);
                                        } else {
                                            setSelectedRoles(prev => prev.filter(r => r !== role));
                                        }
                                    }}
                                />
                                <Label htmlFor={`role-${role}`} className="font-normal">{role}</Label>
                            </div>
                        ))}
                    </div>
                    </PopoverContent>
                </Popover>
            </div>
            <div className="flex justify-between pt-2">
                 <Button variant="ghost" onClick={handleRefine} disabled={isRefining}>
                    {isRefining ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Sparkles className="mr-2 h-4 w-4"/>}
                    Refine with AI
                </Button>
                <Button onClick={handlePost}>Post Announcement</Button>
            </div>
        </div>
    )
}

const SupportReplyForm = ({ onSend }: { onSend: (message: string) => void }) => {
    const [input, setInput] = useState('');

    const handleSend = () => {
        if (input.trim()) {
            onSend(input);
            setInput('');
        }
    };
    
    return (
        <div className="space-y-2 p-1 w-full">
            <Textarea 
                placeholder="Type your reply to support..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                rows={4}
            />
            <div className="flex justify-between items-center">
                 <Button variant="outline" size="sm">
                    <Paperclip className="mr-2 h-4 w-4" />
                    Attach File
                </Button>
                <Button onClick={handleSend} disabled={!input}>Send Reply</Button>
            </div>
        </div>
    )
}


const ChatArea = ({
    activeChannel,
    isLoading,
    handleNewMessage,
    handleNewSupportMessage,
    setIsSidebarOpen,
}: {
    activeChannel: Channel | undefined;
    isLoading: boolean;
    handleNewMessage: (message: Message) => void;
    handleNewSupportMessage: (message: string) => void;
    setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
}) => {
    const [input, setInput] = useState("");
    const { transactionNotifications, announcements, fetchAnnouncements } = useNotifications();
    const { companyId, effectiveRole, user } = useUser();
    const { toast } = useToast();
    const pathname = usePathname();
    
    const handleSend = (e?: React.FormEvent<HTMLFormElement>) => {
        if (e) e.preventDefault();
        if (input.trim() === "" || isLoading) return;
        handleNewMessage({ role: "user", content: input });
        setInput("");
    };

    const handleExplainPage = async () => {
        const pageId = formatPathname(pathname);
        await addAuditLog({
            companyId,
            user: user?.email || 'user@example.com',
            action: 'EXPLAIN_PAGE',
            entityType: 'AI Assistant',
            entityId: pageId,
            details: `User requested an explanation for the ${pageId} page.`
        });
        handleNewMessage({ role: "user", content: "Explain this page to me." });
    };

    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSend();
        }
    };

    const handleRateFeature = (featureTitle: string, rating: number) => {
        toast({
            title: "Thank You for Your Feedback!",
            description: `You rated "${featureTitle}" ${rating} out of 5 stars.`,
        });
    };

    const renderChannelContent = () => {
        if (!activeChannel) return null;

        if (activeChannel.id === 'transactions' || activeChannel.id === 'features' || activeChannel.id === 'announcements' || activeChannel.id === 'support') {
            let items: React.ReactNode;
            switch(activeChannel.id) {
                case 'transactions':
                    items = transactionNotifications.length > 0 ? transactionNotifications.map((n, i) => <NotificationItem key={i} notification={n} />) : <p className="text-center text-muted-foreground p-4">No transaction notifications.</p>;
                    break;
                case 'features':
                    items = featureUpdates.map((update, index) => (
                        <div key={index} className="flex items-start justify-between p-3 rounded-md border bg-muted/50">
                            <div>
                                <p className="font-medium">{update.title}</p>
                                <p className="text-sm text-muted-foreground">{update.content}</p>
                                <p className="text-xs text-muted-foreground mt-1">{update.time}</p>
                            </div>
                            <StarRating onRate={(rating) => handleRateFeature(update.title, rating)} />
                        </div>
                    ));
                    break;
                case 'announcements':
                     items = announcements.length > 0 ? announcements.map((announcement) => (
                        <div key={announcement.id} className="flex items-start justify-between p-3 rounded-md border bg-muted/50">
                            <div>
                                <p className="font-medium">{announcement.title}</p>
                                <p className="text-sm text-muted-foreground">{announcement.content}</p>
                                <p className="text-xs text-muted-foreground mt-1">{announcement.time}</p>
                            </div>
                        </div>
                    )) : <p className="text-center text-muted-foreground p-4">No announcements.</p>;
                    break;
                 case 'support':
                    return supportTickets.map(ticket => (
                        <Card key={ticket.id} className="bg-muted/50">
                            <CardHeader>
                                <CardTitle className="text-base">{ticket.subject}</CardTitle>
                                <CardDescription>Last update: {ticket.lastUpdate} - Status: {ticket.status}</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4 max-h-64 overflow-y-auto pr-4">
                                {ticket.messages.map((msg, index) => (
                                    <div key={index}>
                                        <p className="text-xs font-semibold text-muted-foreground">{msg.from} &middot; {msg.time}</p>
                                        <p className="text-sm">{msg.content}</p>
                                    </div>
                                ))}
                            </CardContent>
                             <CardFooter>
                                <SupportReplyForm onSend={handleNewSupportMessage} />
                            </CardFooter>
                        </Card>
                    ));
                default:
                    return null;
            }
             return <div className="space-y-2">{items}</div>;
        }

        // Default chat message rendering
        return activeChannel.messages.map((message, index) => (
            <div
                key={index}
                className={`flex items-start gap-3 ${
                message.role === "user" ? "justify-end" : ""
                }`}
            >
                {message.role === "agent" && (
                <Avatar className="h-8 w-8">
                    <AvatarFallback><Bot /></AvatarFallback>
                </Avatar>
                )}
                <div
                    className={`rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
                        message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                    dangerouslySetInnerHTML={{ __html: message.content.replace(/\n/g, '<br />') }}
                />

                {message.role === "user" && (
                <Avatar className="h-8 w-8">
                    <AvatarFallback><User /></AvatarFallback>
                </Avatar>
                )}
            </div>
        ));
    };
    
    const renderInputArea = () => {
        if (!activeChannel) return null;
        switch(activeChannel.id) {
            case 'announcements':
                if (effectiveRole === 'Super Admin' || effectiveRole === 'Admin') {
                    return <AnnouncementForm companyId={companyId} onPost={fetchAnnouncements} />;
                }
                return <div className="p-4 text-center text-sm text-muted-foreground">You do not have permission to post announcements.</div>;
            case 'support':
                // The reply form is now inside each ticket card.
                return null;
            case 'transactions':
            case 'features':
                 return <div className="p-4 text-center text-sm text-muted-foreground">This is a read-only channel.</div>
            default: // general channel
                return (
                    <div className="space-y-2">
                        <Button variant="outline" size="sm" className="w-full justify-start" onClick={handleExplainPage}>
                            <HelpCircle className="mr-2 h-4 w-4" />
                            Explain this page to me
                        </Button>
                        <form onSubmit={handleSend} className="relative">
                            <Input
                                placeholder={`Message #${activeChannel?.name || 'general'}`}
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={handleKeyPress}
                                className="pr-10"
                            />
                            <Button
                                type="submit"
                                size="icon"
                                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                                disabled={!input || isLoading}
                            >
                                <CornerDownLeft className="h-4 w-4" />
                            </Button>
                        </form>
                    </div>
                )
        }
    }

    return (
        <div className="flex-1 flex flex-col">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                         <div className="relative">
                            <Bot className="h-5 w-5" />
                            {activeChannel?.unread && activeChannel.unread > 0 && (
                                <span className="absolute -top-1 -right-1 flex h-3 w-3 items-center justify-center rounded-full bg-destructive text-[8px] text-destructive-foreground">
                                    {activeChannel.unread}
                                </span>
                            )}
                        </div>
                        <CardTitle>Communications Hub</CardTitle>
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 md:hidden" onClick={() => setIsSidebarOpen(prev => !prev)}>
                        <PanelLeft className="h-4 w-4"/>
                    </Button>
                </div>
                <CardDescription>
                    Ask the AI, view notifications, and connect with support.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-4 min-h-0">
                <ScrollArea className="flex-1 pr-4 -mr-4">
                    <div className="space-y-4">
                        {renderChannelContent()}
                        {isLoading && (
                            <div className="flex items-start gap-3">
                                <Avatar className="h-8 w-8">
                                    <AvatarFallback><Bot /></AvatarFallback>
                                </Avatar>
                                <div className="rounded-lg px-3 py-2 text-sm bg-muted">
                                    Thinking...
                                </div>
                            </div>
                        )}
                    </div>
                </ScrollArea>
                <div className="border-t pt-4">
                    {renderInputArea()}
                </div>
            </CardContent>
        </div>
    );
}

const Sidebar = ({ channels, activeChannelId, setActiveChannelId, isSidebarOpen }: {
    channels: Channel[];
    activeChannelId: string;
    setActiveChannelId: (id: string) => void;
    isSidebarOpen: boolean;
}) => (
    <div className={cn("border-r flex-col bg-muted/50", isSidebarOpen ? "flex w-56" : "hidden md:flex md:w-56")}>
        <div className="p-4 border-b">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                    <MessageSquare className="h-5 w-5"/>
                    Channels
                </h2>
            </div>
        </div>
        <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
                <p className="px-2 text-xs font-semibold text-muted-foreground tracking-wider">AI Assistant</p>
                 <Button 
                    key="general"
                    variant="ghost" 
                    className={cn(
                        "w-full justify-start text-muted-foreground",
                        activeChannelId === 'general' && "bg-background text-foreground"
                    )}
                    onClick={() => setActiveChannelId('general')}
                >
                    <Hash className="mr-2 h-4 w-4"/>
                    <span className="flex-1 truncate">general</span>
                </Button>
                <p className="px-2 pt-2 text-xs font-semibold text-muted-foreground tracking-wider">Notifications</p>
                {channels.filter(c => c.id !== 'general').map(channel => (
                    <Button 
                        key={channel.id}
                        variant="ghost" 
                        className={cn(
                            "w-full justify-start text-muted-foreground",
                            activeChannelId === channel.id && "bg-background text-foreground"
                        )}
                        onClick={() => setActiveChannelId(channel.id)}
                    >
                        <Hash className="mr-2 h-4 w-4"/>
                        <span className="flex-1 truncate">{channel.name}</span>
                        {channel.unread && channel.unread > 0 && (
                            <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                                {channel.unread}
                            </span>
                        )}
                    </Button>
                ))}
            </div>
        </ScrollArea>
    </div>
);

const AiChatBoxComponent = ({ isSheet = false }: { isSheet?: boolean }) => {
  const pathname = usePathname();
  const { transactionNotifications } = useNotifications();
  const { toast } = useToast();
  const { companyId, user } = useUser();

  const [channels, setChannels] = useState<Channel[]>([
      { id: 'general', name: 'general', messages: [{ role: 'agent', content: 'Ask me anything!' }] },
      { id: 'transactions', name: 'transactions', unread: transactionNotifications.length, messages: [] },
      { id: 'features', name: 'features', messages: [] },
      { id: 'announcements', name: 'announcements', messages: [] },
      { id: 'support', name: 'support', messages: [] },
  ]);
  const [activeChannelId, setActiveChannelId] = useState('general');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  React.useEffect(() => {
    setChannels(prev => prev.map(c => c.id === 'transactions' ? {...c, unread: transactionNotifications.length} : c));
  }, [transactionNotifications]);
  

  const handleNewMessage = async (userMessage: Message) => {
    if (activeChannelId !== 'general') return;

    setChannels(prev => prev.map(c => c.id === activeChannelId ? {...c, messages: [...c.messages, userMessage]} : c));
    setIsLoading(true);

    try {
        let agentMessage: Message;
        let query = userMessage.content.toLowerCase();
        let pageContext = formatPathname(pathname);
        
        if (query === 'explain this page to me.') {
            query = 'explain this page';
        }

        const isRationaleQuery = query.startsWith('how do i') || query.startsWith('what is') || query.startsWith('why');
        if (isRationaleQuery) {
            addAuditLog({
                companyId: companyId!,
                user: user?.email || 'user@example.com',
                action: 'AI_RATIONALE_ANSWERED',
                entityType: 'AI Assistant',
                entityId: 'chat',
                details: `User asked: "${userMessage.content}"`,
            });
        }

        if (query.includes('who') || query.includes('what did') || query.includes('show me actions by')) {
            const result = await queryAuditTrailFlow({ query: userMessage.content }, { auth: { companyId } });
            const formattedResult = result.logs.length > 0
                ? "Here's what I found in the audit trail:\n" + result.logs.map(log => 
                    `- On ${format(new Date(log.timestamp), 'PPp')}, **${log.user}** performed **${log.action}** on ${log.entityType} (${log.entityId}): *"${log.details}"*`
                  ).join('\n')
                : "I couldn't find any matching activity in the audit trail.";
            agentMessage = { role: "agent", content: formattedResult };
        } else {
            const result = await generateReportFromQuery({ query, pageContext });
            agentMessage = { role: "agent", content: result.report };
        }
        setChannels(prev => prev.map(c => c.id === activeChannelId ? {...c, messages: [...c.messages, agentMessage]} : c));
    } catch (error) {
        console.error("AI Error:", error);
        const errorMessage: Message = { role: "agent", content: "Sorry, I encountered an error trying to answer that." };
        setChannels(prev => prev.map(c => c.id === activeChannelId ? {...c, messages: [...c.messages, errorMessage]} : c));
    } finally {
        setIsLoading(false);
    }
  };

  const handleNewSupportMessage = (message: string) => {
      // In a real app, this would send the message to a backend service.
      console.log("New support message:", message, "for company:", companyId, "from user:", user?.id);
      toast({
          title: "Support Message Sent",
          description: "Our team will get back to you shortly."
      })
  }

  const activeChannel = channels.find(c => c.id === activeChannelId);
  
  const ChatLayout = () => (
     <div className="flex h-full">
        <Sidebar channels={channels} activeChannelId={activeChannelId} setActiveChannelId={setActiveChannelId} isSidebarOpen={isSidebarOpen} />
        <ChatArea 
            activeChannel={activeChannel}
            isLoading={isLoading}
            handleNewMessage={handleNewMessage}
            handleNewSupportMessage={handleNewSupportMessage}
            setIsSidebarOpen={setIsSidebarOpen}
        />
    </div>
  )

  if (isSheet) {
    return <ChatLayout />;
  }

  return (
    <Card className="h-[calc(100vh-200px)] flex flex-col">
       <ChatLayout />
    </Card>
  );
}


export const AiChatBox = (props: { isSheet?: boolean }) => (
    <NotificationProvider>
        <AiChatBoxComponent {...props} />
    </NotificationProvider>
)

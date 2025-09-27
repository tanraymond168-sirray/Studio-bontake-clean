
"use client";

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Bot, X } from "lucide-react";
import { useState, useEffect } from "react";
import { AiChatBox } from "@/app/(app)/dashboard/_components/ai-chat-box";
import { cn } from "@/lib/utils";

export function FloatingAiChat() {
    const [isOpen, setIsOpen] = useState(false);
    const [showCallout, setShowCallout] = useState(false);

    useEffect(() => {
        const calloutTimer = setTimeout(() => {
            setShowCallout(true);
        }, 3000); // Show callout after 3 seconds

        return () => {
            clearTimeout(calloutTimer);
        };
    }, []);

    useEffect(() => {
        if (isOpen) {
            setShowCallout(false);
        }
    }, [isOpen]);

    return (
        <>
            <div className="fixed bottom-6 right-6 z-50">
                 {showCallout && (
                    <div className="absolute bottom-full right-0 mb-3 w-max animate-in fade-in-0 slide-in-from-bottom-2 duration-500">
                        <div className="relative rounded-lg bg-primary py-2 px-4 text-sm font-medium text-primary-foreground shadow-lg">
                            <button 
                                onClick={() => setShowCallout(false)}
                                className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-primary-foreground text-primary flex items-center justify-center"
                            >
                                <X className="h-3 w-3" />
                                <span className="sr-only">Dismiss</span>
                            </button>
                            <span>Ask me anything!</span>
                             <div className="absolute bottom-[-4px] right-4 h-2 w-2 rotate-45 bg-primary" />
                        </div>
                    </div>
                )}
                <Button 
                    className="h-14 w-14 rounded-full shadow-lg relative bg-primary hover:bg-primary/90 text-primary-foreground"
                    size="icon"
                    onClick={() => setIsOpen(true)}
                >
                    <span className="animate-ping-slow absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                    <Bot className="h-7 w-7" />
                </Button>
            </div>
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
                <SheetContent className="w-full sm:max-w-2xl p-0">
                    <SheetHeader className="sr-only">
                        <SheetTitle>AI Assistant</SheetTitle>
                        <SheetDescription>
                            Your intelligent assistant for all things finance.
                        </SheetDescription>
                    </SheetHeader>
                    <AiChatBox isSheet={true} />
                </SheetContent>
            </Sheet>
        </>
    )
}

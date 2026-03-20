'use client';

import { Bell } from "lucide-react";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/shared/components/ui/popover";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";

// Mock notifications for now
const MOCK_NOTIFICATIONS = [
    { id: 1, title: "New Shift Assigned", description: "You have a new shift at Downtown Grill on Friday.", time: "2h ago", unread: true },
    { id: 2, title: "Swap Request Approved", description: "Your swap with John Doe has been approved by the manager.", time: "5h ago", unread: false },
];

export function NotificationCenter() {
    const unreadCount = MOCK_NOTIFICATIONS.filter(n => n.unread).length;

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                        <Badge className="absolute -right-1 -top-1 h-5 w-5 justify-center rounded-full p-0 text-[10px]">
                            {unreadCount}
                        </Badge>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-0">
                <div className="flex items-center justify-between border-b px-4 py-3">
                    <h4 className="text-sm font-semibold">Notifications</h4>
                    {unreadCount > 0 && (
                        <Button variant="ghost" size="sm" className="h-auto px-2 py-1 text-xs text-primary">
                            Mark all as read
                        </Button>
                    )}
                </div>
                <div className="max-h-[300px] overflow-y-auto">
                    {MOCK_NOTIFICATIONS.length > 0 ? (
                        MOCK_NOTIFICATIONS.map((n) => (
                            <div key={n.id} className={`flex flex-col gap-1 border-b px-4 py-3 last:border-0 hover:bg-muted transition-colors ${n.unread ? 'bg-muted/50' : ''}`}>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">{n.title}</span>
                                    <span className="text-[10px] text-muted-foreground">{n.time}</span>
                                </div>
                                <p className="text-xs text-muted-foreground line-clamp-2">{n.description}</p>
                            </div>
                        ))
                    ) : (
                        <div className="flex flex-col items-center justify-center py-8 text-center">
                            <Bell className="h-8 w-8 text-muted-foreground/30 mb-2" />
                            <p className="text-sm text-muted-foreground">No notifications yet</p>
                        </div>
                    )}
                </div>
                <div className="border-t px-4 py-2">
                    <Button variant="ghost" size="sm" className="w-full text-xs text-muted-foreground">
                        View all notifications
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
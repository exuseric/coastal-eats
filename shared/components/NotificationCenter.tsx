'use client';

import { Bell, CheckCircle2 } from "lucide-react";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/shared/components/ui/popover";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { formatDistanceToNow, parseISO } from "date-fns";
import { markAsReadAction, markAllAsReadAction } from "@/shared/actions/notification-actions";
import { toast } from "sonner";
import Link from "next/link";

interface Notification {
    id: string;
    title: string;
    message: string;
    link?: string | null;
    read: boolean;
    createdAt: string;
}

interface NotificationCenterProps {
    notifications: Notification[];
}

export function NotificationCenter({ notifications }: NotificationCenterProps) {
    const unreadCount = notifications.filter(n => !n.read).length;

    const handleMarkAsRead = async (id: string) => {
        try {
            await markAsReadAction(id);
        } catch (error) {
            toast.error("Failed to mark notification as read");
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            await markAllAsReadAction();
            toast.success("All notifications marked as read");
        } catch (error) {
            toast.error("Failed to mark all as read");
        }
    };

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
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-auto px-2 py-1 text-xs text-primary"
                            onClick={handleMarkAllAsRead}
                        >
                            Mark all as read
                        </Button>
                    )}
                </div>
                <div className="max-h-[300px] overflow-y-auto">
                    {notifications.length > 0 ? (
                        notifications.map((n) => (
                            <div 
                                key={n.id} 
                                className={`flex flex-col gap-1 border-b px-4 py-3 last:border-0 hover:bg-muted transition-colors cursor-pointer ${!n.read ? 'bg-muted/50' : ''}`}
                                onClick={() => !n.read && handleMarkAsRead(n.id)}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">{n.title}</span>
                                    <span className="text-[10px] text-muted-foreground">
                                        {formatDistanceToNow(parseISO(n.createdAt), { addSuffix: true })}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                                {n.link && (
                                    <Link 
                                        href={n.link} 
                                        className="text-[10px] text-primary font-bold mt-1 uppercase"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        View Details
                                    </Link>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="flex flex-col items-center justify-center py-8 text-center">
                            <Bell className="h-8 w-8 text-muted-foreground/30 mb-2" />
                            <p className="text-sm text-muted-foreground">No notifications yet</p>
                        </div>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}
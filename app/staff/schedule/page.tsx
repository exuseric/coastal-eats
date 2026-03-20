'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { format, parseISO } from "date-fns";
import { Clock, MapPin, ArrowDownToLine, Loader2, Calendar } from "lucide-react";
import { getAssignedShiftsAction, requestDropAction, getStaffSwapRequestsAction } from '@/features/scheduling/actions/marketplace-actions';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import Link from 'next/link';

export default function StaffSchedulePage() {
    const [shifts, setShifts] = React.useState<any[]>([]);
    const [requests, setRequests] = React.useState<any[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isDropping, setIsDropping] = React.useState<string | null>(null);

    const loadData = React.useCallback(async () => {
        setIsLoading(true);
        try {
            const [shiftData, requestData] = await Promise.all([
                getAssignedShiftsAction(),
                getStaffSwapRequestsAction(),
            ]);
            setShifts(shiftData);
            setRequests(requestData);
        } catch (error) {
            console.error('Failed to load data:', error);
            toast.error('Failed to load your schedule');
        } finally {
            setIsLoading(false);
        }
    }, []);

    React.useEffect(() => {
        loadData();
    }, [loadData]);

    const handleDrop = async (shiftId: string) => {
        if (!confirm('Are you sure you want to post this shift for drop? It will remain your responsibility until someone else picks it up.')) return;
        
        setIsDropping(shiftId);
        try {
            await requestDropAction(shiftId);
            toast.success('Shift posted for drop');
            loadData(); // Refresh
        } catch (error: any) {
            toast.error(error.message || 'Failed to request drop');
        } finally {
            setIsDropping(null);
        }
    };

    return (
        <div className="flex flex-col gap-10">
            <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">My Schedule</h1>
                        <p className="text-muted-foreground">
                            View your assigned shifts and manage your availability.
                        </p>
                    </div>
                    <Button variant="default" asChild>
                        <Link href="/staff/marketplace">Marketplace</Link>
                    </Button>
                </div>

                {isLoading ? (
                    <div className="flex items-center justify-center min-h-[200px]">
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground/20" />
                    </div>
                ) : shifts.length === 0 ? (
                    <Card className="flex flex-col items-center justify-center py-24 text-center border-dashed border-2 bg-muted/20 rounded-3xl">
                        <CardHeader>
                            <CardTitle className="text-xl">No assigned shifts</CardTitle>
                            <CardDescription className="max-w-xs mx-auto">
                                You don't have any shifts assigned for the upcoming week. Visit the marketplace to find available hours.
                            </CardDescription>
                        </CardHeader>
                        <Button variant="outline" asChild>
                            <Link href="/staff/marketplace">Go to Marketplace</Link>
                        </Button>
                    </Card>
                ) : (
                    <div className="grid gap-4">
                        {shifts.map((shift) => {
                            const hasPendingRequest = requests.some(r => r.shiftId === shift.id && r.status === 'pending');
                            return (
                                <Card key={shift.id} className="overflow-hidden border-outline-variant/30 hover:bg-muted/10 transition-colors">
                                    <div className="flex flex-col md:flex-row">
                                        <div className="w-full md:w-48 bg-muted/30 p-4 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-border/50">
                                            <span className="text-xs font-bold uppercase tracking-tighter text-muted-foreground">
                                                {format(parseISO(shift.startTime), "EEEE")}
                                            </span>
                                            <span className="text-2xl font-black">
                                                {format(parseISO(shift.startTime), "MMM d")}
                                            </span>
                                        </div>
                                        <CardContent className="flex-1 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                                            <div className="space-y-3">
                                                <div className="flex items-center gap-2">
                                                    <h3 className="font-bold text-lg">{shift.locationName}</h3>
                                                    <Badge variant="secondary" className="text-[10px] font-black uppercase">
                                                        {shift.skillName || 'General'}
                                                    </Badge>
                                                    {hasPendingRequest && (
                                                        <Badge variant="outline" className="text-[10px] border-amber-200 bg-amber-50 text-amber-700 font-bold uppercase">
                                                            Pending Drop
                                                        </Badge>
                                                    )}
                                                </div>
                                                <div className="flex flex-wrap gap-x-6 gap-y-2">
                                                    <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
                                                        <Clock className="h-4 w-4 text-primary" />
                                                        {format(parseISO(shift.startTime), "h:mm a")} - {format(parseISO(shift.endTime), "h:mm a")}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
                                                        <MapPin className="h-4 w-4 text-primary" />
                                                        {shift.locationName}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                {!hasPendingRequest && (
                                                    <Button 
                                                        variant="outline" 
                                                        size="sm" 
                                                        className="text-xs font-bold uppercase tracking-widest h-9"
                                                        onClick={() => handleDrop(shift.id)}
                                                        disabled={isDropping === shift.id}
                                                    >
                                                        {isDropping === shift.id ? (
                                                            <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                                                        ) : (
                                                            <ArrowDownToLine className="mr-2 h-3 w-3" />
                                                        )}
                                                        Drop Shift
                                                    </Button>
                                                )}
                                                {hasPendingRequest && (
                                                    <span className="text-xs text-amber-600 font-bold italic">Awaiting pick-up...</span>
                                                )}
                                            </div>
                                        </CardContent>
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </div>

            {requests.length > 0 && (
                <div className="flex flex-col gap-6">
                    <h2 className="text-2xl font-bold tracking-tight">Request History</h2>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {requests.map((request) => (
                            <Card key={request.id} className="p-4 border-outline-variant/30 flex flex-col gap-3">
                                <div className="flex justify-between items-center">
                                    <Badge 
                                        variant={
                                            request.status === 'pending' ? 'outline' : 
                                            request.status === 'approved' || request.status === 'accepted' ? 'default' : 
                                            'destructive'
                                        }
                                        className="text-[10px] font-black uppercase"
                                    >
                                        {request.status}
                                    </Badge>
                                    <span className="text-[10px] text-muted-foreground font-medium">
                                        Requested {format(parseISO(request.createdAt), "MMM d")}
                                    </span>
                                </div>
                                <div className="space-y-1">
                                    <p className="font-bold text-sm line-clamp-1">{request.locationName}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {format(parseISO(request.startTime), "EEE, MMM d • h:mm a")}
                                    </p>
                                </div>
                            </Card>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

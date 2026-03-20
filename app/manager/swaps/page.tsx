'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { format, parseISO } from "date-fns";
import { ArrowRightLeft, Check, X, Loader2, Clock, User, MapPin } from "lucide-react";
import { getPendingSwapsAction, approveSwapAction, rejectSwapAction } from '@/features/scheduling/actions/swap-actions';
import { toast } from 'sonner';

export default function ManagerSwapsPage() {
    const [swaps, setSwaps] = React.useState<any[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isProcessing, setIsProcessing] = React.useState<string | null>(null);

    const loadSwaps = React.useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await getPendingSwapsAction();
            setSwaps(data);
        } catch (error) {
            console.error('Failed to load pending swaps:', error);
            toast.error('Failed to load pending requests');
        } finally {
            setIsLoading(false);
        }
    }, []);

    React.useEffect(() => {
        loadSwaps();
    }, [loadSwaps]);

    const handleApprove = async (swapId: string) => {
        setIsProcessing(swapId);
        try {
            await approveSwapAction(swapId);
            toast.success('Request approved successfully');
            loadSwaps();
        } catch (error: any) {
            toast.error(error.message || 'Failed to approve request');
        } finally {
            setIsProcessing(null);
        }
    };

    const handleReject = async (swapId: string) => {
        setIsProcessing(swapId);
        try {
            await rejectSwapAction(swapId);
            toast.success('Request rejected');
            loadSwaps();
        } catch (error: any) {
            toast.error(error.message || 'Failed to reject request');
        } finally {
            setIsProcessing(null);
        }
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Swap Requests</h1>
                    <p className="text-muted-foreground">
                        Review and manage pending shift swap and drop requests.
                    </p>
                </div>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center min-h-[400px]">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground/20" />
                </div>
            ) : swaps.length === 0 ? (
                <Card className="flex flex-col items-center justify-center py-24 text-center border-dashed border-2 bg-muted/20 rounded-3xl">
                    <CardHeader>
                        <CardTitle className="text-xl">No pending requests</CardTitle>
                        <CardDescription className="max-w-xs mx-auto">
                            All shift swap and drop requests have been processed.
                        </CardDescription>
                    </CardHeader>
                </Card>
            ) : (
                <div className="grid gap-6">
                    {swaps.map((swap) => {
                        const isDrop = !swap.targetUserId;
                        return (
                            <Card key={swap.id} className="overflow-hidden border-outline-variant/30">
                                <CardContent className="p-0">
                                    <div className="flex flex-col lg:flex-row">
                                        <div className="lg:w-1/3 bg-muted/30 p-6 flex flex-col gap-4 border-b lg:border-b-0 lg:border-r border-border/50">
                                            <div className="flex items-center justify-between">
                                                <Badge variant="outline" className="text-[10px] font-black uppercase tracking-widest bg-background">
                                                    {isDrop ? 'Drop Request' : 'Swap Request'}
                                                </Badge>
                                                <span className="text-[10px] text-muted-foreground font-medium uppercase">
                                                    Submitted {format(parseISO(swap.createdAt), "MMM d, h:mm a")}
                                                </span>
                                            </div>
                                            
                                            <div className="flex items-center gap-4">
                                                <div className="flex flex-col items-center gap-1 min-w-[100px]">
                                                    <User className="h-5 w-5 text-primary" />
                                                    <span className="text-xs font-bold text-center line-clamp-1">{swap.requestorName}</span>
                                                    <span className="text-[10px] text-muted-foreground uppercase font-black">Requestor</span>
                                                </div>
                                                
                                                {!isDrop && (
                                                    <>
                                                        <ArrowRightLeft className="h-4 w-4 text-muted-foreground shrink-0" />
                                                        <div className="flex flex-col items-center gap-1 min-w-[100px]">
                                                            <User className="h-5 w-5 text-primary" />
                                                            <span className="text-xs font-bold text-center line-clamp-1">{swap.targetUserName}</span>
                                                            <span className="text-[10px] text-muted-foreground uppercase font-black">Target</span>
                                                        </div>
                                                    </>
                                                )}
                                                
                                                {isDrop && (
                                                    <div className="flex-1 flex flex-col items-center justify-center p-3 rounded-xl border border-dashed border-muted-foreground/30 bg-muted/20">
                                                        <span className="text-[10px] text-muted-foreground font-bold uppercase text-center italic">Available in Marketplace</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex-1 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                                            <div className="space-y-4">
                                                <div className="space-y-1">
                                                    <h3 className="font-bold text-lg flex items-center gap-2">
                                                        <MapPin className="h-4 w-4 text-primary/70" />
                                                        {swap.locationName}
                                                    </h3>
                                                    <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
                                                        <Clock className="h-4 w-4 text-primary/70" />
                                                        {format(parseISO(swap.startTime), "EEEE, MMM d")}
                                                        <span className="mx-1">•</span>
                                                        {format(parseISO(swap.startTime), "h:mm a")} - {format(parseISO(swap.endTime), "h:mm a")}
                                                    </div>
                                                </div>
                                                
                                                <div className="p-3 rounded-lg bg-primary/5 border border-primary/10 text-[11px] text-primary font-medium italic">
                                                    "Requesting {isDrop ? 'to drop this shift.' : 'to swap this shift with ' + swap.targetUserName + '.'}"
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <Button 
                                                    variant="outline" 
                                                    className="border-destructive/20 text-destructive hover:bg-destructive/10 h-10 px-4 font-bold uppercase tracking-widest text-[10px]"
                                                    onClick={() => handleReject(swap.id)}
                                                    disabled={isProcessing === swap.id}
                                                >
                                                    {isProcessing === swap.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4 mr-2" />}
                                                    Reject
                                                </Button>
                                                <Button 
                                                    className="h-10 px-6 font-bold uppercase tracking-widest text-[10px]"
                                                    onClick={() => handleApprove(swap.id)}
                                                    disabled={isProcessing === swap.id}
                                                >
                                                    {isProcessing === swap.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4 mr-2" />}
                                                    Approve
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )
                    })}
                </div>
            )}
        </div>
    );
}

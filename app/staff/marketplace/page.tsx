'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { format, parseISO } from "date-fns";
import { Clock, MapPin, CheckCircle2, Loader2, RefreshCcw } from "lucide-react";
import { getMarketplaceShiftsAction, claimShiftAction } from '@/features/scheduling/actions/marketplace-actions';
import { toast } from 'sonner';

export default function StaffMarketplacePage() {
    const [shifts, setShifts] = React.useState<any[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isClaiming, setIsClaiming] = React.useState<string | null>(null);

    const loadShifts = React.useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await getMarketplaceShiftsAction();
            setShifts(data);
        } catch (error) {
            console.error('Failed to load marketplace shifts:', error);
            toast.error('Failed to load available shifts');
        } finally {
            setIsLoading(false);
        }
    }, []);

    React.useEffect(() => {
        loadShifts();
    }, [loadShifts]);

    const handleClaim = async (shiftId: string) => {
        setIsClaiming(shiftId);
        try {
            await claimShiftAction(shiftId);
            toast.success('Shift claimed successfully');
            loadShifts(); // Refresh
        } catch (error: any) {
            toast.error(error.message || 'Failed to claim shift');
        } finally {
            setIsClaiming(null);
        }
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Shift Marketplace</h1>
                    <p className="text-muted-foreground">
                        Browse and pick up available shifts at your certified locations.
                    </p>
                </div>
                <Button variant="outline" size="sm" onClick={loadShifts} disabled={isLoading}>
                    <RefreshCcw className={cn("mr-2 h-4 w-4", isLoading && "animate-spin")} />
                    Refresh
                </Button>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center min-h-[400px]">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground/20" />
                </div>
            ) : shifts.length === 0 ? (
                <Card className="flex flex-col items-center justify-center py-24 text-center border-dashed border-2 bg-muted/20 rounded-3xl">
                    <CardHeader>
                        <CardTitle className="text-xl">No shifts available</CardTitle>
                        <CardDescription className="max-w-xs mx-auto">
                            Check back later or check in with your manager if you're looking for extra hours.
                        </CardDescription>
                    </CardHeader>
                </Card>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {shifts.map((shift) => (
                        <Card key={shift.id} className="group overflow-hidden border-outline-variant/30 hover:shadow-md transition-all">
                            <CardHeader className="pb-3 bg-muted/30 border-b border-border/50">
                                <div className="flex justify-between items-start">
                                    <Badge variant={shift.isPremium ? "secondary" : "outline"} className="text-[10px] uppercase font-bold tracking-wider">
                                        {shift.skillName || 'General'}
                                    </Badge>
                                    {shift.isPremium && (
                                        <Badge variant="default" className="text-[10px] bg-amber-100 text-amber-700 border-amber-200">Premium</Badge>
                                    )}
                                </div>
                                <CardTitle className="text-lg mt-2 line-clamp-1">{shift.locationName}</CardTitle>
                            </CardHeader>
                            <CardContent className="pt-4 flex flex-col gap-4">
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
                                        <Clock className="h-4 w-4 shrink-0 text-primary/70" />
                                        <span>{format(parseISO(shift.startTime), "EEE, MMM d • h:mm a")} - {format(parseISO(shift.endTime), "h:mm a")}</span>
                                    </div>
                                    <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
                                        <MapPin className="h-4 w-4 shrink-0 text-primary/70" />
                                        <span>{shift.locationName}</span>
                                    </div>
                                </div>

                                <Button 
                                    className="w-full font-bold uppercase tracking-wider text-xs"
                                    disabled={isClaiming === shift.id}
                                    onClick={() => handleClaim(shift.id)}
                                >
                                    {isClaiming === shift.id ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    ) : (
                                        <CheckCircle2 className="mr-2 h-4 w-4" />
                                    )}
                                    Pick Up Shift
                                </Button>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}

import { cn } from '@/shared/lib/utils';

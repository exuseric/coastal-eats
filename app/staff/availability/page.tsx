'use client';

import * as React from 'react';
import { getAvailabilityAction, updateAvailabilityAction, deleteAvailabilityAction } from '@/features/users/actions/availability-actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { Badge } from '@/shared/components/ui/badge';
import { Clock, Plus, Trash2, Calendar, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { AvailabilityDialog } from '@/features/users/components/AvailabilityDialog';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function AvailabilityPage() {
    const [availability, setAvailability] = React.useState<any[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isDialogOpen, setIsDialogOpen] = React.useState(false);

    const loadAvailability = React.useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await getAvailabilityAction();
            setAvailability(data);
        } catch (error) {
            console.error('Failed to load availability:', error);
            toast.error('Failed to load availability');
        } finally {
            setIsLoading(false);
        }
    }, []);

    React.useEffect(() => {
        loadAvailability();
    }, [loadAvailability]);

    const handleDelete = async (id: string) => {
        try {
            await deleteAvailabilityAction(id);
            toast.success('Availability rule deleted');
            loadAvailability();
        } catch (error) {
            toast.error('Failed to delete rule');
        }
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">My Availability</h1>
                    <p className="text-muted-foreground">
                        Manage your weekly recurring availability and specific date overrides.
                    </p>
                </div>
                <Button onClick={() => setIsDialogOpen(true)} disabled={isLoading}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Rule
                </Button>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center min-h-[400px]">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground/20" />
                </div>
            ) : (
                <div className="grid gap-6 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Recurring Weekly Availability</CardTitle>
                            <CardDescription>Rules that apply every week.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {availability.filter(a => a.dayOfWeek !== null).map((rule) => (
                                    <div key={rule.id} className="flex items-center justify-between p-3 border rounded-lg transition-colors hover:bg-muted/30">
                                        <div className="flex flex-col">
                                            <span className="font-semibold text-sm">{DAYS[rule.dayOfWeek]}</span>
                                            <span className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
                                                <Clock className="h-3 w-3" />
                                                {rule.startTime.slice(0, 5)} - {rule.endTime.slice(0, 5)}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Badge variant={rule.isAvailable ? 'default' : 'destructive'} className="text-[10px] uppercase font-bold px-2 py-0">
                                                {rule.isAvailable ? 'Available' : 'Unavailable'}
                                            </Badge>
                                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(rule.id)}>
                                                <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive transition-colors" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                {availability.filter(a => a.dayOfWeek !== null).length === 0 && (
                                    <p className="text-sm text-muted-foreground italic text-center py-12 bg-muted/20 rounded-xl border border-dashed">
                                        No recurring rules set.
                                    </p>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Specific Date Overrides</CardTitle>
                            <CardDescription>One-off availability for specific dates.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {availability.filter(a => a.specificDate !== null).map((rule) => (
                                    <div key={rule.id} className="flex items-center justify-between p-3 border rounded-lg transition-colors hover:bg-muted/30">
                                        <div className="flex flex-col">
                                            <span className="font-semibold text-sm">{rule.specificDate}</span>
                                            <span className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
                                                <Calendar className="h-3 w-3" />
                                                {rule.startTime.slice(0, 5)} - {rule.endTime.slice(0, 5)}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Badge variant={rule.isAvailable ? 'default' : 'destructive'} className="text-[10px] uppercase font-bold px-2 py-0">
                                                {rule.isAvailable ? 'Available' : 'Unavailable'}
                                            </Badge>
                                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(rule.id)}>
                                                <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive transition-colors" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                {availability.filter(a => a.specificDate !== null).length === 0 && (
                                    <p className="text-sm text-muted-foreground italic text-center py-12 bg-muted/20 rounded-xl border border-dashed">
                                        No date-specific overrides set.
                                    </p>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            <AvailabilityDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                onSuccess={loadAvailability}
            />
        </div>
    );
}


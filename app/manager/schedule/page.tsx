'use client';

import * as React from 'react';
import { startOfISOWeek, format, isAfter, subHours } from 'date-fns';
import { WeekPicker } from '@/features/scheduling/components/WeekPicker';
import { LocationSelector } from '@/features/scheduling/components/LocationSelector';
import { SchedulerGrid } from '@/features/scheduling/components/SchedulerGrid';
import { getManageableLocationsAction } from '@/features/scheduling/actions/location-actions';
import { getShiftsAction } from '@/features/scheduling/actions/get-shifts-action';
import { publishWeekAction } from '@/features/scheduling/actions/shift-actions';
import { ShiftDialog } from '@/features/scheduling/components/ShiftDialog';
import { Button } from '@/shared/components/ui/button';
import { Plus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { ShiftFormValues } from '@/features/scheduling/schema';

export default function ManagerSchedulePage() {
    const [currentWeekStart, setCurrentWeekStart] = React.useState(startOfISOWeek(new Date()));
    const [selectedLocationId, setSelectedLocationId] = React.useState<string | null>(null);
    const [locations, setLocations] = React.useState<{ id: string; name: string; timezone: string }[]>([]);
    const [shifts, setShifts] = React.useState<any[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isPublishing, setIsPublishing] = React.useState(false);

    const selectedLocation = React.useMemo(
        () => locations.find(l => l.id === selectedLocationId),
        [locations, selectedLocationId]
    );
    const timezone = selectedLocation?.timezone || 'UTC';

    // Dialog state
    const [isDialogOpen, setIsDialogOpen] = React.useState(false);
    const [dialogInitialValues, setDialogInitialValues] = React.useState<(Partial<ShiftFormValues> & { id?: string; status?: string }) | undefined>(undefined);

    // Load locations initially
    React.useEffect(() => {
        async function loadLocations() {
            try {
                const data = await getManageableLocationsAction();
                setLocations(data);
                if (data.length > 0 && !selectedLocationId) {
                    setSelectedLocationId(data[0].id);
                }
            } catch (error) {
                console.error('Failed to load locations:', error);
                toast.error('Failed to load locations');
            }
        }
        loadLocations();
    }, []);

    // Load shifts whenever location or week changes
    const loadShifts = React.useCallback(async () => {
        if (!selectedLocationId) return;
        setIsLoading(true);
        try {
            const data = await getShiftsAction(selectedLocationId, currentWeekStart.toISOString());
            setShifts(data);
        } catch (error) {
            console.error('Failed to load shifts:', error);
            toast.error('Failed to load shifts');
        } finally {
            setIsLoading(false);
        }
    }, [selectedLocationId, currentWeekStart]);

    React.useEffect(() => {
        loadShifts();
    }, [loadShifts]);

    const handleNewShift = () => {
        setDialogInitialValues({
            locationId: selectedLocationId || '',
            startTime: format(new Date(), "yyyy-MM-dd'T'HH:00"),
            endTime: format(new Date(Date.now() + 4 * 60 * 60 * 1000), "yyyy-MM-dd'T'HH:00"),
            headcountNeeded: 1,
        });
        setIsDialogOpen(true);
    };

    const handleCellClick = (date: Date) => {
        const startTime = new Date(date);
        startTime.setHours(9, 0, 0, 0); // Default to 9 AM
        const endTime = new Date(date);
        endTime.setHours(17, 0, 0, 0); // Default to 5 PM

        setDialogInitialValues({
            locationId: selectedLocationId || '',
            startTime: format(startTime, "yyyy-MM-dd'T'HH:mm"),
            endTime: format(endTime, "yyyy-MM-dd'T'HH:mm"),
            headcountNeeded: 1,
        });
        setIsDialogOpen(true);
    };

    const handleShiftClick = (shift: any) => {
        // Enforce 48h cutoff for editing published shifts
        if (shift.status === 'published') {
            const cutoffTime = subHours(new Date(shift.startTime), 48);
            if (new Date() > cutoffTime) {
                toast.error('Cannot edit published shifts within 48 hours of start');
                return;
            }
        }

        setDialogInitialValues({
            id: shift.id,
            locationId: shift.locationId,
            skillId: shift.skillId,
            status: shift.status,
            startTime: format(new Date(shift.startTime), "yyyy-MM-dd'T'HH:mm"),
            endTime: format(new Date(shift.endTime), "yyyy-MM-dd'T'HH:mm"),
            headcountNeeded: shift.headcountNeeded,
        });
        setIsDialogOpen(true);
    };

    const handlePublishWeek = async () => {
        if (!selectedLocationId) return;

        const unpublishedCount = shifts.filter(s => s.status === 'draft').length;
        if (!confirm(`Are you sure you want to publish ${unpublishedCount} draft shifts for this week?`)) return;

        setIsPublishing(true);
        try {
            await publishWeekAction(selectedLocationId, currentWeekStart.toISOString());
            toast.success('Week schedule published successfully');
            loadShifts();
        } catch (error: any) {
            toast.error(error.message || 'Failed to publish schedule');
        } finally {
            setIsPublishing(false);
        }
    };

    const hasUnpublishedShifts = React.useMemo(() => {
        return shifts.some(s => s.status === 'draft');
    }, [shifts]);

    if (!selectedLocationId && !isLoading && locations.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] text-center gap-4">
                <p className="text-muted-foreground">You don't have access to any locations.</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Shift Builder</h1>
                    <p className="text-muted-foreground">
                        Manage and publish schedules for your locations.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button onClick={handleNewShift}>
                        <Plus className="mr-2 h-4 w-4" />
                        New Shift
                    </Button>
                    <Button 
                        variant="outline" 
                        onClick={handlePublishWeek}
                        disabled={isPublishing || shifts.length === 0 || !hasUnpublishedShifts}
                    >
                        {isPublishing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Publish Week
                    </Button>
                </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-center gap-4 bg-muted/50 p-4 rounded-xl border">
                <LocationSelector
                    locations={locations}
                    selectedLocationId={selectedLocationId}
                    onLocationChange={setSelectedLocationId}
                />
                <div className="hidden md:block w-px h-8 bg-border" />
                <WeekPicker
                    currentWeekStart={currentWeekStart}
                    onWeekChange={setCurrentWeekStart}
                />
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center min-h-[400px]">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground/20" />
                </div>
            ) : (
                <SchedulerGrid
                    weekStart={currentWeekStart}
                    shifts={shifts}
                    timeZone={timezone}
                    onShiftClick={handleShiftClick}
                    onEmptyCellClick={handleCellClick}
                    onRefresh={loadShifts}
                />
            )}

            <ShiftDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                initialValues={dialogInitialValues}
                onSuccess={loadShifts}
            />
        </div>
    );
}

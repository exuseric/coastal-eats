'use client';

import * as React from 'react';
import { useForm } from '@tanstack/react-form';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/shared/components/ui/dialog';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { updateAvailabilityAction } from '@/features/users/actions/availability-actions';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface AvailabilityDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess?: () => void;
}

const DAYS = [
    { label: 'Sunday', value: 0 },
    { label: 'Monday', value: 1 },
    { label: 'Tuesday', value: 2 },
    { label: 'Wednesday', value: 3 },
    { label: 'Thursday', value: 4 },
    { label: 'Friday', value: 5 },
    { label: 'Saturday', value: 6 },
];

export function AvailabilityDialog({ open, onOpenChange, onSuccess }: AvailabilityDialogProps) {
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [type, setType] = React.useState<'recurring' | 'specific'>('recurring');

    const form = useForm({
        defaultValues: {
            dayOfWeek: 1,
            specificDate: '',
            startTime: '09:00',
            endTime: '17:00',
            isAvailable: true,
        },
        onSubmit: async ({ value }) => {
            setIsSubmitting(true);
            try {
                await updateAvailabilityAction({
                    dayOfWeek: type === 'recurring' ? value.dayOfWeek : null,
                    specificDate: type === 'specific' ? value.specificDate : null,
                    startTime: value.startTime + ':00',
                    endTime: value.endTime + ':00',
                    isAvailable: value.isAvailable,
                });
                toast.success('Availability rule added');
                onSuccess?.();
                onOpenChange(false);
            } catch (error) {
                toast.error('Failed to add rule');
            } finally {
                setIsSubmitting(false);
            }
        },
    });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add Availability Rule</DialogTitle>
                    <DialogDescription>
                        Set when you are available or unavailable for shifts.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex gap-2 p-1 bg-muted rounded-lg mb-4">
                    <Button
                        variant={type === 'recurring' ? 'secondary' : 'ghost'}
                        size="sm"
                        className="flex-1 text-xs"
                        onClick={() => setType('recurring')}
                    >
                        Recurring
                    </Button>
                    <Button
                        variant={type === 'specific' ? 'secondary' : 'ghost'}
                        size="sm"
                        className="flex-1 text-xs"
                        onClick={() => setType('specific')}
                    >
                        Specific Date
                    </Button>
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        form.handleSubmit();
                    }}
                    className="space-y-4"
                >
                    {type === 'recurring' ? (
                        <form.Field
                            name="dayOfWeek"
                            children={(field) => (
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium">Day of Week</label>
                                    <select
                                        value={field.state.value}
                                        onChange={(e) => field.handleChange(parseInt(e.target.value, 10))}
                                        className="input w-full"
                                    >
                                        {DAYS.map((day) => (
                                            <option key={day.value} value={day.value}>
                                                {day.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}
                        />
                    ) : (
                        <form.Field
                            name="specificDate"
                            children={(field) => (
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium">Date</label>
                                    <Input
                                        type="date"
                                        value={field.state.value}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                        required
                                    />
                                </div>
                            )}
                        />
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <form.Field
                            name="startTime"
                            children={(field) => (
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium">Start Time</label>
                                    <Input
                                        type="time"
                                        value={field.state.value}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                        required
                                    />
                                </div>
                            )}
                        />
                        <form.Field
                            name="endTime"
                            children={(field) => (
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium">End Time</label>
                                    <Input
                                        type="time"
                                        value={field.state.value}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                        required
                                    />
                                </div>
                            )}
                        />
                    </div>

                    <form.Field
                        name="isAvailable"
                        children={(field) => (
                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    id="isAvailable"
                                    checked={field.state.value}
                                    onChange={(e) => field.handleChange(e.target.checked)}
                                    className="h-4 w-4 rounded border-gray-300"
                                />
                                <label htmlFor="isAvailable" className="text-sm font-medium">
                                    Available during this time
                                </label>
                            </div>
                        )}
                    />

                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Add Rule
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

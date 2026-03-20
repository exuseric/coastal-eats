'use client';

import * as React from 'react';
import { useForm } from '@tanstack/react-form';
import { zodValidator } from '@tanstack/zod-adapter';
import { shiftSchema, type ShiftFormValues } from '@/features/scheduling/schema';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { createShiftAction, updateShiftAction, deleteShiftAction } from '@/features/scheduling/actions/shift-actions';
import { getManageableLocationsAction } from '@/features/scheduling/actions/location-actions';
import { getSkillsAction } from '@/features/scheduling/actions/skill-actions';
import { toast } from 'sonner';
import { Loader2, Trash2 } from 'lucide-react';

interface ShiftFormProps {
    initialValues?: Partial<ShiftFormValues> & { id?: string; status?: string };
    onSuccess?: () => void;
    onCancel?: () => void;
}

export function ShiftForm({ initialValues, onSuccess, onCancel }: ShiftFormProps) {
    const [locations, setLocations] = React.useState<{ id: string; name: string }[]>([]);
    const [skills, setSkills] = React.useState<{ id: string; name: string }[]>([]);
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [isDeleting, setIsDeleting] = React.useState(false);

    // Lockout logic: Published shifts within 48h are not editable/deletable in this form
    const isLocked = React.useMemo(() => {
        if (!initialValues?.id || initialValues.status !== 'published' || !initialValues.startTime) return false;
        const startTime = new Date(initialValues.startTime).getTime();
        const cutoffTime = startTime - (48 * 60 * 60 * 1000);
        return Date.now() > cutoffTime;
    }, [initialValues]);

    React.useEffect(() => {
        async function loadData() {
            const [locs, skls] = await Promise.all([
                getManageableLocationsAction(),
                getSkillsAction(),
            ]);
            setLocations(locs);
            setSkills(skls);
        }
        loadData();
    }, []);

    const form = useForm({
        defaultValues: {
            locationId: initialValues?.locationId || '',
            skillId: initialValues?.skillId || null,
            startTime: initialValues?.startTime || '',
            endTime: initialValues?.endTime || '',
            headcountNeeded: initialValues?.headcountNeeded || 1,
        } as ShiftFormValues,
        validators: {
            onChange: shiftSchema,
        },
        onSubmit: async ({ value }) => {
            if (isLocked) {
                toast.error('Cannot edit published shifts within 48 hours of start');
                return;
            }
            setIsSubmitting(true);
            try {
                if (initialValues?.id) {
                    await updateShiftAction(initialValues.id, value);
                    toast.success('Shift updated successfully');
                } else {
                    await createShiftAction(value);
                    toast.success('Shift created successfully');
                }
                onSuccess?.();
            } catch (error: any) {
                toast.error(error.message || 'Failed to save shift');
            } finally {
                setIsSubmitting(false);
            }
        },
    });

    const handleDelete = async () => {
        if (!initialValues?.id) return;
        if (isLocked) {
            toast.error('Cannot delete published shifts within 48 hours of start');
            return;
        }

        if (!confirm('Are you sure you want to delete this shift?')) return;

        setIsDeleting(true);
        try {
            await deleteShiftAction(initialValues.id);
            toast.success('Shift deleted successfully');
            onSuccess?.();
        } catch (error: any) {
            toast.error(error.message || 'Failed to delete shift');
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                e.stopPropagation();
                form.handleSubmit();
            }}
            className="space-y-4 pt-4"
        >
            {isLocked && (
                <div className="bg-destructive/10 text-destructive text-xs p-3 rounded-lg border border-destructive/20 font-medium">
                    This shift is published and starts within 48 hours. It cannot be edited or deleted.
                </div>
            )}
            
            <form.Field
                name="locationId"
                children={(field) => (
                    <div className="space-y-1.5">
                        <label className="text-sm font-medium">Location</label>
                        <select
                            value={field.state.value}
                            onChange={(e) => field.handleChange(e.target.value)}
                            disabled={isLocked}
                            className="input w-full"
                        >
                            <option value="">Select location...</option>
                            {locations.map((loc) => (
                                <option key={loc.id} value={loc.id}>
                                    {loc.name}
                                </option>
                            ))}
                        </select>
                        {field.state.meta.errors.length > 0 && (
                            <p className="text-xs text-destructive">{field.state.meta.errors[0]?.toString()}</p>
                        )}
                    </div>
                )}
            />

            <form.Field
                name="skillId"
                children={(field) => (
                    <div className="space-y-1.5">
                        <label className="text-sm font-medium">Required Skill</label>
                        <select
                            value={field.state.value || ''}
                            onChange={(e) => field.handleChange(e.target.value || null)}
                            disabled={isLocked}
                            className="input w-full"
                        >
                            <option value="">No skill required</option>
                            {skills.map((skill) => (
                                <option key={skill.id} value={skill.id}>
                                    {skill.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            />

            <div className="grid grid-cols-2 gap-4">
                <form.Field
                    name="startTime"
                    children={(field) => (
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium">Start Time</label>
                            <Input
                                type="datetime-local"
                                value={field.state.value}
                                onChange={(e) => field.handleChange(e.target.value)}
                                disabled={isLocked}
                            />
                            {field.state.meta.errors.length > 0 && (
                                <p className="text-xs text-destructive">{field.state.meta.errors[0]?.toString()}</p>
                            )}
                        </div>
                    )}
                />

                <form.Field
                    name="endTime"
                    children={(field) => (
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium">End Time</label>
                            <Input
                                type="datetime-local"
                                value={field.state.value}
                                onChange={(e) => field.handleChange(e.target.value)}
                                disabled={isLocked}
                            />
                            {field.state.meta.errors.length > 0 && (
                                <p className="text-xs text-destructive">{field.state.meta.errors[0]?.toString()}</p>
                            )}
                        </div>
                    )}
                />
            </div>

            <form.Field
                name="headcountNeeded"
                children={(field) => (
                    <div className="space-y-1.5">
                        <label className="text-sm font-medium">Headcount Needed</label>
                        <Input
                            type="number"
                            min={1}
                            value={field.state.value}
                            onChange={(e) => field.handleChange(parseInt(e.target.value, 10))}
                            disabled={isLocked || !!initialValues?.id} // Cannot change headcount for existing individual shift
                        />
                        {!!initialValues?.id && (
                            <p className="text-[10px] text-muted-foreground italic">
                                Creating multiple shifts at once is only available for new shifts.
                            </p>
                        )}
                    </div>
                )}
            />

            <div className="flex justify-between gap-2 pt-4 border-t">
                <div>
                    {initialValues?.id && (
                        <Button 
                            type="button" 
                            variant="destructive" 
                            onClick={handleDelete} 
                            disabled={isLocked || isDeleting || isSubmitting}
                        >
                            {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
                            Delete
                        </Button>
                    )}
                </div>
                <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={onCancel}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting || isDeleting || isLocked}>
                        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {initialValues?.id ? 'Update' : 'Create'} Shift
                    </Button>
                </div>
            </div>
        </form>
    );
}

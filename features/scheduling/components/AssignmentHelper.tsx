'use client';

import * as React from 'react';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/shared/components/ui/popover';
import { Button } from '@/shared/components/ui/button';
import { UserAvatar } from '@/shared/components/UserAvatar';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/shared/components/ui/tooltip';
import {
    getStaffEligibilityAction,
    assignStaffToShiftAction,
    type StaffWithEligibility,
} from '@/features/scheduling/actions/get-staff-eligibility-action';
import { AlertCircle, CheckCircle2, Loader2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';

interface AssignmentHelperProps {
    shift: {
        id: string;
        startTime: string;
        endTime: string;
        skillId: string | null;
        locationId: string;
    };
    onSuccess?: () => void;
    children: React.ReactNode;
}

export function AssignmentHelper({ shift, onSuccess, children }: AssignmentHelperProps) {
    const [staff, setStaff] = React.useState<StaffWithEligibility[]>([]);
    const [isLoading, setIsLoading] = React.useState(false);
    const [isAssigning, setIsAssigning] = React.useState<string | null>(null);
    const [isOpen, setIsOpen] = React.useState(false);

    const loadStaff = React.useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await getStaffEligibilityAction(shift);
            setStaff(data);
        } catch (error) {
            console.error('Failed to load staff eligibility:', error);
            toast.error('Failed to load staff eligibility');
        } finally {
            setIsLoading(false);
        }
    }, [shift]);

    React.useEffect(() => {
        if (isOpen) {
            loadStaff();
        }
    }, [isOpen, loadStaff]);

    const handleAssign = async (staffId: string) => {
        setIsAssigning(staffId);
        try {
            await assignStaffToShiftAction(shift.id, staffId);
            toast.success('Staff assigned successfully');
            onSuccess?.();
            setIsOpen(false);
        } catch (error: any) {
            toast.error(error.message || 'Failed to assign staff');
        } finally {
            setIsAssigning(null);
        }
    };

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>{children}</PopoverTrigger>
            <PopoverContent className="w-80 p-0" side="right" align="start">
                <div className="p-4 border-b">
                    <h3 className="font-semibold text-sm">Assign Staff</h3>
                    <p className="text-xs text-muted-foreground">Select an eligible staff member for this shift.</p>
                </div>
                <div className="max-h-[300px] overflow-y-auto">
                    {isLoading ? (
                        <div className="flex items-center justify-center p-8">
                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground/20" />
                        </div>
                    ) : (
                        <div className="divide-y divide-border/50">
                            {staff.map((s) => (
                                <div
                                    key={s.id}
                                    className={cn(
                                        'flex items-center justify-between p-3 gap-3 transition-colors',
                                        s.eligibility.eligible ? 'hover:bg-muted/50' : 'opacity-60 bg-muted/20'
                                    )}
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <UserAvatar name={s.name || s.email} />
                                        <div className="flex flex-col min-w-0">
                                            <span className="text-sm font-medium truncate">
                                                {s.name || s.email.split('@')[0]}
                                            </span>
                                            {!s.eligibility.eligible && (
                                                <TooltipProvider>
                                                    <Tooltip delayDuration={0}>
                                                        <TooltipTrigger asChild>
                                                            <div className="flex items-center gap-1 text-[10px] text-destructive font-semibold cursor-help">
                                                                <AlertCircle className="h-3 w-3" />
                                                                <span>Ineligible</span>
                                                            </div>
                                                        </TooltipTrigger>
                                                        <TooltipContent side="right" className="max-w-[200px]">
                                                            <ul className="list-disc list-inside space-y-1">
                                                                {s.eligibility.violations.map((v, i) => (
                                                                    <li key={i}>{v.message}</li>
                                                                ))}
                                                            </ul>
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            )}
                                            {s.eligibility.eligible && (
                                                <div className="flex items-center gap-1 text-[10px] text-success font-semibold">
                                                    <CheckCircle2 className="h-3 w-3 text-primary" />
                                                    <span className="text-primary">Eligible</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <Button
                                        size="sm"
                                        variant={s.eligibility.eligible ? 'default' : 'ghost'}
                                        className="h-8 w-8 p-0 shrink-0"
                                        disabled={!s.eligibility.eligible || isAssigning === s.id}
                                        onClick={() => handleAssign(s.id)}
                                    >
                                        {isAssigning === s.id ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <UserPlus className="h-4 w-4" />
                                        )}
                                    </Button>
                                </div>
                            ))}
                            {staff.length === 0 && !isLoading && (
                                <div className="p-8 text-center text-sm text-muted-foreground">
                                    No staff found.
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}

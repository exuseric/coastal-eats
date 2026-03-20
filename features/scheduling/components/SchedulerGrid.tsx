'use client';

import * as React from 'react';
import { format, addDays, startOfISOWeek } from 'date-fns';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/shared/components/ui/table';
import { Badge } from '@/shared/components/ui/badge';
import { cn } from '@/shared/lib/utils';
import { Clock, User, UserPlus } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { AssignmentHelper } from '@/features/scheduling/components/AssignmentHelper';
import { groupShiftsByDay, formatInTimeZone } from '@/features/scheduling/utils/scheduling-utils';
import {ShiftSelect} from '@/data/db/schema/shifts.schema';

interface Shift {
    id: string;
    startTime: string;
    endTime: string;
    assignedUserId: string | null;
    assignedUserName?: string | null;
    skillId: string | null;
    skillName?: string | null;
    status: 'draft' | 'published';
    locationId: string;
}

interface SchedulerGridProps {
    weekStart: Date;
    shifts: ShiftSelect[];
    timeZone: string;
    onShiftClick?: (shift: ShiftSelect) => void;
    onEmptyCellClick?: (date: Date) => void;
    onRefresh?: () => void;
    className?: string;
}

export function SchedulerGrid({
    weekStart,
    shifts,
    timeZone,
    onShiftClick,
    onEmptyCellClick,
    onRefresh,
    className,
}: SchedulerGridProps) {
    const days = Array.from({ length: 7 }).map((_, i) => addDays(startOfISOWeek(weekStart), i));

    const shiftsByDay = React.useMemo(() => {
        return groupShiftsByDay(shifts, weekStart, timeZone);
    }, [shifts, weekStart, timeZone]);

    return (
        <div className={cn('rounded-md border bg-card', className)}>
            <Table>
                <TableHeader>
                    <TableRow className="hover:bg-transparent">
                        {days.map((day) => (
                            <TableHead key={day.toISOString()} className="h-12 px-4 text-center border-x first:border-l-0 last:border-r-0">
                                <div className="flex flex-col items-center gap-0.5">
                                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        {format(day, 'EEE')}
                                    </span>
                                    <span className="text-sm font-bold">
                                        {format(day, 'MMM d')}
                                    </span>
                                </div>
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow className="hover:bg-transparent align-top">
                        {shiftsByDay.map((dayShifts, index) => (
                            <TableCell
                                key={days[index].toISOString()}
                                className="p-2 border-x first:border-l-0 last:border-r-0 min-w-[160px] min-h-[400px]"
                                onClick={() => onEmptyCellClick?.(days[index])}
                            >
                                <div className="flex flex-col gap-2 min-h-[400px]">
                                    {dayShifts.map((shift) => (
                                        <div
                                            key={shift.id}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onShiftClick?.(shift as ShiftSelect);
                                            }}
                                            className={cn(
                                                'group relative flex flex-col gap-1.5 p-3 rounded-lg border text-xs transition-all cursor-pointer hover:ring-2 hover:ring-primary/20',
                                                shift.status === 'published'
                                                    ? 'bg-background border-border shadow-sm'
                                                    : 'bg-muted/30 border-dashed border-muted-foreground/30'
                                            )}
                                        >
                                            <div className="flex-col-start gap-3">
                                                <Badge
                                                    variant={shift.status === 'published' ? 'default' : 'secondary'}
                                                    className="h-4 w-fit  py-2 text-[10px] uppercase tracking-tighter font-bold"
                                                >
                                                    {shift.status}
                                                </Badge>
                                                <div className="flex-row-start items-center gap-1.5 font-semibold">
                                                    <Clock className="h-3 w-3 text-muted-foreground" />
                                                    <span>
                                                        {formatInTimeZone(shift.startTime, timeZone)} -{' '}
                                                        {formatInTimeZone(shift.endTime, timeZone)}
                                                    </span>
                                                </div>
                                            </div>

                                            {shift.skillName && (
                                                <div className="text-muted-foreground font-medium uppercase tracking-wide text-[10px]">
                                                    {shift.skillName}
                                                </div>
                                            )}

                                            <div className="flex items-center justify-between mt-1 pt-2 border-t border-border/50">
                                                <div className="flex items-center gap-1.5 min-w-0">
                                                    <User className="h-3 w-3 text-muted-foreground shrink-0" />
                                                    <span className={cn(
                                                        "font-medium truncate",
                                                        shift.assignedUserName ? "text-foreground" : "text-muted-foreground italic"
                                                    )}>
                                                        {shift.assignedUserName || 'Unassigned'}
                                                    </span>
                                                </div>
                                                
                                                {!shift.assignedUserId && (
                                                    <AssignmentHelper 
                                                        shift={shift as ShiftSelect}
                                                        onSuccess={onRefresh}
                                                    >
                                                        <Button 
                                                            variant="ghost" 
                                                            size="icon" 
                                                            className="h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                                            onClick={(e) => e.stopPropagation()}
                                                            aria-label="Assign staff"
                                                        >
                                                            <UserPlus className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </AssignmentHelper>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                    {dayShifts.length === 0 && (
                                        <div className="flex-1 flex items-center justify-center text-muted-foreground/20 italic text-[10px]">
                                            No shifts
                                        </div>
                                    )}
                                </div>
                            </TableCell>
                        ))}
                    </TableRow>
                </TableBody>
            </Table>
        </div>
    );
}
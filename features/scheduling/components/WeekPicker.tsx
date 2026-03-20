'use client';

import * as React from 'react';
import { format, startOfISOWeek, addWeeks, subWeeks } from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/lib/utils';

interface WeekPickerProps {
    currentWeekStart: Date;
    onWeekChange: (newWeekStart: Date) => void;
    className?: string;
}

export function WeekPicker({ currentWeekStart, onWeekChange, className }: WeekPickerProps) {
    const weekStart = startOfISOWeek(currentWeekStart);
    const weekEnd = addWeeks(weekStart, 1);

    const handlePreviousWeek = () => {
        onWeekChange(subWeeks(weekStart, 1));
    };

    const handleNextWeek = () => {
        onWeekChange(addWeeks(weekStart, 1));
    };

    const handleToday = () => {
        onWeekChange(startOfISOWeek(new Date()));
    };

    return (
        <div className={cn('flex items-center gap-2', className)}>
            <div className="flex items-center rounded-md border bg-background">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={handlePreviousWeek}
                    className="h-9 w-9 rounded-none border-r"
                    aria-label="Previous week"
                >
                    <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="flex items-center gap-2 px-3 py-1 min-w-[200px] justify-center text-sm font-medium">
                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                    <span>
                        {format(weekStart, 'MMM d')} – {format(subWeeks(weekEnd, 0), 'MMM d, yyyy')}
                    </span>
                </div>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleNextWeek}
                    className="h-9 w-9 rounded-none border-l"
                    aria-label="Next week"
                >
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>
            <Button variant="outline" size="sm" onClick={handleToday} className="h-9">
                Today
            </Button>
        </div>
    );
}

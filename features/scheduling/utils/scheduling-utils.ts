import { format, addDays, startOfISOWeek } from 'date-fns';
import { getZonedDateTimeParts } from '@/data/services/scheduling-service/timezone';

export interface Shift {
    id: string;
    startTime: string;
    endTime: string;
    [key: string]: any;
}

/**
 * Formats a date in a specific timezone.
 */
export function formatInTimeZone(date: Date | string, timeZone: string, formatStr: string = 'HH:mm'): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    const parts = getZonedDateTimeParts(d, timeZone);
    
    // Simple replacement for basic formats
    if (formatStr === 'HH:mm') {
        return parts.time.slice(0, 5);
    }
    
    return parts.time; // Fallback
}

/**
 * Groups shifts by day based on the location's timezone.
 * A shift is assigned to the day it STARTS in the local timezone.
 */
export function groupShiftsByDay(
    shifts: Shift[],
    weekStart: Date,
    timeZone: string
): Shift[][] {
    // Generate the 7 days of the week in the local timezone's perspective
    // For simplicity, we assume the week starts on Monday 00:00:00 in the target timezone.
    // weekStart should be a Date object representing the anchor for the week (e.g., Monday 00:00 UTC)
    
    const days = Array.from({ length: 7 }).map((_, i) => addDays(startOfISOWeek(weekStart), i));
    const shiftsByDay: Shift[][] = Array.from({ length: 7 }).map(() => []);

    for (const shift of shifts) {
        const start = new Date(shift.startTime);
        const { date: localDate } = getZonedDateTimeParts(start, timeZone);
        
        // Find which day of the week (in the current view) this local date corresponds to
        const dayIndex = days.findIndex(d => format(d, 'yyyy-MM-dd') === localDate);
        
        if (dayIndex !== -1) {
            shiftsByDay[dayIndex].push(shift);
        }
    }
    
    return shiftsByDay;
}

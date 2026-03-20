import { describe, it, expect } from 'vitest';
import { groupShiftsByDay } from './scheduling-utils';
import { startOfISOWeek } from 'date-fns';

describe('scheduling-utils', () => {
    describe('groupShiftsByDay', () => {
        const weekStart = new Date('2026-03-23T00:00:00Z'); // A Monday
        
        it('groups shifts correctly in the same timezone (UTC)', () => {
            const shifts = [
                { id: '1', startTime: '2026-03-23T10:00:00Z', endTime: '2026-03-23T18:00:00Z' },
                { id: '2', startTime: '2026-03-24T10:00:00Z', endTime: '2026-03-24T18:00:00Z' },
            ];
            
            const grouped = groupShiftsByDay(shifts, weekStart, 'UTC');
            
            expect(grouped[0]).toHaveLength(1);
            expect(grouped[0][0].id).toBe('1');
            expect(grouped[1]).toHaveLength(1);
            expect(grouped[1][0].id).toBe('2');
        });

        it('groups shifts correctly across time zones (PT vs ET)', () => {
            // Monday 01:00 UTC is Sunday 18:00 PT
            const shifts = [
                { id: '1', startTime: '2026-03-23T01:00:00Z', endTime: '2026-03-23T05:00:00Z' },
            ];
            
            // In SF (PT), this shift should be on Sunday (last day of the previous week, so it won't show in the current Monday-start week)
            const groupedSF = groupShiftsByDay(shifts, weekStart, 'America/Los_Angeles');
            expect(groupedSF.flat()).toHaveLength(0);
            
            // In NY (ET), this shift is Monday 21:00 (of the previous day? no)
            // Wait, Monday 01:00 UTC is Sunday 21:00 ET.
            const groupedNY = groupShiftsByDay(shifts, weekStart, 'America/New_York');
            expect(groupedNY.flat()).toHaveLength(0);

            // Let's try a shift that IS in the week
            // Monday 10:00 UTC is Monday 03:00 PT and 06:00 ET
            const shifts2 = [
                { id: '2', startTime: '2026-03-23T10:00:00Z', endTime: '2026-03-23T18:00:00Z' },
            ];
            
            const groupedSF2 = groupShiftsByDay(shifts2, weekStart, 'America/Los_Angeles');
            expect(groupedSF2[0]).toHaveLength(1);
            expect(groupedSF2[0][0].id).toBe('2');
        });

        it('handles overnight shifts correctly (assigns to start day)', () => {
            // Monday 22:00 PT to Tuesday 06:00 PT
            // 22:00 PT is Tuesday 05:00 UTC
            const shifts = [
                { id: 'overnight', startTime: '2026-03-24T05:00:00Z', endTime: '2026-03-24T13:00:00Z' },
            ];
            
            const groupedSF = groupShiftsByDay(shifts, weekStart, 'America/Los_Angeles');
            // In SF, this starts Monday night
            expect(groupedSF[0]).toHaveLength(1);
            expect(groupedSF[0][0].id).toBe('overnight');
        });
    });
});

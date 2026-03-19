const weekdayToIndex: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
};

export type ZonedDateTimeParts = {
    date: string;
    time: string;
    dayOfWeek: number;
};

export type LocalDaySegment = {
    date: string;
    dayOfWeek: number;
    startSecond: number;
    endSecond: number;
};

function getFormatter(timeZone: string) {
    return new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        weekday: 'short',
    });
}

export function parseStoredTimestamp(value: string): Date {
    if (/[zZ]$/.test(value) || /[+-]\d{2}:?\d{2}$/.test(value)) {
        return new Date(value);
    }

    return new Date(value.replace(' ', 'T') + 'Z');
}

export function getZonedDateTimeParts(date: Date, timeZone: string): ZonedDateTimeParts {
    const parts = getFormatter(timeZone).formatToParts(date);
    const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));

    return {
        date: `${byType.year}-${byType.month}-${byType.day}`,
        time: `${byType.hour}:${byType.minute}:${byType.second}`,
        dayOfWeek: weekdayToIndex[byType.weekday],
    };
}

export function parseTimeToSeconds(time: string): number {
    const [hours, minutes, seconds] = time.split(':').map(Number);
    return hours * 3600 + minutes * 60 + seconds;
}

export function addDaysToDate(date: string, days: number): string {
    const [year, month, day] = date.split('-').map(Number);
    const value = new Date(Date.UTC(year, month - 1, day));
    value.setUTCDate(value.getUTCDate() + days);
    return value.toISOString().slice(0, 10);
}

export function buildLocalDaySegments(
    shiftStart: Date,
    shiftEnd: Date,
    timeZone: string,
): LocalDaySegment[] {
    const start = getZonedDateTimeParts(shiftStart, timeZone);
    const end = getZonedDateTimeParts(shiftEnd, timeZone);
    const startSecond = parseTimeToSeconds(start.time);
    const endSecond = parseTimeToSeconds(end.time);

    if (start.date === end.date) {
        return [{
            date: start.date,
            dayOfWeek: start.dayOfWeek,
            startSecond,
            endSecond,
        }];
    }

    const segments: LocalDaySegment[] = [{
        date: start.date,
        dayOfWeek: start.dayOfWeek,
        startSecond,
        endSecond: 24 * 60 * 60,
    }];

    let cursorDate = addDaysToDate(start.date, 1);
    let cursorWeekday = (start.dayOfWeek + 1) % 7;

    while (cursorDate < end.date) {
        segments.push({
            date: cursorDate,
            dayOfWeek: cursorWeekday,
            startSecond: 0,
            endSecond: 24 * 60 * 60,
        });
        cursorDate = addDaysToDate(cursorDate, 1);
        cursorWeekday = (cursorWeekday + 1) % 7;
    }

    segments.push({
        date: end.date,
        dayOfWeek: end.dayOfWeek,
        startSecond: 0,
        endSecond,
    });

    return segments;
}
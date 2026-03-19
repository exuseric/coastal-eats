import { DBClient, DrizzleDB } from "@/data/clients/db-client/db.client";
import { availability, AvailabilityInsert, AvailabilitySelect, locations, UserSelect } from "@/data/db/schema";
import { eq } from 'drizzle-orm';
import {
    addDaysToDate,
    buildLocalDaySegments,
    parseTimeToSeconds,
    type LocalDaySegment,
} from '@/data/services/scheduling-service/timezone';

type AvailabilityRule = {
    id: string;
    userId: string | null;
    dayOfWeek: number | null;
    specificDate: string | null;
    startTime: string;
    endTime: string;
    isAvailable: boolean;
};

class AvailabilityService<DB extends DrizzleDB = DrizzleDB> extends DBClient<AvailabilitySelect, AvailabilityInsert, DB> {
    async isAvailableDuring(
        staffId: UserSelect['id'],
        shiftStart: Date,
        shiftEnd: Date,
        options?: { locationId?: string | null; timezone?: string }
    ): Promise<boolean> {
        const timezone = await this.resolveTimezone(options);
        const segments = buildLocalDaySegments(shiftStart, shiftEnd, timezone);
        const rawRows = await this._db
            .select({
                id: availability.id,
                userId: availability.userId,
                dayOfWeek: availability.dayOfWeek,
                specificDate: availability.specificDate,
                startTime: availability.startTime,
                endTime: availability.endTime,
                isAvailable: availability.isAvailable,
            })
            .from(availability)
            .where(eq(availability.userId, staffId));

        const rows: AvailabilityRule[] = rawRows.map((row) => ({
            id: row.id,
            userId: row.userId,
            dayOfWeek: row.dayOfWeek === null ? null : Number(row.dayOfWeek),
            specificDate: row.specificDate === null ? null : String(row.specificDate),
            startTime: String(row.startTime).slice(0, 8),
            endTime: String(row.endTime).slice(0, 8),
            isAvailable: row.isAvailable,
        }));

        for (const segment of segments) {
            if (!this.isSegmentAvailable(segment, rows)) {
                return false;
            }
        }

        return true;
    }

    private async resolveTimezone(options?: { locationId?: string | null; timezone?: string }) {
        if (options?.timezone) return options.timezone;
        if (!options?.locationId) return 'UTC';

        const [location] = await this._db
            .select({ timezone: locations.timezone })
            .from(locations)
            .where(eq(locations.id, options.locationId))
            .limit(1);

        return location?.timezone ?? 'UTC';
    }

    private isSegmentAvailable(segment: LocalDaySegment, rows: AvailabilityRule[]) {
        const previousDate = addDaysToDate(segment.date, -1);
        const previousDayOfWeek = (segment.dayOfWeek + 6) % 7;
        const specificRows = rows.filter((row) => row.specificDate === segment.date);
        const currentRows = specificRows.length
            ? specificRows
            : rows.filter((row) => row.specificDate === null && row.dayOfWeek === segment.dayOfWeek);

        const carryRows = [
            ...rows.filter((row) => row.specificDate === previousDate && this.isOvernight(row)),
            ...rows.filter((row) => row.specificDate === null && row.dayOfWeek === previousDayOfWeek && this.isOvernight(row)),
        ];

        const windows = [
            ...currentRows.map((row) => this.toWindow(row, 'current')),
            ...carryRows.map((row) => this.toWindow(row, 'carry')),
        ];

        const blocked = windows.some((window) => !window.isAvailable && this.overlaps(window.startSecond, window.endSecond, segment.startSecond, segment.endSecond));
        if (blocked) return false;

        return windows.some((window) =>
            window.isAvailable && window.startSecond <= segment.startSecond && window.endSecond >= segment.endSecond,
        );
    }

    private isOvernight(row: AvailabilityRule) {
        return parseTimeToSeconds(row.endTime) < parseTimeToSeconds(row.startTime);
    }

    private toWindow(row: AvailabilityRule, mode: 'current' | 'carry') {
        const startSecond = parseTimeToSeconds(row.startTime);
        const endSecond = parseTimeToSeconds(row.endTime);

        if (mode === 'carry') {
            return {
                isAvailable: row.isAvailable,
                startSecond: 0,
                endSecond,
            };
        }

        return {
            isAvailable: row.isAvailable,
            startSecond,
            endSecond: this.isOvernight(row) ? 24 * 60 * 60 : endSecond,
        };
    }

    private overlaps(startA: number, endA: number, startB: number, endB: number) {
        return startA < endB && endA > startB;
    }
}

export const availabilityService = <DB extends DrizzleDB>(database?: DB): AvailabilityService<DB> =>
    new AvailabilityService<DB>(database);

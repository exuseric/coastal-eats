import { and, eq, ne, sql } from 'drizzle-orm';
import type { UserSelect } from '@/data/db/schema/auth.schema';
import type { ShiftSelect } from '@/data/db/schema/shifts.schema';
import { shifts } from '@/data/db/schema';
import type { DrizzleDB } from '@/data/clients/db-client/db.client';
import { staffService } from '@/data/services/staff-service/staff.service';
import { locationService } from '@/data/services/location-service/location.service';
import { availabilityService } from '@/data/services/availability-service/availability.service';
import { parseStoredTimestamp } from '@/data/services/scheduling-service/timezone';

export type ShiftEligibilityAssertOptions = {
    startTime: ShiftSelect['startTime'];
    endTime: ShiftSelect['endTime'];
    id: ShiftSelect['id'];
    skillId: ShiftSelect['skillId'];
    locationId: ShiftSelect['locationId'];
};

export type ShiftEligibilityViolationCode =
    | 'SKILL_MISMATCH'
    | 'LOCATION_NOT_CERTIFIED'
    | 'UNAVAILABLE'
    | 'DOUBLE_BOOKED'
    | 'MINIMUM_REST_PERIOD';

export type ShiftEligibilityViolation = {
    code: ShiftEligibilityViolationCode;
    staffId: UserSelect['id'];
    shiftId: ShiftSelect['id'];
    message: string;
};

export type ShiftEligibilityResult = {
    eligible: boolean;
    violations: ShiftEligibilityViolation[];
};

export async function evaluateStaffEligibilityForShift<DB extends DrizzleDB>({
    db,
    staffId,
    shift,
}: {
    db: DB;
    staffId: UserSelect['id'];
    shift: ShiftEligibilityAssertOptions;
}): Promise<ShiftEligibilityResult> {
    const violations: ShiftEligibilityViolation[] = [];

    if (shift.skillId) {
        const staffSkills = await staffService(db).getSkills(staffId);
        const hasSkill = staffSkills.some((s) => s.id === shift.skillId);
        if (!hasSkill) {
            violations.push({
                code: 'SKILL_MISMATCH',
                staffId,
                shiftId: shift.id,
                message: `Staff ${staffId} does not have the required skill for shift ${shift.id}`,
            });
        }
    }

    if (shift.locationId) {
        const staffLocations = await locationService(db).getLocations(staffId);
        const isCertified = staffLocations.some((location) => location.id === shift.locationId);
        if (!isCertified) {
            violations.push({
                code: 'LOCATION_NOT_CERTIFIED',
                staffId,
                shiftId: shift.id,
                message: `Staff ${staffId} is not certified for location ${shift.locationId}`,
            });
        }
    }

    const available = await availabilityService(db).isAvailableDuring(
        staffId,
        parseStoredTimestamp(shift.startTime),
        parseStoredTimestamp(shift.endTime),
        { locationId: shift.locationId },
    );

    if (!available) {
        violations.push({
            code: 'UNAVAILABLE',
            staffId,
            shiftId: shift.id,
            message: `Staff ${staffId} is not available during shift ${shift.id}`,
        });
    }

    const overlaps = await db
        .select({ id: shifts.id })
        .from(shifts)
        .where(
            and(
                eq(shifts.assignedUserId, staffId),
                ne(shifts.id, shift.id),
                sql`${shifts.startTime} < ${shift.endTime}::timestamp`,
                sql`${shifts.endTime} > ${shift.startTime}::timestamp`,
            ),
        )
        .limit(1);

    if (overlaps.length) {
        violations.push({
            code: 'DOUBLE_BOOKED',
            staffId,
            shiftId: shift.id,
            message: `Staff ${staffId} is already assigned to an overlapping shift`,
        });
    }

    const assigned = await db
        .select({ id: shifts.id, startTime: shifts.startTime, endTime: shifts.endTime })
        .from(shifts)
        .where(and(eq(shifts.assignedUserId, staffId), ne(shifts.id, shift.id)));

    const targetStart = parseStoredTimestamp(shift.startTime).getTime();
    const targetEnd = parseStoredTimestamp(shift.endTime).getTime();

    for (const existing of assigned) {
        const existingStart = parseStoredTimestamp(existing.startTime).getTime();
        const existingEnd = parseStoredTimestamp(existing.endTime).getTime();

        if (existingEnd <= targetStart) {
            const restHours = (targetStart - existingEnd) / (1000 * 60 * 60);
            if (restHours < 10) {
                violations.push({
                    code: 'MINIMUM_REST_PERIOD',
                    staffId,
                    shiftId: shift.id,
                    message: `Staff ${staffId} must have at least 10 hours between shifts`,
                });
                break;
            }
        }

        if (targetEnd <= existingStart) {
            const restHours = (existingStart - targetEnd) / (1000 * 60 * 60);
            if (restHours < 10) {
                violations.push({
                    code: 'MINIMUM_REST_PERIOD',
                    staffId,
                    shiftId: shift.id,
                    message: `Staff ${staffId} must have at least 10 hours between shifts`,
                });
                break;
            }
        }
    }

    return {
        eligible: violations.length === 0,
        violations,
    };
}

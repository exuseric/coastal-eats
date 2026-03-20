import {DBClient, type DrizzleDB} from '@/data/clients/db-client/db.client';
import {
    availability,
    locations,
    shifts,
    type ShiftSelect,
    swapRequests,
    user,
    type UserInsert,
    userLocations,
    type UserSelect,
    userSkills
} from '@/data/db/schema';
import {skills, type SkillSelect} from '@/data/db/schema/skills.schema';
import {shiftService} from '@/data/services/shift-service/shift.service';
import {StaffErrors} from '@/data/services/staff-service/staff.errors';
import {and, eq, inArray, isNull, or, sql} from 'drizzle-orm';
import {randomUUID} from 'node:crypto';
import {ShiftAssert} from '@/data/services/shift-service/shift.assert';
import {parseStoredTimestamp} from '@/data/services/scheduling-service';
import {StaffAssert} from '@/data/services/staff-service/staff.assert';


const STAFF_DEFAULT_FIELDS = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
};

class StaffService<DB extends DrizzleDB = DrizzleDB> extends DBClient<
    UserSelect,
    UserInsert,
    DB
> {

    /**
     * Get a staff member with their skills and location certifications.
     */
    async getStaff(id: UserSelect['id']) {
        const result = await this._db
            .select({
                id: user.id,
                name: user.name,
                email: user.email,
                skills: sql<string[]>`coalesce(array_agg(distinct ${skills.name}) filter (where ${skills.name} is not null), '{}'::text[])`,
                locations: sql<string[]>`coalesce(array_agg(distinct ${locations.name}) filter (where ${locations.name} is not null), '{}'::text[])`,
            })
            .from(user)
            .leftJoin(userSkills, eq(user.id, userSkills.userId))
            .leftJoin(skills, eq(userSkills.skillId, skills.id))
            .leftJoin(userLocations, eq(user.id, userLocations.userId))
            .leftJoin(locations, eq(userLocations.locationId, locations.id))
            .where(eq(user.id, id))
            .groupBy(user.id, user.name, user.email)
            .limit(1);

        if (!result[0]) {
            throw StaffErrors.STAFF_NOT_FOUND(id);
        }

        return result[0];
    }

    /**
     * Fetch all skills belonging to a staff member.
     */
    async getSkills(staffId: UserSelect['id']): Promise<SkillSelect[]> {
        return this._db
            .select({ id: skills.id, name: skills.name })
            .from(skills)
            .innerJoin(userSkills, eq(userSkills.skillId, skills.id))
            .where(eq(userSkills.userId, staffId));
    }

    async getAvailability(staffId: UserSelect['id']) {
        return this._db
            .select({
                id: availability.id,
                dayOfWeek: availability.dayOfWeek,
                specificDate: availability.specificDate,
                startTime: availability.startTime,
                endTime: availability.endTime,
                isAvailable: availability.isAvailable,
            })
            .from(availability)
            .where(eq(availability.userId, staffId));
    }

    async assignShift({ staffId, shiftId }: {
        staffId: UserSelect['id'];
        shiftId: ShiftSelect['id'];
    }) {
        return await shiftService(this._db).assignShift({ staffId, shiftId });
    }

    async getPendingActions(staffId: UserSelect['id']) {
        // Find swap requests where this user is the target and status is pending
        const incomingSwaps = await this._db
            .select({
                id: swapRequests.id,
                requestorName: user.name,
                startTime: shifts.startTime,
                locationName: locations.name
            })
            .from(swapRequests)
            .innerJoin(user, eq(swapRequests.requestorId, user.id))
            .innerJoin(shifts, eq(swapRequests.shiftId, shifts.id))
            .innerJoin(locations, eq(shifts.locationId, locations.id))
            .where(
                and(
                    eq(swapRequests.targetUserId, staffId),
                    eq(swapRequests.status, 'pending'),
                    sql`${swapRequests.expiresAt} > ${new Date().toISOString()}`
                )
            );

        return incomingSwaps.map(swap => ({
            id: swap.id,
            type: 'swap_request' as const,
            message: `${swap.requestorName} wants to swap a shift at ${swap.locationName}`,
            detail: `Shift starts ${new Date(swap.startTime).toLocaleDateString()}`,
            link: '/staff/schedule' // Or a specific swap page if it exists
        }));
    }

    async getAssignedShifts(staffId: UserSelect['id']) {
        const now = new Date().toISOString();
        return this._db
            .select({
                id: shifts.id,
                locationId: shifts.locationId,
                skillId: shifts.skillId,
                assignedUserId: shifts.assignedUserId,
                startTime: shifts.startTime,
                endTime: shifts.endTime,
                status: shifts.status,
                isPremium: shifts.isPremium,
                locationName: locations.name,
                skillName: skills.name
            })
            .from(shifts)
            .leftJoin(locations, eq(shifts.locationId, locations.id))
            .leftJoin(skills, eq(shifts.skillId, skills.id))
            .where(
                and(
                    eq(shifts.assignedUserId, staffId),
                    eq(shifts.status, 'published'),
                    sql`${shifts.endTime} >= ${now}`
                )
            )
            .orderBy(shifts.startTime);
    }

    async getAvailableShifts(staffId: UserSelect['id']) {
        const [staffSkills, staffLocations] = await Promise.all([
            this.getSkills(staffId),
            this._db
                .select({ id: userLocations.locationId })
                .from(userLocations)
                .where(eq(userLocations.userId, staffId)),
        ]);

        const skillIds = staffSkills.map((s) => s.id);
        const locationIds = staffLocations.map((l) => l.id);

        if (!skillIds.length || !locationIds.length) return [];

        return this._db
            .select({
                id: shifts.id,
                locationId: shifts.locationId,
                skillId: shifts.skillId,
                assignedUserId: shifts.assignedUserId,
                startTime: shifts.startTime,
                endTime: shifts.endTime,
                status: shifts.status,
                isPremium: shifts.isPremium,
                createdAt: shifts.createdAt,
                updatedAt: shifts.updatedAt,
            })
            .from(shifts)
            .where(
                and(
                    eq(shifts.status, 'published'),
                    isNull(shifts.assignedUserId),
                    or(isNull(shifts.skillId), inArray(shifts.skillId, skillIds)),
                    or(isNull(shifts.locationId), inArray(shifts.locationId, locationIds)),
                ),
            );
    }

    async pickUpShift({
        staffId,
        shiftId,
    }: {
        staffId: UserSelect['id'];
        shiftId: ShiftSelect['id'];
    }) {
        const [shift] = await this._db
            .select({
                id: shifts.id,
                status: shifts.status,
                assignedUserId: shifts.assignedUserId,
            })
            .from(shifts)
            .where(eq(shifts.id, shiftId))
            .limit(1);

        if (!shift) throw StaffErrors.SHIFT_NOT_FOUND(shiftId);
        if (shift.status !== 'published') throw new Error(`Shift ${shiftId} is not published`);
        if (shift.assignedUserId) throw new Error(`Shift ${shiftId} is already assigned`);

        return this.assignShift({ staffId, shiftId });
    }

    async requestSwap({
        requestorId,
        shiftId,
        targetUserId,
        managerId = null,
        expiresAt,
    }: {
        requestorId: UserSelect['id'];
        shiftId: ShiftSelect['id'];
        targetUserId: UserSelect['id'];
        managerId?: UserSelect['id'] | null;
        expiresAt?: string | null;
    }) {
        const shift = await shiftService(this._db).getShiftOrThrow(shiftId);

        if (shift.assignedUserId !== requestorId) {
            throw new Error(`Staff ${requestorId} does not own shift ${shiftId}`);
        }

        await new StaffAssert(this._db).assertPendingSwapLimit(requestorId);
        await new ShiftAssert(this._db).assertStaffEligibleForShift({
            staffId: targetUserId,
            shift: {
                id: shift.id,
                startTime: shift.startTime,
                endTime: shift.endTime,
                skillId: shift.skillId,
                locationId: shift.locationId,
            },
        });

        const [created] = await this._db
            .insert(swapRequests)
            .values({
                id: randomUUID(),
                shiftId,
                requestorId,
                targetUserId,
                managerId,
                status: 'pending',
                expiresAt: expiresAt ?? null,
                createdAt: new Date().toISOString(),
            })
            .returning();

        return created;
    }

    async dropShift({
        staffId,
        shiftId,
        managerId = null,
        expiresAt,
    }: {
        staffId: UserSelect['id'];
        shiftId: ShiftSelect['id'];
        managerId?: UserSelect['id'] | null;
        expiresAt?: string | null;
    }) {
        const shift = await shiftService(this._db).getShiftOrThrow(shiftId);

        if (shift.assignedUserId !== staffId) {
            throw new Error(`Staff ${staffId} does not own shift ${shiftId}`);
        }

        await new StaffAssert(this._db).assertPendingSwapLimit(staffId);
        const dropExpiry =
            expiresAt ??
            new Date(parseStoredTimestamp(shift.startTime).getTime() - 24 * 60 * 60 * 1000).toISOString();

        const [created] = await this._db
            .insert(swapRequests)
            .values({
                id: randomUUID(),
                shiftId,
                requestorId: staffId,
                targetUserId: null,
                managerId,
                status: 'pending',
                expiresAt: dropExpiry,
                createdAt: new Date().toISOString(),
            })
            .returning();

        return created;
    }

    // private async assertPendingSwapLimit(staffId: UserSelect['id']) {
    //     const pending = await this._db
    //         .select({ id: swapRequests.id })
    //         .from(swapRequests)
    //         .where(and(eq(swapRequests.requestorId, staffId), eq(swapRequests.status, 'pending')));
    //
    //     if (pending.length >= 3) {
    //         throw new Error('A staff member cannot have more than 3 pending swap/drop requests at once');
    //     }
    // }
}

/**
 * Factory that accepts any Drizzle DB instance and returns a StaffService.
 * Keeps the class testable by injection while hiding constructor details.
 *
 * @example
 * const service = staffService(db);
 * await service.assignShift({ staffId, shiftId });
 */
export const staffService = <DB extends DrizzleDB>(database?: DB): StaffService<DB> => new StaffService<DB>(database);
import {randomUUID} from 'node:crypto';
import {and, eq, gte, lt} from 'drizzle-orm';
import {DBClient, DrizzleDB} from '@/data/clients/db-client/db.client';
import {locations, shifts, user, UserInsert, userLocations, UserSelect} from '@/data/db/schema';
import {shiftService} from '@/data/services/shift-service/shift.service';


export type CreateShiftInput = {
    managerId: UserSelect['id'];
    locationId: string;
    skillId: string | null;
    startTime: string;
    endTime: string;
    headcountNeeded?: number;
};

class ManagerService<DB extends DrizzleDB = DrizzleDB> extends DBClient<
    UserSelect,
    UserInsert,
    DB
> {
    private async getUserRole(userId: UserSelect['id']) {
        const [record] = await this._db
            .select({role: user.role})
            .from(user)
            .where(eq(user.id, userId));

        if (!record) throw new Error(`User ${userId} not found`);
        return record.role;
    }

    private async assertCanManageLocation(managerId: UserSelect['id'], locationId: string) {
        const role = await this.getUserRole(managerId);
        if (role === 'admin') return;

        const [link] = await this._db
            .select({locationId: userLocations.locationId})
            .from(userLocations)
            .where(and(eq(userLocations.userId, managerId), eq(userLocations.locationId, locationId)))

        if (!link) {
            throw new Error(`Manager ${managerId} is not assigned to location ${locationId}`);
        }
    }

    async getManageableLocations(managerId: UserSelect['id']) {
        const role = await this.getUserRole(managerId);

        if (role === 'admin') {
            return this._db
                .select({id: locations.id, name: locations.name})
                .from(locations);
        }

        return this._db
            .select({id: locations.id, name: locations.name})
            .from(userLocations)
            .innerJoin(locations, eq(userLocations.locationId, locations.id))
            .where(eq(userLocations.userId, managerId))
    }

    async createShift(input: CreateShiftInput) {
        await this.assertCanManageLocation(input.managerId, input.locationId);

        const headcount = Math.max(1, input.headcountNeeded ?? 1);
        const rows = Array.from({length: headcount}).map(() => ({
            id: randomUUID(),
            locationId: input.locationId,
            skillId: input.skillId,
            assignedUserId: null,
            startTime: input.startTime,
            endTime: input.endTime,
            status: 'draft' as const,
            isPremium: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        }));

        return this._db.insert(shifts).values(rows).returning();
    }

    async assignShift({
                          managerId,
                          shiftId,
                          staffId
                      }: {
        managerId: UserSelect['id'];
        shiftId: string;
        staffId: UserSelect['id'];
    }) {
        const [shift] = await this._db
            .select({id: shifts.id, locationId: shifts.locationId})
            .from(shifts)
            .where(eq(shifts.id, shiftId))
            .limit(1);

        if (!shift) throw new Error(`Shift ${shiftId} not found`);
        if (!shift.locationId) throw new Error(`Shift ${shiftId} has no location`);

        await this.assertCanManageLocation(managerId, shift.locationId);
        return shiftService(this._db).assignShift({shiftId, staffId});
    }

    async publishWeekSchedule({
                                  managerId,
                                  locationId,
                                  weekStartIso
                              }: {
        managerId: UserSelect['id'];
        locationId: string;
        weekStartIso: string;
    }) {
        await this.assertCanManageLocation(managerId, locationId);

        const weekStart = new Date(weekStartIso);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 7);

        return this._db
            .update(shifts)
            .set({status: 'published', updatedAt: new Date().toISOString()})
            .where(
                and(
                    eq(shifts.locationId, locationId),
                    gte(shifts.startTime, weekStart.toISOString()),
                    lt(shifts.startTime, weekEnd.toISOString())
                )
            )
            .returning();
    }

    async unpublishOrEditShift({
                                   managerId,
                                   shiftId,
                                   cutoffHours = 48,
                                   patch
                               }: {
        managerId: UserSelect['id'];
        shiftId: string;
        cutoffHours?: number;
        patch: Partial<{
            startTime: string;
            endTime: string;
            skillId: string | null;
            assignedUserId: string | null;
            status: 'draft' | 'published';
        }>;
    }) {
        const [shift] = await this._db
            .select({id: shifts.id, locationId: shifts.locationId, startTime: shifts.startTime})
            .from(shifts)
            .where(eq(shifts.id, shiftId))
            .limit(1);

        if (!shift) throw new Error(`Shift ${shiftId} not found`);
        if (!shift.locationId) throw new Error(`Shift ${shiftId} has no location`);

        await this.assertCanManageLocation(managerId, shift.locationId);

        const cutoffTime = new Date(shift.startTime).getTime() - cutoffHours * 60 * 60 * 1000;
        if (Date.now() > cutoffTime) {
            throw new Error(`Cannot edit shift ${shiftId} inside ${cutoffHours}h cutoff window`);
        }

        return this._db
            .update(shifts)
            .set({...patch, updatedAt: new Date().toISOString()})
            .where(eq(shifts.id, shiftId))
            .returning();
    }
}

export const managerService = <DB extends DrizzleDB>(database?: DB): ManagerService<DB> =>
    new ManagerService<DB>(database);
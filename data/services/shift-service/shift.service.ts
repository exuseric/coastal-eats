import { DBClient, type DrizzleDB } from '@/data/clients/db-client/db.client';
import { ShiftInsert, shifts, ShiftSelect } from '@/data/db/schema/shifts.schema';
import { eq } from 'drizzle-orm';
import { UserSelect } from '@/data/db/schema/auth.schema';
import { ShiftAssert } from '@/data/services/shift-service/shift.assert';
import { StaffErrors } from '@/data/services/staff-service/staff.errors';


type ShiftColumns = typeof shifts._.columns;
type SelectedFields = {
    [K in keyof ShiftColumns]?: ShiftColumns[K];
};

class ShiftService<DB extends DrizzleDB = DrizzleDB> extends DBClient<ShiftSelect, ShiftInsert, DB> {

    async getShift<TField extends SelectedFields>({ id, fields }: { id: ShiftSelect['id'], fields: TField }) {
        return await this.query<ShiftSelect>(shifts)
            .select(fields)
            .where(eq(shifts.id, id)).execute();
    }

    async assignShift({ shiftId, staffId }: { shiftId: ShiftSelect['id'], staffId: UserSelect['id'] }) {
        const [shift] = await this.getShift({
            id: shiftId, fields: {
                id: shifts.id,
                startTime: shifts.startTime,
                endTime: shifts.endTime,
                skillId: shifts.skillId,
                locationId: shifts.locationId
            }
        });
        if (!shift) throw StaffErrors.SHIFT_NOT_FOUND(shiftId);
        await new ShiftAssert(this._db).assertStaffEligibleForShift({ staffId, shift });

        const res = await this.update({ data: { assignedUserId: staffId }, model: shifts })
            .where(eq(shifts.id, shiftId)).returning()

        return res;
    }

    async getShiftOrThrow(shiftId: ShiftSelect['id']) {
        const [shift] = await this.getShift({
            id: shiftId,
            fields: {
                id: shifts.id,
                startTime: shifts.startTime,
                endTime: shifts.endTime,
                skillId: shifts.skillId,
                locationId: shifts.locationId,
                assignedUserId: shifts.assignedUserId,
                status: shifts.status,
            },
        });

        if (!shift) throw StaffErrors.SHIFT_NOT_FOUND(shiftId);
        return shift;
    }
}

export const shiftService = <DB extends DrizzleDB>(database?: DB): ShiftService<DB> =>
    new ShiftService<DB>(database);

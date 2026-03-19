import type {UserSelect} from '@/data/db/schema/auth.schema';
import {StaffErrors} from '@/data/services/staff-service/staff.errors';
import type {DrizzleDB} from '@/data/clients/db-client/db.client';
import {evaluateStaffEligibilityForShift, type ShiftEligibilityAssertOptions} from '@/data/services/scheduling-service';


export class ShiftAssert {
    constructor(private readonly db: DrizzleDB) {
    }

    async evaluateStaffEligibilityForShift({ staffId, shift }: {
        staffId: UserSelect['id'],
        shift: ShiftEligibilityAssertOptions
    }) {
        return evaluateStaffEligibilityForShift({
            db: this.db,
            staffId,
            shift,
        });
    }

    async assertStaffEligibleForShift({ staffId, shift }: {
        staffId: UserSelect['id'],
        shift: ShiftEligibilityAssertOptions
    }
    ): Promise<void> {
        const result = await this.evaluateStaffEligibilityForShift({ staffId, shift });

        if (result.eligible) return;

        const firstViolation = result.violations[0];
        if (!firstViolation) return;

        switch (firstViolation.code) {
            case 'SKILL_MISMATCH':
                throw StaffErrors.SKILL_MISMATCH(staffId, shift.id);
            case 'LOCATION_NOT_CERTIFIED':
                throw StaffErrors.LOCATION_NOT_CERTIFIED(staffId, shift.locationId ?? undefined);
            case 'UNAVAILABLE':
                throw StaffErrors.UNAVAILABLE(staffId, shift.id);
            default:
                throw new Error(firstViolation.message);
        }
    }
}
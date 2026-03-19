import {UserSelect} from '@/data/db/schema/auth.schema';
import {ShiftSelect} from '@/data/db/schema/shifts.schema';


export class StaffServiceError extends Error {
    constructor(
        message: string,
        public readonly code: string
    ) {
        super(message);
        this.name = 'StaffServiceError';
    }
}

export const StaffErrors = {
    SKILL_MISMATCH: (staffId?: UserSelect["id"], shiftId?: ShiftSelect["id"]) =>
        new StaffServiceError(
            `Staff ${staffId} does not have the required skill for shift ${shiftId}`,
            'SKILL_MISMATCH'
        ),
    LOCATION_NOT_CERTIFIED: (staffId?: UserSelect["id"], locationId?: string) =>
        new StaffServiceError(
            `Staff ${staffId} is not certified for location ${locationId}`,
            'LOCATION_NOT_CERTIFIED'
        ),
    UNAVAILABLE: (staffId?: UserSelect["id"], shiftId?: ShiftSelect["id"]) =>
        new StaffServiceError(
            `Staff ${staffId} is not available during shift ${shiftId}`,
            'UNAVAILABLE'
        ),
    SHIFT_NOT_FOUND: (shiftId?: ShiftSelect["id"]) =>
        new StaffServiceError(`Shift ${shiftId} not found`, 'SHIFT_NOT_FOUND'),
    STAFF_NOT_FOUND: (staffId?: UserSelect["id"]) =>
        new StaffServiceError(`Staff ${staffId} not found`, 'STAFF_NOT_FOUND'),
    TARGET_NOT_QUALIFIED: (targetId: string, shiftId?: ShiftSelect["id"]) =>
        new StaffServiceError(
            `Target staff ${targetId} is not qualified for shift ${shiftId}`,
            'TARGET_NOT_QUALIFIED'
        ),
    SWAP_NOT_FOUND: (swapId: string) =>
        new StaffServiceError(`Swap request ${swapId} not found`, 'SWAP_NOT_FOUND')
} as const;
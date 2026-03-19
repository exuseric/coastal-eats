import type {UserSelect} from '@/data/db/schema/auth.schema';
import type {ShiftSelect} from '@/data/db/schema/shifts.schema';
import {StaffErrors} from '@/data/services/staff-service/staff.errors';
import {LocationSelect} from '@/data/db/schema/locations.schema';
import {locationService} from '@/data/services/location-service/location.service';
import type {DrizzleDB} from '@/data/clients/db-client/db.client';


export class LocationAssert {
    constructor(private readonly db?: DrizzleDB) {
    }

    async assertCertifiedForLocation({staffId, locationId}: {
                                         staffId: UserSelect['id'],
                                         locationId: ShiftSelect['locationId']
                                     }
    ): Promise<void> {
        if (!locationId) return;

        const staffLocations = await locationService(this.db).getLocations(staffId);
        const isCertified = staffLocations.some((location: LocationSelect) => location.id === locationId);

        if (!isCertified) throw StaffErrors.LOCATION_NOT_CERTIFIED(staffId, locationId);
    }
}

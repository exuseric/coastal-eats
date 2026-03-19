import {DBClient, DrizzleDB} from '@/data/clients/db-client/db.client';
import type {UserInsert, UserSelect} from '@/data/db/schema/auth.schema';
import {LocationSelect} from '@/data/db/schema/locations.schema';
import {locations, userLocations} from '@/data/db/schema';
import {eq} from 'drizzle-orm';


class LocationService<DB extends DrizzleDB = DrizzleDB> extends DBClient<
    UserSelect,
    UserInsert,
    DB
> {

    async getLocations(userId: UserSelect['id']) {
        return this.query<LocationSelect>(userLocations)
            .select({id: locations.id, name: locations.name})
            .innerJoin(locations, eq(userLocations.locationId, locations.id))
            .whereEq(userLocations.userId, userId)
            .execute();
    }
}

export const locationService = <DB extends DrizzleDB>(database?: DB): LocationService<DB> => new LocationService<DB>(database);

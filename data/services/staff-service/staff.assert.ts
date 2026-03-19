import type {UserSelect} from '@/data/db/schema/auth.schema';
import {swapRequests} from '@/data/db/schema/swap-requests.schema';
import {and, eq} from 'drizzle-orm';
import type {DrizzleDB} from '@/data/clients/db-client/db.client';


export class StaffAssert {
    constructor(private readonly _db: DrizzleDB) {}

    async assertPendingSwapLimit(staffId: UserSelect['id']) {
        const pending = await this._db
            .select({ id: swapRequests.id })
            .from(swapRequests)
            .where(and(eq(swapRequests.requestorId, staffId), eq(swapRequests.status, 'pending')));

        if (pending.length >= 3) {
            throw new Error('A staff member cannot have more than 3 pending swap/drop requests at once');
        }
    }
}
'use server';

import { getSession } from '@/lib/auth';
import { managerService } from '@/data/services/manager-service/manager.service';
import { redirect } from 'next/navigation';

export async function getManageableLocationsAction() {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        return [];
    }

    return managerService().getManageableLocations(session.user.id);
}

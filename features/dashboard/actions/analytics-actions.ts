'use server';

import { getSession } from '@/lib/auth';
import { managerService } from '@/data/services/manager-service/manager.service';
import { startOfISOWeek } from 'date-fns';

export async function getComplianceReportAction(locationId: string, weekStartIso?: string) {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        throw new Error('Unauthorized');
    }

    const weekStart = weekStartIso || startOfISOWeek(new Date()).toISOString();

    return managerService().getComplianceReport({
        managerId: session.user.id,
        locationId,
        weekStartIso: weekStart,
    });
}

export async function getFairnessAnalyticsAction(locationId: string, weekStartIso?: string) {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        throw new Error('Unauthorized');
    }

    const weekStart = weekStartIso || startOfISOWeek(new Date()).toISOString();

    return managerService().getFairnessAnalytics({
        managerId: session.user.id,
        locationId,
        weekStartIso: weekStart,
    });
}

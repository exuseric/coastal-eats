'use server';

import { getSession } from '@/lib/auth';
import { managerService } from '@/data/services/manager-service/manager.service';
import { shiftSchema, type ShiftFormValues } from '@/features/scheduling/schema';
import { revalidatePath } from 'next/cache';

export async function createShiftAction(values: ShiftFormValues) {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        throw new Error('Unauthorized');
    }

    const validated = shiftSchema.parse(values);

    const result = await managerService().createShift({
        managerId: session.user.id,
        locationId: validated.locationId,
        skillId: validated.skillId,
        startTime: validated.startTime,
        endTime: validated.endTime,
        headcountNeeded: validated.headcountNeeded,
    });

    revalidatePath('/manager/schedule');
    return result;
}

export async function updateShiftAction(shiftId: string, values: Partial<ShiftFormValues>) {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        throw new Error('Unauthorized');
    }

    const result = await managerService().unpublishOrEditShift({
        managerId: session.user.id,
        shiftId,
        patch: values,
    });

    revalidatePath('/manager/schedule');
    return result;
}

export async function deleteShiftAction(shiftId: string) {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        throw new Error('Unauthorized');
    }

    const result = await managerService().deleteShift({
        managerId: session.user.id,
        shiftId,
    });

    revalidatePath('/manager/schedule');
    return result;
}

import { createNotification } from '@/shared/actions/notification-actions';
import { db } from '@/data/db';
import { shifts } from '@/data/db/schema';
import { and, eq, gte, lt } from 'drizzle-orm';

export async function publishWeekAction(locationId: string, weekStartIso: string) {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        throw new Error('Unauthorized');
    }

    const result = await managerService().publishWeekSchedule({
        managerId: session.user.id,
        locationId,
        weekStartIso,
    });

    // Notify all assigned staff in this week
    const weekStart = new Date(weekStartIso);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const assignedStaff = await db
        .select({ userId: shifts.assignedUserId })
        .from(shifts)
        .where(
            and(
                eq(shifts.locationId, locationId),
                eq(shifts.status, 'published'),
                gte(shifts.startTime, weekStart.toISOString()),
                lt(shifts.startTime, weekEnd.toISOString())
            )
        );

    const uniqueStaffIds = Array.from(new Set(assignedStaff.map(s => s.userId).filter(Boolean))) as string[];

    for (const staffId of uniqueStaffIds) {
        await createNotification({
            userId: staffId,
            title: 'Schedule Published',
            message: `The schedule for week starting ${weekStart.toLocaleDateString()} has been published.`,
            link: '/staff/schedule',
        });
    }

    revalidatePath('/manager/schedule');
    return result;
}

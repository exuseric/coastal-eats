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

    revalidatePath('/manager/schedule');
    return result;
}

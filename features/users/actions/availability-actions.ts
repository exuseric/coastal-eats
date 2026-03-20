'use server';

import { getSession } from '@/lib/auth';
import { db } from '@/data/db';
import { availability } from '@/data/db/schema';
import { and, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { randomUUID } from 'node:crypto';

export async function getAvailabilityAction() {
    const session = await getSession();
    if (!session || session.user.role !== 'staff') {
        throw new Error('Unauthorized');
    }

    return db
        .select()
        .from(availability)
        .where(eq(availability.userId, session.user.id));
}

export async function updateAvailabilityAction(data: {
    id?: string;
    dayOfWeek?: number | null;
    specificDate?: string | null;
    startTime: string;
    endTime: string;
    isAvailable: boolean;
}) {
    const session = await getSession();
    if (!session || session.user.role !== 'staff') {
        throw new Error('Unauthorized');
    }

    if (data.id) {
        await db
            .update(availability)
            .set({
                dayOfWeek: data.dayOfWeek,
                specificDate: data.specificDate,
                startTime: data.startTime,
                endTime: data.endTime,
                isAvailable: data.isAvailable,
                // updatedAt: new Date().toISOString(),
            })
            .where(and(eq(availability.id, data.id), eq(availability.userId, session.user.id)));
    } else {
        await db.insert(availability).values({
            id: randomUUID(),
            userId: session.user.id,
            dayOfWeek: data.dayOfWeek,
            specificDate: data.specificDate,
            startTime: data.startTime,
            endTime: data.endTime,
            isAvailable: data.isAvailable,
            // createdAt: new Date().toISOString(),
            // updatedAt: new Date().toISOString(),
        });
    }

    revalidatePath('/staff/availability');
    revalidatePath('/dashboard');
}

export async function deleteAvailabilityAction(id: string) {
    const session = await getSession();
    if (!session || session.user.role !== 'staff') {
        throw new Error('Unauthorized');
    }

    await db
        .delete(availability)
        .where(and(eq(availability.id, id), eq(availability.userId, session.user.id)));

    revalidatePath('/staff/availability');
    revalidatePath('/dashboard');
}
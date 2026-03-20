'use server';

import { getSession } from '@/lib/auth';
import { db } from '@/data/db';
import { notifications } from '@/data/db/schema';
import { and, eq, desc } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { randomUUID } from 'node:crypto';

export async function getNotificationsAction() {
    const session = await getSession();
    if (!session?.user) return [];

    const data = await db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, session.user.id))
        .orderBy(desc(notifications.createdAt))
        .limit(20);

    return data;
}

export async function markAsReadAction(id: string) {
    const session = await getSession();
    if (!session?.user) throw new Error('Unauthorized');

    await db
        .update(notifications)
        .set({ read: true })
        .where(and(eq(notifications.id, id), eq(notifications.userId, session.user.id)));

    revalidatePath('/');
}

export async function markAllAsReadAction() {
    const session = await getSession();
    if (!session?.user) throw new Error('Unauthorized');

    await db
        .update(notifications)
        .set({ read: true })
        .where(eq(notifications.userId, session.user.id));

    revalidatePath('/');
}

export async function createNotification(input: {
    userId: string;
    title: string;
    message: string;
    link?: string;
}) {
    // This is an internal helper, usually called from other server actions
    await db
        .insert(notifications)
        .values({
            id: randomUUID(),
            userId: input.userId,
            title: input.title,
            message: input.message,
            link: input.link,
            read: false,
            createdAt: new Date().toISOString(),
        });
}

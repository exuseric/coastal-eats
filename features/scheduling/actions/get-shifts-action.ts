'use server';

import { getSession } from '@/lib/auth';
import { db } from '@/data/db';
import { shifts, user, locations } from '@/data/db/schema';
import { skills } from '@/data/db/schema/skills.schema';
import { and, eq, gte, lt } from 'drizzle-orm';
import { addDays } from 'date-fns';

export async function getShiftsAction(locationId: string, weekStartIso: string) {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        return [];
    }

    const weekStart = new Date(weekStartIso);
    const weekEnd = addDays(weekStart, 7);

    const data = await db
        .select({
            id: shifts.id,
            startTime: shifts.startTime,
            endTime: shifts.endTime,
            assignedUserId: shifts.assignedUserId,
            assignedUserName: user.name,
            skillId: shifts.skillId,
            skillName: skills.name,
            status: shifts.status,
            locationId: shifts.locationId,
            headcountNeeded: shifts.headcountNeeded,
        })
        .from(shifts)
        .leftJoin(user, eq(shifts.assignedUserId, user.id))
        .leftJoin(skills, eq(shifts.skillId, skills.id))
        .where(
            and(
                eq(shifts.locationId, locationId),
                gte(shifts.startTime, weekStart.toISOString()),
                lt(shifts.startTime, weekEnd.toISOString())
            )
        );

    return data;
}

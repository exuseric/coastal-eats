'use server';

import { getSession } from '@/lib/auth';
import { db } from '@/data/db';
import { user, userLocations, userSkills, locations, skills } from '@/data/db/schema';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { managerService } from '@/data/services/manager-service/manager.service';

export async function getStaffListAction() {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        throw new Error('Unauthorized');
    }

    const managerId = session.user.id;
    
    // Get locations managed by this manager
    const manageableLocations = await managerService().getManageableLocations(managerId);
    const locationIds = manageableLocations.map(l => l.id);
    
    if (locationIds.length === 0) return [];

    // Get all users who are staff and are certified at these locations
    const staff = await db
        .select({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            skills: sql<string[]>`coalesce(array_agg(distinct ${skills.name}) filter (where ${skills.name} is not null), '{}'::text[])`,
            locationNames: sql<string[]>`coalesce(array_agg(distinct ${locations.name}) filter (where ${locations.name} is not null), '{}'::text[])`,
        })
        .from(user)
        .innerJoin(userLocations, eq(user.id, userLocations.userId))
        .innerJoin(locations, eq(userLocations.locationId, locations.id))
        .leftJoin(userSkills, eq(user.id, userSkills.userId))
        .leftJoin(skills, eq(userSkills.skillId, skills.id))
        .where(
            and(
                eq(user.role, 'staff'),
                inArray(userLocations.locationId, locationIds)
            )
        )
        .groupBy(user.id, user.name, user.email, user.role);
        
    return staff;
}

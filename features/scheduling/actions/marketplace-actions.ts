'use server';

import { getSession } from '@/lib/auth';
import { db } from '@/data/db';
import { shifts, user, swapRequests, locations } from '@/data/db/schema';
import { skills } from '@/data/db/schema/skills.schema';
import { and, eq, isNull, gte, or, inArray, lt } from 'drizzle-orm';
import { staffService } from '@/data/services/staff-service/staff.service';
import { revalidatePath } from 'next/cache';

export async function getMarketplaceShiftsAction() {
    const session = await getSession();
    if (!session || session.user.role !== 'staff') {
        throw new Error('Unauthorized');
    }

    const userId = session.user.id;
    const now = new Date().toISOString();

    // 1. Get unassigned published shifts
    // 2. Get shifts posted for drop (pending swap request with no targetUserId)
    
    // We reuse staffService logic but join with location/skill names for the UI
    const availableShifts = await staffService().getAvailableShifts(userId);
    
    // For each available shift, let's get more details (names)
    // In a real app, we'd do this in a single query with joins, but let's stick to the service pattern for now or extend it.
    
    const detailedShifts = await Promise.all(availableShifts.map(async (s) => {
        const [details] = await db
            .select({
                locationName: locations.name,
                skillName: skills.name,
            })
            .from(shifts)
            .leftJoin(locations, eq(shifts.locationId, locations.id))
            .leftJoin(skills, eq(shifts.skillId, skills.id))
            .where(eq(shifts.id, s.id));
            
        return {
            ...s,
            locationName: details?.locationName || 'Unknown Location',
            skillName: details?.skillName || 'General',
        };
    }));

    return detailedShifts;
}

export async function claimShiftAction(shiftId: string) {
    const session = await getSession();
    if (!session || session.user.role !== 'staff') {
        throw new Error('Unauthorized');
    }

    const userId = session.user.id;
    await staffService().pickUpShift({ staffId: userId, shiftId });
    
    revalidatePath('/staff/marketplace');
    revalidatePath('/dashboard');
    revalidatePath('/staff/schedule');
}

export async function requestDropAction(shiftId: string) {
    const session = await getSession();
    if (!session || session.user.role !== 'staff') {
        throw new Error('Unauthorized');
    }

    const userId = session.user.id;
    await staffService().dropShift({ staffId: userId, shiftId });
    
    revalidatePath('/staff/marketplace');
    revalidatePath('/dashboard');
    revalidatePath('/staff/schedule');
}

export async function getAssignedShiftsAction() {
    const session = await getSession();
    if (!session || session.user.role !== 'staff') {
        throw new Error('Unauthorized');
    }

    const userId = session.user.id;
    return staffService().getAssignedShifts(userId);
}

export async function getStaffSwapRequestsAction() {
    const session = await getSession();
    if (!session || session.user.role !== 'staff') {
        throw new Error('Unauthorized');
    }

    const userId = session.user.id;
    const data = await db
        .select({
            id: swapRequests.id,
            status: swapRequests.status,
            createdAt: swapRequests.createdAt,
            startTime: shifts.startTime,
            locationName: locations.name,
        })
        .from(swapRequests)
        .innerJoin(shifts, eq(swapRequests.shiftId, shifts.id))
        .innerJoin(locations, eq(shifts.locationId, locations.id))
        .where(eq(swapRequests.requestorId, userId));
        
    return data;
}

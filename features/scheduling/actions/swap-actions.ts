'use server';

import { getSession } from '@/lib/auth';
import { db } from '@/data/db';
import { shifts, user, swapRequests, locations } from '@/data/db/schema';
import { and, eq, isNull, gte, or, inArray, lt } from 'drizzle-orm';
import { managerService } from '@/data/services/manager-service/manager.service';
import { staffService } from '@/data/services/staff-service/staff.service';
import { revalidatePath } from 'next/cache';

export async function getPendingSwapsAction() {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        throw new Error('Unauthorized');
    }

    const managerId = session.user.id;
    
    // We need to fetch swap requests for locations this manager manages
    const manageableLocations = await managerService().getManageableLocations(managerId);
    const locationIds = manageableLocations.map(l => l.id);
    
    if (locationIds.length === 0) return [];

    const data = await db
        .select({
            id: swapRequests.id,
            status: swapRequests.status,
            createdAt: swapRequests.createdAt,
            requestorName: user.name,
            targetUserName: sql<string | null>`(SELECT name FROM "user" WHERE id = ${swapRequests.targetUserId})`,
            startTime: shifts.startTime,
            endTime: shifts.endTime,
            locationName: locations.name,
            shiftId: shifts.id,
            requestorId: swapRequests.requestorId,
            targetUserId: swapRequests.targetUserId,
        })
        .from(swapRequests)
        .innerJoin(shifts, eq(swapRequests.shiftId, shifts.id))
        .innerJoin(locations, eq(shifts.locationId, locations.id))
        .innerJoin(user, eq(swapRequests.requestorId, user.id))
        .where(
            and(
                inArray(shifts.locationId, locationIds),
                eq(swapRequests.status, 'pending')
            )
        );
        
    return data;
}

import { sql } from 'drizzle-orm';

import { createNotification } from '@/shared/actions/notification-actions';

export async function approveSwapAction(swapId: string) {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        throw new Error('Unauthorized');
    }

    const [swap] = await db
        .select()
        .from(swapRequests)
        .where(eq(swapRequests.id, swapId))
        .limit(1);

    if (!swap) throw new Error('Swap request not found');

    // Atomic update: swap status and shift assignment
    await db.transaction(async (tx) => {
        // 1. Update swap request status
        await tx
            .update(swapRequests)
            .set({ 
                status: 'approved', 
                managerId: session.user.id 
            })
            .where(eq(swapRequests.id, swapId));

        // 2. Update shift assignment
        await tx
            .update(shifts)
            .set({ 
                assignedUserId: swap.targetUserId,
                updatedAt: new Date().toISOString()
            })
            .where(eq(shifts.id, swap.shiftId!));
    });

    // 3. Notify participants
    if (swap.requestorId) {
        await createNotification({
            userId: swap.requestorId,
            title: 'Swap Approved',
            message: `Your swap/drop request for shift ${swap.shiftId} has been approved.`,
            link: '/staff/schedule',
        });
    }

    if (swap.targetUserId) {
        await createNotification({
            userId: swap.targetUserId,
            title: 'New Shift via Swap',
            message: `You have been assigned a new shift via a swap request.`,
            link: '/staff/schedule',
        });
    }

    revalidatePath('/manager/swaps');
    revalidatePath('/manager/schedule');
    revalidatePath('/dashboard');
}

export async function rejectSwapAction(swapId: string) {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        throw new Error('Unauthorized');
    }

    await db
        .update(swapRequests)
        .set({ 
            status: 'rejected', 
            managerId: session.user.id 
        })
        .where(eq(swapRequests.id, swapId));

    revalidatePath('/manager/swaps');
    revalidatePath('/dashboard');
}
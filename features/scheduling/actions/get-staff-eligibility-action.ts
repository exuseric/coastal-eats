'use server';

import { getSession } from '@/lib/auth';
import { db } from '@/data/db';
import { user } from '@/data/db/schema';
import { eq } from 'drizzle-orm';
import { evaluateStaffEligibilityForShift, type ShiftEligibilityResult } from '@/data/services/scheduling-service/shift-eligibility';

export type StaffWithEligibility = {
    id: string;
    name: string | null;
    email: string;
    eligibility: ShiftEligibilityResult;
};

export async function getStaffEligibilityAction(shift: {
    id: string;
    startTime: string;
    endTime: string;
    skillId: string | null;
    locationId: string;
}) {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        throw new Error('Unauthorized');
    }

    // Get all staff members
    const allStaff = await db
        .select({
            id: user.id,
            name: user.name,
            email: user.email,
        })
        .from(user)
        .where(eq(user.role, 'staff'));

    // Evaluate eligibility for each
    const results: StaffWithEligibility[] = await Promise.all(
        allStaff.map(async (staff) => {
            const eligibility = await evaluateStaffEligibilityForShift({
                db,
                staffId: staff.id,
                shift,
            });
            return {
                ...staff,
                eligibility,
            };
        })
    );

    // Sort: eligible first, then alphabetical
    return results.sort((a, b) => {
        if (a.eligibility.eligible && !b.eligibility.eligible) return -1;
        if (!a.eligibility.eligible && b.eligibility.eligible) return 1;
        return (a.name || '').localeCompare(b.name || '');
    });
}

export async function assignStaffToShiftAction(shiftId: string, staffId: string) {
    const session = await getSession();
    if (!session || (session.user.role !== 'manager' && session.user.role !== 'admin')) {
        throw new Error('Unauthorized');
    }

    // We can use managerService to assign
    const { managerService } = await import('@/data/services/manager-service/manager.service');
    await managerService(db).assignShift({
        managerId: session.user.id,
        shiftId,
        staffId,
    });
}

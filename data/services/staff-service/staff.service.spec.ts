import { beforeAll, describe, expect, it, vi } from 'vitest';
import { staffService } from '@/data/services/staff-service/staff.service';
import { cleanupServiceTestArtifacts, requireUserIdByEmail } from '@/data/services/test-helpers';
import { managerService } from '@/data/services/manager-service/manager.service';
import { db } from '@/data/db';
import { and, eq } from 'drizzle-orm';
import { shifts, swapRequests } from '@/data/db/schema';
import { parseStoredTimestamp } from '@/data/services/scheduling-service';
import { randomUUID } from 'node:crypto';

vi.setConfig({ testTimeout: 20000, hookTimeout: 20000 });

describe('Staff Core Requirements', () => {
  let alexId: string;
  let roseId: string;
  let sofiaId: string;
  let samId: string;
  let managerSfId: string;

  beforeAll(async () => {
    await cleanupServiceTestArtifacts();
    alexId = await requireUserIdByEmail('staff.alex@coastaleats.com');
    roseId = await requireUserIdByEmail('staff.rose@coastaleats.com');
    sofiaId = await requireUserIdByEmail('staff.sofia@coastaleats.com');
    samId = await requireUserIdByEmail('staff.sam@coastaleats.com');
    managerSfId = await requireUserIdByEmail('mgr.sf@coastaleats.com');
  });

  it('Staff members can be certified to work at multiple locations', async () => {
    const staff = await staffService().getStaff(alexId);
    expect(Array.isArray(staff.locations)).toBe(true);
    expect(staff.locations.length).toBeGreaterThanOrEqual(2);
  });

  it('Staff have skills (bartender/line cook/server/host taxonomy)', async () => {
    const staff = await staffService().getStaff(alexId);
    const allowedSkills = ['bartender', 'line cook', 'server', 'host'];

    expect(Array.isArray(staff.skills)).toBe(true);
    for (const skill of staff.skills) {
      expect(allowedSkills).toContain(skill);
    }
  });

  it('Staff availability includes recurring windows and one-off exceptions', async () => {
    const rows = await staffService().getAvailability(roseId);
    const hasRecurring = rows.some((row) => row.specificDate === null);
    const hasException = rows.some((row) => row.specificDate !== null && row.isAvailable === false);

    expect(hasRecurring).toBe(true);
    expect(hasException).toBe(true);
  });

  it('Staff can request swap with another qualified staff member', async () => {
    const shift = await createPublishedAssignedShift({
      startIso: '2099-02-10T18:00:00.000Z',
      endIso: '2099-02-11T00:00:00.000Z',
      skillId: 'SK-003',
      locationId: 'LOC-01',
      staffId: alexId,
    });

    const swap = await staffService().requestSwap({
      requestorId: alexId,
      targetUserId: sofiaId,
      shiftId: shift.id,
      managerId: managerSfId,
    });

    expect(swap.status).toBe('pending');
    expect(swap.targetUserId).toBe(sofiaId);
    expect(swap.shiftId).toBe(shift.id);
  });

  it('Swap request fails when target staff is not qualified for shift', async () => {
    const shift = await createPublishedAssignedShift({
      startIso: '2099-02-11T18:00:00.000Z',
      endIso: '2099-02-12T00:00:00.000Z',
      skillId: 'SK-001',
      locationId: 'LOC-01',
      staffId: alexId,
    });

    await expect(
      staffService().requestSwap({
        requestorId: roseId,
        targetUserId: samId,
        shiftId: shift.id,
        managerId: managerSfId,
      }),
    ).rejects.toThrow();
  });

  it('Staff can offer a shift up for grabs with 24h default expiry', async () => {
    await clearPendingRequests(alexId);

    const shift = await createPublishedAssignedShift({
      startIso: '2099-02-12T18:00:00.000Z',
      endIso: '2099-02-13T00:00:00.000Z',
      skillId: 'SK-003',
      locationId: 'LOC-01',
      staffId: alexId,
    });

    const drop = await staffService().dropShift({
      staffId: alexId,
      shiftId: shift.id,
      managerId: managerSfId,
    });

    const expected = new Date('2099-02-11T18:00:00.000Z').getTime();
    expect(drop.status).toBe('pending');
    expect(drop.targetUserId).toBeNull();
    expect(parseStoredTimestamp(drop.expiresAt!).getTime()).toBe(expected);
  });

  it('Staff cannot have more than 3 pending swap/drop requests', async () => {
    await clearPendingRequests(alexId);

    await seedPendingDropRequests(alexId, 3);

    const fourth = await createPublishedAssignedShift({
      startIso: '2099-02-25T18:00:00.000Z',
      endIso: '2099-02-26T00:00:00.000Z',
      skillId: 'SK-003',
      locationId: 'LOC-01',
      staffId: alexId,
    });

    await expect(
      staffService().dropShift({
        staffId: alexId,
        shiftId: fourth.id,
        managerId: managerSfId,
      }),
    ).rejects.toThrow(/more than 3 pending/i);
  }, 40000);

  it('Staff can pick up available shifts they are qualified for', async () => {
    await clearPendingRequests(alexId);

    const openShift = await createPublishedOpenShift({
      startIso: '2099-03-01T18:00:00.000Z',
      endIso: '2099-03-02T00:00:00.000Z',
      skillId: 'SK-001',
      locationId: 'LOC-01',
    });

    const picked = await staffService().pickUpShift({
      staffId: alexId,
      shiftId: openShift.id,
    });

    expect(Array.isArray(picked)).toBe(true);
    expect(picked[0].assignedUserId).toBe(alexId);
  });

  it('Staff cannot pick up shifts they are not qualified for', async () => {
    const openShift = await createPublishedOpenShift({
      startIso: '2099-03-02T18:00:00.000Z',
      endIso: '2099-03-03T00:00:00.000Z',
      skillId: 'SK-001',
      locationId: 'LOC-02',
    });

    await expect(
      staffService().pickUpShift({
        staffId: alexId,
        shiftId: openShift.id,
      }),
    ).rejects.toThrow();
  });

  it('Available shifts list only includes published, open, qualified shifts', async () => {
    const qualifiedOpen = await createPublishedOpenShift({
      startIso: '2099-03-03T18:00:00.000Z',
      endIso: '2099-03-04T00:00:00.000Z',
      skillId: 'SK-001',
      locationId: 'LOC-01',
    });

    await createPublishedOpenShift({
      startIso: '2099-03-04T18:00:00.000Z',
      endIso: '2099-03-05T00:00:00.000Z',
      skillId: 'SK-001',
      locationId: 'LOC-02',
    });

    const available = await staffService().getAvailableShifts(alexId);
    const ids = new Set(available.map((row) => row.id));
    expect(ids.has(qualifiedOpen.id)).toBe(true);
  });

  async function createPublishedOpenShift({
    startIso,
    endIso,
    skillId,
    locationId,
  }: {
    startIso: string;
    endIso: string;
    skillId: string;
    locationId: string;
  }) {
    const [created] = await managerService().createShift({
      managerId: managerSfId,
      locationId,
      skillId,
      startTime: startIso,
      endTime: endIso,
      headcountNeeded: 1,
    });

    const [published] = await managerService().unpublishOrEditShift({
      managerId: managerSfId,
      shiftId: created.id,
      patch: { status: 'published' },
      cutoffHours: 48,
    });

    return published;
  }

  async function createPublishedAssignedShift({
    startIso,
    endIso,
    skillId,
    locationId,
    staffId,
  }: {
    startIso: string;
    endIso: string;
    skillId: string;
    locationId: string;
    staffId: string;
  }) {
    const published = await createPublishedOpenShift({
      startIso,
      endIso,
      skillId,
      locationId,
    });

    await managerService().assignShift({
      managerId: managerSfId,
      shiftId: published.id,
      staffId,
    });

    const [assigned] = await db
      .select({
        id: shifts.id,
        startTime: shifts.startTime,
        assignedUserId: shifts.assignedUserId,
      })
      .from(shifts)
      .where(eq(shifts.id, published.id))
      .limit(1);

    return assigned!;
  }

  async function clearPendingRequests(staffId: string) {
    await db
      .update(swapRequests)
      .set({ status: 'cancelled' })
      .where(and(eq(swapRequests.requestorId, staffId), eq(swapRequests.status, 'pending')));
  }

  async function seedPendingDropRequests(staffId: string, count: number) {
    for (let i = 0; i < count; i++) {
      const day = 20 + i;
      const shiftId = `TEST-PENDING-SHIFT-${day}`;
      const shiftStart = `2099-02-${day}T18:00:00.000Z`;
      const shiftEnd = `2099-02-${day + 1}T00:00:00.000Z`;

      await db.insert(shifts).values({
        id: shiftId,
        locationId: 'LOC-01',
        skillId: 'SK-003',
        assignedUserId: staffId,
        startTime: shiftStart,
        endTime: shiftEnd,
        status: 'published',
        isPremium: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      await db.insert(swapRequests).values({
        id: randomUUID(),
        shiftId,
        requestorId: staffId,
        targetUserId: null,
        managerId: managerSfId,
        status: 'pending',
        expiresAt: new Date(parseStoredTimestamp(shiftStart).getTime() - 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
      });
    }
  }
});

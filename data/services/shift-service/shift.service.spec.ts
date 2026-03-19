import { beforeAll, describe, expect, it, vi } from 'vitest';
import { managerService } from '@/data/services/manager-service/manager.service';
import { cleanupServiceTestArtifacts, requireUserIdByEmail } from '@/data/services/test-helpers';

vi.setConfig({ testTimeout: 20000, hookTimeout: 20000 });

describe('Shift scheduling constraints', () => {
  let managerSfId: string;
  let alexId: string;
  let samId: string;
  let sofiaId: string;

  beforeAll(async () => {
    await cleanupServiceTestArtifacts();
    managerSfId = await requireUserIdByEmail('mgr.sf@coastaleats.com');
    alexId = await requireUserIdByEmail('staff.alex@coastaleats.com');
    samId = await requireUserIdByEmail('staff.sam@coastaleats.com');
    sofiaId = await requireUserIdByEmail('staff.sofia@coastaleats.com');
  });

  it('Managers can assign specific staff to shifts manually', async () => {
    const [created] = await managerService().createShift({
      managerId: managerSfId,
      locationId: 'LOC-01',
      skillId: 'SK-001',
      startTime: '2099-01-12T16:00:00.000Z',
      endTime: '2099-01-12T23:00:00.000Z',
      headcountNeeded: 1,
    });

    const assigned = await managerService().assignShift({
      managerId: managerSfId,
      shiftId: created.id,
      staffId: sofiaId,
    });

    expect(Array.isArray(assigned)).toBe(true);
    expect(assigned[0].assignedUserId).toBe(sofiaId);
  });

  it('Managers can publish a week schedule', async () => {
    const published = await managerService().publishWeekSchedule({
      managerId: managerSfId,
      locationId: 'LOC-01',
      weekStartIso: '2099-01-12T00:00:00.000Z',
    });

    expect(published.length).toBeGreaterThan(0);
    expect(published.every((row) => row.status === 'published')).toBe(true);
  });

  it('Managers can unpublish/edit before cutoff', async () => {
    const [created] = await managerService().createShift({
      managerId: managerSfId,
      locationId: 'LOC-01',
      skillId: 'SK-003',
      startTime: '2099-01-20T18:00:00.000Z',
      endTime: '2099-01-21T00:00:00.000Z',
      headcountNeeded: 1,
    });

    const [updated] = await managerService().unpublishOrEditShift({
      managerId: managerSfId,
      shiftId: created.id,
      cutoffHours: 48,
      patch: {
        status: 'draft',
        endTime: '2099-01-21T01:00:00.000Z',
      },
    });

    expect(updated.status).toBe('draft');
    expect(updated.endTime).toContain('2099-01-21');
    expect(updated.endTime).toContain('01:00:00');
  });

  it('No double-booking is enforced across locations', async () => {
    const [first] = await managerService().createShift({
      managerId: managerSfId,
      locationId: 'LOC-01',
      skillId: 'SK-001',
      startTime: '2099-01-15T18:00:00.000Z',
      endTime: '2099-01-15T23:00:00.000Z',
      headcountNeeded: 1,
    });

    const [second] = await managerService().createShift({
      managerId: managerSfId,
      locationId: 'LOC-02',
      skillId: 'SK-001',
      startTime: '2099-01-15T22:00:00.000Z',
      endTime: '2099-01-16T03:00:00.000Z',
      headcountNeeded: 1,
    });

    await managerService().assignShift({
      managerId: managerSfId,
      shiftId: first.id,
      staffId: sofiaId,
    });

    await expect(
      managerService().assignShift({
        managerId: managerSfId,
        shiftId: second.id,
        staffId: sofiaId,
      }),
    ).rejects.toThrow(/overlapping shift/i);
  });

  it('Minimum 10 hours between shifts is enforced', async () => {
    const [first] = await managerService().createShift({
      managerId: managerSfId,
      locationId: 'LOC-01',
      skillId: 'SK-001',
      startTime: '2099-01-16T23:00:00.000Z',
      endTime: '2099-01-17T07:00:00.000Z',
      headcountNeeded: 1,
    });

    const [second] = await managerService().createShift({
      managerId: managerSfId,
      locationId: 'LOC-01',
      skillId: 'SK-001',
      startTime: '2099-01-17T16:00:00.000Z',
      endTime: '2099-01-18T00:00:00.000Z',
      headcountNeeded: 1,
    });

    await managerService().assignShift({
      managerId: managerSfId,
      shiftId: first.id,
      staffId: sofiaId,
    });

    await expect(
      managerService().assignShift({
        managerId: managerSfId,
        shiftId: second.id,
        staffId: sofiaId,
      }),
    ).rejects.toThrow(/10 hours/i);
  });

  it('Staff can only be assigned to shifts requiring skills they possess', async () => {
    const [created] = await managerService().createShift({
      managerId: managerSfId,
      locationId: 'LOC-01',
      skillId: 'SK-001',
      startTime: '2099-01-18T18:00:00.000Z',
      endTime: '2099-01-19T00:00:00.000Z',
      headcountNeeded: 1,
    });

    await expect(
      managerService().assignShift({
        managerId: managerSfId,
        shiftId: created.id,
        staffId: samId,
      }),
    ).rejects.toThrow(/required skill/i);
  });

  it("Staff can only be assigned to locations they're certified for", async () => {
    const [created] = await managerService().createShift({
      managerId: managerSfId,
      locationId: 'LOC-02',
      skillId: 'SK-001',
      startTime: '2099-01-19T18:00:00.000Z',
      endTime: '2099-01-20T00:00:00.000Z',
      headcountNeeded: 1,
    });

    await expect(
      managerService().assignShift({
        managerId: managerSfId,
        shiftId: created.id,
        staffId: alexId,
      }),
    ).rejects.toThrow(/not certified/i);
  });

  it('Staff can only be assigned during their available hours', async () => {
    const [created] = await managerService().createShift({
      managerId: managerSfId,
      locationId: 'LOC-01',
      skillId: 'SK-003',
      startTime: '2099-01-15T03:00:00.000Z',
      endTime: '2099-01-15T07:00:00.000Z',
      headcountNeeded: 1,
    });

    await expect(
      managerService().assignShift({
        managerId: managerSfId,
        shiftId: created.id,
        staffId: alexId,
      }),
    ).rejects.toThrow(/not available/i);
  });
});

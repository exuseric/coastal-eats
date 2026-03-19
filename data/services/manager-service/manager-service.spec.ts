import { beforeAll, describe, expect, it } from 'vitest';
import { managerService } from '@/data/services/manager-service/manager.service';
import { requireUserIdByEmail } from '@/data/services/test-helpers';

describe('Manager and admin location visibility', () => {
  let managerSfId: string;
  let managerNyId: string;
  let adminId: string;

  beforeAll(async () => {
    managerSfId = await requireUserIdByEmail('mgr.sf@coastaleats.com');
    managerNyId = await requireUserIdByEmail('mgr.ny@coastaleats.com');
    adminId = await requireUserIdByEmail('admin@coastaleats.com');
  });

  it("Managers can only see/manage locations they're assigned to", async () => {
    const locations = await managerService().getManageableLocations(managerSfId);
    const ids = new Set(locations.map((row) => row.id));

    expect(ids.has('LOC-01')).toBe(true);
    expect(ids.has('LOC-02')).toBe(true);
    expect(ids.has('LOC-03')).toBe(false);
    expect(ids.has('LOC-04')).toBe(false);
  });

  it('Admins see everything', async () => {
    const locations = await managerService().getManageableLocations(adminId);
    const ids = new Set(locations.map((row) => row.id));

    expect(ids.has('LOC-01')).toBe(true);
    expect(ids.has('LOC-02')).toBe(true);
    expect(ids.has('LOC-03')).toBe(true);
    expect(ids.has('LOC-04')).toBe(true);
  });

  it('Managers cannot create shifts at locations they do not manage', async () => {
    const attempt = managerService().createShift({
      managerId: managerSfId,
      locationId: 'LOC-03',
      skillId: 'SK-003',
      startTime: '2099-01-05T15:00:00.000Z',
      endTime: '2099-01-05T23:00:00.000Z',
      headcountNeeded: 1,
    });

    await expect( attempt).rejects.toThrow(/not assigned to location/i);
  });

  it('Manager can create shifts with location/time/required-skill/headcount', async () => {
    const created = await managerService().createShift({
      managerId: managerNyId,
      locationId: 'LOC-03',
      skillId: 'SK-003',
      startTime: '2099-01-06T17:00:00.000Z',
      endTime: '2099-01-06T23:00:00.000Z',
      headcountNeeded: 2,
    });

    expect(created.length).toBe(2);
    expect(created[0].status).toBe('draft');
    expect(created[1].status).toBe('draft');
  });
});
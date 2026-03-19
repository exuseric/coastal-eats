import { beforeAll, describe, expect, it } from 'vitest';
import { availabilityService } from '@/data/services/availability-service/availability.service';
import { cleanupServiceTestArtifacts, requireUserIdByEmail } from '@/data/services/test-helpers';

describe('Availability constraints', () => {
  let alexId: string;
  let roseId: string;

  beforeAll(async () => {
    await cleanupServiceTestArtifacts();
    alexId = await requireUserIdByEmail('staff.alex@coastaleats.com');
    roseId = await requireUserIdByEmail('staff.rose@coastaleats.com');
  });

  it('Recurring weekly windows are enforced (Alex: daily 09:00-17:00)', async () => {
    const start = new Date('2026-03-18T17:00:00.000Z');
    const end = new Date('2026-03-18T23:00:00.000Z');

    const isAvailable = await availabilityService().isAvailableDuring(alexId, start, end, { locationId: 'LOC-01' });
    expect(isAvailable).toBe(true);
  });

  it('One-off exceptions override recurring windows (Rose specific-date unavailable)', async () => {
    const start = new Date('2026-03-19T02:00:00.000Z');
    const end = new Date('2026-03-19T05:00:00.000Z');

    const isAvailable = await availabilityService().isAvailableDuring(roseId, start, end, { locationId: 'LOC-01' });
    expect(isAvailable).toBe(false);
  });
});

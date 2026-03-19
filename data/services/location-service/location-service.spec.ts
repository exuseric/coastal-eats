import { beforeAll, describe, expect, it } from 'vitest';
import { locationService } from '@/data/services/location-service/location.service';
import { requireUserIdByEmail } from '@/data/services/test-helpers';

describe('Location certification service', () => {
  let alexId: string;

  beforeAll(async () => {
    alexId = await requireUserIdByEmail('staff.alex@coastaleats.com');
  });

  it('Returns all certified locations for a user', async () => {
    const rows = await locationService().getLocations(alexId);
    const ids = new Set(rows.map((row) => row.id));

    expect(ids.has('LOC-01')).toBe(true);
    expect(ids.has('LOC-03')).toBe(true);
  });
});

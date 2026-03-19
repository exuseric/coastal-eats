import { eq, gte, inArray } from 'drizzle-orm';
import { db } from '@/data/db';
import { shifts, swapRequests } from '@/data/db/schema';
import { user } from '@/data/db/schema/auth.schema';

export async function requireUserIdByEmail(email: string) {
  const [found] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
  if (!found) {
    throw new Error(`Seed user not found for email: ${email}`);
  }
  return found.id;
}

export async function cleanupServiceTestArtifacts() {
  const testShifts = await db
    .select({ id: shifts.id })
    .from(shifts)
    .where(gte(shifts.startTime, '2099-01-01 00:00:00'));

  const shiftIds = testShifts.map((shift) => shift.id);

  if (!shiftIds.length) return;

  await db.delete(swapRequests).where(inArray(swapRequests.shiftId, shiftIds));
  await db.delete(shifts).where(inArray(shifts.id, shiftIds));
}

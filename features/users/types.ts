import type { user } from "@/data/db/schema";

// ── Row type straight from Drizzle ──────────────────────────────────────────
export type UserRow = typeof user.$inferSelect;
export type UserRole = UserRow["role"];

// ── Enriched profile (joins locations + skills) ──────────────────────────────
export type UserProfile = UserRow & {
  locationIds: string[];
  skillIds: string[];
};

// ── Service input shapes ─────────────────────────────────────────────────────
export type CreateUserInput = {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  locationIds?: string[];
  skillIds?: string[];
};

export type UpdateUserInput = {
  userId: string;
  name?: string;
  role?: UserRole;
  /** When supplied, fully replaces existing location certifications. */
  locationIds?: string[];
  /** When supplied, fully replaces existing skill assignments. */
  skillIds?: string[];
};

export type SetAvailabilityInput = {
  userId: string;
  /** 0 = Sun … 6 = Sat. Omit when setting a one-off date override. */
  dayOfWeek?: number;
  /** ISO date string (YYYY-MM-DD). Omit for recurring weekly windows. */
  specificDate?: string;
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  isAvailable: boolean;
};

// ── Service result wrapper ───────────────────────────────────────────────────
export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

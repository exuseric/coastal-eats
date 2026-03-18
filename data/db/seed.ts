/**
 * seed.ts — Coastal Eats full seed
 *
 * Covers every evaluation scenario from the ShiftSync brief:
 *  1. Sunday Night Chaos   – unassigned shift tonight needing last-minute coverage
 *  2. Overtime Trap        – one staff member pushed to 52 h in the current week
 *  3. Timezone Tangle      – staff certified at both a PT and an ET location
 *  4. Simultaneous Assign  – same bartender desired by two managers at the same time
 *  5. Fairness Complaint   – skewed premium-shift history for one staff member
 *  6. Regret Swap          – a pending swap request that can be cancelled
 *
 * Run:  npx tsx data/db/seed.ts
 */

import "dotenv/config";
import { auth } from "@/auth.config";
import { db } from "@/data/db";
import {
  user,
  locations as userLocations,
} from "@/data/db/schema";
import { eq } from "drizzle-orm";
import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  date,
  time,
  jsonb,
  primaryKey,
  pgEnum,
} from "drizzle-orm/pg-core";

// ─── inline table references (avoids circular-import issues in plain tsx) ────
// We reference the raw table objects so Drizzle can build the correct queries.
// The actual DDL already exists in the database; we are only inserting rows.

const locations = pgTable("locations", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address"),
  timezone: text("timezone").notNull().default("UTC"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

const skills = pgTable("skills", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(),
});

const userSkills = pgTable(
  "user_skills",
  {
    userId: text("user_id").notNull(),
    skillId: text("skill_id").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.skillId] })],
);

const shiftStatusEnum = pgEnum("shift_status", ["draft", "published"]);

const shifts = pgTable("shifts", {
  id: text("id").primaryKey(),
  locationId: text("location_id"),
  skillId: text("skill_id"),
  assignedUserId: text("assigned_user_id"),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  status: shiftStatusEnum("status").notNull().default("draft"),
  isPremium: boolean("is_premium").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

const availability = pgTable("availability", {
  id: text("id").primaryKey(),
  userId: text("user_id"),
  dayOfWeek: integer("day_of_week"),      // 0=Sun … 6=Sat; null when specific_date set
  specificDate: date("specific_date"),    // one-off override; null for recurring
  startTime: time("start_time").notNull(),
  endTime: time("end_time").notNull(),
  isAvailable: boolean("is_available").notNull().default(true),
});

const swapStatusEnum = pgEnum("swap_status", [
  "pending",
  "accepted",
  "approved",
  "rejected",
  "cancelled",
]);

const swapRequests = pgTable("swap_requests", {
  id: text("id").primaryKey(),
  shiftId: text("shift_id"),
  requestorId: text("requestor_id"),
  targetUserId: text("target_user_id"),
  managerId: text("manager_id"),
  status: swapStatusEnum("status").notNull().default("pending"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

const auditLogs = pgTable("audit_logs", {
  id: text("id").primaryKey(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  action: text("action").notNull(),
  performedBy: text("performed_by"),
  beforeState: jsonb("before_state"),
  afterState: jsonb("after_state"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ─── helpers ─────────────────────────────────────────────────────────────────

/** Generate a short deterministic-looking id */
function id(prefix: string, n: number | string) {
  return `${prefix}-${String(n).padStart(3, "0")}`;
}

/** Return a UTC Date for "today at HH:MM" in the given IANA timezone */
function localTime(ianaZone: string, isoDate: string, hhmm: string): Date {
  return new Date(`${isoDate}T${hhmm}:00${tzOffset(ianaZone, isoDate)}`);
}

/** Very small helper – returns the UTC-offset string for a timezone on a date */
function tzOffset(tz: string, isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00`);
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    timeZoneName: "shortOffset",
  });
  const parts = formatter.formatToParts(d);
  const raw = parts.find((p) => p.type === "timeZoneName")?.value ?? "UTC";
  // raw is like "GMT-7" or "GMT+5:30"
  const match = raw.match(/GMT([+-]\d+(?::\d+)?)?/);
  if (!match || !match[1]) return "Z";
  const [hours, minutes = "00"] = match[1].replace("+", "").split(":");
  const sign = match[1].startsWith("-") ? "-" : "+";
  return `${sign}${String(Math.abs(Number(hours))).padStart(2, "0")}:${minutes.padStart(2, "0")}`;
}

/** Days-ago / days-ahead helpers */
function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}
function daysAhead(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}
function isoDate(d: Date) {
  return d.toISOString().split("T")[0];
}

// ─── static ids ──────────────────────────────────────────────────────────────

// Locations
const LOC_SF_MAIN   = "LOC-01"; // San Francisco Main  – America/Los_Angeles (PT)
const LOC_SF_PIER   = "LOC-02"; // San Francisco Pier  – America/Los_Angeles (PT)
const LOC_NY_TIMES  = "LOC-03"; // New York Times Sq   – America/New_York    (ET)
const LOC_NY_BROOK  = "LOC-04"; // New York Brooklyn   – America/New_York    (ET)

// Skills
const SK_BARTENDER  = "SK-001";
const SK_LINE_COOK  = "SK-002";
const SK_SERVER     = "SK-003";
const SK_HOST       = "SK-004";

// Users – managers
const MGR_SF = "USR-MGR-SF";
const MGR_NY = "USR-MGR-NY";

// Users – staff (15 realistic members)
const STAFF_ALEX    = "USR-STF-001"; // bartender + server   (PT+ET certified) – timezone tangle
const STAFF_JORDAN  = "USR-STF-002"; // bartender            – simultaneous assign target
const STAFF_SAM     = "USR-STF-003"; // server + host        – fairness complaint (few Sat evenings)
const STAFF_MARIA   = "USR-STF-004"; // server               – swap partner
const STAFF_JAMES   = "USR-STF-005"; // line cook
const STAFF_PRIYA   = "USR-STF-006"; // line cook + server
const STAFF_CHEN    = "USR-STF-007"; // host + server
const STAFF_SOFIA   = "USR-STF-008"; // bartender + server   – overtime trap (approaching 52 h)
const STAFF_MARCUS  = "USR-STF-009"; // line cook
const STAFF_LENA    = "USR-STF-010"; // server + bartender
const STAFF_OMAR    = "USR-STF-011"; // server
const STAFF_NINA    = "USR-STF-012"; // host
const STAFF_DAVID   = "USR-STF-013"; // line cook + host
const STAFF_ROSE    = "USR-STF-014"; // server               – Sunday-night callout (shift unassigned)
const STAFF_TOBIAS  = "USR-STF-015"; // bartender

// Admin
const ADMIN = "USR-ADMIN-001";

// ─── seed data arrays ────────────────────────────────────────────────────────

const LOCATIONS = [
  { id: LOC_SF_MAIN,  name: "Coastal Eats SF – Main St",    address: "100 Main St, San Francisco, CA 94105",        timezone: "America/Los_Angeles" },
  { id: LOC_SF_PIER,  name: "Coastal Eats SF – Pier 39",    address: "Pier 39, San Francisco, CA 94133",            timezone: "America/Los_Angeles" },
  { id: LOC_NY_TIMES, name: "Coastal Eats NY – Times Sq",   address: "1500 Broadway, New York, NY 10036",           timezone: "America/New_York" },
  { id: LOC_NY_BROOK, name: "Coastal Eats NY – Brooklyn",   address: "200 Atlantic Ave, Brooklyn, NY 11201",        timezone: "America/New_York" },
];

const SKILLS = [
  { id: SK_BARTENDER, name: "bartender" },
  { id: SK_LINE_COOK, name: "line cook" },
  { id: SK_SERVER,    name: "server" },
  { id: SK_HOST,      name: "host" },
];

// ─── users (Better Auth handles accounts; we patch role + insert locations/skills) ──

interface SeedUser {
  id: string;
  email: string;
  password: string;
  name: string;
  role: "admin" | "manager" | "staff";
  locations: string[];
  skills: string[];
  desiredHoursPerWeek?: number;
}

const SEED_USERS: SeedUser[] = [
  // ── Admin ──────────────────────────────────────────────────────────────
  {
    id: ADMIN,
    email: "admin@coastaleats.com",
    password: "admin123",
    name: "Casey Admin",
    role: "admin",
    locations: [LOC_SF_MAIN, LOC_SF_PIER, LOC_NY_TIMES, LOC_NY_BROOK],
    skills: [],
  },

  // ── Managers ───────────────────────────────────────────────────────────
  {
    id: MGR_SF,
    email: "mgr.sf@coastaleats.com",
    password: "manager123",
    name: "Diane (SF Manager)",
    role: "manager",
    locations: [LOC_SF_MAIN, LOC_SF_PIER],
    skills: [],
  },
  {
    id: MGR_NY,
    email: "mgr.ny@coastaleats.com",
    password: "manager123",
    name: "Victor (NY Manager)",
    role: "manager",
    locations: [LOC_NY_TIMES, LOC_NY_BROOK],
    skills: [],
  },

  // ── Staff ──────────────────────────────────────────────────────────────

  // Timezone Tangle: certified at PT *and* ET locations; availability "09:00–17:00"
  {
    id: STAFF_ALEX,
    email: "staff.alex@coastaleats.com",
    password: "staff123",
    name: "Alex Rivera",
    role: "staff",
    locations: [LOC_SF_MAIN, LOC_NY_TIMES], // PT + ET
    skills: [SK_BARTENDER, SK_SERVER],
    desiredHoursPerWeek: 32,
  },

  // Simultaneous-assign target: the only bartender certified at both SF locations
  {
    id: STAFF_JORDAN,
    email: "staff.jordan@coastaleats.com",
    password: "staff123",
    name: "Jordan Blake",
    role: "staff",
    locations: [LOC_SF_MAIN, LOC_SF_PIER],
    skills: [SK_BARTENDER],
    desiredHoursPerWeek: 40,
  },

  // Fairness complaint: has the skill/cert but rarely gets Sat-evening premium shifts
  {
    id: STAFF_SAM,
    email: "staff.sam@coastaleats.com",
    password: "staff123",
    name: "Sam Osei",
    role: "staff",
    locations: [LOC_SF_MAIN, LOC_SF_PIER],
    skills: [SK_SERVER, SK_HOST],
    desiredHoursPerWeek: 35,
  },

  // Swap partner for Regret Swap scenario
  {
    id: STAFF_MARIA,
    email: "staff.maria@coastaleats.com",
    password: "staff123",
    name: "Maria Santos",
    role: "staff",
    locations: [LOC_SF_MAIN],
    skills: [SK_SERVER],
    desiredHoursPerWeek: 30,
  },

  {
    id: STAFF_JAMES,
    email: "staff.james@coastaleats.com",
    password: "staff123",
    name: "James Kowalski",
    role: "staff",
    locations: [LOC_SF_MAIN, LOC_SF_PIER],
    skills: [SK_LINE_COOK],
    desiredHoursPerWeek: 40,
  },

  {
    id: STAFF_PRIYA,
    email: "staff.priya@coastaleats.com",
    password: "staff123",
    name: "Priya Nair",
    role: "staff",
    locations: [LOC_NY_TIMES, LOC_NY_BROOK],
    skills: [SK_LINE_COOK, SK_SERVER],
    desiredHoursPerWeek: 36,
  },

  {
    id: STAFF_CHEN,
    email: "staff.chen@coastaleats.com",
    password: "staff123",
    name: "Chen Wei",
    role: "staff",
    locations: [LOC_NY_TIMES],
    skills: [SK_HOST, SK_SERVER],
    desiredHoursPerWeek: 24,
  },

  // Overtime trap: will be scheduled for ~52 h this week
  {
    id: STAFF_SOFIA,
    email: "staff.sofia@coastaleats.com",
    password: "staff123",
    name: "Sofia Reyes",
    role: "staff",
    locations: [LOC_SF_MAIN, LOC_SF_PIER],
    skills: [SK_BARTENDER, SK_SERVER],
    desiredHoursPerWeek: 40,
  },

  {
    id: STAFF_MARCUS,
    email: "staff.marcus@coastaleats.com",
    password: "staff123",
    name: "Marcus Thompson",
    role: "staff",
    locations: [LOC_NY_BROOK],
    skills: [SK_LINE_COOK],
    desiredHoursPerWeek: 40,
  },

  {
    id: STAFF_LENA,
    email: "staff.lena@coastaleats.com",
    password: "staff123",
    name: "Lena Müller",
    role: "staff",
    locations: [LOC_SF_MAIN],
    skills: [SK_SERVER, SK_BARTENDER],
    desiredHoursPerWeek: 30,
  },

  {
    id: STAFF_OMAR,
    email: "staff.omar@coastaleats.com",
    password: "staff123",
    name: "Omar Hassan",
    role: "staff",
    locations: [LOC_NY_TIMES, LOC_NY_BROOK],
    skills: [SK_SERVER],
    desiredHoursPerWeek: 32,
  },

  {
    id: STAFF_NINA,
    email: "staff.nina@coastaleats.com",
    password: "staff123",
    name: "Nina Patel",
    role: "staff",
    locations: [LOC_NY_BROOK],
    skills: [SK_HOST],
    desiredHoursPerWeek: 20,
  },

  {
    id: STAFF_DAVID,
    email: "staff.david@coastaleats.com",
    password: "staff123",
    name: "David Okonkwo",
    role: "staff",
    locations: [LOC_SF_PIER],
    skills: [SK_LINE_COOK, SK_HOST],
    desiredHoursPerWeek: 40,
  },

  // Sunday-night callout: the shift she was assigned is left unassigned tonight
  {
    id: STAFF_ROSE,
    email: "staff.rose@coastaleats.com",
    password: "staff123",
    name: "Rose Yamamoto",
    role: "staff",
    locations: [LOC_SF_MAIN],
    skills: [SK_SERVER],
    desiredHoursPerWeek: 28,
  },

  {
    id: STAFF_TOBIAS,
    email: "staff.tobias@coastaleats.com",
    password: "staff123",
    name: "Tobias Stern",
    role: "staff",
    locations: [LOC_SF_MAIN, LOC_SF_PIER],
    skills: [SK_BARTENDER],
    desiredHoursPerWeek: 35,
  },
];

// ─── availability ─────────────────────────────────────────────────────────────
// day_of_week: 0=Sun, 1=Mon, … 6=Sat

function avail(n: number, userId: string, dayOfWeek: number | null, specificDate: string | null, start: string, end: string, isAvailable = true) {
  return {
    id: `AV-${String(n).padStart(4, "0")}`,
    userId,
    dayOfWeek,
    specificDate,
    startTime: start,
    endTime: end,
    isAvailable,
  };
}

let avN = 1;
const AVAILABILITY: ReturnType<typeof avail>[] = [];

// Helper: add recurring availability for every day of the week
function addWeeklyAvail(userId: string, start: string, end: string) {
  for (let d = 0; d <= 6; d++) {
    AVAILABILITY.push(avail(avN++, userId, d, null, start, end));
  }
}

// Alex – "09:00–17:00" every day (Timezone Tangle hero)
addWeeklyAvail(STAFF_ALEX, "09:00", "17:00");

// Jordan – available every day 14:00–23:00
addWeeklyAvail(STAFF_JORDAN, "14:00", "23:00");

// Sam – Mon–Fri 10:00–22:00, Sat–Sun 12:00–22:00
for (let d = 1; d <= 5; d++) AVAILABILITY.push(avail(avN++, STAFF_SAM, d, null, "10:00", "22:00"));
AVAILABILITY.push(avail(avN++, STAFF_SAM, 0, null, "12:00", "22:00"));
AVAILABILITY.push(avail(avN++, STAFF_SAM, 6, null, "12:00", "22:00"));

// Maria – Mon–Sat 11:00–21:00; Sunday unavailable (one-off today for Regret Swap)
for (let d = 1; d <= 6; d++) AVAILABILITY.push(avail(avN++, STAFF_MARIA, d, null, "11:00", "21:00"));
// specific unavailability on today's date (Sun)
AVAILABILITY.push(avail(avN++, STAFF_MARIA, 0, null, "00:00", "23:59", false));

// James – Mon–Fri 08:00–18:00
for (let d = 1; d <= 5; d++) AVAILABILITY.push(avail(avN++, STAFF_JAMES, d, null, "08:00", "18:00"));

// Priya – all week 10:00–22:00
addWeeklyAvail(STAFF_PRIYA, "10:00", "22:00");

// Chen – Tue–Sat 12:00–22:00
for (let d = 2; d <= 6; d++) AVAILABILITY.push(avail(avN++, STAFF_CHEN, d, null, "12:00", "22:00"));

// Sofia – all week 08:00–23:00 (she can be scheduled long; enables overtime trap)
addWeeklyAvail(STAFF_SOFIA, "08:00", "23:00");

// Marcus – Mon–Sun 10:00–22:00
addWeeklyAvail(STAFF_MARCUS, "10:00", "22:00");

// Lena – Mon–Sat 15:00–23:00
for (let d = 1; d <= 6; d++) AVAILABILITY.push(avail(avN++, STAFF_LENA, d, null, "15:00", "23:00"));

// Omar – all week 11:00–22:00
addWeeklyAvail(STAFF_OMAR, "11:00", "22:00");

// Nina – Fri–Sun 10:00–20:00
[5, 6, 0].forEach(d => AVAILABILITY.push(avail(avN++, STAFF_NINA, d, null, "10:00", "20:00")));

// David – all week 08:00–16:00
addWeeklyAvail(STAFF_DAVID, "08:00", "16:00");

// Rose – Mon–Sun 16:00–23:00 (evening server); one-off UNavailability today (callout)
addWeeklyAvail(STAFF_ROSE, "16:00", "23:00");
AVAILABILITY.push(avail(avN++, STAFF_ROSE, null, isoDate(new Date()), "00:00", "23:59", false));

// Tobias – Thu–Mon 14:00–23:00
[4, 5, 6, 0, 1].forEach(d => AVAILABILITY.push(avail(avN++, STAFF_TOBIAS, d, null, "14:00", "23:00")));

// ─── shifts ───────────────────────────────────────────────────────────────────

/**
 * We pick a concrete "this week" anchored to today (Mon–Sun).
 * Shifts are given as UTC timestamps built from local-time strings.
 */

const TODAY = new Date();
const DAY = 86_400_000; // ms

// Find this week's Monday
function getMondayOfCurrentWeek(): Date {
  const d = new Date(TODAY);
  const day = d.getDay(); // 0=Sun
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

const MON = getMondayOfCurrentWeek();
function weekDay(offset: number): Date {
  return new Date(MON.getTime() + offset * DAY);
}

// isoDate for each day of current week
const D = {
  mon: isoDate(weekDay(0)),
  tue: isoDate(weekDay(1)),
  wed: isoDate(weekDay(2)),
  thu: isoDate(weekDay(3)),
  fri: isoDate(weekDay(4)),
  sat: isoDate(weekDay(5)),
  sun: isoDate(weekDay(6)),
};

// Also past weeks for fairness history
const LAST_WK = {
  fri: isoDate(new Date(MON.getTime() - 3 * DAY)),
  sat: isoDate(new Date(MON.getTime() - 2 * DAY)),
  sun: isoDate(new Date(MON.getTime() - 1 * DAY)),
};
const TWO_WK = {
  fri: isoDate(new Date(MON.getTime() - 10 * DAY)),
  sat: isoDate(new Date(MON.getTime() - 9 * DAY)),
};
const THREE_WK = {
  fri: isoDate(new Date(MON.getTime() - 17 * DAY)),
  sat: isoDate(new Date(MON.getTime() - 16 * DAY)),
};

const PT = "America/Los_Angeles";
const ET = "America/New_York";

let shiftN = 1;
function sh(
  locationId: string,
  skillId: string,
  dateStr: string,
  startHHMM: string,
  endHHMM: string,
  assignedUserId: string | null,
  status: "draft" | "published" = "published",
  isPremium = false,
): (typeof SHIFTS)[number] {
  const tz = [LOC_SF_MAIN, LOC_SF_PIER].includes(locationId) ? PT : ET;
  const start = localTime(tz, dateStr, startHHMM);
  // Handle overnight: if end is earlier clock-time, add a day
  const rawEnd = localTime(tz, dateStr, endHHMM);
  const end = rawEnd <= start ? new Date(rawEnd.getTime() + DAY) : rawEnd;
  const n = shiftN++;
  return {
    id: `SH-${String(n).padStart(4, "0")}`,
    locationId,
    skillId,
    assignedUserId,
    startTime: start,
    endTime: end,
    status,
    isPremium,
    createdAt: new Date(start.getTime() - 7 * DAY),
    updatedAt: new Date(start.getTime() - 7 * DAY),
  };
}

const SHIFTS: {
  id: string;
  locationId: string;
  skillId: string;
  assignedUserId: string | null;
  startTime: Date;
  endTime: Date;
  status: "draft" | "published";
  isPremium: boolean;
  createdAt: Date;
  updatedAt: Date;
}[] = [];

// ─── current week published schedule ─────────────────────────────────────────

// Monday
SHIFTS.push(sh(LOC_SF_MAIN,   SK_SERVER,    D.mon, "11:00", "19:00", STAFF_LENA,    "published"));
SHIFTS.push(sh(LOC_SF_MAIN,   SK_LINE_COOK, D.mon, "10:00", "18:00", STAFF_JAMES,   "published"));
SHIFTS.push(sh(LOC_SF_MAIN,   SK_BARTENDER, D.mon, "14:00", "22:00", STAFF_JORDAN,  "published"));
SHIFTS.push(sh(LOC_SF_MAIN,   SK_SERVER,    D.mon, "15:00", "23:00", STAFF_ROSE,    "published"));
SHIFTS.push(sh(LOC_SF_PIER,   SK_HOST,      D.mon, "10:00", "18:00", STAFF_DAVID,   "published"));
SHIFTS.push(sh(LOC_SF_PIER,   SK_SERVER,    D.mon, "12:00", "20:00", STAFF_SAM,     "published"));
SHIFTS.push(sh(LOC_NY_TIMES,  SK_SERVER,    D.mon, "12:00", "20:00", STAFF_OMAR,    "published"));
SHIFTS.push(sh(LOC_NY_TIMES,  SK_LINE_COOK, D.mon, "10:00", "18:00", STAFF_PRIYA,   "published"));
SHIFTS.push(sh(LOC_NY_BROOK,  SK_LINE_COOK, D.mon, "10:00", "18:00", STAFF_MARCUS,  "published"));
SHIFTS.push(sh(LOC_NY_BROOK,  SK_HOST,      D.mon, "11:00", "19:00", STAFF_NINA,    "published"));

// Tuesday
SHIFTS.push(sh(LOC_SF_MAIN,   SK_BARTENDER, D.tue, "14:00", "22:00", STAFF_SOFIA,   "published"));
SHIFTS.push(sh(LOC_SF_MAIN,   SK_SERVER,    D.tue, "11:00", "19:00", STAFF_MARIA,   "published"));
SHIFTS.push(sh(LOC_SF_MAIN,   SK_LINE_COOK, D.tue, "10:00", "18:00", STAFF_JAMES,   "published"));
SHIFTS.push(sh(LOC_SF_PIER,   SK_SERVER,    D.tue, "12:00", "20:00", STAFF_SAM,     "published"));
SHIFTS.push(sh(LOC_NY_TIMES,  SK_SERVER,    D.tue, "12:00", "20:00", STAFF_OMAR,    "published"));
SHIFTS.push(sh(LOC_NY_TIMES,  SK_LINE_COOK, D.tue, "10:00", "18:00", STAFF_PRIYA,   "published"));
SHIFTS.push(sh(LOC_NY_BROOK,  SK_LINE_COOK, D.tue, "10:00", "18:00", STAFF_MARCUS,  "published"));

// Wednesday
SHIFTS.push(sh(LOC_SF_MAIN,   SK_BARTENDER, D.wed, "14:00", "22:00", STAFF_SOFIA,   "published"));
SHIFTS.push(sh(LOC_SF_MAIN,   SK_SERVER,    D.wed, "15:00", "23:00", STAFF_LENA,    "published"));
SHIFTS.push(sh(LOC_SF_MAIN,   SK_LINE_COOK, D.wed, "10:00", "18:00", STAFF_JAMES,   "published"));
SHIFTS.push(sh(LOC_SF_PIER,   SK_HOST,      D.wed, "10:00", "18:00", STAFF_DAVID,   "published"));
SHIFTS.push(sh(LOC_SF_PIER,   SK_SERVER,    D.wed, "12:00", "20:00", STAFF_SAM,     "published"));
SHIFTS.push(sh(LOC_NY_TIMES,  SK_SERVER,    D.wed, "12:00", "20:00", STAFF_OMAR,    "published"));
SHIFTS.push(sh(LOC_NY_BROOK,  SK_LINE_COOK, D.wed, "10:00", "18:00", STAFF_MARCUS,  "published"));

// Thursday
SHIFTS.push(sh(LOC_SF_MAIN,   SK_BARTENDER, D.thu, "14:00", "22:00", STAFF_SOFIA,   "published"));
SHIFTS.push(sh(LOC_SF_MAIN,   SK_SERVER,    D.thu, "11:00", "19:00", STAFF_MARIA,   "published"));
SHIFTS.push(sh(LOC_SF_MAIN,   SK_LINE_COOK, D.thu, "10:00", "18:00", STAFF_JAMES,   "published"));
SHIFTS.push(sh(LOC_SF_PIER,   SK_SERVER,    D.thu, "14:00", "22:00", STAFF_SAM,     "published"));
SHIFTS.push(sh(LOC_NY_TIMES,  SK_LINE_COOK, D.thu, "10:00", "18:00", STAFF_PRIYA,   "published"));
SHIFTS.push(sh(LOC_NY_BROOK,  SK_LINE_COOK, D.thu, "10:00", "18:00", STAFF_MARCUS,  "published"));
SHIFTS.push(sh(LOC_NY_BROOK,  SK_SERVER,    D.thu, "12:00", "20:00", STAFF_OMAR,    "published"));

// Friday – PREMIUM evening shifts
SHIFTS.push(sh(LOC_SF_MAIN,   SK_BARTENDER, D.fri, "16:00", "00:00", STAFF_JORDAN,  "published", true)); // premium
SHIFTS.push(sh(LOC_SF_MAIN,   SK_BARTENDER, D.fri, "16:00", "00:00", STAFF_SOFIA,   "published", true)); // premium – overtime contributing
SHIFTS.push(sh(LOC_SF_MAIN,   SK_SERVER,    D.fri, "17:00", "01:00", STAFF_LENA,    "published", true)); // premium overnight
SHIFTS.push(sh(LOC_SF_MAIN,   SK_SERVER,    D.fri, "17:00", "01:00", STAFF_MARIA,   "published", true)); // premium overnight
SHIFTS.push(sh(LOC_SF_MAIN,   SK_LINE_COOK, D.fri, "16:00", "00:00", STAFF_JAMES,   "published", true)); // premium
// SAM gets no premium this week (fairness complaint)
SHIFTS.push(sh(LOC_SF_PIER,   SK_HOST,      D.fri, "10:00", "18:00", STAFF_DAVID,   "published")); // non-premium daytime for Sam's cert'd loc
SHIFTS.push(sh(LOC_NY_TIMES,  SK_SERVER,    D.fri, "17:00", "01:00", STAFF_OMAR,    "published", true)); // premium
SHIFTS.push(sh(LOC_NY_TIMES,  SK_LINE_COOK, D.fri, "16:00", "00:00", STAFF_PRIYA,   "published", true)); // premium
SHIFTS.push(sh(LOC_NY_BROOK,  SK_LINE_COOK, D.fri, "16:00", "00:00", STAFF_MARCUS,  "published", true)); // premium

// Saturday – PREMIUM evening shifts
SHIFTS.push(sh(LOC_SF_MAIN,   SK_BARTENDER, D.sat, "16:00", "00:00", STAFF_TOBIAS,  "published", true)); // premium
SHIFTS.push(sh(LOC_SF_MAIN,   SK_BARTENDER, D.sat, "16:00", "00:00", STAFF_SOFIA,   "published", true)); // premium – pushes Sofia over 40 h
SHIFTS.push(sh(LOC_SF_MAIN,   SK_SERVER,    D.sat, "17:00", "01:00", STAFF_LENA,    "published", true)); // premium overnight
// SAM not on Saturday premium either (fairness complaint evidence)
SHIFTS.push(sh(LOC_SF_PIER,   SK_HOST,      D.sat, "10:00", "18:00", STAFF_SAM,     "published")); // daytime, not premium
SHIFTS.push(sh(LOC_NY_TIMES,  SK_SERVER,    D.sat, "17:00", "01:00", STAFF_OMAR,    "published", true)); // premium
SHIFTS.push(sh(LOC_NY_TIMES,  SK_LINE_COOK, D.sat, "16:00", "00:00", STAFF_PRIYA,   "published", true)); // premium
SHIFTS.push(sh(LOC_NY_BROOK,  SK_LINE_COOK, D.sat, "16:00", "00:00", STAFF_MARCUS,  "published", true)); // premium
SHIFTS.push(sh(LOC_NY_BROOK,  SK_HOST,      D.sat, "12:00", "20:00", STAFF_NINA,    "published", true)); // premium

// Sunday – the callout scenario
// Rose's shift is published but will be left unassigned (she called out)
const SUNDAY_CALLOUT_SHIFT = sh(
  LOC_SF_MAIN, SK_SERVER, D.sun, "19:00", "23:00", null, "published"
); // assignedUserId = null → open for coverage
SHIFTS.push(SUNDAY_CALLOUT_SHIFT);

// A few other Sunday shifts remain covered
SHIFTS.push(sh(LOC_SF_MAIN,   SK_BARTENDER, D.sun, "17:00", "23:00", STAFF_TOBIAS,  "published"));
SHIFTS.push(sh(LOC_SF_MAIN,   SK_LINE_COOK, D.sun, "10:00", "18:00", STAFF_JAMES,   "published")); // 6th consecutive day for James!
SHIFTS.push(sh(LOC_NY_TIMES,  SK_LINE_COOK, D.sun, "12:00", "20:00", STAFF_PRIYA,   "published"));
SHIFTS.push(sh(LOC_NY_BROOK,  SK_LINE_COOK, D.sun, "12:00", "20:00", STAFF_MARCUS,  "published"));

// ─── Overtime Trap: Sofia's shifts total ─────────────────────────────────────
// Tue 8h + Wed 8h + Thu 8h + Fri 8h + Sat 8h = 40h already published above.
// We add one more draft shift (manager is about to publish) that would push her to 52 h.
// The system should warn when the manager tries to assign/publish this one.
const SOFIA_OVERTIME_TRAP_SHIFT = sh(
  LOC_SF_PIER, SK_BARTENDER, D.mon, "14:00", "22:00", STAFF_SOFIA, "draft" // draft – not yet published
);
SHIFTS.push(SOFIA_OVERTIME_TRAP_SHIFT);

// Also add an unassigned bartender draft shift at SF Pier on Friday evening for the
// "simultaneous assign" scenario (both managers could race to assign Jordan)
const SIMULTANEOUS_ASSIGN_SHIFT_A = sh(
  LOC_SF_MAIN, SK_BARTENDER, D.fri, "14:00", "22:00", null, "draft"
);
const SIMULTANEOUS_ASSIGN_SHIFT_B = sh(
  LOC_SF_PIER, SK_BARTENDER, D.fri, "14:00", "22:00", null, "draft"
);
SHIFTS.push(SIMULTANEOUS_ASSIGN_SHIFT_A);
SHIFTS.push(SIMULTANEOUS_ASSIGN_SHIFT_B);

// Timezone Tangle: Alex has availability 09:00–17:00. 
// A shift at the NY (ET) location at 09:00 ET is 06:00 PT – outside Alex's PT window if interpreted in PT.
// The system must display/resolve times in the *location's* timezone.
const TZ_TANGLE_SHIFT = sh(
  LOC_NY_TIMES, SK_BARTENDER, D.wed, "09:00", "17:00", STAFF_ALEX, "draft"
);
SHIFTS.push(TZ_TANGLE_SHIFT);

// ─── Past weeks' shifts (fairness history) ───────────────────────────────────
// Sam never receives a premium shift. Everyone else rotates. This builds the
// 4-week history that the fairness report uses.

// Last week
SHIFTS.push(sh(LOC_SF_MAIN, SK_BARTENDER, LAST_WK.fri, "16:00", "00:00", STAFF_JORDAN,  "published", true));
SHIFTS.push(sh(LOC_SF_MAIN, SK_SERVER,    LAST_WK.fri, "17:00", "01:00", STAFF_LENA,    "published", true));
SHIFTS.push(sh(LOC_SF_MAIN, SK_SERVER,    LAST_WK.fri, "17:00", "01:00", STAFF_MARIA,   "published", true));
SHIFTS.push(sh(LOC_SF_PIER, SK_SERVER,    LAST_WK.fri, "10:00", "18:00", STAFF_SAM,     "published")); // non-premium
SHIFTS.push(sh(LOC_SF_MAIN, SK_BARTENDER, LAST_WK.sat, "16:00", "00:00", STAFF_TOBIAS,  "published", true));
SHIFTS.push(sh(LOC_SF_MAIN, SK_SERVER,    LAST_WK.sat, "17:00", "01:00", STAFF_LENA,    "published", true));
SHIFTS.push(sh(LOC_SF_PIER, SK_HOST,      LAST_WK.sat, "12:00", "20:00", STAFF_SAM,     "published")); // non-premium again

// Two weeks ago
SHIFTS.push(sh(LOC_SF_MAIN, SK_BARTENDER, TWO_WK.fri, "16:00", "00:00", STAFF_SOFIA,   "published", true));
SHIFTS.push(sh(LOC_SF_MAIN, SK_SERVER,    TWO_WK.fri, "17:00", "01:00", STAFF_MARIA,   "published", true));
SHIFTS.push(sh(LOC_SF_PIER, SK_SERVER,    TWO_WK.fri, "10:00", "18:00", STAFF_SAM,     "published")); // non-premium
SHIFTS.push(sh(LOC_SF_MAIN, SK_BARTENDER, TWO_WK.sat, "16:00", "00:00", STAFF_JORDAN,  "published", true));
SHIFTS.push(sh(LOC_SF_MAIN, SK_SERVER,    TWO_WK.sat, "17:00", "01:00", STAFF_LENA,    "published", true));
SHIFTS.push(sh(LOC_SF_PIER, SK_HOST,      TWO_WK.sat, "10:00", "18:00", STAFF_SAM,     "published")); // non-premium

// Three weeks ago
SHIFTS.push(sh(LOC_SF_MAIN, SK_BARTENDER, THREE_WK.fri, "16:00", "00:00", STAFF_TOBIAS, "published", true));
SHIFTS.push(sh(LOC_SF_MAIN, SK_SERVER,    THREE_WK.fri, "17:00", "01:00", STAFF_LENA,   "published", true));
SHIFTS.push(sh(LOC_SF_PIER, SK_SERVER,    THREE_WK.fri, "10:00", "18:00", STAFF_SAM,    "published")); // non-premium
SHIFTS.push(sh(LOC_SF_MAIN, SK_BARTENDER, THREE_WK.sat, "16:00", "00:00", STAFF_SOFIA,  "published", true));
SHIFTS.push(sh(LOC_SF_MAIN, SK_SERVER,    THREE_WK.sat, "17:00", "01:00", STAFF_MARIA,  "published", true));
SHIFTS.push(sh(LOC_SF_PIER, SK_HOST,      THREE_WK.sat, "10:00", "18:00", STAFF_SAM,    "published")); // non-premium

// ─── swap requests ────────────────────────────────────────────────────────────
// Regret Swap: Maria (STAFF_MARIA) requested to swap her Thu shift with Sam.
// The manager (MGR_SF) has not yet approved. Maria wants to cancel.
const SWAP_SHIFT = SHIFTS.find(
  (s) => s.assignedUserId === STAFF_MARIA && s.locationId === LOC_SF_MAIN && s.status === "published"
)!;

const SWAP_REQUESTS = SWAP_SHIFT
  ? [
      {
        id: "SWP-001",
        shiftId: SWAP_SHIFT.id,
        requestorId: STAFF_MARIA,
        targetUserId: STAFF_SAM,
        managerId: MGR_SF,
        status: "pending" as const,
        expiresAt: new Date(SWAP_SHIFT.startTime.getTime() - 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 h ago
      },
    ]
  : [];

// Drop request: Rose's Sunday callout shift is already unassigned above.
// Add a "drop" (target_user_id = null) so staff can pick it up.
const DROP_REQUESTS = [
  {
    id: "SWP-002",
    shiftId: SUNDAY_CALLOUT_SHIFT.id,
    requestorId: STAFF_ROSE,
    targetUserId: null,
    managerId: MGR_SF,
    status: "pending" as const,
    expiresAt: new Date(SUNDAY_CALLOUT_SHIFT.startTime.getTime() - 24 * 60 * 60 * 1000),
    createdAt: new Date(Date.now() - 30 * 60 * 1000), // 30 min ago
  },
];

// ─── audit logs ───────────────────────────────────────────────────────────────
const AUDIT_LOGS = [
  {
    id: "AUD-001",
    entityType: "shift",
    entityId: SUNDAY_CALLOUT_SHIFT.id,
    action: "unassigned",
    performedBy: MGR_SF,
    beforeState: { assignedUserId: STAFF_ROSE },
    afterState: { assignedUserId: null },
    createdAt: new Date(Date.now() - 25 * 60 * 1000),
  },
  {
    id: "AUD-002",
    entityType: "shift",
    entityId: SOFIA_OVERTIME_TRAP_SHIFT.id,
    action: "created",
    performedBy: MGR_SF,
    beforeState: null,
    afterState: { assignedUserId: STAFF_SOFIA, status: "draft" },
    createdAt: new Date(Date.now() - 60 * 60 * 1000),
  },
  {
    id: "AUD-003",
    entityType: "swap_request",
    entityId: "SWP-001",
    action: "created",
    performedBy: STAFF_MARIA,
    beforeState: null,
    afterState: { requestorId: STAFF_MARIA, targetUserId: STAFF_SAM, status: "pending" },
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
  },
];

// ─── main seed function ───────────────────────────────────────────────────────

async function seed() {
  console.log("🌱 Seeding Coastal Eats database...\n");

  // 1. Locations
  console.log("📍 Inserting locations...");
  for (const loc of LOCATIONS) {
    await db
      .insert(locations)
      .values(loc)
      .onConflictDoNothing();
  }
  console.log(`   ✓ ${LOCATIONS.length} locations\n`);

  // 2. Skills
  console.log("🔧 Inserting skills...");
  for (const sk of SKILLS) {
    await db.insert(skills).values(sk).onConflictDoNothing();
  }
  console.log(`   ✓ ${SKILLS.length} skills\n`);

  // 3. Users (via Better Auth, then patch role + insert junction tables)
  console.log("👤 Creating users...");
  const userIdMap: Record<string, string> = {};

  for (const u of SEED_USERS) {
    process.stdout.write(`   → ${u.email} (${u.role}) ... `);

    const result = await auth.api.signUpEmail({
      body: { email: u.email, password: u.password, name: u.name },
    });

    if (!result?.user?.id) {
      console.log("⚠  skipped (already exists)");
      // Try to resolve existing id for FK references
      const existing = await db
        .select({ id: user.id })
        .from(user)
        .where(eq(user.email, u.email))
        .limit(1);
      if (existing[0]) userIdMap[u.id] = existing[0].id;
      continue;
    }

    const realId = result.user.id;
    userIdMap[u.id] = realId;

    // Patch role
    if (u.role !== "staff") {
      await db.update(user).set({ role: u.role }).where(eq(user.id, realId));
    }

    // Location certifications (both managers and certified staff)
    if (u.locations.length) {
        await db
        .insert(userLocations)
      // @ts-ignore
        .values(u.locations.map((locationId) => ({ userId: realId, locationId })))
        .onConflictDoNothing();
    }

    // Skills
    if (u.skills.length) {
      await db
        .insert(userSkills)
        .values(u.skills.map((skillId) => ({ userId: realId, skillId })))
        .onConflictDoNothing();
    }

    console.log("✓");
  }
  console.log(`   ✓ ${SEED_USERS.length} users processed\n`);

  // 4. Availability
  console.log("🗓  Inserting availability windows...");
  // Remap static user ids to real auth ids
  const mappedAvailability = AVAILABILITY.map((a) => ({
    ...a,
    userId: userIdMap[a.userId!] ?? a.userId,
  }));
  for (const av of mappedAvailability) {
    await db.insert(availability).values(av as any).onConflictDoNothing();
  }
  console.log(`   ✓ ${mappedAvailability.length} availability records\n`);

  // 5. Shifts
  console.log("📅 Inserting shifts...");
  const mappedShifts = SHIFTS.map((s) => ({
    ...s,
    assignedUserId: s.assignedUserId ? (userIdMap[s.assignedUserId] ?? s.assignedUserId) : null,
  }));
  for (const s of mappedShifts) {
    await db.insert(shifts).values(s as any).onConflictDoNothing();
  }
  console.log(`   ✓ ${mappedShifts.length} shifts\n`);

  // 6. Swap requests
  console.log("🔄 Inserting swap/drop requests...");
  const allSwaps = [...SWAP_REQUESTS, ...DROP_REQUESTS];
  for (const sw of allSwaps) {
    const mapped = {
      ...sw,
      requestorId: userIdMap[sw.requestorId] ?? sw.requestorId,
      targetUserId: sw.targetUserId ? (userIdMap[sw.targetUserId] ?? sw.targetUserId) : null,
      managerId: sw.managerId ? (userIdMap[sw.managerId] ?? sw.managerId) : null,
    };
    // Find the real shift id (our static sh() ids are stable)
    await db.insert(swapRequests).values(mapped as any).onConflictDoNothing();
  }
  console.log(`   ✓ ${allSwaps.length} swap/drop requests\n`);

  // 7. Audit logs
  console.log("📋 Inserting audit logs...");
  for (const log of AUDIT_LOGS) {
    const mapped = {
      ...log,
      performedBy: log.performedBy ? (userIdMap[log.performedBy] ?? log.performedBy) : null,
    };
    await db.insert(auditLogs).values(mapped as any).onConflictDoNothing();
  }
  console.log(`   ✓ ${AUDIT_LOGS.length} audit log entries\n`);

  // ─── summary ────────────────────────────────────────────────────────────────
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("✅  Seed complete!\n");
  console.log("Login credentials");
  console.log("─────────────────");
  console.log("  Admin   : admin@coastaleats.com      / admin123");
  console.log("  Mgr SF  : mgr.sf@coastaleats.com     / manager123  (LOC-01, LOC-02)");
  console.log("  Mgr NY  : mgr.ny@coastaleats.com     / manager123  (LOC-03, LOC-04)");
  console.log("  Staff   : staff.alex@coastaleats.com / staff123  (timezone tangle)");
  console.log("  Staff   : staff.jordan@coastaleats.com / staff123  (simultaneous assign)");
  console.log("  Staff   : staff.sam@coastaleats.com  / staff123  (fairness complaint)");
  console.log("  Staff   : staff.maria@coastaleats.com / staff123  (regret swap)");
  console.log("  Staff   : staff.sofia@coastaleats.com / staff123  (overtime trap)");
  console.log("  Staff   : staff.rose@coastaleats.com / staff123  (sunday callout)");
  console.log("  (+ 6 more staff accounts, see SEED_USERS array)\n");
  console.log("Scenario anchors");
  console.log("─────────────────");
  console.log(`  Sunday callout shift id : ${SUNDAY_CALLOUT_SHIFT.id}`);
  console.log(`  Overtime trap shift id  : ${SOFIA_OVERTIME_TRAP_SHIFT.id}`);
  console.log(`  Simultaneous assign A   : ${SIMULTANEOUS_ASSIGN_SHIFT_A.id}`);
  console.log(`  Simultaneous assign B   : ${SIMULTANEOUS_ASSIGN_SHIFT_B.id}`);
  console.log(`  Timezone tangle shift   : ${TZ_TANGLE_SHIFT.id}`);
  console.log(`  Regret swap request id  : SWP-001`);
  console.log(`  Drop request id         : SWP-002`);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
import {InferSelectModel, InferInsertModel} from 'drizzle-orm';
import {boolean, foreignKey, integer, pgTable, text, timestamp} from 'drizzle-orm/pg-core';
import {locations, shiftStatus, skills, user} from '@/data/db/schema';

export const shifts = pgTable("shifts", {
    id: text().primaryKey().notNull(),
    locationId: text("location_id"),
    skillId: text("skill_id"),
    assignedUserId: text("assigned_user_id"),
    startTime: timestamp("start_time", { mode: 'string' }).notNull(),
    endTime: timestamp("end_time", { mode: 'string' }).notNull(),
    status: shiftStatus().default('draft').notNull(),
    headcountNeeded: integer("headcount_needed").default(1).notNull(),
    isPremium: boolean("is_premium").default(false),
    createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
    updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => [
    foreignKey({
        columns: [table.locationId],
        foreignColumns: [locations.id],
        name: "shifts_location_id_fkey"
    }).onDelete("cascade"),
    foreignKey({
        columns: [table.skillId],
        foreignColumns: [skills.id],
        name: "shifts_skill_id_fkey"
    }),
    foreignKey({
        columns: [table.assignedUserId],
        foreignColumns: [user.id],
        name: "shifts_assigned_user_id_fkey"
    }).onDelete("set null"),
]);

export type ShiftSelect = InferSelectModel<typeof shifts>
export type ShiftInsert = InferInsertModel<typeof shifts>
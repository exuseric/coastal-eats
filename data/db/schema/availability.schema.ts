import { boolean, date, foreignKey, integer, pgTable, text, time } from 'drizzle-orm/pg-core';
import { user } from '@/data/db/schema';
import { InferSelectModel } from 'drizzle-orm';


export const availability = pgTable("availability", {
    id: text().primaryKey().notNull(),
    userId: text("user_id"),
    dayOfWeek: integer("day_of_week"),
    specificDate: date("specific_date"),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
    isAvailable: boolean("is_available").default(true).notNull(),
}, (table) => [
    foreignKey({
        columns: [table.userId],
        foreignColumns: [user.id],
        name: "availability_user_id_fkey"
    }).onDelete("cascade"),
]);

export type AvailabilitySelect = InferSelectModel<typeof availability>
export type AvailabilityInsert = InferSelectModel<typeof availability>
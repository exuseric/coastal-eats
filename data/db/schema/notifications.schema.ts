import { pgTable, text, timestamp, boolean } from 'drizzle-orm/pg-core';
import { user } from './auth.schema';
import { InferSelectModel, InferInsertModel } from 'drizzle-orm';

export const notifications = pgTable("notifications", {
    id: text().primaryKey().notNull(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    title: text().notNull(),
    message: text().notNull(),
    link: text(),
    read: boolean().default(false).notNull(),
    createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
});

export type NotificationSelect = InferSelectModel<typeof notifications>;
export type NotificationInsert = InferInsertModel<typeof notifications>;

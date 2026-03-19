import {pgTable, text, timestamp} from 'drizzle-orm/pg-core';
import {InferInsertModel, InferSelectModel} from 'drizzle-orm';


export const locations = pgTable("locations", {
    id: text().primaryKey().notNull(),
    name: text().notNull(),
    address: text(),
    timezone: text().default('UTC').notNull(),
    createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
});

export type LocationSelect = InferSelectModel<typeof locations>
export type LocationInsert = InferInsertModel<typeof locations>

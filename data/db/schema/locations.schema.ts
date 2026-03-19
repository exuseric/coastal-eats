import {pgTable, text, timestamp} from 'drizzle-orm/pg-core';
import {InferInsertModel, InferSelectModel, relations} from 'drizzle-orm';
import {userLocations} from '@/data/db/schema/staff-qualifications.schema';


export const locations = pgTable("locations", {
    id: text().primaryKey().notNull(),
    name: text().notNull(),
    address: text(),
    timezone: text().default('UTC').notNull(),
    createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
});

export const locationRelations = relations(locations, ({many}) => ({
    userLocations: many(userLocations),
}));

export type LocationSelect = InferSelectModel<typeof locations>
export type LocationInsert = InferInsertModel<typeof locations>
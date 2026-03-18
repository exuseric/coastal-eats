import {pgTable, text, unique} from 'drizzle-orm/pg-core';

export const skills = pgTable("skills", {
    id: text().primaryKey().notNull(),
    name: text().notNull(),
}, (table) => [
    unique("skills_name_key").on(table.name),
]);
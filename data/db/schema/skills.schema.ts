import {pgTable, text, unique} from 'drizzle-orm/pg-core';
import {InferInsertModel, InferSelectModel} from 'drizzle-orm';

export const skills = pgTable("skills", {
    id: text().primaryKey().notNull(),
    name: text().notNull(),
}, (table) => [
    unique("skills_name_key").on(table.name),
]);

export type SkillSelect = InferSelectModel<typeof skills>
export type SkillInsert = InferInsertModel<typeof skills>

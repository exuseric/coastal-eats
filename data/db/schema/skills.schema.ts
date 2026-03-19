import {pgTable, text, unique} from 'drizzle-orm/pg-core';
import {InferInsertModel, InferSelectModel, relations} from 'drizzle-orm';
import {userSkills} from '@/data/db/schema/staff-qualifications.schema';

export const skills = pgTable("skills", {
    id: text().primaryKey().notNull(),
    name: text().notNull(),
}, (table) => [
    unique("skills_name_key").on(table.name),
]);

export const skillRelations = relations(skills, ({many}) => ({
    userSkills: many(userSkills),
}));

export type SkillSelect = InferSelectModel<typeof skills>
export type SkillInsert = InferInsertModel<typeof skills>
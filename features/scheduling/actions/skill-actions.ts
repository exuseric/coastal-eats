'use server';

import { getSession } from '@/lib/auth';
import { db } from '@/data/db';
import { skills } from '@/data/db/schema/skills.schema';

export async function getSkillsAction() {
    const session = await getSession();
    if (!session) return [];

    return db.select().from(skills);
}

import {pgEnum} from 'drizzle-orm/pg-core';

export const role = pgEnum("role", ['admin', 'manager', 'staff'])
export const shiftStatus = pgEnum("shift_status", ['draft', 'published'])
export const swapStatus = pgEnum("swap_status", ['pending', 'accepted', 'approved', 'rejected', 'cancelled'])
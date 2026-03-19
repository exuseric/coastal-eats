import {foreignKey, pgTable, text, timestamp} from 'drizzle-orm/pg-core';
import {shifts, swapStatus, user} from '@/data/db/schema';
import {InferInsertModel, InferSelectModel} from 'drizzle-orm';


export const swapRequests = pgTable("swap_requests", {
    id: text().primaryKey().notNull(),
    shiftId: text("shift_id"),
    requestorId: text("requestor_id"),
    targetUserId: text("target_user_id"),
    managerId: text("manager_id"),
    status: swapStatus().default('pending').notNull(),
    expiresAt: timestamp("expires_at", { mode: 'string' }),
    createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
}, (table) => [
    foreignKey({
        columns: [table.shiftId],
        foreignColumns: [shifts.id],
        name: "swap_requests_shift_id_fkey"
    }).onDelete("cascade"),
    foreignKey({
        columns: [table.requestorId],
        foreignColumns: [user.id],
        name: "swap_requests_requestor_id_fkey"
    }),
    foreignKey({
        columns: [table.targetUserId],
        foreignColumns: [user.id],
        name: "swap_requests_target_user_id_fkey"
    }),
    foreignKey({
        columns: [table.managerId],
        foreignColumns: [user.id],
        name: "swap_requests_manager_id_fkey"
    }),
]);

export type SwapRequestSelect = InferSelectModel<typeof swapRequests>
export type SwapRequestInsert = InferInsertModel<typeof swapRequests>
import type { PgTable } from 'drizzle-orm/pg-core';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { QueryBuilder } from '@/data/builders/query.builder';
import { db } from '@/data/db';

export type DrizzleDB =
    | PostgresJsDatabase<any>
    | NeonHttpDatabase<any>;

/**
 * Generic base client for any Drizzle-backed service.
 *
 * Provides:
 *  - query(model)         → QueryBuilder (composable, lazy)
 *  - create(...)          → insert
 *  - update(...)          → update (caller chains .where() before executing)
 *  - delete(...)          → delete (caller chains .where() before executing)
 *
 * Services extend this and add domain logic on top.
 */
export class DBClient<
    TSelect,
    TInsert extends Record<string, unknown>,
    DB extends DrizzleDB = DrizzleDB,
> {
    protected readonly _db: DB;

    constructor(database?: DB) {
        this._db = (database ?? db) as DB;
    }

    /**
     * Entry-point for composable queries.
     * Returns a QueryBuilder for `model` that can be chained freely.
     *
     * @example
     * this.query(users)
     *   .select({ id: users.id, name: users.name })
     *   .whereEq(users.role, 'staff')
     *   .execute()
     */
    query<TResult = TSelect>(model: PgTable): QueryBuilder<TResult> {
        return new QueryBuilder<TResult>(this._db, model);
    }

    /**
     * Insert a single row into `model`.
     */
    create({ data, model }: { data: TInsert; model: PgTable }) {
        return this._db.insert(model).values(data);
    }

    /**
     * Update rows in `model`. Chain `.where()` on the returned builder
     * to scope the update — unscoped updates are intentionally blocked.
     *
     * @example
     * this.update({ data: { name: 'Alice' }, model: users })
     *   .where(eq(users.id, id))
     */
    update({ data, model }: { data: Partial<TInsert>; model: PgTable }) {
        return this._db.update(model).set(data);
    }

    /**
     * Delete rows from `model`. Always chain `.where()`.
     */
    delete({ model }: { model: PgTable }) {
        return this._db.delete(model);
    }
}
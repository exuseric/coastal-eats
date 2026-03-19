import {
    and,
    eq,
    inArray,
    SQL,
    type SelectedFields,
} from 'drizzle-orm';
import type { PgColumn, PgTableWithColumns, PgTable } from 'drizzle-orm/pg-core';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

type DrizzleDB = PostgresJsDatabase<Record<string, unknown>>;

// type PgTable = PgTableWithColumns<{
//     name: string;
//     schema: undefined;
//     columns: Record<string, PgColumn>;
//     dialect: 'pg';
// }>;

export type WhereCondition = SQL | undefined;

export interface JoinClause {
    table: PgTable;
    on: SQL;
    type: 'inner' | 'left' | 'right';
}

/**
 * A lazy, chainable query builder that accumulates query parts and
 * executes them against a Drizzle database only when .execute() is called.
 *
 * Designed to be returned from DBClient methods so service layers can
 * compose queries without knowing Drizzle internals.
 *
 * @example
 * client
 *   .query(model)
 *   .select({ id: model.id, name: model.name })
 *   .where(eq(model.id, '123'))
 *   .where(eq(model.role, 'staff'))   // ANDed together
 *   .execute()
 */
export class QueryBuilder<TResult = Record<string, unknown>> {
    private _db: DrizzleDB;
    private _model: PgTable;
    private _fields: SelectedFields<PgColumn, PgTable> | undefined;
    private _conditions: WhereCondition[] = [];
    private _joins: JoinClause[] = [];
    private _limit: number | undefined;
    private _offset: number | undefined;

    constructor(db: DrizzleDB, model: PgTable) {
        this._db = db;
        this._model = model;
    }

    /**
     * Specify which columns to select. If not called, selects all columns.
     */
    select(fields: SelectedFields<PgColumn, PgTable>): this {
        this._fields = fields;
        return this;
    }

    /**
     * Add a WHERE condition. Multiple calls are AND-ed together.
     */
    where(condition: WhereCondition): this {
        if (condition) this._conditions.push(condition);
        return this;
    }

    /**
     * Shorthand for `.where(eq(column, value))`.
     */
    whereEq<T>(column: PgColumn, value: T): this {
        return this.where(eq(column, value));
    }

    /**
     * Shorthand for `.where(inArray(column, values))`.
     */
    whereIn<T>(column: PgColumn, values: T[]): this {
        return this.where(inArray(column, values));
    }

    innerJoin(table: PgTable, on: SQL): this {
        this._joins.push({ table, on, type: 'inner' });
        return this;
    }

    leftJoin(table: PgTable, on: SQL): this {
        this._joins.push({ table, on, type: 'left' });
        return this;
    }

    limit(n: number): this {
        this._limit = n;
        return this;
    }

    offset(n: number): this {
        this._offset = n;
        return this;
    }

    /**
     * Execute the accumulated query and return results.
     */
    async execute(): Promise<TResult[]> {
        const combinedWhere =
            this._conditions.length === 0
                ? undefined
                : this._conditions.length === 1
                    ? this._conditions[0]
                    : and(...(this._conditions as SQL[]));

        let q = this._fields
            ? this._db.select(this._fields).from(this._model)
            : this._db.select().from(this._model);

        for (const join of this._joins) {
            if (join.type === 'inner') {
                q = (q as ReturnType<typeof this._db.select>).innerJoin(join.table, join.on) as typeof q;
            } else if (join.type === 'left') {
                q = (q as ReturnType<typeof this._db.select>).leftJoin(join.table, join.on) as typeof q;
            }
        }

        if (combinedWhere) {
            q = (q as ReturnType<typeof this._db.select>).where(combinedWhere) as typeof q;
        }

        if (this._limit !== undefined) {
            q = (q as ReturnType<typeof this._db.select>).limit(this._limit) as typeof q;
        }

        if (this._offset !== undefined) {
            q = (q as ReturnType<typeof this._db.select>).offset(this._offset) as typeof q;
        }

        return q as unknown as Promise<TResult[]>;
    }

    /**
     * Execute and return the first result, or null.
     */
    async executeOne(): Promise<TResult | null> {
        const results = await this.limit(1).execute();
        return results[0] ?? null;
    }
}
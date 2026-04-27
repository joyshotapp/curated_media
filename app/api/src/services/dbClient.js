import { createClient } from "@supabase/supabase-js";
import pg from "pg";

const { Pool } = pg;

let singleton = null;
let singletonMode = null;

const JSON_COLUMNS = {
  articles: new Set(["entities", "sections", "source_quotes", "fact_check_result", "editorial_review"]),
  app_settings: new Set(["value"]),
  newsletters: new Set(["review_result", "manual_check"]),
  delivery_logs: new Set(["response_payload"]),
  content_proposals: new Set(["proposal_payload"]),
  newsletter_reviews: new Set(["review_payload"]),
  manual_send_checks: new Set(["checklist"])
};

function quoteIdent(identifier) {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(identifier)) {
    throw new Error(`Unsafe SQL identifier: ${identifier}`);
  }
  return `"${identifier}"`;
}

function normalizeValue(table, column, value) {
  if (value == null) return value;
  if (JSON_COLUMNS[table]?.has(column)) {
    return JSON.stringify(value);
  }
  return value;
}

function normalizeRow(table, row = {}) {
  return Object.fromEntries(
    Object.entries(row).map(([column, value]) => [column, normalizeValue(table, column, value)])
  );
}

function buildAssignments(table, row, startIndex = 1) {
  const cols = Object.keys(row);
  const values = cols.map((col) => normalizeValue(table, col, row[col]));
  const sql = cols.map((col, idx) => `${quoteIdent(col)} = $${startIndex + idx}`).join(", ");
  return { cols, values, sql };
}

function buildWhere(filters, startIndex = 1) {
  if (!filters.length) return { sql: "", values: [] };
  const sql = filters
    .map((filter, idx) => `${quoteIdent(filter.column)} = $${startIndex + idx}`)
    .join(" AND ");
  return {
    sql: ` WHERE ${sql}`,
    values: filters.map((filter) => filter.value)
  };
}

function asPgError(error) {
  return {
    message: error.message || String(error),
    code: error.code || "PG_ERROR",
    details: error.details || null,
    hint: error.hint || null
  };
}

function noRowsError() {
  return {
    message: "JSON object requested, multiple (or no) rows returned",
    code: "PGRST116",
    details: "Expected a single row",
    hint: null
  };
}

class PgQueryBuilder {
  constructor(pool, table) {
    this.pool = pool;
    this.table = table;
    this.action = null;
    this.filters = [];
    this.ordering = null;
    this.limitCount = null;
    this.payload = null;
    this.conflictTarget = "id";
    this.expectSingle = false;
    this.allowEmpty = false;
    this.returnRows = false;
  }

  select(_columns = "*") {
    if (this.action && this.action !== "select") {
      this.returnRows = true;
      return this;
    }
    this.action = "select";
    return this;
  }

  insert(payload) {
    this.action = "insert";
    this.payload = payload;
    return this;
  }

  upsert(payload, options = {}) {
    this.action = "upsert";
    this.payload = payload;
    this.conflictTarget = options.onConflict || "id";
    return this;
  }

  update(payload) {
    this.action = "update";
    this.payload = payload;
    return this;
  }

  delete() {
    this.action = "delete";
    return this;
  }

  eq(column, value) {
    this.filters.push({ column, value });
    return this;
  }

  order(column, { ascending = true } = {}) {
    this.ordering = { column, ascending };
    return this;
  }

  limit(count) {
    this.limitCount = count;
    return this;
  }

  single() {
    this.expectSingle = true;
    this.allowEmpty = false;
    return this;
  }

  maybeSingle() {
    this.expectSingle = true;
    this.allowEmpty = true;
    return this;
  }

  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }

  async execute() {
    try {
      const result = await this.run();
      return this.shapeResult(result.rows);
    } catch (error) {
      return { data: null, error: asPgError(error) };
    }
  }

  async run() {
    switch (this.action) {
      case "insert":
        return this.runInsert();
      case "upsert":
        return this.runUpsert();
      case "update":
        return this.runUpdate();
      case "delete":
        return this.runDelete();
      case "select":
      case null:
        return this.runSelect();
      default:
        throw new Error(`Unsupported DB action: ${this.action}`);
    }
  }

  async runSelect() {
    const where = buildWhere(this.filters, 1);
    const orderSql = this.ordering
      ? ` ORDER BY ${quoteIdent(this.ordering.column)} ${this.ordering.ascending ? "ASC" : "DESC"}`
      : "";
    const limitSql = Number.isFinite(this.limitCount) ? ` LIMIT ${this.limitCount}` : "";
    const sql = `SELECT * FROM ${quoteIdent(this.table)}${where.sql}${orderSql}${limitSql}`;
    return this.pool.query(sql, where.values);
  }

  async runInsert() {
    const normalized = normalizeRow(this.table, this.payload || {});
    const cols = Object.keys(normalized);
    const values = Object.values(normalized);
    const placeholders = cols.map((_, idx) => `$${idx + 1}`).join(", ");
    const sql = `INSERT INTO ${quoteIdent(this.table)} (${cols.map(quoteIdent).join(", ")}) VALUES (${placeholders}) RETURNING *`;
    return this.pool.query(sql, values);
  }

  async runUpsert() {
    const normalized = normalizeRow(this.table, this.payload || {});
    const cols = Object.keys(normalized);
    const values = Object.values(normalized);
    const placeholders = cols.map((_, idx) => `$${idx + 1}`).join(", ");
    const conflictCols = this.conflictTarget.split(",").map((col) => col.trim()).filter(Boolean);
    const updateCols = cols.filter((col) => !conflictCols.includes(col));
    const updateSql = updateCols.length
      ? updateCols.map((col) => `${quoteIdent(col)} = EXCLUDED.${quoteIdent(col)}`).join(", ")
      : `${quoteIdent(conflictCols[0] || "id")} = EXCLUDED.${quoteIdent(conflictCols[0] || "id")}`;
    const sql = [
      `INSERT INTO ${quoteIdent(this.table)} (${cols.map(quoteIdent).join(", ")})`,
      `VALUES (${placeholders})`,
      `ON CONFLICT (${conflictCols.map(quoteIdent).join(", ")}) DO UPDATE SET ${updateSql}`,
      "RETURNING *"
    ].join(" ");
    return this.pool.query(sql, values);
  }

  async runUpdate() {
    const cleanPayload = { ...(this.payload || {}) };
    Object.keys(cleanPayload).forEach((key) => cleanPayload[key] === undefined && delete cleanPayload[key]);
    if (Object.keys(cleanPayload).length === 0) {
      return { rows: [] };
    }
    const assignments = buildAssignments(this.table, cleanPayload, 1);
    const where = buildWhere(this.filters, assignments.values.length + 1);
    const returningSql = this.returnRows || this.expectSingle ? " RETURNING *" : "";
    const sql = `UPDATE ${quoteIdent(this.table)} SET ${assignments.sql}${where.sql}${returningSql}`;
    return this.pool.query(sql, [...assignments.values, ...where.values]);
  }

  async runDelete() {
    const where = buildWhere(this.filters, 1);
    const returningSql = this.returnRows || this.expectSingle ? " RETURNING *" : "";
    const sql = `DELETE FROM ${quoteIdent(this.table)}${where.sql}${returningSql}`;
    return this.pool.query(sql, where.values);
  }

  shapeResult(rows) {
    if (this.expectSingle) {
      if (rows.length === 0) {
        return this.allowEmpty
          ? { data: null, error: null }
          : { data: null, error: noRowsError() };
      }
      if (rows.length > 1) {
        return { data: null, error: noRowsError() };
      }
      return { data: rows[0], error: null };
    }
    return { data: rows, error: null };
  }
}

class PgAdapter {
  constructor(pool) {
    this.pool = pool;
  }

  from(table) {
    return new PgQueryBuilder(this.pool, table);
  }
}

function createPgAdapter() {
  const connectionString = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL (or SUPABASE_DB_URL) is required for PostgreSQL storage mode");
  }
  const pool = new Pool({
    connectionString
  });
  return new PgAdapter(pool);
}

function createSupabaseAdapter() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for Supabase storage mode");
  }
  return createClient(url, key);
}

export function getDatabaseProvider() {
  if (process.env.DATABASE_URL || process.env.SUPABASE_DB_URL) return "postgres";
  if (process.env.SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY)) {
    return "supabase";
  }
  return null;
}

export function getDatabaseClient() {
  if (singleton) return singleton;
  singletonMode = getDatabaseProvider();
  if (singletonMode === "postgres") {
    singleton = createPgAdapter();
    return singleton;
  }
  if (singletonMode === "supabase") {
    singleton = createSupabaseAdapter();
    return singleton;
  }
  throw new Error("No real database provider configured. Set DATABASE_URL or Supabase credentials.");
}

export async function closeDatabaseClient() {
  if (singletonMode === "postgres" && singleton?.pool) {
    await singleton.pool.end();
  }
  singleton = null;
  singletonMode = null;
}

export function _resetClient() {
  singleton = null;
  singletonMode = null;
}

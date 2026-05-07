import { eq, desc, and } from "drizzle-orm";
import { drizzle, BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import {
  InsertUser,
  users,
  models,
  InsertModel,
  solveTasks,
  InsertSolveTask,
  parameterPresets,
  InsertParameterPreset,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

type Db = BetterSQLite3Database<Record<string, never>>;

let _db: Db | null = null;
let _sqlite: Database.Database | null = null;

/**
 * Resolve the SQLite file path from DATABASE_URL.
 * Accepts the following forms:
 *   - `sqlite:./data/app.db` or `sqlite:/abs/path/app.db`
 *   - `sqlite://./data/app.db` or `sqlite:///abs/path/app.db`
 *   - `file:./data/app.db`
 *   - Plain file path (e.g. `./data/app.db`)
 */
function resolveSqlitePath(rawUrl: string): string {
  let raw = rawUrl.trim();
  if (raw.startsWith("sqlite:///")) raw = raw.slice("sqlite:///".length);
  else if (raw.startsWith("sqlite://")) raw = raw.slice("sqlite://".length);
  else if (raw.startsWith("sqlite:")) raw = raw.slice("sqlite:".length);
  else if (raw.startsWith("file:")) raw = raw.slice("file:".length);
  if (!raw) raw = "./data/app.db";
  return path.isAbsolute(raw) ? raw : path.resolve(process.cwd(), raw);
}

function openDb(): { db: Db; sqlite: Database.Database } {
  const url = process.env.DATABASE_URL || "sqlite:./data/app.db";
  const dbPath = resolveSqlitePath(url);
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite);
  return { db, sqlite };
}

export async function getDb(): Promise<Db | null> {
  if (!_db) {
    try {
      const { db, sqlite } = openDb();
      _db = db;
      _sqlite = sqlite;
    } catch (error) {
      console.warn("[Database] Failed to open SQLite:", error);
      _db = null;
    }
  }
  return _db;
}

export function getSqliteHandle(): Database.Database | null {
  return _sqlite;
}

// ============ User Queries ============

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }
  try {
    const values: InsertUser = { openId: user.openId } as InsertUser;
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      (values as any)[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    // always bump updatedAt
    updateSet.updatedAt = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

    await db
      .insert(users)
      .values(values)
      .onConflictDoUpdate({ target: users.openId, set: updateSet });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============ Model Queries ============

export async function createModel(data: InsertModel) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(models).values(data).returning({ id: models.id });
  return { id: result[0].id };
}

export async function getUserModels(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(models).where(eq(models.userId, userId)).orderBy(desc(models.updatedAt));
}

export async function getModelById(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db
    .select()
    .from(models)
    .where(and(eq(models.id, id), eq(models.userId, userId)))
    .limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateModel(id: number, userId: number, data: Partial<InsertModel>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(models)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(models.id, id), eq(models.userId, userId)));
}

export async function deleteModel(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(models).where(and(eq(models.id, id), eq(models.userId, userId)));
}

// ============ Solve Task Queries ============

export async function createSolveTask(data: InsertSolveTask) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(solveTasks).values(data).returning({ id: solveTasks.id });
  return { id: result[0].id };
}

export async function getUserTasks(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db
    .select()
    .from(solveTasks)
    .where(eq(solveTasks.userId, userId))
    .orderBy(desc(solveTasks.createdAt));
}

export async function getTaskById(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db
    .select()
    .from(solveTasks)
    .where(and(eq(solveTasks.id, id), eq(solveTasks.userId, userId)))
    .limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateTask(id: number, data: Partial<InsertSolveTask>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(solveTasks)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(solveTasks.id, id));
}

// ============ Parameter Preset Queries ============

export async function createPreset(data: InsertParameterPreset) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db
    .insert(parameterPresets)
    .values(data)
    .returning({ id: parameterPresets.id });
  return { id: result[0].id };
}

export async function getUserPresets(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db
    .select()
    .from(parameterPresets)
    .where(eq(parameterPresets.userId, userId))
    .orderBy(desc(parameterPresets.updatedAt));
}

export async function getPresetById(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db
    .select()
    .from(parameterPresets)
    .where(and(eq(parameterPresets.id, id), eq(parameterPresets.userId, userId)))
    .limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updatePreset(id: number, userId: number, data: Partial<InsertParameterPreset>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(parameterPresets)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(parameterPresets.id, id), eq(parameterPresets.userId, userId)));
}

export async function deletePreset(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .delete(parameterPresets)
    .where(and(eq(parameterPresets.id, id), eq(parameterPresets.userId, userId)));
}

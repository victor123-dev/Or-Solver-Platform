import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

/**
 * SQLite schema for the OR Solver Platform.
 *
 * Notes on dialect mapping:
 * - `int autoincrement` -> `integer primaryKey({ autoIncrement: true })`
 * - `varchar(n)` / `text` -> `text` (SQLite has no fixed-length string types)
 * - `mysqlEnum(...)` -> `text` with a TypeScript `$type<...>()` constraint
 * - `timestamp defaultNow()` -> `integer({ mode: "timestamp" })` with `sql\`(unixepoch())\``
 * - `onUpdateNow()` has no SQLite equivalent; application code updates `updatedAt` manually
 *   (see `server/db.ts`).
 */

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  openId: text("openId").notNull().unique(),
  name: text("name"),
  email: text("email"),
  loginMethod: text("loginMethod"),
  role: text("role").$type<"user" | "admin">().default("user").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" })
    .default(sql`(unixepoch())`)
    .notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" })
    .default(sql`(unixepoch())`)
    .notNull(),
  lastSignedIn: integer("lastSignedIn", { mode: "timestamp" })
    .default(sql`(unixepoch())`)
    .notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Optimization models saved by users.
 */
export const models = sqliteTable("models", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  problemType: text("problemType").$type<"LP" | "MIP" | "IP">().notNull(),
  inputFormat: text("inputFormat").$type<"lp" | "json">().notNull().default("json"),
  modelData: text("modelData").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" })
    .default(sql`(unixepoch())`)
    .notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" })
    .default(sql`(unixepoch())`)
    .notNull(),
});

export type Model = typeof models.$inferSelect;
export type InsertModel = typeof models.$inferInsert;

/**
 * Solver parameter presets saved by users.
 */
export const parameterPresets = sqliteTable("parameter_presets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  name: text("name").notNull(),
  solver: text("solver").notNull(),
  parameters: text("parameters").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" })
    .default(sql`(unixepoch())`)
    .notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" })
    .default(sql`(unixepoch())`)
    .notNull(),
});

export type ParameterPreset = typeof parameterPresets.$inferSelect;
export type InsertParameterPreset = typeof parameterPresets.$inferInsert;

/**
 * Solve tasks submitted by users.
 */
export const solveTasks = sqliteTable("solve_tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  modelId: integer("modelId"),
  name: text("name").notNull(),
  problemType: text("problemType").$type<"LP" | "MIP" | "IP">().notNull(),
  solver: text("solver").notNull(),
  status: text("status")
    .$type<"queued" | "solving" | "completed" | "failed">()
    .notNull()
    .default("queued"),
  modelData: text("modelData").notNull(),
  parameters: text("parameters"),
  result: text("result"),
  objectiveValue: text("objectiveValue"),
  solveTime: integer("solveTime"),
  errorMessage: text("errorMessage"),
  createdAt: integer("createdAt", { mode: "timestamp" })
    .default(sql`(unixepoch())`)
    .notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" })
    .default(sql`(unixepoch())`)
    .notNull(),
  completedAt: integer("completedAt", { mode: "timestamp" }),
});

export type SolveTask = typeof solveTasks.$inferSelect;
export type InsertSolveTask = typeof solveTasks.$inferInsert;

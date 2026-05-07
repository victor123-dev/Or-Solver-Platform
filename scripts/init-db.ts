/**
 * Initialize the SQLite database for the OR Solver Platform.
 *
 * Usage:
 *   tsx scripts/init-db.ts
 *
 * Behavior:
 *   1. Ensures the SQLite file exists (directory auto-created).
 *   2. Applies the initial schema (drizzle/0000_init.sql) if tables are missing.
 *   3. Seeds a demo admin user (`OWNER_OPEN_ID`, default `demo-user-001`) so the
 *      standalone (no-OAuth) deployment can serve authenticated routes.
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

function resolveSqlitePath(rawUrl: string | undefined): string {
  let raw = (rawUrl ?? "sqlite:./data/app.db").trim();
  if (raw.startsWith("sqlite:///")) raw = raw.slice("sqlite:///".length);
  else if (raw.startsWith("sqlite://")) raw = raw.slice("sqlite://".length);
  else if (raw.startsWith("sqlite:")) raw = raw.slice("sqlite:".length);
  else if (raw.startsWith("file:")) raw = raw.slice("file:".length);
  if (!raw) raw = "./data/app.db";
  return path.isAbsolute(raw) ? raw : path.resolve(process.cwd(), raw);
}

function main() {
  const dbPath = resolveSqlitePath(process.env.DATABASE_URL);
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  console.log(`[init-db] Using SQLite file: ${dbPath}`);

  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  const hasUsers = sqlite
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='users'",
    )
    .get();

  if (!hasUsers) {
    const sqlFile = path.resolve("drizzle/0000_init.sql");
    if (!fs.existsSync(sqlFile)) {
      throw new Error(`Migration file not found: ${sqlFile}`);
    }
    const sqlText = fs.readFileSync(sqlFile, "utf-8");
    // Drizzle uses `--> statement-breakpoint` as delimiters
    const statements = sqlText
      .split(/-->\s*statement-breakpoint/g)
      .map(s => s.trim())
      .filter(Boolean);
    const exec = sqlite.transaction(() => {
      for (const stmt of statements) sqlite.exec(stmt);
    });
    exec();
    console.log(`[init-db] Applied initial schema (${statements.length} statements).`);
  } else {
    console.log("[init-db] Tables already exist, skipping schema creation.");
  }

  const ownerOpenId = process.env.OWNER_OPEN_ID || "demo-user-001";
  const existing = sqlite
    .prepare("SELECT id FROM users WHERE openId = ?")
    .get(ownerOpenId);

  if (!existing) {
    const now = Math.floor(Date.now() / 1000);
    sqlite
      .prepare(
        `INSERT INTO users (openId, name, email, loginMethod, role, createdAt, updatedAt, lastSignedIn)
         VALUES (?, ?, ?, ?, 'admin', ?, ?, ?)`,
      )
      .run(
        ownerOpenId,
        "Demo Admin",
        "demo@example.com",
        "standalone",
        now,
        now,
        now,
      );
    console.log(`[init-db] Seeded demo admin user openId=${ownerOpenId}.`);
  } else {
    console.log(`[init-db] Demo user already exists (openId=${ownerOpenId}).`);
  }

  sqlite.close();
  console.log("[init-db] Done.");
}

main();

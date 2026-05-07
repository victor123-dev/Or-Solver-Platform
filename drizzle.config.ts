import { defineConfig } from "drizzle-kit";
import path from "node:path";

function resolveSqlitePath(rawUrl: string | undefined): string {
  let raw = (rawUrl ?? "sqlite:./data/app.db").trim();
  if (raw.startsWith("sqlite:///")) raw = raw.slice("sqlite:///".length);
  else if (raw.startsWith("sqlite://")) raw = raw.slice("sqlite://".length);
  else if (raw.startsWith("sqlite:")) raw = raw.slice("sqlite:".length);
  else if (raw.startsWith("file:")) raw = raw.slice("file:".length);
  if (!raw) raw = "./data/app.db";
  return path.isAbsolute(raw) ? raw : path.resolve(process.cwd(), raw);
}

export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url: resolveSqlitePath(process.env.DATABASE_URL),
  },
});

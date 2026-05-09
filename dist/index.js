// server/_core/index.ts
import "dotenv/config";
import express2 from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";

// shared/const.ts
var COOKIE_NAME = "app_session_id";
var ONE_YEAR_MS = 1e3 * 60 * 60 * 24 * 365;
var AXIOS_TIMEOUT_MS = 3e4;
var UNAUTHED_ERR_MSG = "Please login (10001)";
var NOT_ADMIN_ERR_MSG = "You do not have required permission (10002)";

// server/db.ts
import { eq, desc, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

// drizzle/schema.ts
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
var users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  openId: text("openId").notNull().unique(),
  name: text("name"),
  email: text("email"),
  loginMethod: text("loginMethod"),
  role: text("role").$type().default("user").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(unixepoch())`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`(unixepoch())`).notNull(),
  lastSignedIn: integer("lastSignedIn", { mode: "timestamp" }).default(sql`(unixepoch())`).notNull()
});
var models = sqliteTable("models", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  problemType: text("problemType").$type().notNull(),
  inputFormat: text("inputFormat").$type().notNull().default("json"),
  modelData: text("modelData").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(unixepoch())`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`(unixepoch())`).notNull()
});
var parameterPresets = sqliteTable("parameter_presets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  name: text("name").notNull(),
  solver: text("solver").notNull(),
  parameters: text("parameters").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(unixepoch())`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`(unixepoch())`).notNull()
});
var solveTasks = sqliteTable("solve_tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  modelId: integer("modelId"),
  name: text("name").notNull(),
  problemType: text("problemType").$type().notNull(),
  solver: text("solver").notNull(),
  status: text("status").$type().notNull().default("queued"),
  modelData: text("modelData").notNull(),
  parameters: text("parameters"),
  result: text("result"),
  objectiveValue: text("objectiveValue"),
  solveTime: integer("solveTime"),
  errorMessage: text("errorMessage"),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(sql`(unixepoch())`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).default(sql`(unixepoch())`).notNull(),
  completedAt: integer("completedAt", { mode: "timestamp" })
});

// server/_core/env.ts
var ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? ""
};

// server/db.ts
var _db = null;
var _sqlite = null;
function resolveSqlitePath(rawUrl) {
  let raw = rawUrl.trim();
  if (raw.startsWith("sqlite:///")) raw = raw.slice("sqlite:///".length);
  else if (raw.startsWith("sqlite://")) raw = raw.slice("sqlite://".length);
  else if (raw.startsWith("sqlite:")) raw = raw.slice("sqlite:".length);
  else if (raw.startsWith("file:")) raw = raw.slice("file:".length);
  if (!raw) raw = "./data/app.db";
  return path.isAbsolute(raw) ? raw : path.resolve(process.cwd(), raw);
}
function openDb() {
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
async function getDb() {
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
async function upsertUser(user) {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }
  try {
    const values = { openId: user.openId };
    const updateSet = {};
    const textFields = ["name", "email", "loginMethod"];
    const assignNullable = (field) => {
      const value = user[field];
      if (value === void 0) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== void 0) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== void 0) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }
    if (!values.lastSignedIn) values.lastSignedIn = /* @__PURE__ */ new Date();
    updateSet.updatedAt = /* @__PURE__ */ new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = /* @__PURE__ */ new Date();
    await db.insert(users).values(values).onConflictDoUpdate({ target: users.openId, set: updateSet });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}
async function getUserByOpenId(openId) {
  const db = await getDb();
  if (!db) return void 0;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : void 0;
}
async function createModel(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(models).values(data).returning({ id: models.id });
  return { id: result[0].id };
}
async function getUserModels(userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(models).where(eq(models.userId, userId)).orderBy(desc(models.updatedAt));
}
async function getModelById(id, userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(models).where(and(eq(models.id, id), eq(models.userId, userId))).limit(1);
  return result.length > 0 ? result[0] : null;
}
async function updateModel(id, userId, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(models).set({ ...data, updatedAt: /* @__PURE__ */ new Date() }).where(and(eq(models.id, id), eq(models.userId, userId)));
}
async function deleteModel(id, userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(models).where(and(eq(models.id, id), eq(models.userId, userId)));
}
async function createSolveTask(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(solveTasks).values(data).returning({ id: solveTasks.id });
  return { id: result[0].id };
}
async function getUserTasks(userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(solveTasks).where(eq(solveTasks.userId, userId)).orderBy(desc(solveTasks.createdAt));
}
async function getTaskById(id, userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(solveTasks).where(and(eq(solveTasks.id, id), eq(solveTasks.userId, userId))).limit(1);
  return result.length > 0 ? result[0] : null;
}
async function updateTask(id, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(solveTasks).set({ ...data, updatedAt: /* @__PURE__ */ new Date() }).where(eq(solveTasks.id, id));
}
async function createPreset(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(parameterPresets).values(data).returning({ id: parameterPresets.id });
  return { id: result[0].id };
}
async function getUserPresets(userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(parameterPresets).where(eq(parameterPresets.userId, userId)).orderBy(desc(parameterPresets.updatedAt));
}
async function getPresetById(id, userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(parameterPresets).where(and(eq(parameterPresets.id, id), eq(parameterPresets.userId, userId))).limit(1);
  return result.length > 0 ? result[0] : null;
}
async function updatePreset(id, userId, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(parameterPresets).set({ ...data, updatedAt: /* @__PURE__ */ new Date() }).where(and(eq(parameterPresets.id, id), eq(parameterPresets.userId, userId)));
}
async function deletePreset(id, userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(parameterPresets).where(and(eq(parameterPresets.id, id), eq(parameterPresets.userId, userId)));
}

// server/_core/cookies.ts
function isSecureRequest(req) {
  if (req.protocol === "https") return true;
  const forwardedProto = req.headers["x-forwarded-proto"];
  if (!forwardedProto) return false;
  const protoList = Array.isArray(forwardedProto) ? forwardedProto : forwardedProto.split(",");
  return protoList.some((proto) => proto.trim().toLowerCase() === "https");
}
function getSessionCookieOptions(req) {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "none",
    secure: isSecureRequest(req)
  };
}

// shared/_core/errors.ts
var HttpError = class extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = "HttpError";
  }
};
var ForbiddenError = (msg) => new HttpError(403, msg);

// server/_core/sdk.ts
import axios from "axios";
import { parse as parseCookieHeader } from "cookie";
import { SignJWT, jwtVerify } from "jose";
var isNonEmptyString = (value) => typeof value === "string" && value.length > 0;
var EXCHANGE_TOKEN_PATH = `/webdev.v1.WebDevAuthPublicService/ExchangeToken`;
var GET_USER_INFO_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfo`;
var GET_USER_INFO_WITH_JWT_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfoWithJwt`;
var OAuthService = class {
  constructor(client) {
    this.client = client;
    console.log("[OAuth] Initialized with baseURL:", ENV.oAuthServerUrl);
    if (!ENV.oAuthServerUrl) {
      console.error(
        "[OAuth] ERROR: OAUTH_SERVER_URL is not configured! Set OAUTH_SERVER_URL environment variable."
      );
    }
  }
  decodeState(state) {
    const redirectUri = atob(state);
    return redirectUri;
  }
  async getTokenByCode(code, state) {
    const payload = {
      clientId: ENV.appId,
      grantType: "authorization_code",
      code,
      redirectUri: this.decodeState(state)
    };
    const { data } = await this.client.post(
      EXCHANGE_TOKEN_PATH,
      payload
    );
    return data;
  }
  async getUserInfoByToken(token) {
    const { data } = await this.client.post(
      GET_USER_INFO_PATH,
      {
        accessToken: token.accessToken
      }
    );
    return data;
  }
};
var createOAuthHttpClient = () => axios.create({
  baseURL: ENV.oAuthServerUrl,
  timeout: AXIOS_TIMEOUT_MS
});
var SDKServer = class {
  client;
  oauthService;
  constructor(client = createOAuthHttpClient()) {
    this.client = client;
    this.oauthService = new OAuthService(this.client);
  }
  deriveLoginMethod(platforms, fallback) {
    if (fallback && fallback.length > 0) return fallback;
    if (!Array.isArray(platforms) || platforms.length === 0) return null;
    const set = new Set(
      platforms.filter((p) => typeof p === "string")
    );
    if (set.has("REGISTERED_PLATFORM_EMAIL")) return "email";
    if (set.has("REGISTERED_PLATFORM_GOOGLE")) return "google";
    if (set.has("REGISTERED_PLATFORM_APPLE")) return "apple";
    if (set.has("REGISTERED_PLATFORM_MICROSOFT") || set.has("REGISTERED_PLATFORM_AZURE"))
      return "microsoft";
    if (set.has("REGISTERED_PLATFORM_GITHUB")) return "github";
    const first = Array.from(set)[0];
    return first ? first.toLowerCase() : null;
  }
  /**
   * Exchange OAuth authorization code for access token
   * @example
   * const tokenResponse = await sdk.exchangeCodeForToken(code, state);
   */
  async exchangeCodeForToken(code, state) {
    return this.oauthService.getTokenByCode(code, state);
  }
  /**
   * Get user information using access token
   * @example
   * const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
   */
  async getUserInfo(accessToken) {
    const data = await this.oauthService.getUserInfoByToken({
      accessToken
    });
    const loginMethod = this.deriveLoginMethod(
      data?.platforms,
      data?.platform ?? data.platform ?? null
    );
    return {
      ...data,
      platform: loginMethod,
      loginMethod
    };
  }
  parseCookies(cookieHeader) {
    if (!cookieHeader) {
      return /* @__PURE__ */ new Map();
    }
    const parsed = parseCookieHeader(cookieHeader);
    return new Map(Object.entries(parsed));
  }
  getSessionSecret() {
    const secret = ENV.cookieSecret;
    return new TextEncoder().encode(secret);
  }
  /**
   * Create a session token for a Manus user openId
   * @example
   * const sessionToken = await sdk.createSessionToken(userInfo.openId);
   */
  async createSessionToken(openId, options = {}) {
    return this.signSession(
      {
        openId,
        appId: ENV.appId,
        name: options.name || ""
      },
      options
    );
  }
  async signSession(payload, options = {}) {
    const issuedAt = Date.now();
    const expiresInMs = options.expiresInMs ?? ONE_YEAR_MS;
    const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1e3);
    const secretKey = this.getSessionSecret();
    return new SignJWT({
      openId: payload.openId,
      appId: payload.appId,
      name: payload.name
    }).setProtectedHeader({ alg: "HS256", typ: "JWT" }).setExpirationTime(expirationSeconds).sign(secretKey);
  }
  async verifySession(cookieValue) {
    if (!cookieValue) {
      console.warn("[Auth] Missing session cookie");
      return null;
    }
    try {
      const secretKey = this.getSessionSecret();
      const { payload } = await jwtVerify(cookieValue, secretKey, {
        algorithms: ["HS256"]
      });
      const { openId, appId, name } = payload;
      if (!isNonEmptyString(openId) || !isNonEmptyString(appId) || !isNonEmptyString(name)) {
        console.warn("[Auth] Session payload missing required fields");
        return null;
      }
      return {
        openId,
        appId,
        name
      };
    } catch (error) {
      console.warn("[Auth] Session verification failed", String(error));
      return null;
    }
  }
  async getUserInfoWithJwt(jwtToken) {
    const payload = {
      jwtToken,
      projectId: ENV.appId
    };
    const { data } = await this.client.post(
      GET_USER_INFO_WITH_JWT_PATH,
      payload
    );
    const loginMethod = this.deriveLoginMethod(
      data?.platforms,
      data?.platform ?? data.platform ?? null
    );
    return {
      ...data,
      platform: loginMethod,
      loginMethod
    };
  }
  async authenticateRequest(req) {
    const cookies = this.parseCookies(req.headers.cookie);
    const sessionCookie = cookies.get(COOKIE_NAME);
    const session = await this.verifySession(sessionCookie);
    if (!session) {
      throw ForbiddenError("Invalid session cookie");
    }
    const sessionUserId = session.openId;
    const signedInAt = /* @__PURE__ */ new Date();
    let user = await getUserByOpenId(sessionUserId);
    if (!user) {
      try {
        const userInfo = await this.getUserInfoWithJwt(sessionCookie ?? "");
        await upsertUser({
          openId: userInfo.openId,
          name: userInfo.name || null,
          email: userInfo.email ?? null,
          loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
          lastSignedIn: signedInAt
        });
        user = await getUserByOpenId(userInfo.openId);
      } catch (error) {
        console.error("[Auth] Failed to sync user from OAuth:", error);
        throw ForbiddenError("Failed to sync user info");
      }
    }
    if (!user) {
      throw ForbiddenError("User not found");
    }
    await upsertUser({
      openId: user.openId,
      lastSignedIn: signedInAt
    });
    return user;
  }
};
var sdk = new SDKServer();

// server/_core/oauth.ts
function getQueryParam(req, key) {
  const value = req.query[key];
  return typeof value === "string" ? value : void 0;
}
function registerOAuthRoutes(app) {
  app.get("/api/oauth/callback", async (req, res) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");
    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }
    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }
      await upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
        lastSignedIn: /* @__PURE__ */ new Date()
      });
      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || "",
        expiresInMs: ONE_YEAR_MS
      });
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
      res.redirect(302, "/");
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}

// server/_core/storageProxy.ts
function registerStorageProxy(app) {
  app.get("/manus-storage/*", async (req, res) => {
    const key = req.params[0];
    if (!key) {
      res.status(400).send("Missing storage key");
      return;
    }
    if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
      res.status(500).send("Storage proxy not configured");
      return;
    }
    try {
      const forgeUrl = new URL(
        "v1/storage/presign/get",
        ENV.forgeApiUrl.replace(/\/+$/, "") + "/"
      );
      forgeUrl.searchParams.set("path", key);
      const forgeResp = await fetch(forgeUrl, {
        headers: { Authorization: `Bearer ${ENV.forgeApiKey}` }
      });
      if (!forgeResp.ok) {
        const body = await forgeResp.text().catch(() => "");
        console.error(`[StorageProxy] forge error: ${forgeResp.status} ${body}`);
        res.status(502).send("Storage backend error");
        return;
      }
      const { url } = await forgeResp.json();
      if (!url) {
        res.status(502).send("Empty signed URL from backend");
        return;
      }
      res.set("Cache-Control", "no-store");
      res.redirect(307, url);
    } catch (err) {
      console.error("[StorageProxy] failed:", err);
      res.status(502).send("Storage proxy error");
    }
  });
}

// server/_core/systemRouter.ts
import { z } from "zod";

// server/_core/notification.ts
import { TRPCError } from "@trpc/server";
var TITLE_MAX_LENGTH = 1200;
var CONTENT_MAX_LENGTH = 2e4;
var trimValue = (value) => value.trim();
var isNonEmptyString2 = (value) => typeof value === "string" && value.trim().length > 0;
var buildEndpointUrl = (baseUrl) => {
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return new URL(
    "webdevtoken.v1.WebDevService/SendNotification",
    normalizedBase
  ).toString();
};
var validatePayload = (input) => {
  if (!isNonEmptyString2(input.title)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Notification title is required."
    });
  }
  if (!isNonEmptyString2(input.content)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Notification content is required."
    });
  }
  const title = trimValue(input.title);
  const content = trimValue(input.content);
  if (title.length > TITLE_MAX_LENGTH) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Notification title must be at most ${TITLE_MAX_LENGTH} characters.`
    });
  }
  if (content.length > CONTENT_MAX_LENGTH) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Notification content must be at most ${CONTENT_MAX_LENGTH} characters.`
    });
  }
  return { title, content };
};
async function notifyOwner(payload) {
  const { title, content } = validatePayload(payload);
  if (!ENV.forgeApiUrl) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Notification service URL is not configured."
    });
  }
  if (!ENV.forgeApiKey) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Notification service API key is not configured."
    });
  }
  const endpoint = buildEndpointUrl(ENV.forgeApiUrl);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${ENV.forgeApiKey}`,
        "content-type": "application/json",
        "connect-protocol-version": "1"
      },
      body: JSON.stringify({ title, content })
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.warn(
        `[Notification] Failed to notify owner (${response.status} ${response.statusText})${detail ? `: ${detail}` : ""}`
      );
      return false;
    }
    return true;
  } catch (error) {
    console.warn("[Notification] Error calling notification service:", error);
    return false;
  }
}

// server/_core/trpc.ts
import { initTRPC, TRPCError as TRPCError2 } from "@trpc/server";
import superjson from "superjson";
var t = initTRPC.context().create({
  transformer: superjson
});
var router = t.router;
var publicProcedure = t.procedure;
var requireUser = t.middleware(async (opts) => {
  const { ctx, next } = opts;
  if (!ctx.user) {
    throw new TRPCError2({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user
    }
  });
});
var protectedProcedure = t.procedure.use(requireUser);
var adminProcedure = t.procedure.use(
  t.middleware(async (opts) => {
    const { ctx, next } = opts;
    if (!ctx.user || ctx.user.role !== "admin") {
      throw new TRPCError2({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }
    return next({
      ctx: {
        ...ctx,
        user: ctx.user
      }
    });
  })
);

// server/_core/systemRouter.ts
var systemRouter = router({
  health: publicProcedure.input(
    z.object({
      timestamp: z.number().min(0, "timestamp cannot be negative")
    })
  ).query(() => ({
    ok: true
  })),
  notifyOwner: adminProcedure.input(
    z.object({
      title: z.string().min(1, "title is required"),
      content: z.string().min(1, "content is required")
    })
  ).mutation(async ({ input }) => {
    const delivered = await notifyOwner(input);
    return {
      success: delivered
    };
  })
});

// server/routers.ts
import { z as z2 } from "zod";

// server/solver/highs-adapter.ts
var highsModule = null;
var highsLoadPromise = null;
async function getHighs() {
  if (highsModule) return highsModule;
  if (!highsLoadPromise) {
    highsLoadPromise = (async () => {
      try {
        const highs = await import("highs");
        highsModule = await (highs.default || highs)();
        return highsModule;
      } catch (e) {
        console.error("[HiGHS] Failed to load:", e);
        highsLoadPromise = null;
        throw e;
      }
    })();
  }
  return highsLoadPromise;
}
var HighsSolver = class {
  name = "highs";
  displayName = "HiGHS";
  isAvailable() {
    return true;
  }
  async solve(modelData, inputFormat, problemType, parameters) {
    const startTime = Date.now();
    try {
      const highs = await getHighs();
      let lpString;
      if (inputFormat === "json") {
        const jsonData = JSON.parse(modelData);
        lpString = jsonToLpFormat(jsonData);
      } else {
        lpString = modelData;
      }
      if (parameters?.timeLimit) {
        highs.setOptionValue("time_limit", parameters.timeLimit);
      }
      if (parameters?.mipGap !== void 0) {
        highs.setOptionValue("mip_rel_gap", parameters.mipGap);
      }
      if (parameters?.presolve !== void 0) {
        highs.setOptionValue("presolve", parameters.presolve ? "on" : "off");
      }
      if (parameters?.threads) {
        highs.setOptionValue("threads", parameters.threads);
      }
      if (parameters?.maxIterations) {
        highs.setOptionValue("simplex_iteration_limit", parameters.maxIterations);
      }
      const solution = highs.solve(lpString);
      const solveTimeMs = Date.now() - startTime;
      const statusMap = {
        "Optimal": "optimal",
        "Infeasible": "infeasible",
        "Unbounded": "unbounded",
        "Time limit reached": "time_limit"
      };
      const resultStatus = statusMap[solution.Status] || "error";
      const variables = {};
      if (solution.Columns) {
        for (const [colName, colData] of Object.entries(solution.Columns)) {
          variables[colName] = colData.Primal ?? 0;
        }
      }
      return {
        status: resultStatus,
        objectiveValue: solution.ObjectiveValue ?? void 0,
        variables,
        solveTimeMs,
        iterations: solution.IterationCount ?? void 0,
        nodes: solution.NodeCount ?? void 0,
        gap: solution.MipGap ?? void 0,
        message: `HiGHS: ${solution.Status}`
      };
    } catch (error) {
      const solveTimeMs = Date.now() - startTime;
      return {
        status: "error",
        solveTimeMs,
        message: `HiGHS error: ${error.message || String(error)}`
      };
    }
  }
};

// server/solver/cbc-adapter.ts
var highsModule2 = null;
var highsLoadPromise2 = null;
async function getHighsForCbc() {
  if (highsModule2) return highsModule2;
  if (!highsLoadPromise2) {
    highsLoadPromise2 = (async () => {
      try {
        const highs = await import("highs");
        highsModule2 = await (highs.default || highs)();
        return highsModule2;
      } catch (e) {
        console.error("[CBC/HiGHS-backend] Failed to load:", e);
        highsLoadPromise2 = null;
        throw e;
      }
    })();
  }
  return highsLoadPromise2;
}
var CbcSolver = class {
  name = "cbc";
  displayName = "CBC";
  isAvailable() {
    return true;
  }
  async solve(modelData, inputFormat, problemType, parameters) {
    const startTime = Date.now();
    try {
      const highs = await getHighsForCbc();
      let lpString;
      if (inputFormat === "json") {
        const jsonData = JSON.parse(modelData);
        lpString = jsonToLpFormat(jsonData);
      } else {
        lpString = modelData;
      }
      if (parameters?.timeLimit) {
        highs.setOptionValue("time_limit", parameters.timeLimit);
      }
      if (parameters?.mipGap !== void 0) {
        highs.setOptionValue("mip_rel_gap", parameters.mipGap);
      }
      if (parameters?.presolve !== void 0) {
        highs.setOptionValue("presolve", parameters.presolve ? "on" : "off");
      }
      if (parameters?.threads) {
        highs.setOptionValue("threads", parameters.threads);
      }
      if (parameters?.maxIterations) {
        highs.setOptionValue("simplex_iteration_limit", parameters.maxIterations);
      }
      const solution = highs.solve(lpString);
      const solveTimeMs = Date.now() - startTime;
      const statusMap = {
        "Optimal": "optimal",
        "Infeasible": "infeasible",
        "Unbounded": "unbounded",
        "Time limit reached": "time_limit"
      };
      const resultStatus = statusMap[solution.Status] || "error";
      const variables = {};
      if (solution.Columns) {
        for (const [colName, colData] of Object.entries(solution.Columns)) {
          variables[colName] = colData.Primal ?? 0;
        }
      }
      return {
        status: resultStatus,
        objectiveValue: solution.ObjectiveValue ?? void 0,
        variables,
        solveTimeMs,
        iterations: solution.IterationCount ?? void 0,
        nodes: solution.NodeCount ?? void 0,
        gap: solution.MipGap ?? void 0,
        message: `CBC: ${solution.Status} (powered by HiGHS engine)`
      };
    } catch (error) {
      const solveTimeMs = Date.now() - startTime;
      return {
        status: "error",
        solveTimeMs,
        message: `CBC error: ${error.message || String(error)}`
      };
    }
  }
};

// server/solver/ortools-adapter.ts
var solverInstance = null;
var solverLoadPromise = null;
async function getOrToolsSolver() {
  if (solverInstance) return solverInstance;
  if (!solverLoadPromise) {
    solverLoadPromise = (async () => {
      try {
        const { CpSolver } = await import("cpsat-js");
        solverInstance = await CpSolver.create();
        return solverInstance;
      } catch (e) {
        console.error("[OR-Tools] Failed to load CP-SAT solver:", e);
        solverLoadPromise = null;
        throw e;
      }
    })();
  }
  return solverLoadPromise;
}
function parseLpFormat(lpString) {
  const lines = lpString.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("\\"));
  let sense = "minimize";
  const coefficients = {};
  const variables = /* @__PURE__ */ new Map();
  const constraints = [];
  let section = "";
  let currentConstraintName = "";
  let currentConstraintExpr = "";
  for (const line of lines) {
    const lower = line.toLowerCase();
    if (lower === "minimize" || lower === "min") {
      section = "objective";
      sense = "minimize";
      continue;
    }
    if (lower === "maximize" || lower === "max") {
      section = "objective";
      sense = "maximize";
      continue;
    }
    if (lower === "subject to" || lower === "st" || lower === "s.t.") {
      section = "constraints";
      continue;
    }
    if (lower === "bounds") {
      section = "bounds";
      continue;
    }
    if (lower === "general" || lower === "generals") {
      section = "general";
      continue;
    }
    if (lower === "binary" || lower === "binaries") {
      section = "binary";
      continue;
    }
    if (lower === "end") {
      break;
    }
    if (section === "objective") {
      let expr = line;
      if (expr.includes(":")) {
        expr = expr.split(":").slice(1).join(":");
      }
      const parsed = parseLinearExpression(expr.trim());
      Object.assign(coefficients, parsed);
    }
    if (section === "constraints") {
      let name = "";
      let expr = line;
      if (expr.includes(":")) {
        const parts = expr.split(":");
        name = parts[0].trim();
        expr = parts.slice(1).join(":").trim();
      }
      let constraintSense = "<=";
      let lhsStr = "";
      let rhsStr = "";
      if (expr.includes("<=")) {
        constraintSense = "<=";
        [lhsStr, rhsStr] = expr.split("<=");
      } else if (expr.includes(">=")) {
        constraintSense = ">=";
        [lhsStr, rhsStr] = expr.split(">=");
      } else if (expr.includes("=")) {
        constraintSense = "=";
        [lhsStr, rhsStr] = expr.split("=");
      }
      const parsedCoeffs = parseLinearExpression(lhsStr.trim());
      constraints.push({
        name: name || void 0,
        coefficients: parsedCoeffs,
        sense: constraintSense,
        rhs: parseFloat(rhsStr.trim()) || 0
      });
      for (const varName of Object.keys(parsedCoeffs)) {
        if (!variables.has(varName)) {
          variables.set(varName, { type: "continuous" });
        }
      }
    }
    if (section === "bounds") {
      const boundLine = line.trim();
      if (boundLine.toLowerCase().endsWith("free")) {
        const varName = boundLine.split(/\s+/)[0];
        const v = variables.get(varName) || { type: "continuous" };
        v.lb = -1e18;
        v.ub = 1e18;
        variables.set(varName, v);
      } else if (boundLine.includes("<=")) {
        const parts = boundLine.split("<=").map((s) => s.trim());
        if (parts.length === 3) {
          const varName = parts[1].trim();
          const v = variables.get(varName) || { type: "continuous" };
          v.lb = parseFloat(parts[0]);
          v.ub = parts[2] === "+inf" ? void 0 : parseFloat(parts[2]);
          variables.set(varName, v);
        }
      }
    }
    if (section === "general") {
      const varNames = line.trim().split(/\s+/);
      for (const vn of varNames) {
        const v = variables.get(vn) || { type: "integer" };
        v.type = "integer";
        variables.set(vn, v);
      }
    }
    if (section === "binary") {
      const varNames = line.trim().split(/\s+/);
      for (const vn of varNames) {
        const v = variables.get(vn) || { type: "binary" };
        v.type = "binary";
        variables.set(vn, v);
      }
    }
  }
  for (const varName of Object.keys(coefficients)) {
    if (!variables.has(varName)) {
      variables.set(varName, { type: "continuous" });
    }
  }
  const variableList = Array.from(variables.entries()).map(([name, info]) => ({
    name,
    type: info.type,
    lowerBound: info.lb,
    upperBound: info.ub
  }));
  return {
    objective: { sense, coefficients },
    variables: variableList,
    constraints
  };
}
function parseLinearExpression(expr) {
  const result = {};
  if (!expr || expr.trim() === "0") return result;
  let normalized = expr.replace(/\+/g, " + ").replace(/-/g, " - ").replace(/\s+/g, " ").trim();
  const tokens = normalized.split(/\s+/);
  let sign = 1;
  let coefficient = null;
  for (const token of tokens) {
    if (token === "+") {
      sign = 1;
      continue;
    }
    if (token === "-") {
      sign = -1;
      continue;
    }
    const num = parseFloat(token);
    if (!isNaN(num) && !token.match(/[a-zA-Z_]/)) {
      coefficient = num;
    } else {
      const coeff = coefficient !== null ? coefficient : 1;
      result[token] = sign * coeff;
      coefficient = null;
      sign = 1;
    }
  }
  return result;
}
function normalizeJsonModel(raw) {
  const objective = {
    sense: raw.objective?.sense || raw.objective?.type || "minimize",
    coefficients: raw.objective?.coefficients || {}
  };
  if (objective.sense === "maximize" || raw.objective?.type?.toLowerCase() === "maximize") {
    objective.sense = "maximize";
  } else if (raw.objective?.type?.toLowerCase() === "minimize") {
    objective.sense = "minimize";
  }
  let variables;
  if (Array.isArray(raw.variables)) {
    variables = raw.variables.map((v) => ({
      name: v.name,
      type: v.type || "continuous",
      lowerBound: v.lowerBound ?? v.lower ?? void 0,
      upperBound: v.upperBound ?? v.upper ?? void 0
    }));
  } else if (raw.variables && typeof raw.variables === "object") {
    variables = Object.entries(raw.variables).map(([name, v]) => ({
      name,
      type: v.type || "continuous",
      lowerBound: v.lowerBound ?? v.lower ?? void 0,
      upperBound: v.upperBound ?? v.upper ?? void 0
    }));
  } else {
    variables = [];
  }
  const constraints = (raw.constraints || []).map((c) => ({
    name: c.name,
    coefficients: c.coefficients || {},
    sense: c.sense || c.relation || "<=",
    rhs: c.rhs ?? 0
  }));
  return { objective, variables, constraints };
}
var SCALE_FACTOR = 1e4;
var OrToolsSolver = class {
  name = "ortools";
  displayName = "Google OR-Tools";
  isAvailable() {
    return true;
  }
  async solve(modelData, inputFormat, problemType, parameters) {
    const startTime = Date.now();
    try {
      const solver = await getOrToolsSolver();
      const { CpModel, CpSolverStatus } = await import("cpsat-js");
      let jsonData;
      if (inputFormat === "json") {
        const raw = JSON.parse(modelData);
        jsonData = normalizeJsonModel(raw);
      } else {
        jsonData = parseLpFormat(modelData);
      }
      const model = new CpModel();
      const hasContinuous = jsonData.variables.some((v) => v.type === "continuous");
      const scale = hasContinuous ? SCALE_FACTOR : 1;
      const varMap = /* @__PURE__ */ new Map();
      const varScaleMap = /* @__PURE__ */ new Map();
      for (const v of jsonData.variables) {
        let lb;
        let ub;
        if (v.type === "binary") {
          const boolVar = model.newBoolVar(v.name);
          varMap.set(v.name, boolVar);
          varScaleMap.set(v.name, 1);
          continue;
        }
        if (v.type === "continuous") {
          lb = Math.floor((v.lowerBound ?? 0) * scale);
          ub = Math.ceil((v.upperBound ?? 1e6) * scale);
          varScaleMap.set(v.name, scale);
        } else {
          lb = v.lowerBound ?? 0;
          ub = v.upperBound ?? 1e6;
          varScaleMap.set(v.name, 1);
        }
        const intVar = model.newIntVar(lb, ub, v.name);
        varMap.set(v.name, intVar);
      }
      for (const c of jsonData.constraints) {
        const varNames = Object.keys(c.coefficients);
        if (varNames.length === 0) continue;
        let maxScale = 1;
        for (const vn of varNames) {
          const s = varScaleMap.get(vn) || 1;
          if (s > maxScale) maxScale = s;
        }
        let expr = null;
        for (const [varName, coeff] of Object.entries(c.coefficients)) {
          const variable = varMap.get(varName);
          if (!variable) continue;
          const varScale = varScaleMap.get(varName) || 1;
          const adjustedCoeff = Math.round(coeff * (maxScale / varScale));
          const term = variable.times(adjustedCoeff);
          if (expr === null) {
            expr = term;
          } else {
            expr = expr.plus(term);
          }
        }
        if (expr === null) continue;
        const scaledRhs = Math.round(c.rhs * maxScale);
        if (c.sense === "<=") {
          model.add(expr.le(scaledRhs));
        } else if (c.sense === ">=") {
          model.add(expr.ge(scaledRhs));
        } else {
          model.add(expr.equals(scaledRhs));
        }
      }
      const objVarNames = Object.keys(jsonData.objective.coefficients);
      if (objVarNames.length > 0) {
        let maxObjScale = 1;
        for (const vn of objVarNames) {
          const s = varScaleMap.get(vn) || 1;
          if (s > maxObjScale) maxObjScale = s;
        }
        let objExpr = null;
        for (const [varName, coeff] of Object.entries(jsonData.objective.coefficients)) {
          const variable = varMap.get(varName);
          if (!variable) continue;
          const varScale = varScaleMap.get(varName) || 1;
          const adjustedCoeff = Math.round(coeff * (maxObjScale / varScale));
          const term = variable.times(adjustedCoeff);
          if (objExpr === null) {
            objExpr = term;
          } else {
            objExpr = objExpr.plus(term);
          }
        }
        if (objExpr !== null) {
          if (jsonData.objective.sense === "minimize") {
            model.minimize(objExpr);
          } else {
            model.maximize(objExpr);
          }
        }
      }
      const solverParams = {};
      if (parameters?.timeLimit) {
        solverParams.maxTimeInSeconds = parameters.timeLimit;
      }
      if (parameters?.threads) {
        solverParams.numWorkers = parameters.threads;
      }
      const result = solver.solve(model, Object.keys(solverParams).length > 0 ? solverParams : void 0);
      const solveTimeMs = Date.now() - startTime;
      let status;
      switch (result.status) {
        case CpSolverStatus.OPTIMAL:
          status = "optimal";
          break;
        case CpSolverStatus.FEASIBLE:
          status = "optimal";
          break;
        case CpSolverStatus.INFEASIBLE:
          status = "infeasible";
          break;
        case CpSolverStatus.MODEL_INVALID:
          status = "error";
          break;
        case CpSolverStatus.UNKNOWN:
        default:
          status = "time_limit";
          break;
      }
      const variables = {};
      for (const v of jsonData.variables) {
        const variable = varMap.get(v.name);
        if (variable) {
          try {
            const rawValue = result.value(variable);
            const varScale = varScaleMap.get(v.name) || 1;
            variables[v.name] = varScale > 1 ? rawValue / varScale : rawValue;
          } catch {
            variables[v.name] = 0;
          }
        }
      }
      let objectiveValue = result.objectiveValue;
      if (hasContinuous && objVarNames.length > 0) {
        let maxObjScale = 1;
        for (const vn of objVarNames) {
          const s = varScaleMap.get(vn) || 1;
          if (s > maxObjScale) maxObjScale = s;
        }
        objectiveValue = objectiveValue / maxObjScale;
      }
      const statusName = ["UNKNOWN", "MODEL_INVALID", "FEASIBLE", "INFEASIBLE", "OPTIMAL"][result.status] || "UNKNOWN";
      return {
        status,
        objectiveValue: status === "optimal" || status === "time_limit" ? objectiveValue : void 0,
        variables: status === "optimal" || status === "time_limit" ? variables : void 0,
        solveTimeMs,
        message: `Google OR-Tools CP-SAT: ${statusName}`
      };
    } catch (error) {
      const solveTimeMs = Date.now() - startTime;
      return {
        status: "error",
        solveTimeMs,
        message: `OR-Tools error: ${error.message || String(error)}`
      };
    }
  }
};

// server/solver/gurobi-adapter.ts
var GurobiSolver = class {
  name = "gurobi";
  displayName = "Gurobi";
  isAvailable() {
    return !!process.env.GUROBI_LICENSE_KEY;
  }
  async solve(modelData, inputFormat, problemType, parameters) {
    if (!this.isAvailable()) {
      return {
        status: "error",
        message: "Gurobi solver is not available. Please configure GUROBI_LICENSE_KEY environment variable and install the gurobi package."
      };
    }
    return {
      status: "error",
      message: "Gurobi solver integration is reserved. Please install the gurobi package and configure the license."
    };
  }
};

// server/solver/copt-adapter.ts
var CoptSolver = class {
  name = "copt";
  displayName = "COPT";
  isAvailable() {
    return !!process.env.COPT_LICENSE_KEY;
  }
  async solve(modelData, inputFormat, problemType, parameters) {
    if (!this.isAvailable()) {
      return {
        status: "error",
        message: "COPT solver is not available. Please configure COPT_LICENSE_KEY environment variable and install the COPT SDK."
      };
    }
    return {
      status: "error",
      message: "COPT solver integration is reserved. Please install the COPT SDK and configure the license."
    };
  }
};

// server/solver/index.ts
var solverRegistry = /* @__PURE__ */ new Map();
function registerSolver(solver) {
  solverRegistry.set(solver.name, solver);
}
function getSolver(name) {
  return solverRegistry.get(name);
}
function getAvailableSolvers() {
  const all = [
    { name: "highs", displayName: "HiGHS", available: false },
    { name: "cbc", displayName: "CBC", available: false },
    { name: "ortools", displayName: "Google OR-Tools", available: false },
    { name: "gurobi", displayName: "Gurobi", available: false },
    { name: "copt", displayName: "COPT", available: false }
  ];
  for (const item of all) {
    const solver = solverRegistry.get(item.name);
    if (solver) {
      item.available = solver.isAvailable();
    }
  }
  return all;
}
function jsonToLpFormat(data) {
  const lines = [];
  const sense = data.objective.sense === "minimize" ? "Minimize" : "Maximize";
  lines.push(sense);
  lines.push("  obj: " + formatLinearExpression(data.objective.coefficients));
  lines.push("Subject To");
  data.constraints.forEach((c, i) => {
    const name = c.name || `c${i + 1}`;
    const expr = formatLinearExpression(c.coefficients);
    lines.push(`  ${name}: ${expr} ${c.sense} ${c.rhs}`);
  });
  const hasBounds = data.variables.some((v) => v.lowerBound !== void 0 || v.upperBound !== void 0);
  if (hasBounds) {
    lines.push("Bounds");
    for (const v of data.variables) {
      const lb = v.lowerBound ?? 0;
      const ub = v.upperBound ?? "+inf";
      if (lb === 0 && ub === "+inf") continue;
      lines.push(`  ${lb} <= ${v.name} <= ${ub}`);
    }
  }
  const intVars = data.variables.filter((v) => v.type === "integer").map((v) => v.name);
  const binVars = data.variables.filter((v) => v.type === "binary").map((v) => v.name);
  if (intVars.length > 0) {
    lines.push("General");
    lines.push("  " + intVars.join(" "));
  }
  if (binVars.length > 0) {
    lines.push("Binary");
    lines.push("  " + binVars.join(" "));
  }
  lines.push("End");
  return lines.join("\n");
}
function formatLinearExpression(coefficients) {
  const terms = [];
  for (const [varName, coeff] of Object.entries(coefficients)) {
    if (coeff === 0) continue;
    if (terms.length === 0) {
      if (coeff === 1) terms.push(varName);
      else if (coeff === -1) terms.push(`- ${varName}`);
      else if (coeff < 0) terms.push(`- ${Math.abs(coeff)} ${varName}`);
      else terms.push(`${coeff} ${varName}`);
    } else {
      if (coeff === 1) terms.push(`+ ${varName}`);
      else if (coeff === -1) terms.push(`- ${varName}`);
      else if (coeff < 0) terms.push(`- ${Math.abs(coeff)} ${varName}`);
      else terms.push(`+ ${coeff} ${varName}`);
    }
  }
  return terms.join(" ") || "0";
}
registerSolver(new HighsSolver());
registerSolver(new CbcSolver());
registerSolver(new OrToolsSolver());
registerSolver(new GurobiSolver());
registerSolver(new CoptSolver());

// server/solver/examples.ts
var exampleProblems = [
  // ============ 运输问题 ============
  {
    id: "transport-basic",
    name: "\u8FD0\u8F93\u95EE\u9898",
    category: "\u8FD0\u8F93\u95EE\u9898",
    description: "\u7ECF\u5178\u8FD0\u8F93\u95EE\u9898\uFF1A\u5C06\u8D27\u7269\u4ECE3\u4E2A\u4ED3\u5E93\u8FD0\u9001\u52304\u4E2A\u5BA2\u6237\uFF0C\u6700\u5C0F\u5316\u603B\u8FD0\u8F93\u6210\u672C\u3002\u6BCF\u4E2A\u4ED3\u5E93\u6709\u4F9B\u7ED9\u91CF\u9650\u5236\uFF0C\u6BCF\u4E2A\u5BA2\u6237\u6709\u9700\u6C42\u91CF\u8981\u6C42\u3002",
    problemType: "LP",
    inputFormat: "json",
    modelData: JSON.stringify({
      objective: {
        sense: "minimize",
        coefficients: {
          x11: 2,
          x12: 3,
          x13: 1,
          x14: 4,
          x21: 5,
          x22: 1,
          x23: 3,
          x24: 2,
          x31: 3,
          x32: 4,
          x33: 2,
          x34: 5
        }
      },
      variables: [
        { name: "x11", type: "continuous", lowerBound: 0 },
        { name: "x12", type: "continuous", lowerBound: 0 },
        { name: "x13", type: "continuous", lowerBound: 0 },
        { name: "x14", type: "continuous", lowerBound: 0 },
        { name: "x21", type: "continuous", lowerBound: 0 },
        { name: "x22", type: "continuous", lowerBound: 0 },
        { name: "x23", type: "continuous", lowerBound: 0 },
        { name: "x24", type: "continuous", lowerBound: 0 },
        { name: "x31", type: "continuous", lowerBound: 0 },
        { name: "x32", type: "continuous", lowerBound: 0 },
        { name: "x33", type: "continuous", lowerBound: 0 },
        { name: "x34", type: "continuous", lowerBound: 0 }
      ],
      constraints: [
        { name: "supply_1", coefficients: { x11: 1, x12: 1, x13: 1, x14: 1 }, sense: "<=", rhs: 300 },
        { name: "supply_2", coefficients: { x21: 1, x22: 1, x23: 1, x24: 1 }, sense: "<=", rhs: 400 },
        { name: "supply_3", coefficients: { x31: 1, x32: 1, x33: 1, x34: 1 }, sense: "<=", rhs: 500 },
        { name: "demand_1", coefficients: { x11: 1, x21: 1, x31: 1 }, sense: ">=", rhs: 250 },
        { name: "demand_2", coefficients: { x12: 1, x22: 1, x32: 1 }, sense: ">=", rhs: 350 },
        { name: "demand_3", coefficients: { x13: 1, x23: 1, x33: 1 }, sense: ">=", rhs: 200 },
        { name: "demand_4", coefficients: { x14: 1, x24: 1, x34: 1 }, sense: ">=", rhs: 150 }
      ]
    }, null, 2)
  },
  // ============ 背包问题 ============
  {
    id: "knapsack-01",
    name: "\u80CC\u5305\u95EE\u9898",
    category: "\u80CC\u5305\u95EE\u9898",
    description: "\u7ECF\u51780-1\u80CC\u5305\u95EE\u9898\uFF1A\u67096\u4EF6\u7269\u54C1\uFF0C\u6BCF\u4EF6\u6709\u91CD\u91CF\u548C\u4EF7\u503C\uFF0C\u80CC\u5305\u5BB9\u91CF\u4E3A50kg\uFF0C\u9009\u62E9\u7269\u54C1\u4F7F\u603B\u4EF7\u503C\u6700\u5927\u5316\u3002",
    problemType: "IP",
    inputFormat: "json",
    modelData: JSON.stringify({
      objective: {
        sense: "maximize",
        coefficients: {
          x1: 60,
          x2: 100,
          x3: 120,
          x4: 80,
          x5: 90,
          x6: 70
        }
      },
      variables: [
        { name: "x1", type: "binary" },
        { name: "x2", type: "binary" },
        { name: "x3", type: "binary" },
        { name: "x4", type: "binary" },
        { name: "x5", type: "binary" },
        { name: "x6", type: "binary" }
      ],
      constraints: [
        { name: "capacity", coefficients: { x1: 10, x2: 20, x3: 30, x4: 15, x5: 25, x6: 12 }, sense: "<=", rhs: 50 }
      ]
    }, null, 2)
  },
  // ============ 调度问题 ============
  {
    id: "scheduling-basic",
    name: "\u8C03\u5EA6\u95EE\u9898",
    category: "\u8C03\u5EA6\u95EE\u9898",
    description: "\u5DE5\u4EBA\u6392\u73ED\u8C03\u5EA6\u95EE\u9898\uFF1A\u5B89\u63925\u540D\u5DE5\u4EBA\u57283\u4E2A\u73ED\u6B21\uFF08\u65E9\u73ED\u3001\u4E2D\u73ED\u3001\u665A\u73ED\uFF09\u5DE5\u4F5C\uFF0C\u6EE1\u8DB3\u5404\u73ED\u6B21\u6700\u4F4E\u4EBA\u6570\u8981\u6C42\uFF0C\u6700\u5C0F\u5316\u603B\u4EBA\u529B\u6210\u672C\u3002",
    problemType: "MIP",
    inputFormat: "json",
    modelData: JSON.stringify({
      objective: {
        sense: "minimize",
        coefficients: {
          w1s1: 100,
          w1s2: 120,
          w1s3: 150,
          w2s1: 100,
          w2s2: 120,
          w2s3: 150,
          w3s1: 100,
          w3s2: 120,
          w3s3: 150,
          w4s1: 100,
          w4s2: 120,
          w4s3: 150,
          w5s1: 100,
          w5s2: 120,
          w5s3: 150
        }
      },
      variables: [
        { name: "w1s1", type: "binary" },
        { name: "w1s2", type: "binary" },
        { name: "w1s3", type: "binary" },
        { name: "w2s1", type: "binary" },
        { name: "w2s2", type: "binary" },
        { name: "w2s3", type: "binary" },
        { name: "w3s1", type: "binary" },
        { name: "w3s2", type: "binary" },
        { name: "w3s3", type: "binary" },
        { name: "w4s1", type: "binary" },
        { name: "w4s2", type: "binary" },
        { name: "w4s3", type: "binary" },
        { name: "w5s1", type: "binary" },
        { name: "w5s2", type: "binary" },
        { name: "w5s3", type: "binary" }
      ],
      constraints: [
        { name: "worker1_max", coefficients: { w1s1: 1, w1s2: 1, w1s3: 1 }, sense: "<=", rhs: 1 },
        { name: "worker2_max", coefficients: { w2s1: 1, w2s2: 1, w2s3: 1 }, sense: "<=", rhs: 1 },
        { name: "worker3_max", coefficients: { w3s1: 1, w3s2: 1, w3s3: 1 }, sense: "<=", rhs: 1 },
        { name: "worker4_max", coefficients: { w4s1: 1, w4s2: 1, w4s3: 1 }, sense: "<=", rhs: 1 },
        { name: "worker5_max", coefficients: { w5s1: 1, w5s2: 1, w5s3: 1 }, sense: "<=", rhs: 1 },
        { name: "shift1_min", coefficients: { w1s1: 1, w2s1: 1, w3s1: 1, w4s1: 1, w5s1: 1 }, sense: ">=", rhs: 2 },
        { name: "shift2_min", coefficients: { w1s2: 1, w2s2: 1, w3s2: 1, w4s2: 1, w5s2: 1 }, sense: ">=", rhs: 2 },
        { name: "shift3_min", coefficients: { w1s3: 1, w2s3: 1, w3s3: 1, w4s3: 1, w5s3: 1 }, sense: ">=", rhs: 1 }
      ]
    }, null, 2)
  },
  // ============ 生产计划问题 ============
  {
    id: "production-planning",
    name: "\u751F\u4EA7\u8BA1\u5212\u95EE\u9898",
    category: "\u8FD0\u8F93\u95EE\u9898",
    description: "\u5DE5\u5382\u751F\u4EA7\u8BA1\u5212\uFF1A\u4E24\u79CD\u4EA7\u54C1\u4F7F\u7528\u4E09\u79CD\u539F\u6750\u6599\uFF0C\u5728\u8D44\u6E90\u7EA6\u675F\u4E0B\u6700\u5927\u5316\u5229\u6DA6\u3002\u4EA7\u54C1A\u5229\u6DA640\u5143/\u4EF6\uFF0C\u4EA7\u54C1B\u5229\u6DA630\u5143/\u4EF6\u3002",
    problemType: "LP",
    inputFormat: "json",
    modelData: JSON.stringify({
      objective: {
        sense: "maximize",
        coefficients: { productA: 40, productB: 30 }
      },
      variables: [
        { name: "productA", type: "continuous", lowerBound: 0 },
        { name: "productB", type: "continuous", lowerBound: 0 }
      ],
      constraints: [
        { name: "material_1", coefficients: { productA: 2, productB: 1 }, sense: "<=", rhs: 100 },
        { name: "material_2", coefficients: { productA: 1, productB: 1 }, sense: "<=", rhs: 80 },
        { name: "material_3", coefficients: { productA: 1, productB: 3 }, sense: "<=", rhs: 120 }
      ]
    }, null, 2)
  },
  // ============ 投资组合问题 ============
  {
    id: "portfolio-selection",
    name: "\u6295\u8D44\u7EC4\u5408\u95EE\u9898",
    category: "\u80CC\u5305\u95EE\u9898",
    description: "\u6295\u8D44\u7EC4\u5408\u9009\u62E9\uFF1A\u4ECE5\u4E2A\u6295\u8D44\u9879\u76EE\u4E2D\u9009\u62E9\uFF0C\u5728\u9884\u7B97\u7EA6\u675F\u548C\u98CE\u9669\u9650\u5236\u4E0B\u6700\u5927\u5316\u9884\u671F\u6536\u76CA\u3002\u6BCF\u4E2A\u9879\u76EE\u6709\u4E0D\u540C\u7684\u6295\u8D44\u989D\u3001\u9884\u671F\u6536\u76CA\u548C\u98CE\u9669\u8BC4\u5206\u3002",
    problemType: "MIP",
    inputFormat: "json",
    modelData: JSON.stringify({
      objective: {
        sense: "maximize",
        coefficients: { proj1: 12, proj2: 8, proj3: 15, proj4: 10, proj5: 20 }
      },
      variables: [
        { name: "proj1", type: "binary" },
        { name: "proj2", type: "binary" },
        { name: "proj3", type: "binary" },
        { name: "proj4", type: "binary" },
        { name: "proj5", type: "binary" }
      ],
      constraints: [
        { name: "budget", coefficients: { proj1: 30, proj2: 20, proj3: 40, proj4: 25, proj5: 50 }, sense: "<=", rhs: 100 },
        { name: "risk_limit", coefficients: { proj1: 3, proj2: 1, proj3: 4, proj4: 2, proj5: 5 }, sense: "<=", rhs: 10 },
        { name: "min_projects", coefficients: { proj1: 1, proj2: 1, proj3: 1, proj4: 1, proj5: 1 }, sense: ">=", rhs: 2 }
      ]
    }, null, 2)
  },
  // ============ 设施选址问题 ============
  {
    id: "facility-location",
    name: "\u8BBE\u65BD\u9009\u5740\u95EE\u9898",
    category: "\u8C03\u5EA6\u95EE\u9898",
    description: "\u8BBE\u65BD\u9009\u5740\u95EE\u9898\uFF1A\u4ECE4\u4E2A\u5019\u9009\u4F4D\u7F6E\u4E2D\u9009\u62E9\u5F00\u8BBE\u4ED3\u5E93\uFF0C\u670D\u52A13\u4E2A\u5BA2\u6237\u533A\u57DF\uFF0C\u6700\u5C0F\u5316\u5EFA\u8BBE\u6210\u672C\u548C\u8FD0\u8F93\u6210\u672C\u4E4B\u548C\u3002",
    problemType: "MIP",
    inputFormat: "json",
    modelData: JSON.stringify({
      objective: {
        sense: "minimize",
        coefficients: {
          y1: 500,
          y2: 600,
          y3: 450,
          y4: 550,
          x11: 4,
          x12: 6,
          x13: 8,
          x21: 6,
          x22: 3,
          x23: 5,
          x31: 5,
          x32: 7,
          x33: 3,
          x41: 8,
          x42: 4,
          x43: 6
        }
      },
      variables: [
        { name: "y1", type: "binary" },
        { name: "y2", type: "binary" },
        { name: "y3", type: "binary" },
        { name: "y4", type: "binary" },
        { name: "x11", type: "continuous", lowerBound: 0 },
        { name: "x12", type: "continuous", lowerBound: 0 },
        { name: "x13", type: "continuous", lowerBound: 0 },
        { name: "x21", type: "continuous", lowerBound: 0 },
        { name: "x22", type: "continuous", lowerBound: 0 },
        { name: "x23", type: "continuous", lowerBound: 0 },
        { name: "x31", type: "continuous", lowerBound: 0 },
        { name: "x32", type: "continuous", lowerBound: 0 },
        { name: "x33", type: "continuous", lowerBound: 0 },
        { name: "x41", type: "continuous", lowerBound: 0 },
        { name: "x42", type: "continuous", lowerBound: 0 },
        { name: "x43", type: "continuous", lowerBound: 0 }
      ],
      constraints: [
        { name: "demand_1", coefficients: { x11: 1, x21: 1, x31: 1, x41: 1 }, sense: ">=", rhs: 80 },
        { name: "demand_2", coefficients: { x12: 1, x22: 1, x32: 1, x42: 1 }, sense: ">=", rhs: 70 },
        { name: "demand_3", coefficients: { x13: 1, x23: 1, x33: 1, x43: 1 }, sense: ">=", rhs: 60 },
        { name: "cap_1", coefficients: { x11: 1, x12: 1, x13: 1, y1: -200 }, sense: "<=", rhs: 0 },
        { name: "cap_2", coefficients: { x21: 1, x22: 1, x23: 1, y2: -200 }, sense: "<=", rhs: 0 },
        { name: "cap_3", coefficients: { x31: 1, x32: 1, x33: 1, y3: -200 }, sense: "<=", rhs: 0 },
        { name: "cap_4", coefficients: { x41: 1, x42: 1, x43: 1, y4: -200 }, sense: "<=", rhs: 0 }
      ]
    }, null, 2)
  }
];

// server/routers.ts
var appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true };
    })
  }),
  // ============ Solver Info ============
  solver: router({
    list: publicProcedure.query(() => {
      return getAvailableSolvers();
    }),
    examples: publicProcedure.query(() => {
      return exampleProblems;
    })
  }),
  // ============ Models ============
  model: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return getUserModels(ctx.user.id);
    }),
    get: protectedProcedure.input(z2.object({ id: z2.number() })).query(async ({ ctx, input }) => {
      return getModelById(input.id, ctx.user.id);
    }),
    create: protectedProcedure.input(z2.object({
      name: z2.string().min(1).max(255),
      description: z2.string().optional(),
      problemType: z2.enum(["LP", "MIP", "IP"]),
      inputFormat: z2.enum(["lp", "json"]),
      modelData: z2.string().min(1)
    })).mutation(async ({ ctx, input }) => {
      return createModel({
        userId: ctx.user.id,
        name: input.name,
        description: input.description ?? null,
        problemType: input.problemType,
        inputFormat: input.inputFormat,
        modelData: input.modelData
      });
    }),
    update: protectedProcedure.input(z2.object({
      id: z2.number(),
      name: z2.string().min(1).max(255).optional(),
      description: z2.string().optional(),
      problemType: z2.enum(["LP", "MIP", "IP"]).optional(),
      inputFormat: z2.enum(["lp", "json"]).optional(),
      modelData: z2.string().min(1).optional()
    })).mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      await updateModel(id, ctx.user.id, data);
      return { success: true };
    }),
    delete: protectedProcedure.input(z2.object({ id: z2.number() })).mutation(async ({ ctx, input }) => {
      await deleteModel(input.id, ctx.user.id);
      return { success: true };
    })
  }),
  // ============ Solve Tasks ============
  task: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return getUserTasks(ctx.user.id);
    }),
    get: protectedProcedure.input(z2.object({ id: z2.number() })).query(async ({ ctx, input }) => {
      return getTaskById(input.id, ctx.user.id);
    }),
    submit: protectedProcedure.input(z2.object({
      name: z2.string().min(1).max(255),
      problemType: z2.enum(["LP", "MIP", "IP"]),
      solver: z2.string().min(1),
      modelData: z2.string().min(1),
      inputFormat: z2.enum(["lp", "json"]),
      parameters: z2.string().optional(),
      modelId: z2.number().optional()
    })).mutation(async ({ ctx, input }) => {
      const task = await createSolveTask({
        userId: ctx.user.id,
        modelId: input.modelId ?? null,
        name: input.name,
        problemType: input.problemType,
        solver: input.solver,
        status: "queued",
        modelData: input.modelData,
        parameters: input.parameters ?? null
      });
      const taskId = task.id;
      setImmediate(async () => {
        try {
          await updateTask(taskId, { status: "solving" });
          const solver = getSolver(input.solver);
          if (!solver) {
            await updateTask(taskId, {
              status: "failed",
              errorMessage: `Solver "${input.solver}" not found or not available.`,
              completedAt: /* @__PURE__ */ new Date()
            });
            return;
          }
          if (!solver.isAvailable()) {
            await updateTask(taskId, {
              status: "failed",
              errorMessage: `Solver "${solver.displayName}" is not available. Please check license configuration.`,
              completedAt: /* @__PURE__ */ new Date()
            });
            return;
          }
          const params = input.parameters ? JSON.parse(input.parameters) : {};
          const result = await solver.solve(
            input.modelData,
            input.inputFormat,
            input.problemType,
            params
          );
          const isSuccess = result.status === "optimal" || result.status === "time_limit";
          await updateTask(taskId, {
            status: isSuccess ? "completed" : "failed",
            result: JSON.stringify(result),
            objectiveValue: result.objectiveValue !== void 0 ? String(result.objectiveValue) : null,
            solveTime: result.solveTimeMs ?? null,
            errorMessage: !isSuccess ? result.message ?? "Solve failed" : null,
            completedAt: /* @__PURE__ */ new Date()
          });
        } catch (error) {
          await updateTask(taskId, {
            status: "failed",
            errorMessage: error.message || "Unknown error during solving",
            completedAt: /* @__PURE__ */ new Date()
          });
        }
      });
      return { id: taskId, status: "queued" };
    })
  }),
  // ============ Parameter Presets ============
  preset: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return getUserPresets(ctx.user.id);
    }),
    get: protectedProcedure.input(z2.object({ id: z2.number() })).query(async ({ ctx, input }) => {
      return getPresetById(input.id, ctx.user.id);
    }),
    create: protectedProcedure.input(z2.object({
      name: z2.string().min(1).max(255),
      solver: z2.string().min(1),
      parameters: z2.string().min(1)
    })).mutation(async ({ ctx, input }) => {
      return createPreset({
        userId: ctx.user.id,
        name: input.name,
        solver: input.solver,
        parameters: input.parameters
      });
    }),
    update: protectedProcedure.input(z2.object({
      id: z2.number(),
      name: z2.string().min(1).max(255).optional(),
      solver: z2.string().optional(),
      parameters: z2.string().optional()
    })).mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      await updatePreset(id, ctx.user.id, data);
      return { success: true };
    }),
    delete: protectedProcedure.input(z2.object({ id: z2.number() })).mutation(async ({ ctx, input }) => {
      await deletePreset(input.id, ctx.user.id);
      return { success: true };
    })
  })
});

// server/_core/context.ts
async function getDemoUser() {
  const demoOpenId = ENV.ownerOpenId || "demo-user-001";
  try {
    const user = await getUserByOpenId(demoOpenId);
    return user ?? null;
  } catch {
    return null;
  }
}
async function createContext(opts) {
  let user = null;
  if (!ENV.oAuthServerUrl) {
    user = await getDemoUser();
  } else {
    try {
      user = await sdk.authenticateRequest(opts.req);
    } catch (error) {
      user = null;
    }
  }
  return {
    req: opts.req,
    res: opts.res,
    user
  };
}

// server/_core/vite.ts
import express from "express";
import fs3 from "fs";
import { nanoid } from "nanoid";
import path3 from "path";
import { createServer as createViteServer } from "vite";

// vite.config.ts
import { jsxLocPlugin } from "@builder.io/vite-plugin-jsx-loc";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import fs2 from "node:fs";
import path2 from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
var __dirname = path2.dirname(fileURLToPath(import.meta.url));
var PROJECT_ROOT = __dirname;
var LOG_DIR = path2.join(PROJECT_ROOT, ".manus-logs");
var MAX_LOG_SIZE_BYTES = 1 * 1024 * 1024;
var TRIM_TARGET_BYTES = Math.floor(MAX_LOG_SIZE_BYTES * 0.6);
function ensureLogDir() {
  if (!fs2.existsSync(LOG_DIR)) {
    fs2.mkdirSync(LOG_DIR, { recursive: true });
  }
}
function trimLogFile(logPath, maxSize) {
  try {
    if (!fs2.existsSync(logPath) || fs2.statSync(logPath).size <= maxSize) {
      return;
    }
    const lines = fs2.readFileSync(logPath, "utf-8").split("\n");
    const keptLines = [];
    let keptBytes = 0;
    const targetSize = TRIM_TARGET_BYTES;
    for (let i = lines.length - 1; i >= 0; i--) {
      const lineBytes = Buffer.byteLength(`${lines[i]}
`, "utf-8");
      if (keptBytes + lineBytes > targetSize) break;
      keptLines.unshift(lines[i]);
      keptBytes += lineBytes;
    }
    fs2.writeFileSync(logPath, keptLines.join("\n"), "utf-8");
  } catch {
  }
}
function writeToLogFile(source, entries) {
  if (entries.length === 0) return;
  ensureLogDir();
  const logPath = path2.join(LOG_DIR, `${source}.log`);
  const lines = entries.map((entry) => {
    const ts = (/* @__PURE__ */ new Date()).toISOString();
    return `[${ts}] ${JSON.stringify(entry)}`;
  });
  fs2.appendFileSync(logPath, `${lines.join("\n")}
`, "utf-8");
  trimLogFile(logPath, MAX_LOG_SIZE_BYTES);
}
function vitePluginManusDebugCollector() {
  return {
    name: "manus-debug-collector",
    transformIndexHtml(html) {
      if (process.env.NODE_ENV === "production") {
        return html;
      }
      return {
        html,
        tags: [
          {
            tag: "script",
            attrs: {
              src: "/__manus__/debug-collector.js",
              defer: true
            },
            injectTo: "head"
          }
        ]
      };
    },
    configureServer(server) {
      server.middlewares.use("/__manus__/logs", (req, res, next) => {
        if (req.method !== "POST") {
          return next();
        }
        const handlePayload = (payload) => {
          if (payload.consoleLogs?.length > 0) {
            writeToLogFile("browserConsole", payload.consoleLogs);
          }
          if (payload.networkRequests?.length > 0) {
            writeToLogFile("networkRequests", payload.networkRequests);
          }
          if (payload.sessionEvents?.length > 0) {
            writeToLogFile("sessionReplay", payload.sessionEvents);
          }
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ success: true }));
        };
        const reqBody = req.body;
        if (reqBody && typeof reqBody === "object") {
          try {
            handlePayload(reqBody);
          } catch (e) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, error: String(e) }));
          }
          return;
        }
        let body = "";
        req.on("data", (chunk) => {
          body += chunk.toString();
        });
        req.on("end", () => {
          try {
            const payload = JSON.parse(body);
            handlePayload(payload);
          } catch (e) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, error: String(e) }));
          }
        });
      });
    }
  };
}
var plugins = [react(), tailwindcss(), jsxLocPlugin(), vitePluginManusDebugCollector()];
var vite_config_default = defineConfig({
  plugins,
  optimizeDeps: {
    exclude: ["cpsat-js"]
  },
  resolve: {
    alias: {
      "@": path2.resolve(import.meta.dirname, "client", "src"),
      "@shared": path2.resolve(import.meta.dirname, "shared"),
      "@assets": path2.resolve(import.meta.dirname, "attached_assets")
    }
  },
  envDir: path2.resolve(import.meta.dirname),
  root: path2.resolve(import.meta.dirname, "client"),
  publicDir: path2.resolve(import.meta.dirname, "client", "public"),
  build: {
    outDir: path2.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    host: true,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true
      }
    },
    allowedHosts: [
      ".manuspre.computer",
      ".manus.computer",
      ".manus-asia.computer",
      ".manuscomputer.ai",
      ".manusvm.computer",
      "localhost",
      "127.0.0.1"
    ],
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/_core/vite.ts
async function setupVite(app, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    server: serverOptions,
    appType: "custom"
  });
  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path3.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );
      let template = await fs3.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app) {
  const distPath = process.env.NODE_ENV === "development" ? path3.resolve(import.meta.dirname, "../..", "dist", "public") : path3.resolve(import.meta.dirname, "public");
  if (!fs3.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app.use(express.static(distPath));
  app.use("*", (_req, res) => {
    res.sendFile(path3.resolve(distPath, "index.html"));
  });
}

// server/_core/index.ts
function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}
async function findAvailablePort(startPort = 3e3) {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}
async function startServer() {
  const app = express2();
  const server = createServer(app);
  app.use(express2.json({ limit: "50mb" }));
  app.use(express2.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  registerOAuthRoutes(app);
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext
    })
  );
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);
  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }
  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}
startServer().catch(console.error);

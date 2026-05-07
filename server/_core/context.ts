import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { sdk } from "./sdk";
import { ENV } from "./env";
import * as db from "../db";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

/**
 * When OAUTH_SERVER_URL is not configured (standalone deployment),
 * automatically use the demo user so all features work without OAuth.
 */
async function getDemoUser(): Promise<User | null> {
  const demoOpenId = ENV.ownerOpenId || "demo-user-001";
  try {
    const user = await db.getUserByOpenId(demoOpenId);
    return user ?? null;
  } catch {
    return null;
  }
}

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  // If OAuth is not configured, use demo user for standalone deployment
  if (!ENV.oAuthServerUrl) {
    user = await getDemoUser();
  } else {
    try {
      user = await sdk.authenticateRequest(opts.req);
    } catch (error) {
      // Authentication is optional for public procedures.
      user = null;
    }
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}

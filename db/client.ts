import "server-only";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { drizzle as drizzleNodePostgres } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

let localPool: Pool | undefined;
let mutationPool: Pool | undefined;

const mutationPoolOptions = {
  max: 4,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 2_000,
  allowExitOnIdle: true,
} as const;

export function hasDatabaseUrl() {
  return Boolean(process.env.DATABASE_URL);
}

function usesLocalPostgres(url: string) {
  return /@(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/)/.test(url);
}

export function getDb() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required for persistent planner data.");
  }

  if (usesLocalPostgres(process.env.DATABASE_URL)) {
    localPool ??= new Pool({ connectionString: process.env.DATABASE_URL });
    return drizzleNodePostgres(localPool, { schema });
  }

  const sql = neon(process.env.DATABASE_URL);
  return drizzle(sql, { schema });
}

/**
 * The Neon HTTP driver is read-compatible but cannot provide interactive
 * PostgreSQL transactions or row locks. Linked accounting mutations must use
 * this node-postgres connection instead.
 */
export function getMutationDb() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required for persistent planner data.");
  }

  mutationPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    ...mutationPoolOptions,
  });
  return drizzleNodePostgres(mutationPool, { schema });
}

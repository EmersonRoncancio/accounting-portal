import "server-only";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { drizzle as drizzleNodePostgres } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

let localPool: Pool | undefined;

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

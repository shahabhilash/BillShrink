import 'server-only';

import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http';

import * as schema from './schema';

export type Database = NeonHttpDatabase<typeof schema>;

let cachedSql: NeonQueryFunction<false, false> | null = null;
let cachedDb: Database | null = null;

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not set');
  }
  return url;
}

export function getSql(): NeonQueryFunction<false, false> {
  if (cachedSql) {
    return cachedSql;
  }
  cachedSql = neon(getDatabaseUrl());
  return cachedSql;
}

export function getDb(): Database {
  if (cachedDb) {
    return cachedDb;
  }
  cachedDb = drizzle(getSql(), { schema });
  return cachedDb;
}

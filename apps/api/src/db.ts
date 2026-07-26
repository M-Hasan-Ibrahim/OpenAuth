import pg from "pg";

import { env } from "./env";

const { Pool } = pg;

export const db = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export async function closeDb(): Promise<void> {
  await db.end();
}

import "./env.js";

import { closeDb, db } from "./db.js";
import { formatError } from "@openauth/shared";

try {
  const result = await db.query<{ now: Date }>("select now()");
  const timestamp = result.rows[0]?.now;

  console.log("Database connection OK.");
  console.log(`PostgreSQL time: ${timestamp?.toISOString() ?? "unknown"}`);
} catch (error) {
  console.error("Database connection failed.");
  console.error(formatError(error));
  process.exitCode = 1;
} finally {
  await closeDb();
}

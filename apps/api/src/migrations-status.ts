import "./env.js";

import { closeDb, db } from "./db.js";
import { formatError } from "@openauth/shared";
import { ensureMigrationsTable, getAppliedMigrationNames, readMigrations } from "./migrations.js";

try {
  const migrations = await readMigrations();
  const client = await db.connect();

  try {
    await ensureMigrationsTable(client);
    const appliedMigrationNames = await getAppliedMigrationNames(client);

    for (const migration of migrations) {
      const status = appliedMigrationNames.has(migration.name) ? "applied" : "pending";
      console.log(`${status.padEnd(8)} ${migration.name}`);
    }
  } finally {
    client.release();
  }
} catch (error) {
  console.error("Could not read migration status.");
  console.error(formatError(error));
  process.exitCode = 1;
} finally {
  await closeDb();
}

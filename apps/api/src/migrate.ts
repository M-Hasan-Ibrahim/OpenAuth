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
    const pendingMigrations = migrations.filter(
      (migration) => !appliedMigrationNames.has(migration.name)
    );

    if (pendingMigrations.length === 0) {
      console.log("No pending migrations.");
      process.exit(0);
    }

    for (const migration of pendingMigrations) {
      console.log(`Applying migration: ${migration.name}`);
      await client.query("begin");

      try {
        await client.query(migration.sql);
        await client.query("insert into schema_migrations (name) values ($1)", [migration.name]);
        await client.query("commit");
        console.log(`Applied migration: ${migration.name}`);
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
  } finally {
    client.release();
  }
} catch (error) {
  console.error("Migration failed.");
  console.error(formatError(error));
  process.exitCode = 1;
} finally {
  await closeDb();
}

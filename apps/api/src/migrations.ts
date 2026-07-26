import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { PoolClient } from "pg";

const migrationsDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../migrations"
);

export type Migration = {
  name: string;
  sql: string;
};

export async function readMigrations(): Promise<Migration[]> {
  const entries = await readdir(migrationsDirectory, { withFileTypes: true });
  const migrationFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
    .map((entry) => entry.name)
    .sort();

  return Promise.all(
    migrationFiles.map(async (name) => ({
      name,
      sql: await readFile(path.join(migrationsDirectory, name), "utf8"),
    }))
  );
}

export async function ensureMigrationsTable(client: PoolClient): Promise<void> {
  await client.query(`
    create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )
  `);
}

export async function getAppliedMigrationNames(client: PoolClient): Promise<Set<string>> {
  const result = await client.query<{ name: string }>(
    "select name from schema_migrations order by name"
  );

  return new Set(result.rows.map((row) => row.name));
}

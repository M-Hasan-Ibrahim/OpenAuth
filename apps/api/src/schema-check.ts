import "./env.js";

import { closeDb, db } from "./db.js";
import { formatError } from "@openauth/shared";

const expectedTables = ["users", "oauth_accounts", "refresh_tokens", "verification_codes"];

try {
  const result = await db.query<{ table_name: string }>(
    `select table_name
     from information_schema.tables
     where table_schema = 'public'
       and table_name = any($1::text[])
     order by table_name`,
    [expectedTables]
  );

  const foundTables = new Set(result.rows.map((row) => row.table_name));
  const missingTables = expectedTables.filter((tableName) => !foundTables.has(tableName));

  if (missingTables.length > 0) {
    console.error(`Schema check failed. Missing tables: ${missingTables.join(", ")}`);
    process.exitCode = 1;
  } else {
    console.log("Schema check OK.");
    console.log(`Found tables: ${expectedTables.join(", ")}`);
  }
} catch (error) {
  console.error("Schema check failed.");
  console.error(formatError(error));
  process.exitCode = 1;
} finally {
  await closeDb();
}

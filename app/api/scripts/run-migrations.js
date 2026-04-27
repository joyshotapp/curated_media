import { readdirSync, readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import pg from "pg";

const { Client } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(__dirname, "../../../");

dotenv.config({ path: path.join(workspaceRoot, ".env.local") });
dotenv.config({ path: path.join(workspaceRoot, ".env") });

const connectionString = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;

if (!connectionString) {
  console.error("Missing DATABASE_URL (or SUPABASE_DB_URL).");
  process.exit(1);
}

const migrationsDir = path.resolve(__dirname, "../../../infra/supabase/migrations");
const migrationFiles = readdirSync(migrationsDir)
  .filter((file) => file.endsWith(".sql"))
  .sort((a, b) => a.localeCompare(b, "en"));

if (!migrationFiles.length) {
  console.log("No migration files found.");
  process.exit(0);
}

const client = new Client({ connectionString });

try {
  await client.connect();

  // Create tracking table if it doesn't exist
  await client.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  const { rows } = await client.query('SELECT filename FROM _migrations');
  const applied = new Set(rows.map(r => r.filename));

  const pending = migrationFiles.filter(f => !applied.has(f));
  if (!pending.length) {
    console.log('All migrations already applied.');
  } else {
    console.log(`Connected. Applying ${pending.length} of ${migrationFiles.length} migration(s)...`);
    for (const file of pending) {
      const sql = readFileSync(path.join(migrationsDir, file), 'utf8');
      console.log(`\n>> ${file}`);
      await client.query(sql);
      await client.query('INSERT INTO _migrations (filename) VALUES ($1)', [file]);
    }
    console.log('\nMigrations completed successfully.');
  }
} catch (error) {
  console.error('\nMigration failed:');
  console.error(error.message || error);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}

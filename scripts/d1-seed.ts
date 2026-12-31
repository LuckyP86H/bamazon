/**
 * Seeds a D1 database from seed/products.sql (idempotent: INSERT OR IGNORE).
 * `cf d1` has no --file flag, so the SQL is passed with --sql:file
 * without going through a shell.
 *
 *   bun scripts/d1-seed.ts --local <database-id>   # local state (.cloudflare/state)
 *   bun scripts/d1-seed.ts --remote <database-id>  # remote database
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const [mode, databaseId] = process.argv.slice(2);
if ((mode !== "--local" && mode !== "--remote") || !databaseId) {
  console.error("usage: bun scripts/d1-seed.ts --local|--remote <database-id>");
  process.exit(1);
}

const root = fileURLToPath(new URL("..", import.meta.url));
const cf = fileURLToPath(new URL("../node_modules/.bin/cf", import.meta.url));

// `cf d1 query` is remote-only; local state goes through `cf d1 raw --local`.
// --sql:file reads the seed file directly (a leading `--` comment in the SQL
// would otherwise be parsed as a flag).
const args =
  mode === "--local"
    ? ["d1", "raw", databaseId, "--local", "--sql:file", "seed/products.sql"]
    : ["d1", "query", databaseId, "--sql:file", "seed/products.sql"];
const result = spawnSync(cf, args, { cwd: root, stdio: "inherit" });
process.exit(result.status ?? 1);

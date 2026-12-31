/**
 * Initialises the separate preview D1 database before a preview deploy:
 * resolves (or creates) `bamazon-preview`, applies migrations, and seeds the
 * catalogue. Preview deployments must never touch the production database,
 * so this refuses to run against the production ID.
 *
 * Pin a specific preview database with BAMAZON_PREVIEW_DB_ID (the same
 * variable cloudflare.config.ts reads for the preview binding).
 *
 *   bun run db:init:preview
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const PROD_DB_ID = "321cbeb1-733d-453c-b686-b1d3d805e729";
const PREVIEW_DB_NAME = "bamazon-preview";
const root = fileURLToPath(new URL("..", import.meta.url));
const cf = fileURLToPath(new URL("../node_modules/.bin/cf", import.meta.url));
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

function run(args: string[], capture = false): string {
  const result = spawnSync(cf, args, {
    cwd: root,
    encoding: "utf8",
    stdio: capture ? "pipe" : "inherit",
  });
  if (result.status !== 0) {
    if (capture) process.stderr.write(result.stderr ?? "");
    console.error(`cf ${args.join(" ")} failed`);
    process.exit(result.status ?? 1);
  }
  return result.stdout ?? "";
}

function resolvePreviewDbId(): string {
  const pinned = process.env.BAMAZON_PREVIEW_DB_ID?.trim();
  if (pinned) return pinned;
  const listed = run(["d1", "list", "--name", PREVIEW_DB_NAME], true).match(UUID)?.[0];
  if (listed) return listed;
  console.log(`Creating preview database ${PREVIEW_DB_NAME}…`);
  const created = run(["d1", "create", "--name", PREVIEW_DB_NAME], true).match(UUID)?.[0];
  if (!created) {
    console.error(
      `Could not determine the ${PREVIEW_DB_NAME} database ID; set BAMAZON_PREVIEW_DB_ID.`,
    );
    process.exit(1);
  }
  return created;
}

const previewDbId = resolvePreviewDbId();
if (previewDbId.toLowerCase() === PROD_DB_ID) {
  console.error("Refusing to initialise preview against the production database.");
  process.exit(1);
}

console.log(`Applying migrations to preview database ${previewDbId}…`);
run(["d1", "migrations", "apply", previewDbId, "--dir", "migrations"]);

const seed = spawnSync(process.execPath, ["scripts/d1-seed.ts", "--remote", previewDbId], {
  cwd: root,
  stdio: "inherit",
});
process.exit(seed.status ?? 1);

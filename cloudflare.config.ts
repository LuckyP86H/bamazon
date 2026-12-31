import { bindings, defineConfig } from "cf/config";

// Production D1 (existing database; migrations are applied by `bun run deploy`).
const PROD_DB_ID = "321cbeb1-733d-453c-b686-b1d3d805e729";
// Preview deployments use a separate database (`bamazon-preview`) so they can
// never read or write production data; scripts/preview-init.ts applies migrations
// and seed to it before a preview deploy. The binding needs the ID: by name alone,
// the deployed preview gets no DB. Update it if the database is recreated, or set
// BAMAZON_PREVIEW_DB_ID to use a different one.
const previewDbId =
  process.env.BAMAZON_PREVIEW_DB_ID?.trim() || "aa560200-e181-45ed-9794-ed3e8be261e4";
if (previewDbId.toLowerCase() === PROD_DB_ID) {
  throw new Error("BAMAZON_PREVIEW_DB_ID must not be the production database ID.");
}

export default defineConfig((ctx) => ({
  worker: {
    name: "bamazon",
    compatibilityDate: "2026-10-19",
    observability: { enabled: true },
    env: {
      DB: ctx.isPreview
        ? bindings.d1({ name: "bamazon-preview", id: previewDbId })
        : bindings.d1({ name: "bamazon", id: PROD_DB_ID }),
    },
  },
}));

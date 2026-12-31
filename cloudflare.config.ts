import { bindings, defineConfig } from "cf/config";

// Production D1 (existing database; migrations are applied by `bun run deploy`).
const PROD_DB_ID = "321cbeb1-733d-453c-b686-b1d3d805e729";
// Preview deployments use a separate database so they can never read or write
// production data. It is provisioned by name (`bamazon-preview`) and initialised
// with migrations + seed by scripts/preview-init.ts before a preview deploy;
// set BAMAZON_PREVIEW_DB_ID to pin a specific database instead.
const previewDbId = process.env.BAMAZON_PREVIEW_DB_ID;

export default defineConfig((ctx) => ({
  worker: {
    name: "bamazon",
    compatibilityDate: "2026-10-19",
    observability: { enabled: true },
    env: {
      DB: ctx.isPreview
        ? bindings.d1({ name: "bamazon-preview", ...(previewDbId ? { id: previewDbId } : {}) })
        : bindings.d1({ name: "bamazon", id: PROD_DB_ID }),
    },
  },
}));

import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import { isPartsCatalog, toPublicCatalog } from "./src/shared/catalog.js";
import { isArchetypeCatalog } from "./src/shared/archetypes.js";

export default defineConfig(({ mode }) => ({
  plugins: mode === "pages" ? [{
    name: "pages-catalogs",
    apply: "build",
    generateBundle() {
      const catalog: unknown = JSON.parse(readFileSync(new URL("./data/parts.json", import.meta.url), "utf8"));
      const archetypes: unknown = JSON.parse(readFileSync(new URL("./data/archetypes.json", import.meta.url), "utf8"));
      if (!isPartsCatalog(catalog)) this.error("Invalid parts catalog for the Pages build");
      if (!isArchetypeCatalog(archetypes)) this.error("Invalid archetype catalog for the Pages build");
      this.emitFile({
        type: "asset",
        fileName: "api/catalog.json",
        source: JSON.stringify(toPublicCatalog(catalog)),
      });
      this.emitFile({
        type: "asset",
        fileName: "api/archetypes.json",
        source: JSON.stringify(archetypes),
      });
    },
  }] : [],
  server: {
    proxy: {
      "/api": "http://localhost:3000",
    },
  },
  preview: {
    proxy: mode === "pages" ? {} : undefined,
  },
  build: {
    outDir: "dist/client",
    emptyOutDir: true,
  },
}));

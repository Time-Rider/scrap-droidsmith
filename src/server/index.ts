import express from "express";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { isPartsCatalog, toPublicCatalog, type PartsCatalog } from "../shared/catalog.js";
import { isArchetypeCatalog } from "../shared/archetypes.js";

const catalogPath = resolve(process.cwd(), "data/parts.json");
const catalogContents = readFileSync(catalogPath, "utf8");
const parsedCatalog: unknown = JSON.parse(catalogContents);

if (!isPartsCatalog(parsedCatalog)) {
  throw new Error(`Invalid parts catalog format in ${catalogPath}`);
}

const catalog: PartsCatalog = parsedCatalog;
const publicCatalog = toPublicCatalog(catalog);
const archetypesPath = resolve(process.cwd(), "data/archetypes.json");
const parsedArchetypes: unknown = JSON.parse(readFileSync(archetypesPath, "utf8"));
if (!isArchetypeCatalog(parsedArchetypes)) {
  throw new Error(`Invalid archetype guide format in ${archetypesPath}`);
}

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.get("/api/catalog", (_request, response) => {
  response.json(publicCatalog);
});

app.get("/api/archetypes", (_request, response) => {
  response.json(parsedArchetypes);
});

app.use(express.static(resolve(process.cwd(), "dist/client")));
app.get("/", (_request, response) => {
  response.sendFile(resolve(process.cwd(), "dist/client/index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Scrap-Droidsmith server listening on http://localhost:${port}`);
  console.log(`Loaded ${catalog.parts.length} parts from ${catalogPath}`);
  console.log(`Loaded ${parsedArchetypes.archetypes.length} archetypes from ${archetypesPath}`);
});

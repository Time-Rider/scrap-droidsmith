import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { filterArchetypes, isArchetypeCatalog } from "../src/shared/archetypes.ts";

const catalog = JSON.parse(readFileSync(new URL("../data/archetypes.json", import.meta.url), "utf8"));

test("archetype guides use independent descriptive suggestions rather than part references", () => {
  assert.ok(isArchetypeCatalog(catalog));
  for (const archetype of catalog.archetypes) {
    assert.ok(archetype.coreSuggestions.every((suggestion) => suggestion.includes(" ")));
    assert.ok(!Object.keys(archetype).some((key) => key.endsWith("PartIds")));
  }
});

test("archetype validation rejects malformed suggestion groups", () => {
  for (const key of ["coreSuggestions", "options", "avoid"]) {
    const invalid = structuredClone(catalog);
    invalid.archetypes[0][key] = [42];
    assert.equal(isArchetypeCatalog(invalid), false, key);
  }
});

test("archetype validation rejects malformed guides and duplicate identifiers", () => {
  for (const field of ["examples", "requirements", "compatibilityNotes"]) {
    const invalid = structuredClone(catalog);
    invalid.archetypes[0][field] = [42];
    assert.equal(isArchetypeCatalog(invalid), false, field);
  }
  const duplicate = structuredClone(catalog);
  duplicate.archetypes.push(duplicate.archetypes[0]);
  assert.equal(isArchetypeCatalog(duplicate), false);
  const empty = structuredClone(catalog);
  empty.archetypes[0].requirements = [];
  assert.equal(isArchetypeCatalog(empty), false);
});

test("archetypes require nonempty, valid filter characteristics", () => {
  for (const characteristics of [undefined, [], [42], [""]]) {
    const invalid = structuredClone(catalog);
    invalid.archetypes[0].characteristics = characteristics;
    assert.equal(isArchetypeCatalog(invalid), false);
  }
});

test("archetypes require nonempty vector glyph paths", () => {
  for (const glyph of [undefined, {}, { paths: [] }, { paths: [42] }, { paths: [""] }]) {
    const invalid = structuredClone(catalog);
    invalid.archetypes[0].glyph = glyph;
    assert.equal(isArchetypeCatalog(invalid), false);
  }
});

test("characteristic filters use explicit tags, including overlapping non-combat roles", () => {
  assert.deepEqual(
    filterArchetypes(catalog.archetypes, "Repair").map((archetype) => archetype.id),
    ["astromech", "labor-pit", "messenger"],
  );
  assert.deepEqual(
    filterArchetypes(catalog.archetypes, "Combat").map((archetype) => archetype.id),
    ["heavy-assault", "fast-skirmisher", "balanced-infantry"],
  );
  assert.deepEqual(
    filterArchetypes(catalog.archetypes, "Power supply").map((archetype) => archetype.id),
    ["power"],
  );
  assert.deepEqual(filterArchetypes(catalog.archetypes, "all"), catalog.archetypes);
  assert.deepEqual(filterArchetypes(catalog.archetypes, "Unknown capability"), []);
});

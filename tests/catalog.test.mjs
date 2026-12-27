import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { isPartsCatalog, toPublicCatalog } from "../src/shared/catalog.ts";

const catalog = JSON.parse(readFileSync(new URL("../data/parts.json", import.meta.url), "utf8"));

test("public catalog hides role hints while preserving physical and custom characteristics", () => {
  const source = structuredClone(catalog);
  source.parts[0].characteristics.customMaterial = "durasteel";
  const snapshot = structuredClone(source);
  const visible = toPublicCatalog(source);
  assert.ok(isPartsCatalog(visible));
  assert.deepEqual(source, snapshot);
  for (const [index, part] of visible.parts.entries()) {
    for (const key of ["compatiblePurposes", "headRequiredFor", "purposeTags"]) {
      assert.equal(Object.hasOwn(part.characteristics, key), false, `${part.id}: ${key}`);
    }
    assert.equal(part.characteristics.massKg, source.parts[index].characteristics.massKg);
  }
  assert.equal(visible.parts[0].characteristics.customMaterial, "durasteel");
});

test("visible compatibility uses neutral part names while preserving capability constraints", () => {
  const visible = toPublicCatalog(catalog);
  const byId = new Map(visible.parts.map((part) => [part.id, part]));
  assert.deepEqual(
    byId.get("dome-head").characteristics.compatibleChassis,
    [byId.get("astromech-barrel").name, byId.get("spherical-shell").name],
  );
  assert.deepEqual(
    byId.get("wheels").characteristics.exclusiveWith,
    [byId.get("caterpillar-treads").name],
  );
  assert.deepEqual(byId.get("heavy-cannon").characteristics.incompatibleWith, ["flight"]);
  const roleNames = /\b(astromech|protocol|battle|security|recon|scout|pit droid|heavy assault)\b/i;
  for (const part of visible.parts) {
    assert.doesNotMatch(part.name, roleNames);
    assert.doesNotMatch(part.description, roleNames);
    assert.doesNotMatch(JSON.stringify(part.characteristics), roleNames);
  }
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { validateAssembly } from "../src/shared/assembly.ts";
import { toPublicCatalog } from "../src/shared/catalog.ts";

const catalog = toPublicCatalog(JSON.parse(
  readFileSync(new URL("../data/parts.json", import.meta.url), "utf8"),
));
const part = (id) => {
  const found = catalog.parts.find((entry) => entry.id === id);
  assert.ok(found, `Missing test part: ${id}`);
  return found;
};
const chassis = part("humanoid-torso");
const head = part("humanoid-head");
const barrel = part("astromech-barrel");

test("a draft needs a chassis even when other parts are present", () => {
  for (const parts of [[], [head], [part("heavy-cannon")]]) {
    const result = validateAssembly(parts);
    assert.equal(result.valid, false);
    assert.deepEqual(result.issues, ["Add one chassis."]);
  }
});

test("multiple chassis are rejected, including repeated copies of one part", () => {
  for (const parts of [[chassis, chassis, head], [chassis, barrel, head]]) {
    const result = validateAssembly(parts);
    assert.equal(result.valid, false);
    assert.match(result.issues.join(" "), /Only one chassis allowed \(2 found\)/);
  }
});

test("every humanoid chassis needs a head regardless of role metadata", () => {
  for (const chassis of catalog.parts.filter(
    (part) => part.category === "Chassis" && part.characteristics.form === "humanoid",
  )) {
    assert.equal(validateAssembly([chassis]).valid, false, chassis.name);
    assert.deepEqual(validateAssembly([chassis, head]), { valid: true, issues: [] });
  }
});

test("non-humanoid chassis can be assembled with or without a head", () => {
  for (const chassis of [barrel, part("spherical-shell"), part("compact-probe-hull")]) {
    assert.deepEqual(validateAssembly([chassis]), { valid: true, issues: [] });
    assert.equal(validateAssembly([chassis, head]).valid, true);
  }
});

test("extra heads are rejected on all body shapes, including identical copies", () => {
  for (const chassis of [barrel, part("spherical-shell"), part("humanoid-torso")]) {
    for (const heads of [[head, head], [head, part("dome-head")]]) {
      const result = validateAssembly([chassis, ...heads]);
      assert.equal(result.valid, false);
      assert.deepEqual(result.issues, ["Only one head / sensor pod allowed (2 found)."]);
    }
  }
});

test("all required-part issues are reported together", () => {
  assert.deepEqual(validateAssembly([chassis, chassis]).issues, [
    "Only one chassis allowed (2 found).",
    "Add one head / sensor pod for the humanoid chassis.",
  ]);
  assert.equal(validateAssembly([chassis, chassis, head, head]).issues.length, 2);
});

test("optional equipment can repeat without triggering unrelated compatibility checks", () => {
  const weapon = part("heavy-cannon");
  assert.deepEqual(validateAssembly([barrel, weapon, weapon]), {
    valid: true,
    issues: [],
  });
});

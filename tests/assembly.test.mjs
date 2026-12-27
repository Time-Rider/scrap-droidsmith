import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { validateAssembly } from "../src/shared/assembly/index.ts";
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
const legs = part("bipedal-legs");

test("a draft needs a chassis even when other parts are present", () => {
  const result = validateAssembly([head, legs]);
  assert.equal(result.valid, false);
  assert.deepEqual(result.issues, ["Add one chassis."]);
});

test("multiple chassis are rejected, including repeated copies of one part", () => {
  for (const parts of [[chassis, chassis, head, legs], [chassis, barrel, head, legs]]) {
    const result = validateAssembly(parts);
    assert.equal(result.valid, false);
    assert.match(result.issues.join(" "), /Only one chassis allowed \(2 found\)/);
  }
});

test("every body shape requires a head", () => {
  for (const chassis of catalog.parts.filter(
    (part) => part.category === "Chassis",
  )) {
    assert.deepEqual(validateAssembly([chassis, legs]), {
      valid: false,
      issues: ["Add one head / sensor pod."],
    }, chassis.name);
    assert.deepEqual(validateAssembly([chassis, head, legs]), { valid: true, issues: [] });
  }
});

test("a chassis and head still need active movement", () => {
  assert.deepEqual(validateAssembly([chassis, head]), {
    valid: false,
    issues: ["Add locomotion or propulsion that enables movement."],
  });
});

test("ground, aerial, aquatic, and zero-gravity movement satisfy the same requirement", () => {
  for (const id of [
    "bipedal-legs", "wheels", "caterpillar-treads", "repulsorlifts",
    "jetpack", "underwater-impeller-pair", "vacuum-maneuvering-pack",
  ]) {
    assert.deepEqual(validateAssembly([chassis, head, part(id)]), {
      valid: true,
      issues: [],
    }, id);
  }
});

test("passive supports and stabilizers cannot substitute for active movement", () => {
  for (const id of [
    "retractable-landing-feet", "stabilizer-fin-array",
    "maneuvering-thruster-pair", "emergency-descent-unit",
  ]) {
    assert.deepEqual(validateAssembly([chassis, head, part(id)]), {
      valid: false,
      issues: ["Add locomotion or propulsion that enables movement."],
    }, id);
  }
});

test("extra heads are rejected on all body shapes, including identical copies", () => {
  for (const chassis of [barrel, part("spherical-shell"), part("humanoid-torso")]) {
    for (const heads of [[head, head], [head, part("dome-head")]]) {
      const result = validateAssembly([chassis, ...heads, legs]);
      assert.equal(result.valid, false);
      assert.deepEqual(result.issues, ["Only one head / sensor pod allowed (2 found)."]);
    }
  }
});

test("all required-part issues are reported together", () => {
  assert.deepEqual(validateAssembly([]).issues, [
    "Add one chassis.",
    "Add one head / sensor pod.",
    "Add locomotion or propulsion that enables movement.",
  ]);
  assert.deepEqual(validateAssembly([chassis, chassis]).issues, [
    "Only one chassis allowed (2 found).",
    "Add one head / sensor pod.",
    "Add locomotion or propulsion that enables movement.",
  ]);
  assert.equal(validateAssembly([chassis, chassis, head, head, legs]).issues.length, 2);
});

test("optional equipment can repeat without triggering unrelated compatibility checks", () => {
  const weapon = part("heavy-cannon");
  assert.deepEqual(validateAssembly([barrel, head, legs, weapon, weapon]), {
    valid: true,
    issues: [],
  });
});

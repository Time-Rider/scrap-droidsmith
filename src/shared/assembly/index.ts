import type { Part } from "../catalog.js";

export interface AssemblyValidation {
  valid: boolean;
  issues: string[];
}

const movementCapabilities = new Set([
  "flight", "hovering", "swimming", "zero-gravity-maneuvering",
]);

export function providesMovement(part: Part): boolean {
  if (part.category !== "Locomotion" && part.category !== "Propulsion") return false;
  const { speed, liftKg, capabilities } = part.characteristics;
  return (
    (typeof speed === "number" && speed > 0) ||
    (typeof liftKg === "number" && liftKg > 0) ||
    (Array.isArray(capabilities) &&
      capabilities.some((capability) => movementCapabilities.has(capability)))
  );
}

export function validateAssembly(parts: readonly Part[]): AssemblyValidation {
  const chassis = parts.filter((part) => part.category === "Chassis");
  const heads = parts.filter((part) => part.category === "Head / Sensor Pod");
  const issues: string[] = [];

  if (chassis.length === 0) {
    issues.push("Add one chassis.");
  } else if (chassis.length > 1) {
    issues.push(`Only one chassis allowed (${chassis.length} found).`);
  }

  if (heads.length > 1) {
    issues.push(`Only one head / sensor pod allowed (${heads.length} found).`);
  } else if (heads.length === 0) {
    issues.push("Add one head / sensor pod.");
  }

  if (!parts.some(providesMovement)) {
    issues.push("Add locomotion or propulsion that enables movement.");
  }

  return { valid: issues.length === 0, issues };
}

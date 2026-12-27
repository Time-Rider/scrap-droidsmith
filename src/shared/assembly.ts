import type { Part } from "./catalog.js";

export interface AssemblyValidation {
  valid: boolean;
  issues: string[];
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
  } else if (heads.length === 0 &&
    chassis.some((part) => part.characteristics.form === "humanoid")) {
    issues.push("Add one head / sensor pod for the humanoid chassis.");
  }

  return { valid: issues.length === 0, issues };
}

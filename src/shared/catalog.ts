export interface Part {
  id: string;
  name: string;
  category: string;
  tier: string;
  description: string;
  glyph: {
    paths: string[];
  };
  characteristics: Record<string, string | number | boolean | string[]>;
}

export interface PartsCatalog {
  version: number;
  parts: Part[];
}

export function toPublicCatalog(catalog: PartsCatalog): PartsCatalog {
  const internalKeys = new Set(["compatiblePurposes", "headRequiredFor", "purposeTags"]);
  const referenceKeys = new Set([
    "compatibleChassis", "compatibleWith", "incompatibleWith", "exclusiveWith",
  ]);
  const names = new Map(catalog.parts.map((part) => [part.id, part.name]));
  return {
    ...catalog,
    parts: catalog.parts.map((part) => ({
      ...part,
      characteristics: Object.fromEntries(
        Object.entries(part.characteristics)
          .filter(([key]) => !internalKeys.has(key))
          .map(([key, value]) => {
            if (!referenceKeys.has(key)) return [key, value];
            return [
              key,
              Array.isArray(value)
                ? value.map((entry) => names.get(entry) ?? entry)
                : typeof value === "string" ? names.get(value) ?? value : value,
            ];
          }),
      ),
    })),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCharacteristic(
  value: unknown,
): value is string | number | boolean | string[] {
  return (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    (Array.isArray(value) && value.every((entry) => typeof entry === "string"))
  );
}

function isPart(value: unknown): value is Part {
  if (!isRecord(value) || !isRecord(value.glyph) || !isRecord(value.characteristics)) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.category === "string" &&
    typeof value.tier === "string" &&
    typeof value.description === "string" &&
    Array.isArray(value.glyph.paths) &&
    value.glyph.paths.every((path) => typeof path === "string") &&
    Object.values(value.characteristics).every(isCharacteristic)
  );
}

export function isPartsCatalog(value: unknown): value is PartsCatalog {
  return (
    isRecord(value) &&
    typeof value.version === "number" &&
    Array.isArray(value.parts) &&
    value.parts.every(isPart)
  );
}

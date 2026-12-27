export interface DroidArchetype {
  id: string;
  name: string;
  role: string;
  description: string;
  examples: string[];
  glyph: { paths: string[] };
  characteristics: string[];
  requirements: string[];
  coreSuggestions: string[];
  options: string[];
  avoid: string[];
  compatibilityNotes: string[];
}

export interface ArchetypeCatalog {
  version: number;
  archetypes: DroidArchetype[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((entry) => typeof entry === "string" && entry.trim().length > 0)
  );
}

function isArchetype(value: unknown): value is DroidArchetype {
  if (!isRecord(value)) return false;

  return (
    ["id", "name", "role", "description"].every(
      (key) => typeof value[key] === "string" && value[key].trim().length > 0,
    ) &&
    isStringList(value.examples) &&
    isRecord(value.glyph) &&
    isStringList(value.glyph.paths) &&
    value.glyph.paths.length > 0 &&
    isStringList(value.characteristics) &&
    value.characteristics.length > 0 &&
    isStringList(value.requirements) &&
    value.requirements.length > 0 &&
    isStringList(value.compatibilityNotes) &&
    isStringList(value.coreSuggestions) &&
    value.coreSuggestions.length > 0 &&
    isStringList(value.options) &&
    isStringList(value.avoid)
  );
}

export function isArchetypeCatalog(
  value: unknown,
): value is ArchetypeCatalog {
  if (
    !isRecord(value) ||
    !Number.isInteger(value.version) ||
    !Array.isArray(value.archetypes) ||
    value.archetypes.length === 0
  ) {
    return false;
  }

  if (!value.archetypes.every(isArchetype)) {
    return false;
  }

  return new Set(value.archetypes.map((archetype) => archetype.id)).size === value.archetypes.length;
}

export function filterArchetypes(
  archetypes: readonly DroidArchetype[],
  characteristic: string,
): DroidArchetype[] {
  return archetypes.filter(
    (archetype) => characteristic === "all" || archetype.characteristics.includes(characteristic),
  );
}

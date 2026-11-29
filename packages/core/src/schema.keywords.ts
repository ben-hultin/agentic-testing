export const TRACE_SCHEMA_KEYWORDS = Object.freeze([
  "$schema",
  "$id",
  "$ref",
  "$defs",
  "title",
  "description",
  "type",
  "const",
  "enum",
  "required",
  "properties",
  "additionalProperties",
  "minLength",
  "minimum",
  "items",
]);

const isObject = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

export const collectUnknownSchemaKeys = (schema: unknown, path = "#"): string[] => {
  if (!isObject(schema)) {
    return [];
  }
  const errors: string[] = [];
  for (const key of Object.keys(schema)) {
    if (!(TRACE_SCHEMA_KEYWORDS as readonly string[]).includes(key)) {
      errors.push(`${path} unknown keyword ${key}`);
    }
  }
  if (isObject(schema.properties)) {
    for (const [name, child] of Object.entries(schema.properties)) {
      errors.push(...collectUnknownSchemaKeys(child, `${path}/properties/${name}`));
    }
  }
  if (isObject(schema.$defs)) {
    for (const [name, child] of Object.entries(schema.$defs)) {
      errors.push(...collectUnknownSchemaKeys(child, `${path}/$defs/${name}`));
    }
  }
  if (isObject(schema.items)) {
    errors.push(...collectUnknownSchemaKeys(schema.items, `${path}/items`));
  }
  return errors;
};

const isObject = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

export const resolveRef = (
  root: Record<string, unknown>,
  ref: string,
): { schema?: Record<string, unknown>; error?: string } => {
  const prefix = "#/$defs/";
  if (!ref.startsWith(prefix)) {
    return { error: `unsupported $ref: ${ref}` };
  }
  const defs = isObject(root.$defs) ? root.$defs : {};
  const resolved = defs[ref.slice(prefix.length)];
  if (!isObject(resolved)) {
    return { error: `unknown $ref: ${ref}` };
  }
  return { schema: resolved };
};

export const typeErrors = (expected: unknown, value: unknown, path: string): string[] => {
  if (expected === "object") {
    return isObject(value) ? [] : [`${path} must be an object`];
  }
  if (expected === "array") {
    return Array.isArray(value) ? [] : [`${path} must be an array`];
  }
  if (expected === "string") {
    return typeof value === "string" ? [] : [`${path} must be a string`];
  }
  if (expected === "number") {
    return typeof value === "number" && Number.isFinite(value) ? [] : [`${path} must be a number`];
  }
  if (expected === "boolean") {
    return typeof value === "boolean" ? [] : [`${path} must be a boolean`];
  }
  return [];
};

const constEnumErrors = (schema: Record<string, unknown>, value: unknown, path: string): string[] => {
  if ("const" in schema && schema.const !== value) {
    return [`${path} must equal ${JSON.stringify(schema.const)}`];
  }
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
    return [`${path} must be one of ${schema.enum.map((item) => JSON.stringify(item)).join(", ")}`];
  }
  return [];
};

const propertyErrors = (
  root: Record<string, unknown>,
  schema: Record<string, unknown>,
  value: Record<string, unknown>,
  path: string,
): string[] => {
  const errors: string[] = [];
  const required = Array.isArray(schema.required) ? schema.required : [];
  for (const key of required) {
    if (typeof key === "string" && !(key in value)) {
      errors.push(`${path} missing required property ${key}`);
    }
  }
  const properties = isObject(schema.properties) ? schema.properties : {};
  if (schema.additionalProperties === false) {
    for (const key of Object.keys(value)) {
      if (!(key in properties)) {
        errors.push(`${path} has unknown property ${key}`);
      }
    }
  }
  for (const [key, child] of Object.entries(properties)) {
    if (key in value && isObject(child)) {
      errors.push(...validateNode(root, child, value[key], `${path}/${key}`));
    }
  }
  return errors;
};

export const validateNode = (
  root: Record<string, unknown>,
  schema: Record<string, unknown>,
  value: unknown,
  path: string,
): string[] => {
  if (typeof schema.$ref === "string") {
    const resolved = resolveRef(root, schema.$ref);
    if (resolved.error !== undefined || resolved.schema === undefined) {
      return [`${path} ${resolved.error ?? "invalid $ref"}`];
    }
    return validateNode(root, resolved.schema, value, path);
  }
  const errors = [
    ...typeErrors(schema.type, value, path),
    ...constEnumErrors(schema, value, path),
  ];
  if (typeof schema.minLength === "number" && typeof value === "string" && value.length < schema.minLength) {
    errors.push(`${path} is shorter than ${String(schema.minLength)}`);
  }
  if (typeof schema.minimum === "number" && typeof value === "number" && value < schema.minimum) {
    errors.push(`${path} is less than ${String(schema.minimum)}`);
  }
  if (isObject(value)) {
    errors.push(...propertyErrors(root, schema, value, path));
  }
  if (Array.isArray(value) && isObject(schema.items)) {
    value.forEach((item, index) => {
      errors.push(...validateNode(root, schema.items as Record<string, unknown>, item, `${path}/${String(index)}`));
    });
  }
  return errors;
};

export const validateAgainstSchema = (schema: Record<string, unknown>, value: unknown): string[] => {
  return validateNode(schema, schema, value, "#");
};

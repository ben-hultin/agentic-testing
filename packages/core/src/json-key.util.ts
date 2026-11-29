export const canonicalize = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize((value as Record<string, unknown>)[key])]),
    );
  }
  return value;
};

export const stableJsonKey = (value: unknown): string => {
  const encoded = JSON.stringify(canonicalize(value));
  return typeof encoded === "string" ? encoded : "null";
};

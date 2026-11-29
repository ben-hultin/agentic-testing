export const parseToolArgs = (value: string | undefined): Record<string, unknown> => {
  if (value === undefined || value.trim() === "") {
    return {};
  }
  const parsed: unknown = JSON.parse(value);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new SyntaxError("tool arguments must be a JSON object");
  }
  return parsed as Record<string, unknown>;
};

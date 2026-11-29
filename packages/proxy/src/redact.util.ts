const SECRET_HEADER_NAMES = new Set(["authorization", "x-api-key"]);

export const isSecretHeaderName = (name: string): boolean => {
  return SECRET_HEADER_NAMES.has(name.toLowerCase());
};

export const redactSecretHeaders = (headers: Record<string, string>): Record<string, string> => {
  const redacted: Record<string, string> = {};
  for (const [name, value] of Object.entries(headers)) {
    redacted[name] = isSecretHeaderName(name) ? "[REDACTED]" : value;
  }
  return redacted;
};

const SECRET_BODY_KEYS = new Set(["authorization", "x_api_key", "api_key", "apikey"]);

export const isSecretBodyKey = (key: string): boolean => {
  return SECRET_BODY_KEYS.has(key.toLowerCase().replace(/-/g, "_"));
};

export const redactJsonSecrets = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((item) => redactJsonSecrets(item));
  }
  if (typeof value !== "object" || value === null) {
    return value;
  }
  const redacted: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value)) {
    redacted[key] = isSecretBodyKey(key) ? "[REDACTED]" : redactJsonSecrets(nested);
  }
  return redacted;
};

export const redactTextSecrets = (text: string): string => {
  return text.replace(/Bearer\s+\S+/gi, "Bearer [REDACTED]").replace(/\bsk-[A-Za-z0-9_-]+\b/g, "[REDACTED]");
};

export const cloneJsonValue = (value: unknown): unknown => {
  try {
    return redactJsonSecrets(JSON.parse(JSON.stringify(value)) as unknown);
  } catch {
    return {};
  }
};

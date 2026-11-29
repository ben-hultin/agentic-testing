import { InvalidTraceError } from "./trace";
import { TRACE_JSON_SCHEMA } from "./schema.const";
import { validateAgainstSchema } from "./schema.util";
import { isTrace } from "./trace.util";

export { TRACE_JSON_SCHEMA } from "./schema.const";

export const validateTraceSchema = (value: unknown): string[] => {
  const errors = validateAgainstSchema(TRACE_JSON_SCHEMA as Record<string, unknown>, value);
  if (errors.length > 0) {
    return errors;
  }
  if (!isTrace(value)) {
    return ["trace events must have unique ids and JSON payloads"];
  }
  return [];
};

export const assertTraceMatchesSchema = (value: unknown): void => {
  const errors = validateTraceSchema(value);
  if (errors.length > 0) {
    throw new InvalidTraceError(`trace does not match schema: ${errors[0] ?? "invalid"}`);
  }
};

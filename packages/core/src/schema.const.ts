import { deepFreeze } from "./trace.util";

const TRACE_JSON_SCHEMA_VALUE = {
  $schema: "https://ae2e.dev/schema/trace-subset",
  $id: "https://unpkg.com/@ae2e/core/schema/trace.schema.json",
  title: "Ae2eTrace",
  description: "Ae2e trace document. Unique event ids are enforced together with isTrace().",
  type: "object",
  additionalProperties: false,
  required: ["version", "sessionId", "events"],
  properties: {
    version: { const: 1 },
    sessionId: { type: "string", minLength: 1 },
    events: {
      type: "array",
      items: { $ref: "#/$defs/event" },
    },
  },
  $defs: {
    event: {
      type: "object",
      additionalProperties: false,
      required: ["id", "type", "timestampMs", "payload"],
      properties: {
        id: { type: "string", minLength: 1 },
        type: {
          enum: [
            "session.start",
            "model.request",
            "model.response",
            "tool.request",
            "tool.result",
            "fault",
          ],
        },
        timestampMs: { type: "number", minimum: 0 },
        payload: { type: "object" },
      },
    },
  },
} as const;

export type TraceJsonSchema = typeof TRACE_JSON_SCHEMA_VALUE;

export const TRACE_JSON_SCHEMA: TraceJsonSchema = deepFreeze(TRACE_JSON_SCHEMA_VALUE);

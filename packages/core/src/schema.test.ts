import { readFileSync } from "node:fs";
import path from "node:path";
import {
  appendTraceEvent,
  assertTraceMatchesSchema,
  createTrace,
  InvalidTraceError,
  TRACE_JSON_SCHEMA,
  validateTraceSchema,
} from "@ae2e/core";
import { collectUnknownSchemaKeys } from "./schema.keywords";

describe("trace JSON Schema", () => {
  it("matches the published schema file and accepts a real trace", () => {
    const file = JSON.parse(
      readFileSync(path.join(__dirname, "..", "schema", "trace.schema.json"), "utf8"),
    ) as Record<string, unknown>;
    expect(file).toEqual(JSON.parse(JSON.stringify(TRACE_JSON_SCHEMA)));
    expect(collectUnknownSchemaKeys(TRACE_JSON_SCHEMA)).toEqual([]);
    const trace = appendTraceEvent(createTrace("sess"), {
      type: "model.request",
      timestampMs: 1,
      payload: { body: { messages: [{ role: "user", content: "hi" }] } },
    });
    expect(validateTraceSchema(trace)).toEqual([]);
    expect(() => assertTraceMatchesSchema(trace)).not.toThrow();
  });

  it("rejects extra properties, empty ids, and unknown event types", () => {
    expect(validateTraceSchema({ version: 1, sessionId: "s", events: [], extra: true })).not.toEqual([]);
    expect(
      validateTraceSchema({
        version: 1,
        sessionId: "s",
        events: [{ id: "", type: "fault", timestampMs: 0, payload: {} }],
      }),
    ).not.toEqual([]);
    expect(
      validateTraceSchema({
        version: 1,
        sessionId: "s",
        events: [{ id: "evt_1", type: "nope", timestampMs: 0, payload: {} }],
      }),
    ).not.toEqual([]);
    expect(() => assertTraceMatchesSchema({ version: 2 })).toThrow(InvalidTraceError);
    expect(() =>
      assertTraceMatchesSchema({
        version: 1,
        sessionId: "s",
        events: [
          { id: "dup", type: "fault", timestampMs: 0, payload: {} },
          { id: "dup", type: "fault", timestampMs: 1, payload: {} },
        ],
      }),
    ).toThrow(InvalidTraceError);
  });
});

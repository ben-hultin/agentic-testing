import {
  appendTraceEvent,
  createTrace,
  findLoopFault,
  findToolLoop,
  formatLoopDetected,
  isLoopDetectedError,
  LoopDetectedError,
} from "@ae2e/core";

const withLookup = (times: number) => {
  let trace = createTrace("loop-1");
  for (let index = 0; index < times; index += 1) {
    trace = appendTraceEvent(trace, {
      type: "tool.request",
      timestampMs: index + 1,
      payload: { name: "lookup_user", args: { id: "1" } },
    });
  }
  return trace;
};

describe("findToolLoop", () => {
  it("reports the same tool and args past the threshold", () => {
    expect(findToolLoop(withLookup(4), 3)).toEqual({ name: "lookup_user", args: { id: "1" }, count: 4 });
    expect(findToolLoop(withLookup(1), 3)).toBeUndefined();
    expect(findToolLoop(withLookup(1), 0)).toEqual({ name: "lookup_user", args: { id: "1" }, count: 1 });
  });

  it("counts each tool and argument pair independently", () => {
    let trace = withLookup(4);
    trace = appendTraceEvent(trace, {
      type: "tool.request",
      timestampMs: 9,
      payload: { name: "lookup_user", args: { id: "2" } },
    });
    expect(findToolLoop(trace, 3)).toEqual({ name: "lookup_user", args: { id: "1" }, count: 4 });
    let ordered = createTrace("key-order");
    ordered = appendTraceEvent(ordered, {
      type: "tool.request",
      timestampMs: 1,
      payload: { name: "refund", args: { a: 1, b: 2 } },
    });
    ordered = appendTraceEvent(ordered, {
      type: "tool.request",
      timestampMs: 2,
      payload: { name: "refund", args: { b: 2, a: 1 } },
    });
    expect(findToolLoop(ordered, 1)).toEqual({ name: "refund", args: { a: 1, b: 2 }, count: 2 });
  });

  it("does not double-count a reserved request that later executed", () => {
    let trace = withLookup(2);
    trace = appendTraceEvent(trace, {
      type: "tool.result",
      timestampMs: 10,
      payload: { name: "lookup_user", args: { id: "1" } },
    });
    trace = appendTraceEvent(trace, {
      type: "tool.result",
      timestampMs: 11,
      payload: { name: "lookup_user", args: { id: "1" } },
    });
    expect(findToolLoop(trace, 1)).toEqual({ name: "lookup_user", args: { id: "1" }, count: 2 });
    expect(findToolLoop(trace, 2)).toBeUndefined();
  });

  it("exposes a catchable LoopDetectedError", () => {
    const fromFault = new LoopDetectedError("loop", { tool: undefined, count: undefined });
    expect(fromFault.tool).toBeUndefined();
    expect(isLoopDetectedError(new LoopDetectedError("loop"))).toBe(true);
    expect(isLoopDetectedError(new Error("loop"))).toBe(false);
    expect(formatLoopDetected("lookup_user", 4)).toBe(
      "LoopDetected: lookup_user repeated 4 times with the same arguments",
    );
  });

  it("reports a recorded loop fault as a tool loop hit", () => {
    let trace = withLookup(3);
    trace = appendTraceEvent(trace, {
      type: "fault",
      timestampMs: 20,
      payload: { kind: "loop", name: "LoopDetected", message: formatLoopDetected("lookup_user", 4), tool: "lookup_user", count: 4 },
    });
    expect(findLoopFault(trace)).toEqual({
      message: formatLoopDetected("lookup_user", 4),
      tool: "lookup_user",
      count: 4,
    });
    expect(findToolLoop(trace, 3)).toEqual({ name: "lookup_user", args: {}, count: 4 });
  });
});

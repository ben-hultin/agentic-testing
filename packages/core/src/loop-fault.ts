import type { Trace, TraceEvent } from "./trace.types";

export type LoopFault = {
  readonly message: string;
  readonly tool: string | undefined;
  readonly count: number | undefined;
};

const isLoopFaultEvent = (event: TraceEvent): boolean => {
  return event.type === "fault" && (event.payload.kind === "loop" || event.payload.name === "LoopDetected");
};

export const findLoopFault = (trace: Trace): LoopFault | undefined => {
  for (let index = trace.events.length - 1; index >= 0; index -= 1) {
    const event = trace.events[index];
    if (event === undefined || !isLoopFaultEvent(event)) {
      continue;
    }
    const message = event.payload.message;
    if (typeof message !== "string") {
      continue;
    }
    const tool = event.payload.tool;
    const count = event.payload.count;
    return {
      message,
      tool: typeof tool === "string" ? tool : undefined,
      count: typeof count === "number" ? count : undefined,
    };
  }
  return undefined;
};

import { asRecord, asRecordArray, parseJsonUnknown } from "./json.util";
import { assembleSseToolSlots } from "./tool-calls.sse.util";

export type RequestedToolCall = {
  readonly name: string;
  readonly args: Record<string, unknown>;
  readonly idempotencyKey?: string;
};

const parseArgs = (value: unknown): Record<string, unknown> => {
  if (typeof value === "string") {
    const parsed = parseJsonUnknown(value);
    return asRecord(parsed) ?? {};
  }
  return asRecord(value) ?? {};
};

const withKey = (name: string, args: Record<string, unknown>, key: unknown): RequestedToolCall => {
  const idempotencyKey = typeof key === "string" && key.trim() !== "" ? key : undefined;
  return idempotencyKey === undefined ? { name, args } : { name, args, idempotencyKey };
};

const fromOpenAiFunction = (call: Record<string, unknown>): RequestedToolCall | undefined => {
  const fn = asRecord(call.function);
  if (typeof fn?.name !== "string" || fn.name.trim() === "") {
    return undefined;
  }
  return withKey(fn.name, parseArgs(fn.arguments), call.idempotency_key ?? argsKey(parseArgs(fn.arguments)));
};

const argsKey = (args: Record<string, unknown>): unknown => {
  return args.idempotencyKey;
};

const fromResponsesCall = (item: Record<string, unknown>): RequestedToolCall | undefined => {
  if (item.type !== "function_call" && item.type !== "tool_call") {
    return undefined;
  }
  if (typeof item.name !== "string" || item.name.trim() === "") {
    return undefined;
  }
  const args = parseArgs(item.arguments ?? item.input);
  return withKey(item.name, args, item.idempotency_key ?? argsKey(args));
};

const fromAnthropic = (block: Record<string, unknown>): RequestedToolCall | undefined => {
  if (block.type !== "tool_use" || typeof block.name !== "string" || block.name.trim() === "") {
    return undefined;
  }
  const args = asRecord(block.input) ?? {};
  return withKey(block.name, args, argsKey(args));
};

export const readRequestedTools = (body: Record<string, unknown>): RequestedToolCall[] => {
  const fromChoices = asRecordArray(body.choices).flatMap((choice) => {
    const message = asRecord(choice.message) ?? asRecord(choice.delta) ?? {};
    return asRecordArray(message.tool_calls).flatMap((call) => {
      const parsed = fromOpenAiFunction(call);
      return parsed === undefined ? [] : [parsed];
    });
  });
  const nested = asRecord(body.response);
  const fromOutput = asRecordArray(body.output).concat(asRecordArray(nested?.output)).flatMap((item) => {
    const parsed = fromResponsesCall(item);
    return parsed === undefined ? [] : [parsed];
  });
  const fromContent = asRecordArray(body.content).flatMap((block) => {
    const parsed = fromAnthropic(block);
    return parsed === undefined ? [] : [parsed];
  });
  return [...fromChoices, ...fromOutput, ...fromContent];
};

export const readRequestedToolsFromSse = (text: string): RequestedToolCall[] => {
  return assembleSseToolSlots(text).map((slot) => {
    const args = parseArgs(slot.argsText);
    return withKey(slot.name, args, slot.idempotencyKey ?? argsKey(args));
  });
};

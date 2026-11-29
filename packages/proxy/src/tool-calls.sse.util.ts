import { asRecord, asRecordArray, parseJsonUnknown } from "./json.util";

export type AssembledToolSlot = {
  readonly name: string;
  readonly argsText: string;
  readonly idempotencyKey?: string;
};

type Slot = {
  name?: string;
  argsText: string;
  idempotencyKey?: string;
};

type AssembleState = {
  pending: Map<string, Slot>;
  openAiIndex: Map<number, string>;
  anthropicIndex: Map<number, string>;
};

type SlotPatch = {
  readonly name?: unknown;
  readonly args?: unknown;
  readonly idempotencyKey?: unknown;
  readonly replaceArgs?: boolean;
};

const argumentText = (value: unknown): string => {
  if (typeof value === "string") {
    return value;
  }
  return value === undefined ? "" : JSON.stringify(value);
};

const resolveIndexedKey = (
  indexMap: Map<number, string>,
  prefix: string,
  index: number,
  id: unknown,
): string => {
  if (typeof id === "string" && id.trim() !== "") {
    const key = `${prefix}:${id}`;
    indexMap.set(index, key);
    return key;
  }
  return indexMap.get(index) ?? `${prefix}:${String(index)}`;
};

const mergeSlot = (pending: Map<string, Slot>, key: string, patch: SlotPatch): void => {
  const current = pending.get(key) ?? { argsText: "" };
  const nextName = typeof patch.name === "string" && patch.name.trim() !== "" ? patch.name : current.name;
  const nextKey =
    typeof patch.idempotencyKey === "string" && patch.idempotencyKey.trim() !== ""
      ? patch.idempotencyKey
      : current.idempotencyKey;
  const extra = argumentText(patch.args);
  const argsText = patch.replaceArgs === true && extra !== "" ? extra : `${current.argsText}${extra}`;
  pending.set(key, {
    argsText,
    ...(nextName === undefined ? {} : { name: nextName }),
    ...(nextKey === undefined ? {} : { idempotencyKey: nextKey }),
  });
};

const ingestOpenAi = (state: AssembleState, body: Record<string, unknown>): void => {
  for (const choice of asRecordArray(body.choices)) {
    const message = asRecord(choice.message);
    const container = message ?? asRecord(choice.delta) ?? {};
    for (const [index, call] of asRecordArray(container.tool_calls).entries()) {
      const fn = asRecord(call.function) ?? {};
      const callIndex = typeof call.index === "number" ? call.index : index;
      const key = resolveIndexedKey(state.openAiIndex, "openai", callIndex, call.id);
      mergeSlot(state.pending, key, {
        name: fn.name,
        args: fn.arguments,
        idempotencyKey: call.idempotency_key,
        replaceArgs: message !== undefined,
      });
    }
  }
};

const ingestAnthropicContent = (state: AssembleState, body: Record<string, unknown>): void => {
  for (const [index, block] of asRecordArray(body.content).entries()) {
    if (block.type !== "tool_use") {
      continue;
    }
    const input = asRecord(block.input) ?? {};
    mergeSlot(state.pending, resolveIndexedKey(state.anthropicIndex, "anthropic", index, block.id), {
      name: block.name,
      args: Object.keys(input).length === 0 ? "" : JSON.stringify(input),
      idempotencyKey: input.idempotencyKey,
      replaceArgs: true,
    });
  }
};

const ingestAnthropicStream = (state: AssembleState, body: Record<string, unknown>): void => {
  const index = typeof body.index === "number" ? body.index : 0;
  const block = asRecord(body.content_block);
  if (body.type === "content_block_start" && block?.type === "tool_use") {
    mergeSlot(state.pending, resolveIndexedKey(state.anthropicIndex, "anthropic", index, block.id), {
      name: block.name,
    });
    return;
  }
  const delta = asRecord(body.delta);
  if (body.type === "content_block_delta" && delta?.type === "input_json_delta") {
    mergeSlot(state.pending, resolveIndexedKey(state.anthropicIndex, "anthropic", index, undefined), {
      args: typeof delta.partial_json === "string" ? delta.partial_json : "",
    });
  }
};

const ingestResponseItem = (
  pending: Map<string, Slot>,
  item: Record<string, unknown>,
  replaceArgs: boolean,
): void => {
  if (item.type !== "function_call" && item.type !== "tool_call") {
    return;
  }
  const id = typeof item.id === "string" ? item.id : typeof item.call_id === "string" ? item.call_id : item.name;
  mergeSlot(pending, `responses:${String(id ?? "0")}`, {
    name: item.name,
    args: item.arguments ?? item.input,
    idempotencyKey: item.idempotency_key,
    replaceArgs,
  });
};

const ingestResponses = (pending: Map<string, Slot>, body: Record<string, unknown>): void => {
  const nested = asRecord(body.response);
  for (const item of asRecordArray(body.output).concat(asRecordArray(nested?.output))) {
    ingestResponseItem(pending, item, true);
  }
  const item = asRecord(body.item);
  if (item !== undefined) {
    ingestResponseItem(pending, item, body.type === "response.output_item.done");
  }
  const itemId = typeof body.item_id === "string" ? body.item_id : undefined;
  if (itemId === undefined) {
    return;
  }
  if (typeof body.delta === "string") {
    mergeSlot(pending, `responses:${itemId}`, { args: body.delta });
  }
  if (body.type === "response.function_call_arguments.done") {
    mergeSlot(pending, `responses:${itemId}`, { args: body.arguments, replaceArgs: true });
  }
};

const readSseRecords = (text: string): Record<string, unknown>[] => {
  const records: Record<string, unknown>[] = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) {
      continue;
    }
    const data = trimmed.slice("data:".length).trim();
    if (data === "" || data === "[DONE]") {
      continue;
    }
    const record = asRecord(parseJsonUnknown(data));
    if (record !== undefined) {
      records.push(record);
    }
  }
  return records;
};

const slotsWithNames = (pending: Map<string, Slot>): AssembledToolSlot[] => {
  const tools: AssembledToolSlot[] = [];
  for (const slot of pending.values()) {
    if (slot.name === undefined || slot.name.trim() === "") {
      continue;
    }
    tools.push(
      slot.idempotencyKey === undefined
        ? { name: slot.name, argsText: slot.argsText }
        : { name: slot.name, argsText: slot.argsText, idempotencyKey: slot.idempotencyKey },
    );
  }
  return tools;
};

export const assembleSseToolSlots = (text: string): AssembledToolSlot[] => {
  const state: AssembleState = {
    pending: new Map<string, Slot>(),
    openAiIndex: new Map<number, string>(),
    anthropicIndex: new Map<number, string>(),
  };
  for (const record of readSseRecords(text)) {
    ingestOpenAi(state, record);
    ingestAnthropicContent(state, record);
    ingestAnthropicStream(state, record);
    ingestResponses(state.pending, record);
  }
  return slotsWithNames(state.pending);
};

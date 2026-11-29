import { ProviderResponseError } from "../src/ports";
import type { ProviderName, SampleToolCall } from "../src/ports";
import { parseToolArgs } from "./json-args.util";

export type ToolSlot = {
  name?: string;
  args: string;
};

export const mergeToolSlot = (
  slots: Map<number, ToolSlot>,
  index: number,
  name: string | undefined,
  extraArgs: string | undefined,
): void => {
  const current = slots.get(index) ?? { args: "" };
  const nextName = name !== undefined && name.trim() !== "" ? name : current.name;
  slots.set(index, {
    args: `${current.args}${extraArgs ?? ""}`,
    ...(nextName === undefined ? {} : { name: nextName }),
  });
};

export const slotsToCalls = (slots: Map<number, ToolSlot>, provider: ProviderName): SampleToolCall[] => {
  return [...slots.values()].flatMap((slot) => {
    if (slot.name === undefined || slot.name.trim() === "") {
      return [];
    }
    try {
      return [{ name: slot.name, args: parseToolArgs(slot.args === "" ? "{}" : slot.args) }];
    } catch {
      throw new ProviderResponseError(provider, "malformed tool arguments");
    }
  });
};

const asRecord = (value: unknown): Record<string, unknown> | undefined => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }
  return value as Record<string, unknown>;
};

const asFiniteNumber = (value: unknown): number | undefined => {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
};

export type TokenCounts = { inputTokens: number; outputTokens: number; totalTokens: number };

export const readTokenCounts = (body: Record<string, unknown>): TokenCounts => {
  const usage = asRecord(body.usage) ?? {};
  const inputTokens = asFiniteNumber(usage.prompt_tokens) ?? asFiniteNumber(usage.input_tokens) ?? 0;
  const outputTokens =
    asFiniteNumber(usage.completion_tokens) ?? asFiniteNumber(usage.output_tokens) ?? 0;
  const totalTokens = asFiniteNumber(usage.total_tokens) ?? inputTokens + outputTokens;
  return { inputTokens, outputTokens, totalTokens };
};

const parseDataLine = (line: string): Record<string, unknown> | undefined => {
  const trimmed = line.trim();
  if (!trimmed.startsWith("data:")) {
    return undefined;
  }
  const data = trimmed.slice("data:".length).trim();
  if (data === "" || data === "[DONE]") {
    return undefined;
  }
  try {
    return asRecord(JSON.parse(data) as unknown);
  } catch {
    return undefined;
  }
};

export const readTokenCountsFromSse = (text: string): TokenCounts => {
  let best = readTokenCounts({});
  for (const line of text.split("\n")) {
    const record = parseDataLine(line);
    if (record === undefined) {
      continue;
    }
    const nested = asRecord(record.message) ?? asRecord(record.response) ?? {};
    const candidate = [readTokenCounts(record), readTokenCounts(nested)].reduce((left, right) =>
      right.totalTokens > left.totalTokens ? right : left,
    );
    if (candidate.totalTokens > best.totalTokens) {
      best = candidate;
    }
  }
  return best;
};

const firstArrayRecord = (value: unknown): Record<string, unknown> | undefined => {
  return Array.isArray(value) ? asRecord(value[0]) : undefined;
};

export const readAssistantText = (body: Record<string, unknown>): string => {
  const choice = firstArrayRecord(body.choices);
  const message = asRecord(choice?.message);
  if (typeof message?.content === "string") {
    return message.content;
  }
  const output = firstArrayRecord(body.output);
  const outputContent = firstArrayRecord(output?.content);
  if (typeof outputContent?.text === "string") {
    return outputContent.text;
  }
  const content = firstArrayRecord(body.content);
  if (typeof content?.text === "string") {
    return content.text;
  }
  return "";
};

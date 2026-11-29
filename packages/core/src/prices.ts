export type ModelPrice = {
  readonly inputUsdPer1M: number;
  readonly outputUsdPer1M: number;
};

export const FALLBACK_MODEL_PRICE: ModelPrice = Object.freeze({
  inputUsdPer1M: 1,
  outputUsdPer1M: 5,
});

export const DEFAULT_MODEL_PRICES: Readonly<Record<string, ModelPrice>> = Object.freeze({
  "gpt-4o-mini": Object.freeze({ inputUsdPer1M: 0.15, outputUsdPer1M: 0.6 }),
  "gpt-4o": Object.freeze({ inputUsdPer1M: 2.5, outputUsdPer1M: 10 }),
  "gpt-4.1": Object.freeze({ inputUsdPer1M: 2, outputUsdPer1M: 8 }),
  "claude-3-5-haiku": Object.freeze({ inputUsdPer1M: 0.8, outputUsdPer1M: 4 }),
  "claude-3-5-sonnet": Object.freeze({ inputUsdPer1M: 3, outputUsdPer1M: 15 }),
  "claude-sonnet-4": Object.freeze({ inputUsdPer1M: 3, outputUsdPer1M: 15 }),
});

export const lookupModelPrice = (
  model: string,
  prices: Readonly<Record<string, ModelPrice>>,
): ModelPrice => {
  const exact = prices[model];
  if (exact !== undefined) {
    return exact;
  }
  const prefixes = Object.keys(prices).filter((key) => model.startsWith(key));
  const prefix = prefixes.reduce<string | undefined>((best, key) => {
    return best === undefined || key.length > best.length ? key : best;
  }, undefined);
  const matched = prefix === undefined ? undefined : prices[prefix];
  return matched ?? FALLBACK_MODEL_PRICE;
};

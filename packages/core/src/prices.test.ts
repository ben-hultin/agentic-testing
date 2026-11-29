import { DEFAULT_MODEL_PRICES, FALLBACK_MODEL_PRICE, lookupModelPrice } from "@ae2e/core";

describe("lookupModelPrice", () => {
  it("prefers the longest matching prefix over insertion order", () => {
    const prices = {
      ...DEFAULT_MODEL_PRICES,
      "gpt-4o-mini-prod": { inputUsdPer1M: 9, outputUsdPer1M: 11 },
    };
    expect(lookupModelPrice("gpt-4o-mini-prod-east", prices)).toEqual({
      inputUsdPer1M: 9,
      outputUsdPer1M: 11,
    });
    expect(lookupModelPrice("gpt-4o-mini", prices)).toEqual(DEFAULT_MODEL_PRICES["gpt-4o-mini"]);
    expect(lookupModelPrice("mystery-7b", prices)).toEqual(FALLBACK_MODEL_PRICE);
  });
});

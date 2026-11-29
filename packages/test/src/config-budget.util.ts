import { DEFAULT_MODEL_PRICES, type ModelPrice } from "@ae2e/core";
import { InvalidAe2eConfigError } from "./errors";

const isPrice = (value: unknown): value is ModelPrice => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const price = value as Partial<ModelPrice>;
  return (
    typeof price.inputUsdPer1M === "number" &&
    Number.isFinite(price.inputUsdPer1M) &&
    price.inputUsdPer1M >= 0 &&
    typeof price.outputUsdPer1M === "number" &&
    Number.isFinite(price.outputUsdPer1M) &&
    price.outputUsdPer1M >= 0
  );
};

export const readPrices = (value: unknown): Readonly<Record<string, ModelPrice>> => {
  if (value === undefined) {
    return DEFAULT_MODEL_PRICES;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new InvalidAe2eConfigError("prices must be a model-to-USD map");
  }
  const entries = Object.entries(value);
  if (entries.some(([name, price]) => name.trim() === "" || !isPrice(price))) {
    throw new InvalidAe2eConfigError("each price needs inputUsdPer1M and outputUsdPer1M");
  }
  return { ...DEFAULT_MODEL_PRICES, ...(value as Record<string, ModelPrice>) };
};

export const readPositiveInt = (value: unknown, fallback: number, label: string): number => {
  if (value === undefined) {
    return fallback;
  }
  if (!Number.isInteger(value) || (value as number) < 1) {
    throw new InvalidAe2eConfigError(`${label} must be a positive integer`);
  }
  return value as number;
};

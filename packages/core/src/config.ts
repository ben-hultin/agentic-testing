import { isValidSeed } from "./seed.util";

const INVALID_CONFIG_BRAND = "InvalidConfigError";

export class InvalidConfigError extends Error {
  public override readonly name = INVALID_CONFIG_BRAND;

  public constructor(message: string) {
    super(message);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && value.name === INVALID_CONFIG_BRAND;
  }
}

export const isInvalidConfigError = (value: unknown): value is InvalidConfigError => {
  return value instanceof InvalidConfigError;
};

export type Ae2eConfig = {
  readonly seed: number;
  readonly resultsDir: string;
};

export const DEFAULT_AE2E_CONFIG: Readonly<Ae2eConfig> = Object.freeze({
  seed: 1,
  resultsDir: "ae2e-results",
});

export const createAe2eConfig = (overrides?: Partial<Ae2eConfig>): Readonly<Ae2eConfig> => {
  const seed = overrides?.seed ?? DEFAULT_AE2E_CONFIG.seed;
  if (!isValidSeed(seed)) {
    throw new InvalidConfigError("seed must be an integer from 0 to 4294967295");
  }
  const resultsDir = overrides?.resultsDir ?? DEFAULT_AE2E_CONFIG.resultsDir;
  if (typeof resultsDir !== "string" || resultsDir.trim() === "") {
    throw new InvalidConfigError("resultsDir must be a non-empty string");
  }
  return Object.freeze({ seed, resultsDir });
};

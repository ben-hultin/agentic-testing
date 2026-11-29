import { isValidSeed } from "./seed.util";
import { advanceMulberryState, isValidIntegerRange } from "./rng.util";

const INVALID_SEED_BRAND = "InvalidSeedError";
const INVALID_RNG_RANGE_BRAND = "InvalidRngRangeError";

export class InvalidSeedError extends Error {
  public override readonly name = INVALID_SEED_BRAND;

  public constructor(seed: unknown) {
    super(`Seed must be an integer from 0 to 4294967295, received ${String(seed)}`);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && value.name === INVALID_SEED_BRAND;
  }
}

export class InvalidRngRangeError extends Error {
  public override readonly name = INVALID_RNG_RANGE_BRAND;

  public constructor(minInclusive: number, maxExclusive: number) {
    super(
      `RNG range is invalid: minInclusive (${String(minInclusive)}) must be less than maxExclusive (${String(maxExclusive)})`,
    );
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && value.name === INVALID_RNG_RANGE_BRAND;
  }
}

export const isInvalidSeedError = (value: unknown): value is InvalidSeedError => {
  return value instanceof InvalidSeedError;
};

export const isInvalidRngRangeError = (value: unknown): value is InvalidRngRangeError => {
  return value instanceof InvalidRngRangeError;
};

export type SeededRng = {
  next: () => number;
  nextInt: (minInclusive: number, maxExclusive: number) => number;
};

export const createSeededRng = (seed: number): SeededRng => {
  if (!isValidSeed(seed)) {
    throw new InvalidSeedError(seed);
  }

  let state = seed >>> 0;

  const next = (): number => {
    const advanced = advanceMulberryState(state);
    state = advanced.nextState;
    return advanced.unit;
  };

  const nextInt = (minInclusive: number, maxExclusive: number): number => {
    if (!isValidIntegerRange(minInclusive, maxExclusive)) {
      throw new InvalidRngRangeError(minInclusive, maxExclusive);
    }
    const span = maxExclusive - minInclusive;
    return Math.floor(next() * span) + minInclusive;
  };

  return Object.freeze({ next, nextInt });
};

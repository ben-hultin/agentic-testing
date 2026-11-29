import {
  createSeededRng,
  InvalidRngRangeError,
  InvalidSeedError,
} from "@ae2e/core";

describe("createSeededRng", () => {
  it("pins the mulberry32 sequence for seed 1", () => {
    const rng = createSeededRng(1);
    expect(Object.isFrozen(rng)).toBe(true);
    expect(rng.next()).toBeCloseTo(0.6270739405881613, 12);
    expect(rng.next()).toBeCloseTo(0.002735721180215478, 12);
    expect(rng.next()).toBeCloseTo(0.5274470399599522, 12);
    expect(rng.nextInt(0, 10)).toBe(9);
    expect(rng.nextInt(0, 10)).toBe(9);
  });

  it("returns a deterministic unit interval sequence for the same seed", () => {
    const first = createSeededRng(42);
    const second = createSeededRng(42);
    const firstValues = [first.next(), first.next(), first.next()];
    const secondValues = [second.next(), second.next(), second.next()];
    expect(firstValues).toEqual(secondValues);
    firstValues.forEach((value) => {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    });
  });

  it("diverges when seeds differ", () => {
    expect(createSeededRng(1).next()).not.toBe(createSeededRng(2).next());
  });

  it("returns integers inside a half-open range", () => {
    const rng = createSeededRng(7);
    const samples = Array.from({ length: 20 }, () => rng.nextInt(3, 8));
    samples.forEach((value) => {
      expect(value).toBeGreaterThanOrEqual(3);
      expect(value).toBeLessThan(8);
      expect(Number.isInteger(value)).toBe(true);
    });
  });

  it("throws InvalidSeedError for non-integer or out-of-range seeds", () => {
    expect(() => createSeededRng(Number.NaN)).toThrow(InvalidSeedError);
    expect(() => createSeededRng(Number.POSITIVE_INFINITY)).toThrow(InvalidSeedError);
    expect(() => createSeededRng(1.5)).toThrow(InvalidSeedError);
    expect(() => createSeededRng(-1)).toThrow(InvalidSeedError);
    expect(() => createSeededRng(4294967296)).toThrow(InvalidSeedError);
  });

  it("throws InvalidRngRangeError when the integer range is empty, fractional, or unbounded", () => {
    const rng = createSeededRng(1);
    expect(() => rng.nextInt(5, 5)).toThrow(InvalidRngRangeError);
    expect(() => rng.nextInt(10, 4)).toThrow(InvalidRngRangeError);
    expect(() => rng.nextInt(Number.NaN, 4)).toThrow(InvalidRngRangeError);
    expect(() => rng.nextInt(3.5, 8)).toThrow(InvalidRngRangeError);
    expect(() => rng.nextInt(3, 8.5)).toThrow(InvalidRngRangeError);
  });
});

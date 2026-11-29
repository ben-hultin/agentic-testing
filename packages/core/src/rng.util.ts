export const MULBERRY_INCREMENT = 0x6d2b79f5;

export const advanceMulberryState = (state: number): { nextState: number; unit: number } => {
  const nextState = (state + MULBERRY_INCREMENT) >>> 0;
  let mixed = nextState;
  mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
  mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
  const unit = ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  return { nextState, unit };
};

export const isValidIntegerRange = (minInclusive: number, maxExclusive: number): boolean => {
  return (
    Number.isInteger(minInclusive) &&
    Number.isInteger(maxExclusive) &&
    minInclusive < maxExclusive
  );
};

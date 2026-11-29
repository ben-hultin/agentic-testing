export const MAX_UINT32 = 0xffffffff;

export const isValidSeed = (seed: number): boolean => {
  return Number.isInteger(seed) && seed >= 0 && seed <= MAX_UINT32;
};

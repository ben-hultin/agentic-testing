import { InvalidAe2eConfigError } from "./errors";
import type { ResolvedTestOptions, TestOptions } from "./types";

export const resolveTestOptions = (options: TestOptions = {}): ResolvedTestOptions => {
  const runs = options.runs ?? 1;
  const minPass = options.minPass ?? runs;
  if (!Number.isInteger(runs) || runs < 1) {
    throw new InvalidAe2eConfigError("test runs must be a positive integer");
  }
  if (!Number.isInteger(minPass) || minPass < 1 || minPass > runs) {
    throw new InvalidAe2eConfigError("minPass must be between 1 and runs");
  }
  if (options.loopThreshold !== undefined && (!Number.isInteger(options.loopThreshold) || options.loopThreshold < 1)) {
    throw new InvalidAe2eConfigError("loopThreshold must be a positive integer");
  }
  return {
    runs,
    minPass,
    ...(options.loopThreshold === undefined ? {} : { loopThreshold: options.loopThreshold }),
  };
};

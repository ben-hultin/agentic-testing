import { ProviderResponseError } from "../src/ports";
import type { ProviderName } from "../src/ports";

export const wrapProviderError = (provider: ProviderName, error: unknown): ProviderResponseError => {
  if (error instanceof ProviderResponseError) {
    return error;
  }
  const message = error instanceof Error ? error.message : "unknown error";
  return new ProviderResponseError(provider, message, error);
};

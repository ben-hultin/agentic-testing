const INVALID_FAULT_SPEC_BRAND = "InvalidFaultSpecError";

export class InvalidFaultSpecError extends Error {
  public override readonly name = INVALID_FAULT_SPEC_BRAND;

  public constructor(message: string) {
    super(message);
  }

  public static override [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error && value.name === INVALID_FAULT_SPEC_BRAND;
  }
}

export const isInvalidFaultSpecError = (value: unknown): value is InvalidFaultSpecError => {
  return value instanceof InvalidFaultSpecError;
};

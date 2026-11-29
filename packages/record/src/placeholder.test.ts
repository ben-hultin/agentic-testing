import { packageName } from "@ae2e/record";

describe("@ae2e/record public contract", () => {
  it("exposes the package name only", () => {
    expect(packageName).toBe("@ae2e/record");
  });
});

import { packageName } from "@ae2e/twins";

describe("@ae2e/twins public contract", () => {
  it("exposes the package name only", () => {
    expect(packageName).toBe("@ae2e/twins");
  });
});

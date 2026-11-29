import { packageName } from "@ae2e/report";

describe("@ae2e/report public contract", () => {
  it("exposes the package name only", () => {
    expect(packageName).toBe("@ae2e/report");
  });
});

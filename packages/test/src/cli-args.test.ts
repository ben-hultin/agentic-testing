import { InvalidCliArgsError } from "@ae2e/test";
import { parseCliArgs } from "./cli-args";

describe("parseCliArgs", () => {
  it("defaults to run with the spec reporter", () => {
    expect(parseCliArgs([])).toEqual({ command: "run", reporter: "spec" });
    expect(parseCliArgs(["run", "--grep", "refund", "--reporter", "junit", "--config", "ae2e.config.mjs"])).toEqual({
      command: "run",
      grep: "refund",
      reporter: "junit",
      configPath: "ae2e.config.mjs",
    });
    expect(parseCliArgs(["help"]).command).toBe("help");
  });

  it("rejects unknown commands, reporters, and missing flag values", () => {
    expect(() => parseCliArgs(["boom"])).toThrow(InvalidCliArgsError);
    expect(() => parseCliArgs(["run", "--reporter", "tap"])).toThrow(InvalidCliArgsError);
    expect(() => parseCliArgs(["run", "--grep"])).toThrow(InvalidCliArgsError);
    expect(() => parseCliArgs(["run", "--wat"])).toThrow(InvalidCliArgsError);
  });
});

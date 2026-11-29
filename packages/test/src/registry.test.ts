import { InvalidAe2eConfigError } from "@ae2e/test";
import { createTestRuntime } from "./registry";

describe("createTestRuntime", () => {
  it("nests describe names and beforeEach hooks", () => {
    const runtime = createTestRuntime();
    const order: string[] = [];
    runtime.beforeEach(() => {
      order.push("root");
    });
    runtime.describe("outer", () => {
      runtime.beforeEach(() => {
        order.push("outer");
      });
      runtime.describe("inner", () => {
        runtime.test("case", () => {
          order.push("test");
        });
      });
    });
    const [registered] = runtime.getTests();
    expect(registered?.fullName).toBe("outer inner case");
    expect(registered?.hooks).toHaveLength(2);
  });

  it("registers afterEach and test.skip", () => {
    const runtime = createTestRuntime();
    runtime.afterEach(() => undefined);
    runtime.describe("suite", () => {
      runtime.afterEach(() => undefined);
      runtime.test.skip("later", () => undefined);
      runtime.test("live", () => undefined, { runs: 5, minPass: 4 });
    });
    const tests = runtime.getTests();
    expect(tests[0]?.skip).toBe(true);
    expect(tests[1]?.skip).toBe(false);
    expect(tests[1]?.afterHooks).toHaveLength(2);
    expect(tests[1]?.options).toEqual({ runs: 5, minPass: 4 });
    expect(() => runtime.test("bad", () => undefined, { runs: 0 })).toThrow(InvalidAe2eConfigError);
    expect(() => runtime.test("bad-min", () => undefined, { runs: 2, minPass: 3 })).toThrow(
      InvalidAe2eConfigError,
    );
    expect(() => runtime.test("bad-loop", () => undefined, { loopThreshold: 0 })).toThrow(InvalidAe2eConfigError);
  });

  it("applies beforeEach declared after tests and nested suites", () => {
    const runtime = createTestRuntime();
    const order: string[] = [];
    runtime.describe("outer", () => {
      runtime.describe("inner", () => {
        runtime.test("nested", () => {
          order.push("nested");
        });
      });
      runtime.test("early", () => {
        order.push("early");
      });
      runtime.beforeEach(() => {
        order.push("outer");
      });
      runtime.test("late", () => {
        order.push("late");
      });
    });
    const tests = runtime.getTests();
    expect(tests.map((test) => test.hooks)).toEqual([
      [expect.any(Function)],
      [expect.any(Function)],
      [expect.any(Function)],
    ]);
  });
});

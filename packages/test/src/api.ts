import { createTestRuntime } from "./registry";
import type { TestRuntime } from "./registry";
import type { HookFn, TestFn, TestOptions } from "./types";

const RUNTIME_KEY = Symbol.for("ae2e.activeRuntime");

type RuntimeGlobal = typeof globalThis & {
  [RUNTIME_KEY]?: TestRuntime;
};

const runtimeGlobal = (): RuntimeGlobal => globalThis as RuntimeGlobal;

export const activateRuntime = (runtime: TestRuntime): void => {
  runtimeGlobal()[RUNTIME_KEY] = runtime;
};

export const getActiveRuntime = (): TestRuntime => {
  const current = runtimeGlobal()[RUNTIME_KEY];
  if (current !== undefined) {
    return current;
  }
  const created = createTestRuntime();
  activateRuntime(created);
  return created;
};

export const test = Object.assign(
  (name: string, fn: TestFn, options?: TestOptions): void => {
    getActiveRuntime().test(name, fn, options);
  },
  {
    skip: (name: string, fn: TestFn, options?: TestOptions): void => {
      getActiveRuntime().test.skip(name, fn, options);
    },
  },
);

export const describe = (name: string, fn: () => void): void => {
  getActiveRuntime().describe(name, fn);
};

export const beforeEach = (fn: HookFn): void => {
  getActiveRuntime().beforeEach(fn);
};

export const afterEach = (fn: HookFn): void => {
  getActiveRuntime().afterEach(fn);
};

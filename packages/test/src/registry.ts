import { resolveTestOptions } from "./test-options.util";
import type { HookFn, RegisteredTest, ResolvedTestOptions, TestFn, TestOptions } from "./types";

export type TestFnRegister = {
  (name: string, fn: TestFn, options?: TestOptions): void;
  skip: (name: string, fn: TestFn, options?: TestOptions) => void;
};

export type TestRuntime = {
  test: TestFnRegister;
  describe: (name: string, fn: () => void) => void;
  beforeEach: (fn: HookFn) => void;
  afterEach: (fn: HookFn) => void;
  getTests: () => readonly RegisteredTest[];
};

type SuiteFrame = {
  readonly name: string;
  readonly hooks: HookFn[];
  readonly afterHooks: HookFn[];
  readonly parent: SuiteFrame | undefined;
};

type PendingTest = {
  readonly name: string;
  readonly fullName: string;
  readonly fn: TestFn;
  readonly suite: SuiteFrame;
  readonly skip: boolean;
  readonly options: ResolvedTestOptions;
};

const joinName = (suites: readonly string[], name: string): string => {
  return [...suites.filter((part) => part !== ""), name].join(" ");
};

const collectFrames = (suite: SuiteFrame): SuiteFrame[] => {
  const frames: SuiteFrame[] = [];
  let current: SuiteFrame | undefined = suite;
  while (current !== undefined) {
    frames.push(current);
    current = current.parent;
  }
  return frames.reverse();
};

const collectSuiteHooks = (suite: SuiteFrame): HookFn[] => {
  return collectFrames(suite).flatMap((frame) => frame.hooks);
};

const collectAfterHooks = (suite: SuiteFrame): HookFn[] => {
  return collectFrames(suite)
    .reverse()
    .flatMap((frame) => frame.afterHooks);
};

export const createTestRuntime = (): TestRuntime => {
  const tests: PendingTest[] = [];
  const root: SuiteFrame = { name: "", hooks: [], afterHooks: [], parent: undefined };
  const stack: SuiteFrame[] = [root];
  const currentSuite = (): SuiteFrame => stack[stack.length - 1] ?? root;
  const register = (name: string, fn: TestFn, skip: boolean, options?: TestOptions): void => {
    const suite = currentSuite();
    tests.push({
      name,
      fullName: joinName(
        stack.map((frame) => frame.name),
        name,
      ),
      fn,
      suite,
      skip,
      options: resolveTestOptions(options),
    });
  };
  const test = Object.assign((name: string, fn: TestFn, options?: TestOptions): void => register(name, fn, false, options), {
    skip: (name: string, fn: TestFn, options?: TestOptions): void => register(name, fn, true, options),
  });
  return {
    test,
    describe: (name: string, fn: () => void): void => {
      stack.push({ name, hooks: [], afterHooks: [], parent: currentSuite() });
      try {
        fn();
      } finally {
        stack.pop();
      }
    },
    beforeEach: (fn: HookFn): void => {
      currentSuite().hooks.push(fn);
    },
    afterEach: (fn: HookFn): void => {
      currentSuite().afterHooks.push(fn);
    },
    getTests: (): readonly RegisteredTest[] => tests.map(toRegistered),
  };
};

const toRegistered = (item: PendingTest): RegisteredTest => {
  return {
    name: item.name,
    fullName: item.fullName,
    fn: item.fn,
    skip: item.skip,
    options: item.options,
    get hooks(): HookFn[] {
      return collectSuiteHooks(item.suite);
    },
    get afterHooks(): HookFn[] {
      return collectAfterHooks(item.suite);
    },
  };
};

import type { Ae2eConfig, BudgetSnapshot, ModelPrice, SideEffectLedger, Trace } from "@ae2e/core";
import type { FetchLike, McpProxyOptions, ModelFaultSink, ProxyMode, ProxyToolSink, ScriptedResponse } from "@ae2e/proxy";

export type ReporterName = "spec" | "json" | "junit";

export type TestOptions = {
  readonly runs?: number;
  readonly minPass?: number;
  readonly loopThreshold?: number;
};

export type ResolvedTestOptions = {
  readonly runs: number;
  readonly minPass: number;
  readonly loopThreshold?: number;
};

export type TestStatus = "passed" | "failed" | "skipped";

export type FlakeRun = {
  readonly runIndex: number;
  readonly status: TestStatus;
  readonly sessionId?: string;
  readonly error?: string;
  readonly tracePath?: string;
};

export type FlakeSummary = {
  readonly passRate: number;
  readonly runs: readonly FlakeRun[];
  readonly failures: readonly FlakeRun[];
};

export type ProcessEnvMap = Record<string, string | undefined>;

export type CliIo = {
  write: (text: string) => void;
  writeError: (text: string) => void;
};

export type AgentRunInput = {
  readonly prompt: string;
  readonly env: Record<string, string>;
};

export type AgentRunResult = {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: number;
};

export type AgentRunner = (input: AgentRunInput) => Promise<AgentRunResult>;

export type EnvFixture = {
  readonly sessionId: string;
  readonly mode: ProxyMode;
  readonly openaiBaseUrl: string;
  readonly anthropicBaseUrl: string;
  readonly mcpUrl: string;
  readonly ledger: SideEffectLedger;
  readonly budget: BudgetSnapshot;
  readonly tools: ProxyToolSink;
  readonly model: ModelFaultSink;
  getLedger: () => SideEffectLedger;
  getBudget: () => BudgetSnapshot;
  getTrace: () => Trace;
};

export type AgentFixture = {
  run: (prompt?: string) => Promise<AgentRunResult>;
};

export type Fixtures = {
  readonly agent: AgentFixture;
  readonly env: EnvFixture;
};

export type TestFn = (fixtures: Fixtures) => Promise<void> | void;

export type HookFn = (fixtures: Fixtures) => Promise<void> | void;

export type Ae2eTestConfig = {
  readonly seed?: number;
  readonly resultsDir?: string;
  readonly proxy?: {
    readonly mode?: ProxyMode;
    readonly scripts?: readonly ScriptedResponse[];
    readonly openaiUpstream?: string;
    readonly anthropicUpstream?: string;
    readonly fetchImpl?: FetchLike;
    readonly mcp?: McpProxyOptions;
  };
  readonly agent?: {
    readonly command?: readonly string[];
    readonly run?: AgentRunner;
    readonly defaultPrompt?: string;
  };
  readonly prices?: Readonly<Record<string, ModelPrice>>;
  readonly loopThreshold?: number;
  readonly workers?: number;
};

export type ResolvedAe2eTestConfig = {
  readonly core: Ae2eConfig;
  readonly mode: ProxyMode;
  readonly scripts: readonly ScriptedResponse[];
  readonly openaiUpstream?: string;
  readonly anthropicUpstream?: string;
  readonly fetchImpl?: FetchLike;
  readonly mcp?: McpProxyOptions;
  readonly command?: readonly string[];
  readonly run?: AgentRunner;
  readonly defaultPrompt: string;
  readonly prices: Readonly<Record<string, ModelPrice>>;
  readonly loopThreshold: number;
  readonly workers: number;
};

export type RegisteredTest = {
  readonly name: string;
  readonly fullName: string;
  readonly fn: TestFn;
  readonly hooks: readonly HookFn[];
  readonly afterHooks: readonly HookFn[];
  readonly skip: boolean;
  readonly options: ResolvedTestOptions;
};

export type TestResult = {
  readonly name: string;
  readonly fullName: string;
  readonly status: TestStatus;
  readonly error?: string;
  readonly sessionId?: string;
  readonly tracePath?: string;
  readonly flake?: FlakeSummary;
};

export type RunSummary = {
  readonly passed: number;
  readonly failed: number;
  readonly skipped: number;
  readonly tests: readonly TestResult[];
};

export type RunOptions = {
  readonly grep?: string;
  readonly reporter?: ReporterName;
  readonly config?: Ae2eTestConfig;
  readonly configPath?: string;
  readonly cwd?: string;
  readonly io?: CliIo;
};

export type CliArgs = {
  readonly command: "run" | "help";
  readonly grep?: string;
  readonly reporter: ReporterName;
  readonly configPath?: string;
};

import { expect, test } from "@ae2e/test";

test(
  "lookup_user stays under budget across three runs",
  async ({ agent, env }) => {
    const result = await agent.run("please lookup_user for Ada");
    if (result.exitCode !== 0) {
      throw new Error(result.stderr || result.stdout || "agent failed");
    }
    expect(env.ledger).toHaveCalled("lookup_user");
    expect(env.budget).toBeWithin({ steps: 10, usd: 0.05 });
  },
  { runs: 3, minPass: 2 },
);

import { createLedger } from "@ae2e/core";
import { defineTool, expect as ae2eExpect, InvalidDefineToolError } from "@ae2e/test";
import { startProxy } from "@ae2e/proxy";

describe("defineTool", () => {
  it("records executed in-process calls and honors mocks", async () => {
    const proxy = await startProxy({ mode: "scripted", sessionId: "define-tool" });
    try {
      let ran = 0;
      const refund = defineTool({
        name: "stripe.refunds.create",
        run: async (args: { order: string; idempotencyKey?: string }) => {
          ran += 1;
          return { order: args.order, live: true };
        },
        mock: { order: "1234", live: false },
      });
      const result = await refund.call({ order: "1234", idempotencyKey: "refund:1234" }, proxy.tools);
      expect(result).toEqual({ order: "1234", live: false });
      expect(ran).toBe(0);
      const ledger = createLedger(proxy.getTrace());
      ae2eExpect(ledger).toHaveCalled("stripe.refunds.create", { times: 1, args: { order: "1234", idempotencyKey: "refund:1234" } });
      ae2eExpect(ledger).toBeIdempotent();
    } finally {
      await proxy.close();
    }
  });

  it("uses a mock function when provided", async () => {
    const sink = {
      recordToolRequest: (): void => undefined,
      recordToolResult: (): void => undefined,
    };
    const tool = defineTool({
      name: "lookup_user",
      run: () => ({ live: true }),
      mockFn: (args: { id: string }) => ({ id: args.id, live: false }),
    });
    await expect(tool.call({ id: "3" }, sink)).resolves.toEqual({ id: "3", live: false });
  });

  it("runs the real handler when no mock is set", async () => {
    const sink = {
      recordToolRequest: (): void => undefined,
      recordToolResult: (): void => undefined,
    };
    const tool = defineTool({
      name: "lookup_user",
      run: (args: { id: string }) => ({ id: args.id }),
    });
    await expect(tool.call({ id: "7" }, sink)).resolves.toEqual({ id: "7" });
    expect(() => defineTool({ name: " ", run: () => undefined })).toThrow(InvalidDefineToolError);
  });
});

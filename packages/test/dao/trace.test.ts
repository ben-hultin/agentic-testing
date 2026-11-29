import { assertTraceMatchesSchema, createTrace, InvalidTraceError, isTrace } from "@ae2e/core";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { writeTraceFile } from "./trace";

describe("writeTraceFile", () => {
  it("writes JSON that validates as a trace", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ae2e-trace-"));
    const filePath = await writeTraceFile("ae2e-results", "sess", createTrace("sess"), dir);
    expect(filePath.startsWith(dir)).toBe(true);
    const parsed: unknown = JSON.parse(await readFile(filePath, "utf8"));
    expect(isTrace(parsed)).toBe(true);
    expect(() => assertTraceMatchesSchema(parsed)).not.toThrow();
  });

  it("rejects invalid traces", async () => {
    await expect(writeTraceFile("/tmp", "x", { version: 1 } as never, tmpdir())).rejects.toThrow(InvalidTraceError);
  });
});

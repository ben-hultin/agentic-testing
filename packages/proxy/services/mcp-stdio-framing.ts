import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { spawn } from "node:child_process";

export type StdioCommand = {
  readonly command: readonly string[];
  readonly cwd?: string;
};

export const encodeMcpFrame = (payload: unknown): Buffer => {
  const json = JSON.stringify(payload);
  return Buffer.from(`Content-Length: ${String(Buffer.byteLength(json, "utf8"))}\r\n\r\n${json}`);
};

export const extractMcpFrames = (buffer: Buffer): { rest: Buffer; messages: unknown[] } => {
  let rest = buffer;
  const messages: unknown[] = [];
  while (rest.length > 0) {
    const headerEnd = rest.indexOf("\r\n\r\n");
    if (headerEnd === -1) {
      break;
    }
    const header = rest.subarray(0, headerEnd).toString("utf8");
    const match = /Content-Length:\s*(\d+)/i.exec(header);
    if (match === null) {
      throw new Error("stdio MCP frame is missing Content-Length");
    }
    const length = Number(match[1]);
    const start = headerEnd + 4;
    if (rest.length < start + length) {
      break;
    }
    messages.push(JSON.parse(rest.subarray(start, start + length).toString("utf8")) as unknown);
    rest = Buffer.from(rest.subarray(start + length));
  }
  return { rest: Buffer.from(rest), messages };
};

export const spawnStdioServer = (stdio: StdioCommand): ChildProcessWithoutNullStreams => {
  const [bin, ...args] = stdio.command;
  if (bin === undefined) {
    throw new Error("mcp.server.command must be a non-empty string array");
  }
  return spawn(bin, args, {
    cwd: stdio.cwd,
    stdio: ["pipe", "pipe", "pipe"],
  });
};

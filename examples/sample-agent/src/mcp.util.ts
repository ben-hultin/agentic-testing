export const mcpToolCallBody = (name: string, args: Record<string, unknown>): string => {
  return JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  });
};

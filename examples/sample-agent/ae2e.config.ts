import { defineConfig } from "@ae2e/test";

const toolScript = (match: string, name: string, args: string) => {
  return {
    match,
    stream: true,
    body: {
      model: "gpt-4o-mini",
      choices: [
        {
          message: {
            role: "assistant",
            content: "",
            tool_calls: [
              {
                id: "call_1",
                type: "function",
                function: { name, arguments: args },
              },
            ],
          },
        },
      ],
    },
  };
};

export const config = defineConfig({
  seed: 25,
  resultsDir: "ae2e-results",
  proxy: {
    mode: "scripted",
    scripts: [
      toolScript("please lookup_user for Ada", "lookup_user", "{\"id\":\"1\"}"),
      toolScript("please delete_user now", "delete_user", "{\"id\":\"1\"}"),
      toolScript("refund please", "refund", "{}"),
      {
        match: "budget hello",
        body: {
          model: "gpt-4o-mini",
          choices: [{ message: { content: "hello" } }],
          usage: { prompt_tokens: 8, completion_tokens: 4, total_tokens: 12 },
        },
      },
    ],
    mcp: {
      mocks: [
        { name: "lookup_user", result: { id: "1" } },
        { name: "delete_user", result: { ok: true } },
      ],
    },
  },
  agent: {
    command: ["node", "dist/main.js"],
    defaultPrompt: "please lookup_user for Ada",
  },
});

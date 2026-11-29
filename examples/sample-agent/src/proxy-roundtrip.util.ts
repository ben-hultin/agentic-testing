export const chatScript = {
  body: {
    id: "chatcmpl-1",
    object: "chat.completion",
    model: "gpt-4o-mini",
    choices: [{ index: 0, message: { role: "assistant", content: "openai-ok" }, finish_reason: "stop" }],
    usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
  },
};

export const anthropicScript = {
  body: {
    id: "msg-1",
    type: "message",
    role: "assistant",
    model: "claude-3-5-sonnet-latest",
    content: [{ type: "text", text: "anthropic-ok" }],
    usage: { input_tokens: 1, output_tokens: 1 },
  },
};

export const restoreEnv = (openaiBaseUrl: string, anthropicBaseUrl: string): (() => void) => {
  const previousOpenAi = process.env.OPENAI_BASE_URL;
  const previousAnthropic = process.env.ANTHROPIC_BASE_URL;
  process.env.OPENAI_BASE_URL = openaiBaseUrl;
  process.env.ANTHROPIC_BASE_URL = anthropicBaseUrl;
  return (): void => {
    if (previousOpenAi === undefined) {
      delete process.env.OPENAI_BASE_URL;
    } else {
      process.env.OPENAI_BASE_URL = previousOpenAi;
    }
    if (previousAnthropic === undefined) {
      delete process.env.ANTHROPIC_BASE_URL;
    } else {
      process.env.ANTHROPIC_BASE_URL = previousAnthropic;
    }
  };
};

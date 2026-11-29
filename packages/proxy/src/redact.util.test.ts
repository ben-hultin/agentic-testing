import { redactTextSecrets } from "./redact.util";

describe("text secret redaction", () => {
  it("redacts Bearer tokens and sk- keys including underscores", () => {
    expect(redactTextSecrets("Authorization: Bearer sk-live-secret")).toBe("Authorization: Bearer [REDACTED]");
    expect(redactTextSecrets("token sk-abc-123 end")).toBe("token [REDACTED] end");
    expect(redactTextSecrets("token sk-proj-abc123_secret456 end")).toBe("token [REDACTED] end");
    expect(redactTextSecrets("plain text")).toBe("plain text");
  });
});

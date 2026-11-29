import { collectStreamText, iterateFetchBody } from "./stream-body.util";
import type { FetchResponseLike } from "../services/upstream";

const response = (overrides: Partial<FetchResponseLike>): FetchResponseLike => {
  return {
    status: 200,
    headers: { get: (): string | null => null },
    text: async () => "buffered",
    ...overrides,
  };
};

describe("iterateFetchBody", () => {
  it("uses readBody when present and otherwise buffers text()", async () => {
    const streamed = iterateFetchBody(
      response({
        readBody: () =>
          (async function* () {
            yield "a";
            yield "b";
          })(),
      }),
    );
    expect(await collectStreamText(streamed)).toBe("ab");
    expect(await collectStreamText(iterateFetchBody(response({})))).toBe("buffered");
  });
});

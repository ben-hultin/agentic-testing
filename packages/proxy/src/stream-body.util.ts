import type { FetchResponseLike } from "../services/upstream";

export const iterateFetchBody = (response: FetchResponseLike): AsyncIterable<string> => {
  if (response.readBody !== undefined) {
    return response.readBody();
  }
  return (async function* bufferedBody(): AsyncGenerator<string> {
    yield await response.text();
  })();
};

export const collectStreamText = async (chunks: AsyncIterable<string>): Promise<string> => {
  let text = "";
  for await (const chunk of chunks) {
    text += chunk;
  }
  return text;
};

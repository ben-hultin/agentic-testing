export type FetchHeadersLike = {
  get: (name: string) => string | null;
};

export type FetchRequestInitLike = {
  readonly method?: string;
  readonly headers?: Record<string, string>;
  readonly body?: string;
};

export type FetchResponseLike = {
  readonly status: number;
  readonly headers: FetchHeadersLike;
  text: () => Promise<string>;
  readBody?: () => AsyncIterable<string>;
};

export type FetchLike = (input: string, init?: FetchRequestInitLike) => Promise<FetchResponseLike>;

const decodeNativeBody = async function* (response: Response): AsyncGenerator<string> {
  const body = response.body;
  if (body === null) {
    yield await response.text();
    return;
  }
  const decoder = new TextDecoder();
  const reader = body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      const tail = decoder.decode();
      if (tail !== "") {
        yield tail;
      }
      return;
    }
    if (value !== undefined) {
      yield decoder.decode(value, { stream: true });
    }
  }
};

const wrapNativeResponse = (response: Response): FetchResponseLike => {
  return {
    status: response.status,
    headers: {
      get: (name: string): string | null => response.headers.get(name),
    },
    text: (): Promise<string> => response.text(),
    readBody: (): AsyncIterable<string> => decodeNativeBody(response),
  };
};

export const createUpstreamFetch = (fetchImpl?: FetchLike): FetchLike => {
  if (fetchImpl !== undefined) {
    return fetchImpl;
  }
  return async (input: string, init?: FetchRequestInitLike): Promise<FetchResponseLike> => {
    const response = await globalThis.fetch(input, init);
    return wrapNativeResponse(response);
  };
};

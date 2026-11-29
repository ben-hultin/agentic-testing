import { parseJsonObject, parseJsonObjectOrEmpty } from "./http-body.util";
import { InvalidProxyRequestError } from "./errors";

describe("http body helpers", () => {
  it("parses objects and empty bodies", () => {
    expect(parseJsonObject("")).toEqual({});
    expect(parseJsonObject('{"a":1}')).toEqual({ a: 1 });
    expect(() => parseJsonObject("[1]")).toThrow(InvalidProxyRequestError);
    expect(() => parseJsonObject("{")).toThrow(InvalidProxyRequestError);
    expect(parseJsonObjectOrEmpty("{")).toEqual({});
  });
});

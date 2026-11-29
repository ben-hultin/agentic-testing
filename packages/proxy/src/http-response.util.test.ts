import { statusForError } from "./http-response.util";
import { InvalidProxyRequestError, NoScriptedResponseError, UnknownProxyRouteError } from "./errors";

describe("http response helpers", () => {
  it("maps branded errors onto HTTP statuses", () => {
    expect(statusForError(new UnknownProxyRouteError("GET", "/x"))).toBe(404);
    expect(statusForError(new NoScriptedResponseError("s"))).toBe(409);
    expect(statusForError(new InvalidProxyRequestError("bad"))).toBe(400);
    expect(statusForError(new Error("nope"))).toBe(500);
    expect(statusForError("x")).toBe(500);
  });
});

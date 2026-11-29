import { canonicalize, stableJsonKey } from "./json-key.util";

describe("stableJsonKey", () => {
  it("sorts object keys and leaves primitives", () => {
    expect(stableJsonKey({ b: 2, a: 1 })).toBe(stableJsonKey({ a: 1, b: 2 }));
    expect(canonicalize(["x", { z: 1, y: 2 }])).toEqual(["x", { y: 2, z: 1 }]);
    expect(stableJsonKey(3)).toBe("3");
  });
});

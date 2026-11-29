"use strict";
const { test } = require("@ae2e/test");

test("cli sample", async ({ env }) => {
  if (typeof env.openaiBaseUrl !== "string" || env.openaiBaseUrl === "") {
    throw new Error("proxy urls were not injected");
  }
});

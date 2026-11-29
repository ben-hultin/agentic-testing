#!/usr/bin/env node
"use strict";
const { runCli } = require("../dist/index.cjs");

void runCli(process.argv.slice(2), process.cwd(), {
  write: (text) => {
    process.stdout.write(text);
  },
  writeError: (text) => {
    process.stderr.write(text);
  },
}).then((code) => {
  process.exit(code);
});

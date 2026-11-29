const { createJestConfig } = require("../../jest.preset.cjs");

module.exports = createJestConfig({
  packageName: "@ae2e/faults",
  extraMappers: {
    "^@ae2e/core$": "<rootDir>/../core/src/index.ts",
  },
});

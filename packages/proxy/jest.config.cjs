const { createJestConfig } = require("../../jest.preset.cjs");

module.exports = createJestConfig({
  packageName: "@ae2e/proxy",
  extraCollect: ["services/**/*.ts"],
  extraMappers: {
    "^@ae2e/core$": "<rootDir>/../core/src/index.ts",
    "^@ae2e/faults$": "<rootDir>/../faults/src/index.ts",
  },
});

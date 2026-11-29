const { createJestConfig } = require("../../jest.preset.cjs");

module.exports = createJestConfig({
  packageName: "@ae2e/test",
  extraCollect: ["dao/**/*.ts"],
  extraMappers: {
    "^@ae2e/core$": "<rootDir>/../core/src/index.ts",
    "^@ae2e/faults$": "<rootDir>/../faults/src/index.ts",
    "^@ae2e/proxy$": "<rootDir>/../proxy/src/index.ts",
  },
});

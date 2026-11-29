const { createJestConfig } = require("../../jest.preset.cjs");

const config = createJestConfig({
  packageName: "@ae2e/sample-agent",
  extraCollect: ["services/**/*.ts", "!src/main.ts"],
  extraMappers: {
    "^@ae2e/core$": "<rootDir>/../../packages/core/src/index.ts",
    "^@ae2e/proxy$": "<rootDir>/../../packages/proxy/src/index.ts",
    "^@ae2e/test$": "<rootDir>/../../packages/test/src/index.ts",
  },
});

module.exports = config;

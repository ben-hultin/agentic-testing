const createJestConfig = ({ packageName, extraCollect = [], extraMappers = {} }) => ({
  preset: "ts-jest",
  testEnvironment: "node",
  rootDir: ".",
  transform: {
    "^.+\\.ts$": [
      "ts-jest",
      {
        tsconfig: {
          strict: true,
          module: "CommonJS",
          moduleResolution: "node",
          esModuleInterop: true,
          target: "ES2022",
          types: ["jest", "node"],
          exactOptionalPropertyTypes: true,
          noUncheckedIndexedAccess: true,
          noImplicitOverride: true,
        },
      },
    ],
  },
  testMatch: ["**/*.test.ts"],
  collectCoverageFrom: ["src/**/*.ts", "!**/*.test.ts", ...extraCollect],
  coverageThreshold: {
    global: {
      lines: 80,
      functions: 80,
    },
  },
  moduleNameMapper: {
    [`^${packageName}$`]: "<rootDir>/src/index.ts",
    ...extraMappers,
  },
});

module.exports = { createJestConfig };

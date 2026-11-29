import { createRequire } from "node:module";
import path from "node:path";
import type * as ts from "typescript";
import { MissingTypescriptError } from "./errors";

const loadTypescript = (): typeof ts => {
  const require = createRequire(path.join(process.cwd(), "package.json"));
  try {
    return require("typescript") as typeof ts;
  } catch {
    throw new MissingTypescriptError();
  }
};

export const transpileToCjsSource = (filePath: string, source: string): string => {
  const compiler = loadTypescript();
  return compiler.transpileModule(source, {
    fileName: filePath.replace(/\.(mjs|cjs|js)$/, ".ts"),
    compilerOptions: {
      module: compiler.ModuleKind.CommonJS,
      target: compiler.ScriptTarget.ES2022,
      esModuleInterop: true,
      moduleResolution: compiler.ModuleResolutionKind.Node10,
    },
  }).outputText;
};

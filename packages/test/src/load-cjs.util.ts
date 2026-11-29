import { createRequire, Module } from "node:module";
import path from "node:path";

type CompilableModule = InstanceType<typeof Module> & {
  _compile: (source: string, filename: string) => void;
};

type ModuleInternals = typeof Module & {
  _nodeModulePaths: (from: string) => string[];
};

export const loadCjsFromSource = (filePath: string, source: string): unknown => {
  const filename = path.resolve(filePath);
  const requireFn = createRequire(filename);
  const loaded = new Module(filename) as CompilableModule;
  loaded.filename = filename;
  loaded.paths = (Module as ModuleInternals)._nodeModulePaths(path.dirname(filename));
  loaded.require = requireFn;
  loaded._compile(source, filename);
  return loaded.exports;
};

import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { InvalidAe2eConfigError } from "./errors";
import { loadCjsFromSource } from "./load-cjs.util";
import { transpileToCjsSource } from "./transpile-ts";

const importNative = async (filePath: string): Promise<unknown> => {
  const importer = new Function("specifier", "return import(specifier)") as (
    specifier: string,
  ) => Promise<unknown>;
  return importer(pathToFileURL(filePath).href);
};

const isErrRequireEsm = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return false;
  }
  return error.code === "ERR_REQUIRE_ESM";
};

export const importEsmFile = async (filePath: string): Promise<unknown> => {
  if (filePath.endsWith(".cjs")) {
    return createRequire(filePath)(filePath);
  }
  if (filePath.endsWith(".mjs") || filePath.endsWith(".js")) {
    try {
      return createRequire(filePath)(filePath);
    } catch (error) {
      if (isErrRequireEsm(error)) {
        return importNative(filePath);
      }
      throw error;
    }
  }
  const source = await readFile(filePath, "utf8");
  return loadCjsFromSource(filePath, transpileToCjsSource(filePath, source));
};

export const importNamedObject = async (filePath: string): Promise<Record<string, unknown>> => {
  const imported = await importEsmFile(filePath);
  if (typeof imported !== "object" || imported === null) {
    throw new InvalidAe2eConfigError("config module is invalid");
  }
  return imported as Record<string, unknown>;
};

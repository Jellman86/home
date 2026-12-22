// Import a dependency-free TypeScript module straight from source.
import { readFile } from "node:fs/promises";
import ts from "typescript";
export async function loadTs(path) {
  const { outputText } = ts.transpileModule(await readFile(path, "utf8"), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ES2022,
    },
  });
  return import(
    "data:text/javascript;base64," + Buffer.from(outputText).toString("base64")
  );
}

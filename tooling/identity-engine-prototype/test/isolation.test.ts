import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";

const repositoryRoot = new URL("../../..", import.meta.url);
const sourceRoot = new URL("src/", repositoryRoot);

async function sourceFiles(directory: URL): Promise<URL[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: URL[] = [];
  for (const entry of entries) {
    const child = new URL(`${entry.name}${entry.isDirectory() ? "/" : ""}`, directory);
    if (entry.isDirectory()) files.push(...(await sourceFiles(child)));
    else if (/\.(?:ts|tsx|js|jsx)$/.test(entry.name)) files.push(child);
  }
  return files;
}

test("the Foundry application import graph does not reference the prototype", async () => {
  const offenders: string[] = [];
  for (const file of await sourceFiles(sourceRoot)) {
    const contents = await readFile(file, "utf8");
    if (
      contents.includes("identity-engine-prototype") ||
      contents.includes("IdentityEnginePrototype")
    ) {
      offenders.push(join(file.pathname));
    }
  }
  assert.deepEqual(offenders, []);
});

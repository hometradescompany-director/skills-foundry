import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function passport(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new TypeError("Expected file bytes");
  if (bytes.byteLength > 1024 * 1024) throw new RangeError("Skill exceeds 1 MiB");
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const lines = text.split(/\r?\n/);
  const end = lines[0] === "---" ? lines.indexOf("---", 1) : -1;
  const header = end > 0 ? lines.slice(1, end) : [];
  const fields = ["name", "description"].map(key => ({
    key, present: header.some(line => new RegExp("^" + key + ":\\s*\\S").test(line))
  }));
  return {
    schema: "foundry-skill-passport/v1",
    sha256: createHash("sha256").update(bytes).digest("hex"),
    byteLength: bytes.byteLength,
    observations: { frontmatterDelimiters: end > 0, fields },
    standing: "observed-local-bytes",
    publisherVerification: "not-performed",
    semanticValidation: "not-performed",
    executionSafety: "not-assessed"
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 3) throw new Error("Usage: node passport.mjs <SKILL.md>");
    console.log(JSON.stringify(passport(readFileSync(process.argv[2])), null, 2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Passport failed");
    process.exitCode = 1;
  }
}

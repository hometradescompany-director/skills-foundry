import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const root = new URL("../", import.meta.url);

test("real adapter delegates every ceremony to pinned SimpleWebAuthn APIs", async () => {
  const adapter = await readFile(
    new URL("src/simplewebauthn-adapter.ts", root),
    "utf8",
  );
  for (const method of [
    "generateRegistrationOptions",
    "verifyRegistrationResponse",
    "generateAuthenticationOptions",
    "verifyAuthenticationResponse",
  ]) {
    assert.match(adapter, new RegExp(`\\b${method}\\b`));
  }
  assert.match(adapter, /residentKey:\s*"required"/);
  assert.match(adapter, /userVerification:\s*"required"/);
  assert.match(adapter, /requireUserVerification:\s*true/);
  assert.match(adapter, /requireUserPresence:\s*true/);
  assert.doesNotMatch(adapter, /allowCredentials\s*:/);
});

test("package pins the reviewed server and browser versions", async () => {
  const manifest = JSON.parse(
    await readFile(new URL("package.json", root), "utf8"),
  ) as {
    dependencies: Record<string, string>;
  };
  assert.equal(
    manifest.dependencies["@simplewebauthn/server"],
    "14.1.0",
  );
  assert.equal(
    manifest.dependencies["@simplewebauthn/browser"],
    "14.0.0",
  );
});

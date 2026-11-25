import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const root = new URL("../", import.meta.url);

test("browser surface exposes keyboard-native controls and live status", async () => {
  const html = await readFile(new URL("index.html", root), "utf8");
  for (const id of [
    "local-session",
    "logout",
    "register",
    "authenticate",
  ]) {
    assert.match(html, new RegExp(`<button id="${id}" type="button"`));
  }
  assert.match(html, /role="status"/);
  assert.match(html, /aria-live="polite"/);
  assert.doesNotMatch(html, /<input\b/i);
});

test("browser client delegates ceremonies to SimpleWebAuthn and supplies no identity", async () => {
  const client = await readFile(new URL("src/client.ts", root), "utf8");
  assert.match(client, /startRegistration/);
  assert.match(client, /startAuthentication/);
  assert.match(client, /post<PrototypeState>\("\/api\/local-session"\)/);
  assert.doesNotMatch(client, /principalId\s*:/);
  assert.doesNotMatch(client, /authorityGranted\s*:\s*true/);
  assert.match(client, /PublicKeyCredential/);
  assert.match(client, /isSecureContext/);
});

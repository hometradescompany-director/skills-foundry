import assert from "node:assert/strict";
import { test } from "node:test";

import { ConfigError, allowedHostHeaders, loadConfig } from "../src/config.ts";

test("defaults to a localhost-only relying party", () => {
  const config = loadConfig({});
  assert.equal(config.bindHost, "127.0.0.1");
  assert.equal(config.port, 4177);
  assert.equal(config.rpID, "localhost");
  assert.equal(config.origin, "http://localhost:4177");
  assert.equal(config.localOnly, true);
  assert.deepEqual([...allowedHostHeaders(config)], ["localhost:4177"]);
});

test("non-local and IP relying-party configurations are refused", () => {
  for (const environment of [
    {
      IDENTITY_PROTOTYPE_BIND: "0.0.0.0",
      IDENTITY_PROTOTYPE_RP_ID: "identity.example.com",
      IDENTITY_PROTOTYPE_ORIGIN: "https://identity.example.com:4177",
      IDENTITY_PROTOTYPE_ALLOW_NON_LOCAL: "true",
    },
    {
      IDENTITY_PROTOTYPE_RP_ID: "127.0.0.1",
      IDENTITY_PROTOTYPE_ORIGIN: "http://127.0.0.1:4177",
    },
  ]) {
    assert.throws(
      () => loadConfig(environment),
      (error) =>
        error instanceof ConfigError &&
        error.message.includes("only a loopback bind with localhost"),
    );
  }
});

test("origin port must match the listening port", () => {
  assert.throws(
    () =>
      loadConfig({
        IDENTITY_PROTOTYPE_PORT: "4177",
        IDENTITY_PROTOTYPE_ORIGIN: "http://localhost:4178",
      }),
    (error) =>
      error instanceof ConfigError && error.message.includes("port must match"),
  );
});

test("origin refuses path, query, and fragment configuration", () => {
  for (const origin of [
    "http://localhost:4177/path",
    "http://localhost:4177/?query=1",
    "http://localhost:4177/#fragment",
  ]) {
    assert.throws(
      () => loadConfig({ IDENTITY_PROTOTYPE_ORIGIN: origin }),
      ConfigError,
    );
  }
});

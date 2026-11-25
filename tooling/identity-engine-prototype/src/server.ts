import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

import { createServer as createViteServer } from "vite";

import { loadConfig } from "./config.ts";
import { IdentityEngine } from "./engine.ts";
import { createPrototypeApiHandler } from "./http.ts";
import { simpleWebAuthnAdapter } from "./simplewebauthn-adapter.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const config = loadConfig();
const engine = new IdentityEngine({
  rpName: config.rpName,
  rpID: config.rpID,
  origin: config.origin,
  challengeTtlMs: config.challengeTtlMs,
  sessionTtlMs: config.sessionTtlMs,
  adapter: simpleWebAuthnAdapter,
});
const handleApi = createPrototypeApiHandler({ config, engine });
const vite = await createViteServer({
  root,
  appType: "spa",
  server: {
    middlewareMode: true,
    hmr: config.localOnly,
  },
});

const server = createServer(async (request, response) => {
  if (await handleApi(request, response)) return;

  response.setHeader("Cache-Control", "no-store");
  response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "base-uri 'none'",
      "connect-src 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "img-src 'self' data:",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
    ].join("; "),
  );
  vite.middlewares(request, response, (error) => {
    if (error) {
      console.error(
        "identity prototype asset error",
        error instanceof Error ? error.name : typeof error,
      );
      if (!response.headersSent) {
        response.writeHead(500, {
          "content-type": "text/plain; charset=utf-8",
        });
      }
      response.end("The prototype asset could not be served.");
      return;
    }
    if (!response.headersSent) {
      response.writeHead(404, {
        "content-type": "text/plain; charset=utf-8",
      });
    }
    response.end("Not found");
  });
});

server.on("clientError", (_error, socket) => {
  socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
});

await new Promise<void>((resolve, reject) => {
  server.once("error", reject);
  server.listen(config.port, config.bindHost, () => {
    server.off("error", reject);
    resolve();
  });
});

console.log(`Identity prototype listening at ${config.origin}`);

async function shutdown(): Promise<void> {
  await Promise.all([
    new Promise<void>((resolve) => server.close(() => resolve())),
    vite.close(),
  ]);
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    void shutdown().finally(() => process.exit(0));
  });
}

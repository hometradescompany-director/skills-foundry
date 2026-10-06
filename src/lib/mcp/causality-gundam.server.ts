// Thin, stateless, read-only MCP adapter over the canonical Causality Gundam plugin.
// Server-only: the *.server.ts suffix keeps this module and the payload out of client bundles.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { ErrorCode, ListResourcesRequestSchema, McpError, ReadResourceRequestSchema, SUPPORTED_PROTOCOL_VERSIONS } from '@modelcontextprotocol/sdk/types.js';
import { z, type ZodRawShape } from 'zod';
import { CAUSALITY_GUNDAM } from './causality-gundam-payload.server';

export const MAX_BODY_BYTES = 64 * 1024;
export { SUPPORTED_PROTOCOL_VERSIONS };

const NOTICE =
  'These are methodologies for the client agent to execute, not server memory operations. The server stores nothing and only returns canonical skill text.';
export const SKILLS_EXTENSION = 'io.modelcontextprotocol/skills';
const EXPORT = CAUSALITY_GUNDAM.exportSkill;
const exportEntry = () => ({
  uri: EXPORT.uri,
  frontmatter: { ...EXPORT.frontmatter },
  resources: EXPORT.resources.map(({ uri, digest }) => ({ uri, digest })),
});
const SKILL_NAMES = CAUSALITY_GUNDAM.skills.map((s) => s.name) as unknown as [string, ...string[]];

export interface McpAdapterOptions {
  token: string | undefined;
  /** Optional second accepted token, used only during a rotation window. */
  nextToken?: string | undefined;
  /** Extra browser origins allowed besides same-origin. Empty by default. */
  allowedOrigins?: readonly string[];
}

const BASE_HEADERS = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };

function plain(status: number, message: string, extra: Record<string, string> = {}) {
  return new Response(message, { status, headers: { ...BASE_HEADERS, 'content-type': 'text/plain', ...extra } });
}
function rpcError(status: number, code: number, message: string) {
  return new Response(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code, message } }), {
    status,
    headers: { ...BASE_HEADERS, 'content-type': 'application/json' },
  });
}

async function sha256(s: string) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return new Uint8Array(d);
}
async function tokenMatches(given: string, expected: string) {
  const [a, b] = await Promise.all([sha256(given), sha256(expected)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

function buildServer() {
  const server = new McpServer(
    { name: 'causality-gundam', version: CAUSALITY_GUNDAM.version },
    {
      capabilities: { extensions: { [SKILLS_EXTENSION]: {} } },
      instructions: `Causality Gundam v${CAUSALITY_GUNDAM.version}: eight bounded Atlas skills. ${NOTICE} Use causality_gundam_list_skills, then causality_gundam_get_skill.` },
  );
  // registerTool's generic config type triggers TS2589 with zod v3; register through a narrowed
  // signature. Input is still validated at runtime by the SDK against the zod shape.
  type ToolResult = { content: { type: 'text'; text: string }[]; structuredContent?: Record<string, unknown>; isError?: boolean };
  const register = server.registerTool.bind(server) as unknown as (
    name: string,
    config: { title: string; description: string; inputSchema?: ZodRawShape; annotations: Record<string, boolean> },
    cb: (args: Record<string, unknown>) => Promise<ToolResult>,
  ) => void;
  const ro = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

  register(
    'causality_gundam_list_skills',
    { title: 'List Causality Gundam skills', description: 'List the eight canonical skills with source, version and sha256.', annotations: ro },
    async () => {
      const skills = CAUSALITY_GUNDAM.skills.map(({ name, description, source, sha256 }) => ({ name, description, source, sha256 }));
      const structured = { plugin: CAUSALITY_GUNDAM.plugin, version: CAUSALITY_GUNDAM.version, notice: NOTICE, skills };
      return { content: [{ type: 'text' as const, text: JSON.stringify(structured) }], structuredContent: structured };
    },
  );

  register(
    'causality_gundam_get_skill',
    {
      title: 'Get a Causality Gundam skill',
      description: 'Return the canonical SKILL.md text for one allowlisted skill, with source, version and sha256.',
      inputSchema: { skill: z.enum(SKILL_NAMES).describe('Skill name from the fixed allowlist.') },
      annotations: ro,
    },
    async (args) => {
      const s = CAUSALITY_GUNDAM.skills.find((x) => x.name === args['skill']);
      if (!s) return { isError: true, content: [{ type: 'text' as const, text: 'Unknown skill' }] };
      const structured = {
        plugin: CAUSALITY_GUNDAM.plugin,
        version: CAUSALITY_GUNDAM.version,
        name: s.name,
        source: s.source,
        sha256: s.sha256,
        notice: NOTICE,
        text: s.text,
      };
      return { content: [{ type: 'text' as const, text: s.text }], structuredContent: structured };
    },
  );
  // ---- io.modelcontextprotocol/skills (OpenAI Scan Tools subset of draft SEP-2640) ----
  // One composite export skill only: the importer accepts at most five unique skills.
  // resources/read uses exact string matching against the allowlist. The SDK's default handler
  // normalises URIs (so `a/../SKILL.md` would alias the wrapper); that alias must not resolve.
  server.server.registerCapabilities({ resources: {} });
  const byUri = new Map<string, (typeof EXPORT.resources)[number]>(EXPORT.resources.map((r) => [r.uri, r]));
  server.server.setRequestHandler(ReadResourceRequestSchema, async (req) => {
    const r = byUri.get(req.params.uri);
    if (!r) throw new McpError(ErrorCode.InvalidParams, 'Unknown resource URI');
    return { contents: [{ uri: r.uri, mimeType: r.mimeType, text: r.text }] };
  });
  server.server.setRequestHandler(ListResourcesRequestSchema, async () => ({
    resources: EXPORT.resources.map((r) => ({ uri: r.uri, name: r.uri.slice(EXPORT.uri.length - 8), mimeType: r.mimeType })),
  }));
  // Same TS2589 workaround as `register`: narrow the generic signature; zod still validates at runtime.
  const setHandler = server.server.setRequestHandler.bind(server.server) as unknown as <P>(
    schema: unknown,
    handler: (req: { params: P }) => Promise<Record<string, unknown>>,
  ) => void;
  setHandler<{ cursor?: string } | undefined>(
    z.object({ method: z.literal('skills/list'), params: z.object({ cursor: z.string().optional() }).passthrough().optional() }),
    async (req) => {
      if (req.params?.cursor !== undefined) throw new McpError(ErrorCode.InvalidParams, 'Unknown cursor');
      return { skills: [exportEntry()] };
    },
  );
  setHandler<{ uri: string }>(
    z.object({ method: z.literal('skills/get'), params: z.object({ uri: z.string().max(512) }).passthrough() }),
    async (req) => {
      if (req.params.uri !== EXPORT.uri) throw new McpError(ErrorCode.InvalidParams, 'Unknown skill URI');
      // SEP-2640: skills/get returns { resultType: "complete", skill: <entry> },
      // where the entry shape matches a skills/list entry.
      return { resultType: 'complete', skill: exportEntry() };
    },
  );
  return server;
}

export async function handleCausalityGundamMcp(request: Request, opts: McpAdapterOptions): Promise<Response> {
  if (!opts.token) return plain(503, 'MCP endpoint not configured');

  const origin = request.headers.get('origin');
  if (origin) {
    const self = new URL(request.url).origin;
    if (origin !== self && !(opts.allowedOrigins ?? []).includes(origin)) return plain(403, 'Origin not allowed');
  }

  const auth = request.headers.get('authorization') ?? '';
  const m = /^Bearer\s+(.+)$/i.exec(auth);
  const presented = m?.[1]?.trim();
  // Compare against both slots unconditionally so timing does not reveal which slot matched.
  const okPrimary = presented ? await tokenMatches(presented, opts.token) : false;
  const okNext = presented && opts.nextToken ? await tokenMatches(presented, opts.nextToken) : false;
  if (!okPrimary && !okNext) {
    return plain(401, 'Unauthorized', { 'www-authenticate': 'Bearer realm="causality-gundam"' });
  }

  if (request.method !== 'POST') return plain(405, 'Method not allowed', { allow: 'POST' });

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_BODY_BYTES) return rpcError(413, -32600, 'Request too large');
  // Never trust Content-Length: read the stream with a hard byte cap so chunked or
  // mislabelled bodies cannot force an unbounded allocation.
  const raw = await readBounded(request, MAX_BODY_BYTES);
  if (raw === null) return rpcError(413, -32600, 'Request too large');

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return rpcError(400, -32700, 'Parse error');
  }

  const server = buildServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true }) // no sessionIdGenerator => stateless;
  await server.connect(transport);
  try {
    const res = await transport.handleRequest(request, { parsedBody: parsed });
    const headers = new Headers(res.headers);
    for (const [k, v] of Object.entries(BASE_HEADERS)) headers.set(k, v);
    headers.delete('access-control-allow-origin');
    return new Response(res.body, { status: res.status, headers });
  } finally {
    void transport.close();
    void server.close();
  }
}

/** Reads a request body up to `limit` bytes; returns null (and cancels the stream) if exceeded. */
async function readBounded(request: Request, limit: number): Promise<string | null> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    buf.set(c, off);
    off += c.byteLength;
  }
  return new TextDecoder().decode(buf);
}

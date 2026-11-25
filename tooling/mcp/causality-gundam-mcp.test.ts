import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { handleCausalityGundamMcp } from '../../src/lib/mcp/causality-gundam.server';

const TOKEN = 'test-token-not-a-real-secret';
const URL_ = 'https://foundry.example/mcp';
const SKILLS_ROOT = 'plugins/causality-gundam/skills';
const EXPECTED = [
  'atlas-continuity',
  'atlas-episodic-memory',
  'atlas-heartbeat',
  'atlas-memory-witness',
  'atlas-procedural-memory',
  'atlas-semantic-memory',
  'atlas-working-memory',
  'semantic-gravity',
];

const PROTOCOL = '2025-06-18';
const headers = (extra: Record<string, string> = {}) => ({
  'content-type': 'application/json',
  accept: 'application/json, text/event-stream',
  'mcp-protocol-version': PROTOCOL,
  authorization: `Bearer ${TOKEN}`,
  ...extra,
});
const rpc = (body: unknown, h: Record<string, string> = headers()) =>
  handleCausalityGundamMcp(
    new Request(URL_, { method: 'POST', headers: h, body: typeof body === 'string' ? body : JSON.stringify(body) }),
    { token: TOKEN },
  );
const call = async (name: string, args: unknown = {}) => {
  const r = await rpc({ jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name, arguments: args } });
  expect(r.status).toBe(200);
  return (await r.json()) as any;
};

describe('auth', () => {
  test('fails closed with 503 when the token is not configured', async () => {
    const r = await handleCausalityGundamMcp(new Request(URL_, { method: 'POST', headers: headers(), body: '{}' }), { token: undefined });
    expect(r.status).toBe(503);
    expect(await r.text()).not.toContain(TOKEN);
  });
  test('401 on missing bearer for discovery', async () => {
    const h = headers();
    delete (h as any).authorization;
    const r = await rpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, h);
    expect(r.status).toBe(401);
    expect(r.headers.get('www-authenticate')).toContain('Bearer');
  });
  test('401 on wrong bearer for retrieval', async () => {
    const r = await rpc(
      { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'causality_gundam_get_skill', arguments: { skill: 'semantic-gravity' } } },
      headers({ authorization: 'Bearer nope' }),
    );
    expect(r.status).toBe(401);
    expect(await r.text()).not.toContain('Gravity cycle');
  });
});

describe('transport hardening', () => {
  test('rejects foreign browser Origin', async () => {
    const r = await rpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, headers({ origin: 'https://evil.example' }));
    expect(r.status).toBe(403);
    expect(r.headers.get('access-control-allow-origin')).toBeNull();
  });
  test('rejects oversized bodies with 413', async () => {
    const r = await rpc('x'.repeat(70_000));
    expect(r.status).toBe(413);
  });
  test('rejects chunked oversized bodies without Content-Length and stops reading', async () => {
    let pulled = 0;
    const chunk = new TextEncoder().encode('x'.repeat(16 * 1024));
    const stream = new ReadableStream<Uint8Array>({
      pull(c) {
        pulled++;
        if (pulled > 1000) return c.close(); // would be ~16 MiB if fully drained
        c.enqueue(chunk);
      },
    });
    const req = new Request(URL_, { method: 'POST', headers: headers(), body: stream, duplex: 'half' } as RequestInit);
    expect(req.headers.get('content-length')).toBeNull();
    const r = await handleCausalityGundamMcp(req, { token: TOKEN });
    expect(r.status).toBe(413);
    expect(pulled).toBeLessThan(10);
  });
  test('rejects oversized body even when Content-Length lies small', async () => {
    const r = await rpc('x'.repeat(70_000), headers({ 'content-length': '10' }));
    expect(r.status).toBe(413);
  });
  test('malformed JSON yields JSON-RPC parse error', async () => {
    const r = await rpc('{not json');
    expect(r.status).toBe(400);
    expect(((await r.json()) as any).error.code).toBe(-32700);
  });
  test('GET is not offered by the stateless endpoint', async () => {
    const r = await handleCausalityGundamMcp(new Request(URL_, { headers: headers() }), { token: TOKEN });
    expect(r.status).toBe(405);
  });
  test('responses are no-store', async () => {
    const r = await rpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
    expect(r.headers.get('cache-control')).toContain('no-store');
  });
});

describe('handshake', () => {
  test('initialize negotiates a supported protocol version', async () => {
    const r = await rpc({
      jsonrpc: '2.0', id: 1, method: 'initialize',
      params: { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: 't', version: '0' } },
    });
    expect(r.status).toBe(200);
    const j = (await r.json()) as any;
    expect(j.result.protocolVersion).toBe(PROTOCOL);
    expect(j.result.capabilities.tools).toBeDefined();
    expect(j.result.instructions).toContain('client');
  });
  test('notifications/initialized is accepted with 202', async () => {
    const r = await rpc({ jsonrpc: '2.0', method: 'notifications/initialized' });
    expect(r.status).toBe(202);
  });
  test('tools/list exposes exactly the two read-only tools', async () => {
    const r = await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const tools = ((await r.json()) as any).result.tools;
    expect(tools.map((t: any) => t.name).sort()).toEqual(['causality_gundam_get_skill', 'causality_gundam_list_skills']);
    for (const t of tools) expect(t.annotations.readOnlyHint).toBe(true);
    const get = tools.find((t: any) => t.name === 'causality_gundam_get_skill');
    expect([...get.inputSchema.properties.skill.enum].sort()).toEqual(EXPECTED);
  });
});

describe('content', () => {
  test('list returns exactly the eight canonical skills with version and hash', async () => {
    const j = await call('causality_gundam_list_skills');
    const sc = j.result.structuredContent;
    expect(sc.plugin).toBe('causality-gundam');
    expect(sc.version).toBe('0.2.0');
    expect(sc.skills.map((s: any) => s.name).sort()).toEqual(EXPECTED);
    expect(sc.notice).toMatch(/client/i);
  });
  test('get returns byte-identical canonical text with matching sha256', async () => {
    const onDisk = readdirSync(SKILLS_ROOT).filter((n) => statSync(join(SKILLS_ROOT, n)).isDirectory()).sort();
    expect(onDisk).toEqual(EXPECTED);
    for (const name of EXPECTED) {
      const canonical = readFileSync(join(SKILLS_ROOT, name, 'SKILL.md'), 'utf8');
      const sha = createHash('sha256').update(canonical).digest('hex');
      const sc = (await call('causality_gundam_get_skill', { skill: name })).result.structuredContent;
      expect(sc.text).toBe(canonical);
      expect(sc.sha256).toBe(sha);
      expect(sc.source).toBe(`plugins/causality-gundam/skills/${name}/SKILL.md`);
      expect(sc.notice).toMatch(/not server memory/i);
    }
  });
  test.each(['../../.env', '../atlas-continuity', 'plugins/causality-gundam/skills/semantic-gravity/SKILL.md', 'unknown-skill', ''])(
    'rejects non-allowlisted skill %p',
    async (skill) => {
      const j = await call('causality_gundam_get_skill', { skill });
      expect(j.result?.isError ?? !!j.error).toBe(true);
      expect(JSON.stringify(j)).not.toContain('## Stop conditions');
    },
  );
});

describe('client bundle', () => {
  test('no skill payload in built browser assets', () => {
    const dir = '.output/public';
    if (!existsSync(dir)) throw new Error('run `bun run build` before this test');
    const markers = EXPECTED.map((n) => {
      const body = readFileSync(join(SKILLS_ROOT, n, 'SKILL.md'), 'utf8').split('---')[2]!;
      return body.split('\n').find((l) => l.length > 60 && !l.startsWith('#'))!.slice(0, 60);
    });
    const walk = (d: string): string[] =>
      readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
    for (const f of walk(dir)) {
      const c = readFileSync(f, 'utf8');
      for (const m of markers) expect(c.includes(m)).toBe(false);
    }
  });
});

// ---- OpenAI Scan Tools importer contract (io.modelcontextprotocol/skills, SEP-2640 subset) ----
const EXPORT_URI = 'skill://causality-gundam/causality-gundam/SKILL.md';
const WRAPPER_PATH = 'tooling/mcp/export-wrappers/causality-gundam/SKILL.md';
const req = async (method: string, params: unknown, h = headers()) => {
  const r = await rpc({ jsonrpc: '2.0', id: 77, method, params }, h);
  return { status: r.status, body: r.status === 200 ? ((await r.json()) as any) : await r.text() };
};
const parseFm = (t: string) => (Bun as any).YAML.parse(/^---\n([\s\S]*?)\n---\n/.exec(t)![1]);
const hex = (t: string) => createHash('sha256').update(t, 'utf8').digest('hex');

describe('skills extension importer contract', () => {
  test('initialize advertises capabilities.extensions["io.modelcontextprotocol/skills"]', async () => {
    const { body } = await req('initialize', { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: 'scan', version: '0' } });
    expect(body.result.capabilities.extensions['io.modelcontextprotocol/skills']).toEqual({});
  });

  test('skills/list({}) advertises exactly one composite skill within the five-skill limit', async () => {
    const { body } = await req('skills/list', {});
    const list = body.result.skills;
    expect(list).toHaveLength(1);
    expect(list[0].uri).toBe(EXPORT_URI);
    expect(list[0].frontmatter.name).toBe('causality-gundam');
    for (const n of EXPECTED) expect(list.some((s: any) => s.frontmatter.name === n)).toBe(false);
  });

  test('frontmatter exactly equals the parsed SKILL.md frontmatter (catalog, get, and fetched)', async () => {
    const entry = (await req('skills/list', {})).body.result.skills[0];
    // SEP-2640: skills/get result is { resultType: "complete", skill: <entry> }.
    const got = (await req('skills/get', { uri: EXPORT_URI })).body.result;
    expect(got.resultType).toBe('complete');
    expect(got.skill).toEqual(entry);
    const fetched = (await req('resources/read', { uri: EXPORT_URI })).body.result.contents[0].text;
    expect(parseFm(fetched)).toEqual(entry.frontmatter);
    expect(fetched).toBe(readFileSync(WRAPPER_PATH, 'utf8'));
  });

  test('every listed resource is readable, single-item, uri-matched and digest-verified', async () => {
    const entry = (await req('skills/list', {})).body.result.skills[0];
    let total = 0;
    expect(entry.resources.length).toBeLessThanOrEqual(100);
    for (const r of entry.resources) {
      expect(r.digest).toMatch(/^sha256:[0-9a-f]{64}$/);
      const { status, body } = await req('resources/read', { uri: r.uri });
      expect(status).toBe(200);
      expect(body.result.contents).toHaveLength(1);
      const c = body.result.contents[0];
      expect(c.uri).toBe(r.uri);
      expect(`sha256:${hex(c.text)}`).toBe(r.digest);
      const bytes = Buffer.byteLength(c.text, 'utf8');
      expect(bytes).toBeLessThanOrEqual(r.uri === EXPORT_URI ? 256 * 1024 : 1024 * 1024);
      total += bytes;
    }
    expect(total).toBeLessThanOrEqual(5 * 1024 * 1024);
    expect(total).toBeLessThan(8 * 1024 * 1024);
  });

  test('resource paths are safe, unique and normalization-stable', async () => {
    const uris: string[] = (await req('skills/list', {})).body.result.skills[0].resources.map((r: any) => r.uri);
    expect(new Set(uris).size).toBe(uris.length);
    expect(new Set(uris.map((u) => u.normalize('NFC').toLowerCase())).size).toBe(uris.length);
    for (const u of uris) {
      expect(u.startsWith('skill://causality-gundam/causality-gundam/')).toBe(true);
      const rel = u.slice('skill://causality-gundam/causality-gundam/'.length);
      for (const seg of rel.split('/')) expect(seg === '' || seg === '.' || seg === '..' || seg.startsWith('.')).toBe(false);
    }
  });

  test('packaged skills are byte-identical to the canonical plugin and all eight are included', async () => {
    const entry = (await req('skills/list', {})).body.result.skills[0];
    for (const n of EXPECTED) {
      const uri = `skill://causality-gundam/causality-gundam/skills/${n}/SKILL.md`;
      const r = entry.resources.find((x: any) => x.uri === uri);
      expect(r).toBeDefined();
      const c = (await req('resources/read', { uri })).body.result.contents[0];
      expect(c.text).toBe(readFileSync(join(SKILLS_ROOT, n, 'SKILL.md'), 'utf8'));
    }
    // every file in every canonical packaged skill directory is listed
    const walk = (d: string): string[] =>
      readdirSync(d).flatMap((x) => (statSync(join(d, x)).isDirectory() ? walk(join(d, x)) : [join(d, x)]));
    for (const f of walk(SKILLS_ROOT)) {
      const uri = `skill://causality-gundam/causality-gundam/skills/${f.slice(SKILLS_ROOT.length + 1)}`;
      expect(entry.resources.some((x: any) => x.uri === uri)).toBe(true);
    }
  });

  test('wrapper SKILL.md references all eight skills and every supporting file', async () => {
    const wrapper = readFileSync(WRAPPER_PATH, 'utf8');
    const entry = (await req('skills/list', {})).body.result.skills[0];
    for (const r of entry.resources) {
      if (r.uri === EXPORT_URI) continue;
      expect(wrapper).toContain(r.uri.slice('skill://causality-gundam/causality-gundam/'.length));
    }
    for (const n of EXPECTED) expect(wrapper).toContain(`skills/${n}/SKILL.md`);
  });

  test('skills/get and resources/read reject non-allowlisted URIs', async () => {
    for (const uri of [
      'skill://causality-gundam/causality-gundam/../../.env',
      'skill://causality-gundam/causality-gundam/skills/atlas-continuity/../../SKILL.md',
      'skill://causality-gundam/atlas-continuity/SKILL.md',
      'file:///etc/passwd',
    ]) {
      const g = await req('skills/get', { uri });
      expect(g.body.error).toBeDefined();
      const r = await req('resources/read', { uri });
      expect(r.body.error).toBeDefined();
    }
    const bad = await req('skills/list', { cursor: 'bogus' });
    expect(bad.body.error).toBeDefined();
  });

  test('auth applies to skills/list, skills/get and resources/read', async () => {
    const noAuth = headers();
    delete (noAuth as any).authorization;
    for (const [m, p] of [['skills/list', {}], ['skills/get', { uri: EXPORT_URI }], ['resources/read', { uri: EXPORT_URI }]] as const) {
      expect((await req(m, p, noAuth)).status).toBe(401);
      expect((await req(m, p, headers({ authorization: 'Bearer wrong' }))).status).toBe(401);
    }
  });
});

describe('token rotation window', () => {
  const NEXT = 'next-token-not-a-real-secret';
  const init = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: 't', version: '1' } } };
  const send = (bearer: string, opts: { token?: string; nextToken?: string }) =>
    handleCausalityGundamMcp(
      new Request(URL_, { method: 'POST', headers: headers({ authorization: `Bearer ${bearer}` }), body: JSON.stringify(init) }),
      { token: opts.token, nextToken: opts.nextToken },
    );
  test('accepts both current and next token while next is set', async () => {
    expect((await send(TOKEN, { token: TOKEN, nextToken: NEXT })).status).toBe(200);
    expect((await send(NEXT, { token: TOKEN, nextToken: NEXT })).status).toBe(200);
  });
  test('rejects the next token once the window closes', async () => {
    expect((await send(NEXT, { token: TOKEN })).status).toBe(401);
  });
  test('next token alone never opens a closed endpoint', async () => {
    expect((await send(NEXT, { nextToken: NEXT })).status).toBe(503);
  });
  test('wrong token is rejected and never echoed', async () => {
    const r = await send('wrong', { token: TOKEN, nextToken: NEXT });
    expect(r.status).toBe(401);
    const t = await r.text();
    expect(t).not.toContain(TOKEN);
    expect(t).not.toContain(NEXT);
  });
});

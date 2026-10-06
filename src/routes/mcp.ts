import { createFileRoute } from '@tanstack/react-router';

// Private, bearer-authenticated MCP endpoint for Causality Gundam. Logic lives server-only.
async function handle({ request }: { request: Request }) {
  const { handleCausalityGundamMcp } = await import('@/lib/mcp/causality-gundam.server');
  return handleCausalityGundamMcp(request, {
    token: process.env['CAUSALITY_GUNDAM_MCP_TOKEN'],
    nextToken: process.env['CAUSALITY_GUNDAM_MCP_TOKEN_NEXT'],
  });
}

export const Route = createFileRoute('/mcp')({
  server: { handlers: { POST: handle, GET: handle, DELETE: handle } },
});

<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Causality Gundam MCP: `/mcp` is a stateless bearer-token adapter in `src/lib/mcp/*.server.ts` serving a generated server-only projection of `plugins/causality-gundam`; the plugin stays canonical, and private skill bodies must never enter viewer globs or browser bundles — why: private payload custody and a single source of truth.
- MCP token rotation uses a two-slot overlap (current + optional _NEXT secret) entered only via the secure secret form; the app never writes or returns secrets — why: zero-downtime rotation without exposing values.

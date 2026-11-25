# Offline principal-link contract proof

Status: isolated, reversible contract prototype for [PR #94](https://github.com/hometradescompany-director/skills-foundry/pull/94). It is not an operational authentication adapter. It neither completes nor checks off PR #94's registration/authentication prototype gate.

The bounded slice is the explicit account-to-principal link required by that PR's Atlas adapter contract. An exact `(issuer, subject, tenantId)` tuple may resolve to one active stable principal only through one active, attributed link. Aliases, email, roles, founder labels and witness assertions cannot create or override the link. Conflicts and revocation stay explicit.

Every result includes `authenticationGranted: false`, `authorityGranted: false` and `sessionIssued: false`, including a successful `link-resolved` result. A resolved result preserves both `principalId` and `tenantId`; all other results expose neither. Resolution describes fixture data consistency. It is not proof of a person's identity, a verified session, valid binding authority or sufficient recovery evidence. `evidenceRef` is an opaque provenance reference whose authenticity is not verified here.

## Inspected architecture

Inspected on 25 November 2026 (Australia/Brisbane). Source references below pin the inspected revisions rather than a moving branch. Foundry main was `c2f720a8882646b3dd33ff3af76e4c924a5e4405`; PR #94 was open and draft at `3effe551d6b0cdd4b7db8c004fdb002cd21fe865`. The relevant Foundry files were unchanged from PR #94's base `98ecb5b7b4bf0da51c3e35a708c7b2e4573f24f7`.

| Source | Confirmed observation | Consequence for this slice |
| --- | --- | --- |
| [PR #94 contracts](https://github.com/hometradescompany-director/skills-foundry/blob/3effe551d6b0cdd4b7db8c004fdb002cd21fe865/modules/identity-engine/contracts.md) | Stable principals are separate from credentials, sessions and authority; links must be explicit; witnesses are evidence only. | Model only the explicit link. Preserve the proposed design and keep the remaining runtime delivery gates open. |
| [Foundry README](https://github.com/hometradescompany-director/skills-foundry/blob/c2f720a8882646b3dd33ff3af76e4c924a5e4405/README.md), [root route](https://github.com/hometradescompany-director/skills-foundry/blob/c2f720a8882646b3dd33ff3af76e4c924a5e4405/src/routes/__root.tsx), [router](https://github.com/hometradescompany-director/skills-foundry/blob/c2f720a8882646b3dd33ff3af76e4c924a5e4405/src/router.tsx), [start middleware](https://github.com/hometradescompany-director/skills-foundry/blob/c2f720a8882646b3dd33ff3af76e4c924a5e4405/src/start.ts), [server wrapper](https://github.com/hometradescompany-director/skills-foundry/blob/c2f720a8882646b3dd33ff3af76e4c924a5e4405/src/server.ts) | Foundry documents a read-only filesystem viewer. The inspected routes and bootstrap have no authentication provider or session issuer; start middleware supplies error handling and CSRF protection. | There is no existing Foundry login/session backend to attach this proof to. |
| [Foundry package](https://github.com/hometradescompany-director/skills-foundry/blob/c2f720a8882646b3dd33ff3af76e4c924a5e4405/package.json) and complete repository path inventory at the same revision | No WebAuthn or Supabase SDK dependency, auth endpoint, credential/recovery persistence module or explicit account-to-principal mapping implementation was found. | Keep this in tooling with no dependency, route, database or configuration changes. |
| [Semantic identity registry](https://github.com/hometradescompany-director/skills-foundry/blob/c2f720a8882646b3dd33ff3af76e4c924a5e4405/src/lib/holonata/identity-registry.ts) | `resolveIdentity` accepts a canonical ID or one matching alias. The contract is not an authenticated, tenant-scoped human identity store. | Exercise the real alias resolver in a negative test; never use alias resolution to link a login. |
| [Authority receipts](https://github.com/hometradescompany-director/skills-foundry/blob/c2f720a8882646b3dd33ff3af76e4c924a5e4405/src/lib/holonata/authority-receipts.ts) and [stewardship](https://github.com/hometradescompany-director/skills-foundry/blob/c2f720a8882646b3dd33ff3af76e4c924a5e4405/src/lib/holonata/stewardship.ts) | Authority is evaluated independently from explicit actor/capability/resource decisions. Occurrence does not rewrite permission. These interfaces do not carry tenant or token audience. | Exercise the real authority evaluator with no decision. Do not use it as a new authentication or cross-tenant authorization backend. |
| [Progress witness](https://github.com/hometradescompany-director/skills-foundry/blob/c2f720a8882646b3dd33ff3af76e4c924a5e4405/src/lib/holonata/progress-witness.ts) | Existing progress receipts explicitly carry `authorityGranted: false`; they are not identity-verification receipts. | No witness-to-login conversion or new witness emitter. |
| [Atlas AuthProvider](https://github.com/hometradescompany-director/atlas/blob/a240532f00400312d66e9b90bdf6a6b6be01f833/src/features/auth/AuthProvider.tsx) | Supabase supplies browser sessions/users; `user_roles` supplies roles separately. | Preserve both existing responsibilities; no role inference from a principal link. |
| [Atlas server authentication](https://github.com/hometradescompany-director/atlas/blob/a240532f00400312d66e9b90bdf6a6b6be01f833/src/lib/supabase-auth.server.ts) and [RPC auth attacher](https://github.com/hometradescompany-director/atlas/blob/a240532f00400312d66e9b90bdf6a6b6be01f833/src/integrations/supabase/auth-attacher.ts) | The browser forwards a bearer token; the inspected raw server route uses Supabase `getClaims(token)` and returns a user ID. The inspected server interface does not return a tenant binding. | A future adapter must derive issuer, subject and tenant from a verified server context. Fixture strings and browser state cannot substitute. |

This was a targeted source inspection of Foundry and the original Atlas authentication files, not an audit of every Atlas route, database policy or the separate `onsite-hero-app` repository. No live Supabase service or deployment was queried.

Publication retry: main was subsequently checked at `b6bb988ac88a1aa589f6a718dce77ca5eb7e3cb5`; all four inspected semantic identity, authority, stewardship and witness source blobs still match the tested versions. That newer main also has a [server-only MCP adapter](https://github.com/hometradescompany-director/skills-foundry/blob/b6bb988ac88a1aa589f6a718dce77ca5eb7e3cb5/src/lib/mcp/causality-gundam.server.ts) whose declared interface accepts a bearer token and optional rotation token. This is a separate stateless service-access boundary, not the proposed human principal/session store. The earlier inventory above remains pinned to its original revision. This proof does not import or modify the MCP adapter or private plugin payloads.

## Offline validation

From the repository root with Node.js 24:

```sh
node --test tooling/identity-engine-proof/principal-link.test.mjs
```

No installation, browser, WebAuthn device, RP domain, environment variables, secrets, network service or Lovable credits are required. Node's built-in TypeScript support loads the existing identity and authority contracts in the tests. The model itself imports no modules and performs no I/O. The tests use Node's built-in test/assert modules and the local contracts. All account identifiers are synthetic; the reserved `.invalid` issuer is not an RP selection.

Executed result: **35 passed, 0 failed, 0 skipped**, Node.js `v24.22.3`. Tests cover exact resolution, issuer/subject/tenant isolation and preservation, absence, alias refusal, duplicate/conflicting bindings, revocation, missing/inactive/duplicate principals, malformed records, source immutability, privilege-claim refusal and witness/authority separation. The final integration assertion exercises the existing `evaluateAuthority` and `compareAuthorityToOccurrence` functions and confirms observed resolution leaves authority absent.

The repository-wide Bun tests, application typecheck/build, real WebAuthn ceremonies, browser accessibility and independent security review were not executed. The proof tests are a separate explicit command; this slice does not change the default test or CI workflows.

## Prerequisites and remaining gates

Nothing is missing for the offline proof: its required runtime and local source contracts were available and its tests executed.

| Prerequisite for later runtime work | Evidence / current boundary |
| --- | --- |
| Server-verified session context and governed binding store | Foundry has no inspected session/binding backend. Specify the adapter to Atlas's existing verification path, principal/link persistence and an authenticated process authorized to create or revoke links. The prototype accepts unverified fixture records only. |
| Authoritative tenant and issuer mapping | The inspected Atlas return contract supplies `userId`, not tenant scope. The source of tenant membership and issuer allowlisting remains unestablished by this inspection; no tenant derivation or silent account linking is invented here. |
| Maintained WebAuthn library and durable HTTPS RP domain | PR #94 leaves both selections open; Foundry has no WebAuthn dependency. Neither is needed for this non-ceremony proof. No claim about a library's current maintenance status or suitability is made. |
| WebAuthn registration/authentication verification | Still requires server challenges, origin/RP/signature/user-verification checks through the selected library, lifecycle/replay tests and staging evidence. This slice does not implement any of those checks. |
| Recovery and privileged enrollment | Multi-credential enrollment, hashed one-use recovery material, cooldown, independent approval, session/credential revocation and verified founder onboarding remain unimplemented by this slice. No recovery material or hardcoded founder is created. |
| Federation, bounded runtime authorization and witness integration | OIDC/PKCE, workload delegation, tenant/audience-aware permission enforcement, and privacy-limited identity event receipts need separate implementation and tests. Existing semantic receipt tests do not establish those capabilities. |
| Security and staging review | A local boundary review confirms the code has no authentication/enrollment side effects and ignores asserted authority fields. Independent security/privacy review, recovery drills, accessibility checks and staging integration remain open. |

## Reversal and production boundary

The slice consists only of this directory. Application code, dependencies, schema, Atlas and production configuration are unchanged. The proposed design in PR #94 remains the foundation; the proof adds reviewable offline evidence without completing its runtime gates. Nothing imports the proof into the application, and there is no session injection, test-login bypass, enrollment endpoint, credential creation or deployment. Remove this directory or revert its single additive commit to reverse the slice; no accounts or persisted state require migration or cleanup.

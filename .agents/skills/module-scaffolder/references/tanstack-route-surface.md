# Route surface — TanStack Start

Framework-specific implementation profile for step 7 of `module-scaffolder`.
Applies to targets whose profile lists `tanstack-start` under `frameworks`. In any
other framework, ignore this file; the principles in SKILL.md still hold.

## Principles that survive any framework

- Routes are thin. Domain logic lives in the module, never in the route.
- A route imports only the module's public surface.
- A route owns presentation and navigation. It owns no truth.
- One route per distinct content surface; hash anchors are for scrolling, not for
  separate pages.

## File placement

Routes live in `src/routes`, file-based. Create the route file for every path a
`Link`, `navigate` or `redirect` references, in the same batch of edits — never link
first and add the page later. Never edit `src/routeTree.gen.ts`; it regenerates.

A typecheck error naming `FileRoutesByPath` means a referenced route file is missing
or misnamed. Create or rename the file. Do not cast the path and do not suppress it.

Every parent route, including pathless layouts, renders `<Outlet />`.

## Canonical route

```tsx
import { createFileRoute } from '@tanstack/react-router';
import { certificatesForProperty } from '@/modules/compliance';

export const Route = createFileRoute('/properties/$propertyId/compliance')({
  loader: ({ params, context }) =>
    context.queryClient.ensureQueryData(certificatesForProperty(params.propertyId)),
  head: () => ({
    meta: [
      { title: 'Property compliance' },
      { name: 'description', content: 'Certificate validity and lapse history for this property.' },
    ],
  }),
  component: ComplianceRoute,
});
```

The component calls `useSuspenseQuery(certificatesForProperty(id))`. Do not replace
this with `useEffect` fetching or `useQuery` plus an `isLoading` branch.

## Head metadata

Every content route defines its own `head()` with a unique title, description,
`og:title` and `og:description`. The root route does not count for a leaf. Set
`og:type` and `twitter:card`. Add `og:image` and `twitter:image` only when the page
renders a meaningful image at an absolute `https` URL — a bundled asset import
resolves relative and must be omitted rather than tagged.

## Server boundary

- App-internal server logic: `createServerFn` from `@tanstack/react-start`.
- Raw HTTP for external callers: server routes under `src/routes/api/`. Anything
  under `src/routes/api/public/` bypasses site auth, so verify the caller inside the
  handler.
- Read `process.env` inside `.handler()`, never at module scope.
- Client-imported server functions go in `*.functions.ts` under a client-safe path.
  `*.server.ts` files are blocked from client bundles by filename.
- A function with an auth middleware throws 401 during prerender. Never call one from
  a public route's loader; call it from the component, or place the route under the
  authenticated subtree.

## SSR hazards

SSR evaluates module imports, so `<ClientOnly>` gates rendering, not importing.
Browser-only libraries are dynamically imported after hydration. Read browser storage
in `useEffect`, not in a `useState` initialiser — a `typeof window` guard there still
mismatches on hydration.

## What does not exist in this template

`@/hooks/use-toast`, `@/components/ui/toaster`, `@/hooks/useAuth`,
`react-helmet-async`, `src/App.tsx`. Use `sonner` with `@/components/ui/sonner`,
mounted once in `__root.tsx`, and the route `head()` option for metadata.
